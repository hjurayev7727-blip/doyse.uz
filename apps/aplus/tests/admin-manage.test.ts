// Admin boshqaruvi: huquqlar, ustoz o'z guruhi so'rovini tasdiqlashi, guruh tarifi/o'rni, qaytarish, foydalanuvchi filtri.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb } from "./helpers/db";

let db: PGlite;
const T = "00000000-0000-0000-0000-00000000f001"; // ustoz
const T2 = "00000000-0000-0000-0000-00000000f002"; // boshqa ustoz
const S = "00000000-0000-0000-0000-00000000f011";
const S2 = "00000000-0000-0000-0000-00000000f012";
const MOD = "00000000-0000-0000-0000-00000000f0aa"; // «payments» huquqli o'quvchi
let gid: number;

const one = async <R>(sql: string, p: unknown[] = []) => (await db.query<R>(sql, p)).rows[0];
const rpc = async <R>(sql: string, p: unknown[] = []) => (await one<{ r: R }>(sql, p)).r;
const request = (u: string, sha: string, opt = "oy") =>
  rpc<{ ok: boolean; reason?: string; payment_id?: number }>(`select public.create_group_request($1, $2, 'Ali', '+998901234567', 'r/x.png', $3, $4) as r`, [u, gid, sha, opt]);

beforeAll(async () => {
  db = await createTestDb({ bundle: true });
  for (const [id, n] of [[T, "Ustoz"], [T2, "Ustoz2"], [S, "Ali"], [S2, "Vali"], [MOD, "Moderator"]]) {
    await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, `${id.slice(-4)}@x.uz`, JSON.stringify({ full_name: n })]);
  }
  await db.query(`update public.profiles set role = 'teacher' where id in ($1, $2)`, [T, T2]);
  await db.query(`update public.profiles set perms = '{payments}' where id = $1`, [MOD]);
  gid = (await asUser(db, T, () => one<{ id: number }>(`insert into public.groups (teacher_id, name) values ($1, 'G') returning id`, [T]))).id;
  await db.query(`update public.groups set seats = 1, options = '[{"code":"oy","title":"1 oy","price_uzs":250000,"months":1}]' where id = $1`, [gid]);
}, 60_000);

describe("admin boshqaruvi", () => {
  it("has_perm: admin emas, lekin huquq berilgan", async () => {
    expect((await one<{ v: boolean }>(`select public.has_perm($1, 'payments') v`, [MOD])).v).toBe(true);
    expect((await one<{ v: boolean }>(`select public.has_perm($1, 'groups') v`, [MOD])).v).toBe(false);
  });

  it("guruhning o'z narxi ishlatiladi; begona ustoz tasdiqlay olmaydi, o'z ustozi tasdiqlaydi va muddat yoziladi", async () => {
    const r = await request(S, "m-1");
    expect(r.ok).toBe(true);
    expect((await one<{ amount_uzs: number }>(`select amount_uzs from public.payments where id = $1`, [r.payment_id])).amount_uzs).toBe(250000);
    expect(await rpc(`select public.approve_payment($1, $2) as r`, [T2, r.payment_id])).toMatchObject({ ok: false, reason: "forbidden" });
    expect(await rpc(`select public.approve_payment($1, $2) as r`, [T, r.payment_id])).toMatchObject({ ok: true });
    const m = await one<{ paid_until: string }>(`select paid_until from public.group_members where group_id = $1 and user_id = $2`, [gid, S]);
    expect(Date.parse(m.paid_until)).toBeGreaterThan(Date.now() + 25 * 86400_000);
  });

  it("o'rin to'lgan guruhga so'rov qabul qilinmaydi", async () => {
    expect(await request(S2, "m-2")).toMatchObject({ ok: false, reason: "full" });
  });

  it("qaytarish: huquqli xodim — Premium va a'zolik bekor", async () => {
    const pay = await one<{ id: number }>(`select id from public.payments where user_id = $1 and status = 'paid'`, [S]);
    expect(await rpc(`select public.refund_payment($1, $2, 'xato') as r`, [S2, pay.id])).toMatchObject({ ok: false, reason: "forbidden" });
    expect(await rpc(`select public.refund_payment($1, $2, 'xato') as r`, [MOD, pay.id])).toMatchObject({ ok: true });
    expect((await one<{ n: number }>(`select count(*)::int n from public.group_members where user_id = $1`, [S])).n).toBe(0);
    expect((await one<{ n: number }>(`select count(*)::int n from public.subscriptions where user_id = $1 and ends_at > now()`, [S])).n).toBe(0);
  });

  it("admin_users: xodim va blok filtrlari, qidiruv", async () => {
    await db.query(`update public.profiles set blocked_at = now() where id = $1`, [S2]);
    const ids = async (f: string, q = "") => (await db.query<{ id: string }>(`select id from public.admin_users($1, $2, 0, 50)`, [f, q])).rows.map((r) => r.id).sort();
    expect(await ids("xodim")).toEqual([T, T2, MOD].sort());
    expect(await ids("blok")).toEqual([S2]);
    expect(await ids("hammasi", "Moder")).toEqual([MOD]);
  });
});

