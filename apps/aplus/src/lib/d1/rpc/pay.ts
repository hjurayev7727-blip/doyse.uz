// To'lov, Premium, chegirma eslatmalari va referal RPC larining D1 nusxasi (Postgres plpgsql/sql bilan bir xil tekshiruv va javob shakli).
// «select … for update» o'rniga: o'qish → hisoblash → bitta batch, boshida assertStmt bilan holat qayta tekshiriladi.
// Trigger ta'sirlari (referal mukofoti, refund void, guruh so'rovini rad etish, plan ends_on, doyse claim) 0002_triggers.sql da.
import type { RpcFn } from "../client";
import { assertStmt, guardClear, iso, NOW } from "../sql";
import type { Row, Sql, Stmt } from "../types";
import { addMonthsSql, discountCodeFor, discounted, groupOption, planAvailable, premiumCredit } from "./money";
import { addPremiumDaysStmt, bool, hasPerm, isUnique, num, one, raise, UZ_TODAY, userIsPremium } from "./shared";

type A = Record<string, unknown>;
const S = (v: unknown) => (v == null ? null : String(v));
/** now() ± interval (SQLite modifikatori, masalan '-24 hours') */
const ago = (mod: string) => `strftime('%Y-%m-%dT%H:%M:%fZ','now','${mod}')`;
/** Postgres left(s, n) — belgilar bo'yicha */
const left = (s: unknown, n: number) => (s == null ? null : [...String(s)].slice(0, n).join(""));
/** Postgres round(numeric): yarim noldan uzoqqa */
const pgRound = (x: number) => Math.sign(x) * Math.round(Math.abs(x));
/** split_part(expr, sep, 1) */
const part1 = (expr: string, sep: string) => `(CASE WHEN instr(${expr}, '${sep}') > 0 THEN substr(${expr}, 1, instr(${expr}, '${sep}') - 1) ELSE ${expr} END)`;
/** greatest(now(), coalesce(max(ends_at), now())) — obuna navbatining oxiri (? = user) */
const SUBS_END = `max(${NOW}, coalesce((SELECT max(ends_at) FROM subscriptions WHERE user_id = ?), ${NOW}))`;
/** consume_premium_credit */
const consumeCreditStmts = (user: string): Stmt[] => [
  { sql: `DELETE FROM subscriptions WHERE user_id = ? AND source = 'payment' AND plan <> 'guruh' AND starts_at > ${NOW}`, params: [user] },
  { sql: `UPDATE subscriptions SET ends_at = ${NOW} WHERE user_id = ? AND source = 'payment' AND plan <> 'guruh' AND ends_at > ${NOW}`, params: [user] },
];
/** guruh a'zoligi: yangi — now + oy; bor — greatest(now, paid_until) + oy (groupExpr — guruh id SQL ifodasi) */
const memberUpsert = (groupExpr: string, user: string, months: number, params: unknown[]): Stmt => ({
  sql: `INSERT INTO group_members (group_id, user_id, paid_until) SELECT ${groupExpr}, ?, ${addMonthsSql(NOW, months)} WHERE ${groupExpr} IS NOT NULL
        ON CONFLICT (group_id, user_id) DO UPDATE SET paid_until = ${addMonthsSql(`max(${NOW}, coalesce(group_members.paid_until, ${NOW}))`, months)}, expiry_notified_at = NULL`,
  params: [...params, user, ...params],
});
const clearDiscount = `UPDATE profiles SET discount_code = NULL, discount_pct = NULL, discount_scope = NULL, discount_until = NULL WHERE id = ? AND discount_code = ?`;
const isAdmin = async (sql: Sql, u: unknown) => u != null && !!(await one(sql, `SELECT 1 FROM profiles WHERE id = ? AND role = 'admin'`, [u]));
const isGuard = (e: unknown) => e instanceof Error && /d1_guard|CHECK constraint failed: ok = 1/.test(e.message);

const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const rand = (abc: string, n: number) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => abc[x % abc.length]).join("");

/** public.checkout_open (p — profiles alias) */
const CHECKOUT_OPEN = (p: string) => `(${p}.checkout_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM payments y WHERE y.user_id = ${p}.id AND y.status IN ('pending', 'paid') AND y.created_at >= ${p}.checkout_at)
  AND NOT (${p}.checkout_kind = 'dars' AND EXISTS (SELECT 1 FROM group_members m WHERE m.user_id = ${p}.id AND CAST(m.group_id AS TEXT) = ${part1(`${p}.checkout_ref`, ":")})))`;

// ---------------- chek tasdiqlash / rad / qaytarish ----------------

async function payAllowed(sql: Sql, admin: unknown, p: Row | null) {
  if (await hasPerm(sql, admin as string | null, "payments")) return true;
  return p?.group_request_id != null && !!(await one(sql,
    `SELECT 1 FROM group_requests r JOIN groups g ON g.id = r.group_id WHERE r.id = ? AND g.teacher_id = ?`, [p.group_request_id, admin]));
}

