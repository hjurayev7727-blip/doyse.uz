// Bosh sahifa (J4 tartibi): salom + so'nggi foydalanilganlar (hero) → vidjetlar → ommabop xizmatlar → hafta xizmati → 6 bo'lim → natijalar.
// Kompyuterda o'ng ustun: Kod bilan kirish + «Telegramda oching» (J18). Mehmon ham shu tuzilmani ko'radi (J6).
import { h, son, ism } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { statistika, imtihongacha, songgilar } from '../core/malumot.js';
import { telegramdami } from '../core/tg.js';
import { ikon } from '../ui/ikon.js';
import { BOLIMLAR } from '../ui/nav.js';
import { OMMABOP } from '../data/katalog.js';
import { blok, sohaKarta, tugma, qator } from '../ui/komponent.js';
import { kodForma } from './kod.js';
import './bosh.css';

const MISOL = {
  sertifikat: [
    { nom: 'Kunlik test', url: '/sertifikat/kunlik' },
    { nom: 'Sinov imtihoni', url: '/sertifikat/sinov' },
  ],
  fanlar: [
    { nom: 'Jinoyat huquqi', url: '/fanlar/jh' },
    { nom: 'Davlat va huquq nazariyasi', url: '/fanlar/dhn' },
  ],
  dars: [
    { nom: 'Bugungi dars', url: '/dars' },
    { nom: 'Seminarga kod bilan kirish', url: '/kod' },
  ],
  kurslar: [
    { nom: "Yurist uchun sun'iy intellekt", url: '/kurslar' },
    { nom: 'Tez kunda: IT yurist', url: '/kurslar' },
  ],
  oyinlar: [
    { nom: 'Viktorina', url: '/oyinlar?tur=sinf' },
    { nom: 'Duel', url: '/oyinlar/duel' },
  ],
  studiya: [
    { nom: "O'yin yaratish", url: '/studiya' },
    { nom: 'Dars yaratish', url: '/studiya?tur=dars' },
  ],
};

