// Y1-Y23 (15.12, Sultan): Yangi yil mavsumi — butun sayt, mini app va jonli doska bayramona ko'rinishga o'tadi.
// Y2: 15-dekabrdan 15-yanvargacha o'zi yoqiladi; admin «Yoqiq / O'chiq / Avto» qila oladi (server: web.bayram, kv 'bayram').
// Ko'rinish: <html class="bayram"> + qor (canvas), girlyanda chiroqlari, logo va avatarlarda Qorbobo shapkasi (CSS: styles/bayram.css).
import { api, apiGet } from './api.js';

const KALIT = 'dy_bayram'; // server holati keshi: 'auto' | 'on' | 'off'
const REJIMLAR = ['auto', 'on', 'off'];

/** Mavsum: 15.12 — 15.01 (foydalanuvchi soati bo'yicha). */
export function mavsum(d = new Date()) {
  const m = d.getMonth(),
    k = d.getDate();
  return (m === 11 && k >= 15) || (m === 0 && k <= 15);
}
let rejim = (() => {
  try {
    const v = localStorage.getItem(KALIT);
    return REJIMLAR.includes(v) ? v : 'auto';
  } catch {
    return 'auto';
  }
})();
// sinov uchun: ?bayram=1 / ?bayram=0 (faqat shu ochilishda)
const q = new URLSearchParams(location.search).get('bayram');
if (q === '1') rejim = 'on';
if (q === '0') rejim = 'off';

export const bayramRejim = () => rejim;
export const bayrammi = () => rejim === 'on' || (rejim === 'auto' && mavsum());

/** Yangi yilgacha qolgan vaqt (Toshkent, UTC+5). 0 — keldi. */
export function yangiYilgacha(t = Date.now()) {
  const yil = new Date(t + 5 * 36e5).getUTCFullYear();
  const nishon = Date.UTC(yil + 1, 0, 1) - 5 * 36e5;
  const qoldi = nishon - t;
  return qoldi > 0 && qoldi < 40 * 864e5 ? qoldi : 0;
}

export function bayramQol() {
  const on = bayrammi();
  document.documentElement.classList.toggle('bayram', on);
  if (on) qorBoshla();
  else qorTuxtat();
  dispatchEvent(new CustomEvent('dy-bayram', { detail: on }));
}

/** Server holatini olib keladi (sahifa ochilganda bir marta). */
export async function bayramYukla() {
  bayramQol();
  if (q) return;
  const r = await apiGet('bayram'); // edge keshi (5 daqiqa)
  if (r?.ok && REJIMLAR.includes(r.m) && r.m !== rejim) {
    rejim = r.m;
    try {
      localStorage.setItem(KALIT, rejim);
    } catch {}
    bayramQol();
  }
}

/** Admin: rejimni o'zgartirish. */
export async function bayramOrnat(m, token) {
  const r = await api('web.bayram', { set: m, token });
  if (r?.ok) {
    rejim = r.m;
    try {
      localStorage.setItem(KALIT, rejim);
    } catch {}
    bayramQol();
  }
  return r;
}

