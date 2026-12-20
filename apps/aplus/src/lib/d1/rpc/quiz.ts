// Test/urinish dvigateli: Postgres (supabase/migrations) dagi plpgsql/sql RPC larning D1 nusxasi.
// «select … for update» / pg_advisory_xact_lock o'rniga: o'qish → hisoblash → bitta batch (boshida assertStmt bilan holat qayta tekshiriladi);
// parallel so'rov holatni o'zgartirib ulgursa (guard yoki unique xatosi) — funksiya boshidan qayta ishlaydi va endi mavjud natijani qaytaradi.
// Tasodifiy tanlovlar (order by random()) — filtr/son/tartib qoidalari bir xil, aniq id lar emas.
import { createHash } from "node:crypto";
import type { RpcFn } from "../client";
import { SCHEMA } from "../schema.gen";
import { assertStmt, decode, guardClear, iso, NOW } from "../sql";
import type { Row, Sql, Stmt } from "../types";
import { bool, isUnique, num, one, raise, userIsPremium, uzToday } from "./shared";

type A = Record<string, unknown>;

const isGuard = (e: unknown) => e instanceof Error && /d1_guard/.test(e.message);
/** Parallel so'rov batch'ni bekor qildi — qayta o'qib, endi mavjud holat bo'yicha javob beradi */
async function retry<T>(f: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await f();
    } catch (e) {
      if (i >= 3 || !(isGuard(e) || isUnique(e))) throw e;
    }
  }
}

