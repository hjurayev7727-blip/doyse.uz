// Dars yig'ish (11.12.2026): eski Studiya konstruktori (platforma-v6/studiya.js mk/TPL/toliqN/real) mantiqining yangi kodga ko'chirilgani.
// Mavzu bazasidan tayyor tasma: qolip → bosqichlar → haqiqiy ma'lumot (kazus matni, video) bilan to'ldiriladi, bo'sh bosqich tushib qoladi.
import { apiGet } from './api.js';

/** Bosqich turlari: [nom, birlik, min, maks] — server dars.mjs TUR bilan bir xil chegaralar. */
export const TURLAR = {
  zanjir: ["O'yin", 'savol', 1, 200],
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
  doska: ["Doska o'yini", 'savol', 1, 200],
  // 17.12: ma'ruza vositalari
  sudya: ['Siz sudyasiz', 'daqiqa', 1, 10],
  shart: ['Shartlar ro‘yxati', 'daqiqa', 1, 15],
  daraxt: ['Qaror daraxti', 'daqiqa', 1, 20],
  turnir: ['Duel turnir', 'savol', 4, 20],
};
/** 17.12: muharrirda alohida «Ma'ruza vositalari» bo'limidan qo'shiladigan turlar (umumiy ro'yxatda yo'q). */
export const MARUZA_T = ['sudya', 'shart', 'daraxt', 'turnir'];
/** Doska o'yinlari (doska-oyinlar.js DOSKA_OYIN) — dars bosqichi sifatida: [kalit, nom, rasm]. */
export const DOSKA_NOM = [
  ['omad', 'Omad g‘ildiragi', 'race'],
  ['gildirak', 'Savol g‘ildiragi', 'quiz'],
  ['katak', '12 katak', 'tas'],
  ['quti', 'Sirli quti', 'gold'],
  ['bahs', 'Bahs', 'court'],
  ['millioner', 'Millioner', 'mill'],
  ['tergov', 'Tergov', 'dalil'],
  ['arqon', 'Arqon tortish', 'tower'],
  ['bomba', 'Qaynoq bomba', 'mole'],
  ['rasm', 'Rasm ochish', 'maze'],
  ['konvert', 'Muhrlangan konvert', 'norma'],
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
  // 17.12 (Sultan: «kamida 12 ta poll»): istalgan mavzuga ma'ruza — 4 ta so'rov bosqichi × 3 savol = 12 so'rov
  maruza12: () => [
    sg('sorov', "Kirish so'rovi", 3),
    sg('taqdim', 'Ma’ruza: 1-qism', 15, { sl: [] }),
    sg('sorov', 'Tekshiruv so‘rovi', 3),
    sg('zanjir', 'Viktorina', 10, { k: 'quiz' }),
    sg('taqdim', 'Ma’ruza: 2-qism', 15, { sl: [] }),
    sg('sorov', 'Tekshiruv so‘rovi', 3),
    sg('kazus', 'Kazus muhokamasi', 12),
    sg('sorov', 'Yakuniy so‘rov', 3),
    sg('uy', 'Uyga vazifa', 10),
  ],
};
/* 17.12 (Sultan, 34 karta): ikki katta tugma — Ma'ruza / Seminar, har biri 45 va 80 daqiqa. Tarkibni mavzu va vaqtga qarab logika tuzadi.
   Ma'ruza: ustoz gapiradi — yo'qlama, slaydlar, so'rovlar (jami 12), oxirida 1 ta o'yin. Seminar: talabalar ishlaydi — slayd yo'q (o'yinlar, sudya, kazus, so'rov). */
