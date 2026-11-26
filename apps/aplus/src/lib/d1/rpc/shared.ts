// Ko'p RPC ishlatadigan yordamchilar (Postgres'dagi sql funksiyalarning D1 nusxasi) va umumiy vositalar.
// ctx.uid — Postgres'dagi auth.uid(): kim chaqiryapti (admin klientda null). doyse_as(p_user) o'rniga ctx = { uid: p_user }.
import { NOW } from "../sql";
import type { Row, Sql } from "../types";

export type Ctx = { uid: string | null };

export async function one(sql: Sql, q: string, p: unknown[] = []): Promise<Row | null> {
  return (await sql.all(q, p))[0] ?? null;
}
export const num = (v: unknown) => (v == null ? null : Number(v));
export const bool = (v: unknown) => v === 1 || v === true || v === "1";
export const isUnique = (e: unknown, idx?: string) => e instanceof Error && /UNIQUE constraint/.test(e.message) && (!idx || e.message.includes(idx));
/** Postgres `raise exception` → supabase-js { error } (klient RpcCall xatoni shu ko'rinishga o'giradi) */
export const raise = (msg: string): never => { throw new Error(msg); };

/** uz_today(): Toshkent sanasi (UTC+5, DST yo'q) 'YYYY-MM-DD' */
export const UZ_TODAY = `date(${NOW}, '+5 hours')`;
export const uzToday = (now = Date.now()) => new Date(now + 5 * 3600_000).toISOString().slice(0, 10);

/** public_name: «Ism F.» */
export function publicName(full: string | null | undefined): string {
  const parts = (full ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Ishtirokchi";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${[...parts[1]][0]}.`;
}

/** user_is_premium / is_premium — SQL ifoda (? = user id, 2 marta) */
export const PREMIUM_SQL = `(EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = ? AND ${NOW} BETWEEN s.starts_at AND s.ends_at)
  OR EXISTS (SELECT 1 FROM group_members gm JOIN groups g ON g.id = gm.group_id WHERE gm.user_id = ? AND g.grants_premium = 1))`;
export async function userIsPremium(sql: Sql, user: string | null): Promise<boolean> {
  if (!user) return false;
  return bool((await one(sql, `SELECT ${PREMIUM_SQL} v`, [user, user]))?.v) || doysePremium(sql, user);
}
/** 26.11 (DOY-0027, 3-bosqich «bitta Premium»): DOYSE jadvallari shu D1 bazada — shu Telegram akkauntning DOYSE Premium / sinov (sub)
 *  va VIP (kv ust_/vip_) huquqi to'g'ridan-to'g'ri. premium.sync ko'prigi faqat o'zgarishda yuborardi: 13 kishidan 2 tasi A+ da ko'rinardi.
 *  DOYSE jadvallari yo'q baza (sinov/test) — false. */
export async function doysePremium(sql: Sql, user: string): Promise<boolean> {
  try {
    const t = Date.now();
    return !!(await one(sql, `SELECT 1 v FROM profiles p WHERE p.id = ?1 AND p.telegram_id IS NOT NULL AND (
      EXISTS (SELECT 1 FROM sub s WHERE s.until > ?2 AND s.pk IN (SELECT pk FROM tg_user WHERE tg = p.telegram_id UNION SELECT pk FROM mem WHERE tg = p.telegram_id))
      OR EXISTS (SELECT 1 FROM kv WHERE k = 'ust_' || p.telegram_id AND json_extract(v, '$.vip_until') > ?2)
      OR EXISTS (SELECT 1 FROM kv WHERE k = 'vip_' || p.telegram_id AND json_extract(v, '$.until') > ?2))`, [user, t]));
  } catch {
    return false;
  }
}
/** aplus_own_premium: DOYSE manbasidan kelmagan Premium */
export async function aplusOwnPremium(sql: Sql, user: string): Promise<boolean> {
  return bool((await one(sql, `SELECT (EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = ? AND s.source <> 'doyse' AND ${NOW} BETWEEN s.starts_at AND s.ends_at)
    OR EXISTS (SELECT 1 FROM group_members gm JOIN groups g ON g.id = gm.group_id WHERE gm.user_id = ? AND g.grants_premium = 1)) v`, [user, user]))?.v);
}
export async function myPremiumUntil(sql: Sql, user: string | null): Promise<string | null> {
  if (!user) return null;
  return ((await one(sql, `SELECT max(ends_at) v FROM subscriptions WHERE user_id = ? AND ends_at > ${NOW}`, [user]))?.v as string | null) ?? null;
}

export async function hasPerm(sql: Sql, user: string | null, perm: string): Promise<boolean> {
  if (!user) return false;
  return !!(await one(sql, `SELECT 1 FROM profiles WHERE id = ? AND blocked_at IS NULL AND (role = 'admin' OR EXISTS (SELECT 1 FROM json_each(perms) WHERE value = ?))`, [user, perm]));
}
export async function currentRoleIs(sql: Sql, ctx: Ctx, ...roles: string[]): Promise<boolean> {
  if (!ctx.uid) return false;
  return !!(await one(sql, `SELECT 1 FROM profiles WHERE id = ? AND role IN (${roles.map(() => "?").join(",")})`, [ctx.uid, ...roles]));
}
export async function memberOf(sql: Sql, ctx: Ctx, group: number): Promise<boolean> {
  return !!ctx.uid && !!(await one(sql, `SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?`, [group, ctx.uid]));
}
export async function teaches(sql: Sql, ctx: Ctx, student: string): Promise<boolean> {
  return !!ctx.uid && !!(await one(sql, `SELECT 1 FROM group_members gm JOIN groups g ON g.id = gm.group_id WHERE gm.user_id = ? AND g.teacher_id = ?`, [student, ctx.uid]));
}
export async function canManageGroup(sql: Sql, ctx: Ctx, group: number): Promise<boolean> {
  if (ctx.uid && (await one(sql, `SELECT 1 FROM groups WHERE id = ? AND teacher_id = ?`, [group, ctx.uid]))) return true;
  return currentRoleIs(sql, ctx, "admin");
}

/** add_premium_days: obuna navbatining oxiriga N kun (batch ichida ishlatish uchun bayonot) */
export const addPremiumDaysStmt = (user: string, days: number, source: string) => ({
  sql: `INSERT INTO subscriptions (user_id, plan, starts_at, ends_at, source)
        SELECT ?, 'premium', b, strftime('%Y-%m-%dT%H:%M:%fZ', b, '+' || ? || ' days'), ? FROM (SELECT max(${NOW}, coalesce((SELECT max(ends_at) FROM subscriptions WHERE user_id = ?), ${NOW})) b) WHERE ? > 0`,
  params: [user, days, source, user, days],
});
export async function addPremiumDays(sql: Sql, a: { p_user: string; p_days: number; p_source: string }) {
  const s = addPremiumDaysStmt(a.p_user, Number(a.p_days), a.p_source);
  await sql.run(s.sql, s.params);
  return null;
}
