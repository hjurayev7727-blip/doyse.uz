// Pul funksiyalari: Postgres (supabase/migrations) dagi plpgsql ning D1 nusxasi — tekshiruvlar bir xil:
// summa faqat serverdan (guruh varianti / tarif narxi, chegirma, Premium krediti), Payme idempotentligi
// (tranzaksiya holati), chek hash dublikati (payments_receipt_unique) va bitta kutilayotgan qo'lda to'lov (payments_one_pending).
// «select … for update» o'rniga: o'qish → hisoblash → bitta atomik batch, batch boshida assertStmt bilan holat qayta tekshiriladi.
import { assertStmt, guardClear, iso, NOW } from "../sql";
import type { Row, Sql, Stmt } from "../types";

const TIMEOUT = 12 * 3600 * 1000;
const num = (v: unknown) => (v == null ? null : Number(v));
const isUnique = (e: unknown, idx?: string) => e instanceof Error && /UNIQUE constraint/.test(e.message) && (!idx || e.message.includes(idx));

/**
 * Postgres `ts + make_interval(months => n)` (UTC, oy oxiri qisiladi) — SQL da, batch ichida triggerlardan keyingi holat bilan.
 * SQLite '+N months' oy oxirini qismaydi (31.01 + 1 oy = 03.03) — kun o'zgarsa, maqsad oyning oxirgi kuni olinadi.
 */
export function addMonthsSql(expr: string, n: number): string {
  const k = Math.trunc(n);
  const ts = `strftime('%Y-%m-%dT%H:%M:%fZ', ${expr}, '${k >= 0 ? "+" : ""}${k} months')`;
  const last = `strftime('%Y-%m-%d', ${expr}, 'start of month', '${k + 1 >= 0 ? "+" : ""}${k + 1} months', '-1 day') || substr(strftime('%Y-%m-%dT%H:%M:%fZ', ${expr}), 11)`;
  return `(CASE WHEN strftime('%d', ${expr}, '${k >= 0 ? "+" : ""}${k} months') = strftime('%d', ${expr}) THEN ${ts} ELSE ${last} END)`;
}
/** greatest(now(), coalesce(max(ends_at), now())) — foydalanuvchi obunalari navbatining oxiri */
const SUBS_END = `max(${NOW}, coalesce((SELECT max(ends_at) FROM subscriptions WHERE user_id = ?), ${NOW}))`;

const maxIso = (...xs: (string | null | undefined)[]) => xs.filter((x): x is string => !!x).reduce((a, b) => (b > a ? b : a));

async function one(sql: Sql, q: string, p: unknown[] = []): Promise<Row | null> {
  return (await sql.all(q, p))[0] ?? null;
}

// ---------------- yordamchi funksiyalar (sql tilidagilar) ----------------

/** public.group_option: guruh variantlari, bo'lmasa umumiy group_course sozlamasi */
export async function groupOption(sql: Sql, group: number, code: string): Promise<Row | null> {
  const g = await one(sql, `SELECT options FROM groups WHERE id = ? AND options IS NOT NULL`, [group]);
  const fromGroup = g ? (JSON.parse(String(g.options)) as Row[]).find((o) => o?.code === code) : undefined;
  if (fromGroup) return fromGroup;
  const s = await one(sql, `SELECT value FROM app_settings WHERE key = 'group_course'`);
  const opts = s ? ((JSON.parse(String(s.value)) as { options?: Row[] }).options ?? []) : [];
  return Array.isArray(opts) ? (opts.find((o) => o?.code === code) ?? null) : null;
}

const DISC_WHERE = `id = ? AND discount_code IS NOT NULL AND discount_until > ${NOW} AND discount_scope IN ('all', ?)`;

/** public.discounted: chegirmali narx, 1000 ga yaxlitlangan */
export async function discounted(sql: Sql, user: string, price: number, scope: string): Promise<number> {
  const r = await one(sql, `SELECT discount_pct FROM profiles WHERE ${DISC_WHERE} AND ? >= coalesce(discount_min_uzs, 0)`, [user, scope, price]);
  if (!r) return price;
  return pgRound((price * (100 - Number(r.discount_pct))) / 100 / 1000) * 1000;
}
/** Postgres round(numeric): yarimni noldan uzoqqa */
const pgRound = (x: number) => Math.sign(x) * Math.round(Math.abs(x));

