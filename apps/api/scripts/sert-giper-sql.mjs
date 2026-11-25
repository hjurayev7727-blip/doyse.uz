// GIPER kunlik quiz savollari → sert_savol (Milliy sertifikat banki, DOY-0025 / APL-0010, egasi 25.11).
// Faqat rasmiy 40 qonun (migrate_sert.sql dagi sert_qonun) bo'yicha savollar; darslik/nazariya savollari kirmaydi (egasi 25.11).
// Manba savol ichida emas (qoida): oxiridagi «(… modda, … holatiga ko'ra)» qavsi olib tashlanadi — modda alohida maydonda.
// Qayta yurgizish xavfsiz: INSERT OR IGNORE, UNIQUE (qonun, q).
//   node scripts/sert-giper-sql.mjs "<GIPER-2511 papkasi>" > sert-giper.sql
//   wrangler d1 execute doyse --remote -y --file sert-giper.sql
import fs from 'node:fs';
import path from 'node:path';
import { MAVZU } from './sert-aplus-sql.mjs';

const HERE = import.meta.dirname;
const s = v =>
  v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const QONUN = new Set(
  [...fs.readFileSync(path.join(HERE, '../migrate_sert.sql'), 'utf8').matchAll(/^\s*\('([a-z0-9_]+)', \d+,/gm)].map(
    m => m[1],
  ),
);
export const toza = q =>
  String(q)
    .replace(/\s*\([^()]*holatiga ko[‘'’`ʻ]ra\)\s*$/u, '')
    .trim();

export function sql(dir) {
  const out = [],
    skip = {};
  const kunlar = fs
    .readdirSync(dir)
    .filter(d => /^kun-\d+$/.test(d))
    .sort();
  for (const k of kunlar) {
    const f = fs.readdirSync(path.join(dir, k)).find(x => /-quiz\.json$/.test(x));
    if (!f) continue;
    const d = JSON.parse(fs.readFileSync(path.join(dir, k, f), 'utf8'));
    for (const x of d.waves.flatMap(w => w.items)) {
      if (!QONUN.has(x.qonun)) {
        skip[x.qonun] = (skip[x.qonun] || 0) + 1;
        continue;
      }
      if (x.tur !== 'y1' || !Array.isArray(x.o) || !Number.isInteger(x.c) || x.c < 0 || x.c >= x.o.length)
        throw new Error(`${k} #${x.n}: y1 savol noto'g'ri`);
      const qiyin = [1, 2, 3].includes(x.qiyin) ? x.qiyin : 2;
      // kun mavzusi «1.1, 1.2 — …» ko'rinishida bo'lishi mumkin — birinchi «d.d» kodi, bo'lmasa qonunning asosiy mavzusi
      out.push(
        `INSERT OR IGNORE INTO sert_savol (qonun, mavzu, tur, q, o, c, e, modda, qiyin, manba, ts) VALUES (${[
          x.qonun,
          (String(d.mavzu || '').match(/\d\.\d/) || [])[0] || MAVZU[x.qonun],
          'y1',
          toza(x.q),
          JSON.stringify(x.o),
          x.c,
          x.e || '',
          x.modda || '',
          qiyin,
          `giper-${k}`,
          Date.now(),
        ]
          .map(s)
          .join(', ')});`,
      );
    }
  }
  return { out, skip };
}

if (process.argv[1] === import.meta.filename) {
  const dir = process.argv[2];
  if (!dir || !fs.existsSync(dir)) {
    console.error('foydalanish: node scripts/sert-giper-sql.mjs <GIPER-2511 papkasi>');
    process.exit(2);
  }
  const { out, skip } = sql(dir);
  process.stdout.write(out.join('\n') + '\n');
  console.error(`sert_savol: ${out.length} ta; 40 qonunga kirmagani o'tkazildi: ${JSON.stringify(skip)}`);
}
