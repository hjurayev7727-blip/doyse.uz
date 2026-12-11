// Profilim (S10, D13, P16, P17, P22): talaba kartasi + Yutuqlar / Statistika / Reyting.
import '../styles/bolimlar.css';
import { h, son } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { api } from '../core/api.js';
import { sarlavha, blok, qator, kirishKerak, progress, skelet, xato } from '../ui/komponent.js';
import { harflar } from '../ui/qobiq.js';
import { ikon } from '../ui/ikon.js';

const TAB = [
  ['', 'Yutuqlar'],
  ['statistika', 'Statistika'],
  ['reyting', 'Reyting'],
];

export default async function profil({ p = {} }) {
  const yol = [{ nom: 'Bosh', url: '/' }];
  if (!kirganmi()) return { title: 'Profilim', node: h('div.sahifa', sarlavha({ yol, nom: 'Profilim' }), kirishKerak('Profilim')) };
  const bolim = p.bolim || '';
  const tablar = h(
    'nav.ichki-tab',
    { 'aria-label': "Profil bo'limlari" },
    ...TAB.map(([id, nom]) => h('a', { href: '/profil' + (id ? '/' + id : ''), 'aria-current': bolim === id ? 'page' : null }, nom)),
  );
  const karta = h(
    'section.karta.talaba-karta',
    h('span.avatar.avatar--katta', harflar(S.ism)),
    h('div', h('strong.h2', S.ism), h('p.kichik', S.premium ? 'Premium' : S.vip ? 'VIP' : 'Bepul tarif', S.joriyFan ? ' · ' + S.joriyFan : '')),
    h(
      'ul.talaba-karta__son',
      h('li', ikon('olov', { o: 18 }), h('strong', son(S.seriya || 0)), h('span.kichik', 'kun seriya')),
      h('li', ikon('tanga', { o: 18 }), h('strong', son(S.tanga || 0)), h('span.kichik', 'tanga')),
      h('li', ikon('yulduz', { o: 18 }), h('strong', son(S.xp || 0)), h('span.kichik', 'tajriba')),
      S.orin && h('li', ikon('kubok', { o: 18 }), h('strong', '#' + S.orin), h('span.kichik', "o'rin")),
    ),
  );
  let ichi;
  if (bolim === 'reyting') {
    const r = await api('ses.liga', { token: S.token });
    ichi = r.err
      ? xato(r.err)
      : h(
          'ol.ruyxat.reyting',
          ...(r.list || r.top || []).slice(0, 30).map((x, i) => h('li.qator', h('span.reyting__orin', i + 1), h('span.qator__nom', x.name || x.n || '—'), h('strong', son(x.xp ?? x.ball ?? 0)))),
        );
  } else if (bolim === 'statistika') {
    const st = await api('me.stats', { token: S.token });
    ichi = st.err
      ? xato(st.err)
      : h(
          'div.vidjetlar',
          ...[
            ['Javoblar', st.javob ?? st.total],
            ["To'g'ri", st.togri ?? st.ok],
            ['Aniqlik', st.aniq != null ? st.aniq + '%' : null],
            ["O'yinlar", st.oyin ?? st.games],
          ]
            .filter(([, v]) => v != null)
            .map(([n, v]) => h('div.vidjet', h('span.kichik', n), h('strong.h2', typeof v === 'number' ? son(v) : v))),
        );
  } else {
    const maqsad = 20;
    ichi = h(
      'div',
      h('section.karta', h('h2.h3', 'Bugungi maqsad'), progress(Math.min(S.bugun || 0, maqsad), maqsad, { nom: 'Kunlik maqsad' }), h('p.kichik', `${S.bugun || 0} / ${maqsad} savol`)),
      blok(
        'Mening…',
        { id: 'p-men' },
        h(
          'div.ruyxat',
          qator({ url: '/fanlar', nom: 'Mening fanlarim', ikonka: 'fanlar' }),
          qator({ url: '/dars', nom: 'Mening guruhlarim', ikonka: 'dars' }),
          qator({ url: '/oyna/studiya/mening', nom: 'Yaratganlarim', ikonka: 'studiya' }),
          qator({ url: '/vazifalar', nom: 'Vazifalar', ikonka: 'vazifa' }),
          qator({ url: '/tolovlar', nom: "To'lovlar va hamyon", ikonka: 'hamyon' }),
          qator({ url: '/sozlamalar', nom: 'Sozlamalar', ikonka: 'sozlama' }),
        ),
      ),
    );
  }
  return { title: 'Profilim', node: h('div.sahifa', sarlavha({ yol, nom: 'Profilim' }), karta, tablar, ichi || skelet()) };
}
