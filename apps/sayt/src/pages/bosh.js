// Bosh sahifa (v21-A, 11.12.2026 — Sultan tasdiqlagan my.gov anatomiyasi, Doyse sariq):
//  kompyuter: rasm fonida hero (salom · qidiruv · «Imtihongacha N kun») + rasmli kartalar qatori → Ommabop → reyting banneri → Bo'limlar 3×2;
//  telefon: rasm fonida salom + kichik rasmli kartalar → Vidjetlar → pill qidiruv → Ommabop → banner → Bo'limlar.
// Raqamlar faqat bazadan (statistika); yo'q bo'lsa blok ko'rsatilmaydi — soxta raqam yo'q.
import { h, son, ism, sana } from '../core/dom.js';
import { api } from '../core/api.js';
import { vazifaUrl } from './dosye.js';
import { S, kirganmi } from '../core/sessiya.js';
import { statistika, imtihongacha, sertUy } from '../core/malumot.js';
import { ikon } from '../ui/ikon.js';
import { BOLIMLAR } from '../ui/nav.js';
import { rasmKartalar, sekSarlavha, ommabopQator, progress } from '../ui/komponent.js';
import { logo } from '../ui/qobiq.js';
import { muqova } from './fanlar.js';
import { kitoblarBlok } from '../ui/kitoblar.js';
import './bosh.css';

const R = id => `/rasm/oyin/${id}.webp`;

export default async function bosh() {
  const kirgan = kirganmi();
  const [st, sert, ish, shop] = await Promise.all([
    statistika(),
    kirgan ? sertUy().catch(() => null) : null,
    kirgan ? bugungiIsh().catch(() => null) : null,
    kirgan && S.stok ? api('y9.shop', { stok: S.stok }).catch(() => ({})) : null,
  ]);
  const kun = imtihongacha(st.exam);
  const fanSoni = (st.fans || []).length || 29;
  const F = new Map((st.fans || []).map(f => [f.id, f]));
  const fanlarim = (S.fanlarim || []).map(m => F.get(m.fan)).filter(Boolean);

  const kartalar = kirgan
    ? [
        { nom: 'Bugungi vazifa', url: '/sertifikat/kunlik', rasm: R('quiz') },
        { nom: 'Sinov imtihoni', url: '/sertifikat/sinov', rasm: '/rasm/muqova/b-aplus.webp' },
        ...fanlarim.slice(0, 2).map(f => ({ nom: f.n, url: '/fanlar/' + f.id, rasm: muqova(f.id) })),
        { nom: 'Sud zali', url: '/oyinlar/court', rasm: R('court') },
        { nom: 'Poyga', url: '/oyinlar/race', rasm: R('race') },
        { nom: 'Millioner', url: '/oyinlar/mill', rasm: R('mill') },
        { nom: 'Konstitutsiya', url: '/fanlar/kh', rasm: muqova('kh') },
        { nom: 'Yashirin dalil', url: '/oyinlar/dalil', rasm: R('dalil') },
        { nom: 'AI yurist kursi', url: '/kurslar/ai-yurist', rasm: '/rasm/muqova/k-ai-yurist.webp' },
        { nom: 'Oltin qidiruv', url: '/oyinlar/gold', rasm: R('gold') },
      ]
    : [
        { nom: 'Milliy sertifikat', url: '/sertifikat', rasm: '/rasm/muqova/b-aplus.webp' },
        { nom: `${fanSoni} ta fan`, url: '/fanlar', rasm: muqova('jh') },
        { nom: 'Kunlik test', url: '/sertifikat/kunlik', rasm: R('quiz') },
        { nom: 'Sud zali', url: '/oyinlar/court', rasm: R('court') },
        { nom: 'Konstitutsiya', url: '/fanlar/kh', rasm: muqova('kh') },
        { nom: 'Poyga', url: '/oyinlar/race', rasm: R('race') },
        { nom: 'AI yurist kursi', url: '/kurslar/ai-yurist', rasm: '/rasm/muqova/k-ai-yurist.webp' },
        { nom: 'Millioner', url: '/oyinlar/mill', rasm: R('mill') },
        { nom: 'Yashirin dalil', url: '/oyinlar/dalil', rasm: R('dalil') },
        { nom: 'Oltin qidiruv', url: '/oyinlar/gold', rasm: R('gold') },
      ];

  // 12.12 (Sultan: «bloklar qoladi, takrorlar o'chadi»): har havola bosh sahifada bir marta — tepadagi kartalarda bor narsa
  // Ommabopda, Ommabopdagisi Bo'limlar misollarida qaytmaydi (Kunlik test avval 4, Sinov 3 marta chiqardi).
  const korildi = new Set();
  const yangi = x => !korildi.has(x.url) && korildi.add(x.url);
  const kartalarT = kartalar.filter(yangi);
  kartalar.splice(0, kartalar.length, ...kartalarT);
  const ommabop = OMMABOP.filter(yangi);
  const salom = kirgan ? ism(S.ism) || "Do'stim" : 'Yuristlar uchun';

  const hero = h(
    'section.uy-hero',
    { 'aria-labelledby': 'uy-nom' },
    h(
      'div.uy-hero__ust',
      h('div.uy-hero__salom', h('small', kirgan ? 'Xush kelibsiz' : 'Doyse — ta’lim platformasi'), h('h1#uy-nom', kirgan ? salom : 'Xush kelibsiz!')),
      kun != null ? h('a.uy-hero__vid', { href: '/sertifikat' }, h('span', 'Imtihongacha'), h('strong', son(kun) + ' kun')) : h('span'),
    ),
    h('div.uy-hero__kartalar', rasmKartalar(kartalar, { nom: 'Tezkor kirish' })),
    h('div.uy-hero__kichik', rasmKartalar(kartalar.slice(0, 8), { kichik: true, nom: 'Tezkor kirish' })),
  );

  return {
    title: '',
    desc: "Huquq milliy sertifikatiga tayyorlov, 29 ta yuridik fan, kurslar, darslar va o'yinlar — Doyse.",
    node: h(
      'div.sahifa.uy',
      hero, // 12.12 13:09 (Sultan): kampus foni + rasmli kartalar qatori va Vidjetlar bosh sahifada qoladi (my.gov kabi)
      vidjetlar({ kirgan, kun, sert }),
      kirgan && bugunKarta(ish, kun), // P35 (B): telefonda yashirin — «Bugun 10/10» vidjeti qoladi (CSS)
      !kirgan && mehmonTaklif(fanSoni),
      kitoblarBlok({ id: 'uy-kitob', izoh: 'Sertifikatga tayyorlov: 2 ta qonunchilik kitobi va DHA qo‘llanmasi' }),
      poygaBanner(shop?.season),
      // P37 + P37b (12.12): «Bo'limlar» bloki olib tashlandi (tablarda bor) — o'rnida jonli faollik lentasi
      kirgan ? faollikLenta() : [sekSarlavha("Bo'limlar", { id: 'uy-bol' }), h('div.bk-tor', ...BOLIMLAR.map(bolimKarta))],
      sekSarlavha('Ommabop', { barchasi: '/qidiruv', id: 'uy-omm' }),
      h('div.omq-tor', { role: 'list', 'aria-labelledby': 'uy-omm' }, ...ommabop.map(x => h('div', { role: 'listitem' }, ommabopQator(x)))),
      !kirgan && reytingBanner(st),
    ),
  };
}

