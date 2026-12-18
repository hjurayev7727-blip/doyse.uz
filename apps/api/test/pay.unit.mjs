// To'lov mantiqi — serversiz (16.11 audit, egasi qarori 5): darvozadan chiqarilgan premium / v21 / grow / v22 e2e to'plamlarining
// to'lov qismi shu yerda unit sifatida. Vaqt — soxta Date.now (sanaga bog'liq yiqilish yo'q: aksiya, imtiyoz, taklif muddati).
// Haqiqiy SQL (node:sqlite, schema.sql), batch — haqiqiy tranzaksiya (D1 kabi: bittasi yiqilsa hammasi qaytadi).
// node --import ./test/_cfstub.mjs test/pay.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

let T = Date.parse('2026-11-20T10:00:00+05:00'); // 11.11 aksiyasidan keyin — narx 19 990
const realNow = Date.now;
Date.now = () => T;
const DAY = 864e5;

const { Store } = await import('../src/store.mjs');
const { sha } = await import('../src/util.mjs');
const P = await import('../src/premium.mjs');
const {
  PUBLIC_PREMIUM,
  ADMIN_PREMIUM,
  orderPaid,
  orderGet,
  orderCancel,
  grantDays,
  premiumOf,
  priceFor,
  planOf,
  manualOrder,
  starsPaid,
  paymeHandler,
  clickHandler,
  payReturnUrl,
} = P;

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
for (const m of ['migrate_v31.sql', 'migrate_v35_audit.sql'])
  try {
    D.exec(readFileSync(new URL('../' + m, import.meta.url), 'utf8'));
  } catch {}
let failOn = null; // shu regexga mos so'rov batch ichida yiqiladi (baza xatosini taqlid)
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
};
const mkS = () => {
  const s = new Store(db, ENV);
  s.dev = 1;
  return s;
};
let pass = 0;
const bad = [];
const ok = (c, m, x) => (c ? pass++ : bad.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : '')));
const md5 = s => createHash('md5').update(s).digest('hex');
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
const pub = (a, b) => PUBLIC_PREMIUM[a](mkS(), b),
  adm = (a, b) => ADMIN_PREMIUM[a](mkS(), b);
await mkS().set('plan', { manual: 'Karta: 8600 0000 0000 0001. Narx 19 990 so‘m.' });

// --- 1. sinov (premium.test 3) ---
const A = await user(8001, 'Karimov Aziz');
let r = await pub('sub.status', { stok: A.stok });
ok(
  r.ok && r.on === 0 && r.price === 19990 && r.methods.payme && r.methods.click,
  'sub.status boshlang‘ich (aksiya tugagan — 19 990)',
  r,
);
ok(
  r.plans[0].k === 'm' && r.plans[0].was === 100000 && r.manual.includes('19 990'),
  'sub.status: oylik plans[].was = 100 000 (odatiy narx)',
  r.plans,
);
r = await pub('sub.trial', { stok: A.stok });
ok(r.ok && r.until === T + 3 * DAY, 'sinov 3 kun', r);
ok((await pub('sub.trial', { stok: A.stok })).err === 'used', 'sinov bir marta');

// --- 2. qo'lda to'lov va tasdiq (premium.test 5) ---
r = await pub('pay.new', { stok: A.stok, method: 'manual' });
const MID = r.id;
ok(r.ok && r.pending === 1 && r.amount === 19990, 'qo‘lda so‘rov', r);
ok((await pub('pay.new', { stok: A.stok, method: 'manual' })).id === MID, 'takror so‘rov — o‘sha');
r = await adm('pay.approve', { id: MID, ok: 1 });
ok(
  r.ok && r.status === 'paid' && r.until === T + 3 * DAY + 30 * DAY,
  'tasdiq: sinov ustiga +30 kun (sinovga bonus yo‘q)',
  r,
);
ok((await adm('pay.approve', { id: MID, ok: 1 })).err === 'none', 'ikki marta tasdiqlanmaydi');
ok(D.prepare("SELECT 1 FROM kv WHERE k = 'pg_' || ?").get(MID), 'pg_ belgisi yozildi');

