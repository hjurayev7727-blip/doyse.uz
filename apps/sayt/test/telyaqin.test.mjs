import { test } from 'node:test';
import assert from 'node:assert/strict';
import { telYaqin } from '../src/oyin/telYaqin.js';

const B = [{ n: 'A', s: 900 }, { n: 'B', s: 500 }, { n: 'C', s: 450 }, { n: 'D', s: 100 }];
test('telYaqin: o‘zi birinchi, keyin eng yaqin ikki raqib', () => {
  assert.deepEqual(telYaqin(B, 'C', 450).map(x => x.n), ['C', 'B', 'D']);
});
test('telYaqin: ball jadvaldan emas, o‘yinchining yangi balidan; eng oldingi — 1', () => {
  const t = telYaqin(B, 'C', 1000);
  assert.equal(t[0].v, 1);
  assert.equal(t[1].v, 0.9);
});
test('telYaqin: jadval yo‘q yoki ballar nol — xato bermaydi', () => {
  assert.deepEqual(telYaqin(undefined, 'C'), [{ n: 'C', s: 0, men: true, v: 0 }]);
  assert.equal(telYaqin([{ n: 'A' }], 'C', 0)[1].v, 0);
});
