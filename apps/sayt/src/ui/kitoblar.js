// Kitoblar bloki (Bosh sahifa va Sertifikat). 12.12 (Sultan): katta muqovalar emas — my.gov kabi ixcham ro'yxat:
// kichik muqova + nom + narx; 12.12 13:49: «O'qish» va «Sotib olish» ikkalasi ko'rinsin; qatorni bosish — saytda o'qish, «Sotib olish» — o'qish oynasidagi to'lov qismiga (telefon va mini ilovada ham).
import { h, son } from '../core/dom.js';
import { kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { KITOBLAR } from '../data/kitoblar.js';

const manzil = (id, sotib) => {
  const u = '/kitob/' + id + (sotib ? '#sotib' : '');
  return kirganmi() ? u : '/kirish?qayt=' + encodeURIComponent(u);
};

export function kitoblarBlok({ id = 'kitoblar', izoh = null } = {}) {
  return h(
    'section.kitoblar',
    { id, 'aria-labelledby': id + '-s' },
    h('div.kitoblar__bosh', h('h2.h3', { id: id + '-s' }, 'Kitoblar'), izoh ? h('p.kichik', izoh) : null),
    h('div.ruyxat.kitob-ruyxat', ...KITOBLAR.map(kitob)),
  );
}

function kitob(k) {
  return h(
    'div.kitob-qator',
    h(
      'a.qator',
      { href: manzil(k.id), onclick: e => (e.preventDefault(), bor(manzil(k.id))) },
      h('img.kitob-qator__muqova', { src: k.muqova, alt: '', loading: 'lazy', decoding: 'async', width: 40, height: 56 }),
      h('span.qator__matn', h('span.qator__nom', k.nom), h('span.qator__meta', h('span', k.izoh), h('span', son(k.pdf) + ' so‘mdan'))),
    ),
    h(
      'div.kitob-qator__amal',
      h('a.kitob-qator__oqish', { href: manzil(k.id), onclick: e => (e.preventDefault(), bor(manzil(k.id))) }, "O'qish"),
      h('a.kitob-qator__sotib', { href: manzil(k.id, true), onclick: e => (e.preventDefault(), bor(manzil(k.id, true))) }, 'Sotib olish'),
      // P98 (12.12): telefonda bitta «Ochish» — sotib olish kitob ichida
      h('a.kitob-qator__ochish', { href: manzil(k.id), onclick: e => (e.preventDefault(), bor(manzil(k.id))) }, 'Ochish'),
    ),
  );
}

/** Q26 (12.12): Bosh sahifada kitoblar — faqat muqovalar qatori, matnsiz (bosilsa kitob ochiladi). */
export function kitobMuqovalar() {
  return h(
    'section.kitob-muq',
    { 'aria-label': 'Kitoblar' },
    h('h2.h3', 'Kitoblar'),
    h(
      'div.kitob-muq__qator',
      ...KITOBLAR.map(k => h('a.kitob-muq__k', { href: manzil(k.id), title: k.nom, 'aria-label': k.nom, onclick: e => (e.preventDefault(), bor(manzil(k.id))) }, h('img', { src: k.muqova, alt: k.nom, loading: 'lazy', decoding: 'async', width: 120, height: 170 })))),
  );
}
