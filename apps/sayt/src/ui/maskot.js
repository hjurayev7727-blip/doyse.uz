// 17.12 (Sultan): yangi maskot — ko'zoynakli sariq papka («Doysecha»). Kodda chizilgan, shuning uchun har o'lchamda tiniq va jonli:
// ko'z qisadi, nafas oladi, ko'zlari barmoq/kursorga qaraydi, bosilsa sakraydi va gapiradi.
// maskot({ kay: 'salom' | 'quvonch' | 'oylayapti' | 'xafa' | 'uyqu', libos: 'shapka' | 'sudya' | 'lupa' | 'tayoq' | 'qorbobo', o: 120 })
import { h } from '../core/dom.js';

const s = (tag, attrs = {}, ...kids) => h(tag, { ...attrs, __svg: 1 }, ...kids);
const QORA = '#1A1A1A';

const GAPLAR = ['Salom! Men Doysecha 👋', 'Bugun bitta test ishlaymizmi?', 'Huquqni o‘ynab o‘rganamiz!', 'Seriyangni uzma 🔥', 'Qani, yana bittasi!', 'Bilim — eng zo‘r himoya ⚖️'];

function kozlar(kay) {
  const ko = cx =>
    kay === 'quvonch'
      ? s('path', { d: `M${cx - 9} 121q9-11 18 0`, fill: 'none', stroke: QORA, 'stroke-width': 6, 'stroke-linecap': 'round' })
      : kay === 'uyqu'
        ? s('path', { d: `M${cx - 8} 120q8 6 16 0`, fill: 'none', stroke: QORA, 'stroke-width': 5, 'stroke-linecap': 'round' })
        : s('g', { class: 'maskot__qorachiq' }, s('g', { class: 'maskot__ko' }, s('ellipse', { cx, cy: 120, rx: 6.5, ry: 8, fill: QORA }), s('circle', { cx: cx + 2.5, cy: 116.5, r: 2, fill: '#fff' })));
  return [ko(84), ko(126)];
}

function qosh(kay) {
  if (kay === 'xafa') return s('path', { d: 'M70 98l20-7M140 98l-20-7', stroke: QORA, 'stroke-width': 5, 'stroke-linecap': 'round' });
  const y = kay === 'quvonch' || kay === 'oylayapti' ? 90 : 95;
  return s('path', { class: 'maskot__qosh', d: `M70 ${y}q10-6 20 0M120 ${y}q10-6 20 0`, fill: 'none', stroke: QORA, 'stroke-width': 5, 'stroke-linecap': 'round' });
}

function ogiz(kay) {
  if (kay === 'quvonch') return s('path', { d: 'M95 146h20q-1 11-10 11t-10-11z', fill: QORA });
  if (kay === 'xafa') return s('path', { d: 'M97 153q8-6 16 0', fill: 'none', stroke: QORA, 'stroke-width': 4.5, 'stroke-linecap': 'round' });
  if (kay === 'oylayapti') return s('path', { d: 'M99 150h12', stroke: QORA, 'stroke-width': 4.5, 'stroke-linecap': 'round' });
  if (kay === 'uyqu') return s('ellipse', { cx: 105, cy: 151, rx: 4, ry: 3, fill: QORA });
  return s('path', { d: 'M96 147q9 7 18 0', fill: 'none', stroke: QORA, 'stroke-width': 4.5, 'stroke-linecap': 'round' });
}

