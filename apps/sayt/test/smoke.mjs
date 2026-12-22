// P8 (16.12): deploydan oldingi majburiy tekshiruv — yig'ilgan dist haqiqiy brauzerda, soxta API bilan (ci.yml; yiqilsa deploy.yml chiqarmaydi).
// Tekshiradi (375 va 1440 px): asosiy marshrutlar ochiladi, konsol/sahifa xatosi yo'q, dist'da yo'q fayl so'ralmaydi, gorizontal surilish yo'q,
// ichki havolalar «Sahifa topilmadi»ga tushmaydi, har /oyin/<id> (o'zi boshlanadi) va mashq birinchi savolgacha boshlanadi.
//   node test/smoke.mjs                 — shu papkadagi dist (avval npm run build)
//   DIST=<yo'l> node test/smoke.mjs     — boshqa papkadagi build (katalog va soxta API ham o'sha papkadan olinadi)
//   CHROME=<yo'l>                       — brauzer; berilmasa Playwright chromium'i, lokalda puppeteer keshidagi headless-shell
//   PAR=3                           — bir vaqtda nechta brauzer (CI da 3, lokalda 1)
//   FAQAT=sahifa,havola,oyin,mashq,telegram — faqat shu bo'limlar
// 17.12: 375 px da «ustma-ust» (tugma ustida boshqa element, pastki tablar oxirgi tugmani yopishi) va Telegram tungi rejimi ham tekshiriladi.
//   YOL=/kod,/oyin/mill             — faqat shu manzillar
// Port ochilmaydi: fayllar ham, API ham Playwright route orqali beriladi.
import { chromium } from 'playwright-core';
import http from 'node:http';
import { registerHooks, syncBuiltinESMExports } from 'node:module';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Readable } from 'node:stream';

const OZIM = resolve(import.meta.dirname, '..');
const DIST = resolve(process.env.DIST || join(OZIM, 'dist'));
if (!existsSync(join(DIST, 'index.html'))) {
  console.error(`✗ build topilmadi: ${DIST} — avval «npm run build»`);
  process.exit(1);
}
const SAYT = existsSync(join(DIST, '../src/data/katalog.js')) && existsSync(join(DIST, '../test/soxta-api.mjs')) ? resolve(DIST, '..') : OZIM;
const modul = (f, q = '') => import(pathToFileURL(join(SAYT, f)).href + q);
const FAQAT = process.env.FAQAT?.split(',');
const kerak = b => !FAQAT || FAQAT.includes(b);
const YOL = process.env.YOL?.split(',');
const tanla = y => !YOL || YOL.includes(y);

/* ---------- soxta API (test/soxta-api.mjs) — portsiz: createServer'ga berilgan ishlovchi to'g'ridan-to'g'ri chaqiriladi ---------- */
registerHooks({ resolve: (s, c, next) => (s.startsWith('cloudflare:') ? { url: 'data:text/javascript,export class DurableObject{}', shortCircuit: true } : next(s, c)) });
const API = {};
const aslServer = http.createServer;
for (const rol of ['mehmon', 'talaba', 'ustoz']) {
  process.env.SOXTA_ROL = rol;
  http.createServer = f => ((API[rol] = f), { listen() {} });
  syncBuiltinESMExports();
  await modul('test/soxta-api.mjs', '?rol=' + rol); // rol modul yuklanganda o'qiladi — har rolga alohida nusxa
}
http.createServer = aslServer;
syncBuiltinESMExports();
const notanish = new Set(); // soxta API bilmaydigan amallar (yangi endpoint qo'shilgan bo'lsa ko'rinsin)
const apiSorov = (rol, q) =>
  new Promise((ok, yoq) => {
    const u = new URL(q.url());
    const tana = q.postDataBuffer();
    const req = Object.assign(Readable.from(tana ? [tana] : []), { method: q.method(), url: u.pathname + u.search, headers: q.headers() });
    let status = 200;
    let headers = {};
    const res = {
      writeHead: (s, h = {}) => ((status = s), (headers = Object.fromEntries(Object.entries(h).map(([k, v]) => [k, String(v)]))), res),
      end: (b = '') => {
        if (/"err":"unknown"/.test(String(b))) notanish.add(q.method() === 'GET' ? 'GET ' + (u.searchParams.get('action') || u.pathname) : (JSON.parse(tana || '{}').a ?? '?'));
        ok({ status, headers, body: Buffer.isBuffer(b) ? b : Buffer.from(String(b)) });
      },
    };
    Promise.resolve(API[rol](req, res)).catch(yoq);
  });

