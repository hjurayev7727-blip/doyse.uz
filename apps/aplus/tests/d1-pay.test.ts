// D1: «pay» guruhi RPC lari (src/lib/d1/rpc/pay.ts) Postgres bilan bir xil natija va yozuv beradi
import { beforeAll, describe, expect, it } from "vitest";
import { premiumKredit } from "../src/lib/d1/rpc/money";
// 20.12: prodda Premium krediti o'chiq; bu testlar eski kredit hisobining paritetini tekshiradi
premiumKredit.on = true;
import { RPCS_PAY } from "../src/lib/d1/rpc/pay";
import { norm, parity } from "./helpers/parity";

let P: Awaited<ReturnType<typeof parity>>;
const id = (n: number) => `00000000-0000-0000-0000-0000000f${String(n).padStart(4, "0")}`;
const ADM = id(1), T = id(2), R = id(3);
const [U1, U2, U3, U4, U5, U6, U7, U8, U9, U10, U11] = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21].map(id);
let G = 0;
const OPTS = [{ code: "oy", price_uzs: 300000, months: 1 }, { code: "imtihon", price_uzs: 500000, months: 2 }];

const q = (s: string, p: unknown[] = []) => P.pg.query(s, p);

beforeAll(async () => {
  P = await parity({ rpcs: RPCS_PAY });
  const names: Record<string, string> = { [ADM]: "Admin", [T]: "Ustoz", [R]: "Rustam Hamkor", [U10]: "Olim Valiyev" };
  for (const u of [ADM, T, R, U1, U2, U3, U4, U5, U6, U7, U8, U9, U10, U11])
    await q(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [u, `${u.slice(-4)}@x.uz`, JSON.stringify({ full_name: names[u] ?? `Talaba ${u.slice(-2)}` })]);
  await q(`update profiles set role = 'admin' where id = $1`, [ADM]);
  await q(`update profiles set role = 'teacher' where id = $1`, [T]);
  G = Number(((await q(`insert into groups (teacher_id, name, seats, options) values ($1, 'Kurs', 10, $2) returning id`, [T, JSON.stringify(OPTS)])).rows[0] as { id: number }).id);

  // U1: Premium cheki (chegirma kodi bilan), U2: dars cheki (Premium krediti bilan), U3: to'langan dars, U4/U5: kutilayotgan
  await q(`update profiles set discount_code = 'X10', discount_pct = 10, discount_scope = 'premium', discount_until = now() + interval '1 day' where id = $1`, [U1]);
  await q(`insert into payments (id, user_id, provider, amount_uzs, months, status, plan_code, promo_code) values (801, $1, 'manual', 44000, 1, 'pending', 'oy1', 'X10')`, [U1]);
  await q(`insert into payments (id, user_id, provider, amount_uzs, months, status, plan_code, paid_at) values (802, $1, 'manual', 129000, 3, 'paid', 'oy3', now() - interval '10 days')`, [U2]);
  await q(`insert into subscriptions (user_id, plan, starts_at, ends_at, source, payment_id) values ($1, 'oy3', now() - interval '10 days', now() + interval '80 days', 'payment', 802)`, [U2]);
  for (const [rid, u, st] of [[901, U2, "pending"], [902, U3, "joined"], [903, U4, "pending"]] as const)
    await q(`insert into group_requests (id, user_id, group_id, full_name, phone, status) values ($1, $2, $3, 'Ism', '+998901234567', $4)`, [rid, u, G, st]);
  await q(`insert into group_members (group_id, user_id, paid_until) values ($1, $2, now() + interval '29 days')`, [G, U3]);
  await q(`insert into payments (id, user_id, provider, amount_uzs, months, status, plan_code) values (806, $1, 'manual', 49000, 1, 'pending', 'oy1')`, [U5]);

  // promo kodlar
  await q(`insert into promo_codes (code, kind, days, max_uses) values ('DAYS5', 'days', 5, 1)`);
  await q(`insert into promo_codes (code, kind, pct, scope) values ('DISC20', 'discount', 20, 'premium')`);
  await q(`insert into promo_codes (code, kind, days, expires_at) values ('OLD', 'days', 3, now() - interval '1 day')`);
  await q(`insert into promo_codes (code, kind, days, active) values ('OFF', 'days', 3, false)`);

  // checkout eslatmalari: U6 — 2 soat oldin (1h), U7 — 25 soat oldin dars (24h, taklif bilan)
  await q(`update profiles set telegram_id = 6006, bot_enabled = true, checkout_at = now() - interval '2 hours', checkout_kind = 'premium', checkout_ref = 'oy1', checkout_via = 'bot' where id = $1`, [U6]);
  await q(`update profiles set telegram_id = 6007, bot_enabled = true, checkout_at = now() - interval '25 hours', checkout_kind = 'dars', checkout_ref = $2, checkout_via = 'payme' where id = $1`, [U7, `${G}:oy`]);
  // chegirma tugayapti
  await q(`update profiles set telegram_id = 6008, bot_enabled = true, discount_code = 'Z15', discount_pct = 15, discount_scope = 'all', discount_until = now() + interval '2 hours' where id = $1`, [U8]);
  // sinov: U9 — tugashiga 10 soat
  await q(`update profiles set telegram_id = 6009, bot_enabled = true, trial_used_at = now() - interval '2 days' where id = $1`, [U9]);
  await q(`insert into subscriptions (user_id, plan, starts_at, ends_at, source) values ($1, 'trial', now() - interval '2 days', now() + interval '10 hours', 'trial')`, [U9]);
  const qid = Number(((await q(`select min(id) m from questions`)).rows[0] as { m: number }).m);
  await q(`insert into attempts (id, user_id, mode, question_ids, finished_at, scaled_score, grade) values ('00000000-0000-4000-8000-000000000001', $1, 'mock', array[$2::bigint], now() - interval '1 day', 71.5, 'B')`, [U9, qid]);
  await q(`insert into attempt_answers (attempt_id, question_id, response, is_correct, answered_at) values ('00000000-0000-4000-8000-000000000001', $1, '"a"', true, now() - interval '1 day')`, [qid]);
  await q(`insert into topic_skill (user_id, unit, answered, correct) values ($1, 'd1', 5, 1), ($1, 'x9', 4, 2), ($1, 'd2', 5, 5)`, [U9]);
  const ci = (await q(`select min(id) m from course_items`)).rows[0] as { m: number | null };
  if (ci.m != null) {
    await q(`insert into assignments (group_id, title, mode, due_at, course_item_id) values ($1, 'Vazifa', 'practice', now() - interval '2 days', $2)`, [G, ci.m]);
  }

  // referal: R hamkor, U10 uning taklifi bilan kelgan
  await q(`update profiles set partner = true, telegram_id = 7003, bot_enabled = true where id = $1`, [R]);
  await q(`insert into bot_starts (telegram_id, source, referrer, created_at) values (7010, 'ref', $1, now() - interval '5 days')`, [R]);
  await q(`update profiles set telegram_id = 7010, bot_enabled = true, last_active_on = (now() - interval '5 days')::date where id = $1`, [U10]);
  await q(`insert into referral_rewards (referrer, referee, kind, days, created_at) values ($1, $2, 'mock', 3, now() - interval '5 days')`, [R, U10]);
  await q(`insert into referral_rewards (referrer, referee, kind, amount_uzs, status) values ($1, $2, 'commission', 20000, 'accrued')`, [R, U10]);
  await q(`insert into referral_milestones (id, user_id, level) values (501, $1, 5)`, [R]);
  // narx aksiyasi tugagan
  await q(`update plans set price_uzs = 99000, sale_until = now() - interval '1 hour' where code = 'oy3'`);
  await P.copy();
  // guruh so'rovli to'lovlar copy() dan keyin: eksport tartibida payments group_requests dan oldin (FK aylanasi)
  const at = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();
  await P.exec(`insert into payments (id, user_id, provider, amount_uzs, months, status, group_request_id, credit_uzs) values (803, ?, 'manual', 200000, 1, 'pending', 901, 100000)`, [U2]);
  await P.exec(`insert into payments (id, user_id, provider, amount_uzs, months, status, group_request_id, paid_at) values (804, ?, 'manual', 300000, 1, 'paid', 902, ?)`, [U3, at(-24)]);
  await P.exec(`insert into subscriptions (user_id, plan, starts_at, ends_at, source, payment_id) values (?, 'guruh', ?, ?, 'payment', 804)`, [U3, at(-24), at(29 * 24)]);
  await P.exec(`insert into payments (id, user_id, provider, amount_uzs, months, status, group_request_id, created_at) values (805, ?, 'manual', 300000, 1, 'pending', 903, ?)`, [U4, at(-5)]);
}, 180_000);