function libosi(libos) {
  if (libos === 'shapka')
    return s('g', { class: 'maskot__libos' }, s('path', { d: 'M105 40l52 16-52 16-52-16z', fill: QORA }), s('path', { d: 'M78 64v14q27 12 54 0V64l-27 8z', fill: '#2b2b2b' }), s('path', { d: 'M150 58v22', stroke: '#FFC800', 'stroke-width': 3 }), s('circle', { cx: 150, cy: 82, r: 4, fill: '#FFC800' }));
  if (libos === 'sudya')
    return s('g', { class: 'maskot__libos' }, s('rect', { x: 70, y: 48, width: 70, height: 26, rx: 6, fill: QORA }), s('rect', { x: 62, y: 70, width: 86, height: 8, rx: 4, fill: '#2b2b2b' }));
  if (libos === 'toj')
    return s('g', { class: 'maskot__libos' }, s('path', { d: 'M66 72l-4-26 18 14 25-22 25 22 18-14-4 26z', fill: '#FFB000', stroke: '#C98600', 'stroke-width': 3, 'stroke-linejoin': 'round' }), s('circle', { cx: 105, cy: 60, r: 5, fill: '#D6283A' }), s('circle', { cx: 82, cy: 64, r: 3.5, fill: '#2F80ED' }), s('circle', { cx: 128, cy: 64, r: 3.5, fill: '#27AE60' }));
  if (libos === 'qorbobo')
    return s('g', { class: 'maskot__libos' }, s('path', { d: 'M64 76q10-40 56-34q24 4 34 30z', fill: '#D6283A' }), s('rect', { x: 58, y: 70, width: 100, height: 14, rx: 7, fill: '#fff' }), s('circle', { cx: 160, cy: 48, r: 9, fill: '#fff' }));
  return null;
}

/** Qo'llar: chap qo'l tanada, o'ng qo'l kayfiyatga qarab silkitadi yoki narsa ushlaydi. */
function qollar(kay, libos) {
  const qol = (cls, x, y, r) => s('g', { class: 'maskot__qol ' + cls, style: { transformOrigin: `${x}px ${y}px` } }, s('rect', { x: x - 7.5, y: y - 4, width: 15, height: 36, rx: 7.5, fill: '#E8A900', transform: `rotate(${r} ${x} ${y})` }));
  const narsa =
    libos === 'lupa'
      ? s('g', { class: 'maskot__narsa' }, s('path', { d: 'M178 150l14 16', stroke: '#7a4a1d', 'stroke-width': 7, 'stroke-linecap': 'round' }), s('circle', { cx: 170, cy: 140, r: 14, fill: '#dff1ff', 'fill-opacity': 0.7, stroke: QORA, 'stroke-width': 5 }))
      : libos === 'tayoq'
        ? s('g', { class: 'maskot__narsa' }, s('path', { d: 'M180 158l22-40', stroke: '#6b3f1d', 'stroke-width': 6, 'stroke-linecap': 'round' }), s('path', { d: 'M204 104l3 8 8 3-8 3-3 8-3-8-8-3 8-3z', class: 'maskot__uchqun', fill: '#FFC800' }))
        : null;
  return [qol('maskot__qol--ch', 40, 132, kay === 'quvonch' ? 140 : 62), qol('maskot__qol--o', 170, 132, kay === 'quvonch' ? -140 : -62), narsa];
}

function qoshimcha(kay) {
  if (kay === 'quvonch') return s('g', { class: 'maskot__yulduz', fill: '#FFC800' }, s('path', { d: 'M24 64l4 10 10 4-10 4-4 10-4-10-10-4 10-4z' }), s('path', { d: 'M186 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z' }));
  if (kay === 'oylayapti') return s('g', { class: 'maskot__fikr', fill: QORA, 'fill-opacity': 0.22 }, s('circle', { cx: 168, cy: 62, r: 5 }), s('circle', { cx: 182, cy: 44, r: 8 }));
  if (kay === 'xafa') return s('ellipse', { class: 'maskot__yosh', cx: 146, cy: 132, rx: 3.5, ry: 5.5, fill: '#5ab4ff' });
  if (kay === 'uyqu') return s('text', { class: 'maskot__z', x: 160, y: 66, 'font-size': 24, 'font-weight': 800, fill: QORA, 'fill-opacity': 0.5 }, 'z');
  return null;
}

