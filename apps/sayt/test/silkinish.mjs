// D15 (15.12): jonli doska silkinish avtotesti — har rejimda xona ochiladi, 14 bot qo'shiladi;
// lobbyda mavjud avatar 2 pikseldan ko'p siljisa, telefon kutish ekrani qayta chizilsa yoki doska ekrandan oshsa (scroll) — yiqiladi.
// node test/silkinish.mjs [baza=http://localhost:5173]   (soxta API: npm run soxta-api, sayt: npx vite)
import { chromium } from 'playwright-core';

const [BAZA = 'http://localhost:5173'] = process.argv.slice(2);
const REJIM = ['Birga', 'O‘z tezligida', 'Savol taxtasi', 'Dars doskasi', 'O‘yinlar zanjiri'];
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
let xato = 0;
const olch = () => {
  window.__m = { siljish: 0, tasha: 0 };
  const old = new Map();
  const tick = () => {
    for (const el of document.querySelectorAll('.ds-o')) {
      const r = el.getBoundingClientRect();
      const n = el.querySelector('.ds-o__n')?.textContent;
      const o = old.get(n);
      if (o && !el.classList.contains('ds-o--yangi')) window.__m.siljish = Math.max(window.__m.siljish, Math.hypot(r.left - o.x, r.top - o.y, r.width - o.w));
      old.set(n, { x: r.left, y: r.top, w: r.width });
    }
    if (document.querySelector('.ds-lobby, .ds-ikki, .dg')) {
      const t = document.documentElement.scrollHeight - innerHeight;
      if (t > window.__m.tasha) ((window.__m.tasha = t), (window.__m.qayer = JSON.stringify([...document.body.children].map(e => [e.tagName + '.' + String(e.className).slice(0, 30), Math.round(e.getBoundingClientRect().top), Math.round(e.getBoundingClientRect().bottom)]))));
    }
    requestAnimationFrame(tick);
  };
  tick();
};
for (const rj of REJIM) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => localStorage.setItem('dy_web', 'SOXTA'));
  const p = await ctx.newPage();
  p.on('pageerror', e => (xato++, console.log(`✗ ${rj}: ${e.message}`)));
  await p.goto(BAZA + '/jonli/yangi', { waitUntil: 'networkidle' });
  await p.waitForTimeout(600);
  for (let i = 0; i < 3; i++) await p.locator('.jy-mavzu').nth(i).click();
  await p.locator('.jy-rejim', { hasText: rj }).click();
  await p.locator('.jy-pastki button').click();
  await p.waitForURL(/doska\/\d{6}/);
  await p.waitForSelector('.jl-doska .ds-lobby');
  await p.waitForTimeout(1200); // sahifa uslublari yuklanib bo'lsin (birinchi chizish o'lchanmaydi)
  const kod = p.url().match(/(\d{6})/)[1];
  await p.evaluate(olch);
  // telefon: kutish ekrani o'yinchilar qo'shilganda qayta chizilmasin
  const t = await b.newContext({ viewport: { width: 390, height: 844 } });
  await t.addInitScript(() => localStorage.setItem('dy_web', 'TELEFON1'));
  const q = await t.newPage();
  await q.goto(BAZA + '/jonli/' + kod, { waitUntil: 'networkidle' });
  await q.waitForSelector('.jl-kut-son', { timeout: 15000 }).catch(() => {});
  await q.evaluate(() => {
    window.__r = 0;
    const m = document.querySelector('.jl-xabar')?.parentNode;
    if (m) new MutationObserver(r => r.forEach(x => (window.__r += x.removedNodes.length))).observe(m, { childList: true });
  });
  await p.waitForTimeout(9000);
  const r = await q.evaluate(() => window.__r); // boshlangandan keyin telefon ekrani almashishi tabiiy
  await p.locator('.jl-boshqaruv .btn', { hasText: 'Boshlash' }).click();
  await p.waitForTimeout(5000);
  const m = await p.evaluate(() => window.__m);
  if (process.env.SABAB) console.log(await p.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().bottom > innerHeight + 2 && getComputedStyle(e).position !== 'fixed').slice(0, 6).map(e => e.className + ' ' + Math.round(e.getBoundingClientRect().bottom))));
  const ok = m.siljish <= 2 && m.tasha <= 2 && r === 0;
  if (!ok) xato++;
  console.log(`${ok ? '✓' : '✗'} ${rj}: avatar siljishi ${m.siljish.toFixed(1)} px, ekrandan oshish ${m.tasha} px ${process.env.SABAB ? m.qayer : ''}, telefon qayta chizildi ${r}`);
  await ctx.close();
  await t.close();
}
await b.close();
console.log(xato ? `\n${xato} ta xato` : '\nSilkinish yo‘q, doska ekranga sig‘adi.');
process.exit(xato ? 1 : 0);
