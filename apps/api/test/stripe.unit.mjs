// 12.12 Stripe obunasi (S1–S11) — soxta Stripe API (fetch), haqiqiy SQL. node --import ./test/_cfstub.mjs test/stripe.unit.mjs
// (Sozlash pay.unit.mjs dan.) To'lov mantiqi — serversiz (16.11 audit, egasi qarori 5): darvozadan chiqarilgan premium / v21 / grow / v22 e2e to'plamlarining
// to'lov qismi shu yerda unit sifatida. Vaqt — soxta Date.now (sanaga bog'liq yiqilish yo'q: aksiya, imtiyoz, taklif muddati).
// Haqiqiy SQL (node:sqlite, schema.sql), batch — haqiqiy tranzaksiya (D1 kabi: bittasi yiqilsa hammasi qaytadi).
// node --import ./test/_cfstub.mjs test/pay.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

let T = Date.parse('2026-11-20T10:00:00+05:00'); // 11.11 aksiyasidan keyin — narx 19 990
const realNow = Date.now;
Date.now = () => T;
const DAY = 864e5;

const { Store } = await import('../src/store.mjs');
const { sha } = await import('../src/util.mjs');
const P = await import('../src/premium.mjs');
const ST = await import('../src/stripe.mjs');
const { PUBLIC_PREMIUM, premiumOf } = P;

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
for (const m of ['migrate_v31.sql', 'migrate_v35_audit.sql'])
  try {
    D.exec(readFileSync(new URL('../' + m, import.meta.url), 'utf8'));
  } catch {}
const failOn = null; // shu regexga mos so'rov batch ichida yiqiladi (baza xatosini taqlid)
const isRead = q => /^\s*(SELECT|WITH)/i.test(q) || /\bRETURNING\b/i.test(q);
function stmt(q) {
  const st = D.prepare(q);
  let a = [];
  const o = {
    q,
    bind(...x) {
      a = x;
      return o;
    },
    async run() {
      return { meta: { changes: Number(st.run(...a).changes) } };
    },
    async first() {
      return st.get(...a) ?? null;
    },
    async all() {
      return { results: st.all(...a), meta: {} };
    },
    exec() {
      if (failOn?.test(q)) throw new Error('D1 xato (sinov)');
      return isRead(q)
        ? { results: st.all(...a), meta: {} }
        : { results: [], meta: { changes: Number(st.run(...a).changes) } };
    },
  };
  return o;
}
const db = {
  prepare: stmt,
  batch: async list => {
    D.exec('BEGIN');
    try {
      const r = list.map(s => s.exec());
      D.exec('COMMIT');
      return r;
    } catch (e) {
      D.exec('ROLLBACK');
      throw e;
    }
  },
};
const ENV = {
  PAYME_MERCHANT_ID: 'm123',
  PAYME_KEY: 'test-payme-key',
  PAYME_LIVE: '1',
  CLICK_SERVICE_ID: '11111',
  CLICK_MERCHANT_ID: '22222',
  CLICK_SECRET: 'test-click-secret',
  BOT_USERNAME: 'doyse_uz_bot',
  APP_URL: 'https://doyse.uz',
  STRIPE_SECRET_KEY: 'sk_test_x',
  STRIPE_WEBHOOK_SECRET: 'whsec_test',
};
const mkS = () => {
  const s = new Store(db, ENV);
  s.dev = 1;
  return s;
};
let pass = 0;
const bad = [];
const ok = (c, m, x) => (c ? pass++ : bad.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : '')));
const subOf = pk => D.prepare('SELECT * FROM sub WHERE pk = ?').get(pk);
async function user(tg, name) {
  const pk = 'u:' + tg + ':jh',
    tok = ('tok' + tg).padEnd(40, 'x');
  D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run(pk, tg, 'jh', null, name, T);
  D.prepare("INSERT INTO tg_user (tg, r, lang, st, pk, blocked) VALUES (?, 's', 'uz', 'ok', ?, 0)").run(tg, pk);
  D.prepare('INSERT INTO kv (k, v) VALUES (?, ?)').run(
    'sk_' + (await sha(tok)),
    JSON.stringify({ tg, pk, gr: 'MEHMON', name, exp: T + 30 * DAY }),
  );
  return { pk, tg, stok: tok, w: { pk, gr: 'MEHMON', name, tg } };
}

const { PUBLIC_STRIPE, stripeWebhook, imzoOk, formEnc } = ST;
const { hmacHex } = await import('../src/util.mjs');
const pub = (a, b) => (PUBLIC_STRIPE[a] || PUBLIC_PREMIUM[a])(mkS(), b);

