// A+ guruhi (r.group a'zolari): to'lov qarzdorlari va davomat — yangi so'rovsiz, paid_until va last_day dan.
// paid_until yo'q — muddatsiz (admin qo'shgan, bepul): qarzdor emas. last_day — oxirgi savol ishlangan kun (YYYY-MM-DD).
export type Mem = Record<string, unknown> & { paid_until?: string | null; last_day?: string | null };

const DAY = 864e5;
export const kunQoldi = (paid: string | null | undefined, now = Date.now()) => (paid ? Math.ceil((Date.parse(paid) - now) / DAY) : null);
export const faolsiz = (last: string | null | undefined, now = Date.now()) => (last ? Math.floor((now - Date.parse(`${last}T00:00:00+05:00`)) / DAY) : null);

export function qarzdorlar<T extends Mem>(list: T[], now = Date.now()) {
  const q = list.map((m) => ({ ...m, qoldi: kunQoldi(m.paid_until, now) })).filter((m) => m.qoldi != null && m.qoldi <= 3);
  return q.sort((a, b) => (a.qoldi as number) - (b.qoldi as number));
}
export function davomat<T extends Mem>(list: T[], now = Date.now(), chegara = 3) {
  return list.map((m) => ({ ...m, yoq: faolsiz(m.last_day, now) })).filter((m) => m.yoq == null || m.yoq >= chegara)
    .sort((a, b) => (b.yoq ?? 1e9) - (a.yoq ?? 1e9));
}