export default async function bosh() {
  const st = await statistika();
  const kun = imtihongacha(st.exam);
  const kirgan = kirganmi();

  const hero = h(
    'section.hero',
    { 'aria-labelledby': 'hero-nom' },
    h(
      'div.hero__ichi',
      h(
        'h1.hero__nom#hero-nom',
        kirgan ? ['Xush kelibsiz, ', h('span.hero__ism', ism(S.ism) || "do'stim")] : ['Yuristlar uchun ', h('span.hero__ism', "ta'lim platformasi")],
      ),
      !kirgan &&
        h('p.hero__izoh', "Milliy sertifikatga tayyorlov, 29 ta yuridik fan, kurslar, darslar va 30 dan ortiq o'yin — bitta joyda."),
      h(
        'form.hero__qidiruv',
        { role: 'search', action: '/qidiruv', onsubmit: e => e.target.q.value.trim() || e.preventDefault() },
        h('label.yashir', { for: 'hq' }, 'Qidiruv'),
        ikon('qidiruv', { o: 20 }),
        h('input#hq', { name: 'q', type: 'search', placeholder: "Fan, mavzu, o'yin yoki qonun moddasi", autocomplete: 'off', enterkeyhint: 'search' }),
        h('button.btn.btn--sariq.btn--kichik', { type: 'submit' }, 'Qidirish'),
      ),
      songgiBlok(kirgan),
    ),
  );

  const vidj = kirgan ? vidjetlar(kun) : null;

  const ommabop = blok(
    'Ommabop xizmatlar',
    { id: 'b-omm' },
    h(
      'div.ommabop',
      ...OMMABOP.map(o =>
        h('a.omm', { href: o.url, style: { '--r': o.rang } }, h('span.omm__ikon', ikon(o.ikonka, { o: 24 })), h('span.omm__nom', o.nom)),
      ),
    ),
  );

  const hafta = h(
    'section.hafta',
    { 'aria-labelledby': 'b-hafta' },
    h(
      'div.hafta__matn',
      h('span.belgi.belgi--kok', 'Hafta xizmati'),
      h('h2.h2#b-hafta', 'Milliy sertifikat sinov imtihoni'),
      h('p', "Haqiqiy imtihon formatida: vaqt, savollar soni va baholash — xuddi imtihondagidek. Natijangiz va zaif mavzularingiz darhol ko'rinadi."),
      h(
        'ul.hafta__meta',
        h('li', ikon('soat', { o: 16 }), '3 soat'),
        h('li', ikon('vazifa', { o: 16 }), 'Rasmiy format'),
        kun != null && h('li', ikon('kalendar', { o: 16 }), 'Imtihongacha ', h('b', son(kun)), ' kun'),
      ),
      tugma('Boshlash', { href: '/sertifikat/sinov', ikonka: 'strelka' }),
    ),
    h('img.hafta__rasm', { src: '/rasm/kampus/imtihon.webp', alt: '', loading: 'lazy', decoding: 'async', width: 520, height: 320 }),
  );

  const sohalar = blok(
    "Bo'limlar",
    { id: 'b-soha', izoh: 'Platformadagi hamma imkoniyat shu 6 bo‘limda.' },
    h('div.panjara.sohalar', ...BOLIMLAR.map(b => sohaKarta(b, MISOL[b.id]))),
  );

  const natija =
    st.n &&
    h(
      'section.natija',
      { 'aria-label': 'Doyse raqamlarda' },
      h('div', h('span.raqam.natija__son', son(st.n.talaba)), h('span', "talaba Doyse'da o'qiyapti")),
      h('div', h('span.raqam.natija__son', son(st.n.javob, true)), h('span', 'ta savolga javob berilgan')),
      h('div', h('span.raqam.natija__son', son(st.n.dars)), h('span', "ta jonli dars o'tkazilgan")),
      h('div', h('span.raqam.natija__son', son((st.fans || []).length)), h('span', 'ta yuridik fan')),
    );

  const ong = h(
    'aside.bosh__ong',
    { 'aria-label': 'Tezkor kirish' },
    h('div.karta', h('h2.h3', 'Kod bilan kirish'), h('p.kichik', "Ustoz bergan seminar yoki jonli o'yin kodini yozing."), kodForma({ ixcham: true })),
    !telegramdami() &&
      h(
        'a.tg-banner',
        { href: 'https://t.me/doyse_uz_bot', 'data-tashqi': '', target: '_blank', rel: 'noopener' },
        ikon('telegram', { o: 28 }),
        h('span', h('strong', 'Telegramda oching'), h('span', 'Doyse mini ilovasi — telefoningizda doim yoningizda')),
        ikon('oyna', { o: 18 }),
      ),
  );

  return {
    title: '',
    desc: "Huquq milliy sertifikatiga tayyorlov, 29 ta yuridik fan, kurslar, darslar va 30 dan ortiq o'yin — Doyse.",
    node: h('div.sahifa.bosh', hero, h('div.bosh__panjara', h('div.bosh__chap', vidj, ommabop, hafta, sohalar, natija), ong)),
  };
}

function songgiBlok(kirgan) {
  const L = songgilar();
  if (!L.length)
    return kirgan
      ? null
      : h('div.hero__amal', tugma('Kirish', { href: '/kirish' }), tugma('Bo‘limlarni ko‘rish', { tur: 'shisha', href: '#b-soha' }));
  return h(
    'div.songgi',
    h('span.songgi__nom', "So'nggi foydalanilganlar"),
    h('div.songgi__qator', ...L.slice(0, 6).map(x => h('a.songgi__band', { href: x.url }, ikon(x.ikonka || 'ong', { o: 16 }), x.nom))),
  );
}

function vidjetlar(kun) {
  const V = [
    kun != null && { nom: 'Imtihongacha', ikonka: 'sertifikat', qiymat: son(kun), izoh: 'kun qoldi', url: '/sertifikat' },
    { nom: 'Ketma-ket', ikonka: 'olov', qiymat: son(S.seriya), izoh: 'kun', url: '/profil' },
    { nom: 'Hamyon', ikonka: 'tanga', qiymat: son(S.tanga), izoh: 'tanga', url: '/tolovlar' },
    S.orin > 0 && { nom: 'Reyting', ikonka: 'kubok', qiymat: son(S.orin) + '-o‘rin', izoh: 'haftalik liga', url: '/profil/reyting' },
    { nom: 'Tajriba', ikonka: 'yulduz', qiymat: son(S.xp), izoh: 'XP', url: '/profil' },
  ].filter(Boolean);
  return h(
    'section',
    { 'aria-label': 'Vidjetlar' },
    h('div.vidjetlar', ...V.map(v => h('a.vidjet', { href: v.url }, h('span.vidjet__nom', ikon(v.ikonka, { o: 16 }), v.nom), h('span.vidjet__qiymat', v.qiymat), h('span.vidjet__izoh', v.izoh)))),
  );
}

export { qator };
