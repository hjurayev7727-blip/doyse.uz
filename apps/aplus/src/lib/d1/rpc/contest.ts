// Musobaqa, liga va reyting RPC lari: Postgres (supabase/migrations) dagi plpgsql/sql ning D1 nusxasi.
// Vaqt: hamma ustunlar ISO 'Z' matn; Toshkent = UTC+5 (DST yo'q), hafta dushanbadan (date_trunc('week')).
// numeric round(...) — butun sonli kasr bilan (float yaxlitlash Postgres'dan farq qilmasligi uchun).
// «for update» / advisory lock o'rniga: o'qish → hisoblash → batch (boshida assertStmt, oxirida guardClear).
import type { RpcFn } from "../client";
import { assertStmt, guardClear, iso, NOW } from "../sql";
import type { Row, Sql, Stmt } from "../types";
import { addPremiumDaysStmt, bool, type Ctx, isUnique, num, one, PREMIUM_SQL, publicName, raise, UZ_TODAY } from "./shared";

const DAY = 86_400_000;
const TZ = 5 * 3600_000;
const isGuard = (e: unknown) => e instanceof Error && /d1_guard/.test(e.message);
/** round(num/den) yarimni yuqoriga (musbat sonlar) — Postgres numeric round */
const roundFrac = (n: number, d: number) => Math.floor((2 * n + d) / (2 * d));
const ms = (x: unknown) => new Date(String(x)).getTime();
const arr = (v: unknown): number[] | null => (v == null ? null : (JSON.parse(String(v)) as number[]));
/** array_length(a, 1): bo'sh massivda NULL */
const arrLen = (a: number[] | null) => (a && a.length ? a.length : null);

/** league_week(): Toshkent bo'yicha joriy haftaning dushanbasi 'YYYY-MM-DD' */
export function leagueWeek(now = Date.now()) {
  const l = new Date(now + TZ);
  return new Date(Date.UTC(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate() - ((l.getUTCDay() + 6) % 7))).toISOString().slice(0, 10);
}
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
/** (d::timestamp at time zone 'Asia/Tashkent') — Toshkent yarim tuni, UTC ISO */
const tashMidnight = (d: string) => iso(Date.parse(`${d}T00:00:00Z`) - TZ);

/** user_is_premium bir nechta foydalanuvchi uchun bitta so'rovda */
async function premiumSet(sql: Sql, ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const rows = await sql.all(`SELECT p.id, ${PREMIUM_SQL.replace(/\?/g, "p.id")} v FROM profiles p WHERE p.id IN (SELECT value FROM json_each(?))`, [JSON.stringify(ids)]);
  return new Set(rows.filter((r) => bool(r.v)).map((r) => String(r.id)));
}

// ---------------- musobaqa ----------------

/** contest_pick: tasodifiy savollar (5..50 ta) */
async function contestPick(sql: Sql, n: unknown, topic: unknown): Promise<number[]> {
  const lim = Math.max(5, n == null ? 50 : Math.min(Number(n), 50)); // greatest/least NULL ni e'tiborsiz qoldiradi
  const rows = await sql.all(
    `WITH RECURSIVE t(id) AS (SELECT id FROM topics WHERE id = ?1 UNION ALL SELECT c.id FROM topics c JOIN t ON c.parent_id = t.id)
     SELECT id FROM questions WHERE status = 'published' AND pool = 'practice' AND type IN ('single', 'fill_blank', 'case', 'matching')
       AND (?1 IS NULL OR topic_id IN (SELECT id FROM t)) ORDER BY random() LIMIT ?2`,
    [topic ?? null, lim],
  );
  return rows.map((r) => Number(r.id));
}

async function contestResults(sql: Sql, contest: unknown, limit: unknown, ctx: Ctx) {
  const lim = Math.min(Math.max(limit == null ? 1 : Number(limit), 1), 100);
  const rows = await sql.all(
    `SELECT e.rank, p.full_name, e.correct, c.question_ids, e.duration_sec, e.user_id, a.flagged
     FROM contest_entries e JOIN contests c ON c.id = e.contest_id AND c.finalized = 1
     JOIN profiles p ON p.id = e.user_id LEFT JOIN attempts a ON a.id = e.attempt_id
     WHERE e.contest_id = ? AND (e.rank <= ? OR e.user_id = ?)
     ORDER BY e.rank IS NULL, e.rank, e.duration_sec IS NULL, e.duration_sec`,
    [contest, lim, ctx.uid],
  );
  return rows.map((r) => ({
    rank: num(r.rank), name: publicName(r.full_name as string), correct: num(r.correct), total: arrLen(arr(r.question_ids)),
    duration_sec: num(r.duration_sec), is_me: ctx.uid == null ? null : r.user_id === ctx.uid, flagged: bool(r.flagged),
  }));
}