async function approvePayment(sql: Sql, a: A): Promise<Row> {
  const p = await one(sql, `SELECT * FROM payments WHERE id = ?`, [a.p_payment]);
  if (!(await payAllowed(sql, a.p_admin, p))) return { ok: false, reason: "forbidden" };
  if (!p) return { ok: false, reason: "not_found" };
  if (p.status === "paid") return { ok: true, already: true };
  if (p.status !== "pending") return { ok: false, reason: "status" };
  const user = String(p.user_id), months = Number(p.months), req = p.group_request_id;
  const plan = p.plan_code ?? (req != null ? "guruh" : "premium");
  const stmts: Stmt[] = [assertStmt(`(SELECT status FROM payments WHERE id = ?) = 'pending'`, [p.id])];
  if (req != null && Number(p.credit_uzs ?? 0) > 0) stmts.push(...consumeCreditStmts(user));
  const subIdx = stmts.length;
  stmts.push(
    { sql: `INSERT INTO subscriptions (user_id, plan, starts_at, ends_at, source, payment_id)
            SELECT ?, ?, b, ${addMonthsSql("b", months)}, 'payment', ? FROM (SELECT ${SUBS_END} b) RETURNING ${addMonthsSql("starts_at", months)} AS e`,
      params: [user, plan, p.id, user] },
    { sql: `UPDATE payments SET status = 'paid', paid_at = ${NOW}, reviewed_by = ? WHERE id = ?`, params: [a.p_admin, p.id] },
  );
  if (p.promo_code != null) stmts.push({ sql: clearDiscount, params: [user, p.promo_code] });
  if (req != null) {
    stmts.push(
      { sql: `UPDATE group_requests SET status = 'joined', decided_at = ${NOW} WHERE id = ?`, params: [req] },
      memberUpsert(`(SELECT group_id FROM group_requests WHERE id = ?)`, user, months, [req]),
    );
  }
  let res: Row[][];
  try {
    res = await sql.batch([...stmts, guardClear]);
  } catch (e) {
    if (isGuard(e)) return approvePayment(sql, a); // holat o'zgardi — qayta o'qib javob
    throw e;
  }
  const gid = req != null ? num((await one(sql, `SELECT group_id FROM group_requests WHERE id = ?`, [req]))?.group_id) : null;
  return { ok: true, already: false, ends_at: res[subIdx][0]?.e ?? null, group_id: gid };
}

async function rejectPayment(sql: Sql, a: A): Promise<Row> {
  const p = await one(sql, `SELECT * FROM payments WHERE id = ?`, [a.p_payment]);
  if (!(await payAllowed(sql, a.p_admin, p))) return { ok: false, reason: "forbidden" };
  if (!p) return { ok: false, reason: "not_found" };
  if (p.status !== "pending") return { ok: false, reason: "status" };
  const stmts: Stmt[] = [
    assertStmt(`(SELECT status FROM payments WHERE id = ?) = 'pending'`, [p.id]),
    { sql: `UPDATE payments SET status = 'rejected', reviewed_by = ?, reject_reason = ? WHERE id = ?`, params: [a.p_admin, left(a.p_reason, 500), p.id] },
  ];
  if (p.group_request_id != null) stmts.push({ sql: `UPDATE group_requests SET status = 'rejected', decided_at = ${NOW} WHERE id = ?`, params: [p.group_request_id] });
  try {
    await sql.batch([...stmts, guardClear]);
  } catch (e) {
    if (isGuard(e)) return rejectPayment(sql, a);
    throw e;
  }
  return { ok: true };
}

async function refundPayment(sql: Sql, a: A): Promise<Row> {
  if (!(await hasPerm(sql, a.p_admin as string | null, "payments"))) return { ok: false, reason: "forbidden" };
  const p = await one(sql, `SELECT * FROM payments WHERE id = ?`, [a.p_payment]);
  if (!p) return { ok: false, reason: "not_found" };
  if (p.status !== "paid") return { ok: false, reason: "status" };
  const gid = p.group_request_id != null ? num((await one(sql, `SELECT group_id FROM group_requests WHERE id = ?`, [p.group_request_id]))?.group_id) : null;
  const stmts: Stmt[] = [
    assertStmt(`(SELECT status FROM payments WHERE id = ?) = 'paid'`, [p.id]),
    { sql: `UPDATE payments SET status = 'refunded', reviewed_by = ?, reject_reason = ? WHERE id = ?`, params: [a.p_admin, left(a.p_reason, 500), p.id] },
    { sql: `DELETE FROM subscriptions WHERE payment_id = ? AND starts_at > ${NOW}`, params: [p.id] },
    { sql: `UPDATE subscriptions SET ends_at = ${NOW} WHERE payment_id = ? AND ends_at > ${NOW}`, params: [p.id] },
  ];
  if (p.group_request_id != null) stmts.push({ sql: `DELETE FROM group_members WHERE group_id = ? AND user_id = ?`, params: [gid, p.user_id] });
  try {
    await sql.batch([...stmts, guardClear]);
  } catch (e) {
    if (isGuard(e)) return refundPayment(sql, a);
    throw e;
  }
  return { ok: true, user_id: p.user_id, group_id: gid };
}

async function markFakePayment(sql: Sql, a: A): Promise<Row> {
  if (!(await isAdmin(sql, a.p_admin))) return { ok: false, reason: "forbidden" };
  const pay = await one(sql, `SELECT * FROM payments WHERE id = ?`, [a.p_payment]);
  if (!pay || pay.status === "paid") return { ok: false, reason: "status" };
  if (bool(pay.fake)) return { ok: false, reason: "done" };
  let res: Row[][];
  try {
    res = await sql.batch([
      assertStmt(`(SELECT status <> 'paid' AND fake = 0 FROM payments WHERE id = ?)`, [pay.id]),
      { sql: `UPDATE payments SET fake = 1, status = 'rejected', reviewed_by = coalesce(reviewed_by, ?), reject_reason = coalesce(reject_reason, 'Soxta chek') WHERE id = ?`, params: [a.p_admin, pay.id] },
      { sql: `UPDATE profiles SET fake_receipts = fake_receipts + 1 WHERE id = ? RETURNING fake_receipts`, params: [pay.user_id] },
      guardClear,
    ]);
  } catch (e) {
    if (isGuard(e)) return markFakePayment(sql, a);
    throw e;
  }
  return { ok: true, user_id: pay.user_id, fakes: num(res[2][0]?.fake_receipts) };
}

// ---------------- Stars / Payme buyurtmalari ----------------

