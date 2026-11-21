// DOYSE v10 (4-bosqich) freemium testlari: node test/premium.test.mjs
// Oldindan: sh test/reset.sh; wrangler dev --local --test-scheduled --port 8787 (.dev.vars: PAYME_*, CLICK_*, TG_API=127.0.0.1:9911).
import http from 'node:http';
import { createHash, createHmac } from 'node:crypto';
import { execSync } from 'node:child_process';
const sql = q => execSync('npx wrangler d1 execute doyse --local --command ' + JSON.stringify(q), { stdio: 'pipe' });
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local',
  SECRET = 'local-test-secret';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const md5 = s => createHash('md5').update(s).digest('hex');
const CALLS = [];
const srv = http.createServer((q, s) => {
  const b = [];
  q.on('data', c => b.push(c));
  q.on('end', () => {
    const m = q.url.split('/').pop();
    let p = {};
    try {
      p = JSON.parse(Buffer.concat(b));
    } catch {}
    CALLS.push({ m, p });
    s.writeHead(200, { 'content-type': 'application/json' });
    s.end(JSON.stringify({ ok: true, result: m === 'createInvoiceLink' ? 'https://t.me/$inv-' + p.payload : {} }));
  });
});
await new Promise(r => srv.listen(9911, '127.0.0.1', r));

let r = await api({ a: 'login', pw: 'testparol1' });
const TOK = r.tok;
const A = o => api({ tok: TOK, ...o });
const ST = { gr: '105', name: 'Karimov Aziz', pin: '1234' };
await api({
  a: 'prog.save',
  ...ST,
  blob: {
    xp: 50,
    prog6: { 'm01.a': { done: 1, stars: 2, xp: 30 }, 'm01.b': { done: 0, stars: 0, xp: 0 } },
    mist6: { m01b_2: { step: 0, wrong: 3, due: 1 }, m01a_1: { step: 1, wrong: 1, due: 9e15 } },
  },
});
await A({ a: 'open.set', gr: '105', open: ['m01', 'm02'] });

// --- 1. guruh bepul deb belgilansa -> to'liq bank ---
await A({ a: 'plan.free', gr: '105', free: 1 });
r = await api({ a: 'bank', gr: '105' });
ok(r.prem === 1 && r.free === 1 && Object.values(r.bank.Q).some(q => q.st === 'm01b'), "bepul guruh: to'liq bank", {
  prem: r.prem,
  free: r.free,
});
ok(r.stc.m01.a > 0 && r.stc.m01.b > 0, 'bosqichlar soni (stc)', r.stc);

// --- 2. guruh pullik -> faqat BLITS ---
r = await A({ a: 'plan.free', gr: '105', free: 0 });
ok(r.ok && r.free === false, 'plan.free off');
r = await api({ a: 'bank', gr: '105' });
ok(
  r.prem === 0 && Object.keys(r.bank.Q).length === 0 && r.stc.m01.a > 0,
  "pullik: yakka mashq savollari yo'q",
  Object.keys(r.bank.Q).length,
);
r = await api({ a: 'bank', gr: '104' });
ok(r.prem === 0 && r.free === 0, 'standart: guruh pullik', r.prem);
r = await api({ a: 'bank', gr: '105', ...ST });
ok(r.prem === 0 && !Object.keys(r.bank.Q).length, 'obunasiz talaba — savolsiz');
r = await api({ a: 'bank', gr: '105', ...ST, pin: '9999' });
ok(r.prem === 0, "noto'g'ri PIN — premium yo'q");
r = await api({ a: 'tahlil', ...ST });
ok(r.err === 'premium', 'tahlil — premium kerak', r);
r = await api({ a: 'sub.status', ...ST });
ok(
  r.ok &&
    r.on === 0 &&
    r.trialUsed === 0 &&
    r.price === 19990 &&
    r.methods.click &&
    r.methods.payme &&
    !r.methods.manual,
  'sub.status',
  r,
);
r = await api({ a: 'sub.status', gr: '105', name: 'Karimov Aziz', pin: '0000' });
ok(r.err === 'auth', 'sub.status: begona PIN');

