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
  return [qol('maskot__qol--ch', 42, 134, kay === 'quvonch' ? 140 : 48), qol('maskot__qol--o', 168, 134, kay === 'quvonch' ? -140 : -48), narsa];
}

function qoshimcha(kay) {
  if (kay === 'quvonch') return s('g', { class: 'maskot__yulduz', fill: '#FFC800' }, s('path', { d: 'M24 64l4 10 10 4-10 4-4 10-4-10-10-4 10-4z' }), s('path', { d: 'M186 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z' }));
  if (kay === 'oylayapti') return s('g', { class: 'maskot__fikr', fill: QORA, 'fill-opacity': 0.22 }, s('circle', { cx: 168, cy: 62, r: 5 }), s('circle', { cx: 182, cy: 44, r: 8 }));
  if (kay === 'xafa') return s('ellipse', { class: 'maskot__yosh', cx: 146, cy: 132, rx: 3.5, ry: 5.5, fill: '#5ab4ff' });
  if (kay === 'uyqu') return s('text', { class: 'maskot__z', x: 160, y: 66, 'font-size': 24, 'font-weight': 800, fill: QORA, 'fill-opacity': 0.5 }, 'z');
  return null;
}

export function maskot({ kay = 'salom', libos = null, o = 120, gapir = true, cls = '', gaplar = GAPLAR, ayt = false } = {}) {
  const svg = s(
    'svg',
    { viewBox: '0 0 220 210', width: o, height: Math.round((o * 210) / 220), 'aria-hidden': 'true', class: 'maskot__svg' },
    qoshimcha(kay),
    s('ellipse', { class: 'maskot__soya', cx: 105, cy: 196, rx: 58, ry: 6, fill: '#000', 'fill-opacity': 0.08 }),
    s(
      'g',
      { class: 'maskot__tana' },
      s('path', { d: 'M38 72q0-18 18-18h26q8 0 12 6l5 7h56q17 0 17 17v10H38z', fill: '#E8A900' }),
      s('g', { class: 'maskot__qogoz' }, s('rect', { x: 52, y: 58, width: 106, height: 44, rx: 7, fill: '#fff' }), s('path', { d: 'M64 70h50M64 80h66', stroke: '#E6E1D6', 'stroke-width': 4, 'stroke-linecap': 'round' })),
      qollar(kay, libos),
      s('rect', { x: 36, y: 74, width: 138, height: 114, rx: 30, fill: '#FFC800' }),
      s('path', { d: 'M36 150v8q0 30 30 30h78q30 0 30-30v-8q0 24-30 24H66q-30 0-30-24z', fill: '#F2B200' }),
      s('path', { d: 'M52 86q0-4 6-4h94', fill: 'none', stroke: '#fff', 'stroke-opacity': 0.5, 'stroke-width': 5, 'stroke-linecap': 'round' }),
      qosh(kay),
      s('circle', { cx: 84, cy: 120, r: 17, fill: '#fff', stroke: QORA, 'stroke-width': 4.5 }),
      s('circle', { cx: 126, cy: 120, r: 17, fill: '#fff', stroke: QORA, 'stroke-width': 4.5 }),
      s('path', { d: 'M101.5 118q3.5-3 7 0', fill: 'none', stroke: QORA, 'stroke-width': 4 }),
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
function gapirt(el, matn) {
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
  pufakT = setTimeout(() => pufak.classList.remove('maskot__pufak--bor'), 2600);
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

/** 17.12 (Sultan karta): test natijasiga qarab kayfiyat — yaxshida quvonadi, pastda dalda beradi */
export function natijaMaskot(foiz, cls = 'imt-ball__maskot') {
  const [kay, gaplar] =
    foiz >= 80
      ? ['quvonch', ['Zo‘r! Sen haqiqiy huquqshunossan 🎉', 'Shu ruhda davom et!', 'Men faxrlanaman! ⚖️']]
      : foiz >= 50
        ? ['salom', ['Yaxshi natija! Yana ozgina qoldi 💪', 'Xatolarni ko‘rib chiq, keyingisi a’lo bo‘ladi', 'Qani, yana bittasi!']]
        : foiz >= 30
          ? ['oylayapti', ['Hmm… bu mavzuni yana bir ko‘rib chiqamiz', 'Xatolar ustida ishlasang, tez o‘sasan', 'Men yoningdaman 🤝']]
          : ['xafa', ['Hechqisi yo‘q, hamma shundan boshlaydi 🤗', 'Xatolar ustida birga ishlaymiz', 'Ertaga albatta yaxshiroq bo‘ladi!']];
  return maskot({ kay, o: 84, cls, gaplar, ayt: true });
}
