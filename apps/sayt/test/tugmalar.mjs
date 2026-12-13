// Q42 (12.12): har relizda «har tugma» avtotesti — har sahifadagi har ko'rinadigan tugmani bosadi (telefon va kompyuter),
// sahifa xatosi (pageerror) yoki konsol xatosi chiqsa yiqiladi. Xavfli/tashqi tugmalar (chiqish, o'chirish, to'lov) bosilmaydi.
// node test/tugmalar.mjs [baza=http://localhost:5173]   (soxta API: npm run soxta-api, sayt: npx vite)
import { chromium } from 'playwright-core';

const [BAZA = 'http://localhost:5173'] = process.argv.slice(2);
const YOLLAR = process.env.TUGMA_YOL ? process.env.TUGMA_YOL.split(',') : ['/', '/sertifikat', '/fanlar', '/fanlar/jh', '/dars', '/oyinlar', '/oyinlar?t=yakka', '/oyinlar?t=musobaqa', '/kurslar', '/studiya', '/chat', '/kabinet', '/kabinet/natijalar', '/kabinet/vazifalar', '/coin', '/coin/yuborish', '/duel', '/kod', '/tariflar', '/qidiruv?q=jinoyat', '/studiya/yarat', '/studiya?tab=kutubxona', '/studiya/pult', '/studiya/natija/run00001', '/studiya/darslar', '/u/kut00001'];
const XAVFLI = /chiqish|o['‘’]chir|bloklash|to['‘’]lov|sotib|payme|click|stripe|yuborish$|tasdiqlash|yakunlash|tark etish|obuna/i;
const OLCHAM = { telefon: { width: 390, height: 844 }, kompyuter: { width: 1440, height: 900 } };
const MAKS = Number(process.env.TUGMA_MAKS || 25); // bir sahifada ko'pi bilan
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
let xato = 0;
let bosildi = 0;
for (const [nom, vp] of Object.entries(OLCHAM).filter(([n]) => !process.env.TUGMA_OLCHAM || n === process.env.TUGMA_OLCHAM)) {
  const ctx = await b.newContext({ viewport: vp, isMobile: nom === 'telefon', hasTouch: nom === 'telefon' });
  await ctx.addInitScript(() => {
    localStorage.setItem('dy_web', 'SOXTA');
    window.confirm = () => false; // tasdiq oynalari — «yo'q»
    window.alert = () => {};
  });
  const p = await ctx.newPage();
  let joriy = '';
  p.on('pageerror', e => (xato++, console.log(`✗ [${nom}] ${joriy} — ${e.message}`)));
  p.on('console', m => m.type() === 'error' && !/Failed to load resource|net::|favicon|ERR_/.test(m.text()) && (xato++, console.log(`✗ [${nom}] ${joriy} konsol: ${m.text().slice(0, 200)}`)));
  for (const y of YOLLAR) {
    await p.goto(BAZA + y, { waitUntil: 'load', timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(900);
    const soni = await p.locator('main button:visible').count();
    for (let i = 0; i < Math.min(soni, MAKS); i++) {
      if (!p.url().startsWith(BAZA + y.split('?')[0])) {
        await p.goto(BAZA + y, { waitUntil: 'load', timeout: 15000 }).catch(() => {});
        await p.waitForTimeout(300);
      }
      const t = p.locator('main button:visible').nth(i);
      const matn = ((await t.innerText().catch(() => '')) + ' ' + ((await t.getAttribute('aria-label').catch(() => '')) || '')).trim();
      if (XAVFLI.test(matn) || (await t.isDisabled().catch(() => true))) continue;
      joriy = `${y} «${matn.slice(0, 40)}»`;
      await t.click({ timeout: 2000, trial: false }).catch(() => {});
      bosildi++;
      await p.waitForTimeout(250);
      await p.keyboard.press('Escape').catch(() => {});
      for (const d of await p.locator('dialog[open]').all()) await d.evaluate(x => x.close()).catch(() => {});
    }
  }
  await ctx.close();
}
await b.close();
console.log(`tugmalar: ${bosildi} ta tugma bosildi, ${xato} ta xato`);
process.exit(xato ? 1 : 0);
