// 12.12 (Sultan, Z10): «Hammasi» katalogi endi Qidiruv ichida — bo'sh qidiruvda guruhlar bo'yicha plitkalar, yozilganda shu bandlar ham qidiriladi.
export const KATALOG = [
  {
    nom: 'Sertifikat',
    L: [
      ['Bugungi vazifa — 10 savol', '/sertifikat/kunlik', 'sertifikat'],
      ['Sinov imtihoni', '/sertifikat/sinov', 'vazifa'],
      ['Xatolar ustida ishlash', '/sertifikat/aqlli', 'xato'],
      ['Qonunlar bo‘yicha testlar', '/sertifikat/qonunlar', 'tarozi'],
      ['Natijalarim', '/kabinet/natijalar?t=sertifikat', 'grafik'],
    ],
  },
  {
    nom: 'Fanlar',
    L: [
      ['29 ta yuridik fan', '/fanlar', 'fanlar'],
      ['Jinoyat huquqi', '/fanlar/jh', 'fanlar'],
      ['Konstitutsiyaviy huquq', '/fanlar/kh', 'fanlar'],
      ['Fuqarolik huquqi', '/fanlar/fh', 'fanlar'],
      ['Dosye', '/dosye', 'vazifa'],
    ],
  },
  {
    nom: 'Dars',
    L: [
      ['Bugungi dars', '/dars', 'dars'],
      ['Reyting', '/dars/reyting', 'kubok'],
      ['Guruh, davomat va to‘lov', '/dars/guruh', 'odamlar'],
      ['Seminar yoki o‘yinga kod bilan kirish', '/kod', 'qr'],
    ],
  },
  {
    nom: 'Chat',
    L: [
      ['Umumiy chat', '/chat/umumiy', 'chat'],
      ['Guruh va jamoa chatlari', '/chat', 'odamlar'],
      ['Do‘stlar', '/chat?k=dostlar', 'odamlar'],
    ],
  },
  {
    nom: "O'yinlar",
    L: [
      ['Sinf bilan jonli o‘yinlar', '/oyinlar#o-sinf', 'oyinlar'],
      ['Yakka o‘yinlar', '/oyinlar#o-yakka', 'oyinlar'],
      ['Blits', '/oyinlar/blits', 'olov'],
      ['Duel', '/oyinlar/duel', 'odamlar'],
      ['Xatolar ustida ishlash', '/oyinlar/aqlli', 'ai'],
      ['Kazuslar', '/oyinlar/kazus', 'tarozi'],
      ['Kartochkalar', '/oyinlar/kartochka', 'fanlar'],
      ['Diagnostika', '/oyinlar/diagnostika', 'grafik'],
    ],
  },
  {
    nom: 'Kurslar',
    L: [
      ['Barcha kurslar', '/kurslar', 'kurslar'],
      ['Yurist uchun sun’iy intellekt', '/kurslar/ai-yurist', 'kurslar'],
      ['Shartnoma', '/kurslar/shartnoma', 'kurslar'],
    ],
  },
  {
    nom: 'Studiya',
    L: [
      ['Dars generatori (10 format)', '/studiya#st-gen', 'uchqun'],
      ['Jonli o‘yin yaratish', '/studiya?tur=jonli', 'oyinlar'],
      ['Jonli ma’ruza', '/studiya?format=maruza#st-gen', 'kurslar'],
      ['Tayyor qoliplar', '/studiya#st-qol', 'dars'],
      ['Mening ishlarim', '/studiya?tab=mening', 'studiya'],
      ['Kutubxona', '/studiya?tab=kutubxona', 'fanlar'],
    ],
  },
  {
    nom: 'Shaxsiy',
    L: [
      ['Shaxsiy kabinet', '/kabinet', 'profil'],
      ['Hamyon: coin, do‘kon, bozor, auksion', '/coin', 'tanga'],
      ['Vazifalar', '/kabinet/vazifalar', 'vazifa'],
      ['Bildirishnomalar', '/kabinet/bildirishnomalar', 'qongiroq'],
      ['To‘lovlar va tarif', '/kabinet/tolovlar', 'hamyon'],
      ['Tariflar', '/tariflar', 'tanga'],
      ['Sozlamalar', '/kabinet/sozlamalar', 'sozlama'],
      ['Ustoz kabineti', '/ustoz', 'ustoz'],
      ['Huquqiy maqolalar', '/maqolalar', 'maqola'],
      ['Yordam va AI ustoz', '/yordam', 'yordam'],
    ],
  },
];