// --- 3. atomarlik: obuna yozuvida xato — buyurtma ham «paid» bo'lmaydi, qayta urinish ishlaydi ---
const B = await user(8002, 'Sobirov Jasur');
r = await pub('pay.new', { stok: B.stok, method: 'payme' });
const PO = r.id;
ok(r.ok && r.url.startsWith('https://checkout.paycom.uz/'), 'payme havolasi', r);
const pq = Buffer.from(r.url.slice('https://checkout.paycom.uz/'.length), 'base64').toString();
ok(
  pq.includes('ac.order_id=' + PO + ';a=1999000') && pq.endsWith(';c=' + payReturnUrl(ENV, PO)),
  'payme qaytish manzili — Mini App startapp',
  pq,
);
ok(
  payReturnUrl(ENV, 'D1') === 'https://t.me/doyse_uz_bot?startapp=paid_D1' &&
    payReturnUrl({}, 'D2') === 'https://t.me/doyse_uz_bot?startapp=paid_D2',
  'payReturnUrl',
);
const pm = async (method, params, key = 'test-payme-key') =>
  (
    await paymeHandler(
      new Request('https://x/api/pay/payme', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: 'Basic ' + btoa('Paycom:' + key) },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      }),
      ENV,
      mkS(),
    )
  ).json();
ok(
  (await pm('CheckPerformTransaction', { amount: 1999000, account: { order_id: PO } }, 'wrong')).error?.code === -32504,
  'payme: noto‘g‘ri kalit',
);
ok(
  (await pm('CheckPerformTransaction', { amount: 100, account: { order_id: PO } })).error?.code === -31001,
  'payme: noto‘g‘ri summa',
);
ok(
  (await pm('CheckPerformTransaction', { amount: 1999000, account: { order_id: 'NOPE' } })).error?.code === -31050,
  'payme: buyurtma yo‘q',
);
r = await pm('CheckPerformTransaction', { amount: 1999000, account: { order_id: PO } });
ok(r.result?.allow === true && r.result.detail.items[0].code === '10899001001000000', 'payme: check + fiskal', r);
const TX = 'pmtx1';
ok(
  (await pm('CreateTransaction', { id: TX, time: T, amount: 1999000, account: { order_id: PO } })).result?.state === 1,
  'payme: create',
);
ok(
  (await pm('CreateTransaction', { id: TX, time: T, amount: 1999000, account: { order_id: PO } })).result?.state === 1,
  'payme: create idempotent',
);
ok(
  (await pm('CreateTransaction', { id: TX + 'x', time: T, amount: 1999000, account: { order_id: PO } })).error?.code ===
    -31050,
  'payme: ikkinchi tranzaksiya rad',
);
failOn = /INSERT INTO sub/;
let threw = 0;
try {
  await pm('PerformTransaction', { id: TX });
} catch {
  threw = 1;
}
failOn = null;
ok(
  threw &&
    (await orderGet(mkS(), PO)).status === 'new' &&
    D.prepare('SELECT state FROM ptx WHERE id = ?').get(TX).state === 1 &&
    !subOf(B.pk),
  'xato: buyurtma «new», ptx 1, obuna yo‘q (yarim holat yo‘q)',
);
T += 5000;
r = await pm('PerformTransaction', { id: TX });
ok(r.result?.state === 2 && r.result.perform_time === T, 'payme: qayta Perform — bajarildi', r);
ok(
  subOf(B.pk)?.until === T + 30 * DAY && (await orderGet(mkS(), PO)).status === 'paid',
  'qayta urinishda Premium berildi',
  subOf(B.pk),
);
ok(
  (await pm('PerformTransaction', { id: TX })).result?.state === 2 && subOf(B.pk).until === T + 30 * DAY,
  'payme: Perform idempotent (kun qo‘shilmaydi)',
);
r = await pm('CheckTransaction', { id: TX });
ok(r.result?.state === 2 && r.result.cancel_time === 0, 'payme: CheckTransaction', r);
ok(
  (await pm('GetStatement', { from: T - DAY, to: T + DAY })).result?.transactions?.length === 1,
  'payme: GetStatement',
);
// kalit almashtirish — bazada ochiq kalit yo'q
ok((await pm('ChangePassword', { password: 'yangi-kalit-12345' })).result?.success === true, 'payme: ChangePassword');
const kv = JSON.parse(D.prepare("SELECT v FROM kv WHERE k = 'pm_key'").get().v);
ok(kv.h && !kv.key && !JSON.stringify(kv).includes('yangi-kalit'), 'pm_key — faqat xesh', kv);
ok((await pm('CheckTransaction', { id: 'x' })).error?.code === -32504, 'payme: eski kalit endi yaroqsiz');
ok(
  (await pm('CheckTransaction', { id: 'x' }, 'yangi-kalit-12345')).error?.code === -31003,
  'payme: yangi kalit ishlaydi',
);
// eski (ochiq) yozuv — ishlaydi va birinchi so'rovda xeshga o'tadi
D.prepare("UPDATE kv SET v = ? WHERE k = 'pm_key'").run(
  JSON.stringify({ key: 'eski-ochiq-kalit-1', base: md5('doyse:test-payme-key'), t: 1 }),
);
ok(
  (await pm('CheckTransaction', { id: 'x' }, 'eski-ochiq-kalit-1')).error?.code === -31003,
  'payme: eski ochiq yozuv ishlaydi',
);
ok(!JSON.parse(D.prepare("SELECT v FROM kv WHERE k = 'pm_key'").get().v).key, 'eski ochiq yozuv xeshga o‘tdi');
ok(
  (await pm('ChangePassword', { password: 'test-payme-key' }, 'eski-ochiq-kalit-1')).result?.success === true,
  'payme: kalit qaytarildi',
);
// bekor qilish — bir marta ayiriladi
r = await pm('CancelTransaction', { id: TX, reason: 5 });
ok(r.result?.state === -2, 'payme: bajarilgandan keyin bekor', r);
ok(
  (await orderGet(mkS(), PO)).status === 'refund' &&
    subOf(B.pk).until === T &&
    !(await premiumOf(mkS(), 'MEHMON', B.pk)).on,
  'bekor → refund, Premium olindi',
  subOf(B.pk),
);
ok(
  (await pm('CancelTransaction', { id: TX, reason: 5 })).result?.state === -2 && subOf(B.pk).until === T,
  'qayta bekor — ikkinchi marta ayirilmaydi',
);
ok((await pm('Foo', {})).error?.code === -32601, 'payme: metod yo‘q');

