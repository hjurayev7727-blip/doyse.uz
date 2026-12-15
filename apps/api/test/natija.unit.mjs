// 16.12: natija va hisobot — talaba × savol jadvali, o'z xatolari, vazifa manbalari va nazorat ishi (haqiqiy worker, xotiradagi baza).
// node --import ./test/_cfstub.mjs test/natija.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { session } from '../src/sayt.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
D.exec(
  'CREATE TABLE IF NOT EXISTS tg_user (tg INTEGER PRIMARY KEY, r TEXT, lang TEXT, phone TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER DEFAULT 0, pk TEXT, gr TEXT, name TEXT)',
);
const kut = () => new Promise(r => setTimeout(r, 1 + Math.random() * 4)); // parallel yozuvlar haqiqatan aralashsin
const prepare = q => {
  const st = D.prepare(q);
  let a = [];
  const hamma = () => ({ results: st.all(...a), meta: {} });
  const o = {
    bind: (...x) => ((a = x), o),
    run: async () => (await kut(), { meta: { changes: Number(st.run(...a).changes) } }),
    first: async () => (await kut(), st.get(...a) ?? null),
    all: async () => (await kut(), hamma()),
    _h: hamma,
  };
  return o;
};
const env = { DB: { prepare, batch: async L => L.map(s => s._h()) } };
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
globalThis.__once38 = globalThis.__chs2911 = globalThis.__ch2911 = 1;
const W = (await import('../src/index.mjs')).default;
const so = async (a, b = {}) =>
  (
    await W.fetch(
      new Request('https://doyse.uz/api', {
        method: 'POST',
        headers: { 'CF-Connecting-IP': '10.0.0.1' },
        body: JSON.stringify({ a, ...b }),
      }),
      env,
      { waitUntil: p => p?.catch?.(() => {}) },
    )
  ).json();
const tok = async (tg, n) => (await session(new Store(env.DB, env), tg, n)).token;

import { suratYasa } from '../src/nazorat.mjs';
const S0 = () => new Store(env.DB, env);
const T = await tok(900, 'Ustoz');
const TT = await Promise.all([1000, 1001, 1002].map((tg, i) => tok(tg, 'Talaba ' + i)));
const begona = await tok(2000, 'Begona');
const ertaga = Date.now() + 864e5;

// belgilar: so'rovnoma va o'tkazib yuborilgan savol hisobga kirmaydi
{
  const q = (c, x = {}) => ({ q: 'S' + c, o: ['a', 'b'], c, ...x });
  const R = { i: 3, ph: 'end', qs: [q(0), q(1), q(0, { tur: 'so' }), q(1)] };
  assert.deepEqual(suratYasa(R, [['x', { a: { 0: 0, 1: 0 } }]]).a, { x: '10.' });
  assert.deepEqual(suratYasa({ chain: [] }, [['x', {}]]).qs, []);
}

// dars: o'z savollari bilan ikki o'yin, keyin nazorat
const qs = Array.from({ length: 8 }, (_, i) => ({
  q: 'Savol raqami ' + i,
  o: ['A' + i, 'B' + i, 'C' + i, 'D' + i],
  c: i % 4,
  e: 'Izoh ' + i,
}));
const les = (
  await so('web.dars.save', {
    token: T,
    les: {
      nm: 'Natija darsi',
      qs,
      sg: [
        { t: 'zanjir', k: 'quiz', name: 'Viktorina', n: 4 },
        { t: 'zanjir', k: 'race', name: 'Poyga', n: 4 },
        { t: 'nazorat', name: 'Nazorat ishi', n: 10 },
      ],
    },
  })
).les;
assert.equal(les.qs.length, 8);
let code = '';
const live = (i, kod = code) => so('web.dars.live', { token: T, id: les.id, i, code: kod, codes: code ? [code] : [] });
const och = (t, Q) =>
  so('web.live.new', { token: T, code, title: t, qs: Q, faqatOz: 1, o: { tm: 20, mk: 'q', mv: Q.length } });
