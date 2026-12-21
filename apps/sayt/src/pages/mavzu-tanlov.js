// P66b + P70 (12.12, Sultan): mavzu bosilganda o'yin tanlash oynasi — barcha o'yin turlari, mavzuning hamma savollari bilan mashq.
// Tanlangan o'yin darhol boshlanadi (P81: zanjir quruvchisiz).
import { h } from '../core/dom.js';
import { MEXANIKA, MEX_TALAB } from '../data/katalog.js';
import { ozlashFoiz } from '../core/ozlash.js';
import { ikon } from '../ui/ikon.js';

const SOZ_FAN = { jh: 1, dhn: 1 };
/** Mavzu uchun mavjud o'yinlar: { fan, t, tur:Set('quiz'|'xotira'|'tasnif') } */
export function mavzuOyinlari(m) {
  const bor = { q: m.tur.has('quiz'), p: m.tur.has('xotira'), t: m.tur.has('tasnif'), w: !!SOZ_FAN[m.fan], o: m.fan === 'xoh' };
  return MEXANIKA.filter(x => x.tur !== 'sinf' && bor[MEX_TALAB[x.id]]);
}

export function mavzuPanel(m, { savol = 0, oqish } = {}) {
  const set = m.fan + '-' + m.t;
  const foiz = ozlashFoiz(set, savol);
  const L = mavzuOyinlari(m);
  return h(
    'div.mt',
    // 18.12 (Sultan karta 3): mavzu qatorida tugma yo'q — O'qish shu oynada
    oqish && h('a.mt-oqish', { href: oqish }, ikon('maqola', { o: 20 }), 'Mavzuni o‘qish'),
    h(
      'a.mt-mashq',
      { href: '/mashq/mavzu?set=' + set },
      h('span.mt-mashq__ik', ikon('vazifa', { o: 26 })),
      h('span.mt-mashq__matn', h('strong', 'Mashq: mavzuning barcha savollari'), h('span.kichik', (savol ? savol + ' ta savol · ' : '') + 'har raund yangi aralash, xatolar qaytadi')),
      foiz != null && h('span.mt-foiz', { style: { '--f': foiz } }, foiz + '%'),
    ),
    h('h3.mt-sar', 'Yoki o‘yin shaklida · ' + L.length + ' ta o‘yin'),
    h(
      'div.mt-tor',
      ...L.map(x =>
        h(
          'a.mt-oyin',
          { href: '/oyin/' + x.id + '?set=' + set + '&go=1&yk=1' },
          h('img', { src: x.rasm, alt: '', loading: 'lazy', width: 96, height: 64, onerror: e => e.target.remove() }),
          h('strong', x.nom),
          h('span.kichik', x.tavsif),
        ),
      ),
    ),
  );
}

/** Ro'yxatdan mavzu bosilganda — pastdan chiqadigan oyna. */
export function mavzuOyna(m, nom, savol, oqish) {
  const d = h(
    'dialog.mt-oyna',
    h('div.mt-oyna__bosh', h('strong', nom), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))),
    mavzuPanel(m, { savol, oqish }),
  );
  d.addEventListener('click', e => (e.target === d || e.target.closest('a')) && d.close());
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}
