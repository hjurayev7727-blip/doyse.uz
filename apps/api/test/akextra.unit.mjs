// 13.11 12-poll: kutish ro'yxati cron (akWaitJob) va katalog statistikasi (akStats) — xotiradagi soxta kv bilan
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
registerHooks({
  resolve: (spec, ctx, next) =>
    spec.startsWith('cloudflare:')
      ? { url: 'data:text/javascript,export class DurableObject {}', shortCircuit: true }
      : next(spec, ctx),
});
const { akWaitJob, akStats } = await import('../src/akextra.mjs');

const kv = new Map(),
  sent = [];
const db = {
  prepare(sql) {
    let a = [];
    const st = {
      bind(...x) {
        a = x;
        return st;
      },
      async all() {
        return {
          results: [...kv]
            .filter(([k]) => k >= a[0] && k < a[1])
            .sort()
            .map(([k, v]) => ({ k, v })),
        };
      },
      async run() {
        if (/^DELETE/.test(sql)) kv.delete(a[0]);
        else kv.set(a[0], a[1]);
        return { meta: { changes: 1 } };
      },
    };
    return st;
  },
  async batch(L) {
    for (const s of L) await s.run();
  },
};
const OUTBOX = {
  idFromName: n => n,
  get: () => ({
    fetch: async (_u, o) => {
      sent.push(...JSON.parse(o.body).items);
    },
  }),
};
const S = {
  db,
  env: { OUTBOX, APP_URL: 'https://doyse.uz' },
  later: p => p,
  async get(k) {
    return kv.has(k) ? JSON.parse(kv.get(k)) : null;
  },
  async set(k, v) {
    kv.set(k, JSON.stringify(v));
  },
};
const put = (k, v) => kv.set(k, JSON.stringify(v));
put('ak_list', [
  { kod: 'ochiq', nom: 'Ochiq kurs', tayyor: 1 },
  { kod: 'yopiq', nom: 'Yopiq kurs', tayyor: 0 },
]);
put('akwk_ochiq_11', 1);
put('akwu_11_ochiq', 1);
put('akwk_ochiq_12', 1);
put('akwu_12_ochiq', 1);
put('akwk_yopiq_11', 1);
put('akwu_11_yopiq', 1);
for (const [i, b] of [
  [1, 5],
  [2, 4],
  [3, 4],
])
  put('akrv_ochiq_' + i, { b, t: i === 1 ? 'Yaxshi' : '', name: 'T' + i, ts: i });
put('akrv_yopiq_1', { b: 5, t: 'x', name: 'T1', ts: 1 });

const st = await akStats(S);
assert.equal(st.w.ochiq, 2);
assert.equal(st.w.yopiq, 1);
assert.equal(st.r.ochiq.avg, 4.3);
assert.equal(st.r.ochiq.n, 3);
assert.equal(st.r.ochiq.last.length, 1);
assert.ok(!st.r.yopiq, '3 tadan kam baho yashirin');

await akWaitJob(S);
await new Promise(r => setTimeout(r, 400)); // navbat 300 ms dan keyin yuboriladi
assert.equal(sent.length, 2, 'ikki kutuvchiga xabar');
assert.ok(
  sent.every(x => x.m === 'sendMessage' && /Ochiq kurs/.test(x.p.text) && /#\/akademiya\/ochiq/.test(x.p.text)),
);
assert.ok(await S.get('akws_ochiq'), 'ochilgan kurs belgilandi');
assert.equal((await S.get('akws_ochiq')).n, 2);
assert.ok(!kv.has('akwk_ochiq_11') && !kv.has('akwu_12_ochiq'), 'ochiq kurs kutish ro‘yxati tozalandi');
assert.ok(kv.has('akwk_yopiq_11') && kv.has('akwu_11_yopiq'), 'yopiq kurs ro‘yxati qoladi');
await akWaitJob(S); // ikkinchi marta — xabar qayta yuborilmaydi
assert.equal((await S.get('akws_ochiq')).n, 2);
await new Promise(r => setTimeout(r, 400));
assert.equal(sent.length, 2, 'qayta yuborilmadi');
console.log('akextra.unit: 14 tekshiruv o‘tdi');
