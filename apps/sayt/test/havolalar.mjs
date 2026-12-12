// Havola tekshiruvi (N8): har sahifadagi har ichki havolani ochadi, ochilgan sahifa sarlavhasini yozadi.
// «Sahifa topilmadi», bo'sh sahifa yoki konsol xatosi — xato. Natija: test/havolalar-natija.tsv
// node test/havolalar.mjs [baza] [kirgan=1]
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';

const [BAZA = 'http://localhost:5173', KIRGAN = '1'] = process.argv.slice(2);
const BOSH = process.env.SAHIFALAR ? process.env.SAHIFALAR.split(',') : ['/', '/sertifikat', '/sertifikat/qonunlar', '/sertifikat/testlar', '/sertifikat/natija', '/sertifikat/kunlik', '/fanlar', '/fanlar/jh', '/fanlar/jh/mashq', '/fanlar/jh/oyinlar', '/fanlar/jh/mavzu/m01', '/dars', '/dars/guruh', '/oyinlar', '/oyinlar?tab=tur', '/oyinlar/blits', '/kurslar', '/kurslar/ai-yurist', '/studiya', '/kabinet', '/kabinet/natijalar', '/kabinet/sozlamalar', '/coin', '/coin/shop', '/chat', '/ustoz', '/qidiruv?q=jinoyat', '/tariflar', '/yordam'];
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
if (KIRGAN === '1') await ctx.addInitScript(() => localStorage.setItem('dy_web', 'SOXTA'));
const p = await ctx.newPage();
let xatoMatn = [];
p.on('pageerror', e => xatoMatn.push(e.message));
const sarlavha = async () => {
  await p.waitForLoadState('networkidle', { timeout: 2500 }).catch(() => {});
  await p.waitForTimeout(150);
  return p.evaluate(() => (document.querySelector('main h1')?.textContent || document.title || '').trim().replace(/\s+/g, ' '));
};
const qatorlar = [['sahifa', 'havola matni', 'href', 'ochilgan sarlavha', 'holat']];
const korilgan = new Set();
const kesh = new Map(); // bir xil href bir marta ochiladi
for (const s of BOSH) {
  await p.goto(BAZA + s);
  await sarlavha();
  const L = await p.evaluate(() =>
    [...document.querySelectorAll('a[href]')]
      .map(a => ({ t: (a.getAttribute('aria-label') || a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60), h: a.getAttribute('href'), m: !!a.closest('main') && !a.matches('[aria-current],[aria-selected=true],.faol') }))
      .filter(x => x.h.startsWith('/') && !x.h.startsWith('//')),
  );
  for (const { t, h, m } of L) {
    const k = s + '|' + h + '|' + t;
    if (korilgan.has(k)) continue;
    korilgan.add(k);
    xatoMatn = [];
    let natija = '', holat = 'ok';
    const u1 = new URL(BAZA + h), u0 = new URL(BAZA + s);
    if (m && u1.pathname === u0.pathname && u1.search === u0.search && !u1.hash) { qatorlar.push([s, t, h, '', 'halqa: o‘ziga qaytadi']); continue; }
    if (kesh.has(h)) { const [n0, h0] = kesh.get(h); qatorlar.push([s, t, h, n0, h0]); continue; }
    try {
      const r = await p.goto(BAZA + h);
      natija = await sarlavha();
      if (h.startsWith('/oyna/')) {
        // N2: eski dvigatel — ichidagi hash yo'li mavjud ko'rinishga tushdimi (aks holda eski ilova bosh sahifaga qaytadi)
        await p.waitForTimeout(1500);
        const fr = p.frames()[1];
        const ich = fr ? await fr.evaluate(() => { const k = (location.hash.replace(/^#\/?/, '').split('/')[0]) || 'home'; return { k, bor: typeof V === 'object' ? !!V[k] || k === 'o' : null, t: (document.querySelector('#vw')?.innerText || '').trim().slice(0, 60) }; }).catch(e => ({ xato: e.message })) : null;
        natija = (natija || '') + ' ⟶ ' + (ich ? (ich.xato || ich.k + ': ' + ich.t.replace(/\s+/g, ' ')) : 'iframe yo‘q');
        if (!ich || ich.xato || ich.bor === false) holat = 'dvigatel yo‘li yo‘q';
      } else if (new URL(BAZA + h).pathname === new URL(BAZA + s).pathname && !/^\/(dars|sertifikat|fanlar|kurslar|studiya|ustoz|qidiruv|yordam|profil|oyinlar)?(\/|$)/.test(h)) holat = 'o‘ziga qaytadi'; // menyu bandi o'z sahifasida — normal
      // H17 (12.12): sahifa ichidagi karta/tugma o'sha sahifaning o'ziga olib borsa — «halqa» (Sultan: Dars/Studiya ichma-ich)
      if (/topilmadi/i.test(natija)) holat = '404';
      else if (!natija) holat = 'bo‘sh';
      else if (xatoMatn.length) holat = 'JS: ' + xatoMatn[0];
      else if (r && r.status() >= 400) holat = 'HTTP ' + r.status();
    } catch (e) {
      holat = 'xato: ' + e.message.split('\n')[0];
    }
    if (holat !== 'o‘ziga qaytadi') kesh.set(h, [natija, holat]);
    qatorlar.push([s, t, h, natija, holat]);
  }
}
await b.close();
writeFileSync(new URL('./havolalar-natija.tsv', import.meta.url), qatorlar.map(r => r.join('\t')).join('\n'));
const yomon = qatorlar.slice(1).filter(r => r[4] !== 'ok');
console.log(`${qatorlar.length - 1} ta havola, ${yomon.length} ta muammo`);
for (const r of yomon) console.log(r.join(' | '));
