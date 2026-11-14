// v7: tayyorlik foizi va taxminiy ball (Premium shaxsiy qatori, haftalik tahlil). Sof funksiya.
// Taxminiy ball = aniqlik × 0,75 (75 ballik shkala); darajalar natijalar sahifasidagi bilan bir xil: A+ 70, B+ 60, C 46.
export type SkillRow = { title: string; answered: number; correct: number };

export const GRADES = [
  { min: 70, label: "A+" },
  { min: 60, label: "B+" },
  { min: 46, label: "C" },
] as const;

/** Kamida 20 javob bo'lmasa — null (raqam ko'rsatilmaydi) */
export function readiness(rows: SkillRow[]): { pct: number; score: number; grade: string | null; next: { label: string; gap: number } | null } | null {
  const answered = rows.reduce((a, r) => a + r.answered, 0);
  if (answered < 20) return null;
  const correct = rows.reduce((a, r) => a + r.correct, 0);
  const pct = Math.round((100 * correct) / answered);
  const score = Math.round((pct * 75) / 100);
  const grade = GRADES.find((g) => score >= g.min)?.label ?? null;
  const up = [...GRADES].reverse().find((g) => g.min > score) ?? null;
  return { pct, score, grade, next: up ? { label: up.label, gap: up.min - score } : null };
}

/**
 * DOYSE prognoz bali (14.11 8-poll): oxirgi 3 ta yakunlangan variant o'rtachasi 70% + mashq readiness bali 30%.
 * Variant yo'q — faqat readiness; ikkalasi ham yo'q (20 javobdan kam) — null.
 */
export function forecast(mockScores: number[], rows: SkillRow[]): number | null {
  const last = mockScores.filter((s) => Number.isFinite(s)).slice(0, 3);
  const r = readiness(rows);
  if (!last.length) return r ? r.score : null;
  const m = last.reduce((a, s) => a + s, 0) / last.length;
  return Math.round(r ? m * 0.7 + r.score * 0.3 : m);
}
