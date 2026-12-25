// doyse.uz / mini.doyse.uz — kirish nuqtasi. Bitta kod, ikkala manzil (K4).
import { holatPing } from './core/holat.js';
import { bolakYangila, eskiBolakmi, yangilikKuzat } from './core/yangilik.js';
import '@fontsource-variable/montserrat/wght.css';
import '@fontsource-variable/inter/wght.css';
import './styles/tokens.css';
import './styles/asos.css';
import './styles/qobiq.css';
import './styles/komponent.css';
import './styles/harakat.css';
import './styles/maskot.css';
import './styles/bayram.css';
import './styles/telefon.css'; // 17.12: telefon va mini app yangi dizayni
import './styles/kompyuter.css'; // 18.12: kompyuter telefon bilan bitta dizaynda (shisha menyu, uycha)
import './styles/komp-vau.css'; // 19.12: kompyuter «vau» — rangli bo'limlar, bannerlar, yon panel (27 karta)
import { bayramYukla } from './core/bayram.js';
import { harakatlar } from './core/harakat.js';
import { tekshiruvUrnat } from './core/tekshiruv.js';

import { h, mount } from './core/dom.js';
import { yol, boshla, bor, qulfUlash } from './core/router.js';
import { qulfTutqich } from './ui/tolov-oyna.js'; // 18.12: qulf bosilsa — pastdan to'lov oynasi
import { S, kuzat, jimKuzat, yuklash, tayyorKut } from './core/sessiya.js';
import { tgBoshlash, orqagaTugma, startParam, ochilishId } from './core/tg.js';
import { QISQA, startYoli, ulashYoli } from './core/havola.js';
import { ulashish } from './ui/ulashish.js';
import { ota, zanjir, nomEsla } from './core/orqaga.js';
import { qobiqYasash, qobiqYangila, foydalanuvchi } from './ui/qobiq.js';
import { xato, skelet } from './ui/komponent.js';
import { kirishgaQaytish } from './pages/kirish.js';
import { darvozali } from './core/darvoza.js';
import { yozuvBoshla } from './core/yozuv.js';
import { petUrnat } from './ui/pet.js';

