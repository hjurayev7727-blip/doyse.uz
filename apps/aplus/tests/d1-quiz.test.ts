// D1: test/urinish dvigateli RPC lari (src/lib/d1/rpc/quiz.ts) Postgres bilan bir xil.
// Tasodifiy tanlovlarda aniq id emas, qoidalar solishtiriladi (son, filtr, takrorsiz).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { RPCS_QUIZ } from "../src/lib/d1/rpc/quiz";
import type { Row } from "../src/lib/d1/types";
import { norm, parity } from "./helpers/parity";

let P: Awaited<ReturnType<typeof parity>>;
const U = "00000000-0000-0000-0000-00000000f101";
const V = "00000000-0000-0000-0000-00000000f102";
const T = "00000000-0000-0000-0000-00000000f103"; // ustoz
const W = "00000000-0000-0000-0000-00000000f104";
const X = "00000000-0000-0000-0000-00000000f105"; // begona
const A1 = "00000000-0000-4000-8000-0000000a0001"; // U mashq, ochiq
const A2 = "00000000-0000-4000-8000-0000000a0002"; // U vazifa
const AF = "00000000-0000-4000-8000-0000000a0003"; // U mashq, yakunlangan
const M1 = "00000000-0000-4000-8000-0000000a0004"; // U sinov, ochiq
const M2 = "00000000-0000-4000-8000-0000000a0005"; // V sinov, muddati o'tgan
const D1 = "00000000-0000-4000-8000-0000000d0001"; // duel (U yaratgan)
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

let Q: number[] = []; // 8 ta published practice single savol
let TOPIC = 0, DOCS: number[] = [], TEMPLATE = 0, ASG_T = 0, ASG_D = 0, ASG_OLD = 0, ASG_NT = 0;

const pgArr = (xs: number[]) => `{${xs.join(",")}}`;
const nums = (v: unknown) => (typeof v === "string" ? (JSON.parse(v) as unknown[]) : (v as unknown[])).map(Number);
/** uuid lar ikki tomonda har xil — «UUID» ga; bigint/numeric → son */
const n2 = (x: unknown) => JSON.parse(JSON.stringify(norm(x), (_k, v) => (typeof v === "bigint" ? Number(v) : v)), (_k, v) =>
  typeof v === "string" && UUID.test(v) ? "UUID" : typeof v === "string" && /^-?\d+\.\d+$/.test(v) ? Number(v) : v);
const json = (x: unknown) => JSON.parse(JSON.stringify(x, (_k, v) => (typeof v === "bigint" ? Number(v) : v)));
const same = async (fn: string, args: Record<string, unknown>, uid: string | null = null) => {
  const r = await P.rpc(fn, args, uid);
  expect(r.d1.error, `${fn} d1`).toBeNull();
  expect(r.pg.error, `${fn} pg`).toBeNull();
  expect(n2(r.d1.data), `${fn} ${JSON.stringify(args)}`).toEqual(n2(r.pg.data));
  return r;
};
const sameErr = async (fn: string, args: Record<string, unknown>, uid: string | null = null) => {
  const r = await P.rpc(fn, args, uid);
  expect(!!r.d1.error, `${fn} d1 xato`).toBe(!!r.pg.error);
  return r;
};
/** D1 matn ko'rinishidagi json va sana → Postgres (snap) ko'rinishiga */
const cell = (v: unknown) => typeof v !== "string" ? v : /^[[{]/.test(v) ? JSON.parse(v) : /^\d{4}-\d\d-\d\d$/.test(v) ? `${v}T00:0` : v;
const snapEq = async (q: string, p: unknown[] = []) => {
  const s = await P.snap(q, p);
  const d1 = s.d1.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, cell(v)])));
  expect(n2(json(d1)), q).toEqual(n2(json(s.pg)));
  return s;
};