describe("uzaytirish va promo-kod", () => {
  it("a'zo (muddatli ham, bepul ham) to'lov so'rovini yubora oladi", async () => {
    await db.query(`insert into public.group_members (group_id, user_id, paid_until) values ($1, $2, now() + interval '2 days') on conflict (group_id, user_id) do update set paid_until = excluded.paid_until`, [gid, S]);
    expect(await request(S, "m-renew")).toMatchObject({ ok: true });
    await db.query(`update public.group_members set paid_until = null where group_id = $1 and user_id = $2`, [gid, S]);
    await db.query(`update public.payments set status = 'rejected' where user_id = $1 and status = 'pending'`, [S]);
    expect(await request(S, "m-renew-2")).toMatchObject({ ok: true });
  });

  it("promo-kod: bir kishi bir marta, limit va muddat", async () => {
    await db.query(`insert into public.promo_codes (code, days, max_uses) values ('KUZ', 5, 1)`);
    expect(await rpc(`select public.redeem_promo($1, 'kuz') as r`, [S2])).toMatchObject({ ok: true, days: 5 });
    expect(await rpc(`select public.redeem_promo($1, 'KUZ') as r`, [S2])).toMatchObject({ ok: false, reason: "already" });
    expect(await rpc(`select public.redeem_promo($1, 'KUZ') as r`, [T2])).toMatchObject({ ok: false, reason: "used_up" });
    expect(await rpc(`select public.redeem_promo($1, 'YOQ') as r`, [T2])).toMatchObject({ ok: false, reason: "not_found" });
  });
});