// ---- Yo'llar (K5: haqiqiy manzillar). Har sahifa alohida bo'lak — kerak bo'lganda yuklanadi (K27). ----
const P = {
  bosh: () => import('./pages/bosh.js'),
  sertifikat: () => import('./pages/sertifikat.js'),
  fanlar: () => import('./pages/fanlar.js'),
  fan: () => import('./pages/fan.js'),
  dars: () => import('./pages/dars.js'),
  oyinlar: () => import('./pages/oyinlar.js'),
  kurslar: () => import('./pages/kurslar.js'),
  studiya: () => import('./pages/studiya.js'),
  qidiruv: () => import('./pages/qidiruv.js'),
  kod: () => import('./pages/kod.js'),
  kirish: () => import('./pages/kirish.js'),
  shaxsiy: () => import('./pages/shaxsiy.js'),
  yordam: () => import('./pages/yordam.js'),
  topilmadi: () => import('./pages/topilmadi.js'),
};
yol('/', P.bosh);
// 12.12: Sertifikat materiallari (darslik darslari, GIPER) — mavjud Notes va GIPER, yangi matn yo'q
const SM = tur => () => import('./pages/sert-material.js').then(m => ({ default: c => m.default({ ...c, tur }) }));
yol('/sertifikat/darslik/:sinf', SM('darslik'), { ichki: true });
yol('/sertifikat/dars/:m', SM('dars'), { ichki: true });
yol('/sertifikat/giper/:n?', SM('giper'), { ichki: true });
yol('/sertifikat/oyin', darvozali(SM('oyin')), { ichki: true, toliq: true });
yol('/sertifikat/oyin-tanla', SM('oyin-tanla'), { ichki: true });
yol('/instagram', () => import('./pages/instagram.js'), { ichki: true }); // 25.12: bot xabari «Bonusni olish»
yol('/kitob/:id', () => import('./pages/kitob.js'), { ichki: true, toliq: true });
// 18.12 (Sultan 5-punkt): chempionat — bitta sahifa; eski oraliq sahifa (/sertifikat/chempionat) shu yerga
yol('/chempionat', () => import('./pages/chempionat.js'), { ichki: true });
yol('/sertifikat/chempionat', () => Promise.resolve({ default: () => (bor('/chempionat', { almashtir: true }), { node: h('div') }) }));
yol('/sertifikat/:bolim?', P.sertifikat, { ichki: false });
yol('/fanlar', P.fanlar);
yol('/fanlar/:id/mavzu/:t', () => import('./pages/mavzu.js'), { ichki: true });
yol('/fanlar/:id/:bolim?', P.fan, { ichki: true });
for (const y of ['/dars/material', '/dars/jonli', '/dars/yozilish', '/dars/topshiriq/:id', '/dars/urinish/:id']) yol(y, () => import('./pages/apdars.js'), { ichki: y.includes('urinish') });
yol('/dars/:bolim?', P.dars);
yol('/yana', () => Promise.resolve({ default: () => (bor('/kabinet', { almashtir: true }), { node: h('div') }) }));
yol('/oyinlar/:id?', P.oyinlar);
yol('/oyin/:id?', darvozali(() => import('./pages/oyin.js')), { ichki: true });
yol('/mashq/:rejim', darvozali(() => import('./pages/mashq.js')), { ichki: true, toliq: true });
yol('/imtihon/:tur', darvozali(() => import('./pages/imtihon.js')), { ichki: true, toliq: true });
yol('/duel/:id?', () => import('./pages/duel.js'), { ichki: true });
yol('/musobaqa', () => import('./pages/musobaqa.js'), { ichki: true });
yol('/kartochka', darvozali(() => import('./pages/kartochka.js')), { ichki: true });
yol('/kazus/:id?/:bolim?', () => import('./pages/kazus.js'), { ichki: true });
// eski /oyna/* (eski dvigatel oynasi) va /talaba?room= (eski seminar telefoni) — yangi sahifalarga
yol('/oyna/:tur/:id', () => Promise.resolve({ default: () => (bor('/', { almashtir: true }), { node: h('div') }) }));
yol('/talaba', () => Promise.resolve({ default: c => (bor(c.query?.get('room') ? '/seminar/' + c.query.get('room') : '/kod', { almashtir: true }), { node: h('div') }) }));
yol('/seminar/:kod', () => import('./pages/seminar.js'), { ichki: true, toliq: true });
yol('/r/:kod', () => Promise.resolve({ default: c => (bor('/seminar/' + c.p.kod, { almashtir: true }), { node: h('div') }) }));
yol('/jonli/:kod', darvozali(() => import('./pages/jonli.js')), { ichki: true });
yol('/doska/:kod', () => import('./pages/jonli.js'), { ichki: true });
yol('/kurslar/:kod/dars/:did', () => import('./pages/kursdars.js'), { ichki: true });
yol('/kurslar/:kod/test', darvozali(() => import('./pages/kursdars.js')), { ichki: true, toliq: true });
yol('/kurslar/:id?', P.kurslar);
yol('/studiya', P.studiya);
yol('/studiya/darslar', () => import('./pages/darsmuharrir.js'));
yol('/studiya/yarat', () => import('./pages/yarat.js'));
yol('/studiya/oyin/:id', () => import('./pages/yarat.js'));
yol('/studiya/natija/:id?', () => import('./pages/darsnatija.js'));
yol('/studiya/vazifa', () => import('./pages/vazifa-ber.js')); // 16.12: ?gid= | ?run=&xato=1 | ?les=
yol('/studiya/varaq', () => import('./pages/varaq.js'));
yol('/studiya/nazorat/:id', () => import('./pages/nazorat.js').then(m => ({ default: m.nazoratHolati })));
yol('/nazorat/:id', () => import('./pages/nazorat.js'), { ichki: true, toliq: true });
yol('/u/:id', darvozali(() => import('./pages/ugoyin.js')), { ichki: true });
yol('/studiya/pult', () => import('./pages/pult.js'), { ichki: true });
yol('/studiya/dars/:id', () => import('./pages/darsmuharrir.js'), { ichki: true });
// 17.12: dars havolalari — doyse.uz/<fan>/<nom> (kirmagan odamga ochiq) va /darslar ro'yxati
for (const f of ['jh', 'dhn', 'fh', 'kh', 'mah']) yol('/' + f + '/:sl', () => import('./pages/dars-ochiq.js').then(m => ({ default: m.ochiqDars })));
yol('/darslar/:fan?', () => import('./pages/dars-ochiq.js').then(m => ({ default: m.darslarRoyxati })));
yol('/studiya/dars/:id/nusxa', () => import('./pages/darsmuharrir.js').then(m => ({ default: m.nusxaSahifa })));
yol('/studiya/dars/:id/efir', () => import('./pages/efir.js'), { ichki: true, toliq: true });
yol('/studiya/ai-savol', () => import('./pages/ai-savol.js')); // 16.12
for (const y of ['/studiya/talaba-savol/:kod?', '/savol/:kod?']) yol(y, () => import('./pages/talaba-savol.js'));
yol('/kutubxona/:id?', () => import('./pages/kutubxona.js'));
yol('/notes/:set?', () => import('./pages/notes.js'));
yol('/dosye/:id?/:bolim?', () => import('./pages/dosye.js'));
yol('/chat/:room?', () => import('./pages/chat.js'));
yol('/hammasi', () => import('./pages/hammasi.js'));
yol('/bayram', () => import('./pages/bayram.js')); // Y17 (15.12): Yangi yil marafoni
const qayt = url => () => Promise.resolve({ default: c => (bor(typeof url === 'function' ? url(c) : url, { almashtir: true }), { node: h('div') }) });
// 15.12: qisqa havolalar (core/havola.js) — haqiqiy sahifaga o'tadi
for (const [q, y] of Object.entries(QISQA)) yol(q, qayt(y));
yol('/qonun/:id', qayt(c => '/sertifikat/qonun?id=' + encodeURIComponent(c.p.id)));
yol('/profil/:bolim?', qayt(c => (c.p.bolim ? '/kabinet/natijalar?t=' + c.p.bolim : '/kabinet')));
yol('/kabinet/:bolim?', () => import('./pages/kabinet.js'));
yol('/coin/:bolim?', () => import('./pages/coin.js'));
yol('/qidiruv', P.qidiruv, { ichki: true });
yol('/kod', P.kod, { ichki: true });
yol('/kirish', P.kirish, { ichki: true });
for (const y of ['/ustoz', '/ustoz/guruh/:id/:bolim?', '/ustoz/aplus/:ag', '/sinf/:kod']) yol(y, () => import('./pages/ustoz.js'), { ichki: y !== '/ustoz' });
for (const s of ['vazifalar', 'bildirishnomalar', 'tolovlar', 'sozlamalar']) yol('/' + s, qayt('/kabinet/' + s)); // G8: kabinet ichiga ko'chdi
yol('/tariflar', () => import('./pages/tarif-sotuv.js')); // 18.12: Premium/VIP sotuv sahifasi
yol('/maqolalar', () => P.shaxsiy().then(m => ({ default: c => m.default({ ...c, sahifa: 'maqolalar' }) })));
yol('/yordam', P.yordam);
yol('/bahor', () => import('./pages/bahor.js'), { ichki: true }); // 20.12: A+ BAHOR 2027 voronkasi (test → natija → oqim)
yol('/aplus', () => import('./pages/aplus.js')); // 12.12: @aplushuquq_bot kirish nuqtasi (tanishuv → o'z joyi)
yol('/diplom', () => import('./pages/diplom.js'), { ichki: true, toliq: true });
for (const y of ['/maxfiylik', '/shartlar']) yol(y, () => import('./pages/huquqiy.js'));

