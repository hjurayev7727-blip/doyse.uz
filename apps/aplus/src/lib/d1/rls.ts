// Postgres RLS siyosatlarining D1 nusxasi (manba: d1/inventory.json → policies, 48 ta; RLS hamma 85 jadvalda yoqilgan).
// Foydalanuvchi klienti (createSupabase, DB=d1) har SELECT/UPDATE/DELETE ga USING, INSERT/UPDATE ga WITH CHECK qo'shadi.
// Siyosati yo'q jadval — Postgres'dagidek hamma narsa rad (admin klient RLS ni chetlab o'tadi).
// Ifodalarda: $t — jadval taxallusi, :uid — auth.uid(). «public» rolidagilar uid null (anon) bo'lsa ham ishlaydi.
import { NOW } from "./sql";

type Cmd = "SELECT" | "INSERT" | "UPDATE" | "DELETE";
type Pol = { cmd: Cmd | "ALL"; anon?: boolean; using?: string; check?: string };

const UID = `$t.user_id = :uid`;
const ADMIN = `EXISTS (SELECT 1 FROM profiles p WHERE p.id = :uid AND p.role = 'admin')`;
const TEACHES = (col: string) => `EXISTS (SELECT 1 FROM group_members gm JOIN groups g ON g.id = gm.group_id WHERE gm.user_id = ${col} AND g.teacher_id = :uid)`;
const MEMBER_OF = (col: string) => `EXISTS (SELECT 1 FROM group_members m WHERE m.group_id = ${col} AND m.user_id = :uid)`;
const TEACHER_OF = (col: string) => `EXISTS (SELECT 1 FROM groups g WHERE g.id = ${col} AND g.teacher_id = :uid)`;
const CAN_MANAGE = (col: string) => `(${TEACHER_OF(col)} OR ${ADMIN})`;
const IS_PREMIUM = `(EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = :uid AND ${NOW} BETWEEN s.starts_at AND s.ends_at)
  OR EXISTS (SELECT 1 FROM group_members gm JOIN groups g ON g.id = gm.group_id WHERE gm.user_id = :uid AND g.grants_premium = 1))`;
const PLAN_AVAILABLE = `(${NOW} < $t.offer_until AND :uid IS NOT NULL AND (
  ($t.offer_contest IS NOT NULL AND EXISTS (SELECT 1 FROM contest_entries e WHERE e.contest_id = $t.offer_contest AND e.user_id = :uid))
  OR ($t.offer_group IS NOT NULL AND EXISTS (SELECT 1 FROM group_members m WHERE m.group_id = $t.offer_group AND m.user_id = :uid))
  OR ($t.offer_trial = 1 AND EXISTS (SELECT 1 FROM profiles p WHERE p.id = :uid AND p.trial_offer_until > ${NOW}))))
  AND ($t.ends_on IS NULL OR ${NOW} < $t.ends_on)`;