// --- 4. Click (premium.test 7) ---
r = await pub('pay.new', { stok: B.stok, method: 'click' });
const CO = r.id;
ok(
  r.ok && r.url.includes('transaction_param=' + CO) && r.url.includes(encodeURIComponent(payReturnUrl(ENV, CO))),
  'click havolasi',
  r.url,
);
const ck = async (action, extra = {}, badSign) => {
  const f = {
    click_trans_id: '777001',
    service_id: '11111',
    click_paydoc_id: '1',
    merchant_trans_id: CO,
    amount: '19990',
    action: String(action),
    error: '0',
    error_note: 'Success',
    sign_time: '2026-11-20 10:00:00',
    ...extra,
  };
  f.sign_string = badSign
    ? 'x'.repeat(32)
    : md5(
        f.click_trans_id +
          f.service_id +
          'test-click-secret' +
          f.merchant_trans_id +
          (action === 1 ? f.merchant_prepare_id : '') +
          f.amount +
          f.action +
          f.sign_time,
      );
  return (
    await clickHandler(
      new Request('https://x/api/pay/click', { method: 'POST', body: new URLSearchParams(f).toString() }),
      ENV,
      mkS(),
    )
  ).json();
};
ok((await ck(0, {}, true)).error === -1, 'click: imzo xato');
ok((await ck(0, { amount: '100' })).error === -2, 'click: summa');
r = await ck(0);
const PREP = r.merchant_prepare_id;
ok(r.error === 0 && PREP, 'click: prepare', r);
ok((await ck(1, { merchant_prepare_id: '1' })).error === -6, 'click: prepare id xato');
ok((await ck(1, { merchant_prepare_id: String(PREP) })).error === 0, 'click: complete');
ok((await ck(1, { merchant_prepare_id: String(PREP) })).error === -4, 'click: allaqachon to‘langan');
ok(
  subOf(B.pk).until === T + 30 * DAY && (await pub('pay.check', { stok: B.stok, id: CO })).status === 'paid',
  'click → Premium (refund ustidan to‘liq 30 kun)',
);
ok((await pub('pay.check', { stok: A.stok, id: CO })).err === 'none', 'begona buyurtma ko‘rinmaydi');

