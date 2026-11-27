// GIPER kunlik qog'oz test (G-NN): talaba botga javoblarini yozadi, bot shu yerda baholaydi.
// Kalit GIPER-2511/kun-NN/NN-test.json dan yasalgan (server tomonda, mijozga chiqmaydi).
// Raqamli ochiq javobda a[0] nuqtali son (parseFloat uchun): «90,21» → «90.21».
import { isOpenAnswerRight } from "./grading-open";
import KALIT from "./giper-kalit.json";

type Open = { a: string[]; s: string; t: "number" | "text" };
type Variant = { sana: string; k: (string | Open)[] };
const VARIANTS = KALIT as Record<string, Variant>;

export const GIPER_RE = /^\s*[GГ]\s*-?\s*(\d{1,2})\b/i;
const CYR: Record<string, string> = { А: "A", В: "B", Б: "B", С: "C", Д: "D", а: "A", в: "B", б: "B", с: "C", д: "D" };
const letter = (s: string) => (CYR[s] ?? s).toUpperCase();

export type GiperResult = {
  variant: string;
  closed: number; // 1–35 dan to'g'ri
  open: number; // 36–45 dan to'g'ri
  correct: number;
  answered: number;
  wrong: number[]; // javob berilgan, lekin xato
  missing: number[]; // javob yo'q
  answers: Record<number, string>;
};

/** Matndan {raqam: javob}. Qatorlar/vergul bilan ajratiladi; «1B 2D 3A» bir qatorda ham bo'ladi; 35 harfli qator = 1–35. */
export function parseAnswers(text: string): Record<number, string> {
  const out: Record<number, string> = {};
  const body = text.replace(GIPER_RE, "");
  for (const seg0 of body.split(/[\n;]+|(?<!\d),|,(?!\d)|(?<=\d),(?=\d+\s*[-.:)–—]\s*\S)/)) {
    const seg = seg0.trim();
    if (!seg) continue;
    const letters = seg.replace(/\s+/g, "");
    if (/^[A-DАБВСДabcdабвсд]{35}$/.test(letters)) {
      [...letters].forEach((c, i) => (out[i + 1] = letter(c)));
      continue;
    }
    // bir nechta yopiq javob bitta qatorda: «1B 2-D 3.A»
    const many = [...seg.matchAll(/(\d{1,2})\s*[-.:)]?\s*([A-DАБВСДabcdабвсд])(?![\p{L}\d])/gu)];
    if (many.length > 1 && many.every((m) => Number(m[1]) <= 35)) {
      for (const m of many) out[Number(m[1])] = letter(m[2]);
      continue;
    }
    const m = seg.match(/^(\d{1,2})\s*[-.:)–—]?\s*(.+)$/u);
    if (!m) continue;
    const n = Number(m[1]);
    if (n < 1 || n > 45) continue;
    out[n] = n <= 35 ? letter(m[2].trim().charAt(0)) : m[2].trim();
  }
  return out;
}

export function variantOf(text: string): string | null {
  const m = text.match(GIPER_RE);
  if (!m) return null;
  const v = `G-${m[1].padStart(2, "0")}`;
  return VARIANTS[v] ? v : null;
}

/** «G-NN» yozilmagan javob ro'yxati uchun: shu sanadagi (Toshkent kuni) variant. */
export function variantOnDate(sana: string): string | null {
  return Object.keys(VARIANTS).find((v) => VARIANTS[v].sana === sana) ?? null;
}

/** 20+ raqamli javob bo'lsa — bu test javoblari (oddiy savol emas). «3-test» sarlavhasi tashlanadi. */
export const TEST_HEADER = /^\s*\d{1,2}\s*-?\s*test\b[^\n]*\n?/i;
export function looksLikeAnswers(text: string): boolean {
  return Object.keys(parseAnswers(text.replace(TEST_HEADER, ""))).length >= 20;
}

export function variantDate(v: string): string | null {
  return VARIANTS[v]?.sana ?? null;
}

export function gradeGiper(variant: string, text: string): GiperResult {
  const key = VARIANTS[variant].k;
  const answers = parseAnswers(text);
  const r: GiperResult = { variant, closed: 0, open: 0, correct: 0, answered: 0, wrong: [], missing: [], answers };
  key.forEach((k, i) => {
    const n = i + 1;
    const a = answers[n];
    if (!a) return void r.missing.push(n);
    r.answered++;
    const ok = typeof k === "string" ? a === k : isOpenAnswerRight({ accepted: k.a, show: k.s }, a, k.t);
    if (!ok) return void r.wrong.push(n);
    if (n <= 35) r.closed++;
    else r.open++;
    r.correct++;
  });
  return r;
}

/** Kalitdagi to'g'ri javob (xatolar ro'yxatida ko'rsatish uchun). */
export function rightAnswer(variant: string, n: number): string {
  const k = VARIANTS[variant].k[n - 1];
  return typeof k === "string" ? k : k.s;
}