const same = async (fn: string, args: Record<string, unknown>, uid: string | null = null) => {
  const r = await P.rpc(fn, args, uid);
  expect(!!r.d1.error, `${fn} xato: pg=${r.pg.error} d1=${r.d1.error}`).toBe(!!r.pg.error);
  if (!r.pg.error) expect(norm(r.d1.data), fn).toEqual(norm(r.pg.data));
  return r;
};
const snap = async (s: string, p: unknown[] = []) => {
  const r = await P.snap(s, p);
  expect(r.d1).toEqual(r.pg);
  return r.d1;
};

describe("D1 pay: cheklar", () => {
  it("approve_payment: forbidden, not_found, Premium (chegirma o'chadi), dars (kredit, a'zolik), already", async () => {
    await same("approve_payment", { p_admin: U4, p_payment: 801 });
    await same("approve_payment", { p_admin: ADM, p_payment: 99999 });
    await same("approve_payment", { p_admin: ADM, p_payment: 801 });
    await same("approve_payment", { p_admin: T, p_payment: 803 }); // ustoz o'z guruhi chekini
    await same("approve_payment", { p_admin: ADM, p_payment: 803 });
    await same("approve_payment", { p_admin: ADM, p_payment: 806 });
    await same("approve_payment", { p_admin: ADM, p_payment: 806 });
    await snap(`select id, status, reviewed_by, paid_at from payments where id in (801, 803, 806) order by id`);
    await snap(`select user_id, plan, starts_at, ends_at, source, payment_id from subscriptions where user_id in (?, ?, ?) order by id`, [U1, U2, U5]);
    await snap(`select id, discount_code from profiles where id = ?`, [U1]);
    await snap(`select status, decided_at from group_requests where id = 901`);
    await snap(`select user_id, paid_until from group_members where group_id = ? order by user_id`, [G]);
  });

  it("reject_payment / mark_fake_payment / refund_payment", async () => {
    await same("reject_payment", { p_admin: U1, p_payment: 805, p_reason: "x" });
    await same("reject_payment", { p_admin: ADM, p_payment: 801, p_reason: "x" });
    await same("reject_payment", { p_admin: ADM, p_payment: 1, p_reason: "x" });
    await same("reject_payment", { p_admin: T, p_payment: 805, p_reason: "Chek noto'g'ri".repeat(60) });
    await snap(`select status, reviewed_by, reject_reason from payments where id = 805`);
    await snap(`select status from group_requests where id = 903`);

    await same("mark_fake_payment", { p_admin: T, p_payment: 805 });
    await same("mark_fake_payment", { p_admin: ADM, p_payment: 801 });
    await same("mark_fake_payment", { p_admin: ADM, p_payment: 805 });
    await same("mark_fake_payment", { p_admin: ADM, p_payment: 805 });
    await snap(`select fake, status, reject_reason from payments where id = 805`);
    await snap(`select fake_receipts from profiles where id = ?`, [U4]);

    await same("refund_payment", { p_admin: T, p_payment: 804, p_reason: "q" });
    await same("refund_payment", { p_admin: ADM, p_payment: 805, p_reason: "q" });
    await same("refund_payment", { p_admin: ADM, p_payment: 804, p_reason: "qaytarildi" });
    await same("refund_payment", { p_admin: ADM, p_payment: 804, p_reason: "qaytarildi" });
    await snap(`select status, reject_reason from payments where id = 804`);
    await snap(`select ends_at from subscriptions where payment_id = 804`);
    await snap(`select count(*) n from group_members where user_id = ?`, [U3]);
  });

  it("ops_pending_receipts", async () => {
    await P.exec(`insert into payments (id, user_id, provider, amount_uzs, months, status, created_at) values (807, ?, 'manual', 49000, 1, 'pending', ?)`, [U11, new Date(Date.now() - 3 * 3600_000).toISOString()]);
    await same("ops_pending_receipts", { p_hours: 2 });
    await same("ops_pending_receipts", { p_hours: null });
    await same("ops_pending_receipts", { p_hours: 10 });
  });
});

