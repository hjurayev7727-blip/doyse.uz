// Vaqt yo'li (15.12): poyezd, samolyot yoki baliq savol vaqti davomida sekin yuradi va manzilga aynan vaqt tugaganda yetadi.
// Bitta manba: yakka o'yin (mexanika.js) va katta doska (jonli.js). Tezlik = savol vaqti, alohida taymer yo'q (CSS animatsiya).
import { h } from '../core/dom.js';
import { shakl } from './shakl.js';
import './yolda.css';

const JISM = {
  bal: () => [h('i.o-yolda__bosh'), [0, 1, 2, 3].map(j => h('i.o-yolda__vagon', { class: 'o-k' + j }, shakl(j)))],
  plane: () => '✈',
  fish: () => h('i.o-yolda__baliq'),
};
/** Harakati savol vaqtiga bog'langan o'yinlar. */
export const harakatli = k => k in JISM;
/** jami — savolning to'liq vaqti (ms), qoldi — tugashiga qolgan vaqt (kech ochilgan ekran ham to'g'ri joydan davom etadi). */
export const yolda = (k, jami, qoldi = jami) => h('div.o-yolda', { class: 'o-yolda--' + k, 'aria-hidden': 'true', style: { '--jami': jami + 'ms', '--otgan': Math.min(0, qoldi - jami) + 'ms' } }, h('div.o-yolda__jism', JISM[k]()), h('i.o-yolda__manzil'));
