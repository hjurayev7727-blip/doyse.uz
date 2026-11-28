// ugPlay: test turi Mini App testiga, qolgan 17 tur o'z dvigateliga (ug-engine.js) boradi — testga aylanmaydi.
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { buildEngine } from './ug-build.mjs';

const src = fs.readFileSync(new URL('./src/m6.js', import.meta.url), 'utf8');
const a = src.indexOf('const ugLoad='), b = src.indexOf('\n', src.indexOf(" quiz({kind:'ug'")) + 1;
let got, game, want;
const ctx = {
  call: async (x, p) => (assert.equal(x, 'ug.get'), assert.equal(p.id, 'abc12'), game),
  toast: t => assert.fail(t), errT: r => r.err, shuf: x => x.slice().reverse(), tgw: () => null, backBtn: () => {},
  quiz: o => { got = o; }, window: { DYUG: { play: (g, o) => { want = [g, o]; }, stop: () => {} } }, D: {},
};
vm.createContext(ctx);
vm.runInContext(src.slice(a, b) + ';this.ugPlay=ugPlay', ctx);
game = { ok: 1, type: 'quiz', items: [{ q: 'S1?', o: ['a', 'b', 'c'], c: 2, e: 'iz', m: '37' }] };
await ctx.ugPlay('u-abc12');
assert.equal(got.kind, 'ug'); assert.equal(got.qs[0].o[got.qs[0].c], 'c'); assert.equal(got.qs[0].s, '37'); assert.equal(want, undefined);
for (const type of ['kross', 'juft', 'norma', 'millioner', 'tartib', 'tf']) {
  game = { ok: 1, type, items: [] }; got = want = undefined;
  await ctx.ugPlay('abc12');
  assert.ok(want && want[0].type === type && !got, type + ': o‘z dvigatelida ochilsin');
  assert.equal(typeof want[1].onResult, 'function');
}

// dvigatel yig'iladi, sintaksisi to'g'ri va Yarat'dagi barcha turlar uchun pleyer bor
const eng = buildEngine(fileURLToPath(new URL('../web', import.meta.url)));
new vm.Script(eng);
const y = fs.readFileSync(new URL('./src/m6y.js', import.meta.url), 'utf8');
const list = y.slice(y.indexOf('const UGT='), y.indexOf('];', y.indexOf('const UGT=')));
const types = [...list.matchAll(/\['([a-z]+)'/g)].map(m => m[1]);
assert.ok(types.length >= 18, 'UGT: ' + types.length);
for (const t of types) assert.ok(['quiz', 'tasnif', 'xotira'].includes(t) || new RegExp('\\b' + t + ': p12' + t).test(eng), t + ': dvigatel yo‘q');
console.log('✅ ugPlay: ' + types.length + ' tur — har biri o‘z dvigatelida');

for (const f of ["flyCoin"]) assert.ok(eng.includes("function " + f), f + " ta’rifi yo‘q");

assert.ok(!/url\([^)]*\/(oyin|sayt)\//.test(eng), 'dvigatel CSS ida sayt rasmiga havola qolmasin');