export const YANGI_QOLIP = ['maruza45', 'maruza80', 'seminar45', 'seminar80'];
export const yangiQolipmi = t => YANGI_QOLIP.includes(t);
/** Qolipning standart o'yinlari (zanjir bosqichlari tartibi bilan). */
const OYIN_STD = { maruza45: ['quiz'], maruza80: ['quiz'], seminar45: ['quiz', 'court'], seminar80: ['quiz', 'court', 'bal', 'race'] };
const MARUZA_OYIN = ['quiz', 'race', 'bal', 'court']; // ma'ruza oxiridagi o'yinni mavzuga qarab tanlash
export const yangiOyin = (tpl, set = '') => (tpl.startsWith('maruza') ? [MARUZA_OYIN[[...String(set)].reduce((a, c) => a + c.charCodeAt(0), 0) % MARUZA_OYIN.length]] : OYIN_STD[tpl]);
const so = n => sg('sorov', n, 3);
Object.assign(QOLIPLAR, {
  // 18.12 (Sultan): ma'ruza — bitta uzluksiz dars: yo'qlama, hammasi bitta oqimda (slaydlar orasida so'rovlar), oxirida bitta o'yin
  maruza45: () => [sg('yoqlama', "Yo'qlama", 3), sg('taqdim', 'Ma’ruza', 34, { sl: [], son: 20, qson: 6 }), sg('zanjir', 'Viktorina', 8, { k: 'quiz' })],
  maruza80: () => [sg('yoqlama', "Yo'qlama", 3), sg('taqdim', 'Ma’ruza', 67, { sl: [], son: 36, qson: 12 }), sg('zanjir', 'Viktorina', 10, { k: 'quiz' })],
  seminar45: () => [sg('yoqlama', "Yo'qlama", 3), sg('sorov', "Kirish so'rovi", 4), sg('zanjir', 'Viktorina', 10, { k: 'quiz' }), sg('sudya', 'Siz sudyasiz', 7), sg('zanjir', 'Sud zali', 10, { k: 'court' }), sg('kazus', 'Kazus muhokamasi', 15), sg('uy', 'Uyga vazifa', 10)],
  seminar80: () => [sg('yoqlama', "Yo'qlama", 3), sg('sorov', "Kirish so'rovi", 4), sg('zanjir', 'Viktorina', 10, { k: 'quiz' }), sg('sudya', 'Siz sudyasiz: 1', 8), sg('zanjir', 'Sud zali', 10, { k: 'court' }), sg('zanjir', 'Sharlar', 10, { k: 'bal' }), sg('kazus', 'Kazus muhokamasi', 20), sg('sudya', 'Siz sudyasiz: 2', 8), sg('zanjir', 'Poyga', 10, { k: 'race' }), sg('sorov', 'Yakuniy so‘rov', 4), sg('uy', 'Uyga vazifa', 10)],
});
/** Ustoz tanlagan o'yinlar yangi qolip zanjirlariga tartib bilan quyiladi; ortig'i oxirgi bosqichlardan oldin qo'shiladi, yetmasa standart qoladi. */
function yangiOyinQoy(L, K, tpl) {
  const std = OYIN_STD[tpl];
  const Z = L.map((s, i) => (s.t === 'zanjir' ? i : -1)).filter(i => i >= 0);
  const juft = new Set(K);
  const tanlov = [...K, ...std.filter(k => !juft.has(k))].slice(0, Math.max(Z.length, K.length));
  const out = L.slice();
  Z.forEach((i, j) => (out[i] = sg('zanjir', oyinNomi(tanlov[j]), out[i].n, { k: tanlov[j] })));
  const ort = tanlov.slice(Z.length);
  if (ort.length) out.splice(Z.length ? Z[Z.length - 1] + 1 : out.length, 0, ...ort.map(k => sg('zanjir', oyinNomi(k), 10, { k })));
  return out;
}
/** 18.12: so'rovlar slaydlar orasiga teng joylashadi (alohida bosqich emas) — bazadagi test savollaridan. */
function sorovlarQoy(sl, qs, k) {
  const T = (qs || []).filter(x => Array.isArray(x.o) && x.o.length >= 2 && Number.isInteger(+x.c) && +x.c >= 0 && +x.c < x.o.length && String(x.q || '').length <= 300).slice(0, k);
  if (!T.length) return sl;
  const qadam = Math.max(2, Math.floor(sl.length / (T.length + 1)));
  const out = [];
  let t = 0;
  sl.forEach((x, i) => {
    out.push(x);
    if ((i + 1) % qadam === 0 && t < T.length) {
      const y = T[t++];
      out.push({ k: 'q', q: y.q, o: y.o.slice(0, 4), c: +y.c });
    }
  });
  while (t < T.length) {
    const y = T[t++];
    out.push({ k: 'q', q: y.q, o: y.o.slice(0, 4), c: +y.c });
  }
  return out;
}
/** Ma'ruza slaydlari: bazadagi tushuntirish va manbadan (mavzu bo'yicha) — ustoz xohlasa o'zining pptx'ini yuklab almashtiradi. */
function slaydlar(son, sarlavha, qism, manba, bosh) {
  const L = [];
  manba = [...manba].filter(x => x.tur !== 'sl').sort((a, b) => String(b.e || '').length - String(a.e || '').length).slice(((+qism || 1) - 1) * son);
  if (bosh) L.push({ k: 't', no: 'MA’RUZA', h: sarlavha, txt: 'Mavzu bo‘yicha asosiy tushunchalar va qoidalar' });
  for (const x of manba) {
    if (L.length >= son) break;
    const e = String(x.e || '').trim();
    if (e.length < 40) continue;
    const bosh = e.split(/[,:;—]/)[0].trim();
    const h = bosh.length >= 12 && bosh.length <= 70 && bosh.length < e.length - 10 ? bosh : 'Eslab qoling';
    L.push({ k: 't', no: qism ? qism + '-QISM' : 'MA’RUZA', h: h[0].toUpperCase() + h.slice(1), txt: (h === 'Eslab qoling' ? e : e.slice(bosh.length).replace(/^[,:;—\s]+/, '')).slice(0, 320) });
  }
  while (L.length < Math.min(son, 3)) L.push({ k: 't', no: qism ? qism + '-QISM' : 'MA’RUZA', h: 'Slayd', txt: 'Slaydlaringizni shu yerga qo‘shing yoki pptx yuklang.' });
  return L;
}

