// Guruh/kurs, bot, xabarnoma, admin va ops RPC lari: Postgres (supabase/migrations) dagi sql/plpgsql ning D1 nusxasi.
// Ustun nomlari, tartib va tekshiruvlar (can_manage_group, admin roli) bir xil. «for update» / bir marta olish (claim_*) —
// shartli UPDATE … WHERE … RETURNING yoki batch (D1 batch bitta tranzaksiya, oraga boshqa so'rov kirmaydi).
import type { RpcFn } from "../client";
import { assertStmt, guardClear, iso, NOW } from "../sql";
import type { Row, Sql } from "../types";
import { addPremiumDaysStmt, bool, canManageGroup, type Ctx, num, one, PREMIUM_SQL, raise, UZ_TODAY, uzToday } from "./shared";

type A = Record<string, unknown>;
const TS = (mod: string) => `strftime('%Y-%m-%dT%H:%M:%fZ','now','${mod}')`;
/** i.day + gc.shift_days (date + int) */
const DAY = `date(i.day, printf('%+d days', gc.shift_days))`;
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);
const json = (v: unknown) => (typeof v === "string" ? JSON.parse(v) : v ?? null);
/** Postgres left(s, n) — belgilar (code point) bo'yicha */
const left = (s: string | null | undefined, n: number) => (s == null ? null : [...s].slice(0, n).join(""));
/** Kirgan timestamptz (ISO/Date) → saqlanadigan ISO 'Z' shakl */
const ts = (v: unknown) => iso(new Date(v as string));
/** setof qatorlarda boolean ustunlar 0/1 → true/false */
const bools = (rows: Row[], ...cols: string[]) => rows.map((r) => { for (const c of cols) if (r[c] != null) r[c] = bool(r[c]); return r; });
const isAdmin = async (sql: Sql, id: unknown) => !!(await one(sql, `SELECT 1 FROM profiles WHERE id = ? AND role = 'admin'`, [id]));
const forbidden = () => raise("forbidden");
const randHex = (n: number) => crypto.randomUUID().replace(/-/g, "").slice(0, n);

// ---------------- guruhga qo'shilish ----------------

async function joinGroup(sql: Sql, a: A) {
  const g = await one(sql, `SELECT id, name, teacher_id FROM groups WHERE free_code = ?`, [a.p_code]);
  if (!g) return { ok: false, reason: "not_found" };
  if (g.teacher_id === a.p_user) return { ok: false, reason: "own" };
  await sql.run(`INSERT INTO group_members (group_id, user_id) VALUES (?, ?) ON CONFLICT DO NOTHING`, [g.id, a.p_user]);
  return { ok: true, group_id: num(g.id), name: g.name };
}

const groupByInvite = async (sql: Sql, a: A) => bools(await sql.all(`
  SELECT g.id, g.name, p.full_name teacher_name, (SELECT count(*) FROM group_members m WHERE m.group_id = g.id) members,
         g.grants_premium, g.free_code = ? is_free
  FROM groups g JOIN profiles p ON p.id = g.teacher_id
  WHERE g.invite_code = ? OR g.free_code = ? ORDER BY g.id`, [a.p_code, a.p_code, a.p_code]), "grants_premium", "is_free");

const openGroups = (sql: Sql) => sql.all(`
  SELECT g.id, g.name, p.full_name teacher_name, (SELECT count(*) FROM group_members m WHERE m.group_id = g.id) members
  FROM groups g JOIN profiles p ON p.id = g.teacher_id
  WHERE g.accepts_requests = 1 AND g.archived_at IS NULL
    AND (g.seats IS NULL OR (SELECT count(*) FROM group_members m WHERE m.group_id = g.id) < g.seats)
  ORDER BY g.id`);

/** regenerate_free_code (12) / regenerate_invite (10): uuid hex boshidan */
const regenerate = (col: "free_code" | "invite_code", n: number) => async (sql: Sql, a: A, ctx: Ctx) => {
  const code = randHex(n);
  if (!(await canManageGroup(sql, ctx, Number(a.p_group)))) forbidden();
  await sql.run(`UPDATE groups SET ${col} = ? WHERE id = ?`, [code, a.p_group]);
  return code;
};

// ---------------- kurs kuni / natijalar ----------------

const groupDayHardQuestions = (sql: Sql, a: A) => sql.all(`
  SELECT aa.question_id, sum(aa.is_correct = 0) wrong, count(*) answered
  FROM assignments s
  JOIN course_items i ON i.id = s.course_item_id
  JOIN group_courses gc ON gc.group_id = s.group_id
  JOIN attempts a ON a.assignment_id = s.id
  JOIN group_members m ON m.group_id = s.group_id AND m.user_id = a.user_id
  JOIN attempt_answers aa ON aa.attempt_id = a.id
  WHERE s.group_id = ? AND ${DAY} = ?
  GROUP BY aa.question_id HAVING sum(aa.is_correct = 0) > 0
  ORDER BY 2 DESC, 3 DESC LIMIT ?`, [a.p_group, a.p_day, a.p_limit === undefined ? 5 : a.p_limit ?? -1]);

/** left join lateral (… order by started_at limit 1) — foydalanuvchining shu topshiriqdagi birinchi urinishi */
const FIRST_ATTEMPT = (user: string, assignment: string) =>
  `LEFT JOIN attempts a ON a.id = (SELECT x.id FROM attempts x WHERE x.user_id = ${user} AND x.assignment_id = ${assignment} ORDER BY x.started_at LIMIT 1)`;

const groupDayStatus = (sql: Sql, a: A) => sql.all(`
  SELECT m.user_id, p.full_name, p.telegram_id, count(s.id) total, count(a.finished_at) done,
         coalesce(sum((SELECT count(*) FROM attempt_answers aa WHERE aa.attempt_id = a.id)), 0) answered
  FROM group_members m
  JOIN profiles p ON p.id = m.user_id
  LEFT JOIN (SELECT s.id, s.group_id, ${DAY} d FROM assignments s JOIN course_items i ON i.id = s.course_item_id
             JOIN group_courses gc ON gc.group_id = s.group_id) s ON s.group_id = m.group_id AND s.d = ?
  ${FIRST_ATTEMPT("m.user_id", "s.id")}
  WHERE m.group_id = ?
  GROUP BY m.user_id, p.full_name, p.telegram_id`, [a.p_day, a.p_group]);

