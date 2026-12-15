// Dars yig'ish (11.12.2026): eski Studiya konstruktori (platforma-v6/studiya.js mk/TPL/toliqN/real) mantiqining yangi kodga ko'chirilgani.
// Mavzu bazasidan tayyor tasma: qolip → bosqichlar → haqiqiy ma'lumot (kazus matni, video) bilan to'ldiriladi, bo'sh bosqich tushib qoladi.
import { apiGet } from './api.js';

/** Bosqich turlari: [nom, birlik, min, maks] — server dars.mjs TUR bilan bir xil chegaralar. */
export const TURLAR = {
  zanjir: ["O'yin", 'savol', 1, 30],
  sorov: ["So'rov", 'savol', 1, 10],
  nazorat: ['Nazorat testi', 'savol', 10, 10],
  kazus: ['Kazus', 'daqiqa', 3, 40],
  metod: ['Metodika', 'daqiqa', 3, 60],
  video: ['Video', 'daqiqa', 1, 60],
  notes: ['Qoidalar', 'daqiqa', 3, 40],
  uy: ['Uyga vazifa', 'savol', 1, 30],
  sem: ['Klassik seminar', '', 1, 1],
  taqdim: ['Taqdimot', 'daqiqa', 3, 60],
  ochiq: ['Ochiq savol', 'daqiqa', 1, 20],
  ovoz: ['Ovoz berish', 'daqiqa', 1, 10],
  bulut: ["So'z buluti", 'daqiqa', 1, 10],
  belgi: ['Belgilash', 'daqiqa', 1, 15],
  jadval: ['Jadval', 'daqiqa', 1, 15],
  yoqlama: ["Yo'qlama", 'daqiqa', 1, 15],
  doska: ["Doska o'yini", 'savol', 1, 30],
};
/** Doska o'yinlari (doska-oyinlar.js DOSKA_OYIN) — dars bosqichi sifatida. */
export const DOSKA_NOM = [
  ['omad', 'Omad g‘ildiragi'],
  ['gildirak', 'Savol g‘ildiragi'],
  ['katak', '12 katak'],
  ['quti', 'Sirli quti'],
  ['bahs', 'Bahs'],
  ['millioner', 'Millioner'],
  ['tergov', 'Tergov'],
  ['arqon', 'Arqon tortish'],
  ['bomba', 'Qaynoq bomba'],
  ['rasm', 'Rasm ochish'],
  ['konvert', 'Muhrlangan konvert'],
];

/** Savolli o'yinlar (oyin3core T3, 'q' turi): [kalit, nom, izoh]. */
export const OYINLAR = [
  ['quiz', 'Viktorina', 'Tez javob — ko‘proq ball'],
  ['mill', 'Millioner', 'Narvon bo‘ylab, 50/50 yordam'],
  ['mole', 'Ur-ur', 'To‘g‘ri javobni uring'],
  ['bal', 'Sharlar', 'Yukni to‘g‘ri vagonga tashlang'],
  ['plane', 'Samolyot', 'To‘g‘ri bulutga uring'],
  ['maze', 'Labirint', 'To‘g‘ri katakka yeting'],
  ['norma', 'Normani to‘ldir', 'Bo‘sh joyga so‘z qo‘ying'],
  ['gold', 'Oltin qidiruv', 'Javob → sandiq'],
  ['race', 'Poyga', 'Har to‘g‘ri javob — oldinga'],
  ['byuro', 'Yuridik byuro', 'Mijozga to‘g‘ri javob'],
  ['tower', 'Qal’a himoyasi', 'Qo‘riqchi qo‘yib himoya'],
  ['fish', 'Baliq ovi', 'Eng og‘ir baliqni tuting'],
  ['court', 'Sud zali', 'Ayblov va Himoya'],
  ['surv', 'Omon qolish', '3 ta jon'],
  ['yol', 'Ish yo‘li', 'Arizadan hukmgacha'],
  ['dalil', 'Yashirin dalil', 'Holatni erta toping'],
  ['kodeks', 'Kodekslar minorasi', 'Kitoblarni qulatmang'],
];
export const oyinNomi = k => OYINLAR.find(o => o[0] === k)?.[1] || k;