/** 15.12: doska va telefonda to'liq tekshirilgan o'yinlar. Qolganlari ham ko'rinadi, «Sinovda» belgisi bilan (Sultan qarori). */
const KORINADI = ['quiz', 'mill', 'race', 'bal', 'fish', 'plane', 'tower', 'court', 'yol'];
export const sinovda = k => !KORINADI.includes(k);
export const oyinTanlovi = () => [...OYINLAR].sort((a, b) => sinovda(a[0]) - sinovda(b[0]));
/* ---------- 16.12: to'plamning o'yini bitta kalitda — to'plam qatori, «Yaratish» yo'li va server (toplam.mjs OY_RE) bir xil o'qiydi ----------
   sc:<sahna> birga · dg[:<o'yin>] dars doskasi · self o'z tezligida · tx savol taxtasi · zn:<to'plam> o'yinlar zanjiri */
export const oyOch = oy => {
  const [a, k = ''] = String(oy || 'sc:quiz').split(':');
  return a === 'dg' ? { rj: 'dg', g: k } : a === 'zn' ? { rj: 'zanjir', zanjir: k } : a === 'sc' ? { rj: 'oddiy', sc: k } : { rj: a };
};
export const oyYoz = st => (st.rj === 'dg' ? 'dg' + (st.g ? ':' + st.g : '') : st.rj === 'zanjir' ? 'zn:' + st.zanjir : st.rj === 'oddiy' ? 'sc:' + st.sc : st.rj);
export const oyNomi = oy => {
  const o = oyOch(oy);
  if (o.rj === 'dg') return DOSKA_NOM.find(([k]) => k === o.g)?.[1] || 'Dars doskasi';
  return o.rj === 'self' ? 'O‘z tezligida' : o.rj === 'tx' ? 'Savol taxtasi' : o.rj === 'zanjir' ? 'O‘yinlar zanjiri' : oyinNomi(o.sc);
};
export const oyRasm = oy => {
  const o = oyOch(oy);
  return '/rasm/oyin/' + (o.rj === 'dg' ? DOSKA_NOM.find(([k]) => k === o.g)?.[2] || 'kodeks' : o.rj === 'oddiy' ? o.sc : o.rj === 'self' ? 'race' : o.rj === 'tx' ? 'tas' : 'yol') + '.webp';
};
const JAMOALI = ['katak', 'tergov', 'arqon'];
/** Kartadagi 3 belgi: [ikonka, matn] — vaqt (n savolga), o'yinchilar, telefon. Doska o'yinlari «Faqat doska» rejimida telefonsiz ham o'tadi. */
export const oyBelgi = (oy, n = 10) => {
  const o = oyOch(oy);
  return [
    ['soat', '~' + Math.max(1, Math.ceil(n * 0.8)) + ' daq'],
    ['odamlar', JAMOALI.includes(o.g) ? '2–4 jamoa' : 'Butun sinf'],
    o.rj === 'dg' ? ['monitor', 'Telefonsiz ham'] : ['qr', 'Telefon kerak'],
  ];
};
/** Shu usulda haqiqatan chiqadigan savollar (sayt3.mjs): og'zaki — faqat dars doskasida; doskada shkala, tartiblash, so'rovnoma va bulut chiqmaydi. */
export const mosSavol = (x, rj) =>
  rj === 'zanjir' ? false : rj === 'dg' ? ['test', 'tf', 'yoz', 'og'].includes(x.tur) : rj === 'tx' ? ['test', 'tf', 'tr'].includes(x.tur) : x.tur !== 'og';