await live(0);
code = (await och('Viktorina', qs.slice(0, 4))).code;
await live(0);
const pid = (await Promise.all(TT.map(token => so('live.join', { code, token })))).map(r => r.pid);
// 0-talaba hammasini topadi, 1-talaba faqat birinchisini, 2-talaba javob bermaydi
const kutilgan = ['', '', ''];
async function oyna() {
  for (let k = 0; k < 14; k++) {
    const s = await so('live.state', { code, host: 1, token: T });
    if (s.ph === 'end') return;
    if (s.ph === 'q') {
      const Q = qs.find(x => x.q === s.q.q);
      const tel = await so('live.state', { code, pid: pid[0] });
      assert.ok(!('c' in tel.q), 'to‘g‘ri javob telefonga oldindan bormaydi');
      const i = kutilgan[0].length % 4;
      await so('live.ans', { code, pid: pid[0], j: s.q.o.indexOf(Q.o[Q.c]) });
      await so('live.ans', { code, pid: pid[1], j: s.q.o.indexOf(Q.o[i ? (Q.c + 1) % 4 : Q.c]) });
      kutilgan[0] += '1';
      kutilgan[1] += i ? '0' : '1';
      kutilgan[2] += '.';
    }
    await so('web.live.next', { token: T, code });
  }
}
await so('web.live.next', { token: T, code });
await oyna();
assert.equal(kutilgan[0].length, 4);
await so('web.dars.pult', { token: T }); // doskaning 2 soniyalik so'rovi
assert.equal((await och('Poyga', qs.slice(4))).code, code);
await live(1);
await so('web.live.next', { token: T, code });
await oyna();

// nazorat bosqichi: har talabada tartib har xil, kalit yo'q
await live(2);
assert.equal((await so('web.nazorat.dars', { token: begona, kod: code })).err, 'stage');
const nz = await so('web.nazorat.dars', { token: T, kod: code });
assert.ok(
  nz.ok && nz.id === (await so('web.nazorat.dars', { token: T, kod: code })).id,
  'sahifa yangilansa ham bitta nazorat',
);
assert.equal((await so('web.dosye.live', { code, pid: pid[0] })).naz, nz.id);
assert.equal((await so('web.nazorat.och', { id: nz.id, pid: 'yoq' })).err, 'pid');
const V = await Promise.all(pid.map(p => so('web.nazorat.och', { id: nz.id, pid: p })));
assert.ok(
  V.every(v => v.qs.length === 8 && v.qs.every(q => Object.keys(q).sort().join() === 'o,q')),
  'kalit va izoh yuborilmaydi',
);
assert.ok(new Set(V.map(v => JSON.stringify(v.qs))).size === 3, 'savol va variant tartibi har xil');
assert.deepEqual(
  (await so('web.nazorat.och', { id: nz.id, pid: pid[0] })).qs,
  V[0].qs,
  'qayta kirilsa tartib o‘zgarmaydi',
);
const ber = (n, i, tog) => {
  const q = V[n].qs[i],
    Q = qs.find(x => x.q === q.q);
  return so('web.nazorat.javob', { id: nz.id, pid: pid[n], i, j: q.o.indexOf(Q.o[tog ? Q.c : (Q.c + 1) % 4]) });
};
await Promise.all(V[0].qs.map((_, i) => ber(0, i, i < 6))); // parallel javoblar ham yo'qolmaydi
assert.equal((await ber(1, 0, true)).ok, 1);
assert.equal((await so('web.nazorat.javob', { id: nz.id, pid: pid[1], i: 99, j: 0 })).err, 'arg');
await so('web.nazorat.chiq', { id: nz.id, pid: pid[1] });
await so('web.nazorat.chiq', { id: nz.id, pid: pid[1], s: 7 });
const yak = await so('web.nazorat.yakun', { id: nz.id, pid: pid[0] });
assert.deepEqual([yak.togri, yak.n, yak.tahlil], [6, 8, undefined]);
assert.equal((await ber(0, 7, true)).err, 'yopiq', 'topshirgach o‘zgartirib bo‘lmaydi');
let H = await so('web.nazorat.holat', { token: T, id: nz.id });
assert.deepEqual(
  H.rows.find(x => x.n === 'Talaba 1'),
  { n: 'Talaba 1', jav: 1, y: 0, f: 1, fs: 7 },
);
assert.equal((await so('web.nazorat.holat', { token: TT[0], id: nz.id })).err, 'id', 'faqat ustozga');

