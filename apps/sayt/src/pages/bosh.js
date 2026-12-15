// Bosh sahifa (v21-A, 11.12.2026 — Sultan tasdiqlagan my.gov anatomiyasi, Doyse sariq):
//  kompyuter: rasm fonida hero (salom · qidiruv · «Imtihongacha N kun») + rasmli kartalar qatori → Ommabop → reyting banneri → Bo'limlar 3×2;
//  telefon: rasm fonida salom + kichik rasmli kartalar → Vidjetlar → pill qidiruv → Ommabop → banner → Bo'limlar.
// Raqamlar faqat bazadan (statistika); yo'q bo'lsa blok ko'rsatilmaydi — soxta raqam yo'q.
import { h, mount, son, ism, sana } from '../core/dom.js';
import { api, apiGet } from '../core/api.js';
import { vazifaUrl } from './dosye.js';
import { S, kirganmi } from '../core/sessiya.js';
import { statistika, imtihongacha, sertUy } from '../core/malumot.js';
import { ikon } from '../ui/ikon.js';
import { BOLIMLAR } from '../ui/nav.js';
import { rasmKartalar, sekSarlavha, ommabopQator } from '../ui/komponent.js';
import { muqova } from './fanlar.js';
import { kitobMuqovalar } from '../ui/kitoblar.js';
import { duelChaqir } from '../ui/odamtanla.js';
import { bayrammi, yangiYilgacha } from '../core/bayram.js';
import { aiQuti } from '../ui/aiquti.js';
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
  const korildi = new Set(kirgan ? (YOLLAR[maqsadOl()] || YOL_SERT).map(x => x.url) : []);
  const yangi = x => !korildi.has(x.url) && korildi.add(x.url);
  const kartalarT = kartalar.filter(yangi);
  kartalar.splice(0, kartalar.length, ...kartalarT);
  const ommabop = OMMABOP.filter(yangi);
  const salom = kirgan ? ism(S.ism) || "Do'stim" : 'Yuristlar uchun';

  // V15 + V11 (15.12, Sultan): kirgan foydalanuvchi tepasida — bitta «Keyingi qadam» kartasi (bugungi 1 vazifa, davom etish, seriya).
  // V17: mehmonga — bitta gap, bitta tugma, bitta jonli savol (video pastda, faqat bosilganda).
  // S1–S3 (15.12, Sultan — Claude Studio reellari): markazda serif salom va bitta katta «Bir gap yozing» maydoni.
  // Kirgan: ostida «Keyingi qadam» (V11/V15). Mehmon: ostida 1 jonli savol (V17); yuborsa — avval kirish.
  const studio = h(
    'section.uy-studio',
    { 'aria-labelledby': 'uy-nom' },
    kirgan ? h('h1#uy-nom.uy-studio__nom', 'Salom, ' + salom + '. ', h('span', 'Bugun nima quramiz?')) : h('h1#uy-nom.uy-studio__nom', 'Huquqni ', h('span', 'bir gap bilan'), ' o‘rganing'),
    !kirgan && h('p.uy-studio__iz', `Milliy sertifikat, ${fanSoni} ta fan va o‘yinlar. Mavzuni yozing — test va o‘yin o‘zi tayyor bo‘ladi.`),
    aiQuti(),
  );
  const hero = kirgan
    ? h('section.uy-top', { 'aria-label': 'Davom etish' }, keyingiQadam(ish, kun))
    : h('section.uy-hero.uy-hero--oq.uy-hero--tinch.uy-hero--savol', { 'aria-label': 'Bitta savol bilan sinab ko‘ring' }, jonliSavol());
  const tezkor = kirgan ? h('section.uy-tezkor', { 'aria-label': 'Tezkor kirish' }, h('div.uy-hero__kartalar', rasmKartalar(kartalar.slice(0, 6), { nom: 'Tezkor kirish' })), h('div.uy-hero__kichik', rasmKartalar(kartalar.slice(0, 8), { kichik: true, nom: 'Tezkor kirish' }))) : null;

  return {
    title: '',
    desc: "Huquq milliy sertifikatiga tayyorlov, 29 ta yuridik fan, kurslar, darslar va o'yinlar — Doyse.",
    // U14/U15 (13.12): kompyuterda ikki ustun (asosiy + yon), telefonda bitta tartib: yo'l, bo'limlar, davom, kitoblar, kanal, do'stlar
    node: h(
      'div.sahifa.uy',
      studio,
      hero,
      tezkor,
      bayrammi() ? bayramBanner(kirgan) : null, // Y16 (15.12)
      h(
        'div.uy-asos',
        // Q28 (12.12): telefonda qidiruv shu yerda
        h(
          'form.uy-qid.uy-qid--tel',
          { role: 'search', action: '/qidiruv', onsubmit: e => (e.preventDefault(), (location.href = '/qidiruv?q=' + encodeURIComponent(e.target.q.value.trim()))) },
          ikon('qidiruv', { o: 20 }),
          h('input', { name: 'q', type: 'search', placeholder: 'Fan, qonun, o‘yin qidiring', 'aria-label': 'Qidiruv', enterkeyhint: 'search' }),
        ),
        // U1 (13.12): telefonda tabda yo'q bo'limlar (O'yinlar, Kurslar, Studiya) — 3 ta katta karta; mehmonga hammasi
        h('section.uy-bolim', { 'aria-labelledby': 'uy-bol' }, sekSarlavha("Bo'limlar", { id: 'uy-bol' }), h('div.bk-tor', { class: kirgan ? 'bk-tor--3' : '' }, ...BOLIMLAR.filter(b => !kirgan || UCHTA.includes(b.id)).map(bolimKarta))),
        kirgan && faollikLenta(),
        ommabop.length ? h('section.uy-omm', { 'aria-labelledby': 'uy-omm' }, sekSarlavha('Ommabop', { barchasi: '/qidiruv', id: 'uy-omm' }), h('div.omq-tor', { role: 'list', 'aria-labelledby': 'uy-omm' }, ...ommabop.map(x => h('div', { role: 'listitem' }, ommabopQator(x))))) : null,
        !kirgan && h('section.uy-demo-bolim', { 'aria-labelledby': 'uy-dem' }, sekSarlavha('Doyse qanday ishlaydi', { id: 'uy-dem' }), demo(kun)),
        !kirgan && reytingBanner(st),
      ),
      h(
        'aside.uy-yon',
        { 'aria-label': 'Qo‘shimcha' },
        kirgan && h('div.uy-kom-progress', progressKarta()),
        kitobMuqovalar(), // Q26
        kanalBlok(), // Q34 + Q35 (13.12: qisqa lenta)
        poygaBanner(shop?.season),
      ),
    ),
  };
}