export async function discountCodeFor(sql: Sql, user: string, scope: string): Promise<string | null> {
  const r = await one(sql, `SELECT discount_code FROM profiles WHERE ${DISC_WHERE}`, [user, scope]);
  return (r?.discount_code as string | undefined) ?? null;
}

/** public.premium_credit: faol to'langan Premium obunalarning qolgan qismi (so'mda, 1000 ga pastga) */
export async function premiumCredit(sql: Sql, user: string, now = iso()): Promise<number> {
  const subs = await sql.all(
    `SELECT id, plan, payment_id, starts_at, ends_at FROM subscriptions WHERE user_id = ? AND source = 'payment' AND plan <> 'guruh' AND ends_at > ?`,
    [user, now],
  );
  if (!subs.length) return 0;
  const pays = await sql.all(
    `SELECT id, plan_code, amount_uzs, paid_at, created_at FROM payments WHERE status = 'paid' AND group_request_id IS NULL AND user_id = ?`,
    [user],
  );
  const ms = (x: unknown) => new Date(String(x)).getTime();
  let sum = 0;
  for (const s of subs) {
    const cands = pays.filter((p) => p.id === s.payment_id || (s.payment_id == null && p.plan_code === s.plan));
    if (!cands.length) continue;
    // order by (p.id = s.payment_id) desc nulls last, abs(paid_or_created - starts_at)
    cands.sort((a, b) => {
      const ka = s.payment_id == null ? 0 : a.id === s.payment_id ? 2 : 1;
      const kb = s.payment_id == null ? 0 : b.id === s.payment_id ? 2 : 1;
      if (ka !== kb) return kb - ka;
      return Math.abs(ms(a.paid_at ?? a.created_at) - ms(s.starts_at)) - Math.abs(ms(b.paid_at ?? b.created_at) - ms(s.starts_at));
    });
    const total = ms(s.ends_at) - ms(s.starts_at);
    if (total === 0) continue;
    sum += (Number(cands[0].amount_uzs ?? 0) * (ms(s.ends_at) - Math.max(ms(s.starts_at), ms(now)))) / total;
  }
  return Math.floor(sum / 1000) * 1000;
}

/** consume_premium_credit: kredit guruh to'loviga o'tkazildi — kelajakdagi Premium o'chadi, joriysi hozir tugaydi */
const consumeCreditStmts = (user: string): Stmt[] => [
  { sql: `DELETE FROM subscriptions WHERE user_id = ? AND source = 'payment' AND plan <> 'guruh' AND starts_at > ${NOW}`, params: [user] },
  { sql: `UPDATE subscriptions SET ends_at = ${NOW} WHERE user_id = ? AND source = 'payment' AND plan <> 'guruh' AND ends_at > ${NOW}`, params: [user] },
];

/** public.plan_available */
export async function planAvailable(sql: Sql, plan: string, user: string | null): Promise<boolean> {
  const r = await one(sql, `
    SELECT 1 FROM plans pl WHERE pl.code = ? AND pl.is_active = 1
      AND (pl.ends_on IS NULL OR ${NOW} < pl.ends_on)
      AND (pl.offer_until IS NULL OR (${NOW} < pl.offer_until AND ? IS NOT NULL AND (
        (pl.offer_contest IS NOT NULL AND EXISTS (SELECT 1 FROM contest_entries e WHERE e.contest_id = pl.offer_contest AND e.user_id = ?))
        OR (pl.offer_group IS NOT NULL AND EXISTS (SELECT 1 FROM group_members m WHERE m.group_id = pl.offer_group AND m.user_id = ?))
        OR (pl.offer_trial = 1 AND EXISTS (SELECT 1 FROM profiles p WHERE p.id = ? AND p.trial_offer_until > ${NOW})))))`,
    [plan, user, user, user, user]);
  return !!r;
}