const groupDayTasks = (sql: Sql, a: A) => sql.all(`
  SELECT m.user_id, p.full_name, p.telegram_id, s.kind,
         coalesce(json_array_length(a.question_ids), 0) total,
         coalesce((SELECT count(*) FROM attempt_answers aa WHERE aa.attempt_id = a.id), 0) answered,
         coalesce((SELECT count(*) FROM attempt_answers aa WHERE aa.attempt_id = a.id AND aa.is_correct = 1), 0) correct,
         a.finished_at, s.due_at
  FROM group_members m
  JOIN profiles p ON p.id = m.user_id
  JOIN assignments s ON s.group_id = m.group_id AND s.course_item_id IS NOT NULL
  JOIN course_items i ON i.id = s.course_item_id
  JOIN group_courses gc ON gc.group_id = s.group_id
  ${FIRST_ATTEMPT("m.user_id", "s.id")}
  WHERE m.group_id = ? AND ${DAY} = ?`, [a.p_group, a.p_day]);

async function groupWeakTopics(sql: Sql, a: A, ctx: Ctx) {
  if (!(await canManageGroup(sql, ctx, Number(a.p_group)))) forbidden();
  return sql.all(`
    SELECT d.number document_number, d.short_title title, count(*) answered, sum(aa.is_correct) correct, count(DISTINCT a.user_id) students
    FROM group_members m
    JOIN attempts a ON a.user_id = m.user_id
    JOIN attempt_answers aa ON aa.attempt_id = a.id AND aa.is_correct IS NOT NULL
    JOIN questions q ON q.id = aa.question_id
    JOIN documents d ON d.id = q.document_id
    WHERE m.group_id = ? AND aa.answered_at > ${TS("-30 days")}
    GROUP BY d.number, d.short_title
    HAVING count(*) >= 10
    ORDER BY CAST(sum(aa.is_correct) AS REAL) / count(*), count(*) DESC`, [a.p_group]);
}

/** late_factor ×10 (1 / 0.8 / 0.5) — butun sonda yig'ib, oxirida /10: numeric kabi aniq (0.8·3 = 2.4, suzuvchi xatosiz) */
const LATE10 = `CASE WHEN s.due_at IS NULL OR coalesce(a.finished_at, ${NOW}) <= s.due_at THEN 10
  WHEN coalesce(a.finished_at, ${NOW}) <= strftime('%Y-%m-%dT%H:%M:%fZ', s.due_at, '+24 hours') THEN 8 ELSE 5 END`;

async function groupWeekPoints(sql: Sql, a: A) {
  const to = addDays(String(a.p_from), 6);
  const rows = await sql.all(`
    WITH mem AS (SELECT m.user_id, p.full_name, p.telegram_id FROM group_members m JOIN profiles p ON p.id = m.user_id WHERE m.group_id = ?),
    course AS (
      SELECT a.user_id, sum((SELECT count(*) FROM attempt_answers aa WHERE aa.attempt_id = a.id AND aa.is_correct = 1) * ${LATE10}) pts10
      FROM assignments s
      JOIN course_items i ON i.id = s.course_item_id
      JOIN group_courses gc ON gc.group_id = s.group_id
      JOIN attempts a ON a.assignment_id = s.id
      WHERE s.group_id = ? AND ${DAY} BETWEEN ? AND ?
      GROUP BY a.user_id),
    quiz AS (
      SELECT ans.tg_user_id, sum(ans.is_correct) pts
      FROM group_quizzes q
      JOIN groups g ON g.tg_chat_id = q.chat_id AND g.id = ?
      JOIN group_quiz_polls pl ON pl.quiz_id = q.id
      JOIN group_quiz_answers ans ON ans.poll_id = pl.poll_id
      WHERE date(q.started_at, '+5 hours') BETWEEN ? AND ?
      GROUP BY ans.tg_user_id)
    SELECT mem.user_id, mem.full_name, coalesce(c.pts10, 0) c10, coalesce(qz.pts, 0) quiz_pts
    FROM mem LEFT JOIN course c ON c.user_id = mem.user_id LEFT JOIN quiz qz ON qz.tg_user_id = mem.telegram_id`,
  [a.p_group, a.p_group, a.p_from, to, a.p_group, a.p_from, to]);
  return rows.map((r) => ({ user_id: r.user_id, full_name: r.full_name, course_pts: Number(r.c10) / 10, quiz_pts: Number(r.quiz_pts), total: (Number(r.c10) + 10 * Number(r.quiz_pts)) / 10 }));
}

async function assignmentProgress(sql: Sql, a: A, ctx: Ctx) {
  const gid = (await one(sql, `SELECT group_id FROM assignments WHERE id = ?`, [a.p_assignment]))?.group_id;
  if (gid == null || !(await canManageGroup(sql, ctx, Number(gid)))) forbidden();
  return sql.all(`
    SELECT p.id user_id, p.full_name,
      CASE WHEN a.id IS NULL THEN 'new' WHEN a.finished_at IS NULL THEN 'started' ELSE 'done' END status,
      a.correct_count correct, coalesce(json_array_length(a.question_ids), 0) total, a.raw_score score, a.finished_at
    FROM group_members m
    JOIN profiles p ON p.id = m.user_id
    ${FIRST_ATTEMPT("m.user_id", "?")}
    WHERE m.group_id = ?
    ORDER BY (a.finished_at IS NULL), a.raw_score IS NULL, a.raw_score DESC, p.full_name`, [a.p_assignment, gid]);
}

