import assert from "node:assert/strict";
import { test } from "node:test";
import { APLUS_ACTIONS, APLUS_FORWARD_KEYS, AplusArgs, AplusHomeResponse, AplusRequest } from "./index.ts";

const base = { tg: 1912830573, name: "Sinov", a: "home", doyse_premium: false };

test("so'rov: DOYSE Worker yuboradigan shakl o'tadi", () => {
  assert.equal(AplusRequest.safeParse(base).success, true);
  assert.equal(AplusRequest.safeParse({ ...base, a: "mock.start", variant: 3 }).success, true);
});

test("so'rov: noto'g'ri tg, noma'lum amal, premium satr — rad etiladi", () => {
  for (const bad of [{ ...base, tg: 0 }, { ...base, tg: "1912830573" }, { ...base, tg: 1.5 }, { ...base, a: "delete.all" }, { ...base, doyse_premium: "true" }])
    assert.equal(AplusRequest.safeParse(bad).success, false, JSON.stringify(bad));
});

test("amal maydonlari: A+ route'idagi kabi", () => {
  const id = "0b9c1a2e-3d4f-4a5b-8c6d-7e8f9a0b1c2d";
  assert.equal(AplusArgs["mock.start"].safeParse({ variant: 0 }).success, false);
  assert.equal(AplusArgs.attempt.safeParse({ id }).success, true);
  assert.equal(AplusArgs.attempt.safeParse({ id: "1" }).success, false);
  assert.equal(AplusArgs["mock.save"].safeParse({ attempt: id, q: 12, response: { c: 1 } }).success, true);
  assert.equal(AplusArgs.answer.safeParse({ attempt: id }).success, false);
});

test("home javobi: A+ qaytaradigan shakl o'tadi, own_premium yo'q bo'lsa — rad", () => {
  const home = {
    ok: 1, name: "Sinov", premium: true, own_premium: false, premium_until: null, profile_no: 1042, days_left: 40, streak: 3,
    diagnostic_done: true, review_due: 5, plan: [], forecast: null,
    variants: [{ id: 1, number: 1, title: "1-variant", is_free: true }], mocks: [], skills: [{ unit: "d1", level: 2, answered: 10, correct: 7, title: "Konstitutsiya" }],
    groups: [{ id: 4, paid_until: "2026-12-23", name: "LEADER" }],
  };
  assert.equal(AplusHomeResponse.safeParse(home).success, true);
  const { own_premium: _, ...old } = home;
  assert.equal(AplusHomeResponse.safeParse(old).success, false);
});

test("ro'yxatlar: takror yo'q", () => {
  assert.equal(new Set(APLUS_ACTIONS).size, APLUS_ACTIONS.length);
  assert.equal(new Set(APLUS_FORWARD_KEYS).size, APLUS_FORWARD_KEYS.length);
});
