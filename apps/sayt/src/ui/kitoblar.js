// Kitoblar bloki (Bosh sahifa + Sertifikat): 3 ta muqova qatori. O'qish faqat ro'yxatdan o'tganlarga (11.12 qarori).
// Bosilganda saytdagi o'qish oynasi (/kitob/:id) ochiladi: PDF berilmaydi, yuklab olinmaydi.
import { h } from '../core/dom.js';
import { kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { KITOBLAR } from '../data/kitoblar.js';

export function kitoblarBlok({ id = 'kitoblar', izoh = 'Sertifikatga tayyorlov uchun asosiy kitoblar' } = {}) {
  return h(
    'section.kitoblar',
    { id, 'aria-labelledby': id + '-s' },
    h('div.kitoblar__bosh', h('h2.h3', { id: id + '-s' }, 'Kitoblar'), izoh ? h('p.kichik', izoh) : null),
    h('div.kitoblar__qator', ...KITOBLAR.map(kitob)),
  );
}

function kitob(k) {
  const el = h(
    'button.kitob',
    { type: 'button', onclick: () => bor(kirganmi() ? '/kitob/' + k.id : '/kirish?qayt=' + encodeURIComponent('/kitob/' + k.id)), 'aria-label': k.nom + (kirganmi() ? ' — o‘qish' : ' — kirib o‘qing') },
    h('span.kitob__muqova', h('img', { src: k.muqova, alt: '', loading: 'lazy', width: 150, height: 212 })),
    h('span.kitob__matn', h('strong', k.nom), h('span.kichik', k.izoh), h('span.kitob__holat', kirganmi() ? 'Saytda o‘qish' : 'Kirib o‘qing')),
  );
  return el;
}