/* ---------- marshrutlar ---------- */
const { MEXANIKA, MASHQLAR, MEX_TALAB } = await modul('src/data/katalog.js');
const { oyinList } = await modul('../api/src/sayt.mjs');
const TURLAR = [...readFileSync(join(SAYT, 'src/pages/studiya.js'), 'utf8').match(/const TURLAR = \[([\s\S]*?)\n\];/)[1].matchAll(/\bid: '(\w+)'/g)].map(m => m[1]);
if (TURLAR.length < 2 || MEXANIKA.length < 2) throw new Error('smoke: Studiya turlari yoki o‘yin katalogi o‘qilmadi');
const YOLLAR = [
  '/', '/sertifikat', '/sertifikat/kunlik', '/sertifikat/sinov', '/sertifikat/testlar', '/sertifikat/qonunlar', '/sertifikat/chempionat',
  '/fanlar', '/fanlar/jh', '/fanlar/jh/mashq', '/fanlar/jh/oyinlar', '/fanlar/jh/mavzu/m01', '/dars', '/kurslar', '/kurslar/ai-yurist',
  '/oyinlar', ...['yakka', 'sinf', 'musobaqa', 'mavzu'].map(t => '/oyinlar?t=' + t), ...MASHQLAR.map(x => '/oyinlar/' + x.id),
  '/studiya', ...TURLAR.map(t => '/studiya?tur=' + t), ...['mening', 'kutubxona', 'natijalar'].map(t => '/studiya?tab=' + t), '/studiya/yarat', '/studiya/darslar',
  '/kod', '/kirish', '/tariflar', '/duel', '/musobaqa', '/kazus', '/kartochka', '/chat', '/kabinet', '/yordam',
].filter(tanla);
// spec P1.5: mashq manzillari O'yinlardan chiqsa ham ishlayveradi
const MASHQ = ['/mashq/aqlli', '/mashq/diagnostika', '/mashq/bugun', '/mashq/blits', '/imtihon/fan', '/imtihon/sinov'].filter(tanla);
const OYIN = MEXANIKA.filter(o => tanla('/oyin/' + o.id));
const OLCHAM = { 375: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true }, 1440: { viewport: { width: 1440, height: 900 } } };

/* ---------- brauzer ---------- */
const LOKAL = '/Users/sultan/.cache/puppeteer/chrome-headless-shell/mac_arm-159.0.8154.59/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const yolB = process.env.CHROME || (existsSync(LOKAL) ? LOKAL : undefined);
// macOS: --single-process kontekst yopilganda butun brauzerni o'chiradi va har ishga tushish IOSurface limitini yeydi —
// shuning uchun bitta brauzer oxirigacha ishlatiladi, kontekstlar yopilmaydi, GPU o'chiq
const MAC = ['--single-process', '--no-zygote', '--disable-gpu', '--disable-gpu-compositing', '--disable-gpu-memory-buffer-compositor-resources', '--disable-gpu-rasterization', '--disable-software-rasterizer'];
let brauzer = null;
const ochish = () => (brauzer ||= chromium.launch({ executablePath: yolB, args: process.platform === 'darwin' ? MAC : [], timeout: 90000 }));
const yopish = async () => {
  const b = brauzer;
  brauzer = null;
  await (await b?.catch(() => null))?.close().catch(() => {});
};
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json' };
const ASOS = 'https://doyse.uz';
const faylmi = f => existsSync(f) && statSync(f).isFile();

const KESH = new Map();
const oqi = f => KESH.get(f) || (KESH.set(f, readFileSync(f)), KESH.get(f));

const xatolar = new Map(); // matn → qayerlarda chiqdi
const xato = (qayer, matn) => xatolar.set(matn, [...(xatolar.get(matn) || []), qayer]);