beforeAll(async () => {
  P = await parity({ rpcs: RPCS_QUIZ });
  const pg = P.pg;
  for (const id of [U, V, T, W, X]) await pg.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `${id.slice(-4)}@x.uz`]);
  // bot_sample_question faqat tahrir qilingan (version > 1) savollar
  await pg.query(`update questions set version = 2 where type = 'single'`);
  Q = (await pg.query<{ id: number }>(`select id from questions where status = 'published' and pool = 'practice' and type = 'single' order by id limit 8`)).rows.map((r) => Number(r.id));
  TOPIC = Number((await pg.query<{ t: number }>(`select topic_id t from questions where status = 'published' and pool = 'practice' and topic_id is not null
    group by topic_id having count(*) >= 15 order by topic_id limit 1`)).rows[0].t);
  DOCS = (await pg.query<{ n: number }>(`select d.number n from documents d join questions q on q.document_id = d.id where q.type = 'open' and q.status = 'published'
    group by d.number order by d.number limit 1`)).rows.map((r) => Number(r.n));
  TEMPLATE = Number((await pg.query<{ id: number }>(`select id from exam_templates where slug = 'milliy-sertifikat-standart'`)).rows[0].id);

  const ins = (id: string, user: string, mode: string, qs: number[], extra = "", vals: unknown[] = []) =>
    pg.query(`insert into attempts (id, user_id, mode, question_ids${extra ? ", " + extra.split("=")[0] : ""}) values ($1, $2, $3, $4${vals.map((_, i) => `, $${i + 5}`).join("")})`,
      [id, user, mode, pgArr(qs), ...vals]);
  await ins(A1, U, "practice", Q.slice(0, 5));
  await ins(A2, U, "assignment", Q.slice(0, 3));
  await ins(AF, U, "practice", Q.slice(0, 3), "finished_at=", [new Date().toISOString()]);
  await pg.query(`insert into attempt_answers (attempt_id, question_id, response, is_correct, points) values ($1, $2, '{"index":0}', true, 1), ($1, $3, '{"index":1}', false, 0)`, [AF, Q[0], Q[1]]);
  await pg.query(`insert into attempts (id, user_id, mode, template_id, question_ids, deadline_at) values ($1, $2, 'mock', $3, $4, now() + interval '30 minutes'),
    ($5, $6, 'mock', $3, $4, now() - interval '1 hour')`, [M1, U, TEMPLATE, pgArr(Q.slice(0, 4)), M2, V]);
  // takrorlash navbati: U ga 3 ta bugun, 1 ta ertaga
  await pg.query(`insert into review_queue (user_id, question_id, box, due_on) values ($1, $2, 1, uz_today()), ($1, $3, 1, uz_today()), ($1, $4, 1, uz_today()), ($1, $5, 2, uz_today() + 3)`,
    [U, Q[4], Q[5], Q[6], Q[7]]);
  // ko'nikma: bitta zaif bo'lim (start_smart aniq shuni tanlaydi), bitta kuchli
  const unit = (await pg.query<{ u: string }>(`select unit_key(d.number, q.topic_id) u from questions q left join documents d on d.id = q.document_id
    where q.status = 'published' and q.pool = 'practice' group by 1 having count(*) >= 40 order by 1 limit 2`)).rows.map((r) => r.u);
  await pg.query(`insert into topic_skill (user_id, unit, level, answered, correct) values ($1, $2, 1, 10, 2), ($1, $3, 3, 8, 7)`, [U, unit[0], unit[1]]);
  // duel, guruh, vazifalar
  await pg.query(`insert into duels (id, creator, question_ids) values ($1, $2, $3)`, [D1, U, pgArr(Q.slice(0, 5))]);
  await pg.query(`update profiles set role = 'teacher' where id = $1`, [T]);
  const g = Number((await pg.query<{ id: number }>(`insert into groups (name, teacher_id) values ('Q guruh', $1) returning id`, [T])).rows[0].id);
  await pg.query(`insert into group_members (group_id, user_id) values ($1, $2)`, [g, U]);
  const asg = async (cols: string, vals: unknown[]) => Number((await pg.query<{ id: number }>(
    `insert into assignments (group_id, title, mode, ${cols}) values ($1, 'v', 'assignment', ${vals.map((_, i) => `$${i + 2}`).join(", ")}) returning id`, [g, ...vals])).rows[0].id);
  ASG_T = await asg("topic_id, question_count", [TOPIC, 7]);
  ASG_D = await asg("doc_numbers, question_count, written_count", [`{${DOCS.join(",")}}`, 4, 2]);
  ASG_OLD = await asg("topic_id, due_at", [TOPIC, new Date(Date.now() - 86_400_000).toISOString()]);
  ASG_NT = await asg("question_count", [5]);
  await pg.query(`insert into mock_variants (number, title, plan, is_free) values (7, 'V7', $1, false), (8, 'V8', $1, true)`,
    [JSON.stringify(Q.slice(0, 4).map((q) => ({ q })))]);
  await pg.query(`insert into subscriptions (user_id, plan, starts_at, ends_at, source) values ($1, 'premium', now() - interval '1 day', now() + interval '5 days', 'promo')`, [V]);
  // bot_sample_question nomzodlari: manba qavsda (qisqa; uzun → qisqartirilgan manba; qo'shtirnoqsiz)
  const cite = " (O‘zbekiston Respublikasining “Mehnat kodeksi” O‘zbekiston Respublikasi Qonunining 12-moddasi)";
  const cand = (await pg.query<{ id: number }>(`select id from questions where status = 'published' and type = 'single' and difficulty <= 2 order by id offset 100 limit 6`)).rows.map((r) => Number(r.id));
  await pg.query(`update questions set stem = stem || $2 where id = any($1)`, [cand.slice(0, 3), cite]);
  await pg.query(`update questions set stem = rpad(stem, 230, ' ishchi') || $2, explanation = null where id = $1`, [cand[3], cite]);
  await pg.query(`update questions set stem = rpad(stem, 200, ' xodim') || ' (O‘zbekiston Respublikasi Mehnat kodeksining 5-moddasi)' where id = $1`, [cand[4]]);
  await pg.query(`update questions set stem = 'Qisqa (manba)' where id = $1`, [cand[5]]);
  await P.copy();
}, 180_000);

