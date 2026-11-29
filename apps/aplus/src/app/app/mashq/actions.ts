"use server";
import { revalidatePath } from "next/cache";
import { track } from "@/lib/analytics";
import { redirect } from "next/navigation";
import { z } from "zod";
import { aiExplain, aiRegrade } from "@/lib/ai-server";
import { awardBadges } from "@/lib/contest-server";
import { requireUser } from "@/lib/auth";
import { existingCourseMock } from "@/lib/mock-server";
import { notifyAdminsReport, notifyUser } from "@/lib/bot/server";
import { isPracticeMode, PRACTICE_SIZE, practiceCap, scriptOf, submitAnswer, type SubmitResult } from "@/lib/practice";
import { toScript } from "@/lib/translit";
import { COIN_PRICE, earnCoins, isWallet, spendCoins } from "@/lib/doyse-wallet";
import { pairNudge, settleDuel } from "@/lib/social";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** Ketma-ket bosilganda (sekin internet) yangi urinish yaratilmasin: 90 soniya ichidagi tugallanmagan urinishga qaytaramiz */
async function recentOpenAttempt(userId: string, mode: string, label: string | null): Promise<string | null> {
  let q = createSupabaseAdmin().from("attempts").select("id").eq("user_id", userId).eq("mode", mode).is("finished_at", null)
    .gt("started_at", new Date(Date.now() - 90_000).toISOString());
  q = label === null ? q.is("label", null) : q.eq("label", label);
  const { data } = await q.order("started_at", { ascending: false }).limit(1).maybeSingle<{ id: string }>();
  return data?.id ?? null;
}

/** Mavzu (yoki modul) bo'yicha yangi mashq — katalogdagi forma */
export async function startPractice(form: FormData) {
  const { supabase, userId } = await requireUser();
  const slug = z.string().regex(/^[a-z0-9-]{1,80}$/).safeParse(form.get("slug"));
  if (!slug.success) redirect("/app/mashq");

  const { data: topic } = await supabase.from("topics").select("id").eq("slug", slug.data).maybeSingle<{ id: number }>();
  if (!topic) redirect("/app/mashq?xato=mavzu");
  // v8: savol soni slayderdan; chegara tarifga qarab (mijozga ishonilmaydi)
  const want = z.coerce.number().int().min(1).max(200).safeParse(form.get("n"));
  const { data: premium } = await supabase.rpc("is_premium");
  const n = Math.min(want.success ? want.data : PRACTICE_SIZE, practiceCap(Boolean(premium)));

  // 09.10: _once — bir vaqtdagi ikki so'rov (ikki marta tegish) bitta urinishga tushadi (migratsiya 079)
  const { data: attemptId, error } = await createSupabaseAdmin().rpc("start_practice_once", {
    p_user: userId,
    p_topic: topic.id,
    p_n: n,
  });
  if (error) redirect(`/app/mashq?xato=${/no_questions/.test(error.message) ? "bosh" : "server"}`);
  track(userId, "practice.started", { mode: "topic" });
  redirect(`/app/mashq/s/${attemptId as string}`);
}

/** Aqlli mashq: tizim zaif mavzuni va mos qiyinlikni o'zi tanlaydi */
export async function startSmart() {
  const { userId } = await requireUser();
  const open = await recentOpenAttempt(userId, "practice", "smart");
  if (open) redirect(`/app/mashq/s/${open}`);
  const { data, error } = await createSupabaseAdmin().rpc("start_smart_once", { p_user: userId, p_n: PRACTICE_SIZE });   // 09.10: bir vaqtdagi so'rovlar — bitta urinish
  const r = data as { ok: boolean; id?: string } | null;
  if (error || !r?.ok || !r.id) redirect("/app/mashq?xato=server");
  track(userId, "practice.started", { mode: "smart" });
  redirect(`/app/mashq/s/${r.id}`);
}

/**
 * Diagnostikani yengil boshlash: hali javob berilmagan bo'lsa, eng qisqa 3 ta oddiy (single) savol oldinga.
 * Ma'lumot (07.10): 65 kishi birinchi savolda, 48 kishi 1–3-savolda tashlab ketgan; o'rtacha savol 242 belgi.
 */