const sg = (t, name, n, x) => ({ t, name, n, ...x });
export const QOLIPLAR = {
  toliq: () => [sg('sorov', "Kirish so'rovi", 3), sg('zanjir', 'Viktorina', 10, { k: 'quiz' }), sg('zanjir', 'Sharlar', 8, { k: 'bal' }), sg('kazus', 'Kazus muhokamasi', 12), sg('zanjir', 'Sud zali', 8, { k: 'court' }), sg('sorov', "Yakuniy savol", 3), sg('uy', 'Uyga vazifa', 10)],
  maruza: () => [sg('notes', 'Qoidalar', 10), sg('video', 'Video', 15), sg('sorov', 'Tekshiruv', 3), sg('kazus', 'Kazus', 12), sg('sorov', "Yakuniy savol", 3)],
  nazorat: () => [sg('sorov', "Kirish so'rovi", 3), sg('nazorat', 'Nazorat testi', 10), sg('kazus', 'Kazus', 12)],
  klassik: () => [sg('sem', 'Klassik seminar', 1), sg('uy', 'Seminar vazifasi', 10)],
};
/** 15.12: doska va telefonda to'liq tekshirilgan o'yinlar. Qolganlari ham ko'rinadi, «Sinovda» belgisi bilan (Sultan qarori). */
const KORINADI = ['quiz', 'mill', 'race', 'bal', 'fish', 'plane', 'tower', 'court'];
export const sinovda = k => !KORINADI.includes(k);
export const oyinTanlovi = () => [...OYINLAR].sort((a, b) => sinovda(a[0]) - sinovda(b[0]));
/** Qolipdagi o'yinlar o'rniga ustoz tanlagan o'yinlar (tartibi saqlanadi; qolipda o'yin bo'lmasa — birinchi bosqichdan keyin). */
function oyinQoy(L, K) {
  const joy = L.findIndex(s => s.t === 'zanjir');
  const qolgan = L.filter(s => s.t !== 'zanjir');
  qolgan.splice(joy < 0 ? 1 : joy, 0, ...K.map(k => sg('zanjir', oyinNomi(k), k === 'quiz' ? 10 : 8, { k })));
  return qolgan;
}
/** O'z savollari Studiyadan dars yig'ish sahifasiga brauzer xotirasida o'tadi (havolaga sig'maydi). */
export const OZ_K = 'dy_dars_oz';
/** Bosqich davomiyligi (daqiqa) — eski minOf. */
export const daqiqa = s => (['zanjir', 'sorov', 'nazorat', 'doska'].includes(s.t) ? Math.ceil(s.n * 0.8) : s.t === 'uy' ? 0 : s.t === 'sem' ? 80 : s.n);
export const jamiDaqiqa = l => (l?.sg || []).reduce((a, s) => a + daqiqa(s), 0);

// eski yqKazus: savollar ichidan eng uzun «holat»li matn — kazus bosqichi bo'sh qolmasin
function kazusMatni(items) {
  const q = (items || [])
    .map(y => String(y?.q || '').trim())
    .filter(x => x.length >= 110)
    .sort((a, b) => /[A-Z]\.\s?[A-Z]?\.?|fuqaro|sud/.test(b) - /[A-Z]\.\s?[A-Z]?\.?|fuqaro|sud/.test(a) || b.length - a.length);
  return (q[0] || '').slice(0, 1500);
}

/** Mavzu (set = fan-t) + qolip → saqlashga tayyor dars obyekti. */
export async function darsYasash({ set, tpl = 'toliq', oyinlar = [], qs, sgAI, nom }) {
  if (tpl === 'ozod') return structuredClone((await import('../data/seminar-ozod.js')).default); // savollari ichida — tayyor seminar
  const r = await apiGet('oyinlar', {}, { ttl: 3600_000 }).catch(() => ({}));
  const G = (r.list || []).filter(g => g.fan + '-' + g.t === set);
  if (!G.length) return { err: 'mavzu' };
  const quiz = G.find(g => g.type === 'quiz');
  const K = oyinlar.filter(k => OYINLAR.some(o => o[0] === k));
  const asos = (QOLIPLAR[tpl] || QOLIPLAR.toliq)();
  // AI yashirin o'yinni taklif qilsa — o'rniga viktorina
  const L = sgAI?.length ? sgAI.map(s => (s.t === 'zanjir' && !KORINADI.includes(s.k) ? { ...s, k: 'quiz', name: oyinNomi('quiz') } : { ...s })) : K.length ? oyinQoy(asos, K) : asos;
  const [q, v] = await Promise.all([
    quiz ? apiGet('oyin', { id: quiz.id }, { ttl: 3600_000 }).catch(() => ({})) : {},
    L.some(s => s.t === 'video') ? apiGet('video', {}, { ttl: 3600_000 }).catch(() => ({})) : {},
  ]);
  const matn = kazusMatni(q.items);
  const yt = v?.v?.[set]?.yt;
  const sg2 = L.map(s => (s.t === 'kazus' ? (matn ? { ...s, txt: matn } : null) : s.t === 'video' ? (yt ? { ...s, yt } : null) : s.t === 'notes' && !(q.items || []).length ? null : s)).filter(Boolean);
  return { nm: String(nom || G[0].title || 'Dars').slice(0, 80), set, fanN: '', tags: [], sg: sg2, ...(qs?.length ? { qs } : {}) };
}

/** G23 (12.12): eski bosqich nomlari yangi nomlarda ko'rinadi (saqlangan darslar ham). */
const ESKI_NOM = { Isitish: "Kirish so'rovi", 'Chiqish chiptasi': 'Yakuniy savol', 'Isitish so‘rovi': "Kirish so'rovi" };
export const nomYangila = l => (l?.sg?.forEach(s => (s.name = ESKI_NOM[s.name] || s.name)), l);
