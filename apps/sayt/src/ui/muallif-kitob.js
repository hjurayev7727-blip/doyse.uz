// 18.12 (Sultan): Sertifikat pastida «Qonunchilik to'plami» va «Darslik testlari» plitkalari o'rniga — muallif kitoblari kartasi:
// 3 kitob, har birida elektron va bosma sotib olish (mavjud web.kitob.buy / web.kitob.bosma, Payme).
import { h, son } from '../core/dom.js';
import { kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { kirishUrl, sekSarlavha } from './komponent.js';
import { ikon } from './ikon.js';
import { KITOBLAR } from '../data/kitoblar.js';
import '../styles/muallif-kitob.css';

// narxlar server bilan bir xil (apps/api/src/kitobsot.mjs KITOB_NARX)
const NARX = {
  'qonunchilik-1': { pdf: 5000, rangli: 55000, 'oq-qora': 45000 },
  'qonunchilik-2': { pdf: 5000, rangli: 55000, 'oq-qora': 45000 },
  dha: { pdf: 5000, rangli: 35000, 'oq-qora': 25000 },
};
const so = n => son(n) + ' so‘m';

async function oyna(k, tur) {
  if (!kirganmi()) return bor(kirishUrl());
  const [{ elektronOlish, bosmaBuyurtma }] = await Promise.all([import('./kitobsot.js'), import('../pages/kitob.css')]);
  const narx = NARX[k.id];
  const ichi = tur === 'pdf' ? elektronOlish(k.id, narx) : bosmaBuyurtma(k.id, narx);
  if (tur !== 'pdf') ichi.open = true;
  const d = h(
    'dialog.mk-oyna',
    { 'aria-label': k.nom },
    h('div.mk-oyna__bosh', h('img', { src: k.muqova, alt: '', width: 56, height: 78 }), h('div', h('strong', k.nom), h('small', tur === 'pdf' ? 'Elektron nusxa · saytda o‘qiladi' : 'Bosma nusxa · yetkazib beriladi')), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))),
    ichi,
  );
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}

const kitob = k =>
  h(
    'article.mk-k',
    h('a.mk-k__muq', { href: '/kitob/' + k.id, 'aria-label': k.nom + ' — o‘qib ko‘rish' }, h('img', { src: k.muqova, alt: '', decoding: 'async', width: 150, height: 212 })),
    h('strong.mk-k__nom', ...(([a, b]) => (b ? [a, h('span.mk-k__qism', b)] : [a]))(k.nom.split(' · '))),
    h('small.mk-k__iz', k.izoh),
    h(
      'div.mk-k__amal',
      h('button.mk-b.mk-b--e', { type: 'button', onclick: () => oyna(k, 'pdf') }, h('span', 'Elektron'), h('b', so(NARX[k.id].pdf))),
      h('button.mk-b', { type: 'button', onclick: () => oyna(k, 'bosma') }, h('span', 'Bosma'), h('b', so(NARX[k.id]['oq-qora']))),
    ),
  );

export const muallifKitoblar = () =>
  h('section.mk', { 'aria-labelledby': 'mk-s' }, sekSarlavha('Muallif kitoblari', { id: 'mk-s' }), h('div.mk-tor', ...KITOBLAR.map(kitob)));
