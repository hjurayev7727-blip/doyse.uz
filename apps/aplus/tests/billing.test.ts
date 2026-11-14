// Dars to'lov nazorati: muddat (Toshkent kunlari), yangi a'zoga +1 oy, to'lovdan keyin qizil holat tozalanadi.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { asUser, createTestDb } from "./helpers/db";

vi.mock("server-only", () => ({}));

describe("daysUntil", () => {
  it("Toshkent kuni bo'yicha farq (manfiy — kechikish)", async () => {
    const { daysUntil } = await import("@/lib/billing");
    const now = Date.parse("2026-11-10T20:30:00Z"); // Toshkentda 11-noyabr 01:30
    expect(daysUntil("2026-11-11T05:00:00Z", now)).toBe(0);
    expect(daysUntil("2026-11-14T05:00:00Z", now)).toBe(3);
    expect(daysUntil("2026-11-07T05:00:00Z", now)).toBe(-4);
  });
});

let db: PGlite;
const T = "00000000-0000-0000-0000-00000000b001";
const S = "00000000-0000-0000-0000-00000000b011";
beforeAll(async () => {
  db = await createTestDb({ bundle: true });
  for (const id of [T, S]) await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, '{"full_name":"X"}')`, [id, `${id.slice(-4)}@x.uz`]);
  await db.query(`update public.profiles set role = 'teacher' where id = $1`, [T]);
}, 60_000);

describe("a'zolik muddati", () => {
  it("yangi a'zo: muddat ko'rsatilmasa — qo'shilgan kundan +1 oy; to'lov uzaytirsa — qizil va so'rov tozalanadi", async () => {
    const g = await asUser(db, T, async () => (await db.query<{ id: number }>(`insert into public.groups (teacher_id, name) values ($1, 'G') returning id`, [T])).rows[0]);
    await db.query(`insert into public.group_members (group_id, user_id, joined_at) values ($1, $2, '2026-10-05T10:00:00Z')`, [g.id, S]);
    const m = (await db.query<{ paid_until: string }>(`select paid_until::text from public.group_members where user_id = $1`, [S])).rows[0];
    expect(m.paid_until.startsWith("2026-11-05")).toBe(true);
    await db.query(`update public.group_members set red_at = now(), ext_requested_at = now() where user_id = $1`, [S]);
    await db.query(`update public.group_members set paid_until = now() + interval '30 days' where user_id = $1`, [S]);
    const r = (await db.query<{ red_at: string | null; ext: string | null }>(`select red_at, ext_requested_at ext from public.group_members where user_id = $1`, [S])).rows[0];
    expect(r).toEqual({ red_at: null, ext: null });
  });
});

describe("guruh to'lov kuni (billing_day) va tarif sanasi (until)", () => {
  it("muddat keyingi N-sanagacha (Toshkent kun oxiri); until bo'lsa — aynan o'sha sana; yangi a'zo — oxirgi N-sana", async () => {
    const g = (await db.query<{ id: number }>(
      `insert into public.groups (teacher_id, name, billing_day, options) values ($1, 'B', 8, '[{"code":"oy","title":"1 oy","price_uzs":149000,"months":1},{"code":"imtihon","title":"Imtihongacha","price_uzs":299000,"months":3,"until":"2030-12-23"}]') returning id`, [T])).rows[0];
    const due = async (code: string, cur: string | null, months = 1) =>
      (await db.query<{ d: string }>(`select to_char(public.group_next_due($1, $2, $3::timestamptz, $4) at time zone 'Asia/Tashkent', 'YYYY-MM-DD HH24:MI') d`, [g.id, code, cur, months])).rows[0].d;
    expect(await due("oy", "2030-03-08T18:59:59Z")).toBe("2030-04-08 23:59"); // to'lov kuni o'tgan — keyingi oyning 8-si
    expect(await due("oy", "2030-03-15T10:00:00Z")).toBe("2030-04-08 23:59");
    expect(await due("oy", "2030-03-05T10:00:00Z")).toBe("2030-03-08 23:59");
    expect(await due("oy", "2030-03-15T10:00:00Z", 2)).toBe("2030-05-08 23:59");
    expect(await due("imtihon", "2030-03-15T10:00:00Z", 3)).toBe("2030-12-23 23:59");
    const S2 = "00000000-0000-0000-0000-00000000b012";
    await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, 'b012@x.uz', '{"full_name":"Y"}')`, [S2]);
    await db.query(`insert into public.group_members (group_id, user_id, joined_at) values ($1, $2, '2026-10-10T10:00:00Z')`, [g.id, S2]);
    const m = (await db.query<{ d: string }>(`select to_char(paid_until at time zone 'Asia/Tashkent', 'YYYY-MM-DD') d from public.group_members where user_id = $1`, [S2])).rows[0];
    expect(m.d).toBe("2026-10-08");
  });
});
