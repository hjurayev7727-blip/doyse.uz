// 29.11 (DOY-0037): kunlik tavan, umrbod sekinlashuv, o'tkazma topilgan sanalmasligi — haqiqiy SQL (node:sqlite): node test/coin.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import { EARN, netOf, balOf, earnedOf, balSql, earnSets, giveSets } from '../src/hamyon.mjs';

const D = new DatabaseSync(':memory:');
D.exec('CREATE TABLE kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
const put = w => D.prepare("INSERT OR REPLACE INTO kv VALUES ('w', ?)").run(JSON.stringify(w));
const get = () => JSON.parse(D.prepare('SELECT v FROM kv').get().v);
const run = sets =>
  D.exec(`UPDATE kv SET v = json_set(v, ${sets.map(([p, e]) => `'${p}', ${e}`).join(', ')})`);
const sqlBal = cok => D.prepare(`SELECT ${balSql(cok)} b FROM kv`).get().b;

assert.deepEqual([500, 1000, 3000, 3400].map(netOf), [500, 1000, 2000, 2100]);

// eski hamyon (lb/eb yo'q) — balans va topilgani o'zgarmaydi
put({ o0: 0, b: 617, s: 320 });
assert.equal(balOf(get(), 33), 330);
assert.equal(earnedOf(get(), 33), 650);

// kunlik bonus tavani: 70, ertasi yana ochiladi
run(earnSets(50, '2026-12-01'));
run(earnSets(50, '2026-12-01'));
assert.equal(get().gl, 20);
assert.equal(get().eb, 70);
assert.equal(get().q, 30); // ortgani navbatda
run(earnSets(0, '2026-12-01'));
assert.equal(get().q, 30); // bugun joy yo'q
assert.equal(balOf(get(), 33), 330 + EARN.day);
run(earnSets(10, '2026-12-02'));
assert.equal(get().eb, 110); // 30 navbatdan + 10
assert.equal(get().q, 0);
// katta mukofot bir necha kunga bo'linadi
run(earnSets(200, '2026-12-03'));
assert.deepEqual([get().gl, get().q], [70, 130]);
run(earnSets(0, '2026-12-04'));
run(earnSets(0, '2026-12-05'));
assert.deepEqual([get().gl, get().q], [60, 0]);
put({ o0: 0, b: 617, s: 320, eb: 80, lb: 617 });

// o'tkazma/qaytarish: balansga kiradi, topilganga emas
const before = earnedOf(get(), 33);
run(giveSets(500));
assert.equal(earnedOf(get(), 33), before);
assert.equal(balOf(get(), 33), 330 + 80 + 500);

// yangi hamyonda avval o'tkazma kelsa ham u topilgan sanalmaydi
put({ o0: 0, b: 50, s: 0 });
run(giveSets(900));
assert.equal(earnedOf(get(), 0), 50);
assert.equal(balOf(get(), 0), 950);

// 1000 dan keyin yarim, 3000 xomdan keyin chorak; SQL sharti JS bilan bir xil
for (const eb of [0, 990, 1500, 2999, 3400, 9000]) {
  put({ o0: 0.1, b: 120, lb: 100, eb, s: 10 });
  assert.equal(Math.floor(sqlBal(33)), balOf(get(), 33), 'eb=' + eb);
}
assert.equal(balOf({ o0: 0, b: 0, eb: 2000, s: 0 }, 0), 1500);
console.log('coin: o‘tdi');
