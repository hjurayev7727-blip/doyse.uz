// 16.12: savollar to'plami. node --import ./test/_cfstub.mjs test/toplam.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { session } from '../src/sayt.mjs';
import { PUBLIC_DARS } from '../src/dars.mjs';
import { PUBLIC_SAYT3 } from '../src/sayt3.mjs';
import { PUBLIC_TOPLAM, MAX } from '../src/toplam.mjs';
import { TURLAR } from '../src/jonli-sozlama.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
D.exec(
  'CREATE TABLE IF NOT EXISTS tg_user (tg INTEGER PRIMARY KEY, r TEXT, lang TEXT, phone TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER DEFAULT 0, pk TEXT, gr TEXT, name TEXT)',
);
const prepare = q => {
  const st = D.prepare(q);
  let a = [];
  const o = {
    bind: (...x) => ((a = x), o),
    run: async () => ({ meta: { changes: Number(st.run(...a).changes) } }),
    first: async () => st.get(...a) ?? null,
    all: async () => ({ results: st.all(...a), meta: {} }),
  };
  return o;
};
const db = { prepare, batch: async L => Promise.all(L.map(s => s.all())) };
const mkS = () => new Store(db, {});
const A = (await session(mkS(), 501, 'Aziza')).token;
const B = (await session(mkS(), 502, 'Bobur')).token;
const c = (a, token, b = {}) => PUBLIC_TOPLAM['web.toplam.' + a](mkS(), { token, ...b });
const test1 = { q: 'Birinchi savol', o: ['a', 'b'], c: 1 };

// kirish huquqi
for (const a of ['list', 'ol', 'save', 'nusxa', 'del']) assert.equal((await c(a, 'yolgon')).err, 'auth', a);
assert.equal((await c('save', A, { t: { nm: 'Bo‘sh' } })).err, 'type', 'savolsiz to‘plam saqlanmaydi');

// har 8 tur saqlanadi; yaroqsiz savol tushib qoladi
const HAMMA = [
  test1,
  { tur: 'tf', q: 'Tasdiq bir', c: 0 },
  { tur: 'yoz', q: 'Javobni yozing', w: 'sud' },
  { tur: 'sl', q: 'Necha yosh', mn: 0, mx: 100, v: 18 },
  { tur: 'tr', q: 'Tartiblang', o: ['1', '2', '3'] },
  { tur: 'so', q: 'Fikringiz', o: ['ha', 'yo‘q'] },
  { tur: 'bu', q: 'Bir so‘z' },
  { tur: 'og', q: 'Og‘zaki savol', e: 'javob' },
];
assert.equal(HAMMA.length, TURLAR.length);
const s1 = await c('save', A, {
  t: {
    nm: '  Jazo   tayinlash ',
    qs: [...HAMMA, { q: 'Javobsiz', o: ['a', 'b'], c: -1 }],
    sets: ['jh-m12', '../x', 'jh-m12'],
    oy: 'dg:katak',
  },
});
assert.deepEqual([s1.t.nm, s1.t.n, s1.t.sets, s1.t.oy], ['Jazo tayinlash', 8, ['jh-m12'], 'dg:katak']);
const id = s1.t.id;

// faqat egasi
assert.equal((await c('list', B)).list.length, 0);
for (const a of ['ol', 'nusxa', 'del']) assert.equal((await c(a, B, { id })).err, 'id', a);
assert.equal((await c('save', B, { t: { id, nm: 'O‘g‘irlik', qs: [test1] } })).err, 'id');
for (const x of ['', 'x', '../../x', { a: 1 }, '1_' + id]) assert.equal((await c('ol', A, { id: x })).err, 'id');

// o'yinni almashtirish savollarni o'chirmaydi; noto'g'ri o'yin eskisini buzmaydi
assert.deepEqual(
  [(await c('save', A, { t: { id, oy: 'sc:race' } })).t.oy, (await c('ol', A, { id })).t.qs.length],
  ['sc:race', 8],
);
assert.equal((await c('save', A, { t: { id, oy: '<b>' } })).t.oy, 'sc:race');

// nusxa — yangi id
const n = await c('nusxa', A, { id });
assert.ok(n.ok && n.t.id !== id && n.t.n === 8 && n.t.nm === 'Jazo tayinlash (nusxa)');

// dars va havolali o'yin ichidagi savollar to'plamga ko'chadi, begonaniki ko'chmaydi
const les = (
  await PUBLIC_DARS['web.dars.save'](mkS(), {
    token: A,
    les: { nm: 'Darsim', set: '', qs: [test1], sg: [{ t: 'doska', g: 'katak', name: '12 katak', n: 12 }] },
  })
).les;
const items = [1, 2, 3].map(i => ({ q: 'Savol ' + i, o: ['a', 'b'], c: 0, e: '', s: '' }));
await mkS().set('ug_abcdefghij', { id: 'abcdefghij', tg: 501, type: 'quiz', title: 'O‘yinim', items, ts: 5 });
await mkS().set('ugl_501', ['abcdefghij']);
const m = (await c('list', A, { manba: 1 })).manba;
assert.deepEqual(
  m.map(x => [x.id, x.n]),
  [
    ['d:' + les.id, 1],
    ['g:abcdefghij', 3],
  ],
);
assert.ok(!('qs' in m[0]));
assert.equal((await c('nusxa', B, { id: 'd:' + les.id })).err, 'id');
assert.equal((await c('nusxa', B, { id: 'g:abcdefghij' })).err, 'id');
assert.equal((await c('nusxa', A, { id: 'g:abcdefghij' })).t.n, 3);

// saqlangan to'plam jonli xonani o'zgarishsiz ochadi
const t = (await c('ol', A, { id })).t;
const x = await PUBLIC_SAYT3['web.live.new'](mkS(), {
  token: A,
  qs: t.qs,
  faqatOz: 1,
  dgs: { g: 'katak' },
  o: { rj: 'dg' },
});
assert.equal((await mkS().get('lr_' + x.code)).qs.length, 8);

// o'chirish va chegara
assert.equal((await c('del', A, { id })).ok, 1);
assert.equal((await c('ol', A, { id })).err, 'id');
for (let i = 0; i < MAX; i++)
  await mkS().set('tpl_502_' + String(i).padStart(8, 'a'), { id: 'x', nm: 'x', qs: [], sets: [], ts: 1 });
assert.equal((await c('save', B, { t: { nm: 'ortiqcha', qs: [test1] } })).err, 'max');
await mkS().set('ust_502', { holat: 'blok' });
assert.equal((await c('list', B)).err, 'noust');
console.log('toplam.unit: ok');