describe("D1 pay: Stars, Payme buyurtma, promo, sinov", () => {
  it("record_stars_payment: plan, group, kind, option, already", async () => {
    await same("record_stars_payment", { p_user: U11, p_kind: "plan", p_ref: "oy1", p_group: null, p_charge: "ch1", p_stars: 250 });
    await same("record_stars_payment", { p_user: U11, p_kind: "plan", p_ref: "oy1", p_group: null, p_charge: "ch1", p_stars: 250 });
    await same("record_stars_payment", { p_user: U11, p_kind: "plan", p_ref: "yoq", p_group: null, p_charge: "ch2", p_stars: 1 });
    await same("record_stars_payment", { p_user: U11, p_kind: "x", p_ref: "oy1", p_group: null, p_charge: "ch2", p_stars: 1 });
    await same("record_stars_payment", { p_user: U11, p_kind: "group", p_ref: "yoq", p_group: G, p_charge: "ch2", p_stars: 1 });
    await same("record_stars_payment", { p_user: U11, p_kind: "group", p_ref: "oy", p_group: 999999, p_charge: "ch2", p_stars: 1 });
    await same("record_stars_payment", { p_user: U11, p_kind: "group", p_ref: "imtihon", p_group: G, p_charge: "ch3", p_stars: 900 });
    await snap(`select provider, amount_uzs, months, status, external_id, plan_code, promo_code, credit_uzs, group_request_id is not null r from payments where provider = 'stars' order by id`);
    await snap(`select plan, starts_at, ends_at, source from subscriptions where user_id = ? order by id`, [U11]);
    await snap(`select full_name, phone, option_code, status, payment_id is not null p from group_requests where user_id = ?`, [U11]);
    await snap(`select paid_until from group_members where user_id = ?`, [U11]);
  });

  it("create_payme_order / create_payme_book_order: yangi, qayta ishlatish, xato", async () => {
    const a = await same("create_payme_order", { p_user: U6, p_plan: "oy1" });
    const b = await same("create_payme_order", { p_user: U6, p_plan: "oy1" });
    expect((b.d1.data as { code: string }).code).toBe((a.d1.data as { code: string }).code);
    await same("create_payme_order", { p_user: U6, p_plan: "yoq" });
    await same("create_payme_book_order", { p_user: U6, p_book: "qt", p_variant: "pdf", p_amount: 500 });
    const c = await same("create_payme_book_order", { p_user: U6, p_book: "qt", p_variant: "pdf", p_amount: 90000 });
    const d = await same("create_payme_book_order", { p_user: U6, p_book: "qt", p_variant: "pdf", p_amount: 90000 });
    expect((d.d1.data as { code: string }).code).toBe((c.d1.data as { code: string }).code);
    await same("create_payme_book_order", { p_user: U6, p_book: "nope", p_variant: "pdf", p_amount: 90000 });
    const s = await P.snap(`select user_id, kind, plan_code, months, amount_uzs, status, book_code, book_variant from payme_orders where user_id = ? order by kind`, [U6]);
    expect(s.d1).toEqual(s.pg);
  });

  it("redeem_promo: not_found, expired, days, already, used_up, discount", async () => {
    await same("redeem_promo", { p_user: U5, p_code: "off" });
    await same("redeem_promo", { p_user: U5, p_code: "yoq" });
    await same("redeem_promo", { p_user: U5, p_code: " old " });
    await same("redeem_promo", { p_user: U5, p_code: " days5 " });
    await same("redeem_promo", { p_user: U5, p_code: "DAYS5" });
    await same("redeem_promo", { p_user: U6, p_code: "DAYS5" });
    await same("redeem_promo", { p_user: U6, p_code: "disc20" });
    await snap(`select code, used from promo_codes order by code`);
    await snap(`select code, user_id from promo_redemptions order by code, user_id`);
    await snap(`select id, discount_code, discount_pct, discount_scope, discount_until from profiles where id in (?, ?) order by id`, [U5, U6]);
    await snap(`select plan, starts_at, ends_at, source from subscriptions where user_id = ? and source = 'promo'`, [U5]);
  });

  it("start_trial: not_found, premium, ok, used", async () => {
    await same("start_trial", { p_user: id(9999) });
    await same("start_trial", { p_user: U5 });
    await same("start_trial", { p_user: U8 });
    await same("start_trial", { p_user: U8 });
    await snap(`select plan, starts_at, ends_at, source from subscriptions where user_id = ? and source = 'trial'`, [U8]);
    await snap(`select trial_used_at, trial_notice from profiles where id = ?`, [U8]);
  });
});

