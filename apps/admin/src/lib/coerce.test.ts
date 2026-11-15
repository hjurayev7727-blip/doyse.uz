import assert from "node:assert/strict";
import { test } from "node:test";
import { coerceForm } from "./coerce.ts";

test("forma: raqam → son, JSON → obyekt, ro'yxat → massiv, bo'sh → tashlanadi", () => {
  assert.deepEqual(coerceForm({ days: "30", plan: '{"price":99000}', ids: "a b\nc", note: "", gr: "101" }), { days: 30, plan: { price: 99000 }, ids: ["a", "b", "c"], gr: 101 });
});

test("matn maydonlari o'zgarishsiz: raqam, «{» bilan boshlangan, chetdagi bo'shliq", () => {
  assert.deepEqual(coerceForm({ v: "{n}, salom!", text: "2026", reason: " [1] ", name: "123" }), { v: "{n}, salom!", text: "2026", reason: " [1] ", name: "123" });
});

test("buzuq JSON — satr bo'lib qoladi, uzun raqam — satr (Telegram ID kabi aniqlik yo'qolmasin)", () => {
  assert.deepEqual(coerceForm({ list: "[1, 2", id: "12345678901234567890" }), { list: "[1, 2", id: "12345678901234567890" });
});
test("jamoa va guruh nomlari — vergul bilan, bo'sh joy saqlanadi", () => {
  assert.deepEqual(coerceForm({ teams: "Adolat jamoasi, Qonun", groups: "104,105" }), { teams: ["Adolat jamoasi", "Qonun"], groups: ["104", "105"] });
});
test("nuqtali maydonlar: variantlar massivi, yangilik obyekti", () => {
  assert.deepEqual(coerceForm({ "o.0": "1990", "o.1": "Ha", t: "m02" }), { o: ["1990", "Ha"], t: "m02" });
  assert.deepEqual(coerceForm({ "item.t": "Sarlavha", "item.until": "5" }), { item: { t: "Sarlavha", until: 5 } });
});
