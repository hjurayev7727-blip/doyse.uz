// Guruh a'zosi ko'rinishi (L4, L8–L10, L15–L17). Ma'lumot: web.dars.* va A+ ko'prigi (web.aplus). 1-bosqich: tuzilma + mavjud ma'lumot.
import { h } from '../core/dom.js';
import { api } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { blok, qator, bosh, progress, tugma } from '../ui/komponent.js';

export default async function darsAzo({ bolim, guruh }) {
  if (bolim === 'notes') return blok('Notes', { id: 'dn' }, bosh({ ikonka: 'maqola', nom: 'Konspektlaringiz', matn: 'Dars davomida yozgan konspektlaringiz shu yerda saqlanadi.' }));
  if (bolim === 'reyting')
    return blok(
      'Reyting',
      { id: 'dr' },
      h(
        'div.ruyxat',
        qator({ url: '/dars/reyting/hafta', nom: 'Haftalik poyga', ikonka: 'kubok', izoh: 'Guruh ichidagi o‘rningiz' }),
        qator({ url: '/dars/reyting/chellenj', nom: 'Guruh chellenji', ikonka: 'olov', izoh: "Haftalik 30 savol, g'olibga tanga" }),
        qator({ url: '/dars/reyting/quiz', nom: 'Jonli quiz tahlili', ikonka: 'grafik' }),
      ),
    );
  if (bolim === 'guruh')
    return blok(
      'Guruh',
      { id: 'dg' },
      h(
        'div.ruyxat',
        qator({ url: '/dars/guruh/davomat', nom: 'Davomat', ikonka: 'kalendar' }),
        qator({ url: '/dars/guruh/savol', nom: 'Ustozga savol', ikonka: 'yordam', izoh: 'Anonim, ovoz berish bilan' }),
        qator({ url: '/tolovlar', nom: "To'lov muddati", ikonka: 'hamyon', izoh: 'Uzaytirish so‘rovi' }),
        qator({ url: 'https://t.me/doyse_uz_bot', nom: 'Telegram guruhga kirish', ikonka: 'telegram' }),
      ),
    );
  // Bugun
  const r = await api('web.dars.list', { token: S.token, gr: guruh.sgr });
  const L = Array.isArray(r.list) ? r.list : [];
  const bugun = L[0];
  return [
    bugun
      ? h(
          'section.bugun-karta',
          h('span.belgi', 'Bugungi dars'),
          h('h2.h2', bugun.title || bugun.nom || 'Dars'),
          bugun.n != null && progress(bugun.done || 0, bugun.n, { nom: 'Dars qadamlari' }),
          tugma('Davom ettirish', { href: '/dars/bugun' }),
        )
      : bosh({ ikonka: 'dars', nom: 'Bugun dars yo‘q', matn: `${guruh.sgr}-guruh: keyingi dars kuni topshiriqlar 06:00 da ochiladi.` }),
    blok('Ustoz topshiriqlari', { id: 'dt', barchasi: '/vazifalar' }, h('div.ruyxat', qator({ url: '/vazifalar', nom: 'Barcha topshiriqlar', ikonka: 'vazifa', izoh: 'Muddati yaqinlari birinchi' }))),
  ];
}