describe("D1 pay: eslatmalar", () => {
  it("pay_nudge_due / claim_pay_nudge / mark_checkout", async () => {
    await same("pay_nudge_due", { p_limit: 50 });
    await same("claim_pay_nudge", { p_user: U6, p_step: "1h" });
    await same("claim_pay_nudge", { p_user: U6, p_step: "1h" });
    await same("claim_pay_nudge", { p_user: U6, p_step: "2h" });
    await same("claim_pay_nudge", { p_user: U7, p_step: "24h" });
    await same("claim_pay_nudge", { p_user: U7, p_step: "24h" });
    await same("claim_pay_nudge", { p_user: U1, p_step: "1h" });
    await snap(`select id, pay_nudge_1h_at, pay_nudge_24h_at, discount_code, discount_pct, discount_scope, discount_until, comeback_offer_at from profiles where id in (?, ?) order by id`, [U6, U7]);
    await same("pay_nudge_due", { p_limit: null });
    await same("mark_checkout", { p_user: U9, p_kind: "premium", p_ref: "oy3".padEnd(80, "x"), p_via: "card" });
    await same("mark_checkout", { p_user: U10, p_kind: "boshqa", p_ref: "oy3", p_via: "card" });
    await snap(`select id, checkout_kind, checkout_ref, checkout_via, checkout_at from profiles where id in (?, ?) order by id`, [U9, U10]);
  });

  it("discount_ending_due / claim_discount_reminder / end_expired_sales", async () => {
    await same("discount_ending_due", { p_limit: 10 });
    await same("claim_discount_reminder", { p_user: U8 });
    await same("claim_discount_reminder", { p_user: U8 });
    await same("discount_ending_due", { p_limit: 10 });
    await snap(`select discount_reminded_until from profiles where id = ?`, [U8]);
    await same("end_expired_sales", {});
    await same("end_expired_sales", {});
    await snap(`select code, price_uzs, sale_until from plans order by code`);
  });

  it("trial_notices / trial_progress / group_debts / dars_free_seats", async () => {
    await same("trial_notices", {});
    await same("trial_progress", { p_user: U9 });
    await same("trial_progress", { p_user: U1 });
    await same("group_debts", { p_group: G });
    await same("dars_free_seats", {});
  });
});

