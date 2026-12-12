// Tanishtiruv sahifasi (M7, N9): test/mashq/o'yin oldidan — nima o'rganasiz, savollar soni, vaqt, oxirgi natijangiz, Boshlash.
// Sevimlilar va ulashish tugmalari yo'q (M7). Ichida ochiladigan ma'lumot bloklari.
import { h, son } from '../core/dom.js';
import { kirganmi } from '../core/sessiya.js';
import { songgiQosh } from '../core/malumot.js';
import { sarlavha, tugma } from './komponent.js';
import { ikon } from './ikon.js';

export function xizmatSahifa({ yol, nom, tavsif, rasm, ikonka = 'yana', vaqt, savollar, natija, soni, reyting, boshlash, bajarildi, bloklar = [], url = location.pathname, kirishShart = true }) {
  songgiQosh({ nom, url, ikonka });
  return h(
    'div.sahifa.xizmat',
    sarlavha({ yol, nom }),
    h(
      'section.xizmat__bosh.karta',
      rasm ? h('img.xizmat__rasm', { src: rasm, alt: '', width: 220, height: 150, decoding: 'async', loading: 'eager' }) : h('span.xizmat__ikon', ikon(ikonka, { o: 34 })),
      h(
        'div.xizmat__matn',
        tavsif && h('p', tavsif),
        h(
          'ul.xizmat__meta',
          savollar > 0 && h('li', ikon('vazifa', { o: 16 }), son(savollar) + ' ta savol'),
          vaqt && h('li', ikon('soat', { o: 16 }), vaqt),
          natija != null && h('li', ikon('grafik', { o: 16 }), 'oxirgi natijangiz: ' + natija),
          soni > 0 && h('li', ikon('odamlar', { o: 16 }), son(soni, true) + ' marta'),
          reyting && h('li', ikon('yulduz', { o: 16, sinf: 'ikon--yulduz' }), String(reyting).replace('.', ',')),
        ),
        h(
          'div.xizmat__amal',
          // P61 (12.12): bugun bajarilgan bo'lsa — «Bajarildi ✓» + natija + ko'rib chiqish
          bajarildi && kirganmi()
            ? [h('span.xizmat__bajarildi', ikon('tasdiq', { o: 18 }), 'Bajarildi' + (bajarildi.izoh ? ' · ' + bajarildi.izoh : '')), bajarildi.korish && tugma('Ko‘rib chiqish', { href: bajarildi.korish, tur: 'oq' })]
            : kirishShart && !kirganmi()
            ? tugma('Kirish va boshlash', { href: '/kirish?qayt=' + encodeURIComponent(url), ikonka: 'strelka' })
            : typeof boshlash === 'string'
              ? tugma('Boshlash', { href: boshlash, ikonka: 'strelka' })
              : tugma('Boshlash', { onclick: boshlash, ikonka: 'strelka' }),
        ),
      ),
    ),
    ...bloklar.map((b, i) => h('details.xizmat__blok', { open: i === 0 }, h('summary', b.nom, ikon('ong', { o: 18 })), h('div.xizmat__blok-ichi', b.ichi))),
  );
}
