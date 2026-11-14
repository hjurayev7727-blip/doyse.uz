// JK moddalari: sarlavha + qisqa parcha (o'zbek lotin) -> src/jk_data.mjs. Hamjamiyat chatida «@doyse_uz_bot JK 97» javobi uchun.
// Ishga tushirish: PATH=~/.local/node/bin:$PATH node i18n/jk/titles.mjs   (manba: i18n/jk/jk_uz.txt, lex.uz 2026-09-29)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { translit } from '../../src/names.mjs';
const DIR = fileURLToPath(new URL('.', import.meta.url)), ROOT = DIR + '../../';
const lines = fs.readFileSync(DIR + 'jk_uz.txt', 'utf8').split('\n');
const HEAD = /^(\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]*)-модда\.\s*(.*)$/, STOP = /^(Глава|РАЗДЕЛ|\d+-боб|[А-ЯЎҚҒҲ ]+ БЎЛИМ)/;
const NOISE = /^(Ҳужжатга таклиф|LexUZ шарҳи|Қўшимча маълумот учун|\[СПиТ|\()/;
const MAX = 260, JK = {};
for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(HEAD); if (!m) continue;
  let x = '';
  for (let j = i + 1; j < lines.length && x.length < MAX; j++) {
    const l = lines[j].trim();
    if (HEAD.test(l) || STOP.test(l)) break;
    if (!l || NOISE.test(l)) continue;
    x += (x ? ' ' : '') + l;
  }
  x = translit(x);
  if (x.length > MAX) x = x.slice(0, MAX).replace(/\s+\S*$/, '') + '…';
  JK[m[1]] = [translit(m[2].trim()), x];          // oxirgi uchragani — asosiy matn (boshida mundarija)
}
fs.writeFileSync(ROOT + 'src/jk_data.mjs', '// Avtomatik yaratilgan: node i18n/jk/titles.mjs (qo‘lda tahrirlamang). Kalit: modda raqami (278⁴), qiymat: [sarlavha, qisqa parcha]\nexport const JK = ' + JSON.stringify(JK) + ';\n');
console.log('JK moddalari:', Object.keys(JK).length);
