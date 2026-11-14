import assert from "node:assert/strict";
import { test } from "node:test";
import { AplusOverview, AplusStats, AplusUserStatus, DoyseOverview, DoyseUserStatus, UserQuery } from "./index.ts";

test("qidiruv: raqam → Telegram ID, matn → ism, @ olib tashlanadi", () => {
  assert.deepEqual(UserQuery.parse(" 1912830573 "), { tg: 1912830573 });
  assert.deepEqual(UserQuery.parse("@sardor_k"), { name: "sardor_k" });
  assert.deepEqual(UserQuery.parse("Sardor Karimov"), { name: "Sardor Karimov" });
});

test("qidiruv: juda qisqa, 0, juda katta raqam, uzun matn — rad", () => {
  for (const bad of ["", "a", " 1", "00", "99999999999999999999", "x".repeat(65)]) assert.equal(UserQuery.safeParse(bad).success, false, bad);
});

test("DOYSE overview: to'liq shakl o'tadi, manfiy/yo'q maydon — rad", () => {
  const ok = { users_total: 10, users_new_today: 1, premium_active: 2, payments_month_uzs: 99000, payments_month_n: 1, groups_active: 3 };
  assert.equal(DoyseOverview.safeParse(ok).success, true);
  assert.equal(DoyseOverview.safeParse({ ...ok, users_total: -1 }).success, false);
  const { groups_active: _, ...noGroups } = ok;
  assert.equal(DoyseOverview.safeParse(noGroups).success, false);
});

test("A+ admin_stats(): ortiqcha maydonlar qoladi, rev_month satr bo'lsa ham son bo'ladi", () => {
  const raw = { users_total: 5, new_today: 1, premium_active: 2, rev_month: "149000", rev_month_n: 1, active_today: 3, answers_today: 77 };
  const s = AplusStats.parse(raw);
  assert.equal(s.rev_month, 149000);
  assert.equal(s.answers_today, 77);
  assert.equal(AplusOverview.safeParse({ ...raw, groups_active: 4 }).success, true);
  assert.equal(AplusOverview.safeParse(raw).success, false);
});

test("foydalanuvchi holati: DOYSE va A+", () => {
  const d = { tg: 1, name: "A", username: null, rol: "talaba", tarif: "premium", premium_until: "2026-12-31", created_at: null, last_seen: null, groups: [{ id: "lider", name: "LEADER", paid_until: null }], payments: [] };
  assert.equal(DoyseUserStatus.safeParse(d).success, true);
  assert.equal(DoyseUserStatus.safeParse({ ...d, tarif: "gold" }).success, false);
  const a = { id: "0b9c1a2e-3d4f-4a5b-8c6d-7e8f9a0b1c2d", tg: null, name: "A", username: null, role: "student", blocked: false, created_at: null, premium_until: null, groups: [], payments: [{ id: "x", amount_uzs: 1, status: "paid", provider: "payme", created_at: null }] };
  assert.equal(AplusUserStatus.safeParse(a).success, true);
  assert.equal(AplusUserStatus.safeParse({ ...a, id: "1" }).success, false);
  assert.equal(AplusUserStatus.safeParse({ ...a, payments: [{ ...a.payments[0], status: "done" }] }).success, false);
});
