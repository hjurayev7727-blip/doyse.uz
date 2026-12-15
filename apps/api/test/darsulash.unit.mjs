// 15.12: darsni havola bilan ulashish, nusxalash va «necha marta o'tkazilgan». node --import ./test/_cfstub.mjs test/darsulash.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { session } from '../src/sayt.mjs';
import { PUBLIC_DARS } from '../src/dars.mjs';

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
const c = (a, token, b = {}) => PUBLIC_DARS['web.dars.' + a](mkS(), { token, ...b });

const les = (
  await c('save', A, {
    les: {
      nm: 'Dars',
      set: 'jh-m03',
      tags: ['3-guruh'],
      sg: [{ t: 'zanjir', k: 'quiz', name: 'Viktorina', n: 10 }],
      qs: [{ q: 'Savol bir', o: ['a', 'b'], c: 1 }],
    },
  })
).les;
assert.equal((await c('korish', B, { id: les.id })).err, 'id', 'ulashilmagan dars ko‘rinmaydi');
assert.equal((await c('nusxa', B, { id: les.id })).err, 'id');
assert.equal((await c('ulash', B, { id: les.id })).err, 'id', 'begona darsni ulashib bo‘lmaydi');
assert.equal((await c('ulash', A, { id: les.id })).ok, 1);
assert.equal((await c('korish', null, { id: les.id })).err, 'auth');
const k = await c('korish', B, { id: les.id });
assert.deepEqual([k.ozi, k.les.nm, k.les.sg.length, k.les.qs], [0, 'Dars', 1, 1]);
assert.ok(!JSON.stringify(k).includes('3-guruh') && !JSON.stringify(k).includes('501'), 'guruh va tg chiqmaydi');
const n = await c('nusxa', B, { id: les.id });
const y = (await c('list', B)).les[0];
assert.ok(
  n.ok && y.id === n.id && y.id !== les.id && y.nm === 'Dars' && y.qs.length === 1 && !y.tags.length,
  'nusxa: yangi id, guruhsiz',
);
for (const [id, ts] of [
  ['r1', 5],
  ['r2', 9],
])
  await mkS().set('drn_501_' + id, { id, les: les.id, ts });
assert.deepEqual((await c('list', A, { ot: 1 })).ot, { [les.id]: { n: 2, ts: 9 } });
assert.equal((await c('list', A)).ot, undefined);
await c('del', A, { id: les.id });
assert.equal((await c('korish', B, { id: les.id })).err, 'id', 'o‘chirilgan dars havolasi ishlamaydi');
console.log('darsulash.unit: hammasi o‘tdi');
