// Chek tekshiruvi belgilari (v2 to'lovlar ekrani): summa tarifga mosmi, rasm bormi, oldin rad etilganmi, ikki marta yuborilganmi.
// Faqat ko'rsatish uchun — qaror egasida. Sof funksiyalar: shubha.test.ts.
export type Flag = { t: string; c: "c-ok" | "c-warn" | "c-bad" };

export type DPay = { id: string; pk: string; amount: number; days?: number | null; photos?: number };
export type DHist = { pk: string; status: string; n: number };
export type DPlan = { price?: number; days?: number; yr_price?: number; yr_days?: number; sale_pct?: number; sale_until?: number };

// DOYSE: narx — oylik yoki yillik (chegirma amalda bo'lsa chegirmali narx ham to'g'ri)
export function doyseFlags(p: DPay, all: DPay[], hist: DHist[], plan: DPlan | null, now = Date.now()): Flag[] {
  const f: Flag[] = [];
  if (!p.photos) f.push({ t: "Chek rasmi yo'q", c: "c-bad" });
  if (plan?.price) {
    const sale = plan.sale_pct && (!plan.sale_until || plan.sale_until > now) ? (x: number) => Math.round(x * (1 - plan.sale_pct! / 100)) : null;
    const ok = [plan.price, plan.yr_price].filter((x): x is number => !!x).flatMap((x) => (sale ? [x, sale(x)] : [x]));
    if (!ok.includes(p.amount)) f.push({ t: "Summa tarifga mos emas", c: "c-bad" });
  }
  if (all.filter((x) => x.pk === p.pk).length > 1) f.push({ t: "Bir nechta chek kutmoqda", c: "c-warn" });
  const rej = hist.filter((h) => h.pk === p.pk && h.status === "cancel").reduce((s, h) => s + h.n, 0);
  if (rej) f.push({ t: `Oldin ${rej} marta rad etilgan`, c: "c-warn" });
  return f.length ? f : [{ t: "Summa mos", c: "c-ok" }];
}

export type APay = { id: number; user_id: string; amount_uzs: number; provider: string; plan_code?: string | null; receipt_path?: string | null; group_request_id?: number | null;
  profiles?: { fake_receipts?: number | null } | null };
export type APlan = { code: string; price_uzs: number };

// A+: bir xil chek serverda oldindan rad etiladi (receipt_sha256), shuning uchun bu yerda — soxta chek tarixi, narx, takroriy so'rov
export function aplusFlags(p: APay, all: APay[], plans: APlan[]): Flag[] {
  const f: Flag[] = [];
  if (p.provider === "manual" && !p.receipt_path) f.push({ t: "Chek rasmi yo'q", c: "c-bad" });
  const fake = Number(p.profiles?.fake_receipts) || 0;
  if (fake) f.push({ t: `Soxta chek tarixi: ${fake}`, c: "c-bad" });
  const plan = p.plan_code ? plans.find((x) => x.code === p.plan_code) : null;
  if (plan && plan.price_uzs !== p.amount_uzs) f.push({ t: "Summa tarifga mos emas", c: "c-bad" });
  if (all.filter((x) => x.user_id === p.user_id).length > 1) f.push({ t: "Bir nechta chek kutmoqda", c: "c-warn" });
  return f.length ? f : [{ t: plan ? "Summa mos" : "Tekshiruv yo'q", c: plan ? "c-ok" : "c-warn" }];
}