/** Ommabop amallar (my.gov «Ommabop xizmatlar»): eng ko'p ishlatiladigan 6 ta. Foydalanish soni — server bersa ko'rsatiladi. */
const OMMABOP = [
  // P40 (12.12): belgilar bo'lim rangida
  { nom: 'Kunlik test — 10 savol', url: '/sertifikat/kunlik', ikonka: 'sertifikat', vaqt: '10 daq', rang: '#C99400' },
  { nom: 'Xatolar ustida ishlash', url: '/sertifikat/aqlli', ikonka: 'xato', vaqt: '15 daq', rang: '#C99400' },
  { nom: 'Sinov imtihoni', url: '/sertifikat/sinov', ikonka: 'vazifa', vaqt: '3 soat', rang: '#C99400' },
  { nom: "Jonli o'yinga kirish (kod)", url: '/kod', ikonka: 'qr', vaqt: '1 daq', rang: '#0E7C66' },
  { nom: 'AI ustozga savol', url: '/chat/ai', ikonka: 'uchqun', vaqt: '1 daq', rang: '#D53F8C' },
  { nom: 'Dars yaratish (Studiya)', url: '/studiya', ikonka: 'studiya', vaqt: '5 daq', rang: '#C62828' },
];

/** Telefon: «Vidjetlar» — Sertifikat kunlari, seriya, bugungi maqsad. Kompyuterda yashirin (hero o'ng tomonida bor). */
function vidjetlar({ kirgan, kun, sert }) {
  if (!kirgan) return null;
  const dt = S.uy?.dt || {};
  const maqsad = dt.n || 0;
  const qildi = Math.min(dt.answered || 0, maqsad || Infinity);
  const V = [
    kun != null && { nom: 'Sertifikat', ikonka: 'sertifikat', url: '/sertifikat', matn: son(kun) + ' kun qoldi' },
    { nom: 'Bugun', ikonka: 'tasdiq', url: '/sertifikat/kunlik', matn: maqsad ? `${qildi}/${maqsad} savol` : 'Kunlik test', bar: maqsad ? progress(qildi, maqsad, { nom: 'Kunlik maqsad' }) : null },
    { nom: 'Seriya', ikonka: 'olov', url: '/kabinet', matn: son(S.seriya || 0) + ' kun' },
    sert?.bestRasmiy != null && { nom: 'Eng yaxshi sinov', ikonka: 'grafik', url: '/kabinet/natijalar?t=sertifikat', matn: son(sert.bestRasmiy) + ' ball' },
  ].filter(Boolean);
  return h(
    'section.uy-vid',
    { 'aria-labelledby': 'uy-vid' },
    h('div.uy-vid__bosh', h('h2#uy-vid', 'Vidjetlar'), h('a.ibtn.ibtn--shisha', { href: '/kabinet/sozlamalar', 'aria-label': 'Vidjetlarni sozlash' }, ikon('sozlama', { o: 18 }))),
    h(
      'div.uy-vid__qator',
      ...V.map(v =>
        h('a.uy-vid__k', { href: v.url }, h('span.uy-vid__nom', h('em', ikon(v.ikonka, { o: 16 })), v.nom), h('span.uy-vid__matn', v.matn, ikon('ong', { o: 14 })), v.bar),
      ),
    ),
  );
}