describe("D1 pay: Doyse Premium", () => {
  it("doyse_premium_set: arg xato, noop, pending, foydalanuvchi, cut", async () => {
    const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();
    await same("doyse_premium_set", { p_tg: 0, p_until: inDays(5), p_plan: "premium", p_ref: null, p_cut: false });
    await same("doyse_premium_set", { p_tg: 5555, p_until: inDays(5), p_plan: "gold", p_ref: null, p_cut: false });
    await same("doyse_premium_set", { p_tg: 5555, p_until: inDays(-1), p_plan: "premium", p_ref: null, p_cut: false });
    await same("doyse_premium_set", { p_tg: 5555, p_until: inDays(5), p_plan: "premium", p_ref: "r1", p_cut: false });
    await same("doyse_premium_set", { p_tg: 5555, p_until: inDays(3), p_plan: "vip", p_ref: null, p_cut: false });
    await same("doyse_premium_set", { p_tg: 5555, p_until: inDays(2), p_plan: "vip", p_ref: null, p_cut: true });
    await snap(`select telegram_id, plan, ends_at, ref from doyse_premium_pending`);
    await same("doyse_premium_set", { p_tg: 6007, p_until: inDays(4), p_plan: "trial", p_ref: null, p_cut: false });
    await same("doyse_premium_set", { p_tg: 6007, p_until: inDays(2), p_plan: "premium", p_ref: null, p_cut: false });
    await same("doyse_premium_set", { p_tg: 6007, p_until: inDays(1), p_plan: "premium", p_ref: null, p_cut: true });
    await same("doyse_premium_set", { p_tg: 6007, p_until: inDays(-1), p_plan: "premium", p_ref: null, p_cut: false });
    await snap(`select plan, ends_at, source from subscriptions where user_id = ? and source = 'doyse'`, [U7]);
    await snap(`select trial_used_at from profiles where id = ?`, [U7]);
  });
});

