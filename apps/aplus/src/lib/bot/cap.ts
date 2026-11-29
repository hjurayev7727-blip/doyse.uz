// Bot xabarlari me'yori (egasi qarori 16.11): Doyse + A+ botlari birga bir odamga kuniga JAMI 3 ta; 22:00–08:00 (Toshkent) jim.
// Istisno (chegaraga kirmaydi, jim soatda ham boradi): seminar, to'lov (pay), guruh ishi (group); admin — ma'muriyat qo'lda yozgan xabar.
// Hisob — Doyse ko'prigida (ap.cap, apps/api xabarcap.mjs); ko'prik javob bermasa — A+ ning o'z kunlik hisobi (bot_notices «cap:» kalitlari).
import "server-only";
import { capAllow } from "@/lib/doyse-wallet";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type MsgKind = "info" | "seminar" | "pay" | "group" | "admin";
export const DAILY_CAP = 3;
const FREE: ReadonlySet<MsgKind> = new Set(["seminar", "pay", "group", "admin"]);

/** Toshkent soati 22:00–08:00 */
export function quietHour(now = new Date()): boolean {
  const h = Number(now.toLocaleString("en-GB", { timeZone: "Asia/Tashkent", hour: "2-digit", hour12: false })) % 24;
  return h >= 22 || h < 8;
}

/** Xabar yuborishga ruxsat (true bo'lsa — kunlik hisobga bittasi yozildi) */
export async function capTake(tg: number, kind: MsgKind = "info", now = new Date()): Promise<boolean> {
  if (FREE.has(kind)) return true;
  if (quietHour(now)) return false;
  const bridge = await capAllow(tg, kind).catch(() => null);
  if (bridge !== null) return bridge;
  const day = now.toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
  const db = createSupabaseAdmin();
  for (let i = 1; i <= DAILY_CAP; i++) {
    const { error } = await db.from("bot_notices").insert({ key: `cap:${tg}:${day}:${i}` });
    if (!error) return true;
    if (error.code !== "23505") return true;   // baza muammosi — xabarni to'xtatmaymiz (faqat takror kalit = band)
  }
  return false;
}