// ---------------- RPC lar ----------------

/** public.create_manual_payment — Premium uchun chek */
export async function createManualPayment(sql: Sql, a: { p_user: string; p_plan: string; p_receipt: string; p_sha256: string }) {
  const prof = await one(sql, `SELECT fake_receipts FROM profiles WHERE id = ?`, [a.p_user]);
  if (Number(prof?.fake_receipts ?? 0) >= 2) return { ok: false, reason: "blocked" };
  const pl = await one(sql, `SELECT code, price_uzs, months FROM plans WHERE code = ? AND is_active = 1`, [a.p_plan]);
  if (!pl || !(await planAvailable(sql, a.p_plan, a.p_user))) return { ok: false, reason: "plan" };
  if (await one(sql, `SELECT 1 FROM payments WHERE user_id = ? AND status = 'pending' AND provider = 'manual'`, [a.p_user])) return { ok: false, reason: "pending" };
  if (await one(sql, `SELECT 1 FROM payments WHERE receipt_sha256 = ? AND status IN ('pending', 'paid')`, [a.p_sha256])) return { ok: false, reason: "duplicate_receipt" };
  const amount = await discounted(sql, a.p_user, Number(pl.price_uzs), "premium");
  const promo = await discountCodeFor(sql, a.p_user, "premium");
  try {
    const r = await sql.all(
      `INSERT INTO payments (user_id, provider, amount_uzs, months, status, receipt_path, plan_code, receipt_sha256, promo_code)
       VALUES (?, 'manual', ?, ?, 'pending', ?, ?, ?, ?) RETURNING id`,
      [a.p_user, amount, pl.months, a.p_receipt, pl.code, a.p_sha256, promo],
    );
    return { ok: true, id: num(r[0].id) };
  } catch (e) {
    // Parallel so'rov: tekshiruvdan keyin boshqasi yozib ulgurdi — unique indeks ushlaydi
    if (isUnique(e, "receipt_sha256")) return { ok: false, reason: "duplicate_receipt" };
    if (isUnique(e, "payments.user_id")) return { ok: false, reason: "pending" };
    throw e;
  }
}

/** public.create_group_request — guruhga chek bilan so'rov */
export async function createGroupRequest(sql: Sql, a: { p_user: string; p_group: number; p_name: string; p_phone: string; p_receipt: string; p_sha256: string; p_option: string }) {
  const prof = await one(sql, `SELECT fake_receipts FROM profiles WHERE id = ?`, [a.p_user]);
  if (Number(prof?.fake_receipts ?? 0) >= 2) return { ok: false, reason: "blocked" };
  const g = await one(sql, `SELECT id, teacher_id, seats FROM groups WHERE id = ? AND archived_at IS NULL
      AND (accepts_requests = 1 OR EXISTS (SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?))`, [a.p_group, a.p_group, a.p_user]);
  if (!g) return { ok: false, reason: "group" };
  if (g.teacher_id === a.p_user) return { ok: false, reason: "own" };
  const member = await one(sql, `SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?`, [a.p_group, a.p_user]);
  if (!member && g.seats != null) {
    const c = await one(sql, `SELECT count(*) n FROM group_members WHERE group_id = ?`, [a.p_group]);
    if (Number(c?.n) >= Number(g.seats)) return { ok: false, reason: "full" };
  }
  if (await one(sql, `SELECT 1 FROM payments WHERE user_id = ? AND status = 'pending' AND provider = 'manual'`, [a.p_user])) return { ok: false, reason: "pending" };
  if (await one(sql, `SELECT 1 FROM payments WHERE receipt_sha256 = ? AND status IN ('pending', 'paid')`, [a.p_sha256])) return { ok: false, reason: "duplicate_receipt" };
  const opt = await groupOption(sql, a.p_group, a.p_option);
  if (!opt) return { ok: false, reason: "option" };
  const price = await discounted(sql, a.p_user, Number(opt.price_uzs), "dars");
  const credit = await premiumCredit(sql, a.p_user);
  const promo = await discountCodeFor(sql, a.p_user, "dars");
  // Postgres left(trim(x), n) — belgilar bo'yicha
  const cut = (s: string, n: number) => [...s.trim()].slice(0, n).join("");
  try {
    const res = await sql.batch([
      { sql: `INSERT INTO group_requests (user_id, group_id, full_name, phone, option_code) VALUES (?, ?, ?, ?, ?)`, params: [a.p_user, a.p_group, cut(a.p_name, 120), cut(a.p_phone, 20), a.p_option] },
      { sql: `INSERT INTO payments (user_id, provider, amount_uzs, months, status, receipt_path, receipt_sha256, group_request_id, promo_code, credit_uzs)
              VALUES (?, 'manual', ?, ?, 'pending', ?, ?, last_insert_rowid(), ?, ?)`,
        params: [a.p_user, Math.max(0, price - credit), num(opt.months), a.p_receipt, a.p_sha256, promo, Math.min(credit, price)] },
      { sql: `UPDATE group_requests SET payment_id = last_insert_rowid()
              WHERE id = (SELECT group_request_id FROM payments WHERE id = last_insert_rowid()) RETURNING id, payment_id` },
    ]);
    const row = res[2][0];
    return { ok: true, request_id: num(row.id), payment_id: num(row.payment_id), group_id: a.p_group, teacher_id: g.teacher_id };
  } catch (e) {
    if (isUnique(e, "receipt_sha256")) return { ok: false, reason: "duplicate_receipt" };
    if (isUnique(e, "payments.user_id")) return { ok: false, reason: "pending" };
    throw e;
  }
}