// --- 5. Stars ---
const C = await user(8003, 'Tursunova Malika');
D.prepare(
  "INSERT INTO pay (id, pk, gr, name, method, amount, days, status, ts) VALUES ('DSTARS0001', ?, 'MEHMON', 'T', 'stars', 100, 30, 'new', ?)",
).run(C.pk, T);
await starsPaid(mkS(), ENV, C.tg, { invoice_payload: 'DSTARS0001', currency: 'XTR', total_amount: 5 });
ok((await orderGet(mkS(), 'DSTARS0001')).status === 'cancel' && !subOf(C.pk), 'stars: noto‘g‘ri summa — bekor');
D.prepare(
  "INSERT INTO pay (id, pk, gr, name, method, amount, days, status, ts) VALUES ('DSTARS0002', ?, 'MEHMON', 'T', 'stars', 100, 30, 'new', ?)",
).run(C.pk, T);
await starsPaid(mkS(), ENV, C.tg, {
  invoice_payload: 'DSTARS0002',
  currency: 'XTR',
  total_amount: 100,
  telegram_payment_charge_id: 'ch_1',
});
ok(subOf(C.pk)?.until === T + 30 * DAY && subOf(C.pk).src === 'stars', 'stars → Premium');

// --- 6. parallel: ikki tasdiq bir vaqtda — bitta o'tadi, kun bir marta; grantDays yo'qotmaydi ---
const E = await user(8004, 'Parallel Bek');
r = await manualOrder(mkS(), E.w, 'x', null, 'm');
const [p1, p2] = await Promise.all([
  orderPaid(mkS(), await orderGet(mkS(), r.id), 'a'),
  orderPaid(mkS(), await orderGet(mkS(), r.id), 'b'),
]);
ok(
  [p1, p2].filter(x => x.dup).length === 1 && subOf(E.pk).until === T + 30 * DAY,
  'parallel tasdiq: bitta o‘tadi, +30 bir marta',
  [p1.dup, p2.dup, subOf(E.pk)],
);
await Promise.all([grantDays(mkS(), E.pk, 3, 'ref'), grantDays(mkS(), E.pk, 3, 'shop')]);
ok(subOf(E.pk).until === T + 36 * DAY, 'parallel grantDays: ikkalasi ham qo‘shildi (+6)', subOf(E.pk));
ok(subOf(E.pk).src === 'manual', 'bonus kunlar pullik manbani almashtirmaydi');

// --- 7. v21: erta uzaytirish +3, imtiyoz (grace), vaqtinchalik Premium ---
const F = await user(8005, 'Toshev Sardor');
D.prepare("INSERT INTO sub (pk, until, trial, src, ts) VALUES (?, ?, 0, 'payme', ?)").run(F.pk, T + 10 * DAY, T);
r = await manualOrder(mkS(), F.w, 'x', 'FID1', 'm');
ok(r.temp === 0, 'faol obunada vaqtinchalik Premium berilmaydi', r);
await adm('pay.approve', { id: r.id, ok: 1 });
ok(subOf(F.pk).until === T + 10 * DAY + 33 * DAY, 'erta uzaytirish: 30 + 3 kun bonus', (subOf(F.pk).until - T) / DAY);
const T0 = T;
T = subOf(F.pk).until + DAY;
let p = await premiumOf(mkS(), 'MEHMON', F.pk);
ok(p.on === 1 && p.grace === 1, 'grace: tugagach 3 kun ochiq', p);
T += 3 * DAY;
p = await premiumOf(mkS(), 'MEHMON', F.pk);
ok(p.on === 0, 'grace 3 kundan keyin tugaydi', p);
T = T0;
const G = await user(8006, 'Grovov Sardor');
r = await manualOrder(mkS(), G.w, 'chek', 'FID2', 'm');
const GO = r.id;
ok(r.temp === T + DAY && (await premiumOf(mkS(), 'MEHMON', G.pk)).temp === 1, 'chek → 24 soat vaqtinchalik Premium', r);
ok((await manualOrder(mkS(), G.w, 'chek', 'FID3', 'm')).temp === 0, 'bir buyurtmaga bir marta vaqtinchalik Premium');
await orderCancel(mkS(), await orderGet(mkS(), GO), 'rad');
ok(!(await premiumOf(mkS(), 'MEHMON', G.pk)).on, 'rad etildi — vaqtinchalik Premium o‘chdi');
r = await manualOrder(mkS(), G.w, 'chek', 'FID4', 'm');
ok(r.ok && r.temp === 0, 'rad etilgandan keyin vaqtinchalik Premium yo‘q', r);
await orderCancel(mkS(), await orderGet(mkS(), r.id), 'x');

