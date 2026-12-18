// Bosh sahifa (v21-A, 11.12.2026 — Sultan tasdiqlagan my.gov anatomiyasi, Doyse sariq):
//  kompyuter: rasm fonida hero (salom · qidiruv · «Imtihongacha N kun») + rasmli kartalar qatori → Ommabop → reyting banneri → Bo'limlar 3×2;
//  telefon: rasm fonida salom + kichik rasmli kartalar → Vidjetlar → pill qidiruv → Ommabop → banner → Bo'limlar.
// Raqamlar faqat bazadan (statistika); yo'q bo'lsa blok ko'rsatilmaydi — soxta raqam yo'q.
import { h, mount, son, ism, sana } from '../core/dom.js';
import { api, apiGet } from '../core/api.js';
import { vazifaUrl } from './dosye.js';
import { S, kirganmi } from '../core/sessiya.js';
import { statistika, imtihongacha, sertUy, songgilar } from '../core/malumot.js';
import { ikon } from '../ui/ikon.js';
import { BOLIMLAR } from '../ui/nav.js';
import { rasmKartalar, sekSarlavha, ommabopQator, progress } from '../ui/komponent.js';
import { fanKarta, muqova } from './fanlar.js';
import { IMTIHON, bkKarta, imtihonKartalar } from '../ui/imtihon-karta.js';
import { tariflar } from '../data/tariflar.js';
import { kitobMuqovalar } from '../ui/kitoblar.js';
import { duelChaqir } from '../ui/odamtanla.js';
import { bayrammi, yangiYilgacha } from '../core/bayram.js';
import './bosh.css';
import { boshTel } from './bosh-tel.js';
import { chempionLenta } from '../ui/chempion.js';
import { lentaAylana } from '../ui/lenta.js';