async function easyStart(attemptId: string) {
  const admin = createSupabaseAdmin();
  const { count } = await admin.from("attempt_answers").select("*", { count: "exact", head: true }).eq("attempt_id", attemptId);
  if (count) return;
  const { data: a } = await admin.from("attempts").select("question_ids").eq("id", attemptId).maybeSingle<{ question_ids: number[] }>();
  if (!a?.question_ids?.length) return;
  const { data: qs } = await admin.from("questions").select("id, type, stem, context").in("id", a.question_ids)
    .returns<{ id: number; type: string; stem: string; context: string | null }[]>();
  const len = new Map((qs ?? []).map((q) => [q.id, q.type === "single" ? q.stem.length + (q.context?.length ?? 0) : Infinity]));
  const easy = [...a.question_ids].sort((x, y) => (len.get(Number(x)) ?? Infinity) - (len.get(Number(y)) ?? Infinity)).slice(0, 3);
  const rest = a.question_ids.filter((q) => !easy.includes(q));
  await admin.from("attempts").update({ question_ids: [...easy, ...rest] }).eq("id", attemptId);
}

/** Diagnostika: 12 savol, 5 soha — kunlik limitga kirmaydi */
export async function startDiagnostic() {
  const { userId } = await requireUser();
  const open = await recentOpenAttempt(userId, "practice", "diagnostic");
  if (open) redirect(`/app/mashq/s/${open}`);
  const admin = createSupabaseAdmin();
  const { data, error } = await admin.rpc("start_diagnostic", { p_user: userId });
  if (error) redirect("/app?xato=diagnostika");
  await easyStart(data as string).catch(() => {});
  track(userId, "practice.started", { mode: "diagnostic" });
  redirect(`/app/mashq/s/${data as string}`);
}

export async function answerQuestion(attemptId: string, questionId: number, response: unknown, timeMs: number): Promise<SubmitResult> {
  const { supabase, userId, profile } = await requireUser();
  if (!z.uuid().safeParse(attemptId).success || !Number.isSafeInteger(questionId)) return { ok: false, reason: "invalid" };
  return submitAnswer({
    userId,
    premium: () => supabase.rpc("is_premium").then(({ data }) => Boolean(data)),
    script: scriptOf(profile),
    attemptId,
    questionId,
    response,
    timeMs: Number(timeMs) || 0,
  });
}

