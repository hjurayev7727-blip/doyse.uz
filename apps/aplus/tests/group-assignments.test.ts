// Ustoz guruhi: vazifa kunlik cheklovga tushmaydi, Premium guruh a'zolari qayd etiladi, matnlar.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { assignmentText, groupGuideText, topicTotals } from "@/lib/group-text";
import { createTestDb } from "./helpers/db";

let db: PGlite;
let n = 0;
const newUser = async () => {
  const id = `00000000-0000-0000-0000-0000000a${String(++n).padStart(4, "0")}`;
  await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `ga${n}@x.uz`]);
  return id;
};

beforeAll(async () => {
  db = await createTestDb();
}, 60_000);

describe("vazifa va kunlik cheklov", () => {
  it("assignment rejimi limitdan o'tadi va kunlik hisobga qo'shilmaydi; practice — limitda to'xtaydi", async () => {
    const u = await newUser();
    const qs = (await db.query<{ id: number }>(`insert into public.questions (type, stem, answer, status) select 'single', 'Q' || g, '{"index":0}', 'published' from generate_series(1, 3) g returning id`)).rows.map((r) => r.id);
    await db.query(`insert into public.daily_usage (user_id, day, questions) values ($1, public.uz_today(), 20)`, [u]);
    const att = async (mode: string) => (await db.query<{ id: string }>(`insert into public.attempts (user_id, mode, question_ids) values ($1, $2, $3) returning id`, [u, mode, qs])).rows[0].id;
    const ans = async (a: string, q: number) => (await db.query<{ r: { ok: boolean; reason?: string } }>(`select public.record_answer($1, $2, $3, '{"index":0}', true, 1, 1000, 20) r`, [u, a, q])).rows[0].r;
    const asg = await att("assignment");
    expect((await ans(asg, qs[0])).ok).toBe(true);
    expect((await ans(asg, qs[1])).ok).toBe(true);
    expect((await db.query<{ q: number }>(`select questions q from public.daily_usage where user_id = $1`, [u])).rows[0].q).toBe(20);
    const pr = await att("practice");
    expect((await ans(pr, qs[2])).reason).toBe("limit");
  });
});

describe("Premium beradigan guruh", () => {
  it("yoqilganda mavjud a'zolar, keyin qo'shilganlar ham qayd etiladi", async () => {
    const t = await newUser();
    const a = await newUser();
    const b = await newUser();
    const g = (await db.query<{ id: number }>(`insert into public.groups (teacher_id, name) values ($1, 'Sinov') returning id`, [t])).rows[0].id;
    await db.query(`insert into public.group_members (group_id, user_id) values ($1, $2)`, [g, a]);
    const stamp = async (u: string) => (await db.query<{ s: string | null }>(`select premium_granted_at s from public.group_members where group_id = $1 and user_id = $2`, [g, u])).rows[0].s;
    expect(await stamp(a)).toBeNull();
    await db.query(`update public.groups set grants_premium = true where id = $1`, [g]);
    expect(await stamp(a)).not.toBeNull();
    await db.query(`insert into public.group_members (group_id, user_id) values ($1, $2)`, [g, b]);
    expect(await stamp(b)).not.toBeNull();
  });
});

describe("matnlar", () => {
  it("mavzu soni ichki mavzular bilan, qo'llanma va vazifa xabari", () => {
    const totals = topicTotals([{ id: 1, parent_id: null }, { id: 2, parent_id: 1 }, { id: 3, parent_id: 1 }], [{ topic_id: 2, total: 20 }, { topic_id: 3, total: 4 }]);
    expect(totals.get(1)).toBe(24);
    expect(totals.get(3)).toBe(4);
    expect(groupGuideText("Faqat <A+>", true)).toContain("Faqat &lt;A+&gt;");
    expect(groupGuideText("G", true)).toContain("Premium ochiq");
    expect(groupGuideText("G", false)).not.toContain("Premium");
    expect(assignmentText({ title: "Notariat", topic: "Notariat", count: 20, due: null })).toContain("20 ta savol");
  });
});