describe("D1 pay: referal", () => {
  it("bot_referral_info / ensure_ref_code / partner va payout", async () => {
    await same("bot_referral_info", { p_telegram: 1 });
    const r = await P.rpc("bot_referral_info", { p_telegram: 7003 });
    expect(norm({ ...(r.d1.data as object), code: 0 })).toEqual(norm({ ...(r.pg.data as object), code: 0 }));
    expect((r.d1.data as { code: string }).code).toMatch(/^[a-z0-9]{7}$/);
    // ensure_ref_code: mavjud kod qaytadi
    await P.exec(`update profiles set ref_code = 'abc1234' where id = ?`, [U10]);
    await same("ensure_ref_code", { p_user: U10 });
    const n = await P.rpc("ensure_ref_code", { p_user: U11 });
    expect(n.d1.data).toMatch(/^[a-z0-9]{7}$/);
    await same("ensure_ref_code", { p_user: id(9999) });

    await same("bot_become_partner", { p_telegram: 6009 });
    await same("bot_become_partner", { p_telegram: 1 });
    await same("bot_set_payout", { p_telegram: 6009, p_mode: "cash" });
    await same("bot_set_payout", { p_telegram: 6009, p_mode: "pul" });
    await same("bot_set_payout", { p_telegram: 6008, p_mode: "cash" });
    await snap(`select id, partner, partner_payout from profiles where telegram_id in (6008, 6009) order by id`);

    await same("admin_set_partner", { p_admin: U1, p_user: U8, p_on: true });
    await same("admin_set_partner", { p_admin: ADM, p_user: U8, p_on: true });
    await same("admin_set_partner", { p_admin: ADM, p_user: id(9999), p_on: true });
    await snap(`select partner from profiles where id = ?`, [U8]);
  });

  it("admin_referrers / admin_ref_top / admin_ref_week / referral_notices / admin_referral_milestones", async () => {
    await same("admin_referrers", { p_admin: U1 });
    // tartib: accrued, paid, invited bo'yicha; teng qatorlar tartibi Postgres'da ham aniqlanmagan — user_id bo'yicha solishtiramiz
    const ar = await P.rpc("admin_referrers", { p_admin: ADM });
    const byId = (x: unknown) => [...(norm(x) as { user_id: string }[])].sort((a, b) => a.user_id.localeCompare(b.user_id));
    expect(byId(ar.d1.data)).toEqual(byId(ar.pg.data));
    expect((ar.d1.data as { user_id: string }[])[0].user_id).toBe(R);
    // asl funksiya har doim yiqiladi (pastga qarang); D1 da admin bo'lmasa — bo'sh
    expect((await P.rpc("admin_referral_milestones", { p_admin: U1 })).d1.data).toEqual([]);
    for (const fn of ["admin_ref_top", "admin_ref_week"]) {
      await same(fn, { p_admin: U1, p_days: 7 });
      await same(fn, { p_admin: ADM, p_days: 7 });
      await same(fn, { p_admin: ADM, p_days: 1 });
      await same(fn, { p_admin: ADM, p_days: null });
    }
    await same("referral_notices", {});
  });

  it("admin_payout_partner / admin_decide_milestone", async () => {
    await same("admin_payout_partner", { p_admin: U1, p_user: R });
    await same("admin_payout_partner", { p_admin: ADM, p_user: R });
    await same("admin_payout_partner", { p_admin: ADM, p_user: R });
    await snap(`select kind, status, amount_uzs from referral_rewards order by id`);

    await same("admin_decide_milestone", { p_admin: U1, p_id: 501, p_status: "approved" });
    await same("admin_decide_milestone", { p_admin: ADM, p_id: 501, p_status: "bad" });
    await same("admin_decide_milestone", { p_admin: ADM, p_id: 501, p_status: "approved" });
    await same("admin_decide_milestone", { p_admin: ADM, p_id: 501, p_status: "rejected" });
    await same("admin_decide_milestone", { p_admin: ADM, p_id: 501, p_status: "sent" });
    await snap(`select status, decided_by, decided_at from referral_milestones`);
    // Postgres'dagi asl funksiya «column reference "id" is ambiguous» bilan yiqiladi (RETURNS TABLE id ↔ profiles.id) —
    // D1 nusxasi ishlaydigan natija beradi; shaklini tekshiramiz
    const pg = await P.rpc("admin_referral_milestones", { p_admin: ADM });
    expect(pg.pg.error).toMatch(/ambiguous/);
    expect(norm(pg.d1.data)).toEqual([{ id: "ID", user_id: R, full_name: "Rustam Hamkor", telegram_username: null, telegram_id: "ID", level: 5,
      status: "sent", created_at: expect.any(String), active: 1, fast24: 1, samename: 0, gone: 1 }]);
  });
});
