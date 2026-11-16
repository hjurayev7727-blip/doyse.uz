import "server-only";
// v7 AI sotuvchi (44-poll: 7, 19, 31): sovigan talabalarga qaytarish xabari. Har kuni 11:00–11:19 (Toshkent), har daqiqada kichik partiya.
// 1-kun — shablon, avtomatik. 3/7-kun — Sonnet qoralamasi support_leads ga (kind=reengage3/7) → operator /admin/lidlar da tasdiqlaydi
// (bittalab yoki «Hammasini yuborish»). AI hech qachon o'zi yubormaydi (Jarvis qoidasi).
import { capTake } from "@/lib/bot/cap";
import { z } from "zod";
import { parseStructured } from "@/lib/ai";
import { aiClient, logUsage } from "@/lib/ai-server";
import { staffChats } from "@/lib/admin-chat";
import { track } from "@/lib/analytics";
import { botApi } from "@/lib/bot/server";
import { activeDiscount } from "@/lib/discount";
import { daysUntil } from "@/lib/dates";
import { env } from "@/lib/env";
import { examDate } from "@/lib/exam-date";
import { readiness } from "@/lib/readiness";
import { day1Text, salesPrompt, type ReCtx } from "@/lib/reengage-text";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { startAppLink } from "@/lib/telegram";
import { topicStats, WEEKLY_MODEL } from "@/lib/weekly";

const db = () => createSupabaseAdmin();
type Cand = { user_id: string; telegram_id: number; full_name: string };

const tashkent = (now = new Date()) => new Date(now.toLocaleString("en-US", { timeZone: "Asia/Tashkent" }));
const today = (now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });

/** Bir marta: bot_notices kaliti egallanmasa — boshqa tick allaqachon qilgan */
async function claim(key: string): Promise<boolean> {
  const { error } = await db().from("bot_notices").insert({ key });
  return !error;
}

async function ctxOf(c: Cand, days: number): Promise<ReCtx> {
  const since = new Date(Date.now() - 60 * 86_400_000).toISOString();
  const [{ stats, all }, disc, exam] = await Promise.all([topicStats(c.user_id, since), activeDiscount(c.user_id).catch(() => null), examDate()]);
  const r = readiness(all);
  const weak = [...stats].sort((a, b) => a.pct - b.pct)[0]?.title ?? null;
  return {
    name: (c.full_name || "").split(" ")[0], days, pct: r?.pct ?? null, weak, examDays: daysUntil(exam),
    discount: disc && disc.scope !== "dars" ? { code: disc.code, pct: disc.pct, until: disc.until } : null,
  };
}

const Draft = z.object({ draft: z.string().min(10).max(1100), summary: z.string().min(3).max(280) });

async function day1(c: Cand) {
  if (!(await capTake(c.telegram_id))) return false;
  if (!(await claim(`re1:${c.user_id}:${today()}`))) return false;
  const api = botApi();
  if (!api) return false;
  const bot = env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot";
  try {
    await api.sendMessage(c.telegram_id, day1Text(await ctxOf(c, 1)), { reply_markup: { inline_keyboard: [[{ text: "▶️ 10 daqiqa mashq", url: startAppLink(bot, "mashq") }]] } });
    track(c.user_id, "reengage.sent", { day: 1 });
    return true;
  } catch {
    return false;
  }
}

async function draftFor(c: Cand, days: 3 | 7) {
  if (!(await claim(`re${days}:${c.user_id}:${today()}`))) return false;
  const client = aiClient();
  if (!client) return false;
  const ctx = await ctxOf(c, days);
  const res = await parseStructured(client, { ...salesPrompt(ctx), schema: Draft, effort: "low", maxTokens: 1500, model: WEEKLY_MODEL });
  if (!res.ok) return false;
  await logUsage(c.user_id, "reengage", res.usage).catch(() => {});
  const question = `${days} kun kirmadi · ${ctx.pct != null ? `${ctx.pct}%` : "ma'lumot kam"}${ctx.weak ? ` · zaif: ${ctx.weak}` : ""}${ctx.discount ? ` · −${ctx.discount.pct}% ${ctx.discount.code}` : ""}`;
  const { error } = await db().from("support_leads").insert({
    user_id: c.user_id, telegram_id: c.telegram_id, channel: "bot", name: c.full_name.slice(0, 200), question, summary: res.data.summary,
    temp: days === 3 ? "warm" : "cold", reason: "qaytarish", draft: res.data.draft, cta: "premium", kind: `reengage${days}`,
  });
  return !error;
}

/** Cron tick: 11:00–11:19 partiyalar, 11:20 — operatorga bitta xulosa xabari */
export async function runReengage(now = new Date()): Promise<{ d1: number; d3: number; d7: number } | null> {
  const t = tashkent(now);
  if (t.getHours() !== 11 || t.getMinutes() > 20) return null;
  if (t.getMinutes() === 20) {
    if (await claim(`re-sum:${today(now)}`)) {
      const { count } = await db().from("support_leads").select("id", { count: "exact", head: true }).in("kind", ["reengage3", "reengage7"])
        .eq("status", "pending").gte("created_at", new Date(Date.now() - 86_400_000).toISOString());
      const api = botApi();
      if (api && count) {
        for (const chat of await staffChats("support")) {
          await api.sendMessage(chat, `🔁 <b>Qaytarish xabarlari: ${count} ta qoralama tayyor</b>\n3 va 7 kun kirmagan talabalarga shaxsiy matn. Tekshirib, bittalab yoki «Hammasini yuborish» bilan jo‘nating.`, {
            reply_markup: { inline_keyboard: [[{ text: "📋 Lidlar → Qaytarish", url: `${env().NEXT_PUBLIC_SITE_URL}/admin/lidlar?f=qaytarish` }]] },
          }).catch(() => {});
        }
      }
    }
    return { d1: 0, d3: 0, d7: 0 };
  }
  const rpc = (d: number, n: number) => db().rpc("reengage_candidates", { p_days: d, p_limit: n }).then((r) => (r.data ?? []) as Cand[]);
  const [c1, c3, c7] = await Promise.all([rpc(1, 200), rpc(3, 200), rpc(7, 200)]);
  // Har daqiqada: 1-kun ≤ 20, 3/7-kun ≤ 4 tadan (AI) — bot_notices allaqachon ishlanganlarni o'tkazadi
  const pick = async (list: Cand[], d: number, n: number) => {
    const keys = list.map((c) => `re${d}:${c.user_id}:${today(now)}`);
    const { data } = keys.length ? await db().from("bot_notices").select("key").in("key", keys) : { data: [] };
    const done = new Set((data ?? []).map((r: { key: string }) => r.key));
    return list.filter((c, i) => !done.has(keys[i])).slice(0, n);
  };
  const [p1, p3, p7] = await Promise.all([pick(c1, 1, 20), pick(c3, 3, 4), pick(c7, 7, 4)]);
  const [r1, r3, r7] = await Promise.all([
    Promise.all(p1.map((c) => day1(c).catch(() => false))),
    Promise.all(p3.map((c) => draftFor(c, 3).catch(() => false))),
    Promise.all(p7.map((c) => draftFor(c, 7).catch(() => false))),
  ]);
  const n = (a: boolean[]) => a.filter(Boolean).length;
  return { d1: n(r1), d3: n(r3), d7: n(r7) };
}