// --- soxta Stripe ---
const calls = [];
const SUBS = {};
globalThis.fetch = async (url, init = {}) => {
  const path = String(url).replace('https://api.stripe.com/v1/', '');
  const q = Object.fromEntries(new URLSearchParams(init.body || ''));
  calls.push({ path, method: init.method, q });
  const J = (o, s = 200) =>
    new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
  if (path === 'checkout/sessions') return J({ id: 'cs_1', url: 'https://checkout.stripe.com/c/pay/cs_1' });
  const m = /^subscriptions\/(\w+)$/.exec(path);
  if (m) {
    const s = SUBS[m[1]];
    if (!s) return J({ error: { message: 'no' } }, 404);
    if (init.method === 'DELETE') s.status = 'canceled';
    if (q.cancel_at_period_end) s.cancel_at_period_end = q.cancel_at_period_end === 'true';
    return J(s);
  }
  return J({ error: { message: 'unknown ' + path } }, 400);
};
const sec = () => Math.floor(T / 1000);
async function hook(ev, secret = 'whsec_test', t = sec()) {
  const body = JSON.stringify(ev);
  const sig = 't=' + t + ',v1=' + (await hmacHex(secret, t + '.' + body));
  const req = new Request('https://doyse.uz/api/pay/stripe', {
    method: 'POST',
    body,
    headers: { 'stripe-signature': sig },
  });
  return stripeWebhook(req, ENV, mkS());
}
const inv = (id, sub, start, days, amount, reason = 'subscription_cycle') => ({
  id,
  billing_reason: reason,
  amount_paid: amount * 100,
  parent: { subscription_details: { subscription: sub } },
  lines: { data: [{ period: { start, end: start + days * 86400 } }] },
});

// 1. formEnc va imzo
ok(formEnc({ a: { b: { 0: { c: 1 } } }, d: 'x y' }) === 'a%5Bb%5D%5B0%5D%5Bc%5D=1&d=x%20y', 'formEnc ichma-ich');
ok(!(await imzoOk('whsec_test', 't=' + sec() + ',v1=00', '{}')), 'noto‘g‘ri imzo — rad');
ok(
  !(await imzoOk(
    'whsec_test',
    't=' + (sec() - 900) + ',v1=' + (await hmacHex('whsec_test', sec() - 900 + '.{}')),
    '{}',
  )),
  'eski imzo — rad',
);
ok((await hook({ type: 'x' }, 'boshqa')).status === 400, 'webhook: begona kalit — 400');

// 2. Checkout: Premium oylik, 7 kun sinov, so'm (tiyin)
const A = await user(9001, 'Stripe Ali');
let r = await pub('stripe.holat', { stok: A.stok });
ok(r.ok && r.on === 1 && r.trial === 7 && r.narx.premium.m === 19990 && !r.subs.length, 'holat boshlang‘ich', r);
r = await pub('stripe.new', { stok: A.stok, tarif: 'premium', plan: 'm' });
ok(r.ok && r.url.startsWith('https://checkout.stripe.com') && r.trial === 7, 'stripe.new — Checkout URL', r);
const c = calls.at(-1).q;
ok(
  c.mode === 'subscription' &&
    c['line_items[0][price_data][currency]'] === 'uzs' &&
    c['line_items[0][price_data][unit_amount]'] === '1999000',
  'narx so‘mda (tiyin)',
  c,
);
ok(
  c['line_items[0][price_data][recurring][interval]'] === 'month' && c['subscription_data[trial_period_days]'] === '7',
  'oylik + 7 kun sinov',
  c,
);
ok(c['subscription_data[metadata][pk]'] === A.pk && c['metadata[tarif]'] === 'premium', 'metadata pk/tarif', c);
r = await pub('stripe.new', { stok: A.stok, tarif: 'premium', plan: 'y' });
ok(
  calls.at(-1).q['line_items[0][price_data][recurring][interval]'] === 'year' &&
    calls.at(-1).q['line_items[0][price_data][unit_amount]'] === '8990000',
  'yillik 89 900',
  calls.at(-1).q,
);
r = await pub('stripe.new', { stok: A.stok, tarif: 'premium', plan: 'q' });
ok(calls.at(-1).q['line_items[0][price_data][recurring][interval_count]'] === '3', '3 oylik', calls.at(-1).q);
ok((await pub('stripe.new', { tarif: 'premium' })).err === 'auth', 'kirmagan — auth');

