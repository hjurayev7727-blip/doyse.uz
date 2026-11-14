// v3: variant savollari hovuzi, tayyor variantlar, moslashuvchan daraja, aqlli mashq, diagnostika.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb } from "./helpers/db";

let db: PGlite;
let n = 0;
const one = async <T>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0];
const newUser = async () => {
  const id = `00000000-0000-0000-0000-0000000e${String(++n).padStart(4, "0")}`;
  await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `v3${n}@x.uz`]);
  return id;
};
const answer = (u: string, attempt: string, q: number, correct: boolean, limit: number | null = null) =>
  one<{ r: { ok: boolean; reason?: string } }>(`select public.record_answer($1, $2, $3, '{}', $4, $5, 1000, $6) as r`, [u, attempt, q, correct, correct ? 1 : 0, limit]);
const skill = (u: string) => db.query<{ unit: string; level: number; streak: number; answered: number; correct: number }>(
  `select unit, level, streak, answered, correct from public.topic_skill where user_id = $1 order by unit`, [u]);

let variantQ: number[] = [];

beforeAll(async () => {
  db = await createTestDb({ bundle: true });
  // 10 ta savolni "variant" hovuziga o'tkazamiz va ulardan 1- (bepul) va 2-variant yasaymiz
  variantQ = (await db.query<{ id: string }>(`select id from public.questions where status = 'published' and type = 'single' order by id limit 10`)).rows.map((r) => Number(r.id));
  await db.query(`update public.questions set pool = 'variant' where id = any($1)`, [variantQ]);
  const plan = (qs: number[]) => JSON.stringify(qs.map((q, i) => ({ n: i + 1, part: null, q, points: 2.2, kind: "closed" })));
  await db.query(`insert into public.mock_variants (number, title, plan, is_free) values (1, '1-variant', $1::jsonb, true), (2, '2-variant', $2::jsonb, false)`,
    [plan(variantQ.slice(0, 5)), plan(variantQ.slice(5))]);
}, 60_000);

describe("variant hovuzi mashqqa aralashmaydi", () => {
  it("pick_practice, kunlik test, musobaqa — variant savollarisiz", async () => {
    const u = await newUser();
    const roots = (await db.query<{ id: number }>(`select id from public.topics where parent_id is null`)).rows.map((r) => r.id);
    const picked = new Set<number>();
    for (const t of roots) {
      const r = await one<{ ids: string[] }>(`select public.pick_practice_questions($1, $2, 50) as ids`, [u, t]);
      r.ids.forEach((x) => picked.add(Number(x)));
    }
    const daily = (await one<{ ids: string[] }>(`select public.daily_question_ids(public.uz_today()) as ids`)).ids.map(Number);
    const contest = (await one<{ ids: string[] }>(`select public.contest_pick(50, null) as ids`)).ids.map(Number);
    for (const q of variantQ) {
      expect(picked.has(q)).toBe(false);
      expect(daily).not.toContain(q);
      expect(contest).not.toContain(q);
    }
  });
});

describe("tayyor variantlar", () => {
  it("bepul foydalanuvchi: 1-variant — ha, 2-variant — Premium kerak; Premium — ikkalasi ham", async () => {
    const u = await newUser();
    const r1 = await one<{ r: { ok: boolean; id: string } }>(`select public.create_variant_mock($1, 1, false) as r`, [u]);
    expect(r1.r.ok).toBe(true);
    const a = await one<{ q: string[]; variant: number; mins: number }>(
      `select question_ids as q, (select number from public.mock_variants v where v.id = variant_id) as variant,
              round(extract(epoch from deadline_at - started_at) / 60)::int as mins from public.attempts where id = $1`, [r1.r.id]);
    expect({ ...a, q: a.q.map(Number) }).toEqual({ q: variantQ.slice(0, 5), variant: 1, mins: 90 });

    const u2 = await newUser();
    expect((await one<{ r: { ok: boolean; reason: string } }>(`select public.create_variant_mock($1, 2, false) as r`, [u2])).r).toEqual({ ok: false, reason: "premium" });
    expect((await one<{ r: { ok: boolean } }>(`select public.create_variant_mock($1, 2, true) as r`, [u2])).r.ok).toBe(true);
    expect((await one<{ r: { ok: boolean; reason: string } }>(`select public.create_variant_mock($1, 99, true) as r`, [u2])).r).toEqual({ ok: false, reason: "not_found" });
  });

  it("variant rejasi (javoblar joylashuvi) mijozga ko'rinmaydi, nomi va bepulligi ko'rinadi", async () => {
    const u = await newUser();
    const rows = await asUser(db, u, () => db.query<{ number: number; is_free: boolean }>(`select number, is_free from public.mock_variants order by number`));
    expect(rows.rows).toEqual([{ number: 1, is_free: true }, { number: 2, is_free: false }]);
    await expect(asUser(db, u, () => db.query(`select plan from public.mock_variants`))).rejects.toThrow(/permission denied/);
  });

  it("sinovdagi xato variant savollari takrorlash navbatiga tushmaydi", async () => {
    const u = await newUser();
    const { r } = await one<{ r: { id: string } }>(`select public.create_variant_mock($1, 1, false) as r`, [u]);
    for (const q of variantQ.slice(0, 5)) await db.query(`select public.save_mock_answer($1, $2, $3, '{"index":0}')`, [u, r.id, q]);
    const results = JSON.stringify(variantQ.slice(0, 5).map((q) => ({ q, correct: false, points: 0 })));
    await db.query(`select public.finish_mock($1, $2, $3::jsonb, 0, 0, null, 0, '{}')`, [u, r.id, results]);
    expect((await one<{ n: number }>(`select count(*)::int as n from public.review_queue where user_id = $1`, [u])).n).toBe(0);
  });
});