describe("D1 quiz: javob, yakunlash, takrorlash", () => {
  it("record_answer: xatolar, limit, takrorlash navbati, ko'nikma, seriya", async () => {
    await same("record_answer", { p_user: U, p_attempt: AF, p_question: Q[0], p_response: { index: 0 }, p_correct: true, p_points: 1, p_time_ms: 900, p_limit: 20 });
    await same("record_answer", { p_user: X, p_attempt: A1, p_question: Q[0], p_response: { index: 0 }, p_correct: true, p_points: 1, p_time_ms: 900, p_limit: 20 });
    await same("record_answer", { p_user: U, p_attempt: M1, p_question: Q[0], p_response: { index: 0 }, p_correct: true, p_points: 1, p_time_ms: 900, p_limit: 20 });
    await same("record_answer", { p_user: U, p_attempt: A1, p_question: 999999, p_response: { index: 0 }, p_correct: true, p_points: 1, p_time_ms: 900, p_limit: 20 });
    for (const [i, ok] of [[0, true], [1, false], [2, true], [4, true]] as const)
      await same("record_answer", { p_user: U, p_attempt: A1, p_question: Q[i], p_response: { index: i }, p_correct: ok, p_points: ok ? 1 : 0, p_time_ms: 1000, p_limit: 20 });
    await same("record_answer", { p_user: U, p_attempt: A1, p_question: Q[0], p_response: { index: 0 }, p_correct: true, p_points: 1, p_time_ms: 900, p_limit: 20 }); // duplicate
    await same("record_answer", { p_user: U, p_attempt: A1, p_question: Q[3], p_response: { index: 0 }, p_correct: true, p_points: 1, p_time_ms: 900, p_limit: 4 }); // limit
    await same("record_answer", { p_user: U, p_attempt: A2, p_question: Q[0], p_response: { index: 0 }, p_correct: false, p_points: 0, p_time_ms: 900, p_limit: 1 }); // vazifa limitsiz
    await snapEq(`select question_id, response, is_correct, points, time_ms from attempt_answers where attempt_id in (?, ?) order by attempt_id, question_id`, [A1, A2]);
    await snapEq(`select question_id, box, due_on, lapses from review_queue where user_id = ? order by question_id`, [U]);
    await snapEq(`select day, questions, mocks, ai_calls from daily_usage where user_id = ?`, [U]);
    await snapEq(`select unit, level, streak, answered, correct from topic_skill where user_id = ? order by unit`, [U]);
  });

  it("record_answer: 10-javobda seriya (streak_days)", async () => {
    await P.exec(`update profiles set streak_days = 4, streak_best = 4, last_active_on = ? where id = ?`, [new Date(Date.now() + 5 * 3600_000 - 86_400_000).toISOString().slice(0, 10), W]);
    await P.exec(`insert into daily_usage (user_id, day, questions) values (?, ?, 9)`, [W, new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10)]);
    const id = "00000000-0000-4000-8000-0000000a0009";
    await P.pg.query(`insert into attempts (id, user_id, mode, question_ids) values ($1, $2, 'practice', $3)`, [id, W, pgArr(Q.slice(0, 2))]);
    await P.d1.run(`insert into attempts (id, user_id, mode, question_ids) values (?, ?, 'practice', ?)`, [id, W, JSON.stringify(Q.slice(0, 2))]);
    await same("record_answer", { p_user: W, p_attempt: id, p_question: Q[0], p_response: { index: 0 }, p_correct: true, p_points: 1, p_time_ms: 5, p_limit: null });
    await snapEq(`select streak_days, streak_best, last_active_on from profiles where id = ?`, [W]);
  });

  it("joker_take, apply_ai_regrade, finish_attempt, answer_prep, award_badges", async () => {
    await same("joker_take", { p_attempt: A1, p_question: Q[0], p_kind: "50", p_gone: [1, 3] });
    await same("joker_take", { p_attempt: A1, p_question: Q[0], p_kind: "50", p_gone: [0, 2] });
    await same("joker_take", { p_attempt: A1, p_question: Q[1], p_kind: "50", p_gone: [0, 2] });
    await sameErr("joker_take", { p_attempt: A1, p_question: Q[1], p_kind: "xx", p_gone: null });
    await snapEq(`select question_id, kind, seq, gone, paid from attempt_joker_uses where attempt_id = ? order by question_id`, [A1]);

    await same("apply_ai_regrade", { p_user: U, p_attempt: M1, p_question: Q[0], p_correct: true, p_feedback: { ok: 1 } });
    await same("apply_ai_regrade", { p_user: U, p_attempt: A1, p_question: Q[3], p_correct: true, p_feedback: { ok: 1 } });
    await same("apply_ai_regrade", { p_user: U, p_attempt: A1, p_question: Q[0], p_correct: true, p_feedback: { ok: 1 } });
    await same("apply_ai_regrade", { p_user: U, p_attempt: AF, p_question: Q[1], p_correct: true, p_feedback: { izoh: "to'g'ri" } });
    await same("apply_ai_regrade", { p_user: U, p_attempt: AF, p_question: Q[1], p_correct: true, p_feedback: { ok: 1 } });
    await snapEq(`select correct_count, raw_score from attempts where id = ?`, [AF]);
    await snapEq(`select question_id, is_correct, points, ai_feedback from attempt_answers where attempt_id = ? order by question_id`, [AF]);

    for (const p of [{ p_user: U, p_attempt: A1, p_question: Q[0], p_free_limit: 20 }, { p_user: V, p_attempt: A1, p_question: Q[0], p_free_limit: 20 },
      { p_user: U, p_attempt: A2, p_question: Q[0], p_free_limit: 20 }, { p_user: U, p_attempt: A1, p_question: 999999, p_free_limit: 20 }])
      await same("answer_prep", p);

    await sameErr("finish_attempt", { p_user: U, p_attempt: M1 });
    const r = await P.rpc("finish_attempt", { p_user: U, p_attempt: A1 });
    expect(r.d1.error).toBeNull();
    const pgRow = (r.pg.data as Row[])[0];
    expect(n2(r.d1.data)).toEqual(n2(json(pgRow)));
    await same("award_badges", { p_user: U });
    await same("award_badges", { p_user: U });
    await same("award_badges", { p_user: X });
  });

  it("start_review (navbatdagi barcha bugungi savollar), my_review_due, doyse_review_due", async () => {
    await same("my_review_due", {}, U);
    await same("doyse_review_due", { p_user: U });
    await sameErr("doyse_review_due", { p_user: null });
    await sameErr("start_review", { p_user: X, p_n: 10 });
    const r = await P.rpc("start_review", { p_user: U, p_n: 10 }, null);
    expect(r.d1.data).toMatch(UUID);
    const s = await P.snap(`select question_ids from attempts where user_id = ? and mode = 'review'`, [U]);
    expect(nums(s.d1[0].question_ids).sort()).toEqual(nums(s.pg[0].question_ids).sort());
  });
});

