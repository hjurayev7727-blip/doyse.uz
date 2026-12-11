// Xizmat sahifasi (H14, my.gov.uz uslubi): nom, vaqt, foydalanuvchilar, reyting, Boshlash, Sevimlilarga, ulashish, ochiladigan ma'lumot bloklari.
import { h, son } from '../core/dom.js';
import { kirganmi } from '../core/sessiya.js';
import { songgiQosh } from '../core/malumot.js';
import { sarlavha, tugma, xabarnoma, kirishKerak } from './komponent.js';
import { ikon } from './ikon.js';

const K_SEV = 'dy_sevimli';
export const sevimlilar = () => {
  try {
    return JSON.parse(localStorage.getItem(K_SEV) || '[]');
  } catch {
    return [];
  }
};
const sevSaqla = L => {
  try {
    localStorage.setItem(K_SEV, JSON.stringify(L));
  } catch {}
};

export function xizmatSahifa({ yol, nom, tavsif, rasm, ikonka = 'yana', vaqt, soni, reyting, boshlash, bloklar = [], url = location.pathname, kirishShart = true }) {
  songgiQosh({ nom, url, ikonka });
  const sev = sevimlilar().some(x => x.url === url);
  const sevBtn = tugma(sev ? 'Sevimlilarda' : 'Sevimlilarga', {
    tur: 'oq',
    ikonka: 'yulduz',
    onclick: e => {
      const L = sevimlilar();
      const bor = L.some(x => x.url === url);
      sevSaqla(bor ? L.filter(x => x.url !== url) : [{ nom, url, ikonka }, ...L].slice(0, 50));
      e.currentTarget.querySelector('span').textContent = bor ? 'Sevimlilarga' : 'Sevimlilarda';
      xabarnoma(bor ? 'Sevimlilardan olindi' : "Sevimlilarga qo'shildi");
    },
  });
  const ulash = tugma('', {
    tur: 'oq',
    ikonka: 'ulash',
    ariaLabel: 'Ulashish',
    onclick: async () => {
      const u = 'https://doyse.uz' + url;
      if (navigator.share) return navigator.share({ title: nom, url: u }).catch(() => {});
      await navigator.clipboard?.writeText(u);
      xabarnoma('Havola nusxalandi');
    },
  });
  return h(
    'div.sahifa.xizmat',
    sarlavha({ yol, nom }),
    h(
      'section.xizmat__bosh.karta',
      rasm ? h('img.xizmat__rasm', { src: rasm, alt: '', width: 220, height: 150, decoding: 'async' }) : h('span.xizmat__ikon', ikon(ikonka, { o: 34 })),
      h(
        'div.xizmat__matn',
        tavsif && h('p', tavsif),
        h(
          'ul.xizmat__meta',
          vaqt && h('li', ikon('soat', { o: 16 }), vaqt),
          soni > 0 && h('li', ikon('odamlar', { o: 16 }), son(soni, true) + ' marta'),
          reyting && h('li', ikon('yulduz', { o: 16, sinf: 'ikon--yulduz' }), String(reyting).replace('.', ',')),
        ),
        h(
          'div.xizmat__amal',
          kirishShart && !kirganmi()
            ? tugma('Kirish va boshlash', { href: '/kirish?qayt=' + encodeURIComponent(url), ikonka: 'strelka' })
            : typeof boshlash === 'string'
              ? tugma('Boshlash', { href: boshlash, ikonka: 'strelka' })
              : tugma('Boshlash', { onclick: boshlash, ikonka: 'strelka' }),
          sevBtn,
          ulash,
        ),
      ),
    ),
    kirishShart && !kirganmi() && kirishKerak(nom),
    ...bloklar.map((b, i) => h('details.xizmat__blok', { open: i === 0 }, h('summary', b.nom, ikon('ong', { o: 18 })), h('div.xizmat__blok-ichi', b.ichi))),
  );
}