// --- 8. grow: 9 900 taklifi va kechikkan chek ---
const H = await user(8007, 'Taklifov Ali');
await mkS().set('of_' + H.pk, { price: 9900, until: T + DAY, k: 'trial' });
const plan = { ...(await planOf(mkS())), yr_on: 1 }; // 18.12 (Sultan): yillik doim — 6 oy narxida
ok((await planOf(mkS())).yr_on === 1 && (await planOf(mkS())).yr_price === 89900, 'yillik tarif doim, 89 900');
r = await priceFor(mkS(), plan, H.pk, 'm');
ok(r.price === 9900 && r.full === 19990, 'taklif narxi 9 900', r);
ok((await priceFor(mkS(), plan, H.pk, 'y')).price === 89900, 'taklif faqat oylikka');
T += DAY + 3600e3; // taklif 1 soat oldin tugadi
r = await manualOrder(mkS(), H.w, 'chek', null, 'm');
ok(r.amount === 9900, 'v14: kechikkan chek — ko‘rgan taklif narxi', r);
await adm('pay.approve', { id: r.id, ok: 1 });
ok(!(await mkS().get('of_' + H.pk)), 'to‘lovdan keyin taklif yopildi');

// --- 9. v22: «Talaba ko'zi» ---
ok(
  (await premiumOf(mkS(), 'MEHMON', 'ko_p_1')).on === 1 && (await premiumOf(mkS(), 'MEHMON', 'ko_f_1')).on === 0,
  'ko: Premium/bepul rejim',
);
ok((await pub('pay.new', { stok: A.stok, method: 'nope' })).err === 'method', 'noma‘lum usul');

// --- 10. VIP (vipPaid): bir buyurtma — bir marta, parallel ham ---
D.prepare(
  "INSERT INTO pay (id, pk, gr, name, method, amount, days, status, note, ts) VALUES ('VVIP000001', 'tg:8008', 'vip', 'V', 'payme', 49990, 0, 'new', 'vip:30', ?)",
).run(T);
const vo = await orderGet(mkS(), 'VVIP000001');
const [v1, v2] = await Promise.all([orderPaid(mkS(), vo, 'x'), orderPaid(mkS(), vo, 'y')]);
const vip = await mkS().get('vip_8008');
ok(vip?.until === T + 30 * DAY && [v1, v2].filter(x => x.dup).length === 1, 'VIP: parallel tasdiq — 30 kun bir marta', {
  vip,
  d: [v1.dup, v2.dup],
});
ok((await orderGet(mkS(), 'VVIP000001')).status === 'paid', 'VIP buyurtma yopildi');

// --- 11. 16.11 «Bugungi narx»: was / vip_was (plan.set), bot narx yorlig'i ---
ok(
  P.PLAN_DEF.price === 19990 &&
    P.PLAN_DEF.was === 100000 &&
    P.PLAN_DEF.vip_was === 300000 &&
    P.PLAN_DEF.vip_price === 49990,
  'PLAN_DEF: 19 990 / 100 000, VIP 49 990 / 300 000',
);
r = await adm('plan.set', { plan: { was: 120000.4, vip_was: 0 } });
ok(
  r.plan.was === 120000 && r.plan.vip_was === 0 && r.plan.price === 19990,
  'plan.set: was butun songa, vip_was 0 — ko‘rsatilmaydi',
  r.plan,
);
r = await adm('plan.set', { plan: { was: -5, vip_was: 2e7 } });
ok(r.plan.was === 120000 && r.plan.vip_was === 0, 'plan.set: chegaradan tashqari (0…10 mln) — eskisi qoladi', r.plan);
r = await adm('plan.set', { plan: { was: 'abc' } });
ok(r.plan.was === 120000, 'plan.set: son emas — eskisi qoladi');
await adm('plan.set', { plan: { was: 100000, vip_was: 300000 } });
ok(
  P.priceTag('uz', 19990, 100000) ===
    '<s>100 000</s> <i>odatiy narx</i> → <b>19 990 so‘m</b> — bugungi narx, 23:59 gacha',
  'priceTag uz',
  P.priceTag('uz', 19990, 100000),
);
ok(
  P.priceTag('ru', 19990, 0) === '<b>19 990 сум</b>' && P.priceTag('en', 19990, 19990) === '<b>19 990 UZS</b>',
  'priceTag: was 0 yoki ≤ narx — faqat narx',
);

