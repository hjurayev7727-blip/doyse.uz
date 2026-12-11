// Bosh sahifa (M2–M6, M19, M3).
// Kirgan: qidiruv markazda + so'nggi ochilganlar (hero) → 3 vidjet (seriya, kunlik maqsad, imtihongacha) → Fanlarim davomi → Sertifikat holati → Bo'limlar.
// Mehmon: platforma taqdimoti — nima o'rganasiz, qanday ishlaydi, raqamlar, Boshlash.
// Kompyuterda o'ng ustun: Kod bilan kirish + «Telegramda oching» (J18).
import { h, son, ism } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { statistika, imtihongacha, songgilar, sertUy } from '../core/malumot.js';
import { telegramdami } from '../core/tg.js';
import { ikon } from '../ui/ikon.js';
import { BOLIMLAR } from '../ui/nav.js';
import { blok, tugma, qator, progress } from '../ui/komponent.js';
import { muqova } from './fanlar.js';
import { kodForma } from './kod.js';
import './bosh.css';

export default async function bosh() {
  const kirgan = kirganmi();
  const [st, sert] = await Promise.all([statistika(), kirgan ? sertUy() : null]);
  const kun = imtihongacha(st.exam);

  const hero = h(
    'section.hero',
    { 'aria-labelledby': 'hero-nom' },
    h(
      'div.hero__ichi',
      h('h1.hero__nom#hero-nom', kirgan ? ['Xush kelibsiz, ', h('span.hero__ism', ism(S.ism) || "do'stim")] : ['Yuristlar uchun ', h('span.hero__ism', "ta'lim platformasi")]),
      !kirgan && h('p.hero__izoh', `Milliy sertifikatga tayyorlaning, ${(st.fans || []).length || 29} ta yuridik fanni o'rganing, kurslar va o'yinlar bilan bilimingizni mustahkamlang.`),
      h(
        'form.hero__qidiruv',
        { role: 'search', action: '/qidiruv', onsubmit: e => e.target.q.value.trim() || e.preventDefault() },
        h('label.yashir', { for: 'hq' }, 'Qidiruv'),
        ikon('qidiruv', { o: 20 }),
        h('input#hq', { name: 'q', type: 'search', placeholder: 'Fan, mavzu yoki qonun moddasi', autocomplete: 'off', enterkeyhint: 'search' }),
        h('button.btn.btn--sariq.btn--kichik', { type: 'submit' }, 'Qidirish'),
      ),
      kirgan ? songgiBlok() : h('div.hero__amal', tugma('Bepul boshlash', { href: '/kirish' }), tugma("Nima o'rganaman?", { tur: 'shisha', href: '#b-nima' })),
    ),
  );

  const ong = h(
    'aside.bosh__ong',
    { 'aria-label': 'Tezkor kirish' },
    h('div.karta', h('h2.h3', 'Kod bilan kirish'), h('p.kichik', "Ustoz bergan seminar yoki jonli o'yin kodi."), kodForma({ ixcham: true })),
    !telegramdami() &&
      h(
        'a.tg-banner',
        { href: 'https://t.me/doyse_uz_bot', 'data-tashqi': '', target: '_blank', rel: 'noopener' },
        ikon('telegram', { o: 28 }),
        h('span', h('strong', 'Telegramda oching'), h('span', 'Doyse mini ilovasi — telefoningizda doim yoningizda')),
        ikon('oyna', { o: 18 }),
      ),
  );

  const chap = kirgan ? [vidjetlar(kun), fanlarimDavomi(st), sertKarta(kun, sert), bolimlar()] : mehmon(st);
  return {
    title: '',
    desc: "Huquq milliy sertifikatiga tayyorlov, 29 ta yuridik fan, kurslar, darslar va o'yinlar — Doyse.",
    node: h('div.sahifa.bosh', hero, h('div.bosh__panjara', h('div.bosh__chap', ...chap), ong)),
  };
}

function songgiBlok() {
  const L = songgilar();
  if (!L.length) return null;
  return h(
    'div.songgi',
    h('span.songgi__nom', "So'nggi ochilganlar"),
    h('div.songgi__qator', ...L.slice(0, 6).map(x => h('a.songgi__band', { href: x.url }, ikon(x.ikonka || 'ong', { o: 16 }), x.nom))),
  );
}