describe("moslashuvchan daraja va aqlli mashq", () => {
  it("3 ta ketma-ket to'g'ri → daraja oshadi; xato → pasayadi (1..3)", async () => {
    const u = await newUser();
    const { r } = await one<{ r: { ok: boolean; id: string; unit: string; level: number } }>(`select public.start_smart($1, 10) as r`, [u]);
    expect(r).toMatchObject({ ok: true, level: 2 });
    const qs = (await one<{ q: string[] }>(`select question_ids as q from public.attempts where id = $1`, [r.id])).q.map(Number);
    expect(qs.length).toBeGreaterThanOrEqual(5);
    for (const q of qs.slice(0, 3)) await answer(u, r.id, q, true);
    let s = (await skill(u)).rows.find((x) => x.unit === r.unit)!;
    expect(s).toMatchObject({ level: 3, streak: 0, answered: 3, correct: 3 });
    await answer(u, r.id, qs[3], false);
    await answer(u, r.id, qs[4], false);
    s = (await skill(u)).rows.find((x) => x.unit === r.unit)!;
    expect(s).toMatchObject({ level: 1, answered: 5, correct: 3 });
  });

  it("aqlli mashq zaif birlikni (aniqlik < 60%) birinchi tanlaydi", async () => {
    const u = await newUser();
    const units = (await db.query<{ u: string }>(
      `select public.unit_key(d.number, q.topic_id) as u from public.questions q left join public.documents d on d.id = q.document_id
       where q.status = 'published' and q.pool = 'practice' group by 1 having count(*) >= 5 limit 2`)).rows.map((r) => r.u);
    await db.query(`insert into public.topic_skill (user_id, unit, level, answered, correct) values ($1, $2, 1, 10, 2), ($1, $3, 3, 10, 10)`, [u, units[0], units[1]]);
    const r = await one<{ r: { unit: string; level: number } }>(`select public.pick_smart($1, 5) as r`, [u]);
    expect(r.r).toMatchObject({ unit: units[0], level: 1 });
  });

  it("diagnostika: 12 savol, 5 sohaning hammasidan, tugallanmagani qayta boshlanmaydi", async () => {
    const u = await newUser();
    const id1 = (await one<{ id: string }>(`select public.start_diagnostic($1) as id`, [u])).id;
    const id2 = (await one<{ id: string }>(`select public.start_diagnostic($1) as id`, [u])).id;
    expect(id2).toBe(id1);
    const a = await one<{ n: number; label: string; doms: string[] }>(
      `select array_length(question_ids, 1) as n, label,
              (select array_agg(distinct public.domain_of(d.number)) from public.questions q left join public.documents d on d.id = q.document_id
               where q.id = any (a.question_ids)) as doms
       from public.attempts a where id = $1`, [id1]);
    expect(a.n).toBe(12);
    expect(a.label).toBe("diagnostic");
    expect([...a.doms].sort()).toEqual(["d1", "d2", "d3", "d4", "d5"]);
  });

  it("my_skills: faqat o'z darajalari, nomi bilan; mijoz start_* ni chaqira olmaydi", async () => {
    const u = await newUser();
    const v = await newUser();
    await db.query(`insert into public.topic_skill (user_id, unit, level, answered, correct) values ($1, 'd1', 2, 4, 3), ($2, 'd13', 1, 4, 1)`, [u, v]);
    const rows = await asUser(db, u, () => db.query<{ unit: string; title: string }>(`select unit, title from public.my_skills()`));
    expect(rows.rows.map((r) => r.unit)).toEqual(["d1"]);
    expect(rows.rows[0].title).not.toBe("d1");
    for (const sql of [`select public.start_smart('${u}', 5)`, `select public.start_diagnostic('${u}')`, `select public.create_variant_mock('${u}', 2, true)`]) {
      await expect(asUser(db, u, () => db.query(sql))).rejects.toThrow(/permission denied/);
    }
  });
});
