// Statik katalog: o'yin mexanikalari, mashq turlari, ommabop xizmatlar. Manba: eski oyin3core.js (T3), fishkalar-inventari.md.
// Raqamlar (o'ynalgan, reyting) shu yerda emas — serverdan keladi; serverda yo'q bo'lsa ko'rsatilmaydi (soxta raqam yo'q).

/** 23 ta Studiya o'yin mexanikasi (K7: dvigatellar o'zgarmaydi). tur: yakka | sinf | ikkalasi */
export const MEXANIKA = [
  ['quiz', 'Viktorina', "Teleshou studiyasi: tez javob — ko'proq ball", 'ikkalasi'],
  ['juft', 'Juftlash', "Tushunchani ta'rifi bilan juftlang", 'ikkalasi'],
  ['xot', 'Xotira', 'Kartalarni ochib, juftini toping', 'yakka'],
  ['tas', 'Tasnif', "Kartani to'g'ri guruhga joylang", 'ikkalasi'],
  ['ana', 'Anagramma', "Aralash harflardan atama yig'ing", 'yakka'],
  ['mill', 'Millioner', "Narvon bo'ylab yuqoriga, 50/50 yordam", 'yakka'],
  ['mole', 'Ur-ur', "Teshikdan chiqqan to'g'ri javobni uring", 'yakka'],
  ['bal', 'Sharlar', "Yukni to'g'ri vagonga tashlang", 'yakka'],
  ['plane', 'Samolyot', "Yo'lakni almashtirib, to'g'ri bulutga uring", 'yakka'],
  ['maze', 'Labirint', "Quvg'inchidan qochib, to'g'ri katakka yeting", 'yakka'],
  ['hang', "So'z top", 'Harflarni taxmin qiling, 6 ta jon', 'yakka'],
  ['ord', 'Tartibla', "Voqealarni to'g'ri tartibga keltiring", 'ikkalasi'],
  ['norma', "Normani to'ldir", "So'zni bo'sh joyga qo'ying", 'yakka'],
  ['gold', 'Oltin qidiruv', "Javob → sandiq: oltin, ×2 yoki o'g'irlash", 'sinf'],
  ['race', 'Poyga', "Har to'g'ri javob — mashinangiz oldinga", 'sinf'],
  ['byuro', 'Yuridik byuro', "Mijozga to'g'ri javob bering, sabri tugamasin", 'yakka'],
  ['tower', "Qal'a himoyasi", "Javob = coin, qo'riqchi qo'yib hujumni to'xtating", 'sinf'],
  ['fish', 'Baliq ovi', "Javob = qarmoq; eng og'ir baliqni tuting", 'sinf'],
  ['court', 'Sud zali', 'Ayblov va Himoya — tarozi kimga og‘adi', 'sinf'],
  ['surv', 'Omon qolish', 'Uchta jon — xato javob bittasini oladi', 'yakka'],
  ['yol', "Ish yo'li", "Har javob — yo'l bo'lagi: arizadan hukmgacha", 'yakka'],
  ['dalil', 'Yashirin dalil', 'Plitkalarni oching, holatni erta toping', 'yakka'],
  ['kodeks', 'Kodekslar minorasi', 'Javob — kitob: minorani qulatmang', 'yakka'],
].map(([id, nom, tavsif, tur]) => ({ id, nom, tavsif, tur, rasm: `/rasm/oyin/${id === 'quiz' ? 'quiz' : id}.webp` }));

/** P70 (12.12): o'yin qaysi ma'lumotni talab qiladi (mexanika.js TALAB bilan bir xil): q savol, p juftlik, t tasnif, w so'z, o tartib. */
export const MEX_TALAB = { quiz: 'q', juft: 'p', xot: 'p', tas: 't', ana: 'w', mill: 'q', mole: 'q', bal: 'q', plane: 'q', maze: 'q', hang: 'w', ord: 'o', norma: 'q', gold: 'q', race: 'q', byuro: 'q', tower: 'q', fish: 'q', court: 'q', surv: 'q', yol: 'q', dalil: 'q', kodeks: 'q' };

