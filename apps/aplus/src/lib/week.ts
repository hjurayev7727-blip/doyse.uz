// Bosh: seriya haftaligi (Du–Ya) — streak va oxirgi faol kundan, qo'shimcha so'rovsiz.
export const WEEK_LABELS = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"] as const;

const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });

/** Har kun uchun: "y" — mashq qilingan, "t" — bugun (hali mashq qilinmagan), "" — boshqa */
export function weekStrip(streak: number, lastActiveOn: string | null, now: Date = new Date()): ("y" | "t" | "")[] {
  const today = Date.parse(day(now)); // UTC yarim tun, Toshkent sanasi
  const dow = (new Date(today).getUTCDay() + 6) % 7; // 0 = dushanba
  const monday = today - dow * 86_400_000;
  const last = lastActiveOn ? Date.parse(lastActiveOn) : NaN;
  return WEEK_LABELS.map((_, i) => {
    const t = monday + i * 86_400_000;
    const active = streak > 0 && Number.isFinite(last) && t <= last && t > last - streak * 86_400_000;
    if (active) return "y";
    return t === today ? "t" : "";
  });
}

/** Tashkent soatiga qarab salom */
export function greeting(now: Date = new Date()): string {
  const h = Number(now.toLocaleTimeString("en-GB", { timeZone: "Asia/Tashkent", hour: "2-digit", hour12: false }));
  return h < 5 ? "Xayrli tun" : h < 12 ? "Xayrli tong" : h < 18 ? "Xayrli kun" : "Xayrli kech";
}