async function recordStarsPayment(sql: Sql, a: A): Promise<Row> {
  const user = String(a.p_user), kind = a.p_kind, ref = S(a.p_ref), charge = S(a.p_charge);
  const PAY = `(SELECT id FROM payments WHERE provider = 'stars' AND external_id = ?)`;
  const existing = await one(sql, `SELECT id FROM payments WHERE provider = 'stars' AND external_id = ?`, [charge]);
  if (existing) return { ok: true, already: true, payment_id: num(existing.id) };

  let amount: number, months: number, planCode: string | null = null, credit = 0;
  const stmts: Stmt[] = [];
  if (kind === "group") {
    if (!(await one(sql, `SELECT 1 FROM groups WHERE id = ?`, [a.p_group]))) return { ok: false, reason: "group" };
    const opt = await groupOption(sql, Number(a.p_group), String(ref));
    if (!opt) return { ok: false, reason: "option" };
    amount = await discounted(sql, user, Math.trunc(Number(opt.price_uzs)), "dars");
    credit = Math.min(await premiumCredit(sql, user), amount);
    amount -= credit;
    months = Math.trunc(Number(opt.months));
    const p = await one(sql, `SELECT coalesce(nullif(full_name, ''), 'Stars') n, coalesce(phone, '+0000000') ph FROM profiles WHERE id = ?`, [user]);
    stmts.push({ sql: `INSERT INTO group_requests (user_id, group_id, full_name, phone, option_code, status, decided_at) VALUES (?, ?, ?, ?, ?, 'joined', ${NOW})`,
      params: [user, a.p_group, left(p?.n, 120), left(p?.ph, 20), ref] });
  } else if (kind === "plan") {
    const pl = await one(sql, `SELECT * FROM plans WHERE code = ?`, [ref]);
    if (!pl) return { ok: false, reason: "plan" };
    amount = await discounted(sql, user, Number(pl.price_uzs), "premium");
    months = Number(pl.months);
    planCode = String(pl.code);
  } else return { ok: false, reason: "kind" };

  const promo = await discountCodeFor(sql, user, kind === "group" ? "dars" : "premium");
  const group = kind === "group";
  stmts.push(
    { sql: `INSERT INTO payments (user_id, provider, amount_uzs, months, status, external_id, plan_code, group_request_id, paid_at, promo_code, credit_uzs)
            VALUES (?, 'stars', ?, ?, 'paid', ?, ?, ${group ? "last_insert_rowid()" : "NULL"}, ${NOW}, ?, ?)`,
      params: [user, amount, months, charge, planCode, promo, credit === 0 ? null : credit] },
  );
  if (promo != null) stmts.push({ sql: clearDiscount, params: [user, promo] });
  if (group) {
    stmts.push(
      { sql: `UPDATE group_requests SET payment_id = ${PAY} WHERE id = (SELECT group_request_id FROM payments WHERE id = ${PAY})`, params: [charge, charge] },
      memberUpsert("?", user, months, [a.p_group]),
    );
  }
  if (credit > 0) stmts.push(...consumeCreditStmts(user));
  stmts.push({ sql: `INSERT INTO subscriptions (user_id, plan, starts_at, ends_at, source, payment_id)
                     SELECT ?, ?, b, ${addMonthsSql("b", months)}, 'payment', ${PAY} FROM (SELECT ${SUBS_END} b)`,
    params: [user, planCode ?? "guruh", charge, user] });
  await sql.batch(stmts);
  const pay = await one(sql, `SELECT id, group_request_id FROM payments WHERE provider = 'stars' AND external_id = ?`, [charge]);
  return { ok: true, already: false, payment_id: num(pay?.id), request_id: num(pay?.group_request_id), stars: a.p_stars ?? null };
}

async function insertOrder(sql: Sql, cols: string, vals: unknown[]): Promise<string> {
  for (let i = 0; ; i++) {
    const code = "A" + rand(ABC, 9);
    try {
      await sql.run(`INSERT INTO payme_orders (code, ${cols}) VALUES (?, ${vals.map(() => "?").join(", ")})`, [code, ...vals]);
      return code;
    } catch (e) {
      if (!isUnique(e, "payme_orders.code") || i > 5) throw e;
    }
  }
}
const OLD_ORDER = `AND o.status = 'new' AND o.amount_uzs = ? AND o.created_at > ${ago("-12 hours")}
  AND NOT EXISTS (SELECT 1 FROM payme_transactions t WHERE t.order_code = o.code) ORDER BY o.created_at DESC LIMIT 1`;

async function createPaymeOrder(sql: Sql, a: A): Promise<Row> {
  const pl = await one(sql, `SELECT * FROM plans WHERE code = ? AND is_active = 1`, [a.p_plan]);
  if (!pl || !(await planAvailable(sql, String(a.p_plan), (a.p_user as string | null) ?? null))) return { ok: false, reason: "plan" };
  const old = await one(sql, `SELECT o.code FROM payme_orders o WHERE o.user_id = ? AND o.plan_code = ? ${OLD_ORDER}`, [a.p_user, pl.code, pl.price_uzs]);
  const code = old ? String(old.code) : await insertOrder(sql, "user_id, plan_code, months, amount_uzs", [a.p_user, pl.code, pl.months, pl.price_uzs]);
  return { ok: true, code, amount_uzs: num(pl.price_uzs) };
}

async function createPaymeBookOrder(sql: Sql, a: A): Promise<Row> {
  if (a.p_amount != null && Number(a.p_amount) < 1000) return { ok: false, reason: "amount" };
  const old = await one(sql, `SELECT o.code FROM payme_orders o WHERE o.user_id = ? AND o.kind = 'book' AND o.book_code = ? AND o.book_variant = ? ${OLD_ORDER}`,
    [a.p_user, a.p_book, a.p_variant, a.p_amount]);
  const code = old ? String(old.code) : await insertOrder(sql, "user_id, kind, book_code, book_variant, amount_uzs", [a.p_user, "book", a.p_book, a.p_variant, a.p_amount]);
  return { ok: true, code, amount_uzs: a.p_amount ?? null };
}

// ---------------- promo, sinov, checkout eslatmalari ----------------

