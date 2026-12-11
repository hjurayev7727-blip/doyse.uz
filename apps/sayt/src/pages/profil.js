// Profilim (S10, D13, P16, P17, P22): talaba kartasi + Yutuqlar / Statistika / Reyting.
import '../styles/bolimlar.css';
import { h, son } from '../core/dom.js';
import { S, kirganmi, chiqish } from '../core/sessiya.js';
import { BOLIMLAR } from '../ui/nav.js';
import { api } from '../core/api.js';
import { fanlar } from '../core/malumot.js';
import { sarlavha, blok, qator, kirishKerak, progress, skelet, xato, bosh, tugma } from '../ui/komponent.js';
import { harflar } from '../ui/qobiq.js';
import { ikon } from '../ui/ikon.js';

const TAB = [
  ['', 'Yutuqlar'],
  ['statistika', 'Statistika'],
  ['reyting', 'Reyting'],
];

export default async function profil({ p = {} }) {
  const yol = [{ nom: 'Bosh', url: '/' }];
  if (!kirganmi()) return { title: 'Profilim', node: h('div.sahifa', sarlavha({ nom: 'Profilim' }), kirishKerak('Profilim'), boshqaBolimlar(), yordamRoyxat()) };
  const bolim = p.bolim || '';
  const fanNom = new Map(((await fanlar()).fans || []).map(f => [f.id, f.n]));
  const tablar = h(
    'nav.ichki-tab',
    { 'aria-label': "Profil bo'limlari" },
    ...TAB.map(([id, nom]) => h('a', { href: '/profil' + (id ? '/' + id : ''), 'aria-current': bolim === id ? 'page' : null }, nom)),
  );
  const karta = h(
    'section.karta.talaba-karta',
    h('span.avatar.avatar--katta', harflar(S.ism)),
    h('div', h('strong.h2', S.ism), h('p.kichik', S.premium ? 'Premium' : S.vip ? 'VIP' : 'Bepul tarif', S.joriyFan ? ' · ' + (fanNom.get(S.joriyFan) || '') : '')),
    h(
      'ul.talaba-karta__son',
      h('li', ikon('olov', { o: 18 }), h('strong', son(S.seriya || 0)), h('span.kichik', 'kun seriya')),
      h('li', ikon('tanga', { o: 18 }), h('strong', son(S.tanga || 0)), h('span.kichik', 'coin')),
      h('li', ikon('yulduz', { o: 18 }), h('strong', son(S.xp || 0)), h('span.kichik', 'tajriba')),
      S.orin && h('li', ikon('kubok', { o: 18 }), h('strong', '#' + S.orin), h('span.kichik', "o'rin")),
    ),
  );
  let ichi;
  const st = bolim && S.stok ? await api('me.stats', { stok: S.stok }) : null;
  if (bolim && !S.stok) ichi = bosh({ ikonka: 'grafik', nom: 'Avval fan tanlang', matn: 'Statistika va reyting tanlangan fan bo‘yicha yuritiladi.', amal: tugma('Fanlar', { href: '/fanlar' }) });
  else if (st?.err) ichi = xato(st.err);
  else if (bolim === 'reyting') {
    const r = st.rank || {};
    ichi = h(
      'div.vidjetlar',
      h('div.vidjet', h('span.kichik', 'Liga'), h('strong.h2', r.name || '—'), r.next && h('span.kichik', `Keyingi: ${r.next.name} (${son(r.next.at)} XP)`)),
      st.place > 0 && h('div.vidjet', h('span.kichik', "Fan bo'yicha o'rin"), h('strong.h2', st.place + '-o‘rin')),
      st.gplace > 0 && h('div.vidjet', h('span.kichik', "Guruhdagi o'rin"), h('strong.h2', st.gplace + '-o‘rin')),
      h('div.vidjet', h('span.kichik', 'Haftalik XP'), h('strong.h2', son(st.wk || 0))),
    );
  } else if (bolim === 'statistika') {
    const aniq = st.total ? Math.round((st.correct / st.total) * 100) : null;
    ichi = h(
      'div',
      h(
        'div.vidjetlar',
        h('div.vidjet', h('span.kichik', 'Javoblar'), h('strong.h2', son(st.total || 0))),
        h('div.vidjet', h('span.kichik', "To'g'ri"), h('strong.h2', son(st.correct || 0))),
        aniq != null && h('div.vidjet', h('span.kichik', 'Aniqlik'), h('strong.h2', aniq + '%')),
        h('div.vidjet', h('span.kichik', 'Eng uzun seriya'), h('strong.h2', son(st.best || 0) + ' kun')),
      ),
      (st.badges || []).length > 0 && blok('Nishonlar', { id: 'p-nish' }, h('div.chiplar', ...st.badges.map(x => h('span.chip', x.name)))),
    );
  } else {
    const maqsad = 20;
    ichi = h(
      'div.blok-tor',
      h('section.karta.blok', h('h2.h3', 'Bugungi maqsad'), progress(Math.min(S.uy?.streak?.today || 0, maqsad), maqsad, { nom: 'Kunlik maqsad' }), h('p.kichik', `${S.uy?.streak?.today || 0} / ${maqsad} savol`)),
      blok(
        'Mening',
        { id: 'p-men' },
        h(
          'div.ruyxat',
          qator({ url: '/fanlar', nom: 'Mening fanlarim', ikonka: 'fanlar' }),
          qator({ url: '/dars', nom: 'Mening guruhlarim', ikonka: 'dars' }),
          qator({ url: '/chat', nom: 'Do‘stlar va chat', ikonka: 'chat' }),
          qator({ url: '/oyna/studiya/mening', nom: 'Yaratganlarim', ikonka: 'studiya' }),
          qator({ url: '/vazifalar', nom: 'Vazifalar', ikonka: 'vazifa' }),
          qator({ url: '/tolovlar', nom: "To'lovlar va hamyon", ikonka: 'hamyon' }),
          qator({ url: '/bildirishnomalar', nom: 'Bildirishnomalar', ikonka: 'qongiroq' }),
          qator({ url: '/profil/reyting', nom: 'Reyting va liga', ikonka: 'kubok' }),
        ),
      ),
      boshqaBolimlar(),
      yordamRoyxat(),
      tugma('Chiqish', { tur: 'oq', ikonka: 'chiqish', onclick: () => chiqish() }),
    );
  }
  return { title: 'Profilim', node: h('div.sahifa', sarlavha({ yol, nom: 'Profilim' }), karta, tablar, ichi || skelet()) };
}

