// D1: guruh/kurs, bot, xabarnoma, admin, ops RPC lari (src/lib/d1/rpc/group.ts) Postgres bilan bir xil natija beradimi.
import { beforeAll, describe, expect, it } from "vitest";
import { RPCS_GROUP } from "../src/lib/d1/rpc/group";
import { uzToday } from "../src/lib/d1/rpc/shared";
import { norm, parity } from "./helpers/parity";

let P: Awaited<ReturnType<typeof parity>>;
const id = (n: number) => `00000000-0000-0000-0000-0000000g${String(n).padStart(4, "0")}`.replace("g", "f");
const T = id(1), S1 = id(2), S2 = id(3), A = id(4), R = id(5), X = id(6), N1 = id(7), N2 = id(8), E = id(9), L = id(10);
const today = uzToday();
const shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);
const tomorrow = shift(today, 1);
const friday = (() => { let d = shift(today, 2); while (new Date(`${d}T00:00:00Z`).getUTCDay() !== 5) d = shift(d, 1); return d; })();
let G: { id: number; free_code: string; invite_code: string };
let asg: number;
const NOW_ISO = new Date().toISOString();

/** Postgres numeric (PGlite matn) → son, date (Date) → 'YYYY-MM-DD'; tartibsiz natijalarni saralash */
const fix = (x: unknown): unknown => JSON.parse(JSON.stringify(x ?? null), (k, v) =>
  typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v) && k !== "full_name" ? Number(v)
    : k === "day" && typeof v === "string" && v.length > 10 ? v.slice(0, 10) : v);
const key = (o: unknown) => JSON.stringify(o && typeof o === "object" ? Object.entries(o).sort() : o);
const sorted = (x: unknown) => (Array.isArray(x) ? [...x].sort((a, b) => (key(a) < key(b) ? -1 : 1)) : x);

async function cmp(fn: string, args: Record<string, unknown> = {}, uid: string | null = null, o: { sort?: boolean; err?: boolean } = {}) {
  const r = await P.rpc(fn, args, uid);
  // course_pending: due_at teng bo'lsa array_agg tartibi Postgres'da aniqlanmagan — titles to'plam sifatida solishtiriladi
  const tl = (d: unknown) => (fn === "course_pending" && Array.isArray(d) ? (d as { titles?: string[] }[]).map((x) => ({ ...x, titles: [...(x.titles ?? [])].sort() })) : d);
  const f = (d: unknown) => norm(o.sort ? sorted(norm(tl(fix(d)))) : fix(d));
  if (o.err) {
    expect(!!r.d1.error, `${fn} xato (pg: ${r.pg.error})`).toBe(true);
    expect(!!r.pg.error, `${fn} pg xato`).toBe(true);
  } else {
    expect(r.pg.error, `${fn} pg`).toBeNull();
    expect(r.d1.error, `${fn} d1`).toBeNull();
    expect(f(r.d1.data), `${fn} ${JSON.stringify(args)} ${uid}`).toEqual(f(r.pg.data === "" ? null : r.pg.data)); // void: PGlite "" , PostgREST null
  }
  return r;
}
const snapEq = async (q: string, p: unknown[] = []) => { const s = await P.snap(q, p); expect(s.d1).toEqual(s.pg); return s.d1; };