export async function finishPractice(attemptId: string) {
  const { userId, profile } = await requireUser();
  if (!z.uuid().safeParse(attemptId).success) redirect("/app/mashq");
  const admin = createSupabaseAdmin();
  const { data: done, error } = await admin.rpc("finish_attempt", { p_user: userId, p_attempt: attemptId });
  if (error) redirect("/app/mashq");
  let trial = false;
  const fin = done as { label?: string | null; mode?: string; correct_count?: number | null; question_ids?: unknown[] | null } | null;
  const total = fin?.question_ids?.length ?? 0;
  track(userId, "practice.completed", {
    mode: fin?.label === "diagnostic" ? "diagnostic" : fin?.label === "blitz" ? "blits" : fin?.label ?? fin?.mode ?? "practice",
    total,
    correct_count: fin?.correct_count ?? 0,
    score_pct: total ? Math.round(((fin?.correct_count ?? 0) / total) * 100) : 0,
  }, `practice:${attemptId}`);
  if (fin?.label === "diagnostic") {
    const { data: first } = await admin.from("profiles").update({ diagnostic_at: new Date().toISOString() }).eq("id", userId).is("diagnostic_at", null).select("id");
    // 09.10 (o'sish v2, poll #4): birinchi diagnostikadan keyin — hech qachon sinov olmagan va Premium'i yo'qlarga 3 kun Premium (bir marta;
    // start_trial o'zi tekshiradi: trial_used_at, faol obuna, Premium guruh)
    if (first?.length) {
      const { data: t } = await admin.rpc("start_trial", { p_user: userId });
      trial = Boolean((t as { ok?: boolean } | null)?.ok);
      if (trial) track(userId, "trial.started", { trigger: "auto_diagnostic", days: 3, $set: { plan_status: "trial" } });
    }
  }
  await awardBadges(userId);
  // v8: to'g'ri javob — 1 tanga (Doyse hamyoni, urinishga bir marta); duel — natija va g'olibga tanga
  const tg = profile.telegram_id;
  const [coins] = await Promise.all([
    (fin?.correct_count ?? 0) > 0 ? earnCoins(userId, tg, fin?.correct_count ?? 0, `att_${attemptId.replace(/-/g, "")}`).catch(() => 0) : 0,
    pairNudge(userId, (u, html) => notifyUser(u, html, { text: "🎯 Mashq", path: "/app/mashq" })).catch(() => null),
    fin?.label === "duel" ? settleDuel(attemptId, (t, n, key, u) => earnCoins(u, t, n, key), (u, html, path) => notifyUser(u, html, { text: "⚔️ Natija", path })).catch(() => null) : null,
  ]);
  revalidatePath("/app"); // Bosh reja yangilansin (mijoz keshi, staleTimes)
  // «+N tanga» natijada faqat haqiqatan berilgan bo'lsa (Doyse profili yo'q / ko'prik yiqilgan — ko'rsatilmaydi)
  const q = [trial ? "sinov=1" : "", coins ? `tanga=${coins}` : ""].filter(Boolean).join("&");
  redirect(`/app/mashq/s/${attemptId}/natija${q ? `?${q}` : ""}`);
}

const ReportInput = z.object({
  questionId: z.number().int().positive(),
  message: z.string().trim().min(3, "Kamida 3 ta belgi").max(1000),
});

export async function reportQuestion(questionId: number, message: string): Promise<{ ok: boolean; message: string }> {
  const { supabase, userId } = await requireUser();
  const input = ReportInput.safeParse({ questionId, message });
  if (!input.success) return { ok: false, message: input.error.issues[0]?.message ?? "Noto'g'ri ma'lumot" };
  // RLS: faqat o'z nomidan va faqat question_id, user_id, message ustunlari
  const { error } = await supabase
    .from("reports")
    .insert({ question_id: input.data.questionId, user_id: userId, message: input.data.message });
  if (error) return { ok: false, message: "Yuborib bo'lmadi" };
  // Adminlarga darhol xabar (tasdiqlash tugmalari bilan)
  const { data: rep } = await createSupabaseAdmin().from("reports").select("id").eq("user_id", userId).eq("question_id", input.data.questionId)
    .order("created_at", { ascending: false }).limit(1).maybeSingle<{ id: number }>();
  if (rep) await notifyAdminsReport(rep.id);
  return { ok: true, message: "Rahmat! Ekspert tekshiradi — xato tasdiqlansa, botga xabar keladi." };
}

/** Xatolar ustida ishlash — muddati kelgan savollar */
export async function startReview() {
  const { userId } = await requireUser();
  const open = await recentOpenAttempt(userId, "review", null);
  if (open) redirect(`/app/mashq/s/${open}`);
  const { data, error } = await createSupabaseAdmin().rpc("start_review", { p_user: userId, p_n: PRACTICE_SIZE });
  if (error) redirect(`/app/takrorlash?xato=${/no_questions/.test(error.message) ? "bosh" : "server"}`);
  track(userId, "practice.started", { mode: "review" });
  redirect(`/app/mashq/s/${data as string}`);
}

/** Blits: 10 savol × 30 soniya — bepulda kuniga 1 marta */
export async function startBlitz() {
  const { supabase, userId } = await requireUser();
  const { data: premium } = await supabase.rpc("is_premium");
  const { data } = await createSupabaseAdmin().rpc("start_blitz", { p_user: userId, p_premium: Boolean(premium) });
  const r = data as { ok: boolean; id?: string; reason?: string } | null;
  if (r?.ok && r.id) track(userId, "practice.started", { mode: "blits" });
  else if (r?.reason === "limit") track(userId, "limit.reached", { limit_type: "blits", limit: 1 });
  if (r?.ok && r.id) redirect(`/app/mashq/s/${r.id}`);
  redirect(`/app/mashq?xato=${r?.reason === "limit" ? "blits" : "server"}`);
}