const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const orderCode = () => "A" + Array.from(crypto.getRandomValues(new Uint32Array(9)), (x) => ABC[x % ABC.length]).join("");

/** public.create_payme_group_order — summa serverda: variant narxi → chegirma → Premium krediti */
export async function createPaymeGroupOrder(sql: Sql, a: { p_user: string; p_group: number; p_option: string }) {
  if (!(await one(sql, `SELECT 1 FROM groups WHERE id = ?`, [a.p_group]))) return { ok: false, reason: "group" };
  const opt = await groupOption(sql, a.p_group, a.p_option);
  if (!opt) return { ok: false, reason: "option" };
  let amount = await discounted(sql, a.p_user, Number(opt.price_uzs), "dars");
  const credit = Math.min(await premiumCredit(sql, a.p_user), amount);
  amount -= credit;
  if (amount < 1000) return { ok: false, reason: "amount" };
  const since = iso(Date.now() - TIMEOUT);
  const old = await one(sql, `SELECT o.code FROM payme_orders o
     WHERE o.user_id = ? AND o.kind = 'group' AND o.group_id = ? AND o.option_code = ? AND o.status = 'new' AND o.amount_uzs = ? AND o.created_at > ?
       AND NOT EXISTS (SELECT 1 FROM payme_transactions t WHERE t.order_code = o.code)
     ORDER BY o.created_at DESC LIMIT 1`, [a.p_user, a.p_group, a.p_option, amount, since]);
  if (old) return { ok: true, code: old.code, amount_uzs: amount };
  const promo = await discountCodeFor(sql, a.p_user, "dars");
  for (let i = 0; ; i++) {
    const code = orderCode();
    try {
      await sql.run(`INSERT INTO payme_orders (code, user_id, kind, group_id, option_code, months, amount_uzs, credit_uzs, promo_code)
                     VALUES (?, ?, 'group', ?, ?, ?, ?, ?, ?)`, [code, a.p_user, a.p_group, a.p_option, num(opt.months), amount, credit, promo]);
      return { ok: true, code, amount_uzs: amount };
    } catch (e) {
      if (!isUnique(e, "payme_orders.code") || i > 5) throw e; // tasodifiy kod to'qnashdi — yangisi
    }
  }
}

// ---------------- Payme (payme_rpc + payme_rpc_core) ----------------

