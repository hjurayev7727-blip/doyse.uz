// Arena fan banki: quiz/<papka>/<pNN>_q.json + _k.json → src/<fan>_data.mjs.  Ishga tushirish: node quiz/build.mjs kh kh_tsul  (papka standart — fan)   (DHN — quiz/dhn/build.mjs)
// Tekshiradi (quiz/dhn/build.mjs bilan bir xil): format, to'g'ri javob o[0] (tn da c), uzunliklar, kirill harfi, takroriy savol. Xatoda to'xtaydi.
// Mavzu nomlari — quiz/<fan>/topics.json ({ "x01": {"n": "..."} }). Savolsiz mavzu — o'tkazib yuboriladi (ogohlantirish).
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const FAN = process.argv[2];
if (!/^[a-z]{2,4}$/.test(FAN || '') || FAN === 'dhn') {
  console.log('foydalanish: node quiz/build.mjs <fan> [papka]');
  process.exit(1);
}
const SUB = /^[a-z0-9_]{2,12}$/.test(process.argv[3] || '') ? process.argv[3] : FAN; // manba papka (masalan kh_tsul)
const DIR = fileURLToPath(new URL('./' + SUB + '/', import.meta.url)),
  OUT = fileURLToPath(new URL('../src/' + FAN + '_data.mjs', import.meta.url));
const TT = JSON.parse(fs.readFileSync(DIR + 'topics.json', 'utf8')),
  T = Object.fromEntries(Object.entries(TT).map(([k, v]) => [k, v.n]));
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
  seen = new Set(),
  only = (process.argv[4] || '').split(',').filter(Boolean);
for (const t of Object.keys(T)) {
  const qf = DIR + t + '_q.json',
    kf = DIR + t + '_k.json';
  if (!fs.existsSync(qf) || (only.length && !only.includes(t))) {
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
      };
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
    if (!q.q || !q.e) errs.push(at + ': bo‘sh q/e'); // s bo'sh bo'lishi mumkin (normasi yo'q savol — manba ko'rsatilmaydi, quiz/MANBA_TSUL.md)
    if (/ma’ruza|ma'ruza|darslig/i.test(q.s)) errs.push(at + ': manba qonun bo‘lsin (ma’ruza/darslik emas): ' + q.s);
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
// 10.10: faqat savoli bor mavzular (bo'sh mavzu ilovada ko'rinmasin); savol umuman bo'lmasa — hammasi (fan «tez kunda»)
const TU = Q.length ? Object.fromEntries(Object.entries(T).filter(([k]) => Q.some(q => q.t === k))) : T;
fs.writeFileSync(
  OUT,
  '// Avtomatik yaratilgan: node quiz/build.mjs ' +
    FAN +
    ' (qo‘lda tahrirlamang)\n' +
    'export const T = ' +
    JSON.stringify(TU) +
    ';\nexport const Q = ' +
    JSON.stringify(Q) +
    ';\nexport const K = ' +
    JSON.stringify(K) +
    ';\n',
);
const by = k => Q.filter(q => q.k === k).length;
console.log(
  `✓ ${FAN}: ${Q.length} savol (mc ${by('mc')}, tn ${by('tn')}, kz ${by('kz')}), ${K.length} kartochka → src/${FAN}_data.mjs`,
);
