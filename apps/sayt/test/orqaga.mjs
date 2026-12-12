// K1–K17 (12.12): har ichki sahifada orqaga strelkasi bormi, bosilganda kutilgan joyga qaytadimi, tablar joyni eslaydimi.
// node test/orqaga.mjs [baza]   (CHROME=... brauzer yo'li)
import { chromium } from 'playwright-core';

const BAZA = process.argv[2] || 'http://localhost:5173';
const ICHKI = ['/sertifikat/qonun?id=kons', '/sertifikat/sinov', '/sertifikat/kunlik', '/fanlar/jh', '/fanlar/jh/mavzu/m01', '/dars/material', '/oyinlar/blits', '/kurslar/ai-yurist', '/studiya/yarat?tur=quiz', '/studiya/darslar', '/qidiruv?q=jinoyat', '/kod', '/tariflar'];
// P6 (12.12): yonma-yon tablar (Hamyon · Do'kon · Bozor · Auksion) — strelka yo'q. P23: kompyuterda kabinet = yon menyu + yo'l, strelka yo'q
const KAB = ['/kabinet/natijalar', '/kabinet/sozlamalar', '/kabinet/vazifalar'];
const ILDIZ = ['/coin/shop', '/coin/auksion', '/', '/sertifikat', '/sertifikat/qonunlar', '/fanlar', '/dars', '/dars/guruh', '/chat', '/oyinlar', '/studiya', '/kabinet', '/coin'];
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
let xato = 0;
const yomon = (...m) => (xato++, console.log('✗', ...m));
for (const [nom, vp] of [['tel', { width: 390, height: 844 }], ['komp', { width: 1440, height: 900 }]]) {
  const c = await b.newContext({ viewport: vp });
  await c.addInitScript(() => localStorage.setItem('dy_web', 'SOXTA'));
  const p = await c.newPage();
  const strelka = () => p.locator('.yuqori__orqaga:visible');
  for (const u of ICHKI) {
    await p.goto(BAZA + u);
    await p.waitForTimeout(700);
    if (!(await strelka().count())) yomon(nom, u, 'strelka yo‘q');
  }
  for (const u of KAB) {
    await p.goto(BAZA + u);
    await p.waitForTimeout(700);
    if (nom === 'tel' ? !(await strelka().count()) : await strelka().count()) yomon(nom, u, nom === 'tel' ? 'strelka yo‘q' : 'kompyuterda kabinetda strelka bo‘lmasligi kerak');
  }
  for (const u of ILDIZ) {
    await p.goto(BAZA + u);
    await p.waitForTimeout(500);
    if (await strelka().count()) yomon(nom, u, 'bo‘lim boshida strelka bo‘lmasligi kerak');
  }
  // K2: tashqi havoladan kirilgan — ota bo'limga
  await p.goto(BAZA + '/fanlar/jh/mavzu/m01');
  await p.waitForTimeout(700);
  await strelka().click();
  await p.waitForTimeout(700);
  if (new URL(p.url()).pathname !== '/fanlar/jh') yomon(nom, 'tashqi kirish: ota bo‘lim o‘rniga', p.url());
  // K2 + K17: ichkaridan kirilgan — oldingi sahifaga, surilgan joyiga
  // Z4 (12.12): qonun qatori endi oyna ochadi — ichki o'tish GIPER kunlari ro'yxatidan tekshiriladi
  await p.goto(BAZA + '/sertifikat/giper');
  await p.waitForTimeout(800);
  const hav = p.locator('main a[href*="/sertifikat/giper/"]').nth(8);
  await hav.scrollIntoViewIfNeeded();
  const href = await hav.getAttribute('href');
  const y0 = (await hav.boundingBox()).y; // ekrandagi o'rni (rasm yuklanib siljisa ham ko'rinadigan joy muhim)
  await hav.evaluate(e => e.click()); // Playwright o'zi surmasin (pastki panel to'sganda u sahifani suradi)
  await p.waitForTimeout(800);
  await strelka().click();
  await p.waitForTimeout(900);
  await p.waitForTimeout(600);
  const y1 = (await p.locator(`main a[href="${href}"]`).first().boundingBox())?.y ?? -999;
  if (new URL(p.url()).pathname !== '/sertifikat/giper') yomon(nom, 'ichki qaytish', p.url());
  if (Math.abs(y1 - y0) > 40) yomon(nom, 'surilgan joy saqlanmadi', y0, '→', y1);
  // K5: tab oxirgi joyni eslaydi (telefon tablari)
  if (nom === 'tel') {
    // K16: ichki sahifada tablar yashirin
    await p.goto(BAZA + '/sertifikat/qonun?id=kons');
    await p.waitForTimeout(700);
    if (await p.locator('.tablar:visible').count()) yomon(nom, 'ichki sahifada tablar ko‘rinyapti');
    // K5: tab oxirgi joyni eslaydi — bo'lim ichidagi yonma-yon tab (tablar ko'rinadi)
    await p.goto(BAZA + '/sertifikat');
    await p.waitForTimeout(500);
    await p.locator('main nav a[href="/sertifikat/qonunlar"]').first().click();
    await p.waitForTimeout(700);
    await p.locator('.tab[data-url="/fanlar"]').click();
    await p.waitForTimeout(700);
    await p.locator('.tab[data-url="/sertifikat"]').click();
    await p.waitForTimeout(700);
    if (!p.url().includes('/sertifikat/qonunlar')) yomon(nom, 'tab joyni eslamadi', p.url());
    await p.locator('.tab[data-url="/sertifikat"]').click();
    await p.waitForTimeout(700);
    if (new URL(p.url()).pathname !== '/sertifikat') yomon(nom, 'faol tab boshiga qaytarmadi', p.url());
  }
  await c.close();
}
await b.close();
console.log(xato ? `${xato} ta muammo` : 'Orqaga testi: hammasi joyida');
process.exit(xato ? 1 : 0);