// --- 3. sinov davri ---
// Xavfsizlik (11.11): Telegram'ga bog'lanmagan (faqat PIN) profilga sinov berilmaydi — aks holda har yangi ism = yangi bepul sinov
r = await api({ a: 'sub.trial', ...ST });
ok(r.err === 'tgonly', 'trial: PIN profil (Telegramsiz) — yo‘q', r);
r = await api({ a: 'sub.status', ...ST });
ok(r.on === 0 && r.trialUsed === 0, 'rad etilgan sinov iz qoldirmaydi', r);
sql("INSERT INTO tg_user (tg, gr, name, pk, ts) VALUES (8055, '105', 'Karimov Aziz', 'a:105:karimov aziz', 1)"); // profil Telegram akkauntga bog'landi
r = await api({ a: 'sub.trial', ...ST });
ok(r.ok && r.until > Date.now() + 2.9 * 864e5 && r.until < Date.now() + 3.1 * 864e5, 'trial 3 kun', r);
r = await api({ a: 'sub.trial', ...ST });
ok(r.err === 'used', 'trial bir marta');
r = await api({ a: 'bank', gr: '105', ...ST });
ok(r.prem === 1 && Object.values(r.bank.Q).some(q => q.st === 'm01b'), "trial -> to'liq bank");
r = await api({ a: 'sub.status', ...ST });
ok(r.on === 1 && r.trial === 1, 'status: trial', r);

// --- 4. tahlil ---
r = await api({ a: 'tahlil', ...ST, lang: 'ru' });
ok(
  r.ok && r.xp === 50 && r.due === 1 && r.hard[0]?.id === 'm01b_2' && /[Ѐ-ӿ]/.test(r.hard[0].t),
  'tahlil: xatolar, takror, ruscha matn',
  r,
);
ok(
  r.topics.find(t => t.mid === 'm01')?.score === 33 &&
    r.rec.some(x => x.k === 'due') &&
    r.rec.some(x => x.k === 'finish'),
  'tahlil: mavzu balli va tavsiyalar',
  r,
);

// --- 5. qo'lda to'lov ---
r = await api({ a: 'pay.new', ...ST, method: 'manual' });
ok(r.err === 'method', "qo'lda to'lov o'chiq (matn yo'q)");
await A({
  a: 'plan.set',
  plan: {
    manual: 'Karta: 8600 **** **** 1234 (Sultan J.). Izohga guruh va ismingizni yozing.',
    price: 20000,
    days: 30,
  },
});
r = await api({ a: 'pay.new', ...ST, method: 'manual', note: 'Payme orqali 29.09 da' });
const MID = r.id;
ok(r.ok && r.pending === 1, "qo'lda so'rov", r);
r = await api({ a: 'pay.new', ...ST, method: 'manual' });
ok(r.id === MID, "takror so'rov — o'sha");
r = await A({ a: 'pay.list', status: 'pending' });
ok(r.list.length === 1 && r.list[0].amount === 20000, 'shtab: kutilayotganlar', r.list);
const before = (await api({ a: 'sub.status', ...ST })).until;
r = await A({ a: 'pay.approve', id: MID, ok: 1 });
ok(r.ok && r.status === 'paid' && r.until >= before + 29.9 * 864e5, 'tasdiqlandi: +30 kun (trial ustiga)', {
  r,
  before,
});
r = await A({ a: 'pay.approve', id: MID, ok: 1 });
ok(r.err === 'none', 'ikki marta tasdiqlanmaydi');