type Tx = { id: string; order_code: string; amount: number; state: number; reason: number | null; payme_time: number; create_time: number; perform_time: number; cancel_time: number };
type Order = { code: string; user_id: string; kind: string; plan_code: string | null; months: number | null; amount_uzs: number; status: string; payment_id: number | null; group_id: number | null; option_code: string | null; credit_uzs: number; promo_code: string | null };

const E = (code: number, message: string, data?: string) => ({ error: data ? { code, message, data } : { code, message } });
const txRow = (r: Row | null) => (r ? ({ ...r, amount: Number(r.amount), state: Number(r.state), payme_time: Number(r.payme_time), create_time: Number(r.create_time), perform_time: Number(r.perform_time), cancel_time: Number(r.cancel_time), reason: r.reason == null ? null : Number(r.reason) } as Tx) : null);
const getTx = async (sql: Sql, id: unknown) => txRow(await one(sql, `SELECT * FROM payme_transactions WHERE id = ?`, [id]));
const getOrder = async (sql: Sql, code: unknown) => (await one(sql, `SELECT * FROM payme_orders WHERE code = ?`, [code])) as Order | null;
const txActive = (id: string) => assertStmt(`(SELECT state FROM payme_transactions WHERE id = ?) = 1`, [id]);

/** Payme amount: Postgres (p_params ->> 'amount')::bigint — butun son bo'lmasa xato */
function bigintParam(v: unknown): number | null {
  const s = v == null ? null : String(v).trim();
  if (s == null) return null;
  return /^[+-]?\d+$/.test(s) ? Number(s) : NaN;
}

async function timeoutCancel(sql: Sql, t: Tx, ts: number) {
  await sql.batch([
    { sql: `UPDATE payme_transactions SET state = -1, reason = 4, cancel_time = ? WHERE id = ? AND state = 1`, params: [ts, t.id] },
    { sql: `UPDATE payme_orders SET status = 'cancelled' WHERE code = ? AND status = 'new'`, params: [t.order_code] },
  ]);
  return E(-31008, "Timeout");
}