/** M6: faqat o'qishga undaydigan 3 ko'rsatkich. */
function vidjetlar(kun) {
  const dt = S.uy?.dt || {};
  const maqsad = dt.n || 0;
  const qildi = Math.min(dt.answered || 0, maqsad || Infinity);
  return h(
    'section',
    { 'aria-label': 'Bugungi holat' },
    h(
      'div.vidjetlar.vidjetlar--3',
      h('a.vidjet', { href: '/profil' }, h('span.vidjet__nom', ikon('olov', { o: 16 }), 'Seriya'), h('span.vidjet__qiymat', son(S.seriya)), h('span.vidjet__izoh', 'kun')),
      h(
        'a.vidjet',
        { href: S.joriyFan ? '/fanlar/' + S.joriyFan + '/mashq' : '/fanlar' },
        h('span.vidjet__nom', ikon('tasdiq', { o: 16 }), 'Bugun'),
        h('span.vidjet__qiymat', maqsad ? `${qildi}/${maqsad}` : '—'),
        maqsad ? progress(qildi, maqsad, { nom: 'Kunlik maqsad' }) : h('span.vidjet__izoh', 'fan tanlang'),
      ),
      kun != null && h('a.vidjet', { href: '/sertifikat' }, h('span.vidjet__nom', ikon('sertifikat', { o: 16 }), 'Imtihon'), h('span.vidjet__qiymat', son(kun)), h('span.vidjet__izoh', 'kun qoldi')),
    ),
  );
}

/** M4: o'qiyotgan fanlar — keyingi mavzuga bitta bosish. */
function fanlarimDavomi(st) {
  const F = new Map((st.fans || []).map(f => [f.id, f]));
  const L = (S.fanlarim || []).map(m => F.get(m.fan)).filter(Boolean);
  const songgi = songgilar();
  if (!L.length)
    return blok('Fanlarim', { id: 'b-fan' }, h('div.karta.qator-amal', h('p', "Hali fan tanlanmagan. O'qiyotgan fanlaringizni tanlang — shu yerda davom ettirasiz."), tugma('Fan tanlash', { href: '/fanlar' })));
  return blok(
    'Fanlarim',
    { id: 'b-fan', barchasi: '/fanlar' },
    h(
      'div.davom-tor',
      ...L.slice(0, 4).map(f => {
        const oxirgi = songgi.find(x => x.url.startsWith('/fanlar/' + f.id + '/mavzu/'));
        // N3: karta (rasm va nom) — fan sahifasi; «Davom ettirish» — oxirgi mavzu
        return h(
          'div.davom',
          h('a.davom__rasm-havola', { href: '/fanlar/' + f.id, tabindex: -1, 'aria-hidden': 'true' }, h('img.davom__rasm', { src: muqova(f.id), alt: '', loading: 'lazy', width: 96, height: 96 })),
          h('span.davom__matn', h('a.davom__nom', { href: '/fanlar/' + f.id }, h('strong', f.n)), h('span.kichik', oxirgi ? 'Oxirgi mavzu: ' + oxirgi.nom : (f.m || 0) + ' ta mavzu')),
          h('a.davom__tugma', { href: oxirgi?.url || '/fanlar/' + f.id }, oxirgi ? 'Davom ettirish' : 'Mavzular', ikon('ong', { o: 16 })),
        );
      }),
    ),
  );
}