// P3 → P5 (16.12): «Bugun takrorlash» kartasi. glob — modul hali yo'q bo'lsa ham build yiqilmaydi, fayl qo'shilsa o'zi ulanadi.
const TAKROR = Object.values(import.meta.glob('../core/takrorlash.js'))[0];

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
        // P3 (16.12): Sertifikat va Fanlar tepadagi ikki eshikda — bu qatorda takrorlanmaydi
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
  const korildi = new Set([...IMTIHON, ...(kirgan ? YOL : [])].map(x => x.url));
  const yangi = x => !korildi.has(x.url) && korildi.add(x.url);
  const kartalarT = kartalar.filter(yangi);
  kartalar.splice(0, kartalar.length, ...kartalarT);
  // 15.12: kompyuterda tepadagi qatorda bor o'yinlar «O'yinlar»da qaytmaydi; telefonda u qator yo'q — mashhur 6 tasi
  const tepada = new Set(kartalar.map(x => x.url));
  const oyinlar = [
    h('div.uy-oyin__tel', rasmKartalar(OYIN.slice(0, 6), { nom: 'O‘yinlar' })),
    h('div.uy-oyin__kom', rasmKartalar(OYIN.filter(x => !tepada.has(x.url)).slice(0, 6), { nom: 'O‘yinlar' })),
  ];
  const ommabop = OMMABOP.filter(yangi);
  // o'z fanlari, qolgani — ochiq fanlardan to'ldiriladi (4 tagacha)
  const tortta = [...new Set([...fanlarim, ...['jh', 'kh', 'fh', 'dhn'].map(id => F.get(id)), ...F.values()])].filter(f => f && f.st !== 'soon').slice(0, 4);
  const salom = kirgan ? ism(S.ism) || "Do'stim" : 'Yuristlar uchun';

  const hero = h(
    kirgan ? 'section.uy-hero.uy-hero--oq' : 'section.uy-hero.uy-hero--oq.uy-hero--demo',
    { 'aria-labelledby': 'uy-nom' },
    h(
      'div.uy-hero__ust',
      h(
        'div.uy-hero__salom',
        h('small', kirgan ? 'Xush kelibsiz' : 'Doyse — huquq ta’lim platformasi'),
        h('h1#uy-nom', kirgan ? salom : 'Huquqni tartib bilan o‘rganing'),
        h('p.uy-hero__iz', kirgan ? 'Bugungi o‘quv yo‘lingiz tayyor' : `Milliy sertifikat, ${fanSoni} ta fan, kurslar va o‘yinlar — bitta hisobda`),
        // U10 (13.12): mehmonga bitta blok, bitta tugma
        !kirgan && h('div.uy-tez.uy-hero__tug', h('a.btn.btn--sariq', { href: '/kirish' }, 'Bepul boshlash'), qidir()),
      ),
      kirgan &&
        h('div.uy-tez', S.seriya > 0 && h('a.uy-seriya', { href: '/kabinet/natijalar', 'aria-label': 'Seriya: ' + S.seriya + ' kun' }, '🔥 ' + son(S.seriya) + ' kun'), qidir()),
      kirgan ? (kun != null ? h('a.uy-hero__vid', { href: '/sertifikat' }, h('span', 'Imtihongacha'), h('strong', son(kun) + ' kun')) : null) : demo(kun),
    ),
    eshiklar(),
    h('div.uy-hero__kartalar', rasmKartalar(kartalar, { nom: 'Tezkor kirish' })),
    h('div.uy-hero__kichik', rasmKartalar(kartalar.slice(0, 8), { kichik: true, nom: 'Tezkor kirish' })),
  );

  // 17.12 (Sultan): telefon va mini app — yangi tartibli Bosh sahifa (bosh-tel.js).
  // 18.12 (Sultan): «butun tizim yagona dizaynda bo'lishi kerak» — kompyuterda ham shu sahifa; eski kompyuter ko'rinishi ishlatilmaydi.
  if (true)
    return {
      title: '',
      desc: "Huquq milliy sertifikatiga tayyorlov, 29 ta yuridik fan, kurslar, darslar va o'yinlar — Doyse.",
      node: boshTel({ kirgan, st, ish, kun, shop, ichki: { takror: kirgan ? takrorJoy() : null, dostlar: kirgan ? faollikLenta() : null } }),
    };

  return {
    title: '',
    desc: "Huquq milliy sertifikatiga tayyorlov, 29 ta yuridik fan, kurslar, darslar va o'yinlar — Doyse.",
    // U14/U15 (13.12): kompyuterda ikki ustun (asosiy + yon), telefonda bitta tartib: yo'l, bo'limlar, davom, kitoblar, kanal, do'stlar
    node: h(
      'div.sahifa.uy',
      hero,
      chempionLenta(), // 18.12 (Sultan 5-punkt): «Doyse chempioni» / JONLI chempionat
      kirgan && takrorJoy(),
      // 15.12 (Sultan): tartib — imtihon testlari → davom ettirish → fanlar → o'yinlar
      h('section.uy-imt', { 'aria-labelledby': 'uy-imt' }, sekSarlavha('Imtihon formatidagi testlar', { id: 'uy-imt' }), imtihonKartalar()),
      kirgan && davomKarta(),
      tortta.length > 0 && h('section.uy-fan', { 'aria-labelledby': 'uy-fan' }, sekSarlavha('Fanlar', { id: 'uy-fan', barchasi: '/fanlar' }), h('div.fan-tor', ...tortta.map(fanKarta))),
      h('section.uy-oyin', { 'aria-labelledby': 'uy-oyin' }, sekSarlavha('O‘yinlar', { id: 'uy-oyin', barchasi: '/oyinlar' }), ...oyinlar),
      !kirgan && raqamBlok(st),
      bayrammi() ? bayramBanner(kirgan) : null, // Y16 (15.12)
      !kirgan && narxBlok(st),
      h(
        'div.uy-asos',
        kirgan && oquvYoli(),
        kirgan && h('div.uy-tel-progress', progressKarta()),
        // U1 (13.12): telefonda tabda yo'q bo'limlar (O'yinlar, Kurslar, Studiya) — 3 ta katta karta; mehmonga hammasi
        h('section.uy-bolim', { 'aria-labelledby': 'uy-bol' }, sekSarlavha("Bo'limlar", { id: 'uy-bol' }), h('div.bk-tor', { class: kirgan ? 'bk-tor--2' : '' }, ...BOLIMLAR.filter(b => !kirgan || UCHTA.includes(b.id)).map(bolimKarta))),
        kirgan && bugunKarta(ish, kun),
        kirgan && faollikLenta(),
        ommabop.length ? h('section.uy-omm', { 'aria-labelledby': 'uy-omm' }, sekSarlavha('Ommabop', { barchasi: '/qidiruv', id: 'uy-omm' }), h('div.omq-tor', { role: 'list', 'aria-labelledby': 'uy-omm' }, ...ommabop.map(x => h('div', { role: 'listitem' }, ommabopQator(x))))) : null,
      ),
      h(
        'aside.uy-yon',
        { 'aria-label': 'Qo‘shimcha' },
        kirgan && h('div.uy-kom-progress', progressKarta()),
        kitobMuqovalar(), // Q26
        lentaAylana({ ichkiUrl: kirgan ? '/chat?k=lenta' : 'https://t.me/huquq_juraev' }), // 18.12 (Sultan): aylanuvchi Lenta, telefon bilan bir xil
        poygaBanner(shop?.season),
      ),
      // kirgan odamga avval kunlik ishi: raqam va narx sahifa oxirida; obunachiga narx ko'rsatilmaydi
      kirgan && raqamBlok(st),
      kirgan && !S.premium && !S.vip && narxBlok(st),
    ),
  };
}

