// Payme — Dars (guruh) to'lovi: buyurtma → Check (chek bilan) → Create → Perform (a'zo + Premium) → Cancel (qaytarish)
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/db";

let db: PGlite;
const T = "00000000-0000-0000-0000-00000000e001";
const U = "00000000-0000-0000-0000-00000000e011";
let group: number;
type Rpc = { result?: Record<string, unknown>; error?: { code: number }; group_payment_id?: number };
const one = async <R>(sql: string, p: unknown[] = []) => (await db.query<R>(sql, p)).rows[0];
const rpc = async (method: string, params: Record<string, unknown>) =>
  (await one<{ r: Rpc }>(`select public.payme_rpc($1, $2::jsonb) as r`, [method, JSON.stringify(params)])).r;
const now = () => Date.now();

beforeAll(async () => {
  db = await createTestDb({ bundle: true });
  for (const [id, n] of [[T, "Ustoz"], [U, "Vali"]]) await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, `${id.slice(-4)}@x.uz`, JSON.stringify({ full_name: n })]);
  await db.query(`update public.profiles set role = 'teacher' where id = $1`, [T]);
  group = (await one<{ id: number }>(`insert into public.groups (teacher_id, name) values ($1, 'Kurs') returning id`, [T])).id;
}, 60_000);

describe("Payme guruh to'lovi", () => {
  it("to'liq oqim: chek, a'zolik, Premium, takror Perform, bekor qilish", async () => {
    const o = (await one<{ r: { ok: boolean; code: string; amount_uzs: number } }>(`select public.create_payme_group_order($1, $2, 'imtihon') as r`, [U, group])).r;
    expect(o).toMatchObject({ ok: true, amount_uzs: 600000 });
    expect(o.code).toMatch(/^A[A-Z0-9]{9}$/);
    // Takroriy bosish — o'sha buyurtma
    expect((await one<{ r: { code: string } }>(`select public.create_payme_group_order($1, $2, 'imtihon') as r`, [U, group])).r.code).toBe(o.code);

    const amount = o.amount_uzs * 100;
    const check = await rpc("CheckPerformTransaction", { amount, account: { order_id: o.code } });
    expect(check.result).toMatchObject({ allow: true, detail: { receipt_type: 0, items: [{ price: amount, code: "10899001001000000", vat_percent: 0 }] } });

    const tx = "pg-tx-1";
    expect((await rpc("CreateTransaction", { id: tx, time: now(), amount, account: { order_id: o.code } })).result).toMatchObject({ state: 1 });
    const perf = await rpc("PerformTransaction", { id: tx });
    expect(perf.result).toMatchObject({ transaction: tx, state: 2 });
    expect(perf.group_payment_id).toBeGreaterThan(0);

    const pay = await one<{ provider: string; amount_uzs: number; months: number; status: string }>(`select provider, amount_uzs, months, status from public.payments where id = $1`, [perf.group_payment_id]);
    expect(pay).toMatchObject({ provider: "payme", amount_uzs: 600000, months: 3, status: "paid" });
    expect(await one(`select status from public.group_requests where payment_id = $1`, [perf.group_payment_id])).toMatchObject({ status: "joined" });
    const m1 = await one<{ paid_until: Date }>(`select paid_until from public.group_members where group_id = $1 and user_id = $2`, [group, U]);
    expect(m1.paid_until.getTime()).toBeGreaterThan(now() + 80 * 86400_000);
    expect(await one(`select plan from public.subscriptions where payment_id = $1`, [perf.group_payment_id])).toMatchObject({ plan: "guruh" });

    // Takror Perform — yangi to'lov yozilmaydi
    const again = await rpc("PerformTransaction", { id: tx });
    expect(again.result).toMatchObject({ state: 2 });
    expect(again.group_payment_id).toBeUndefined();
    expect((await one<{ n: number }>(`select count(*)::int as n from public.payments where provider = 'payme'`)).n).toBe(1);

    // Bekor (pul qaytarildi): to'lov refunded, a'zolik muddati qaytadi
    expect((await rpc("CancelTransaction", { id: tx, reason: 5 })).result).toMatchObject({ state: -2 });
    expect(await one(`select status from public.payments where id = $1`, [perf.group_payment_id])).toMatchObject({ status: "refunded" });
    const m2 = await one<{ paid_until: Date }>(`select paid_until from public.group_members where group_id = $1 and user_id = $2`, [group, U]);
    expect(m2.paid_until.getTime()).toBeLessThan(now() + 86400_000);
  });

  it("noma'lum guruh / tarif — rad", async () => {
    expect((await one<{ r: unknown }>(`select public.create_payme_group_order($1, 999999, 'imtihon') as r`, [U])).r).toMatchObject({ ok: false, reason: "group" });
    expect((await one<{ r: unknown }>(`select public.create_payme_group_order($1, $2, 'yoq') as r`, [U, group])).r).toMatchObject({ ok: false, reason: "option" });
  });
});