let asosiy;
let navbat = 0;
// 12.12 (Y2, Sultan): tablar orasida o'tganda sahifa eslab qolinadi — darhol ko'rsatiladi, yangi ma'lumot orqadan kelib jim almashtiriladi.
// Test/o'yin (toliq) sahifalari keshlanmaydi. Foydalanuvchi yozayotgan bo'lsa — almashtirilmaydi.
const ESDA = new Map();
const esdaKalit = r => r.path + location.search;
let tegdiEsda = false;

// 17.12 (Sultan karta): katta sarlavha ko'rinmay qolganda tepada kichik nom chiqadi (iOS large title)
let sarlavhaKo;
function sarlavhaKuzat() {
  sarlavhaKo?.disconnect();
  document.documentElement.classList.remove('sarlavha-kichik');
  const h1 = [...asosiy.querySelectorAll('h1')].find(e => e.getClientRects().length); // yashirin sarlavha hisobga olinmaydi
  const yuq = document.querySelector('.yuqori');
  if (!h1 || !yuq || !('IntersectionObserver' in window)) return;
  let nom = yuq.querySelector('.yuqori__nom');
  if (!nom) {
    nom = h('span.yuqori__nom', { 'aria-hidden': 'true' });
    yuq.append(nom);
  }
  nom.textContent = h1.textContent.trim();
  sarlavhaKo = new IntersectionObserver(([e]) => document.documentElement.classList.toggle('sarlavha-kichik', !e.isIntersecting && e.boundingClientRect.top < 80), { rootMargin: '-64px 0px 0px 0px' });
  sarlavhaKo.observe(h1);
}

