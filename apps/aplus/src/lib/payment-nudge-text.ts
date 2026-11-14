// Tugallanmagan to'lov va chegirma eslatmalari — sof funksiyalar (cron va testlar ishlatadi). 09.10 qarori.
import { esc } from "@/lib/bot/api";

export const COMEBACK_PCT = 10;

export type NudgeRow = {
  full_name: string; step: "1h" | "24h"; kind: "premium" | "dars"; via: "bot" | "card" | "payme" | "stars" | null;
  title: string | null; price_uzs: number | null;
};
export type NudgeClaim = { ok: boolean; offer?: boolean; until?: string };
export type EndingRow = { full_name: string; pct: number; scope: "all" | "premium" | "dars" | null; until: string };

const sum = (n: number) => `${new Intl.NumberFormat("ru-RU").format(n).replace(/\s/g, " ")} so‘m`;
const first = (full: string) => esc(full.split(" ")[0] || "do‘st");
/** SQL public.discounted bilan bir xil yaxlitlash (1000 so'mgacha) */
export const withPct = (price: number, pct: number) => Math.round((price * (100 - pct)) / 100 / 1000) * 1000;
const clock = (iso: string) => new Date(iso).toLocaleTimeString("uz-UZ", { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit", hour12: false });
const when = (iso: string) => new Date(iso).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false });

/** Jim soatlar: 22:00–08:00 (Toshkent) — bu vaqtda shaxsiy eslatma yuborilmaydi */
export function isQuietHour(d: Date = new Date()): boolean {
  const h = Number(d.toLocaleString("en-GB", { timeZone: "Asia/Tashkent", hour: "2-digit", hour12: false }));
  return h < 8 || h >= 22;
}

/** Mini App sahifasi (startapp): Dars — /app/dars, qolgani — /app/premium */
export const nudgeStartParam = (kind: "premium" | "dars" | "all" | null) => (kind === "dars" ? "dars" : "premium");

/** Payme — asosiy usul (09.10): eslatmalarda tez yo'l sifatida tilga olinadi */
export const PAYME_QUICK = "💳 <b>Payme orqali</b> — bir daqiqada, chek shart emas: to‘lov darhol tasdiqlanadi.";

/** 1 soat / 24 soatlik eslatma matni va tugmasi. payme — Payme yoqilganmi (tez yo'l sifatida taklif qilinadi) */
export function paymentNudgeText(r: NudgeRow, c: NudgeClaim, payme = false): { html: string; button: string } {
  const name = first(r.full_name);
  const dars = r.kind === "dars";
  const what = dars ? `«${esc(r.title ?? "Dars")}» Dars guruhi` : `Premium${r.title ? ` · ${esc(r.title.split(" (")[0])}` : ""}`;
  const price = !dars && r.price_uzs ? r.price_uzs : null;
  const receiptHint = r.via === "bot" || r.via === "card"
    ? "\n\n🧾 Kartaga o‘tkazgan bo‘lsangiz, <b>chek skrinshotini yuboring</b> — pul kimdan kelganini faqat chek orqali bilamiz."
    + (r.via === "bot" ? " Chekni shu chatga tashlang." : " Chekni to‘lov sahifasida yuklang.")
    : "";

  if (r.step === "1h") {
    const head = r.via === "bot" || r.via === "card" ? `🧾 <b>${name}, to‘lov qildingizmi?</b>` : `💎 <b>${name}, to‘lovingiz yarim yo‘lda qoldi</b>`;
    const body = dars
      ? `${what}${price ? ` — <b>${sum(price)}</b>` : ""}. To‘lov tasdiqlangach guruhga avtomatik qo‘shilasiz va bugungi darsdan boshlaysiz.`
      : `${what}${price ? ` — <b>${sum(price)}</b>` : ""}. To‘lovni yakunlashingiz bilan cheksiz mashq, 10 ta sinov varianti va izohlar darhol ochiladi.`;
    return {
      html: `${head}\n\n${body}${receiptHint}\n\n${payme ? "Hali to‘lamagan bo‘lsangiz — <b>Payme</b> orqali bir daqiqada, chek shart emas 👇" : "Hali to‘lamagan bo‘lsangiz — Stars bilan bir daqiqada 👇"}`,
      button: dars ? "📚 To‘lovni yakunlash" : "💎 To‘lovni yakunlash",
    };
  }

  if (c.offer && c.until) {
    const priceLine = price ? `\n${what} — <s>${sum(price)}</s> <b>${sum(withPct(price, COMEBACK_PCT))}</b>` : `\n${what} narxidan <b>−${COMEBACK_PCT}%</b>`;
    return {
      html: `🎁 <b>${name}, siz uchun shaxsiy taklif</b>\n\nKecha to‘lovni boshlab, yakunlamagan edingiz. Faqat siz uchun, 24 soat — <b>−${COMEBACK_PCT}%</b>:${priceLine}\n\n⏳ ${esc(when(c.until))} gacha. Chegirma to‘lov summasiga avtomatik qo‘llanadi, kod kiritish shart emas.${payme ? `\n\n${PAYME_QUICK}` : ""}`,
      button: `🎁 −${COMEBACK_PCT}% bilan olish`,
    };
  }
  return {
    html: `👋 <b>${name}, to‘lovni unutmadingizmi?</b>\n\n${what}${price ? ` — <b>${sum(price)}</b>` : ""} sizni kutmoqda. Imtihonga tayyorgarlikni bugun to‘liq kuch bilan davom ettiring 💪${receiptHint}${payme ? `\n\n${PAYME_QUICK}` : ""}`,
    button: dars ? "📚 Dars’ga yozilish" : "💎 Premium’ni olish",
  };
}

/** Faol chegirma tugashiga ≤ 3 soat qolganda */
export function discountEndingText(r: EndingRow, now: Date = new Date(), payme = false): { html: string; button: string } {
  const mins = Math.max(1, Math.round((Date.parse(r.until) - now.getTime()) / 60_000));
  const left = mins >= 60 ? `${Math.floor(mins / 60)} soat${mins % 60 ? ` ${mins % 60} daqiqa` : ""}` : `${mins} daqiqa`;
  const where = r.scope === "dars" ? "Dars (guruh) narxiga" : r.scope === "premium" ? "Premium narxiga" : "Premium va Dars narxiga";
  return {
    html: `⏳ <b>${first(r.full_name)}, −${r.pct}% chegirmangiz tugayapti!</b>\n\n${where} amal qiladigan shaxsiy chegirmangizga <b>${left}</b> qoldi (${esc(clock(r.until))} gacha). Keyin narx odatiy holiga qaytadi.${payme ? `\n\n${PAYME_QUICK}` : ""}\n\nUlgurib qoling 👇`,
    button: `💎 −${r.pct}% bilan olish`,
  };
}