// 3. checkout yakuni (sinov) → invoice.paid 0 so'm → 7 kun Premium
const meta = { pk: A.pk, tarif: 'premium', k: 'm', gr: 'MEHMON', tg: '9001', name: 'Stripe Ali' };
SUBS.sub_A = {
  id: 'sub_A',
  status: 'trialing',
  customer: 'cus_A',
  metadata: meta,
  items: { data: [{ current_period_end: sec() + 7 * 86400 }] },
};
ok(
  (
    await hook({
      type: 'checkout.session.completed',
      data: { object: { mode: 'subscription', subscription: 'sub_A' } },
    })
  ).status === 200,
  'checkout.session.completed',
);
r = await pub('stripe.new', { stok: A.stok, tarif: 'premium', plan: 'm' });
ok(r.err === 'bor', 'ikkinchi obuna — bor', r);
ok(
  (await hook({ type: 'invoice.paid', data: { object: inv('in_1', 'sub_A', sec(), 7, 0, 'subscription_create') } }))
    .status === 200,
  'invoice.paid (sinov)',
);
ok(subOf(A.pk)?.until === T + 7 * DAY && subOf(A.pk).src === 'stripe', 'sinov: 7 kun Premium', subOf(A.pk));
await hook({ type: 'invoice.paid', data: { object: inv('in_1', 'sub_A', sec(), 7, 0, 'subscription_create') } });
ok(subOf(A.pk).until === T + 7 * DAY, 'takror webhook — bir marta');
r = await pub('stripe.holat', { stok: A.stok });
ok(r.trial === 0 && r.subs[0]?.st === 'trialing' && r.subs[0].k === 'm', 'holat: sinov ishlatildi, obuna ko‘rinadi', r);

// 4. 7 kundan keyin yangilanish → +30 kun, bonus kunsiz
T += 7 * DAY;
SUBS.sub_A.status = 'active';
await hook({ type: 'invoice.paid', data: { object: inv('in_2', 'sub_A', sec(), 30, 19990) } });
ok(subOf(A.pk).until === T + 30 * DAY, 'yangilanish: +30 kun (EARLY_BONUS yo‘q)', [subOf(A.pk).until - T, 30 * DAY]);
ok(
  D.prepare("SELECT status, amount, method FROM pay WHERE id = 'S2'").get()?.status === 'paid',
  'pay buyurtma S… paid',
);

// 5. S7 bekor qilish — muddat oxirigacha
r = await pub('stripe.bekor', { stok: A.stok, tarif: 'premium' });
ok(r.ok && SUBS.sub_A.cancel_at_period_end === true, 'bekor: cancel_at_period_end', r);
ok((await premiumOf(mkS(), 'MEHMON', A.pk)).on === 1, 'bekordan keyin ham Premium davom etadi');
r = await pub('stripe.davom', { stok: A.stok, tarif: 'premium' });
ok(r.ok && SUBS.sub_A.cancel_at_period_end === false, 'qayta yoqish', r);

// 6. S8: yangilanish to'lovi o'tmadi → darhol to'xtaydi, imtiyoz yo'q
T += 30 * DAY + 3600e3;
await hook({ type: 'invoice.payment_failed', data: { object: inv('in_3', 'sub_A', sec(), 30, 0) } });
ok(SUBS.sub_A.status === 'canceled', 'to‘lov o‘tmadi — obuna bekor', SUBS.sub_A);
const p = await premiumOf(mkS(), 'MEHMON', A.pk);
ok(p.on === 0, 'Premium darhol o‘chdi (grace yo‘q)', p);
D.exec("UPDATE kv SET v = json_set(v, '$.exp', " + (T + 30 * DAY) + ") WHERE k LIKE 'sk_%'"); // sessiya muddati (soxta vaqt o'tdi)
r = await pub('stripe.new', { stok: A.stok, tarif: 'premium', plan: 'm' });
ok(
  r.ok && r.trial === 0 && calls.at(-1).q['subscription_data[trial_period_days]'] === undefined,
  'qayta obuna — sinovsiz',
  r,
);

// 7. VIP (Telegram akkaunt) — invoice.paid → vipPaid
const B = await user(9002, 'Stripe Vali');
r = await pub('stripe.new', { stok: B.stok, tarif: 'vip', plan: 'm' });
ok(
  r.ok &&
    calls.at(-1).q['line_items[0][price_data][unit_amount]'] === '4999000' &&
    calls.at(-1).q['metadata[pk]'] === 'tg:9002',
  'VIP Checkout',
  calls.at(-1).q,
);
const vm = { pk: 'tg:9002', tarif: 'vip', k: 'm', gr: 'vip', tg: '9002', name: 'Stripe Vali' };
SUBS.sub_B = {
  id: 'sub_B',
  status: 'active',
  customer: 'cus_B',
  metadata: vm,
  items: { data: [{ current_period_end: sec() + 30 * 86400 }] },
};
await hook({ type: 'invoice.paid', data: { object: inv('in_4', 'sub_B', sec(), 30, 49990, 'subscription_create') } });
const vo = D.prepare("SELECT status, gr, note FROM pay WHERE id = 'S4'").get();
ok(vo?.status === 'paid' && vo.gr === 'vip' && vo.note === 'vip:30', 'VIP buyurtma yopildi', vo);
const vk = D.prepare("SELECT v FROM kv WHERE k = 'vip_9002'").get();
ok(vk && JSON.parse(vk.v).until > T + 29 * DAY, 'VIP 30 kun ochildi', vk);

Date.now = realNow;
console.log(bad.length ? 'YIQILDI:\n' + bad.join('\n') : 'stripe.unit: ' + pass + ' ta tekshiruv o‘tdi');
process.exit(bad.length ? 1 : 0);
