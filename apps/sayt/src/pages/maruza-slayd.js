// 17.12: ma'ruza slaydlari — doska (efir.js) va talaba telefoni (jonli.js) uchun bitta ko'rinish.
import './maruza-slayd.css';
import { h } from '../core/dom.js';

export const mp4Url = f => (f.startsWith('/') ? f : '/api/tq/' + f);
const rasmUrl = f => (f.startsWith('/') ? f : '/api/tq/' + f);
/** M12 ko'rinishidagi slayd: t — rasm fon + sarlavha + bandlar birma-bir; tl, fl, tb, iq — yangi turlar. */
export function slaydKorinish(g) {
  if (g.k === 'tl')
    return h('div.ef-tl', g.h ? h('h2', g.h) : null, h('ol.ef-tl__q', (g.it || []).map((y, i) => h('li', { style: { '--i': i } }, h('b', y.d), h('span', y.t)))));
  if (g.k === 'fl')
    return h(
      'div.ef-fl',
      g.h ? h('h2', g.h) : null,
      h('div.ef-fl__q', (g.it || []).map((y, i) => h('button.ef-fl__k', { type: 'button', style: { '--i': i }, 'aria-pressed': 'false', onclick: e => e.currentTarget.setAttribute('aria-pressed', String(e.currentTarget.getAttribute('aria-pressed') !== 'true')) }, h('span.ef-fl__old', y.a), h('span.ef-fl__orqa', y.b)))),
    );
  if (g.k === 'tb')
    return h('div.ef-tb', g.h ? h('h2', g.h) : null, h('table', h('thead', h('tr', g.cols.map(c => h('th', c)))), h('tbody', g.rows.map((r, i) => h('tr', { style: { '--i': i } }, r.map(c => h('td', c)))))));
  if (g.k === 'iq')
    return h('div.ef-iq', g.img ? h('div.ef-iq__fon', { style: { backgroundImage: 'url(' + rasmUrl(g.img) + ')' } }) : null, h('blockquote', g.h ? h('small', g.h) : null, h('p', g.txt), g.src ? h('cite', g.src) : null));
  const L = String(g.txt || '').split('\n').filter(Boolean);
  // rasm bo'lsa — butun slayd foni (M12 kabi), matn ustida qora parda
  return h(
    'div.ef-slayd' + (g.img ? '.ef-slayd--fon' : ''),
    g.img ? h('div.ef-slayd__fon', { style: { backgroundImage: 'url(' + rasmUrl(g.img) + ')' } }) : null,
    h('div.ef-slayd__ichi', g.no ? h('small.ef-slayd__no', g.no) : null, g.h ? h('h2', g.h) : null, g.h && g.img ? h('i.ef-slayd__chiziq') : null, L.length > 1 ? h('ul', L.map((t, i) => h('li', { style: { '--i': i } }, t))) : L.map(t => h('p', t))),
  );
}

/* ---- 17.12: chempion sertifikati (doska; telefonda — jonli.js) ---- */
export const sertifikat = (ism, dars) =>
  h(
    'div.ef-sert',
    h('small', 'DOYSE · SERTIFIKAT'),
    h('h2', 'Duel turnir chempioni'),
    h('strong', ism),
    h('p', dars),
    h('span', new Date().toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' })),
  );