/** Mehmon: qisqa taklif — kirish tugmasi. */
function mehmonTaklif(fanSoni) {
  return h(
    'section.uy-taklif',
    h('div', h('strong', 'Huquqni tartib bilan o‘rganing'), h('span', `Milliy sertifikat, ${fanSoni} ta fan, kurslar va o‘yinlar — bitta hisobda.`)),
    h('a.btn.btn--sariq', { href: '/kirish' }, 'Bepul boshlash'),
  );
}

/** my.gov reyting banneri: chapda logo, o'ngda to'q fon + katta raqam (faqat bazadagi haqiqiy son). */
function reytingBanner(st) {
  const n = st.n?.talaba;
  if (!n) return null;
  return h(
    'a.uy-rk',
    { href: '/sertifikat' },
    h('span.uy-rk__chap', logo(56), h('span', 'doyse', h('span.logo__uz', '.uz'))),
    h(
      'span.uy-rk__ong',
      h('span.uy-rk__matn', h('small', 'MILLIY SERTIFIKAT / ' + new Date().getFullYear()), h('strong', 'Doyse bilan tayyorlanayotganlar'), h('span', 'Siz ham qo‘shiling — kunlik reja bepul')),
      h('span.uy-rk__son', son(n), h('em', 'kishi')),
    ),
  );
}

/** H6: bo'lim kartasi — rasm + nom + bir qator; butun karta bosiladi. Bo'lim rangi faqat belgida (P4). */
const BK_RASM = { sertifikat: 'b-aplus', fanlar: 'b-fanlar', dars: 'b-seminar', kurslar: 'k-ai-yurist', oyinlar: 'b-duel', studiya: 'b-akademiya' };
const BK_IZOH = { sertifikat: 'Darsliklar, 40 qonun, sinov', fanlar: '29 ta huquq fani', dars: 'Guruh darslari va vazifalar', kurslar: 'Kasbiy rivojlanish', oyinlar: 'Yakka va sinf bilan jonli', studiya: "O'yin va dars yaratish" };
function bolimKarta(b) {
  return h(
    'a.bk',
    { href: b.url, style: { '--r': b.rang } },
    h('img.bk__rasm', { src: `/rasm/muqova/${BK_RASM[b.id] || 'b-fanlar'}.webp`, alt: '', loading: 'lazy', decoding: 'async', width: 320, height: 180 }),
    h('span.bk__bel', ikon(b.ikon, { o: 20 })),
    h('span.bk__mt', h('strong', b.nom), h('span', BK_IZOH[b.id] || b.tavsif)),
  );
}

/** H8/H16: «Bugungi ishingiz» — eng yaqin bajarilmagan ustoz vazifasi, bo'lmasa kunlik test. */
async function bugungiIsh() {
  const [gt, ap] = await Promise.all([api('web.gt.my', { token: S.token }), api('web.aplus', { token: S.token, x: 'dars.extra' })]);
  const L = [
    ...(gt.list || []).filter(t => t.best == null).map(t => ({ nom: t.title, url: vazifaUrl(t.gid), n: t.n, muddat: t.until, guruh: t.cls })),
    ...(ap.tasks || []).filter(t => !t.done).map(t => ({ nom: t.title, url: '/dars', n: t.question_count, muddat: t.due_at && Date.parse(t.due_at), guruh: 'A+ guruh' })),
  ].sort((a, b) => (a.muddat || 9e15) - (b.muddat || 9e15));
  return { vazifa: L[0] || null, qolgan: Math.max(0, L.length - 1) };
}