/** Kunlik test — kuniga bitta, hamma uchun bir xil 10 savol */
export async function startDaily() {
  const { userId } = await requireUser();
  const { data, error } = await createSupabaseAdmin().rpc("start_daily", { p_user: userId });
  if (error) redirect("/app?xato=kunlik");
  track(userId, "practice.started", { mode: "daily" });
  redirect(`/app/mashq/s/${data as string}`);
}

/** O'qituvchi bergan vazifa — bitta urinish (qayta bosilsa davom etadi yoki natijani ko'rsatadi) */
export async function startAssignment(form: FormData) {
  const { userId } = await requireUser();
  const id = z.coerce.number().int().positive().safeParse(form.get("id"));
  if (!id.success) redirect("/app");
  // Kurs rejasidagi haftalik / modul testi — sertifikat formatida (sinov imtihoni oynasi)
  const { data: asg } = await createSupabaseAdmin().from("assignments").select("kind").eq("id", id.data).maybeSingle<{ kind: string | null }>();
  if (asg?.kind === "haftalik" || asg?.kind === "modul") {
    // Taymer faqat tasdiqdan keyin boshlanadi (boshlangan bo'lsa — davom etadi)
    const ex = await existingCourseMock(userId, id.data);
    redirect(ex ? (ex.finished ? `/app/imtihon/${ex.id}/natija` : `/app/imtihon/${ex.id}`) : `/app/imtihon/boshlash/${id.data}`);
  }
  const { data } = await createSupabaseAdmin().rpc("start_assignment", { p_user: userId, p_assignment: id.data });
  const r = data as { ok: boolean; id?: string; reason?: string } | null;
  redirect(r?.ok && r.id ? `/app/mashq/s/${r.id}` : `/app?xato=${r?.reason === "overdue" ? "vazifa_muddat" : "vazifa"}`);
}

export async function askAiRegrade(attemptId: string, questionId: number) {
  const { supabase, userId, profile } = await requireUser();
  if (!z.uuid().safeParse(attemptId).success || !Number.isSafeInteger(questionId)) return { ok: false as const, message: "Noto'g'ri so'rov" };
  const { data: premium } = await supabase.rpc("is_premium");
  return aiRegrade(userId, Boolean(premium), attemptId, questionId, scriptOf(profile));
}

export async function askAiExplain(attemptId: string, questionId: number, question: string) {
  const { supabase, userId, profile } = await requireUser();
  if (!z.uuid().safeParse(attemptId).success || !Number.isSafeInteger(questionId)) return { ok: false as const, message: "Noto'g'ri so'rov" };
  const { data: premium } = await supabase.rpc("is_premium");
  return aiExplain(userId, Boolean(premium), attemptId, questionId, String(question ?? "").slice(0, 500), scriptOf(profile));
}

/**
 * v8 jokerlari (faqat mashq rejimlarida, javob berilmagan savolga): 50/50 — ikkita noto'g'ri variant; «Modda» — manba qatori.
 * Mashqda javob baribir darhol ochiladi — sinov/musobaqa sirini ochmaydi. Urinishda har turdan birinchisi bepul,
 * keyingisi tangaga (Doyse hamyoni: 50/50 — 10, Modda — 15; mini6.mjs JK bilan bir xil).
 */
