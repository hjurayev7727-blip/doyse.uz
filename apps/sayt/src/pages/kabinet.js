// Shaxsiy kabinet (12.12 G7–G17, H19): profil, natijalar, vazifalar, to'lovlar, bildirishnomalar va sozlamalar — BITTA joyda.
// Kompyuter: chapda kabinet menyusi + o'ngda bo'lim. Telefon: kabinet boshida my.gov uslubidagi qatorlar (ikonka, nom, strelka).
import '../styles/bolimlar.css';
import '../styles/coin.css';
import { h, son, sana } from '../core/dom.js';
import { S, kirganmi, chiqish } from '../core/sessiya.js';
import { api } from '../core/api.js';
import { fanlar } from '../core/malumot.js';
import { temaQoy } from '../core/harakat.js';
import { yozuv, yozuvQoy } from '../core/yozuv.js';
import { KABINET, kabUrl } from '../ui/nav.js';
import { sarlavha, blok, qator, kirishKerak, progress, bosh, xato, tugma, chiplar, xabarnoma } from '../ui/komponent.js';
import { harflar, tangaBelgi } from '../ui/qobiq.js';
import { ikon } from '../ui/ikon.js';
import { QURUVCHI } from './shaxsiy.js';

const NAT_TAB = [
  ['', 'Yutuqlar'],
  ['sertifikat', 'Sertifikat'],
  ['statistika', 'Statistika'],
  ['reyting', 'Reyting'],
];

export default async function kabinet({ p = {}, query }) {
  const b = KABINET.find(k => k.id === (p.bolim || '')) || KABINET[0];
  const nom = b.id ? b.nom : 'Shaxsiy kabinet';
  const yol = [{ nom: 'Bosh', url: '/' }, ...(b.id ? [{ nom: 'Shaxsiy kabinet', url: '/kabinet' }] : [])];
  if (!kirganmi()) return { title: nom, node: h('div.sahifa', sarlavha({ yol, nom }), kirishKerak('Shaxsiy kabinet')) };
  let ichi;
  try {
    ichi = await (QISM[b.id] || QISM[''])(query);
  } catch (e) {
    console.error(e);
    ichi = xato('srv');
  }
  const menyu = h(
    'nav.coin-menyu.karta',
    { 'aria-label': 'Kabinet bo‘limlari' },
    ...KABINET.map(k =>
      h('a.band', { href: kabUrl(k), class: k.id === b.id ? 'faol' : '', 'aria-current': k.id === b.id ? 'page' : null }, h('span.band__ik', ikon(k.ikon, { o: 20 })), h('span.band__nom', k.nom)),
    ),
  );
  return {
    title: nom,
    // P87: kabinet menyusi har bo'limda (Umumiy ham) yuqori-chapda; profil kartasi o'ng ustunga
    node: h('div.sahifa.kabinet', sarlavha({ yol, nom }), h('div.coin-joy', menyu, h('div.coin-ichi', b.id ? null : await karta(), ichi))),
  };
}

async function karta() {
  const fanNom = new Map(((await fanlar()).fans || []).map(f => [f.id, f.n]));
  const fr = S.uy?.fr || '';
  return h(
    'section.karta.talaba-karta',
    h('span.avatar.avatar--katta', { 'data-fr': fr || null }, harflar(S.ism)),
    h('div', h('strong.h2', S.ism), h('p.kichik', S.vip ? 'VIP' : S.premium ? 'Premium' : 'Bepul tarif', S.joriyFan ? ' · ' + (fanNom.get(S.joriyFan) || '') : '')),
    h(
      'ul.talaba-karta__son',
      h('li', ikon('olov', { o: 18 }), h('strong', son(S.seriya || 0)), h('span.kichik', 'kun seriya')),
      h('li', h('a', { href: '/coin', style: 'display:contents' }, tangaBelgi(18), h('strong', son(S.tanga || 0)), h('span.kichik', 'coin'))),
      h('li', ikon('yulduz', { o: 18 }), h('strong', son(S.xp || 0)), h('span.kichik', 'tajriba')),
      // P85: adashgan "0" o'rniga doim 4-karta — reyting o'rni
      h('li', h('a', { href: '/kabinet/natijalar?t=reyting', style: 'display:contents' }, ikon('kubok', { o: 18 }), h('strong', S.orin ? '#' + son(S.orin) : '—'), h('span.kichik', "Reyting o'rni"))),
    ),
  );
}

