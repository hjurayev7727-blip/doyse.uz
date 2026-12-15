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
    yoz('q', 'textarea.kiritma', { rows: 2, maxlength: 300, placeholder: 'Savol matni' }),
    h(
      'div.yr-var',
      x.o.map((v, j) =>
        h(
          'div.yr-v',
          h('input', { type: 'radio', name: guruh, checked: x.c === j, 'aria-label': 'To‘g‘ri javob: ' + 'ABCD'[j], onchange: () => ((x.c = j), ozgar()) }),
          h('input.kiritma', { value: v, maxlength: 160, placeholder: 'ABCD'[j] + ' variant', 'aria-label': 'ABCD'[j] + ' variant', oninput: e => ((x.o[j] = e.target.value), ozgar()) }),
        ),
      ),
    ),
    h('div.as-ikki', yoz('s', 'input.kiritma', { maxlength: 60, placeholder: 'Modda: JK 97-modda' }), yoz('e', 'input.kiritma', { maxlength: 400, placeholder: 'Izoh: nega shu javob to‘g‘ri' })),
  );
}
export const moddaTeg = s => s && h('span.ish-teg', s);
export const savolOqish = x => [
  h('ul.as-javob', x.o.map((v, j) => h(j === x.c ? 'li.as-javob__ha' : 'li', j === x.c && ikon('tasdiq', { o: 18 }), v))),
  x.e && h('p.kichik', x.e),
];
