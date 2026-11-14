import { track } from "@/lib/analytics";
import "server-only";
import { flushReferralNotices, mockResultMessage, notifyUser, shareResultButton } from "@/lib/bot/server";
import { awardBadges } from "@/lib/contest-server";
import { buildMockPlan, evaluateMock, NotEnoughQuestions, type PlanItem, type PoolQuestion, type Template } from "@/lib/mock";
import { ResponseSchema } from "@/lib/practice";
import type { Answer, Payload, QuestionType, Response } from "@/lib/questions";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** Bepul tarifda: faqat bepul variant (1-variant). Tasodifiy sinov va qolgan variantlar — Premium. */
export const FREE_MONTHLY_MOCKS = 0;
export const DEFAULT_TEMPLATE = "milliy-sertifikat-standart";

export async function getTemplate(slug = DEFAULT_TEMPLATE): Promise<Template | null> {
  const { data } = await createSupabaseAdmin()
    .from("exam_templates")
    .select("id, slug, title, duration_min, blueprint, raw_max, scale_max, grades")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle<Template>();
  return data ? { ...data, raw_max: Number(data.raw_max), scale_max: Number(data.scale_max) } : null;
}

export type StartMockResult = { ok: true; id: string } | { ok: false; reason: "limit" | "template" | "questions" | "server" | "premium" | "not_found" };

/** Tayyor variant bo'yicha sinov (1-variant bepul) */
export async function startVariantMock(userId: string, variant: number, premium: boolean): Promise<StartMockResult> {
  const { data, error } = await createSupabaseAdmin().rpc("create_variant_mock", { p_user: userId, p_variant: variant, p_premium: premium });
  if (error) throw new Error(`create_variant_mock: ${error.message}`);
  const r = data as { ok: boolean; id?: string; reason?: "premium" | "not_found" | "template" };
  return r.ok && r.id ? { ok: true, id: r.id } : { ok: false, reason: r.reason ?? "server" };
}

/** Tasodifiy sinov (mashq hovuzidan) — faqat Premium */
export async function startMock(userId: string, premium: boolean): Promise<StartMockResult> {
  if (!premium) return { ok: false, reason: "premium" };
  const admin = createSupabaseAdmin();
  const template = await getTemplate();
  if (!template) return { ok: false, reason: "template" };

  const { data: rows, error } = await admin
    .from("questions")
    .select("id, type, difficulty, document_id")
    .eq("status", "published")
    .eq("pool", "practice")
    .returns<{ id: number; type: QuestionType; difficulty: number; document_id: number | null }[]>();
  if (error || !rows) return { ok: false, reason: "server" };
  const pool: PoolQuestion[] = rows.map((r) => ({ id: Number(r.id), type: r.type, difficulty: r.difficulty, documentId: r.document_id }));

  let plan: PlanItem[];
  try {
    plan = buildMockPlan(pool, template.blueprint);
  } catch (e) {
    if (e instanceof NotEnoughQuestions) return { ok: false, reason: "questions" };
    throw e;
  }

  const { data, error: rpcError } = await admin.rpc("create_mock", {
    p_user: userId,
    p_template: template.id,
    p_plan: plan,
    p_monthly_limit: premium ? null : FREE_MONTHLY_MOCKS,
  });
  if (rpcError) throw new Error(`create_mock: ${rpcError.message}`);
  const r = data as { ok: boolean; id?: string; reason?: "limit" | "template" };
  return r.ok && r.id ? { ok: true, id: r.id } : { ok: false, reason: r.reason ?? "server" };
}

export async function saveMockAnswer(userId: string, attemptId: string, questionId: number, response: unknown) {
  const parsed = ResponseSchema.safeParse(response);
  if (!parsed.success) return { ok: false as const, reason: "invalid" };
  const { data, error } = await createSupabaseAdmin().rpc("save_mock_answer", {
    p_user: userId,
    p_attempt: attemptId,
    p_question: questionId,
    p_response: parsed.data,
  });
  if (error) throw new Error(`save_mock_answer: ${error.message}`);
  return data as { ok: boolean; reason?: string };
}

