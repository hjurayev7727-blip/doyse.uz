// v8 (16.11 prototip) uchun server yordamchilari: kun fakti, kalendar, kun vaqti.
import "server-only";
import bank from "@/data/quiz-bank.json";

type BankItem = { explanation: string; question: string };

/** Kun fakti: savollar bankidagi qisqa izohlardan kunga bog'langan 5 ta (↻ — keyingisi). Izoh moddaga havola bilan. */
export function dailyFacts(now = new Date(), n = 5): string[] {
  const pool = (bank as BankItem[]).map((b) => b.explanation.trim()).filter((e) => e.length >= 50 && e.length <= 190 && /\d+-modda|\d+-m\./.test(e));
  if (!pool.length) return [];
  const day = Math.floor(Date.parse(now.toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" })) / 86_400_000);
  return Array.from({ length: Math.min(n, pool.length) }, (_, i) => pool[(day * 7 + i * 131) % pool.length]);
}

export type CalDay = "dn" | "ms" | "";

/** Kalendar tasmasi: oxirgi `back` kun (bajarildi / o'tkazildi), keyin bugun va imtihongacha qolgan kunlar */
export function calendar(usage: { day: string; questions: number }[], firstDay: string | null, back = 21, now = new Date()) {
  const ymd = (t: number) => new Date(t).toISOString().slice(0, 10);
  const today = Date.parse(now.toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }));
  const done = new Set(usage.filter((u) => u.questions > 0).map((u) => u.day));
  const start = firstDay ? Date.parse(firstDay) : today;
  const past = Array.from({ length: back }, (_, i) => {
    const t = today - (back - i) * 86_400_000;
    const s = ymd(t);
    return { d: Number(s.slice(8)), st: (done.has(s) ? "dn" : t >= start ? "ms" : "") as CalDay };
  });
  return { past, today: Number(ymd(today).slice(8)) };
}

/** Kun vaqti (Toshkent): emoji, salom, tungi fon */
export function dayPart(now = new Date()): { sun: string; night: boolean } {
  const h = Number(now.toLocaleTimeString("en-GB", { timeZone: "Asia/Tashkent", hour: "2-digit", hour12: false }));
  return h < 5 ? { sun: "🌙", night: true } : h < 11 ? { sun: "🌅", night: false } : h < 17 ? { sun: "☀️", night: false } : h < 21 ? { sun: "🌇", night: false } : { sun: "🌙", night: true };
}
