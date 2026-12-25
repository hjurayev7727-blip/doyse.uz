import "server-only";
// 25.12.2026 (Sultan: «Botlardan ham instagramda kuzatib boring va bonuslarga ega chiqing degan xabarlar yubor»):
// @aplushuquq_bot foydalanuvchilariga BIR MARTA, deploydan keyin (Doyse bot bilan bir vaqtda, apps/api/src/botinsta.mjs).
// Namuna — bahor-xabar.ts. Takror yo'q: bot_notices `insta2512:<tg>`. Holat — app_settings.insta_xabar. To'xtatish: value.stop = true.
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { BotApiError, type BotApi } from "@/lib/bot/api";

export type InstaXabar = { cursor?: number; sent?: number; blocked?: number; failed?: number; done?: string; stop?: boolean };

const KEY = "insta_xabar";
export const IX = {
  dan: Date.parse("2026-12-25T17:00:00Z"), // 25.12 22:18 Sultan: «botdan ham hozir yubor» — ovozsiz (jim soat)
  gacha: Date.parse("2026-12-26T06:00:00Z"),
  batch: 300,
  perSecond: 20,
  budgetMs: 15_000,
};
export const IX_INSTA = "https://www.instagram.com/doyse.uz";
export const IX_MATN =
  "📸 <b>Doyse endi Instagramda!</b>\n\nHuquqdan qisqa videodarslar, imtihon sirlari va test tahlillari.\n\nKuzatib boring va <b>+3 kun Premium</b> bonusini bepul oling 🎁";
export const IX_KB = {
  inline_keyboard: [
    [{ text: "📸 Instagramda kuzatish", url: IX_INSTA }],
    [{ text: "🎁 Bonusni olish", url: "https://t.me/doyse_uz_bot?startapp=instagram" }],
  ],
};

export async function instaXabar(api: BotApi | null, t = Date.now(), sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))): Promise<InstaXabar | null> {
  if (!api || t < IX.dan || t >= IX.gacha) return null;
  const db = createSupabaseAdmin();
  const { data: st } = await db.from("app_settings").select("value").eq("key", KEY).maybeSingle<{ value: InstaXabar }>();
  const v: InstaXabar = { ...(st?.value ?? {}) };
  if (v.done || v.stop) return null;
  const { data: rows, error } = await db
    .from("profiles")
    .select("telegram_id")
    .not("telegram_id", "is", null)
    .eq("bot_enabled", true)
    .is("blocked_at", null)
    .gt("telegram_id", v.cursor ?? 0)
    .order("telegram_id")
    .limit(IX.batch)
    .returns<{ telegram_id: number }[]>();
  if (error) throw new Error(`insta_xabar: ${error.message}`);
  const t0 = Date.now();
  let n = 0;
  let last = v.cursor ?? 0;
  let finished = true;
  for (const r of rows ?? []) {
    if (Date.now() - t0 > IX.budgetMs) {
      finished = false;
      break;
    }
    const tg = Number(r.telegram_id);
    if ((await db.from("bot_notices").insert({ key: `insta2512:${tg}` })).error) {
      last = Math.max(last, tg);
      continue; // allaqachon yuborilgan
    }
    try {
      await api.call("sendMessage", { chat_id: tg, text: IX_MATN, parse_mode: "HTML", disable_web_page_preview: true, disable_notification: true, reply_markup: IX_KB });
      v.sent = (v.sent ?? 0) + 1;
    } catch (e) {
      if (e instanceof BotApiError && e.retryAfter) {
        await db.from("bot_notices").delete().eq("key", `insta2512:${tg}`); // keyingi daqiqada qayta
        finished = false;
        await sleep(Math.min(e.retryAfter, 10) * 1000);
        break;
      }
      if (e instanceof BotApiError && e.isBlocked) {
        v.blocked = (v.blocked ?? 0) + 1;
        await db.from("profiles").update({ bot_enabled: false }).eq("telegram_id", tg);
      } else v.failed = (v.failed ?? 0) + 1;
    }
    last = Math.max(last, tg);
    if (++n % IX.perSecond === 0) await sleep(1000);
  }
  v.cursor = last;
  if (finished && (rows?.length ?? 0) < IX.batch) v.done = new Date().toISOString();
  await db.from("app_settings").upsert({ key: KEY, value: v, updated_at: new Date().toISOString() }, { onConflict: "key" });
  return v;
}
