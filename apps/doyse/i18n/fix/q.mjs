// Savolni to'liq ko'rsatish (javob kaliti bilan, uz/ru/en): node i18n/fix/q.mjs m13a_1 [m13b_0 ...]  |  dalil: node i18n/fix/q.mjs m03e1
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as D from '../../src/data.mjs';
const DIR = fileURLToPath(new URL('..', import.meta.url));
const Q = Object.assign({}, D.BANK1.Q, D.BANK2.Q, D.BANK3.Q);
for (const id of process.argv.slice(2)) {
  const m = id.slice(0, 3), tr = L => { try { return JSON.parse(fs.readFileSync(DIR + 'out/' + m + '.' + L + '.json', 'utf8')); } catch { return {}; } };
  const ru = tr('ru'), en = tr('en');
  if (D.CASE_EV[id]) { console.log(JSON.stringify({ id, uz: D.CASE_EV[id], ru: ru.ev?.[id], en: en.ev?.[id] }, null, 1)); continue; }
  const q = Q[id]; if (!q) { console.log(id + ': topilmadi'); continue; }
  console.log(JSON.stringify({ id, uz: q, ru: ru.q?.[id], en: en.q?.[id] }, null, 1));
}
