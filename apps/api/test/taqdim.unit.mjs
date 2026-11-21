// Taqdimot va javob turlari — sof mantiq (serversiz): node --import ./test/_cfstub.mjs test/taqdim.unit.mjs
import { cleanAns, agg, fileKind } from '../src/taqdim.mjs';
import { cleanSg } from '../src/dars.mjs';
import { stageView } from '../src/dosye.mjs';
let pass = 0;
const fails = [];
const ok = (c, m, x) => (c ? pass++ : fails.push(`${m} :: ${JSON.stringify(x)?.slice(0, 200)}`));

const [T, O, V, B, H, J] = cleanSg([
  {
    t: 'taqdim',
    n: 10,
    sl: [
      { k: 't', h: 'Kirish', txt: 'Matn' },
      { k: 'q', q: 'Necha yosh?', o: ['14', '16'], c: 1 },
      { k: 'p', f: '9188/abcdefghijkl.pdf' },
      { k: 'p', f: '../../x.pdf' },
      { k: 't', img: '9188/abcdefghijkl.pdf' },
    ],
  },
  { t: 'ochiq', q: 'Fikringiz?' },
  { t: 'ovoz', q: 'Kim haq?', o: ['Ayblov', 'Himoya', ''] },
  { t: 'bulut', q: 'Bir soʻz' },
  { t: 'belgi', q: 'Asosni toping', txt: 'Birinchi gap. Ikkinchi gap! Uchinchi?', ok: [1, 7] },
  {
    t: 'jadval',
    cats: ['Qasd', 'Ehtiyotsizlik'],
    it: [
      { x: 'A', c: 1 },
      { x: 'B', c: 0 },
    ],
  },
]);
ok(T.sl.length === 3 && T.sl[1].c === 1 && T.sl[2].k === 'p', 'taqdimot: yomon PDF yoli va PDF-rasm tashlanadi', T.sl);
ok(
  V.o.join() === 'Ayblov,Himoya' && H.ok.join() === '1' && J.it.length === 2,
  "so'rovnoma, belgilash, jadval tozalanadi",
  [V, H, J],
);

const sv = stageView({ sg: [T, H, J] }, 0),
  sh = stageView({ sg: [T, H, J] }, 1),
  sj = stageView({ sg: [T, H, J] }, 2);
ok(
  sv.sl[1].c === undefined &&
    sv.sl[1].o.length === 2 &&
    sh.ok === undefined &&
    sh.txt &&
    sj.it.join() === 'A,B' &&
    sj.cats.length === 2,
  "talabaga javob kaliti ko'rinmaydi",
  [sv.sl[1], sh, sj],
);

ok(
  cleanAns(T, 1, 1) === 1 && cleanAns(T, 0, 0) === null && cleanAns(T, 1, 5) === null,
  'taqdimot: faqat savol slaydiga, variant ichida',
);
ok(
  cleanAns(O, 0, '  Qasd bor  ') === 'Qasd bor' &&
    cleanAns(O, 0, 'x') === null &&
    cleanAns(O, 0, 'y'.repeat(900)).length === 300,
  'ochiq javob: 2–300 belgi',
);
ok(cleanAns(V, 0, 1) === 1 && cleanAns(V, 0, 2) === null && cleanAns(V, 0, '1') === null, "so'rovnoma: butun son");
ok(
  cleanAns(B, 0, ['Qasd', 'qasd', '<b>', 'a', 'b']).join() === 'qasd,b,a',
  "so'z buluti: kichik harf, takrorsiz, 3 tagacha",
  cleanAns(B, 0, ['Qasd', 'qasd', '<b>', 'a', 'b']),
);
ok(cleanAns(H, 0, [1, 1, 2, 9]).join() === '1,2' && cleanAns(H, 0, []) === null, 'belgilash: gap indekslari');
ok(
  cleanAns(J, 0, [1, 0]).join() === '1,0' && cleanAns(J, 0, [1]) === null && cleanAns(J, 0, [1, 3]) === null,
  'jadval: har bandga toifa',
);

const A = { a: { p1: 1, p2: 0, p3: 1 }, n: { p1: 'Ali' } };
ok(agg(V, 0, A).c.join() === '1,2' && agg(V, 0, A).N === 3, "so'rovnoma yig'masi", agg(V, 0, A));
ok(agg(T, 1, A).c.join() === '1,2', "taqdimot savoli yig'masi");
const o = agg(O, 0, { a: { p1: 'Bir', p2: 'Ikki' }, n: { p1: 'Ali' } }, ['p2']);
ok(o.L[0].n === 'Ali' && o.L[1].n === 'Talaba' && o.L[1].st === 1, 'ochiq: kartochka, muhr', o);
ok(agg(B, 0, { a: { p1: ['qasd', 'jazo'], p2: ['qasd'] } }).w[0].join() === 'qasd,2', "so'z buluti chastotasi");
ok(agg(H, 0, { a: { p1: [0, 2], p2: [2] } }).c.join() === '1,0,2', 'belgilash issiqligi');
ok(
  agg(J, 0, { a: { p1: [1, 0], p2: [1, 1] } })
    .c.map(x => x.join(''))
    .join() === '02,11',
  'jadval kataklari',
);
ok(agg(O, 0, null).N === 0, "javob yo'q");

const u = a => new Uint8Array([...a, ...Array(12).fill(0)]);
ok(
  fileKind(u([0x25, 0x50, 0x44, 0x46, 0x2d])) === 'pdf' &&
    fileKind(u([0x89, 0x50, 0x4e, 0x47])) === 'png' &&
    fileKind(u([0xff, 0xd8, 0xff])) === 'jpg' &&
    fileKind(u([0x3c, 0x73, 0x76, 0x67])) === '',
  "fayl turi imzo bo'yicha (SVG/HTML rad)",
);

console.log(
  fails.length ? `❌ ${fails.length} ta yiqildi\n` + fails.join('\n') : `✅ taqdim.unit: ${pass} ta tekshiruv o'tdi`,
);
if (fails.length) process.exit(1);
