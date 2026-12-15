// 15.12: savollarda son raqam bilan yoziladi (src/raqam.mjs). Yangi bankka so'zli son tushsa — shu test yiqiladi: node scripts/raqamla.mjs --yoz
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { raqamla } from '../src/raqam.mjs';
import { fayllar, tekshir } from '../scripts/raqamla.mjs';

const J = {
  'uch yil': '3 yil',
  'O‘n besh kun': '15 kun',
  'уч йил': '3 йил',
  'bir yildan uch yilgacha': '1 yildan 3 yilgacha',
  'uch-besh yil': '3-5 yil',
  'ikki yoki uch oy': '2 yoki 3 oy',
  'yigirma to‘rt soat': '24 soat',
  'BHMning olti yuz baravari': 'BHMning 600 baravari',
  'uchdan ikki qismi': '2/3 qismi',
  'besh million so‘m': '5 million so‘m',
  'beshta davlat': '5 ta davlat',
  'o‘n besh yoshli D.': '15 yoshli D.',
  'ўн беш ёшли': '15 ёшли',
  'uch shaxs': '3 shaxs',
  'bir marta': '1 marta',
  'ikki martalik': '2 martalik',
};
for (const [a, b] of Object.entries(J)) assert.equal(raqamla(a), b);
// tegilmaydiganlar
for (const t of [
  'bir xil',
  'bir javobli',
  'birinchi yil',
  'bir necha kun',
  'bir necha ming so‘m',
  'har bir yil',
  'hech bir oyda',
  'bir kishi',
  'bir qismi',
  'bir kuni',
  'bitta',
  '500 ming so‘m',
  'ikki taraf',
  '«uch yil»',
  'besh olti kun',
  'bir martalik to‘lov',
  'bir kunda',
  'ikki shaxs',
  'ikki kishini',
  'бир марталик',
  'икки шахснинг',
])
  assert.equal(raqamla(t), t);
assert.equal(raqamla(null), null);

const L = fayllar().flatMap(f => tekshir(readFileSync(f, 'utf8')).map(x => f.split('/').pop() + ': ' + x.eski));
assert.deepEqual(L.slice(0, 5), [], L.length + ' ta savolda so‘zli son bor — node scripts/raqamla.mjs --yoz');
console.log('raqam.unit: hammasi o‘tdi');
