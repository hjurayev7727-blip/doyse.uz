// Vizual darvoza: har sahifa × rol × ekran. Surat bazaviy suratdan 0,2% dan ko'p farq qilsa — yiqiladi.
// JS xatolari ham bazaga yoziladi (*.xato.txt): yangi xato paydo bo'lsa — yiqiladi.
import { test, expect, chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ROLLAR, SESSIYA_FAYL } from './kirish.mjs';

// V.* ko'rinishlari (route() kaliti). Parametrli sahifalar (o/<id>, u/<id>) — keyingi bosqichda.
const SAHIFALAR = [
  'home',
  'fanlar',
  'kashf',
  'talaba',
  'abituriyent',
  'akademiya',
  'kurs',
  'darslar',
  'dars',
  'video',
  'konspekt',
  'kazus',
  'sim',
  'yozma',
  'hj',
  'reyting',
  'duel',
  'arena',
  'musobaqa',
  'live',
  'profil',
  'my',
  'nishonlar',
  'daraja',
  'sertifikat',
  'xabarlar',
  'taklif',
  'vazifa',
  'narx',
  'narxlar',
  'dokon',
  'doyse',
  'aplus',
  'ustoz',
  'ustozlar',
  'sinf',
  'seminar',
  'pult',
  'nazorat',
  'creator',
  'yarat',
  'metodika',
  'ekspert',
  'boshlash',
  'yordam',
]; // admin: 18.11 dan admin.doyse.uz ga yo'naltiriladi (sayt tashqarisi)
// telefonda faqat asosiy oqimlar (Mini App o'xshash ekranlar)
const TELEFON = ['home', 'fanlar', 'talaba', 'kurs', 'dars', 'reyting', 'profil', 'narx', 'ustoz', 'sinf'];
const EKRAN = { kompyuter: { width: 1366, height: 860 }, telefon: { width: 390, height: 844 } };
const SOAT = new Date('2026-11-18T10:00:00+05:00'); // salom sahnasi, «bugun» va taymerlar har yurishda bir xil

// Server har ochilishda boshqa tartibda beradigan bloklar: o'lchami qotiriladi, ichi yashiriladi (surat barqaror, joylashuv tekshiriladi)
const BEQAROR =
  '#kons{height:240px!important;overflow:hidden!important;visibility:hidden!important}' +
  '#mdl.on *{visibility:hidden!important}'; // kirish oynasi: har ochilishda yangi kod va QR — oyna o'lchami tekshiriladi, ichi emas   // v19: Notes — /api oyin elementlari aralash keladi

const sessiya = rol => JSON.parse(readFileSync(SESSIYA_FAYL, 'utf8'))[rol];

export function rolTestlari(rol) {
  if (!(rol in ROLLAR)) throw new Error("noma'lum rol: " + rol);
  const holatlar = SAHIFALAR.map(s => [s, 'kompyuter']);
  if (rol === 'mehmon' || rol === 'talaba') for (const s of TELEFON) holatlar.push([s, 'telefon']);
  for (const [sahifa, ekran] of holatlar) bitta(rol, sahifa, ekran);
}