// --- 6. Payme ---
// A+ Huquq o'rnida soxta server (haqiqiy A+ kabi: faqat o'zining "ap-tx" tranzaksiyasini taniydi)
const FWD = [];
let apTx = null;
const aplus = http.createServer((q, s) => {
  const b = [];
  q.on('data', c => b.push(c));
  q.on('end', () => {
    const body = JSON.parse(Buffer.concat(b));
    FWD.push({ h: q.headers['x-payme-forward'], auth: q.headers.authorization, m: body.method, p: body.params });
    let res = null;
    if (body.method === 'GetStatement') res = { transactions: apTx ? [apTx] : [] };
    else if (body.method === 'CheckPerformTransaction') res = { fwd: body.method };
    else if (body.method === 'CreateTransaction') {
      apTx = {
        id: body.params.id,
        time: body.params.time,
        amount: body.params.amount,
        account: body.params.account,
        state: 1,
      };
      res = { fwd: body.method };
    } else if (body.params?.id === 'ap-tx') res = { fwd: body.method };
    s.writeHead(200, { 'content-type': 'application/json' });
    s.end(
      JSON.stringify(
        res
          ? { jsonrpc: '2.0', id: 999, result: res }
          : { jsonrpc: '2.0', id: 999, error: { code: -31003, message: { uz: 'x', ru: 'x', en: 'x' } } },
      ),
    );
  });
});
await new Promise(r => aplus.listen(9912, '127.0.0.1', r));
const ST2 = { gr: '105', name: 'Sobirov Jasur', pin: '4321' };
await api({ a: 'prog.save', ...ST2, blob: { xp: 1 } });
r = await api({ a: 'pay.new', ...ST2, method: 'payme' });
const PO = r.id;
ok(
  r.ok &&
    r.url.startsWith('https://test.paycom.uz/') &&
    Buffer.from(r.url.slice('https://test.paycom.uz/'.length), 'base64')
      .toString()
      .includes('ac.order_id=' + PO + ';a=2000000'),
  'payme havolasi',
  r,
);
const pm = (method, params, key = 'test-payme-key') =>
  fetch(BASE + '/pay/payme', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      Authorization: 'Basic ' + Buffer.from('Paycom:' + key).toString('base64'),
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  }).then(x => x.json());
r = await pm('CheckPerformTransaction', { amount: 2000000, account: { order_id: PO } }, 'wrong');
ok(r.error?.code === -32504, 'payme: auth', r);
r = await pm('CheckPerformTransaction', { amount: 100, account: { order_id: PO } });
ok(r.error?.code === -31001, "payme: noto'g'ri summa", r);
r = await pm('CheckPerformTransaction', { amount: 2000000, account: { order_id: 'NOPE' } });
ok(r.error?.code === -31050, "payme: buyurtma yo'q", r);
r = await pm('CheckPerformTransaction', { amount: 2000000, account: { order_id: PO } });
ok(r.result?.allow === true, 'payme: check', r);
{
  const it = r.result?.detail?.items?.[0];
  ok(
    r.result?.detail?.receipt_type === 0 &&
      it?.code === '10899001001000000' &&
      it.package_code === '1236092' &&
      it.vat_percent === 0 &&
      it.count === 1 &&
      it.price === 2000000,
    'payme: fiskal detail',
    r.result,
  );
}
const TX = 'pm' + Date.now(),
  T0 = Date.now();
