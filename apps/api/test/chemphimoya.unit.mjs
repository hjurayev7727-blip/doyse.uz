// 20.12: yakshanba chempionati himoyasi — sert.check chempionatda yopiq, natijada javoblar chempionat yopilguncha yashirin,
// bitta odamga bitta urinish (INSERT ... WHERE NOT EXISTS).
// node --import ./test/_cfstub.mjs test/chemphimoya.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const D = new DatabaseSync(':memory:');
for (const f of ['schema.sql', 'migrate_sert.sql']) D.exec(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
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
const { chempK, chempYop, PUBLIC_SERT } = await import('../src/sert.mjs');
const S = { db: { prepare }, env: {} };

assert.equal(chempK('chemp20261220'), true);
assert.equal(chempK('chemp2911'), false);
assert.equal(chempK('v:3'), false);

const nat = { togri: 30, jami: 45, tur: { y1: { togri: 25, jami: 32 } }, res: [{ i: 0, ok: 1, javob: 'x' }] };
const close = Date.UTC(2026, 11, 20, 15, 0) + 90 * 60e3;
const ich = chempYop({ qonun: 'chemp20261220' }, nat, close - 1000);
assert.equal(ich.res, undefined, 'chempionat paytida tahlil yo‘q');
assert.equal(ich.togri, 30);
assert.equal(ich.yopiq, close + 120e3);
assert.deepEqual(chempYop({ qonun: 'chemp20261220' }, nat, close + 121e3), nat, 'yopilgach — to‘liq');
assert.deepEqual(chempYop({ qonun: 'v:3' }, nat, close - 1000), nat, 'oddiy variant — o‘zgarmaydi');

D.prepare(
  "INSERT INTO sert_urinish (id, tg, tur, qonun, savollar, jami, vaqt, ts) VALUES ('u1', 7, 'rasmiy', 'chemp20261220', '[[1,[0,1,2,3]]]', 1, 5400, 1)",
).run();
const chk = PUBLIC_SERT['sert.check'];
assert.deepEqual(await chk(S, { id: 'u1', i: 0, j: 0 }), { err: 'chemp' });

const sql =
  'INSERT INTO sert_urinish (id, tg, tur, qonun, savollar, jami, vaqt, ts) SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM sert_urinish WHERE qonun = ? AND tg = ?)';
assert.equal(
  Number(D.prepare(sql).run('u2', 7, 'rasmiy', 'chemp20261220', '[]', 0, 1, 1, 'chemp20261220', 7).changes),
  0,
);
assert.equal(
  Number(D.prepare(sql).run('u3', 8, 'rasmiy', 'chemp20261220', '[]', 0, 1, 1, 'chemp20261220', 8).changes),
  1,
);
const { TOPLAM } = await import('../src/chemp-hafta.mjs');
for (const [k, L] of Object.entries(TOPLAM)) {
  assert.match(k, /^chemp\d{8}$/);
  assert.equal(L.length, 45, k + ': 32 + 3 + 10');
  assert.equal(new Set(L).size, 45, k + ': takror yo‘q');
}
console.log('chemphimoya: OK');
