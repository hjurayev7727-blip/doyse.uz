// Fan o'yinlari kontenti (docs/QARORLAR-OYINLAR.md): quiz/games/<fan>_*.json → src/fgames_data.mjs.  Ishga tushirish: node quiz/games/build_fan.mjs
// Tekshiradi: tuzilma, kategoriya indekslari, kirill harfi, bo'sh matn, takror; tasnif — har doim {sets:[{title,cats,items}]} ko'rinishiga keltiriladi.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const D = fileURLToPath(new URL('./', import.meta.url)),
  OUT = fileURLToPath(new URL('../../src/fgames_data.mjs', import.meta.url));
const errs = [],
  warn = [];
const fix = s =>
  String(s ?? '')
    .replace(/([oOgG])['ʻ`]/g, '$1‘')
    .replace(/['ʼ`]/g, '’')
    .replace(/\s+/g, ' ')
    .trim();
const kir = (at, ...v) => {
  if (/[Ѐ-ӿ]/.test(v.join(' '))) errs.push(at + ': kirill harfi');
};
const rd = f => {
  const p = D + f + '.json';
  if (!fs.existsSync(p)) {
    warn.push(f + ': fayl yo‘q');
    return null;
  }
  return JSON.parse(fs.readFileSync(p, 'utf8'));
};
function tasnif(f) {
  const d = rd(f);
  if (!d) return null;
  const sets = d.sets || [{ title: d.title || '', cats: d.cats, items: d.items }];
  return {
    sets: sets.map((s, i) => {
      const cats = (s.cats || []).map(fix);
      if (cats.length < 2) errs.push(f + '#' + i + ': toifa < 2');
      const items = (s.items || []).map((x, j) => {
        const o = { t: fix(x.t), c: Number(x.c), s: fix(x.s), e: fix(x.e) };
        if (!o.t || !(o.c >= 0 && o.c < cats.length)) errs.push(f + '#' + i + '.' + j + ': t/c');
        kir(f + '#' + i + '.' + j, o.t, o.e);
        return o;
      });
      if (new Set(items.map(x => x.t)).size !== items.length) errs.push(f + '#' + i + ': takror element');
      return { title: fix(s.title), cats, items };
    }),
  };
}
function list(f, chk) {
  const d = rd(f);
  if (!d) return null;
  return d.map((x, i) => {
    const o = chk(x, f + '#' + i);
    return o;
  });
}
const xron = list('xoh_xron', (x, at) => {
  const o = { t: x.t, ev: fix(x.ev), y: Number(x.y), s: fix(x.s) };
  if (!o.ev || !(o.y > 1000 && o.y < 2100)) errs.push(at + ': ev/y');
  kir(at, o.ev);
  return o;
});
const num = f =>
  list(f, (x, at) => {
    const o = { t: x.t, q: fix(x.q), a: Number(x.a), u: fix(x.u), s: fix(x.s), e: fix(x.e) };
    if (!o.q || !Number.isFinite(o.a)) errs.push(at + ': q/a');
    kir(at, o.q, o.e);
    return o;
  });
const shart = list('fh_shartnoma', (x, at) => {
  const o = {
    t: x.t,
    title: fix(x.title),
    q: fix(x.q),
    ok: (x.ok || []).map(fix),
    no: (x.no || []).map(fix),
    s: fix(x.s),
    e: fix(x.e),
  };
  if (!o.ok.length || o.no.length < 2 || o.ok.length + o.no.length > 10) errs.push(at + ': ok/no');
  if (new Set([...o.ok, ...o.no]).size !== o.ok.length + o.no.length) errs.push(at + ': takror shart');
  kir(at, o.title, ...o.ok, ...o.no, o.e);
  return o;
});
const kadr = list('mh_kadr', (x, at) => {
  const o = {
    t: x.t,
    title: fix(x.title),
    intro: fix(x.intro),
    steps: (x.steps || []).map(st => ({ q: fix(st.q), o: (st.o || []).map(fix), c: 0, s: fix(st.s), e: fix(st.e) })),
  };
  if (
    o.steps.length !== 3 ||
    o.steps.some(st => st.o.length !== 4 || Number((x.steps.find(z => fix(z.q) === st.q) || {}).c) !== 0)
  )
    errs.push(at + ': 3 qadam × 4 variant, c=0');
  kir(at, o.intro, ...o.steps.map(s => s.q + s.o.join('')));
  return o;
});
const olim = list('dhn_olim', (x, at) => {
  const o = { a: fix(x.a), b: fix(x.b), t: x.t, s: fix(x.s) };
  if (!o.a || !o.b) errs.push(at + ': a/b');
  kir(at, o.a, o.b);
  return o;
});
const juft = list('dhn_juft', (x, at) => {
  const o = {
    t: x.t,
    title: fix(x.title),
    pairs: (x.pairs || []).map(p => [fix(p[0]), fix(p[1])]),
    s: fix(x.s),
    e: fix(x.e),
  };
  if (o.pairs.length !== 4 || o.pairs.some(p => !p[0] || !p[1])) errs.push(at + ': 4 juft kerak');
  if (new Set(o.pairs.map(p => p[1])).size !== 4) errs.push(at + ': o‘ng ustun takror');
  kir(at, o.title, ...o.pairs.flat(), o.e);
  return o;
});
const FG = {
  xoh: { xron },
  kh: { hok: tasnif('kh_tasnif'), hb: tasnif('kh_hb') },
  fh: { shart, muddat: num('fh_muddat') },
  mh: { kadr, hisob: num('mh_hisob') },
  mol: { budjet: tasnif('mol_tasnif') },
  mul: { ash: tasnif('mul_tasnif') },
  dhn: { davlat: tasnif('dhn_davlat'), norma: tasnif('dhn_norma'), olim, tasnif: tasnif('dhn_tasnif'), juft },
};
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
  '// Avtomatik yaratilgan: node quiz/games/build_fan.mjs (qo‘lda tahrirlamang)\nexport const FG = ' +
    JSON.stringify(FG) +
    ';\n',
);
const n = v => (!v ? 0 : Array.isArray(v) ? v.length : v.sets ? v.sets.reduce((a, s) => a + s.items.length, 0) : 0);
console.log(
  '✓ ' +
    Object.entries(FG)
      .map(
        ([f, g]) =>
          f +
          ': ' +
          Object.entries(g)
            .map(([k, v]) => k + ' ' + n(v))
            .join(', '),
      )
      .join(' · ') +
    ' → src/fgames_data.mjs',
);