async function oyna(rol, en) {
  const b = await ochish();
  const c = await b.newContext({ ...OLCHAM[en], serviceWorkers: 'block', timezoneId: 'Asia/Tashkent', locale: 'uz-UZ' });
  await c.addInitScript(r => r !== 'mehmon' && localStorage.setItem('dy_web', 'SOXTA'), rol);
  const p = await c.newPage();
  p.setDefaultTimeout(30000);
  p.joriy = '';
  p.yop = () => p.goto(ASOS + '/robots.txt').catch(() => {}); // sahifa taymerlari to'xtaydi (about:blank'da localStorage yopiq)
  const qayer = () => `${p.joriy} [${rol}, ${en}px]`;
  let yolda = 0;
  let oxirgi = Date.now();
  await c.routeWebSocket(/.*/, ws => ws.close()); // jonli holat so'rov (polling) bilan ishlaydi
  await c.route('**/*', async r => {
    const q = r.request();
    const u = new URL(q.url());
    if (u.origin !== ASOS) return r.abort().catch(() => {}); // tashqi manzillar (Telegram, lex.uz) sinovda yopiq
    yolda++;
    try {
      if (u.pathname === '/api' || u.pathname.startsWith('/api/')) return await r.fulfill(await apiSorov(rol, q));
      const yol = decodeURIComponent(u.pathname);
      let f = join(DIST, yol);
      if (!faylmi(f)) {
        // Cloudflare yo'q faylga ham index.html beradi (SPA) — rasm/skript sinadi, lekin 200 ko'rinadi: shuning uchun bu yerda ushlanadi
        if (q.resourceType() !== 'document' && extname(yol)) {
          xato(qayer(), 'dist’da yo‘q fayl so‘raldi: ' + yol);
          return await r.fulfill({ status: 404, body: '' });
        }
        f = join(DIST, 'index.html');
      }
      await r.fulfill({ status: 200, headers: { 'content-type': TUR[extname(f)] || 'application/octet-stream' }, body: oqi(f) });
    } catch (e) {
      if (!/closed|already handled|Invalid InterceptionId/i.test(e.message)) xato(qayer(), 'so‘rov: ' + u.pathname + ' — ' + e.message.split('\n')[0]);
    } finally {
      yolda--;
      oxirgi = Date.now();
    }
  });
  p.on('pageerror', e => xato(qayer(), 'sahifa xatosi: ' + e.message.split('\n')[0]));
  // «Failed to load resource»: yo'q fayl yuqorida aniq nomi bilan yoziladi, qolgani — ataylab yopilgan tashqi manzil
  p.on('console', m => m.type() === 'error' && !/Failed to load resource|ERR_FAILED|WebSocket/.test(m.text()) && xato(qayer(), 'konsol: ' + m.text().split('\n')[0].slice(0, 300)));
  /** Sahifa chizilib, so'rovlar tinguncha kutadi. */
  p.tin = async () => {
    await p.waitForFunction(() => { const m = document.querySelector('#main'); return m?.firstChild && !m.hasAttribute('aria-busy'); });
    const chegara = Date.now() + 10000;
    while ((yolda > 0 || Date.now() - oxirgi < 120) && Date.now() < chegara) await p.waitForTimeout(40);
  };
  p.och = async y => {
    p.joriy = y;
    oxirgi = Date.now();
    await p.goto(ASOS + y, { waitUntil: 'load' });
    await p.tin();
  };
  /** Ilova ichida o'tish (to'liq yuklamasdan) — havolalarni tez tekshirish uchun. */
  p.ot = async y => {
    p.joriy = y;
    oxirgi = Date.now();
    await p.evaluate(u => (history.pushState({}, '', u), dispatchEvent(new PopStateEvent('popstate', { state: {} }))), y);
    await p.tin();
  };
  p.xato = matn => xato(qayer(), matn);
  p.holat = () =>
    p.evaluate(() => {
      const d = document.documentElement;
      const eni = d.clientWidth;
      const ortiq = Math.max(d.scrollWidth, document.body.scrollWidth) - eni;
      // chiqib turgan element: surilish sababini hisobotda ko'rsatish uchun
      const chiqqan = q => [...document.querySelectorAll(q)].filter(e => e.getBoundingClientRect().right > eni + 1).sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right)[0];
      const aybdor = ortiq > 1 && (chiqqan('#main *') || chiqqan('body *'));
      return { nom: document.title, matn: document.querySelector('#main')?.innerText.trim().length || 0, ortiq, aybdor: [aybdor?.parentElement?.parentElement, aybdor?.parentElement, aybdor].filter(Boolean).map(e => e.tagName.toLowerCase() + String(e.getAttribute('class') || '').trim().replace(/^(?=.)|\s+/g, '.')).join(' > ') };
    });
  p.tekshir = async () => {
    const s = await p.holat();
    if (/topilmadi/i.test(s.nom)) p.xato('«Sahifa topilmadi» ochildi');
    else if (s.matn < 20) p.xato('sahifa bo‘sh');
    if (s.ortiq > 1) p.xato(`gorizontal surilish +${s.ortiq}px (${s.aybdor})`);
    if (en === 375) for (const m of await p.ustma()) p.xato(m);
  };
  // 17.12 (Sultan karta 13/13): telefonda «ustma-ust» — tugma/havola boshqa narsa ostida qolgan; pastki tablar oxirgi tugmani yopgan
  p.ustma = () =>
    p.evaluate(async () => {
      const X = [];
      const nom = e => e.tagName.toLowerCase() + String(e.getAttribute('class') || '').trim().split(/\s+/).slice(0, 2).map(c => (c ? '.' + c : '')).join('');
      const yuqori = document.querySelector('.yuqori')?.getBoundingClientRect().bottom || 0;
      const tab = document.querySelector('.tablar');
      const tabR = tab && getComputedStyle(tab).display !== 'none' && tab.getBoundingClientRect().height ? tab.getBoundingClientRect() : null;
      // 18.12: pastga qotgan panel (test «Oldingi/Keyingi») ham tablar kabi — uning ostidagi narsa surib ko'riladi; panelning o'z tugmalari esa tekshiriladi
      const qotgan = [...document.querySelectorAll('.imt-pastki')].find(e => /fixed|sticky/.test(getComputedStyle(e).position) && Math.abs(e.getBoundingClientRect().bottom - innerHeight) < 2);
      const past = Math.min(tabR ? tabR.top : innerHeight, qotgan ? qotgan.getBoundingClientRect().top : innerHeight);
      const qopqoq = el => {
        const r = el.getBoundingClientRect();
        const chegara = qotgan?.contains(el) ? (tabR ? tabR.top : innerHeight) : past;
        if (r.width < 8 || r.height < 8 || r.top < yuqori + 2 || r.bottom > chegara - 2 || r.left < 0 || r.right > innerWidth) return null;
        const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (!t || el.contains(t) || t.contains(el) || t.closest('.pet, .maskot__pufak, .xabarnoma, [role=dialog], .toast')) return null;
        return t;
      };
      for (const el of document.querySelectorAll('#main a[href], #main button, #main input, #main select')) {
        if (el.closest('[hidden], details:not([open])') || getComputedStyle(el).visibility === 'hidden' || el.closest('[class*=karusel], [class*=lenta], .chat-doira')) continue;
        const t = qopqoq(el);
        if (t) X.push(`ustma-ust: ${nom(el)} «${(el.innerText || el.value || '').trim().slice(0, 24)}» ustida ${nom(t)}`);
        if (X.length >= 3) break;
      }
      // sahifa oxirigacha surilganda oxirgi tugma pastki tablar ostida qolmasin
      if (tabR) {
        scrollTo(0, document.documentElement.scrollHeight);
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const L = [...document.querySelectorAll('#main a[href], #main button')].filter(e => e.getBoundingClientRect().height > 8 && e.checkVisibility?.({ visibilityProperty: true }) !== false && !e.closest('[hidden], details:not([open])'));
        const oxirgi = L.sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom)[0];
        const tt = document.querySelector('.tablar').getBoundingClientRect().top;
        if (oxirgi && oxirgi.getBoundingClientRect().top + 8 > tt && getComputedStyle(oxirgi).position !== 'fixed') X.push(`pastki tablar oxirgi tugmani yopadi: ${nom(oxirgi)}`);
        scrollTo(0, 0);
      }
      return X;
    });
  return p;
}
/** Ishlarni PAR ta oqimda bajaradi. */
const PAR = Number(process.env.PAR || (process.env.CI ? 3 : 1));
async function oqim(ishlar) {
  const L = [...ishlar];
  await Promise.all(Array.from({ length: PAR }, async () => { while (L.length) await L.shift()(); }));
}
/** Bitta manzilni tekshiradi. Brauzer jarayonining o'zi yiqilsa (lokal --single-process) — yangi brauzerda bir marta qayta; yana yiqilsa — xato. */
async function urin(w, y, ish) {
  for (let n = 0; ; n++) {
    try {
      if (!w.p) {
        w.p = await oyna(w.rol, w.en);
        if (w.avval) await w.p.och(w.avval);
      }
      w.p.joriy = y;
      return await ish(w.p);
    } catch (e) {
      const yiqildi = /has been closed|crashed/i.test(e.message);
      if (yiqildi) {
        if (!w.p || !w.p.context().browser()?.isConnected()) await yopish();
        w.p = null;
      }
      if (!yiqildi || n) return xato(`${y} [${w.rol}, ${w.en}px]`, 'ochilmadi: ' + e.message.split('\n')[0]);
    }
  }
}