// 17.12 (Sultan karta «iOS kabi»): o'tish yo'nalishi — ichkariga o'ngdan, orqaga chapdan, tablar orasida yengil
let oldingiYol = '';
function otishYon(r) {
  asosiy.dataset.otish = r.pop ? 'orqa' : ota(r.path) && (r.path.startsWith(oldingiYol + '/') || !ota(oldingiYol)) ? 'ichkari' : 'tab';
  oldingiYol = r.path;
}

async function chiz(r) {
  const meniki = ++navbat;
  otishYon(r);
  sarlavhaKo?.disconnect();
  document.documentElement.classList.remove('sarlavha-kichik');
  asosiy.style.transform = '';
  qobiqYangila(r.path);
  document.documentElement.classList.toggle('toliq-ekran', !!r.y?.toliq); // N4: test/o'yin — menyusiz
  orqagaTugma(ota(r.path), !!r.y?.toliq); // K3: Telegram «Orqaga» ham saytdagi strelka bilan bir xil ishlaydi
  const yukla = r.y ? r.y.yukla : P.topilmadi;
  asosiy.setAttribute('aria-busy', 'true');
  const kalit = esdaKalit(r),
    esda = !r.y?.toliq && ESDA.get(kalit);
  let esdadan = false;
  if (esda && asosiy.dataset.yol !== r.path) {
    mount(asosiy, esda.node);
    asosiy.classList.remove('kirdi');
    void asosiy.offsetWidth;
    asosiy.classList.add('kirdi');
    document.title = esda.title;
    sarlavhaKuzat(); // 17.12 tuzatish: eslangan sahifada eski sahifa nomi tepada qolmasin
    esdadan = true;
    tegdiEsda = false;
    addEventListener('touchstart', () => (tegdiEsda = true), { once: true, passive: true });
    addEventListener('wheel', () => (tegdiEsda = true), { once: true, passive: true });
    asosiy.removeAttribute('aria-busy');
    if (r.pop && history.state?.y != null) requestAnimationFrame(() => scrollTo({ top: history.state.y }));
    else if (!tabJoyQayt(true)) scrollTo({ top: 0 });
  } else if (!asosiy.firstChild || asosiy.dataset.yol !== r.path) mount(asosiy, h('div.sahifa', skelet('karta', 3)));
  asosiy.dataset.yol = r.path;
  try {
    // 18.12 (karta 27): sahifa 1 soniyadan uzoq yuklansa — Doysecha yuguradi
    const sekinT = setTimeout(() => meniki === navbat && dispatchEvent(new CustomEvent('dy:sekin', { detail: 1 })), 1000);
    let mod, natija;
    try {
      [mod] = await Promise.all([yukla(), tayyorKut()]);
      if (meniki !== navbat) return;
      natija = await mod.default({ p: r.p, query: r.query, path: r.path });
    } finally {
      clearTimeout(sekinT);
      if (meniki === navbat) dispatchEvent(new CustomEvent('dy:sekin', { detail: 0 }));
    }
    if (meniki !== navbat) return;
    const { title, node, desc } = natija instanceof Node ? { node: natija } : natija;
    if (!r.y?.toliq) {
      ESDA.delete(kalit);
      ESDA.set(kalit, { node, title: title ? title + ' — Doyse' : document.title });
      if (ESDA.size > 12) ESDA.delete(ESDA.keys().next().value);
    }
    document.title = title ? title + ' — Doyse' : "Doyse — yuristlar uchun ta'lim platformasi";
    if (desc) document.querySelector('meta[name=description]')?.setAttribute('content', desc);
    document.querySelector('link[rel=canonical]')?.setAttribute('href', 'https://doyse.uz' + r.path);
    nomEsla(r.path + location.search, title);
    // K6: sahifada o'z non yo'li bo'lmasa — umumiy non yo'li (faqat kompyuterda ko'rinadi, CSS)
    const z = ota(r.path) && !r.y?.toliq && !document.documentElement.classList.contains('toliq-ekran') && !node.querySelector?.('.nonyol, .bb__yol') ? zanjir(r.path) : [];
    if (z.length && node.prepend)
      node.prepend(h('nav.nonyol.nonyol--umumiy', { 'aria-label': "Sahifa yo'li" }, h('ol', ...z.map(y => h('li', h('a', { href: y.url }, y.nom))), title && h('li', h('span', { 'aria-current': 'page' }, title)))));
    // 15.12 (Sultan): «Ulashish» har test, o'yin va dars sahifasida — bitta joydan qo'yiladi
    const ulash = title && ulashYoli(r.path, r.query);
    if (ulash) {
      const q = node.querySelector?.('.sarlavha__qator');
      if (q) q.append(ulashish(title, ulash));
      else node.querySelector?.('h1')?.after(ulashish(title, ulash));
    }
    // K13 (12.12, Sultan): faol tab nomi ko'rinib turibdi — tab ichidagi bir xil sarlavha takrorlanmaydi
    const faolTab = node.querySelector?.('.ichki-tab a.faol')?.textContent.trim().toLowerCase();
    if (faolTab) for (const s of node.querySelectorAll('h2')) { const t = s.textContent.trim().toLowerCase(); if (t === faolTab || t.startsWith(faolTab + ' ')) s.hidden = true; }
    if (esdadan) {
      // eslab qolingan sahifa ko'rsatilgan: yozayotgan bo'lsa — tegmaymiz, aks holda o'sha joyda jim almashtiramiz
      const f = document.activeElement;
      if (f && asosiy.contains(f) && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) return;
      const y = r.pop && history.state?.y != null && !tegdiEsda ? history.state.y : scrollY;
      mount(asosiy, node);
      holatPing(r.path);
      sarlavhaKuzat();
      if (!tabJoyQayt()) requestAnimationFrame(() => scrollTo({ top: y }));
      return;
    }
    mount(asosiy, node);
    holatPing(r.path);
    sarlavhaKuzat();
    asosiy.classList.remove('kirdi');
    void asosiy.offsetWidth;
    asosiy.classList.add('kirdi');
    const nishon = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (nishon) nishon.closest('section')?.scrollIntoView({ block: 'start' }) ?? nishon.scrollIntoView();
    else if (r.pop && history.state?.y != null) {
      // K17: qaytganda o'sha joy; kech yuklanadigan bloklar (kitob muqovalari) joyni siljitmasin — foydalanuvchi o'zi surmaguncha qayta qo'yiladi
      const y = history.state.y;
      let tegdi = false;
      const t = () => (tegdi = true);
      addEventListener('wheel', t, { once: true, passive: true });
      addEventListener('touchstart', t, { once: true, passive: true });
      const qoy = () => meniki === navbat && !tegdi && scrollTo({ top: y });
      requestAnimationFrame(qoy);
      setTimeout(qoy, 300);
      setTimeout(qoy, 800);
    }
    else if (!tabJoyQayt()) scrollTo({ top: 0 });
  } catch (e) {
    console.error(e);
    if (meniki !== navbat || bolakYangila(e)) return; // eski versiya fayli — sahifa o'zi yangilanadi
    mount(asosiy, xato(navigator.onLine ? 'srv' : 'net', () => (eskiBolakmi(e) ? location.reload() : chiz(r))));
  } finally {
    if (meniki === navbat) asosiy.removeAttribute('aria-busy');
  }
}

