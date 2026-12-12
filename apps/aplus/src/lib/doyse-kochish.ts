import "server-only";
// 12.12 (Sultan): «Hamma userlarini Doyse'ga o'tkaz, ularga endi biz shu yerdamiz deb Doyse'ga START bostirib ol».
// Har daqiqalik tick'da: app_settings.doyse_kochish = { on: true } bo'lsa, A+ botni ishlatganlarning har biriga BIR MARTA
// «A+ endi Doyse'da» xabari (YOPIQ_MATN + Doyse botini ochish tugmasi). Takror yo'q: bot_notices kaliti `kochish:<tg>`.
// Sinov: { on: true, faqat: [1912830573] } — faqat ro'yxatdagilarga. Hammaga: { on: true } (oxiriga yetganda on=false, done vaqti yoziladi).
// To'xtatish: { on: false } — qolganlar keyingi yoqishda davom etadi (cursor saqlanadi).
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { BotApiError, type BotApi } from "@/lib/bot/api";
import { YOPIQ_MATN, yopiqKb } from "@/lib/doyse-ulash";

export type Kochish = { on?: boolean; faqat?: number[]; cursor?: number; sent?: number; blocked?: number; failed?: number; done?: string };

const KEY = "doyse_kochish";
export const KOCHISH = { batch: 300, perSecond: 20, budgetMs: 15_000 }; // tick 60 s ichida GIPER ham ulgursin: daqiqasiga ≤ 300 xabar

export async function doyseKochish(api: BotApi | null, sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))): Promise<Kochish | null> {
  if (!api) return null;
  const db = createSupabaseAdmin();
  const { data: st } = await db.from("app_settings").select("value").eq("key", KEY).maybeSingle<{ value: Kochish }>();
  const v: Kochish = { ...(st?.value ?? {}) };
  if (!v.on) return null;
  let q = db.from("profiles").select("telegram_id").not("telegram_id", "is", null).eq("bot_enabled", true).is("blocked_at", null);
  q = v.faqat?.length ? q.in("telegram_id", v.faqat) : q.gt("telegram_id", v.cursor ?? 0);
  const { data: rows, error } = await q.order("telegram_id").limit(KOCHISH.batch).returns<{ telegram_id: number }[]>();
  if (error) throw new Error(`doyse_kochish: ${error.message}`);
  const t0 = Date.now();
  let n = 0;
  let last = v.cursor ?? 0;
  let finished = true;
  for (const r of rows ?? []) {
    if (Date.now() - t0 > KOCHISH.budgetMs) {
      finished = false;
      break;
    }
    const tg = Number(r.telegram_id);
    last = Math.max(last, tg);
    if ((await db.from("bot_notices").insert({ key: `kochish:${tg}` })).error) continue; // allaqachon yuborilgan
    try {
      await api.sendMessage(tg, YOPIQ_MATN, { reply_markup: { inline_keyboard: yopiqKb() } });
      v.sent = (v.sent ?? 0) + 1;
    } catch (e) {
      if (e instanceof BotApiError && e.retryAfter) {
        await db.from("bot_notices").delete().eq("key", `kochish:${tg}`); // keyingi daqiqada qayta
        last = tg - 1;
        finished = false;
        await sleep(e.retryAfter * 1000);
        break;
      }
      if (e instanceof BotApiError && e.isBlocked) {
        v.blocked = (v.blocked ?? 0) + 1;
        await db.from("profiles").update({ bot_enabled: false }).eq("telegram_id", tg);
      } else v.failed = (v.failed ?? 0) + 1;
    }
    if (++n % KOCHISH.perSecond === 0) await sleep(1000);
  }
  if (!v.faqat?.length) {
    v.cursor = last;
    if (finished && (rows?.length ?? 0) < KOCHISH.batch) Object.assign(v, { on: false, done: new Date().toISOString() });
  } else if (finished) Object.assign(v, { on: false, done: new Date().toISOString() });
  await db.from("app_settings").update({ value: v, updated_at: new Date().toISOString() }).eq("key", KEY);
  return v;
}