const myAssignments = async (sql: Sql, _a: A, ctx: Ctx) => bools(await sql.all(`
  SELECT s.id, s.title, g.name group_name, t.title topic_title, s.question_count, s.due_at, a.id attempt_id,
         a.finished_at IS NOT NULL finished, a.raw_score score
  FROM assignments s
  JOIN groups g ON g.id = s.group_id
  JOIN group_members m ON m.group_id = g.id AND m.user_id = ?
  LEFT JOIN topics t ON t.id = s.topic_id
  ${FIRST_ATTEMPT("?", "s.id")}
  WHERE s.created_at > ${TS("-60 days")}
  ORDER BY (a.finished_at IS NOT NULL), s.due_at IS NULL, s.due_at, s.created_at DESC`, [ctx.uid, ctx.uid]), "finished");

async function coursePending(sql: Sql) {
  const rows = await sql.all(`
    SELECT m.user_id, s.title FROM assignments s JOIN group_members m ON m.group_id = s.group_id
    WHERE s.course_item_id IS NOT NULL AND s.due_at > ${NOW} AND s.due_at < ${TS("+28 hours")}
      AND NOT EXISTS (SELECT 1 FROM attempts a WHERE a.user_id = m.user_id AND a.assignment_id = s.id AND a.finished_at IS NOT NULL)
    ORDER BY m.user_id, s.due_at`);
  // array_agg(title order by due_at) … group by user_id
  const by = new Map<unknown, string[]>();
  for (const r of rows) by.set(r.user_id, [...(by.get(r.user_id) ?? []), r.title as string]);
  return [...by].map(([user_id, titles]) => ({ user_id, titles }));
}

/** Kurs rejasidagi bugungi bandlarni topshiriq qiladi (bir marta: (group_id, course_item_id) unique) */
function openCourseItems(sql: Sql, a: A) {
  const day = a.p_day == null ? uzToday() : String(a.p_day);
  // muddat: kun (vazifa juma kuni bo'lsa +2) 23:59:59 Toshkent = 18:59:59 UTC
  return sql.all(`
    INSERT INTO assignments (group_id, title, mode, kind, course_item_id, doc_numbers, question_count, written_count, due_at)
    SELECT gc.group_id, i.title, 'assignment', i.kind, i.id, i.doc_numbers, i.test_count, i.written_count,
           strftime('%Y-%m-%dT%H:%M:%fZ', ?1, CASE WHEN i.kind = 'vazifa' AND strftime('%w', ?1) = '5' THEN '+2 days' ELSE '+0 days' END, '+18 hours', '+59 minutes', '+59 seconds')
    FROM group_courses gc JOIN course_items i ON i.plan_id = gc.plan_id AND ${DAY} = ?1
    WHERE true
    ON CONFLICT (group_id, course_item_id) WHERE course_item_id IS NOT NULL DO NOTHING
    RETURNING group_id, id assignment_id, kind, title`, [day]);
}

const darsProgress = (sql: Sql, a: A) => sql.all(`
  SELECT s.id assignment_id, s.group_id, ${DAY} day, s.kind, s.title, s.question_count, s.written_count, s.due_at,
         a.id attempt_id, coalesce(json_array_length(a.question_ids), 0) total,
         coalesce((SELECT count(*) FROM attempt_answers aa WHERE aa.attempt_id = a.id), 0) answered,
         coalesce((SELECT count(*) FROM attempt_answers aa WHERE aa.attempt_id = a.id AND aa.is_correct = 1), 0) correct,
         a.finished_at
  FROM (SELECT m.group_id FROM group_members m WHERE m.user_id = ?1 UNION SELECT g.id FROM groups g WHERE g.teacher_id = ?1) m
  JOIN assignments s ON s.group_id = m.group_id AND s.course_item_id IS NOT NULL
  JOIN course_items i ON i.id = s.course_item_id
  JOIN group_courses gc ON gc.group_id = s.group_id
  ${FIRST_ATTEMPT("?1", "s.id")}
  WHERE ${DAY} BETWEEN ?2 AND ?3`, [a.p_user, a.p_from, a.p_to]);

/** Bir marta olish: lock_until o'tgan bo'lsa yangilaydi va true; aks holda null (Postgres «returning true» qatorsiz) */
async function claimLock(sql: Sql, table: "group_quizzes" | "broadcasts", id: unknown, secs: unknown) {
  const r = await sql.all(`UPDATE ${table} SET lock_until = strftime('%Y-%m-%dT%H:%M:%fZ','now', printf('%+d seconds', ?))
    WHERE id = ? AND (lock_until IS NULL OR lock_until < ${NOW}) RETURNING 1 ok`, [secs, id]);
  return r.length ? true : null;
}

// ---------------- bot ----------------

const botRecipients = (sql: Sql, a: A) => sql.all(`
  SELECT p.telegram_id, p.full_name, p.streak_days, coalesce(u.questions, 0) questions_today,
         (SELECT count(*) FROM review_queue r WHERE r.user_id = p.id AND r.due_on <= ${UZ_TODAY}) review_due
  FROM profiles p
  LEFT JOIN daily_usage u ON u.user_id = p.id AND u.day = ${UZ_TODAY}
  WHERE p.telegram_id IS NOT NULL AND p.bot_enabled = 1 AND p.onboarded_at IS NOT NULL
    AND CASE ?
      WHEN 'morning' THEN p.notify_morning = 1
      WHEN 'evening' THEN p.notify_evening = 1 AND coalesce(u.questions, 0) < 10 AND p.last_active_on >= date(${UZ_TODAY}, '-7 days')
      ELSE 0 END
  ORDER BY p.telegram_id`, [a.p_slot]);

/** normalize_source */
const normalizeSource = (p: unknown) => { const s = String(p ?? "").toLowerCase(); return /^[a-z0-9_]{1,40}$/.test(s) ? s : "organic"; };

