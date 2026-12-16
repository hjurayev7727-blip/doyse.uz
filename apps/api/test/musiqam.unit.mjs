// 16.12: Studiya konstruktori va «Musiqam» — YouTube havola, o'z ro'yxati (har kim faqat o'ziniki), darsga umumiy sozlama (o),
// reyting chastotasi 2/5 va YouTube kuyi xona sozlamasida. node --import ./test/_cfstub.mjs test/musiqam.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { session } from '../src/sayt.mjs';
import { ytId, PUBLIC_MUSIQA, OZ_MAX } from '../src/musiqa.mjs';
import { cleanLes } from '../src/dars.mjs';
import { sozlama } from '../src/jonli-sozlama.mjs';

let n = 0;
const t = (nom, f) => {
  try {
    f();
    n++;
  } catch (e) {
    console.error('YIQILDI:', nom);
    throw e;
  }
};

// ytId — havola turlari
const ID = 'dQw4w9WgXcQ';
t('youtu.be', () => assert.equal(ytId('https://youtu.be/' + ID + '?si=abc'), ID));
t('watch?v=', () => assert.equal(ytId('https://www.youtube.com/watch?v=' + ID + '&t=10'), ID));
t('watch boshqa param bilan', () => assert.equal(ytId('youtube.com/watch?feature=share&v=' + ID), ID));
t('mobil', () => assert.equal(ytId('https://m.youtube.com/watch?v=' + ID), ID));
t('shorts', () => assert.equal(ytId('https://youtube.com/shorts/' + ID), ID));
t('music', () => assert.equal(ytId('https://music.youtube.com/watch?v=' + ID), ID));
t('yalang id', () => assert.equal(ytId('  ' + ID + ' '), ID));
for (const yomon of [
  '',
  null,
  'salom',
  'https://vimeo.com/123456789',
  'https://youtube.com/watch?v=qisqa',
  'https://evil.com/youtu.be/' + ID,
  'javascript:alert(1)',
  ID + 'x',
])
  t('yaroqsiz: ' + yomon, () => assert.equal(ytId(yomon), ''));

// web.musiqa.oz — kv va rl uchun xotiradagi sqlite
const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
D.exec(
  'CREATE TABLE IF NOT EXISTS tg_user (tg INTEGER PRIMARY KEY, r TEXT, lang TEXT, phone TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER DEFAULT 0, pk TEXT, gr TEXT, name TEXT)',
);
const prepare = q => {
  const st = D.prepare(q);
  let a = [];
  const o = {
    bind: (...x) => ((a = x), o),
    run: async () => ({ meta: { changes: Number(st.run(...a).changes) } }),
    first: async () => st.get(...a) ?? null,
    all: async () => ({ results: st.all(...a), meta: {} }),
  };
  return o;
};
const db = { prepare, batch: async L => Promise.all(L.map(s => s.all())) };
const ochirildi = [];
const env = { VID: { delete: async k => ochirildi.push(k) } };
const mkS = () => new Store(db, env);
const A = (await session(mkS(), 601, 'Aziza')).token;
const B = (await session(mkS(), 602, 'Bobur')).token;
const oz = b => PUBLIC_MUSIQA['web.musiqa.oz'](mkS(), b);

