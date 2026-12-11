// 404 (audit 2-band): dizayndagi sahifa, Bosh va qidiruvga yo'l. Server ham 404 kodini qaytaradi (_redirects/_routes).
import { h } from '../core/dom.js';
import { bosh, tugma } from '../ui/komponent.js';

export default function topilmadi() {
  return {
    title: 'Sahifa topilmadi',
    node: h(
      'div.sahifa',
      bosh({
        ikonka: 'qidiruv',
        nom: 'Sahifa topilmadi',
        matn: "Havola eskirgan yoki noto'g'ri yozilgan bo'lishi mumkin.",
        amal: h('div.qator-amal', tugma('Bosh sahifa', { href: '/' }), tugma('Qidiruv', { tur: 'oq', href: '/qidiruv' })),
      }),
    ),
  };
}
