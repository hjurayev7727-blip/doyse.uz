// Chat (C1, 11.12.2026 — «asosiy funksiya, Telegram darajasida, saytda ham, mini appda ham»).
// Manba: mavjud API — y9.rooms (suhbatlar: Umumiy chat, guruh, jamoa, do'stlar), y9.chat (xabarlar), y9.say (yuborish). Kirish: stok.
// Kompyuterda ikki ustun (ro'yxat | suhbat), telefonda alohida: /chat — ro'yxat, /chat/<xona> — suhbat. Yangilanish — 5 s da (sahifada bo'lganda).
import { h, mount } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { kirishKerak, bosh, skelet } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';
import { harflar } from '../ui/qobiq.js';
import './chat.css';

const KOD = r => (r === '' ? 'umumiy' : encodeURIComponent(r));
const XONA = p => (!p || p === 'umumiy' ? '' : decodeURIComponent(p));
const soat = ts => {
  if (!ts) return '';
  const d = new Date(ts),
    b = new Date();
  return d.toDateString() === b.toDateString() ? d.toLocaleTimeString('uz', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('uz', { day: '2-digit', month: '2-digit' });
};
const ERR = { slow: 'Juda tez yozyapsiz — biroz kuting.', ban: 'Chatda yozish cheklangan.', short: 'Xabar bo‘sh.', room: 'Bu suhbat yopiq.', auth: 'Qayta kiring.' };

export default async function chat({ p = {}, query }) {
  const dostlarTab = query?.get('k') === 'dostlar';
  if (!kirganmi())
    return {
      title: 'Chat',
      node: h('div.sahifa', h('h1.h1.chat-sar', 'Chat'), h('p.kichik', 'Umumiy chat, guruh, jamoa va do‘stlar bilan yozishmalar.'), kirishKerak('Chatdan foydalanish')),
    };
  const tanlangan = p.room != null ? XONA(p.room) : null;
  const r = await api('y9.rooms', { stok: S.stok });
  if (!r.ok) return { title: 'Chat', node: h('div.sahifa', h('h1.h1.chat-sar', 'Chat'), bosh({ ikonka: 'chat', nom: 'Chat yuklanmadi', matn: xatoMatni(r.err) })) };
  const R = r.rooms || [];

  let soz = '';
  const royxat = h('div.chat-royxat', { role: 'list' });
  const chizR = () => {
    const L = R.filter(x => !soz || String(x.title).toLowerCase().includes(soz));
    mount(
      royxat,
      ...(L.length
        ? L.map(x =>
            h(
              'a.chat-q',
              { href: '/chat/' + KOD(x.room), role: 'listitem', class: x.room === tanlangan ? 'faol' : '', 'aria-current': x.room === tanlangan ? 'page' : null },
              h('span.chat-av', { class: x.room === '' ? 'chat-av--u' : x.room.startsWith('f:') ? 'chat-av--d' : 'chat-av--g' }, x.room === '' ? ikon('odamlar', { o: 22 }) : harflar(x.title)),
              h('span.chat-q__matn', h('strong', x.title), h('span', x.last ? x.last.n + ': ' + x.last.t : 'Hali xabar yo‘q')),
              h('span.chat-q__meta', h('small', x.last ? soat(x.last.ts) : ''), x.unread > 0 && h('em', x.unread > 99 ? '99+' : String(x.unread))),
            ),
          )
        : [h('p.kichik.chat-bosh', 'Suhbat topilmadi.')]),
    );
  };
  chizR();

  // 12.12 (Sultan): 2 tab — Chatlar · Do'stlar. Do'stlar shu yerda (Profildan olib tashlandi): m6.fr — juft seriya sherigi
  // va oxirgi duel sheriklari; har birida «Yozish» (shaxsiy chat) va «Duel».
  const dostlar = h('div.chat-royxat', { role: 'list' });
  if (dostlarTab) dostlarChiz(dostlar);
  const chap = h(
    'aside.chat-chap',
    h('div.chat-chap__bosh', h('h1', 'Chat'), h('a.ibtn.ibtn--shisha', { href: '/chat?k=dostlar', 'aria-label': 'Do‘stlar' }, ikon('odamlar'))),
    h(
      'nav.ichki-tab.chat-tab',
      { 'aria-label': 'Chat bo‘limlari' },
      h('a', { href: '/chat', class: dostlarTab ? '' : 'faol', 'aria-current': dostlarTab ? null : 'page' }, 'Chatlar'),
      h('a', { href: '/chat?k=dostlar', class: dostlarTab ? 'faol' : '', 'aria-current': dostlarTab ? 'page' : null }, 'Do‘stlar'),
    ),
    ...(dostlarTab
      ? [dostlar]
      : [h('label.chat-qid', ikon('qidiruv', { o: 18 }), h('input', { type: 'search', placeholder: 'Qidiring', 'aria-label': 'Suhbatlarni qidirish', oninput: e => ((soz = e.target.value.trim().toLowerCase()), chizR()) })), royxat]),
  );

  const xona = tanlangan != null ? R.find(x => x.room === tanlangan) || { room: tanlangan, title: 'Suhbat' } : null;
  const ong = xona ? suhbat(xona) : h('section.chat-ong.chat-ong--bosh', h('span.chat-ong__belgi', ikon('chat', { o: 40 })), h('p', 'Suhbatni tanlang'));

  return {
    title: xona ? xona.title + ' — Chat' : 'Chat',
    desc: 'Doyse chat: umumiy, guruh, jamoa va do‘stlar bilan yozishma.',
    node: h('div.chat', { class: xona ? 'chat--ochiq' : '' }, chap, ong),
  };
}

async function dostlarChiz(joy) {
  mount(joy, skelet('qator', 3));
  const r = await api('m6.fr', { stok: S.stok });
  if (!r.ok) return mount(joy, bosh({ ikonka: 'odamlar', nom: 'Do‘stlar yuklanmadi', matn: xatoMatni(r.err) }));
  const L = r.list || [];
  if (!L.length)
    return mount(
      joy,
      bosh({ ikonka: 'odamlar', nom: 'Hali do‘st yo‘q', matn: 'Kim bilan duel o‘ynasangiz yoki juft seriya boshlasangiz, u shu yerda chiqadi va unga shaxsiy yoza olasiz.', amal: h('a.btn.btn--sariq', { href: '/duel' }, 'Duel boshlash') }),
    );
  mount(
    joy,
    ...L.map(d =>
      h(
        'div.chat-q.chat-dost',
        { role: 'listitem' },
        h('span.chat-av.chat-av--d', d.ini || harflar(d.name)),
        h('span.chat-q__matn', h('strong', d.name, d.pair ? h('span.belgi', 'juft') : null), h('span', [d.streak ? d.streak + ' kunlik seriya' : null, d.today ? 'bugun faol' : null].filter(Boolean).join(' · ') || 'Duel sherigi')),
        h('span.chat-dost__amal', h('a.btn.btn--sariq.btn--kichik', { href: '/chat/' + encodeURIComponent('f:' + d.id) }, 'Yozish'), h('a.btn.btn--oq.btn--kichik', { href: '/duel' }, 'Duel')),
      ),
    ),
  );
}

function suhbat(xona) {
  const ro = h('div.chat-xab', { 'aria-live': 'polite' }, skelet('qator', 4));
  const holat = h('p.chat-holat', { role: 'status' });
  const matn = h('textarea.chat-kirit', {
    rows: 1,
    maxlength: 300,
    placeholder: 'Xabar yozing',
    'aria-label': 'Xabar',
    onkeydown: e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        yubor();
      }
    },
  });
  let oxirgi = '';
  const chiz = (L, pastga) => {
    const kalit = L.map(m => m.id).join();
    if (kalit === oxirgi) return;
    oxirgi = kalit;
    const pastda = ro.scrollHeight - ro.scrollTop - ro.clientHeight < 80;
    mount(
      ro,
      ...(L.length
        ? L.map(m =>
            h(
              'div.xab',
              { class: m.me ? 'xab--men' : '' },
              !m.me && h('span.xab__kim', m.n),
              m.q && h('span.xab__iqtibos', h('b', m.q.n), ' ', m.q.t),
              m.t ? h('span.xab__matn', m.t) : h('span.xab__matn.kichik', m.stk ? 'Stiker' : m.img ? 'Rasm' : m.aud ? 'Ovozli xabar' : m.duel ? 'Duelga chaqiruv' : m.card ? 'Natija kartasi' : ''),
              h('small.xab__vaqt', soat(m.ts)),
            ),
          )
        : [h('p.kichik.chat-bosh', 'Hali xabar yo‘q. Birinchi bo‘lib yozing!')]),
    );
    if (pastga || pastda) ro.scrollTop = ro.scrollHeight;
  };
  const ol = async pastga => {
    const r = await api('y9.chat', { stok: S.stok, room: xona.room });
    if (r.ok) chiz(r.list || [], pastga);
    else if (pastga) mount(ro, bosh({ ikonka: 'chat', nom: 'Suhbat ochilmadi', matn: ERR[r.err || r.e] || xatoMatni(r.err) }));
  };
  let band = false;
  async function yubor() {
    const t = matn.value.trim();
    if (!t || band) return;
    band = true;
    holat.textContent = '';
    // optimistic UI: xabar server javobidan oldin ko'rinadi; xato bo'lsa — qaytariladi
    matn.value = '';
    ro.querySelector('.chat-bosh')?.remove();
    const vaqtli = h('div.xab.xab--men.xab--ketmoqda', h('span.xab__matn', t), h('small.xab__vaqt', 'yuborilmoqda…'));
    ro.append(vaqtli);
    ro.scrollTop = ro.scrollHeight;
    const r = await api('y9.say', { stok: S.stok, room: xona.room, t });
    band = false;
    if (r.ok) {
      oxirgi = '';
      chiz(r.list || [], true);
    } else {
      vaqtli.remove();
      if (!matn.value) matn.value = t;
      holat.textContent = ERR[r.err || r.e] || xatoMatni(r.err || r.e);
    }
  }
  const bolim = h(
    'section.chat-ong',
    { 'aria-label': xona.title },
    h('header.chat-ong__bosh', h('a.ibtn.chat-orqa', { href: '/chat', 'aria-label': 'Suhbatlar ro‘yxati' }, ikon('chap')), h('span.chat-av.chat-av--g', harflar(xona.title)), h('strong', xona.title)),
    ro,
    holat,
    h(
      'form.chat-yoz',
      { onsubmit: e => (e.preventDefault(), yubor()) },
      matn,
      h('button.chat-yubor', { type: 'submit', 'aria-label': 'Yuborish' }, ikon('yuborish', { o: 20 })),
    ),
  );
  ol(true);
  // sahifadan chiqilganda to'xtaydi
  const t = setInterval(() => (bolim.isConnected ? document.visibilityState === 'visible' && ol(false) : clearInterval(t)), 5000);
  return bolim;
}