/* ---------- Y9: yengil qor (canvas, sichqoncha/bosishni o'tkazadi; kamroq harakat va sekin qurilmada o'chadi) ---------- */
let qor = null;
function qorBoshla() {
  if (qor || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas');
  cv.className = 'bayram-qor';
  cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv);
  const c = cv.getContext('2d');
  const sekin = (navigator.hardwareConcurrency || 4) <= 2 || navigator.connection?.saveData;
  let W = 0,
    H = 0,
    D = 1,
    P = [];
  const olcha = () => {
    D = Math.min(2, devicePixelRatio || 1);
    W = innerWidth;
    H = innerHeight;
    cv.width = W * D;
    cv.height = H * D;
    const n = Math.round(Math.min(sekin ? 28 : 90, (W * H) / (sekin ? 40000 : 16000)));
    while (P.length < n) P.push(zarra(true));
    P.length = n;
  };
  const zarra = boshi => ({ x: Math.random() * W, y: boshi ? Math.random() * H : -10, r: 1.2 + Math.random() * 2.6, v: 0.35 + Math.random() * 0.9, f: Math.random() * 6.28, a: 0.45 + Math.random() * 0.45 });
  olcha();
  addEventListener('resize', olcha);
  let id = 0;
  const qadam = () => {
    id = requestAnimationFrame(qadam);
    if (document.hidden) return;
    c.setTransform(D, 0, 0, D, 0, 0);
    c.clearRect(0, 0, W, H);
    // qorong'i fonda oq, och fonda och-ko'k (oq sahifada ham ko'rinadi)
    const qora = document.documentElement.dataset.tema === 'tun' || document.querySelector('.jl-doska.dt-qorongi, .jl.dt-qorongi, .dt-yangiyil');
    c.fillStyle = qora ? '#ffffff' : '#9cc3e8';
    for (const p of P) {
      p.y += p.v;
      p.f += 0.012;
      p.x += Math.sin(p.f) * 0.35;
      if (p.y > H + 6) Object.assign(p, zarra(false));
      c.globalAlpha = p.a;
      c.beginPath();
      c.arc(p.x, p.y, p.r, 0, 6.283);
      c.fill();
    }
  };
  qadam();
  qor = () => (cancelAnimationFrame(id), removeEventListener('resize', olcha), cv.remove());
}
function qorTuxtat() {
  qor?.();
  qor = null;
}

/* ---------- Y10: girlyanda chiroqlari (sarlavha ostida) ---------- */
export function girlyanda(n = 28) {
  const el = document.createElement('div');
  el.className = 'girlyanda';
  el.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < n; i++) el.append(document.createElement('i'));
  return el;
}

/* ---------- Y11: Qorbobo shapkasi (doska avatarlari uchun element) ---------- */
export const SHAPKA_SVG =
  '<svg viewBox="0 0 40 34" aria-hidden="true"><path d="M5 26 C9 12 18 4 29 5 C33 6 35 12 33 18 L31 24 Z" fill="#d6283a"/><path d="M29 5 C33 6 35 12 33 18 L31 24 L27 25 C30 18 30 10 29 5Z" fill="#a51a2a"/><rect x="2" y="23" width="33" height="9" rx="4.5" fill="#fff"/><circle cx="33" cy="19" r="5" fill="#fff"/></svg>';
export function shapka() {
  const s = document.createElement('span');
  s.className = 'shapka';
  s.innerHTML = SHAPKA_SVG;
  return s;
}

/* ---------- Y13: salyut (g'olib ekrani) ---------- */
export function salyut(sekund = 6) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const cv = document.createElement('canvas');
  cv.className = 'bayram-salyut';
  cv.setAttribute('aria-hidden', 'true');
  const c = cv.getContext('2d');
  const D = Math.min(2, devicePixelRatio || 1);
  const RANG = ['#ffd43b', '#ff4d5e', '#38d17a', '#ffffff', '#ffb02e', '#ff7ab8'];
  let W = innerWidth,
    H = innerHeight,
    Z = [],
    t0 = performance.now(),
    keyingi = 0,
    id = 0;
  cv.width = W * D;
  cv.height = H * D;
  const otish = () => {
    const x = W * (0.15 + Math.random() * 0.7),
      y = H * (0.12 + Math.random() * 0.35),
      r = RANG[(Math.random() * RANG.length) | 0],
      n = 46 + ((Math.random() * 30) | 0);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283,
        v = 2.2 + Math.random() * 2.6;
      Z.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, h: 1, r });
    }
  };
  const qadam = now => {
    const t = (now - t0) / 1000;
    if (t < sekund && now > keyingi) {
      otish();
      keyingi = now + 380 + Math.random() * 520;
    }
    c.setTransform(D, 0, 0, D, 0, 0);
    c.clearRect(0, 0, W, H);
    Z = Z.filter(p => p.h > 0.02);
    for (const p of Z) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.045;
      p.vx *= 0.985;
      p.h *= 0.975;
      c.globalAlpha = p.h;
      c.fillStyle = p.r;
      c.beginPath();
      c.arc(p.x, p.y, 2.4, 0, 6.283);
      c.fill();
    }
    if (t < sekund || Z.length) id = requestAnimationFrame(qadam);
    else cv.remove();
  };
  id = requestAnimationFrame(qadam);
  cv.tuxtat = () => (cancelAnimationFrame(id), cv.remove());
  return cv;
}