beforeAll(async () => {
  P = await parity({ rpcs: RPCS_GROUP });
  const q = (s: string, p: unknown[] = []) => P.pg.query(s, p);
  const users: [string, string, number | null, string][] = [
    [T, "Ustoz Karim", 1001, "teacher"], [S1, "Ali Valiyev", 1002, "student"], [S2, "Bobur Toshev", 1003, "student"],
    [A, "Admin Aka", 1004, "admin"], [R, "Rev Opa", 1005, "reviewer"], [X, "Xurshid", 1006, "student"],
    [N1, "Nodir Ads", 1007, "student"], [N2, "Nigora Ads", 1008, "student"], [E, "Eski Faol", 1009, "student"], [L, "Link Bek", null, "student"],
  ];
  for (const [u, name, , ] of users)
    await q(`insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values ($1, $2, $3, $4)`,
      [u, u === L ? "TG777@x.uz" : `${u.slice(-4)}@x.uz`, JSON.stringify({ full_name: name }), JSON.stringify(u === L ? { telegram_id: "777" } : {})]);
  for (const [u, name, tg, role] of users)
    await q(`update profiles set full_name = $2, telegram_id = $3::bigint, role = $4::user_role, bot_enabled = $3::bigint is not null, onboarded_at = now() - interval '5 days',
      last_active_on = (now() at time zone 'Asia/Tashkent')::date, created_at = now() - interval '2 days' + $5 * interval '1 minute' where id = $1`, [u, name, tg, role, users.findIndex((x) => x[0] === u)]);
  await q(`update profiles set ref_code = 'ustoz1', phone = '+998901234567' where id = $1`, [T]);
  await q(`update profiles set notify_evening = false, diagnostic_at = now() where id = $1`, [S2]);
  await q(`update profiles set onboarded_at = null, created_at = now() - interval '1 hour', fake_receipts = 1 where id = $1`, [X]);
  await q(`update profiles set last_active_on = (now() at time zone 'Asia/Tashkent')::date - 3, diagnostic_at = now() where id = $1`, [E]);
  await q(`update profiles set perms = '{support}' where id = $1`, [R]);
  // Ads kogortasi: N1 — ads7 (3 kun oldin), N2 — ads12bb (GLOB o'tadi, regex o'tmaydi)
  await q(`insert into bot_starts (telegram_id, source, created_at) values (1007, 'ads7', now() - interval '3 days'), (1008, 'ads12bb', now() - interval '3 days'),
    (1002, 'organic', now() - interval '1 hour'), (1003, 'kanal', now() - interval '30 days')`);
  await q(`insert into daily_usage (user_id, day, questions) values ($1, (now() at time zone 'Asia/Tashkent')::date, 4), ($2, (now() at time zone 'Asia/Tashkent')::date - 1, 12)`, [S1, S2]);
  await q(`insert into subscriptions (user_id, plan, starts_at, ends_at, source) values ($1, 'premium', now() - interval '1 day', now() + interval '3 days', 'promo')`, [S2]);

  // Guruh, kurs rejasi (bugun quiz+vazifa, ertaga quiz, juma vazifa), a'zolar
  G = (await q(`insert into groups (teacher_id, name, tg_chat_id, seats) values ($1, 'G1', -100, 10) returning id, free_code, invite_code`, [T])).rows[0] as typeof G;
  await q(`insert into groups (teacher_id, name, accepts_requests) values ($1, 'Yopiq', false)`, [T]);
  for (const u of [S1, S2]) await q(`insert into group_members (group_id, user_id) values ($1, $2)`, [G.id, u]);
  const plan = (await q(`insert into course_plans (title, owner_id) values ('Reja', $1) returning id`, [T])).rows[0] as { id: number };
  await q(`insert into course_items (plan_id, day, kind, title, doc_numbers, test_count) values
    ($1, $2, 'quiz', 'Bugungi quiz', '{1,2}', 5), ($1, $2, 'vazifa', 'Bugungi vazifa', '{3}', 3),
    ($1, $3, 'quiz', 'Ertangi quiz', '{4}', 5), ($1, $4, 'vazifa', 'Juma vazifa', '{5}', 4)`, [plan.id, today, tomorrow, friday]);
  await q(`insert into group_courses (group_id, plan_id) values ($1, $2)`, [G.id, plan.id]);
  await q(`select * from public.open_course_items($1::date)`, [today]);
  asg = Number(((await q(`select id from assignments where title = 'Bugungi quiz'`)).rows[0] as { id: number }).id);
  await q(`insert into assignments (group_id, title, mode, question_count, due_at) values ($1, 'Qo''lda', 'practice', 10, now() + interval '2 days')`, [G.id]);

  // Urinishlar: S1 bugungi quizni tugatgan (2/3 to'g'ri), 12 ta javobli practice (zaif mavzu uchun)
  const doc = (await q(`select document_id, (array_agg(id order by id))[1:12] ids from questions where status = 'published' group by 1 having count(*) >= 12 order by 1 limit 1`)).rows[0] as { ids: number[] };
  const [q1, q2, q3] = doc.ids;
  await q(`insert into attempts (id, user_id, mode, assignment_id, question_ids, started_at, finished_at, raw_score, correct_count)
    values ('a0000000-0000-4000-8000-000000000001', $1, 'assignment', $2, $3, now() - interval '1 hour', now() - interval '10 minutes', 2, 2)`, [S1, asg, [q1, q2, q3]]);
  for (const [qq, ok] of [[q1, true], [q2, true], [q3, false]] as const)
    await q(`insert into attempt_answers (attempt_id, question_id, response, is_correct) values ('a0000000-0000-4000-8000-000000000001', $1, '"a"', $2)`, [qq, ok]);
  await q(`insert into attempts (id, user_id, mode, question_ids, started_at) values ('a0000000-0000-4000-8000-000000000002', $1, 'practice', $2, now() - interval '2 hours')`, [S2, doc.ids]);
  for (const [i, qq] of doc.ids.entries())
    await q(`insert into attempt_answers (attempt_id, question_id, response, is_correct) values ('a0000000-0000-4000-8000-000000000002', $1, '"b"', $2)`, [qq, i % 3 === 0]);
  await q(`insert into attempts (user_id, mode, question_ids, started_at, finished_at, grade, scaled_score) values ($1, 'mock', '{}', now() - interval '1 day', now() - interval '23 hours', 'A', 71.5)`, [S1]);
  await q(`insert into review_queue (user_id, question_id, due_on) values ($1, $2, (now() at time zone 'Asia/Tashkent')::date - 1)`, [S1, q1]);

  // Guruh viktorinasi (S1 telegram 1002)
  const gq = (await q(`insert into group_quizzes (chat_id, title, group_id, day) values (-100, 'V', $1, $2) returning id`, [G.id, today])).rows[0] as { id: number };
  await q(`insert into group_quiz_polls (poll_id, quiz_id, idx, correct) values ('p1', $1, 0, 1), ('p2', $1, 1, 2)`, [gq.id]);
  await q(`insert into group_quiz_answers (poll_id, tg_user_id, option, is_correct) values ('p1', 1002, 1, true), ('p2', 1002, 0, false), ('p1', 1003, 1, true)`);

  // Xabarnoma, lid, kanal, loglar, e'lonlar, xatolik xabarlari
  await q(`insert into broadcasts (created_by, segment, body) values ($1, 'all', 'Salom')`, [A]);
  await q(`insert into support_leads (channel, telegram_id, question, summary, temp, draft) values ('bot', 1002, 'Narx?', 'narx', 'hot', 'Javob qoralamasi'), ('bot', 1003, 'Q?', 's', 'warm', 'D2')`);
  await q(`insert into tg_group_members (chat_id, tg_user_id, invite_name, status, gift_sent_at, first_seen) values
    (-200, 1002, 'reklama', 'member', now(), now() - interval '1 day'), (-200, 1003, 'reklama', 'left', null, now() - interval '40 days'),
    (-200, 99999, 'post', 'member', null, now()), (-200, 1004, null, 'member', null, now())`);
  await q(`update profiles set channel_bonus_at = now() where id = $1`, [S1]);
  await q(`insert into payments (user_id, provider, amount_uzs, months, status, paid_at) values ($1, 'manual', 50000, 1, 'paid', now() - interval '2 hours')`, [S2]);
  await q(`insert into client_logs (created_at, kind, message) values (now() - interval '10 minutes', 'error', 'boom'), (now() - interval '5 minutes', 'error', 'boom'),
    (now() - interval '20 minutes', 'rejection', 'bad'), (now() - interval '3 hours', 'error', 'old'), (now() - interval '20 days', 'error', 'ancient'), (now() - interval '1 minute', 'info', 'x')`);
  await q(`insert into ops_failures (created_at, job, error) values (now() - interval '5 minutes', 'cron', 'e1'), (now() - interval '4 minutes', 'cron', 'e2'), (now() - interval '1 minute', 'bot', null), (now() - interval '2 hours', 'old', 'z')`);
  await q(`insert into bot_logins (token_hash, created_at, expires_at) values (repeat('a', 64), now() - interval '20 days', now()), (repeat('b', 64), now(), now())`);
  await q(`insert into rate_buckets (key, bucket) values ('k', now() - interval '2 days'), ('k', now())`);
  await q(`insert into bot_notices (key, created_at) values ('cap:1', now() - interval '4 days'), ('CAP:2', now() - interval '4 days'), ('x', now() - interval '4 days'), ('cap:3', now())`);
  await q(`insert into announcements (title, status, audience, starts_at) values ('Hammaga', 'active', 'all', now() - interval '1 hour'),
    ('Premiumga', 'active', 'premium', now() - interval '1 hour'), ('Qoralama', 'draft', 'all', now() - interval '1 hour'), ('Bepulga', 'active', 'free', now() - interval '1 hour')`);
  await q(`insert into reports (question_id, user_id, message) values ($1, $2, 'xato bor'), ($1, $3, 'menda ham'), ($4, $2, 'yana xato')`, [q1, S1, S2, q2]);
  await P.copy();
}, 180_000);