async function redeemPromo(sql: Sql, a: A): Promise<Row> {
  const code = String(a.p_code ?? "").replace(/^ +| +$/g, "").toUpperCase();
  const c = await one(sql, `SELECT * FROM promo_codes WHERE code = ?`, [code]);
  if (!c || !bool(c.active)) return { ok: false, reason: "not_found" };
  if (c.expires_at != null && String(c.expires_at) < iso()) return { ok: false, reason: "expired" };
  if (await one(sql, `SELECT 1 FROM promo_redemptions WHERE code = ? AND user_id = ?`, [c.code, a.p_user])) return { ok: false, reason: "already" };
  if (c.max_uses != null && Number(c.used) >= Number(c.max_uses)) return { ok: false, reason: "used_up" };
  const discount = c.kind === "discount";
  const in7 = ago("+7 days");
  try {
    await sql.batch([
      assertStmt(`(SELECT used FROM promo_codes WHERE code = ?) = ?`, [c.code, c.used]),
      { sql: `INSERT INTO promo_redemptions (code, user_id) VALUES (?, ?)`, params: [c.code, a.p_user] },
      { sql: `UPDATE promo_codes SET used = used + 1 WHERE code = ?`, params: [c.code] },
      discount
        ? { sql: `UPDATE profiles SET discount_code = ?, discount_pct = ?, discount_scope = ?, discount_until = min(coalesce(?, ${in7}), ${in7}) WHERE id = ?`,
          params: [c.code, c.pct, c.scope, c.expires_at, a.p_user] }
        : addPremiumDaysStmt(String(a.p_user), Number(c.days), "promo"),
      guardClear,
    ]);
  } catch (e) {
    // parallel ishlatish: Postgres'da qator qulfi kutib, keyin «already»/«used_up» qaytaradi
    if (isGuard(e) || isUnique(e, "promo_redemptions")) return redeemPromo(sql, a);
    throw e;
  }
  return discount ? { ok: true, kind: "discount", pct: num(c.pct), scope: c.scope } : { ok: true, kind: "days", days: num(c.days) };
}

async function startTrial(sql: Sql, a: A): Promise<Row> {
  const p = await one(sql, `SELECT trial_used_at FROM profiles WHERE id = ?`, [a.p_user]);
  if (!p) return { ok: false, reason: "not_found" };
  if (p.trial_used_at != null) return { ok: false, reason: "used" };
  if (await userIsPremium(sql, String(a.p_user))) return { ok: false, reason: "premium" };
  const now = Date.now(), ends = iso(now + 3 * 86_400_000);
  try {
    await sql.batch([
      assertStmt(`(SELECT trial_used_at IS NULL FROM profiles WHERE id = ?)`, [a.p_user]),
      { sql: `INSERT INTO subscriptions (user_id, plan, starts_at, ends_at, source) VALUES (?, 'trial', ?, ?, 'trial')`, params: [a.p_user, iso(now), ends] },
      { sql: `UPDATE profiles SET trial_used_at = ?, trial_notice = NULL WHERE id = ?`, params: [iso(now), a.p_user] },
      guardClear,
    ]);
  } catch (e) {
    if (isGuard(e)) return startTrial(sql, a);
    throw e;
  }
  return { ok: true, ends_at: ends };
}

async function markCheckout(sql: Sql, a: A) {
  await sql.run(`UPDATE profiles SET checkout_at = ${NOW}, checkout_kind = ?, checkout_ref = ?, checkout_via = ?
    WHERE id = ? AND ? IN ('premium', 'dars') AND ? IN ('bot', 'card', 'payme', 'stars')`,
  [a.p_kind, left(a.p_ref, 64), a.p_via, a.p_user, a.p_kind, a.p_via]);
  return null;
}

async function claimPayNudge(sql: Sql, a: A): Promise<Row> {
  const p = await one(sql, `SELECT p.*, ${CHECKOUT_OPEN("p")} AS open FROM profiles p WHERE p.id = ?`, [a.p_user]);
  if (!p || p.checkout_at == null || (a.p_step !== "1h" && a.p_step !== "24h") || !bool(p.open)) return { ok: false };
  const col = a.p_step === "1h" ? "pay_nudge_1h_at" : "pay_nudge_24h_at";
  if (p[col] != null && String(p[col]) >= String(p.checkout_at)) return { ok: false };
  // qayta tekshiruv: shu checkout uchun boshqa jarayon eslatmani olib ulgurmagan
  const same = assertStmt(`(SELECT checkout_at = ? AND ${col} IS ? FROM profiles WHERE id = ?)`, [p.checkout_at, p[col], a.p_user]);
  const nudge: Stmt = { sql: `UPDATE profiles SET ${col} = ${NOW} WHERE id = ?`, params: [a.p_user] };
  const offer = a.p_step === "24h" && p.comeback_offer_at == null
    && (p.discount_code == null || p.discount_until == null || String(p.discount_until) <= iso());
  const until = iso(Date.now() + 86_400_000);
  try {
    await sql.batch([same, nudge,
      ...(offer ? [{ sql: `UPDATE profiles SET discount_code = 'QAYT10', discount_pct = 10, discount_scope = ?, discount_until = ?, comeback_offer_at = ${NOW} WHERE id = ?`,
        params: [p.checkout_kind, until, a.p_user] }] : []),
      guardClear]);
  } catch (e) {
    if (isGuard(e)) return claimPayNudge(sql, a);
    throw e;
  }
  return offer ? { ok: true, offer: true, pct: 10, until } : { ok: true, offer: false };
}

const lim = (v: unknown, max: number) => Math.max(1, Math.min(v == null ? max : Number(v), max));

