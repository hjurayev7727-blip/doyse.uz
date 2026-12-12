// 12.12 (Sultan, S1–S11): Stripe — avtomatik yangilanadigan obuna (abonement). Payme/Click/Stars yonida (S2), ularni almashtirmaydi.
// Tariflar: Premium va VIP, har biri oylik / 3 oylik / yillik (S3); narx so'mda, hozirgi narxlar (S4); Stripe Checkout sahifasi (S5);
// sayt va mini app (S6: mini appda Checkout tashqi brauzerda ochiladi); Profilda o'zi bekor qiladi — muddat oxirigacha ishlaydi (S7);
// yangilanish to'lovi o'tmasa obuna darhol to'xtaydi, imtiyoz kunlari yo'q (S8); birinchi obunada 7 kun bepul, karta bilan (S9).
// Kalitlar — faqat Cloudflare secrets (S10): STRIPE_SECRET_KEY (sk_test_… / sk_live_…), STRIPE_WEBHOOK_SECRET (whsec_…).
// Har to'langan Stripe hisob-fakturasi (invoice.paid) — oddiy `pay` buyurtmasi (id «S…», method 'stripe') → orderPaid: Premium kunlari
// yoki VIP (vipPaid) xuddi Payme kabi ochiladi, xabar, ulush va PostHog shu yo'ldan. Takror webhook — bitta buyurtma (id = invoice).
import { now, rateOk, safeEq, hmacHex } from './util.mjs';
import { whoAuth, planOf, orderPaid, orderGet } from './premium.mjs';
import { VIP } from './ulush.mjs';
import { enqueue } from './outbox.mjs';

const API = 'https://api.stripe.com/v1/';
const STRIPE_VERSION = '2025-03-31.basil';
export const TRIAL_DAYS = 7;
export const TARIFLAR = ['premium', 'vip'];
export const MUDDAT = { m: [1, 'month'], q: [3, 'month'], y: [1, 'year'] };
const NOM = { m: 'oylik', q: '3 oylik', y: 'yillik' };

export const stripeOn = env => !!env?.STRIPE_SECRET_KEY;

// Narx jadvali (so'm). Premium — PLAN_DEF (admin plan.set bilan o'zgaradi); VIP 3 oylik / yillik — plan.vip_q_price / vip_y_price.
export function narxlar(plan) {
  return {
    premium: { m: plan.price, q: plan.q_price, y: plan.yr_price },
    vip: { m: plan.vip_price || VIP.narx, q: plan.vip_q_price || 129900, y: plan.vip_y_price || 449900 },
  };
}

// Stripe API: form-encoded; ichma-ich obyektlar — a[b][c]=…
export function formEnc(o, pre = '', out = []) {
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null) continue;
    const key = pre ? pre + '[' + k + ']' : k;
    if (typeof v === 'object') formEnc(v, key, out);
    else out.push(encodeURIComponent(key) + '=' + encodeURIComponent(String(v)));
  }
  return out.join('&');
}
export async function stripeApi(env, method, path, body) {
  const r = await fetch(API + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY,
      'Stripe-Version': STRIPE_VERSION,
      ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
    },
    body: body ? formEnc(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) console.error('stripe', path, r.status, j?.error?.message);
  return r.ok ? j : { err: j?.error?.message || 'stripe ' + r.status };
}

// Webhook imzosi: Stripe-Signature «t=…,v1=…»; HMAC-SHA256(secret, t + '.' + body); 5 daqiqadan eski — rad
export async function imzoOk(secret, header, body, tol = 300) {
  if (!secret || !header) return false;
  const p = {};
  for (const x of String(header).split(',')) {
    const i = x.indexOf('=');
    if (i > 0) (p[x.slice(0, i)] ||= []).push(x.slice(i + 1));
  }
  const t = Number(p.t?.[0]);
  if (!t || Math.abs(now() / 1000 - t) > tol) return false;
  const want = await hmacHex(secret, t + '.' + body);
  return (p.v1 || []).some(v => safeEq(v, want));
}

// Kim uchun: Premium — profil (pk); VIP — Telegram akkaunt ('tg:<tg>', ustpul.mjs bilan bir xil)
const egaPk = (w, tarif) => (tarif === 'vip' ? 'tg:' + w.tg : w.pk);
const holatKey = pk => 'str_' + pk;
const sinovKey = w => 'strt_' + (w.tg || w.pk); // 7 kunlik sinov — bitta Telegram akkauntga bir marta
const FAOL = ['active', 'trialing', 'past_due', 'incomplete'];