/** Savollar tekshiruvi: [{ i, ogir, matn }] — i: savol tartibi, ogir: 1 — tuzatmasdan boshlab bo'lmaydi.
 *  shortcut: faqat shakl tekshiriladi; mazmun tekshiruvi core/savol-tekshir.js tayyor bo'lgach shu funksiya o'rniga qo'yiladi. */
export function tekshir(qs) {
  const M = [];
  const q0 = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const kor = new Map();
  qs.forEach((x, i) => {
    const xato = (matn, ogir = 1) => M.push({ i, ogir, matn });
    const q = q0(x.q);
    if (q.length < 3) xato('Savol matni yozilmagan');
    else if (kor.has(q)) xato(kor.get(q) + 1 + '-savol bilan bir xil', 0);
    else kor.set(q, i);
    const o = (x.o || []).map(q0).filter(Boolean);
    if (x.tur === 'test' && o.length < 2) xato('Kamida 2 ta variant kerak');
    else if (x.tur === 'test' && !(x.c >= 0 && x.c < o.length)) xato('To‘g‘ri javob belgilanmagan');
    else if (x.tur === 'tr' && o.length < 3) xato('Kamida 3 ta qadam kerak');
    else if (x.tur === 'so' && o.length < 2) xato('Kamida 2 ta variant kerak');
    if (['test', 'so', 'tr'].includes(x.tur) && new Set(o).size < o.length) xato('Bir xil variantlar bor');
    if (x.tur === 'yoz' && !q0(x.w)) xato('To‘g‘ri javob yozilmagan');
    if (x.tur === 'sl' && !(x.mn < x.mx && x.v >= x.mn && x.v <= x.mx)) xato('Shkala oralig‘i va javob mos emas');
  });
  return M;
}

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
export const daqiqa = s => (['zanjir', 'sorov', 'nazorat', 'doska', 'turnir'].includes(s.t) ? Math.ceil(s.n * 0.8) : s.t === 'uy' ? 0 : s.t === 'sem' ? 80 : s.n);
export const jamiDaqiqa = l => (l?.sg || []).reduce((a, s) => a + daqiqa(s), 0);

