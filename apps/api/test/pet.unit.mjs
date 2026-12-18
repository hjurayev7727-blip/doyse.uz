// 17.12: Doysecha pet o'yinlari (src/pet.mjs) — yashirin savol bazadan, javob mijozga berilmaydi
import assert from 'node:assert/strict';
import '../src/index.mjs'; // modullar tartibi (v33 ↔ tg aylanma importi)
import { petSavolTop, petSavolOl, PET } from '../src/pet.mjs';
import { BAZA } from '../src/baza.mjs';

assert.ok(Object.keys(BAZA).length, 'baza yuklangan');
for (let i = 0; i < 200; i++) {
  const s = petSavolTop(i % 2 ? 'jh' : '');
  assert.ok(s, 'savol topildi');
  assert.equal(s.c, undefined, 'to‘g‘ri javob mijozga yuborilmaydi');
  assert.ok(s.q.length <= 260 && s.o.length >= 2);
  const asl = petSavolOl(s.id);
  assert.equal(asl.q, s.q, 'id bo‘yicha o‘sha savol');
  assert.ok(Number.isInteger(asl.c));
  if (i % 2) assert.equal(s.fan, 'jh', 'fan tanlansa o‘sha fandan');
}
assert.equal(petSavolOl('yoq:x:tn:0'), null);
assert.equal(PET.taymerMs, 25 * 60e3);
assert.equal(PET.ovqatNarx, 5, '18.12 karta 18: ovqat 5 coin');
assert.equal(PET.ovqatKun, 3, 'kuniga 3 martagacha');
console.log('pet.unit: ok');