async function payNudgeDue(sql: Sql, a: A) {
  const rows = await sql.all(`
    WITH c AS (
      SELECT p.*, CASE WHEN p.checkout_at <= ${ago("-24 hours")} THEN '24h' ELSE '1h' END AS st FROM profiles p
       WHERE p.checkout_at IS NOT NULL AND p.checkout_at <= ${ago("-1 hours")} AND p.checkout_at > ${ago("-72 hours")}
         AND p.telegram_id IS NOT NULL AND p.bot_enabled = 1 AND p.blocked_at IS NULL AND coalesce(p.fake_receipts, 0) = 0
         AND ${CHECKOUT_OPEN("p")})
    SELECT c.id AS user_id, c.telegram_id, c.full_name, c.st AS step, c.checkout_kind AS kind, c.checkout_ref AS ref, c.checkout_via AS via,
      CASE WHEN c.checkout_kind = 'premium' THEN (SELECT pl.title FROM plans pl WHERE pl.code = c.checkout_ref)
           ELSE (SELECT g.name FROM groups g WHERE CAST(g.id AS TEXT) = ${part1("c.checkout_ref", ":")}) END AS title,
      CASE WHEN c.checkout_kind = 'premium' THEN (SELECT pl.price_uzs FROM plans pl WHERE pl.code = c.checkout_ref) END AS price,
      (c.st = '24h' AND c.comeback_offer_at IS NULL AND (c.discount_until IS NULL OR c.discount_until <= ${NOW} OR c.discount_code IS NULL)) AS offer
    FROM c
    WHERE (c.st = '1h' AND (c.pay_nudge_1h_at IS NULL OR (c.pay_nudge_1h_at < c.checkout_at AND c.pay_nudge_1h_at < ${ago("-3 days")})))
       OR (c.st = '24h' AND (c.pay_nudge_24h_at IS NULL OR (c.pay_nudge_24h_at < c.checkout_at AND c.pay_nudge_24h_at < ${ago("-3 days")}))
           AND (c.pay_nudge_1h_at IS NULL OR c.pay_nudge_1h_at < c.checkout_at OR c.pay_nudge_1h_at <= ${ago("-6 hours")}))
    ORDER BY c.checkout_at LIMIT ?`, [lim(a.p_limit, 200)]);
  const out = [];
  for (const { price, offer, ...r } of rows) {
    out.push({ ...r, price_uzs: price == null ? null : await discounted(sql, String(r.user_id), Number(price), "premium"), offer: offer == null ? null : bool(offer) });
  }
  return out;
}

async function discountEndingDue(sql: Sql, a: A) {
  return sql.all(`SELECT p.id AS user_id, p.telegram_id, p.full_name, p.discount_code AS code, p.discount_pct AS pct, p.discount_scope AS scope, p.discount_until AS until
    FROM profiles p
    WHERE p.discount_code IS NOT NULL AND p.discount_pct > 0 AND p.discount_until > ${NOW} AND p.discount_until <= ${ago("+3 hours")}
      AND p.discount_reminded_until IS NOT p.discount_until
      AND p.telegram_id IS NOT NULL AND p.bot_enabled = 1 AND p.blocked_at IS NULL AND coalesce(p.fake_receipts, 0) = 0
      AND NOT (coalesce(p.discount_scope, 'all') = 'premium' AND EXISTS (
        SELECT 1 FROM group_members m JOIN groups g ON g.id = m.group_id WHERE m.user_id = p.id AND g.grants_premium = 1))
    ORDER BY p.discount_until LIMIT ?`, [lim(a.p_limit, 200)]);
}

async function claimDiscountReminder(sql: Sql, a: A) {
  const r = await sql.run(`UPDATE profiles SET discount_reminded_until = discount_until
    WHERE id = ? AND discount_code IS NOT NULL AND discount_until > ${NOW} AND discount_until <= ${ago("+3 hours")}
      AND discount_reminded_until IS NOT discount_until`, [a.p_user]);
  return r.changes > 0;
}

async function endExpiredSales(sql: Sql) {
  const r = await sql.run(`UPDATE plans SET price_uzs = list_price_uzs, sale_until = NULL
    WHERE sale_until IS NOT NULL AND sale_until <= ${NOW} AND list_price_uzs IS NOT NULL`);
  return r.changes;
}

// ---------------- DOYSE Premium ----------------

async function doysePremiumSet(sql: Sql, a: A): Promise<Row> {
  const tg = a.p_tg == null ? null : Number(a.p_tg);
  const plan = a.p_plan, cut = bool(a.p_cut);
  if (tg == null || tg <= 0 || a.p_until == null || !["premium", "vip", "trial"].includes(String(plan))) raise("doyse_premium_set: arg");
  const until = iso(new Date(String(a.p_until)));
  const now = iso();
  const u = await one(sql, `SELECT id FROM profiles WHERE telegram_id = ?`, [tg]);
  if (!u) {
    if (!cut && until <= now) return { ok: true, noop: true };
    const r = await sql.all(`INSERT INTO doyse_premium_pending AS d (telegram_id, plan, ends_at, ref) VALUES (?, ?, ?, ?)
      ON CONFLICT (telegram_id) DO UPDATE SET
        ends_at = CASE WHEN ? THEN excluded.ends_at ELSE max(d.ends_at, excluded.ends_at) END,
        plan = CASE WHEN ? OR excluded.ends_at >= d.ends_at THEN excluded.plan ELSE d.plan END,
        ref = coalesce(excluded.ref, d.ref), updated_at = ${NOW}
      RETURNING ends_at`, [tg, plan, until, a.p_ref ?? null, cut ? 1 : 0, cut ? 1 : 0]);
    return { ok: true, pending: true, ends_at: r[0]?.ends_at ?? null };
  }
  let e: unknown = null;
  if (cut) {
    const r = await sql.all(`UPDATE subscriptions SET ends_at = max(?, starts_at), plan = ? WHERE user_id = ? AND source = 'doyse' RETURNING ends_at`, [until, plan, u.id]);
    e = r[0]?.ends_at ?? null;
  } else if (until > now) {
    const res = await sql.batch([
      { sql: `INSERT INTO subscriptions AS s (user_id, plan, starts_at, ends_at, source) VALUES (?, ?, ${NOW}, ?, 'doyse')
              ON CONFLICT (user_id) WHERE source = 'doyse' DO UPDATE SET
                ends_at = max(s.ends_at, excluded.ends_at),
                plan = CASE WHEN excluded.ends_at >= s.ends_at THEN excluded.plan ELSE s.plan END
              RETURNING ends_at`, params: [u.id, plan, until] },
      // sinov — bitta (A+ diagnostika sinovi qayta berilmaydi)
      ...(plan === "trial" ? [{ sql: `UPDATE profiles SET trial_used_at = coalesce(trial_used_at, ${NOW}) WHERE id = ?`, params: [u.id] }] : []),
    ]);
    e = res[0][0]?.ends_at ?? null;
  }
  return { ok: true, ends_at: e };
}

// ---------------- hisobotlar ----------------

async function opsPendingReceipts(sql: Sql, a: A): Promise<Row> {
  const h = Math.max(a.p_hours == null ? 2 : Math.trunc(Number(a.p_hours)), 0);
  const r = await one(sql, `SELECT count(*) n, min(created_at) oldest, sum(group_request_id IS NOT NULL) dars FROM payments
    WHERE status = 'pending' AND provider = 'manual' AND created_at < ${ago(`-${h} hours`)}`);
  return { count: Number(r?.n ?? 0), oldest: r?.oldest ?? null, dars: Number(r?.dars ?? 0) };
}

