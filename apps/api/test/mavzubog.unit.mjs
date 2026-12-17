// 16.12 (P6): mavzu → darslik bobi va moddalar. node --import ./test/_cfstub.mjs test/mavzubog.unit.mjs
import assert from 'node:assert/strict';
import { DK, DQ } from '../src/darslik_data.mjs';
import { DARSLIK_BOB, PUBLIC_MAVZUBOG, mavzuBog, moddalar } from '../src/mavzubog.mjs';

// jh yozuvi: modda:qism, ustki raqamli moddalar o'z o'rnida
assert.deepEqual(moddalar(['18¹:1', '17:2;18', '18:2', '17', '18¹', '58'], 'JK'), [
  { q: 'JK', m: ['17', '18', '18¹'] },
]);
// qolgan fanlar: bir nechta qonun, qism raqami modda deb olinmaydi, bitta savolda ikki modda
assert.deepEqual(moddalar(['FK 44-m. 4-q.; Konstitutsiya 12-m.', 'MJtK 31-m., 32-m.']), [
  { q: 'FK', m: ['44'] },
  { q: 'Konstitutsiya', m: ['12'] },
  { q: 'MJtK', m: ['31', '32'] },
]);
// darslik mavzusi va nomsiz modda — modda emas; Konstitutsiya bitta nomda
assert.deepEqual(moddalar(['A. Muallif, Darslik, 2021. 1-mavzu. Nom.', '5-m.', '', undefined]), []);
assert.deepEqual(moddalar(['Kitob, 2018. XII bob. | O‘zbekiston Respublikasi Konstitutsiyasi, 31-modda']), [
  { q: 'Konstitutsiya', m: ['31'] },
]);

// haqiqiy bank
const m03 = mavzuBog('jh', 'm03');
assert.equal(m03.moddalar[0].q, 'JK');
for (const x of ['14', '15', '16']) assert.ok(m03.moddalar[0].m.includes(x));
assert.ok(mavzuBog('fh', 'f14').moddalar[0].m.includes('337'));
assert.deepEqual(mavzuBog('dhn', 'd01').moddalar, [], 'bazada modda bo‘lmasa — bo‘sh');
// 17.12: yangi savol bazasida d03 Konstitutsiya moddalariga tayanadi
assert.equal(mavzuBog('dhn', 'd03').moddalar[0].q, 'Konstitutsiya');
// boblar aynan darslik_data.mjs dagidek: ortig'i ham, kami ham yo'q
const B = {};
for (const x of [...DQ, ...DK]) (B['jh-' + x.t] ??= new Set()).add(Number(x.b.slice(1)));
assert.deepEqual(
  DARSLIK_BOB,
  Object.fromEntries(
    Object.entries(B).map(([k, v]) => [
      k,
      [...v]
        .sort((a, b) => a - b)
        .map(n => n + '-bob')
        .join(', '),
    ]),
  ),
);
assert.equal(m03.bob, '3-bob, 4-bob');
assert.equal(mavzuBog('jh', 'm11').bob, '', 'darslikda yo‘q mavzu — qator chiqmaydi');
assert.equal(mavzuBog('fh', 'f01').bob, '');
assert.equal((await PUBLIC_MAVZUBOG['mavzu.bog'](null, { fan: 'jh', t: 'yoq' })).err, 'id');
assert.equal((await PUBLIC_MAVZUBOG['mavzu.bog'](null, { fan: '__proto__', t: 'm01' })).err, 'id');
assert.equal((await PUBLIC_MAVZUBOG['mavzu.bog'](null, { fan: 'jh', t: 'm03' })).ok, 1);
console.log('mavzubog.unit: hammasi o‘tdi');