/** Y16/Y17 (15.12): Yangi yil banneri — 1-yanvargacha sanoq. Yanvarda (sanoq 0) — tabrik. 18.12 (Sultan): marafon musobaqasi tugadi — tugma olindi, bayram kayfiyati qoladi. */
function bayramBanner(kirgan) {
  const qism = (q, n) => h('span', h('strong', q), h('small', n));
  const sanoq = h('div.bayram-sanoq', { 'aria-live': 'off' });
  const yangila = () => {
    const ms = yangiYilgacha();
    if (!ms) return mount(sanoq, null);
    const s = Math.floor(ms / 1000);
    mount(sanoq, qism(String(Math.floor(s / 86400)), 'kun'), qism(String(Math.floor(s / 3600) % 24).padStart(2, '0'), 'soat'), qism(String(Math.floor(s / 60) % 60).padStart(2, '0'), 'daqiqa'), qism(String(s % 60).padStart(2, '0'), 'soniya'));
  };
  yangila();
  setInterval(() => sanoq.isConnected && yangila(), 1000); // sahifa eslab qolinadi (ESDA) — qaytganda ham yuradi
  const keldi = !yangiYilgacha();
  return h(
    'section.bayram-banner',
    { 'aria-label': 'Yangi yil' },
    h('div', h('h2', keldi ? 'Yangi yil muborak!' : 'Yangi yil yaqin!'), h('p', keldi ? 'Doyse jamoasi sizga omad va bilim tilaydi' : 'Yangi yilni yangi bilimlar bilan kutib oling')),
    sanoq,
    h('img.bayram-banner__archa', { src: ARCHA, alt: '' }),
  );
}
const ARCHA =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 120'%3E%3Cpath d='M50 4 20 50h14L12 82h18L6 112h88L70 82h18L66 50h14z' fill='%23fff'/%3E%3C/svg%3E";

