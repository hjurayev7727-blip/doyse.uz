import assert from "node:assert/strict";
import { test } from "node:test";
import { checkField } from "./sections.ts";
import { xato } from "./xato.ts";

test("xato: ma'lum kod — odam tilida, matn — o'zgarishsiz, maydon nomi — yorliq bilan, noma'lum — nima qilish kerak", () => {
  assert.match(xato("auth"), /kirish/);
  assert.match(xato("quiet"), /22:00–08:00/);
  assert.match(xato("date"), /YYYY-MM-DD/);
  assert.equal(xato("A+: HTTP 500"), "A+: HTTP 500");
  assert.match(xato("days"), /«Kunlar» maydoni/);
  assert.match(xato("zzz_new"), /«zzz_new».*Nima qilish kerak/);
  assert.match(xato(undefined), /Nima qilish kerak/);
});

test("forma tekshiruvi: bo'sh o'tadi, JSON/son/Telegram ID/tanlov xatosi ushlanadi", () => {
  assert.equal(checkField("list", ""), null);
  assert.equal(checkField("list", '[{"a":1}]'), null);
  assert.match(checkField("list", "[{a:1}]")!, /JSON/);
  assert.equal(checkField("days", "-3"), null);
  assert.match(checkField("days", "uch")!, /son/);
  assert.match(checkField("tg", "@ali")!, /raqam/);
  assert.equal(checkField("ok", "1"), null);
  assert.match(checkField("ok", "ha")!, /tanlang/);
  assert.equal(checkField("date", "2027-03-15"), null);
  assert.match(checkField("date", "15.03.2027")!, /YYYY-MM-DD/);
  assert.equal(checkField("nomalum", "x"), null);
});
