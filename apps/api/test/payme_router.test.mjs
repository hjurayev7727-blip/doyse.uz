// Payme kassasi — bir nechta mahsulotga uzatish (A+ / Ilmiy agent) routeri: node test/payme_router.test.mjs
// Serversiz: paymeHandler to'g'ridan-to'g'ri chaqiriladi, D1 va fetch soxta (tarmoqqa so'rov yuborilmaydi).
import { registerHooks } from 'node:module';
// src/outbox.mjs → 'cloudflare:workers' (Worker muhiti) — node da soxta modul
registerHooks({
  resolve: (spec, ctx, next) =>
    spec === 'cloudflare:workers'
      ? { url: 'data:text/javascript,export class DurableObject {}', shortCircuit: true }
      : next(spec, ctx),
});
await import('../src/tg.mjs'); // aylanma importlar (tg ↔ engage ↔ premium) — Worker'dagi kabi tg.mjs avval yuklanadi
const { paymeHandler, payTargets } = await import('../src/premium.mjs');

let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));

// --- soxta D1: faqat ptx (o'z tranzaksiyalari) va pay (o'z buyurtmalari) ---
const OWN_TX = {
  'own-tx-1': {
    id: 'own-tx-1',
    oid: 'DOWN000001',
    amount: 1900000,
    state: 2,
    time: 2000,
    ctime: 2000,
    ptime: 2100,
    xtime: 0,
    reason: null,
  },
};
const S = {
  db: {
    prepare: sql => ({
      bind: (...a) => ({
        first: async () => (/FROM ptx WHERE id = \?/.test(sql) ? OWN_TX[a[0]] || null : null),
        all: async () => ({
          results: /FROM ptx WHERE time BETWEEN/.test(sql)
            ? Object.values(OWN_TX).filter(t => t.time >= a[0] && t.time <= a[1])
            : [],
        }),
        run: async () => ({ meta: { changes: 0 } }),
      }),
      first: async () => null,
    }),
  },
};

// --- soxta fetch: har bir maqsad o'z javob funksiyasi bilan ---
const CALLS = [];
const BEH = {}; // url -> (body) => json | 'net' (tarmoq xatosi)
globalThis.fetch = async (url, o) => {
  const body = JSON.parse(o.body);
  CALLS.push({ url, sec: o.headers['x-payme-forward'], m: body.method });
  const f = BEH[url];
  const r = f ? f(body) : 'net';
  if (r === 'net') throw new TypeError('fetch failed');
  return { json: async () => r };
};
const res = (id, result) => ({ jsonrpc: '2.0', id: 999, result });
const err = code => ({ jsonrpc: '2.0', id: 999, error: { code, message: { uz: 'x', ru: 'x', en: 'x' } } });

const KEY = 'test-kassa-kaliti';
const BASE_ENV = {
  PAYME_KEY: KEY,
  PAYME_MERCHANT_ID: 'm',
  APLUS_PAYME_URL: 'https://a.test/pm',
  APLUS_PAYME_SECRET: 'secA',
  ILMIY_PAYME_URL: 'https://p.test/pm',
  ILMIY_PAYME_SECRET: 'secP',
  FEMIDA_PAYME_URL: 'https://f.test/pm',
  FEMIDA_PAYME_SECRET: 'secF',
}; // F — olib tashlangan (04.11), e'tiborsiz qolishi kerak
const call = async (body, env = BASE_ENV) => {
  CALLS.length = 0;
  const r = await paymeHandler(
    new Request('https://x/api/pay/payme', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + btoa('Paycom:' + KEY) },
      body: JSON.stringify({ id: 7, ...body }),
    }),
    env,
    S,
  );
  return r.json();
};
const reset = () => {
  for (const k in BEH) delete BEH[k];
};

// 1) payTargets: faqat url + secret bo'lsa faol
ok(
  payTargets(BASE_ENV)
    .map(t => t.prefix)
    .join() === 'A,P',
  'payTargets: hammasi faol (F yo‘q)',
);
ok(
  payTargets({ ...BASE_ENV, ILMIY_PAYME_SECRET: '' })
    .map(t => t.prefix)
    .join() === 'A',
  'payTargets: secret yo‘q → nofaol',
);
ok(payTargets({ PAYME_KEY: KEY }).length === 0, 'payTargets: hech biri');

