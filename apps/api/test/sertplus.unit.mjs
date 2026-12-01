// DOY-0041 (src/sertplus.mjs): kun savoli (hammaga bir xil, faqat sertifikat bazasidan), seriya, variant xatolari faqat yakunlangan urinishda.
// node --import ./test/_cfstub.mjs test/sertplus.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { PUBLIC_SERTPLUS as P, seriya, dushanba, NAMUNA, manbaSlug, qism } from '../src/sertplus.mjs';

const D = new DatabaseSync(':memory:');
D.exec(`CREATE TABLE topics (id INTEGER PRIMARY KEY, slug TEXT, title TEXT);
CREATE TABLE questions (id INTEGER PRIMARY KEY, type TEXT, stem TEXT, context TEXT, payload TEXT, answer TEXT, explanation TEXT, source_note TEXT, topic_id INTEGER, status TEXT, pool TEXT);
CREATE TABLE attempts (id TEXT PRIMARY KEY, question_ids TEXT, plan TEXT, finished_at TEXT);
INSERT INTO topics VALUES (1,'hujjat-1','Konstitutsiya'),(2,'modul-9','Boshqa');
INSERT INTO questions VALUES
 (10,'single','S1',NULL,'{"options":["a","b"]}','{"index":1}','iz1','m1',1,'published','practice'),
 (11,'single','S2',NULL,'{"options":["a","b"]}','{"index":0}','iz2','m2',1,'published','practice'),
 (12,'single','Begona',NULL,'{"options":["a","b"]}','{"index":0}','',NULL,2,'published','practice'),
 (13,'single','Arxiv',NULL,'{"options":["a","b"]}','{"index":0}','',NULL,1,'archived','practice');
INSERT INTO attempts VALUES ('11111111-1111-4111-8111-111111111111','[10,11]',NULL,NULL),('22222222-2222-4222-8222-222222222222','[10,11]',NULL,'2026-12-01');`);
const st = q => {
  let a = [];
  const o = {
    bind: (...x) => ((a = x), o),
    first: async () => D.prepare(q).get(...a) ?? null,
    all: async () => ({ results: D.prepare(q).all(...a) }),
  };
  return o;
};
const S = { db: { prepare: st }, get: async () => null, set: async () => {}, env: {} };
let n = 0;
const ok = (c, m) => (assert.ok(c, m), n++);

const k1 = await P['sert.kun'](S, {}),
  k2 = await P['sert.kun'](S, {});
ok(k1.ok && [10, 11].includes(k1.q.id), 'kun savoli faqat sertifikat bazasidan (hujjat/sert, published)');
ok(k1.q.id === k2.q.id, 'bir kunda hammaga bir xil savol');
ok(!('c' in k1) && !JSON.stringify(k1).includes('"index"'), 'javobsiz savolda to‘g‘ri javob berilmaydi');

ok(seriya({ d: '2026-12-01', n: 4 }, '2026-12-02') === 4, 'kecha javob — seriya davom etadi');
ok(seriya({ d: '2026-11-29', n: 4 }, '2026-12-02') === 0, 'kun o‘tkazildi — seriya uziladi');
ok(seriya(null, '2026-12-02') === 0, 'birinchi kun');

ok(
  (await P['sert.apxato'](S, { attempt: '11111111-1111-4111-8111-111111111111' })).err === 'not_finished',
  'tugamagan urinishda javob yo‘q',
);
const x = await P['sert.apxato'](S, { attempt: '22222222-2222-4222-8222-222222222222' });
ok(
  x.ok && x.list.length === 2 && x.list.find(r => r.id === 10).answer.index === 1,
  'yakunlangan urinish — javob va izoh',
);
ok((await P['sert.apxato'](S, { attempt: "x' OR 1" })).err === 'args', 'noto‘g‘ri id');
ok((await P['sert.giper'](S, { n: 99 })).err === 'args', 'GIPER: noto‘g‘ri kun');
ok(
  (await P['sert.giper'](S, { n: 7 })).err === 'auth',
  'GIPER: kirmagan — material yo‘q (Premium tekshiruvidan oldin)',
);
ok(dushanba('2026-12-06') === '2026-11-30' && dushanba('2026-11-30') === '2026-11-30', 'hafta dushanbadan');
ok(NAMUNA.length === 5 && (await P['sert.note'](S, { m: '../x' })).err === 'args', 'Notes: noto‘g‘ri nom rad');
const HTML = `<html><body><section>A</section><section>B</section><section>MAXFIY${'x'.repeat(900)}</section></body></html>`;
const lk = await P['sert.note'](
  { ...S, env: { VID: { get: async () => ({ text: async () => HTML }) } } },
  { m: 'darslik-9-2' },
);
ok(
  lk.locked === 1 && lk.html.includes('B') && !lk.html.includes('MAXFIY'),
  'Notes: kirmaganga faqat boshlanishi, davomi chiqmaydi',
);
ok(qism('bo‘limsiz matn') === '', 'bo‘limsiz material ochilib ketmaydi');
ok((await P['sert.chl'](S, {})).err === 'auth', 'chellenj: kirmaganga yopiq');
const D8 = ['sert-darslik-8-4-5', 'sert-darslik-9-4'];
ok(manbaSlug('«Prokuratura to‘g‘risida»gi qonun, 5-modda') === 'hujjat-23', 'manba: qonun nomi');
ok(
  manbaSlug('O‘zbekiston Respublikasi Konstitutsiyaviy sudi to‘g‘risida, 3-modda') === 'hujjat-36',
  'manba: Konstitutsiyaviy sud ≠ Konstitutsiya',
);
ok(
  manbaSlug('«Davlat va huquq asoslari», 8-sinf darsligi, 5-dars', D8) === 'sert-darslik-8-4-5',
  'manba: darslik darsi',
);
ok(manbaSlug('noma’lum') === null, 'manba: topilmasa null');
console.log('sertplus.unit:', n, 'ta tekshiruv o‘tdi');
