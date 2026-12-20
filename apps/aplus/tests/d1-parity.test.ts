// D1 ko'chirish: pul funksiyalari Postgres (asl plpgsql, PGlite) va D1 (TS nusxa, node:sqlite) da bir xil natija beradimi.
// Holat Postgres'da quriladi, eksport skriptining o'zi (scripts/d1/transfer.ts) bilan D1 ga ko'chiriladi — import ham tekshiriladi.
import type { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { beforeAll, describe, expect, it } from "vitest";
import { premiumKredit } from "../src/lib/d1/rpc/money";
// 20.12: prodda Premium krediti o'chiq; bu testlar eski kredit hisobining paritetini tekshiradi
premiumKredit.on = true;
import { diffStats, exportChunk, newStats, orderBy, statsOf } from "../scripts/d1/transfer";
import { deferredCols, tableOrderRt } from "../scripts/d1/order";
import { RPCS } from "../src/lib/d1/rpc";
import { addMonthsSql } from "../src/lib/d1/rpc/money";
import { createD1Client } from "../src/lib/d1/client";
import { SCHEMA } from "../src/lib/d1/schema.gen";
import type { Row, Sql } from "../src/lib/d1/types";
import { createTestDb } from "./helpers/db";
import { createD1TestDb, sqliteSql } from "./helpers/sqlite";

let pg: PGlite;
let lite: DatabaseSync;
let d1: Sql;
const R = "00000000-0000-0000-0000-00000000d001"; // taklif qiluvchi
const U = "00000000-0000-0000-0000-00000000d002"; // taklif bilan kelgan, Premium oladi
const V = "00000000-0000-0000-0000-00000000d003"; // Premium krediti + chegirma bilan guruhga
const W = "00000000-0000-0000-0000-00000000d004"; // chek bilan so'rovlar
const T = "00000000-0000-0000-0000-00000000d005"; // ustoz
let group: number;

const pgRpc = async (fn: string, args: unknown[]) => {
  const ph = args.map((a, i) => `$${i + 1}${typeof a === "object" && a !== null ? "::jsonb" : ""}`).join(", ");
  return (await pg.query<{ r: unknown }>(`select public.${fn}(${ph}) as r`, args.map((a) => (typeof a === "object" && a !== null ? JSON.stringify(a) : a)))).rows[0].r;
};
const d1Rpc = (fn: string, args: Record<string, unknown>) => RPCS[fn](d1, args, { uid: null });

/** Vaqt, tasodifiy kod va id larni solishtirishdan chiqaramiz */
const norm = (x: unknown): unknown => JSON.parse(JSON.stringify(x), (k, v) =>
  /_time$|^time$/.test(k) && typeof v === "number" ? "T" : k === "code" && typeof v === "string" && /^A[A-Z0-9]{9}$/.test(v) ? "CODE" : /(^|_)id$/.test(k) && typeof v === "number" ? "ID" : v);

async function copyPgToD1() {
  lite = createD1TestDb(":memory:", { triggers: false });
  d1 = sqliteSql(lite);
  const bad: string[] = [];
  const defer = deferredCols(SCHEMA), fixups: string[] = [];
  for (const t of tableOrderRt(SCHEMA)) {
    const rows = (await pg.query<Row>(`select * from public."${t}" order by ${orderBy(SCHEMA, t)}`)).rows;
    const st = newStats();
    for (const s of exportChunk(SCHEMA, t, rows, st, defer[t], fixups)) lite.exec(s);
    if (defer[t]) continue; // xesh fixup dan keyin tekshiriladi (parity.ts dagi kabi) — bu yerda faqat sikl yo'q jadvallar
    const back = statsOf(SCHEMA, t, lite.prepare(`select * from "${t}"`).all() as Row[], true);
    const d = diffStats(st, back);
    if (d.length) bad.push(`${t}: ${d.join("; ")}`);
  }
  for (const f of fixups) lite.exec(f);
  // Triggerlar importdan KEYIN (aks holda import paytida referal/obuna triggerlari qayta ishlaydi)
  lite.exec(readFileSync(join(__dirname, "..", "d1", "0002_triggers.sql"), "utf8"));
  return bad;
}

const both = async (pgFn: string, pgArgs: unknown[], d1Args: Record<string, unknown>) => {
  const a = await pgRpc(pgFn, pgArgs);
  const b = await d1Rpc(pgFn, d1Args);
  return { pg: a as Record<string, unknown>, d1: b as Record<string, unknown> };
};
const payme = async (method: string, params: Record<string, unknown>) => both("payme_rpc", [method, params], { p_method: method, p_params: params });

/** Ikkala bazada bir xil so'rov, vaqtlar daqiqagacha yaxlitlanadi */
async function snap(q: string, p: unknown[] = []) {
  const round = (r: Row) => Object.fromEntries(Object.entries(r).map(([k, v]) => {
    if (v instanceof Date) return [k, v.toISOString().slice(0, 15)];
    if (typeof v === "string" && /^\d{4}-\d\d-\d\dT/.test(v)) return [k, new Date(v).toISOString().slice(0, 15)];
    if (typeof v === "boolean") return [k, Number(v)];
    return [k, v];
  }));
  const a = (await pg.query<Row>(q.replace(/\?/g, (() => { let i = 0; return () => `$${++i}`; })()), p)).rows.map(round);
  const b = (await d1.all(q, p)).map(round);
  return { pg: a, d1: b };
}

beforeAll(async () => {
  pg = await createTestDb({ bundle: true });
  for (const [id, n] of [[R, "Rustam"], [U, "Umid"], [V, "Vali"], [W, "Vohid"], [T, "Ustoz"]])
    await pg.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, `${id.slice(-4)}@x.uz`, JSON.stringify({ full_name: n })]);
  await pg.query(`update public.profiles set role = 'teacher' where id = $1`, [T]);
  // U ni R taklif qilgan: bot_starts → telegram_id (referee_welcome_discount triggeri Postgres'da ishlaydi)
  await pg.query(`insert into public.bot_starts (telegram_id, source, referrer, created_at) values (7001, 'ref', $1, now() - interval '1 hour')`, [R]);
  await pg.query(`update public.profiles set telegram_id = 7001 where id = $1`, [U]);
  // V: to'langan 3 oylik Premium (1 oy o'tgan) + 20% dars chegirmasi
  await pg.query(`insert into public.payments (id, user_id, provider, amount_uzs, months, status, plan_code, paid_at) values (900001, $1, 'manual', 129000, 3, 'paid', 'oy3', now() - interval '30 days')`, [V]);
  await pg.query(`insert into public.subscriptions (user_id, plan, starts_at, ends_at, source, payment_id) values ($1, 'oy3', now() - interval '30 days', now() + interval '60 days', 'payment', 900001)`, [V]);
  await pg.query(`update public.profiles set discount_code = 'DARS20', discount_pct = 20, discount_scope = 'dars', discount_until = now() + interval '3 days' where id = $1`, [V]);
  group = (await pg.query<{ id: number }>(`insert into public.groups (teacher_id, name, seats) values ($1, 'Kurs', 50) returning id`, [T])).rows[0].id;
  await pg.query(`insert into public.payme_orders (code, user_id, kind, plan_code, months, amount_uzs) values ('APLAN00001', $1, 'plan', 'oy1', 1, 49000)`, [U]);
  // Kitob buyurtmasi
  await pg.query(`insert into public.payme_orders (code, user_id, kind, months, amount_uzs, book_code, book_variant) values ('ABOOK00001', $1, 'book', 1, 90000, 'qt', 'pdf')`, [W]);
}, 120_000);