describe("D1 quiz: urinish boshlash", () => {
  it("start_daily: kunning savollari aynan bir xil (md5 tartib), qayta chaqirilsa o'sha", async () => {
    const r = await P.rpc("start_daily", { p_user: W });
    const again = await P.rpc("start_daily", { p_user: W });
    expect(again.d1.data).toBe(r.d1.data);
    const s = await P.snap(`select question_ids from attempts where user_id = ? and mode = 'daily'`, [W]);
    expect(s.d1).toHaveLength(1);
    expect(nums(s.d1[0].question_ids)).toEqual(nums(s.pg[0].question_ids));
  });

  it("start_diagnostic: 12 ta, sohalar bo'yicha ≤3, takrorsiz; qayta — o'sha", async () => {
    const r = await P.rpc("start_diagnostic", { p_user: W });
    expect((await P.rpc("start_diagnostic", { p_user: W })).d1.data).toBe(r.d1.data);
    const s = await P.snap(`select question_ids from attempts where user_id = ? and label = 'diagnostic'`, [W]);
    const d = nums(s.d1[0].question_ids);
    expect(d.length).toBe(nums(s.pg[0].question_ids).length);
    expect(new Set(d).size).toBe(d.length);
    const ok = await P.d1.all(`select q.id, d.number from questions q left join documents d on d.id = q.document_id
      where q.id in (select value from json_each(?)) and q.status = 'published' and q.pool = 'practice' and q.type in ('single', 'fill_blank')`, [JSON.stringify(d)]);
    expect(ok).toHaveLength(d.length);
  });

  it("start_blitz: 10 ta single; 90 s ichida o'sha; bepulga kuniga 1", async () => {
    const r = await same("start_blitz", { p_user: W, p_premium: false });
    const again = await P.rpc("start_blitz", { p_user: W, p_premium: false });
    expect((again.d1.data as Row).id).toBe((r.d1.data as Row).id);
    await P.exec(`update attempts set finished_at = ? where user_id = ? and label = 'blitz'`, [new Date().toISOString(), W]);
    await same("start_blitz", { p_user: W, p_premium: false }); // limit
    await same("start_blitz", { p_user: W, p_premium: true });
    const s = await P.d1.all(`select question_ids from attempts where user_id = ? and label = 'blitz'`, [W]);
    for (const row of s) {
      const q = nums(row.question_ids);
      expect(q).toHaveLength(10);
      expect((await P.d1.all(`select 1 from questions where id in (select value from json_each(?)) and type = 'single' and pool = 'practice' and status = 'published'`, [row.question_ids])).length).toBe(10);
    }
  });

  it("start_practice_once: mavzu daraxtidan, son bir xil, 90 s ichida o'sha", async () => {
    const r = await P.rpc("start_practice_once", { p_user: W, p_topic: TOPIC, p_n: 10 });
    expect((await P.rpc("start_practice_once", { p_user: W, p_topic: TOPIC, p_n: 10 })).d1.data).toBe(r.d1.data);
    await sameErr("start_practice_once", { p_user: W, p_topic: 999999, p_n: 10 });
    const s = await P.snap(`select question_ids, topic_id from attempts where user_id = ? and mode = 'practice' and label is null and topic_id is not null`, [W]);
    expect(nums(s.d1[0].question_ids)).toHaveLength(nums(s.pg[0].question_ids).length);
    expect(s.d1[0].topic_id).toBe(TOPIC);
    const inTree = await P.d1.all(`with recursive t(id) as (select ? union all select c.id from topics c join t on c.parent_id = t.id)
      select id from questions where id in (select value from json_each(?)) and topic_id in (select id from t)`, [TOPIC, s.d1[0].question_ids]);
    expect(inTree).toHaveLength(10);
  });

  it("start_smart_once: eng zaif bo'lim va daraja bir xil", async () => {
    const r = await same("start_smart_once", { p_user: U, p_n: 8 });
    const again = await same("start_smart_once", { p_user: U, p_n: 8 });
    expect((again.d1.data as Row).id).toBe((r.d1.data as Row).id);
    const s = await P.snap(`select question_ids from attempts where user_id = ? and label = 'smart'`, [U]);
    const d = nums(s.d1[0].question_ids);
    expect(d).toHaveLength(nums(s.pg[0].question_ids).length);
    const unit = (r.d1.data as Row).unit;
    expect((await P.d1.all(`select 1 from questions q left join documents d on d.id = q.document_id where q.id in (select value from json_each(?))
      and (case when d.number is not null then 'd' || d.number else 't' || coalesce(q.topic_id, 0) end) = ?`, [JSON.stringify(d), unit])).length).toBe(d.length);
  });

  it("start_assignment: a'zolik, mavzu/hujjat, muddat, bitta urinish", async () => {
    await same("start_assignment", { p_user: X, p_assignment: ASG_T });
    await same("start_assignment", { p_user: U, p_assignment: 999999 });
    await same("start_assignment", { p_user: U, p_assignment: ASG_OLD });
    await same("start_assignment", { p_user: U, p_assignment: ASG_NT });
    const r = await same("start_assignment", { p_user: U, p_assignment: ASG_T });
    expect((await P.rpc("start_assignment", { p_user: U, p_assignment: ASG_T })).d1.data).toEqual(r.d1.data);
    await same("start_assignment", { p_user: T, p_assignment: ASG_D });
    const s = await P.snap(`select assignment_id, topic_id, question_ids from attempts where user_id in (?, ?) and mode = 'assignment' and assignment_id is not null order by assignment_id`, [U, T]);
    expect(s.d1.map((x) => [x.assignment_id, x.topic_id, nums(x.question_ids).length])).toEqual(s.pg.map((x) => [x.assignment_id, x.topic_id, nums(x.question_ids).length]));
    const open = await P.d1.all(`select q.type from questions q where q.id in (select value from json_each(?))`, [s.d1.find((x) => x.assignment_id === ASG_D)!.question_ids]);
    expect(open.filter((x) => x.type === "open").length).toBe(Math.min(2, open.length));
  });

  it("start_duel_attempt + duel_question_ids", async () => {
    await same("start_duel_attempt", { p_user: U, p_duel: "00000000-0000-4000-8000-0000000d9999" });
    const c = await same("start_duel_attempt", { p_user: U, p_duel: D1 });
    expect((await P.rpc("start_duel_attempt", { p_user: U, p_duel: D1 })).d1.data).toEqual(c.d1.data);
    await same("start_duel_attempt", { p_user: V, p_duel: D1 });
    await same("start_duel_attempt", { p_user: V, p_duel: D1 });
    await same("start_duel_attempt", { p_user: X, p_duel: D1 });
    await snapEq(`select opponent, c_attempt is not null c, o_attempt is not null o from duels where id = ?`, [D1]);
    const r = await P.rpc("duel_question_ids", { p_n: 7 });
    expect(nums(r.d1.data)).toHaveLength(7);
    expect(nums(r.pg.data)).toHaveLength(7);
  });
});

