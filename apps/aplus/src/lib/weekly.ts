import "server-only";
// v7 (5, 9, 29, 30-poll): haftalik shaxsiy tahlil — yakshanba 20:00 (Toshkent), Sonnet 5.5. Bot DM: qisqa xulosa + Mini App tugmasi.
// Bepulda sahifada 1-zaif mavzu ochiq, qolgani xira (Premium). Talabaga «AI» so'zi ko'rsatilmaydi.
import { capTake } from "@/lib/bot/cap";
import { z } from "zod";
import { parseStructured } from "@/lib/ai";
import { aiClient, logUsage } from "@/lib/ai-server";
import { esc } from "@/lib/bot/api";
import { botApi } from "@/lib/bot/server";
import { env } from "@/lib/env";
import { readiness } from "@/lib/readiness";
import { track } from "@/lib/analytics";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { startAppLink } from "@/lib/telegram";
import { weeklyPrompt, weeklyMessage, type TopicStat, type WeeklyData } from "@/lib/weekly-text";

export const WEEKLY_MODEL = "claude-sonnet-5-5";

/** Joriy haftaning dushanbasi (Toshkent), YYYY-MM-DD */
export function weekStartOf(now = new Date()): string {
  const t = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Tashkent" }));
  t.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  return t.toLocaleDateString("en-CA");
}

/** Yakshanba 20:00–21:59 (Toshkent) — yuborish oynasi */
export function weeklyWindow(now = new Date()): boolean {
  const t = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Tashkent" }));
  return t.getDay() === 0 && t.getHours() >= 20 && t.getHours() < 22;
}

const Out = z.object({
  headline: z.string(),
  weak: z.array(z.object({ title: z.string(), pct: z.number(), why: z.string() })),
  strong: z.array(z.object({ title: z.string(), pct: z.number() })),
  plan: z.array(z.object({ day: z.string(), topic: z.string() })),
});

/** Mavzular bo'yicha natija (since dan beri). Haftalik tahlil va AI sotuvchi (qaytarish xabari) ishlatadi */
export async function topicStats(userId: string, since: string): Promise<{ stats: TopicStat[]; all: { title: string; answered: number; correct: number }[] }> {
  const admin = createSupabaseAdmin();
  const { data: ans } = await admin.from("attempt_answers").select("question_id, is_correct, attempts!inner(user_id)")
    .eq("attempts.user_id", userId).gte("answered_at", since).not("is_correct", "is", null).limit(2000)
    .returns<{ question_id: number; is_correct: boolean }[]>();
  const qids = [...new Set((ans ?? []).map((a) => Number(a.question_id)))];
  const { data: qs } = qids.length ? await admin.from("questions").select("id, topic_id").in("id", qids).returns<{ id: number; topic_id: number | null }[]>() : { data: [] };
  const tids = [...new Set((qs ?? []).map((q) => q.topic_id).filter((t): t is number => t != null))];
  const { data: ts } = tids.length ? await admin.from("topics").select("id, title").in("id", tids).returns<{ id: number; title: string }[]>() : { data: [] };
  const tOf = new Map((qs ?? []).map((q) => [Number(q.id), q.topic_id]));
  const name = new Map((ts ?? []).map((t) => [Number(t.id), t.title]));
  const agg = new Map<string, { answered: number; correct: number }>();
  for (const a of ans ?? []) {
    const t = name.get(Number(tOf.get(Number(a.question_id)))) ?? "Boshqa";
    const c = agg.get(t) ?? { answered: 0, correct: 0 };
    agg.set(t, { answered: c.answered + 1, correct: c.correct + (a.is_correct ? 1 : 0) });
  }
  const all = [...agg.entries()].map(([title, v]) => ({ title, ...v }));
  const stats = all.filter((s) => s.answered >= 3).map((s) => ({ title: s.title, answered: s.answered, pct: Math.round((100 * s.correct) / s.answered) }));
  return { stats, all };
}

/** Bitta talaba uchun hisobot: yaratadi, saqlaydi, botga yuboradi. Ikki tick bir vaqtda — birinchi «egallagan» ishlaydi */
export async function weeklyReportFor(u: { user_id: string; telegram_id: number; full_name: string }, week: string): Promise<boolean> {
  const admin = createSupabaseAdmin();
  const { data: claimed } = await admin.from("weekly_reports").insert({ user_id: u.user_id, week_start: week, data: {} }).select("user_id");
  if (!claimed?.length) return false;
  const { stats, all } = await topicStats(u.user_id, new Date(`${week}T00:00:00+05:00`).toISOString());
  const r = readiness(all);
  const client = aiClient();
  let data: WeeklyData = {
    headline: "Hafta yakunlandi", score: r?.score ?? null, next: r?.next ?? null,
    weak: [...stats].sort((a, b) => a.pct - b.pct).slice(0, 3).map((s) => ({ title: s.title, pct: s.pct, why: "" })),
    strong: [...stats].sort((a, b) => b.pct - a.pct).slice(0, 2).map((s) => ({ title: s.title, pct: s.pct })),
    plan: [],
  };
  if (client && stats.length) {
    const res = await parseStructured(client, { ...weeklyPrompt(u.full_name.split(" ")[0] || "", stats, r), schema: Out, effort: "low", maxTokens: 2000, model: WEEKLY_MODEL });
    if (res.ok) {
      data = { ...data, headline: res.data.headline, weak: res.data.weak.slice(0, 3), strong: res.data.strong.slice(0, 2), plan: res.data.plan.slice(0, 7) };
      await logUsage(u.user_id, "weekly", res.usage).catch(() => {});
    }
  }
  await admin.from("weekly_reports").update({ data }).eq("user_id", u.user_id).eq("week_start", week);
  const api = botApi();
  if (api && (await capTake(u.telegram_id))) {
    const bot = env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot";
    const { data: prem } = await admin.rpc("user_is_premium", { p_user: u.user_id });
    try {
      await api.sendMessage(u.telegram_id, weeklyMessage(esc(u.full_name.split(" ")[0] || ""), data, Boolean(prem)), {
        reply_markup: { inline_keyboard: [[{ text: "📊 To‘liq tahlil", url: startAppLink(bot, "haftalik") }]] },
      });
      await admin.from("weekly_reports").update({ sent_at: new Date().toISOString() }).eq("user_id", u.user_id).eq("week_start", week);
      track(u.user_id, "weekly.sent", { premium: Boolean(prem), score: data.score }, `weekly:${u.user_id}:${week}`);
    } catch {}
  }
  return true;
}

/** Cron tick: yakshanba 20:00–22:00 oralig'ida har daqiqada ≤ 6 talaba (parallel) */
export async function runWeeklyReports(now = new Date()): Promise<number> {
  if (!weeklyWindow(now)) return 0;
  const week = weekStartOf(now);
  const { data } = await createSupabaseAdmin().rpc("weekly_candidates", { p_week: week, p_limit: 6 });
  const rows = (data ?? []) as { user_id: string; telegram_id: number; full_name: string }[];
  const done = await Promise.all(rows.map((u) => weeklyReportFor(u, week).catch(() => false)));
  return done.filter(Boolean).length;
}
