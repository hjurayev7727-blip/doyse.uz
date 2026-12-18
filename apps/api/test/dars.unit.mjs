// Ustoz studiyasi — sof mantiq (serversiz): node --import ./test/_cfstub.mjs test/dars.unit.mjs
import {
  cleanSg,
  cleanLes,
  cleanTags,
  mergeRows,
  accOf,
  minOf,
  roomOfCls,
  roomOfGr,
  attCols,
  cleanAtt,
  SG_MAX,
} from '../src/dars.mjs';
let pass = 0;
const fails = [];
const ok = (c, m, x) => (c ? pass++ : fails.push(`${m} :: ${JSON.stringify(x)?.slice(0, 200)}`));

let sg = cleanSg([
  { t: 'zanjir', k: 'bal', name: 'Sharlar', n: 99 },
  { t: 'zanjir', k: 'yoq', n: 0 },
  { t: 'begona', n: 3 },
  { t: 'kazus', name: 'A\u0001B', n: 1, txt: 'x'.repeat(3000) },
  { t: 'metod', ref: 'jig<saw>', n: 500 },
  { t: 'sem', n: 9 },
  null,
]);
ok(sg.length === 5, 'begona tur va null tashlanadi', sg);
ok(sg[0].n === 99 && sg[0].k === 'bal', 'savol soni 200 gacha (18.12)', sg[0]);
ok(sg[1].k === 'quiz' && sg[1].n === 1 && sg[1].name === 'Bosqich', "noma'lum o'yin → quiz, bo'sh nom", sg[1]);
ok(
  sg[2].n === 3 && sg[2].txt.length === 1500 && sg[2].name === 'A B',
  'kazus: daqiqa chegarasi, matn 1500, boshqaruv belgisi',
  sg[2],
);
ok(sg[3].ref === 'jigsaw' && sg[3].n === 60, 'metodika ref tozalanadi', sg[3]);
ok(sg[4].n === 1, 'klassik seminar', sg[4]);
ok(cleanSg(Array.from({ length: 50 }, () => ({ t: 'sorov', n: 3 }))).length === SG_MAX, 'bosqichlar chegarasi');
ok(cleanSg('x').length === 0, 'massiv emas');
ok(
  minOf({ t: 'zanjir', n: 10 }) === 8 &&
    minOf({ t: 'uy', n: 10 }) === 0 &&
    minOf({ t: 'kazus', n: 12 }) === 12 &&
    minOf({ t: 'sem', n: 1 }) === 80,
  'daqiqa hisobi',
);

const l = cleanLes({
  nm: '  Zaruriy mudofaa ',
  c: 'g:104',
  set: 'jh-9',
  tags: ['104', '104', ' 105 ', '<b>', 'Kechki guruh', 1, 2, 3, 4],
  sg: [{ t: 'sorov', n: 3 }],
});
ok(
  l.id.length === 8 && l.nm === 'Zaruriy mudofaa' && l.set === 'jh-9' && l.sg.length === 1 && l.c === undefined,
  "yangi dars: guruhga bog'lanmaydi",
  l,
);
ok(l.tags.join('|') === '104|105|Kechki guruh|1|2|3', 'guruh belgilari: takrorsiz, 6 tagacha, begona belgisiz', l.tags);
const oz = cleanLes({
  qs: [{ q: 'Savol bir', o: ['A', 'B'], c: 1, e: 'Izoh' }, { q: 'Savol ikki', o: ['A'], c: 0 }, 'x'],
}).qs;
ok(oz.length === 1 && oz[0].c === 1 && oz[0].e === 'Izoh', "o'z savollari saqlanadi, yaroqsizi tushadi");
ok(!('qs' in l), "o'z savolisiz darsda qs yo'q");
const l2 = cleanLes({ nm: '', set: '../x', sg: [] }, l);
ok(
  l2.id === l.id && l2.nm === 'Nomsiz dars' && l2.set === '' && l2.tags.length === 0,
  'tahrir: id saqlanadi; yomon mavzu tashlanadi',
  l2,
);
ok(cleanTags('x').length === 0, 'belgilar massiv emas');
sg = cleanSg([
  { t: 'video', yt: 'dQw4w9WgXcQ', n: 7 },
  { t: 'video', yt: 'javascript:1', n: 7 },
  { t: 'nazorat', n: 3 },
  { t: 'notes', n: 1 },
  { t: 'kazus', ref: 'zm', n: 10 },
]);
ok(
  sg[0].yt === 'dQw4w9WgXcQ' && !sg[1].yt && sg[2].n === 10 && sg[3].n === 3 && sg[4].ref === 'zm',
  'yangi bosqichlar: video (faqat YouTube id), nazorat 10 savol, notes, Doyse kazusi',
  sg,
);
const M = mergeRows([
  { tg: 7, n: 'Ali Valiyev', ok: 4, tot: 5 },
  { tg: 7, n: 'Ali', ok: 5, tot: 10 },
  { tg: 0, n: 'Mehmon', ok: 1, tot: 5 },
  { tg: 0, n: 'mehmon', ok: 1, tot: 5 },
  { tg: 9, n: 'Zarina', ok: 10, tot: 10 },
]);
ok(
  M.length === 3 &&
    M[0].n === 'Zarina' &&
    M[0].b === 100 &&
    M[1].tg === 7 &&
    M[1].ok === 9 &&
    M[1].tot === 15 &&
    M[1].b === 60 &&
    M[2].b === 20 &&
    !M[2].tg,
  "xonalar natijasi akkaunt yoki ism bo'yicha birlashadi",
  M,
);
ok(accOf(M) === Math.round((21 / 35) * 100) && accOf([]) === 0, 'guruh aniqligi', accOf(M));