r = await pm('CreateTransaction', { id: TX, time: T0, amount: 2000000, account: { order_id: PO } });
ok(r.result?.state === 1 && r.result.transaction === TX, 'payme: create', r);
r = await pm('CreateTransaction', { id: TX, time: T0, amount: 2000000, account: { order_id: PO } });
ok(r.result?.state === 1, 'payme: create idempotent', r);
r = await pm('CreateTransaction', { id: TX + 'x', time: T0, amount: 2000000, account: { order_id: PO } });
ok(r.error?.code === -31050, 'payme: ikkinchi tranzaksiya rad', r);
r = await pm('PerformTransaction', { id: TX });
ok(r.result?.state === 2 && r.result.perform_time > 0, 'payme: perform', r);
r = await pm('PerformTransaction', { id: TX });
ok(r.result?.state === 2, 'payme: perform idempotent');
r = await api({ a: 'sub.status', ...ST2 });
ok(r.on === 1 && r.until > Date.now() + 29 * 864e5, 'payme -> premium', r);
r = await pm('CheckTransaction', { id: TX });
ok(
  r.result?.state === 2 && r.result.create_time && r.result.perform_time && r.result.cancel_time === 0,
  'payme: CheckTransaction',
  r,
);
r = await pm('GetStatement', { from: T0 - 1000, to: Date.now() + 1000 });
ok(r.result?.transactions?.length === 1, 'payme: GetStatement', r);
r = await pm('ChangePassword', { password: 'yangi-kalit-12345' });
ok(r.result?.success === true, 'payme: ChangePassword', r);
r = await pm('CheckTransaction', { id: 'x' });
ok(r.error?.code === -32504, 'payme: eski kalit endi yaroqsiz', r);
r = await pm('CheckTransaction', { id: 'x' }, 'yangi-kalit-12345');
ok(r.error?.code === -31003, 'payme: yangi kalit ishlaydi', r);
r = await pm('ChangePassword', { password: 'test-payme-key' }, 'yangi-kalit-12345');
ok(r.result?.success === true, 'payme: kalit qaytarildi', r);
r = await pm('CancelTransaction', { id: TX, reason: 5 });
ok(r.result?.state === -2, 'payme: bajarilgandan keyin bekor', r);
r = await api({ a: 'sub.status', ...ST2 });
ok(r.on === 0, 'bekor -> premium olib tashlandi', r);
r = await pm('CancelTransaction', { id: 'nope', reason: 5 });
ok(r.error?.code === -31003, "payme: tranzaksiya yo'q");
r = await pm('Foo', {});
ok(r.error?.code === -32601, "payme: metod yo'q");

let nf0;
// --- 6b. A+ Huquq shu kassadan: "A…" buyurtmalar va DOYSE'da topilmagan tranzaksiyalar uzatiladi ---
nf0 = FWD.length;
r = await pm('CheckPerformTransaction', { amount: 4900000, account: { order_id: 'AABCDEFGH2' } }, 'wrong');
ok(r.error?.code === -32504 && FWD.length === nf0, 'A+: kalit avval DOYSE da tekshiriladi', r);
r = await pm('CheckPerformTransaction', { amount: 4900000, account: { order_id: 'AABCDEFGH2' } });
const f0 = FWD.find(f => f.m === 'CheckPerformTransaction');
ok(
  r.result?.fwd === 'CheckPerformTransaction' &&
    r.id === 1 &&
    f0.h === 'local-aplus-forward-secret-0123456789' &&
    !f0.auth,
  'A+: Check uzatildi (id DOYSE niki, Payme kaliti uzatilmaydi)',
  { r, f0 },
);
r = await pm('CreateTransaction', {
  id: 'ap-tx',
  time: Date.now(),
  amount: 4900000,
  account: { order_id: 'AABCDEFGH2' },
});
ok(r.result?.fwd === 'CreateTransaction', 'A+: Create uzatildi', r);
r = await pm('PerformTransaction', { id: 'ap-tx' });
ok(r.result?.fwd === 'PerformTransaction', "A+: DOYSE da yo'q tranzaksiya — Perform uzatildi", r);
r = await pm('CancelTransaction', { id: 'ap-tx', reason: 3 });
ok(r.result?.fwd === 'CancelTransaction', 'A+: Cancel uzatildi', r);
r = await pm('CheckTransaction', { id: 'ap-tx' });
ok(r.result?.fwd === 'CheckTransaction', 'A+: CheckTransaction uzatildi', r);
r = await pm('CheckTransaction', { id: 'unknown-everywhere' });
ok(r.error?.code === -31003, "A+: ikkalasida ham yo'q — -31003", r);
let nf = FWD.length;
r = await pm('CheckTransaction', { id: TX });
ok(r.result?.state === -2 && FWD.length === nf, 'DOYSE tranzaksiyasi uzatilmaydi', r);
r = await pm('CheckPerformTransaction', { amount: 2000000, account: { order_id: 'NOPE' } });
ok(r.error?.code === -31050 && FWD.length === nf, "boshqa buyurtma — DOYSE o'zi javob beradi", r);
r = await pm('GetStatement', { from: T0 - 1000, to: Date.now() + 1000 });
ok(
  r.result?.transactions?.length === 2 &&
    r.result.transactions.some(t => t.id === 'ap-tx') &&
    r.result.transactions.some(t => t.id === TX),
  'GetStatement: DOYSE + A+ birlashtirildi',
  r,
);
nf = FWD.length;
r = await pm('ChangePassword', { password: 'test-payme-key' });
ok(r.result?.success === true && FWD.length === nf, 'ChangePassword faqat DOYSE da', r);
aplus.close();
await new Promise(r => setTimeout(r, 50));
r = await pm('CheckPerformTransaction', { amount: 4900000, account: { order_id: 'AABCDEFGH2' } });
ok(r.error?.code === -32400, 'A+ ishlamasa — tizim xatosi (Payme qayta urinadi)', r);