async function contestSummary(sql: Sql, contest: unknown) {
  const c = await one(sql, `SELECT id, title, question_ids FROM contests WHERE id = ?`, [contest]);
  if (!c) return null;
  const agg = await one(sql, `SELECT count(*) n, sum(correct) s FROM contest_entries WHERE contest_id = ? AND correct IS NOT NULL`, [c.id]);
  const n = Number(agg?.n ?? 0);
  const top = (await sql.all(
    `SELECT e.rank, e.correct, p.full_name, p.leaderboard_visible FROM contest_entries e JOIN profiles p ON p.id = e.user_id
     WHERE e.contest_id = ? AND e.rank BETWEEN 1 AND 10`, [c.id],
  )).map((r) => {
    let name = "Ishtirokchi";
    if (bool(r.leaderboard_visible)) {
      const parts = String(r.full_name ?? "").split(" "); // split_part: bitta bo'sh joy bo'yicha
      const ch = [...(parts[1] ?? "")][0];
      name = `${parts[0]} ${ch ? `${ch}.` : ""}`.replace(/^ +| +$/g, "");
    }
    return { rank: num(r.rank), name, correct: num(r.correct) };
  }).sort((a, b) => Number(a.rank) - Number(b.rank) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  return {
    title: c.title,
    questions: arr(c.question_ids)?.length ?? 0,
    participants: n,
    avg: n ? roundFrac(10 * Number(agg!.s), n) / 10 : null,
    top,
  };
}

async function startContest(sql: Sql, a: { p_user: string; p_contest: number; p_premium: unknown }): Promise<Row> {
  const c = await one(sql, `SELECT * FROM contests WHERE id = ?`, [a.p_contest]);
  if (!c) return { ok: false, reason: "not_found" };
  const now = Date.now();
  if (now < ms(c.starts_at)) return { ok: false, reason: "not_started" };
  if (now >= ms(c.ends_at)) return { ok: false, reason: "ended" };
  if (bool(c.is_premium) && a.p_premium === false) return { ok: false, reason: "premium" }; // NULL p_premium o'tkazadi (Postgres kabi)
  if (bool(c.require_telegram) && !(await one(sql, `SELECT 1 FROM profiles WHERE id = ? AND telegram_id IS NOT NULL`, [a.p_user]))) return { ok: false, reason: "telegram" };
  const existing = async () => (await one(sql, `SELECT attempt_id FROM contest_entries WHERE contest_id = ? AND user_id = ?`, [a.p_contest, a.p_user]))?.attempt_id;
  const ex = await existing();
  if (ex != null) return { ok: true, id: ex };
  let ids = arr(c.question_ids);
  if (c.shuffle_first != null) {
    const all = ids ?? [];
    const k = Math.min(Number(c.shuffle_first), all.length);
    const head = all.slice(0, k);
    for (let i = head.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [head[i], head[j]] = [head[j], head[i]]; }
    ids = [...head, ...all.slice(k)];
  }
  const deadline = c.duration_min == null ? c.ends_at : iso(Math.min(now + Number(c.duration_min) * 60_000, ms(c.ends_at)));
  const id = crypto.randomUUID();
  try {
    await sql.batch([
      { sql: `INSERT INTO attempts (id, user_id, mode, question_ids, deadline_at) VALUES (?, ?, 'contest', ?, ?)`, params: [id, a.p_user, ids == null ? null : JSON.stringify(ids), deadline] },
      { sql: `INSERT INTO contest_entries (contest_id, user_id, attempt_id) VALUES (?, ?, ?)`, params: [a.p_contest, a.p_user, id] },
    ]);
  } catch (e) {
    // Parallel so'rov ulgurdi (Postgres'da advisory lock) — o'shaning urinishi
    const again = isUnique(e) ? await existing() : null;
    if (again != null) return { ok: true, id: again };
    throw e;
  }
  return { ok: true, id };
}

/** (r ->> 'correct')::boolean */
function pgBoolText(v: unknown): 0 | 1 | null {
  if (v == null) return null;
  const s = String(v).trim().toLowerCase();
  if (["t", "tr", "tru", "true", "y", "ye", "yes", "on", "1"].includes(s)) return 1;
  if (["f", "fa", "fal", "fals", "false", "n", "no", "of", "off", "0"].includes(s)) return 0;
  return raise(`invalid input syntax for type boolean: "${String(v)}"`);
}

async function finishContestAttempt(sql: Sql, a: { p_attempt: string; p_results: unknown }): Promise<Row> {
  const at = await one(sql, `SELECT * FROM attempts WHERE id = ? AND mode = 'contest'`, [a.p_attempt]);
  if (!at) return { ok: false, reason: "not_found" };
  const e = await one(sql, `SELECT * FROM contest_entries WHERE attempt_id = ?`, [a.p_attempt]);
  if (e && (await one(sql, `SELECT 1 FROM contests WHERE id = ? AND ${NOW} < ends_at`, [e.contest_id]))) return { ok: false, reason: "not_ended" };
  if (e?.correct != null) return { ok: true, already: true };
  const res = (typeof a.p_results === "string" ? JSON.parse(a.p_results) : a.p_results) as Row[] | null;
  if (res != null && !Array.isArray(res)) raise("cannot extract elements from an object");
  const pairs = (res ?? []).map((r) => [r?.q == null ? null : Number(r.q), pgBoolText(r?.correct)]);
  // n_correct: yangilangandan keyingi holat (javoblar musobaqa tugagach o'zgarmaydi)
  const answers = await sql.all(`SELECT question_id, is_correct FROM attempt_answers WHERE attempt_id = ?`, [a.p_attempt]);
  const set = new Map(pairs.map(([q, c]) => [q, c]));
  const n = answers.filter((x) => (set.has(Number(x.question_id)) ? set.get(Number(x.question_id)) : x.is_correct) === 1).length;
  const len = arrLen(arr(at.question_ids));
  const dur = at.deadline_at == null ? null : Math.round((ms(at.deadline_at) - ms(at.started_at)) / 1000);
  const stmts: Stmt[] = [
    assertStmt(`NOT EXISTS (SELECT 1 FROM contest_entries WHERE attempt_id = ? AND correct IS NOT NULL)`, [a.p_attempt]),
    { sql: `UPDATE attempt_answers SET is_correct = r.c, points = CASE WHEN r.c = 1 THEN 1 ELSE 0 END
            FROM (SELECT json_extract(value, '$[0]') q, json_extract(value, '$[1]') c FROM json_each(?)) r
            WHERE attempt_answers.attempt_id = ? AND attempt_answers.question_id = r.q`, params: [JSON.stringify(pairs), a.p_attempt] },
    { sql: `UPDATE attempt_answers SET is_correct = 0, points = 0 WHERE attempt_id = ? AND is_correct IS NULL`, params: [a.p_attempt] },
    { sql: `UPDATE attempts SET finished_at = coalesce(finished_at, deadline_at), correct_count = ?, raw_score = ? WHERE id = ?`, params: [n, roundFrac(10000 * n, len ?? 1) / 100, a.p_attempt] },
    { sql: `UPDATE contest_entries SET correct = ?, score = ?, finished_at = coalesce(finished_at, ?), duration_sec = coalesce(duration_sec, ?) WHERE attempt_id = ?`, params: [n, n, at.deadline_at, dur, a.p_attempt] },
    guardClear,
  ];
  try {
    await sql.batch(stmts);
  } catch (err) {
    if (isGuard(err)) return { ok: true, already: true };
    throw err;
  }
  return { ok: true, already: false };
}

async function closeContestAttempt(sql: Sql, a: { p_user: string; p_attempt: string }): Promise<Row> {
  const at = await one(sql, `SELECT * FROM attempts WHERE id = ? AND user_id = ? AND mode = 'contest'`, [a.p_attempt, a.p_user]);
  if (!at) return { ok: false, reason: "not_found" };
  if (at.finished_at == null) {
    const now = Date.now();
    const fin = at.deadline_at == null ? now : Math.min(now, ms(at.deadline_at));
    try {
      await sql.batch([
        assertStmt(`(SELECT finished_at FROM attempts WHERE id = ?) IS NULL`, [a.p_attempt]),
        { sql: `UPDATE attempts SET finished_at = ? WHERE id = ?`, params: [iso(fin), a.p_attempt] },
        { sql: `UPDATE contest_entries SET finished_at = ?, duration_sec = ? WHERE attempt_id = ?`, params: [iso(fin), Math.round((fin - ms(at.started_at)) / 1000), a.p_attempt] },
        guardClear,
      ]);
    } catch (e) {
      if (!isGuard(e)) throw e; // boshqa so'rov yopib ulgurdi
    }
  }
  return { ok: true };
}

async function finalizeContest(sql: Sql, contest: unknown): Promise<Row> {
  for (let i = 0; ; i++) {
    const c = await one(sql, `SELECT finalized, ends_at FROM contests WHERE id = ?`, [contest]);
    if (!c || Date.now() < ms(c.ends_at)) return { ok: false, reason: "not_ended" };
    if (bool(c.finalized)) return { ok: true, already: true };
    if (await one(sql, `SELECT 1 FROM contest_entries WHERE contest_id = ? AND correct IS NULL`, [contest])) return { ok: false, reason: "ungraded" };
    try {
      await sql.batch([
        assertStmt(`(SELECT finalized FROM contests WHERE id = ?) = 0 AND NOT EXISTS (SELECT 1 FROM contest_entries WHERE contest_id = ? AND correct IS NULL)`, [contest, contest]),
        { sql: `UPDATE contest_entries SET rank = r.rnk FROM (
                  SELECT user_id, rank() OVER (ORDER BY coalesce(correct, 0) DESC, coalesce(duration_sec, 2147483647)) rnk FROM contest_entries WHERE contest_id = ?
                ) r WHERE contest_entries.contest_id = ? AND contest_entries.user_id = r.user_id`, params: [contest, contest] },
        { sql: `UPDATE contests SET finalized = 1 WHERE id = ?`, params: [contest] },
        guardClear,
      ]);
      return { ok: true, already: false };
    } catch (e) {
      if (!isGuard(e) || i >= 2) throw e; // holat o'zgardi — qayta o'qiymiz
    }
  }
}

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

async function ensureWeeklyContest(sql: Sql, chat: unknown): Promise<number | null> {
  const now = Date.now();
  const l = new Date(now + TZ);
  let sunday = addDays(l.toISOString().slice(0, 10), (7 - (l.getUTCDay() || 7)) % 7);
  const at = (d: string, hm: string) => Date.parse(`${d}T${hm}:00Z`) - TZ;
  let starts = at(sunday, "20:00");
  if (starts <= now) {
    sunday = addDays(sunday, 7);
    starts = at(sunday, "20:00");
  }
  const win = [iso(starts - 36 * 3600_000), iso(starts + 36 * 3600_000)];
  const free = `NOT EXISTS (SELECT 1 FROM contests WHERE starts_at BETWEEN ? AND ?)`;
  if (!(await one(sql, `SELECT 1 WHERE ${free}`, win))) return null;
  const ids = await contestPick(sql, 45, null);
  if (ids.length < 5) return null;
  const title = `Yakshanba chempionati — ${Number(sunday.slice(8, 10))}-${MONTHS[Number(sunday.slice(5, 7)) - 1]}`;
  const text = `🏁 <b>Bugun 20:00 — Yakshanba chempionati!</b>\n\n📝 ${ids.length} ta savol · 90 daqiqa · ishtirok bepul\n`
    + `🎁 G‘olibga — <b>1 oylik Premium</b>\n🏆 Natijalar va top-10 ertaga shu kanalda\n\n`
    + `Hamma bir xil savollarni ishlaydi, javoblar musobaqa tugagach ochiladi.`;
  const buttons = [[{ text: "🏁 Qatnashish", url: "https://t.me/aplushuquq_bot?start=musobaqa" }]];
  try {
    const out = await sql.batch([
      assertStmt(free, win),
      { sql: `INSERT INTO contests (title, question_ids, starts_at, ends_at, is_premium, kind) VALUES (?, ?, ?, ?, 0, 'weekly') RETURNING id`,
        params: [title, JSON.stringify(ids), iso(starts), iso(starts + 90 * 60_000)] },
      { sql: `INSERT INTO channel_posts (chat, send_at, text, buttons) VALUES (?, ?, ?, ?)`, params: [chat, iso(at(sunday, "12:00")), text, JSON.stringify(buttons)] },
      guardClear,
    ]);
    return Number(out[1][0].id);
  } catch (e) {
    if (isGuard(e)) return null; // parallel chaqiruv yaratib ulgurdi
    throw e;
  }
}

async function awardWeeklyPrize(sql: Sql, contest: unknown): Promise<string[]> {
  const cond = `EXISTS (SELECT 1 FROM contests WHERE id = ? AND kind = 'weekly' AND finalized = 1 AND prize_awarded_at IS NULL)`;
  if (!(await one(sql, `SELECT 1 WHERE ${cond}`, [contest]))) return [];
  const winners = (await sql.all(
    `SELECT e.user_id FROM contest_entries e LEFT JOIN attempts a ON a.id = e.attempt_id WHERE e.contest_id = ? AND e.rank = 1 AND NOT coalesce(a.flagged, 0)`,
    [contest],
  )).map((r) => String(r.user_id));
  const prize = winners.map((w) => addPremiumDaysStmt(w, 30, "prize"));
  try {
    await sql.batch([
      assertStmt(cond, [contest]),
      { sql: `UPDATE contests SET prize_awarded_at = ${NOW} WHERE id = ?`, params: [contest] },
      ...prize,
      guardClear,
    ]);
  } catch (e) {
    if (isGuard(e)) return []; // boshqasi berib ulgurdi — ikki marta emas
    throw e;
  }
  return winners;
}

async function awardFlaggedPrize(sql: Sql, a: { p_admin: string; p_contest: number; p_user: string }): Promise<Row> {
  if (!(await one(sql, `SELECT 1 FROM profiles WHERE id = ? AND role = 'admin'`, [a.p_admin]))) return { ok: false, reason: "forbidden" };
  if (!(await one(sql, `SELECT 1 FROM contest_entries e JOIN contests c ON c.id = e.contest_id AND c.kind = 'weekly'
      JOIN attempts at ON at.id = e.attempt_id AND at.flagged = 1 WHERE e.contest_id = ? AND e.user_id = ? AND e.rank = 1`, [a.p_contest, a.p_user]))) {
    return { ok: false, reason: "not_winner" };
  }
  const cond = `EXISTS (SELECT 1 FROM contest_entries WHERE contest_id = ? AND user_id = ? AND prize_manual_at IS NULL)`;
  if (!(await one(sql, `SELECT 1 WHERE ${cond}`, [a.p_contest, a.p_user]))) return { ok: false, reason: "done" };
  const p = addPremiumDaysStmt(a.p_user, 30, "prize");
  try {
    await sql.batch([
      assertStmt(cond, [a.p_contest, a.p_user]),
      { sql: `UPDATE contest_entries SET prize_manual_at = ${NOW} WHERE contest_id = ? AND user_id = ?`, params: [a.p_contest, a.p_user] },
      p,
      guardClear,
    ]);
  } catch (e) {
    if (isGuard(e)) return { ok: false, reason: "done" };
    throw e;
  }
  return { ok: true };
}

// ---------------- reyting ----------------

type Scored = { id: string; full_name: unknown; region: unknown; answered: number; accuracy: number; score: number; rnk: number };

/** leaderboard / leaderboard_ranks ning umumiy qismi: ball (0.7·aniqlik + 0.3·hajm) va rank() */
async function scored(sql: Sql, period: unknown, region: unknown): Promise<Scored[]> {
  const week = period === "week";
  const T = week ? 150 : 1500;
  const rows = await sql.all(
    `SELECT p.id, p.full_name, p.region, s.answered, s.correct FROM (
       SELECT a.user_id, count(*) answered, sum(aa.is_correct) correct FROM attempt_answers aa JOIN attempts a ON a.id = aa.attempt_id
       WHERE aa.is_correct IS NOT NULL AND aa.answered_at >= ? GROUP BY a.user_id
     ) s JOIN profiles p ON p.id = s.user_id
     WHERE s.answered >= ? AND p.leaderboard_visible = 1 AND (?3 IS NULL OR p.region = ?3)`,
    [week ? tashMidnight(leagueWeek()) : "", week ? 20 : 100, region ?? null],
  );
  const list = rows.map((r) => {
    const n = Number(r.answered);
    const c = Number(r.correct);
    return {
      id: String(r.id), full_name: r.full_name, region: r.region, answered: n,
      accuracy: roundFrac(1000 * c, n) / 10,
      score: roundFrac(700 * c * T + 300 * n * Math.min(n, T), n * T) / 10,
      rnk: 0,
    };
  }).sort((a, b) => b.score - a.score || b.answered - a.answered);
  list.forEach((x, i) => { x.rnk = i && x.score === list[i - 1].score && x.answered === list[i - 1].answered ? list[i - 1].rnk : i + 1; });
  return list;
}

async function leaderboard(sql: Sql, period: unknown, region: unknown, limit: unknown, ctx: Ctx) {
  const lim = Math.min(Math.max(limit == null ? 1 : Number(limit), 1), 100);
  const out = (await scored(sql, period, region)).filter((x) => x.rnk <= lim || x.id === ctx.uid);
  const prm = await premiumSet(sql, out.map((x) => x.id));
  return out.map((x) => ({
    rank: x.rnk, name: publicName(x.full_name as string), region: x.region ?? null, answered: x.answered, accuracy: x.accuracy, score: x.score,
    is_me: ctx.uid == null ? null : x.id === ctx.uid, is_premium: prm.has(x.id),
  }));
}

// ---------------- liga ----------------

/** league_scores: guruh a'zolarining shu haftadagi to'g'ri javoblari, row_number */
async function leagueScores(sql: Sql, group: unknown, week: string) {
  return (await sql.all(
    `SELECT user_id, score, row_number() OVER (ORDER BY score DESC, joined_at) rnk FROM (
       SELECT m.user_id, m.joined_at, (SELECT count(*) FROM attempt_answers aa JOIN attempts a ON a.id = aa.attempt_id
         WHERE a.user_id = m.user_id AND aa.is_correct = 1 AND aa.answered_at >= ? AND aa.answered_at < ?) score
       FROM league_members m WHERE m.group_id = ?)`,
    [tashMidnight(week), tashMidnight(addDays(week, 7)), group],
  )).map((r) => ({ user_id: String(r.user_id), score: Number(r.score), rnk: Number(r.rnk) }));
}

async function leagueRollover(sql: Sql, week: unknown): Promise<number> {
  const cur = leagueWeek();
  const w = week == null ? addDays(cur, -7) : String(week).slice(0, 10);
  if (w >= cur) return 0; // joriy haftani yakunlab bo'lmaydi
  const done = `NOT EXISTS (SELECT 1 FROM league_rollovers WHERE week_start = ?)`;
  if (!(await one(sql, `SELECT 1 WHERE ${done}`, [w]))) return 0;
  const stmts: Stmt[] = [assertStmt(done, [w]), { sql: `INSERT INTO league_rollovers (week_start) VALUES (?)`, params: [w] }];
  let moved = 0;
  for (const g of await sql.all(`SELECT id, tier, size FROM league_groups WHERE week_start = ?`, [w])) {
    const n = Number(g.size);
    const tier = Number(g.tier);
    for (const r of await leagueScores(sql, g.id, w)) {
      const mv = r.rnk <= 3 && r.score > 0 && tier < 3 ? 1 : n >= 4 && r.rnk > n - 3 && r.rnk > 3 && tier > 0 ? -1 : 0;
      stmts.push({ sql: `UPDATE league_members SET final_rank = ?, final_score = ?, moved = ? WHERE week_start = ? AND user_id = ?`, params: [r.rnk, r.score, mv, w, r.user_id] });
      if (mv !== 0) {
        stmts.push({ sql: `INSERT INTO league_players (user_id, tier, updated_at) VALUES (?, ?, ${NOW})
                           ON CONFLICT (user_id) DO UPDATE SET tier = excluded.tier, updated_at = ${NOW}`, params: [r.user_id, tier + mv] });
        moved++;
      }
    }
  }
  try {
    await sql.batch([...stmts, guardClear]);
  } catch (e) {
    if (isGuard(e)) return 0; // boshqa chaqiruv yakunlab ulgurdi
    throw e;
  }
  return moved;
}

async function myLeague(sql: Sql, ctx: Ctx): Promise<Row> {
  const me = ctx.uid;
  if (me == null) return { joined: false };
  const w = leagueWeek();
  await leagueRollover(sql, addDays(w, -7));
  const t = Number((await one(sql, `SELECT tier FROM league_players WHERE user_id = ?`, [me]))?.tier ?? 0);
  const lr = await one(sql, `SELECT final_rank, moved, tier FROM league_members WHERE user_id = ? AND week_start = ?`, [me, addDays(w, -7)]);
  const last = lr ? { rank: num(lr.final_rank), moved: num(lr.moved), tier: num(lr.tier) } : null;
  const gidOf = async () => (await one(sql, `SELECT group_id FROM league_members WHERE week_start = ? AND user_id = ?`, [w, me]))?.group_id;
  let gid = await gidOf();
  if (gid == null) {
    if (!(await one(sql, `SELECT 1 FROM attempt_answers aa JOIN attempts a ON a.id = aa.attempt_id WHERE a.user_id = ? AND aa.answered_at >= ? LIMIT 1`, [me, tashMidnight(w)]))) {
      return { joined: false, tier: t, week_start: w, last };
    }
    const open = `SELECT id FROM league_groups WHERE week_start = ?1 AND tier = ?2 AND size < 10 ORDER BY id LIMIT 1`;
    try {
      // Ochiq guruh yo'q bo'lsa yangisi; a'zo qo'shiladi va o'sha guruh hajmi +1 — bitta tranzaksiyada (advisory lock o'rniga)
      await sql.batch([
        assertStmt(`NOT EXISTS (SELECT 1 FROM league_members WHERE week_start = ? AND user_id = ?)`, [w, me]),
        { sql: `INSERT INTO league_groups (week_start, tier) SELECT ?1, ?2 WHERE NOT EXISTS (${open})`, params: [w, t] },
        { sql: `INSERT INTO league_members (week_start, user_id, group_id, tier) VALUES (?1, ?3, (${open}), ?2)`, params: [w, t, me] },
        { sql: `UPDATE league_groups SET size = size + 1 WHERE id = (SELECT group_id FROM league_members WHERE week_start = ? AND user_id = ?)`, params: [w, me] },
        guardClear,
      ]);
    } catch (e) {
      if (!isGuard(e)) throw e; // parallel so'rov qo'shib ulgurdi
    }
    gid = await gidOf();
  }
  const scores = await leagueScores(sql, gid, w);
  const profs = new Map((await sql.all(`SELECT id, full_name, leaderboard_visible FROM profiles WHERE id IN (SELECT value FROM json_each(?))`, [JSON.stringify(scores.map((s) => s.user_id))])).map((p) => [String(p.id), p]));
  const prm = await premiumSet(sql, [...profs.keys()]);
  const rows = scores.filter((s) => profs.has(s.user_id)).sort((a, b) => a.rnk - b.rnk).map((s) => {
    const p = profs.get(s.user_id)!;
    return { rank: s.rnk, name: s.user_id === me ? "Siz" : bool(p.leaderboard_visible) ? publicName(p.full_name as string) : "Talaba", score: s.score, is_me: s.user_id === me, prm: prm.has(s.user_id) };
  });
  return {
    joined: true, tier: num((await one(sql, `SELECT tier FROM league_groups WHERE id = ?`, [gid]))?.tier), week_start: w,
    rows, my_rank: rows.find((r) => r.is_me)?.rank ?? null, last,
  };
}

// ---------------- boshqalar ----------------

const contestsToAnnounce = async (sql: Sql) => (await sql.all(
  `SELECT id, title FROM contests WHERE ends_at < ? AND ends_at > ? AND results_posted_at IS NULL ORDER BY ends_at`,
  [iso(), iso(Date.now() - 3 * DAY)],
)).map((r) => ({ id: num(r.id), title: r.title }));

const contestsToBroadcast = async (sql: Sql) => (await sql.all(
  `SELECT id, title, starts_at, question_ids, is_premium, kind FROM contests
   WHERE announced_at IS NULL AND starts_at > ${NOW} AND date(starts_at, '+5 hours') = ${UZ_TODAY} ORDER BY id`,
)).map((r) => ({ id: num(r.id), title: r.title, starts_at: r.starts_at, questions: arr(r.question_ids)?.length ?? 0, is_premium: bool(r.is_premium), kind: r.kind }));

const weeklyCandidates = async (sql: Sql, week: unknown, limit: unknown) => (await sql.all(
  `SELECT p.id user_id, p.telegram_id, p.full_name FROM profiles p
   WHERE p.telegram_id IS NOT NULL AND p.bot_enabled = 1 AND p.blocked_at IS NULL
     AND NOT EXISTS (SELECT 1 FROM weekly_reports w WHERE w.user_id = p.id AND w.week_start = ?1)
     AND p.id IN (SELECT a.user_id FROM attempt_answers aa JOIN attempts a ON a.id = aa.attempt_id WHERE aa.answered_at >= ?2 GROUP BY a.user_id HAVING count(*) >= 20)
   LIMIT ?3`,
  [String(week).slice(0, 10), tashMidnight(String(week).slice(0, 10)), Math.max(1, limit == null ? 50 : Math.min(Number(limit), 50))],
)).map((r) => ({ user_id: r.user_id, telegram_id: num(r.telegram_id), full_name: r.full_name }));

const quizRanking = async (sql: Sql, quiz: unknown) => (await sql.all(
  `SELECT a.tg_user_id, coalesce(nullif(max(a.name), ''), '@' || max(a.username), '—') name, sum(a.is_correct) ok, count(*) n
   FROM group_quiz_answers a JOIN group_quiz_polls p ON p.poll_id = a.poll_id WHERE p.quiz_id = ? GROUP BY a.tg_user_id ORDER BY 3 DESC, 4 DESC`,
  [quiz],
)).map((r) => ({ tg_user_id: num(r.tg_user_id), name: r.name, ok: Number(r.ok), n: Number(r.n) }));

const asUser = (p: unknown): Ctx => ({ uid: p == null ? raise("user") : String(p) });

export const RPCS_CONTEST: Record<string, RpcFn> = {
  contest_participants: async (sql, a) => Number((await one(sql, `SELECT count(*) n FROM contest_entries WHERE contest_id = ?`, [a.p_contest]))?.n ?? 0),
  contest_pick: (sql, a) => contestPick(sql, a.p_n, a.p_topic),
  contest_results: (sql, a, ctx) => contestResults(sql, a.p_contest, a.p_limit === undefined ? 100 : a.p_limit, ctx),
  contest_summary: (sql, a) => contestSummary(sql, a.p_contest),
  contests_to_announce: (sql) => contestsToAnnounce(sql),
  contests_to_broadcast: (sql) => contestsToBroadcast(sql),
  start_contest: (sql, a) => startContest(sql, a as Parameters<typeof startContest>[1]),
  finish_contest_attempt: (sql, a) => finishContestAttempt(sql, a as Parameters<typeof finishContestAttempt>[1]),
  close_contest_attempt: (sql, a) => closeContestAttempt(sql, a as Parameters<typeof closeContestAttempt>[1]),
  finalize_contest: (sql, a) => finalizeContest(sql, a.p_contest),
  ensure_weekly_contest: (sql, a) => ensureWeeklyContest(sql, a.p_chat),
  award_weekly_prize: (sql, a) => awardWeeklyPrize(sql, a.p_contest),
  award_flagged_prize: (sql, a) => awardFlaggedPrize(sql, a as Parameters<typeof awardFlaggedPrize>[1]),
  weekly_candidates: (sql, a) => weeklyCandidates(sql, a.p_week, a.p_limit === undefined ? 6 : a.p_limit),
  leaderboard: (sql, a, ctx) => leaderboard(sql, a.p_period, a.p_region ?? null, a.p_limit === undefined ? 50 : a.p_limit, ctx),
  leaderboard_ranks: async (sql, a) => (await scored(sql, a.p_period, null)).map((x) => ({ user_id: x.id, rank: x.rnk, score: x.score })),
  league_rollover: (sql, a) => leagueRollover(sql, a.p_week ?? null),
  my_league: (sql, _a, ctx) => myLeague(sql, ctx),
  quiz_ranking: (sql, a) => quizRanking(sql, a.p_quiz),
  doyse_leaderboard: async (sql, a) => leaderboard(sql, a.p_period, null, 50, asUser(a.p_user)),
  doyse_league: async (sql, a) => myLeague(sql, asUser(a.p_user)),
  reset_stale_streaks: async (sql) => (await sql.run(
    `UPDATE profiles SET streak_days = 0 WHERE streak_days > 0 AND (last_active_on IS NULL OR last_active_on < date(${UZ_TODAY}, '-1 day'))`,
  )).changes,
};