/** Mashq maydoni (fanlar bo'yicha mashq turlari). */
export const MASHQLAR = [
  { id: 'blits', nom: 'Blits', tavsif: "60 soniyada iloji boricha ko'p to'g'ri javob", tur: 'yakka', ikonka: 'olov' },
  { id: 'aqlli', rasm: '/rasm/mashq/aqlli.webp', nom: 'Xatolar ustida ishlash', tavsif: 'Xatolaringiz va zaif mavzularingiz ustida ishlash', tur: 'yakka', ikonka: 'ai' },
  { id: 'duel', rasm: '/rasm/muqova/b-duel.webp', nom: 'Duel', tavsif: "Do'stingiz yoki tasodifiy raqib bilan bellashuv", tur: 'dost', ikonka: 'odamlar' },
  { id: 'imtihon', rasm: '/rasm/mashq/imtihon.webp', nom: 'Sinov imtihoni', tavsif: 'Butun fan bo‘yicha imtihon varianti, vaqt bilan', tur: 'yakka', ikonka: 'vazifa' },
  { id: 'kun', rasm: '/rasm/mashq/kun.webp', nom: 'Kunlik test', tavsif: 'Har kuni yangi 10 ta savol', tur: 'yakka', ikonka: 'kalendar' },
  { id: 'kazus', rasm: '/rasm/mashq/kazus.webp', nom: 'Kazuslar', tavsif: 'Real holatlar bo‘yicha yechim yozish', tur: 'yakka', ikonka: 'tarozi' },
  { id: 'kartochka', rasm: '/rasm/mashq/kartochka.webp', nom: 'Kartochkalar', tavsif: 'Atama va tushunchalarni yodlash', tur: 'yakka', ikonka: 'fanlar' },
  { id: 'chempionat', nom: 'Yakshanba chempionati', tavsif: 'Har yakshanba: sertifikat yoki fan bo‘yicha bir xil savollar, reyting, g‘oliblarga coin', tur: 'yakka', ikonka: 'kubok' },
  { id: 'diagnostika', rasm: '/rasm/mashq/diagnostika.webp', nom: 'Diagnostika', tavsif: 'Darajangizni 10 daqiqada aniqlang', tur: 'yakka', ikonka: 'grafik' },
];

/** Bosh sahifadagi «Ommabop xizmatlar» (G3). Raqamlar serverdan qo'shiladi. */
export const OMMABOP = [
  { nom: 'Kunlik test', url: '/sertifikat/kunlik', ikonka: 'kalendar', rang: '#C99400', vaqt: '10 daqiqa' },
  { nom: 'Sertifikat sinov imtihoni', url: '/sertifikat/sinov', ikonka: 'sertifikat', rang: '#C99400', vaqt: '3 soat' },
  { nom: "Jonli o'yinga kirish", url: '/kod', ikonka: 'qr', rang: '#6A3FB5', vaqt: '1 daqiqa' },
  { nom: 'Xatolar ustida ishlash', url: '/oyinlar/aqlli', ikonka: 'ai', rang: '#1F4FB8', vaqt: '15 daqiqa' },
  { nom: 'Duel', url: '/oyinlar/duel', ikonka: 'odamlar', rang: '#6A3FB5', vaqt: '5 daqiqa' },
  { nom: 'AI ustozga savol', url: '/yordam', ikonka: 'ai', rang: '#0E7C66', vaqt: '1 daqiqa' },
  { nom: "O'yin yaratish", url: '/studiya', ikonka: 'studiya', rang: '#C62828', vaqt: '5 daqiqa' },
  { nom: 'Bugungi dars', url: '/dars', ikonka: 'dars', rang: '#0E7C66' },
];

/** Kurs (kurs bo'yicha) nomlari. */
export const KURS_NOMI = { 1: '1-kurs', 2: '2-kurs', 3: '3-kurs', 4: '4-kurs' };
