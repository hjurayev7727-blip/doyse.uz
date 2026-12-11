// Kitoblar bloki (Bosh sahifa + Sertifikat): 3 ta muqova qatori. O'qish faqat ro'yxatdan o'tganlarga (11.12 qarori).
import { h } from '../core/dom.js';
import { kirganmi } from '../core/sessiya.js';
import { ikon } from './ikon.js';
import { KITOBLAR } from '../data/kitoblar.js';

export function kitoblarBlok({ id = 'kitoblar', izoh = 'Sertifikatga tayyorlov uchun asosiy kitoblar' } = {}) {
  return h(
    'section.kitoblar',
    { id, 'aria-labelledby': id + '-s' },
    h('div.kitoblar__bosh', h('h2.h3', { id: id + '-s' }, 'Kitoblar'), h('p.kichik', izoh)),
    h('div.kitoblar__qator', ...KITOBLAR.map(kitob)),
  );
}

function kitob(k) {
  const tayyor = !!k.fayl;
  const url = !tayyor ? null : kirganmi() ? k.fayl : '/kirish?qayt=' + encodeURIComponent(location.pathname);
  return h(
    tayyor ? 'a.kitob' : 'div.kitob.kitob--kutish',
    tayyor ? { href: url, ...(kirganmi() ? { target: '_blank', rel: 'noopener' } : {}) } : { 'aria-disabled': 'true' },
    h('span.kitob__muqova', k.muqova ? h('img', { src: k.muqova, alt: '', loading: 'lazy', width: 150, height: 200 }) : ikon('fanlar', { o: 36 })),
    h('span.kitob__matn', h('strong', k.nom), h('span.kichik', tayyor ? (kirganmi() ? 'O‘qish' : 'Kirib o‘qing') : 'Tez orada')),
  );
}
