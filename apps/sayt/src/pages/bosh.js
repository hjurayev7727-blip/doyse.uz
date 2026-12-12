// Bosh sahifa (v21-A, 11.12.2026 — Sultan tasdiqlagan my.gov anatomiyasi, Doyse sariq):
//  kompyuter: rasm fonida hero (salom · qidiruv · «Imtihongacha N kun») + rasmli kartalar qatori → Ommabop → reyting banneri → Bo'limlar 3×2;
//  telefon: rasm fonida salom + kichik rasmli kartalar → Vidjetlar → pill qidiruv → Ommabop → banner → Bo'limlar.
// Raqamlar faqat bazadan (statistika); yo'q bo'lsa blok ko'rsatilmaydi — soxta raqam yo'q.
import { h, son, ism } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { statistika, imtihongacha, sertUy } from '../core/malumot.js';
import { ikon } from '../ui/ikon.js';
import { BOLIMLAR } from '../ui/nav.js';
import { rasmKartalar, sekSarlavha, sohaKartaV, ommabopQator, progress } from '../ui/komponent.js';
import { logo } from '../ui/qobiq.js';
import { muqova } from './fanlar.js';
import { kitoblarBlok } from '../ui/kitoblar.js';
import './bosh.css';

const R = id => `/rasm/oyin/${id}.webp`;

export default async function bosh() {
  const kirgan = kirganmi();
  const [st, sert] = await Promise.all([statistika(), kirgan ? sertUy().catch(() => null) : null]);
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
  const misol = id => (MISOL[id] || []).filter(yangi).slice(0, 2);
  const salom = kirgan ? ism(S.ism) || "Do'stim" : 'Yuristlar uchun';
  const qidiruv = h(
    'form.uy-qid',
    { role: 'search', action: '/qidiruv', onsubmit: e => e.target.q.value.trim() || e.preventDefault() },
    ikon('qidiruv', { o: 22 }),
    h('input', { name: 'q', type: 'search', placeholder: 'Qidiring, masalan — «JK 56-modda»', 'aria-label': 'Qidiruv', autocomplete: 'off', enterkeyhint: 'search' }),
  );

  const hero = h(
    'section.uy-hero',
    { 'aria-labelledby': 'uy-nom' },
    h(
      'div.uy-hero__ust',
      h('div.uy-hero__salom', h('small', kirgan ? 'Xush kelibsiz' : 'Doyse — ta’lim platformasi'), h('h1#uy-nom', kirgan ? salom : 'Xush kelibsiz!')),
      qidiruv,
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
      hero,
      vidjetlar({ kirgan, kun, sert }),
      h('a.uy-pill', { href: '/qidiruv' }, ikon('qidiruv', { o: 20 }), 'Qidiring'),
      !kirgan && mehmonTaklif(fanSoni),
      kitoblarBlok({ id: 'uy-kitob', izoh: 'Sertifikatga tayyorlov: 2 ta qonunchilik kitobi va DHA qo‘llanmasi' }),
      sekSarlavha('Ommabop', { barchasi: '/hammasi', id: 'uy-omm' }),
      h('div.omq-tor', { role: 'list', 'aria-labelledby': 'uy-omm' }, ...ommabop.map(x => h('div', { role: 'listitem' }, ommabopQator(x)))),
      reytingBanner(st),
      sekSarlavha("Bo'limlar", { barchasi: '/hammasi', matn: 'Hammasi', id: 'uy-bol' }),
      h('div.sz-tor', ...BOLIMLAR.map(b => sohaKartaV(b, misol(b.id)))),
    ),
  };
}

/** Ommabop amallar (my.gov «Ommabop xizmatlar»): eng ko'p ishlatiladigan 6 ta. Foydalanish soni — server bersa ko'rsatiladi. */
const OMMABOP = [
  { nom: 'Bugungi vazifa — 10 savol', url: '/sertifikat/kunlik', ikonka: 'sertifikat', vaqt: '10 daq' },
  { nom: 'Xatolar ustida ishlash', url: '/sertifikat/aqlli', ikonka: 'xato', vaqt: '15 daq' },
  { nom: 'Sinov imtihoni', url: '/sertifikat/sinov', ikonka: 'vazifa', vaqt: '3 soat' },
  { nom: "Jonli o'yinga kirish (kod)", url: '/kod', ikonka: 'qr', vaqt: '1 daq' },
  { nom: 'AI ustozga savol', url: '/yordam', ikonka: 'uchqun', vaqt: '1 daq' },
  { nom: 'Dars yaratish (Studiya)', url: '/studiya', ikonka: 'studiya', vaqt: '5 daq' },
];

