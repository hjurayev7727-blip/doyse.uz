// SUPER guruh (groups.personal_care) matnlari — sof funksiyalar (tests/care.test.ts). Server qismi: lib/care.ts
// Uslub: dars bilan bog'liq — Ustoz birinchi shaxsda; foiz/ball deyarli yo'q, qat'iy tayinlash (aplus-teacher-voice).

export type WrittenItem = { n: number; stem: string; answer: string; auto: boolean | null; comment?: string };

const short = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);

/** Yozma javob izohi qoralamasi (oddiy matn — ustoz panelda tahrirlaydi; yuborishda HTML'ga o'raladi) */
export function writtenDraft(items: WrittenItem[], summary: string | null): string {
  const lines = items.map((i) => {
    const mark = i.auto == null ? "•" : i.auto ? "✓" : "✕";
    return [`${mark} ${i.n}. ${short(i.stem.replace(/\s+/g, " "), 140)}`, `Javobingiz: ${short(i.answer.replace(/\s+/g, " "), 200) || "—"}`, ...(i.comment ? [`Izoh: ${i.comment}`] : [])].join("\n");
  });
  return [...lines.flatMap((l) => [l, ""]), ...(summary ? [summary, ""] : [])].join("\n").trim();
}

export type WeekStats = {
  name: string;
  range: string;
  done: number;
  total: number;
  missed: string[];
  quizDays: number;
  quizPlanned: number;
  strong: string | null;
  weak: string[];
};

/** Haftalik shaxsiy hisobot (oddiy matn) + kelasi hafta uchun 3 aniq maqsad */
export function weeklyDraft(s: WeekStats): string {
  const goals: string[] = [];
  if (s.missed.length) goals.push(`Qarzdagi ${s.missed.length} ta topshiriqni hafta boshida birinchi navbatda yopish.`);
  else goals.push("Har topshiriqni o‘sha kuni 23:59 gacha yopishda davom etish.");
  if (s.weak[0]) goals.push(`«${s.weak[0]}» mavzusidan Mashq bo‘limida kamida 20 ta savol yechish.`);
  if (s.quizPlanned && s.quizDays < s.quizPlanned) goals.push("21:00 dagi jonli quizlarning hammasida qatnashish.");
  if (s.weak[1] && goals.length < 3) goals.push(`«${s.weak[1]}» bo‘yicha qonun bobini qayta o‘qib chiqish.`);
  if (goals.length < 3) goals.push("Haftalik testda yozma savollarga a/b bandlari bilan to‘liq javob yozish.");
  const doneLine = !s.total
    ? "Bu hafta topshiriq bo‘lmadi."
    : s.done >= s.total
      ? `${s.total} ta topshiriqning hammasi bajarildi. Barakalla!`
      : `${s.total} ta topshiriqdan ${s.done} tasi bajarildi. Bajarilmagan: ${s.missed.join("; ")}.`;
  return [
    `Hafta: ${s.range}`,
    "",
    `Topshiriqlar: ${doneLine}`,
    ...(s.quizPlanned ? [`Jonli quiz: ${s.quizPlanned} kundan ${s.quizDays} kunida qatnashdingiz.`] : []),
    ...(s.strong ? [`Yaxshi chiqqan mavzu: ${s.strong}.`] : []),
    s.weak.length ? `Ko‘proq adashgan mavzular: ${s.weak.join(", ")}.` : "Bu hafta mavzular bo‘yicha jiddiy xato ko‘rinmadi.",
    "",
    "Kelasi hafta uchun 3 maqsad:",
    ...goals.slice(0, 3).map((g, i) => `${i + 1}. ${g}`),
  ].join("\n");
}

/** 20:00 hisobidagi har bir o'quvchiga bir qatorli shaxsiy izoh (HTML, ism oldindan tayyorlangan) */
export function eveningCareLine(name: string, r: { done: number; total: number; answered: number; wrongTopic: string | null }, esc: (s: string) => string): string {
  if (r.done >= r.total) return r.wrongTopic ? `• ${name}: «${esc(r.wrongTopic)}»da adashdingiz, izohlarini qayta o‘qib chiqing.` : `• ${name}: bugun xatosiz ishladingiz, shunday davom eting!`;
  if (r.done > 0 || r.answered > 0) return `• ${name}: boshlagansiz, oxiriga yetkazing. Yarim yo‘lda qoldirmang.`;
  return `• ${name}: hali boshlamadingiz. Hozir bir soat ajrating, kutyapman!`;
}

/** Diagnostika/so'nggi javoblardan: xatosi ko'p mavzular (eng zaifi birinchi), kamida 2 ta savol ko'rilgan bo'lsin */
export function weakFrom(rows: { topic: string; ok: boolean }[], limit = 3): { weak: string[]; strong: string | null } {
  const by = new Map<string, { ok: number; n: number }>();
  for (const r of rows) {
    if (!r.topic || /^[\d§]/.test(r.topic)) continue;
    const v = by.get(r.topic) ?? { ok: 0, n: 0 };
    v.n++;
    if (r.ok) v.ok++;
    by.set(r.topic, v);
  }
  const list = [...by].filter(([, v]) => v.n >= 2);
  const weak = list.filter(([, v]) => v.ok < v.n).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n || b[1].n - a[1].n).slice(0, limit).map(([t]) => t);
  const best = list.filter(([, v]) => v.ok === v.n && v.n >= 3).sort((a, b) => b[1].n - a[1].n)[0];
  return { weak, strong: best?.[0] ?? null };
}