describe("D1 ko'chirish — eksport/import", () => {
  it("har jadval: qator soni va checksum mos", async () => {
    expect(await copyPgToD1()).toEqual([]);
  });
});

describe("D1 ko'chirish — oy qo'shish (Postgres interval bilan bir xil)", () => {
  it("oy oxiri, kabisa yili, manfiy oy", async () => {
    for (const at of ["2026-01-31T10:20:30.123Z", "2027-12-31T23:59:59.999Z", "2028-02-29T00:00:00.000Z", "2026-03-30T05:00:00.000Z", "2026-11-25T18:59:59.000Z"])
      for (const n of [1, 3, 12, -1, -3, 0]) {
        const want = (await pg.query<{ v: Date }>(`select $1::timestamptz + make_interval(months => $2) v`, [at, n])).rows[0].v.toISOString();
        const got = (await d1.all(`SELECT ${addMonthsSql("x", n)} v FROM (SELECT ? x)`, [at]))[0].v;
        expect(got, `${at} ${n}`).toBe(want);
      }
  });
});

describe("D1 ko'chirish — Payme (payme_rpc) Postgres bilan bir xil", () => {
  const order = { order_id: "APLAN00001" };
  it("Check/Create/Perform/takror/Check/GetStatement/Cancel", async () => {
    for (const [m, p] of [
      ["CheckPerformTransaction", { amount: 1, account: order }],
      ["CheckPerformTransaction", { amount: "x", account: order }],
      ["CheckPerformTransaction", { amount: 4900000, account: { order_id: "AXXXXXXXXX" } }],
      ["CheckPerformTransaction", { amount: 4900000, account: order }],
      ["CreateTransaction", { id: "tx-plan", time: Date.now(), amount: 4900000, account: order }],
      ["CreateTransaction", { id: "tx-plan", time: Date.now(), amount: 4900000, account: order }],
      ["CreateTransaction", { id: "tx-other", time: Date.now(), amount: 4900000, account: order }],
      ["PerformTransaction", { id: "tx-plan" }],
      ["PerformTransaction", { id: "tx-plan" }],
      ["PerformTransaction", { id: "tx-none" }],
      ["CheckTransaction", { id: "tx-plan" }],
      ["GetStatement", { from: 0, to: Date.now() + 60_000 }],
      ["UnknownMethod", {}],
    ] as const) {
      const r = await payme(m, p);
      expect(norm(r.d1), `${m} ${JSON.stringify(p)}`).toEqual(norm(r.pg));
    }
    // to'lov, obuna, referal mukofotlari (triggerlar) bir xil
    expect((await snap(`select provider, amount_uzs, months, status, plan_code from payments where user_id = ? order by id`, [U]))).toSatisfy((s: { pg: Row[]; d1: Row[] }) => JSON.stringify(s.pg) === JSON.stringify(s.d1));
    const subs = await snap(`select user_id, plan, source, starts_at, ends_at from subscriptions where user_id in (?, ?) order by user_id, source, plan`, [U, R]);
    expect(subs.d1).toEqual(subs.pg);
    expect(subs.pg.length).toBeGreaterThanOrEqual(3); // to'lov + ikkala tomonga 7 kun
    const rew = await snap(`select referrer, referee, kind, days, amount_uzs, status from referral_rewards order by kind`);
    expect(rew.d1).toEqual(rew.pg);
    const disc = await snap(`select discount_code, discount_pct, discount_scope from profiles where id = ?`, [R]);
    expect(disc.d1).toEqual(disc.pg);

    // Pul qaytarildi: obuna qisqaradi, to'lov refunded
    const c = await payme("CancelTransaction", { id: "tx-plan", reason: 5 });
    expect(norm(c.d1)).toEqual(norm(c.pg));
    expect(norm((await payme("CancelTransaction", { id: "tx-plan", reason: 5 })).d1)).toMatchObject({ result: { state: -2 } });
    const after = await snap(`select p.status, s.plan, s.ends_at from payments p join subscriptions s on s.payment_id = p.id where p.user_id = ?`, [U]);
    expect(after.d1).toEqual(after.pg);
  });

  it("kitob buyurtmasi: book_order qaytadi, holat paid", async () => {
    const book = { order_id: "ABOOK00001" };
    await payme("CreateTransaction", { id: "tx-book", time: Date.now(), amount: 9000000, account: book });
    const r = await payme("PerformTransaction", { id: "tx-book" });
    expect(norm(r.d1)).toEqual(norm(r.pg));
    expect((r.d1 as { book_order?: string }).book_order).toBe("ABOOK00001");
  });

  it("muddati o'tgan tranzaksiya (12 soat) — Timeout va bekor", async () => {
    await pg.query(`insert into public.payme_orders (code, user_id, kind, plan_code, months, amount_uzs) values ('AOLD000001', $1, 'plan', 'oy1', 1, 49000)`, [W]);
    await d1.run(`insert into payme_orders (code, user_id, kind, plan_code, months, amount_uzs) values ('AOLD000001', ?, 'plan', 'oy1', 1, 49000)`, [W]);
    const old = Date.now() - 13 * 3600_000;
    const cr = await payme("CreateTransaction", { id: "tx-old", time: old, amount: 4900000, account: { order_id: "AOLD000001" } });
    expect(norm(cr.d1)).toEqual(norm(cr.pg));
    const pf = await payme("PerformTransaction", { id: "tx-old" });
    expect(norm(pf.d1)).toEqual(norm(pf.pg));
    expect(pf.d1).toMatchObject({ error: { code: -31008 } });
    const st = await snap(`select status from payme_orders where code = 'AOLD000001'`);
    expect(st.d1).toEqual(st.pg);
  });
});