export const POLICIES: Record<string, Pol[]> = {
  announcement_seen: [
    { cmd: "INSERT", check: `${UID} AND EXISTS (SELECT 1 FROM announcements a WHERE a.id = $t.announcement_id)` },
    { cmd: "SELECT", using: UID },
    { cmd: "UPDATE", using: UID, check: UID },
  ],
  announcements: [
    { cmd: "ALL", using: ADMIN, check: ADMIN },
    { cmd: "SELECT", using: `${ADMIN} OR ($t.status = 'active' AND $t.starts_at <= ${NOW} AND ($t.ends_at IS NULL OR $t.ends_at > ${NOW}) AND ($t.audience = 'all' OR (($t.audience = 'premium') = ${IS_PREMIUM})))` },
  ],
  app_settings: [{ cmd: "SELECT", using: `$t.key = 'manual_payment'` }],
  articles: [{ cmd: "SELECT", using: "1" }],
  assignments: [
    { cmd: "SELECT", using: `${MEMBER_OF("$t.group_id")} OR ${TEACHER_OF("$t.group_id")}` },
    { cmd: "ALL", using: TEACHER_OF("$t.group_id"), check: TEACHER_OF("$t.group_id") },
  ],
  attempt_answers: [{ cmd: "SELECT", using: `EXISTS (SELECT 1 FROM attempts a WHERE a.id = $t.attempt_id AND (a.user_id = :uid OR ${TEACHES("a.user_id")})
    AND (a.mode <> 'contest' OR EXISTS (SELECT 1 FROM contest_entries e JOIN contests c ON c.id = e.contest_id WHERE e.attempt_id = a.id AND c.finalized = 1)))` }],
  attempts: [{ cmd: "SELECT", using: `${UID} OR ${TEACHES("$t.user_id")}` }],
  badges: [{ cmd: "SELECT", anon: true, using: "1" }],
  care_question_votes: [{ cmd: "SELECT", anon: true, using: UID }],
  contest_entries: [{ cmd: "SELECT", using: UID }],
  contests: [{ cmd: "SELECT", anon: true, using: "1" }],
  course_items: [{ cmd: "SELECT", using: "1" }],
  course_plans: [{ cmd: "SELECT", using: "1" }],
  daily_usage: [{ cmd: "SELECT", using: UID }],
  documents: [{ cmd: "SELECT", anon: true, using: "1" }],
  duels: [{ cmd: "SELECT", anon: true, using: `$t.creator = :uid OR $t.opponent = :uid` }],
  exam_templates: [{ cmd: "SELECT", anon: true, using: `$t.is_active = 1` }],
  friend_codes: [{ cmd: "SELECT", anon: true, using: UID }],
  friendships: [{ cmd: "SELECT", anon: true, using: `$t.a = :uid OR $t.b = :uid` }],
  group_courses: [{ cmd: "SELECT", using: CAN_MANAGE("$t.group_id") }],
  group_members: [
    { cmd: "DELETE", using: `${UID} OR ${TEACHER_OF("$t.group_id")}` },
    { cmd: "SELECT", using: `${UID} OR ${TEACHER_OF("$t.group_id")}` },
  ],
  group_requests: [{ cmd: "SELECT", using: `${UID} OR ${CAN_MANAGE("$t.group_id")}` }],
  groups: [
    { cmd: "DELETE", using: `$t.teacher_id = :uid` },
    { cmd: "SELECT", using: `$t.teacher_id = :uid OR ${MEMBER_OF("$t.id")}` },
    { cmd: "UPDATE", using: `$t.teacher_id = :uid`, check: `$t.teacher_id = :uid` },
    { cmd: "INSERT", check: `$t.teacher_id = :uid AND EXISTS (SELECT 1 FROM profiles p WHERE p.id = :uid AND p.role IN ('teacher', 'admin'))` },
  ],
  materials: [{ cmd: "SELECT", using: `$t.status = 'published' AND ($t.is_premium = 0 OR ${IS_PREMIUM})` }],
  mock_variants: [{ cmd: "SELECT", using: `$t.is_active = 1` }],
  payments: [{ cmd: "SELECT", using: UID }],
  plans: [{ cmd: "SELECT", anon: true, using: `$t.is_active = 1 AND ($t.offer_until IS NULL OR ${PLAN_AVAILABLE})` }],
  profiles: [
    { cmd: "SELECT", using: `$t.id = :uid OR ${TEACHES("$t.id")} OR ${ADMIN}` },
    { cmd: "UPDATE", using: `$t.id = :uid`, check: `$t.id = :uid` },
  ],
  questions: [{ cmd: "SELECT", using: `$t.status = 'published' AND EXISTS (SELECT 1 FROM attempts a WHERE a.user_id = :uid AND EXISTS (SELECT 1 FROM json_each(a.question_ids) j WHERE j.value = $t.id))` }],
  reports: [{ cmd: "INSERT", check: UID }, { cmd: "SELECT", using: UID }],
  review_queue: [{ cmd: "SELECT", using: UID }],
  spec_sections: [{ cmd: "SELECT", anon: true, using: "1" }],
  subscriptions: [{ cmd: "SELECT", using: UID }],
  topic_skill: [{ cmd: "SELECT", using: `${UID} OR ${TEACHES("$t.user_id")}` }],
  topics: [{ cmd: "SELECT", anon: true, using: "1" }],
  user_badges: [{ cmd: "SELECT", using: `${UID} OR ${TEACHES("$t.user_id")}` }],
  variant_unlocks: [{ cmd: "SELECT", anon: true, using: UID }],
  weekly_reports: [{ cmd: "SELECT", using: UID }],
};

/**
 * Jadval va amal uchun SQL shart (permissive siyosatlar OR bilan). Siyosat yo'q → "0" (rad).
 * kind: "using" (SELECT/UPDATE/DELETE qatorlari) yoki "check" (INSERT/UPDATE dan keyingi qator).
 */
export function rlsCond(table: string, cmd: Cmd, kind: "using" | "check", alias: string, uid: string | null): { sql: string; params: unknown[] } {
  const parts: string[] = [];
  for (const p of POLICIES[table] ?? []) {
    if (p.cmd !== cmd && p.cmd !== "ALL") continue;
    if (!uid && !p.anon) continue;
    // Postgres: UPDATE siyosatida WITH CHECK bo'lmasa USING ishlatiladi
    const e = kind === "using" ? p.using : (p.check ?? (cmd === "UPDATE" ? p.using : undefined));
    if (e) parts.push(`(${e})`);
  }
  if (!parts.length) return { sql: "0", params: [] };
  const params: unknown[] = [];
  const sql = parts.join(" OR ").replace(/\$t\b/g, alias).replace(/:uid\b/g, () => { params.push(uid); return "?"; });
  return { sql: `(${sql})`, params };
}
