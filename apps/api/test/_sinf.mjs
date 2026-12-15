// 16.12: o'yin auto-testlari uchun sinf — haqiqiy worker xotiradagi baza ustida, ustoz va 30 soxta o'yinchi (bitta Wi-Fi IP).
// Ishlatadiganlar: rejimlar.unit.mjs, doskaoyin.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { session } from '../src/sayt.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
D.exec(
  'CREATE TABLE IF NOT EXISTS tg_user (tg INTEGER PRIMARY KEY, r TEXT, lang TEXT, phone TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER DEFAULT 0, pk TEXT, gr TEXT, name TEXT)',
);
const kut = () => new Promise(r => (Math.random() < 0.05 ? setTimeout(r, 1) : setImmediate(r))); // parallel yozuvlar haqiqatan aralashsin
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

// Soat oldinga suriladi: savol vaqti, pauza va bomba taymeri haqiqiy kutishsiz sinaladi
const haqiqiy = Date.now;
let surilgan = 0;
Date.now = () => haqiqiy() + surilgan;
export const sur = ms => (surilgan += ms);

const W = (await import('../src/index.mjs')).default;
/** Xom javob matni: doska modulining fetch i ham shu orqali o'tadi. */
export const sorov = async matn =>
  W.fetch(
    new Request('https://doyse.uz/api', { method: 'POST', headers: { 'CF-Connecting-IP': '10.0.0.1' }, body: matn }),
    env,
    { waitUntil: p => p?.catch?.(() => {}) },
  );
export const so = async (a, b = {}) => (await sorov(JSON.stringify({ a, ...b }))).json();
const tok = async (tg, n) => (await session(new Store(env.DB, env), tg, n)).token;

export const N = 30;
export const GID = 'jh-m13-quiz';
/** Yangi ustoz: har o'yin turi o'z ustozida — soatiga ochiladigan xonalar chegarasiga urilmaydi. */
let nUstoz = 0;
export const ustoz = () => tok(900 + nUstoz++, 'Ustoz');
const TT = await Promise.all(Array.from({ length: N }, (_, i) => tok(1000 + i, 'Talaba ' + (i + 1))));

/** Xona va unda 30 talaba. P[i] = { pid, n, tm, s } — s: server javoblaridan yig'ilgan ball (xona jadvali bilan solishtiriladi). */
export async function xona(b) {
  const T = await ustoz();
  const r = await so('web.live.new', { token: T, title: 'Sinov', ...b });
  if (!r.code) throw new Error('xona ochilmadi: ' + JSON.stringify(r));
  const X = { T, code: r.code, P: [] };
  X.host = (q = {}) => so('live.state', { code: X.code, host: 1, token: T, ...q });
  X.amal = (a, q = {}) => so(a, { token: T, code: X.code, ...q });
  X.keyingi = () => X.amal('web.live.next');
  X.tel = (i, a, q = {}) => so(a, { code: X.code, pid: X.P[i].pid, ...q });
  X.kir = i => so('live.join', { code: X.code, token: TT[i] });
  if (!b.o?.tel0) X.P = (await Promise.all(TT.map((_, i) => X.kir(i)))).map(x => ({ ...x, s: 0 }));
  return X;
}
export const jadval = s => Object.fromEntries((s.board || []).map(x => [x.n, x.s]));