// --- 7. Click ---
r = await api({ a: 'pay.new', ...ST2, method: 'click' });
const CO = r.id;
ok(
  r.ok &&
    r.url.includes('service_id=11111') &&
    r.url.includes('transaction_param=' + CO) &&
    r.url.includes('amount=20000'),
  'click havolasi',
  r,
);
const ck = async (action, extra = {}, bad) => {
  const f = {
    click_trans_id: '777001',
    service_id: '11111',
    click_paydoc_id: '1',
    merchant_trans_id: CO,
    amount: '20000',
    action: String(action),
    error: '0',
    error_note: 'Success',
    sign_time: '2026-09-29 12:00:00',
    ...extra,
  };
  f.sign_string = bad
    ? 'x'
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
    await fetch(BASE + '/pay/click', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(f).toString(),
    })
  ).json();
};
r = await ck(0, {}, true);
ok(r.error === -1, 'click: imzo xato', r);
r = await ck(0, { amount: '100' });
ok(r.error === -2, 'click: summa', r);
r = await ck(0);
const PREP = r.merchant_prepare_id;
ok(r.error === 0 && PREP, 'click: prepare', r);
r = await ck(1, { merchant_prepare_id: '1' });
ok(r.error === -6, 'click: prepare id xato', r);
r = await ck(1, { merchant_prepare_id: String(PREP) });
ok(r.error === 0 && r.merchant_confirm_id, 'click: complete', r);
r = await ck(1, { merchant_prepare_id: String(PREP) });
ok(r.error === -4, "click: allaqachon to'langan", r);
r = await api({ a: 'sub.status', ...ST2 });
ok(r.on === 1, 'click -> premium');
r = await api({ a: 'pay.check', ...ST2, id: CO });
ok(r.status === 'paid', 'pay.check');
r = await api({ a: 'pay.check', ...ST, id: CO });
ok(r.err === 'none', "begona buyurtma ko'rinmaydi");

// --- 8. Telegram Stars ---
r = await api({ a: 'pay.new', ...ST, method: 'stars' });
ok(r.err === 'tgonly', 'stars faqat Telegramda');
const hook = b =>
  fetch(BASE + '/tg', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': SECRET },
    body: JSON.stringify({ update_id: Date.now(), ...b }),
  });
const U = 8101,
  from = { id: U, is_bot: false, first_name: 'S' },
  say = (t, x = {}) => hook({ message: { message_id: 1, from, chat: { id: U, type: 'private' }, text: t, ...x } }),
  tap = d =>
    hook({ callback_query: { id: 'q', from, data: d, message: { message_id: 1, chat: { id: U, type: 'private' } } } });
