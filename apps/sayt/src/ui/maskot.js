// 17.12 (Sultan): maskot «Doysecha» — sariq yassi papka (22:10 dan ko'zoynaksiz, sodda). Kodda chizilgan, shuning uchun har o'lchamda tiniq va jonli:
// ko'z qisadi, nafas oladi, ko'zlari barmoq/kursorga qaraydi, bosilsa sakraydi va gapiradi.
// maskot({ kay: 'salom' | 'quvonch' | 'kuladi' | 'uyaladi' | 'qorqdi' | 'oylayapti' | 'xafa' | 'uyqu', libos: 'shapka' | 'sudya' | 'lupa' | 'tayoq' | 'qorbobo' | 'dk_…', bosqich: 1-5, o: 120 })
import { h } from '../core/dom.js';

const s = (tag, attrs = {}, ...kids) => h(tag, { ...attrs, __svg: 1 }, ...kids);
const QORA = '#1A1A1A';

const GAPLAR = ['Salom! Men Doysecha 👋', 'Bugun bitta test ishlaymizmi?', 'Huquqni o‘ynab o‘rganamiz!', 'Seriyangni uzma 🔥', 'Qani, yana bittasi!', 'Bilim — eng zo‘r himoya ⚖️'];

// 17.12 22:10 (Sultan karta: «A. Yassi dosye-papka», keyin «Gemini'da qayta chizdir, chiqib ketgan burchaklar»):
// Gemini eskizi asosida — orqa panel old paneldan torroq (burchaklari chiqmaydi), orasidan varaq ko'rinadi,
// old panel tepasida pog'ona, yuz kattaroq. Rang DOIM sariq (jahlda ham) — kayfiyatni yuz, bug', yonoq ko'rsatadi.
const CX = 110;
const CY = 128;
const D = 26;
const MY = CY + 21;
const chiziq = (d, w = 4.8) => s('path', { d, fill: 'none', stroke: QORA, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });

