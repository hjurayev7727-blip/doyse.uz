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
  ['c-brand-text', 'c-bg'], ['c-brand-text', 'c-surface'], ['c-brand-ink', 'c-brand'], ['c-primary-ink', 'c-primary'], ['c-ok', 'c-ok-bg'], ['c-danger', 'c-danger-bg'], ['c-ok', 'c-surface'], ['c-danger', 'c-surface'], ['c-text', 'c-p3']];
for (const [a, b] of PAIRS) {
  assert.ok(T[a] && T[b], 'token yo\'q: ' + a + '/' + b);
  const r = ratio(T[a], T[b]);
  assert.ok(r >= 4.5, `${a} / ${b}: ${r.toFixed(2)}:1 < 4.5`);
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
// 5. Mini App v6 (16.11): m6.js/m6.css ulangan; m6.css da qattiq rang faqat birinchi :root token blokida; asosiy juftlar AA
assert.ok(refs.includes('m6.js') && refs.includes('m6.css') && refs.includes('doysecha.js'), 'index.html m6.js/m6.css/doysecha.js ga havola bermaydi');
const m6css = fs.readFileSync(path.join(DIST, 'm6.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const m6i = m6css.indexOf(':root{'), m6e = m6css.indexOf('}', m6i);
assert.ok(m6i >= 0 && m6css.slice(0, m6i).match(COL) === null, 'm6.css: token bloki birinchi bo‘lishi kerak');
assert.deepEqual(m6css.slice(m6e).match(COL), null, 'm6.css: token blokidan tashqarida qattiq rang');
const K = Object.fromEntries([...m6css.slice(m6i, m6e).matchAll(/--(k-[\w-]+):(#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]]));
const M6P = [['k-ink', 'k-bg'], ['k-ink', 'k-card'], ['k-mute', 'k-bg'], ['k-mute', 'k-card'], ['k-mute', 'k-chip'], ['k-ink', 'k-brand'], ['k-brand-ink', 'k-brand'], ['k-brand-tx', 'k-brand-l'],
  ['k-white', 'k-dark'], ['k-dark-tx', 'k-dark'], ['k-ok', 'k-ok-l'], ['k-no', 'k-no-l'], ['k-white', 'k-live'], ['k-white', 'k-grn-d'], ['k-white', 'k-red-d'], ['k-white', 'k-org-d'],
  ['k-white', 'k-sky-d'], ['k-white', 'k-teal-d'], ['k-white', 'k-vio-d'], ['k-white', 'k-pink-d'], ['k-tun-tx', 'k-tun1'], ['k-paper-tx', 'k-paper'], ['k-white', 'k-ink'], ['k-ok', 'k-hukm'], ['k-gold-ink', 'k-gold2']];
for (const [a, b] of M6P) {
  assert.ok(K[a] && K[b], 'm6 token yo\'q: ' + a + '/' + b);
  const r = ratio(K[a], K[b]);
  assert.ok(r >= 4.5, `m6 ${a} / ${b}: ${r.toFixed(2)}:1 < 4.5`);
}
// 6. lotin → kirill (m6.js boshidagi qoida): DOM siz ishlaydi
{
  const ctx = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(DIST, 'm6.js'), 'utf8'), ctx);
  const c = ctx.m6cyr;
  for (const [a, b] of [['O‘zbekiston', 'Ўзбекистон'], ['shahar choy', 'шаҳар чой'], ['yo‘l', 'йўл'], ['yoshlar yangi', 'ёшлар янги'], ['ma’lumot', 'маълумот'],
    ['ega emas', 'эга эмас'], ['konstitutsiya', 'конституция'], ['ketsa', 'кетса'], ['g‘alaba', 'ғалаба'], ['SHAHAR', 'ШАҲАР'], ['JK 4-m. 2-q.', 'ЖК 4-м. 2-қ.'],
    ['https://doyse.uz/#/live', 'https://doyse.uz/#/live'], ['DOYSE Premium', 'DOYSE Премиум'], ['poeziya', 'поэзия'], ['Yangi ko‘rinish', 'Янги кўриниш']])
    assert.equal(c(a), b, 'kirill: ' + a);
}
// 7. M6 tanlovi (index.html boshidagi skript): Telegram startapp deep-linklari (r_/hub_/duel_/cert_) eski oqimga tushadi
{
  const src = html.match(/<script>([^<]*window\.M6=[\s\S]*?)<\/script>/)[1];
  const m6 = (search, hash, old) => {
    const ctx = vm.createContext({ URLSearchParams, location: { search, hash }, localStorage: { getItem: () => old ? '1' : null }, document: { documentElement: {} } });
    ctx.window = ctx; vm.runInContext(src, ctx); return ctx.M6;
  };
  const tgData = sp => '#tgWebAppData=' + encodeURIComponent('user=%7B%7D&start_param=' + sp) + '&tgWebAppVersion=8.0';
  assert.equal(m6('', '#tgWebAppData=x&tgWebAppVersion=8.0'), true, 'oddiy kirish — m6');
  assert.equal(m6('', '', true), false, 'Eski ko‘rinish tanlangan — eski oqim');
  for (const p of ['r_ABC12', 'hub_dhnc_5', 'duel_x9', 'cert_77']) {
    assert.equal(m6('', '#tgWebAppStartParam=' + p), false, 'hash tgWebAppStartParam ' + p + ' — eski oqim');
    assert.equal(m6('', tgData(p)), false, 'tgWebAppData.start_param ' + p + ' — eski oqim');
    assert.equal(m6('?tgWebAppStartParam=' + p, ''), false, 'search tgWebAppStartParam ' + p + ' — eski oqim');
  }
  assert.equal(m6('', '#tgWebAppStartParam=prem'), true, 'startapp=prem — m6');
  assert.equal(m6('?room=ABC', ''), false, '?room= — eski oqim');
}
console.log('✅ telegram: %d fayl, inline CSS tokenlarda, %d juft AA, m6: %d juft AA', refs.length, PAIRS.length, M6P.length);
