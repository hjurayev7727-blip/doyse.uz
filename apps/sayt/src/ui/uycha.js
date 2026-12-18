// 18.12 (Sultan): pastki tab markazidagi ✦ o'rniga Doysecha uychasi — liquid glass devor, sariq tom (papka quloqchasi),
// qizil kamar eshik, sariq chiroqli deraza, mo'ridan tutun. Pet qimirlatilmasa shu yerda turadi (ui/pet.js).
// Uychani bosish — Studio (eski ✦ tugmasi bilan bir xil havola). Pet uxlasa: chiroq o'chadi, derazadan «z» chiqadi.
import { h } from '../core/dom.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (teg, at = {}, ...bola) => {
  const e = document.createElementNS(NS, teg);
  for (const [k, v] of Object.entries(at)) e.setAttribute(k, v);
  e.append(...bola);
  return e;
};

function tom() {
  // viewBox 72×34: tom uchburchagi yumaloq burchakli, chapda papka quloqchasidek kichik pog'ona, o'ngda mo'ri
  const id = 'uyTom';
  return svg(
    'svg',
    { class: 'uy__tom', viewBox: '0 0 72 34', 'aria-hidden': 'true' },
    svg(
      'defs',
      {},
      svg('linearGradient', { id, x1: '0', y1: '0', x2: '0', y2: '1' }, svg('stop', { offset: '0', 'stop-color': '#FFE27A' }), svg('stop', { offset: '.55', 'stop-color': '#FFC800' }), svg('stop', { offset: '1', 'stop-color': '#F2A900' })),
    ),
    // mo'ri (to'q ko'k, sariq qalpoqcha)
    svg('rect', { x: '48', y: '5', width: '8', height: '16', rx: '2', fill: '#0F172A' }),
    svg('rect', { x: '46.5', y: '3', width: '11', height: '4', rx: '2', fill: '#FFC800' }),
    // tom
    svg('path', { d: 'M5 29 L33 6.5 Q36 4.2 39 6.5 L67 29 Q69 31.5 66 32 H6 Q3 31.5 5 29 Z', fill: `url(#${id})`, stroke: '#E9A300', 'stroke-width': '1', 'stroke-linejoin': 'round' }),
    // papka quloqchasi — tom chap yonbag'rida och chiziq
    svg('path', { d: 'M12 26 L22 18', stroke: 'rgba(255,255,255,.75)', 'stroke-width': '2.4', 'stroke-linecap': 'round' }),
  );
}

export function uycha() {
  return h(
    'span.uy',
    { 'aria-hidden': 'true' },
    h('span.uy__tutun', h('i'), h('i'), h('i')),
    h('span.uy__bayroq'),
    h(
      'span.uy__devor',
      h('span.uy__deraza', h('span.uy__z', 'z'), h('span.uy__z', 'z')),
      h('span.uy__eshik'),
    ),
    tom(),
    h('i.uy__yalt'),
  );
}
