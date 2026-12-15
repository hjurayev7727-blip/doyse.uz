// Birinchi ochilish byudjeti (K27): index.html + u bevosita yuklaydigan JS/CSS (gzip) ≤ 300 KB. Oshsa — build xato.
import { readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url)); // papka nomida bo'sh joy bo'lsa ham ishlaydi
const CHEK = 300 * 1024;
const html = readFileSync(join(DIST, 'index.html'), 'utf8');
const fayllar = new Set();
for (const m of html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)) fayllar.add(m[1]);
// modulepreload va bevosita importlar
const kuzat = [...fayllar];
while (kuzat.length) {
  const f = kuzat.pop();
  if (!f.endsWith('.js')) continue;
  const kod = readFileSync(join(DIST, f), 'utf8');
  for (const m of kod.matchAll(/^import\s*(?:[^'"]*from\s*)?["']\.\/([^"']+)["']/gm)) {
    const y = '/assets/' + m[1];
    if (!fayllar.has(y)) fayllar.add(y), kuzat.push(y);
  }
}
let jami = gzipSync(html).length;
const qator = [['index.html', jami]];
for (const f of fayllar) {
  const g = gzipSync(readFileSync(join(DIST, f))).length;
  qator.push([f, g]);
  jami += g;
}
// Shriftlar: faqat latin variable (birinchi ekranda kerak bo'lganlari) — taxminan 2 ta woff2
for (const [f, g] of qator) console.log(String((g / 1024).toFixed(1)).padStart(7), 'KB ', f);
console.log(`Birinchi ochilish (gzip, shriftsiz): ${(jami / 1024).toFixed(1)} KB / ${CHEK / 1024} KB`);
if (jami > CHEK) {
  console.error('Byudjetdan oshdi (K27).');
  process.exit(1);
}
void statSync;