/** Ommabop amallar (my.gov «Ommabop xizmatlar»): eng ko'p ishlatiladigan 6 ta. Foydalanish soni — server bersa ko'rsatiladi. */
const OMMABOP = [
  // P40 (12.12): belgilar bo'lim rangida; U16 (13.12): vaqt o'rniga bir qator izoh; U5: Kod — headerda va Darsda
  { nom: 'Kunlik test — 10 savol', url: '/sertifikat/kunlik', ikonka: 'sertifikat', izoh: 'Har kuni yangi savollar', rang: '#C99400' },
  { nom: 'Xatolar ustida ishlash', url: '/sertifikat/aqlli', ikonka: 'xato', izoh: 'Xato qilgan savollaringiz qayta', rang: '#C99400' },
  { nom: 'Sinov imtihoni', url: '/sertifikat/sinov', ikonka: 'vazifa', izoh: 'Haqiqiy imtihon kabi', rang: '#C99400' },
  { nom: 'AI ustozga savol', url: '/chat/ai', ikonka: 'uchqun', izoh: 'Huquqiy savolga tez javob', rang: '#D53F8C' },
  { nom: 'Do‘stni duelga chaqirish', url: '/duel', ikonka: 'kubok', izoh: 'Bir xil savollar, kim tezroq', rang: '#2F6FDB' },
  { nom: 'Dars yaratish (Studiya)', url: '/studiya', ikonka: 'studiya', izoh: 'O‘yin va dars bir necha daqiqada', rang: '#C62828' },
];
const qidir = () => h('a.ibtn.uy-qidir', { href: '/qidiruv', 'aria-label': 'Qidiruv' }, ikon('qidiruv', { o: 22 }));

const OYIN = [
  ['Sud zali', 'court'],
  ['Poyga', 'race'],
  ['Millioner', 'mill'],
  ['Yashirin dalil', 'dalil'],
  ['Oltin qidiruv', 'gold'],
  ['Baliq ovi', 'fish'],
  ['Yuridik byuro', 'byuro'],
  ['Qal’a himoyasi', 'tower'],
  ['Labirint', 'maze'],
  ['Sharlar', 'bal'],
  ['Omon qolish', 'surv'],
].map(([nom, id]) => ({ nom, url: '/oyinlar/' + id, rasm: R(id) }));

/** 15.12: oxirgi ochilgan test yoki mavzu — shu qurilmadagi tarixdan; tarix bo'lmasa chiqmaydi. */
function davomKarta() {
  const x = songgilar().find(y => !['/sertifikat', '/dars'].includes(y.url));
  if (!x) return null;
  return h('a.karta.uy-davom', { href: x.url }, h('span.qator__ikon', ikon(x.ikonka || 'maqola', { o: 24 })), h('span.uy-davom__m', h('small', 'Davom ettirish'), h('strong', x.nom)), ikon('strelka', { o: 22 }));
}

/** U1: kirgan foydalanuvchiga Bo'limlar — faqat pastki tablarda yo'qlari. */
const UCHTA = ['kurslar', 'studiya'];

/** P3 (16.12): ikki auditoriya — ikki katta eshik, ostida ustozlar havolasi. Rol so'ralmaydi, hammaga ko'rinadi. */
const ESHIK = [
  { nom: 'Milliy sertifikatga tayyorlanaman', izoh: 'Kunlik reja, testlar va sinov imtihoni', url: '/sertifikat', rasm: '/rasm/muqova/b-aplus.webp' },
  { nom: 'Yuridik fakultet talabasiman', izoh: 'Mavzular, kazuslar va mashqlar', url: '/fanlar', rasm: '/rasm/muqova/b-fanlar.webp' },
];
const eshiklar = () =>
  h(
    'nav.uy-eshiklar',
    { 'aria-label': 'Nimadan boshlaysiz' },
    ...ESHIK.map(x => h('a.uy-eshik', { href: x.url }, h('img', { src: x.rasm, alt: '', loading: 'eager', width: 320, height: 180 }), h('span.uy-eshik__m', h('strong', x.nom), h('span', x.izoh)), ikon('ong', { o: 20 }))),
    h('a.uy-ustoz', { href: '/studiya' }, 'Ustozman', ikon('strelka', { o: 16 }), 'Studio'),
  );