/* ---------- 1. Sahifalar (va ulardagi havolalar) ---------- */
const havolalar = new Map(); // href → { rol, manba }
const son = { sahifa: 0, havola: 0, oyin: 0, mashq: 0 };
const sahifalar = [];
if (kerak('sahifa') || kerak('havola'))
  for (const rol of ['mehmon', 'talaba', 'ustoz'])
    for (const en of [375, 1440]) sahifalar.push(async () => {
      const w = { rol, en };
      for (const y of YOLLAR) {
        if (rol === 'ustoz' && !/^\/(studiya|dars|kabinet)?(\?|\/|$)/.test(y)) continue; // ustozga boshqa ko'rinish faqat shu bo'limlarda
        await urin(w, y, async p => {
          await p.och(y);
          await p.tekshir();
          son.sahifa++;
          for (const h of await p.evaluate(() => [...document.querySelectorAll('a[href^="/"]')].map(a => a.getAttribute('href')))) if (!h.startsWith('//') && !havolalar.has(h)) havolalar.set(h, { rol, manba: y });
        });
      }
      await w.p?.yop();
    });
await oqim(sahifalar);

/* ---------- 2. Ichki havolalar ---------- */
const yonaltir = existsSync(join(DIST, '_redirects')) ? readFileSync(join(DIST, '_redirects'), 'utf8').split('\n').map(q => q.split(/\s+/)[0]) : [];
const ishlar = [];
if (kerak('havola'))
  for (const rol of ['mehmon', 'talaba', 'ustoz']) ishlar.push(async () => {
    const L = [...havolalar].filter(([, x]) => x.rol === rol);
    if (!L.length) return;
    const w = { rol, en: 1440, avval: '/' };
    for (const [h, { manba }] of L) {
      const nom = h + ' ← ' + manba;
      const yol = new URL(h, ASOS).pathname;
      son.havola++;
      // ilovadan tashqari statik sahifa yoki fayl: dist'da yoki _redirects'da bo'lishi shart (router.js STATIK bilan bir xil)
      if (/^\/(panel|doska|shtab|od|legacy)(\/?$|\.html$|\/.*\.)/.test(yol) || /\.[a-z0-9]{2,5}$/i.test(yol)) {
        if (![yol, yol + '.html', join(yol, 'index.html')].some(f => faylmi(join(DIST, f))) && !yonaltir.includes(yol)) xato(`${nom} [${rol}]`, 'havola: fayl yo‘q');
        continue;
      }
      if (yol.startsWith('/api')) continue;
      await urin(w, nom, async p => {
        await p.ot(h);
        p.joriy = nom;
        if (/topilmadi/i.test((await p.holat()).nom)) p.xato('havola «Sahifa topilmadi»ga tushdi');
      });
    }
    await w.p?.yop();
  });