// --- doyse.uz/400: ko'p martalik havola, har ochilishda alohida buyurtma (16.12) ---
{
  const { tolov400 } = await import('../src/tolov400.mjs');
  const och = (q = '', ip = '1') => tolov400(mkS(), new URL('https://doyse.uz/api/pay/400' + q), ip);
  const matn = async q => (await och(q)).text();
  const q = res => atob(new URL(res.headers.get('location')).pathname.slice(1));
  const oid = res => q(res).match(/order_id=(\w+)/)[1];
  const acc = id => ({ account: { order_id: id }, amount: 40000000 });
  const soni = () => D.prepare("SELECT COUNT(*) n FROM pay WHERE gr = 'xizmat'").get().n;
  const r1 = await och();
  const a = oid(r1);
  const b = oid(await och());
  ok(
    r1.status === 302 &&
      /^T\w{9}$/.test(a) &&
      q(r1) === `m=m123;ac.order_id=${a};a=40000000;c=https://doyse.uz/api/pay/400?paid=${a}`,
    '/400: Payme havolasi',
    r1.headers.get('location'),
  );
  ok(a !== b, '/400: har ochilishda alohida buyurtma');
  ok(
    (await pm('CheckPerformTransaction', { ...acc(a), amount: 100 })).error?.code === -31001,
    '/400: boshqa summa rad',
  );
  ok(
    (await pm('CreateTransaction', { ...acc(a), id: 'x400a', time: T })).result?.state === 1 &&
      (await pm('CreateTransaction', { ...acc(b), id: 'x400b', time: T })).result?.state === 1,
    '/400: ikki kishi bir vaqtda to‘laydi',
  );
  const subN = D.prepare('SELECT COUNT(*) n FROM sub').get().n;
  ok((await pm('PerformTransaction', { id: 'x400a' })).result?.state === 2, '/400: birinchisi to‘landi');
  ok(D.prepare('SELECT COUNT(*) n FROM sub').get().n === subN, '/400: Premium ochilmaydi');
  ok((await matn('?paid=' + a)).includes('To‘lov qabul qilindi'), '/400: rahmat sahifasi');
  ok((await matn('?paid=' + b)).includes('To‘lov tekshirilmoqda'), '/400: ikkinchisi hali to‘lamagan');
  ok(
    (await pm('CheckPerformTransaction', acc(a))).error?.code === -31051,
    '/400: bitta buyurtma ikki marta to‘lanmaydi',
  );
  ok((await pm('PerformTransaction', { id: 'x400b' })).result?.state === 2, '/400: ikkinchisi ham to‘landi');
  const c = oid(await och());
  ok((await pm('CheckPerformTransaction', acc(c))).result?.allow === true, '/400: to‘lovlardan keyin ham ochiq');
  await pm('CancelTransaction', { id: 'x400b', reason: 5 });
  ok((await matn('?paid=' + b)).includes('To‘lov bekor qilingan'), '/400: pul qaytarilgan');
  ok((await och('?paid=YOQ')).status === 302, '/400: noma’lum raqam — yangi to‘lov');
  D.prepare("INSERT INTO kv (k, v) VALUES ('tolov400_yopiq', '1')").run();
  ok((await matn('')).includes('To‘lov yopilgan'), '/400: egasi yopdi');
  ok((await matn('?paid=' + a)).includes('To‘lov qabul qilindi'), '/400: yopilganda ham rahmat sahifasi ochiladi');
  D.prepare("DELETE FROM kv WHERE k = 'tolov400_yopiq'").run();
  const n0 = soni();
  for (let i = 0; i < 45; i++) await och('', '9');
  ok(soni() === n0 + 40, '/400: so‘rovlar cheklovi');
}

Date.now = realNow;

