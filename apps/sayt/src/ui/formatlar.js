// 20.12 22:46 (Sultan): A+ sertifikat darslari — uchta format bitta joyda: Mustaqil (BAHOR 2027), LIVE (ustoz bilan guruh), 1:1 (individual).
// Premium/VIP bilan aralashtirilmaydi (alohida mahsulot). Narxlar Sultan tasdiqlagan; to'lov /dars/yozilish?k=<tur> orqali (A+ guruh, Payme).
import { h } from '../core/dom.js';
import { ikon } from './ikon.js';

export const FORMATLAR = [
  { k: 'bahor', rx: /bahor/i, rasm: 'bahor', nom: 'Mustaqil', teg: 'A+ BAHOR 2027', narx: '69 000', birlik: '/oy', izoh: ['Kunlik test', '21:00 nazorat', 'Ma’ruzalar'] },
  { k: 'live', rx: /live/i, rasm: 'live', nom: 'LIVE guruh', teg: 'Ustoz bilan', narx: '290 000', birlik: '/oy', izoh: ['Haftada 3 jonli seminar', 'Vazifa tekshiruvi', '12 kishigacha'] },
  { k: 'individual', rx: /1:1|individual/i, rasm: 'individual', nom: 'Individual', teg: '1:1 · Sultan Juraev', narx: '990 000', birlik: '/8 dars', izoh: ['Shaxsiy reja', '1 dars 150 000', 'Vaqtni o‘zingiz tanlaysiz'] },
];
export const formatTop = nom => FORMATLAR.find(f => f.rx.test(nom || ''));

/** Format kartalari (gorizontal). `faqat` — ko'rsatiladigan turlar; `url` — har tur uchun havola. */
export function formatKartalar({ faqat = null, url = f => '/dars/yozilish?k=' + f.k + '&f=1', sarlavha = null } = {}) {
  const F = FORMATLAR.filter(f => !faqat || faqat.includes(f.k));
  return h(
    'section.fmt',
    sarlavha ? h('h2.h3.fmt__sarlavha', sarlavha) : null,
    h(
      'div.fmt__qator',
      ...F.map(f =>
        h(
          'a.fmt-karta',
          { href: url(f), class: 'fmt-karta--' + f.k },
          h('img.fmt-karta__belgi', { src: '/rasm/bezak/' + f.rasm + '.webp', alt: '', 'aria-hidden': 'true', width: 56, height: 56, decoding: 'async' }),
          h('small.fmt-karta__teg', f.teg),
          h('strong.fmt-karta__nom', f.nom),
          h('ul.fmt-karta__ruyxat', ...f.izoh.map(x => h('li', ikon('tasdiq', { o: 14 }), x))),
          h('span.fmt-karta__narx', h('b', f.narx), h('small', ' so‘m' + f.birlik)),
          h('span.fmt-karta__tug', 'Tanlash', ikon('strelka', { o: 16 })),
        ),
      ),
    ),
  );
}
