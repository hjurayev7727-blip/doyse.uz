// 17.12.2026 (Sultan: «bosh sahifa musor matn va rasmlar uyumi — kreativ, vau, tartib, did, sotuv va marketing»):
// telefon va mini app uchun yangi Bosh sahifa. Bitta mantiq: 1) bugun nima qilaman → 2) yo'limni tanlayman → 3) o'ynab o'rganaman
// → 4) ishonch (ustoz, do'stlar, raqamlar) → 5) Premium. Kompyuter ko'rinishi (bosh.js) o'zgarmaydi.
import { h, son, ism, sana } from '../core/dom.js';
import { apiGet } from '../core/api.js';
import { S } from '../core/sessiya.js';
import { songgilar } from '../core/malumot.js';
import { ikon } from '../ui/ikon.js';
import { progress } from '../ui/komponent.js';
import { tariflar } from '../data/tariflar.js';
import { bayrammi, yangiYilgacha } from '../core/bayram.js';
import './bosh-tel.css';

const R = id => `/rasm/oyin/${id}.webp`;
const OYIN = [
  ['Sud zali', 'court'],
  ['Poyga', 'race'],
  ['Millioner', 'mill'],
  ['Yashirin dalil', 'dalil'],
  ['Oltin qidiruv', 'gold'],
  ['Baliq ovi', 'fish'],
  ['Qal’a himoyasi', 'tower'],
  ['Labirint', 'maze'],
  ['Sharlar', 'bal'],
  ['Ur-ur', 'mole'],
];
const YOLLAR = [
  { nom: 'Milliy sertifikat', izoh: 'Kunlik reja va sinov imtihoni', url: '/sertifikat', rasm: '/rasm/muqova/b-aplus.webp' },
  { nom: 'Yuridik fakultet', izoh: '29 fan, 1–4 kurs', url: '/fanlar', rasm: '/rasm/muqova/b-fanlar.webp' },
];

/** Yangi telefon Bosh sahifasi. kirgan=false — mehmon uchun sotuv sahifasi. */
export function boshTel({ kirgan, st, ish, kun, shop, ichki }) {
  return h(
    'div.sahifa.ut',
    kirgan ? salom(kun) : mehmonHero(st, kun),
    // 17.12 (Sultan karta): bento — turli o'lchamli, och pastel bloklar
    kirgan ? bento(ish, kun) : null,
    ichki?.takror,
    yollar(),
    oyinlar(),
    bayrammi() ? marafon(kirgan) : null,
    kirgan && shop?.season && !shop.season.staff ? poyga(shop.season) : null,
    !kirgan ? qandayIshlaydi() : null,
    ichki?.dostlar,
    ichki?.kanal,
    !kirgan ? raqamlar(st) : null,
    !S.premium && !S.vip ? premium(st, kirgan) : null,
  );
}

/* ---------- 1. salom: bir qator, o'ngda seriya va qidiruv ---------- */
function salom(kun) {
  const soat = new Date().getHours();
  const vaqt = soat < 5 ? 'Xayrli tun' : soat < 12 ? 'Xayrli tong' : soat < 18 ? 'Xayrli kun' : 'Xayrli kech';
  return h(
    'header.ut-salom',
    h('div', h('small', vaqt), h('h1', ism(S.ism) || "Do'stim")),
    h(
      'div.ut-salom__ong',
      h('a.ut-ibtn', { href: '/qidiruv', 'aria-label': 'Qidiruv' }, ikon('qidiruv', { o: 20 })),
    ),
  );
}

/* ---------- 2. asosiy karta (33A): oxirgi tugallanmagan ish; bo'lmasa ustoz vazifasi yoki kunlik test ---------- */
function asosiyKarta(ish) {
  const v = ish?.vazifa;
  const dt = S.uy?.dt || {};
  const n = dt.n || 10;
  const qildi = Math.min(dt.answered || 0, n);
  const davom = songgilar().find(y => y.url && !['/sertifikat', '/dars', '/fanlar', '/studiya'].includes(y.url));
  let k;
  if (v) k = { belgi: 'Ustoz vazifasi', nom: v.nom, iz: [v.guruh, v.n && v.n + ' savol', v.muddat && sana(v.muddat) + ' gacha'].filter(Boolean).join(' · '), url: v.url, tug: 'Davom etish' };
  else if (qildi > 0 && qildi < n) k = { belgi: 'Davom ettirish', nom: `Kunlik test — ${n} savol`, iz: `${qildi} / ${n} bajarildi`, url: '/sertifikat/kunlik', tug: 'Davom etish', p: [qildi, n] };
  else if (davom && qildi >= n) k = { belgi: 'Davom ettirish', nom: davom.nom, iz: 'Oxirgi ochganingiz', url: davom.url, tug: 'Davom etish' };
  else if (qildi >= n) k = { belgi: 'Bugun bajarildi', nom: 'Xatolar ustida ishlang', iz: 'Kunlik test tugadi — zo‘r!', url: '/sertifikat/aqlli', tug: 'Boshlash' };
  else k = { belgi: 'Bugungi vazifa', nom: `Kunlik test — ${n} savol`, iz: davom ? 'Oxirgi: ' + davom.nom : '5 daqiqa · coin va seriya', url: '/sertifikat/kunlik', tug: 'Boshlash', p: [qildi, n] };
  return h(
    'a.ut-asosiy',
    { href: k.url },
    h(
      'div.ut-asosiy__m',
      h('span.ut-belgi', k.belgi),
      h('h2', k.nom),
      h('p', k.iz),
      k.p ? progress(k.p[0], k.p[1], { nom: k.nom }) : null,
      h('span.ut-asosiy__tug', k.tug, ikon('strelka', { o: 18 })),
    ),
  );
}

