// 11.11 aksiyasi: −49% ikkala tarifga, muddatdan keyin o'zi o'chadi. Ishga tushirish: node --import ./test/_cfstub.mjs test/aksiya1111.test.mjs
import assert from 'node:assert/strict';
import '../src/index.mjs'; // kirish nuqtasi birinchi — aylanma importlar to'g'ri tartibda yuklanadi
import { PLAN_DEF, salePrice, priceFor, teamPrice } from '../src/premium.mjs';

const S = {
  get: async () => null,
  db: { prepare: () => ({ bind: () => ({ first: async () => null, all: async () => ({ results: [] }) }) }) },
};
const on = { ...PLAN_DEF, sale_until: Date.now() + 3600e3 },
  off = { ...PLAN_DEF, sale_until: Date.now() - 1 };

assert.equal(PLAN_DEF.sale_until, Date.UTC(2026, 10, 11, 18, 59, 59));
assert.equal(salePrice(on, 19000), 9700);
assert.equal(salePrice(on, 99000), 50500);
assert.equal(salePrice(off, 19000), 0);
assert.equal(salePrice(undefined, 19000), 0);
assert.ok(salePrice(on, 19000) < teamPrice(on, 19000));

const m = await priceFor(S, on, 'tg:1'),
  y = await priceFor(S, on, 'tg:1', 'y'),
  x = await priceFor(S, off, 'tg:1');
assert.deepEqual([m.price, m.full, m.sale, m.until], [10200, 19990, 1, on.sale_until]);
assert.deepEqual([y.price, y.full, y.sale, y.days], [50500, 99000, 1, 365]);
assert.deepEqual([x.price, x.sale, x.until], [19990, 0, 0]);
console.log('aksiya1111: ok');