describe("D1 ko'chirish — guruh to'lovi (summa serverda: variant → chegirma → Premium krediti)", () => {
  it("create_payme_group_order va Perform: a'zolik, kredit, obunalar bir xil", async () => {
    const r = await both("create_payme_group_order", [V, group, "imtihon"], { p_user: V, p_group: group, p_option: "imtihon" });
    expect(norm(r.d1)).toEqual(norm(r.pg));
    expect(r.pg).toMatchObject({ ok: true });
    // takror — o'sha buyurtma
    const again = await d1Rpc("create_payme_group_order", { p_user: V, p_group: group, p_option: "imtihon" }) as { code: string };
    expect(again.code).toBe((r.d1 as { code: string }).code);
    for (const bad of [[V, 999999, "imtihon"], [V, group, "yoq"]] as const) {
      const x = await both("create_payme_group_order", [...bad], { p_user: bad[0], p_group: bad[1], p_option: bad[2] });
      expect(norm(x.d1)).toEqual(norm(x.pg));
    }
    const amount = Number((r.pg as { amount_uzs: number }).amount_uzs) * 100;
    for (const [side, code] of [["pg", (r.pg as { code: string }).code], ["d1", (r.d1 as { code: string }).code]] as const) {
      const p = { id: "tx-grp", time: Date.now(), amount, account: { order_id: code } };
      const res = side === "pg" ? await pgRpc("payme_rpc", ["CreateTransaction", p]) : await d1Rpc("payme_rpc", { p_method: "CreateTransaction", p_params: p });
      expect(res).toMatchObject({ result: { state: 1 } });
    }
    const pf = await payme("PerformTransaction", { id: "tx-grp" });
    expect(norm(pf.d1)).toEqual(norm(pf.pg));
    for (const q of [
      [`select status, full_name, option_code from group_requests where user_id = ?`, [V]],
      [`select provider, amount_uzs, months, status, promo_code, credit_uzs from payments where user_id = ? order by provider`, [V]],
      [`select plan, source, starts_at, ends_at from subscriptions where user_id = ? order by plan, starts_at`, [V]],
      [`select paid_until, expiry_notified_at from group_members where user_id = ?`, [V]],
      [`select discount_code from profiles where id = ?`, [V]],
    ] as const) {
      const s = await snap(q[0], [...q[1]]);
      expect(s.d1, q[0]).toEqual(s.pg);
    }
    // Refund: a'zolik muddati qaytadi
    const c = await payme("CancelTransaction", { id: "tx-grp", reason: 5 });
    expect(norm(c.d1)).toEqual(norm(c.pg));
    const m = await snap(`select paid_until from group_members where user_id = ?`, [V]);
    expect(m.d1).toEqual(m.pg);
  });
});