/** Bo'limlar kartalaridagi 2–3 ta misol havola. */
const MISOL = {
  sertifikat: [
    { nom: 'Maktab darsliklari (8–11-sinf)', url: '/sertifikat#s-d' },
    { nom: '40 ta qonun', url: '/sertifikat/qonunlar' },
    { nom: 'Sinov imtihoni', url: '/sertifikat/sinov' },
  ],
  fanlar: [
    { nom: 'Jinoyat huquqi', url: '/fanlar/jh' },
    { nom: 'Konstitutsiyaviy huquq', url: '/fanlar/kh' },
    { nom: 'Fuqarolik huquqi', url: '/fanlar/fh' },
    { nom: 'Davlat va huquq nazariyasi', url: '/fanlar/dhn' },
    { nom: 'Xalqaro ommaviy huquq', url: '/fanlar/xoh' },
    { nom: 'Mehnat huquqi', url: '/fanlar/mh' },
  ],
  dars: [
    { nom: 'Bugungi dars va vazifalar', url: '/dars' },
    { nom: 'Guruh va reyting', url: '/dars/guruh' },
  ],
  oyinlar: [
    { nom: 'Sud zali — sinf bilan jonli', url: '/oyinlar/court' },
    { nom: 'Millioner — yakka', url: '/oyinlar/mill' },
    { nom: 'Duel', url: '/oyinlar/duel' },
    { nom: 'Haftalik musobaqa', url: '/oyinlar/musobaqa' },
  ],
  kurslar: [
    { nom: 'Yurist uchun sun’iy intellekt', url: '/kurslar/ai-yurist' },
    { nom: 'Shartnoma', url: '/kurslar/shartnoma' },
    { nom: 'Sud yuristi', url: '/kurslar/sud-yuristi' },
  ],
  studiya: [
    { nom: 'Dars generatori', url: '/studiya?tur=dars' },
    { nom: "Jonli o'yin yaratish", url: '/studiya?tur=jonli' },
    { nom: 'Yaratganlarim', url: '/studiya?tab=mening' },
  ],
};

/** Telefon: «Vidjetlar» — Sertifikat kunlari, seriya, bugungi maqsad. Kompyuterda yashirin (hero o'ng tomonida bor). */
function vidjetlar({ kirgan, kun, sert }) {
  if (!kirgan) return null;
  const dt = S.uy?.dt || {};
  const maqsad = dt.n || 0;
  const qildi = Math.min(dt.answered || 0, maqsad || Infinity);
  const V = [
    kun != null && { nom: 'Sertifikat', ikonka: 'sertifikat', url: '/sertifikat', matn: son(kun) + ' kun qoldi' },
    { nom: 'Bugun', ikonka: 'tasdiq', url: '/sertifikat/kunlik', matn: maqsad ? `${qildi}/${maqsad} savol` : 'Kunlik test', bar: maqsad ? progress(qildi, maqsad, { nom: 'Kunlik maqsad' }) : null },
    { nom: 'Seriya', ikonka: 'olov', url: '/profil', matn: son(S.seriya || 0) + ' kun' },
    sert?.bestRasmiy != null && { nom: 'Eng yaxshi sinov', ikonka: 'grafik', url: '/sertifikat/natija', matn: son(sert.bestRasmiy) + ' ball' },
  ].filter(Boolean);
  return h(
    'section.uy-vid',
    { 'aria-labelledby': 'uy-vid' },
    h('div.uy-vid__bosh', h('h2#uy-vid', 'Vidjetlar'), h('a.ibtn.ibtn--shisha', { href: '/sozlamalar', 'aria-label': 'Vidjetlarni sozlash' }, ikon('sozlama', { o: 18 }))),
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
