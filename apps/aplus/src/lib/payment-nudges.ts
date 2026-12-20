import { track } from "@/lib/analytics";
import { capTake } from "@/lib/bot/cap";
import "server-only";
// Tugallanmagan to'lov (1 soat / 24 soat + QAYT10) va «chegirmaga 3 soat qoldi» eslatmalari. 09.10 qarori; SQL — migratsiya 090.
// /api/cron/tick har daqiqada chaqiradi (har 5 daqiqada ishlaydi). Hech qachon xato tashlamaydi.
import { BotApiError } from "@/lib/bot/api";
import { botApi } from "@/lib/bot/server";
import { markBotBlocked } from "@/lib/bot-blocked";
import { env } from "@/lib/env";
import { discountEndingText, isQuietHour, nudgeStartParam, paymentNudgeText, type EndingRow, type NudgeClaim, type NudgeRow } from "@/lib/payment-nudge-text";
import { paymeActive } from "@/lib/payme";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { startAppLink } from "@/lib/telegram";
import { DOYSE_BOT, ulashYoqilgan } from "@/lib/doyse-ulash";

export type CheckoutVia = "bot" | "card" | "payme" | "stars";

/** To'lov boshlandi: tarif tanlandi yoki Payme/Stars/karta oynasi ochildi (eslatma soati shundan hisoblanadi) */
export async function markCheckout(userId: string, kind: "premium" | "dars", ref: string, via: CheckoutVia): Promise<void> {
  // Dars ref = "guruh:variant" — guruh ID'si emas, faqat variant (oylik/kurs) yuboriladi
  track(userId, "checkout.started", { product: kind, plan: kind === "dars" ? ref.split(":")[1] ?? ref : ref, method: via });
  try {
    await createSupabaseAdmin().rpc("mark_checkout", { p_user: userId, p_kind: kind, p_ref: ref, p_via: via });
  } catch (e) {
    console.error("mark_checkout", (e as Error).message);
  }
}

const botName = () => env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot";

/** Yuborish; bloklagan bo'lsa — bot_enabled=false (boshqa yozilmaydi) */
async function send(userId: string, telegramId: number, html: string, button: string, param: string, url?: string): Promise<boolean> {
  const api = botApi();
  if (!api) return false;
  try {
    await api.sendMessage(telegramId, html, { reply_markup: { inline_keyboard: [[{ text: button, url: url ?? startAppLink(botName(), param) }]] } });
    return true;
  } catch (e) {
    if (e instanceof BotApiError && e.isBlocked) await markBotBlocked([telegramId], "payNudge");
    else console.error("payment nudge", (e as Error).message);
    return false;
  }
}

/** Doyse ilovasidagi yozilish sahifasi: BAHOR oqimlari — /bahor, boshqa guruhlar — /dars/yozilish */
export const doyseDarsLink = (title?: string | null) => `https://t.me/${DOYSE_BOT}?startapp=${/BAHOR/i.test(title ?? "") ? "bahor" : "dars__yozilish"}`;

/** To'lovni boshlab, to'lamaganlarga 1 soat va 24 soatlik eslatma (har qadam bir marta) */
export async function sendPaymentNudges(now = new Date()): Promise<number> {
  if (isQuietHour(now) || !botApi()) return 0;
  try {
    const admin = createSupabaseAdmin();
    const { data } = await admin.rpc("pay_nudge_due", { p_limit: 30 });
    if (!data?.length) return 0;
    const payme = await paymeActive().catch(() => false);
    let sent = 0;
    const ulash = ulashYoqilgan();
    for (const r of (data ?? []) as (NudgeRow & { user_id: string; telegram_id: number; ref: string })[]) {
      // 20.12 (A+ BAHOR 2027): A+ bot yopiq (DOYSE_ULASH=1) — faqat guruh (dars) to'lovi eslatmasi qoladi, tugma Doyse ilovasini ochadi
      // 24 soatlik qadam chegirma taklif qiladi — BAHOR narxlarini Sultan belgilagan, shuning uchun faqat 1 soatlik eslatma
      if (ulash && (r.kind !== "dars" || r.step !== "1h")) continue;
      if (!(await capTake(Number(r.telegram_id)))) continue;   // kunlik me'yor — keyingi safar (claim'dan oldin: qadam yo'qolmasin)
      const { data: claim } = await admin.rpc("claim_pay_nudge", { p_user: r.user_id, p_step: r.step });
      const c = claim as NudgeClaim | null;
      if (!c?.ok) continue;
      const m = paymentNudgeText(r, c, payme);
      const url = ulash ? doyseDarsLink(r.title) : undefined;
      if (await send(r.user_id, Number(r.telegram_id), m.html, m.button, nudgeStartParam(r.kind), url)) sent++;
    }
    return sent;
  } catch (e) {
    console.error("sendPaymentNudges", (e as Error).message);
    return 0;
  }
}

/** Faol chegirma tugashiga ≤ 3 soat qolganda — bitta eslatma */
export async function sendDiscountEndingReminders(now = new Date()): Promise<number> {
  if (isQuietHour(now) || !botApi()) return 0;
  try {
    const admin = createSupabaseAdmin();
    const { data } = await admin.rpc("discount_ending_due", { p_limit: 30 });
    if (!data?.length) return 0;
    const payme = await paymeActive().catch(() => false);
    let sent = 0;
    for (const r of (data ?? []) as (EndingRow & { user_id: string; telegram_id: number })[]) {
      if (!(await capTake(Number(r.telegram_id)))) continue;
      const { data: ok } = await admin.rpc("claim_discount_reminder", { p_user: r.user_id });
      if (!ok) continue;
      const m = discountEndingText(r, now, payme);
      if (await send(r.user_id, Number(r.telegram_id), m.html, m.button, nudgeStartParam(r.scope))) sent++;
    }
    return sent;
  } catch (e) {
    console.error("sendDiscountEndingReminders", (e as Error).message);
    return 0;
  }
}
