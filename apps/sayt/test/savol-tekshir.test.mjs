// 16.12: dars boshlanishidan oldingi tekshiruv — jiddiy xato to'sadi, yengili ogohlantiradi, javobsiz turlar xato emas
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { savolXato, bosqichXato, darsTekshir, rasmlar } from '../src/core/savol-tekshir.js';
import ozod from '../src/data/seminar-ozod.js';

const Q = (o = {}) => ({ tur: 'test', q: 'Jinoyat nima?', o: ['Qilmish', 'Jazo', 'Sud'], c: 0, ...o });
const jid = X => X.filter(([d]) => d === 'jiddiy').map(([, m]) => m);

test('to‘g‘ri savolda xato yo‘q', () => {
  assert.deepEqual(savolXato(Q()), []);
  assert.deepEqual(savolXato({ tur: 'tf', q: 'Sud mustaqil', c: 1 }), []);
  assert.deepEqual(savolXato({ q: 'Nechanchi modda?', w: 'SUD' }), []);
});
test('javobsiz turlar xato emas', () => {
  for (const x of [{ tur: 'og', q: 'O‘z so‘zingiz bilan ayting' }, { tur: 'bu', q: 'Adolat nima?' }, { tur: 'so', q: 'Fikringiz?', o: ['Ha', 'Yo‘q'] }]) assert.deepEqual(savolXato(x), [], x.tur);
});
test('jiddiy xatolar', () => {
  assert.deepEqual(jid(savolXato(Q({ q: ' ' }))), ['savol matni yozilmagan']);
  for (const c of [-1, undefined, null, 7]) assert.deepEqual(jid(savolXato(Q({ c }))), ['to‘g‘ri javob belgilanmagan'], String(c));
  assert.deepEqual(jid(savolXato(Q({ o: ['', 'Jazo', 'Sud'], c: 0 }))), ['to‘g‘ri javob belgilanmagan']);
  assert.deepEqual(jid(savolXato(Q({ o: ['Sud', 'sud.'] }))), ['ikki variant bir xil']);
  assert.deepEqual(jid(savolXato(Q({ o: ['Sud'] }))), ['kamida 2 ta variant kerak']);
  assert.deepEqual(jid(savolXato(Q({ q: 'a'.repeat(241) }))), ['savol juda uzun, oxiri kesiladi']);
  assert.deepEqual(jid(savolXato(Q({ o: ['b'.repeat(121), 'Sud'] }))), ['variant juda uzun, oxiri kesiladi']);
  assert.deepEqual(jid(savolXato({ tur: 'yoz', q: 'Kim?', w: '' })), ['to‘g‘ri javob yozilmagan']);
  assert.deepEqual(jid(savolXato({ tur: 'sl', q: 'Necha yosh?', mn: 0, mx: 10, v: 16 })), ['to‘g‘ri son oraliqdan tashqarida']);
  assert.deepEqual(jid(savolXato(Q({ img: 'a.png' }), new Set(['a.png']))), ['rasm yuklanmadi']);
  assert.deepEqual(savolXato(Q({ img: 'a.png' })), []);
});
test('yengil: bo‘sh kartochka, uzun va takroriy savol to‘smaydi', () => {
  assert.deepEqual(savolXato({ tur: 'test', q: '', o: ['', ''], c: 0 }).map(x => x[0]), ['yengil']);
  assert.deepEqual(savolXato(Q({ q: 'a'.repeat(200) })).map(x => x[0]), ['yengil']);
  const R = darsTekshir({ set: 'jh-m1', sg: [{ t: 'zanjir', k: 'quiz', name: 'V', n: 2 }], qs: [Q(), Q({ q: 'Boshqa savol' }), Q({ q: 'jinoyat  NIMA' })] });
  assert.deepEqual(R, [{ daraja: 'yengil', joy: 'savol', i: 2, matn: '3-savol: 1-savol bilan bir xil' }]);
});
test('bosqichlar', () => {
  const b = (s, l = {}, qs = []) => jid(bosqichXato({ name: 'X', ...s }, { set: '', ...l }, qs));
  assert.equal(b({ t: 'zanjir', k: 'quiz', n: 5 }).length, 1, 'mavzusiz va savolsiz o‘yin');
  assert.equal(b({ t: 'zanjir', k: 'quiz', n: 5 }, { set: 'jh-m1' }).length, 0);
  assert.equal(b({ t: 'zanjir', k: 'quiz', n: 1 }, {}, [Q()]).length, 0);
  assert.equal(b({ t: 'zanjir', k: 'match', n: 5 }, {}, [Q()]).length, 1, 'juftlash mavzu bankisiz o‘tmaydi');
  assert.deepEqual(b({ t: 'ovoz', name: 'Ovoz berish', q: '', o: ['Ha', 'Yo‘q'] }), ['savol matni yozilmagan']);
  assert.deepEqual(b({ t: 'ovoz', name: 'Kim haq?', q: '', o: ['Ha', 'Yo‘q'] }), [], 'nomi savol o‘rnida chiqadi');
  assert.deepEqual(b({ t: 'ochiq', q: 'Nega?' }), []);
  assert.deepEqual(b({ t: 'belgi', q: 'Belgilang', txt: 'Bir. Ikki.', ok: [] }), ['to‘g‘ri gaplar belgilanmagan']);
  assert.deepEqual(b({ t: 'jadval', q: 'A', cats: ['1', '2'], it: [{ x: 'a', c: 5 }] }), ['bandning ustun raqami noto‘g‘ri']);
  assert.deepEqual(b({ t: 'kazus' }), ['kazus matni yozilmagan']);
  assert.deepEqual(b({ t: 'kazus', ref: 'k1' }), []);
  assert.deepEqual(b({ t: 'taqdim', sl: [{ k: 't', h: '', txt: '' }] }), ['slaydlar bo‘sh']);
  assert.deepEqual(b({ t: 'taqdim', sl: [{ k: 't', h: 'A' }, { k: 'q', q: '', o: ['a', 'b'], c: 0 }] }), ['2-slayd: savol matni yozilmagan']);
  assert.deepEqual(b({ t: 'yoqlama' }), []);
});
test('tayyor seminar hech narsa bilan to‘silmaydi', () => {
  assert.deepEqual(darsTekshir(ozod).filter(x => x.daraja === 'jiddiy'), []);
});
test('jiddiylari tepada, rasmlar ro‘yxati takrorsiz', () => {
  const l = { set: 'jh-m1', sg: [{ t: 'taqdim', name: 'T', sl: [{ k: 't', img: '1/a.png' }, { k: 't', img: '1/a.png' }] }], qs: [Q({ q: 'a'.repeat(200) }), Q({ c: -1 })] };
  assert.deepEqual(darsTekshir(l).map(x => x.daraja), ['jiddiy', 'yengil']);
  assert.deepEqual(rasmlar(l), ['1/a.png']);
  assert.equal(darsTekshir(l, new Set(['1/a.png'])).filter(x => /rasm yuklanmadi/.test(x.matn)).length, 2);
});