async function botRecordStart(sql: Sql, a: A) {
  const isNew = !(await one(sql, `SELECT 1 FROM profiles WHERE telegram_id = ?`, [a.p_telegram]));
  const src = normalizeSource(a.p_source);
  let ref: Row | null = null;
  if (a.p_ref != null && isNew) {
    const u = await one(sql, `SELECT id, full_name, telegram_id FROM profiles WHERE ref_code = lower(?)`, [a.p_ref]);
    if (u && (u.telegram_id == null || Number(u.telegram_id) !== Number(a.p_telegram))) ref = u;
  }
  await sql.run(`INSERT INTO bot_starts (telegram_id, source, referrer) VALUES (?, ?, ?)
    ON CONFLICT (telegram_id) DO UPDATE SET referrer = excluded.referrer, source = excluded.source, created_at = ${NOW}
    WHERE bot_starts.referrer IS NULL AND excluded.referrer IS NOT NULL`, [a.p_telegram, src, ref?.id ?? null]);
  return { new: isNew, referrer_name: ref ? String(ref.full_name).split(" ")[0] : null };
}

async function botUserStats(sql: Sql, a: A) {
  const p = await one(sql, `SELECT id, full_name, streak_days, streak_best FROM profiles WHERE telegram_id = ?`, [a.p_telegram]);
  if (!p) return { found: false };
  const r = (await one(sql, `SELECT
      coalesce((SELECT questions FROM daily_usage WHERE user_id = ?1 AND day = ${UZ_TODAY}), 0) today,
      (SELECT count(*) FROM review_queue r WHERE r.user_id = ?1 AND r.due_on <= ${UZ_TODAY}) due,
      (SELECT count(*) FROM attempt_answers aa JOIN attempts a ON a.id = aa.attempt_id WHERE a.user_id = ?1) answered`, [p.id]))!;
  const m = await one(sql, `SELECT grade, scaled_score scaled, finished_at at FROM attempts WHERE user_id = ? AND mode = 'mock' AND finished_at IS NOT NULL
    ORDER BY finished_at DESC LIMIT 1`, [p.id]);
  return { found: true, user_id: p.id, name: p.full_name, streak: p.streak_days, best: p.streak_best, today: r.today, due: r.due, answered: r.answered, last_mock: m };
}

// ---------------- xabarnoma (broadcast) ----------------

const SUB_ACTIVE = `EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = p.id AND s.starts_at <= ${NOW} AND s.ends_at > ${NOW})`;

// 26.11 'doysesiz': Doyse botida (talaba, faol, ro'yxatdan o'tgan) yo'qlar — Doyse «Hammaga» xabarining A+ qismi.
// Shart faqat shu segmentda qo'shiladi: tg_user jadvali yo'q bazada (sinov) boshqa segmentlar ishlayversin.
const DOYSESIZ = `WHEN 'doysesiz' THEN NOT EXISTS (SELECT 1 FROM tg_user u WHERE u.tg = p.telegram_id AND u.r = 's' AND u.blocked = 0 AND u.st = 'ok')`;
function broadcastTargets(sql: Sql, a: A) {
  const lim = a.p_limit === undefined ? 1000000 : a.p_limit;
  return sql.all(`
    SELECT p.id, p.telegram_id FROM profiles p
    WHERE p.telegram_id IS NOT NULL AND p.bot_enabled = 1
      AND (?1 IS NULL OR NOT EXISTS (SELECT 1 FROM broadcast_recipients r WHERE r.broadcast_id = ?1 AND r.user_id = p.id))
      AND CASE ?2
        WHEN 'all' THEN 1
        WHEN 'premium' THEN ${SUB_ACTIVE}
        WHEN 'free' THEN NOT ${SUB_ACTIVE}
        WHEN 'inactive3' THEN NOT EXISTS (SELECT 1 FROM daily_usage u WHERE u.user_id = p.id AND u.day >= date(${UZ_TODAY}, '-3 days'))
        WHEN 'not_onboarded' THEN p.onboarded_at IS NULL
        WHEN 'no_diagnostic' THEN p.diagnostic_at IS NULL AND p.role = 'student'
          AND NOT EXISTS (SELECT 1 FROM attempts a WHERE a.user_id = p.id AND a.label = 'diagnostic')
        ${a.p_segment === "doysesiz" ? DOYSESIZ : ""}
        ELSE 0 END
    ORDER BY p.created_at LIMIT ?3`, [a.p_broadcast ?? null, a.p_segment, Math.max(Number(lim ?? 0), 0)]);
}

async function claimNurture(sql: Sql, a: A) {
  const r = await sql.all(`INSERT INTO nurture_sends (user_id, step, status) VALUES (?, ?, ?) ON CONFLICT DO NOTHING RETURNING 1 ok`,
    [a.p_user, a.p_step, a.p_status === undefined ? "sent" : a.p_status]);
  return r.length > 0;
}

const ADS_SOURCE = /^(ads[0-9]+[a-z]?|h_[a-z0-9_]+)$/;

async function adsNurtureDue(sql: Sql, a: A) {
  const lim = Math.max(1, Math.min(a.p_limit === undefined ? 50 : a.p_limit == null ? 200 : Number(a.p_limit), 200));
  // bot_starts.telegram_id — PK, «distinct on» shart emas. Manba regex'i JS da (SQLite/D1 da REGEXP yo'q), GLOB — oldindan toraytirish
  const rows = await sql.all(`
    WITH cohort AS (
      SELECT p.id user_id, p.telegram_id, p.full_name, f.source,
        CASE WHEN f.source IN ('ads1', 'ads1t') THEN '2026-10-11T00:00:00.000Z' ELSE f.created_at END t0,
        p.diagnostic_at IS NOT NULL diag_done, ${SUB_ACTIVE} premium_active,
        coalesce(p.discount_until > ${NOW}, 0) has_discount
      FROM bot_starts f JOIN profiles p ON p.telegram_id = f.telegram_id
      WHERE (f.source GLOB 'ads[0-9]*' OR f.source GLOB 'h_*')
        AND p.bot_enabled = 1 AND p.blocked_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM payments y WHERE y.user_id = p.id AND y.status = 'paid' AND coalesce(y.fake, 0) = 0)
        AND NOT EXISTS (SELECT 1 FROM group_members m WHERE m.user_id = p.id)
        AND max(coalesce(p.diag_reminded_at, ''), coalesce(p.limit_offer_at, ''), coalesce(p.pay_nudge_1h_at, ''), coalesce(p.pay_nudge_24h_at, '')) < ${TS("-20 hours")}
        AND NOT EXISTS (SELECT 1 FROM nurture_sends s WHERE s.user_id = p.id AND s.status = 'sent' AND s.sent_at > ${TS("-20 hours")}))
    SELECT c.*, (SELECT json_group_array(s.step) FROM nurture_sends s WHERE s.user_id = c.user_id) sent
    FROM cohort c
    WHERE ${NOW} >= strftime('%Y-%m-%dT%H:%M:%fZ', c.t0, '+1 day') AND ${NOW} < strftime('%Y-%m-%dT%H:%M:%fZ', c.t0, '+12 days')
    ORDER BY c.t0`);
  const now = Date.now();
  return rows.filter((r) => ADS_SOURCE.test(String(r.source))).slice(0, lim).map((r) => ({
    user_id: r.user_id, telegram_id: r.telegram_id, full_name: r.full_name,
    day: Math.floor((now - Date.parse(String(r.t0))) / 86400_000), sent: json(r.sent),
    diag_done: bool(r.diag_done), premium_active: bool(r.premium_active), has_discount: bool(r.has_discount),
  }));
}