async function paymeCore(sql: Sql, method: string, params: Row): Promise<Row> {
  const ts = Date.now();
  const txId = params.id == null ? null : String(params.id);
  const vCode = (params.account as Row | undefined)?.order_id;
  let amount: number | null = null;
  if (method === "CheckPerformTransaction" || method === "CreateTransaction") {
    amount = bigintParam(params.amount);
    if (Number.isNaN(amount)) return E(-31001, "Wrong amount");
  }
  const orderChecks = (o: Order | null) => {
    if (!o) return E(-31050, "Order not found", "order_id");
    if (o.status !== "new") return E(-31051, "Order is not payable", "order_id");
    if (amount !== Number(o.amount_uzs) * 100) return E(-31001, "Wrong amount");
    return null;
  };

  if (method === "CheckPerformTransaction") {
    const o = await getOrder(sql, vCode == null ? null : String(vCode));
    return orderChecks(o) ?? { result: { allow: true } };
  }

  if (method === "CreateTransaction") {
    const t = await getTx(sql, txId);
    if (t) {
      if (t.state !== 1) return E(-31008, "Transaction is not active");
      if (ts - t.payme_time > TIMEOUT) return timeoutCancel(sql, t, ts);
      return { result: { create_time: t.create_time, transaction: t.id, state: 1 } };
    }
    const o = await getOrder(sql, vCode == null ? null : String(vCode));
    const bad = orderChecks(o);
    if (bad) return bad;
    if (await one(sql, `SELECT 1 FROM payme_transactions WHERE order_code = ? AND state = 1`, [o!.code]))
      return E(-31050, "Order has pending transaction", "order_id");
    const time = bigintParam(params.time);
    try {
      await sql.run(`INSERT INTO payme_transactions (id, order_code, amount, state, payme_time, create_time) VALUES (?, ?, ?, 1, ?, ?)`,
        [txId, o!.code, amount, time == null || Number.isNaN(time) ? ts : time, ts]);
    } catch (e) {
      // Parallel CreateTransaction: payme_tx_one_active yoki PK ushladi — Postgres'dagi kabi javob
      if (isUnique(e, "payme_transactions.order_code")) return E(-31050, "Order has pending transaction", "order_id");
      if (isUnique(e, "payme_transactions.id")) return paymeCore(sql, method, params);
      throw e;
    }
    return { result: { create_time: ts, transaction: txId, state: 1 } };
  }

  if (method === "PerformTransaction") {
    const t = await getTx(sql, txId);
    if (!t) return E(-31003, "Transaction not found");
    if (t.state === 2) return { result: { transaction: t.id, perform_time: t.perform_time, state: 2 } };
    if (t.state !== 1) return E(-31008, "Transaction is cancelled");
    if (ts - t.payme_time > TIMEOUT) return timeoutCancel(sql, t, ts);
    const o = (await getOrder(sql, t.order_code))!;
    const now = iso(ts);
    // Postgres'da ham to'lov INSERT dan keyin (referal triggeri +7 kun qo'shgandan so'ng) navbat oxiri olinadi
    await sql.batch([
      txActive(t.id),
      { sql: `INSERT INTO payments (user_id, provider, amount_uzs, months, status, external_id, plan_code, paid_at) VALUES (?, 'payme', ?, ?, 'paid', ?, ?, ?)`,
        params: [o.user_id, o.amount_uzs, o.months, t.id, o.plan_code, now] },
      { sql: `INSERT INTO subscriptions (user_id, plan, starts_at, ends_at, source, payment_id)
              SELECT ?, ?, b, ${addMonthsSql("b", Number(o.months))}, 'payment', (SELECT id FROM payments WHERE provider = 'payme' AND external_id = ?) FROM (SELECT ${SUBS_END} b)`,
        params: [o.user_id, o.plan_code, t.id, o.user_id] },
      { sql: `UPDATE payme_orders SET status = 'paid', payment_id = (SELECT id FROM payments WHERE provider = 'payme' AND external_id = ?) WHERE code = ?`, params: [t.id, o.code] },
      { sql: `UPDATE payme_transactions SET state = 2, perform_time = ? WHERE id = ?`, params: [ts, t.id] },
      guardClear,
    ]);
    return { result: { transaction: t.id, perform_time: ts, state: 2 } };
  }

  if (method === "CancelTransaction") {
    const t = await getTx(sql, txId);
    if (!t) return E(-31003, "Transaction not found");
    if (t.state < 0) return { result: { transaction: t.id, cancel_time: t.cancel_time, state: t.state } };
    const o = (await getOrder(sql, t.order_code))!;
    const reason = params.reason == null ? null : Math.trunc(Number(params.reason));
    if (t.state === 1) {
      await sql.batch([
        txActive(t.id),
        { sql: `UPDATE payme_transactions SET state = -1, reason = ?, cancel_time = ? WHERE id = ?`, params: [reason, ts, t.id] },
        { sql: `UPDATE payme_orders SET status = 'cancelled' WHERE code = ? AND status = 'new'`, params: [o.code] },
        guardClear,
      ]);
      return { result: { transaction: t.id, cancel_time: ts, state: -1 } };
    }
    // To'langan tranzaksiya bekor (pul qaytarildi): shu to'lovning Premium muddati olib tashlanadi, navbatdagilar suriladi
    const stmts: Stmt[] = [
      assertStmt(`(SELECT state FROM payme_transactions WHERE id = ?) = 2`, [t.id]),
      { sql: `UPDATE payme_transactions SET state = -2, reason = ?, cancel_time = ? WHERE id = ?`, params: [reason, ts, t.id] },
      { sql: `UPDATE payme_orders SET status = 'refunded' WHERE code = ?`, params: [o.code] },
    ];
    if (o.payment_id != null) {
      stmts.push({ sql: `UPDATE payments SET status = 'refunded' WHERE id = ?`, params: [o.payment_id] });
      const sub = await one(sql, `SELECT id, user_id, starts_at, ends_at FROM subscriptions WHERE payment_id = ?`, [o.payment_id]);
      if (sub) {
        const now = iso(ts);
        const newEnd = maxIso(String(sub.starts_at), String(sub.ends_at) < now ? String(sub.ends_at) : now);
        const removedDays = (new Date(String(sub.ends_at)).getTime() - new Date(newEnd).getTime()) / 86_400_000;
        stmts.push(
          assertStmt(`(SELECT ends_at FROM subscriptions WHERE id = ?) = ?`, [sub.id, sub.ends_at]),
          { sql: `UPDATE subscriptions SET ends_at = ? WHERE id = ?`, params: [newEnd, sub.id] },
          { sql: `UPDATE subscriptions SET starts_at = strftime('%Y-%m-%dT%H:%M:%fZ', julianday(starts_at) - ?), ends_at = strftime('%Y-%m-%dT%H:%M:%fZ', julianday(ends_at) - ?)
                  WHERE user_id = ? AND id <> ? AND starts_at >= ?`, params: [removedDays, removedDays, sub.user_id, sub.id, sub.ends_at] },
        );
      }
    }
    await sql.batch([...stmts, guardClear]);
    return { result: { transaction: t.id, cancel_time: ts, state: -2 } };
  }

  if (method === "CheckTransaction") {
    const t = await getTx(sql, txId);
    if (!t) return E(-31003, "Transaction not found");
    return { result: { create_time: t.create_time, perform_time: t.perform_time, cancel_time: t.cancel_time, transaction: t.id, state: t.state, reason: t.reason } };
  }

  if (method === "GetStatement") {
    const from = bigintParam(params.from), to = bigintParam(params.to);
    const rows = (await sql.all(`SELECT * FROM payme_transactions WHERE payme_time BETWEEN ? AND ? ORDER BY payme_time`,
      [Number.isNaN(from) || from == null ? 0 : from, Number.isNaN(to) || to == null ? 0 : to])).map((r) => txRow(r)!);
    return { result: { transactions: rows.map((t) => ({ id: t.id, time: t.payme_time, amount: t.amount, account: { order_id: t.order_code },
      create_time: t.create_time, perform_time: t.perform_time, cancel_time: t.cancel_time, transaction: t.id, state: t.state, reason: t.reason })) } };
  }
  return E(-32601, "Method not found");
}