await say('/start');
await tap('l_uz');
await say('', { contact: { phone_number: '998900008101', user_id: U } });
await tap('g_105');
await say('Tursunova Malika');
await say('2468');
const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id: U }) });
p.set(
  'hash',
  createHmac('sha256', createHmac('sha256', 'WebAppData').update(TOKEN).digest())
    .update(
      [...p.entries()]
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([k, v]) => k + '=' + v)
        .join('\n'),
    )
    .digest('hex'),
);
const au = await api({ a: 'tg.auth', init: p.toString() });
ok(au.stok, 'tg.auth', au);
r = await api({ a: 'pay.new', stok: au.stok, method: 'stars' });
const SO = r.id;
ok(
  r.ok &&
    r.invoice === 'https://t.me/$inv-' + SO &&
    CALLS.some(c => c.m === 'createInvoiceLink' && c.p.currency === 'XTR' && c.p.prices[0].amount === 100),
  'stars invoice',
  r,
);
let n0 = CALLS.length;
await hook({ pre_checkout_query: { id: 'pc1', from, currency: 'XTR', total_amount: 5, invoice_payload: SO } });
ok(
  CALLS.slice(n0).some(c => c.m === 'answerPreCheckoutQuery' && c.p.ok === false),
  "stars: noto'g'ri summa rad",
);
n0 = CALLS.length;
await hook({ pre_checkout_query: { id: 'pc2', from, currency: 'XTR', total_amount: 100, invoice_payload: SO } });
ok(
  CALLS.slice(n0).some(c => c.m === 'answerPreCheckoutQuery' && c.p.ok === true),
  'stars: pre_checkout ok',
);
await say('', {
  successful_payment: { currency: 'XTR', total_amount: 100, invoice_payload: SO, telegram_payment_charge_id: 'ch_1' },
});
r = await api({ a: 'sub.status', stok: au.stok });
ok(r.on === 1 && r.methods.stars, 'stars -> premium', r);
for (
  let i = 0;
  i < 20 && !CALLS.some(c => c.m === 'sendMessage' && c.p.chat_id === U && /Premium faollashdi/.test(c.p.text));
  i++
)
  await sleep(500);
if (process.env.DBG)
  console.log(JSON.stringify(CALLS.filter(c => c.p?.chat_id === U).map(c => [c.m, String(c.p.text).slice(0, 60)])));
ok(
  CALLS.some(c => c.m === 'sendMessage' && c.p.chat_id === U && /Premium faollashdi/.test(c.p.text)),
  'talabaga xabar',
);

