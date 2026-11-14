// 10.10 (migratsiya 097): answer_prep, quiz_ranking, leaderboard_ranks — bitta chaqiruvli RPC'lar eski JS mantiqi bilan bir xil.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createTestDb } from "./helpers/db";

const U = "00000000-0000-0000-0000-0000000097a1";
const V = "00000000-0000-0000-0000-0000000097a2";
let db: PGlite;
let q1: number;
let q2: number;

const one = async <T>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0];
type Prep = { ok: boolean; reason?: string; mode?: string; limit?: number | null; answer?: unknown; type?: string };
const prep = async (uid: string, attempt: string, q: number) =>
  (await one<{ r: Prep }>(`select public.answer_prep($1, $2, $3, 10) as r`, [uid, attempt, q])).r;
const attempt = async (uid: string, mode: string, label: string | null = null) =>
  (await one<{ id: string }>(`insert into public.attempts (user_id, mode, label, question_ids) values ($1, $2, $3, $4) returning id`, [uid, mode, label, [q1, q2]])).id;

beforeAll(async () => {
  db = await createTestDb({ seed: false });
  await db.exec(`insert into auth.users (id, email) values ('${U}', 'u97@x.uz'), ('${V}', 'v97@x.uz')`);
  q1 = (await one<{ id: number }>(`insert into public.questions (type, stem, payload, answer, status) values ('single', 'S1', '{"options":["a","b"]}', '{"index":1}', 'published') returning id`)).id;
  q2 = (await one<{ id: number }>(`insert into public.questions (type, stem, payload, answer, status) values ('single', 'S2', '{"options":["a","b"]}', '{"index":0}', 'published') returning id`)).id;
}, 60_000);

describe("answer_prep", () => {
  it("mashq: savol, javob va bepul limit (10 + bugungi kunlik test javoblari)", async () => {
    const a = await attempt(U, "practice");
    const r = await prep(U, a, q1);
    expect(r).toMatchObject({ ok: true, mode: "practice", limit: 10, type: "single", answer: { index: 1 } });
    const d = await attempt(U, "daily");
    await db.query(`select public.record_answer($1, $2, $3, '{"index":1}', true, 1, 1000, null)`, [U, d, q1]);
    expect((await prep(U, a, q2)).limit).toBe(11);
    expect((await prep(U, d, q2)).limit).toBeNull(); // kunlik test limitsiz
  });

  it("diagnostika, blits, vazifa va Premium — limitsiz", async () => {
    expect((await prep(U, await attempt(U, "practice", "diagnostic"), q1)).limit).toBeNull();
    expect((await prep(U, await attempt(U, "practice", "blitz"), q1)).limit).toBeNull();
    expect((await prep(U, await attempt(U, "assignment"), q1)).limit).toBeNull();
    await db.query(`insert into public.subscriptions (user_id, starts_at, ends_at) values ($1, now() - interval '1 day', now() + interval '1 day')`, [V]);
    expect((await prep(V, await attempt(V, "practice"), q1)).limit).toBeNull();
  });

  it("begona urinish, sinov/musobaqa va noma'lum savol — not_found (javob qaytmaydi)", async () => {
    const a = await attempt(U, "practice");
    expect(await prep(V, a, q1)).toEqual({ ok: false, reason: "not_found" });
    expect(await prep(U, await attempt(U, "mock"), q1)).toEqual({ ok: false, reason: "not_found" });
    expect(await prep(U, a, 999999)).toEqual({ ok: false, reason: "not_found" });
  });

  it("mijoz (authenticated) chaqira olmaydi", async () => {
    const a = await attempt(U, "practice");
    await expect(asUser(db, U, () => db.query(`select public.answer_prep($1, $2, $3, 10)`, [U, a, q1]))).rejects.toThrow(/permission denied/);
    await expect(asUser(db, U, () => db.query(`select * from public.quiz_ranking(1)`))).rejects.toThrow(/permission denied/);
    await expect(asUser(db, U, () => db.query(`select * from public.leaderboard_ranks('week')`))).rejects.toThrow(/permission denied/);
  });
});

describe("quiz_ranking", () => {
  it("to'g'ri javoblar, keyin javoblar soni bo'yicha; ism bo'sh bo'lsa — @username", async () => {
    const quiz = (await one<{ id: number }>(`insert into public.group_quizzes (chat_id, title) values (-1, 'Q') returning id`)).id;
    await db.query(`insert into public.group_quiz_polls (poll_id, quiz_id, idx, correct) values ('p1', $1, 0, 0), ('p2', $1, 1, 0)`, [quiz]);
    await db.exec(`insert into public.group_quiz_answers (poll_id, tg_user_id, name, username, option, is_correct) values
      ('p1', 1, 'Ali', null, 0, true), ('p2', 1, 'Ali', null, 1, false),
      ('p1', 2, '', 'vali', 0, true), ('p2', 2, '', 'vali', 0, true),
      ('p1', 3, 'Soli', null, 1, false)`);
    const { rows } = await db.query<{ tg_user_id: string; name: string; ok: number; n: number }>(`select * from public.quiz_ranking($1)`, [quiz]);
    expect(rows.map((r) => [Number(r.tg_user_id), r.name, r.ok, r.n])).toEqual([[2, "@vali", 2, 2], [1, "Ali", 1, 2], [3, "Soli", 0, 1]]);
  });
});

describe("leaderboard_ranks", () => {
  it("o'rin va ball public.leaderboard bilan bir xil", async () => {
    for (let i = 0; i < 10; i++) {
      const a = await attempt(U, "practice");
      await db.query(`insert into public.attempt_answers (attempt_id, question_id, response, is_correct, points) values ($1, $2, '{}', true, 1), ($1, $3, '{}', $4, 0)`, [a, q1, q2, i % 3 === 0]);
    }
    const r = await one<{ rank: number; score: string }>(`select rank, score from public.leaderboard_ranks('week') where user_id = $1`, [U]);
    const lb = await asUser(db, U, () => one<{ rank: number; score: string }>(`select rank, score from public.leaderboard('week', null, 3) where is_me`));
    expect(r?.rank).toBe(1);
    expect(r).toEqual(lb);
  });
});