async function groupDebts(sql: Sql, a: A) {
  return sql.all(`SELECT m.user_id, p.full_name, p.telegram_id, s.id AS assignment_id, s.title, s.due_at
    FROM group_members m
    JOIN profiles p ON p.id = m.user_id
    JOIN assignments s ON s.group_id = m.group_id AND s.course_item_id IS NOT NULL AND s.due_at < ${NOW} AND s.due_at > ${ago("-21 days")}
    WHERE m.group_id = ?
      AND NOT EXISTS (SELECT 1 FROM attempts t WHERE t.user_id = m.user_id AND t.assignment_id = s.id AND t.finished_at IS NOT NULL)`, [a.p_group]);
}

async function darsFreeSeats(sql: Sql) {
  const price = (code: string) => `(SELECT CAST(json_extract(o.value, '$.price_uzs') AS INTEGER) FROM json_each(g.options) o WHERE json_extract(o.value, '$.code') = '${code}' LIMIT 1)`;
  return sql.all(`SELECT g.name, max(0, g.seats - (SELECT count(*) FROM group_members m WHERE m.group_id = g.id)) AS free, ${price("oy")} AS month_uzs, ${price("imtihon")} AS exam_uzs
    FROM groups g WHERE g.accepts_requests = 1 AND g.archived_at IS NULL AND g.seats IS NOT NULL ORDER BY g.id`);
}

async function trialNotices(sql: Sql) {
  return sql.all(`WITH t AS (
      SELECT p.id, p.telegram_id, p.full_name, p.trial_notice, s.ends_at
      FROM profiles p JOIN subscriptions s ON s.user_id = p.id AND s.source = 'trial'
      WHERE p.trial_used_at IS NOT NULL AND p.telegram_id IS NOT NULL AND p.bot_enabled = 1)
    SELECT id AS user_id, telegram_id, full_name, CASE WHEN ends_at <= ${NOW} THEN 'end' ELSE '1d' END AS kind, ends_at
    FROM t
    WHERE (ends_at > ${NOW} AND ends_at < ${ago("+24 hours")} AND trial_notice IS NULL)
       OR (ends_at <= ${NOW} AND ends_at > ${ago("-3 days")} AND coalesce(trial_notice, '') <> 'end'
           AND NOT EXISTS (SELECT 1 FROM subscriptions s2 WHERE s2.user_id = t.id AND ${NOW} BETWEEN s2.starts_at AND s2.ends_at))`);
}

async function trialProgress(sql: Sql, a: A): Promise<Row | null> {
  const p = await one(sql, `SELECT id, trial_used_at FROM profiles WHERE id = ? AND trial_used_at IS NOT NULL`, [a.p_user]);
  if (!p) return null;
  const u = p.id, since = p.trial_used_at;
  const ans = await one(sql, `SELECT count(*) n, sum(aa.is_correct = 1) ok, count(aa.is_correct) graded
    FROM attempt_answers aa JOIN attempts a ON a.id = aa.attempt_id WHERE a.user_id = ? AND aa.answered_at >= ?`, [u, since]);
  const mocks = await one(sql, `SELECT count(*) n FROM attempts WHERE user_id = ? AND mode = 'mock' AND finished_at >= ?`, [u, since]);
  const best = await one(sql, `SELECT max(scaled_score) s FROM attempts WHERE user_id = ? AND mode = 'mock' AND finished_at IS NOT NULL`, [u]);
  const grade = await one(sql, `SELECT grade FROM attempts WHERE user_id = ? AND mode = 'mock' AND finished_at IS NOT NULL ORDER BY scaled_score DESC NULLS LAST LIMIT 1`, [u]);
  const WEAK = `topic_skill s WHERE s.user_id = ? AND s.answered >= 3 AND CAST(s.correct AS REAL) / s.answered < 0.6`;
  const wc = await one(sql, `SELECT count(*) n FROM ${WEAK}`, [u]);
  const weak = await sql.all(`SELECT coalesce(d.short_title, d.title, t.title, s.unit) AS title FROM topic_skill s
    LEFT JOIN documents d ON substr(s.unit, 1, 1) = 'd' AND d.number = CAST(nullif(substr(s.unit, 2), '') AS INTEGER)
    LEFT JOIN topics t ON substr(s.unit, 1, 1) = 't' AND t.id = CAST(nullif(substr(s.unit, 2), '') AS INTEGER)
    WHERE s.user_id = ? AND s.answered >= 3 AND CAST(s.correct AS REAL) / s.answered < 0.6
    ORDER BY CAST(s.correct AS REAL) / s.answered, s.answered DESC LIMIT 2`, [u]);
  const graded = Number(ans?.graded ?? 0);
  return {
    answers: Number(ans?.n ?? 0),
    accuracy: graded ? pgRound((100 * Number(ans?.ok ?? 0)) / graded) : null,
    mocks: Number(mocks?.n ?? 0),
    best_scaled: num(best?.s),
    best_grade: grade?.grade ?? null,
    weak_count: Number(wc?.n ?? 0),
    weak: weak.map((w) => w.title),
  };
}

// ---------------- referal ----------------

async function referralNotices(sql: Sql) {
  const rows = await sql.all(`SELECT rw.id, rw.kind, rw.days, rw.amount_uzs, rw.status,
      a.telegram_id AS referrer_tg, a.bot_enabled AS referrer_bot, b.telegram_id AS referee_tg, b.bot_enabled AS referee_bot,
      ${part1("b.full_name", " ")} AS referee_name,
      (SELECT count(*) FROM referral_rewards x WHERE x.referrer = rw.referrer AND x.kind = 'mock') AS referrer_active
    FROM referral_rewards rw JOIN profiles a ON a.id = rw.referrer JOIN profiles b ON b.id = rw.referee
    WHERE rw.notified_at IS NULL AND rw.status <> 'void' AND rw.created_at > ${ago("-7 days")}
    ORDER BY rw.id LIMIT 200`);
  return rows.map((r) => ({ ...r, referrer_bot: bool(r.referrer_bot), referee_bot: bool(r.referee_bot) }));
}