/** Baholash va yakunlash. Qayta chaqirish xavfsiz (allaqachon yakunlangan bo'lsa o'zgarmaydi). */
export async function finishMock(userId: string, attemptId: string, opts: { notify?: boolean } = {}): Promise<{ ok: boolean }> {
  const admin = createSupabaseAdmin();
  const { data: attempt } = await admin
    .from("attempts")
    .select("id, user_id, mode, plan, finished_at, template_id")
    .eq("id", attemptId)
    .eq("user_id", userId)
    .eq("mode", "mock")
    .maybeSingle<{ id: string; plan: PlanItem[]; finished_at: string | null; template_id: number }>();
  if (!attempt) return { ok: false };
  if (attempt.finished_at) return { ok: true };

  const [{ data: template }, { data: answers }, { data: questions }] = await Promise.all([
    admin.from("exam_templates").select("raw_max, scale_max, grades").eq("id", attempt.template_id).single<Pick<Template, "raw_max" | "scale_max" | "grades">>(),
    admin.from("attempt_answers").select("question_id, response").eq("attempt_id", attemptId).returns<{ question_id: number; response: Response }[]>(),
    admin
      .from("questions")
      .select("id, type, payload, answer, document_id, documents(short_title)")
      .in("id", attempt.plan.map((p) => p.q))
      .returns<{ id: number; type: QuestionType; payload: Payload; answer: Answer; document_id: number | null; documents: { short_title: string } | null }[]>(),
  ]);
  if (!template || !questions) return { ok: false };

  const { results, score, breakdown } = evaluateMock(
    attempt.plan,
    questions.map((q) => ({ ...q, id: Number(q.id), docTitle: q.documents?.short_title ?? null })),
    new Map((answers ?? []).map((a) => [Number(a.question_id), a.response])),
    { ...template, raw_max: Number(template.raw_max), scale_max: Number(template.scale_max) },
  );

  const { data: fin, error } = await admin.rpc("finish_mock", {
    p_user: userId,
    p_attempt: attemptId,
    p_results: results,
    p_raw: score.raw,
    p_scaled: score.scaled,
    p_grade: score.grade,
    p_correct: score.correct,
    p_breakdown: breakdown,
  });
  if (error) throw new Error(`finish_mock: ${error.message}`);

  // Natijani botga yuborish — faqat birinchi marta yakunlanganda (parallel yakunlash ikki marta yubormaydi)
  if (!(fin as { already?: boolean } | null)?.already) {
    track(userId, "exam.submitted", { scaled_score: score.scaled, grade: score.grade ?? "none", is_auto: opts.notify === false });
  }
  if (!(fin as { already?: boolean } | null)?.already && opts.notify !== false) {
    await awardBadges(userId);
    // Natijani ulashish — referal havola bilan (do'st kelsa, ikkalasiga bonus)
    const share = await shareResultButton(
      userId,
      `Huquqdan milliy sertifikat formatidagi sinovda ${score.scaled}/75${score.grade ? ` (${score.grade})` : ""} oldim. Sen ham sinab ko'r — bepul 👇`,
    );
    await notifyUser(
      userId,
      mockResultMessage({ grade: score.grade, scaled: score.scaled, raw: score.raw, correct: score.correct, total: attempt.plan.length }),
      { text: "📊 Tahlilni ko'rish", path: `/app/imtihon/${attemptId}/natija` },
      share,
    );
    await flushReferralNotices();
  }
  return { ok: true };
}

/**
 * Kurs rejasidagi haftalik / modul testi — sertifikat formatida (45 topshiriq, 90 daqiqa, ko'chirishga qarshi himoya).
 * Savollar faqat shu hafta/modul hujjatlaridan; yetmasa — butun bazadan. Urinish vazifaga bog'lanadi (ustoz jurnali).
 */