// --- 9. shtab: sovg'a, ro'yxat, statistika ---
r = await A({ a: 'sub.grant', gr: '105', name: 'Rahimov Sardor', days: 10, note: 'faol talaba' });
ok(r.ok && r.until > Date.now() + 9.9 * 864e5, 'sub.grant');
r = await A({ a: 'sub.list', gr: '105' });
ok(r.list.length === 4 && r.list.every(x => x.gr === '105'), 'sub.list', r.list);
r = await A({ a: 'plan.get' });
ok(
  r.ok && r.stat.act >= 3 && r.stat.sum === 40000 && r.stat.stars === 100 && r.prov.payme && r.prov.click,
  'plan.get statistika',
  r,
);
// --- 9b. v16: semestr tarifi + jamoa chegirmasi (−25%, jamoadan 4 kishi) ---
r = await A({ a: 'plan.get' });
ok(
  r.plan.yr_price === 99000 &&
    r.plan.yr_days === 365 &&
    r.plan.yr_on === 1 &&
    r.plan.team_pct === 25 &&
    r.plan.team_min === 4,
  'v16: plan — semestr/jamoa standartlari',
  r.plan,
);
r = await A({ a: 'plan.set', plan: { yr_price: 89000, yr_days: 300, team_pct: 30 } });
ok(
  r.plan.yr_price === 89000 && r.plan.yr_days === 300 && r.plan.team_pct === 30 && r.plan.price === 20000,
  'v34: plan.set yillik',
  r.plan,
);
await A({ a: 'plan.set', plan: { yr_price: 99000, yr_days: 365, team_pct: 25 } });
const SM = { gr: '105', name: 'Semestrov Olim', pin: '7777' };
await api({ a: 'prog.save', ...SM, blob: { xp: 1 } });
r = await api({ a: 'sub.status', ...SM });
ok(
  r.ok &&
    r.plans?.length === 2 &&
    r.plans[0].k === 'm' &&
    r.plans[0].price === 20000 &&
    r.plans[1].k === 'y' &&
    r.plans[1].price === 99000 &&
    r.plans[1].days === 365 &&
    r.plans[1].stars === 495 &&
    r.plans[1].perMonth === 8137 &&
    r.team === null &&
    r.pick === 'm',
  'v16: sub.status — tariflar',
  r,
);
r = await api({ a: 'pay.new', ...SM, method: 'click', plan: 'y' });
ok(r.ok && r.amount === 99000 && /amount=99000/.test(r.url), 'v34: click yillik 99 000', r);
const SCO = r.id;
r = await A({ a: 'pay.list', status: 'new' });
ok(r.list.find(x => x.id === SCO)?.days === 365, 'v34: buyurtma 365 kun');
r = await A({
  a: 'roster.set',
  gr: '105',
  text: 'BAYT: Semestrov Olim, Jamoaviy Bir, Jamoaviy Ikki, Jamoaviy Uch, Jamoaviy Tort; LOGOS: Karimov Aziz',
});
ok(r.ok && r.n === 6, 'v16: ro‘yxat', r);
const JM = ['Jamoaviy Bir', 'Jamoaviy Ikki', 'Jamoaviy Uch', 'Jamoaviy Tort'].map((name, i) => ({
  gr: '105',
  name,
  pin: '424' + i,
}));
for (const j of JM) await api({ a: 'prog.save', ...j, blob: { xp: 1 } });
const JO = [];
for (const j of JM.slice(0, 3)) {
  r = await api({ a: 'pay.new', ...j, method: 'manual' });
  JO.push(r.id);
  ok(r.ok && r.amount === 20000, 'v16: jamoadosh buyurtmasi (to‘liq narx)', r);
}
r = await api({ a: 'sub.status', ...SM });
ok(
  r.team?.name === 'BAYT' && r.team.n === 3 && r.team.left === 1 && r.team.on === 0 && r.price === 20000,
  'v16: jamoa 3/4 — chegirma yo‘q',
  r.team,
);
r = await api({ a: 'pay.new', ...JM[3], method: 'manual', plan: 'y' });
JO.push(r.id);
ok(r.ok && r.amount === 99000 && r.days === 365, 'v34: 4-kishi (yillik, to‘liq narx)', r);
r = await api({ a: 'sub.status', ...SM });
ok(
  r.team?.n === 4 &&
    r.team.on === 1 &&
    r.price === 15000 &&
    r.full === 20000 &&
    r.plans[0].team === 1 &&
    r.plans[1].price === 74250 &&
    r.plans[1].team === 1,
  'v16: jamoa 4/4 — 20 000 → 15 000, 99 000 → 74 250',
  r,
);
r = await api({ a: 'sub.status', ...ST });
ok(r.team?.name === 'LOGOS' && r.team.on === 0 && r.price === 20000, 'v16: boshqa jamoa — to‘liq narx', r.team);
r = await api({ a: 'pay.new', ...SM, method: 'manual', plan: 'y' });
JO.push(r.id);
ok(r.ok && r.amount === 74250 && r.days === 365, 'v34: jamoa chegirmasi bilan yillik 74 250', r);
r = await api({ a: 'pay.new', ...SM, method: 'payme', plan: 'm' });
ok(r.ok && r.amount === 15000, 'v16: payme — jamoa narxi 15 000', r);
for (const id of JO) await A({ a: 'pay.approve', id, ok: 0 });
r = await api({ a: 'sub.status', ...SM });
ok(r.team?.n === 0 && r.price === 20000, 'v16: rad etilgan buyurtmalar hisobga olinmaydi', r.team);
await A({ a: 'roster.set', gr: '105', text: '' });
// v16: Payme tayyorligi
r = await A({ a: 'pay.selftest' });
ok(
  r.ok &&
    r.cfg.merchant &&
    r.cfg.key &&
    r.checks.every(c => c.ok) &&
    r.ready === 1 &&
    r.ptx.n >= 1 &&
    r.todo.length >= 5,
  'v16: pay.selftest',
  r,
);

