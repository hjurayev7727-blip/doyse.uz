// Fan ichidagi shaxsiy bo'limlar (11.12.2026, eski #/konspekt va #/talaba/dosye oynasi o'rniga):
// Notes — har mavzu konspekti (/notes/:set), Dosye — shu fandagi ustoz darslari va vazifalar (/dosye/:id).
import { h, mount, sana } from '../core/dom.js';
import { api } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { blok, qator, bosh, tugma } from '../ui/komponent.js';

export default function fanShaxsiy({ fan, bolim, mavzular = [] }) {
  if (bolim === 'notes')
    return blok(
      'Notes — konspektlar',
      { id: 'fs', izoh: 'Har mavzuning asosiy qoidalari, manbasi va o‘zini tekshirish savollari.' },
      mavzular.length
        ? h('div.ruyxat', ...mavzular.map((m, i) => qator({ url: '/notes/' + fan.id + '-' + m.t, nom: i + 1 + '. ' + m.nom, izoh: 'Qoidalar · 3 ta tekshiruv savoli', ikonka: 'maqola' })))
        : bosh({ ikonka: 'maqola', nom: 'Konspektlar tayyorlanmoqda', matn: 'Bu fan mavzulari qo‘shilganda konspektlar shu yerda chiqadi.' }),
    );
  const joy = h('div.ruyxat', h('p.kichik', 'Yuklanmoqda…'));
  api('web.dosye.my', { token: S.token }).then(r => {
    const L = (r.runs || []).filter(x => (x.set || '').startsWith(fan.id + '-') || x.fanN === fan.n);
    mount(
      joy,
      L.length
        ? L.map(x => qator({ url: '/dosye/' + x.id, nom: x.nm, izoh: [x.ust, x.ts && sana(x.ts), x.b != null && x.b + ' ball'].filter(Boolean).join(' · '), ikonka: 'vazifa', belgi: (x.tasks || []).some(t => t.open && t.best == null) ? 'Vazifa' : null }))
        : bosh({ ikonka: 'vazifa', nom: 'Bu fanda dosye yo‘q', matn: 'Ustoz darsida qatnashsangiz, dars va uyga vazifa shu yerda saqlanadi.', amal: tugma('Barcha dosyelar', { href: '/dosye', tur: 'oq' }) }),
    );
  });
  return blok('Dosyelarim', { id: 'fs', barchasi: '/dosye' }, joy);
}