function reengageCandidates(sql: Sql, a: A) {
  const lim = Math.max(1, Math.min(a.p_limit === undefined ? 30 : a.p_limit == null ? 200 : Number(a.p_limit), 200));
  const day = a.p_days == null ? null : addDays(uzToday(), -Number(a.p_days));
  return sql.all(`
    SELECT p.id user_id, p.telegram_id, p.full_name FROM profiles p
    WHERE p.last_active_on = ? AND p.telegram_id IS NOT NULL AND p.bot_enabled = 1 AND p.blocked_at IS NULL
      AND p.diagnostic_at IS NOT NULL AND NOT ${PREMIUM_SQL.replace(/\?/g, "p.id")}
    ORDER BY p.id LIMIT ?`, [day, lim]);
}

/**
 * Texnik email (tg…@…) hisobini profilga bog'laydi — faqat auth_users.app_meta.telegram_id (faqat server yozadi) aynan shu
 * Telegram hisobi bo'lsa. Profilda boshqa telegram_id bo'lsa — null (kirish berilmaydi). Triggerlar (doyse premium, referal chegirma) o'zi ishlaydi.
 */
async function linkTelegramProfile(sql: Sql, a: A) {
  const u = await one(sql, `SELECT id FROM auth_users WHERE lower(email) = lower(?) AND CAST(json_extract(app_meta, '$.telegram_id') AS TEXT) = ?`,
    [a.p_email, a.p_telegram_id == null ? null : String(BigInt(a.p_telegram_id as number))]); // p_telegram_id::text (JS son D1 da REAL bo'lib bog'lanadi: '777.0')
  if (!u) return null;
  const r = await sql.all(`UPDATE profiles SET telegram_id = ?, telegram_username = ? WHERE id = ? AND (telegram_id IS NULL OR telegram_id = ?) RETURNING id`,
    [a.p_telegram_id, a.p_username ?? null, u.id, a.p_telegram_id]);
  return r.length ? u.id : null;
}

async function leadDecide(sql: Sql, a: A) {
  if (!["sent", "edited", "rejected"].includes(a.p_status as string)) raise("bad status");
  const r = await one(sql, `UPDATE support_leads SET status = ?1, decided_by = ?2, decided_at = ${NOW},
      sent_text = CASE WHEN ?1 = 'rejected' THEN NULL ELSE substr(coalesce(nullif(trim(?3), ''), draft), 1, 3500) END
    WHERE id = ?4 AND status = 'pending' RETURNING *`, [a.p_status, a.p_by, a.p_text ?? null, a.p_lead]);
  return r;
}

// ---------------- admin ----------------

const PAID_SUM = `(SELECT sum(y.amount_uzs) FROM payments y WHERE y.user_id = p.id AND y.status = 'paid' AND coalesce(y.fake, 0) = 0)`;
const PAID_ANY = `EXISTS (SELECT 1 FROM payments y WHERE y.user_id = p.id AND y.status = 'paid' AND coalesce(y.fake, 0) = 0)`;
const since = (days: unknown) => (days == null ? null : iso(Date.now() - Number(days) * 86400_000));

async function adminChannelLinks(sql: Sql, a: A) {
  if (!(await isAdmin(sql, a.p_admin))) return [];
  return sql.all(`
    SELECT m.invite_name, count(*) joined,
      sum(m.status <> 'left' AND m.status <> 'kicked') still,
      sum(m.gift_sent_at IS NOT NULL) gift,
      count(p.id) opened,
      count(CASE WHEN p.channel_bonus_at IS NOT NULL THEN p.id END) bonus,
      count(CASE WHEN ${PAID_ANY} THEN p.id END) paid,
      coalesce(sum(${PAID_SUM}), 0) revenue_uzs
    FROM tg_group_members m LEFT JOIN profiles p ON p.telegram_id = m.tg_user_id
    WHERE m.chat_id = ? AND m.invite_name IS NOT NULL AND (?2 IS NULL OR m.first_seen >= ?2)
    GROUP BY m.invite_name ORDER BY count(*) DESC`, [a.p_chat, since(a.p_days)]);
}