describe("D1 ko'chirish — chek bilan to'lovlar (dublikat chek, bitta kutilayotgan)", () => {
  it("create_group_request: hamma holatlar Postgres bilan bir xil", async () => {
    const call = (u: string, g: number, opt: string, sha: string) =>
      both("create_group_request", [u, g, "  Vohid Aliyev ", "+998901234567", `r/${sha}.jpg`, sha, opt],
        { p_user: u, p_group: g, p_name: "  Vohid Aliyev ", p_phone: "+998901234567", p_receipt: `r/${sha}.jpg`, p_sha256: sha, p_option: opt });
    for (const [u, g, opt, sha] of [
      [T, group, "imtihon", "s0"], // o'z guruhi
      [W, 999999, "imtihon", "s1"], // guruh yo'q
      [W, group, "yoq", "s2"], // variant yo'q
      [W, group, "imtihon", "s3"], // ok
      [W, group, "imtihon", "s4"], // kutilayotgan bor
    ] as const) {
      const r = await call(u, g, opt, sha);
      expect(norm(r.d1), `${u} ${opt} ${sha}`).toEqual(norm(r.pg));
    }
    // boshqa foydalanuvchi o'sha chek bilan — dublikat
    const dup = await call(U, group, "imtihon", "s3");
    expect(norm(dup.d1)).toEqual(norm(dup.pg));
    expect(dup.d1).toMatchObject({ ok: false, reason: "duplicate_receipt" });
    const s = await snap(`select g.full_name, g.phone, g.status, p.amount_uzs, p.months, p.status, p.receipt_sha256, p.credit_uzs, g.payment_id = p.id as linked
      from group_requests g join payments p on p.group_request_id = g.id where g.user_id = ?`, [W]);
    expect(s.d1).toEqual(s.pg);
    // Rad etish → so'rov ham rad (trigger)
    await pg.query(`update public.payments set status = 'rejected' where user_id = $1 and status = 'pending'`, [W]);
    await d1.run(`update payments set status = 'rejected' where user_id = ? and status = 'pending'`, [W]);
    const rj = await snap(`select status from group_requests where user_id = ?`, [W]);
    expect(rj.d1).toEqual(rj.pg);
  });

  it("create_manual_payment: ok, kutilayotgan, dublikat, tarif yo'q, bloklangan", async () => {
    const call = (u: string, plan: string, sha: string) =>
      both("create_manual_payment", [u, plan, `r/${sha}`, sha], { p_user: u, p_plan: plan, p_receipt: `r/${sha}`, p_sha256: sha });
    for (const [u, plan, sha] of [[W, "oy3", "m1"], [W, "oy3", "m2"], [R, "oy1", "m1"], [R, "yoq", "m3"]] as const) {
      const r = await call(u, plan, sha);
      expect(norm(r.d1), `${u} ${plan} ${sha}`).toEqual(norm(r.pg));
    }
    await pg.query(`update public.profiles set fake_receipts = 2 where id = $1`, [R]);
    await d1.run(`update profiles set fake_receipts = 2 where id = ?`, [R]);
    expect(norm((await call(R, "oy1", "m9")).d1)).toEqual({ ok: false, reason: "blocked" });
    // Parallel ikki so'rov bir xil chek bilan: biri o'tadi, ikkinchisi duplicate_receipt (unique indeks)
    const [a, b] = await Promise.all([U, T].map((u) => d1Rpc("create_manual_payment", { p_user: u, p_plan: "oy1", p_receipt: "r/x", p_sha256: "race" })));
    expect([a, b].map((x) => (x as { ok: boolean }).ok).sort()).toEqual([false, true]);
  });
});

