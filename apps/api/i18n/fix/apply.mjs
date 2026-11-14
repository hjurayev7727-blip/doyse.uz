// JK tekshiruvi tuzatishlarini qo'llash: node i18n/fix/apply.mjs [--dry]
//   i18n/fix/mXX.json ("fixed" bandlari) -> src/data.mjs (o'zbekcha manba + javob kaliti), i18n/src/mXX.json, i18n/out/mXX.{ru,en}.json
// Keyin: node i18n/check.mjs && node i18n/build.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const DIR = fileURLToPath(new URL('..', import.meta.url)), ROOT = DIR + '../';
const dry = process.argv.includes('--dry');
const D = await import(ROOT + 'src/data.mjs');
const banks = { BANK1: structuredClone(D.BANK1), BANK2: structuredClone(D.BANK2), BANK3: structuredClone(D.BANK3) };
const EV = structuredClone(D.CASE_EV);
const qOf = id => banks.BANK1.Q[id] || banks.BANK2.Q[id] || banks.BANK3.Q[id];
const QF = ['t', 'o', 'c', 'iz', 'u', 'ttl'], TF = ['t', 'o', 'iz', 'u', 'ttl'], EF = ['tur', 'sarlavha', 'matn'];
const log = [], files = {};
const jf = p => (files[p] = files[p] || JSON.parse(fs.readFileSync(p, 'utf8')));

for (const f of fs.readdirSync(DIR + 'fix').filter(f => /^m\d\d\.json$/.test(f)).sort()) {
  const fx = JSON.parse(fs.readFileSync(DIR + 'fix/' + f, 'utf8')), m = f.slice(0, 3);
  const src = jf(DIR + 'src/' + m + '.json'), out = { ru: jf(DIR + 'out/' + m + '.ru.json'), en: jf(DIR + 'out/' + m + '.en.json') };
  for (const it of fx.items || []) {
    if (it.verdict !== 'fixed') continue;
    const q = qOf(it.id); if (!q) { log.push('✗ ' + it.id + ': savol topilmadi'); continue; }
    for (const k of QF) if (it.uz?.[k] !== undefined) q[k] = it.uz[k];
    const s = src.q[it.id];
    for (const k of TF) if (it.uz?.[k] !== undefined) s[k] = it.uz[k];
    if (q.typ === 'err') s.c = q.c;
    for (const L of ['ru', 'en']) for (const k of TF) if (it[L]?.[k] !== undefined) out[L].q[it.id][k] = it[L][k];
    log.push('✓ ' + it.id + ' [' + Object.keys(it.uz || {}).join(',') + ']');
  }
  for (const it of fx.ev || []) {
    if (it.verdict !== 'fixed') continue;
    if (!EV[it.id]) { log.push('✗ ' + it.id + ': dalil topilmadi'); continue; }
    for (const k of EF) if (it.uz?.[k] !== undefined) { EV[it.id][k] = it.uz[k]; src.ev[it.id][k] = it.uz[k]; }
    for (const L of ['ru', 'en']) for (const k of EF) if (it[L]?.[k] !== undefined) out[L].ev[it.id][k] = it[L][k];
    log.push('✓ ' + it.id + ' (dalil) [' + Object.keys(it.uz || {}).join(',') + ']');
  }
}
console.log(log.join('\n') || 'tuzatish yo‘q');
if (dry) process.exit(0);
// data.mjs: izohlar saqlanadi, faqat eksport qatorlari qayta yoziladi
const lines = fs.readFileSync(ROOT + 'src/data.mjs', 'utf8').split('\n').map(l => {
  const m = l.match(/^export const (BANK[123]|CASE_EV)=/); if (!m) return l;
  return 'export const ' + m[1] + '=' + JSON.stringify(m[1] === 'CASE_EV' ? EV : banks[m[1]]) + ';';
});
fs.writeFileSync(ROOT + 'src/data.mjs', lines.join('\n'));
for (const [p, v] of Object.entries(files)) fs.writeFileSync(p, JSON.stringify(v, null, 1));
console.log('yozildi: src/data.mjs + ' + Object.keys(files).length + ' ta tarjima fayli');