/** P5 joyi: karta kelmaguncha yashirin — oraliq ham qoldirmaydi. */
function takrorJoy() {
  const joy = h('div.uy-takror', { hidden: true });
  TAKROR?.()
    .then(m => m.takrorlashUla(joy))
    .catch(() => {});
  return joy;
}

/** P3 (16.12): sonlar bazadan. So'rov faqat blokka yaqinlashganda ketadi; javob bo'lmasa blok olib tashlanadi. */
function raqamBlok(st) {
  const ichi = h('dl.uy-raqam__q.karta.skelet', { 'aria-hidden': 'true' });
  const blok = h('section.uy-raqam', { 'aria-labelledby': 'uy-raq' }, sekSarlavha('Doyse raqamlarda', { id: 'uy-raq' }), ichi);
  const yukla = async () => {
    const r = await apiGet('raqamlar', {}, { ttl: 3600_000 });
    if (!r?.ok) return blok.remove();
    const L = [
      [r.savol, 'savol'],
      [r.fan, 'huquq fani'],
      [r.qonun, 'qonun'],
      [r.oyin, 'tayyor o‘yin'],
      [st.n?.talaba, 'kishi tayyorlanmoqda'],
    ].filter(x => x[0] > 0);
    ichi.classList.remove('skelet');
    ichi.removeAttribute('aria-hidden');
    mount(ichi, L.map(([n, nom]) => h('div', h('dt', nom), h('dd', son(n)))));
  };
  const kuz = new IntersectionObserver(E => E.some(e => e.isIntersecting) && (kuz.disconnect(), yukla()), { rootMargin: '400px' });
  kuz.observe(blok);
  return blok;
}

/** P3 (16.12): Bepul va Premium — narx va matn Tariflar sahifasi bilan bitta manbadan. */
function narxBlok(st) {
  if (!st.p?.m) return null;
  return h(
    'section.uy-narx',
    { 'aria-labelledby': 'uy-nar' },
    sekSarlavha('Tariflar', { id: 'uy-nar', barchasi: '/tariflar', matn: 'Batafsil' }),
    h(
      'div.uy-narx__q',
      ...tariflar(st.p)
        .slice(0, 2)
        .map(t => h('a.karta.uy-narx__k', { href: '/tariflar' }, h('span.uy-narx__m', h('strong', t.nom), h('span', t.L.join(' · '))), h('span.uy-narx__n', h('b', son(t.narx || 0) + ' so‘m'), h('small', t.narx ? 'oyiga' : 'doim bepul')))),
    ),
  );
}

/** H6: bo'lim kartasi — rasm + nom + bir qator; butun karta bosiladi. Bo'lim rangi faqat belgida (P4). */
const BK_RASM = { sertifikat: 'b-aplus', fanlar: 'b-fanlar', dars: 'b-seminar', kurslar: 'k-ai-yurist', oyinlar: 'b-duel', studiya: 'b-akademiya' };
const BK_IZOH = { sertifikat: 'Darsliklar, 40 qonun, sinov', fanlar: '29 ta huquq fani', dars: 'Guruh darslari va vazifalar', kurslar: 'Kasbiy rivojlanish', oyinlar: 'O‘ynab o‘rganish', studiya: 'Ustozlar uchun: yaratish va o‘tkazish' };
const bolimKarta = b => bkKarta({ ...b, rasm: `/rasm/muqova/${BK_RASM[b.id] || 'b-fanlar'}.webp`, izoh: BK_IZOH[b.id] || b.tavsif });

