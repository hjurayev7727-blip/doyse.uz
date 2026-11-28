// ugPlay tutun testi: m6.js dagi funksiya ajratib olinadi, har o'yin turi (q/tf/cat/pair/word/ord) test savoliga aylanishi tekshiriladi.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const src = fs.readFileSync(new URL('./src/m6.js', import.meta.url), 'utf8');
const fn = src.slice(src.indexOf('async function ugPlay'), src.indexOf('\n', src.indexOf(" quiz({kind:'ug'")) + 1);
const G = {
  q: { ok: 1, title: 'Q', items: [{ q: 'S1?', o: ['a', 'b', 'c'], c: 2, e: 'iz', m: '37' }, { q: 'S2?', o: ['x', 'y'], c: 0 }] },
  tf: { ok: 1, items: [{ t: 'Rost', c: 1 }, { t: 'Yolg‘on', c: 0 }] },
  cat: { ok: 1, cats: ['A', 'B'], items: [{ t: 'p', c: 1 }] },
  pair: { ok: 1, pairs: [['a1', 'b1'], ['a2', 'b2'], ['a3', 'b3']] },
  word: { ok: 1, items: [{ w: 'JINOYAT', h: 'Qilmish' }, { w: 'JAZO', h: 'Choralar' }] },
  ord: { ok: 1, set: { sh: 0 }, items: [{ t: '1' }, { t: '2' }, { t: '3' }] },
};
let got, want;
const ctx = {
  call: async (a, b) => (assert.equal(a, 'ug.get'), assert.equal(b.id, 'abc12'), G[want]),
  toast: t => assert.fail(t), errT: r => r.err,
  shuf: a => a.slice().reverse(),
  quiz: o => { got = o; },
};
vm.createContext(ctx);
vm.runInContext(fn + ';this.ugPlay=ugPlay', ctx);
for (const k of Object.keys(G)) {
  want = k; got = null;
  await ctx.ugPlay('u-abc12');
  assert.ok(got && got.kind === 'ug' && got.id === 'abc12', k);
  assert.ok(got.qs.length > 0, k + ': savol yo‘q');
  for (const q of got.qs) assert.ok(q.t && q.o.length >= 2 && q.o[q.c] !== undefined, k + ': ' + JSON.stringify(q));
}
want = 'q'; await ctx.ugPlay('abc12');
const s1 = got.qs.find(q => q.t === 'S1?');
assert.equal(s1.o[s1.c], 'c'); assert.equal(s1.s, '37'); assert.equal(s1.iz, 'iz');
want = 'tf'; await ctx.ugPlay('abc12');
assert.equal(got.qs.find(q => q.t === 'Rost').c, 0);
want = 'ord'; await ctx.ugPlay('abc12');
assert.equal(got.qs[0].o[got.qs[0].c], '1');
G.norma = { ok: 1, type: 'norma', items: [{ q: 'Nikoh yoshi [o‘n sakkiz] yosh, [FHDY] qayd etadi.', o: ['o‘n olti', 'sud', 'hokim'], s: '15' }] };
want = 'norma'; await ctx.ugPlay('abc12');
assert.equal(got.qs.length, 2, 'norma: har bo‘sh joy — bitta savol');
for (const q of got.qs) assert.ok(['o‘n sakkiz', 'FHDY'].includes(q.o[q.c]) && q.t.includes('___') && !q.t.includes('['), 'norma: ' + JSON.stringify(q));
console.log('✅ ugPlay: 7 tur Mini App testiga aylandi (norma javobi to‘g‘ri)');