async function adminDailyReport(sql: Sql) {
  const d = TS("-24 hours");
  const r = (await one(sql, `SELECT
    (SELECT count(*) FROM profiles) users_total,
    (SELECT count(*) FROM profiles WHERE created_at > ${d}) users_new,
    (SELECT count(*) FROM bot_starts WHERE created_at > ${d}) starts,
    (SELECT json_group_array(json_object('source', source, 'n', n)) FROM (
       SELECT source, count(*) n FROM bot_starts WHERE created_at > ${d} GROUP BY 1 ORDER BY 2 DESC LIMIT 6)) sources,
    (SELECT count(*) FROM profiles WHERE trial_used_at > ${d}) trials,
    (SELECT count(*) FROM attempts WHERE mode = 'mock' AND finished_at > ${d}) mocks,
    (SELECT count(DISTINCT a.user_id) FROM attempts a WHERE a.started_at > ${d}) active,
    (SELECT count(*) FROM payments WHERE status = 'paid' AND paid_at > ${d}) paid_n,
    (SELECT coalesce(sum(amount_uzs), 0) FROM payments WHERE status = 'paid' AND paid_at > ${d}) paid_sum,
    (SELECT count(*) FROM payments WHERE status = 'pending') pending,
    (SELECT count(DISTINCT user_id) FROM subscriptions WHERE ${NOW} BETWEEN starts_at AND ends_at) premium_now,
    (SELECT count(*) FROM channel_posts WHERE sent_at > ${d}) posts_sent,
    (SELECT count(*) FROM channel_posts WHERE sent_at IS NULL AND error IS NOT NULL) posts_failed,
    (SELECT count(*) FROM channel_posts WHERE sent_at IS NULL) posts_left,
    (SELECT count(*) FROM bot_starts WHERE referrer IS NOT NULL AND created_at > ${d}) referrals`))!;
  return { ...r, sources: json(r.sources) };
}

async function adminSetRole(sql: Sql, a: A) {
  if (!(await isAdmin(sql, a.p_admin))) return false;
  if (a.p_admin === a.p_user && a.p_role !== "admin") return false; // o'zini admin'likdan tushirib qo'ymasin
  return (await sql.all(`UPDATE profiles SET role = ? WHERE id = ? RETURNING 1 ok`, [a.p_role, a.p_user])).length > 0;
}

async function adminSourceStats(sql: Sql, a: A) {
  if (!(await isAdmin(sql, a.p_admin))) return [];
  return sql.all(`
    SELECT bs.source, count(*) starts, count(p.id) users,
      count(CASE WHEN p.trial_used_at IS NOT NULL THEN p.id END) trial_users,
      count(CASE WHEN EXISTS (SELECT 1 FROM attempts a WHERE a.user_id = p.id AND a.mode = 'mock' AND a.finished_at IS NOT NULL) THEN p.id END) mock_users,
      count(CASE WHEN p.last_active_on >= date(${UZ_TODAY}, '-6 days') THEN p.id END) active7,
      count(CASE WHEN ${PAID_ANY} THEN p.id END) paid_users,
      coalesce(sum(${PAID_SUM}), 0) revenue_uzs
    FROM bot_starts bs LEFT JOIN profiles p ON p.telegram_id = bs.telegram_id
    WHERE ?1 IS NULL OR bs.created_at >= ?1
    GROUP BY bs.source ORDER BY count(*) DESC`, [since(a.p_days)]);
}

async function adminStats(sql: Sql) {
  const d = uzToday();
  const day0 = iso(Date.parse(`${d}T00:00:00+05:00`));
  const month0 = iso(Date.parse(`${d.slice(0, 7)}-01T00:00:00+05:00`));
  const d30 = iso(Date.now() - 30 * 86400_000);
  const P = ["d", "y", "day0", "month0", "d30"];
  return one(sql, `SELECT
    (SELECT count(*) FROM daily_usage WHERE day = :d AND questions > 0) active_today,
    (SELECT count(*) FROM daily_usage WHERE day = :y AND questions > 0) active_yesterday,
    (SELECT count(*) FROM profiles WHERE created_at >= :day0) new_today,
    (SELECT count(*) FROM profiles p WHERE p.created_at >= :day0 AND p.onboarded_at IS NULL AND NOT EXISTS (SELECT 1 FROM attempts a WHERE a.user_id = p.id)) new_not_onboarded,
    (SELECT count(*) FROM profiles) users_total,
    (SELECT count(DISTINCT user_id) FROM subscriptions WHERE starts_at <= ${NOW} AND ends_at > ${NOW}) premium_active,
    (SELECT coalesce(sum(amount_uzs), 0) FROM payments WHERE status = 'paid' AND paid_at >= :day0) rev_today,
    (SELECT count(*) FROM payments WHERE status = 'paid' AND paid_at >= :day0) rev_today_n,
    (SELECT coalesce(sum(amount_uzs), 0) FROM payments WHERE status = 'paid' AND paid_at >= :month0) rev_month,
    (SELECT count(*) FROM payments WHERE status = 'paid' AND paid_at >= :month0) rev_month_n,
    (SELECT count(*) FROM payments WHERE status = 'paid' AND provider = 'stars' AND paid_at >= :month0) stars_month_n,
    (SELECT coalesce(sum(amount_uzs), 0) FROM payments WHERE status = 'paid' AND group_request_id IS NOT NULL AND paid_at >= :month0) group_month,
    (SELECT count(*) FROM payments WHERE status = 'paid' AND group_request_id IS NOT NULL AND paid_at >= :month0) group_month_n,
    (SELECT count(*) FROM attempt_answers WHERE answered_at >= :day0) answers_today,
    (SELECT count(*) FROM attempts WHERE started_at >= :day0) attempts_today,
    (SELECT count(*) FROM attempts WHERE finished_at >= :day0) finished_today,
    (SELECT count(*) FROM attempts WHERE mode = 'daily' AND started_at >= :day0) daily_today,
    (SELECT count(*) FROM attempts WHERE label = 'blitz' AND started_at >= :day0) blitz_today,
    (SELECT count(DISTINCT user_id) FROM payments WHERE status = 'paid') payers_total,
    (SELECT count(*) FROM profiles WHERE created_at >= :d30) new_30,
    (SELECT count(*) FROM profiles WHERE created_at >= :d30 AND onboarded_at IS NOT NULL) new_30_onboarded,
    (SELECT count(*) FROM profiles WHERE created_at >= :d30 AND diagnostic_at IS NOT NULL) new_30_diag,
    (SELECT count(*) FROM group_requests WHERE created_at >= :d30) req_30,
    (SELECT count(*) FROM group_requests WHERE created_at >= :d30 AND status = 'joined') req_30_joined`
    .replace(/:(\w+)/g, (_, k) => `?${P.indexOf(k) + 1}`), [d, addDays(d, -1), day0, month0, d30]);
}

