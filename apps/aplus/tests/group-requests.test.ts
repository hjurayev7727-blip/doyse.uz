// Darsga faqat ustoz biriktiradi: so'rov + chek → admin tasdiqlaydi → avtomatik guruhga qo'shiladi va Premium beriladi.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb } from "./helpers/db";
import { normalizePhone } from "@/lib/group-request";

let db: PGlite;
const T = "00000000-0000-0000-0000-00000000d001"; // ustoz
const S1 = "00000000-0000-0000-0000-00000000d011";
const S2 = "00000000-0000-0000-0000-00000000d012";
const OUT = "00000000-0000-0000-0000-00000000d013";
const ADMIN = "00000000-0000-0000-0000-00000000d0ad";
let group: { id: number; free_code: string };

const one = async <T>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0];
const rpc = async <T>(sql: string, params: unknown[] = []) => (await one<{ r: T }>(sql, params)).r;
const request = (user: string, sha: string) =>
  rpc<{ ok: boolean; reason?: string; payment_id?: number; request_id?: number }>(
    `select public.create_group_request($1, $2, 'Ali Valiyev', '+998901234567', 'r/x.png', $3) as r`, [user, group.id, sha]);

beforeAll(async () => {
  db = await createTestDb({ bundle: true });
  for (const [id, name] of [[T, "Ustoz"], [S1, "Ali"], [S2, "Vali"], [OUT, "Begona"], [ADMIN, "Admin"]]) {
    await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, `${id.slice(-4)}@x.uz`, JSON.stringify({ full_name: name })]);
  }
  await db.query(`update public.profiles set role = 'teacher' where id = $1`, [T]);
  await db.query(`update public.profiles set role = 'admin' where id = $1`, [ADMIN]);
  group = await asUser(db, T, () => one<{ id: number; free_code: string }>(`insert into public.groups (teacher_id, name) values ($1, 'Kurs') returning id, free_code`, [T]));
}, 60_000);

describe("guruhga so'rov", () => {
  it("so'rov 300 000 so'mlik kutilayotgan to'lov yaratadi; tasdiqlansa — guruhga qo'shiladi va Premium", async () => {
    const r = await request(S1, "sha-1");
    expect(r).toMatchObject({ ok: true });
    const pay = await one<{ amount_uzs: number; status: string; months: number }>(`select amount_uzs, status, months from public.payments where id = $1`, [r.payment_id]);
    expect(pay).toMatchObject({ amount_uzs: 300000, status: "pending", months: 1 });
    // imtihongacha tarifi — chegirma bilan
    const r2 = await rpc<{ ok: boolean; payment_id?: number }>(`select public.create_group_request($1, $2, 'Vali', '+998901112233', 'r/y.png', 'sha-imt', 'imtihon') as r`, [S2, group.id]);
    expect(await one(`select amount_uzs, months from public.payments where id = $1`, [r2.payment_id])).toMatchObject({ amount_uzs: 600000, months: 3 });
    await rpc(`select public.reject_payment($1, $2, 'test') as r`, [ADMIN, r2.payment_id]);
    // ikkinchi so'rov — oldingisi ko'rib chiqilguncha yo'q
    expect(await request(S1, "sha-2")).toMatchObject({ ok: false, reason: "pending" });

    const a = await rpc<{ ok: boolean; group_id: number }>(`select public.approve_payment($1, $2) as r`, [ADMIN, r.payment_id]);
    expect(a).toMatchObject({ ok: true, group_id: group.id });
    expect(await one(`select 1 as x from public.group_members where group_id = $1 and user_id = $2`, [group.id, S1])).toBeTruthy();
    expect(await one<{ status: string }>(`select status from public.group_requests where id = $1`, [r.request_id])).toMatchObject({ status: "joined" });
    const sub = await one<{ plan: string }>(`select plan from public.subscriptions where user_id = $1 and ends_at > now()`, [S1]);
    expect(sub).toMatchObject({ plan: "guruh" });
    // muddatli a'zo — uzaytirish so'rovini yubora oladi
    expect(await request(S1, "sha-3")).toMatchObject({ ok: true });
  });

  it("rad etilsa yoki soxta deb belgilansa — so'rov yopiladi, guruhga qo'shilmaydi", async () => {
    const r = await request(S2, "sha-4");
    await rpc(`select public.reject_payment($1, $2, 'yo''q') as r`, [ADMIN, r.payment_id]);
    expect(await one<{ status: string }>(`select status from public.group_requests where id = $1`, [r.request_id])).toMatchObject({ status: "rejected" });
    expect(await one(`select 1 as x from public.group_members where group_id = $1 and user_id = $2`, [group.id, S2])).toBeUndefined();

    const r2 = await request(S2, "sha-5");
    await rpc(`select public.mark_fake_payment($1, $2) as r`, [ADMIN, r2.payment_id]);
    expect(await one<{ status: string }>(`select status from public.group_requests where id = $1`, [r2.request_id])).toMatchObject({ status: "rejected" });
  });

  it("bir xil chek qayta ishlatilmaydi; ustoz o'z guruhiga so'rov yubormaydi", async () => {
    expect(await request(OUT, "sha-1")).toMatchObject({ ok: false, reason: "duplicate_receipt" });
    expect(await request(T, "sha-9")).toMatchObject({ ok: false, reason: "own" });
  });

  it("so'rovlarni o'quvchi o'zi va guruh ustozi ko'radi, begona — yo'q", async () => {
    const mine = await asUser(db, S1, () => db.query(`select id from public.group_requests`));
    expect(mine.rows.length).toBe(2); // birinchi so'rov + uzaytirish
    const teacher = await asUser(db, T, () => db.query(`select id from public.group_requests`));
    expect(teacher.rows.length).toBeGreaterThanOrEqual(3);
    const out = await asUser(db, OUT, () => db.query(`select id from public.group_requests`));
    expect(out.rows.length).toBe(0);
  });

  it("ochiq guruhlar ro'yxati va telefon raqami tozalanishi", async () => {
    const groups = await asUser(db, OUT, () => db.query<{ name: string }>(`select * from public.open_groups()`));
    expect(groups.rows.map((g) => g.name)).toContain("Kurs");
    expect(normalizePhone("90 123 45 67")).toBe("+998901234567");
    expect(normalizePhone("+998 (90) 123-45-67")).toBe("+998901234567");
    expect(normalizePhone("123")).toBeNull();
  });
});
