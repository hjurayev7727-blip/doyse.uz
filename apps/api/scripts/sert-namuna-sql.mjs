// test/sert_namuna.json → SQL (faqat lokal sinov bazasi uchun; prodda admin «sert.import» ishlatiladi).
import { readFileSync } from 'node:fs';
const N = JSON.parse(readFileSync(new URL('../test/sert_namuna.json', import.meta.url), 'utf8'));
const s = v => (v == null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const out = [];
for (const x of N.savollar)
  out.push(
    `INSERT OR IGNORE INTO sert_savol (qonun, mavzu, tur, q, o, c, javob, e, modda, ts) VALUES (${[
      x.qonun,
      x.mavzu,
      x.tur,
      x.q,
      x.o ? JSON.stringify(x.o) : null,
      x.o ? x.c : null,
      x.javob ? JSON.stringify(x.javob) : null,
      x.e || '',
      x.modda || '',
      Date.now(),
    ]
      .map(s)
      .join(', ')});`,
  );
for (const x of N.juft)
  out.push(`INSERT OR IGNORE INTO sert_juft (qonun, a, b) VALUES (${[x.qonun, x.a, x.b].map(s).join(', ')});`);
for (const x of N.tasnif)
  out.push(
    `INSERT OR IGNORE INTO sert_tasnif (qonun, title, cats, items) VALUES (${[x.qonun, x.title, JSON.stringify(x.cats), JSON.stringify(x.items)].map(s).join(', ')});`,
  );
for (const x of N.soz)
  out.push(`INSERT OR IGNORE INTO sert_soz (qonun, w, h) VALUES (${[x.qonun, x.w, x.h].map(s).join(', ')});`);
console.log(out.join('\n'));