describe("D1 guruh RPC lari", () => {
  it("join_group / group_by_invite / open_groups", async () => {
    await cmp("group_by_invite", { p_code: G.invite_code });
    await cmp("group_by_invite", { p_code: G.free_code });
    await cmp("open_groups");
    await cmp("join_group", { p_user: T, p_code: G.free_code });
    await cmp("join_group", { p_user: X, p_code: "yoq" });
    await cmp("join_group", { p_user: X, p_code: G.free_code });
    await cmp("join_group", { p_user: X, p_code: G.free_code });
    await snapEq(`select group_id, user_id, paid_until, premium_granted_at from group_members where user_id = ?`, [X]);
  });

  it("kurs kuni: status, topshiriqlar, qiyin savollar, haftalik ball, progress", async () => {
    for (const uid of [S1, S2, null]) await cmp("my_assignments", {}, uid);
    await cmp("group_day_status", { p_group: G.id, p_day: today }, null, { sort: true });
    await cmp("group_day_status", { p_group: G.id, p_day: shift(today, -5) }, null, { sort: true });
    await cmp("group_day_tasks", { p_group: G.id, p_day: today }, null, { sort: true });
    await cmp("group_day_hard_questions", { p_group: G.id, p_day: today });
    await cmp("group_day_hard_questions", { p_group: G.id, p_day: today, p_limit: 1 });
    await cmp("group_week_points", { p_group: G.id, p_from: shift(today, -2) }, null, { sort: true });
    await cmp("group_week_points", { p_group: G.id, p_from: shift(today, 1) }, null, { sort: true });
    await cmp("dars_progress", { p_user: S1, p_from: shift(today, -1), p_to: shift(today, 9) }, null, { sort: true });
    await cmp("dars_progress", { p_user: T, p_from: today, p_to: today }, null, { sort: true });
    await cmp("assignment_progress", { p_assignment: asg }, T);
    await cmp("assignment_progress", { p_assignment: asg }, A);
    await cmp("assignment_progress", { p_assignment: asg }, S1, { err: true });
    await cmp("assignment_progress", { p_assignment: 999999 }, A, { err: true });
    await cmp("group_weak_topics", { p_group: G.id }, T);
    await cmp("group_weak_topics", { p_group: G.id }, S1, { err: true });
    await cmp("course_pending", {}, null, { sort: true });
  });

  it("open_course_items: yangi kun, takror (bo'sh), juma vazifa +2 kun", async () => {
    await cmp("open_course_items", { p_day: tomorrow }, null, { sort: true });
    await cmp("open_course_items", { p_day: tomorrow });
    await cmp("open_course_items", {}); // standart: bugun — allaqachon ochilgan
    const r = await cmp("open_course_items", { p_day: friday }, null, { sort: true });
    expect((r.d1.data as unknown[]).length).toBe(1);
    await snapEq(`select group_id, title, mode, kind, question_count, written_count, due_at from assignments where course_item_id is not null order by title`);
    await cmp("course_pending", {}, null, { sort: true });
  });

  it("claim_group_quiz / claim_broadcast / claim_nurture — bir marta", async () => {
    const gq = Number(((await P.pg.query(`select id from group_quizzes limit 1`)).rows[0] as { id: number }).id);
    const b = Number(((await P.pg.query(`select id from broadcasts limit 1`)).rows[0] as { id: number }).id);
    expect((await cmp("claim_group_quiz", { p_id: gq, p_secs: 58 })).d1.data).toBe(true);
    expect((await cmp("claim_group_quiz", { p_id: gq, p_secs: 58 })).d1.data).toBeNull();
    expect((await cmp("claim_broadcast", { p_id: b })).d1.data).toBe(true);
    expect((await cmp("claim_broadcast", { p_id: b })).d1.data).toBeNull();
    expect((await cmp("claim_nurture", { p_user: X, p_step: "d1" })).d1.data).toBe(true);
    expect((await cmp("claim_nurture", { p_user: X, p_step: "d1", p_status: "skipped" })).d1.data).toBe(false);
    await cmp("claim_nurture", { p_user: N1, p_step: "d2", p_status: "skipped" });
    await snapEq(`select user_id, step, status from nurture_sends order by step`);
  });

  it("bot: recipients, record_start, user_stats, ads_nurture_due, reengage", async () => {
    for (const slot of ["morning", "evening", "x"]) await cmp("bot_recipients", { p_slot: slot });
    await cmp("bot_record_start", { p_telegram: 5555, p_source: "Ads9", p_ref: "USTOZ1" });
    await cmp("bot_record_start", { p_telegram: 5556, p_source: "yomon manba!", p_ref: "yoq" });
    await cmp("bot_record_start", { p_telegram: 1002, p_source: "ads1", p_ref: "ustoz1" });
    await cmp("bot_record_start", { p_telegram: 1001, p_source: "x", p_ref: "ustoz1" }); // o'zini taklif qila olmaydi
    await snapEq(`select telegram_id, source, referrer, created_at from bot_starts order by telegram_id`);
    for (const tg of [1002, 1003, 424242]) await cmp("bot_user_stats", { p_telegram: tg });
    await cmp("ads_nurture_due", {});
    await cmp("ads_nurture_due", { p_limit: 1 });
    expect((await P.rpc("ads_nurture_due", {})).d1.data).toHaveLength(1); // ads12bb regex'dan o'tmaydi
    await cmp("reengage_candidates", { p_days: 3 });
    await cmp("reengage_candidates", { p_days: 3, p_limit: 0 });
    await cmp("reengage_candidates", { p_days: 1 });
  });

  it("xabarnoma: count / targets", async () => {
    const b = Number(((await P.pg.query(`select id from broadcasts limit 1`)).rows[0] as { id: number }).id);
    for (const s of ["all", "premium", "free", "inactive3", "not_onboarded", "no_diagnostic", "yoq"]) {
      await cmp("broadcast_count", { p_segment: s });
      await cmp("broadcast_targets", { p_segment: s, p_broadcast: null });
    }
    await P.exec(`insert into broadcast_recipients (broadcast_id, user_id, ok) values (?, ?, true)`, [b, S1]);
    await cmp("broadcast_targets", { p_segment: "all", p_broadcast: b, p_limit: 3 });
    await cmp("broadcast_targets", { p_segment: "all", p_broadcast: b, p_limit: null });
  });

  it("link_telegram_profile: faqat app_metadata.telegram_id mos bo'lsa", async () => {
    await cmp("link_telegram_profile", { p_email: "tg777@x.uz", p_telegram_id: 778, p_username: "x" });
    await cmp("link_telegram_profile", { p_email: "nobody@x.uz", p_telegram_id: 777, p_username: "x" });
    const r = await cmp("link_telegram_profile", { p_email: "tg777@X.UZ", p_telegram_id: 777, p_username: "linkbek" });
    expect(r.d1.data).toBe(L);
    await cmp("link_telegram_profile", { p_email: "tg777@x.uz", p_telegram_id: 777, p_username: "yana" }); // o'sha telegram — qayta bog'lanadi
    await snapEq(`select id, telegram_id, telegram_username from profiles where id = ?`, [L]);
    await P.exec(`update profiles set telegram_id = 779 where id = ?`, [L]);
    await cmp("link_telegram_profile", { p_email: "tg777@x.uz", p_telegram_id: 777, p_username: "z" }); // boshqa telegram bog'langan — null
  });

  it("lead_decide", async () => {
    const [l1, l2] = (await P.pg.query(`select id from support_leads order by id`)).rows.map((r) => Number((r as { id: number }).id));
    await cmp("lead_decide", { p_lead: l1, p_by: A, p_status: "yomon", p_text: null }, null, { err: true });
    await cmp("lead_decide", { p_lead: l1, p_by: A, p_status: "edited", p_text: "  Tahrir  " });
    await cmp("lead_decide", { p_lead: l1, p_by: A, p_status: "sent" }); // allaqachon hal — null
    await cmp("lead_decide", { p_lead: l2, p_by: A, p_status: "sent", p_text: "   " });
    await snapEq(`select id, status, sent_text, decided_by from support_leads order by id`);
  });

  it("admin: kanal havolalari, manbalar, kunlik hisobot, statistika, rol, foydalanuvchilar", async () => {
    for (const days of [null, 7]) {
      await cmp("admin_channel_links", { p_admin: A, p_chat: -200, p_days: days }, null, { sort: true });
      await cmp("admin_source_stats", { p_admin: A, p_days: days }, null, { sort: true }); // count(*) desc — tenglar tartibsiz
    }
    await cmp("admin_channel_links", { p_admin: S1, p_chat: -200 });
    await cmp("admin_source_stats", { p_admin: S1 });
    const dr = await P.rpc("admin_daily_report");
    const g = (d: unknown) => { const o = norm(fix(d)) as { sources: unknown }; o.sources = sorted(o.sources); return o; }; // n desc — tenglar tartibsiz
    expect(g(dr.d1.data)).toEqual(g(dr.pg.data));
    await cmp("admin_stats");
    for (const f of ["hammasi", "premium", "bepul", "tugayapti", "bugun", "yoq7", "xodim", "blok"]) await cmp("admin_users", { p_filter: f, p_q: "", p_offset: 0, p_limit: 50 });
    for (const qq of ["ali", "@ustoz", "90123", "yoq", null]) await cmp("admin_users", { p_filter: "hammasi", p_q: qq, p_offset: 0, p_limit: 50 });
    await cmp("admin_users", { p_filter: "hammasi", p_q: "", p_offset: 2, p_limit: 3 });
    await cmp("admin_users", { p_filter: null, p_q: "", p_offset: -5, p_limit: 0 });
    expect((await cmp("admin_set_role", { p_admin: S1, p_user: S2, p_role: "admin" })).d1.data).toBe(false);
    expect((await cmp("admin_set_role", { p_admin: A, p_user: A, p_role: "student" })).d1.data).toBe(false);
    expect((await cmp("admin_set_role", { p_admin: A, p_user: S2, p_role: "teacher" })).d1.data).toBe(true);
    await cmp("admin_set_role", { p_admin: A, p_user: id(999), p_role: "teacher" });
    await cmp("admin_set_role", { p_admin: A, p_user: S2, p_role: "boss" }, null, { err: true });
    await snapEq(`select id, role from profiles where id in (?, ?) order by id`, [A, S2]);
  });

  it("ops: alert claim, client errors, failures, cleanup_logs", async () => {
    await cmp("ops_alert_claim", { p_key: "", p_window_sec: 60 });
    await cmp("ops_alert_claim", { p_key: "k1", p_window_sec: 3600, p_detail: "birinchi" });
    await cmp("ops_alert_claim", { p_key: "k1", p_window_sec: 3600, p_detail: "ikkinchi" });
    await cmp("ops_alert_claim", { p_key: "k1", p_window_sec: 3600 });
    expect((await cmp("ops_alert_claim", { p_key: "k1", p_window_sec: 0, p_detail: "x".repeat(600) })).d1.data).toEqual({ send: true, suppressed: 2 });
    await snapEq(`select key, suppressed, detail from ops_alerts`);
    await cmp("ops_client_errors", { p_now: NOW_ISO });
    await cmp("ops_client_errors", { p_now: "2020-01-01T00:00:00Z" });
    await cmp("ops_recent_failures", { p_since: new Date(Date.now() - 30 * 60_000).toISOString() }, null, { sort: true });
    await cmp("cleanup_logs");
    await cmp("cleanup_logs");
    await snapEq(`select message from client_logs order by id`);
    await snapEq(`select token_hash from bot_logins order by token_hash`);
    await snapEq(`select count(*) n from rate_buckets`);
    await snapEq(`select key from bot_notices order by key`);
  });

  it("e'lonlar: ko'rildi / bosildi (RLS ko'rinishi)", async () => {
    const ids = (await P.pg.query(`select id from announcements order by id`)).rows.map((r) => Number((r as { id: number }).id));
    await cmp("announcements_seen", { p_ids: ids }, null);
    await cmp("announcements_seen", { p_ids: ids }, S1); // bepul: Hammaga + Bepulga
    await cmp("announcements_seen", { p_ids: ids }, S1);
    await cmp("announcements_seen", { p_ids: ids }, S2); // premium: Hammaga + Premiumga
    await cmp("announcements_seen", { p_ids: [ids[2]] }, A); // admin qoralamani ham ko'radi
    await cmp("announcement_click", { p_id: ids[0] }, S1);
    await cmp("announcement_click", { p_id: ids[0] }, S1);
    await cmp("announcement_click", { p_id: ids[1] }, S1); // ko'rinmaydi
    await cmp("announcement_click", { p_id: ids[3] }, X); // yangi qator + bosish
    await cmp("announcement_click", { p_id: ids[0] }, null);
    await snapEq(`select user_id, announcement_id, clicked_at from announcement_seen order by user_id, announcement_id`);
    await snapEq(`select id, views, clicks from announcements order by id`);
  });

  it("decide_report: rad, birinchi qabul mukofot, ikkinchisi yo'q, qayta — done", async () => {
    const [r1, r2, r3] = (await P.pg.query(`select id from reports order by id`)).rows.map((r) => Number((r as { id: number }).id));
    await cmp("decide_report", { p_report: r1, p_admin: S1, p_accept: true });
    await cmp("decide_report", { p_report: 999999, p_admin: R, p_accept: true });
    await cmp("decide_report", { p_report: r3, p_admin: R, p_accept: false });
    expect((await cmp("decide_report", { p_report: r1, p_admin: R, p_accept: true })).d1.data).toMatchObject({ rewarded: true });
    expect((await cmp("decide_report", { p_report: r2, p_admin: A, p_accept: true })).d1.data).toMatchObject({ rewarded: false });
    await cmp("decide_report", { p_report: r1, p_admin: A, p_accept: false });
    await snapEq(`select id, status, rewarded from reports order by id`);
    await snapEq(`select q.status from questions q join reports r on r.question_id = q.id order by r.id`);
    await snapEq(`select user_id, plan, source, starts_at, ends_at from subscriptions where source = 'report'`);
  });

  it("regenerate_free_code / regenerate_invite: format, ruxsat", async () => {
    for (const [fn, n, col] of [["regenerate_free_code", 12, "free_code"], ["regenerate_invite", 10, "invite_code"]] as const) {
      const r = await P.rpc(fn, { p_group: G.id }, T);
      expect(r.pg.data).toMatch(new RegExp(`^[0-9a-f]{${n}}$`));
      expect(r.d1.data).toMatch(new RegExp(`^[0-9a-f]{${n}}$`));
      expect((await P.d1.all(`select ${col} c from groups where id = ?`, [G.id]))[0].c).toBe(r.d1.data);
      await cmp(fn, { p_group: G.id }, S1, { err: true });
      await cmp(fn, { p_group: G.id }, null, { err: true });
      expect((await P.rpc(fn, { p_group: G.id }, A)).d1.error).toBeNull();
    }
  });
});