describe("D1 klient (supabase-js o'rnida)", () => {
  it("select embed, !inner, filtrlar, count, upsert, update, rpc", async () => {
    const db = createD1Client(d1, RPCS);
    const { data: req } = await db.from("group_requests").select("id, status, groups(name, teacher_id), payments!group_requests_payment_id_fkey(amount_uzs, status)").eq("user_id", W).limit(1).maybeSingle();
    expect(req).toMatchObject({ status: "rejected", groups: { name: "Kurs", teacher_id: T } });
    const { data: mem } = await db.from("group_members").select("user_id, groups!inner(name, grants_premium)").eq("groups.grants_premium", false);
    expect((mem as Row[]).every((m) => (m.groups as Row).grants_premium === false)).toBe(true);
    const { count } = await db.from("profiles").select("*", { count: "exact", head: true }).or(`role.eq.teacher,telegram_id.eq.7001`);
    expect(count).toBe(2);
    const { data: up, error } = await db.from("app_settings").upsert({ key: "d1_test", value: { a: [1, 2] } }, { onConflict: "key" }).select().single();
    expect(error).toBeNull();
    expect(up).toMatchObject({ key: "d1_test", value: { a: [1, 2] } });
    const { data: u2 } = await db.from("profiles").update({ bot_enabled: true }).eq("id", W).select("id, bot_enabled, perms").single();
    expect(u2).toEqual({ id: W, bot_enabled: true, perms: [] });
    expect((await db.from("profiles").update({ bot_enabled: true })).error?.code).toBe("21000");
    const { data: grp } = await db.from("profiles").select("id, groups!groups_teacher_id_fkey(count)").eq("id", T).single();
    expect(grp).toEqual({ id: T, groups: [{ count: 1 }] });
    expect((await db.rpc("yoq_funksiya")).error?.message).toMatch(/ko'chirilmagan/);
    const { data: pc } = await db.rpc("payme_rpc", { p_method: "CheckTransaction", p_params: { id: "tx-plan" } });
    expect(pc).toMatchObject({ result: { state: -2 } });
  });
});