type JokerRes = { gone?: number[]; hint?: string | null; err?: string; coin?: number; next: number };
async function jokerTarget(attemptId: string, questionId: number) {
  const { userId, profile } = await requireUser();
  if (!z.uuid().safeParse(attemptId).success || !Number.isSafeInteger(questionId)) return null;
  const admin = createSupabaseAdmin();
  const { data: a } = await admin.from("attempts").select("mode, label, question_ids, finished_at").eq("id", attemptId).eq("user_id", userId)
    .maybeSingle<{ mode: string; label: string | null; question_ids: number[]; finished_at: string | null }>();
  // duelda jokerlar yo'q — tangaga aniq javob sotib olinmasin
  if (!a || a.finished_at || a.label === "duel" || !isPracticeMode(a.mode) || !a.question_ids.map(Number).includes(questionId)) return null;
  const { count } = await admin.from("attempt_answers").select("*", { count: "exact", head: true }).eq("attempt_id", attemptId).eq("question_id", questionId);
  if (count) return null;
  const { data: q } = await admin.from("questions").select("type, payload, answer, source_note").eq("id", questionId).maybeSingle<{
    type: string; payload: { options?: string[] }; answer: { index?: number }; source_note: string | null }>();
  return q ? { q, script: scriptOf(profile), tg: profile.telegram_id } : null;
}

/**
 * Joker: savolga bog'lab atomar olinadi (joker_take, migratsiya 115) — urinishda har turdan birinchisi bepul, keyingisi tanga.
 * Shu savolga qayta chaqirilsa — saqlangan natija, qayta to'lovsiz. Tanga yechilmasa — ishlatish bekor qilinadi.
 */
async function takeJoker(attemptId: string, questionId: number, kind: "50" | "mod", tg: number | null, gone: number[] | null):
  Promise<{ ok: true; gone: number[] | null; coin?: number; next: number } | { ok: false; err: string }> {
  const admin = createSupabaseAdmin();
  const price = kind === "50" ? COIN_PRICE.joker50 : COIN_PRICE.jokerMod;
  const { data, error } = await admin.rpc("joker_take", { p_attempt: attemptId, p_question: questionId, p_kind: kind, p_gone: gone });
  if (error || !data) return { ok: false, err: "retry" };
  const r = data as { again: boolean; seq: number; gone: number[] | null; paid: boolean };
  if (r.again) return r.paid ? { ok: true, gone: r.gone, next: price } : { ok: false, err: "retry" };
  if (r.paid) return { ok: true, gone: r.gone, next: price };
  const w = await spendCoins(tg, price, `jk_${attemptId.replace(/-/g, "")}_${kind}_${r.seq}`);
  const use = admin.from("attempt_joker_uses");
  if (!isWallet(w)) {
    await use.delete().eq("attempt_id", attemptId).eq("question_id", questionId).eq("kind", kind);
    return { ok: false, err: w.err };
  }
  await use.update({ paid: true }).eq("attempt_id", attemptId).eq("question_id", questionId).eq("kind", kind);
  return { ok: true, gone: r.gone, coin: w.coin, next: price };
}

export async function jokerFifty(attemptId: string, questionId: number): Promise<JokerRes> {
  const t = await jokerTarget(attemptId, questionId);
  const opts = t?.q.payload.options?.length ?? 0;
  const right = t?.q.answer.index;
  if (!t || !["single", "fill_blank", "case"].includes(t.q.type) || right == null || opts < 3) return { err: "arg", next: COIN_PRICE.joker50 };
  const wrong = Array.from({ length: opts }, (_, i) => i).filter((i) => i !== right);
  const pick = wrong.sort(() => Math.random() - 0.5).slice(0, Math.min(2, opts - 2));
  const p = await takeJoker(attemptId, questionId, "50", t.tg, pick);
  if (!p.ok) return { err: p.err, next: COIN_PRICE.joker50 };
  return { gone: p.gone ?? pick, coin: p.coin, next: p.next };
}

export async function jokerSource(attemptId: string, questionId: number): Promise<JokerRes> {
  const t = await jokerTarget(attemptId, questionId);
  if (!t?.q.source_note) return { err: "arg", next: COIN_PRICE.jokerMod };
  const p = await takeJoker(attemptId, questionId, "mod", t.tg, null);
  if (!p.ok) return { err: p.err, next: COIN_PRICE.jokerMod };
  return { hint: toScript(t.q.source_note, t.script), coin: p.coin, next: p.next };
}
