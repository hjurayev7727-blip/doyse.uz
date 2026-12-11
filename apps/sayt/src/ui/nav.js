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
  { nom: 'Bosh', ikon: 'bosh', url: '/', mos: p => p === '/' || p === '/hammasi' },
  { nom: 'Sertifikat', ikon: 'sertifikat', url: '/sertifikat', mos: p => p.startsWith('/sertifikat') },
  { nom: 'Fanlar', ikon: 'fanlar', url: '/fanlar', mos: p => p.startsWith('/fanlar') },
  { nom: 'Dars', ikon: 'dars', url: '/dars', mos: p => p.startsWith('/dars') },
  { nom: 'Chat', ikon: 'chat', url: '/chat', mos: p => p.startsWith('/chat') },
];

/** Kompyuter chap paneli (v21-A, my.gov anatomiyasi): tepada avatar + shaxsiy guruh (to'q quti), ostida bo'limlar, pastda yordam.
 *  ruxsat — kimga ochiq (L21: yo'q bo'lsa kulrang + qulf). */
export const PANEL = [
  {
    guruh: 'Shaxsiy',
    quti: true,
    bandlar: [
      { nom: 'Profilim', ikon: 'profil', url: '/profil', kirish: true },
      { nom: 'Vazifalar', ikon: 'vazifa', url: '/vazifalar', kirish: true },
      { nom: 'Bildirishnomalar', ikon: 'qongiroq', url: '/bildirishnomalar', kirish: true },
      { nom: 'Sozlamalar', ikon: 'sozlama', url: '/sozlamalar' },
    ],
  },
  {
    guruh: "Bo'limlar",
    bandlar: [
      { nom: 'Bosh sahifa', ikon: 'bosh', url: '/' },
      { nom: 'Hammasi', ikon: 'hammasi', url: '/hammasi' },
      ...BOLIMLAR.filter(b => ['sertifikat', 'fanlar', 'dars'].includes(b.id)).map(b => ({ nom: b.nom, ikon: b.ikon, url: b.url })),
      { nom: 'Chat', ikon: 'chat', url: '/chat' },
      ...BOLIMLAR.filter(b => ['oyinlar', 'kurslar', 'studiya'].includes(b.id)).map(b => ({ nom: b.nom, ikon: b.ikon, url: b.url })),
    ],
  },
  {
    guruh: null,
    pastda: true,
    bandlar: [
      { nom: 'Ustoz kabineti', ikon: 'ustoz', url: '/ustoz', ruxsat: 'ustoz' },
      { nom: 'Yordam', ikon: 'yordam', url: '/yordam' },
    ],
  },
];

export const faolmi = (url, path) => (url === '/' ? path === '/' : path === url || path.startsWith(url + '/'));
