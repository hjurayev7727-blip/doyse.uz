// Q22 (12.12): qo'shtirnoq hamma joyda bir xil «…» — sayt h() orqali chiqadigan har bir matnga qo'llanadi
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tirnoq } from '../src/core/dom.js';

test('qo‘sh qo‘shtirnoqlar tuzatiladi', () => {
  assert.equal(tirnoq('««Jinoyat kodeksi»»'), '«Jinoyat kodeksi»');
  assert.equal(tirnoq('«"Mehnat" kodeksi»'), '«Mehnat kodeksi»');
  assert.equal(tirnoq('""Fuqarolik kodeksi""'), '«Fuqarolik kodeksi»');
  assert.equal(tirnoq('Bu "Oila kodeksi" haqida.'), 'Bu «Oila kodeksi» haqida.');
});
test('oddiy matnga tegilmaydi', () => {
  assert.equal(tirnoq('oddiy matn'), 'oddiy matn');
  assert.equal(tirnoq('5" ekran'), '5" ekran');
});
