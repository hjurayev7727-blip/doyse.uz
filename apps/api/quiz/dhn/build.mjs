// DHN Arena banki: quiz/dhn/dNN_q.json + dNN_k.json → src/dhn_data.mjs.  Ishga tushirish: node quiz/dhn/build.mjs
// Tekshiradi: format, to'g'ri javob o[0] (tn da c), uzunliklar, kirill harfi, takroriy savol. Xatoda to'xtaydi.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const DIR = fileURLToPath(new URL('.', import.meta.url)),
  OUT = fileURLToPath(new URL('../../src/dhn_data.mjs', import.meta.url));
export const DHN_T = {
  d01: 'Davlat va huquq nazariyasiga kirish',
  d02: 'Davlat va huquqning kelib chiqishi',
  d03: 'Davlat tushunchasi, belgilari, mohiyati va tiplari',
  d04: 'Davlatning funksiyalari',
  d05: 'Davlatning shakllari',
  d06: 'Davlat mexanizmi (apparati)',
  d07: 'Jamiyatning siyosiy tizimi va davlat',
  d08: 'Ijtimoiy munosabatlar va huquq',
  d09: 'Huquq tushunchasi, belgilari va mohiyati',
  d10: 'Huquq prinsiplari va funksiyalari',
  d11: 'Huquqiy ong va huquqiy madaniyat',
  d12: 'Huquq normalari',
  d13: 'Huquqning shakllari (manbalari)',
  d14: 'Huquq ijodkorligi',
  d15: 'Huquqiy munosabatlar',
};
const TN = ['To‘g‘ri', 'Noto‘g‘ri'];
const h = s => {
  let x = 2166136261;
  for (const c of s) x = Math.imul(x ^ c.codePointAt(0), 16777619);
  return (x >>> 0).toString(36);
};
const fix = s =>
  String(s ?? '')
    .replace(/([oOgG])['ʻ`]/g, '$1‘')
    .replace(/['ʼ`]/g, '’')
    .replace(/\s+/g, ' ')
    .trim();
const errs = [],
  warn = [],
  Q = [],
  K = [],
  seen = new Set();
for (const t of Object.keys(DHN_T)) {
  const qf = DIR + t + '_q.json',
    kf = DIR + t + '_k.json';
  if (!fs.existsSync(qf)) {
    warn.push(t + ': savollar yo‘q');
    continue;
  }
  const qs = JSON.parse(fs.readFileSync(qf, 'utf8')),
    ks = fs.existsSync(kf) ? JSON.parse(fs.readFileSync(kf, 'utf8')) : [];
  qs.forEach((x, i) => {
    const at = `${t}#${i + 1}`,
      q = {
        t,
        k: x.k || 'mc',
        q: fix(x.q),
        o: (x.o || []).map(fix),
        c: Number(x.c) || 0,
        e: fix(x.e),
        s: fix(x.s),
        l: Number(x.l) || 2,
        ...(x.ep ? { ep: fix(x.ep) } : {}),
      };
    if (q.ep && q.ep.length > 150) errs.push(at + ': ep > 150');
    if (x.t && x.t !== t) errs.push(at + ': t=' + x.t);
    if (!['mc', 'tn', 'kz'].includes(q.k)) errs.push(at + ': k=' + q.k);
    if (q.k === 'tn') {
      q.o = TN;
      if (![0, 1].includes(q.c)) errs.push(at + ': tn c');
    } else {
      if (q.o.length !== 4) errs.push(at + ': 4 variant emas');
      if (q.c !== 0) errs.push(at + ': c≠0');
      if (new Set(q.o).size !== q.o.length) errs.push(at + ': bir xil variant');
    }
    if (!q.q || !q.e) errs.push(at + ': bo‘sh q/e');
    if (/[Ѐ-ӿ]/.test(q.q + q.o.join('') + q.e)) errs.push(at + ': kirill harfi');
    if (q.q.length > 320) warn.push(at + ': q uzun ' + q.q.length);
    if (q.k !== 'tn') {
      const L = q.o.map(o => o.length);
      if (q.o[0].length === Math.max(...L) && Math.max(...L) > 1.6 * Math.min(...L))
        warn.push(at + ': to‘g‘ri javob ancha uzun');
    }
    const key = q.q.toLowerCase();
    if (seen.has(key)) errs.push(at + ': takroriy savol');
    seen.add(key);
    q.id = 'h' + h(t + q.q);
    Q.push(q);
  });
  ks.forEach((x, i) => {
    const k = { t, f: fix(x.f), b: fix(x.b), s: fix(x.s) };
    if (!k.f || !k.b) errs.push(`${t}k#${i + 1}: bo‘sh`);
    K.push(k);
  });
}
if (new Set(Q.map(q => q.id)).size !== Q.length) errs.push('id to‘qnashuvi');
warn.forEach(w => {
  console.log('⚠ ' + w);
});
if (errs.length) {
  errs.forEach(e => {
    console.log('✗ ' + e);
  });
  process.exit(1);
}
fs.writeFileSync(
  OUT,
  '// Avtomatik yaratilgan: node quiz/dhn/build.mjs (qo‘lda tahrirlamang)\n' +
    'export const DHN_T = ' +
    JSON.stringify(DHN_T) +
    ';\nexport const DQ = ' +
    JSON.stringify(Q) +
    ';\nexport const DK = ' +
    JSON.stringify(K) +
    ';\n',
);
const by = k => Q.filter(q => q.k === k).length;
console.log(
  `✓ ${Q.length} savol (mc ${by('mc')}, tn ${by('tn')}, kz ${by('kz')}), ${K.length} kartochka → src/dhn_data.mjs`,
);