describe("chegirma promo-kodi", () => {
  it("chegirma faollashadi, guruh so'rovi summasi kamayadi, tasdiqlansa chegirma o'chadi", async () => {
    const U = "00000000-0000-0000-0000-00000000f099";
    await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, 'f099@x.uz', '{"full_name":"Chegirmachi"}')`, [U]);
    await db.query(`insert into public.promo_codes (code, kind, pct, scope) values ('DARS20', 'discount', 20, 'dars')`);
    expect(await rpc(`select public.redeem_promo($1, 'DARS20') as r`, [U])).toMatchObject({ ok: true, kind: "discount", pct: 20 });
    await db.query(`update public.groups set seats = null where id = $1`, [gid]);
    const r = await request(U, "disc-1");
    expect(r.ok).toBe(true);
    const pay = await one<{ amount_uzs: number; promo_code: string }>(`select amount_uzs, promo_code from public.payments where id = $1`, [r.payment_id]);
    expect(pay).toMatchObject({ amount_uzs: 200000, promo_code: "DARS20" });
    expect(await rpc(`select public.approve_payment($1, $2) as r`, [T, r.payment_id])).toMatchObject({ ok: true });
    expect((await one<{ c: string | null }>(`select discount_code c from public.profiles where id = $1`, [U])).c).toBeNull();
  });
});

describe("Premium qoldig'i Dars to'loviga", () => {
  it("pulga olingan Premium'ning qolgan qismi (to'langan narxdan) ayiriladi, tasdiqlangach o'sha Premium yakunlanadi", async () => {
    const U = "00000000-0000-0000-0000-00000000f0c1";
    await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, 'f0c1@x.uz', '{"full_name":"Kredit"}')`, [U]);
    // 30 kunlik Premium 30 000 so'mga, 15 kuni qolgan → ~15 000
    const { rows } = await db.query<{ id: number }>(`insert into public.payments (user_id, provider, amount_uzs, months, status, plan_code, paid_at) values ($1, 'manual', 30000, 1, 'paid', 'oy1', now() - interval '15 days') returning id`, [U]);
    await db.query(`insert into public.subscriptions (user_id, plan, starts_at, ends_at, source, payment_id) values ($1, 'oy1', now() - interval '15 days', now() + interval '15 days', 'payment', $2)`, [U, rows[0].id]);
    // sinov Premium hisobga olinmaydi
    await db.query(`insert into public.subscriptions (user_id, plan, starts_at, ends_at, source) values ($1, 'trial', now(), now() + interval '3 days', 'trial')`, [U]);
    const c0 = (await one<{ c: number }>(`select public.premium_credit($1) c`, [U])).c;
    expect([14000, 15000]).toContain(c0); // 1000 so'mgacha pastga yaxlitlanadi
    const r = await request(U, "credit-1");
    expect(r.ok).toBe(true);
    const pay = await one<{ amount_uzs: number; credit_uzs: number }>(`select amount_uzs, credit_uzs from public.payments where id = $1`, [r.payment_id]);
    expect([14000, 15000]).toContain(pay.credit_uzs);
    expect(pay.amount_uzs).toBe(250000 - pay.credit_uzs);
    expect(await rpc(`select public.approve_payment($1, $2) as r`, [T, r.payment_id])).toMatchObject({ ok: true });
    expect((await one<{ c: number }>(`select public.premium_credit($1) c`, [U])).c).toBe(0);
    const paid = await one<{ n: number }>(`select count(*)::int n from public.subscriptions where user_id = $1 and source = 'payment' and plan = 'oy1' and ends_at > now()`, [U]);
    expect(paid.n).toBe(0); // pulli Premium Dars to'loviga o'tkazildi
  });
});

describe("do'st taklifi −30%", () => {
  it("kelgan do'stga Telegram bog'langanda darhol, taklif qilganga do'sti to'laganda −30%", async () => {
    const R = "00000000-0000-0000-0000-00000000f0d1", F = "00000000-0000-0000-0000-00000000f0d2";
    await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, 'f0d1@x.uz', '{"full_name":"Taklifchi"}'), ($2, 'f0d2@x.uz', '{"full_name":"Dost"}')`, [R, F]);
    await db.query(`insert into public.bot_starts (telegram_id, source, referrer) values (777001, 'ref', $1)`, [R]);
    await db.query(`update public.profiles set telegram_id = 777001 where id = $1`, [F]);
    expect(await one(`select discount_code, discount_pct from public.profiles where id = $1`, [F])).toMatchObject({ discount_code: "DOST30", discount_pct: 30 });
    const { rows } = await db.query<{ id: number }>(`insert into public.payments (user_id, provider, amount_uzs, months, status, plan_code) values ($1, 'manual', 34000, 1, 'pending', 'oy1') returning id`, [F]);
    await db.query(`update public.payments set status = 'paid', paid_at = now() where id = $1`, [rows[0].id]);
    expect(await one(`select discount_code, discount_pct from public.profiles where id = $1`, [R])).toMatchObject({ discount_code: "DOST30", discount_pct: 30 });
  });
});