describe("D1 quiz: sinov (mock)", () => {
  it("save_mock_answer, mark_seen, record_leave, finish_mock, expired_mocks", async () => {
    await same("save_mock_answer", { p_user: U, p_attempt: M1, p_question: 999999, p_response: { index: 0 } });
    await same("save_mock_answer", { p_user: U, p_attempt: A2, p_question: Q[0], p_response: { index: 0 } });
    await same("save_mock_answer", { p_user: V, p_attempt: M2, p_question: Q[0], p_response: { index: 0 } }); // expired
    for (const [i, x] of [[0, 1], [1, 2], [0, 0], [2, 3]]) await same("save_mock_answer", { p_user: U, p_attempt: M1, p_question: Q[i], p_response: { index: x } });
    await snapEq(`select question_id, response from attempt_answers where attempt_id = ? order by question_id`, [M1]);

    await same("mark_seen", { p_user: U, p_attempt: M1, p_question: 999999 });
    const first = await same("mark_seen", { p_user: U, p_attempt: M1, p_question: Q[1] });
    const again = await P.rpc("mark_seen", { p_user: U, p_attempt: M1, p_question: Q[1] });
    expect(again.d1.data).toBe(first.d1.data);

    await same("record_leave", { p_user: U, p_attempt: M1, p_ms: 1000 });
    for (let i = 0; i < 3; i++) await same("record_leave", { p_user: U, p_attempt: M1, p_ms: 6000 });
    await same("record_leave", { p_user: U, p_attempt: A1, p_ms: 6000 });

    await same("expired_mocks", { p_limit: 10 });
    const results = [{ q: Q[0], correct: true, points: 1 }, { q: Q[1], correct: false, points: 0 }, { q: Q[2], correct: "false", points: "0" }];
    await same("finish_mock", { p_user: X, p_attempt: M1, p_results: results, p_raw: 1, p_scaled: 33.3, p_grade: "C", p_correct: 1, p_breakdown: { a: 1 } });
    await same("finish_mock", { p_user: U, p_attempt: M1, p_results: results, p_raw: 1, p_scaled: 33.3, p_grade: "C", p_correct: 1, p_breakdown: { a: 1 } });
    await same("finish_mock", { p_user: U, p_attempt: M1, p_results: results, p_raw: 2, p_scaled: 50, p_grade: "B", p_correct: 2, p_breakdown: null });
    await snapEq(`select finished_at is not null f, raw_score, scaled_score, grade, correct_count, breakdown, leaves, flagged from attempts where id = ?`, [M1]);
    await snapEq(`select question_id, is_correct, points from attempt_answers where attempt_id = ? order by question_id`, [M1]);
    await snapEq(`select question_id, box, due_on, lapses from review_queue where user_id = ? order by question_id`, [U]);
  });

  it("create_mock / create_variant_mock: davom, limit, reja, Premium", async () => {
    const plan = Q.slice(0, 4).map((q) => ({ q, s: 1 }));
    await same("create_mock", { p_user: W, p_template: 999999, p_plan: plan, p_monthly_limit: null });
    await same("create_mock", { p_user: W, p_template: TEMPLATE, p_plan: [], p_monthly_limit: null });
    await same("create_mock", { p_user: U, p_template: TEMPLATE, p_plan: plan, p_monthly_limit: 1 }); // M1 shu oy → limit
    await same("create_mock", { p_user: W, p_template: TEMPLATE, p_plan: plan, p_monthly_limit: 3 });
    await same("create_mock", { p_user: W, p_template: TEMPLATE, p_plan: plan, p_monthly_limit: 3 }); // resumed
    await snapEq(`select template_id, variant_id, question_ids, plan, deadline_at from attempts where user_id = ? and mode = 'mock'`, [W]);
    await same("create_variant_mock", { p_user: X, p_variant: 99, p_premium: false });
    await same("create_variant_mock", { p_user: X, p_variant: 7, p_premium: false });
    await same("create_variant_mock", { p_user: X, p_variant: 8, p_premium: false });
    await same("create_variant_mock", { p_user: X, p_variant: 7, p_premium: true }); // resumed
    await snapEq(`select template_id, variant_id, question_ids, plan from attempts where user_id = ? and mode = 'mock'`, [X]);
    await snapEq(`select user_id, mocks from daily_usage where user_id in (?, ?) order by user_id`, [W, X]);
  });
});

