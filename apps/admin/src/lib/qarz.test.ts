import assert from "node:assert/strict";
import { test } from "node:test";
import { davomat, faolsiz, kunQoldi, qarzdorlar } from "./qarz.ts";

const NOW = Date.parse("2026-11-25T12:00:00+05:00");
test("to'lov qarzdorlari: o'tgan va 3 kun ichida, muddatsiz emas", () => {
  const L = [{ name: "A", paid_until: "2026-11-20T00:00:00Z" }, { name: "B", paid_until: "2026-11-27T12:00:00+05:00" }, { name: "C", paid_until: "2026-12-20T00:00:00Z" }, { name: "D", paid_until: null }];
  assert.deepEqual(qarzdorlar(L, NOW).map((m) => [m.name, m.qoldi]), [["A", -5], ["B", 2]]);
  assert.equal(kunQoldi(null, NOW), null);
});
test("davomat: 3+ kun faolsiz yoki hech qachon — eng uzoq oldinda", () => {
  const L = [{ name: "A", last_day: "2026-11-25" }, { name: "B", last_day: "2026-11-21" }, { name: "C", last_day: null }, { name: "D", last_day: "2026-11-22" }];
  assert.deepEqual(davomat(L, NOW).map((m) => m.name), ["C", "B", "D"]);
  assert.equal(faolsiz("2026-11-25", NOW), 0);
});
