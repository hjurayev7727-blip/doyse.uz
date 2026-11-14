// Telegram Stars: to'lov darhol qayd etiladi, guruhga qo'shiladi, Premium beriladi; takror charge — bir marta
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/db";
import { starsFor } from "@/lib/stars-price";

let db: PGlite;
const T = "00000000-0000-0000-0000-00000000f001";
const U = "00000000-0000-0000-0000-00000000f011";
let group: number;
const one = async <R>(sql: string, p: unknown[] = []) => (await db.query<R>(sql, p)).rows[0];
const rpc = async <R>(sql: string, p: unknown[] = []) => (await one<{ r: R }>(sql, p)).r;

beforeAll(async () => {
  db = await createTestDb({ bundle: true });
  for (const [id, n] of [[T, "Ustoz"], [U, "Ali"]]) await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, `${id.slice(-4)}@x.uz`, JSON.stringify({ full_name: n })]);
  await db.query(`update public.profiles set role = 'teacher' where id = $1`, [T]);
  group = (await one<{ id: number }>(`insert into public.groups (teacher_id, name) values ($1, 'Kurs') returning id`, [T])).id;
}, 60_000);

describe("record_stars_payment", () => {
  it("guruh tarifi: a'zo, so'rov joined, to'lov paid, Premium; takror charge — bir marta", async () => {
    const r = await rpc<{ ok: boolean; payment_id: number }>(`select public.record_stars_payment($1, 'group', 'imtihon', $2, 'ch-1', 2400) as r`, [U, group]);
    expect(r.ok).toBe(true);
    expect(await one(`select 1 as x from public.group_members where group_id = $1 and user_id = $2`, [group, U])).toBeTruthy();
    expect(await one(`select status, amount_uzs, months, provider from public.payments where id = $1`, [r.payment_id])).toMatchObject({ status: "paid", amount_uzs: 600000, months: 3, provider: "stars" });
    expect(await one(`select status from public.group_requests where payment_id = $1`, [r.payment_id])).toMatchObject({ status: "joined" });
    const again = await rpc<{ already: boolean }>(`select public.record_stars_payment($1, 'group', 'imtihon', $2, 'ch-1', 2400) as r`, [U, group]);
    expect(again.already).toBe(true);
    expect((await one<{ n: number }>(`select count(*)::int as n from public.payments where provider = 'stars'`)).n).toBe(1);
  });
  it("noma'lum tarif — rad", async () => {
    expect(await rpc(`select public.record_stars_payment($1, 'plan', 'yoq', null, 'ch-2', 10) as r`, [U])).toMatchObject({ ok: false, reason: "plan" });
  });
  it("narx: ~250 so'm = 1⭐, 10 ga yaxlitlanadi", () => {
    expect(starsFor(300000)).toBe(1200);
    expect(starsFor(600000)).toBe(2400);
    expect(starsFor(29000)).toBe(120);
    expect(starsFor(59000)).toBe(240);
  });
});