// 2) CheckPerformTransaction / CreateTransaction prefiks bo'yicha
for (const [pre, url, sec] of [
  ['A', 'https://a.test/pm', 'secA'],
  ['P', 'https://p.test/pm', 'secP'],
]) {
  reset();
  BEH[url] = b => res(b.id, { allow: true, who: pre });
  let j = await call({
    method: 'CheckPerformTransaction',
    params: { amount: 100, account: { order_id: pre + 'ABC234XYZ' } },
  });
  ok(
    j.result?.who === pre && j.id === 7 && CALLS.length === 1 && CALLS[0].url === url && CALLS[0].sec === sec,
    'CheckPerform → ' + pre,
    { j, CALLS },
  );
  BEH[url] = b => res(b.id, { create_time: 1, transaction: 'tx' + pre, state: 1 });
  j = await call({
    method: 'CreateTransaction',
    params: { id: 'new-' + pre, time: Date.now(), amount: 100, account: { order_id: pre + 'ABC234XYZ' } },
  });
  ok(j.result?.transaction === 'tx' + pre && CALLS.length === 1 && CALLS[0].url === url, 'CreateTransaction → ' + pre, {
    j,
    CALLS,
  });
}
// noto'g'ri format (8 belgi, kichik harf) — uzatilmaydi, Doyse o'zi: -31050
reset();
BEH['https://a.test/pm'] = b => res(b.id, { allow: true });
let j = await call({ method: 'CheckPerformTransaction', params: { amount: 100, account: { order_id: 'Aabc234xyz' } } });
ok(j.error?.code === -31050 && CALLS.length === 0, 'noto‘g‘ri order_id formati uzatilmaydi', { j, CALLS });
// F (Femida Edu, 04.11 da olib tashlangan) — env da bo'lsa ham uzatilmaydi
j = await call({ method: 'CheckPerformTransaction', params: { amount: 100, account: { order_id: 'FABC234XYZ' } } });
ok(j.error?.code === -31050 && CALLS.length === 0, 'F → uzatilmaydi', { j, CALLS });
// D buyurtma — o'zi (-31050, chunki soxta bazada yo'q), uzatilmaydi
j = await call({ method: 'CheckPerformTransaction', params: { amount: 100, account: { order_id: 'DABC234XYZ' } } });
ok(j.error?.code === -31050 && CALLS.length === 0, 'D buyurtma uzatilmaydi', { j, CALLS });
// A maqsadi tarmoq xatosi → -32400
reset();
j = await call({ method: 'CheckPerformTransaction', params: { amount: 100, account: { order_id: 'AABC234XYZ' } } });
ok(j.error?.code === -32400, 'CheckPerform: tarmoq xatosi → -32400', j);

// 3) Perform/Cancel/Check/SetFiscalData — o'zida yo'q: A, P tartibida; birinchi -31003 bo'lmagani
reset();
BEH['https://a.test/pm'] = () => err(-31003);
BEH['https://p.test/pm'] = b => res(b.id, { transaction: b.params.id, perform_time: 5, state: 2, from: 'P' });
j = await call({ method: 'PerformTransaction', params: { id: 'tx-p' } });
ok(
  j.result?.from === 'P' && j.id === 7 && CALLS.map(c => c.url).join() === 'https://a.test/pm,https://p.test/pm',
  'Perform: A -31003 → P',
  { j, CALLS },
);
for (const m of ['CancelTransaction', 'CheckTransaction', 'SetFiscalData']) {
  j = await call({ method: m, params: { id: 'tx-p', reason: 3, type: 'PERFORM', fiscal_data: {} } });
  ok(j.result?.from === 'P' && CALLS.length === 2, m + ': A -31003 → P', { j, CALLS });
}
// birinchi maqsad xato (-31008, -31003 emas) bo'lsa — darhol shu qaytadi
reset();
BEH['https://a.test/pm'] = () => err(-31008);
BEH['https://p.test/pm'] = b => res(b.id, { from: 'P' });
j = await call({ method: 'PerformTransaction', params: { id: 'tx-x' } });
ok(j.error?.code === -31008 && CALLS.length === 1, 'Perform: A -31008 → shu qaytadi', { j, CALLS });
// A tarmoq xatosi → P ga o'tadi
reset();
BEH['https://p.test/pm'] = b => res(b.id, { from: 'P' });
j = await call({ method: 'CheckTransaction', params: { id: 'tx-p2' } });
ok(j.result?.from === 'P' && CALLS.length === 2, 'Check: A tarmoq → P', { j, CALLS });
// hammasi -31003 → -31003
reset();
for (const u of ['https://a.test/pm', 'https://p.test/pm']) BEH[u] = () => err(-31003);
j = await call({ method: 'CancelTransaction', params: { id: 'tx-none', reason: 3 } });
ok(j.error?.code === -31003 && CALLS.length === 2, 'hammasi -31003 → -31003', { j, CALLS });
// biri tarmoq, qolgani -31003 → -31003
delete BEH['https://p.test/pm'];
j = await call({ method: 'CheckTransaction', params: { id: 'tx-none' } });
ok(j.error?.code === -31003, 'tarmoq + -31003 → -31003', j);
// hammasi tarmoq xatosi → -32400
reset();
j = await call({ method: 'PerformTransaction', params: { id: 'tx-none' } });
ok(j.error?.code === -32400 && CALLS.length === 2, 'hammasi tarmoq → -32400', { j, CALLS });
// o'z tranzaksiyasi — uzatilmaydi
j = await call({ method: 'CheckTransaction', params: { id: 'own-tx-1' } });
ok(
  j.result?.state === 2 && j.result.transaction === 'own-tx-1' && CALLS.length === 0,
  'o‘z tranzaksiyasi uzatilmaydi',
  { j, CALLS },
);
j = await call({ method: 'SetFiscalData', params: { id: 'own-tx-1', type: 'PERFORM', fiscal_data: {} } });
ok(j.result?.success === true && CALLS.length === 0, 'SetFiscalData: o‘z tranzaksiyasi → success', { j, CALLS });
// maqsad yo'q — eski xatti-harakat: -31003
j = await call({ method: 'CheckTransaction', params: { id: 'tx-none' } }, { PAYME_KEY: KEY });
ok(j.error?.code === -31003 && CALLS.length === 0, 'maqsadsiz: -31003', { j, CALLS });

