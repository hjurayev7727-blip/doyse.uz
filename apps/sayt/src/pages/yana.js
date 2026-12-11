// «Yana» tabi (K20): O'yinlar, Kurslar, Studiya, Profil va shaxsiy bo'limlar — telefonda bitta joyda.
import { h } from '../core/dom.js';
import { S, kirganmi, chiqish } from '../core/sessiya.js';
import { sarlavha, blok, qator, sohaKarta, tugma } from '../ui/komponent.js';
import { BOLIMLAR } from '../ui/nav.js';
import { harflar } from '../ui/qobiq.js';

export default function yana() {
  const asosiy = BOLIMLAR.filter(b => ['oyinlar', 'kurslar', 'studiya'].includes(b.id));
  const ustozYopiq = !S.ustoz && S.rol !== 'admin';
  return {
    title: 'Yana',
    node: h(
      'div.sahifa',
      sarlavha({ nom: 'Yana' }),
      kirganmi()
        ? h(
            'a.karta.yana-profil',
            { href: '/profil' },
            h('span.avatar.avatar--katta', harflar(S.ism)),
            h('span', h('strong.h3', S.ism), h('span.kichik', S.premium ? 'Premium' : S.vip ? 'VIP' : 'Bepul tarif', ' · Profilim')),
          )
        : h('div.karta.yana-profil', h('span', h('strong.h3', 'Hisobingizga kiring'), h('span.kichik', 'Natijalar, seriya va guruhingiz saqlanadi')), tugma('Kirish', { href: '/kirish' })),
      h('div.panjara', { style: { '--min': '240px' } }, ...asosiy.map(b => sohaKarta(b))),
      blok(
        'Shaxsiy',
        { id: 'y-sh' },
        h(
          'div.ruyxat',
          qator({ url: '/vazifalar', nom: 'Vazifalar', ikonka: 'vazifa', izoh: 'Ustoz topshiriqlari va muddatlar' }),
          qator({ url: '/bildirishnomalar', nom: 'Bildirishnomalar', ikonka: 'qongiroq', izoh: 'Shaxsiy xabarlar va yangiliklar' }),
          qator({ url: '/tolovlar', nom: "To'lovlar va hamyon", ikonka: 'hamyon', izoh: 'Tanga, Premium, VIP' }),
          qator({ url: '/profil/reyting', nom: 'Reyting va liga', ikonka: 'kubok' }),
          qator({ url: '/maqolalar', nom: 'Foydali maqolalar', ikonka: 'maqola' }),
        ),
      ),
      blok(
        'Boshqa',
        { id: 'y-bq' },
        h(
          'div.ruyxat',
          qator({ url: '/ustoz', nom: 'Ustoz kabineti', ikonka: 'ustoz', izoh: ustozYopiq ? 'Faqat ustozlar uchun — qanday ochiladi?' : 'Guruhlar, topshiriqlar, jonli dars', qulf: ustozYopiq }),
          qator({ url: '/tariflar', nom: 'Tariflar', ikonka: 'yulduz', izoh: 'Bepul, Premium va VIP' }),
          qator({ url: '/sozlamalar', nom: 'Sozlamalar', ikonka: 'sozlama' }),
          qator({ url: '/yordam', nom: 'Yordam', ikonka: 'yordam', izoh: 'AI ustoz va mutaxassis' }),
        ),
      ),
      kirganmi() && tugma('Chiqish', { tur: 'oq', ikonka: 'chiqish', onclick: () => chiqish() }),
    ),
  };
}
