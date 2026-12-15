// 16.12: to'plam yordamchilari — o'yin kaliti, belgilar, mos savollar va savol tekshiruvi
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOSKA_NOM, OYINLAR, mosSavol, oyBelgi, oyNomi, oyOch, oyYoz, tekshir } from '../src/core/darsQurish.js';

test('o‘yin kaliti ikki tomonga bir xil va serverdagi qolipga mos', () => {
  const L = ['dg', 'self', 'tx', 'zn:Avto', ...DOSKA_NOM.map(([k]) => 'dg:' + k), ...OYINLAR.map(([k]) => 'sc:' + k)];
  for (const oy of L) {
    assert.equal(oyYoz(oyOch(oy)), oy);
    assert.match(oy, /^(sc|dg|zn):[A-Za-z]{2,12}$|^(self|tx|dg)$/);
    assert.ok(oyNomi(oy) && oyBelgi(oy).length === 3, oy);
  }
  assert.equal(oyYoz(oyOch('')), 'sc:quiz');
});
test('belgilar: vaqt, o‘yinchilar, telefon', () => {
  assert.deepEqual(oyBelgi('dg:katak', 12).map(x => x[1]), ['~10 daq', '2–4 jamoa', 'Telefonsiz ham']);
  assert.deepEqual(oyBelgi('sc:race', 1).map(x => x[1]), ['~1 daq', 'Butun sinf', 'Telefon kerak']);
});
test('savol turi o‘yinga mosligi', () => {
  assert.ok(mosSavol({ tur: 'og' }, 'dg') && !mosSavol({ tur: 'og' }, 'oddiy'));
  assert.ok(!mosSavol({ tur: 'sl' }, 'dg') && mosSavol({ tur: 'sl' }, 'self'));
  assert.ok(!mosSavol({ tur: 'so' }, 'tx') && !mosSavol({ tur: 'test' }, 'zanjir'));
});
test('tekshir: og‘ir va yengil muammolar', () => {
  assert.deepEqual(
    tekshir([
      { tur: 'test', q: 'Savol bir', o: ['a', 'b'], c: 0 },
      { tur: 'test', q: ' savol  BIR ', o: ['a', 'b'], c: 1 },
      { tur: 'test', q: '', o: ['a'], c: -1 },
      { tur: 'test', q: 'Javobsiz', o: ['a', 'b'], c: -1 },
      { tur: 'test', q: 'Takror variant', o: ['a', 'A'], c: 0 },
      { tur: 'tr', q: 'Tartib', o: ['1', '2'] },
      { tur: 'yoz', q: 'Yozing', w: ' ' },
      { tur: 'sl', q: 'Shkala', mn: 0, mx: 10, v: 11 },
      { tur: 'so', q: 'So‘rov', o: ['ha'] },
      { tur: 'tf', q: 'Tasdiq', c: 1 },
      { tur: 'og', q: 'Og‘zaki' },
      { tur: 'bu', q: 'Bulut' },
    ]).map(x => [x.i, x.ogir]),
    [[1, 0], [2, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1]],
  );
});