export function maskot({ kay = 'salom', libos = null, o = 120, gapir = false, cls = '', gaplar = GAPLAR, ayt = false, sodda = false } = {}) {
  const svg = s(
    'svg',
    { viewBox: '0 0 220 210', width: o, height: Math.round((o * 210) / 220), 'aria-hidden': 'true', class: 'maskot__svg' },
    qoshimcha(kay),
    !sodda && s('ellipse', { class: 'maskot__soya', cx: 105, cy: 196, rx: 58, ry: 6, fill: '#000', 'fill-opacity': 0.08 }),
    s(
      'g',
      { class: 'maskot__tana' },
      // 17.12 (Sultan karta «papka shaklini aniqroq»): orqa panel quloqchasi baland, ichida 2 varaq yaqqol ko'rinadi
      s('path', { d: 'M34 62q0-18 16-18h32q8 0 12 6l7 9h59q16 0 16 16v24H34z', fill: '#E8A900' }),
      !sodda && s('g', { class: 'maskot__qogoz' }, s('rect', { x: 62, y: 50, width: 98, height: 50, rx: 6, fill: '#EAF2FF', transform: 'rotate(5 111 75)' }), s('rect', { x: 50, y: 46, width: 102, height: 54, rx: 6, fill: '#fff', transform: 'rotate(-4 101 73)' }), s('path', { d: 'M62 60h52M62 70h68M62 80h44', stroke: '#D9D3C4', 'stroke-width': 4, 'stroke-linecap': 'round', transform: 'rotate(-4 101 73)' })),
      !sodda && qollar(kay, libos),
      s('rect', { x: 36, y: 74, width: 138, height: 114, rx: 30, fill: '#FFC800' }),
      s('path', { d: 'M36 150v8q0 30 30 30h78q30 0 30-30v-8q0 24-30 24H66q-30 0-30-24z', fill: '#F2B200' }),
      s('path', { d: 'M52 86q0-4 6-4h94', fill: 'none', stroke: '#fff', 'stroke-opacity': 0.5, 'stroke-width': 5, 'stroke-linecap': 'round' }),
      qosh(kay),
      s('circle', { cx: 85, cy: 121, r: 15, fill: '#fff', stroke: QORA, 'stroke-width': 4 }),
      s('circle', { cx: 125, cy: 121, r: 15, fill: '#fff', stroke: QORA, 'stroke-width': 4 }),
      s('path', { d: 'M100 119q5-4 10 0', fill: 'none', stroke: QORA, 'stroke-width': 3.5 }),
      // 17.12 (Sultan): ko'p tegilsa qizaradi — yonoqlar (odatda ko'rinmaydi)
      s('g', { class: 'maskot__yonoq', fill: '#FF6B7A' }, s('ellipse', { cx: 62, cy: 142, rx: 11, ry: 6.5 }), s('ellipse', { cx: 148, cy: 142, rx: 11, ry: 6.5 })),
      kozlar(kay),
      ogiz(kay),
      libosi(libos),
    ),
  );
  const el = h('span.maskot' + (cls ? '.' + cls : ''), { class: 'maskot--' + kay, style: { '--o': o + 'px' } }, svg);
  if (gapir) {
    let i = ayt ? 0 : Math.floor(Math.random() * gaplar.length);
    el.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      el.classList.remove('maskot--sakra');
      void el.offsetWidth; // animatsiyani qayta boshlash
      el.classList.add('maskot--sakra');
      gapirt(el, gaplar[i++ % gaplar.length]);
      navigator.vibrate?.(15);
    });
  }
  // ayt: sahifa ochilganda birinchi gapni o'zi aytadi (natija, seriya)
  if (gapir && ayt) setTimeout(() => el.isConnected && el.getBoundingClientRect().top < innerHeight && gapirt(el, gaplar[0]), 700);
  kuzat();
  return el;
}

