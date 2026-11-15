import { track } from "@/lib/analytics";
import "server-only";
import { z } from "zod";
import type { Profile } from "@/lib/auth";
import {
  gradeResponse,
  type Answer,
  type ClientQuestion,
  type Payload,
  type QuestionType,
  type Response,
} from "@/lib/questions";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { toScript, type Script } from "@/lib/translit";

/** Javob darhol tekshirilib ko'rsatiladigan rejimlar (sinov va musobaqada javob oshkor qilinmaydi) */
export const PRACTICE_MODES = ["practice", "review", "daily", "assignment"] as const;
export const isPracticeMode = (mode: string) => (PRACTICE_MODES as readonly string[]).includes(mode);

/** Bepul tarifda kuniga javob berish mumkin bo'lgan savollar */
/** Bepul tarif: kuniga shuncha mashq savoli (kunlik test bunga kirmaydi) — 2026-10-07: 20 → 10; 16.11 v8 (egasi): yana 20 */
export const FREE_DAILY_LIMIT = 20;
/** Kanal a'zosiga kuniga qo'shimcha bepul savol («4 ta sovg'a», 28.10) */
export const CHANNEL_DAILY_BONUS = 5;
export const PRACTICE_SIZE = 10;
/** Bepul tarifda kuniga duel urinishlari (duel bepul limitga kirmaydi — limitni chetlab o'tish yo'li bo'lmasin) */
export const DUEL_FREE_DAY = 3;
/** v8 (16.11): mavzu mashqida bir martada — Bepul 10, Premium 20 (VIP — cheklovsiz, narx DOYSE ichiga ulangach) */
export const practiceCap = (premium: boolean) => (premium ? 20 : 10);

export const QUESTION_COLUMNS = "id, type, stem, context, payload, difficulty";

/** Foydalanuvchi tanlagan yozuvga o'girish (kontent lotinda saqlanadi) */
export function localizeQuestion(q: ClientQuestion, script: Script): ClientQuestion {
  if (script === "latin") return q;
  const t = (s: string) => toScript(s, script);
  const p = q.payload as Record<string, unknown>;
  const payload = Object.fromEntries(
    Object.entries(p).map(([k, v]) => [k, Array.isArray(v) ? v.map((x) => (typeof x === "string" ? t(x) : x)) : v]),
  ) as Payload;
  return { ...q, stem: t(q.stem), context: q.context && t(q.context), payload };
}

const idx = z.number().int().min(0).max(30);
export const ResponseSchema: z.ZodType<Response> = z.union([
  z.object({ index: idx }),
  z.object({ indexes: z.array(idx).max(30) }),
  z.object({ map: z.array(z.number().int().min(-1).max(30)).max(30) }),
  z.object({ order: z.array(idx).max(30) }),
  z.object({ text: z.string().max(300) }),
]);

export type FailReason = "limit" | "finished" | "not_in_attempt" | "duplicate" | "not_found" | "invalid";

export type SubmitResult =
  | {
      ok: true;
      correct: boolean;
      score: number;
      answer: Answer;
      explanation: string | null;
      sourceNote: string | null;
      usedToday: number;
      limit: number | null;
    }
  | { ok: false; reason: FailReason };

/**
 * Javobni tekshiradi va yozadi. To'g'ri javob faqat yozish muvaffaqiyatli bo'lgandan keyin qaytariladi —
 * limitga yetgan yoki begona urinishga javob yuborgan foydalanuvchi javobni ko'ra olmaydi.
 */
