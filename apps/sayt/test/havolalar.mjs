// Havola tekshiruvi (N8): har sahifadagi har ichki havolani ochadi, ochilgan sahifa sarlavhasini yozadi.
// «Sahifa topilmadi», bo'sh sahifa yoki konsol xatosi — xato. Natija: test/havolalar-natija.tsv
// node test/havolalar.mjs [baza] [kirgan=1]
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';

const [BAZA = 'http://localhost:5173', KIRGAN = '1'] = process.argv.slice(2);
const BOSH = ['/', '/sertifikat', '/fanlar', '/fanlar/jh', '/dars', '/oyinlar', '/kurslar', '/studiya', '/profil', '/qidiruv?q=jinoyat', '/tariflar', '/yordam'];
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
if (KIRGAN === '1') await ctx.addInitScript(() => localStorage.setItem('dy_web', 'SOXTA'));
const p = await ctx.newPage();
let xatoMatn = [];
p.on('pageerror', e => xatoMatn.push(e.message));
const sarlavha = async () => {
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(150);
  return p.evaluate(() => (document.querySelector('main h1')?.textContent || document.title || '').trim().replace(/\s+/g, ' '));
};
const qatorlar = [['sahifa', 'havola matni', 'href', 'ochilgan sarlavha', 'holat']];
const korilgan = new Set();
for (const s of BOSH) {
  await p.goto(BAZA + s);
  await sarlavha();
  const L = await p.evaluate(() =>
    [...document.querySelectorAll('a[href]')]
      .map(a => ({ t: (a.getAttribute('aria-label') || a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60), h: a.getAttribute('href') }))
      .filter(x => x.h.startsWith('/') && !x.h.startsWith('//')),
  );
  for (const { t, h } of L) {
    const k = s + '|' + h + '|' + t;
    if (korilgan.has(k)) continue;
    korilgan.add(k);
    xatoMatn = [];
    let natija = '', holat = 'ok';
    try {
      const r = await p.goto(BAZA + h);
      natija = await sarlavha();
      if (/topilmadi/i.test(natija)) holat = '404';
      else if (!natija) holat = 'bo‘sh';
      else if (xatoMatn.length) holat = 'JS: ' + xatoMatn[0];
      else if (r && r.status() >= 400) holat = 'HTTP ' + r.status();
    } catch (e) {
      holat = 'xato: ' + e.message.split('\n')[0];
    }
    qatorlar.push([s, t, h, natija, holat]);
  }
}
await b.close();
writeFileSync(new URL('./havolalar-natija.tsv', import.meta.url), qatorlar.map(r => r.join('\t')).join('\n'));
const yomon = qatorlar.slice(1).filter(r => r[4] !== 'ok');
console.log(`${qatorlar.length - 1} ta havola, ${yomon.length} ta muammo`);
for (const r of yomon) console.log(r.join(' | '));
