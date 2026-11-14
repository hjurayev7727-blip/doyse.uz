// Kurs rejasi: kun topshiriqlari ochiladi (bir marta), hujjatlar bo'yicha test + yozma tanlanadi, kechikkan kurs vazifasi ochiladi.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { coursePendingText, courseMorningText } from "@/lib/course-text";
import { createTestDb } from "./helpers/db";

let db: PGlite;
let n = 0;
const newUser = async () => {
  const id = `00000000-0000-0000-0000-0000000b${String(++n).padStart(4, "0")}`;
  await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `cp${n}@x.uz`]);
  return id;
};

beforeAll(async () => {
  db = await createTestDb();
}, 60_000);

describe("kurs rejasi", () => {
  it("bugungi topshiriqlar bir marta ochiladi; vazifa muddati o‘sha kuni; test + yozma tanlanadi", async () => {
    const t = await newUser();
    const s1 = await newUser();
    const doc = (await db.query<{ id: number }>(`insert into public.documents (number, code, title) values (90, 'K90', 'Sinov qonuni') returning id`)).rows[0].id;
    await db.query(`insert into public.questions (type, stem, answer, status, document_id) select 'single', 'T' || g, '{"index":0}', 'published', $1 from generate_series(1, 8) g`, [doc]);
    await db.query(`insert into public.questions (type, stem, answer, status, document_id, payload) select 'open', 'O' || g, '{"show":"x","accepted":["x"]}', 'published', $1, '{"kind":"text"}' from generate_series(1, 3) g`, [doc]);
    const g = (await db.query<{ id: number }>(`insert into public.groups (teacher_id, name) values ($1, 'K') returning id`, [t])).rows[0].id;
    await db.query(`insert into public.group_members (group_id, user_id) values ($1, $2)`, [g, s1]);
    const plan = (await db.query<{ id: number }>(`insert into public.course_plans (title) values ('P') returning id`)).rows[0].id;
    await db.query(`insert into public.course_items (plan_id, day, kind, title, doc_numbers, test_count, written_count) values
      ($1, public.uz_today(), 'quiz', 'Quiz', '{90}', 5, 0), ($1, public.uz_today(), 'vazifa', 'Vazifa', '{90}', 6, 2), ($1, public.uz_today() + 1, 'quiz', 'Ertaga', '{90}', 5, 0)`, [plan]);
    await db.query(`insert into public.group_courses (group_id, plan_id) values ($1, $2)`, [g, plan]);
    const opened = (await db.query<{ kind: string }>(`select * from public.open_course_items()`)).rows;
    expect(opened.map((o) => o.kind).sort()).toEqual(["quiz", "vazifa"]);
    expect((await db.query(`select * from public.open_course_items()`)).rows).toHaveLength(0);
    const v = (await db.query<{ id: number; due: boolean }>(`select id, (due_at at time zone 'Asia/Tashkent')::date = public.uz_today() + case when extract(isodow from public.uz_today()) = 5 then 2 else 0 end due from public.assignments where kind = 'vazifa'`)).rows[0];
    expect(v.due).toBe(true);
    const r = (await db.query<{ r: { ok: boolean; id: string } }>(`select public.start_assignment($1, $2) r`, [s1, v.id])).rows[0].r;
    const ids = (await db.query<{ q: number[] }>(`select question_ids q from public.attempts where id = $1`, [r.id])).rows[0].q;
    expect(ids).toHaveLength(8);
    const types = (await db.query<{ type: string }>(`select type from public.questions where id = any($1)`, [ids])).rows.map((x) => x.type);
    expect(types.filter((x) => x === "open")).toHaveLength(2);
    // Kechikkan kurs vazifasi baribir ochiladi
    await db.query(`update public.assignments set due_at = now() - interval '1 hour' where kind = 'quiz'`);
    const q = (await db.query<{ id: number }>(`select id from public.assignments where kind = 'quiz'`)).rows[0].id;
    expect((await db.query<{ r: { ok: boolean } }>(`select public.start_assignment($1, $2) r`, [s1, q])).rows[0].r.ok).toBe(true);
  });

  it("matnlar", () => {
    expect(courseMorningText([{ kind: "quiz", title: "A <b>" }])).toContain("A &lt;b&gt;");
    expect(coursePendingText(["X"])).toContain("yarmi");
  });
});
