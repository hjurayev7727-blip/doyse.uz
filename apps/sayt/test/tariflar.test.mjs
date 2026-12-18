// P3 (16.12): bosh sahifadagi narx bloki va Tariflar sahifasi bir xil matn ko'rsatadi
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tariflar } from '../src/data/tariflar.js';

test('narx serverdan, matn Tariflar sahifasi bilan bir xil', () => {
  const T = tariflar({ m: 19900, y: 0, v: 49990 });
  assert.deepEqual(T.map(t => t.narx), [null, 19900, 49990]);
  const manba = readFileSync(new URL('../src/pages/tarif-sotuv.js', import.meta.url), 'utf8');
  // 18.12 v2: sotuv sahifasida narx yozib qo'yilmaydi — faqat serverdan
  for (const x of ['19900', '19 900', '49900', '49 900', '49990', '99000']) assert.ok(!manba.includes(x), x);
});
