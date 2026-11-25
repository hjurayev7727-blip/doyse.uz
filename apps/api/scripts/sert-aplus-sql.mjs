// Eski A+ quiz banki (apps/aplus/content/quiz-*) → sert_savol (APL-0010 7-qaror, egasi 25.11: «qayta tekshirib import»).
// Tekshiruv API'siz: savoldagi lex.uz iqtibosi (quote) qonunning AMALDAGI matnida (GIPER manba/qonun/giper-qonunlar.json) bo'lishi shart.
// Topilmagani — tahrir o'zgargan yoki iqtibos noaniq: import qilinmaydi (ro'yxati stderr ga). Darslik savollari kirmaydi (faqat 40 qonun).
// Qayta yurgizish xavfsiz: INSERT OR IGNORE, UNIQUE (qonun, q).
//   node scripts/sert-aplus-sql.mjs <aplus/content> <giper-qonunlar.json> > sert-aplus.sql
import fs from 'node:fs';
import path from 'node:path';

// qonun nomi (A+ bankidagi `law`) → sert_qonun.id; tartib muhim (aniqrog'i oldin)
export const MAP = [
  [/jinoyat-protsessual/i, 'jpk'],
  [/jinoyat kodeksi/i, 'jk'],
  [/ma[’'ʼ]muriy sud ishlarini/i, 'msiyk'],
  [/ma[’'ʼ]muriy javobgarlik/i, 'mjtk'],
  [/fuqarolik kodeksi/i, 'fk'],
  [/fuqaroligi/i, 'fuqarolik'],
  [/oila kodeksi/i, 'ok'],
  [/mehnat kodeksi/i, 'mk'],
  [/saylov kodeksi/i, 'saylov'],
  [/konstitutsiyaviy sud/i, 'ksud'],
  [/vazirlar mahkamasi/i, 'vm'],
  [/konstitutsiyasi\b/i, 'konst'],
  [/bayrog/i, 'bayroq'],
  [/gerbi/i, 'gerb'],
  [/madhiya/i, 'madhiya'],
  [/siyosiy partiya/i, 'partiya'],
  [/advokatura/i, 'advokat'],
  [/iste[’'ʼ]molchi/i, 'istemol'],
  [/milliy markaz/i, 'milliymarkaz'],
  [/mualliflik/i, 'muallif'],
  [/normativ-huquqiy/i, 'nhh'],
  [/notariat/i, 'notariat'],
  [/ombudsman|inson huquqlari bo[‘'ʻ]yicha vakil/i, 'ombudsman'],
  [/prokuratura/i, 'prokuratura'],
  [/referendum/i, 'referendum'],
  [/sudyalar oliy kengashi/i, 'sok'],
  [/sudlar to[‘'ʻ]g[‘'ʻ]risida/i, 'sudlar'],
  [/adliya vazirligi/i, 'adliya'],
  [/xalqaro shartnoma/i, 'xalqaro'],
  [/tabiatni muhofaza/i, 'tabiat'],
  [/murojaat/i, 'murojaat'],
  [/jamoat birlashma/i, 'jamoat'],
  [/mahalliy davlat hokimiyati/i, 'mahalliy'],
  [/davlat xavfsizlik xizmati/i, 'dxx'],
  [/mudofaa/i, 'mudofaa'],
  [/chet el fuqaro/i, 'chetel'],
  [/senat/i, 'senat'],
  [/qonunchilik palata/i, 'qp'],
  [/aholi bandligi/i, 'bandlik'],
  [/zarar yetkazuvchi axborot/i, 'bolaaxborot'],
];
export const qonunOf = law => (/darslig|sinf/i.test(law) ? null : (MAP.find(([r]) => r.test(law)) || [])[1] || null);
// iqtiboslarning bir qismi kirillda (lex.uz kirill nashri), amaldagi matn lotinda — o'zbek kirill → lotin
const CY = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  ғ: "g'",
  д: 'd',
  ё: 'yo',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  қ: 'q',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ў: "o'",
  ф: 'f',
  х: 'x',
  ҳ: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  ъ: "'",
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
};
const lat = t =>
  t
    .replace(/(^|[^а-яёғқўҳ])е/g, '$1ye')
    .replace(/([аоуиэўеёюя])е/g, '$1ye')
    .replace(/[а-яёғқўҳ]/g, c => CY[c] ?? (c === 'е' ? 'e' : c));
// solishtirish uchun: kichik harf, kirill → lotin, apostrof va tirnoq turlari bitta, bo'shliqlar bitta
export const norm = t =>
  lat(String(t).toLowerCase())
    .replace(/[ʻʼ‘’`'´]/g, "'")
    .replace(/[«»“”„"]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
// iqtibos «…» yoki « | » bilan bo'lingan bo'lishi mumkin — har bo'lagi (≥ 15 belgi) matnda bo'lishi shart
export function inText(quote, text) {
  const parts = norm(quote)
    .split(/\s*(?:…|\.\.\.|\s\|\s)\s*/)
    .map(p => p.replace(/^[\s.,;:—-]+|[\s.,;:—-]+$/g, ''))
    .filter(p => p.length >= 15);
  return parts.length > 0 && parts.every(p => text.includes(p));
}

export { MAVZU };
export function build(content, lawsFile) {
  const laws = JSON.parse(fs.readFileSync(lawsFile, 'utf8'));
  const T = {};
  for (const [k, v] of Object.entries(laws)) T[k] = norm(v.text || '');
  T.fk = (T.fk || '') + ' ' + (T.fk2 || ''); // FK ikki qismi bitta qonun
  const seen = new Set(),
    ok = [],
    rad = { darslik: 0, qonunsiz: [], eskirgan: [] };
  for (const d of fs
    .readdirSync(content)
    .filter(x => /^quiz-/.test(x))
    .sort())
    for (const f of fs
      .readdirSync(path.join(content, d))
      .filter(x => x.endsWith('.json'))
      .sort()) {
      let j;
      try {
        j = JSON.parse(fs.readFileSync(path.join(content, d, f), 'utf8'));
      } catch {
        continue;
      }
      for (const x of Array.isArray(j) ? j : j.items || j.questions || []) {
        if (!x || !x.law || !Array.isArray(x.options) || !Number.isInteger(x.correct) || seen.has(x.question)) continue;
        seen.add(x.question);
        if (/darslig|sinf/i.test(x.law)) {
          rad.darslik++;
          continue;
        }
        const q = qonunOf(x.law);
        if (!q || !T[q]) {
          rad.qonunsiz.push(x.law);
          continue;
        }
        if (!x.quote || !inText(x.quote, T[q])) {
          rad.eskirgan.push(`${q}: ${String(x.question).slice(0, 60)}`);
          continue;
        }
        ok.push({ q, x, src: `aplus-${d}/${f}` });
      }
    }
  return { ok, rad };
}

// har qonunning asosiy mavzu kodi (sert_qonun.mavzu ning birinchisi, masalan «2.1») — savolXato «d.d» talab qiladi
const MAVZU = Object.fromEntries(
  [
    ...fs
      .readFileSync(path.join(import.meta.dirname, '../migrate_sert.sql'), 'utf8')
      .matchAll(/^\s*\('([a-z0-9_]+)', \d+, '(?:[^']|'')*', \d, '(\d\.\d)/gm),
  ].map(m => [m[1], m[2]]),
);
const s = v =>
  v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
if (process.argv[1] === import.meta.filename) {
  const [content, lawsFile] = process.argv.slice(2);
  if (!content || !lawsFile) {
    console.error('foydalanish: node scripts/sert-aplus-sql.mjs <aplus/content> <giper-qonunlar.json>');
    process.exit(2);
  }
  const { ok, rad } = build(content, lawsFile),
    now = Date.now();
  for (const { q, x, src } of ok)
    console.log(
      `INSERT OR IGNORE INTO sert_savol (qonun, mavzu, tur, q, o, c, e, modda, qiyin, manba, ts) VALUES (${[
        q,
        MAVZU[q],
        x.kind === 'kazus' ? 'y2' : 'y1',
        x.question,
        JSON.stringify(x.options),
        x.correct,
        x.explanation || '',
        x.article || '',
        3,
        src,
        now,
      ]
        .map(s)
        .join(', ')});`,
    );
  const by = {};
  for (const { q } of ok) by[q] = (by[q] || 0) + 1;
  console.error(
    `o'tdi: ${ok.length}; darslik: ${rad.darslik}; qonuni 40 ga kirmaydi: ${rad.qonunsiz.length} ${JSON.stringify([...new Set(rad.qonunsiz)].slice(0, 8))}; iqtibos amaldagi matnda yo'q: ${rad.eskirgan.length}`,
  );
  console.error("qonun bo'yicha: " + JSON.stringify(by));
}