// 17.12 22:18 (Sultan: «kodda jonli, tabiiy chiqmadi»): Gemini eskizidagidek yumshoq hajm — gradient, yumshoq yonoq, til
const TUS = () =>
  s(
    'defs',
    {},
    s('linearGradient', { id: 'dyM-old', x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': '#FFD83A' }), s('stop', { offset: 0.55, 'stop-color': '#FFC800' }), s('stop', { offset: 1, 'stop-color': '#F7B500' })),
    s('linearGradient', { id: 'dyM-orqa', x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': '#F2B400' }), s('stop', { offset: 1, 'stop-color': '#D99800' })),
    s('linearGradient', { id: 'dyM-varaq', x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': '#FFF9E2' }), s('stop', { offset: 1, 'stop-color': '#FFE592' })),
    s('radialGradient', { id: 'dyM-yonoq' }, s('stop', { offset: 0, 'stop-color': '#FF6F86', 'stop-opacity': 0.85 }), s('stop', { offset: 1, 'stop-color': '#FF6F86', 'stop-opacity': 0 })),
  );

function kozlar(kay) {
  const ko = x =>
    kay === 'quvonch' || kay === 'kuladi'
      ? chiziq(`M${x - 9.5} ${CY + 3}q9.5-12 19 0`, 5.2)
      : kay === 'uyaladi' || kay === 'uyqu'
        ? chiziq(`M${x - 8} ${CY}q8 7.5 16 0`, 4.8)
        : kay === 'qorqdi'
          ? s('g', { class: 'maskot__qorachiq' }, s('circle', { cx: x, cy: CY, r: 10.5, fill: '#fff', stroke: QORA, 'stroke-width': 4 }), s('circle', { cx: x, cy: CY + 1, r: 4.2, fill: QORA }))
          : s('g', { class: 'maskot__qorachiq' }, s('g', { class: 'maskot__ko' }, s('ellipse', { cx: x, cy: CY, rx: 10, ry: 11.5, fill: QORA }), s('circle', { cx: x + 3.2, cy: CY - 4.4, r: 3.5, fill: '#fff' }), s('circle', { cx: x - 2.6, cy: CY + 4, r: 1.3, fill: '#fff', 'fill-opacity': 0.8 })));
  return [ko(CX - D), ko(CX + D)];
}

function qosh(kay) {
  if (kay === 'xafa') return s('path', { class: 'maskot__qosh', d: `M${CX - D - 12} ${CY - 18}l19 8M${CX + D + 12} ${CY - 18}l-19 8`, stroke: QORA, 'stroke-width': 5.2, 'stroke-linecap': 'round' });
  if (kay === 'oylayapti') return chiziq(`M${CX + D - 9} ${CY - 17}q9-6 18 0`, 4.4);
  if (kay === 'qorqdi') return chiziq(`M${CX - D - 9} ${CY - 18}q9-6 16 2M${CX + D + 9} ${CY - 18}q-9-6-16 2`, 4.2);
  return null;
}

function ogiz(kay) {
  if (kay === 'kuladi' || kay === 'quvonch') {
    const k = kay === 'kuladi' ? 1.2 : 0.95;
    const w = 13 * k;
    const hh = 18 * k;
    return s('g', { class: 'maskot__ogiz' }, s('path', { d: `M${CX - w} ${MY - 3}h${2 * w}q0 ${hh}-${w} ${hh}t-${w}-${hh}z`, fill: '#3A1A12' }), s('path', { d: `M${CX - w * 0.62} ${MY - 3 + hh * 0.78}q${w * 0.62}-${hh * 0.42} ${w * 1.24} 0q-${w * 0.62} ${hh * 0.3}-${w * 1.24} 0z`, fill: '#FF7D8C' }));
  }
  if (kay === 'xafa') return chiziq(`M${CX - 10} ${MY + 5}q10-9 20 0`);
  if (kay === 'oylayapti') return chiziq(`M${CX - 7} ${MY + 2}h14`, 4.5);
  if (kay === 'qorqdi') return chiziq(`M${CX - 13} ${MY + 3}l4.3-4 4.3 4 4.4-4 4.3 4 4.3-4 4.4 4`, 3.8);
  if (kay === 'uyaladi') return chiziq(`M${CX - 6} ${MY + 1}q6 5 12 0`, 4.2);
  if (kay === 'uyqu') return s('ellipse', { class: 'maskot__ogiz', cx: CX, cy: MY + 1.5, rx: 4.5, ry: 3.3, fill: QORA });
  return chiziq(`M${CX - 10} ${MY}q10 8.5 20 0`);
}

// 17.12 (Sultan karta 12): Do'kondagi «dk_» kiyimlar ham shu nomlar bilan chiziladi (dk_toj → toj, dk_shapka → qorbobo)
const DK = { dk_toj: 'toj', dk_shapka: 'qorbobo' };
export const libosNomi = l => (l ? DK[l] || String(l).replace(/^dk_/, '') : null);
function libosi(libos) {
  if (libos === 'bayram')
    return s('g', { class: 'maskot__libos' }, s('path', { d: 'M84 78l24-46 24 46z', fill: '#2F80ED' }), s('path', { d: 'M92 64l30 8M100 48l18 6', stroke: '#FFC800', 'stroke-width': 5 }), s('circle', { cx: 108, cy: 30, r: 7, fill: '#D6283A' }));
  // 18.12 (karta 24): Ramazon hayiti — chust do'ppi
  if (libos === 'doppi')
    return s('g', { class: 'maskot__libos' }, s('path', { d: 'M70 78q-2-30 8-36h54q10 6 8 36q-35 8-70 0z', fill: '#1d1d1d' }), s('path', { d: 'M78 42h54', stroke: '#1d1d1d', 'stroke-width': 4 }), ...[84, 105, 126].map(x => s('path', { d: `M${x} 70q-7-10 0-20q7 10 0 20z`, fill: '#fff' })), s('path', { d: 'M71 74q34 8 68 0', stroke: '#fff', 'stroke-width': 2.5, fill: 'none', 'stroke-dasharray': '3 4' }));
  if (libos === 'kepka')
    return s('g', { class: 'maskot__libos' }, s('path', { d: 'M62 80q2-36 44-38q42 2 46 38z', fill: '#2F80ED' }), s('path', { d: 'M140 76q30 0 44 10q-18 4-46 2z', fill: '#1F5FB8' }), s('circle', { cx: 106, cy: 44, r: 5, fill: '#1F5FB8' }), s('path', { d: 'M84 50q6 10 4 28', stroke: '#fff', 'stroke-opacity': 0.5, 'stroke-width': 3, fill: 'none' }));
  if (libos === 'detektiv')
    return s('g', { class: 'maskot__libos' }, s('path', { d: 'M60 82q4-40 46-42q40 2 46 42z', fill: '#8B6A3E' }), s('path', { d: 'M52 80h108q4 6-2 8H54q-6-2-2-8z', fill: '#6E5230' }), s('path', { d: 'M62 70h88', stroke: '#4A3720', 'stroke-width': 6 }), s('path', { d: 'M80 52l-6-12M132 52l6-12', stroke: '#6E5230', 'stroke-width': 5, 'stroke-linecap': 'round' }));
  if (libos === 'gul')
    return s(
      'g',
      { class: 'maskot__libos' },
      ...[0, 72, 144, 216, 288].map(a => s('circle', { cx: 52 + 9 * Math.cos((a * Math.PI) / 180), cy: 46 + 9 * Math.sin((a * Math.PI) / 180), r: 7.5, fill: '#FF7D8C' })),
      s('circle', { cx: 52, cy: 46, r: 6, fill: '#FFE592', stroke: '#F7B500', 'stroke-width': 2 }),
    );
  if (libos === 'naushnik')
    return s('g', { class: 'maskot__libos' }, s('path', { d: 'M30 116q-4-74 78-76q82 2 78 76', fill: 'none', stroke: '#333', 'stroke-width': 8, 'stroke-linecap': 'round' }), s('rect', { x: 16, y: 102, width: 22, height: 36, rx: 10, fill: '#D6283A' }), s('rect', { x: 176, y: 102, width: 22, height: 36, rx: 10, fill: '#D6283A' }));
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

/** Qo'lida narsa (lupa, tayoq) — qo'llar endi yo'q (sodda uslub) */
function narsasi(libos) {
  if (libos === 'kozoynak')
    return s('g', { class: 'maskot__narsa' }, s('circle', { cx: CX - D, cy: CY, r: 17, fill: '#dff1ff', 'fill-opacity': 0.25, stroke: QORA, 'stroke-width': 4.5 }), s('circle', { cx: CX + D, cy: CY, r: 17, fill: '#dff1ff', 'fill-opacity': 0.25, stroke: QORA, 'stroke-width': 4.5 }), chiziq(`M${CX - D + 17} ${CY - 2}q${D - 17} -7 ${2 * (D - 17)} 0`, 4));
  if (libos === 'babochka') return s('g', { class: 'maskot__narsa' }, s('path', { d: `M${CX} 176l-20-11v22zM${CX} 176l20-11v22z`, fill: '#D6283A', stroke: '#9E1A2A', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }), s('circle', { cx: CX, cy: 176, r: 5, fill: '#9E1A2A' }));
  if (libos === 'sharf') return s('g', { class: 'maskot__narsa' }, s('path', { d: 'M24 168q86 16 172 0v14q-86 16-172 0z', fill: '#D6283A' }), s('path', { d: 'M150 178l10 26 14-4-8-24z', fill: '#D6283A' }), s('path', { d: 'M50 172v14M80 175v14M110 176v14M140 175v14M170 172v14', stroke: '#fff', 'stroke-width': 4, 'stroke-opacity': 0.7 }));
  if (libos === 'mantiya') return s('g', { class: 'maskot__narsa' }, s('path', { d: 'M24 166q86 10 172 0l-0.5 9q-1 22-23 22H47q-22 0-23-22z', fill: '#222' }), s('path', { d: `M${CX - 16} 168l16 22 16-22z`, fill: '#fff' }), s('path', { d: `M${CX} 168v22`, stroke: '#ccc', 'stroke-width': 1.5 }));
  if (libos === 'bolga') return s('g', { class: 'maskot__narsa' }, s('path', { d: 'M196 186l18-30', stroke: '#7a4a1d', 'stroke-width': 6, 'stroke-linecap': 'round' }), s('rect', { x: 200, y: 134, width: 30, height: 16, rx: 4, fill: '#8B5A2B', stroke: '#5C3A1A', 'stroke-width': 2.5, transform: 'rotate(30 215 142)' }));
  if (libos === 'portfel') return s('g', { class: 'maskot__narsa' }, s('path', { d: 'M184 166v-6q0-5 5-5h12q5 0 5 5v6', fill: 'none', stroke: '#5C3A1A', 'stroke-width': 4 }), s('rect', { x: 174, y: 165, width: 42, height: 30, rx: 5, fill: '#8B5A2B', stroke: '#5C3A1A', 'stroke-width': 3 }), s('rect', { x: 191, y: 176, width: 8, height: 6, rx: 1.5, fill: '#FFC800' }));
  if (libos === 'tarozi')
    return s('g', { class: 'maskot__narsa' }, s('path', { d: 'M200 196v-56M184 140h32M184 140l-8 18M184 140l8 18M216 140l-8 18M216 140l8 18', stroke: '#C98600', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }), s('path', { d: 'M174 158h20q-2 8-10 8t-10-8zM206 158h20q-2 8-10 8t-10-8z', fill: '#FFB000' }), s('rect', { x: 190, y: 194, width: 20, height: 5, rx: 2, fill: '#C98600' }));
  // 18.12 (karta 24): Mustaqillik kuni — O'zbekiston bayroqchasi
  if (libos === 'bayroq')
    return s('g', { class: 'maskot__narsa maskot__bayroq' }, s('path', { d: 'M182 196V120', stroke: '#8B5A2B', 'stroke-width': 4, 'stroke-linecap': 'round' }), s('rect', { x: 184, y: 120, width: 40, height: 9, fill: '#1EB5E5' }), s('rect', { x: 184, y: 129, width: 40, height: 1.6, fill: '#D6283A' }), s('rect', { x: 184, y: 130.6, width: 40, height: 7, fill: '#fff' }), s('rect', { x: 184, y: 137.6, width: 40, height: 1.6, fill: '#D6283A' }), s('rect', { x: 184, y: 139.2, width: 40, height: 9, fill: '#1EAE57' }), s('circle', { cx: 191, cy: 124.5, r: 2.6, fill: '#fff' }), s('circle', { cx: 192.2, cy: 124.5, r: 2.3, fill: '#1EB5E5' }));
  if (libos === 'lupa') return s('g', { class: 'maskot__narsa' }, s('path', { d: 'M196 170l12 14', stroke: '#7a4a1d', 'stroke-width': 7, 'stroke-linecap': 'round' }), s('circle', { cx: 188, cy: 160, r: 14, fill: '#dff1ff', 'fill-opacity': 0.7, stroke: QORA, 'stroke-width': 5 }));
  if (libos === 'tayoq') return s('g', { class: 'maskot__narsa' }, s('path', { d: 'M192 178l20-40', stroke: '#6b3f1d', 'stroke-width': 6, 'stroke-linecap': 'round' }), s('path', { d: 'M214 124l3 8 8 3-8 3-3 8-3-8-8-3 8-3z', class: 'maskot__uchqun', fill: '#FFC800' }));
  return null;
}

// 17.12 (Sultan karta 1): o'sish 5 bosqich — o'lcham emas, bezak boyib boradi
// 1 yangi papka · 2 yulduz stiker · 3 qizil xatcho'p · 4 oq yorliq · 5 oltin hoshiya va uchqunlar
function bezak(b) {
  if (!b || b < 2) return null;
  const L = [s('path', { class: 'maskot__bezak', d: 'M48 172l3 7 7 1-5 5 1.5 7-6.5-3.5-6.5 3.5 1.5-7-5-5 7-1z', fill: '#fff', stroke: '#E9A800', 'stroke-width': 2, 'stroke-linejoin': 'round' })];
  if (b >= 3) L.unshift(s('path', { class: 'maskot__bezak', d: 'M150 58h14v36l-7-6-7 6z', fill: '#D6283A' }));
  if (b >= 4) L.push(s('g', { class: 'maskot__bezak' }, s('rect', { x: 140, y: 170, width: 38, height: 16, rx: 4, fill: '#fff', 'fill-opacity': 0.9 }), s('path', { d: 'M146 176h24M146 181h16', stroke: '#C9C3B0', 'stroke-width': 2.2, 'stroke-linecap': 'round' })));
  if (b >= 5)
    L.push(
      s('path', { class: 'maskot__bezak', d: 'M20 98q0-12 12-12h60q7 0 11-5l5-6q4-5 11-5h69q12 0 12 12l-3 88q-1 22-23 22H47q-22 0-23-22z', fill: 'none', stroke: '#FFB000', 'stroke-width': 4 }),
      s('path', { class: 'maskot__uchqun', d: 'M10 120l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z', fill: '#FFB000' }),
      s('path', { class: 'maskot__uchqun', d: 'M206 92l2 5 5 2-5 2-2 5-2-5-5-2 5-2z', fill: '#FFB000' }),
    );
  return s('g', {}, ...L);
}

function qoshimcha(kay) {
  if (kay === 'quvonch') return s('g', { class: 'maskot__yulduz', fill: '#FFC800' }, s('path', { d: 'M24 64l4 10 10 4-10 4-4 10-4-10-10-4 10-4z' }), s('path', { d: 'M186 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z' }));
  if (kay === 'oylayapti') return s('g', { class: 'maskot__fikr', fill: QORA, 'fill-opacity': 0.22 }, s('circle', { cx: 168, cy: 62, r: 5 }), s('circle', { cx: 182, cy: 44, r: 8 }));
  if (kay === 'xafa') {
    const bug = (x, y) => s('path', { d: `M${x} ${y}a6 6 0 0 1 9-6a7 7 0 0 1 12 2a6 6 0 0 1-2 11h-15a6 6 0 0 1-4-7z`, fill: '#fff', stroke: QORA, 'stroke-width': 3, 'stroke-linejoin': 'round' });
    return s('g', { class: 'maskot__bug' }, bug(-2, 80), bug(198, 72));
  }
  if (kay === 'qorqdi') return s('path', { class: 'maskot__ter', d: 'M210 84q-7 10-7 14a7 7 0 0 0 14 0q0-4-7-14z', fill: '#7cc6ff', stroke: QORA, 'stroke-width': 2.5 });
  if (kay === 'uyqu') return s('text', { class: 'maskot__z', x: 178, y: 40, 'font-size': 24, 'font-weight': 800, fill: QORA, 'fill-opacity': 0.5 }, 'z');
  return null;
}

export function maskot({ kay = 'salom', libos = null, o = 120, gapir = false, cls = '', gaplar = GAPLAR, ayt = false, sodda = false, bosqich = 0 } = {}) {
  libos = libosNomi(libos);
  const svg = s(
    'svg',
    { viewBox: '0 0 220 210', width: o, height: Math.round((o * 210) / 220), 'aria-hidden': 'true', class: 'maskot__svg' },
    TUS(),
    qoshimcha(kay),
    !sodda && s('ellipse', { class: 'maskot__soya', cx: 110, cy: 198, rx: 74, ry: 6, fill: '#000', 'fill-opacity': 0.08 }),
    s(
      'g',
      { class: 'maskot__tana' },
      // orqa panel (quloqchali) — old paneldan har tomondan 6px tor, burchaklari chiqib turmaydi
      s('path', { class: 'maskot__quloq', d: 'M28 62q0-16 16-16h34q8 0 12 6l6 8h74q16 0 16 16v90H28z', fill: 'url(#dyM-orqa)' }),
      s('rect', { class: 'maskot__varaq', x: 40, y: 60, width: 140, height: 52, rx: 7, fill: 'url(#dyM-varaq)', transform: 'rotate(-2 110 87)' }),
      // old panel: tepasida yumshoq pog'ona (papka og'zi)
      s('path', { class: 'maskot__badan', d: 'M20 98q0-12 12-12h60q7 0 11-5l5-6q4-5 11-5h69q12 0 12 12l-3 88q-1 22-23 22H47q-22 0-23-22z', fill: 'url(#dyM-old)' }),
      s('path', { d: 'M34 90h56q6 0 9-4', fill: 'none', stroke: '#fff', 'stroke-opacity': 0.55, 'stroke-width': 3.5, 'stroke-linecap': 'round' }),
      s('path', { d: 'M24 170q1 22 23 22h126q22 0 23-22l0.3-5q-2 17-23.3 17H47q-21 0-23-17z', fill: '#E9A800', 'fill-opacity': 0.55 }),
      // yonoqlar doim och pushti; kulganda va uyalganda qizaradi
      s('g', { class: 'maskot__yonoq', fill: 'url(#dyM-yonoq)' }, s('ellipse', { cx: CX - D - 15, cy: MY - 5, rx: 14, ry: 9 }), s('ellipse', { cx: CX + D + 15, cy: MY - 5, rx: 14, ry: 9 })),
      qosh(kay),
      kozlar(kay),
      ogiz(kay),
      bezak(bosqich),
      narsasi(libos),
      s('g', { transform: 'translate(5 -4)' }, libosi(libos)),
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
  // 17.12 (Sultan karta 5): pet natijani eslab qoladi — natija sahifasidan chiqqach munosabat bildiradi
  dispatchEvent(new CustomEvent('dy:natija', { detail: { foiz } }));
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