/** M15: telefonda O'yinlar, Kurslar, Studiya tabda yo'q — Profil ichida ham turadi. */
function boshqaBolimlar() {
  const B = BOLIMLAR.filter(b => ['oyinlar', 'kurslar', 'studiya'].includes(b.id));
  return blok("Bo'limlar", { id: 'p-bol', barchasi: '/hammasi' }, h('div.ruyxat', ...B.map(b => qator({ url: b.url, nom: b.toliq, izoh: b.tavsif, ikonka: b.ikon }))));
}

function yordamRoyxat() {
  const yopiq = !S.ustoz && S.rol !== 'admin';
  return blok(
    'Boshqa',
    { id: 'p-bq' },
    h(
      'div.ruyxat',
      qator({ url: '/ustoz', nom: 'Ustoz kabineti', ikonka: 'ustoz', izoh: yopiq ? 'Faqat ustozlar uchun' : 'Guruhlar, topshiriqlar, jonli dars', qulf: yopiq }),
      qator({ url: '/tariflar', nom: 'Tariflar', ikonka: 'yulduz', izoh: 'Bepul, Premium va VIP' }),
      qator({ url: '/maqolalar', nom: 'Foydali maqolalar', ikonka: 'maqola' }),
      qator({ url: '/sozlamalar', nom: 'Sozlamalar', ikonka: 'sozlama' }),
      qator({ url: '/yordam', nom: 'Yordam', ikonka: 'yordam', izoh: 'AI ustoz va mutaxassis' }),
    ),
  );
}