// --- 10. «faqat premium» guruh (MEHMON): jonli seminar ham obuna bilan ---
r = await A({ a: 'plan.free', gr: '104', free: 1 });
r = await A({ a: 'plan.ponly', gr: '104', on: 1 });
ok(r.ok && r.ponly === true && r.free === false, 'plan.ponly: bepul belgisi olinadi', r);
r = await A({ a: 'cfg' });
ok(r.groups?.['104']?.ponly === true, 'cfg: ponly', r.groups?.['104']);
const NB = { gr: '104', name: 'Nazarov Bek', pin: '5555' };
await api({ a: 'prog.save', ...NB, blob: { xp: 1 } });
r = await A({ a: 'ses.open', gr: '104', mid: 'm01', stages: { a: ['m01a_0', 'm01a_1', 'm01a_2'] } });
const PR = r.room;
r = await api({ a: 'join', room: PR, sid: 'sidponly00000001', team: 'BAYT', name: 'Mehmon Ali' });
ok(r.err === 'premium' && r.need === 'id', 'ponly: profilsiz — kirolmaydi', r);
r = await api({ a: 'join', room: PR, sid: 'sidponly00000002', team: 'BAYT', ...NB });
ok(r.err === 'premium' && !r.need, 'ponly: obunasiz — kirolmaydi', r);
r = await api({ a: 'join', room: PR, sid: 'sidponly00000002', team: 'BAYT', ...NB, pin: '0000' });
ok(r.err === 'premium' && r.need === 'id', "ponly: noto'g'ri PIN", r);
await A({ a: 'sub.grant', gr: '104', name: 'Nazarov Bek', days: 5 });
r = await api({ a: 'join', room: PR, sid: 'sidponly00000002', team: 'BAYT', ...NB });
ok(r.ok && r.name === 'Nazarov Bek', 'ponly: obuna bilan kiradi', r);
r = await api({ a: 'bank', gr: '104' });
ok(r.prem === 0, 'ponly: bank bepul emas', r.prem);
await A({ a: 'ses.end', room: PR });
r = await A({ a: 'plan.ponly', gr: '104', on: 0 });
ok(r.ok && r.ponly === false, 'plan.ponly off');
r = await api({ a: 'ses.open', tok: TOK, gr: '104', mid: 'm01', stages: { a: ['m01a_0', 'm01a_1', 'm01a_2'] } });
const r2 = await api({ a: 'join', room: r.room, sid: 'sidponly00000003', team: 'BAYT', name: 'Mehmon Ali' });
ok(r2.ok, 'oddiy guruh: obunasiz ham kiradi', r2);
await A({ a: 'ses.end', room: r.room });
// --- 11. bitta jamoa (MEHMON): jamoa tanlash shart emas ---
r = await A({ a: 'teams.set', gr: '104', teams: ['MEHMON'] });
ok(r.ok && r.teams.length === 1, 'teams.set: 1 ta jamoa', r);
r = await A({ a: 'ses.open', gr: '104', mid: 'm01', stages: { a: ['m01a_0', 'm01a_1', 'm01a_2'] } });
const R1 = r.room;
r = await api({ a: 'join', room: R1, sid: 'sidsolo000000001', team: '', name: 'Yakka Mehmon' });
ok(r.ok && r.team === 'MEHMON', 'bitta jamoa: avtomatik', r);
r = await api({ a: 'join', room: R1, sid: 'sidsolo000000002', team: 'BAYT', name: 'Eski Jamoa' });
ok(r.ok && r.team === 'MEHMON', 'bitta jamoa: eski jamoa nomi ham MEHMON', r);
await A({ a: 'ses.end', room: R1 });
r = await A({ a: 'teams.set', gr: '104', teams: [] });
ok(r.err === 'teams', "teams.set: bo'sh ro'yxat rad");
await A({ a: 'teams.set', gr: '104', teams: ['SIGMA', 'BAYT', 'LOGOS', 'QALQON', 'AMID'] });
await A({ a: 'plan.free', gr: '105', free: 1 });

console.log(pass + " o'tdi, " + fails.length + ' xato');
fails.forEach(f => {
  console.log(' ✗ ' + f);
});
srv.close();
process.exit(fails.length ? 1 : 0);
