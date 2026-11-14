// Tarjimani tekshirish: node i18n/check.mjs [m01 m02 ... | case] — bo'sh bo'lsa hammasi.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const DIR = fileURLToPath(new URL('.', import.meta.url));
const nums = s => (String(s).match(/\d+/g) || []).sort().join(',');
const frags = s => [...String(s).matchAll(/\[\[(.+?)\]\]/g)].map(m => m[1]);
const TF = { ru: ['Верно', 'Неверно'], en: ['True', 'False'] };
const CYR = /[Ѐ-ӿ]/;
const UZ_HINT = /[ʻʼ‘’]|o‘|g‘|\b(va|uchun|bilan|emas|qilish|bo‘l)/i;

function checkOne(m, lang) {
  const E = [], src = JSON.parse(fs.readFileSync(DIR + 'src/' + m + '.json', 'utf8'));
  const f = DIR + 'out/' + m + '.' + lang + '.json';
  if (!fs.existsSync(f)) return ['fayl yo‘q: out/' + m + '.' + lang + '.json'];
  let tr; try { tr = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return ['JSON xato: ' + e.message]; }
  const lng = s => lang === 'ru' ? CYR.test(s) : !CYR.test(s) && !UZ_HINT.test(s);
  const txt = (id, k, a, b) => {
    if (typeof b !== 'string' || !b.trim()) return E.push(id + '.' + k + ': bo‘sh');
    if (nums(a) !== nums(b)) E.push(id + '.' + k + ': raqamlar mos emas [' + nums(a) + '] vs [' + nums(b) + ']');
    if (b.length > 12 && !lng(b)) E.push(id + '.' + k + ': til noto‘g‘ri? «' + b.slice(0, 60) + '»');
  };
  for (const [id, q] of Object.entries(src.q)) {
    const t = tr.q?.[id]; if (!t) { E.push(id + ': yo‘q'); continue; }
    txt(id, 't', q.t, t.t);
    if (q.typ === 'err') {
      const a = frags(q.t), b = frags(t.t);
      if (a.length !== b.length) E.push(id + '.t: [[ ]] soni ' + a.length + ' ≠ ' + b.length);
    }
    if (q.o) {
      if (!Array.isArray(t.o) || t.o.length !== q.o.length) E.push(id + '.o: variantlar soni ' + q.o.length + ' ≠ ' + (t.o || []).length);
      else if (q.typ === 'tf') { if (t.o.join() !== TF[lang].join()) E.push(id + '.o: tf ' + JSON.stringify(TF[lang]) + ' bo‘lishi kerak'); }
      else q.o.forEach((x, i) => { if (nums(x) !== nums(t.o[i])) E.push(id + '.o[' + i + ']: raqamlar mos emas'); if (!t.o[i]?.trim()) E.push(id + '.o[' + i + ']: bo‘sh'); });
    }
    if (q.iz) txt(id, 'iz', q.iz, t.iz);
    if (q.u && (typeof t.u !== 'string' || !t.u.trim())) E.push(id + '.u: yo‘q');
    if (q.ttl) txt(id, 'ttl', q.ttl, t.ttl);
    for (const k of Object.keys(t)) if (!['t', 'o', 'iz', 'u', 'ttl'].includes(k)) E.push(id + ': ortiqcha maydon ' + k);
  }
  for (const id of Object.keys(tr.q || {})) if (!src.q[id]) E.push(id + ': manbada yo‘q');
  for (const [id, e] of Object.entries(src.ev)) {
    const t = tr.ev?.[id]; if (!t) { E.push(id + ': dalil yo‘q'); continue; }
    txt(id, 'matn', e.matn, t.matn); txt(id, 'sarlavha', e.sarlavha, t.sarlavha);
    if (!t.tur?.trim()) E.push(id + '.tur: bo‘sh');
  }
  const c = tr.case || {};
  if (!Array.isArray(c.oldin) || c.oldin.length !== src.case.oldin.length) E.push('case.oldin: soni mos emas');
  else src.case.oldin.forEach((x, i) => txt('case', 'oldin[' + i + ']', x, c.oldin[i]));
  txt('case', 'vazifa', src.case.vazifa, c.vazifa);
  return E;
}

const args = process.argv.slice(2);
const list = args.length ? args : Array.from({ length: 15 }, (_, i) => 'm' + String(i + 1).padStart(2, '0'));
let bad = 0;
for (const m of list) for (const lang of ['ru', 'en']) {
  const E = checkOne(m, lang);
  if (E.length) { bad += E.length; console.log('✗ ' + m + '.' + lang + ' (' + E.length + ')'); E.slice(0, 40).forEach(e => console.log('   ' + e)); }
  else console.log('✓ ' + m + '.' + lang);
}
process.exit(bad ? 1 : 0);