const far = Date.now() + 9e7;
const R1 = roomOfCls(
  { nom: 'Kechki', fan: 'jh', kod: 'abcdef' },
  {
    tasks: [
      { id: 't1', title: 'V1', until: far },
      { id: 't0', title: 'V0', until: 5 },
    ],
    lives: [{ title: 'Jonli', ts: 9 }],
    rows: [
      { tg: 7, name: 'Ali', t: [80, null], l: [60], avg: 70 },
      { tg: 8, name: 'Vali', t: [null, 20], l: [30], avg: 25 },
    ],
  },
);
ok(
  R1.cols[0].id === 't1' && R1.rows[0].tg === 7,
  "vazifa id va talaba tg (o'chirish, sinfdan chiqarish uchun)",
  R1.cols[0],
);
ok(
  R1.cols.length === 3 &&
    R1.cols[0].t === 'v' &&
    R1.cols[0].open === 1 &&
    R1.cols[1].open === 0 &&
    R1.cols[2].t === 'd' &&
    R1.rows[0].c.join() === '80,,60' &&
    !R1.uni,
  'ochiq sinf xonasi',
  R1,
);
const R2 = roomOfGr('104', {
  dates: [
    { d: '2026-11-10', mnom: 'Zaruriy mudofaa' },
    { d: '2026-11-11', mnom: '', lec: 1 },
    { d: '2026-11-12', mnom: 'Vazifa', task: 'gt' },
  ],
  rows: [
    { name: 'Aziza', cells: [{ p: 1, s: 77.6 }, { p: 1 }, { p: 0 }], avg: 77.6 },
    { name: 'Bek', cells: [{ p: 0 }, { p: 0 }, { p: 1, s: 40 }], avg: null },
  ],
});
ok(
  R2.uni === 1 &&
    R2.nom === '104-guruh' &&
    R2.cols.map(c => c.t).join('') === 'dmv' &&
    R2.cols[1].title === 'Maʼruza' &&
    R2.rows[0].c.join() === '78,-1,' &&
    R2.rows[0].avg === 78 &&
    R2.rows[1].avg === null,
  'universitet guruhi xonasi',
  R2,
);
ok(roomOfGr('x', {}).rows.length === 0, "bo'sh jurnal");
// 15.11: telefonsiz dars davomati — jurnalga 'k' ustuni
const R3 = attCols(R2, { '2026-11-15': ['aziza', 'Begona'], '2026-11-14': [] });
ok(
  R3.cols.length === 5 &&
    R3.cols[3].t === 'k' &&
    R3.cols[3].d === '2026-11-14' &&
    R3.rows[0].c.slice(3).join() === ',-1' &&
    R3.rows[1].c.slice(3).join() === ',' &&
    R3.rows[0].avg === 78 &&
    R2.cols.length === 3,
  "davomat ustunlari: sana tartibida, ism registrsiz, o'rtachaga ta'sir qilmaydi",
  R3,
);
ok(attCols(R2, null).cols.length === 3, "davomat yo'q — jurnal o'zgarmaydi");
ok(
  cleanAtt([' Ali ', 'Ali', '', 5, 'x'.repeat(90)]).join('|') === 'Ali|5|' + 'x'.repeat(60) &&
    cleanAtt('x').length === 0,
  'davomat ismlari: takrorsiz, 60 belgigacha',
);

console.log(
  fails.length ? `❌ ${fails.length} ta yiqildi\n` + fails.join('\n') : `✅ dars.unit: ${pass} ta tekshiruv o'tdi`,
);
process.exit(fails.length ? 1 : 0);