/* ---------- 2–3. bento panjara: vazifa (keng), seriya + imtihon (yarim), 3 ta ko'rsatkich ---------- */
function bento(ish, kun) {
  const P = [
    ['To‘g‘ri javob', S.aniq == null ? '—' : S.aniq + '%', '/kabinet/natijalar', 'tasdiq', 'yashil'],
    ['Reyting', S.orin ? S.orin + '-o‘rin' : '—', '/kabinet/natijalar', 'kubok', 'binafsha'],
    ['Coin', son(S.tanga || 0), '/coin', 'tanga', 'sariq'],
  ];
  return h(
    'section.ut-bento',
    { 'aria-label': 'Bugun' },
    asosiyKarta(ish),
    h('a.ut-b.ut-b--olov', { href: '/kabinet/natijalar' }, h('span.ut-b__ik', { class: S.seriya > 0 ? 'ut-b__ik--yonik' : '' }, '🔥'), h('strong', son(S.seriya || 0)), h('small', 'kunlik seriya')),
    kun != null && h('a.ut-b.ut-b--kun', { href: '/sertifikat' }, h('span.ut-b__ik', ikon('kalendar', { o: 18 })), h('strong', son(kun)), h('small', 'kun imtihongacha')),
    ...P.map(([nom, q, url, ik, r]) => h('a.ut-b.ut-b--kichik', { href: url, class: 'ut-b--' + r }, h('span.ut-b__ik', ikon(ik, { o: 16 })), h('strong', q), h('small', nom))),
  );
}

/* ---------- 3. ko'rsatkichlar: 3 ta ixcham plitka ---------- */
function korsatkich() {
  const P = [
    ['To‘g‘ri javob', S.aniq == null ? '—' : S.aniq + '%', '/kabinet/natijalar', 'tasdiq', 'yashil'],
    ['Reyting', S.orin ? S.orin + '-o‘rin' : '—', '/kabinet/natijalar', 'kubok', 'binafsha'],
    ['Coin', son(S.tanga || 0), '/coin', 'tanga', 'sariq'],
  ];
  return h('nav.ut-kor', { 'aria-label': 'Mening natijalarim' }, ...P.map(([nom, q, url, ik, r]) => h('a.ut-kor__k', { href: url, class: 'ut-r--' + r }, h('span.ut-kor__ik', ikon(ik, { o: 18 })), h('strong', q), h('small', nom))));
}

/* ---------- 4. ikki yo'l (35A): yonma-yon kvadrat ---------- */
function yollar() {
  return h(
    'section.ut-sek',
    { 'aria-labelledby': 'ut-yol' },
    h('h2.ut-sek__nom#ut-yol', 'Yo‘lingizni tanlang'),
    h('div.ut-yollar', ...YOLLAR.map(y => h('a.ut-yol', { href: y.url }, h('img', { src: y.rasm, alt: '', width: 320, height: 180, loading: 'eager' }), h('span.ut-yol__m', h('strong', y.nom), h('small', y.izoh))))),
  );
}

/* ---------- 5. o'yinlar (36A): yon tomonga suriladigan rasmlar ---------- */
function oyinlar() {
  return h(
    'section.ut-sek',
    { 'aria-labelledby': 'ut-oyin' },
    h('div.ut-sek__bosh', h('h2.ut-sek__nom#ut-oyin', 'O‘ynab o‘rganing'), h('a.ut-sek__bar', { href: '/oyinlar' }, 'Barchasi', ikon('ong', { o: 16 }))),
    karusel3d(
      h(
        'ul.ut-oyinlar.ut-oyinlar--3d',
        ...OYIN.map(([nom, id]) => h('li', h('a.ut-oyin', { href: '/oyinlar/' + id }, h('span.ut-oyin__rasm', h('img', { src: R(id), alt: '', width: 300, height: 200, loading: 'lazy' })), h('span', nom)))),
        h('li', h('a.ut-oyin.ut-oyin--hammasi', { href: '/oyinlar' }, h('span.ut-oyin__plus', ikon('strelka', { o: 22 })), h('span', 'Barcha o‘yinlar'))),
      ),
    ),
  );
}