/** public.payme_rpc — guruh/kitob buyurtmasini bajarish, refundda a'zolik muddatini qaytarish, fiskal detail */
export async function paymeRpc(sql: Sql, a: { p_method: string; p_params: Row }): Promise<Row> {
  const method = a.p_method;
  const params = a.p_params ?? {};
  const ts = Date.now();
  const txId = params.id == null ? null : String(params.id);

  if (method === "PerformTransaction") {
    const t = await getTx(sql, txId);
    if (t && t.state === 1 && ts - t.payme_time <= TIMEOUT) {
      const o = (await getOrder(sql, t.order_code))!;
      if (o.kind === "book") {
        await sql.batch([
          txActive(t.id),
          { sql: `UPDATE payme_orders SET status = 'paid' WHERE code = ?`, params: [o.code] },
          { sql: `UPDATE payme_transactions SET state = 2, perform_time = ? WHERE id = ?`, params: [ts, t.id] },
          guardClear,
        ]);
        return { result: { transaction: t.id, perform_time: ts, state: 2 }, book_order: o.code };
      }
      if (o.kind === "group") return performGroup(sql, t, o, ts);
    }
  }

  const r = await paymeCore(sql, method, params);

  if (method === "CancelTransaction" && (r.result as Row | undefined)?.state === -2) {
    const o = (await one(sql, `SELECT o2.* FROM payme_orders o2 JOIN payme_transactions t2 ON t2.order_code = o2.code WHERE t2.id = ?`, [txId])) as Order | null;
    if (o?.kind === "group" && o.status === "refunded") {
      await sql.run(`UPDATE group_members SET paid_until = ${addMonthsSql("paid_until", -Number(o.months))} WHERE group_id = ? AND user_id = ? AND paid_until IS NOT NULL`,
        [o.group_id, o.user_id]);
    }
  }

  if (method !== "CheckPerformTransaction" || !("result" in r)) return r;
  const o = await one(sql, `SELECT amount_uzs FROM payme_orders WHERE code = ?`, [(params.account as Row | undefined)?.order_id ?? null]);
  return { result: { ...(r.result as Row), detail: { receipt_type: 0, items: [{
    title: "Ta'lim xizmati", price: o ? Number(o.amount_uzs) * 100 : null, count: 1, code: "10899001001000000", package_code: "1236092", vat_percent: 0,
  }] } } };
}