/** H8/H16: «Bugungi ishingiz» — eng yaqin bajarilmagan ustoz vazifasi, bo'lmasa kunlik test. */
async function bugungiIsh() {
  const [gt, ap] = await Promise.all([api('web.gt.my', { token: S.token }), api('web.aplus', { token: S.token, x: 'dars.extra' })]);
  const L = [
    ...(gt.list || []).filter(t => t.best == null && !t.mine).map(t => ({ nom: t.title, url: vazifaUrl(t.gid), n: t.n, muddat: t.until, guruh: t.cls })),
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
        h('div.bugun__tug', h('a.btn.btn--sariq', { href: v.url }, ikon('strelka', { o: 18 }), 'Davom etish'), ish.qolgan > 0 && h('a.btn.btn--oq', { href: '/kabinet/vazifalar' }, `Yana ${ish.qolgan} ta vazifa`)),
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
/** 13.12 (M7): 10 daqiqadan eski holat — o'tgan zamonda («O'yin o'ynayapti» -> «O'yin o'ynadi»). */
const YANGI_MS = 10 * 60e3;
const KORINISH_MS = 60 * 60e3;
const OTGAN = [
  [/Duelda o'ynayapti$/, "Duelda o'ynadi"],
  [/o'ynayapti$/, "o'ynadi"],
  [/o'qiyapti$/, "o'qidi"],
  [/ishlayapti$/, 'ishladi'],
  [/tayyorlanyapti$/, 'tayyorlandi'],
  [/tuzyapti$/, 'tuzdi'],
  [/^Darsda$/, 'Darsda edi'],
  [/^Chatda$/, 'Chatda edi'],
];
export const otganZamon = m => {
  const t = String(m || '').replace(/[ʼ‘’`]/g, "'");
  for (const [re, al] of OTGAN) if (re.test(t)) return t.replace(re, al);
  return m;
};
/** M6: har odam — bitta qator (eng oxirgi faolligi), ko'pi bilan 5 kishi. */
export const lentaTozala = (L, hozir = Date.now()) => {
  const kor = new Set();
  return [...L]
    .sort((a, b) => (b.ts || 0) - (a.ts || 0))
    // M7 (Sultan 13.12: «faqat hozirgi faollik») — 1 soatdan eskisi chiqmaydi
    .filter(x => x && hozir - (x.ts || 0) <= KORINISH_MS && !kor.has(x.id) && kor.add(x.id))
    .slice(0, 5)
    .map(x => (hozir - (x.ts || 0) > YANGI_MS && !x.akt ? { ...x, m: otganZamon(x.m), eski: 1 } : x));
};
function faollikLenta() {
  const joy = h('div.uy-lenta', { role: 'list', 'aria-labelledby': 'uy-len' }, ...[0, 1, 2].map(() => h('div.uy-lenta__q.skelet', { 'aria-hidden': 'true' })));
  api('ij.people', { stok: S.stok })
    .then(r => {
      const L = lentaTozala(r.ok ? r.lenta || [] : []);
      // U40 (13.12): bo'sh bo'lsa Bosh sahifada ko'rinmaydi (bo'sh holat — Chat > Do'stlar ichida)
      if (!L.length) return blok.remove();
      joy.replaceChildren(
        ...L.map(x =>
          h(
            'div.uy-lenta__q',
            { role: 'listitem' },
            h('span.chat-av', { class: x.onl ? 'chat-av--onl' : '' }, harf(x.n)),
            h('span.uy-lenta__m', h('span', h('b', x.n), ' ', x.m), h('small', vaqtOldin(x.ts) + (x.onl ? ' · onlayn' : ''))),
            // M7: «Qo'shilish» faqat hozir faol bo'lsa; aks holda shu odamni duelga chaqirish (Q11)
            x.akt || x.eski
              ? h('button.btn.btn--sariq.btn--kichik', { type: 'button', onclick: () => duelChaqir({ id: x.id, n: x.n }) }, 'Duel')
              : h('a.btn.btn--oq.btn--kichik', { href: '/chat/' + encodeURIComponent('f:' + x.id) }, 'Qo‘shilish'),
          ),
        ),
      );
    })
    .catch(() => blok.remove());
  const blok = h('section.uy-dost', sekSarlavha('Do‘stlar faolligi', { barchasi: '/chat?k=lenta', id: 'uy-len' }), joy);
  return blok;
}

/** Q15 (12.12): bugungi o'quv yo'li — 5 bekat; bajarilgani ✓, keyingisi sariq va «Boshlash» tugmali. */
const YOL = [
  { id: 'kun', nom: 'Kunlik test', url: '/sertifikat/kunlik', ikonka: 'tasdiq', izoh: '10 ta yangi savol' },
  { id: 'darslik', nom: 'Darslik darsi', url: '/sertifikat', ikonka: 'maqola', izoh: 'bitta dars va mini-test' },
  { id: 'qonun', nom: 'Qonun testi', url: '/sertifikat/qonunlar', ikonka: 'tarozi', izoh: 'bitta qonun bo‘yicha' },
  { id: 'xato', nom: 'Xatolar ustida', url: '/sertifikat/aqlli', ikonka: 'xato', izoh: 'zaif joylarni mustahkamlang' },
  { id: 'sinov', nom: 'Sinov imtihoni', url: '/sertifikat/sinov', ikonka: 'vazifa', izoh: 'tayyorligingizni tekshiring' },
];
function oquvYoli() {
  const kunK = 'dy_yol_' + new Date().toISOString().slice(0, 10);
  let bel = {};
  try {
    bel = JSON.parse(localStorage.getItem(kunK) || '{}');
  } catch {}
  const dt = S.uy?.dt || {};
  if (dt.n && (dt.answered || 0) >= dt.n) bel.kun = 1;
  const keyingi = YOL.findIndex(x => !bel[x.id]);
  const belgila = id => {
    bel[id] = 1;
    localStorage.setItem(kunK, JSON.stringify(bel));
  };
  const tayyor = YOL.filter(x => bel[x.id]).length;
  return h(
    'section.karta.uy-yol',
    { 'aria-labelledby': 'uy-yol' },
    h('div.uy-yol__bosh', h('h2.h3#uy-yol', keyingi >= 0 ? 'Keyingi qadam' : 'Bugungi yo‘l'), h('span.kichik', tayyor + ' / ' + YOL.length)),
    keyingi >= 0 ? h('p.uy-yol__keyingi', h('b', YOL[keyingi].nom), ' — ', YOL[keyingi].izoh || 'bugungi yo‘lingizdagi qadam') : null,
    h(
      'ol.uy-yol__ip.uy-yol__ip--nuqta',
      YOL.map((x, i) =>
        h(
          'li',
          { class: bel[x.id] ? 'otdi' : i === keyingi ? 'joriy' : '' },
          h('a', { href: x.url, title: x.nom, 'aria-label': x.nom, onclick: () => belgila(x.id) }, h('span.uy-yol__nuqta', bel[x.id] ? ikon('tasdiq', { o: 18 }) : ikon(x.ikonka, { o: 18 }))),
        ),
      ),
    ),
    keyingi >= 0 ? h('a.btn.btn--sariq.uy-yol__tug', { href: YOL[keyingi].url, onclick: () => belgila(YOL[keyingi].id) }, ikon('strelka', { o: 18 }), 'Boshlash: ' + YOL[keyingi].nom) : h('p.uy-yol__tamom', 'Bugungi yo‘l tugadi. Zo‘r!'),
  );
}

/** Q27 (12.12): bitta progress kartasi — 4 halqa. */
function halqa(nom, qiymat, ulush, url, rang) {
  const f = Math.max(0, Math.min(1, ulush || 0));
  return h('a.uy-halqa', { href: url, style: { '--f': Math.round(f * 100), '--r': rang } }, h('span.uy-halqa__d', h('strong', qiymat)), h('span.uy-halqa__nom', nom));
}
function progressKarta() {
  const dt = S.uy?.dt || {};
  const n = dt.n || 10;
  const qildi = Math.min(dt.answered || 0, n);
  return h(
    'section.karta.uy-progress',
    { 'aria-label': 'Mening progressim' },
    halqa('savol bugun', qildi + '/' + n, qildi / n, '/sertifikat/kunlik', '#0E7C66'),
    halqa('kun seriya', son(S.seriya || 0), (S.seriya || 0) / 7, '/kabinet', '#F97316'),
    halqa('to‘g‘ri javob', S.aniq == null ? '—' : S.aniq + '%', (S.aniq || 0) / 100, '/kabinet/natijalar', '#C99400'),
    S.orin ? halqa('haftalik reyting', S.orin + '-o‘rin', Math.max(0.1, 1 - Math.min(S.orin, 100) / 100), '/kabinet/natijalar', '#6B3FA0') : null,
  );
}

/** Q34 + Q35 (12.12): ustoz yuzi (kanal rasmi) va kanalning oxirgi 3 ta posti. */
export function kanalBlok() {
  const joy = h('div.uy-kanal__ichi.karta', ...[0, 1, 2].map(() => h('div.uy-kanal__post.skelet', { 'aria-hidden': 'true' })));
  const bosh = h('div.uy-kanal__ustoz');
  const blok = h('section.uy-kanal', { 'aria-labelledby': 'uy-kan' }, sekSarlavha('Ustoz kanalidan', { id: 'uy-kan', barchasi: 'https://t.me/huquq_juraev' }), bosh, joy);
  apiGet('kanal', {}, { ttl: 900_000 })
    .then(r => {
      const L = r?.list || [];
      if (!L.length) return blok.remove();
      // 13.12 (M5): kanal rasmi o'z serverimiz orqali; yuklanmasa bosh harflar
      const nom = r.nom || 'Sulton Juraev | Huquq';
      const harfAv = () => h('span.chat-av', harf(nom.replace(/[^\p{L}\s]/gu, ' ')));
      const foto = r.foto ? h('img.uy-kanal__foto', { src: r.foto, alt: '', width: 48, height: 48, loading: 'lazy', onerror: e => e.currentTarget.replaceWith(harfAv()) }) : harfAv();
      mount(bosh, foto, h('span', h('strong', nom), h('small', 'Ustoz · har kuni yangi dars va maslahat')), h('a.btn.btn--oq.btn--kichik', { href: 'https://t.me/' + r.kanal, target: '_blank', rel: 'noopener' }, ikon('telegram', { o: 16 }), 'Obuna'));
      // 13.12 (Sultan M1: «rasmsiz, faqat matn»; «olib tashla, qisqa lentacha bo'lsa yetadi»): har post — bitta qisqa qator
      joy.replaceChildren(
        ...L.map(p =>
          h(
            'div.uy-kanal__post',
            h('a.uy-kanal__matn', { href: p.url, target: '_blank', rel: 'noopener' }, String(p.matn || '').split('\n')[0]),
            p.duel ? h('a.btn.btn--sariq.btn--kichik', { href: '/duel/' + encodeURIComponent(p.duel) }, 'Duelga qo‘shilish') : h('small', p.ts ? sana(p.ts) : ''),
          ),
        ),
      );
    })
    .catch(() => blok.remove());
  return blok;
}

/** Q10 (15.12): mehmonga qisqa video demo — ovozsiz, takrorlanadi; sahifa yuklangandan keyin yuklanadi. */
function demo(kun) {
  const v = h('video.uy-demo__v', { muted: true, loop: true, playsinline: true, preload: 'none', poster: '/video/demo.jpg', 'aria-label': 'Doyse qanday ishlaydi — 15 soniyalik video' });
  v.muted = true;
  const yukla = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    v.src = '/video/demo.mp4';
    v.play().catch(() => {});
  };
  if (document.readyState === 'complete') setTimeout(yukla, 300);
  else addEventListener('load', () => setTimeout(yukla, 300), { once: true });
  return h(
    'div.uy-demo',
    h('div.uy-demo__oyna', h('span.uy-demo__nuqtalar', h('i'), h('i'), h('i')), v),
    kun != null ? h('a.uy-demo__kun', { href: '/sertifikat' }, h('span', 'Imtihongacha'), h('strong', son(kun) + ' kun')) : null,
  );
}
