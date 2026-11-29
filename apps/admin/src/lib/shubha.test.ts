import assert from "node:assert/strict";
import { test } from "node:test";
import { aplusFlags, doyseFlags } from "./shubha.ts";

const plan = { price: 99000, days: 30, yr_price: 690000 };
test("Doyse: mos chek — yashil", () => {
  assert.deepEqual(doyseFlags({ id: "a", pk: "p", amount: 99000, photos: 1 }, [], [], plan).map((x) => x.t), ["Summa mos"]);
});
test("Doyse: rasm yo'q, summa noto'g'ri, takror, oldin rad", () => {
  const p = { id: "a", pk: "p", amount: 50000, photos: 0 };
  const t = doyseFlags(p, [p, { id: "b", pk: "p", amount: 1 }], [{ pk: "p", status: "cancel", n: 2 }], plan).map((x) => x.t);
  assert.deepEqual(t, ["Chek rasmi yo'q", "Summa tarifga mos emas", "Bir nechta chek kutmoqda", "Oldin 2 marta rad etilgan"]);
});
test("Doyse: chegirmali narx ham to'g'ri, muddati o'tgan chegirma — yo'q", () => {
  const s = { ...plan, sale_pct: 20, sale_until: 2000 };
  assert.equal(doyseFlags({ id: "a", pk: "p", amount: 79200, photos: 1 }, [], [], s, 1000)[0]?.t, "Summa mos");
  assert.equal(doyseFlags({ id: "a", pk: "p", amount: 79200, photos: 1 }, [], [], s, 3000)[0]?.t, "Summa tarifga mos emas");
});
test("A+: soxta chek tarixi va narx", () => {
  const p = { id: 1, user_id: "u", amount_uzs: 49000, provider: "manual", plan_code: "oy", receipt_path: "x.jpg", profiles: { fake_receipts: 1 } };
  assert.deepEqual(aplusFlags(p, [p], [{ code: "oy", price_uzs: 99000 }]).map((x) => x.t), ["Soxta chek tarixi: 1", "Summa tarifga mos emas"]);
  assert.equal(aplusFlags({ ...p, amount_uzs: 99000, profiles: null }, [], [{ code: "oy", price_uzs: 99000 }])[0]?.t, "Summa mos");
  assert.equal(aplusFlags({ ...p, plan_code: null, profiles: null }, [], [])[0]?.c, "c-warn");
});
