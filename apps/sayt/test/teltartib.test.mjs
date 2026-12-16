import { test } from 'node:test';
import assert from 'node:assert/strict';
import { telTartib } from '../src/oyin/telTartib.js';

const o = ['8 yil', '10 yil', '25 yil', '5 yil'];
test('telTartib: o\'rin almashtirish, har javob bir marta', () => {
  const t = telTartib(o, 'pid1|6|savol');
  assert.deepEqual([...t].sort(), [0, 1, 2, 3]);
});
test('telTartib: bir urug\' — bir xil tartib (qayta chizilganda o\'zgarmaydi)', () => {
  assert.deepEqual(telTartib(o, 'a|1|q'), telTartib(o, 'a|1|q'));
});
test('telTartib: turli telefonlarda turlicha', () => {
  const tur = new Set(Array.from({ length: 30 }, (_, i) => telTartib(o, 'pid' + i + '|1|q').join()));
  assert.ok(tur.size > 5);
});
test('telTartib: «Hammasi to\'g\'ri» joyida qoladi', () => {
  const v = ['A', 'B', 'C', 'Hammasi to‘g‘ri'];
  for (let i = 0; i < 20; i++) assert.equal(telTartib(v, 'p' + i)[3], 3);
});