/** t.me/doyse_uz_bot?startapp=<sahifa> — mos sahifa. Bir marta: ilova yangilanganda foydalanuvchi turgan joyida qoladi. */
// 19.12 (Sultan: chempionat e'lonini bosganda «Kod bilan kirish» ochildi): Telegram ilovani avvalgi sahifasida
// (masalan /kod) qayta ochsa ham havoladagi sahifa ochilsin. Belgi = start param + ochilish vaqti (auth_date):
// yangi havola bosilganda — yangi belgi, shu ochilishda sahifa yangilansa — o'sha belgi (foydalanuvchi turgan joyida qoladi).
function startOch() {
  const sp = startParam();
  const y = startYoli(sp);
  const belgi = sp + '|' + ochilishId();
  if (!y || sessionStorage.getItem('dy_start') === belgi) return;
  sessionStorage.setItem('dy_start', belgi);
  if (location.pathname + location.search !== y) history.replaceState(null, '', y);
}

async function ishga() {
  // 17.12 (Sultan karta): faqat yorug' ko'rinish — sayt ham, mini app ham telefon/Telegram tungi rejimida qorong'i bo'lmaydi
  document.documentElement.dataset.tema = 'kun';
  // 18.12 (Sultan: «bot ochilishi sekin»): qobiq Telegram skriptini KUTMASDAN darhol chiziladi; skript parallel yuklanadi
  const tgP = tgBoshlash();
  asosiy = qobiqYasash(document.getElementById('app'));
  bayramYukla(); // Y1-Y2 (15.12): Yangi yil mavsumi — butun sayt va mini app
  harakatlar(asosiy);
  tekshiruvUrnat();
  yozuvBoshla();
  await tgP;
  startOch();
  await kirishgaQaytish(); // Telegram/Google kirishdan qaytgan bo'lsa — tokenni oladi
  let birinchi = true;
  jimKuzat(() => foydalanuvchi());
  kuzat(() => {
    foydalanuvchi();
    const oyinda = document.documentElement.classList.contains('toliq-ekran') && !window.__joriy?.y?.toliq; // 16.12: sahifa ichida ochilgan o'yin yopilib qolmasin
    if (!birinchi && !oyinda) chiz(window.__joriy); // kirish holati o'zgardi — sahifa yangi ma'lumot bilan
    birinchi = false;
  });
  qulfUlash(qulfTutqich);
  boshla(r => {
    window.__joriy = r;
    chiz(r);
  });
  // 17.12 (Sultan, kirish 6-karta): Telegram nik emas — ism-familiya tasdiqlanmagan bo'lsa bir marta, majburiy so'raladi (V1 bekor)
  const ismTekshir = () => S.ism1 && S.token && import('./ui/ismsor.js').then(m => m.ismSora());
  kuzat(ismTekshir);
  jimKuzat(ismTekshir);
  yuklash();
  yangilikKuzat();
  // Eski service worker va keshlar (K9) — sw-tozalash.js ni sw.js o'rniga ro'yxatdan o'tkazamiz
  // Eski service worker (K9): faqat oldingi saytdan qolgan bo'lsa — tozalovchi sw.js eski keshlarni o'chirib, o'zini o'chiradi
  navigator.serviceWorker
    ?.getRegistrations()
    .then(r => r.length && navigator.serviceWorker.register('/sw.js'))
    .catch(() => {});
}

