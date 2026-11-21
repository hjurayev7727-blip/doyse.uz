// Mehmon bundle'i tezkor tekshiruvi (18.11): server'siz (so'rovlar site/ dan, API bo'sh) ~10 s.
// Tekshiradi: yuklanish xatosi yo'q, mehmon bundle'i tanlangan, Fanlar/Sertifikat/Kurslar/Studiya ochiq (to'liq bundle), qolgan manzil (masalan #/profil) Bosh + kirish oynasiga aylanadi.
// Yurgizish (Chrome kerak, sandbox'da emas): node apps/web/test/mehmon-tez.mjs "$PWD/apps/web/site"
import { chromium } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
const SITE = process.argv[2];
const b = await chromium.launch({ channel: 'chrome' });
for (const [hash, mob] of [
  ['#/', 0],
  ['#/fanlar', 0],
  ['#/fanlar', 1],
  ['#/profil', 0],
]) {
  const ctx = await b.newContext(mob ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : {});
  const p = await ctx.newPage();
  const err = [];
  p.on('pageerror', e => err.push(e.message.split('\n')[0]));
  await p.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.pathname.startsWith('/api')) return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    const f = path.join(SITE, u.pathname === '/' ? 'index.html' : u.pathname);
    if (!existsSync(f)) return r.fulfill({ status: 404, body: '' });
    const t =
      {
        '.js': 'application/javascript',
        '.css': 'text/css',
        '.html': 'text/html',
        '.svg': 'image/svg+xml',
        '.webp': 'image/webp',
        '.woff2': 'font/woff2',
      }[path.extname(f)] || 'application/octet-stream';
    r.fulfill({ status: 200, contentType: t, body: readFileSync(f) });
  });
  await p.goto('http://doyse.test/' + hash);
  await p.waitForTimeout(3500);
  const s = await p.evaluate(() => ({
    hash: location.hash,
    modal: !!document.querySelector('#mdl.on'),
    pastki: !!document.querySelector('.bt14,.tbar14,[class*="14"] nav, nav.bt'),
    bundle: [...document.scripts].map(x => x.src.split('/').pop()).find(x => /mehmon|platforma/.test(x)),
  }));
  console.log(
    hash,
    mob ? 'telefon' : 'kompyuter',
    JSON.stringify(s),
    err.length ? 'XATO: ' + err.join(' | ') : "xato yo'q",
  );
  await ctx.close();
}
await b.close();
