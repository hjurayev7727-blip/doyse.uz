// Ko'chirishga qarshi himoya: ilovadan chiqishni sanash, savol vaqti, shubhali g'olib sovrini.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { examWatermark, leaveWarning, questionExpired, QUESTION_SEC } from "@/lib/anti-cheat";
import { createTestDb } from "./helpers/db";

let db: PGlite;
let n = 0;
const newUser = async (role = "student") => {
  const id = `00000000-0000-0000-0000-0000000c${String(++n).padStart(4, "0")}`;
  await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `ac${n}@x.uz`]);
  if (role !== "student") await db.query(`update public.profiles set role = $2 where id = $1`, [id, role]);
  return id;
};
const attempt = async (u: string, mode = "mock") =>
  (await db.query<{ id: string }>(`insert into public.attempts (user_id, mode, question_ids, deadline_at) values ($1, $2, '{11,12}', now() + interval '1 hour') returning id`, [u, mode])).rows[0].id;
const leave = async (u: string, a: string, ms: number) =>
  (await db.query<{ r: { ok: boolean; leaves?: number; flagged?: boolean; reason?: string } }>(`select public.record_leave($1, $2, $3) r`, [u, a, ms])).rows[0].r;

beforeAll(async () => {
  db = await createTestDb();
}, 60_000);

describe("record_leave", () => {
  it("5 soniyadan qisqasi sanalmaydi, 3-chiqishda shubhali; begona va yakunlangan urinish — yo'q", async () => {
    const u = await newUser();
    const other = await newUser();
    const a = await attempt(u);
    expect(await leave(u, a, 3000)).toMatchObject({ ok: true, leaves: 0, flagged: false });
    expect(await leave(u, a, 6000)).toMatchObject({ leaves: 1, flagged: false });
    expect(await leave(u, a, 60000)).toMatchObject({ leaves: 2, flagged: false });
    expect(await leave(u, a, 9000)).toMatchObject({ leaves: 3, flagged: true });
    expect((await leave(other, a, 9000)).reason).toBe("not_found");
    await db.query(`update public.attempts set finished_at = now() where id = $1`, [a]);
    expect((await leave(u, a, 9000)).reason).toBe("finished");
    const practice = (await db.query<{ id: string }>(`insert into public.attempts (user_id, mode, question_ids) values ($1, 'practice', '{11}') returning id`, [u])).rows[0].id;
    expect((await leave(u, practice, 9000)).reason).toBe("not_found");
  });
});

describe("mark_seen", () => {
  it("birinchi ko'rilgan vaqt saqlanadi va o'zgarmaydi; urinishda yo'q savol — null", async () => {
    const u = await newUser();
    const a = await attempt(u, "contest");
    const first = (await db.query<{ t: string }>(`select public.mark_seen($1, $2, 11) t`, [u, a])).rows[0].t;
    expect(first).toBeTruthy();
    await db.query(`update public.attempts set q_seen = jsonb_set(q_seen, '{11}', to_jsonb((now() - interval '1 hour')::text)) where id = $1`, [a]);
    const again = (await db.query<{ t: Date }>(`select public.mark_seen($1, $2, 11) t`, [u, a])).rows[0].t;
    expect(Date.now() - new Date(again).getTime()).toBeGreaterThan(50 * 60_000);
    expect((await db.query<{ t: string | null }>(`select public.mark_seen($1, $2, 99) t`, [u, a])).rows[0].t).toBeNull();
  });
});

describe("shubhali g'olib", () => {
  it("sovrin avtomatik berilmaydi, admin bir marta beradi; reytingda belgi", async () => {
    const adm = await newUser("admin");
    const w = await newUser();
    const a = await attempt(w, "contest");
    await db.query(`update public.attempts set flagged = true, leaves = 3 where id = $1`, [a]);
    await db.exec(`insert into public.contests (id, title, question_ids, starts_at, ends_at, is_premium, kind, finalized)
      values (301, 'Yakshanba', '{11,12}', now() - interval '3 hours', now() - interval '2 hours', false, 'weekly', true)`);
    await db.query(`insert into public.contest_entries (contest_id, user_id, attempt_id, rank, correct) values (301, $1, $2, 1, 45)`, [w, a]);
    expect((await db.query<{ w: string[] }>(`select public.award_weekly_prize(301) w`)).rows[0].w).toEqual([]);
    const give = async (by: string) => (await db.query<{ r: { ok: boolean; reason?: string } }>(`select public.award_flagged_prize($1, 301, $2) r`, [by, w])).rows[0].r;
    expect((await give(w)).reason).toBe("forbidden");
    expect(await give(adm)).toMatchObject({ ok: true });
    expect((await give(adm)).reason).toBe("done");
    expect((await db.query<{ n: number }>(`select count(*)::int n from public.subscriptions where user_id = $1 and source = 'prize'`, [w])).rows[0].n).toBe(1);
    const r = (await db.query<{ flagged: boolean }>(`select flagged from public.contest_results(301)`)).rows[0];
    expect(r.flagged).toBe(true);
  });
});

describe("yordamchilar", () => {
  it("savol vaqti, ogohlantirish va suv belgisi", () => {
    const seen = new Date(1_000_000).toISOString();
    expect(questionExpired(seen, 1_000_000 + QUESTION_SEC * 1000)).toBe(false);
    expect(questionExpired(seen, 1_000_000 + (QUESTION_SEC + 6) * 1000)).toBe(true);
    expect(questionExpired(null, Date.now())).toBe(false);
    expect(leaveWarning(1).title).toContain("1/3");
    expect(leaveWarning(3).title).toContain("YAKUNLANDI");
    expect(examWatermark({ id: "abcdef12-x", full_name: "Ali  Valiyev", telegram_id: 777 })).toBe("Ali Valiyev · ID 777");
    expect(examWatermark({ id: "abcdef12-x", full_name: "" })).toBe("Ishtirokchi · ID abcdef12");
  });
});