async function performGroup(sql: Sql, t: Tx, o: Order, ts: number): Promise<Row> {
  const now = iso(ts);
  const p = await one(sql, `SELECT full_name, phone FROM profiles WHERE id = ?`, [o.user_id]);
  const name = [...(p?.full_name ? String(p.full_name) : "Payme")].slice(0, 120).join("");
  const phone = [...(p?.phone != null ? String(p.phone) : "+0000000")].slice(0, 20).join("");
  const months = Number(o.months);
  const credit = Number(o.credit_uzs ?? 0);
  const PAY = `(SELECT id FROM payments WHERE provider = 'payme' AND external_id = ?)`;
  const stmts: Stmt[] = [
    txActive(t.id),
    { sql: `INSERT INTO group_requests (user_id, group_id, full_name, phone, option_code, status, decided_at) VALUES (?, ?, ?, ?, ?, 'joined', ?)`,
      params: [o.user_id, o.group_id, name, phone, o.option_code, now] },
    { sql: `INSERT INTO payments (user_id, provider, amount_uzs, months, status, external_id, group_request_id, paid_at, promo_code, credit_uzs)
            VALUES (?, 'payme', ?, ?, 'paid', ?, last_insert_rowid(), ?, ?, ?)`,
      params: [o.user_id, o.amount_uzs, o.months, t.id, now, o.promo_code, credit === 0 ? null : credit] },
    { sql: `UPDATE profiles SET discount_code = NULL, discount_pct = NULL, discount_scope = NULL, discount_until = NULL WHERE id = ? AND ? IS NOT NULL AND discount_code = ?`,
      params: [o.user_id, o.promo_code, o.promo_code] },
    { sql: `UPDATE group_requests SET payment_id = ${PAY} WHERE id = (SELECT group_request_id FROM payments WHERE provider = 'payme' AND external_id = ?)`, params: [t.id, t.id] },
    // yangi a'zo: now + oy; a'zo: greatest(now, coalesce(paid_until, now)) + oy
    { sql: `INSERT INTO group_members (group_id, user_id, paid_until) VALUES (?, ?, ${addMonthsSql(NOW, months)})
            ON CONFLICT (group_id, user_id) DO UPDATE SET paid_until = ${addMonthsSql(`max(${NOW}, coalesce(group_members.paid_until, ${NOW}))`, months)}, expiry_notified_at = NULL`,
      params: [o.group_id, o.user_id] },
    ...(credit > 0 ? consumeCreditStmts(o.user_id) : []),
    // navbat oxiri kredit o'chirilgandan keyin (Postgres'da ham shu tartib)
    { sql: `INSERT INTO subscriptions (user_id, plan, starts_at, ends_at, source, payment_id) SELECT ?, 'guruh', b, ${addMonthsSql("b", months)}, 'payment', ${PAY} FROM (SELECT ${SUBS_END} b)`,
      params: [o.user_id, t.id, o.user_id] },
    { sql: `UPDATE payme_orders SET status = 'paid', payment_id = ${PAY} WHERE code = ?`, params: [t.id, o.code] },
    { sql: `UPDATE payme_transactions SET state = 2, perform_time = ? WHERE id = ?`, params: [ts, t.id] },
    guardClear,
  ];
  await sql.batch(stmts);
  const pay = await one(sql, `SELECT id FROM payments WHERE provider = 'payme' AND external_id = ?`, [t.id]);
  return { result: { transaction: t.id, perform_time: ts, state: 2 }, group_payment_id: num(pay?.id) };
}