async function ensureRefCode(sql: Sql, a: A): Promise<string | null> {
  const p = await one(sql, `SELECT ref_code FROM profiles WHERE id = ?`, [a.p_user]);
  if (p?.ref_code != null) return String(p.ref_code);
  for (let i = 0; ; i++) {
    try {
      await sql.run(`UPDATE profiles SET ref_code = ? WHERE id = ? AND ref_code IS NULL`, [rand("abcdefghjkmnpqrstuvwxyz23456789", 7), a.p_user]);
      break;
    } catch (e) {
      if (!isUnique(e, "profiles.ref_code") || i > 5) throw e;
    }
  }
  return ((await one(sql, `SELECT ref_code FROM profiles WHERE id = ?`, [a.p_user]))?.ref_code as string | undefined) ?? null;
}

async function botReferralInfo(sql: Sql, a: A): Promise<Row> {
  const p = await one(sql, `SELECT id, partner, role, partner_payout FROM profiles WHERE telegram_id = ?`, [a.p_telegram]);
  if (!p) return { linked: false };
  const code = await ensureRefCode(sql, { p_user: p.id });
  const r = await one(sql, `SELECT
      (SELECT count(*) FROM bot_starts WHERE referrer = ?1) invited,
      (SELECT count(*) FROM referral_rewards WHERE referrer = ?1 AND kind = 'mock') mocks,
      (SELECT count(DISTINCT referee) FROM referral_rewards WHERE referrer = ?1 AND kind IN ('paid', 'commission') AND status <> 'void') paid,
      (SELECT coalesce(sum(days), 0) FROM referral_rewards WHERE referrer = ?1 AND status = 'credited') days,
      (SELECT coalesce(sum(amount_uzs), 0) FROM referral_rewards WHERE referrer = ?1 AND status = 'accrued') accrued,
      (SELECT coalesce(sum(amount_uzs), 0) FROM referral_rewards WHERE referrer = ?1 AND status = 'paid_out') paid_out`, [p.id]);
  return { linked: true, code, partner: bool(p.partner) || p.role === "teacher", payout: p.partner_payout, ...r };
}

async function botBecomePartner(sql: Sql, a: A) {
  return (await sql.run(`UPDATE profiles SET partner = 1 WHERE telegram_id = ?`, [a.p_telegram])).changes > 0 ? true : null;
}

async function botSetPayout(sql: Sql, a: A) {
  const r = await sql.run(`UPDATE profiles SET partner_payout = ? WHERE telegram_id = ? AND (partner = 1 OR role = 'teacher') AND ? IN ('premium', 'cash')`,
    [a.p_mode, a.p_telegram, a.p_mode]);
  return r.changes > 0 ? true : null;
}

async function adminPayoutPartner(sql: Sql, a: A) {
  if (!(await isAdmin(sql, a.p_admin))) return 0;
  const rows = await sql.all(`UPDATE referral_rewards SET status = 'paid_out' WHERE referrer = ? AND status = 'accrued' RETURNING amount_uzs`, [a.p_user]);
  return rows.reduce((s, r) => s + Number(r.amount_uzs), 0);
}

async function adminSetPartner(sql: Sql, a: A) {
  if (!(await isAdmin(sql, a.p_admin))) return false;
  const on = a.p_on == null ? null : bool(a.p_on) || a.p_on === "true" ? 1 : 0;
  return (await sql.run(`UPDATE profiles SET partner = ? WHERE id = ?`, [on, a.p_user])).changes > 0;
}

async function adminDecideMilestone(sql: Sql, a: A) {
  if (!(await isAdmin(sql, a.p_admin))) return [];
  if (!["approved", "sent", "rejected"].includes(String(a.p_status))) return [];
  const rows = await sql.all(`UPDATE referral_milestones SET status = ?, decided_at = ${NOW}, decided_by = ?
    WHERE id = ? AND (status = 'review' OR (status = 'approved' AND ? = 'sent')) AND EXISTS (SELECT 1 FROM profiles u WHERE u.id = user_id)
    RETURNING user_id, level`, [a.p_status, a.p_admin, a.p_id, a.p_status]);
  const out = [];
  for (const r of rows) {
    const u = await one(sql, `SELECT telegram_id, full_name FROM profiles WHERE id = ?`, [r.user_id]);
    out.push({ user_id: r.user_id, telegram_id: u?.telegram_id ?? null, full_name: u?.full_name ?? null, level: r.level });
  }
  return out;
}

async function adminReferralMilestones(sql: Sql, a: A) {
  if (!(await isAdmin(sql, a.p_admin))) return [];
  const ms = await sql.all(`SELECT m.id, m.user_id, u.full_name, u.telegram_username, u.telegram_id, m.level, m.status, m.created_at
    FROM referral_milestones m JOIN profiles u ON u.id = m.user_id
    WHERE m.status IN ('review', 'approved') OR m.decided_at > ${ago("-14 days")}
    ORDER BY (m.status = 'review') DESC, m.created_at`);
  const now = Date.now();
  const out = [];
  for (const m of ms) {
    // f: shu taklifchining «mock» mukofotlari (ism solishtirish JS da — Postgres lower() Unicode, SQLite faqat ASCII)
    const f = await sql.all(`SELECT rw.created_at AS at, p.full_name, p.last_active_on FROM referral_rewards rw JOIN profiles p ON p.id = rw.referee
      WHERE rw.kind = 'mock' AND rw.referrer = ?`, [m.user_id]);
    const perDay = new Map<string, number>();
    for (const x of f) perDay.set(String(x.at).slice(0, 10), (perDay.get(String(x.at).slice(0, 10)) ?? 0) + 1);
    const names = new Set(f.map((x) => String(x.full_name ?? "").replace(/^ +| +$/g, "").toLowerCase()));
    const gone = f.filter((x) => {
      const at = new Date(String(x.at)).getTime();
      if (!(at < now - 3 * 86_400_000)) return false;
      const lim = new Date(at + 5 * 3600_000 + 86_400_000).toISOString().slice(0, 10); // (at at time zone Toshkent)::date + 1
      return x.last_active_on == null || String(x.last_active_on) <= lim;
    }).length;
    out.push({ ...m, active: f.length, fast24: Math.max(0, ...perDay.values()), samename: f.length - names.size, gone });
  }
  return out;
}