/** Y16/Y17 (15.12): Yangi yil banneri — 1-yanvargacha sanoq + marafon. Yanvarda (sanoq 0) — tabrik. */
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
    h('div', h('h2', keldi ? 'Yangi yil muborak!' : 'Yangi yil yaqin!'), h('p', keldi ? 'Doyse jamoasi sizga omad va bilim tilaydi' : 'Har kuni 10 ta savol yeching — coin va bayram nishonini oling')),
    sanoq,
    h('a.btn', { href: kirgan ? '/bayram' : '/kirish' }, ikon('kubok', { o: 18 }), 'Yangi yil marafoni'),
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
/** U1: kirgan foydalanuvchiga Bo'limlar — faqat pastki tablarda yo'qlari. */
const UCHTA = ['oyinlar', 'kurslar', 'studiya'];

/** U17 (13.12): mehmonga oq karta — bazadagi haqiqiy foydalanuvchilar soni. */
function reytingBanner(st) {
  const n = st.n?.talaba;
  if (!n) return null;
  return h(
    'a.uy-rk.karta',
    { href: '/kirish' },
    h('span.uy-rk__matn', h('strong', 'Doyse bilan tayyorlanayotganlar'), h('span', 'Siz ham qo‘shiling — kunlik reja bepul')),
    h('span.uy-rk__son', son(n), h('em', 'kishi')),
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
    ...(gt.list || []).filter(t => t.best == null && !t.mine).map(t => ({ nom: t.title, url: vazifaUrl(t.gid), n: t.n, muddat: t.until, guruh: t.cls })),
    ...(ap.tasks || []).filter(t => !t.done).map(t => ({ nom: t.title, url: '/dars', n: t.question_count, muddat: t.due_at && Date.parse(t.due_at), guruh: 'A+ guruh' })),
  ].sort((a, b) => (a.muddat || 9e15) - (b.muddat || 9e15));
  return { vazifa: L[0] || null, qolgan: Math.max(0, L.length - 1) };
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
const YOL_SERT = [
  { id: 'kun', nom: 'Kunlik test', url: '/sertifikat/kunlik', ikonka: 'tasdiq', izoh: '10 ta yangi savol' },
  { id: 'darslik', nom: 'Darslik darsi', url: '/sertifikat', ikonka: 'maqola', izoh: 'bitta dars va mini-test' },
  { id: 'qonun', nom: 'Qonun testi', url: '/sertifikat/qonunlar', ikonka: 'tarozi', izoh: 'bitta qonun bo‘yicha' },
  { id: 'xato', nom: 'Xatolar ustida', url: '/sertifikat/aqlli', ikonka: 'xato', izoh: 'zaif joylarni mustahkamlang' },
  { id: 'sinov', nom: 'Sinov imtihoni', url: '/sertifikat/sinov', ikonka: 'vazifa', izoh: 'tayyorligingizni tekshiring' },
];
/** V11 + V15 (15.12, Sultan): «Keyingi qadam» — sayt o'zi bitta keyingi ishni taklif qiladi.
 *  Tartib: ustoz bergan vazifa (muddati yaqin) → bugungi o'quv yo'lining keyingi bekati → Xatolar ustida.
 *  Bitta sariq tugma; yonida seriya, bugungi savollar va imtihongacha kun. */
// V16 (15.12, Sultan): bitta savollik onboarding — «Nimaga tayyorlanyapsiz?». Javob yo'lni tanlaydi; «o'zgartirish» bilan qayta so'raladi.
const MAQSAD = [
  { id: 'sertifikat', nom: 'Milliy sertifikat', iz: 'Kunlik test, qonunlar, sinov imtihoni' },
  { id: 'fan', nom: 'Universitet fanlari', iz: 'Mavzu mashqlari, kartochkalar, duel' },
  { id: 'kasb', nom: 'Kasbiy rivojlanish', iz: 'Kurslar, kazuslar, AI ustoz' },
  { id: 'ustoz', nom: 'Men ustozman', iz: 'Dars va o‘yin yaratish, guruh' },
];
const YOLLAR = {
  fan: [
    { id: 'fan', nom: 'Fanlarim', url: '/fanlar', izoh: 'fan tanlang va mavzu mashqini boshlang' },
    { id: 'kartochka', nom: 'Kartochkalar', url: '/kartochka', izoh: 'atamalarni takrorlang' },
    { id: 'duel', nom: 'Duel', url: '/duel', izoh: 'do‘stingiz bilan bellashing' },
  ],
  kasb: [
    { id: 'kurs', nom: 'Kurslar', url: '/kurslar', izoh: 'bitta dars ko‘ring' },
    { id: 'kazus', nom: 'Kazus yechish', url: '/kazus', izoh: 'amaliy vaziyat' },
    { id: 'ai', nom: 'AI ustozga savol', url: '/chat/ai', izoh: 'huquqiy savolingizga javob' },
  ],
  ustoz: [
    { id: 'studiya', nom: 'Studiya', url: '/studiya', izoh: 'dars yoki o‘yin yarating' },
    { id: 'darslar', nom: 'Darslarim', url: '/studiya/darslar', izoh: 'tayyor darslaringiz' },
    { id: 'guruh', nom: 'Ustoz kabineti', url: '/ustoz', izoh: 'guruh va vazifalar' },
  ],
};
const maqsadOl = () => {
  try { return localStorage.getItem('dy_yonalish'); } catch { return null; }
};
function maqsadSorov(ish, kun) {
  const karta = h(
    'div.karta.kq.kq--sorov',
    h(
      'div.kq__asos',
      h('small.kq__teg', '1 ta savol'),
      h('h2.kq__nom', 'Nimaga tayyorlanyapsiz?'),
      h('p.kq__iz', 'Javobingizga qarab har kuni bitta keyingi qadamni taklif qilamiz.'),
      h('div.kq__tanlov', ...MAQSAD.map(m => h('button.kq__m', { type: 'button', onclick: () => {
        try { localStorage.setItem('dy_yonalish', m.id); } catch {}
        karta.replaceWith(keyingiQadam(ish, kun));
      } }, h('b', m.nom), h('span', m.iz)))),
    ),
  );
  return karta;
}

function keyingiQadam(ish, kun) {
  const maqsad = maqsadOl();
  if (!maqsad) return maqsadSorov(ish, kun);
  const YOL = YOLLAR[maqsad] || YOL_SERT;
  const kunK = 'dy_yol_' + new Date().toISOString().slice(0, 10);
  let bel = {};
  try {
    bel = JSON.parse(localStorage.getItem(kunK) || '{}');
  } catch {}
  const dt = S.uy?.dt || {};
  const n = dt.n || 10,
    qildi = Math.min(dt.answered || 0, n);
  if (qildi >= n) bel.kun = 1;
  const belgila = id => {
    bel[id] = 1;
    try { localStorage.setItem(kunK, JSON.stringify(bel)); } catch {}
  };
  const v = ish?.vazifa;
  const ki = YOL.findIndex(x => !bel[x.id]);
  const k = v
    ? { nom: v.nom, iz: [v.guruh, v.n && v.n + ' savol', v.muddat && sana(v.muddat) + ' gacha'].filter(Boolean).join(' · '), url: v.url, tug: 'Davom etish', teg: 'Ustoz vazifasi' }
    : ki >= 0
      ? { nom: YOL[ki].nom, iz: YOL[ki].id === 'kun' ? `${qildi} / ${n} savol bajarildi` : YOL[ki].izoh, url: YOL[ki].url, tug: YOL[ki].id === 'kun' && qildi > 0 ? 'Davom etish' : 'Boshlash', teg: `Bugungi yo‘l · ${ki + 1} / ${YOL.length}`, id: YOL[ki].id }
      : { nom: 'Bugungi yo‘l tugadi', iz: 'Zo‘r! Xohlasangiz, xatolar ustida yana ishlang.', url: '/sertifikat/aqlli', tug: 'Xatolar ustida ishlash', teg: 'Bugun bajarildi' };
  const nuqtalar = h('ol.kq__yol', { 'aria-label': 'Bugungi yo‘l' }, ...YOL.map((x, i) => h('li', { class: bel[x.id] ? 'otdi' : i === ki ? 'joriy' : '', title: x.nom }, h('a', { href: x.url, 'aria-label': x.nom, onclick: () => belgila(x.id) }))));
  const st = (ik, qiymat, nom, url) => h('a.kq__st', { href: url }, ik && ikon(ik, { o: 16 }), h('b', qiymat), h('span', nom));
  return h(
    'div.karta.kq',
    h(
      'div.kq__asos',
      h('small.kq__teg', k.teg, ' · ', h('button.kq__ozgar', { type: 'button', onclick: e => {
        try { localStorage.removeItem('dy_yonalish'); } catch {}
        e.currentTarget.closest('.kq').replaceWith(maqsadSorov(ish, kun));
      } }, (MAQSAD.find(m => m.id === maqsad) || MAQSAD[0]).nom + ' ▾')),
      h('h2.kq__nom', k.nom),
      k.iz && h('p.kq__iz', k.iz),
      h('div.kq__amal', h('a.btn.btn--sariq', { href: k.url, onclick: () => k.id && belgila(k.id) }, k.tug, ikon('ong', { o: 18 })), ish?.qolgan > 0 && h('a.kq__yana', { href: '/kabinet/vazifalar' }, `Yana ${ish.qolgan} ta vazifa`)),
      nuqtalar,
    ),
    h(
      'div.kq__stlar',
      st('olov', son(S.seriya || 0), 'kun seriya', '/kabinet'),
      st('tasdiq', qildi + '/' + n, 'bugungi savol', '/sertifikat/kunlik'),
      kun != null && maqsad === 'sertifikat' && st('soat', son(kun), 'kun imtihongacha', '/sertifikat'),
    ),
  );
}

/** V17 (15.12): mehmonga bitta jonli savol — haqiqiy mavzu testidan; javob bersa izoh va «davom etish uchun kiring». */
const JONLI = ['jh-m01-quiz', 'jh-m02-quiz', 'jh-m03-quiz', 'dhn-d01-quiz', 'xoh-x01-quiz'];
function jonliSavol() {
  const joy = h('div.karta.js-savol', { 'aria-live': 'polite' }, h('small.js-savol__teg', 'Jonli savol'), h('span.skelet', { 'aria-hidden': 'true' }), h('span.skelet.skelet--qisqa', { 'aria-hidden': 'true' }));
  const id = JONLI[Math.floor(Math.random() * JONLI.length)];
  apiGet('oyin', { id }, { ttl: 3600_000 })
    .then(r => {
      const L = (r?.items || []).filter(x => x.q && Array.isArray(x.o) && x.o.length >= 2 && x.c != null && String(x.q).length < 140);
      if (!L.length) return joy.remove();
      const q = L[Math.floor(Math.random() * L.length)];
      const izoh = h('div.js-savol__izoh');
      const tug = q.o.map((o, j) =>
        h('button.js-savol__v', { type: 'button', onclick: () => {
          tug.forEach((b, i) => { b.disabled = true; b.classList.toggle('ok', i === q.c); b.classList.toggle('xato', i === j && j !== q.c); });
          mount(izoh, h('p', h('b', j === q.c ? 'To‘g‘ri! ' : 'Javob: ' + q.o[q.c] + '. '), q.e || ''), h('a.js-savol__dav', { href: '/kirish' }, 'Yana 10 ta savol — bepul ', ikon('ong', { o: 16 })));
        } }, h('span', 'ABCD'[j]), o),
      );
      mount(joy, h('small.js-savol__teg', 'Jonli savol · ' + (r.title || 'Huquq')), h('p.js-savol__q', q.q), h('div.js-savol__vlar', ...tug), izoh);
    })
    .catch(() => joy.remove());
  return joy;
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
function kanalBlok() {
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

/** Q10 + V10 (15.12): mehmonga qisqa video demo — faqat bosilganda o'ynaydi (avto emas). */
function demo(kun) {
  const v = h('video.uy-demo__v', { muted: true, loop: true, playsinline: true, preload: 'none', poster: '/video/demo.jpg', 'aria-label': 'Doyse qanday ishlaydi — 15 soniyalik video' });
  v.muted = true;
  const tug = h('button.uy-demo__play', { type: 'button', 'aria-label': 'Videoni ko‘rish' }, h('span', '▶'), '15 soniyada Doyse');
  tug.onclick = () => {
    v.src = '/video/demo.mp4';
    v.controls = true;
    v.play().catch(() => {});
    tug.remove();
  };
  return h(
    'div.uy-demo',
    h('div.uy-demo__oyna', h('span.uy-demo__nuqtalar', h('i'), h('i'), h('i')), h('div.uy-demo__ekran', v, tug)),
    kun != null ? h('a.uy-demo__kun', { href: '/sertifikat' }, h('span', 'Imtihongacha'), h('strong', son(kun) + ' kun')) : null,
  );
}
