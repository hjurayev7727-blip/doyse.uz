// Ko'rinish yordamchilari (sof): raqam, so'm, sana, nisbiy vaqt, o'zgarish foizi, 14 kunlik grafik nuqtalari.
const OY = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
export const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
export const som = (n: number) => `${fmt(n)} so'm`;
const tk = (t: number | string) => new Date(new Date(t).getTime() + 5 * 3600e3);   // Toshkent vaqti (UTC+5, yozgi vaqt yo'q)
export const kun = (t: number | string | null | undefined) => (t == null || t === "" ? "—" : `${tk(t).getUTCDate()}-${OY[tk(t).getUTCMonth()]}`);
export const soat = (t: number | string) => tk(t).toISOString().slice(11, 16);
export const qisqaKun = (d: string) => `${Number(d.slice(8, 10))}-${(OY[Number(d.slice(5, 7)) - 1] ?? "").slice(0, 3)}`;
export function oldin(t: number | string, now = Date.now()) {
  const m = Math.max(0, Math.round((now - new Date(t).getTime()) / 60000));
  return m < 1 ? "hozir" : m < 60 ? `${m} daqiqa oldin` : m < 24 * 60 ? `${Math.round(m / 60)} soat oldin` : m < 48 * 60 ? "kecha" : kun(t);
}
// bugun vs kecha: ▲ 18% / ▼ 4% / null (kecha 0 — foiz ma'nosiz)
export function delta(a: number, b: number): { t: string; up: boolean } | null {
  if (!b) return null;
  const p = Math.round(((a - b) / b) * 100);
  return { t: `${p >= 0 ? "▲" : "▼"} ${Math.abs(p)}% kechagiga nisbatan`, up: p >= 0 };
}
// SVG chiziq: qiymatlar → "x,y" nuqtalar; yuqori chegara — yaxlit qadam
export function chart(v: number[], W = 320, H = 170, L = 40, R = 8, T = 10, B = 24) {
  const top = Math.max(...v, 1), step = 10 ** Math.floor(Math.log10(top)) / 2, max = Math.ceil(top / step / 3) * step * 3 || 3;
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(v.length - 1, 1), y = (n: number) => T + (1 - n / max) * (H - T - B);
  return { max, ticks: [0, max / 3, (2 * max) / 3, max], x, y, pts: v.map((n, i) => `${x(i).toFixed(1)},${y(n).toFixed(1)}`).join(" ") };
}
export const initials = (s: string) => s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
export const grName = (g: string) => (/^\d+$/.test(g) ? `${g}-guruh` : g.toUpperCase());
