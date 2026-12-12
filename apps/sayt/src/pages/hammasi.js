// Hammasi (my.gov «Barcha xizmatlar / Sohalar»): Doyse'dagi har bir imkoniyat bitta sahifada, bo'limlar bo'yicha guruhlangan.
// Telefonda menyu tugmasi shu yerga olib keladi. Qidiruv — shu ro'yxat ichida darhol saralaydi.
import { h, mount } from '../core/dom.js';
import { bolimBosh, sekSarlavha, ommabopQator, bosh } from '../ui/komponent.js';

const G = [
  {
    nom: 'Sertifikat',
    L: [
      ['Bugungi vazifa — 10 savol', '/sertifikat/kunlik', 'sertifikat'],
      ['Sinov imtihoni', '/sertifikat/sinov', 'vazifa'],
      ['Xatolar ustida ishlash', '/sertifikat/aqlli', 'xato'],
      ['Yakshanba chempionati', '/sertifikat/chempionat', 'kubok'],
      ['Qonunlar bo‘yicha testlar', '/sertifikat/qonunlar', 'tarozi'],
      ['Natijalarim', '/sertifikat/natija', 'grafik'],
    ],
  },
  {
    nom: 'Fanlar',
    L: [
      ['29 ta yuridik fan', '/fanlar', 'fanlar'],
      ['Jinoyat huquqi', '/fanlar/jh', 'fanlar'],
      ['Konstitutsiyaviy huquq', '/fanlar/kh', 'fanlar'],
      ['Fuqarolik huquqi', '/fanlar/fh', 'fanlar'],
      ['Notes (konspekt)', '/notes', 'maqola'],
      ['Dosye', '/dosye', 'vazifa'],
    ],
  },
  {
    nom: 'Dars',
    L: [
      ['Bugungi dars', '/dars', 'dars'],
      ['Notes', '/dars/notes', 'maqola'],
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
      ['Aqlli mashq', '/oyinlar/aqlli', 'ai'],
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
      ['Doyse coin va Shop', '/coin', 'tanga'],
      ['Chat', '/chat', 'chat'],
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

export default function hammasi() {
  let soz = '';
  const joy = h('div');
  const chiz = () => {
    const q = soz.toLowerCase();
    const R = G.map(g => [g, g.L.filter(([n]) => !q || n.toLowerCase().includes(q) || g.nom.toLowerCase().includes(q))]).filter(([, L]) => L.length);
    mount(
      joy,
      ...(R.length
        ? R.map(([g, L], i) =>
            h('section', sekSarlavha(g.nom, { id: 'h' + i }), h('div.omq-tor', ...L.map(([nom, url, ikonka]) => h('div', ommabopQator({ nom, url, ikonka }))))),
          )
        : [bosh({ ikonka: 'qidiruv', nom: 'Hech narsa topilmadi', matn: "Boshqa so'z bilan qidirib ko'ring." })]),
    );
  };
  chiz();
  return {
    title: 'Hammasi',
    desc: "Doyse'ning barcha imkoniyatlari: sertifikat, fanlar, dars, chat, o'yinlar, kurslar va Studiya.",
    node: h(
      'div.sahifa',
      bolimBosh({ nom: 'Hammasi', izoh: 'Doyse’ning barcha imkoniyatlari bir joyda', qidiruv: 'Nima kerak? Yozing', izla: v => ((soz = v), chiz()), vidjet: { nom: 'Imkoniyatlar', qiymat: G.reduce((a, g) => a + g.L.length, 0) + ' ta' } }),
      joy,
    ),
  };
}
