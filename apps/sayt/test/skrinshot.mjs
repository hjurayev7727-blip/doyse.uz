// Har sahifa: telefon (390) va kompyuter (1440) skrinshoti + konsol xatolari (K26).
// node test/skrinshot.mjs [baza=http://localhost:5173] [chiqish=papka] [kirgan=1]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const [BAZA = 'http://localhost:5173', CHIQ = 'skrinshot', KIRGAN = '1'] = process.argv.slice(2);
const YOLLAR = ['/', '/sertifikat', '/fanlar', '/fanlar/jh', '/dars', '/oyinlar', '/kurslar', '/studiya', '/chat', '/chat/umumiy', '/hammasi', '/kabinet', '/kabinet/natijalar', '/kabinet/vazifalar', '/kabinet/tolovlar', '/kabinet/sozlamalar', '/coin', '/coin/olish', '/coin/yuborish', '/coin/shop', '/coin/bozor', '/coin/auksion', '/coin/sovgalar', '/coin/afsonalar', '/doska/000000', '/doska/222222', '/qidiruv?q=jinoyat', '/kod', '/tariflar', '/yordam', '/yoq-sahifa'];
const OLCHAM = { telefon: { width: 390, height: 844 }, kompyuter: { width: 1440, height: 900 } };
mkdirSync(CHIQ, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
let xatolar = 0;
for (const [nom, vp] of Object.entries(OLCHAM)) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: nom === 'telefon', hasTouch: nom === 'telefon' });
  if (KIRGAN === '1') await ctx.addInitScript(() => localStorage.setItem('dy_web', 'SOXTA'));
  const p = await ctx.newPage();
  p.on('pageerror', e => (xatolar++, console.log(`✗ [${nom}] ${p.url()} — ${e.message}`)));
  p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && (xatolar++, console.log(`✗ [${nom}] ${p.url()} console: ${m.text()}`)));
  for (const y of YOLLAR) {
    await p.goto(BAZA + y, { waitUntil: 'networkidle' });
    await p.waitForTimeout(900); // panel o'tishi (220ms) tugashini kutadi
    const f = `${CHIQ}/${nom}-${(y.replace(/[/?=]+/g, '_').replace(/^_|_$/g, '') || 'bosh')}.png`;
    // fullPage o'rniga oyna balandligini sahifaga moslaymiz: fullPage ekran emulyatsiyasi kenglikni o'zgartirib, chap menyuni «tor» holatga o'tkazardi
    const bo = Math.min(8000, await p.evaluate(() => document.documentElement.scrollHeight));
    await p.setViewportSize({ width: vp.width, height: Math.max(vp.height, bo) });
    await p.waitForTimeout(400);
    await p.screenshot({ path: f });
    await p.setViewportSize(vp);
  }
  await ctx.close();
}
await b.close();
console.log(xatolar ? `${xatolar} ta xato` : 'Xato yo‘q');
process.exit(xatolar ? 1 : 0);