/** 17.12 (Sultan karta): 3D karusel — markazdagi o'yin katta, yonidagilar qiyshayib kichrayadi, rasm ichida parallaks */
function karusel3d(ul) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return ul;
  let kut = false;
  const yangila = () => {
    kut = false;
    const r = ul.getBoundingClientRect();
    const m = r.left + r.width / 2;
    for (const li of ul.children) {
      const b = li.getBoundingClientRect();
      const d = Math.max(-1.4, Math.min(1.4, (b.left + b.width / 2 - m) / (r.width / 2)));
      li.style.setProperty('--d', d.toFixed(3));
      li.style.setProperty('--ad', Math.abs(d).toFixed(3));
    }
  };
  const so = () => {
    if (!kut) {
      kut = true;
      requestAnimationFrame(yangila);
    }
  };
  ul.addEventListener('scroll', so, { passive: true });
  addEventListener('resize', so, { passive: true });
  requestAnimationFrame(() => requestAnimationFrame(yangila));
  return ul;
}

/* ---------- 6. bayram marafoni: och, qizil-oltin, sanoq ---------- */
function marafon(kirgan) {
  const ms = yangiYilgacha();
  const kunq = ms ? Math.ceil(ms / 864e5) : 0;
  return h(
    'a.ut-marafon',
    { href: kirgan ? '/bayram' : '/kirish' },
    h('span.ut-marafon__kun', h('b', son(kunq)), h('small', 'kun')),
    h('span.ut-marafon__m', h('strong', kunq ? 'Yangi yil marafoni' : 'Yangi yil muborak!'), h('small', 'Har kuni 10 savol — coin va bayram nishoni')),
    ikon('ong', { o: 20 }),
  );
}

function poyga(s) {
  return h(
    'a.ut-poyga',
    { href: '/coin/sovgalar' },
    h('span.ut-poyga__ik', ikon('kubok', { o: 20 })),
    h('span.ut-poyga__m', h('strong', s.name), h('small', s.place ? `Siz ${s.place}-o‘rinda · ${son(s.mine)} coin` : 'Coin toping va sovg‘a yutib oling')),
    h('span.ut-poyga__ok', 'Sovg‘alar'),
  );
}

/* ---------- mehmon: sotuv hero, qanday ishlaydi, raqamlar ---------- */
function mehmonHero(st, kun) {
  const fanSoni = (st.fans || []).length || 29;
  return h(
    'section.ut-mehmon',
    h('span.ut-belgi', 'Huquq ta’lim platformasi'),
    h('h1', 'Huquqni ', h('em', 'o‘ynab'), ' o‘rganing'),
    h('p', `Milliy sertifikat, ${fanSoni} ta fan, jonli o‘yinlar va AI ustoz — bitta ilovada.`),
    h('div.ut-mehmon__tug', h('a.btn.btn--sariq', { href: '/kirish' }, 'Bepul boshlash'), kun != null && h('span.ut-kun', ikon('kalendar', { o: 14 }), 'Imtihongacha ', h('b', son(kun) + ' kun'))),
  );
}
function qandayIshlaydi() {
  const Q = [
    ['tasdiq', 'Har kuni 10 savol', '5 daqiqada, izoh va moddasi bilan'],
    ['oyinlar', 'O‘ynab mustahkamlang', '20+ o‘yin, do‘stlar bilan duel'],
    ['kubok', 'Sinov imtihoni', 'Haqiqiy format, natija va zaif joylar'],
  ];
  return h('section.ut-sek', h('h2.ut-sek__nom', 'Qanday ishlaydi'), h('ol.ut-qadam', ...Q.map(([ik, nom, iz]) => h('li', h('span.ut-qadam__ik', ikon(ik, { o: 20 })), h('span', h('strong', nom), h('small', iz))))));
}
function raqamlar(st) {
  const ichi = h('dl.ut-raqam');
  const blok = h('section.ut-sek', h('h2.ut-sek__nom', 'Doyse raqamlarda'), ichi);
  apiGet('raqamlar', {}, { ttl: 3600_000 })
    .then(r => {
      if (!r?.ok) return blok.remove();
      const L = [
        [r.savol, 'savol'],
        [r.fan, 'huquq fani'],
        [r.oyin, 'tayyor o‘yin'],
        [st.n?.talaba, 'talaba'],
      ].filter(x => x[0] > 0);
      if (!L.length) return blok.remove();
      ichi.replaceChildren(...L.map(([n, nom]) => h('div', h('dd', son(n)), h('dt', nom))));
    })
    .catch(() => blok.remove());
  return blok;
}

/* ---------- Premium: bitta chiroyli taklif ---------- */
function premium(st, kirgan) {
  if (!st.p?.m) return null;
  const t = tariflar(st.p).find(x => x.narx) || null;
  if (!t) return null;
  return h(
    'a.ut-premium',
    { href: kirgan ? '/tariflar' : '/kirish' },
    h('span.ut-belgi.ut-belgi--oq', ikon('yulduz', { o: 14 }), t.nom),
    h('h2', 'Imtihonga to‘liq tayyorlaning'),
    h('ul', ...t.L.slice(0, 3).map(x => h('li', ikon('tasdiq', { o: 16 }), x))),
    h('span.ut-premium__narx', h('b', son(t.narx) + ' so‘m'), h('small', ' / oyiga')),
    h('span.ut-premium__tug', kirgan ? 'Premiumga o‘tish' : 'Bepul boshlash', ikon('strelka', { o: 18 })),
  );
}
