// v33 JH savol tuzatishlarini qo'llash (2-tekshiruv): node quiz/v33/apply_jh.mjs [--dry]
//   570: audit_jh_570.json (fix) + apply_jh_patch.json -> src/data.mjs, i18n/src/mXX.json, i18n/out/mXX.{ru,en}.json, quiz/izoh_*.json + src/izoh_data.mjs
//   QZ/CARDS: audit_jh_qz.json -> src/quiz_data.mjs (+ manba nusxalari quiz/v2/bank_*.json, quiz/kartochka.json)
// Keyin: node i18n/check.mjs && node i18n/build.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const dry = process.argv.includes('--dry');
const rd = p => JSON.parse(fs.readFileSync(ROOT + p, 'utf8'));
const files = {},
  jf = p => (files[p] = files[p] || rd(p));
const errs = [],
  log = [];
const frags = s => [...String(s).matchAll(/\[\[(.+?)\]\]/g)].length;

// ---------- 570 ----------
const D = await import(ROOT + 'src/data.mjs');
const banks = { BANK1: structuredClone(D.BANK1), BANK2: structuredClone(D.BANK2), BANK3: structuredClone(D.BANK3) };
const EV = structuredClone(D.CASE_EV);
const qOf = id => banks.BANK1.Q[id] || banks.BANK2.Q[id] || banks.BANK3.Q[id];
const IZF = ['m01-03', 'm04-06', 'm07-09', 'm10-12', 'm13-15'].map(r => 'quiz/izoh_' + r + '.json');
const izFile = id => IZF.find(f => id in jf(f));
const A570 = Object.fromEntries(rd('quiz/v33/audit_jh_570.json').map(a => [a.id, a]));
const P = rd('quiz/v33/apply_jh_patch.json');

for (const [id, p] of Object.entries(P.q)) {
  const a = A570[id];
  if (p.audit !== false && !a) {
    errs.push(id + ': auditda yo‘q');
    continue;
  }
  const { IZ2: aIZ2, ...aUz } = a?.fix || {};
  const uz = { ...aUz, ...(p.uz || {}) };
  const q = qOf(id);
  if (!q) {
    errs.push(id + ': savol yo‘q');
    continue;
  }
  const m = id.slice(0, 3),
    src = jf('i18n/src/' + m + '.json').q[id];
  // sxema: variantlar soni, [[ ]] soni, c chegarasi
  if (uz.o && uz.o.length !== q.o.length) errs.push(id + ': o soni ' + q.o.length + '→' + uz.o.length);
  if (q.typ === 'err' && uz.t && frags(uz.t) !== frags(q.t)) errs.push(id + ': [[ ]] soni o‘zgardi');
  const nC = uz.c ?? q.c,
    nO = uz.o || q.o,
    nT = uz.t || q.t;
  if (q.typ === 'err' ? !(nC >= 0 && nC < frags(nT)) : q.o && !Array.isArray(nC) && !(nC >= 0 && nC < nO.length))
    errs.push(id + ': c chegaradan tashqari');
  for (const k of Object.keys(uz)) {
    q[k] = uz[k];
    if (k in src || (k === 'c' && q.typ === 'err')) src[k] = uz[k];
  }
  for (const L of ['ru', 'en']) {
    const t = p[L];
    if (!t) continue;
    const o = jf('i18n/out/' + m + '.' + L + '.json').q[id];
    for (const [k, v] of Object.entries(t)) o[k] = v;
    if (q.typ === 'err' && frags(o.t) !== frags(q.t)) errs.push(id + '.' + L + ': [[ ]] soni');
  }
  // tarjima talab qilinadigan maydon o'zgarib, ru/en berilmagan bo'lsa — ogohlantirish
  for (const k of ['t', 'o', 'iz', 'ttl'])
    if (k in uz && k in src && !(p.ru && k in p.ru)) log.push('⚠ ' + id + ': ' + k + ' o‘zgardi, ru/en o‘zgarmadi');
  let iz2 = p.IZ2 ?? aIZ2;
  const f = izFile(id);
  if (!f) {
    errs.push(id + ': IZ2 fayli yo‘q');
    continue;
  }
  if (iz2 === undefined && p.IZ2r) iz2 = jf(f)[id];
  for (const [x, y] of p.IZ2r || []) {
    if (!iz2.includes(x)) errs.push(id + ': IZ2r topilmadi «' + x.slice(0, 40) + '»');
    iz2 = iz2.replace(x, y);
  }
  if (iz2 !== undefined) jf(f)[id] = iz2;
  log.push(
    '✓ ' +
      id +
      ' [' +
      Object.keys(uz)
        .concat(iz2 !== undefined ? ['IZ2'] : [])
        .join(',') +
      ']',
  );
}
for (const [id, p] of Object.entries(P.ev)) {
  if (!EV[id]) {
    errs.push(id + ': dalil yo‘q');
    continue;
  }
  const m = id.slice(0, 3),
    src = jf('i18n/src/' + m + '.json').ev[id];
  for (const [k, v] of Object.entries(p.uz)) {
    EV[id][k] = v;
    src[k] = v;
  }
  for (const L of ['ru', 'en']) Object.assign(jf('i18n/out/' + m + '.' + L + '.json').ev[id], p[L]);
  log.push('✓ ' + id + ' (dalil) [' + Object.keys(p.uz).join(',') + ']');
}

