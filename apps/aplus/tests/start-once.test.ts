// 09.10 (migratsiya 079): mashq ikki marta yaratilmasin — start_smart_once / start_practice_once
// 90 soniya ichidagi javobsiz ochiq urinishga qaytaradi; javob berilgan yoki tugagan urinishdan keyin yangisi ochiladi.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/db";

let db: PGlite;
let n = 0;
const one = async <T>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0];
const newUser = async () => {
  const id = `00000000-0000-0000-0000-0000000f${String(++n).padStart(4, "0")}`;
  await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `so${n}@x.uz`]);
  return id;
};

beforeAll(async () => {
  db = await createTestDb({ bundle: true });
}, 60_000);

describe("start_*_once — takror urinish yaratilmaydi", () => {
  it("Aqlli mashq: ketma-ket ikki chaqiruv — bitta urinish; javobdan keyin — yangisi", async () => {
    const u = await newUser();
    const a = (await one<{ r: { ok: boolean; id: string } }>(`select public.start_smart_once($1, 10) as r`, [u])).r;
    const b = (await one<{ r: { ok: boolean; id: string; reused?: boolean } }>(`select public.start_smart_once($1, 10) as r`, [u])).r;
    expect(a.ok).toBe(true);
    expect(b.id).toBe(a.id);
    expect(b.reused).toBe(true);
    const cnt = await one<{ c: number }>(`select count(*)::int c from public.attempts where user_id = $1 and label = 'smart'`, [u]);
    expect(cnt.c).toBe(1);
    // birinchi savolga javob — endi bu «ochiq javobsiz» emas, yangi chaqiruv yangi urinish ochadi
    const q = await one<{ q: string }>(`select question_ids[1] q from public.attempts where id = $1`, [a.id]);
    await db.query(`select public.record_answer($1, $2, $3, '{}', true, 1, 1000, null)`, [u, a.id, Number(q.q)]);
    const c = (await one<{ r: { id: string } }>(`select public.start_smart_once($1, 10) as r`, [u])).r;
    expect(c.id).not.toBe(a.id);
  });

  it("mavzu bo'yicha: bir mavzu — bitta urinish, boshqa mavzu — alohida", async () => {
    const u = await newUser();
    const t = (await db.query<{ id: number }>(`select t.id from public.topics t where exists (select 1 from public.questions q where q.topic_id = t.id and q.status = 'published') order by t.id limit 2`)).rows.map((r) => r.id);
    const a = (await one<{ id: string }>(`select public.start_practice_once($1, $2, 10) as id`, [u, t[0]])).id;
    const b = (await one<{ id: string }>(`select public.start_practice_once($1, $2, 10) as id`, [u, t[0]])).id;
    expect(b).toBe(a);
    if (t[1]) {
      const c = (await one<{ id: string }>(`select public.start_practice_once($1, $2, 10) as id`, [u, t[1]])).id;
      expect(c).not.toBe(a);
    }
  });

  it("eski (90 s dan oldingi) javobsiz urinishga qaytmaydi", async () => {
    const u = await newUser();
    const a = (await one<{ r: { id: string } }>(`select public.start_smart_once($1, 10) as r`, [u])).r;
    await db.query(`update public.attempts set started_at = now() - interval '5 minutes' where id = $1`, [a.id]);
    const b = (await one<{ r: { id: string } }>(`select public.start_smart_once($1, 10) as r`, [u])).r;
    expect(b.id).not.toBe(a.id);
  });
});