describe("D1 quiz: kvotalar va o'qishlar", () => {
  it("coin_quota, consume_ai_quota, rate_take, support_quota_hit", async () => {
    for (const [n, max] of [[30, 50], [30, 50], [-10, 50], [-100, 50], [5, null]]) await same("coin_quota", { p_user: V, p_n: n, p_max: max });
    await snapEq(`select day, n from coin_days where user_id = ?`, [V]);
    for (let i = 0; i < 3; i++) await same("consume_ai_quota", { p_user: V, p_limit: 2 });
    await same("consume_ai_quota", { p_user: V, p_limit: null });
    for (let i = 0; i < 3; i++) await same("rate_take", { p_key: "q:test", p_max: 2, p_window_sec: 3600 });
    await same("rate_take", { p_key: "q:test2", p_max: null, p_window_sec: null });
    for (let i = 0; i < 3; i++) await same("support_quota_hit", { p_key: "tg:1", p_limit: 2 });
    await same("support_quota_hit", { p_key: "tg:1", p_limit: 0 });
    await same("support_quota_hit", { p_key: "", p_limit: 5 });
    await snapEq(`select key, n from rate_buckets order by key`);
    await snapEq(`select key, day, count from support_quota order by key`);
  });

  it("my_skills, my_topic_progress, doyse_topic_progress, topic_question_counts", async () => {
    // tartib: correct/answered o'sib, answered kamayib; teng qatorlar tartibi Postgres'da ham aniqlanmagan
    const r = await P.rpc("my_skills", {}, U);
    const key = (x: Row) => [Number(x.correct) / Math.max(Number(x.answered), 1), -Number(x.answered)];
    const d = r.d1.data as Row[];
    for (let i = 1; i < d.length; i++) {
      const [a1, b1] = key(d[i - 1]), [a2, b2] = key(d[i]);
      expect(a1 < a2 || (a1 === a2 && b1 <= b2)).toBe(true);
    }
    const byUnit = (x: unknown) => (n2(x) as Row[]).sort((a, b) => String(a.unit).localeCompare(String(b.unit)));
    expect(byUnit(d)).toEqual(byUnit(r.pg.data));
    await same("my_skills", {}, X);
    const byTopic = (x: unknown) => (n2(x) as Row[]).sort((a, b) => Number(a.topic_id ?? -1) - Number(b.topic_id ?? -1));
    for (const [fn, args, uid] of [["my_topic_progress", {}, U], ["doyse_topic_progress", { p_user: U }, null], ["topic_question_counts", {}, null]] as const) {
      const r = await P.rpc(fn, args, uid);
      expect(byTopic(r.d1.data), fn).toEqual(byTopic(r.pg.data));
    }
    await sameErr("doyse_topic_progress", { p_user: null });
  });

  it("bot_sample_question: Postgres nomzodlari orasidan, maydonlari aynan bir xil", async () => {
    const src = (JSON.parse(readFileSync(join(__dirname, "..", "d1", "inventory.json"), "utf8")) as { functions: { name: string; src: string }[] })
      .functions.find((f) => f.name === "bot_sample_question")!.src;
    const all = (await P.pg.query<{ r: Row }>(`select r from (${src.replace(/order by random\(\)\s*limit 1;?\s*$/, "")}) x(r)`)).rows.map((x) => x.r);
    expect(all.length).toBeGreaterThan(0);
    const byStem = new Map(all.map((x) => [x.stem, x]));
    for (let i = 0; i < 20; i++) {
      const r = await P.rpc("bot_sample_question");
      expect(r.d1.error).toBeNull();
      const d = r.d1.data as Row;
      expect(byStem.has(d.stem), String(d.stem)).toBe(true);
      expect(d).toEqual(byStem.get(d.stem));
    }
    // D1 nomzodlari soni ham bir xil
    const seen = new Set<unknown>();
    for (let i = 0; i < 300 && seen.size < all.length; i++) seen.add(((await RPCS_QUIZ.bot_sample_question(P.d1, {}, { uid: null })) as Row).stem);
    if (all.length <= 30) expect(seen.size).toBe(all.length);
  });
});
