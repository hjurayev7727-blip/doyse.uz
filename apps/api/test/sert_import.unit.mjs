// Sertifikat banki importi (scripts/sert-giper-sql.mjs, scripts/sert-aplus-sql.mjs): matn tozalash, qonun moslash,
// kirill→lotin, iqtibos tekshiruvi va chiqqan SQL migratsiya ustida yurib, har savol savolXato dan o'tishi.
// node test/sert_import.unit.mjs
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sql as giperSql, toza } from '../scripts/sert-giper-sql.mjs';
import { build, inText, norm, qonunOf, MAVZU } from '../scripts/sert-aplus-sql.mjs';
import { savolXato } from '../src/sert.mjs';

let n = 0;
const ok = (c, m) => {
  assert.ok(c, m);
  n++;
};

// matn va moslash
ok(toza('Savol? (Konstitutsiya, 11-modda, 2026-yil 1-avgust holatiga ko‘ra)') === 'Savol?', 'manba qavsi olinadi');
ok(toza('Savol (bu qavs qoladi)') === 'Savol (bu qavs qoladi)', 'oddiy qavs qoladi');
ok(qonunOf('Jinoyat-protsessual kodeksi') === 'jpk' && qonunOf('Jinoyat kodeksi') === 'jk', 'JPK JK dan ajraladi');
ok(qonunOf('O‘zbekiston Respublikasining Ma’muriy javobgarlik to‘g‘risidagi kodeksi') === 'mjtk', 'MJtK');
ok(
  qonunOf('10-sinf darsligi (Huquq)') === null && qonunOf('Soliq kodeksi') === null,
  'darslik va 40 ga kirmagan qonun',
);
ok(norm('меҳнат шартномаси ерга') === 'mehnat shartnomasi yerga', 'kirill → lotin');
ok(norm('O‘zbekiston  «Respublikasi»') === "o'zbekiston respublikasi", 'apostrof, tirnoq, bo‘shliq');
const T = norm('Har kim yashash huquqiga ega. Inson hayotiga suiqasd qilish eng og‘ir jinoyatdir.');
ok(inText('har kim yashash huquqiga ega … eng og‘ir jinoyatdir', T), '… bo‘laklari');
ok(inText('Har kim yashash huquqiga ega | Inson hayotiga suiqasd qilish', T), '| bo‘laklari');
ok(!inText('har kim yashash huquqiga ega emas', T) && !inText('', T), 'matnda yo‘q / bo‘sh iqtibos');
ok(Object.keys(MAVZU).length === 40 && /^\d\.\d$/.test(MAVZU.jk), '40 qonun mavzusi');

// soxta GIPER va A+ papkalari → SQL → migratsiya ustida
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sert-imp-'));
fs.mkdirSync(path.join(tmp, 'g/kun-01'), { recursive: true });
const item = (qonun, q) => ({
  n: 1,
  qonun,
  tur: 'y1',
  q,
  o: ['a javob', 'b javob', 'c javob', 'd javob'],
  c: 1,
  e: 'izoh',
  modda: 'Konstitutsiya, 1-modda',
  qiyin: 1,
});
fs.writeFileSync(
  path.join(tmp, 'g/kun-01/01-quiz.json'),
  JSON.stringify({
    kun: 1,
    mavzu: '2.1',
    waves: [
      {
        items: [
          item(
            'konst',
            'Davlat hokimiyati nimaga asoslanadi? (Konstitutsiya, 11-modda, 2026-yil 1-avgust holatiga ko‘ra)',
          ),
          item('darslik8', 'Darslikdagi savol qaysi?'),
        ],
      },
    ],
  }),
);
const g = giperSql(path.join(tmp, 'g'));
ok(g.out.length === 1 && g.skip.darslik8 === 1, 'GIPER: faqat 40 qonun');
fs.mkdirSync(path.join(tmp, 'a/quiz-0101'), { recursive: true });
const ap = (law, quote, kind = 'kazus') => ({
  question: 'Fuqaro A. holatida qaysi xulosa to‘g‘ri? ' + law,
  options: ['birinchi', 'ikkinchi', 'uchinchi', 'to‘rtinchi'],
  correct: 2,
  explanation: 'izoh',
  article: '1-m.',
  law,
  quote,
  kind,
});
fs.writeFileSync(
  path.join(tmp, 'a/quiz-0101/1.json'),
  JSON.stringify([
    ap('O‘zbekiston Respublikasi Konstitutsiyasi', 'har kim yashash huquqiga ega'),
    ap('Jinoyat kodeksi', 'бу матнда йўқ иқтибос'),
    ap('10-sinf darsligi', 'har kim'),
  ]),
);
const laws = path.join(tmp, 'laws.json');
fs.writeFileSync(
  laws,
  JSON.stringify({ konst: { text: 'Har kim yashash huquqiga ega.' }, jk: { text: 'Jinoyat kodeksi matni.' } }),
);
const a = build(path.join(tmp, 'a'), laws);
ok(a.ok.length === 1 && a.rad.darslik === 1 && a.rad.eskirgan.length === 1, 'A+: iqtibos tekshiruvi');

const D = new DatabaseSync(':memory:');
D.exec('PRAGMA foreign_keys = ON');
D.exec(fs.readFileSync(new URL('../migrate_sert.sql', import.meta.url), 'utf8'));
const qonunlar = new Set(
  D.prepare('SELECT id FROM sert_qonun')
    .all()
    .map(r => r.id),
);
D.exec(g.out.join('\n'));
D.exec(g.out.join('\n')); // qayta yurgizish — takror yozmaydi
const { execFileSync } = await import('node:child_process');
D.exec(
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL('../scripts/sert-aplus-sql.mjs', import.meta.url)), path.join(tmp, 'a'), laws],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
  ),
);
const rows = D.prepare('SELECT * FROM sert_savol').all();
ok(rows.length === 2, 'bazada 2 savol (takrorsiz)');
for (const r of rows) {
  const x = { ...r, o: JSON.parse(r.o) };
  ok(
    savolXato(x, qonunlar) === null || savolXato(x, qonunlar) === '',
    'savolXato: ' + savolXato(x, qonunlar) + ' — ' + r.q.slice(0, 40),
  );
}
ok(
  rows.find(r => r.qonun === 'konst' && r.manba === 'giper-kun-01').q === 'Davlat hokimiyati nimaga asoslanadi?',
  'GIPER savoli tozalangan',
);
ok(rows.find(r => r.manba.startsWith('aplus-')).tur === 'y2', 'kazus → y2');
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`sert_import: ${n} ta tekshiruv o‘tdi`);