/* ---------- 3. O'yinlar: «Boshlash» → birinchi savol ---------- */
// «Tartibla» ma'lumoti faqat bitta fanda (xoh) bor — oyinlar.js S31: katalogda yashirin, havola faqat shu fan bilan ishlaydi.
const xoh = oyinList().find(g => g.fan === 'xoh');
const OYIN_QOSHIMCHA = { ord: xoh ? `?set=${xoh.fan}-${xoh.t}` : '' };
if (kerak('oyin'))
  for (const en of [375, 1440]) ishlar.push(async () => {
    const w = { rol: 'talaba', en };
    for (const o of OYIN) {
      const y = '/oyin/' + o.id + (OYIN_QOSHIMCHA[o.id] || '');
      await urin(w, y, async p => {
        await p.och(y);
        await p.tekshir();
        // 18.12 (Sultan karta): «O'yin tayyorlash» sahifasi yo'q — /oyin/<id> o'yinni o'zi darhol boshlaydi, «Boshlash» bosilmaydi
        // savol (yoki karta, harf, qator) ko'rindi va bosiladigan narsa bor
        const tayyor = await p
          .waitForFunction(q => {
            // 22.12: 3D o'yinlar to'liq ekranda body'ga ko'chiriladi (.o-hud-uy)
            const s = document.querySelector('.o-hud-uy') || document.querySelector('.o-sahna-ichi');
            if (!s || s.innerText.trim().length < 5) return false;
            const kor = [...s.querySelectorAll('button, [role=button], li, .o-karta')].filter(e => e.offsetWidth && !e.disabled);
            // 21.12 (Sultan): 3D o'yinlarda (Qal'a, Labirint) savol va javoblar o'yin dunyosida — tugma emas, qahramon yuradi;
            // .o-yur (yurish boshqaruvi) bor bo'lsa — kanvasning o'zi bosiladigan narsa
            const yuradi = !!s.querySelector('.o-yur') && !!s.querySelector('canvas');
            return (kor.length >= 2 || yuradi) && (!q || [...s.querySelectorAll('.o-savol__matn, p, h2')].some(e => e.innerText.trim().length > 8));
          }, MEX_TALAB[o.id] === 'q', { timeout: 20000 })
          .catch(() => null);
        if (!tayyor) return p.xato('o‘yin birinchi savolgacha boshlanmadi — ekranda: ' + (await p.evaluate(() => document.querySelector('#main')?.innerText.replace(/\s+/g, ' ').slice(0, 120))));
        const s = await p.holat();
        if (s.ortiq > 1) p.xato(`o‘yin ichida gorizontal surilish +${s.ortiq}px (${s.aybdor})`);
        son.oyin++;
      });
    }
    await w.p?.yop();
  });