/** Kurs testi (haftalik/modul) bo'yicha mavjud urinish — tasdiq ekranini o'tkazib yuborish uchun */
export async function existingCourseMock(userId: string, assignmentId: number): Promise<{ id: string; finished: boolean } | null> {
  const { data } = await createSupabaseAdmin().from("attempts").select("id, finished_at").eq("user_id", userId).eq("assignment_id", assignmentId)
    .eq("mode", "mock").order("started_at").limit(1).maybeSingle<{ id: string; finished_at: string | null }>();
  return data ? { id: data.id, finished: Boolean(data.finished_at) } : null;
}

export async function startCourseMock(userId: string, assignmentId: number): Promise<StartMockResult & { finished?: boolean }> {
  const admin = createSupabaseAdmin();
  const { data: asg } = await admin.from("assignments").select("id, group_id, kind, doc_numbers").eq("id", assignmentId)
    .maybeSingle<{ id: number; group_id: number; kind: string | null; doc_numbers: number[] | null }>();
  if (!asg) return { ok: false, reason: "not_found" };
  const { data: member } = await admin.from("group_members").select("user_id").eq("group_id", asg.group_id).eq("user_id", userId).maybeSingle();
  if (!member) return { ok: false, reason: "not_found" };

  // Boshlangan bo'lsa — davom etadi (yoki natija)
  const { data: existing } = await admin.from("attempts").select("id, finished_at").eq("user_id", userId).eq("assignment_id", assignmentId)
    .eq("mode", "mock").order("started_at").limit(1).maybeSingle<{ id: string; finished_at: string | null }>();
  if (existing) return { ok: true, id: existing.id, finished: Boolean(existing.finished_at) };

  const template = await getTemplate();
  if (!template) return { ok: false, reason: "template" };
  const nums = asg.doc_numbers ?? [];
  const { data: docs } = nums.length ? await admin.from("documents").select("id").in("number", nums) : { data: [] };
  const docIds = (docs ?? []).map((d) => Number(d.id));

  const load = async (onlyDocs: boolean) => {
    const out: PoolQuestion[] = [];
    for (let from = 0; ; from += 1000) {
      let q = admin.from("questions").select("id, type, difficulty, document_id").eq("status", "published").eq("pool", "practice");
      if (onlyDocs) q = q.in("document_id", docIds);
      const { data } = await q.range(from, from + 999).returns<{ id: number; type: QuestionType; difficulty: number; document_id: number | null }[]>();
      out.push(...(data ?? []).map((r) => ({ id: Number(r.id), type: r.type, difficulty: r.difficulty, documentId: r.document_id })));
      if (!data || data.length < 1000) break;
    }
    return out;
  };

  let plan: PlanItem[] | null = null;
  for (const onlyDocs of docIds.length ? [true, false] : [false]) {
    try {
      plan = buildMockPlan(await load(onlyDocs), template.blueprint);
      break;
    } catch (e) {
      if (!(e instanceof NotEnoughQuestions)) throw e;
    }
  }
  if (!plan) return { ok: false, reason: "questions" };

  const { data, error } = await admin.rpc("create_mock", { p_user: userId, p_template: template.id, p_plan: plan, p_monthly_limit: null });
  if (error) throw new Error(`create_mock: ${error.message}`);
  const r = data as { ok: boolean; id?: string; resumed?: boolean; reason?: "limit" | "template" };
  if (!r.ok || !r.id) return { ok: false, reason: r.reason ?? "server" };
  // Boshqa tugallanmagan sinov davom ettirilgan bo'lsa — uni vazifaga bog'lamaymiz (avval o'sha tugatiladi)
  if (!r.resumed) await admin.from("attempts").update({ assignment_id: assignmentId }).eq("id", r.id);
  return { ok: true, id: r.id };
}