export const PUBLIC_STRIPE = {
  // Checkout sahifasi: { stok, tarif: 'premium'|'vip', plan: 'm'|'q'|'y', site: 1 } → { ok, url }
  async 'stripe.new'(S, b) {
    const env = S.env || {};
    if (!stripeOn(env)) return { err: 'method' };
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (String(w.pk).startsWith('ko_')) return { err: 'ko' };
    if (!rateOk('sn:' + w.pk, 10)) return { err: 'slow' };
    const tarif = TARIFLAR.includes(b.tarif) ? b.tarif : 'premium',
      k = MUDDAT[b.plan] ? b.plan : 'm';
    if (tarif === 'vip' && !w.tg) return { err: 'tgonly' };
    const pk = egaPk(w, tarif);
    const bor = await S.get(holatKey(pk));
    if (bor && FAOL.includes(bor.st)) return { err: 'bor', tarif: bor.tarif, k: bor.k, cancel: bor.cancel ? 1 : 0 };
    const narx = narxlar(await planOf(S))[tarif][k];
    if (!(narx > 0)) return { err: 'plan' };
    const sinov = !(await S.get(sinovKey(w)));
    const base = env.APP_URL || 'https://doyse.uz';
    const meta = {
      pk,
      tarif,
      k,
      gr: tarif === 'vip' ? 'vip' : String(w.gr || ''),
      tg: String(w.tg || ''),
      name: String(w.name || '').slice(0, 80),
    };
    const s = await stripeApi(env, 'POST', 'checkout/sessions', {
      mode: 'subscription',
      client_reference_id: pk,
      success_url: base + '/kabinet/tolovlar?stripe=ok',
      cancel_url: base + '/kabinet/tolovlar?stripe=bekor',
      locale: 'auto',
      line_items: {
        0: {
          quantity: 1,
          price_data: {
            currency: 'uzs',
            unit_amount: narx * 100, // UZS — 2 kasrli valyuta (tiyin)
            recurring: { interval: MUDDAT[k][1], interval_count: MUDDAT[k][0] },
            product_data: { name: 'Doyse ' + (tarif === 'vip' ? 'VIP' : 'Premium') + ' (' + NOM[k] + ')' },
          },
        },
      },
      metadata: meta,
      subscription_data: { metadata: meta, ...(sinov ? { trial_period_days: TRIAL_DAYS } : {}) },
    });
    if (s.err || !s.url) return { err: 'stripe' };
    return { ok: 1, url: s.url, trial: sinov ? TRIAL_DAYS : 0, amount: narx };
  },

  // Profil > To'lovlar: obuna holati
  async 'stripe.holat'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const out = {
      ok: 1,
      on: stripeOn(S.env) ? 1 : 0,
      narx: narxlar(await planOf(S)),
      trial: (await S.get(sinovKey(w))) ? 0 : TRIAL_DAYS,
      subs: [],
    };
    for (const pk of [w.pk, w.tg && 'tg:' + w.tg].filter(Boolean)) {
      const h = await S.get(holatKey(pk));
      if (h && FAOL.includes(h.st))
        out.subs.push({ tarif: h.tarif, k: h.k, st: h.st, end: h.end || 0, cancel: h.cancel ? 1 : 0 });
    }
    return out;
  },

  // S7: bekor qilish — avtoyechish to'xtaydi, to'langan muddat oxirigacha ishlaydi
  async 'stripe.bekor'(S, b) {
    const env = S.env || {};
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (!rateOk('sb:' + w.pk, 10)) return { err: 'slow' };
    const tarif = TARIFLAR.includes(b.tarif) ? b.tarif : 'premium';
    if (tarif === 'vip' && !w.tg) return { err: 'none' };
    const pk = egaPk(w, tarif),
      h = await S.get(holatKey(pk));
    if (!h?.sub || !FAOL.includes(h.st)) return { err: 'none' };
    const r = await stripeApi(env, 'POST', 'subscriptions/' + h.sub, { cancel_at_period_end: 'true' });
    if (r.err) return { err: 'stripe' };
    await S.set(holatKey(pk), { ...h, cancel: 1 });
    return { ok: 1, end: h.end || 0 };
  },
};

// Bekor qilingan, lekin muddati tugamagan obunani qayta yoqish
PUBLIC_STRIPE['stripe.davom'] = async (S, b) => {
  const w = await whoAuth(S, b);
  if (!w) return { err: 'auth' };
  if (!rateOk('sb:' + w.pk, 10)) return { err: 'slow' };
  const tarif = TARIFLAR.includes(b.tarif) ? b.tarif : 'premium';
  if (tarif === 'vip' && !w.tg) return { err: 'none' };
  const pk = egaPk(w, tarif),
    h = await S.get(holatKey(pk));
  if (!h?.sub || !FAOL.includes(h.st) || !h.cancel) return { err: 'none' };
  const r = await stripeApi(S.env || {}, 'POST', 'subscriptions/' + h.sub, { cancel_at_period_end: 'false' });
  if (r.err) return { err: 'stripe' };
  await S.set(holatKey(pk), { ...h, cancel: 0 });
  return { ok: 1 };
};

