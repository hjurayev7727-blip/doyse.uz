// Zanjir xonasi sof mantiqi: node test/zanjir.unit.mjs
import assert from 'node:assert/strict';
import {
  cleanChain,
  teamsOf,
  total,
  zfresh,
  sync,
  zhit,
  zpu,
  stageDone,
  advance,
  tick,
  hard,
  row,
  GAP,
  AWAY,
} from '../src/zanjir.mjs';

assert.deepEqual(
  cleanChain([{ k: 'quiz', n: 7 }, { k: 'yoq', n: 3 }, { k: 'bal' }, { k: 'fish', n: 99 }, { k: 'juft', n: 0 }]),
  [
    { k: 'quiz', n: 7 },
    { k: 'bal', n: 5 },
    { k: 'fish', n: 30 },
    { k: 'juft', n: 5 },
  ],
);
assert.equal(
  cleanChain(Array.from({ length: 60 }, () => ({ k: 'quiz', n: 1 }))).length,
  40,
  'zanjir uzunligi cheklangan (suiiste’moldan)',
);
assert.deepEqual(cleanChain('x'), []);
assert.deepEqual(
  cleanChain([
    { k: 'yol', n: 8 },
    { k: 'dalil', n: 6 },
    { k: 'kodeks', n: 8 },
  ]).map(x => x.k),
  ['yol', 'dalil', 'kodeks'],
  '15.11: yangi o‘yinlar jonli zanjirda qabul qilinadi',
);
assert.deepEqual([teamsOf(2), teamsOf(4), teamsOf(3), teamsOf()], [2, 4, 0, 0]);
assert.equal(total({ chain: [{ n: 3 }, { n: 4 }] }), 7);

assert.equal(zfresh(0, [3, 2]).t, 1, 'kichik jamoaga');
assert.equal(zfresh(2).t, undefined);
assert.equal(zfresh(2).cs, 2, 'kech qo‘shilgan joriy bosqichdan');

const p = zfresh(0);
p.lt = 0;
assert.deepEqual(zhit(p, true), { d: 100 });
assert.deepEqual(zhit(p, true), { d: 110 });
const g = zhit(p, true, '', () => 0);
assert.deepEqual(g, { d: 120, gift: 'ff' });
assert.equal(p.pu.ff, 2, 'uchinchi ketma-ket to‘g‘ri — sovg‘a');
assert.deepEqual([p.s, p.ss, p.ok, p.st], [330, 330, 3, 3]);
assert.deepEqual(zhit(p, false, 'Savol?'), { d: 0 });
assert.deepEqual([p.no, p.st, p.w], [1, 0, ['Savol?']]);
assert.ok(zpu(p, 'x2'));
assert.equal(zhit(p, true).d, 200, 'ikki karra');
assert.equal(zhit(p, true).d, 110, 'bir martalik');
assert.ok(!zpu(p, 'x2') && !zpu(p, 'yoq'), 'zaxira tugagan yoki noma’lum');
p.x2 = 1;
sync(p, 1);
assert.deepEqual(
  [p.cs, p.ss, p.d, p.h, p.x2, p.s],
  [1, 0, 0, 0, 0, 640],
  'bosqich hisobi nollanadi, umumiy ball qoladi',
);

const A = { n: 'A', cs: 0, d: 1, ss: 300, lt: 1000 },
  B = { n: 'B', cs: 0, d: 0, ss: 500, lt: 1000 };
assert.ok(!stageDone([A, B], 0, 2000), 'B hali o‘ynayapti');
assert.ok(stageDone([A, B], 0, 1000 + AWAY + 1), 'B ketib qolgan — kutilmaydi');
assert.ok(stageDone([A, { ...B, d: 1 }], 0, 2000));
assert.ok(!stageDone([{ ...A, d: 0 }], 0, 1e9), 'hech kim tugatmagan');

const R = {
  chain: [
    { k: 'quiz', n: 3 },
    { k: 'bal', n: 2 },
  ],
  st: 0,
  ph: 'play',
};
advance(R, [A, B], 5000);
assert.deepEqual([R.ph, R.gapEnds, R.log], ['gap', 5000 + GAP, [{ k: 'quiz', w: 'B' }]]);
assert.ok(!tick(R, 5000 + GAP - 1));
assert.ok(tick(R, 5000 + GAP));
assert.deepEqual([R.st, R.ph], [1, 'play']);
advance(R, [], 9000);
assert.equal(R.ph, 'end');
assert.equal(R.log[1].w, '');
assert.ok(!tick(R, 1e12));

assert.deepEqual(hard([{ w: ['a', 'b'] }, { w: ['b'] }, {}]), [
  { q: 'b', n: 2 },
  { q: 'a', n: 1 },
]);
assert.deepEqual(row({ n: 'A', s: 9, ss: 4, ok: 1, no: 2, st: 1, cs: 0, d: 1, t: 1 }, 1), {
  n: 'A',
  s: 9,
  ss: 0,
  ok: 1,
  no: 2,
  st: 1,
  d: 0,
  h: 0,
  so: 0,
  t: 1,
});
// doska jonli progressi: shu o'yindagi javoblar va to'g'rilar
{
  const p = zfresh(0);
  zhit(p, true, '', () => 0);
  zhit(p, false, 'q');
  const r = row(p, 0);
  assert.equal(r.h, 2);
  assert.equal(r.so, 1);
  sync(p, 1);
  assert.equal(row(p, 1).h, 0);
}
console.log('zanjir.unit ✓');