// ---------- QZ / CARDS ----------
const QD = await import(ROOT + 'src/quiz_data.mjs');
const QZ = structuredClone(QD.QZ),
  CARDS = structuredClone(QD.CARDS);
const V2 = ['m01-03', 'm04-06', 'm07-09', 'm10-12', 'm13-15'].map(r => 'quiz/v2/bank_' + r + '.json');
for (const a of rd('quiz/v33/audit_jh_qz.json')) {
  const { id, ...fx } = a.fix,
    card = a.kind === 'card';
  const x = (card ? CARDS : QZ).find(z => z.id === id);
  if (!x) {
    errs.push(id + ': QZ/karta topilmadi');
    continue;
  }
  if (!card) {
    if (fx.q.length > 250) errs.push(id + ': q > 250');
    if (fx.e.length > 190) errs.push(id + ': e > 190 (' + fx.e.length + ')');
    if (fx.o.length !== 4 || new Set(fx.o).size !== 4 || fx.o.some(o => o.length > 90)) errs.push(id + ': variantlar');
  }
  // manba nusxasi (quiz/build.mjs eski generatori yo'q — quiz_data.mjs asosiy; nusxa izchil bo'lsin)
  const srcs = card ? ['quiz/kartochka.json'] : V2;
  const key = card ? 'f' : 'q',
    hit = srcs.flatMap(f => jf(f).filter(z => z[key] === x[key] && z.t === x.t));
  hit.forEach(z => {
    Object.keys(fx).forEach(k => {
      if (k in z || k === 'a') z[k] = fx[k];
    });
  });
  Object.assign(x, fx);
  log.push('✓ ' + id + (hit.length ? '' : ' (manba nusxasi topilmadi)'));
}

console.log(log.join('\n'));
if (errs.length) {
  console.log(errs.map(e => '✗ ' + e).join('\n'));
  process.exit(1);
}
if (dry) process.exit(0);
const lines = fs
  .readFileSync(ROOT + 'src/data.mjs', 'utf8')
  .split('\n')
  .map(l => {
    const m = l.match(/^export const (BANK[123]|CASE_EV)=/);
    if (!m) return l;
    return 'export const ' + m[1] + '=' + JSON.stringify(m[1] === 'CASE_EV' ? EV : banks[m[1]]) + ';';
  });
fs.writeFileSync(ROOT + 'src/data.mjs', lines.join('\n'));
const IZ2 = (await import(ROOT + 'src/izoh_data.mjs')).IZ2;
for (const f of IZF) Object.assign(IZ2, jf(f));
const izl = fs.readFileSync(ROOT + 'src/izoh_data.mjs', 'utf8').split('\n');
fs.writeFileSync(
  ROOT + 'src/izoh_data.mjs',
  izl
    .map(l => (l.startsWith('export const IZ2 = ') ? 'export const IZ2 = ' + JSON.stringify(IZ2) + ';' : l))
    .join('\n'),
);
const ql = fs.readFileSync(ROOT + 'src/quiz_data.mjs', 'utf8').split('\n');
fs.writeFileSync(
  ROOT + 'src/quiz_data.mjs',
  ql
    .map(l =>
      l.startsWith('export const QZ = ')
        ? 'export const QZ = ' + JSON.stringify(QZ) + ';'
        : l.startsWith('export const CARDS = ')
          ? 'export const CARDS = ' + JSON.stringify(CARDS) + ';'
          : l,
    )
    .join('\n'),
);
const card = o =>
  '{' +
  Object.entries(o)
    .map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v))
    .join(', ') +
  '}'; // kartochka.json: qatorma-qator
for (const [p, v] of Object.entries(files))
  fs.writeFileSync(
    ROOT + p,
    p.endsWith('kartochka.json') ? '[\n' + v.map(o => ' ' + card(o)).join(',\n') + '\n]\n' : JSON.stringify(v, null, 1),
  );
console.log('yozildi: src/data.mjs, src/izoh_data.mjs, src/quiz_data.mjs + ' + Object.keys(files).length + ' ta JSON');