// --- 18.12 (Sultan, 15 karta): Premium — bitta yo'nalish (Sertifikat 's' / Fanlar 'f'), oyda bir marta almashtirish; sinov — 3 kun VIP ---
{
  Date.now = () => T;
  const Y = await user(8901, 'Yo Nalish');
  const n = await pub('pay.new', { stok: Y.stok, plan: 'm', yo: 's', method: 'payme', site: 1 });
  ok(n.ok && n.id, "yo: pay.new yo'nalish bilan", n);
  const o = await orderGet(mkS(), n.id);
  ok(o?.note === 'yo:s', "yo: buyurtmada note 'yo:s'", o);
  await orderPaid(mkS(), o);
  let p = await premiumOf(mkS(), 'MEHMON', Y.pk);
  ok(p.on && p.yo === 's' && !p.vip, "yo: to'langach Premium faqat Sertifikat", p);
  ok(P.yoOchiq(p, 's') && !P.yoOchiq(p, 'f'), 'yo: yoOchiq s=ochiq, f=yopiq', p);
  r = await pub('sub.yo', { stok: Y.stok, y: 'f' });
  ok(r.err === 'soon' && r.at > T, "yo: oyda bir marta — darhol almashtirib bo'lmaydi", r);
  await mkS().set('yo_' + Y.pk, { y: 's', t: T - 31 * DAY });
  r = await pub('sub.yo', { stok: Y.stok, y: 'f' });
  ok(r.ok && r.yo === 'f', 'yo: 30 kundan keyin almashtiriladi', r);
  p = await premiumOf(mkS(), 'MEHMON', Y.pk);
  ok(p.yo === 'f' && P.yoOchiq(p, 'f') && !P.yoOchiq(p, 's'), 'yo: endi faqat Fanlar', p);
  await mkS().set('vip_' + Y.tg, { until: T + 5 * DAY });
  p = await premiumOf(mkS(), 'MEHMON', Y.pk);
  ok(p.vip && P.yoOchiq(p, 's') && P.yoOchiq(p, 'f'), 'yo: VIP olgan — ikkalasi ochiq', p);
  // eski obuna (yo yozuvi yo'q) — muddat tugaguncha ikkalasi
  const E = await user(8902, 'Eski Obuna');
  await grantDays(mkS(), E.pk, 30, 'payme');
  p = await premiumOf(mkS(), 'MEHMON', E.pk);
  ok(p.on && p.yo === '' && P.yoOchiq(p, 's') && P.yoOchiq(p, 'f'), 'yo: eski obuna — ikkalasi ochiq', p);
  ok((await pub('sub.yo', { stok: E.stok, y: 's' })).err === 'none', "yo: eski obunada almashtirish yo'q");
  // sinov — 3 kun VIP
  const V = await user(8903, 'Sinov Vip');
  r = await pub('sub.trial', { stok: V.stok });
  p = await premiumOf(mkS(), 'MEHMON', V.pk);
  ok(r.ok && p.trial && p.vip && P.yoOchiq(p, 's') && P.yoOchiq(p, 'f'), 'yo: sinov — VIP (ikkalasi)', p);
  ok((await pub('sub.yo', { stok: Y.stok, y: 'x' })).err === 'y', "yo: noto'g'ri yo'nalish rad");
  // Premium yillik (Sultan, 8-karta) — ikkala yo'nalish ochiq, keyingi oylik buni yopmaydi
  const Yl = await user(8904, 'Yil Lik');
  const ny = await pub('pay.new', { stok: Yl.stok, plan: 'y', method: 'payme', site: 1 });
  const oy = await orderGet(mkS(), ny.id);
  ok(oy?.days === 365 && oy.amount === 89900, 'yil: 365 kun, 89 900', oy);
  await orderPaid(mkS(), oy);
  p = await premiumOf(mkS(), 'MEHMON', Yl.pk);
  ok(p.on && p.yo === '' && P.yoOchiq(p, 's') && P.yoOchiq(p, 'f'), 'yil: ikkalasi ochiq', p);
  const nm = await pub('pay.new', { stok: Yl.stok, plan: 'm', yo: 'f', method: 'payme', site: 1 });
  await orderPaid(mkS(), await orderGet(mkS(), nm.id));
  p = await premiumOf(mkS(), 'MEHMON', Yl.pk);
  ok(P.yoOchiq(p, 's') && P.yoOchiq(p, 'f'), "yil: yil davomida oylik qo'shilsa ham ikkalasi", p);
  Date.now = realNow;
}

if (bad.length) {
  console.error('XATO:\n ✗ ' + bad.join('\n ✗ '));
  process.exit(1);
}
console.log(`pay.unit: ${pass} o'tdi, 0 yiqildi`);
