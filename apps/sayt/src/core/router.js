import { yangiVersiyaBormi } from './yangilik.js';
// Haqiqiy manzillar (K5): /fanlar, /fanlar/jh … History API; har sahifa alohida modul (dinamik import — K27, birinchi ochilish yengil).
// Eski #/ havolalar (K11) bu yerda yangi manzilga o'tkaziladi — server hash qismini ko'rmaydi.

const yollar = [];
let joriy = null;
let ishlovchi = null;

/** yol('/fanlar/:id', () => import('../pages/fan.js')) */
export function yol(naqsh, yukla, opts = {}) {
  const kalitlar = [];
  const re = new RegExp(
    '^' +
      naqsh.replace(/\/:(\w+)(\?)?/g, (_, k, ixt) => (kalitlar.push(k), ixt ? '(?:/([^/]+))?' : '/([^/]+)')) +
      '/?$',
  );
  yollar.push({ naqsh, re, kalitlar, yukla, ...opts });
}

export function moslash(path) {
  for (const y of yollar) {
    const m = y.re.exec(path);
    if (m) {
      const p = {};
      y.kalitlar.forEach((k, i) => (p[k] = m[i + 1] ? decodeURIComponent(m[i + 1]) : undefined));
      return { y, p };
    }
  }
  return null;
}

let qulfTutqich = null;
export const qulfUlash = fn => (qulfTutqich = fn);

export function boshla(fn) {
  ishlovchi = fn;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  addEventListener('popstate', () => ishla(true));
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.dataset.tashqi != null) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || !ichki(u.pathname)) return;
    if (yangiVersiyaBormi(u.href)) return e.preventDefault();
    e.preventDefault();
    // 18.12 (Sultan, 9-karta): qulf yoki «Premium olish» — sahifadan chiqmay, pastdan to'lov oynasi
    if (qulfTutqich && location.pathname !== '/tariflar' && (u.pathname === '/tariflar' || a.classList.contains('qator--qulf')) && qulfTutqich(u, a)) return;
    bor(u.pathname + u.search + u.hash);
  });
  const eski = eskiHash(location.hash);
  if (eski) history.replaceState(null, '', eski);
  ishla();
}

// Eski sayt sahifalari (statik, yangi qobiqdan tashqarida) — SPA ularni ushlamaydi
const STATIK = /^\/(panel|doska|shtab|od|legacy|api)(\/|\.html|$)/;
const ichki = p => !STATIK.test(p) && !/\.[a-z0-9]{2,5}$/i.test(p);

export function bor(url, { almashtir = false, jim = false, qayta = false } = {}) {
  if (!qayta && url === location.pathname + location.search + location.hash) return;
  // K17: joriy sahifaning surilgan joyi saqlanadi; dy — ilova ichida yurilgan qadamlar (orqaga tugmasi uchun)
  const st = history.state || {};
  if (!almashtir) history.replaceState({ ...st, y: scrollY }, '');
  history[almashtir ? 'replaceState' : 'pushState']({ dy: (st.dy || 0) + (almashtir ? 0 : 1) }, '', url);
  if (!jim) ishla(); // jim: faqat manzil satri yangilanadi (masalan, qidiruv so'zi)
}

export const orqaga = () => (history.length > 1 ? history.back() : bor('/'));

function ishla(pop = false) {
  const path = location.pathname;
  const m = moslash(path);
  joriy = { path, pop, query: new URLSearchParams(location.search), ...(m || { y: null, p: {} }) };
  ishlovchi?.(joriy);
}

export const hozir = () => joriy;

/** Eski sayt havolalari: #/fanlar, #/aplus, #/sinf … → yangi manzil. */
export function eskiHash(hash) {
  const m = /^#\/([^?]*)(\?.*)?$/.exec(hash || '');
  if (!m || !m[1]) return null;
  const [bosh, ...qolgan] = m[1].split('/');
  const xarita = {
    '': '/',
    bosh: '/',
    fanlar: '/fanlar',
    fan: '/fanlar',
    organish: '/fanlar',
    mashq: '/fanlar',
    aplus: '/sertifikat',
    sert: '/sertifikat',
    sertifikat: '/sertifikat',
    abit: '/sertifikat',
    dars: '/dars',
    sinf: '/dars',
    live: '/dars',
    seminar: '/dars',
    jonli: '/dars',
    ustoz: '/ustoz',
    pult: '/ustoz',
    kurs: '/kurslar',
    kurslar: '/kurslar',
    akademiya: '/kurslar',
    oyin: '/oyinlar',
    oyinlar: '/oyinlar',
    games: '/oyinlar',
    studiya: '/studiya',
    yaratish: '/studiya',
    reyting: '/kabinet/natijalar?t=reyting',
    top: '/kabinet/natijalar?t=reyting',
    profil: '/kabinet',
    tarif: '/tariflar',
    narx: '/tariflar',
    premium: '/tariflar',
    yordam: '/yordam',
    talaba: '/fanlar',
    s: '/dars',
  };
  const yangi = xarita[bosh];
  if (yangi == null) return '/';
  if (bosh === 's' && /^[a-z0-9]{6}$/i.test(qolgan[0] || '')) return '/sinf/' + qolgan[0].toLowerCase();
  if ((bosh === 'fan' || bosh === 'fanlar') && qolgan[0]) return '/fanlar/' + encodeURIComponent(qolgan[0]);
  return yangi + (m[2] || '');
}