async function adminReferrers(sql: Sql, a: A) {
  if (!(await isAdmin(sql, a.p_admin))) return [];
  const rows = await sql.all(`SELECT p.id AS user_id, p.full_name, p.telegram_username, p.partner, p.role = 'teacher' AS teacher, p.partner_payout AS payout,
      (SELECT count(*) FROM bot_starts s WHERE s.referrer = p.id) AS invited,
      (SELECT count(DISTINCT r.referee) FROM referral_rewards r WHERE r.referrer = p.id AND r.kind IN ('paid', 'commission') AND r.status <> 'void') AS paid,
      (SELECT coalesce(sum(r.days), 0) FROM referral_rewards r WHERE r.referrer = p.id AND r.status = 'credited') AS days,
      (SELECT coalesce(sum(r.amount_uzs), 0) FROM referral_rewards r WHERE r.referrer = p.id AND r.status = 'accrued') AS accrued,
      (SELECT coalesce(sum(r.amount_uzs), 0) FROM referral_rewards r WHERE r.referrer = p.id AND r.status = 'paid_out') AS paid_out
    FROM profiles p
    WHERE p.partner = 1 OR EXISTS (SELECT 1 FROM bot_starts s WHERE s.referrer = p.id)
    ORDER BY 10 DESC, 8 DESC, 7 DESC LIMIT 200`);
  return rows.map((r) => ({ ...r, partner: bool(r.partner), teacher: bool(r.teacher) }));
}

const days = (v: unknown) => Math.max(1, Math.min(v == null ? 60 : Math.trunc(Number(v)), 60));

async function adminRefTop(sql: Sql, a: A) {
  if (!(await isAdmin(sql, a.p_admin))) return [];
  const since = ago(`-${days(a.p_days)} days`);
  return sql.all(`SELECT r.id AS user_id, r.full_name, r.telegram_username,
      sum(rw.created_at >= ${since}) AS active, count(*) AS total
    FROM referral_rewards rw JOIN profiles r ON r.id = rw.referrer
    WHERE rw.kind = 'mock'
    GROUP BY r.id, r.full_name, r.telegram_username
    HAVING sum(rw.created_at >= ${since}) > 0
    ORDER BY 4 DESC, 5 DESC LIMIT 20`);
}

async function adminRefWeek(sql: Sql, a: A) {
  if (!(await isAdmin(sql, a.p_admin))) return [];
  return sql.all(`SELECT r.id AS user_id, r.full_name, r.telegram_username,
      count(*) AS starts, count(f.id) AS registered,
      count(CASE WHEN f.last_active_on >= date(${UZ_TODAY}, '-6 days') THEN f.id END) AS active,
      count(CASE WHEN EXISTS (SELECT 1 FROM payments y WHERE y.user_id = f.id AND y.status = 'paid' AND NOT coalesce(y.fake, 0)) THEN f.id END) AS paid
    FROM bot_starts s
    JOIN profiles r ON r.id = s.referrer
    LEFT JOIN profiles f ON f.telegram_id = s.telegram_id AND f.id <> r.id
    WHERE s.created_at >= ${ago(`-${days(a.p_days)} days`)}
    GROUP BY r.id, r.full_name, r.telegram_username
    HAVING count(f.id) > 0
    ORDER BY 5 DESC, 6 DESC, 7 DESC LIMIT 20`);
}

export const RPCS_PAY: Record<string, RpcFn> = {
  approve_payment: (sql, a) => approvePayment(sql, a),
  reject_payment: (sql, a) => rejectPayment(sql, a),
  refund_payment: (sql, a) => refundPayment(sql, a),
  mark_fake_payment: (sql, a) => markFakePayment(sql, a),
  record_stars_payment: (sql, a) => recordStarsPayment(sql, a),
  create_payme_order: (sql, a) => createPaymeOrder(sql, a),
  create_payme_book_order: (sql, a) => createPaymeBookOrder(sql, a),
  redeem_promo: (sql, a) => redeemPromo(sql, a),
  start_trial: (sql, a) => startTrial(sql, a),
  mark_checkout: (sql, a) => markCheckout(sql, a),
  claim_pay_nudge: (sql, a) => claimPayNudge(sql, a),
  pay_nudge_due: (sql, a) => payNudgeDue(sql, a),
  discount_ending_due: (sql, a) => discountEndingDue(sql, a),
  claim_discount_reminder: (sql, a) => claimDiscountReminder(sql, a),
  end_expired_sales: (sql) => endExpiredSales(sql),
  doyse_premium_set: (sql, a) => doysePremiumSet(sql, a),
  ops_pending_receipts: (sql, a) => opsPendingReceipts(sql, a),
  group_debts: (sql, a) => groupDebts(sql, a),
  dars_free_seats: (sql) => darsFreeSeats(sql),
  trial_notices: (sql) => trialNotices(sql),
  trial_progress: (sql, a) => trialProgress(sql, a),
  referral_notices: (sql) => referralNotices(sql),
  bot_referral_info: (sql, a) => botReferralInfo(sql, a),
  bot_become_partner: (sql, a) => botBecomePartner(sql, a),
  bot_set_payout: (sql, a) => botSetPayout(sql, a),
  ensure_ref_code: (sql, a) => ensureRefCode(sql, a),
  admin_payout_partner: (sql, a) => adminPayoutPartner(sql, a),
  admin_set_partner: (sql, a) => adminSetPartner(sql, a),
  admin_decide_milestone: (sql, a) => adminDecideMilestone(sql, a),
  admin_referral_milestones: (sql, a) => adminReferralMilestones(sql, a),
  admin_referrers: (sql, a) => adminReferrers(sql, a),
  admin_ref_top: (sql, a) => adminRefTop(sql, a),
  admin_ref_week: (sql, a) => adminRefWeek(sql, a),
};