/**
 * Menyu tugmasi va bot tavsifi (B1, B8) — DOYSE_ULASH qiymati o'zgarganda bir marta (bot_notices `menyu:<qiymat>`), qo'lda skript shart emas.
 *  "1" — hammaga: menyu «Doyse’ni ochish» → mini.doyse.uz/aplus, tavsif «A+ endi Doyse ichida».
 *  "<tg>,<tg>" — sinov: faqat shu chatlarning menyu tugmasi Doyse'ga (setChatMenuButton chat_id).
 *  bo'sh/"0" — qaytarish: umumiy menyu va tavsif eskicha (A+ Huquq → huquq.doyse.uz/tg).
 */
export async function menyuSinx(api: BotApi | null, v: string | undefined = process.env.DOYSE_ULASH): Promise<string | null> {
  if (!api) return null;
  const s = (v ?? "").trim() || "0";
  const db = createSupabaseAdmin();
  const { data: oldin } = await db.from("bot_notices").select("key").like("key", "menyu:%").returns<{ key: string }[]>();
  if (oldin?.some((r) => r.key === `menyu:${s}`)) return null; // shu holat allaqachon qo'yilgan
  if (s === "0" && !oldin?.length) return null; // hech qachon yoqilmagan — eski sozlamaga tegilmaydi
  if ((await db.from("bot_notices").insert({ key: `menyu:${s}` })).error) return null; // parallel tick egalladi
  try {
    await qoy(api, s);
  } catch (e) {
    await db.from("bot_notices").delete().eq("key", `menyu:${s}`); // keyingi daqiqada qayta urinadi
    throw e;
  }
  // keyingi o'zgarishda (masalan, 1 → 0 → 1) qayta qo'yilsin: boshqa holat kalitlari o'chiriladi
  await db.from("bot_notices").delete().like("key", "menyu:%").neq("key", `menyu:${s}`);
  return s;
}

async function qoy(api: BotApi, s: string) {
  const { DOYSE_MINI } = await import("@/lib/doyse-ulash");
  const { BOT_DESCRIPTION, BOT_SHORT_DESCRIPTION } = await import("@/lib/bot/commands");
  const doyse = { type: "web_app", text: "Doyse’ni ochish", web_app: { url: `${DOYSE_MINI}/aplus` } };
  if (s === "1") {
    await api.call("setChatMenuButton", { menu_button: doyse });
    await api.call("setMyDescription", { description: YOPIQ_TAVSIF });
    await api.call("setMyShortDescription", { short_description: "A+ Huquq endi Doyse ichida · @doyse_uz_bot" });
    await api.call("setMyCommands", { commands: [{ command: "start", description: "Doyse’ga o‘tish" }] });
  } else if (s === "0") {
    const site = process.env.NEXT_PUBLIC_SITE_URL || "https://huquq.doyse.uz";
    const { BOT_COMMANDS } = await import("@/lib/bot/commands");
    await api.call("setChatMenuButton", { menu_button: { type: "web_app", text: "A+ Huquq", web_app: { url: `${site}/tg` } } });
    await api.call("setMyDescription", { description: BOT_DESCRIPTION });
    await api.call("setMyShortDescription", { short_description: BOT_SHORT_DESCRIPTION });
    await api.call("setMyCommands", { commands: BOT_COMMANDS });
  } else {
    for (const id of s.split(",").map(Number).filter((x) => x > 0)) await api.call("setChatMenuButton", { chat_id: id, menu_button: doyse });
  }
}

export const YOPIQ_TAVSIF = `A+ Huquq endi Doyse ichida 🎓

Natijalaringiz, Premium, coin va A+ guruhingiz Doyse’ga o‘tdi — hech narsa yo‘qolmadi.

Eslatmalar, kunlik vazifa va to‘lovlar endi @doyse_uz_bot da. START bosing 👇`;
