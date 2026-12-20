import "server-only";
// 20.12.2026 (Sultan: «A+ boti ham bor-ku, o'zi xabar yubora oladi-ku»): A+ BAHOR 2027 sotuv e'loni @aplushuquq_bot foydalanuvchilariga
// BIR MARTA, kanal posti (22:00 Toshkent) bilan bir vaqtda. Matn va rasm kanaldagi tasdiqlangan post bilan bir xil (apps/api/src/kanalsotuv.mjs).
// Takror yo'q: bot_notices `bahor2012:<tg>`. Holat (cursor, sent, blocked, failed, done) — app_settings.bahor_xabar.
// To'xtatish: app_settings.bahor_xabar.value.stop = true.
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { BotApiError, type BotApi } from "@/lib/bot/api";

export type BahorXabar = { cursor?: number; sent?: number; blocked?: number; failed?: number; done?: string; stop?: boolean };

const KEY = "bahor_xabar";
export const BX = {
  dan: Date.parse("2026-12-20T17:00:00Z"),
  gacha: Date.parse("2026-12-21T19:00:00Z"),
  batch: 300,
  perSecond: 20,
  budgetMs: 15_000,
};
export const BX_RASM = "https://doyse.uz/rasm/kanal/bahor-sotuv-2012.jpg";
export const BX_MATN =
  "🏆 Bugungi ilk Doyse Yakshanba chempionati g'oliblari va barcha qatnashchilarni tabriklayman!\n\n<b>🔥 A+ BAHOR 2027 — SOTUV OCHILDI!</b>\n13-mart imtihoniga tayyorgarlikni bugundan boshlaymiz.\n\n📌 Tizim oddiy, nazorat qat'iy:\n• Har kuni 30 daqiqa tayyorgarlik\n• Har kuni Standart 20 yoki Turbo 40 savollik test\n• Yakshanba — 45 savollik imtihon sinovi\n• Haftasiga 2 ta jonli ma'ruza — shaxsan men bilan\n• Har kuni 21:00 da nazorat\nBarchasi Doyse ichida, bitta community'da 🚀\n\n💰 Asoschi narxi: oyiga 69 000 so'm (keyin 99 000). Faqat birinchi 100 kishiga!\n🎯 Imtihongacha to'liq paket — 179 000 so'm.\n\nAvval 5 daqiqalik bepul test: sertifikatdan necha ball olasiz?\n👇 Pastdagi tugma orqali testni ishlab, joyingizni band qiling!";
export const BX_KB = { inline_keyboard: [[{ text: "🎯 Testni ishlash va joy band qilish", url: "https://t.me/doyse_uz_bot?startapp=bahor" }]] };

export async function bahorXabar(api: BotApi | null, t = Date.now(), sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))): Promise<BahorXabar | null> {
  if (!api || t < BX.dan || t >= BX.gacha) return null;
  const db = createSupabaseAdmin();
  const { data: st } = await db.from("app_settings").select("value").eq("key", KEY).maybeSingle<{ value: BahorXabar }>();
  const v: BahorXabar = { ...(st?.value ?? {}) };
  if (v.done || v.stop) return null;
  const { data: rows, error } = await db
    .from("profiles")
    .select("telegram_id")
    .not("telegram_id", "is", null)
    .eq("bot_enabled", true)
    .is("blocked_at", null)
    .gt("telegram_id", v.cursor ?? 0)
    .order("telegram_id")
    .limit(BX.batch)
    .returns<{ telegram_id: number }[]>();
  if (error) throw new Error(`bahor_xabar: ${error.message}`);
  const t0 = Date.now();
  let n = 0;
  let last = v.cursor ?? 0;
  let finished = true;
  for (const r of rows ?? []) {
    if (Date.now() - t0 > BX.budgetMs) {
      finished = false;
      break;
    }
    const tg = Number(r.telegram_id);
    if ((await db.from("bot_notices").insert({ key: `bahor2012:${tg}` })).error) {
      last = Math.max(last, tg);
      continue; // allaqachon yuborilgan
    }
    try {
      await api.call("sendPhoto", { chat_id: tg, photo: BX_RASM, caption: BX_MATN, parse_mode: "HTML", reply_markup: BX_KB });
      v.sent = (v.sent ?? 0) + 1;
    } catch (e) {
      if (e instanceof BotApiError && e.retryAfter) {
        await db.from("bot_notices").delete().eq("key", `bahor2012:${tg}`); // keyingi daqiqada qayta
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
    if (++n % BX.perSecond === 0) await sleep(1000);
  }
  v.cursor = last;
  if (finished && (rows?.length ?? 0) < BX.batch) v.done = new Date().toISOString();
  await db.from("app_settings").upsert({ key: KEY, value: v, updated_at: new Date().toISOString() }, { onConflict: "key" });
  return v;
}