/* ---------- 4. Mashqlar: birinchi savol ---------- */
if (kerak('mashq'))
  for (const en of [375, 1440]) ishlar.push(async () => {
    const w = { rol: 'talaba', en };
    for (const y of MASHQ)
      await urin(w, y, async p => {
        await p.och(y);
        const boshla = p.locator('#main button:visible', { hasText: /^\s*Boshlash/ }).first();
        if (!(await p.locator('.imt-savol, .ix-s').count()) && (await boshla.count())) await boshla.click();
        if (!(await p.locator('.imt-savol, .ix-s').first().waitFor({ timeout: 20000 }).then(() => 1, () => 0))) return p.xato('mashq birinchi savolgacha boshlanmadi — ekranda: ' + (await p.evaluate(() => document.querySelector('#main')?.innerText.replace(/\s+/g, ' ').slice(0, 120))));
        await p.tekshir();
        son.mashq++;
      });
    await w.p?.yop();
  });

/* ---------- 5. Telegram mini app: tungi rejimda ham sayt bilan bir xil yorug' (17.12, Sultan karta 1/3) ---------- */
if (kerak('telegram'))
  ishlar.push(async () => {
    const w = { rol: 'talaba', en: 375 };
    await urin(w, '/ [telegram, tungi]', async p => {
      await p.context().addInitScript(() => {
        window.Telegram = { WebApp: { initData: 'query_id=x', initDataUnsafe: {}, colorScheme: 'dark', platform: 'ios', ready() {}, expand() {}, onEvent() {}, offEvent() {}, setHeaderColor() {}, setBackgroundColor() {}, setBottomBarColor() {}, BackButton: { show() {}, hide() {}, onClick() {}, offClick() {} }, MainButton: { hide() {} }, HapticFeedback: { impactOccurred() {} } } };
      });
      await p.och('/');
      const t = await p.evaluate(() => document.documentElement.dataset.tema);
      if (t !== 'kun') p.xato('Telegram tungi rejimida mini app yorug‘ emas (data-tema=' + t + ')');
      son.tg = 1;
    });
    await w.p?.yop();
  });

await oqim(ishlar);
await yopish();
console.log(`smoke: ${DIST}`);
console.log(`  ${son.sahifa} sahifa ochilishi, ${son.havola} havola, ${son.oyin}/${OYIN.length * 2} o‘yin, ${son.mashq}/${MASHQ.length * 2} mashq (375 va 1440 px)`);
if (notanish.size) console.log('  eslatma — soxta API bilmagan amallar: ' + [...notanish].sort().join(', '));
for (const [m, Q] of xatolar) console.log(`✗ ${m}\n    ${Q.length} marta: ${[...new Set(Q)].slice(0, 6).join(' · ')}`);
console.log(xatolar.size ? `✗ ${xatolar.size} xil xato` : '✓ xato yo‘q');
process.exit(xatolar.size ? 1 : 0);