// eski yqKazus: savollar ichidan eng uzun «holat»li matn — kazus bosqichi bo'sh qolmasin
function kazusMatni(items) {
  const q = (items || [])
    .map(y => String(y?.q || '').trim())
    .filter(x => x.length >= 110)
    .sort((a, b) => /[A-Z]\.\s?[A-Z]?\.?|fuqaro|sud/.test(b) - /[A-Z]\.\s?[A-Z]?\.?|fuqaro|sud/.test(a) || b.length - a.length);
  return (q[0] || '').slice(0, 1500);
}

/* 16.12 (Studiya konstruktori, kartalar 3-6): ustoz tanlagan tartibda bosqichlar — savolli o'yin (k), doska o'yini (dg:<k>), kazus, so'rov.
   Savollar savolli o'yinlarga teng bo'linadi (har biriga kamida 3, ko'pi bilan 30). */
export const KON_QOSHIMCHA = [
  ['kazus', 'Kazus muhokamasi', 'dalil', 'Holat, savol, ochiq javob'],
  ['sorov', 'So‘rov', 'quiz', 'Fikr so‘rash, to‘g‘ri javobsiz'],
  ['notes', 'Ma’ruza', 'kodeks', 'Mavzu qoidalari doskada'], // 16.12 (47 karta, 31A): «Dars qismlari»
];
export function konstruktorBosqich(K, jami = 30) {
  const savolli = K.filter(k => OYINLAR.some(o => o[0] === k) || k.startsWith('dg:'));
  const n = Math.max(3, Math.min(30, Math.floor(jami / Math.max(1, savolli.length))));
  return K.map(k => {
    if (k.startsWith('dg:')) {
      const d = DOSKA_NOM.find(([g]) => g === k.slice(3));
      return d ? sg('doska', d[1], n, { g: d[0] }) : null;
    }
    if (k === 'kazus') return sg('kazus', 'Kazus muhokamasi', 12);
    if (k === 'sorov') return sg('sorov', 'So‘rov', 3);
    if (k === 'notes') return sg('notes', 'Ma’ruza', 10);
    return OYINLAR.some(o => o[0] === k) ? sg('zanjir', oyinNomi(k), n, { k }) : null;
  }).filter(Boolean);
}