const PRACTICE_MODES = `('practice', 'review', 'daily', 'assignment')`;
const PRACTICE = ["practice", "review", "daily", "assignment"];
/** uz_today()::timestamp at time zone 'Asia/Tashkent' — Toshkent kunining boshi (UTC) */
const DAY_START = `strftime('%Y-%m-%dT%H:%M:%fZ', date(${NOW}, '+5 hours'), '-5 hours')`;
const AGO_90S = `strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-90 seconds')`;
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const ids = (v: unknown): number[] => (v == null ? [] : (JSON.parse(String(v)) as number[]));
const jsonOrNull = (v: unknown) => (v == null ? null : JSON.parse(String(v)));
const enc = (v: unknown) => (v === undefined || v === null ? null : JSON.stringify(v));
const b01 = (v: unknown) => (v == null ? null : v === true || v === 1 || v === "true" || v === "t" ? 1 : 0);
/** Postgres left(s, n) — belgilar bo'yicha */
const left = (s: string, n: number) => [...s].slice(0, n).join("");
const len = (s: string) => [...s].length;
/** (text)::bigint — butun son bo'lmasa xato */
function bigintText(v: unknown): number | null {
  if (v == null) return null;
  const s = String(v).trim();
  if (!/^[+-]?\d+$/.test(s)) raise(`invalid input syntax for type bigint: "${String(v)}"`);
  return Number(s);
}
/** (text)::boolean */
function pgBool(v: unknown): boolean | null {
  if (v == null) return null;
  if (typeof v === "boolean") return v;
  const s = String(v).trim().toLowerCase();
  if (["t", "true", "y", "yes", "on", "1"].includes(s)) return true;
  if (["f", "false", "n", "no", "off", "0"].includes(s)) return false;
  return raise(`invalid input syntax for type boolean: "${String(v)}"`);
}
/** D1 qatorini Postgres (PostgREST) shakliga: json → obyekt, bool → true/false */
const decodeRow = (table: string, r: Row) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, decode(SCHEMA[table]?.c[k], v)]));
const newAttempt = (p: { user: string; mode: string; ids: (number | null)[]; label?: string | null; topic?: number | null; assignment?: number | null }): Stmt & { id: string } => {
  const id = crypto.randomUUID();
  return { id, sql: `INSERT INTO attempts (id, user_id, mode, label, topic_id, assignment_id, question_ids) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    params: [id, p.user, p.mode, p.label ?? null, p.topic ?? null, p.assignment ?? null, JSON.stringify(p.ids)] };
};

// ---------------- savol tanlash (sql yordamchilari) ----------------

const SEEN = (u: string) => `EXISTS (SELECT 1 FROM attempt_answers aa JOIN attempts a ON a.id = aa.attempt_id WHERE a.user_id = ${u} AND aa.question_id = q.id)`;
const WEAK = (u: string) => `EXISTS (SELECT 1 FROM review_queue r WHERE r.user_id = ${u} AND r.question_id = q.id)`;
/** unit_key(d.number, q.topic_id) */
const UNIT = `(CASE WHEN d.number IS NOT NULL THEN 'd' || d.number ELSE 't' || coalesce(q.topic_id, 0) END)`;
const col = (rows: Row[]) => rows.map((r) => Number(r.id));

/** public.pick_practice_questions: mavzu (va ichki mavzulari) — avval ko'rilmagan, keyin xato qilingan */
async function pickPractice(sql: Sql, user: string, topic: unknown, n: unknown) {
  return col(await sql.all(`
    WITH RECURSIVE t(id) AS (SELECT id FROM topics WHERE id = ? UNION ALL SELECT c.id FROM topics c JOIN t ON c.parent_id = t.id)
    SELECT q.id FROM questions q WHERE q.status = 'published' AND q.pool = 'practice' AND q.topic_id IN (SELECT id FROM t)
    ORDER BY CASE WHEN NOT ${SEEN("?")} THEN 0 WHEN ${WEAK("?")} THEN 1 ELSE 2 END, random()
    LIMIT max(1, min(coalesce(?, 50), 50))`, [topic, user, user, n]));
}
/** public.pick_doc_questions: hujjatlar bo'yicha (ochiq/yopiq savollar alohida) */
async function pickDoc(sql: Sql, user: string, docs: number[], n: unknown, open: boolean) {
  return col(await sql.all(`
    SELECT q.id FROM questions q JOIN documents d ON d.id = q.document_id
    WHERE q.status = 'published' AND q.pool = 'practice' AND d.number IN (SELECT value FROM json_each(?)) AND (q.type = 'open') = ?
    ORDER BY CASE WHEN NOT ${SEEN("?")} THEN 0 WHEN ${WEAK("?")} THEN 1 ELSE 2 END, random()
    LIMIT max(0, min(coalesce(?, 60), 60))`, [JSON.stringify(docs), open ? 1 : 0, user, user, n]));
}

// ---------------- javob yozish / yakunlash ----------------

/** public.record_answer — kunlik limit, takrorlash qutisi (Leitner), mavzu darajasi, kunlik seriya */
async function recordAnswer(sql: Sql, a: A) {
  const user = a.p_user as string, attempt = a.p_attempt as string, q = Number(a.p_question);
  const at = await one(sql, `SELECT mode, finished_at, question_ids FROM attempts WHERE id = ? AND user_id = ?`, [attempt, user]);
  if (!at || !PRACTICE.includes(String(at.mode))) return { ok: false, reason: "not_found" };
  if (at.finished_at != null) return { ok: false, reason: "finished" };
  if (!ids(at.question_ids).includes(q)) return { ok: false, reason: "not_in_attempt" };
  if (await one(sql, `SELECT 1 FROM attempt_answers WHERE attempt_id = ? AND question_id = ?`, [attempt, q])) return { ok: false, reason: "duplicate" };

  const today = uzToday();
  const limit = a.p_limit == null ? null : Number(a.p_limit);
  const assignment = at.mode === "assignment";
  const had = Number((await one(sql, `SELECT questions FROM daily_usage WHERE user_id = ? AND day = ?`, [user, today]))?.questions ?? 0);
  if (!assignment && limit != null && had >= limit) {
    await sql.run(`INSERT INTO daily_usage (user_id, day) VALUES (?, ?) ON CONFLICT DO NOTHING`, [user, today]);
    return { ok: false, reason: "limit" };
  }
  const used = assignment ? had : had + 1;
  const correct = a.p_correct == null ? null : bool(a.p_correct) || a.p_correct === "true";
  const stmts: Stmt[] = [
    assertStmt(`(SELECT finished_at IS NULL FROM attempts WHERE id = ?) AND coalesce((SELECT questions FROM daily_usage WHERE user_id = ? AND day = ?), 0) = ?`, [attempt, user, today, had]),
    { sql: `INSERT INTO daily_usage (user_id, day) VALUES (?, ?) ON CONFLICT DO NOTHING`, params: [user, today] },
    ...(assignment ? [] : [{ sql: `UPDATE daily_usage SET questions = questions + 1 WHERE user_id = ? AND day = ?`, params: [user, today] }]),
    { sql: `INSERT INTO attempt_answers (attempt_id, question_id, response, is_correct, points, time_ms) VALUES (?, ?, ?, ?, ?, ?)`,
      params: [attempt, q, enc(a.p_response), b01(correct), a.p_points ?? null, a.p_time_ms ?? null] },
  ];
  if (correct) {
    stmts.push(
      { sql: `UPDATE review_queue SET box = box + 1, due_on = date(?, '+' || (CASE min(box + 1, 5) WHEN 1 THEN 1 WHEN 2 THEN 3 WHEN 3 THEN 7 WHEN 4 THEN 14 ELSE 30 END) || ' days')
              WHERE user_id = ? AND question_id = ? AND box < 5`, params: [today, user, q] },
      { sql: `DELETE FROM review_queue WHERE user_id = ? AND question_id = ? AND box >= 5 AND due_on <= ?`, params: [user, q, today] },
    );
  } else {
    stmts.push({ sql: `INSERT INTO review_queue (user_id, question_id, box, due_on, lapses) VALUES (?, ?, 1, ?, 1)
              ON CONFLICT (user_id, question_id) DO UPDATE SET box = 1, due_on = excluded.due_on, lapses = review_queue.lapses + 1`, params: [user, q, addDays(today, 1)] });
  }
  // Daraja: 3 ta ketma-ket to'g'ri → +1; xato → −1 (1..3)
  const unit = `(SELECT ${UNIT} FROM questions q LEFT JOIN documents d ON d.id = q.document_id WHERE q.id = ?)`;
  const c = b01(correct);
  stmts.push(
    { sql: `INSERT INTO topic_skill (user_id, unit) VALUES (?, ${unit}) ON CONFLICT DO NOTHING`, params: [user, q] },
    { sql: `UPDATE topic_skill SET answered = answered + 1, correct = correct + (CASE WHEN ? THEN 1 ELSE 0 END),
              level = CASE WHEN ? AND streak + 1 >= 3 THEN min(level + 1, 3) WHEN NOT ? THEN max(level - 1, 1) ELSE level END,
              streak = CASE WHEN ? AND streak + 1 >= 3 THEN 0 WHEN ? THEN streak + 1 ELSE 0 END, updated_at = ${NOW}
            WHERE user_id = ? AND unit = ${unit}`, params: [c, c, c, c, c, user, q] },
  );
  if (used === 10 && !assignment) {
    stmts.push(
      { sql: `UPDATE profiles SET streak_days = CASE WHEN last_active_on = ? THEN streak_days + 1 WHEN last_active_on = ? THEN streak_days ELSE 1 END, last_active_on = ? WHERE id = ?`,
        params: [addDays(today, -1), today, today, user] },
      { sql: `UPDATE profiles SET streak_best = max(streak_best, streak_days) WHERE id = ?`, params: [user] },
    );
  }
  await sql.batch([...stmts, guardClear]);
  return { ok: true, used_today: used };
}

/** correct_count / raw_score — javoblardan (finish_attempt, apply_ai_regrade) */
const SCORE_SET = `correct_count = (SELECT count(CASE WHEN is_correct = 1 THEN 1 END) FROM attempt_answers WHERE attempt_id = attempts.id),
  raw_score = round(100.0 * (SELECT coalesce(sum(points), 0) FROM attempt_answers WHERE attempt_id = attempts.id) / max(json_array_length(question_ids), 1), 2)`;

/** public.finish_attempt → attempts qatori */
async function finishAttempt(sql: Sql, a: A) {
  const r = await sql.all(`UPDATE attempts SET finished_at = coalesce(finished_at, ${NOW}), ${SCORE_SET}
    WHERE id = ? AND user_id = ? AND mode IN ${PRACTICE_MODES} RETURNING *`, [a.p_attempt, a.p_user]);
  if (!r.length) raise("not_found");
  return decodeRow("attempts", r[0]);
}

// ---------------- urinish boshlash ----------------

/** public.start_assignment — ustoz vazifasi (bitta urinish) */
async function startAssignment(sql: Sql, a: A) {
  const user = a.p_user as string;
  const asg = await one(sql, `SELECT * FROM assignments WHERE id = ?`, [a.p_assignment]);
  if (!asg) return { ok: false, reason: "not_found" };
  if (!(await one(sql, `SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?`, [asg.group_id, user]))
    && !(await one(sql, `SELECT 1 FROM groups WHERE id = ? AND teacher_id = ?`, [asg.group_id, user]))) return { ok: false, reason: "not_member" };
  const existing = await one(sql, `SELECT id FROM attempts WHERE user_id = ? AND assignment_id = ? ORDER BY started_at LIMIT 1`, [user, asg.id]);
  if (existing) return { ok: true, id: existing.id };
  // Kurs topshirig'i muddatdan keyin ham ochiladi ("qarzlar", 80% / 50%); oddiy vazifa — yo'q
  if (asg.due_at != null && iso() > String(asg.due_at) && asg.course_item_id == null) return { ok: false, reason: "overdue" };
  const docs = ids(asg.doc_numbers);
  let qs: number[];
  if (docs.length > 0) {
    // 20.12 (A+ BAHOR 2027): Turbo tezlikdagi o‘quvchiga kunlik test (kind quiz) 2 barobar savol (60 tagacha); haftalik/modul emas; faqat BAHOR oqimlarida
    const n = Number(asg.question_count ?? 10);
    const turbo = asg.course_item_id != null && asg.kind === "quiz" && (await one(sql, `SELECT 1 FROM groups g JOIN app_settings s ON s.key = 'tempo:' || ? WHERE g.id = ? AND lower(g.name) LIKE '%bahor%' AND s.value LIKE '%"turbo"%'`, [user, asg.group_id]));
    qs = [...(await pickDoc(sql, user, docs, turbo ? Math.min(60, n * 2) : n, false)), ...(await pickDoc(sql, user, docs, asg.written_count, true))];
  } else {
    if (asg.topic_id == null) return { ok: false, reason: "no_topic" };
    qs = await pickPractice(sql, user, asg.topic_id, asg.question_count ?? 10);
  }
  if (!qs.length) return { ok: false, reason: "no_questions" };
  const ins = newAttempt({ user, mode: "assignment", topic: num(asg.topic_id), assignment: Number(asg.id), ids: qs });
  await sql.batch([assertStmt(`NOT EXISTS (SELECT 1 FROM attempts WHERE user_id = ? AND assignment_id = ?)`, [user, asg.id]), ins, guardClear]);
  return { ok: true, id: ins.id };
}

/** public.start_blitz — 10 ta tasodifiy savol; bepul foydalanuvchiga kuniga 1 marta */
async function startBlitz(sql: Sql, a: A) {
  const user = a.p_user as string;
  const open = `SELECT id FROM attempts WHERE user_id = ? AND label = 'blitz' AND finished_at IS NULL AND started_at > ${AGO_90S} ORDER BY started_at DESC LIMIT 1`;
  const existing = await one(sql, open, [user]);
  if (existing) return { ok: true, id: existing.id };
  const premium = bool(a.p_premium) || a.p_premium === "true";
  const today = `SELECT 1 FROM attempts WHERE user_id = ? AND label = 'blitz' AND started_at >= ${DAY_START}`;
  if (!premium && (await one(sql, today, [user]))) return { ok: false, reason: "limit" };
  const qs = col(await sql.all(`SELECT id FROM questions WHERE status = 'published' AND pool = 'practice' AND type = 'single' ORDER BY random() LIMIT 10`));
  if (!qs.length) return { ok: false, reason: "no_questions" };
  const ins = newAttempt({ user, mode: "practice", label: "blitz", ids: qs });
  await sql.batch([assertStmt(`NOT EXISTS (${open})${premium ? "" : ` AND NOT EXISTS (${today})`}`, premium ? [user] : [user, user]), ins, guardClear]);
  return { ok: true, id: ins.id };
}

/** public.daily_question_ids: kunning 10 ta savoli — hamma uchun bir xil (md5(id || kun) tartibi) */
async function dailyQuestionIds(sql: Sql, day: string) {
  const all = col(await sql.all(`SELECT id FROM questions WHERE status = 'published' AND pool = 'practice' AND type IN ('single', 'fill_blank', 'case', 'matching')`));
  const key = (id: number) => createHash("md5").update(`${id}${day}`).digest("hex");
  return all.map((id) => [key(id), id] as const).sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0)).slice(0, 10).map((x) => x[1]);
}

/** public.start_daily → attempt id */
async function startDaily(sql: Sql, a: A) {
  const user = a.p_user as string;
  const open = `SELECT id FROM attempts WHERE user_id = ? AND mode = 'daily' AND started_at >= ${DAY_START} ORDER BY started_at DESC LIMIT 1`;
  const existing = await one(sql, open, [user]);
  if (existing) return existing.id;
  const qs = await dailyQuestionIds(sql, uzToday());
  if (!qs.length) raise("no_questions");
  const ins = newAttempt({ user, mode: "daily", ids: qs });
  await sql.batch([assertStmt(`NOT EXISTS (${open})`, [user]), ins, guardClear]);
  return ins.id;
}

/** domain_of(d.number) */
const DOMAIN = `(CASE WHEN d.number IN (1, 2, 3, 4, 6, 7, 19, 24, 25, 27, 34, 35, 36, 37, 38, 39, 40, 42, 49, 51) THEN 'd1'
  WHEN d.number IN (8, 13, 14, 15, 20, 23, 28, 43) THEN 'd2' WHEN d.number IN (9, 10, 11, 16, 21, 26, 41, 47) THEN 'd3'
  WHEN d.number IS NULL THEN 'd5' ELSE 'd4' END)`;

/** public.start_diagnostic — har sohadan o'rta qiyinlikdagi 3 tagacha, jami 12 ta */
async function startDiagnostic(sql: Sql, a: A) {
  const user = a.p_user as string;
  const open = `SELECT id FROM attempts WHERE user_id = ? AND mode = 'practice' AND label = 'diagnostic' AND finished_at IS NULL ORDER BY started_at DESC LIMIT 1`;
  const existing = await one(sql, open, [user]);
  if (existing) return existing.id;
  const qs = col(await sql.all(`
    SELECT id FROM (
      SELECT id, dom, rn FROM (
        SELECT q.id, ${DOMAIN} dom, row_number() OVER (PARTITION BY ${DOMAIN} ORDER BY abs(q.difficulty - 2), random()) rn
        FROM questions q LEFT JOIN documents d ON d.id = q.document_id
        WHERE q.status = 'published' AND q.pool = 'practice' AND q.type IN ('single', 'fill_blank')
      ) WHERE rn <= 3 ORDER BY rn, random() LIMIT 12
    ) ORDER BY dom, rn`));
  if (!qs.length) raise("no_questions");
  const ins = newAttempt({ user, mode: "practice", label: "diagnostic", ids: qs });
  await sql.batch([assertStmt(`NOT EXISTS (${open})`, [user]), ins, guardClear]);
  return ins.id;
}

/** public.start_duel_attempt — bellashuvchi o'z urinishini oladi (raqib birinchi kirgan bo'ladi) */
async function startDuelAttempt(sql: Sql, a: A) {
  const user = a.p_user as string;
  const d = await one(sql, `SELECT * FROM duels WHERE id = ?`, [a.p_duel]);
  if (!d) return { ok: false, reason: "not_found" };
  const qs = ids(d.question_ids);
  if (d.creator === user) {
    if (d.c_attempt != null) return { ok: true, id: d.c_attempt };
    const ins = newAttempt({ user, mode: "practice", label: "duel", ids: qs });
    await sql.batch([assertStmt(`(SELECT c_attempt IS NULL FROM duels WHERE id = ?)`, [d.id]), ins,
      { sql: `UPDATE duels SET c_attempt = ? WHERE id = ?`, params: [ins.id, d.id] }, guardClear]);
    return { ok: true, id: ins.id };
  }
  if (d.opponent == null || d.opponent === user) {
    if (d.o_attempt != null) return { ok: true, id: d.o_attempt };
    const ins = newAttempt({ user, mode: "practice", label: "duel", ids: qs });
    await sql.batch([assertStmt(`(SELECT o_attempt IS NULL AND (opponent IS NULL OR opponent = ?) FROM duels WHERE id = ?)`, [user, d.id]), ins,
      { sql: `UPDATE duels SET opponent = ?, o_attempt = ? WHERE id = ?`, params: [user, ins.id, d.id] }, guardClear]);
    return { ok: true, id: ins.id };
  }
  return { ok: false, reason: "taken" };
}

/** public.start_practice_once — 90 soniya ichidagi javobsiz urinish qayta ishlatiladi, aks holda start_practice */
async function startPracticeOnce(sql: Sql, a: A) {
  const user = a.p_user as string;
  const open = `SELECT a.id FROM attempts a WHERE a.user_id = ? AND a.mode = 'practice' AND a.topic_id = ? AND a.label IS NULL AND a.finished_at IS NULL
    AND a.started_at > ${AGO_90S} AND NOT EXISTS (SELECT 1 FROM attempt_answers aa WHERE aa.attempt_id = a.id) ORDER BY a.started_at DESC LIMIT 1`;
  const existing = await one(sql, open, [user, a.p_topic]);
  if (existing) return existing.id;
  const qs = await pickPractice(sql, user, a.p_topic, a.p_n);
  if (!qs.length) raise("no_questions");
  const ins = newAttempt({ user, mode: "practice", topic: num(a.p_topic), ids: qs });
  await sql.batch([assertStmt(`NOT EXISTS (${open})`, [user, a.p_topic]), ins, guardClear]);
  return ins.id;
}

/** public.start_review — muddati kelgan takrorlash savollari */
async function startReview(sql: Sql, a: A) {
  const user = a.p_user as string;
  const qs = col(await sql.all(`SELECT r.question_id id FROM review_queue r JOIN questions q ON q.id = r.question_id
    WHERE r.user_id = ? AND r.due_on <= ? AND q.status = 'published' ORDER BY r.due_on, r.box, random() LIMIT max(1, min(coalesce(?, 50), 50))`, [user, uzToday(), a.p_n]));
  if (!qs.length) raise("no_questions");
  const ins = newAttempt({ user, mode: "review", ids: qs });
  await sql.run(ins.sql, ins.params);
  return ins.id;
}

/** public.pick_smart: eng zaif (yoki hali boshlanmagan) bo'lim, daraja bo'yicha savollar */
async function pickSmart(sql: Sql, user: string, n: unknown) {
  const u = await one(sql, `
    WITH units AS (
      SELECT ${UNIT} u FROM questions q LEFT JOIN documents d ON d.id = q.document_id
      WHERE q.status = 'published' AND q.pool = 'practice' GROUP BY 1 HAVING count(*) >= 5
    ), sk AS (
      SELECT units.u, coalesce(s.level, 2) lvl, coalesce(s.answered, 0) ans, coalesce(s.correct, 0) cor, coalesce(s.updated_at, '1970-01-01T00:00:00.000Z') touched
      FROM units LEFT JOIN topic_skill s ON s.user_id = ? AND s.unit = units.u
    )
    SELECT u, lvl FROM sk ORDER BY CASE WHEN ans >= 3 AND cor * 1.0 / ans < 0.6 THEN 0 WHEN ans = 0 THEN 1 ELSE 2 END,
      CASE WHEN ans >= 3 THEN cor * 1.0 / ans ELSE 1 END, touched, random() LIMIT 1`, [user]);
  if (!u) return { ok: false, reason: "no_questions" } as const;
  const qs = col(await sql.all(`SELECT q.id FROM questions q LEFT JOIN documents d ON d.id = q.document_id
    WHERE q.status = 'published' AND q.pool = 'practice' AND ${UNIT} = ?
    ORDER BY ${SEEN("?")}, abs(q.difficulty - ?), random() LIMIT max(1, min(coalesce(?, 30), 30))`, [u.u, user, u.lvl, n]));
  return { ok: true, unit: String(u.u), level: Number(u.lvl), ids: qs } as const;
}

/** public.start_smart_once (+ start_smart) */
async function startSmartOnce(sql: Sql, a: A) {
  const user = a.p_user as string;
  const open = `SELECT a.id FROM attempts a WHERE a.user_id = ? AND a.mode = 'practice' AND a.label = 'smart' AND a.finished_at IS NULL
    AND a.started_at > ${AGO_90S} AND NOT EXISTS (SELECT 1 FROM attempt_answers aa WHERE aa.attempt_id = a.id) ORDER BY a.started_at DESC LIMIT 1`;
  const existing = await one(sql, open, [user]);
  if (existing) return { ok: true, id: existing.id, reused: true };
  const r = await pickSmart(sql, user, a.p_n);
  if (!r.ok) return r;
  const ins = newAttempt({ user, mode: "practice", label: "smart", ids: r.ids });
  await sql.batch([assertStmt(`NOT EXISTS (${open})`, [user]), ins, guardClear]);
  return { ok: true, id: ins.id, unit: r.unit, level: r.level };
}

// ---------------- sinov (mock) ----------------

const OPEN_MOCK = `SELECT id FROM attempts WHERE user_id = ? AND mode = 'mock' AND finished_at IS NULL AND deadline_at > ${NOW} ORDER BY started_at DESC LIMIT 1`;
/** mocks_this_month: Toshkent vaqti bo'yicha shu oy */
const MOCKS_MONTH = `(SELECT count(*) FROM attempts WHERE user_id = ? AND mode = 'mock' AND strftime('%Y-%m', started_at, '+5 hours') = strftime('%Y-%m', 'now', '+5 hours'))`;
const planIds = (plan: unknown): (number | null)[] => {
  if (!Array.isArray(plan)) raise("cannot extract elements from a scalar");
  return (plan as unknown[]).map((e) => bigintText(e && typeof e === "object" && !Array.isArray(e) ? (e as Row).q : null));
};
/** daily_usage.mocks + 1 (Postgres'da yangi qator day = current_date, ya'ni UTC sana — o'shanday) */
const mockUsageStmts = (user: string): Stmt[] => [
  { sql: `UPDATE daily_usage SET mocks = mocks + 1 WHERE user_id = ? AND day = ?`, params: [user, uzToday()] },
  { sql: `INSERT INTO daily_usage (user_id, day, mocks) SELECT ?, date('now'), 1 WHERE NOT EXISTS (SELECT 1 FROM daily_usage WHERE user_id = ? AND day = ?)`, params: [user, user, uzToday()] },
];
const mockInsert = (user: string, template: number, variant: number | null, qs: (number | null)[], plan: unknown, mins: number): Stmt & { id: string } => {
  const id = crypto.randomUUID();
  return { id, sql: `INSERT INTO attempts (id, user_id, mode, template_id, variant_id, question_ids, plan, deadline_at)
    VALUES (?, ?, 'mock', ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+' || ? || ' minutes'))`, params: [id, user, template, variant, JSON.stringify(qs), enc(plan), mins] };
};

/** public.create_mock — reja (savollar) serverda tuzilgan; oylik limit */
async function createMock(sql: Sql, a: A) {
  const user = a.p_user as string;
  const t = await one(sql, `SELECT id, duration_min FROM exam_templates WHERE id = ? AND is_active = 1`, [a.p_template]);
  if (!t) return { ok: false, reason: "template" };
  const open = await one(sql, OPEN_MOCK, [user]);
  if (open) return { ok: true, id: open.id, resumed: true };
  const limit = a.p_monthly_limit == null ? null : Number(a.p_monthly_limit);
  if (limit != null && Number((await one(sql, `SELECT ${MOCKS_MONTH} n`, [user]))?.n) >= limit) return { ok: false, reason: "limit" };
  const qs = a.p_plan == null ? [] : planIds(a.p_plan);
  if (!qs.length) return { ok: false, reason: "plan" };
  const ins = mockInsert(user, Number(t.id), null, qs, a.p_plan, Number(t.duration_min));
  await sql.batch([
    assertStmt(`NOT EXISTS (${OPEN_MOCK})${limit == null ? "" : ` AND ${MOCKS_MONTH} < ?`}`, limit == null ? [user] : [user, user, limit]),
    ins, ...mockUsageStmts(user), guardClear,
  ]);
  return { ok: true, id: ins.id, resumed: false };
}

/** public.create_variant_mock — tayyor variant (bepul yoki Premium) */
async function createVariantMock(sql: Sql, a: A) {
  const user = a.p_user as string;
  const v = await one(sql, `SELECT id, plan, is_free FROM mock_variants WHERE number = ? AND is_active = 1`, [a.p_variant]);
  if (!v) return { ok: false, reason: "not_found" };
  if (!bool(v.is_free) && !(bool(a.p_premium) || a.p_premium === "true")) return { ok: false, reason: "premium" };
  const open = await one(sql, OPEN_MOCK, [user]);
  if (open) return { ok: true, id: open.id, resumed: true };
  const t = await one(sql, `SELECT id, duration_min FROM exam_templates WHERE slug = 'milliy-sertifikat-standart' AND is_active = 1`);
  if (!t) return { ok: false, reason: "template" };
  const plan = JSON.parse(String(v.plan));
  const qs = planIds(plan);
  if (!qs.length) raise(`null value in column "question_ids" of relation "attempts" violates not-null constraint`);
  const ins = mockInsert(user, Number(t.id), Number(v.id), qs, plan, Number(t.duration_min));
  await sql.batch([assertStmt(`NOT EXISTS (${OPEN_MOCK})`, [user]), ins, ...mockUsageStmts(user), guardClear]);
  return { ok: true, id: ins.id, resumed: false };
}

/** public.finish_mock — baholash serverda (p_results), xatolar takrorlash navbatiga */
async function finishMock(sql: Sql, a: A) {
  const user = a.p_user as string, attempt = a.p_attempt as string;
  const at = await one(sql, `SELECT finished_at FROM attempts WHERE id = ? AND user_id = ? AND mode = 'mock'`, [attempt, user]);
  if (!at) return { ok: false, reason: "not_found" };
  if (at.finished_at != null) return { ok: true, already: true };
  const res = a.p_results;
  if (res != null && !Array.isArray(res)) raise("cannot extract elements from a scalar");
  const today = uzToday();
  await sql.batch([
    assertStmt(`(SELECT finished_at IS NULL FROM attempts WHERE id = ?)`, [attempt]),
    ...((res as Row[] | null) ?? []).map((r) => ({
      sql: `UPDATE attempt_answers SET is_correct = ?, points = ? WHERE attempt_id = ? AND question_id = ?`,
      params: [b01(pgBool(r?.correct)), r?.points == null ? null : Number(r.points), attempt, bigintText(r?.q)],
    })),
    { sql: `INSERT INTO review_queue (user_id, question_id, box, due_on, lapses)
            SELECT ?, aa.question_id, 1, ?, 1 FROM attempt_answers aa JOIN questions q ON q.id = aa.question_id
            WHERE aa.attempt_id = ? AND aa.is_correct = 0 AND q.pool = 'practice'
            ON CONFLICT (user_id, question_id) DO UPDATE SET box = 1, due_on = excluded.due_on, lapses = review_queue.lapses + 1`, params: [user, addDays(today, 1), attempt] },
    { sql: `UPDATE attempts SET finished_at = ${NOW}, raw_score = ?, scaled_score = ?, grade = ?, correct_count = ?, breakdown = ? WHERE id = ?`,
      params: [a.p_raw ?? null, a.p_scaled ?? null, a.p_grade ?? null, a.p_correct ?? null, enc(a.p_breakdown), attempt] },
    guardClear,
  ]);
  return { ok: true, already: false };
}

/** public.save_mock_answer — sinov/musobaqa javobi (oxirgisi saqlanadi) */
async function saveMockAnswer(sql: Sql, a: A) {
  const at = await one(sql, `SELECT finished_at, deadline_at, question_ids, (${NOW} > strftime('%Y-%m-%dT%H:%M:%fZ', deadline_at, '+30 seconds')) expired
    FROM attempts WHERE id = ? AND user_id = ? AND mode IN ('mock', 'contest')`, [a.p_attempt, a.p_user]);
  if (!at) return { ok: false, reason: "not_found" };
  if (at.finished_at != null) return { ok: false, reason: "finished" };
  if (bool(at.expired)) return { ok: false, reason: "expired" };
  if (!ids(at.question_ids).includes(Number(a.p_question))) return { ok: false, reason: "not_in_attempt" };
  await sql.run(`INSERT INTO attempt_answers (attempt_id, question_id, response) VALUES (?, ?, ?)
    ON CONFLICT (attempt_id, question_id) DO UPDATE SET response = excluded.response, answered_at = ${NOW}`, [a.p_attempt, Number(a.p_question), enc(a.p_response)]);
  return { ok: true };
}

/** public.expired_mocks — muddati o'tgan, yakunlanmagan sinovlar (oxirgi 14 kun) */
async function expiredMocks(sql: Sql, a: A) {
  const rows = await sql.all(`SELECT a.id attempt_id, a.user_id, (SELECT count(*) FROM attempt_answers aa WHERE aa.attempt_id = a.id) answers
    FROM attempts a WHERE a.mode = 'mock' AND a.finished_at IS NULL AND a.deadline_at < ${NOW} AND a.deadline_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-14 days')
    ORDER BY a.deadline_at LIMIT coalesce(?, -1)`, [a.p_limit ?? null]);
  return rows.map((r) => ({ attempt_id: r.attempt_id, user_id: r.user_id, answers: Number(r.answers) }));
}

/** public.record_leave — sinovdan chiqib ketish (5 soniyadan uzoq); 3 marta → belgilanadi */
async function recordLeave(sql: Sql, a: A) {
  const at = await one(sql, `SELECT finished_at, leaves, flagged FROM attempts WHERE id = ? AND user_id = ? AND mode IN ('mock', 'contest')`, [a.p_attempt, a.p_user]);
  if (!at) return { ok: false, reason: "not_found" };
  if (at.finished_at != null) return { ok: false, reason: "finished" };
  if (Number(a.p_ms ?? 0) < 5000) return { ok: true, leaves: Number(at.leaves), flagged: bool(at.flagged) };
  const r = await sql.all(`UPDATE attempts SET leaves = leaves + 1, flagged = (flagged = 1 OR leaves + 1 >= 3) WHERE id = ? AND finished_at IS NULL RETURNING leaves, flagged`, [a.p_attempt]);
  if (!r.length) return { ok: false, reason: "finished" };
  return { ok: true, leaves: Number(r[0].leaves), flagged: bool(r[0].flagged) };
}

/** public.joker_take — yordamchi (50/50, «modda») ishlatildi; birinchisi bepul */
async function jokerTake(sql: Sql, a: A) {
  const u = await one(sql, `SELECT seq, gone, paid FROM attempt_joker_uses WHERE attempt_id = ? AND question_id = ? AND kind = ?`, [a.p_attempt, a.p_question, a.p_kind]);
  if (u) return { again: true, seq: Number(u.seq), gone: jsonOrNull(u.gone), paid: bool(u.paid) };
  const r = await sql.batch([
    { sql: `INSERT INTO attempt_jokers (attempt_id, kind, n) VALUES (?, ?, 1) ON CONFLICT (attempt_id, kind) DO UPDATE SET n = attempt_jokers.n + 1 RETURNING n`, params: [a.p_attempt, a.p_kind] },
    { sql: `INSERT INTO attempt_joker_uses (attempt_id, question_id, kind, seq, gone, paid)
            SELECT ?, ?, ?, n, ?, n = 1 FROM attempt_jokers WHERE attempt_id = ? AND kind = ?`, params: [a.p_attempt, a.p_question, a.p_kind, enc(a.p_gone), a.p_attempt, a.p_kind] },
  ]);
  const n = Number(r[0][0].n);
  return { again: false, seq: n, gone: a.p_gone ?? null, paid: n === 1 };
}

/** public.answer_prep — savol + kunlik bepul limit (Premium, diagnostika, vazifa, kunlik test — limitsiz) */
async function answerPrep(sql: Sql, a: A) {
  const user = a.p_user as string;
  const at = await one(sql, `SELECT mode, label FROM attempts WHERE id = ? AND user_id = ?`, [a.p_attempt, user]);
  if (!at || !PRACTICE.includes(String(at.mode))) return { ok: false, reason: "not_found" };
  const q = await one(sql, `SELECT type, payload, answer, explanation, source_note FROM questions WHERE id = ? AND status = 'published'`, [a.p_question]);
  if (!q) return { ok: false, reason: "not_found" };
  const body = { type: q.type, payload: jsonOrNull(q.payload), answer: jsonOrNull(q.answer), explanation: q.explanation ?? null, source_note: q.source_note ?? null };
  if ((await userIsPremium(sql, user)) || ["diagnostic", "blitz", "duel"].includes(String(at.label)) || ["assignment", "daily"].includes(String(at.mode)))
    return { ok: true, mode: at.mode, limit: null, ...body };
  const daily = await one(sql, `SELECT id FROM attempts WHERE user_id = ? AND mode = 'daily' AND started_at >= ${DAY_START} LIMIT 1`, [user]);
  const done = daily ? Number((await one(sql, `SELECT count(*) n FROM attempt_answers WHERE attempt_id = ?`, [daily.id]))?.n) : 0;
  return { ok: true, mode: at.mode, limit: a.p_free_limit == null ? null : Number(a.p_free_limit) + done, ...body };
}

/** public.award_badges → yangi olingan nishonlar */
async function awardBadges(sql: Sql, a: A) {
  const user = a.p_user as string;
  const today = uzToday();
  const r = await one(sql, `SELECT p.streak_best,
      (SELECT count(*) FROM attempt_answers aa JOIN attempts a ON a.id = aa.attempt_id WHERE a.user_id = p.id AND aa.is_correct IS NOT NULL) answered,
      EXISTS (SELECT 1 FROM attempts WHERE user_id = p.id AND finished_at IS NOT NULL) first_test,
      EXISTS (SELECT 1 FROM attempts WHERE user_id = p.id AND mode = 'mock' AND grade = 'A+') mock_a_plus,
      (SELECT count(*) FROM attempts WHERE user_id = p.id AND mode = 'daily' AND finished_at IS NOT NULL) daily,
      (SELECT count(*) FROM attempt_answers aa JOIN attempts a ON a.id = aa.attempt_id WHERE a.user_id = p.id AND a.mode = 'review' AND aa.is_correct = 1) review_ok,
      EXISTS (SELECT 1 FROM review_queue WHERE user_id = p.id AND due_on <= ?) due,
      EXISTS (SELECT 1 FROM contest_entries e WHERE e.user_id = p.id AND e.rank BETWEEN 1 AND 3) top3
    FROM profiles p WHERE p.id = ?`, [today, user]);
  if (!r) return [];
  const n = Number(r.answered), best = Number(r.streak_best);
  const codes = ([
    ["first_test", bool(r.first_test)], ["q_100", n >= 100], ["q_500", n >= 500], ["streak_7", best >= 7], ["streak_30", best >= 30],
    ["mock_a_plus", bool(r.mock_a_plus)], ["daily_7", Number(r.daily) >= 7], ["no_mistakes", Number(r.review_ok) >= 20 && !bool(r.due)], ["contest_top3", bool(r.top3)],
  ] as const).filter(([, ok]) => ok).map(([c]) => c);
  if (!codes.length) return [];
  const res = await sql.batch(codes.map((c) => ({ sql: `INSERT INTO user_badges (user_id, badge_code) VALUES (?, ?) ON CONFLICT DO NOTHING RETURNING badge_code`, params: [user, c] })));
  return res.flatMap((rows) => rows.map((x) => String(x.badge_code)));
}

/** public.apply_ai_regrade — AI ochiq javobni to'g'ri deb topdi (bir marta, sinovda emas) */
async function applyAiRegrade(sql: Sql, a: A) {
  const user = a.p_user as string, attempt = a.p_attempt as string, q = a.p_question;
  const at = await one(sql, `SELECT mode, finished_at FROM attempts WHERE id = ? AND user_id = ?`, [attempt, user]);
  if (!at) return { ok: false, reason: "not_found" };
  if (!PRACTICE.includes(String(at.mode))) return { ok: false, reason: "mock" }; // sinov natijasi o'zgarmaydi
  const ans = await one(sql, `SELECT is_correct, ai_feedback FROM attempt_answers WHERE attempt_id = ? AND question_id = ?`, [attempt, q]);
  if (!ans) return { ok: false, reason: "no_answer" };
  if (bool(ans.is_correct)) return { ok: false, reason: "already_correct" };
  if (ans.ai_feedback != null) return { ok: false, reason: "already_checked" };
  const correct = bool(a.p_correct) || a.p_correct === "true";
  await sql.batch([
    assertStmt(`(SELECT ai_feedback IS NULL AND is_correct IS NOT 1 FROM attempt_answers WHERE attempt_id = ? AND question_id = ?)`, [attempt, q]),
    { sql: `UPDATE attempt_answers SET ai_feedback = ?, is_correct = CASE WHEN ? THEN 1 ELSE is_correct END, points = CASE WHEN ? THEN 1 ELSE points END
            WHERE attempt_id = ? AND question_id = ?`, params: [enc(a.p_feedback), correct ? 1 : 0, correct ? 1 : 0, attempt, q] },
    ...(correct ? [
      { sql: `DELETE FROM review_queue WHERE user_id = ? AND question_id = ? AND box = 1`, params: [user, q] },
      { sql: `UPDATE attempts SET ${SCORE_SET} WHERE id = ? AND finished_at IS NOT NULL`, params: [attempt] },
    ] : []),
    guardClear,
  ]);
  return { ok: true };
}

// ---------------- kvotalar ----------------

/** public.coin_quota → haqiqatda berilgan tanga (kunlik chegara; manfiy — qaytarish) */
async function coinQuota(sql: Sql, a: A) {
  const user = a.p_user as string, day = uzToday();
  const r = await sql.batch([
    { sql: `INSERT INTO coin_days (user_id, day, n) VALUES (?, ?, 0) ON CONFLICT DO NOTHING`, params: [user, day] },
    { sql: `SELECT n FROM coin_days WHERE user_id = ? AND day = ?`, params: [user, day] },
    // least/greatest NULL ni e'tiborsiz qoldiradi (Postgres) — coalesce bilan
    { sql: `UPDATE coin_days SET n = n + (CASE WHEN ?1 < 0 THEN max(?1, -n) ELSE max(0, min(coalesce(?1, ?2 - n), coalesce(?2 - n, ?1))) END)
            WHERE user_id = ?3 AND day = ?4 RETURNING n`, params: [a.p_n ?? null, a.p_max ?? null, user, day] },
  ]);
  return Number(r[2][0].n) - Number(r[1][0].n);
}

/** public.consume_ai_quota — kunlik AI chaqiruvlar */
async function consumeAiQuota(sql: Sql, a: A) {
  const user = a.p_user as string, day = uzToday();
  const r = await sql.batch([
    { sql: `INSERT INTO daily_usage (user_id, day) VALUES (?, ?) ON CONFLICT DO NOTHING`, params: [user, day] },
    { sql: `UPDATE daily_usage SET ai_calls = ai_calls + 1 WHERE user_id = ? AND day = ? AND (? IS NULL OR ai_calls < ?) RETURNING ai_calls`,
      params: [user, day, a.p_limit ?? null, a.p_limit ?? null] },
  ]);
  return r[1].length > 0;
}

/** public.rate_take — oyna (p_window_sec) ichida p_max tagacha */
async function rateTake(sql: Sql, a: A) {
  const w = Math.max(a.p_window_sec == null ? 1 : Number(a.p_window_sec), 1);
  const bucket = iso(Math.floor(Date.now() / 1000 / w) * w * 1000);
  const r = await sql.all(`INSERT INTO rate_buckets (key, bucket) VALUES (?, ?) ON CONFLICT (key, bucket) DO UPDATE SET n = rate_buckets.n + 1 RETURNING n`,
    [left(String(a.p_key), 120), bucket]);
  return a.p_max == null ? null : Number(r[0].n) <= Number(a.p_max);
}

/** public.support_quota_hit — kunlik qo'llab-quvvatlash kvotasi; true = yana mumkin */
async function supportQuotaHit(sql: Sql, a: A) {
  const limit = Number(a.p_limit ?? 0), key = String(a.p_key ?? "");
  if (limit <= 0 || key === "") return false;
  const day = uzToday();
  const r = await sql.all(`INSERT INTO support_quota (key, day, count) VALUES (?, ?, 1)
    ON CONFLICT (key, day) DO UPDATE SET count = support_quota.count + 1 WHERE support_quota.count < ? RETURNING count`, [left(key, 200), day, limit]);
  // eski kunlarni vaqti-vaqti bilan tozalash
  if (Math.random() < 0.02) await sql.run(`DELETE FROM support_quota WHERE day < ?`, [addDays(day, -7)]);
  return r.length > 0;
}

// ---------------- o'qish ----------------

const reviewDue = async (sql: Sql, uid: string | null) =>
  Number((await one(sql, `SELECT count(*) n FROM review_queue WHERE user_id = ? AND due_on <= ?`, [uid, uzToday()]))?.n ?? 0);

const topicProgress = async (sql: Sql, uid: string | null) =>
  (await sql.all(`SELECT q.topic_id, count(*) answered, count(CASE WHEN aa.is_correct = 1 THEN 1 END) correct
    FROM attempts a JOIN attempt_answers aa ON aa.attempt_id = a.id JOIN questions q ON q.id = aa.question_id
    WHERE a.user_id = ? GROUP BY q.topic_id`, [uid])).map((r) => ({ topic_id: num(r.topic_id), answered: Number(r.answered), correct: Number(r.correct) }));

/** public.my_skills — bo'limlar darajasi, eng zaifi birinchi */
async function mySkills(sql: Sql, uid: string | null) {
  return (await sql.all(`SELECT s.unit, coalesce(d.short_title, d.title, t.title, s.unit) title, s.level, s.answered, s.correct
    FROM topic_skill s
    LEFT JOIN documents d ON substr(s.unit, 1, 1) = 'd' AND d.number = CAST(nullif(substr(s.unit, 2), '') AS INTEGER)
    LEFT JOIN topics t ON substr(s.unit, 1, 1) = 't' AND t.id = CAST(nullif(substr(s.unit, 2), '') AS INTEGER)
    WHERE s.user_id = ? ORDER BY s.correct * 1.0 / max(s.answered, 1), s.answered DESC`, [uid]))
    .map((r) => ({ unit: r.unit, title: r.title, level: Number(r.level), answered: Number(r.answered), correct: Number(r.correct) }));
}

/** public.bot_sample_question — kanal/bot uchun qisqa savol (manba qavsda, ≤280 belgi) */
async function botSampleQuestion(sql: Sql) {
  const rows = await sql.all(`SELECT q.stem, q.payload, q.answer, q.explanation FROM questions q
    WHERE q.status = 'published' AND q.type = 'single' AND q.context IS NULL
      AND json_type(q.payload, '$.statements') IS NULL AND coalesce(q.difficulty, 2) <= 2 AND q.version > 1
      AND json_type(q.payload, '$.options') = 'array' AND json_array_length(q.payload, '$.options') = 4
      AND json_extract(q.answer, '$.index') IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM json_each(q.payload, '$.options') o WHERE length(o.value) > 100)`);
  const short = (s: string) => s.replaceAll("O‘zbekiston Respublikasining", "O‘zR").replaceAll("O‘zbekiston Respublikasi", "O‘zR");
  const out: Row[] = [];
  for (const r of rows) {
    const stem = String(r.stem);
    const m = /\(([^()]*)\)\s*$/.exec(stem);
    const cite = m ? m[1] : null;
    const bare = stem.replace(/\s*\(([^()]*)\)\s*$/, "").replace(/^ +| +$/g, "");
    const c = cite ?? "";
    const k = c.lastIndexOf("”");
    // qo'shtirnoqdagi rasmiy nom o'zgarmaydi, faqat undan keyingi "O‘zbekiston Respublikasi Qonunining" qisqaradi
    const citeShort = k >= 0 ? c.slice(0, k + 1) + short(c.slice(k + 1)) : short(c);
    const text = len(stem) <= 280 ? stem : cite != null && len(bare) + len(citeShort) + 3 <= 280 ? `${bare} (${citeShort})` : bare;
    if (len(bare) < 20 || len(bare) > 250 || len(text) > 280 || cite == null || text === bare) continue;
    const answer = JSON.parse(String(r.answer)) as Row;
    out.push({
      stem: text, options: (JSON.parse(String(r.payload)) as Row).options, correct: bigintText(answer.index),
      explanation: left((text === bare && cite != null ? `Manba: ${citeShort}. ` : "") + (r.explanation == null ? "" : String(r.explanation)), 200),
    });
  }
  return out.length ? out[Math.floor(Math.random() * out.length)] : null;
}

/** public.mark_seen — savol birinchi ko'rilgan vaqt (musobaqada vaqt chegarasi shundan) */
async function markSeen(sql: Sql, a: A) {
  const q = Number(a.p_question), path = `$."${q}"`;
  const at = await one(sql, `SELECT question_ids FROM attempts WHERE id = ? AND user_id = ?`, [a.p_attempt, a.p_user]);
  if (!at || !ids(at.question_ids).includes(q)) return null;
  const r = await sql.all(`UPDATE attempts SET q_seen = json_set(q_seen, ?, ${NOW}) WHERE id = ? AND json_type(q_seen, ?) IS NULL RETURNING json_extract(q_seen, ?) t`,
    [path, a.p_attempt, path, path]);
  if (r.length) return r[0].t;
  return (await one(sql, `SELECT json_extract(q_seen, ?) t FROM attempts WHERE id = ?`, [path, a.p_attempt]))?.t ?? null;
}

const asUser = (p: unknown) => (p == null ? raise("user") : String(p));

export const RPCS_QUIZ: Record<string, RpcFn> = {
  record_answer: (sql, a) => retry(() => recordAnswer(sql, a)),
  finish_attempt: (sql, a) => finishAttempt(sql, a),
  start_assignment: (sql, a) => retry(() => startAssignment(sql, a)),
  start_blitz: (sql, a) => retry(() => startBlitz(sql, a)),
  start_daily: (sql, a) => retry(() => startDaily(sql, a)),
  start_diagnostic: (sql, a) => retry(() => startDiagnostic(sql, a)),
  start_duel_attempt: (sql, a) => retry(() => startDuelAttempt(sql, a)),
  start_practice_once: (sql, a) => retry(() => startPracticeOnce(sql, a)),
  start_review: (sql, a) => startReview(sql, a),
  start_smart_once: (sql, a) => retry(() => startSmartOnce(sql, a)),
  create_mock: (sql, a) => retry(() => createMock(sql, a)),
  create_variant_mock: (sql, a) => retry(() => createVariantMock(sql, a)),
  finish_mock: (sql, a) => retry(() => finishMock(sql, a)),
  save_mock_answer: (sql, a) => saveMockAnswer(sql, a),
  expired_mocks: (sql, a) => expiredMocks(sql, a),
  record_leave: (sql, a) => recordLeave(sql, a),
  joker_take: (sql, a) => retry(() => jokerTake(sql, a)),
  answer_prep: (sql, a) => answerPrep(sql, a),
  award_badges: (sql, a) => awardBadges(sql, a),
  apply_ai_regrade: (sql, a) => retry(() => applyAiRegrade(sql, a)),
  coin_quota: (sql, a) => coinQuota(sql, a),
  consume_ai_quota: (sql, a) => consumeAiQuota(sql, a),
  duel_question_ids: async (sql, a) => col(await sql.all(`SELECT id FROM questions WHERE status = 'published' AND pool = 'practice' AND type = 'single'
    ORDER BY random() LIMIT max(1, min(coalesce(?, 20), 20))`, [a.p_n ?? null])),
  my_review_due: (sql, _a, ctx) => reviewDue(sql, ctx.uid),
  my_skills: (sql, _a, ctx) => mySkills(sql, ctx.uid),
  my_topic_progress: (sql, _a, ctx) => topicProgress(sql, ctx.uid),
  topic_question_counts: async (sql) => (await sql.all(`SELECT topic_id, count(*) total FROM questions WHERE status = 'published' AND pool = 'practice' GROUP BY topic_id`))
    .map((r) => ({ topic_id: num(r.topic_id), total: Number(r.total) })),
  bot_sample_question: (sql) => botSampleQuestion(sql),
  mark_seen: (sql, a) => markSeen(sql, a),
  rate_take: (sql, a) => rateTake(sql, a),
  support_quota_hit: (sql, a) => supportQuotaHit(sql, a),
  // doyse_as(p_user) + my_*: Postgres'da auth.uid() almashtiriladi, bu yerda to'g'ridan-to'g'ri
  doyse_review_due: (sql, a) => reviewDue(sql, asUser(a.p_user)),
  doyse_topic_progress: (sql, a) => topicProgress(sql, asUser(a.p_user)),
};
