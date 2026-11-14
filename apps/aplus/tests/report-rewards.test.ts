// Savoldagi xato haqida xabar: tasdiqlansa savol yashiriladi, birinchi xabar egasiga +3 kun (bir marta).
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/db";

let db: PGlite;
let n = 0;
const newUser = async (role = "student") => {
  const id = `00000000-0000-0000-0000-0000000e${String(++n).padStart(4, "0")}`;
  await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `r${n}@x.uz`]);
  if (role !== "student") await db.query(`update public.profiles set role = $2 where id = $1`, [id, role]);
  return id;
};
const decide = async (rep: number, admin: string, ok: boolean) =>
  (await db.query<{ r: { ok: boolean; rewarded?: boolean; reason?: string } }>(`select public.decide_report($1, $2, $3) as r`, [rep, admin, ok])).rows[0].r;
const report = async (q: number, u: string) =>
  (await db.query<{ id: number }>(`insert into public.reports (question_id, user_id, message) values ($1, $2, 'xato bor') returning id`, [q, u])).rows[0].id;
const days = async (u: string) =>
  (await db.query<{ n: number }>(`select count(*)::int n from public.subscriptions where user_id = $1 and source = 'report'`, [u])).rows[0].n;

beforeAll(async () => {
  db = await createTestDb();
}, 60_000);

describe("decide_report", () => {
  it("tasdiq: savol review'ga, birinchisiga +3 kun; ikkinchisiga yo'q; rad — mukofotsiz; oddiy foydalanuvchi qaror qila olmaydi", async () => {
    const admin = await newUser("admin");
    const a = await newUser();
    const b = await newUser();
    const q = (await db.query<{ id: number }>(`insert into public.questions (type, stem, answer, status) values ('single', 'Q', '{"index":0}', 'published') returning id`)).rows[0].id;
    const r1 = await report(q, a);
    const r2 = await report(q, b);
    expect((await decide(r1, a, true)).reason).toBe("forbidden");
    expect(await decide(r1, admin, true)).toMatchObject({ ok: true, rewarded: true });
    expect((await db.query<{ status: string }>(`select status from public.questions where id = $1`, [q])).rows[0].status).toBe("review");
    expect(await days(a)).toBe(1);
    expect(await decide(r1, admin, true)).toMatchObject({ ok: false, reason: "done" });
    expect(await decide(r2, admin, true)).toMatchObject({ ok: true, rewarded: false });
    expect(await days(b)).toBe(0);
    const r3 = await report(q, b);
    expect(await decide(r3, admin, false)).toMatchObject({ ok: true, rewarded: false });
    expect(await days(b)).toBe(0);
  });
});
