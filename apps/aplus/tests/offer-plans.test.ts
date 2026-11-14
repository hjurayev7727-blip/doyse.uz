// Maxsus chegirmali tariflar: faqat musobaqa ishtirokchisi / guruh a'zosiga va muddat tugaguncha.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/db";

let db: PGlite;
let n = 0;
const newUser = async () => {
  const id = `00000000-0000-0000-0000-0000000e${String(++n).padStart(4, "0")}`;
  await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `o${n}@x.uz`]);
  return id;
};
const avail = async (plan: string, uid: string) =>
  (await db.query<{ a: boolean }>(`select public.plan_available($1, $2) as a`, [plan, uid])).rows[0].a;
const order = async (uid: string, plan: string) =>
  (await db.query<{ r: { ok: boolean; reason?: string } }>(`select public.create_payme_order($1, $2) as r`, [uid, plan])).rows[0].r;

beforeAll(async () => {
  db = await createTestDb();
}, 60_000);

describe("plan_available", () => {
  it("oddiy tarif hammaga, maxsus tarif faqat ishtirokchiga va muddat ichida", async () => {
    const player = await newUser();
    const other = await newUser();
    const { rows: [c] } = await db.query<{ id: number }>(
      `insert into public.contests (title, question_ids, starts_at, ends_at) values ('T', '{}', now() - interval '2 hour', now() - interval '1 hour') returning id`);
    const { rows: [a] } = await db.query<{ id: string }>(`insert into public.attempts (user_id, mode, question_ids) values ($1, 'contest', '{}') returning id`, [player]);
    await db.query(`insert into public.contest_entries (contest_id, user_id, attempt_id) values ($1, $2, $3)`, [c.id, player, a.id]);
    await db.query(`insert into public.plans (code, title, months, price_uzs, offer_until, offer_contest) values ('promo', 'Chegirma', 1, 1000, now() + interval '1 day', $1)`, [c.id]);

    expect(await avail("oy1", other)).toBe(true);
    expect(await avail("promo", player)).toBe(true);
    expect(await avail("promo", other)).toBe(false);
    expect(await order(other, "promo")).toMatchObject({ ok: false, reason: "plan" });
    expect((await order(player, "promo")).ok).toBe(true);

    await db.query(`update public.plans set offer_until = now() - interval '1 second' where code = 'promo'`);
    expect(await avail("promo", player)).toBe(false);
  });
});