// Gap pufagi sahifa darajasida (karta chetida kesilmaydi), ekran ichida qoladi
let pufak;
let pufakT;
export function gapirt(el, matn, ms = 2600) {
  if (!pufak) {
    pufak = h('span.maskot__pufak', { role: 'status' });
    document.body.append(pufak);
    addEventListener('scroll', () => pufak.classList.remove('maskot__pufak--bor'), { passive: true });
  }
  pufak.textContent = matn;
  pufak.classList.remove('maskot__pufak--past');
  const r = el.getBoundingClientRect();
  const w = pufak.offsetWidth;
  const hh = pufak.offsetHeight;
  const markaz = r.left + r.width / 2;
  const chap = Math.min(Math.max(markaz - w / 2, 10), innerWidth - w - 10);
  let tepa = r.top + r.height * 0.12 - hh - 10;
  if (tepa < 10) {
    tepa = r.bottom + 6;
    pufak.classList.add('maskot__pufak--past');
  }
  pufak.style.left = chap + 'px';
  pufak.style.top = tepa + 'px';
  pufak.style.setProperty('--uch', Math.min(Math.max(markaz - chap, 16), w - 16) + 'px');
  pufak.classList.add('maskot__pufak--bor');
  clearTimeout(pufakT);
  pufakT = setTimeout(() => pufak.classList.remove('maskot__pufak--bor'), ms);
}

// Ko'zlar barmoq/kursorga qaraydi: bitta umumiy tinglovchi, rAF bilan
let kuzatilmoqda = false;
function kuzat() {
  if (kuzatilmoqda || typeof window === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  kuzatilmoqda = true;
  let x = 0;
  let y = 0;
  let kutish = false;
  const yangila = () => {
    kutish = false;
    for (const m of document.querySelectorAll('.maskot')) {
      const r = m.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const dx = x - (r.left + r.width / 2);
      const dy = y - (r.top + r.height * 0.57);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 260);
      m.style.setProperty('--kx', ((dx / d) * 5 * k).toFixed(2) + 'px');
      m.style.setProperty('--ky', ((dy / d) * 4 * k).toFixed(2) + 'px');
    }
  };
  addEventListener(
    'pointermove',
    e => {
      x = e.clientX;
      y = e.clientY;
      if (!kutish) {
        kutish = true;
        requestAnimationFrame(yangila);
      }
    },
    { passive: true },
  );
  addEventListener('pointerdown', e => ((x = e.clientX), (y = e.clientY), requestAnimationFrame(yangila)), { passive: true });
}

/** 17.12: natija ekrani — katta Doysecha, kayfiyati natijaga qarab (gapirmaydi, faqat harakat) */
export function natijaMaskot(foiz, cls = 'imt-ball__maskot') {
  const kay = foiz >= 80 ? 'quvonch' : foiz >= 50 ? 'salom' : foiz >= 30 ? 'oylayapti' : 'xafa';
  const m = maskot({ kay, o: 132, cls });
  if (foiz >= 80) setTimeout(() => m.isConnected && konfetti(m), 350);
  return m;
}

/** Konfetti: element markazidan rangli bo'laklar otiladi (yengil, canvas'siz) */
export function konfetti(manba, soni = 42) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = manba.getBoundingClientRect();
  const RANG = ['#FFC800', '#D6283A', '#2F80ED', '#27AE60', '#FF8A00', '#9B51E0'];
  const qut = h('div.konfetti', { style: { left: r.left + r.width / 2 + 'px', top: r.top + r.height / 3 + 'px' } });
  for (let i = 0; i < soni; i++) {
    const b = Math.random() * Math.PI * 2;
    const k = 90 + Math.random() * 160;
    qut.append(h('i', { style: { background: RANG[i % RANG.length], '--x': Math.cos(b) * k + 'px', '--y': Math.sin(b) * k - 80 + 'px', '--a': Math.random() * 720 - 360 + 'deg', animationDelay: Math.random() * 0.12 + 's' } }));
  }
  document.body.append(qut);
  navigator.vibrate?.([15, 30, 15]);
  setTimeout(() => qut.remove(), 1800);
}