function bugunKarta(ish, kun) {
  const v = ish?.vazifa;
  const dt = S.uy?.dt || {};
  const n = dt.n || 10,
    qildi = Math.min(dt.answered || 0, n);
  const chap = v
    ? [
        h('small', 'BUGUNGI ISHINGIZ'),
        h('h2', v.nom),
        h('p.bugun__iz', [v.guruh, v.n && v.n + ' savol', v.muddat && sana(v.muddat) + ' gacha'].filter(Boolean).join(' · ')),
        h('div.bugun__tug', h('a.btn.btn--sariq', { href: v.url }, ikon('strelka', { o: 18 }), 'Davom ettirish'), ish.qolgan > 0 && h('a.btn.btn--oq', { href: '/kabinet/vazifalar' }, `Yana ${ish.qolgan} ta vazifa`)),
      ]
    : [
        h('small', 'BUGUNGI ISHINGIZ'),
        h('h2', qildi >= n ? 'Bugungi test bajarildi' : `Bugungi vazifa — ${n} savol`),
        progress(qildi, n, { nom: 'Bugungi vazifa' }),
        h('p.bugun__iz', `${qildi} / ${n} savol bajarildi`),
        h('div.bugun__tug', h('a.btn.btn--sariq', { href: qildi >= n ? '/sertifikat/aqlli' : '/sertifikat/kunlik' }, ikon('strelka', { o: 18 }), qildi >= n ? 'Xatolar ustida ishlash' : 'Boshlash'), h('a.btn.btn--oq', { href: '/dars' }, 'Darslarim')),
      ];
  return h(
    'section.karta.bugun',
    { 'aria-label': 'Bugungi ishingiz' },
    h('div.bugun__chap', ...chap),
    h(
      'div.bugun__ong',
      kun != null && h('a.bugun__st.shisha', { href: '/sertifikat' }, 'Imtihongacha', h('b', { 'data-sanoq': '' }, son(kun)), 'kun'),
      h('a.bugun__st.shisha', { href: '/kabinet/natijalar' }, ikon('olov', { o: 16 }), 'Seriya', h('b', son(S.seriya || 0)), 'kun'),
    ),
  );
}

/** J11: mavsum poygasi — kichik banner, coin markazidagi Sovg'alarga olib boradi. */
function poygaBanner(s) {
  if (!s || s.staff) return null;
  return h(
    'a.poyga-banner',
    { href: '/coin/sovgalar' },
    h('span.poyga-banner__ik', ikon('kubok', { o: 22 })),
    h('span.poyga-banner__mt', h('strong', s.name), h('span', s.place ? `Siz ${s.place}-o‘rinda · ${son(s.mine)} coin topdingiz` : 'Coin toping va sovg‘a yutib oling')),
    h('span.poyga-banner__ok', 'Sovg‘alar', ikon('ong', { o: 16 })),
  );
}

/** P37b (12.12, Sultan C): do'stlar va guruhdoshlar faolligi — kim test ishladi, kim o'ynayapti; bir bosishda qo'shilish. */
const harf = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase();
const vaqtOldin = ts => {
  const d = Math.max(0, Date.now() - ts) / 60000;
  return d < 1 ? 'hozir' : d < 60 ? Math.round(d) + ' daq oldin' : d < 1440 ? Math.round(d / 60) + ' soat oldin' : sana(ts);
};
function faollikLenta() {
  const joy = h('div.uy-lenta', { role: 'list', 'aria-labelledby': 'uy-len' }, ...[0, 1, 2].map(() => h('div.uy-lenta__q.skelet', { 'aria-hidden': 'true' })));
  api('ij.people', { stok: S.stok })
    .then(r => {
      const L = (r.ok ? r.lenta || [] : []).slice(0, 6);
      if (!L.length)
        return joy.replaceChildren(
          h('div.uy-lenta__bosh', h('p', 'Guruhdoshlaringiz test ishlasa yoki o‘ynasa — shu yerda ko‘rinadi.'), h('a.btn.btn--oq.btn--kichik', { href: '/chat?k=odamlar' }, 'Odam topish')),
        );
      joy.replaceChildren(
        ...L.map(x =>
          h(
            'div.uy-lenta__q',
            { role: 'listitem' },
            h('span.chat-av', { class: x.onl ? 'chat-av--onl' : '' }, harf(x.n)),
            h('span.uy-lenta__m', h('span', h('b', x.n), ' ', x.m), h('small', vaqtOldin(x.ts) + (x.onl ? ' · onlayn' : ''))),
            x.akt
              ? h('a.btn.btn--sariq.btn--kichik', { href: '/duel' }, 'Duel')
              : h('a.btn.btn--oq.btn--kichik', { href: '/chat/' + encodeURIComponent('f:' + x.id) }, 'Qo‘shilish'),
          ),
        ),
      );
    })
    .catch(() => joy.replaceChildren());
  return [sekSarlavha('Do‘stlar faolligi', { barchasi: '/chat?k=lenta', id: 'uy-len' }), joy];
}
