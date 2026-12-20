// 18.12 (Sultan 5-punkt): chempionat uchun umumiy qismlar — sanoq, toj, bosh sahifa lentasi («Doyse chempioni» + keyingi vaqt / JONLI).
import '../styles/chempionat.css';
import { h } from '../core/dom.js';
import { api } from '../core/api.js';
import { ikon } from './ikon.js';

export const OY = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const KUN = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
/** Toshkent vaqti bo'yicha hafta kuni nomi */
const BAHOR_DAN = Date.parse('2026-12-20T16:30:00Z'); // 20.12 21:30 Toshkent — birinchi chempionat yopilishi
export const kunNom = t => KUN[new Date(t + 5 * 3600e3).getUTCDay()];
export const bosHarf = s =>
  String(s || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(x => x[0] || '')
    .join('')
    .toUpperCase();

export const soatMatn = t => new Date(t + 5 * 3600e3).toISOString().slice(11, 16);

/** Oltin toj (SVG) */
export const tojBelgi = (o = 34) =>
  h(
    'svg.chm-toj',
    { __svg: 1, viewBox: '0 0 64 48', width: o, height: Math.round((o * 48) / 64), 'aria-hidden': 'true' },
    h('path', { __svg: 1, d: 'M6 40 2 10l16 12L32 2l14 20 16-12-4 30z', fill: 'url(#chmT)', stroke: '#8a5a00', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
    h('rect', { __svg: 1, x: 6, y: 40, width: 52, height: 7, rx: 2, fill: '#e6a800', stroke: '#8a5a00', 'stroke-width': 2 }),
    h('circle', { __svg: 1, cx: 32, cy: 26, r: 4, fill: '#d6283a' }),
    h('circle', { __svg: 1, cx: 17, cy: 31, r: 3, fill: '#1f6fd6' }),
    h('circle', { __svg: 1, cx: 47, cy: 31, r: 3, fill: '#2c9a3e' }),
    h('defs', { __svg: 1 }, h('linearGradient', { __svg: 1, id: 'chmT', x1: 0, y1: 0, x2: 0, y2: 1 }, h('stop', { __svg: 1, offset: 0, 'stop-color': '#ffe27a' }), h('stop', { __svg: 1, offset: 1, 'stop-color': '#ffb800' }))),
  );

/** contest.hall — bir daqiqalik kesh (bosh sahifa va chempionat sahifasi bir so'rov bilan) */
let kesh = null;
export function chHolat() {
  if (kesh && Date.now() - kesh.t < 60e3) return kesh.p;
  const p = api('contest.hall', {}).then(r => (r.err && (kesh = null), r));
  kesh = { t: Date.now(), p };
  return p;
}

/** Sanoq: r.open gacha (server vaqti bilan, telefon soati noto'g'ri bo'lsa ham). katta — 4 ta plitka (kun soat daq son). */
export function chSanoq(r, { katta = false, tugadi } = {}) {
  const farq = (r.now || Date.now()) - Date.now();
  const P = ['kun', 'soat', 'daq', 'son'].map(n => h('span.chm-sn__p', h('b', '0'), h('small', n)));
  const el = katta ? h('div.chm-sn', { role: 'timer' }, ...P) : h('span.chm-sn-q', { role: 'timer' });
  let birinchi = true;
  const tik = () => {
    if (!birinchi && !el.isConnected) return clearInterval(t);
    birinchi = false;
    const s = Math.max(0, Math.floor((r.open - (Date.now() + farq)) / 1000));
    const q = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
    if (katta) q.forEach((v, i) => (P[i].firstChild.textContent = String(v).padStart(2, '0')));
    else el.textContent = q[0] ? q[0] + ' kun ' + q[1] + ' soat' : q[1] ? q[1] + ' soat ' + q[2] + ' daq' : String(q[2]).padStart(2, '0') + ':' + String(q[3]).padStart(2, '0');
    if (s <= 0) (clearInterval(t), tugadi?.());
  };
  const t = setInterval(tik, 1000);
  tik();
  birinchi = true; // birinchi tik sahifaga qo'yilishidan oldin
  return el;
}

/** Bosh sahifa: «Doyse chempioni» lentasi. Yakshanba chempionat paytida — qizil yonib turuvchi JONLI banner. */
export function chempionLenta() {
  const a = h('a.chm-uy', { href: '/chempionat', hidden: true, 'aria-label': 'Yakshanba chempionati' });
  chHolat()
    .then(r => {
      if (r.err) return a.remove();
      const c = r.champ;
      if (r.st === 'open') {
        a.classList.add('chm-uy--jonli');
        a.href = '/imtihon/chempionat';
        a.replaceChildren(
          h('span.chm-uy__m', h('span.chm-live', h('i'), 'JONLI · CHEMPIONAT'), h('strong', (r.cnt || 0) + ' kishi bellashmoqda')),
          h('span.chm-uy__tug', 'Qatnashish', ikon('strelka', { o: 16 })),
        );
      } else {
        const bugun = kunNom(r.open) === kunNom(Date.now()) && r.open - Date.now() < 86400e3;
        // 20.12 (Sultan): A+ BAHOR sotuvi birinchi chempionat natijalaridan keyin ochiladi va bosh sahifada chempionat e'loni o'rnida turadi
        if (!bugun && Date.now() >= BAHOR_DAN) {
          a.className = 'chm-uy chm-uy--bahor';
          a.href = '/bahor';
          a.setAttribute('aria-label', 'A+ BAHOR 2027');
          a.replaceChildren(
            h('img.chm-uy__bahor', { src: '/rasm/bezak/bahor.webp', alt: '', 'aria-hidden': 'true', decoding: 'async', width: 56, height: 56 }),
            h('span.chm-uy__m', h('small', 'Sotuv ochildi'), h('strong', 'A+ BAHOR 2027')),
            h('span.chm-uy__tug', '69 000', ikon('strelka', { o: 16 })),
          );
          return void (a.hidden = false);
        }
        a.classList.toggle('chm-uy--bugun', bugun);
        a.replaceChildren(
          h('img.chm-uy__kubok', { src: '/rasm/chempion/fon.webp', alt: '', 'aria-hidden': 'true', decoding: 'async' }),
          h('span.chm-uy__m', h('small', c ? 'Doyse chempioni' : 'Yakshanba chempionati'), h('strong', c ? c.name : 'Birinchi chempion bo‘ling')),
          h('span.chm-uy__vaqt', h('small', bugun ? 'Bugun ' + soatMatn(r.open) + ' da' : 'Keyingisiga'), chSanoq(r, { tugadi: () => ((kesh = null), a.replaceWith(chempionLenta())) })),
        );
      }
      a.hidden = false;
    })
    .catch(() => a.remove());
  return a;
}

/** 18.12 (Sultan karta: «Havola + rasm kartochka»): chempion yoki o'z natijasi uchun 1080×1350 rasm (story/post).
    Telefonda — tizim «Ulashish» oynasi (Telegram, Instagram…), bo'lmasa rasm yuklab olinadi va Telegram havolasi ochiladi. */
export async function rasmUlash(d, matn) {
  const W = 1080,
    H = 1350,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  await document.fonts?.ready;
  const shr = (w, s) => `${w} ${s}px "Montserrat Variable", Montserrat, sans-serif`;
  // fon: to'q, markazdan oltin nur
  const g = x.createRadialGradient(W / 2, 380, 40, W / 2, 520, 900);
  g.addColorStop(0, '#4a3a10');
  g.addColorStop(0.55, '#1a160d');
  g.addColorStop(1, '#0c0a06');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  x.save();
  x.translate(W / 2, 470);
  for (let i = 0; i < 18; i++) {
    x.rotate((Math.PI * 2) / 18);
    x.fillStyle = i % 2 ? 'rgba(255,200,0,0.07)' : 'rgba(255,200,0,0.13)';
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(-70, -900);
    x.lineTo(70, -900);
    x.closePath();
    x.fill();
  }
  x.restore();
  const chmp = d.tur === 'chempion';
  if (chmp) {
    // 18.12 (Sultan): chempion kartasi — Gemini kubok sahnasi
    const im = await new Promise(r => {
      const i = new Image();
      i.onload = () => r(i);
      i.onerror = () => r(null);
      i.src = '/rasm/chempion/fon.webp';
    });
    if (im) {
      const k = Math.max(W / im.width, H / im.height);
      x.drawImage(im, (W - im.width * k) / 2, 0, im.width * k, im.height * k);
      const q = x.createLinearGradient(0, 620, 0, H);
      q.addColorStop(0, 'rgba(6,10,28,0)');
      q.addColorStop(0.35, 'rgba(6,10,28,0.85)');
      q.addColorStop(1, 'rgba(6,10,28,0.97)');
      x.fillStyle = q;
      x.fillRect(0, 620, W, H - 620);
      const t = x.createLinearGradient(0, 0, 0, 260);
      t.addColorStop(0, 'rgba(6,10,28,0.85)');
      t.addColorStop(1, 'rgba(6,10,28,0)');
      x.fillStyle = t;
      x.fillRect(0, 0, W, 260);
    }
  }
  x.textAlign = 'center';
  // yuqori yozuv
  x.fillStyle = '#ffc800';
  x.font = shr(800, 40);
  x.fillText(d.tur === 'chempion' ? 'DOYSE CHEMPIONI' : 'YAKSHANBA CHEMPIONATI', W / 2, 150);
  if (!chmp) {
  // medal / doira
  const R = 170;
  const mg = x.createLinearGradient(W / 2 - R, 300, W / 2 + R, 640);
  mg.addColorStop(0, '#ffe27a');
  mg.addColorStop(1, '#e69500');
  x.shadowColor = 'rgba(255,200,0,0.6)';
  x.shadowBlur = 80;
  x.fillStyle = mg;
  x.beginPath();
  x.arc(W / 2, 500, R, 0, Math.PI * 2);
  x.fill();
  x.shadowBlur = 0;
  x.fillStyle = '#1a1712';
  if (d.tur === 'chempion' || d.orin === 1) {
    x.font = shr(800, 120);
    x.fillText(bosHarf(d.ism), W / 2, 545);
    // toj
    x.save();
    x.translate(W / 2, 300);
    x.rotate(-0.12);
    x.fillStyle = '#ffc800';
    x.strokeStyle = '#8a5a00';
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(-110, 40);
    x.lineTo(-130, -70);
    x.lineTo(-55, -10);
    x.lineTo(0, -95);
    x.lineTo(55, -10);
    x.lineTo(130, -70);
    x.lineTo(110, 40);
    x.closePath();
    x.fill();
    x.stroke();
    x.fillStyle = '#d6283a';
    x.beginPath();
    x.arc(0, 0, 14, 0, Math.PI * 2);
    x.fill();
    x.restore();
  } else {
    x.font = shr(800, 150);
    x.fillText(String(d.orin), W / 2, 545);
    x.font = shr(700, 40);
    x.fillText('o‘rin', W / 2, 600);
  }
  }
  // ism va ball
  x.fillStyle = '#ffe27a';
  let s = 84;
  x.font = shr(800, s);
  while (x.measureText(d.ism).width > W - 120 && s > 40) x.font = shr(800, (s -= 4));
  x.fillText(d.ism, W / 2, chmp ? 880 : 800);
  x.fillStyle = '#fff';
  x.font = shr(800, 110);
  x.fillText(d.ball, W / 2, chmp ? 1010 : 940);
  if (!chmp) {
    x.fillStyle = 'rgba(255,255,255,0.7)';
    x.font = shr(600, 36);
    x.fillText('ball', W / 2, 1000);
  }
  // pastki chaqiruv
  x.fillStyle = '#ffc800';
  x.beginPath();
  x.roundRect(140, 1110, W - 280, 110, 55);
  x.fill();
  x.fillStyle = '#1a1712';
  x.font = shr(800, 40);
  x.fillText('Har yakshanba 20:00 · doyse.uz', W / 2, 1180);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const fayl = new File([blob], 'doyse-chempionat.png', { type: 'image/png' });
  const url = 'https://doyse.uz/chempionat';
  if (navigator.canShare?.({ files: [fayl] })) {
    try {
      return await navigator.share({ files: [fayl], text: matn + ' ' + url });
    } catch (e) {
      if (e?.name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'doyse-chempionat.png';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
