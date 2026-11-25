// Ops ogohlantirishlari qoidalari (sof funksiyalar — testlanadi). Server qismi: lib/ops.ts
import { esc } from "@/lib/bot/api";

/** Bir xil holat qayta xabar qilinmaydigan oyna */
export const ALERT_WINDOW_SEC = 3 * 3600;
/** Quiz ogohlantirishi — kuniga bir marta */
export const QUIZ_WINDOW_SEC = 24 * 3600;
/** Cheklar shuncha soatdan ortiq kutsa — ogohlantirish */
export const RECEIPT_HOURS = 2;

/** to — staff chatlaridan tashqari yana kimga (masalan, guruh ustozi) */
export type Finding = { key: string; html: string; windowSec?: number; to?: number[] };

/** Mini App xatolari keskin ko'paydimi: so'nggi soat > 10 va > 3 × oldingi 24 soatning soatlik o'rtachasi */
export function clientErrorSpike(s: { last_hour: number; prev_24h: number }): boolean {
  const avg = s.prev_24h / 24;
  return s.last_hour > 10 && s.last_hour > 3 * avg;
}

/** 21:00 jonli quiz boshlanishi kerak bo'lgan vaqt o'tdimi (Du–Ju, 21:15–23:59 Toshkent; guruh kunlari — quizDay) */
export function quizCheckDue(now: { dow: number; mins: number }): boolean {
  return now.dow >= 1 && now.dow <= 5 && now.mins >= 21 * 60 + 15;
}

const fmtTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";

export function receiptsFinding(r: { count: number; oldest: string | null; dars?: number }): Finding | null {
  if (!r.count) return null;
  return {
    key: "receipts",
    html: `🧾 ${RECEIPT_HOURS} soatdan ortiq tasdiq kutayotgan cheklar: <b>${r.count}</b> ta${r.dars ? ` (Dars: ${r.dars})` : ""}${r.oldest ? ` · eng eskisi ${fmtTime(r.oldest)}` : ""}`,
  };
}

export function failureFinding(f: { job: string; n: number; sample: string | null }): Finding {
  return { key: `fail:${f.job}`, html: `🛑 Xato: <b>${esc(f.job)}</b> — ${f.n} marta${f.sample ? `\n<i>${esc(f.sample.slice(0, 300))}</i>` : ""}` };
}

export function quizFinding(g: { id: number; name: string }, day: string): Finding {
  return {
    key: `quiz:${g.id}:${day}`,
    windowSec: QUIZ_WINDOW_SEC,
    html: `🧠 «${esc(g.name)}» guruhida bugungi 21:00 jonli quiz boshlanmadi (${day}). Ustoz panelidan qo‘lda boshlang yoki kun savollarini tekshiring.`,
  };
}

export function quizBankFinding(g: { id: number; name: string }, day: string): Finding {
  return {
    key: `quizbank:${g.id}:${day}`,
    windowSec: QUIZ_WINDOW_SEC,
    html: `🧠 «${esc(g.name)}» guruhida ertangi (${day}) jonli quiz hujjatlari uchun savol bankida savol yo‘q. Quiz eski mavzulardan takroriy savollar bilan o‘tadi — bankni to‘ldiring.`,
  };
}

/** 20:00–20:59 — ertangi kun materiali tekshiriladi (ertalabki postgacha tuzatishga vaqt bor) */
export function materialsCheckDue(now: { mins: number }): boolean {
  return now.mins >= 20 * 60 && now.mins < 21 * 60;
}

/** Ertaga topshiriq bor, lekin mavzu/PDF yo'q — talaba testni materialsiz yechadi */
export function materialsFinding(g: { id: number; name: string }, day: string, noRow: boolean): Finding {
  return {
    key: `materials:${g.id}:${day}`,
    windowSec: QUIZ_WINDOW_SEC,
    html: `📄 «${esc(g.name)}» guruhida ertaga (${day}) topshiriq bor, lekin ${noRow ? "mavzu va o‘qish PDF’i" : "o‘qish PDF’i"} yo‘q. Ustoz panelidan PDF yuklang.`,
  };
}

export function clientErrorsFinding(s: { last_hour: number; prev_24h: number; top?: string | null }): Finding | null {
  if (!clientErrorSpike(s)) return null;
  const avg = Math.round((s.prev_24h / 24) * 10) / 10;
  return {
    key: "client_errors",
    html: `📱 Mini App xatolari ko‘paydi: so‘nggi soatda <b>${s.last_hour}</b> ta (o‘rtacha ${avg}/soat)${s.top ? `\n<i>${esc(s.top)}</i>` : ""}`,
  };
}

export function opsHtml(fresh: Finding[]): string {
  return ["🩺 <b>A+ holati: e’tibor kerak</b>", "", ...fresh.map((f) => `• ${f.html}`)].join("\n");
}