// Obuna obyektidan kv holatini yangilash (checkout, updated, deleted)
async function holatYoz(S, sub) {
  const m = sub?.metadata || {};
  if (!m.pk) return;
  const end = Number(sub.items?.data?.[0]?.current_period_end || sub.current_period_end || 0) * 1000;
  await S.set(holatKey(m.pk), {
    sub: sub.id,
    cus: typeof sub.customer === 'string' ? sub.customer : sub.customer?.id,
    tarif: m.tarif,
    k: m.k,
    st: sub.status,
    end,
    cancel: sub.cancel_at_period_end || sub.cancel_at ? 1 : 0,
    ts: now(),
  });
}
const subIdOf = inv =>
  inv?.parent?.subscription_details?.subscription ||
  (typeof inv?.subscription === 'string' ? inv.subscription : inv?.subscription?.id);

// invoice.paid → `pay` buyurtmasi → orderPaid (Premium kunlari yoki VIP). Kunlar — hisob-faktura davri (sinovda 7 kun).
export async function invoicePaid(S, inv, sub) {
  const m = sub?.metadata || {};
  if (!m.pk || !TARIFLAR.includes(m.tarif)) return { skip: 'meta' };
  const line = inv.lines?.data?.find(l => l.period?.end) || {};
  const days = Math.max(1, Math.round(((line.period?.end || 0) - (line.period?.start || 0)) / 86400));
  const id = 'S' + String(inv.id).replace(/^in_/, '');
  const vip = m.tarif === 'vip';
  const amount = Math.round(Number(inv.amount_paid || 0) / 100);
  await S.db
    .prepare(
      "INSERT OR IGNORE INTO pay (id, pk, gr, name, method, amount, days, status, note, ts) VALUES (?, ?, ?, ?, 'stripe', ?, ?, 'new', ?, ?)",
    )
    .bind(
      id,
      m.pk,
      vip ? 'vip' : m.gr || null,
      m.name || null,
      amount,
      vip ? 0 : days,
      vip ? 'vip:' + days : 'stripe:' + m.k,
      now(),
    )
    .run();
  const o = await orderGet(S, id);
  if (!o || o.status === 'paid') return { dup: 1 };
  return orderPaid(S, o, String(inv.id));
}

async function tgXabar(S, tg, text) {
  if (tg && S.env?.OUTBOX) await enqueue(S, [{ m: 'sendMessage', p: { chat_id: Number(tg), text } }]).catch(() => {});
}

export async function stripeWebhook(req, env, S) {
  const body = await req.text();
  if (!(await imzoOk(env.STRIPE_WEBHOOK_SECRET, req.headers.get('stripe-signature'), body)))
    return new Response('bad signature', { status: 400 });
  let e;
  try {
    e = JSON.parse(body);
  } catch {
    return new Response('bad json', { status: 400 });
  }
  const h = HODISA[e.type];
  return (h && (await h(S, env, e.data?.object || {}))) || new Response('ok');
}

const subGet = (env, id) => (id ? stripeApi(env, 'GET', 'subscriptions/' + id) : null);
// Har hodisa: undefined — 200 «ok»; Response — shu javob (500 bo'lsa Stripe qayta yuboradi)
const HODISA = {
  async 'checkout.session.completed'(S, env, o) {
    if (o.mode !== 'subscription') return;
    const sub = await subGet(env, typeof o.subscription === 'string' ? o.subscription : o.subscription?.id);
    if (!sub || sub.err) return;
    await holatYoz(S, sub);
    const m = sub.metadata || {};
    if (sub.status === 'trialing') await S.set('strt_' + (m.tg || m.pk), now()); // sinov bir marta
  },
  async 'invoice.paid'(S, env, o) {
    const sub = await subGet(env, subIdOf(o));
    if (!sub || sub.err) return new Response('retry', { status: 500 });
    await holatYoz(S, sub);
    await invoicePaid(S, o, sub);
  },
  // S8: yangilanish to'lovi o'tmadi — obuna darhol to'xtaydi (Premium davr oxirida o'zi tugagan, imtiyoz yo'q)
  async 'invoice.payment_failed'(S, env, o) {
    const sub = await subGet(env, subIdOf(o));
    if (!sub || sub.err || o.billing_reason !== 'subscription_cycle' || sub.status === 'canceled') return;
    const c = await stripeApi(env, 'DELETE', 'subscriptions/' + sub.id);
    await holatYoz(S, c.err ? sub : c);
    await tgXabar(
      S,
      sub.metadata?.tg,
      "❗️ Doyse obunasi uchun to'lov kartadan o'tmadi, obuna to'xtatildi. Qayta ulash: doyse.uz/kabinet/tolovlar",
    );
  },
  'customer.subscription.updated': (S, env, o) => holatYoz(S, o).then(() => undefined),
  'customer.subscription.deleted': (S, env, o) => holatYoz(S, o).then(() => undefined),
};
