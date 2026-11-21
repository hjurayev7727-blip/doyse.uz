// Jonli xona yordamchilari (sof mantiq): node test/jonli.unit.mjs
// 14.11: rejimli xonalar (Oltin ovi, Poyga, Sud zali, Omon qolish) olib tashlandi — zanjir xonasi qoidalari: test/zanjir.unit.mjs
import assert from 'node:assert/strict';
import { wkey, score100, idle, liveOpen, IDLE, MIN_Q } from '../src/jonli.mjs';

assert.equal(wkey(' o‘g‘ri lik '), "O'G'RILIK", 'so‘z kaliti: registr, bo‘sh joy va apostrof turi farq qilmaydi');
assert.equal(wkey('x'.repeat(40)).length, 24);

{
  const t = 1e12,
    H = 3600e3; // guruhga ochilgan xona talabaga qachon ko'rinadi
  assert.ok(
    liveOpen({ ph: 'lobby', ts: t }, t) && liveOpen({ ph: 'play', mode: 'chain', ts: t }, t),
    'lobbi va o‘yin — ochiq',
  );
  assert.ok(
    !liveOpen(null, t) && !liveOpen({ ph: 'end', ts: t }, t) && !liveOpen({ ph: 'lobby', ts: t - 4 * H }, t),
    'yo‘q, tugagan yoki 3 soatdan eski — yopiq',
  );
  console.log('jonli guruh: OK');
}

assert.equal(MIN_Q, 15);
assert.equal(score100(0, 0), 0);
assert.equal(score100(15, 15), 100);
assert.equal(score100(12, 15), 80);
assert.equal(score100(30, 40), 75);
assert.equal(score100(3, 3), 20, 'kam javob bergan — to‘liq ball olmaydi');
assert.equal(score100(8, 10, 10), 80, 'qisqa xonada me’yor — savollar soni');
{
  const t = 1e12;
  assert.equal(idle({ ph: 'q', ts: t - IDLE - 1 }, t), true);
  assert.equal(idle({ ph: 'lobby', ts: t - IDLE - 1 }, t), false);
  assert.equal(
    idle({ mode: 'chain', ph: 'play', ts: t - IDLE - 1 }, t),
    false,
    'zanjir xonasi harakatsizlik bilan yopilmaydi',
  );
  assert.equal(liveOpen({ ph: 'rev', ts: t - IDLE - 1 }, t), false, 'harakatsiz xona talabaga ko‘rinmaydi');
  assert.equal(liveOpen({ ph: 'q', ts: t - 1000 }, t), true);
}
console.log('jonli qoidalar: OK');