// 4) GetStatement — o'zi + barcha faol maqsadlar, vaqt bo'yicha
reset();
BEH['https://a.test/pm'] = () =>
  res(0, {
    transactions: [
      { id: 'a1', time: 1500 },
      { id: 'a2', time: 3000 },
    ],
  });
BEH['https://p.test/pm'] = () => res(0, { transactions: [{ id: 'p1', time: 1000 }] });
j = await call({ method: 'GetStatement', params: { from: 0, to: 9999 } });
ok(
  j.result?.transactions?.map(t => t.id).join() === 'p1,a1,own-tx-1,a2' && CALLS.length === 2,
  'GetStatement birlashtirish',
  j,
);
ok(
  j.result?.transactions?.find(t => t.id === 'own-tx-1')?.account?.order_id === 'DOWN000001',
  'GetStatement: o‘z tranzaksiyasi order_id bilan',
  j,
);
// faqat A faol
j = await call({ method: 'GetStatement', params: { from: 0, to: 9999 } }, { ...BASE_ENV, ILMIY_PAYME_URL: '' });
ok(
  j.result?.transactions?.map(t => t.id).join() === 'a1,own-tx-1,a2' && CALLS.length === 1,
  'GetStatement: nofaol P so‘ralmaydi',
  { j, CALLS },
);
// bitta maqsad xato → -32400
BEH['https://p.test/pm'] = () => err(-32400);
j = await call({ method: 'GetStatement', params: { from: 0, to: 9999 } });
ok(j.error?.code === -32400, 'GetStatement: P xato → -32400', j);
delete BEH['https://p.test/pm'];
j = await call({ method: 'GetStatement', params: { from: 0, to: 9999 } });
ok(j.error?.code === -32400, 'GetStatement: P tarmoq → -32400', j);
// maqsadsiz — faqat o'zi
j = await call({ method: 'GetStatement', params: { from: 0, to: 9999 } }, { PAYME_KEY: KEY });
ok(j.result?.transactions?.map(t => t.id).join() === 'own-tx-1' && CALLS.length === 0, 'GetStatement maqsadsiz', j);

// 5) kalit noto'g'ri — hech narsa uzatilmaydi
CALLS.length = 0;
const bad = await (
  await paymeHandler(
    new Request('https://x/api/pay/payme', {
      method: 'POST',
      headers: { Authorization: 'Basic ' + btoa('Paycom:xato') },
      body: JSON.stringify({
        id: 1,
        method: 'CheckPerformTransaction',
        params: { account: { order_id: 'AABC234XYZ' } },
      }),
    }),
    BASE_ENV,
    S,
  )
).json();
ok(bad.error?.code === -32504 && CALLS.length === 0, 'noto‘g‘ri kalit → -32504, uzatilmaydi', bad);

console.log(`payme router: ${pass} o‘tdi, ${fails.length} xato`);
for (const f of fails) console.log('  ✗ ' + f);
process.exit(fails.length ? 1 : 0);