ishga();

export { bor, S, h };

// P46 (12.12): ichki tab bosilganda sahifa tepaga sakramaydi — tablar ekranda o'sha joyda qoladi
let tabJoy = null;
addEventListener(
  'click',
  e => {
    const a = e.target.closest?.('.ichki-tab a[href]');
    if (a && !e.ctrlKey && !e.metaKey) tabJoy = { top: a.closest('.ichki-tab').getBoundingClientRect().top, t: Date.now() };
  },
  true,
);
function tabJoyQayt(saqla = false) {
  if (!tabJoy || Date.now() - tabJoy.t > 4000) return false;
  const el = document.querySelector('#main .ichki-tab');
  if (!el) return false;
  const top = tabJoy.top;
  if (!saqla) tabJoy = null;
  const qoy = () => scrollTo({ top: Math.max(0, scrollY + el.getBoundingClientRect().top - top) });
  qoy();
  requestAnimationFrame(qoy);
  return true;
}

// 17.12: Doysecha pet (Kimi uslubida) — gapirmaydi, harakatlanadi, surib/kattalashtirib bo'ladi
petUrnat();

// 17.12: chap chetdan o'ngga surish — orqaga (Telegram mini app ichida ham iOS kabi)
if (matchMedia('(pointer: coarse)').matches) {
  let sx = null;
  let sy = 0;
  addEventListener('touchstart', e => {
    const t = e.touches[0];
    // faqat Telegram ichida: Safari/Chrome'ning o'z «orqaga» imo-ishorasi bilan ikki marta orqaga ketmasin
    sx = window.Telegram?.WebApp?.initData && t.clientX < 22 && e.touches.length === 1 && ota(location.pathname) ? t.clientX : null;
    sy = t.clientY;
  }, { passive: true });
  addEventListener('touchmove', e => {
    if (sx == null) return;
    const t = e.touches[0];
    const dx = t.clientX - sx;
    // 17.12 (Sultan: «sahifalar o'ynamasin»): surish paytida sahifa barmoq bilan siljimaydi
    if (Math.abs(t.clientY - sy) > 40 || dx < -10) sx = null;
  }, { passive: true });
  addEventListener('touchend', e => {
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx;
    sx = null;
    asosiy.style.transform = '';
    if (dx > 90) history.back();
  });
  addEventListener('touchcancel', () => ((sx = null), (asosiy.style.transform = '')), { passive: true });
}