function bitta(rol, sahifa, ekran) {
  const nom = `${rol}--${sahifa}--${ekran}`;
  test(nom, async () => {
    // har test o'z Chrome'i: umumiy brauzer ~100 testdan keyin xotira yig'ib o'lardi va worker cheksiz kutib qolardi (18.11)
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
      const mobil = ekran === 'telefon';
      const ctx = await browser.newContext({
        viewport: EKRAN[ekran],
        isMobile: mobil,
        hasTouch: mobil,
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      });
      const page = await ctx.newPage();
      await page.clock.setFixedTime(SOAT);
      const tok = sessiya(rol);
      await page.addInitScript(t => {
        let x = 42;
        Math.random = () => ((x = (x * 16807) % 2147483647) - 1) / 2147483646; // tasodifiy tartib (aralash savollar) qotiriladi
        try {
          localStorage.clear();
          if (t) localStorage.setItem('dy_web', t);
          localStorage.setItem('ab_intro', '1');
        } catch (e) {} // ab_intro: bir martalik tanishtiruv oynasi (abit.js) — vaqtga qarab chiqib-chiqmasdi
      }, tok);
      const xatolar = [];
      page.on('pageerror', e => xatolar.push(String(e.message).split('\n')[0]));
      await page.goto('/#/' + (sahifa === 'home' ? '' : sahifa), { waitUntil: 'networkidle' });
      // kirgan rol: server lahzalik «slow» bersa sayt mehmon rejimiga tushib, 3 s dan keyin qayta urinadi (real.js boot) — sessiya tiklanishini kutamiz
      // (guest o'zgaruvchisi minify'da nomini yo'qotadi — sarlavhadagi «Kirish» tugmasi yo'qolishini kutamiz)
      if (tok)
        await page.waitForFunction(
          () => {
            const h = document.querySelector('header,[role=banner]');
            return h && !/(^|\s)Kirish(\s|$)/.test(h.innerText);
          },
          null,
          { timeout: 20_000 },
        );
      await page.addStyleTag({
        content:
          '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' +
          BEQAROR,
      });
      await page.evaluate(() => document.fonts.ready);
      // Sahifa barqarorlashguncha: boot() ma'lumot kelgach qayta chizadi (rasmlar yana loading=lazy bo'lib qaytadi), notes/slaydlar kech keladi.
      // Shuning uchun: tinchlik → oynani butun sahifa balandligiga cho'zish (hamma rasm ko'rinishda yuklanadi) → rasmlar dekodi → yana tinchlik.
      const tinch = () =>
        page.evaluate(async () => {
          const iz = () =>
            document.body.scrollHeight +
            ':' +
            document.body.innerText.length +
            ':' +
            document.images.length +
            ':' +
            [...document.images].filter(i => i.complete).length;
          let old = '',
            t = 0;
          for (let i = 0; i < 60 && t < 4; i++) {
            await new Promise(r => setTimeout(r, 250));
            const v = iz();
            t = v === old ? t + 1 : 0;
            old = v;
          }
        });
      await page.waitForLoadState('networkidle');
      await tinch();
      // Lahzalik server xatosi (lokal worker yuk ostida «Yuklanmadi», A+ sinov serveri) — bu sahifa holati emas: 2 martagacha qayta yuklaymiz
      for (
        let u = 0;
        u < 2 && (await page.evaluate(() => /yuklanmadi|bog‘lanib bo‘lmadi/i.test(document.body.innerText)));
        u++
      ) {
        await page.waitForTimeout(3000);
        await page.reload({ waitUntil: 'networkidle' });
        await page.addStyleTag({
          content:
            '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' +
            BEQAROR,
        });
        await tinch();
      }
      const bo = await page.evaluate(() => Math.min(6000, document.documentElement.scrollHeight));
      await page.setViewportSize({ width: EKRAN[ekran].width, height: Math.max(EKRAN[ekran].height, bo) });
      await page.evaluate(async () => {
        document.querySelectorAll('img').forEach(i => {
          i.loading = 'eager';
        });
        await Promise.all(
          [...document.images].map(i =>
            (i.complete
              ? Promise.resolve()
              : new Promise(r => {
                  i.onload = i.onerror = r;
                  setTimeout(r, 8000);
                })
            ).then(() => i.decode?.().catch(() => {})),
          ),
        );
      });
      await page.waitForLoadState('networkidle');
      await tinch();
      await page.setViewportSize(EKRAN[ekran]); // surat asl ekran kengligi/balandligida, fullPage bilan
      await tinch();
      // mehmon Boshdan boshqa manzilda Bosh + kirish oynasini ko'radi: faqat ekran (pastdagi aylantirishga bog'liq sahnalar tasodifiy holatda qoladi)
      await expect(page).toHaveScreenshot(nom + '.png', { fullPage: !(rol === 'mehmon' && sahifa !== 'home') });
      expect([...new Set(xatolar)].sort().join('\n') + '\n').toMatchSnapshot(nom + '.xato.txt');
      await ctx.close();
    } finally {
      await browser.close().catch(() => {});
    }
  });
}