/** Mavzu (set = fan-t) + qolip → saqlashga tayyor dars obyekti. */
export const MARUZA = { m13: () => import('../data/maruza-ozod.js'), kazus13: () => import('../data/maruza-kazus.js'), m11: () => import('../data/maruza-m11.js'), m12: () => import('../data/maruza-m12.js'), dhn13: () => import('../data/maruza-dhn13.js') };
/** Variantlarni aralashtiradi (to'g'ri javob doim birinchi bo'lib qolmasin). */
const aralash = q => {
  const o = q.o.map((t, i) => [t, i]);
  for (let i = o.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return { ...q, o: o.map(x => x[0]), c: o.findIndex(x => x[1] === q.c) };
};
/** 17.12 (Sultan): dars vaqti ixtiyoriy — bosqich daqiqalari jamiga mutanosib moslanadi (yo'qlama va uy vazifasi o'zgarmaydi). */
export function vaqtMosla(sg, maqsad) {
  const M = Math.round(Number(maqsad));
  if (!(M >= 15 && M <= 240)) return sg;
  const sozlanadi = s => !['yoqlama', 'uy', 'sem'].includes(s.t);
  const qat = sg.filter(s => !sozlanadi(s)).reduce((a, s) => a + daqiqa(s), 0);
  const joriy = sg.filter(sozlanadi).reduce((a, s) => a + daqiqa(s), 0);
  if (!joriy) return sg;
  const k = Math.max(0.2, (M - qat) / joriy);
  const yangi = sg.map(s => (sozlanadi(s) ? { ...s, n: Math.max(2, Math.round(s.n * k)) } : s));
  // qoldiq farqni eng uzun bosqichga qo'shamiz
  let farq = M - yangi.reduce((a, s) => a + daqiqa(s), 0);
  const eng = yangi.filter(sozlanadi).sort((a, b) => b.n - a.n)[0];
  for (let i = 0; eng && farq !== 0 && i < 40; i++) {
    const oldin = daqiqa(eng);
    eng.n = Math.max(2, eng.n + Math.sign(farq));
    farq -= daqiqa(eng) - oldin;
  }
  return yangi;
}

/** 18.12 (Sultan): o'yinlardagi savollar soni = zanjir + doska bosqichlari n yig'indisi. */
export const savolliJami = sg => (sg || []).reduce((a, s) => a + (s.t === 'zanjir' || s.t === 'doska' ? s.n : 0), 0);
/** Savollar sonini N ga keltiradi: har o'yinga proporsional (kamida 1, ko'pi bilan 200); vaqt daqiqa() orqali o'zi o'zgaradi. */
export const RAUND = 20;
const RAUND_SUF = /\s·\s\d+-raund$/;
/** 18.12 (Sultan, 10-karta «Raundlarga bo'linsin»): bir o'yinda RAUND (20) tadan ko'p savol — ketma-ket raundlar, orasida natija. */
export function raundlarga(sg) {
  // avval oldingi raundlarni birlashtiramiz (qayta hisoblashda ikkilanmasin)
  const M = [];
  for (const s of sg || []) {
    const a = M[M.length - 1];
    if (a && s.t === 'zanjir' && a.t === 'zanjir' && RAUND_SUF.test(s.name || '') && (a.name || '').replace(RAUND_SUF, '') === s.name.replace(RAUND_SUF, '') && a.k === s.k) a.n += s.n;
    else M.push({ ...s, ...(s.t === 'zanjir' && RAUND_SUF.test(s.name || '') ? { name: s.name.replace(RAUND_SUF, '') } : {}) });
  }
  const out = [];
  for (const s of M) {
    if (s.t !== 'zanjir' || s.n <= RAUND) {
      out.push(s);
      continue;
    }
    const k = Math.ceil(s.n / RAUND),
      b = Math.floor(s.n / k),
      e = s.n % k;
    for (let i = 0; i < k; i++) out.push({ ...s, name: (s.name || 'O‘yin') + ' · ' + (i + 1) + '-raund', n: b + (i < e ? 1 : 0) });
  }
  return out;
}
export function savolSoniMosla(sg, N) {
  const L = (sg || []).filter(s => s.t === 'zanjir' || s.t === 'doska');
  const S0 = L.reduce((a, s) => a + s.n, 0);
  N = Math.max(L.length, Math.min(200 * L.length, Math.round(N)));
  if (!L.length || !S0) return sg;
  for (const s of L) s.n = Math.max(1, Math.min(200, Math.round((s.n * N) / S0)));
  let farq = N - L.reduce((a, s) => a + s.n, 0);
  for (let i = 0; farq && i < 2000; i++) {
    const s = L[i % L.length];
    const d = Math.sign(farq);
    if (s.n + d < 1 || s.n + d > 200) continue;
    s.n += d;
    farq -= d;
  }
  return sg;
}
const aralashQ = a => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
/** 18.12: bir nechta mavzudan savol yig'ish — teng bo'linadi (mavzuda yetmasa, qolgan mavzulardan to'ldiriladi). */
export async function savolYig(sets, P) {
  const R = await Promise.all(sets.map(set => apiGet('baza', { set, n: 300 }).catch(() => ({}))));
  const havza = R.map(r => aralashQ(r.qs || []));
  const olingan = havza.map(() => []);
  const q = Math.floor(P / Math.max(1, sets.length));
  havza.forEach((H, i) => olingan[i].push(...H.splice(0, q)));
  let kerak = P - olingan.reduce((a, x) => a + x.length, 0);
  for (let t = 0; kerak > 0 && havza.some(H => H.length) && t < 5000; t++) {
    const i = t % havza.length;
    if (havza[i].length) (olingan[i].push(havza[i].shift()), kerak--);
  }
  // mavzular aralash tartibda ketsin
  const seen = new Set();
  const qs = aralashQ(olingan.flat()).filter(x => !seen.has(x.q) && seen.add(x.q));
  return { qs, kz: R.map(r => r.kz).find(Boolean) || null, sds: aralashQ(R.flatMap(r => r.sds || [])).slice(0, 3), jami: R.reduce((a, r) => a + (r.jami || 0), 0) };
}

export async function darsYasash({ set, sets, sn, tpl = 'toliq', oyinlar = [], qs, sgAI, nom, kon, o, uy, daq }) {
  // 17.12: tayyor ma'ruza (slaydlar, video, sudya, daraxt, turnir) — o'yin savollari va variantlari aralash tartibda
  if (MARUZA[tpl]) {
    const d = structuredClone((await MARUZA[tpl]()).default);
    d.qs = d.qs.map(aralash).sort(() => Math.random() - 0.5);
    return d;
  }
  if (tpl === 'ozod') {
    // savollari ichida — tayyor seminar; 16.12 (Sultan): test savollari aralash tartibda (og'zakilar oxirida qoladi)
    const d = structuredClone((await import('../data/seminar-ozod.js')).default);
    const T = d.qs.filter(x => x.tur !== 'og');
    for (let i = T.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [T[i], T[j]] = [T[j], T[i]];
    }
    d.qs = [...T, ...d.qs.filter(x => x.tur === 'og')];
    return d;
  }
  const r = await apiGet('oyinlar', {}, { ttl: 3600_000 }).catch(() => ({}));
  const G = (r.list || []).filter(g => g.fan + '-' + g.t === set);
  if (!G.length && !qs?.length) return { err: 'mavzu' }; // 17.12: ro'yxatda yo'q mavzu — faqat o'z (yoki AI) savollari bilan
  const quiz = G.find(g => g.type === 'quiz');
  const K = oyinlar.filter(k => OYINLAR.some(o => o[0] === k));
  const asos = (QOLIPLAR[tpl] || QOLIPLAR.toliq)();
  // AI yashirin o'yinni taklif qilsa — o'rniga viktorina
  // 17.12: yangi savol bazasi bor mavzuda (api: action=baza) — dars savollari barcha turlarda (test, to'g'ri/noto'g'ri, yozma, shkala, tartib),
  // kazus bosqichi bazadagi IRAC kazusidan. Ustoz o'z savollarini bergan bo'lsa — o'shalar.
  const [q, v, bz] = await Promise.all([
    quiz ? apiGet('oyin', { id: quiz.id }, { ttl: 3600_000 }).catch(() => ({})) : {},
    !kon && !sgAI?.length && asos.some(s => s.t === 'video') ? apiGet('video', {}, { ttl: 3600_000 }).catch(() => ({})) : {},
    qs?.length || !G.length ? {} : sets?.length > 1 || sn ? savolYig(sets?.length ? sets : [set], Math.max(sn || 0, 40)).catch(() => ({})) : apiGet('baza', { set, n: 40 }).catch(() => ({})),
  ]);
  if (!qs?.length && bz?.qs?.length >= 10) qs = bz.qs.map(({ d, ...x }) => x);
  // konstruktor: faqat ustoz tanlagan bosqichlar (+ uyga vazifa), savollar soni — mavzu banki yoki o'z savollari
  const jami = qs?.length || (q.items || []).length || 30;
  const YQ = yangiQolipmi(tpl);
  const L = YQ
    ? yangiOyinQoy(asos, K.length ? K : yangiOyin(tpl, set), tpl)
    : kon && tpl !== 'maruza12' // ma'ruza qolipi o'z tuzilmasi bilan (o'yin tanlansa — Viktorina o'rniga)
    ? [...konstruktorBosqich(oyinlar, jami), ...(uy ? [sg('uy', 'Uyga vazifa', 10)] : [])]
    : sgAI?.length
      ? sgAI.map(s => (s.t === 'zanjir' && !KORINADI.includes(s.k) ? { ...s, k: 'quiz', name: oyinNomi('quiz') } : { ...s }))
      : K.length
        ? oyinQoy(asos, K)
        : asos;
  // konstruktorda ustoz kazusni o'zi tanlagan — mavzu bankida uzun holat bo'lmasa ham bosqich qoladi (o'z savollaridan yoki efirda o'zi yozadi)
  const bzKazus = bz?.kz?.txt ? [bz.kz.txt, ...(bz.kz.sv || []).map((x, i) => i + 1 + ') ' + x)].join('\n').slice(0, 1500) : '';
  const matn = bzKazus || kazusMatni(q.items) || (kon ? kazusMatni(qs) : '');
  const yt = v?.v?.[set]?.yt;
  // maruza12: ma'ruza qismlari — slaydlar, birinchi slaydda mavzu nomi (ustoz «Mazmuni»da o'z slaydlarini qo'shadi)
  const ko = sets?.length > 1 ? ' + ' + (sets.length - 1) + ' mavzu' : '';
  const sarlavha = String(nom || G[0]?.title || 'Ma’ruza').slice(0, 120);
  const sudyalar = [...(bz?.sds || [])];
  const sudyaBosqich = d => ({ txt: d.txt, q: 'Sudya sifatida qanday qaror qilasiz?', o: d.o, c: d.c, e: d.e || '', tm: 30 });
  const sg2 = L.map(s => (s.t === 'taqdim' && Array.isArray(s.sl) && !s.sl.length ? { ...s, sl: [{ k: 't', no: s.name.split(': ')[1]?.toUpperCase() || '', h: sarlavha, txt: 'Slaydlaringizni shu yerga qo‘shing yoki PDF yuklang.' }] } : s))
    .map(s => (s.t === 'taqdim' && s.son ? { ...s, sl: sorovlarQoy(slaydlar(s.son, sarlavha, s.name.match(/(\d)-qism/)?.[1] || '', qs || [], !/[23]-qism/.test(s.name)), qs || [], s.qson || 0), son: undefined, qson: undefined } : s))
    .map(s => (s.t === 'sudya' && !s.txt ? (sudyalar.length ? { ...s, ...sudyaBosqich(sudyalar.shift()) } : null) : s))
    .filter(Boolean)
    .map(s => (s.t === 'kazus' ? (matn ? { ...s, txt: matn } : kon ? s : null) : s.t === 'video' ? (yt ? { ...s, yt } : null) : s.t === 'notes' && !(q.items || []).length ? null : s)).filter(Boolean);
  const sgY = YANGI_QOLIP.includes(tpl) && daq ? vaqtMosla(sg2, daq) : sg2;
  const sgF = sn ? raundlarga(savolSoniMosla(sgY, sn)) : sgY; // 18.12: ustoz tanlagan savollar soni (vaqt o'zi mos keladi); 20 dan ko'pi raundlarga bo'linadi
  return { nm: (String(nom || G[0]?.title || 'Dars').slice(0, 80 - ko.length) + ko).slice(0, 80), set, ...(sets?.length > 1 ? { ss: sets } : {}), fanN: '', tags: [], sg: sgF, ...(qs?.length ? { qs } : {}), ...(o && Object.keys(o).length ? { o } : {}) };
}

/** G23 (12.12): eski bosqich nomlari yangi nomlarda ko'rinadi (saqlangan darslar ham). */
const ESKI_NOM = { Isitish: "Kirish so'rovi", 'Chiqish chiptasi': 'Yakuniy savol', 'Isitish so‘rovi': "Kirish so'rovi" };
export const nomYangila = l => (l?.sg?.forEach(s => (s.name = ESKI_NOM[s.name] || s.name)), l);