/** M5: Sertifikat holati — kun, eng yaxshi sinov natijasi, bugungi qadam. */
function sertKarta(kun, sert) {
  const ball = sert?.bestRasmiy;
  return h(
    'section.sert-karta',
    { 'aria-labelledby': 'b-sert' },
    h(
      'div.sert-karta__matn',
      h('span.belgi.belgi--kok', 'Milliy sertifikat'),
      h('h2.h2#b-sert', kun != null ? `Imtihongacha ${son(kun)} kun` : 'Sertifikatga tayyorgarlik'),
      h(
        'ul.sert-karta__son',
        h('li', h('span.kichik', 'Eng yaxshi sinov'), h('strong', ball != null ? son(ball) + ' ball' : 'hali yo‘q')),
        h('li', h('span.kichik', 'Bugungi qadam'), h('strong', 'Kunlik test')),
      ),
      h('div.qator-amal', tugma('Kunlik testni boshlash', { href: '/sertifikat/kunlik', ikonka: 'strelka' }), tugma('Sinov imtihoni', { tur: 'oq', href: '/sertifikat/sinov' })),
    ),
    h('img.sert-karta__rasm', { src: '/rasm/kampus/imtihon.webp', alt: '', loading: 'lazy', decoding: 'async', width: 520, height: 320 }),
  );
}

/** Telefonda O'yinlar, Kurslar, Studiya tabda yo'q (M15) — shu yerda ixcham qator. */
function bolimlar() {
  return blok(
    "Bo'limlar",
    { id: 'b-bol' },
    h('div.bolim-qator', ...BOLIMLAR.map(b => h('a.bolim-band', { href: b.url, style: { '--r': b.rang } }, h('span.bolim-band__ikon', ikon(b.ikon, { o: 22 })), h('span', b.nom)))),
  );
}

/** M3: mehmon uchun platforma taqdimoti. */
function mehmon(st) {
  const nima = [
    { nom: 'Milliy sertifikat', matn: 'Kunlik reja, qonunlar bo‘yicha testlar va haqiqiy formatdagi sinov imtihoni.', rasm: '/rasm/muqova/b-aplus.webp', url: '/sertifikat' },
    { nom: `${(st.fans || []).length || 29} ta yuridik fan`, matn: '1–4 kurs fanlari: mavzular, mashqlar, konspekt va dosye.', rasm: '/rasm/muqova/b-fanlar.webp', url: '/fanlar' },
    { nom: 'Kasbiy kurslar', matn: 'Amaliyotchi yuristlar uchun Akademiya kurslari.', rasm: '/rasm/muqova/b-akademiya.webp', url: '/kurslar' },
    { nom: "O'yinlar va duel", matn: "Mavzularni o'yin orqali mustahkamlang: yakka, do'st yoki sinf bilan.", rasm: '/rasm/muqova/b-duel.webp', url: '/oyinlar' },
  ];
  const qadam = [
    ['Kiring', 'Telegram yoki Google orqali, parolsiz.'],
    ['Maqsad tanlang', 'Sertifikat, fanlar yoki kurs — Doyse reja tuzadi.'],
    ["Har kuni o'qing", 'Qisqa mavzu, mashq va o‘yin. Seriya va natija saqlanadi.'],
  ];
  return [
    blok("Nima o'rganasiz", { id: 'b-nima' }, h('div.nima-tor', ...nima.map(x => h('a.nima', { href: x.url }, h('img.nima__rasm', { src: x.rasm, alt: '', loading: 'lazy' }), h('span.nima__matn', h('strong.h3', x.nom), h('span.kichik', x.matn)))))),
    blok('Qanday ishlaydi', { id: 'b-qanday' }, h('ol.qadamlar', ...qadam.map(([n, m], i) => h('li.karta', h('span.qadam__son', i + 1), h('strong', n), h('span.kichik', m))))),
    st.n &&
      h(
        'section.natija',
        { 'aria-label': 'Doyse raqamlarda' },
        h('div', h('span.raqam.natija__son', son(st.n.talaba)), h('span', "talaba o'qiyapti")),
        h('div', h('span.raqam.natija__son', son(st.n.javob, true)), h('span', 'savolga javob berilgan')),
        h('div', h('span.raqam.natija__son', son(st.n.dars)), h('span', "jonli dars o'tkazilgan")),
        h('div', h('span.raqam.natija__son', son((st.fans || []).length)), h('span', 'yuridik fan')),
      ),
    h('section.karta.boshlash', h('h2.h2', 'Bugun boshlang'), h('p', "Bepul. Kartasiz. 1 daqiqada."), tugma('Bepul boshlash', { href: '/kirish', ikonka: 'strelka' })),
  ];
}

export { qator };