// P94: liga belgisi ostida keyingi ligagacha progress
function ligaYol(r, st) {
  if (!r.next) return r.name ? h('span.kichik', 'Eng yuqori liga') : null;
  const xp = +(st.score ?? st.xp ?? 0),
    past = +(r.at || 0),
    yuqori = +r.next.at || 1;
  return h('div.liga-yol', progress(Math.max(0, Math.min(xp, yuqori) - past), Math.max(1, yuqori - past), { nom: 'Keyingi ligagacha' }), h('span.kichik', `${r.next.name} ligasigacha ${son(Math.max(0, yuqori - xp))} ball`));
}

const QISM = {
  // Umumiy (G10): bugungi maqsad + yaqin vazifalar; telefonda kabinet bo'limlari ro'yxati (H19)
  async ''() {
    const maqsad = Math.max(5, +localStorage.getItem('dy_maqsad') || 20),
      bugun = S.uy?.streak?.today || 0;
    let vaz = null;
    try {
      vaz = await QURUVCHI.vazifalar();
    } catch {
      vaz = null;
    }
    if (vaz?.classList?.contains('ruyxat')) [...vaz.children].slice(3).forEach(x => x.remove());
    return h(
      'div',
      h('section.blok.faqat-tel', h('h2.h3', 'Kabinet bo‘limlari'), h('div.ruyxat', ...KABINET.slice(1).map(k => qator({ url: kabUrl(k), nom: k.nom, ikonka: k.ikon })))),
      h(
        'section.karta.blok',
        h('h2.h3', 'Bugungi maqsad'),
        progress(Math.min(bugun, maqsad), maqsad, { nom: 'Kunlik maqsad' }),
        // P86: maqsaddan oshsa — "bajarildi" + maqsadni oshirish
        bugun >= maqsad ? h('p.kichik.maqsad-ok', `Maqsad bajarildi ✓ · ${bugun} / ${maqsad} savol`) : h('p.kichik', `${bugun} / ${maqsad} savol`),
        bugun < maqsad
          ? tugma('Mashqni davom ettirish', { href: '/sertifikat', kichik: true })
          : tugma(`Maqsadni ${maqsad + 10} ga oshirish`, {
              tur: 'oq',
              kichik: true,
              onclick: () => {
                localStorage.setItem('dy_maqsad', String(maqsad + 10));
                location.reload();
              },
            }),
      ),
      blok('Yaqin vazifalar', { id: 'k-vaz', barchasi: '/dars' }, vaz || bosh({ ikonka: 'vazifa', nom: "Vazifa yo'q" })),
      blok(
        'Mening',
        { id: 'k-men' },
        h(
          'div.ruyxat',
          qator({ url: '/fanlar', nom: 'Mening fanlarim', ikonka: 'fanlar' }),
          qator({ url: '/dars', nom: 'Mening guruhlarim', ikonka: 'dars' }),
          qator({ url: '/studiya?tab=mening', nom: 'Yaratganlarim', ikonka: 'studiya' }),
          qator({ url: '/ustoz', nom: 'Ustoz kabineti', ikonka: 'ustoz', izoh: !S.ustoz && S.rol !== 'admin' ? 'Faqat ustozlar uchun' : 'Guruhlar, topshiriqlar, jonli dars', qulf: !S.ustoz && S.rol !== 'admin' }),
        ),
      ),
    );
  },
  // Natijalar (G17): Yutuqlar · Statistika · Reyting
  async natijalar(query) {
    const t = query?.get('t') || '';
    const tablar = h('nav.ichki-tab', { 'aria-label': 'Natijalar' }, ...NAT_TAB.map(([id, n]) => h('a', { href: '/kabinet/natijalar' + (id ? '?t=' + id : ''), 'aria-current': t === id ? 'page' : null }, n)));
    // P42/P62: Sertifikat natijalari shu yerda (haftalik grafik + zaif qonunlar)
    if (t === 'sertifikat') return h('div', tablar, await (await import('./sertifikat.js')).sertNatijaBlok());
    // P65: «fan tanlash» shart emas — fan bo'yicha natija hali bo'lmasa, oddiy bo'sh holat
    if (!S.stok) return h('div', tablar, bosh({ ikonka: 'grafik', nom: 'Hali fan bo‘yicha natija yo‘q', matn: 'Istalgan fandan mashq qiling — natijalar shu yerda chiqadi.', amal: tugma('Fanlar', { href: '/fanlar' }) }));
    const st = await api('me.stats', { stok: S.stok });
    if (st.err) return h('div', tablar, xato(st.err));
    let ichi;
    if (t === 'reyting') {
      const r = st.rank || {};
      ichi = h(
        'div.vidjetlar',
        h('div.vidjet', h('span.kichik', 'Liga'), h('strong.h2', r.name || '—'), ligaYol(r, st)),
        st.place > 0 && h('div.vidjet', h('span.kichik', "Fan bo'yicha o'rin"), h('strong.h2', { 'data-sanoq': '' }, st.place + '-o‘rin')),
        st.gplace > 0 && h('div.vidjet', h('span.kichik', "Guruhdagi o'rin"), h('strong.h2', st.gplace + '-o‘rin')),
        h('div.vidjet', h('span.kichik', 'Haftalik XP'), h('strong.h2', { 'data-sanoq': '' }, son(st.wk || 0))),
      );
    } else if (t === 'statistika') {
      const aniq = st.total ? Math.round((st.correct / st.total) * 100) : null;
      ichi = h(
        'div.vidjetlar',
        h('div.vidjet', h('span.kichik', 'Javoblar'), h('strong.h2', { 'data-sanoq': '' }, son(st.total || 0))),
        h('div.vidjet', h('span.kichik', "To'g'ri"), h('strong.h2', { 'data-sanoq': '' }, son(st.correct || 0))),
        aniq != null && h('div.vidjet', h('span.kichik', 'Aniqlik'), h('strong.h2', aniq + '%')),
        h('div.vidjet', h('span.kichik', 'Eng uzun seriya'), h('strong.h2', son(st.best || 0) + ' kun')),
      );
    } else {
      ichi = h(
        'div',
        h(
          'div.vidjetlar',
          h('div.vidjet', h('span.kichik', 'Seriya'), h('strong.h2', son(S.seriya || 0) + ' kun')),
          h('div.vidjet', h('span.kichik', 'Tajriba'), h('strong.h2', { 'data-sanoq': '' }, son(S.xp || 0))),
          h('div.vidjet', h('span.kichik', 'Liga'), h('strong.h2', st.rank?.name || '—'), ligaYol(st.rank || {}, st)),
        ),
        (st.badges || []).length
          ? blok('Nishonlar', { id: 'k-nish' }, h('div.chiplar', ...st.badges.map(x => h('span.chip', x.name))))
          : bosh({ ikonka: 'kubok', nom: 'Hali nishon yo‘q', matn: 'Birinchi to‘g‘ri javob — birinchi nishon.', amal: tugma('Mashq qilish', { href: '/sertifikat' }) }),
      );
    }
    return h('div', tablar, ichi);
  },
  // S42 (12.12): o'quvchi vazifalari Dars bo'limida yashaydi — Kabinetda faqat havola
  vazifalar: () => bosh({ ikonka: 'vazifa', nom: 'Vazifalar Dars bo‘limida', matn: 'Ustoz topshiriqlari, muddatlar va hafta tasmasi — bir joyda.', amal: tugma('Darsga o‘tish', { href: '/dars' }) }),
  tolovlar: () => QURUVCHI.tolovlar(),
  bildirishnomalar: () => QURUVCHI.bildirishnomalar(),
  // Sozlamalar (G14, J5, G13): bitta sahifa
  async sozlamalar() {
    const tema = localStorage.getItem('dy_tema') || 'avto';
    const nf = S.stok ? await api('y9.ntf', { stok: S.stok }) : { err: 1 };
    const kalit = (nom, izoh, yoq, ozgar) => {
      const i = h('input', { type: 'checkbox', role: 'switch', checked: yoq || null, onchange: () => ozgar(i.checked, i) });
      return h('label.qator.kalit', h('span.qator__matn', h('span.qator__nom', nom), izoh && h('span.qator__meta', h('span', izoh))), i);
    };
    const ochir = async () => {
      if (!confirm('Hisobni o‘chirish so‘rovi yuborilsinmi? Admin 3 kun ichida bog‘lanadi.')) return;
      const r = await api('mur.send', { token: S.token, t: "Hisobimni o'chirish so'rovi (Sozlamalar)" });
      xabarnoma(r.ok ? 'So‘rov yuborildi' : 'Yuborilmadi, keyinroq urinib ko‘ring', r.ok ? '' : 'xato');
    };
    return h(
      'div',
      blok(
        'Ko‘rinish',
        { id: 's-tema' },
        chiplar([{ id: 'avto', nom: 'Avto' }, { id: 'kun', nom: 'Yorug‘' }, { id: 'tun', nom: 'Qorong‘i' }], tema, v => {
          localStorage.setItem('dy_tema', v);
          temaQoy(() => (v === 'avto' ? delete document.documentElement.dataset.tema : (document.documentElement.dataset.tema = v)));
        }, { nom: 'Mavzu' }),
      ),
      blok('Yozuv', { id: 's-yoz', izoh: 'Butun sayt matni tanlangan yozuvda ko‘rinadi' }, h('div', { 'data-lotin': '' }, chiplar([{ id: 'lotin', nom: 'Lotin' }, { id: 'kiril', nom: 'Кирилл' }], yozuv(), v => yozuvQoy(v), { nom: 'Yozuv' }))),
      blok(
        'Bildirishnomalar',
        { id: 's-bil' },
        h(
          'div.ruyxat',
          kalit('Saytda', 'Chat, vazifa va natija belgisi', true, () => 0),
          kalit('Chat xabarlari Telegram botga', 'Saytda bo‘lmaganingizda', !nf.err && nf.on, async (v, i) => {
            const r = await api('y9.ntf', { stok: S.stok, on: v ? 1 : 0 });
            if (r.err) {
              i.checked = !v;
              xabarnoma('Saqlanmadi', 'xato');
            } else xabarnoma(v ? 'Yoqildi' : 'O‘chirildi');
          }),
        ),
      ),
      blok(
        'Hisob',
        { id: 's-his' },
        h(
          'div.ruyxat',
          qator({ url: 'https://t.me/doyse_uz_bot', nom: 'Telegram va telefon', izoh: 'Botda /start bosib hisobni ulang', ikonka: 'telegram', yangiOyna: true }),
          qator({ url: '/maxfiylik', nom: 'Maxfiylik siyosati', ikonka: 'maqola' }),
          qator({ url: '/shartlar', nom: 'Foydalanish shartlari', ikonka: 'maqola' }),
          qator({ url: '/tariflar', nom: 'Tariflar', ikonka: 'yulduz' }),
          qator({ nom: 'Hisobni o‘chirish so‘rovi', izoh: 'Admin bilan bog‘lanadi', ikonka: 'xato', onclick: ochir }),
        ),
      ),
      tugma('Chiqish', { tur: 'oq', ikonka: 'chiqish', onclick: () => chiqish() }),
    );
  },
};