export async function submitAnswer(opts: {
  userId: string;
  /** is_premium (foydalanuvchi sessiyasi bilan) — faqat migratsiya 097 qo'llanmagan bo'lsa chaqiriladi */
  premium: () => PromiseLike<boolean>;
  script: Script;
  attemptId: string;
  questionId: number;
  response: unknown;
  timeMs: number;
}): Promise<SubmitResult> {
  const parsed = ResponseSchema.safeParse(opts.response);
  if (!parsed.success) return { ok: false, reason: "invalid" };

  const admin = createSupabaseAdmin();
  type Q = { type: QuestionType; payload: Payload; answer: Answer; explanation: string | null; source_note: string | null };
  let q: Q;
  let limit: number | null = null;
  // Bitta chaqiruv: urinish egasi/rejimi, Premium, savol va bepul limit (migratsiya 097)
  const { data: prep, error: prepError } = await admin.rpc("answer_prep", {
    p_user: opts.userId, p_attempt: opts.attemptId, p_question: opts.questionId, p_free_limit: FREE_DAILY_LIMIT,
  });
  if (!prepError) {
    const p = prep as { ok: boolean; reason?: FailReason; limit: number | null } & Q;
    if (!p.ok) return { ok: false, reason: p.reason ?? "not_found" };
    q = p;
    limit = p.limit;
  } else {
    // Zaxira: 097 hali qo'llanmagan — eski yo'l, mustaqil so'rovlar parallel
    const [{ data: qd, error }, { data: att }, premium] = await Promise.all([
      admin.from("questions").select("type, payload, answer, explanation, source_note").eq("id", opts.questionId).eq("status", "published").maybeSingle<Q>(),
      admin.from("attempts").select("label, mode").eq("id", opts.attemptId).eq("user_id", opts.userId).maybeSingle<{ label: string | null; mode: string }>(),
      opts.premium(),
    ]);
    if (error || !qd) return { ok: false, reason: "not_found" };
    q = qd;
    // Bepul: kunlik test, diagnostika, blits, duel (16.11; kuniga DUEL_FREE_DAY ta — startDuel) va ustoz vazifasi limitsiz;
    // mashq/takrorlash — FREE_DAILY_LIMIT + bugun kunlik testda yechilganlar
    if (!premium && att && att.mode !== "daily" && att.mode !== "assignment" && att.label !== "diagnostic" && att.label !== "blitz" && att.label !== "duel") {
      const day0 = new Date(`${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" })}T00:00:00+05:00`).toISOString();
      const { data: daily } = await admin.from("attempts").select("id").eq("user_id", opts.userId).eq("mode", "daily").gte("started_at", day0).limit(1).maybeSingle<{ id: string }>();
      let dailyDone = 0;
      if (daily) {
        const { count } = await admin.from("attempt_answers").select("*", { count: "exact", head: true }).eq("attempt_id", daily.id);
        dailyDone = count ?? 0;
      }
      limit = FREE_DAILY_LIMIT + dailyDone;
    }
  }

  if (limit != null) {
    const { data: pr } = await admin.from("profiles").select("channel_member").eq("id", opts.userId).maybeSingle<{ channel_member: boolean | null }>();
    if (pr?.channel_member) limit += CHANNEL_DAILY_BONUS;
  }

  const grade = gradeResponse(q.type, q.payload, q.answer, parsed.data);
  const { data: rec, error: recError } = await admin.rpc("record_answer", {
    p_user: opts.userId,
    p_attempt: opts.attemptId,
    p_question: opts.questionId,
    p_response: parsed.data,
    p_correct: grade.correct,
    p_points: grade.score,
    p_time_ms: Math.max(0, Math.min(Math.round(opts.timeMs), 3_600_000)),
    p_limit: limit,
  });
  if (recError) throw new Error(`record_answer: ${recError.message}`);
  const r = rec as { ok: boolean; reason?: FailReason; used_today?: number };
  if (!r.ok) {
    // Bepul limitga birinchi marta yetganda — bir martalik shaxsiy taklif (fonda, javobni kechiktirmaydi)
    if (r.reason === "limit" && limit != null) {
      track(opts.userId, "limit.reached", { limit_type: "daily_questions", limit });
      const { limitOffer } = await import("@/lib/limit-offer");
      const task = limitOffer(opts.userId, limit).catch((e) => console.error("limitOffer", (e as Error).message));
      try { (await import("next/server")).after(() => task); } catch { /* so'rov kontekstidan tashqari */ }
    }
    return { ok: false, reason: r.reason ?? "not_found" };
  }

  const t = (s: string | null) => (s ? toScript(s, opts.script) : s);
  return {
    ok: true,
    correct: grade.correct,
    score: grade.score,
    answer: q.answer,
    explanation: t(q.explanation),
    sourceNote: t(q.source_note),
    usedToday: r.used_today ?? 0,
    limit,
  };
}

export function scriptOf(profile: Pick<Profile, "script">): Script {
  return profile.script === "cyrillic" ? "cyrillic" : "latin";
}
