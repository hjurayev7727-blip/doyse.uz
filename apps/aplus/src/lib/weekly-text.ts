// Haftalik tahlil matnlari (sof — testlar ham ishlatadi). Talabaga «AI» so'zi ko'rsatilmaydi; ohang — A+ ustoz ovozi (g'amxo'r + qat'iy).
export type TopicStat = { title: string; answered: number; pct: number };
export type WeeklyData = {
  headline: string;
  score: number | null;
  next: { label: string; gap: number } | null;
  weak: { title: string; pct: number; why: string }[];
  strong: { title: string; pct: number }[];
  plan: { day: string; topic: string }[];
};

const DAYS = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

export function weeklyPrompt(name: string, stats: TopicStat[], r: { score: number; next: { label: string; gap: number } | null } | null) {
  const system = [
    "Siz milliy sertifikat (huquq) imtihoniga tayyorlovchi tajribali ustozsiz. Talabaning o'tgan haftadagi mavzu natijalarini tahlil qilasiz.",
    "Faqat berilgan raqamlarga tayaning, uydirma fakt, modda raqami yoki natija qo'shmang.",
    "headline: 1 gap, ustoz ohangida (g'amxo'r, lekin qat'iy), talabaga murojaat, 90 belgidan oshmasin.",
    "weak: eng past 3 mavzu (pct pastdan), why — 1 qisqa gap: nimaga e'tibor berish kerak (umumiy yo'nalish, mavzu nomidan kelib chiqib).",
    "strong: eng yaxshi 2 mavzu. plan: 7 kun (Du, Se, Ch, Pa, Ju, Sh, Ya), har kunga bitta aniq mavzu yoki «Takrorlash»/«Sinov varianti»; zaif mavzular ko'proq.",
    "Til: o'zbek (lotin). «AI», «sun'iy intellekt» so'zlarini ishlatmang.",
  ].join("\n");
  const user = [
    `Talaba: ${name || "talaba"}`,
    r ? `Taxminiy ball: ${r.score}/75${r.next ? `, ${r.next.label} gacha ${r.next.gap} ball` : ""}` : "Taxminiy ball: hali yetarli ma'lumot yo'q",
    "Mavzular (javoblar soni, to'g'ri %):",
    ...stats.map((s) => `- ${s.title}: ${s.answered} ta, ${s.pct}%`),
  ].join("\n");
  return { system, user };
}

/** Bot DM: qisqa xulosa; bepulda 1-zaif mavzu, qolgani — Premium */
export function weeklyMessage(nameEsc: string, d: WeeklyData, premium: boolean): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const lines = [`📊 <b>${premium ? "👑 " : ""}${nameEsc ? `${nameEsc}, ` : ""}haftalik tahlilingiz tayyor</b>`, "", esc(d.headline)];
  if (d.score != null) lines.push("", `🎯 Taxminiy ball: <b>${d.score}</b>${d.next ? ` · ${d.next.label} gacha ${d.next.gap} ball` : ""}`);
  if (d.weak[0]) lines.push("", `🔻 Eng zaif mavzu: <b>${esc(d.weak[0].title)}</b> — ${d.weak[0].pct}%`);
  if (premium && d.weak.length > 1) lines.push(...d.weak.slice(1).map((w) => `🔻 ${esc(w.title)} — ${w.pct}%`));
  lines.push("", premium ? "7 kunlik reja ilovada 👇" : "Qolgan zaif mavzular va 7 kunlik reja — Premium’da 👇");
  return lines.join("\n");
}

export const PLAN_DAYS = DAYS;
