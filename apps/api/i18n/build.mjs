// Tarjimalarni yig'ish: node i18n/build.mjs
//   i18n/out/mXX.{ru,en}.json -> src/data_tr.mjs (server: savollar, dalillar, missiya nomlari)
//   i18n/out/ui.json + mXX case -> site/i18n.js (talaba ilovasi: interfeys matnlari lug'ati)
// Tekshiruvdan (check.mjs) o'tmagan fayllar ham qo'shiladi, lekin ogohlantiriladi. Tarjimasi yo'q joyda o'zbekcha ko'rinadi.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const DIR = fileURLToPath(new URL('.', import.meta.url)), ROOT = DIR + '../';
const LANGS = ['ru', 'en'];
const TR = { ru: { q: {}, ev: {}, mnom: {} }, en: { q: {}, ev: {}, mnom: {} } };
const dict = {};                 // uz -> {ru, en}
const stat = { ru: 0, en: 0 };

for (let i = 1; i <= 15; i++) {
  const m = 'm' + String(i).padStart(2, '0');
  const src = JSON.parse(fs.readFileSync(DIR + 'src/' + m + '.json', 'utf8'));
  for (const L of LANGS) {
    const f = DIR + 'out/' + m + '.' + L + '.json'; if (!fs.existsSync(f)) continue;
    let t; try { t = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { console.warn('✗ JSON: ' + f); continue; }
    for (const [id, x] of Object.entries(t.q || {})) {
      if (!src.q[id]) continue;
      const o = {}; for (const k of ['t', 'o', 'iz', 'u', 'ttl']) if (x[k] != null) o[k] = x[k];
      if (src.q[id].o && (!Array.isArray(o.o) || o.o.length !== src.q[id].o.length)) delete o.o;   // variantlar soni mos kelmasa — o'zbekcha
      TR[L].q[id] = o; stat[L]++;
    }
    for (const [id, x] of Object.entries(t.ev || {})) if (src.ev[id]) TR[L].ev[id] = { tur: x.tur, sarlavha: x.sarlavha, matn: x.matn };
    const c = t.case || {};
    (src.case.oldin || []).forEach((s, j) => { if (c.oldin?.[j]) (dict[s] = dict[s] || {})[L] = c.oldin[j]; });
    if (c.vazifa) (dict[src.case.vazifa] = dict[src.case.vazifa] || {})[L] = c.vazifa;
  }
}
for (const uiF of [DIR + 'out/ui.json', DIR + 'out/ui_extra.json', DIR + 'out/ui_v33.json'])   // ui_v33: v33 talaba ilovasi, panel, doska
if (fs.existsSync(uiF)) for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(uiF, 'utf8')))) for (const L of LANGS) if (v?.[L] && v[L] !== k) (dict[k] = dict[k] || {})[L] = v[L];
// missiya nomlari (bot xabarlari uchun)
const MN = ['BIRINCHI QADAM', 'CHEGARALAR', 'TARKIB', 'IZLAR', 'NIYAT', 'SHAXS', 'UZILGAN YO‘L', 'TARMOQ', 'OQLOVCHI HOLAT', 'KO‘P QATLAM', 'TAROZI', 'HUKM', 'OCHIQ ESHIK', 'IKKINCHI IMKON', 'SO‘NGGI VARAQ'];
MN.forEach((n, i) => { for (const L of LANGS) if (dict[n]?.[L]) TR[L].mnom['m' + String(i + 1).padStart(2, '0')] = dict[n][L]; });

fs.writeFileSync(ROOT + 'src/data_tr.mjs', '// Avtomatik yaratilgan: node i18n/build.mjs (qo‘lda tahrirlamang — i18n/out/*.json ni tahrirlang)\nexport const TR = ' + JSON.stringify(TR) + ';\n');
fs.writeFileSync(ROOT + 'site/i18n.js', '// Avtomatik yaratilgan: node i18n/build.mjs — interfeys lug‘ati (uz -> ru/en)\nconst I18N_DICT=' + JSON.stringify(dict) + ';\n');
console.log('savollar: ru ' + stat.ru + ', en ' + stat.en + ' / 570 · dalillar: ru ' + Object.keys(TR.ru.ev).length + ', en ' + Object.keys(TR.en.ev).length + ' / 60 · lug‘at: ' + Object.keys(dict).length);
