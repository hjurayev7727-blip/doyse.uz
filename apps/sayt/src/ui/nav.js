// Navigatsiya — sayt, telefon va mini app uchun bitta manba (H13, K1, K4, K20).
// Xizmatlar katalogi yo'q (K1): 6 bo'lim to'g'ridan menyuda, qolgani qidiruvda.

/** 6 ta bo'lim (soha). rang — faqat rasm/belgi uchun (P4), tugmalar sariq. */
export const BOLIMLAR = [
  {
    id: 'sertifikat',
    nom: 'Sertifikat',
    toliq: 'Huquq milliy sertifikati',
    ikon: 'sertifikat',
    url: '/sertifikat',
    tavsif: 'Milliy sertifikat imtihoniga kunlik reja, testlar va sinov imtihoni.',
    rang: '#C99400',
  },
  {
    id: 'fanlar',
    nom: 'Fanlar',
    toliq: 'Yuridik fanlar',
    ikon: 'fanlar',
    url: '/fanlar',
    tavsif: "29 ta fan, 1–4 kurs: mavzular, mashqlar, konspekt va dosye.",
    rang: '#1F4FB8',
  },
  {
    id: 'dars',
    nom: 'Dars',
    toliq: 'Darslar va guruhlar',
    ikon: 'dars',
    url: '/dars',
    tavsif: 'Bugungi dars, ustoz topshiriqlari, seminar va guruh.',
    rang: '#0E7C66',
  },
  {
    id: 'kurslar',
    nom: 'Kurslar',
    toliq: 'Kasbiy kurslar',
    ikon: 'kurslar',
    url: '/kurslar',
    tavsif: "Yuristlar uchun kasbiy rivojlanish kurslari.",
    rang: '#2E7D32',
  },
  {
    id: 'oyinlar',
    nom: "O'yinlar",
    toliq: "O'yinlar va mashqlar",
    ikon: 'oyinlar',
    url: '/oyinlar',
    tavsif: "30 dan ortiq o'yin: yakka, do'st bilan va sinf bilan jonli.",
    rang: '#6A3FB5',
  },
  {
    id: 'studiya',
    nom: 'Studiya',
    toliq: 'Studiya — yaratish',
    ikon: 'studiya',
    url: '/studiya',
    tavsif: "O'z o'yiningiz, testingiz yoki darsingizni yarating.",
    rang: '#C62828',
  },
];

/** Telefon va mini app pastki tablari (C1, 11.12): Bosh · Sertifikat · Fanlar · Dars · Chat. Profil — yuqoridagi avatar orqali. */
export const TABLAR = [
  // P26 (12.12): O'yinlar, Kurslar, Studiya (va qidiruv, kod) ochiqligida «Bosh» tab yonadi
  { nom: 'Bosh', ikon: 'bosh', url: '/', mos: p => p === '/' || /^\/(hammasi|qidiruv|oyinlar|oyin|kurslar|studiya|kod|duel|musobaqa|yana)(\/|$)/.test(p) },
  { nom: 'Sertifikat', ikon: 'sertifikat', url: '/sertifikat', mos: p => p.startsWith('/sertifikat') },
  { nom: 'Fanlar', ikon: 'fanlar', url: '/fanlar', mos: p => p.startsWith('/fanlar') },
  { nom: 'Dars', ikon: 'dars', url: '/dars', mos: p => p.startsWith('/dars') },
  { nom: 'Chat', ikon: 'chat', url: '/chat', mos: p => p.startsWith('/chat') },
];

/** Kompyuter chap menyusi (12.12, G3–G7): ochiq holatda nomlari bilan, tepada burger + logo; tartib telefon tablari bilan bir xil,
 *  keyin bitta «Shaxsiy kabinet», pastda «Barcha xizmatlar» va ustoz kabineti. ruxsat — kimga ochiq (L21: kulrang + qulf). */
export const PANEL = [
  {
    guruh: "Bo'limlar",
    bandlar: [
      { nom: 'Bosh sahifa', ikon: 'bosh', url: '/' },
      ...BOLIMLAR.filter(b => ['sertifikat', 'fanlar', 'dars'].includes(b.id)).map(b => ({ nom: b.nom, ikon: b.ikon, url: b.url })),
      { nom: 'Chat', ikon: 'chat', url: '/chat', nishon: 'chat' },
      ...BOLIMLAR.filter(b => ['oyinlar', 'kurslar', 'studiya'].includes(b.id)).map(b => ({ nom: b.nom, ikon: b.ikon, url: b.url })),
    ],
  },
  {
    guruh: 'Shaxsiy',
    chiziq: true,
    bandlar: [
      { nom: 'Shaxsiy kabinet', ikon: 'profil', url: '/kabinet', kirish: true },
      { nom: 'Doyse coin', ikon: 'tanga', url: '/coin', kirish: true },
    ],
  },
  {
    guruh: null,
    pastda: true,
    bandlar: [
      { nom: 'Ustoz kabineti', ikon: 'ustoz', url: '/ustoz', ruxsat: 'ustoz' },
    ],
  },
];

/** Shaxsiy kabinet ichki menyusi (G8): bitta joyda profil, natijalar, vazifalar, to'lov, coin, xabarlar, sozlamalar. */
export const KABINET = [
  { id: '', nom: 'Umumiy', ikon: 'profil' },
  { id: 'natijalar', nom: 'Natijalar', ikon: 'kubok' },
  { id: 'vazifalar', nom: 'Vazifalar', ikon: 'vazifa' },
  { id: 'tolovlar', nom: "To'lovlar va tarif", ikon: 'hamyon' },
  { id: 'bildirishnomalar', nom: 'Bildirishnomalar', ikon: 'qongiroq' },
  { id: 'sozlamalar', nom: 'Sozlamalar', ikon: 'sozlama' },
];
export const kabUrl = k => k.url || '/kabinet' + (k.id ? '/' + k.id : '');

export const faolmi = (url, path) =>
  url === '/'
    ? path === '/'
    : url === '/kabinet'
      ? path.startsWith('/kabinet') || path.startsWith('/profil')
      : path === url || path.startsWith(url + '/');
