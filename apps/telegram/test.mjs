// @doyse/telegram test (build'dan keyin): dist to'liqmi, qattiq rang qolmaganmi, token juftlari WCAG AA (≥ 4.5:1).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { localRefs, recolor, family, RECOLOR } from './build.mjs';

const HERE = import.meta.dirname, DIST = path.join(HERE, 'dist');
const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

// 1. index.html ishlatadigan har bir lokal fayl dist da bor
const refs = localRefs(html);
assert.ok(refs.length > 25, 'havolalar juda kam: ' + refs.length);
for (const f of [...refs, 'tokens.css', 'mini.css', '_headers', 'fonts/manrope-latin.woff2']) assert.ok(fs.existsSync(path.join(DIST, f)), 'dist da yo\'q: ' + f);
assert.ok(html.indexOf('href="mini.css?') > html.indexOf('href="v33.css'), 'mini.css v33.css dan keyin bo\'lishi kerak');
// 15.11: tokens.css/mini.css versiyasiz edi — *.css bir yilga keshlanadi, eski ranglar yangi v33.css bilan aralashdi (to'q kartada to'q matn)
assert.deepEqual(html.match(/(?:href|src)="[^":?]+\.(?:css|js)"/g), null, 'versiyasiz (?v= siz) lokal css/js havolasi');
// har ?v= — dist dagi faylning sha1 (8 belgi): qo'lda yozilgan raqam qolmagan va mazmunga mos
for (const [, f, v] of html.matchAll(/(?:href|src)="([^"'#:+?/][^"'#:+?]*\.(?:css|js))\?v=([^"]*)"/g))
  assert.equal(v, crypto.createHash('sha1').update(fs.readFileSync(path.join(DIST, f))).digest('hex').slice(0, 8), f + ': ?v= fayl mazmuniga mos emas');

// 2. inline <style> va mini.css da qattiq rang yo'q (faqat tokenlar)
const COL = /#[0-9a-fA-F]{3,8}\b|rgba?\(/g;
const css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
assert.deepEqual(css.match(COL), null, 'inline CSS da qattiq rang');
assert.deepEqual(fs.readFileSync(path.join(DIST, 'mini.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').match(COL), null, 'mini.css da qattiq rang');
assert.match(html, /<html[^>]*data-theme="light"/);   // 15.11 kech: faqat yorug' tema
assert.doesNotMatch(html, /setHeaderColor\('#/, 'Telegram sarlavhasi qattiq rang bilan');

// 2b. dist dagi x.css/v33.css/arena.css: zumrad/marjon faqat «Tungi sud» va .dk qoidalarida qolishi mumkin
assert.equal(family(20, 163, 139), 'zumrad'); assert.equal(family(245, 122, 93), 'marjon'); assert.equal(family(229, 72, 77), ''); assert.equal(family(18, 183, 106), '');
assert.match(recolor('.a{color:#1A9E89;background:rgba(20,163,139,.12)}html.x.dk .b{color:#1A9E89}').css, /^\.a\{color:var\(--c-primary\);background:color-mix\(in srgb,var\(--c-primary\) 12%,transparent\)\}html\.x\.dk \.b\{color:#1A9E89\}$/);
for (const f of RECOLOR) {
  const left = recolor(fs.readFileSync(path.join(DIST, f), 'utf8')).n;
  assert.equal(left, 0, f + ': ' + left + ' ta eski rang qolgan');
}

// 3. tokenlar (faqat yorug' tema): matn/fon juftlari AA
const tok = fs.readFileSync(path.join(DIST, 'tokens.css'), 'utf8');
const root = tok.slice(tok.indexOf(':root,html[data-theme]{'), tok.indexOf('}', tok.indexOf(':root,html[data-theme]{')));   // 15.11: bitta (qora) tema bloki
const T = Object.fromEntries([...root.matchAll(/--([\w-]+):(#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]]));
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const PAIRS = [['c-text', 'c-bg'], ['c-text', 'c-surface-2'], ['c-text', 'c-surface-3'], ['c-muted', 'c-bg'], ['c-muted', 'c-surface-2'], ['c-subtle', 'c-bg'], ['c-subtle', 'c-surface'],
  ['c-brand-text', 'c-bg'], ['c-brand-text', 'c-surface'], ['c-brand-ink', 'c-brand'], ['c-primary-ink', 'c-primary'], ['c-ok', 'c-ok-bg'], ['c-danger', 'c-danger-bg'], ['c-ok', 'c-surface'], ['c-danger', 'c-surface'], ['c-text', 'c-p3'],
  ['c-surface', 'c-text'], ['c-red-ink', 'c-red-fill'], ['c-red-text', 'c-surface']];   // STANDART-V4: qora kartada oq matn, sariqda qora (c-brand-ink/c-brand — yuqorida), qizil to'ldirishda oq
for (const [a, b] of PAIRS) {
  assert.ok(T[a] && T[b], 'token yo\'q: ' + a + '/' + b);
  const r = ratio(T[a], T[b]);
  assert.ok(r >= 4.5, `${a} / ${b}: ${r.toFixed(2)}:1 < 4.5`);
}
// 3b. STANDART-V4 (docs/STANDART-V4.md): asosiy karta qora, shisha faqat sarlavha/tab-barda, rol almashtirgichi faqat Profil ichida, takror ro'yxat yashiriladi
{
  const mini = fs.readFileSync(path.join(DIST, 'mini.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rule = sel => { const i = mini.indexOf(sel + '{'); assert.ok(i >= 0, 'mini.css da qoida yo\'q: ' + sel); return mini.slice(i, mini.indexOf('}', i)); };
  assert.match(mini, /--v4-k:var\(--c-text\);--v4-w:var\(--c-surface\);--v4-w2:color-mix\(in srgb,var\(--c-surface\) 72%,transparent\)/, 'qora karta tokenlari');
  const hero = rule('.yhero,.ycard.yserial,.ycard.ysud,.ycard.yprem');
  assert.match(hero, /background:var\(--v4-k\)!important;color:var\(--v4-w\)!important/, '.yhero qora karta + oq matn emas');
  assert.match(rule('.yhero .ybtn,.yhero .ybtn.wh'), /background:var\(--c-brand\)!important;color:var\(--c-brand-ink\)!important/, 'hero tugmasi sariq + qora matn emas');
  assert.match(rule('html.x.y33 #navIn .ytab.on'), /background:var\(--c-brand\)!important;color:var\(--c-brand-ink\)!important/, 'faol tab sariq kapsula emas');
  assert.match(rule('#navIn .ytab svg,#navIn .ytab.on svg'), /background:none!important;stroke:currentColor!important/, 'tab ikonkasi chiziqli emas');
  assert.match(rule('#o3m .o3card'), /background:var\(--v4-k\)!important/, 'mavzu kartasi qora emas');
  assert.match(rule('.ygc'), /background:var\(--v4-k\)!important/, 'o\'yin kartasi qora emas');
  assert.doesNotMatch(mini.slice(mini.indexOf('--v4-k:')), /gradient\(/, 'V4 qatlamida gradiyent');
  // oq 72% qora ustida (ikkinchi matn) — AA
  const mix = [1, 3, 5].map(i => Math.round(parseInt(T['c-surface'].slice(i, i + 2), 16) * 0.72 + parseInt(T['c-text'].slice(i, i + 2), 16) * 0.28).toString(16).padStart(2, '0')).join('');
  assert.ok(ratio('#' + mix, T['c-text']) >= 4.5, 'oq 72% / qora < 4.5');
  // shisha: glass.js butun sahifada o'chiq (body[data-lg=off]); backdrop-filter faqat sarlavha va tab-barda
  assert.match(html, /<body data-lg="off">/, 'body[data-lg=off] yo\'q — glass.js tugma/kartaga shisha qo\'yadi');
  for (const [, sel] of mini.matchAll(/([^{}]+)\{[^{}]*backdrop-filter:(?!none)[^{}]*\}/g)) assert.match(sel.trim(), /^#yHdr,html\.x\.y33 #navIn$/, 'shisha boshqa elementda: ' + sel.trim());
  // rol/tarif almashtirgichi: sarlavha ostida ko'rinmaydi, skript uni Profil (#stat) ichiga ko'chiradi
  assert.match(rule('#yHdr+#yRoleW'), /display:none!important/);
  assert.match(html, /getElementById\('yRoleW'\)\|\|w;const p=document\.querySelector\('#stat \.yvin'\);if\(w&&p&&w\.parentNode!==p\)p\.prepend\(w\)/, 'yRoleW ni Profilga ko\'chiruvchi skript yo\'q');
  assert.match(rule('#path.v4fold'), /display:none/);
  assert.match(html, /P\.classList\.toggle\('v4fold',n===rows\.length\)/, 'takror «Mavzular» ro\'yxatini yashiruvchi skript yo\'q');
}
// 4. sw.js: tarmoq yiqilganda sahifa so'rovi xato tashlamaydi (15.11: brauzerning xato sahifasi chiqardi)
{
  const store = new Map(); let handler;
  const ctx = vm.createContext({ URL, Request, Response, Promise, setTimeout, location: { origin: 'https://mini.doyse.uz' },
    self: { addEventListener: (n, f) => { if (n === 'fetch') handler = f; } },
    caches: { match: async k => store.get(k.url), keys: async () => [], open: async () => ({ put() {}, keys: async () => [] }) },
    fetch: () => Promise.reject(new TypeError('Failed to fetch')) });
  vm.runInContext(fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8'), ctx);
  const go = (url, mode) => new Promise(res => handler({ request: { url, method: 'GET', mode }, respondWith: res }));
  const r = await go('https://mini.doyse.uz/?ko=1', 'navigate');
  assert.equal(r.status, 503); assert.match(await r.text(), /Qayta urinish/);
  store.set('https://mini.doyse.uz/', new Response('bosh'));
  assert.equal(await (await go('https://mini.doyse.uz/yoq', 'navigate')).text(), 'bosh', 'keshdagi bosh sahifa qaytmadi');
  await assert.rejects(go('https://mini.doyse.uz/x.js', 'no-cors'), /Failed to fetch/);
}
console.log('✅ telegram: %d fayl, inline CSS tokenlarda, %d juft AA', refs.length, PAIRS.length);
