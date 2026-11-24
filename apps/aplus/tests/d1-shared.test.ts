// D1: umumiy yordamchi RPC lar Postgres bilan bir xil (tests/helpers/parity.ts namunasi)
import { beforeAll, describe, expect, it } from "vitest";
import { norm, parity } from "./helpers/parity";

let P: Awaited<ReturnType<typeof parity>>;
const U = "00000000-0000-0000-0000-00000000e101";
const V = "00000000-0000-0000-0000-00000000e102";

beforeAll(async () => {
  P = await parity();
  for (const id of [U, V]) await P.pg.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `${id.slice(-3)}@x.uz`]);
  await P.pg.query(`insert into public.subscriptions (user_id, plan, starts_at, ends_at, source) values ($1, 'premium', now() - interval '1 day', now() + interval '5 days', 'doyse')`, [U]);
  await P.copy();
}, 120_000);

describe("D1 umumiy yordamchilar", () => {
  it("is_premium / my_premium_until (auth.uid), user_is_premium, aplus_own_premium, plan_available, add_premium_days", async () => {
    for (const [fn, args, uid] of [
      ["is_premium", {}, U], ["is_premium", {}, V], ["my_premium_until", {}, U], ["my_premium_until", {}, V],
      ["user_is_premium", { p_user: U }, null], ["aplus_own_premium", { p_user: U }, null],
      ["plan_available", { p_plan: "oy1", p_user: U }, null], ["plan_available", { p_plan: "yoq", p_user: U }, null],
      ["premium_credit", { p_user: U }, null],
    ] as const) {
      const r = await P.rpc(fn, args, uid);
      expect(norm(r.d1), `${fn} ${uid}`).toEqual(norm(r.pg));
    }
    await P.rpc("add_premium_days", { p_user: V, p_days: 3, p_source: "promo" });
    const s = await P.snap(`select plan, source, starts_at, ends_at from subscriptions where user_id = ?`, [V]);
    expect(s.d1).toEqual(s.pg);
    expect(s.d1).toHaveLength(1);
  });
});