/** shortcut: ilike → SQLite LIKE (faqat ASCII harflarda katta-kichik farqsiz) — kirill katta/kichik harf farqi qidiruvda sezilishi mumkin */
function adminUsers(sql: Sql, a: A) {
  const q = (a.p_q as string | null) ?? "";
  const digits = q.replace(/\D/g, "");
  const off = Math.max(a.p_offset == null ? 0 : Number(a.p_offset), 0);
  const lim = Math.min(Math.max(a.p_limit == null ? 1 : Number(a.p_limit), 1), 100);
  return sql.all(`
    SELECT p.id, p.full_name, p.telegram_username, p.role, p.region, p.created_at, p.blocked_at, p.fake_receipts, count(*) OVER () total
    FROM profiles p
    WHERE CASE ?1
      WHEN 'premium' THEN ${SUB_ACTIVE}
      WHEN 'bepul' THEN NOT ${SUB_ACTIVE}
      WHEN 'tugayapti' THEN (SELECT max(ends_at) FROM subscriptions s WHERE s.user_id = p.id AND s.starts_at <= ${NOW}) BETWEEN ${NOW} AND ${TS("+7 days")}
      WHEN 'bugun' THEN EXISTS (SELECT 1 FROM daily_usage u WHERE u.user_id = p.id AND u.day = ${UZ_TODAY} AND u.questions > 0)
      WHEN 'yoq7' THEN NOT EXISTS (SELECT 1 FROM daily_usage u WHERE u.user_id = p.id AND u.day >= date(${UZ_TODAY}, '-7 days') AND u.questions > 0)
      WHEN 'xodim' THEN p.role <> 'student' OR json_array_length(p.perms) > 0
      WHEN 'blok' THEN p.blocked_at IS NOT NULL OR p.fake_receipts > 0
      ELSE 1 END
    AND (?2 = '' OR p.full_name LIKE '%' || ?2 || '%' OR p.telegram_username LIKE '%' || ltrim(?2, '@') || '%'
         OR (?3 <> '' AND p.phone LIKE '%' || ?3 || '%'))
    ORDER BY p.created_at DESC LIMIT ?5 OFFSET ?4`, [a.p_filter ?? null, q, digits, off, lim]);
}

// ---------------- ops ----------------

/** Ogohlantirishni oynada bir marta yuborish: oyna o'tgan bo'lsa olinadi (avvalgi suppressed qaytadi), aks holda suppressed+1 */
async function opsAlertClaim(sql: Sql, a: A) {
  const key = left((a.p_key as string | null) ?? "", 200)!;
  if (key === "") return { send: false, suppressed: 0 };
  const detail = left(a.p_detail as string | null | undefined, 500);
  const cutoff = iso(Date.now() - Math.max(Number(a.p_window_sec ?? 0), 0) * 1000);
  // batch — bitta tranzaksiya: o'qish va shartli yangilash orasiga boshqa chaqiruv kira olmaydi
  const [prev, got] = await sql.batch([
    { sql: `SELECT suppressed FROM ops_alerts WHERE key = ? AND last_sent_at <= ?`, params: [key, cutoff] },
    { sql: `UPDATE ops_alerts SET last_sent_at = ${NOW}, suppressed = 0, detail = ? WHERE key = ? AND last_sent_at <= ? RETURNING 1 ok`, params: [detail, key, cutoff] },
  ]);
  if (got.length) return { send: true, suppressed: Number(prev[0]?.suppressed ?? 0) };
  if ((await sql.all(`INSERT INTO ops_alerts (key, detail) VALUES (?, ?) ON CONFLICT (key) DO NOTHING RETURNING 1 ok`, [key, detail])).length)
    return { send: true, suppressed: 0 };
  await sql.run(`UPDATE ops_alerts SET suppressed = suppressed + 1 WHERE key = ?`, [key]);
  return { send: false, suppressed: 0 };
}

async function opsClientErrors(sql: Sql, a: A) {
  const now = a.p_now == null ? Date.now() : Date.parse(ts(a.p_now));
  const p = { now: iso(now), h1: iso(now - 3600_000), h25: iso(now - 25 * 3600_000) };
  const c = (await one(sql, `SELECT sum(created_at >= ?1) last_hour, sum(created_at < ?1) prev_24h FROM client_logs
    WHERE created_at >= ?2 AND created_at < ?3 AND kind IN ('error', 'rejection')`, [p.h1, p.h25, p.now]))!;
  const top = await sql.all(`SELECT substr(coalesce(message, kind), 1, 100) m, count(*) n FROM client_logs
    WHERE created_at >= ? AND created_at < ? AND kind IN ('error', 'rejection') GROUP BY 1 ORDER BY 2 DESC LIMIT 3`, [p.h1, p.now]);
  return { last_hour: Number(c.last_hour ?? 0), prev_24h: Number(c.prev_24h ?? 0), top: top.length ? left(top.map((t) => `${t.m} ×${t.n}`).join(" | "), 400) : null };
}

/** shortcut: max(error) SQLite BINARY tartibida (Postgres — baza collation'i), namuna matni har xil katta-kichik harfda farq qilishi mumkin */
const opsRecentFailures = (sql: Sql, a: A) => sql.all(`
  SELECT f.job, count(*) n, substr(max(coalesce(f.error, '?')), 1, 300) sample
  FROM ops_failures f WHERE f.created_at >= ? GROUP BY f.job ORDER BY count(*) DESC LIMIT 20`, [ts(a.p_since)]);

/** Eski loglarni tozalash — Postgres bilan bir xil saqlash muddatlari (14 kun / 1 kun / cap: 3 kun) */
async function cleanupLogs(sql: Sql) {
  const del = (q: string) => [{ sql: q }, { sql: `SELECT changes() n` }];
  const r = await sql.batch([
    ...del(`DELETE FROM client_logs WHERE created_at < ${TS("-14 days")}`),
    ...del(`DELETE FROM bot_logins WHERE created_at < ${TS("-14 days")}`),
    ...del(`DELETE FROM rate_buckets WHERE bucket < ${TS("-1 day")}`),
    ...del(`DELETE FROM bot_notices WHERE key GLOB 'cap:*' AND created_at < ${TS("-3 days")}`), // LIKE emas: Postgres like katta-kichik harfni farqlaydi
  ]);
  const n = (i: number) => Number(r[i][0].n);
  return { client_logs: n(1), bot_logins: n(3), rate: n(5), cap: n(7) };
}