// yakun: to'liq jadval
const run = (await so('web.dars.live', { token: T, id: les.id, end: 1, codes: [code] })).run;
const full = await so('web.dars.runs', { token: T, id: run.id });
assert.equal(full.qs.length, 16);
const qator = n => run.rows.find(x => x.tg === 1000 + n);
for (const n of [0, 1, 2]) assert.equal(qator(n).a.slice(0, 8), kutilgan[n], 'birinchi o‘yin javoblari ham saqlangan');
assert.equal(qator(0).tot, 16);
assert.equal(qator(0).ok, 14);
assert.equal(qator(1).f, 1, 'oynadan chiqish natijada');
assert.equal((await ber(1, 1, true)).err, 'yopiq', 'bosqich o‘tgach javob yo‘q');

// talaba: faqat o'z xatolari; begona ko'rmaydi
const meniki = await so('web.dosye.run', { token: TT[0], id: run.id, xato: 1 });
assert.equal(meniki.xato.length, 2);
assert.ok(meniki.xato.every(q => q.o.length === 4 && q.e));
assert.equal((await so('web.dosye.run', { token: begona, id: run.id, xato: 1 })).err, 'id');
assert.equal((await so('web.varaq', { token: TT[0], run: run.id })).err, 'id', 'kalitli varaqa faqat egasiga');
const vq = await so('web.varaq', { token: T, les: les.id });
assert.deepEqual([vq.qs.length, vq.qs[1].j], [8, 'B1']);

// sinf xatolaridan yangi o'yin
const X = await so('web.varaq', { token: T, run: run.id, xato: 1 });
assert.equal(X.qs.length, 8, 'ikki marta berilgan savol bir marta');

// vazifa: sinf xatolari, istalgan o'yin va nazorat — natija jurnalga (gtr_)
const hw = o => so('web.dars.hw', { token: T, run: run.id, until: ertaga, ...o });
assert.equal((await hw({ xato: 1 })).n, 3);
assert.ok((await hw({ gid: 'jh-m13-quiz' })).ok);
assert.equal((await so('web.dars.hw', { token: T, cls: 'c:abcdefgh', gid: 'jh-m13-quiz', until: ertaga })).err, 'role');
const nw = await hw({ naz: 1, n: 8, tm: 20 });
assert.match(nw.gid, /^n-/);
const nid = nw.gid.slice(2);
assert.equal((await so('web.nazorat.och', { id: nid, token: begona })).err, 'id', 'vazifa berilmagan');
const uy = await so('web.nazorat.och', { id: nid, token: TT[1] });
assert.ok(uy.qoldi > 19 * 60e3 && uy.qs.length === 8);
await Promise.all(
  uy.qs.map((q, i) => {
    const Q = qs.find(x => x.q === q.q);
    return so('web.nazorat.javob', { id: nid, token: TT[1], i, j: q.o.indexOf(Q.o[Q.c]) });
  }),
);
await so('web.nazorat.yakun', { id: nid, token: TT[1] });
const my = await so('web.dosye.my', { token: TT[1] });
const tv = my.runs[0].tasks.find(t => t.gid === nw.gid);
assert.deepEqual([tv.best, tv.n], [8, 8]);
// vaqti tugagan, sahifasini yopgan talaba: ustoz ko'rganda natija jurnalga tushadi
await so('web.nazorat.och', { id: nid, token: TT[2] });
const S = S0(),
  k = 'nta_' + nid + '_1002';
await S.set(k, { ...(await S.get(k)), t0: Date.now() - 21 * 60e3 });
H = await so('web.nazorat.holat', { token: T, id: nid });
assert.equal(H.rows.find(x => x.n === 'Talaba 2').y, 1);
assert.equal((await S0().get('gtr_' + tv.id + '_1002')).best, 0);
// muddat o'tgach tahlil ochiladi
await S.set('ntz_' + nid, { ...(await S.get('ntz_' + nid)), until: Date.now() - 1 });
assert.equal((await so('web.nazorat.och', { id: nid, token: TT[1] })).tahlil.length, 8);

await so('web.dars.run.del', { token: T, id: run.id });
assert.equal(await S0().get('ntq_900_' + run.id), null);
console.log('natija: ok');
