// 18.12 (Sultan 5-punkt): contest.hall — keyingi chempionat vaqti, «Doyse chempioni» va o'tgan haftalar TOP-10.
// node --import ./test/_cfstub.mjs test/chempzal.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
const prepare = q => {
  let a = [];
  const o = {
    bind: (...x) => ((a = x), o),
    run: async () => ({ meta: { changes: Number(D.prepare(q).run(...a).changes) } }),
    first: async () => D.prepare(q).get(...a) ?? null,
    all: async () => ({ results: D.prepare(q).all(...a), meta: {} }),
  };
  return o;
};
globalThis.__once38 = globalThis.__chs2911 = globalThis.__ch2911 = 1;
await import('../src/index.mjs');
const { PUBLIC_HUB } = await import('../src/center.mjs');
const S = { db: { prepare }, env: { TG_API: 'http://127.0.0.1:1' }, get: async () => null, set: async () => {} };
const ins = (cid, pk, name, score, ms, done = 1) =>
  D.prepare('INSERT INTO cres (cid, pk, name, gr, ans, ts, score, ms, done) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(cid, pk, name, 'G1', '[]', 0, score, ms, done);
ins('c2026-12-06', 'a', 'Ali', 15, 600000);
ins('c2026-12-06', 'b', 'Vali', 17, 700000);
ins('c2026-12-06', 'c', 'Gani', 17, 500000);
ins('c2026-12-06', 'd', 'Yo‘q', 20, 1, 0); // tugatmagan — sanalmaydi
ins('c2026-12-06_dhn', 'e', 'Doniyor', 19, 400000);
ins('c2026-11-29', 'f', 'Eski', 18, 1000);

// juma 18.12 12:00 Toshkent — o'tgan yakshanba yopiq, keyingisi 20.12 20:00
const pay = Date.parse('2026-12-18T07:00:00Z');
let r = await PUBLIC_HUB['contest.hall'](S, { tt: pay });
assert.equal(r.st, 'soon');
assert.equal(r.cid, 'c2026-12-20');
assert.equal(r.open, Date.parse('2026-12-20T15:00:00Z'));
assert.equal(r.champ.name, 'Gani'); // teng ball — tezrog'i
assert.equal(r.champ.d, '2026-12-06');
assert.equal(r.champ.k, 3);
assert.equal(r.weeks.length, 2);
assert.equal(r.weeks[0].list[0].fan, 'jh');
assert.equal(r.weeks[0].list[1].nom, 'Davlat va huquq nazariyasi');
assert.deepEqual(r.weeks[0].list[0].top.map(x => x.name), ['Gani', 'Vali', 'Ali']);
assert.equal(r.cnt, undefined);

// yakshanba 20.12 20:05 — jonli: ishtirokchilar soni, joriy reyting ko'rinmaydi, chempion — avvalgisi
ins('c2026-12-20', 'g', 'Jonli', 20, 1000);
ins('c2026-12-20', 'h', 'Jonli2', 0, 0, 0);
r = await PUBLIC_HUB['contest.hall'](S, { tt: Date.parse('2026-12-20T15:05:00Z') });
assert.equal(r.st, 'open');
assert.equal(r.cnt, 2);
assert.equal(r.champ.name, 'Gani');
// yopilgach — yangi chempion
r = await PUBLIC_HUB['contest.hall'](S, { tt: Date.parse('2026-12-20T16:00:00Z') });
assert.equal(r.st, 'soon');
assert.equal(r.cid, 'c2026-12-27');
assert.equal(r.champ.name, 'Jonli');
// yakshanba ertalab — bugungi chempionat «soon»
r = await PUBLIC_HUB['contest.hall'](S, { tt: Date.parse('2026-12-27T05:00:00Z') });
assert.equal(r.st, 'soon');
assert.equal(r.cid, 'c2026-12-27');
console.log('chempzal: 1 to‘plam OK');