// ---------------- e'lonlar (security invoker: RLS dagi ko'rinish sharti qo'lda) ----------------

/** announcements_read siyosati: admin yoki faol, boshlangan, tugamagan, auditoriya mos */
const ANN_VISIBLE = `(EXISTS (SELECT 1 FROM profiles WHERE id = ?1 AND role = 'admin')
  OR (an.status = 'active' AND an.starts_at <= ${NOW} AND (an.ends_at IS NULL OR an.ends_at > ${NOW})
      AND (an.audience = 'all' OR (an.audience = 'premium') = ${PREMIUM_SQL.replace(/\?/g, "?1")})))`;

async function announcementClick(sql: Sql, a: A, ctx: Ctx) {
  if (!ctx.uid) return null;
  await sql.run(`INSERT INTO announcement_seen (user_id, announcement_id, clicked_at)
    SELECT ?1, an.id, ${NOW} FROM announcements an WHERE an.id = ?2 AND ${ANN_VISIBLE}
    ON CONFLICT (user_id, announcement_id) DO UPDATE SET clicked_at = coalesce(announcement_seen.clicked_at, ${NOW})`, [ctx.uid, a.p_id]);
  return null;
}

async function announcementsSeen(sql: Sql, a: A, ctx: Ctx) {
  if (!ctx.uid) return 0;
  const r = await sql.all(`INSERT INTO announcement_seen (user_id, announcement_id)
    SELECT ?1, an.id FROM announcements an WHERE an.id IN (SELECT value FROM json_each(?2)) AND ${ANN_VISIBLE}
    ON CONFLICT DO NOTHING RETURNING announcement_id`, [ctx.uid, a.p_ids == null ? null : JSON.stringify(a.p_ids)]);
  return r.length;
}

// ---------------- xato haqida xabar (report) ----------------

async function decideReport(sql: Sql, a: A): Promise<unknown> {
  if (!(await one(sql, `SELECT 1 FROM profiles WHERE id = ? AND role IN ('admin', 'reviewer')`, [a.p_admin]))) return { ok: false, reason: "forbidden" };
  const r = await one(sql, `SELECT user_id, question_id, status FROM reports WHERE id = ?`, [a.p_report]);
  if (!r) return { ok: false, reason: "not_found" };
  if (r.status !== "open") return { ok: false, reason: "done", status: r.status };
  const open = assertStmt(`(SELECT status FROM reports WHERE id = ?) = 'open'`, [a.p_report]);
  try {
    if (a.p_accept === false) { // Postgres «if not p_accept»: null → qabul yo'li
      await sql.batch([open, { sql: `UPDATE reports SET status = 'rejected' WHERE id = ?`, params: [a.p_report] }, guardClear]);
      return { ok: true, user_id: r.user_id, rewarded: false };
    }
    const prem = addPremiumDaysStmt(String(r.user_id), 3, "report");
    const res = await sql.batch([
      open,
      { sql: `UPDATE reports SET status = 'accepted', rewarded = NOT EXISTS (SELECT 1 FROM reports WHERE question_id = ?1 AND rewarded = 1) WHERE id = ?2 RETURNING rewarded`, params: [r.question_id, a.p_report] },
      { sql: `UPDATE questions SET status = 'review' WHERE id = ? AND status = 'published'`, params: [r.question_id] },
      { sql: `${prem.sql} AND (SELECT rewarded FROM reports WHERE id = ?) = 1`, params: [...prem.params, a.p_report] },
      guardClear,
    ]);
    return { ok: true, user_id: r.user_id, rewarded: bool(res[1][0].rewarded), question_id: num(r.question_id) };
  } catch (e) {
    if (!(e instanceof Error && /d1_guard|CHECK constraint/.test(e.message))) throw e;
    return decideReport(sql, a); // parallel qaror ulgurdi — qayta o'qib «done» qaytaramiz
  }
}

export const RPCS_GROUP: Record<string, RpcFn> = {
  join_group: joinGroup,
  group_by_invite: groupByInvite,
  open_groups: openGroups,
  regenerate_free_code: regenerate("free_code", 12),
  regenerate_invite: regenerate("invite_code", 10),
  group_day_hard_questions: groupDayHardQuestions,
  group_day_status: groupDayStatus,
  group_day_tasks: groupDayTasks,
  group_weak_topics: groupWeakTopics,
  group_week_points: groupWeekPoints,
  assignment_progress: assignmentProgress,
  my_assignments: myAssignments,
  course_pending: coursePending,
  open_course_items: openCourseItems,
  dars_progress: darsProgress,
  claim_group_quiz: (sql, a) => claimLock(sql, "group_quizzes", a.p_id, a.p_secs),
  bot_recipients: botRecipients,
  bot_record_start: botRecordStart,
  bot_user_stats: botUserStats,
  broadcast_count: async (sql, a) => (await broadcastTargets(sql, { p_segment: a.p_segment, p_broadcast: null })).length,
  broadcast_targets: broadcastTargets,
  claim_broadcast: (sql, a) => claimLock(sql, "broadcasts", a.p_id, 90),
  claim_nurture: claimNurture,
  ads_nurture_due: adsNurtureDue,
  reengage_candidates: reengageCandidates,
  link_telegram_profile: linkTelegramProfile,
  lead_decide: leadDecide,
  admin_channel_links: adminChannelLinks,
  admin_daily_report: adminDailyReport,
  admin_set_role: adminSetRole,
  admin_source_stats: adminSourceStats,
  admin_stats: adminStats,
  admin_users: adminUsers,
  ops_alert_claim: opsAlertClaim,
  ops_client_errors: opsClientErrors,
  ops_recent_failures: opsRecentFailures,
  cleanup_logs: cleanupLogs,
  announcement_click: announcementClick,
  announcements_seen: announcementsSeen,
  decide_report: decideReport,
};
