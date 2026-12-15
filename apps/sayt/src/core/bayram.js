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
  // 15.12 (Sultan: «qor suvga o'xshaydi»): nuqta emas — haqiqiy 6 qirrali kristallar (oldindan chizilgan spritelar) + mayda yaltiroq zarralar.
  const SPR = [0, 1, 2, 3, 4].map(n => kristall(n, false));
  const SPRQ = [0, 1, 2, 3, 4].map(n => kristall(n, true));
  let W = 0,
    H = 0,
    D = 1,
    P = [],
    mx = -999,
    my = -999;
  const olcha = () => {
    D = Math.min(2, devicePixelRatio || 1);
    W = innerWidth;
    H = innerHeight;
    cv.width = W * D;
    cv.height = H * D;
    const k = Math.round(Math.min(sekin ? 6 : 8, (W * H) / (sekin ? 140000 : 100000))); // V2 (15.12): jami 10-12 ta
    const n = k + Math.round(k * 0.5); // + mayda zarralar
    while (P.length < n) P.push(zarra(true, P.length < k));
    P.length = n;
  };
  const zarra = (boshi, kr = Math.random() < 0.55) => {
    const s = kr ? 14 + Math.random() * 20 : 1.2 + Math.random() * 1.8;
    return { kr, s, x: Math.random() * W, y: boshi ? Math.random() * H : -s - 4, v: kr ? 0.3 + s / 60 + Math.random() * 0.25 : 0.25 + Math.random() * 0.5, f: Math.random() * 6.28, b: Math.random() * 6.28, w: (Math.random() - 0.5) * 0.012, t: (Math.random() * 5) | 0, a: kr ? 0.75 + Math.random() * 0.25 : 0.5 + Math.random() * 0.4, dx: 0, dy: 0 };
  };
  olcha();
  addEventListener('resize', olcha);
  // Q4: sichqoncha/barmoq yaqinidagi qor chetga uchadi (bosishlarga xalaqit bermaydi — canvas pointer-events: none)
  const harakat = e => ((mx = e.clientX), (my = e.clientY));
  const ket = () => (mx = my = -999);
  addEventListener('pointermove', harakat, { passive: true });
  addEventListener('pointerleave', ket);
  // Q4 (15.12): bo'sh joyni bosganda qor portlashi (tugma, havola, maydonlarda emas)
  let B = [];
  const portla = e => {
    if (location.pathname !== '/') return;
    if (e.button > 0 || e.target.closest?.('a,button,input,textarea,select,label,[role=button],[contenteditable],[onclick],.btn')) return;
    for (let i = 0; i < 12; i++) {
      const bur = (i / 12) * 6.283 + Math.random() * 0.4,
        tez = 2 + Math.random() * 3.5,
        kr = i % 2 === 0;
      B.push({ kr, s: kr ? 9 + Math.random() * 9 : 1.4 + Math.random() * 1.6, x: e.clientX, y: e.clientY, vx: Math.cos(bur) * tez, vy: Math.sin(bur) * tez - 1.5, b: Math.random() * 6.28, t: (Math.random() * 5) | 0, h: 1 });
    }
    if (B.length > 120) B = B.slice(-120);
  };
  addEventListener('pointerdown', portla, { passive: true });
  let id = 0;
  const qadam = () => {
    id = requestAnimationFrame(qadam);
    if (document.hidden) return;
    c.setTransform(D, 0, 0, D, 0, 0);
    c.clearRect(0, 0, W, H);
    // V2 (15.12): qor faqat bosh sahifada va jonli o'yin doskasida
    if (location.pathname !== '/' && !document.querySelector('.jl-doska, .jl')) return;
    // qorong'i fonda oq; oq sahifada oq parcha + ko'kish soya (sprite ichida)
    const qora = document.documentElement.dataset.tema === 'tun' || document.querySelector('.jl-doska.dt-qorongi, .jl.dt-qorongi');
    const S = qora ? SPRQ : SPR;
    for (const p of P) {
      p.y += p.v;
      p.f += 0.01;
      p.b += p.w;
      p.x += Math.sin(p.f) * 0.4;
      const ax = p.x - mx,
        ay = p.y - my,
        m2 = ax * ax + ay * ay;
      if (m2 < 9000) {
        const kuch = (1 - m2 / 9000) * 2.2,
          m = Math.sqrt(m2) || 1;
        p.dx += (ax / m) * kuch;
        p.dy += (ay / m) * kuch;
      }
      p.dx *= 0.92;
      p.dy *= 0.92;
      p.x += p.dx;
      p.y += p.dy;
      if (p.y > H + 30 || p.x < -40 || p.x > W + 40) Object.assign(p, zarra(false, p.kr));
      c.globalAlpha = p.a;
      if (p.kr) {
        const sp = S[p.t];
        c.setTransform(D * Math.cos(p.b), D * Math.sin(p.b), -D * Math.sin(p.b), D * Math.cos(p.b), p.x * D, p.y * D);
        c.drawImage(sp, -p.s / 2, -p.s / 2, p.s, p.s);
        c.setTransform(D, 0, 0, D, 0, 0);
      } else {
        c.fillStyle = qora ? '#ffffff' : '#a8d0f5';
        c.beginPath();
        c.arc(p.x, p.y, p.s, 0, 6.283);
        c.fill();
      }
    }
    // portlash zarralari: tarqaladi, sekinlashib tushadi va so'nadi
    for (const p of B) {
      p.vx *= 0.95;
      p.vy = p.vy * 0.95 + 0.06;
      p.x += p.vx;
      p.y += p.vy;
      p.b += 0.05;
      p.h -= 0.012;
      c.globalAlpha = Math.max(0, p.h);
      if (p.kr) {
        c.setTransform(D * Math.cos(p.b), D * Math.sin(p.b), -D * Math.sin(p.b), D * Math.cos(p.b), p.x * D, p.y * D);
        c.drawImage(S[p.t], -p.s / 2, -p.s / 2, p.s, p.s);
        c.setTransform(D, 0, 0, D, 0, 0);
      } else {
        c.fillStyle = qora ? '#ffffff' : '#a8d0f5';
        c.beginPath();
        c.arc(p.x, p.y, p.s, 0, 6.283);
        c.fill();
      }
    }
    if (B.length && B[0].h <= 0) B = B.filter(p => p.h > 0);
  };
  qadam();
  qor = () => (cancelAnimationFrame(id), removeEventListener('resize', olcha), removeEventListener('pointermove', harakat), removeEventListener('pointerleave', ket), removeEventListener('pointerdown', portla), cv.remove());
}
/** 6 qirrali qor kristali (5 xil shakl) — 128px offscreen canvas. qora=true: qorong'i fon (soyasiz). */
function kristall(n, qora) {
  const R = 128,
    cv = document.createElement('canvas');
  cv.width = cv.height = R;
  const c = cv.getContext('2d');
  c.translate(R / 2, R / 2);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const L = 52; // shox uzunligi
  const qalin = [7, 5.5, 6, 5, 6.5][n];
  // har tur: shox bo'ylab yon shoxchalar [joy (0..1), uzunlik, burchak]
  const SH = [
    [[0.35, 14, 0.9], [0.62, 12, 0.9], [0.84, 7, 0.9]],
    [[0.45, 20, 1.05], [0.75, 10, 1.05]],
    [[0.3, 10, 0.75], [0.52, 16, 0.75], [0.74, 11, 0.75], [0.9, 5, 0.75]],
    [[0.55, 22, 0.6]],
    [[0.25, 8, 1.2], [0.5, 14, 0.95], [0.72, 10, 0.95]],
  ][n];
  const shakl = (rang, q) => {
    c.strokeStyle = c.fillStyle = rang;
    for (let i = 0; i < 6; i++) {
      c.save();
      c.rotate((i * Math.PI) / 3);
      c.lineWidth = q;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -L);
      for (const [j, u, b] of SH) {
        c.moveTo(0, -L * j);
        c.lineTo(Math.sin(b) * u, -L * j - Math.cos(b) * u);
        c.moveTo(0, -L * j);
        c.lineTo(-Math.sin(b) * u, -L * j - Math.cos(b) * u);
      }
      c.stroke();
      if (n === 3 || n === 4) {
        c.beginPath();
        c.moveTo(0, -L - 5);
        c.lineTo(4, -L + 2);
        c.lineTo(0, -L + 8);
        c.lineTo(-4, -L + 2);
        c.closePath();
        c.fill();
        c.stroke();
      }
      c.restore();
    }
  };
  // oq fonda: ko'kish kontur (pastki qatlam) + oq kristall; qorong'ida faqat oq + yengil nur
  if (qora) {
    c.shadowColor = 'rgba(255,255,255,.8)';
    c.shadowBlur = 8;
  } else shakl('rgba(74,134,204,.55)', qalin + 2.5);
  // Q3 (15.12): oq fonda qor och ko'k; qorong'i fonda oq
  const rang = qora ? '#ffffff' : '#a8d0f5';
  shakl(rang, qalin);
  // markaz: olti burchak (1 va 3-tur) yoki doira — avval ko'k kontur, ustidan oq
  const markaz = (rang, q) => {
    c.strokeStyle = c.fillStyle = rang;
    c.beginPath();
    if (n === 1 || n === 3) {
      for (let i = 0; i < 6; i++) c.lineTo(Math.cos((i * Math.PI) / 3) * 12, Math.sin((i * Math.PI) / 3) * 12);
      c.closePath();
      c.lineWidth = 4 + q;
      c.stroke();
    } else {
      c.arc(0, 0, qalin * 0.9 + q / 2, 0, 6.283);
      c.fill();
    }
  };
  if (!qora) markaz('rgba(74,134,204,.55)', 2.5);
  markaz(rang, 0);
  return cv;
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
