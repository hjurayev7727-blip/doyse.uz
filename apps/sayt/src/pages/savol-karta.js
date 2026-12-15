// Bitta test savoli: tahrirlash maydonlari va o'qish ko'rinishi (16.12) — AI savol, talaba savoli va kutubxona sahifalari uchun.
import './studiya.css';
import './imtihon.css';
import './darsmuharrir.css';
import './ai-savol.css';
import { h } from '../core/dom.js';
import { S } from '../core/sessiya.js';
import { ikon } from '../ui/ikon.js';

export const tok = () => ({ token: S.token, stok: S.stok || undefined });
export const boshSavol = () => ({ q: '', o: ['', '', '', ''], c: 0, e: '', s: '' });
/** Bo'sh variantlar tashlanadi, to'g'ri javob o'z variantida qoladi. Belgilangan javob bo'sh bo'lsa c = -1. */
export const savolTayyor = x => {
  const o = x.o.map(v => v.trim());
  return { q: x.q.trim(), o: o.filter(Boolean), c: o[x.c] ? o.slice(0, x.c).filter(Boolean).length : -1, e: x.e.trim(), s: x.s.trim() };
};
let n = 0;
/** Maydonlar to'g'ridan-to'g'ri x ni yangilaydi; ozgar — har yozuvda. */
export function savolMaydon(x, ozgar = () => {}) {
  while (x.o.length < 4) x.o.push('');
  const guruh = 'as-c' + ++n;
  const yoz = (k, teg, o) => h(teg, { value: teg.startsWith('input') ? x[k] : null, 'aria-label': o.placeholder, ...o, oninput: e => ((x[k] = e.target.value), ozgar()) }, teg.startsWith('textarea') ? x[k] : null);
  return h(
    'div.as-maydon',
    yoz('q', 'textarea.kiritma', { rows: 2, maxlength: 240, placeholder: 'Savol matni' }),
    h(
      'div.yr-var',
      x.o.map((v, j) =>
        h(
          'div.yr-v',
          h('input', { type: 'radio', name: guruh, checked: x.c === j, 'aria-label': 'To‘g‘ri javob: ' + 'ABCD'[j], onchange: () => ((x.c = j), ozgar()) }),
          h('input.kiritma', { value: v, maxlength: 120, placeholder: 'ABCD'[j] + ' variant', 'aria-label': 'ABCD'[j] + ' variant', oninput: e => ((x.o[j] = e.target.value), ozgar()) }),
        ),
      ),
    ),
    h('div.as-ikki', yoz('s', 'input.kiritma', { maxlength: 60, placeholder: 'Modda: JK 97-modda' }), yoz('e', 'input.kiritma', { maxlength: 230, placeholder: 'Izoh: nega shu javob to‘g‘ri' })),
  );
}
export const moddaTeg = s => s && h('span.ish-teg', s);
/** To'plamdagi savol (barcha turlari): variantlar yoki bitta javob, izoh. */
export const savolOqish = x => [
  x.o && h(x.tur === 'tr' ? 'ol.as-javob' : 'ul.as-javob', x.o.map((v, j) => h(j === x.c ? 'li.as-javob__ha' : 'li', j === x.c && ikon('tasdiq', { o: 18 }), x.tur === 'tr' && j + 1 + '.', v))),
  x.w && h('p', h('b', 'Javob: '), x.w),
  x.e && h('p', x.tur === 'og' && h('b', 'Javob: '), x.e),
  x.mu && h('p.kichik', 'Tuzgan: ' + x.mu),
];
/** Taklif (P7): kazus, savol, javob, modda; test — ustozga noto'g'ri variantlar ham. */
export function taklifMaydon(x, { test } = {}) {
  const m = (teg, k, nom, o = {}) => h(teg + '.kiritma', { maxlength: 240, ...(teg === 'input' ? { value: x[k] } : {}), placeholder: nom, 'aria-label': nom, oninput: e => (x[k] = e.target.value), ...o }, teg === 'textarea' ? x[k] : null);
  x.x = [0, 1, 2].map(j => x.x?.[j] || '');
  return h(
    'div.as-maydon',
    m('textarea', 'kz', 'Kazus', { rows: 3 }),
    m('textarea', 'q', 'Savol', { rows: 2 }),
    h('div.as-ikki', m('input', 'j', 'Javob', { maxlength: 230 }), m('input', 's', 'Modda (ixtiyoriy)', { maxlength: 60 })),
    test && h('div.as-ikki', x.x.map((v, j) => h('input.kiritma', { value: v, maxlength: 120, placeholder: 'Noto‘g‘ri variant', 'aria-label': j + 1 + '-noto‘g‘ri variant', oninput: e => (x.x[j] = e.target.value) }))),
  );
}
