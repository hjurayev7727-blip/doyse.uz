// Jonli xona: kuchaytirgich, seriya, hisobot — sof mantiq: node test/shoh.unit.mjs
import assert from 'node:assert/strict';
import { PU, fresh, acc, activate, answer, report, mistakes, right } from '../src/shoh.mjs';
const Q = { q: 'S?', o: ['a', 'b', 'c', 'd'], c: 2, e: 'izoh' },
  W = { q: 'T', w: 'SUD' },
  TF = { q: 'X', o: ['Ha', 'Yo‘q'], c: 0 };
const np = () => ({ n: 'Ali', s: 0, a: {}, ...fresh() });
assert.ok(right(Q, 2) && !right(Q, 1) && right(W, 1) && !right(W, undefined));

// 50/50: ikkita XATO variant olinadi, to'g'risi qoladi; ikkinchi marta ishlamaydi; zaxira kamayadi
let p = np(),
  r = activate(p, 'ff', 0, Q, () => 0);
assert.ok(r.ok && r.cut.length === 2 && !r.cut.includes(2) && p.pu.ff === 0);
assert.equal(activate(p, 'ff', 0, Q).err, 'none');
p.pu.ff = 1;
assert.equal(activate(p, 'ff', 0, Q).err, 'dup');
assert.equal(activate(np(), 'ff', 0, TF).err, 'pu', 'ikki variantli savolda 50/50 yo‘q');
assert.equal(activate(np(), 'x2', 0, Q).err, 'none');
assert.equal(activate(np(), 'zz', 0, Q).err, 'pu');
assert.equal(activate(np(), 'ff', 0, W).err, 'pu');
p = np();
p.a[0] = 1;
assert.equal(activate(p, 'ff', 0, Q).err, 'pu', 'javobdan keyin yoqilmaydi');

// ikki karra: ball ikki baravar, faqat shu savolga
p = np();
p.pu.x2 = 1;
activate(p, 'x2', 0, Q);
assert.deepEqual(answer(p, 0, Q, 2, 700), { right: 1, d: 1400 });
assert.equal(p.s, 1400);
assert.deepEqual(answer(p, 1, Q, 2, 700), { right: 1, d: 700 });

// ikkinchi imkon: birinchi xato yozilmaydi va variant olinadi; ikkinchi xato — xato
p = np();
p.pu.sh = 1;
activate(p, 'sh', 0, Q);
r = answer(p, 0, Q, 1, 500);
assert.ok(r.again && r.cut.includes(1) && p.a[0] == null);
assert.deepEqual(answer(p, 0, Q, 3, 500), { right: 0, d: 0 });
assert.equal(p.a[0], 3);

// seriya: har 3-to'g'ri javob — sovg'a; xato yoki javobsiz savol seriyani uzadi
p = np();
answer(p, 0, Q, 2, 100);
answer(p, 1, Q, 2, 100);
r = answer(p, 2, Q, 2, 100, () => 0.99);
assert.ok(r.gift === 'sh' && p.pu.sh === 1 && p.g.i === 2 && PU.includes(r.gift));
answer(p, 3, Q, 0, 100);
assert.equal(p.st, 0);
p = np();
answer(p, 0, Q, 2, 100);
answer(p, 1, Q, 2, 100);
assert.equal(answer(p, 3, Q, 2, 100).gift, undefined, '2-savol javobsiz — seriya 1 dan');
assert.equal(p.st, 1);

// aniqlik: ochiq turgan javobsiz savol sanalmaydi; ochilgach — xato
const R = { i: 1, ph: 'q', qs: [Q, Q, W] };
p = { n: 'A', s: 5, a: { 0: 2 }, f: 2 };
assert.deepEqual(acc(R, p), [1, 0]);
R.ph = 'rev';
assert.deepEqual(acc(R, p), [1, 1]);
const rep = report(R, [p, { n: 'B', s: 9, a: { 0: 0, 1: 2 } }]);
assert.deepEqual(
  rep.rows.map(x => [x.n, x.a, x.f]),
  [
    ['B', [0, 1], 0],
    ['A', [1, null], 2],
  ],
);
assert.equal(rep.n, 2);
assert.deepEqual(
  rep.hard.map(h => h.p),
  [50, 50],
);
assert.deepEqual(mistakes(R, p), [{ q: 'S?', o: Q.o, c: 2, e: 'izoh' }]);
console.log('shoh.unit: OK');