assert.equal((await oz({ token: 'yolgon' })).err, 'auth');
assert.deepEqual(await oz({ token: A }), { ok: 1, l: [] });
assert.equal((await oz({ token: A, yt: 'salom' })).err, 'link');
let r = await oz({ token: A, yt: 'https://youtu.be/' + ID, n: '  Kuy <b>1</b> ' });
t('YouTube qo‘shildi, nom tozalandi', () => assert.deepEqual(r, { ok: 1, l: [{ y: ID, n: 'Kuy b1/b' }] }));
r = await oz({ token: A, yt: ID });
t('takror qo‘shilmaydi', () => assert.equal(r.l.length, 1));
r = await oz({ token: A, yt: 'https://www.youtube.com/watch?v=abcdefghijk' });
t('nomsiz — standart nom', () => assert.equal(r.l[1].n, 'YouTube qo‘shiq'));
assert.deepEqual((await oz({ token: B })).l, [], 'B boshqa ustoz qo‘shiqlarini ko‘rmaydi');
assert.equal((await oz({ token: B, del: ID })).err, 'nf', 'B A ning qo‘shig‘ini o‘chira olmaydi');
assert.equal((await oz({ token: A })).l.length, 2, 'A ro‘yxati o‘zgarmadi');
// mp3 yozuvi (musUp yozganidek) — o'chirilganda R2 dan ham ketadi
const SA = mkS();
await SA.set('mus_u_601', [...(await SA.get('mus_u_601')), { k: 'abcdefghijkm.mp3', n: 'Mp3', t: 1 }]);
r = await oz({ token: A });
t('mp3 ro‘yxatda', () => assert.deepEqual(r.l[2], { k: 'abcdefghijkm.mp3', n: 'Mp3' }));
r = await oz({ token: A, del: 'abcdefghijkm.mp3' });
t('mp3 o‘chdi + R2', () => (assert.equal(r.l.length, 2), assert.deepEqual(ochirildi, ['mus/abcdefghijkm.mp3'])));
r = await oz({ token: A, del: ID });
t('YouTube o‘chdi', () => assert.deepEqual(r.l, [{ y: 'abcdefghijk', n: 'YouTube qo‘shiq' }]));
assert.equal((await oz({ token: A, del: ID })).err, 'nf', 'yo‘q narsani o‘chirish');
// chegara: OZ_MAX tadan oshsa eskisi tushadi
for (let i = 0; i < OZ_MAX + 2; i++) await oz({ token: B, yt: ('b' + String(i).padStart(2, '0')).padEnd(11, 'x') });
r = await oz({ token: B });
t('OZ_MAX chegarasi', () => (assert.equal(r.l.length, OZ_MAX), assert.equal(r.l[0].y, 'b02'.padEnd(11, 'x'))));

// cleanLes — darsga umumiy sozlama o
const asos = { nm: 'Dars', set: 'jinoyat-1', sg: [{ t: 'zanjir', k: 'quiz', n: 5 }] };
t('to‘g‘ri o saqlanadi', () =>
  assert.deepEqual(cleanLes({ ...asos, o: { tm: 30, lb: 5, mus: 'y-' + ID } }).o, { tm: 30, lb: 5, mus: 'y-' + ID }),
);
t('lb 2, mp3 kuyi', () =>
  assert.deepEqual(cleanLes({ ...asos, o: { tm: '45', lb: '2', mus: 'u-abcdefghijkm' } }).o, {
    tm: 45,
    lb: 2,
    mus: 'u-abcdefghijkm',
  }),
);
t('musiqasiz va oxirida', () => assert.deepEqual(cleanLes({ ...asos, o: { lb: 0, mus: '' } }).o, { lb: 0, mus: '' }));
t('o‘rnatilgan kuy', () => assert.equal(cleanLes({ ...asos, o: { mus: 'kutish' } }).o.mus, 'kutish'));
t('yomon qiymatlar tashlanadi', () =>
  assert.equal(cleanLes({ ...asos, o: { tm: 7, lb: 4, mus: '<script>', x: 1 } }).o, undefined),
);
t('aralash: faqat yaroqlisi', () =>
  assert.deepEqual(cleanLes({ ...asos, o: { tm: 999, lb: 3, mus: 'y-qisqa' } }).o, { lb: 3 }),
);
t(
  'o yo‘q yoki massiv emas',
  () => (assert.equal(cleanLes(asos).o, undefined), assert.equal(cleanLes({ ...asos, o: 'x' }).o, undefined)),
);

// jonli-sozlama — reyting chastotasi va YouTube kuyi
t('lb 2', () => assert.equal(sozlama({ lb: 2 }).lb, 2));
t('lb 5 (satr)', () => assert.equal(sozlama({ lb: '5' }).lb, 5));
t('lb 0', () => assert.equal(sozlama({ lb: 0 }).lb, 0));
t('lb 4 → standart 1', () => assert.equal(sozlama({ lb: 4 }).lb, 1));
t('mus y-…', () => assert.equal(sozlama({ mus: 'y-' + ID }).mus, 'y-' + ID));
t('mus y- yaroqsiz → standart', () => assert.equal(sozlama({ mus: 'y-<b>' }).mus, 'kutish'));
t('mus u-…', () => assert.equal(sozlama({ mus: 'u-abcdefghijkm' }).mus, 'u-abcdefghijkm'));
t('musiqasiz', () => assert.equal(sozlama({ mus: '' }).mus, ''));

console.log(`musiqam.unit: ${n}/${n} OK`);
