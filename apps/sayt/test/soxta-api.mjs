// Sinov uchun soxta API (127.0.0.1:8787): server/bazasiz ko'rinish va avtotestlar (K26). Raqamlar — namunaviy.
// Yurgizish: npm run soxta-api (node --import ../api/test/_cfstub.mjs test/soxta-api.mjs)   ·   rol: SOXTA_ROL=mehmon|talaba|ustoz
const USTCLS = [{ id: 'c1aaaaaa', nom: '3-guruh JH', fan: 'jh', ochiq: 0, kod: 'abc123', on: 1, n: 3, t: 1, avg: 66 }, { id: 'c2bbbbbb', nom: 'Seminar: Konstitutsiya', fan: 'kh', ochiq: 1, kod: 'def456', on: 1, n: 0, t: 0, avg: null }, { id: 'c3cccccc', nom: 'Eski guruh', fan: 'fh', ochiq: 0, kod: 'ghi789', on: 0, n: 7 }];
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { bazaDars } from '../../api/src/baza.mjs'; // 17.12: Studiya darsi — haqiqiy baza (prod bilan bir xil javob)

const ROL = process.env.SOXTA_ROL || 'talaba';
let ISM1 = process.env.SOXTA_ISM1 === '1';
const PORT = Number(process.env.PORT || 8787);
// Katalog — haqiqiy manbadan (apps/api/src): 29 fan, mavzu nomlari, 422 o'yin to'plami. Yurgizish: npm run soxta-api (cfstub bilan)
const { FAN_DEF } = await import('../../api/src/fan.mjs');
const { oyinList, oyinGet, topics } = await import('../../api/src/sayt.mjs');
const OYINLAR = oyinList();
const JH = await import('./jonli-haqiqiy.mjs');
const DARSLAR = [
  { id: 'namuna01', nm: 'Zaruriy mudofaa', set: 'jh-m03', fanN: 'Jinoyat huquqi', tags: ['3-guruh'], ts: Date.now() - 864e5, sg: [
    { t: 'sorov', name: 'Isitish', n: 3 }, { t: 'zanjir', name: 'Viktorina', n: 10, k: 'quiz' }, { t: 'kazus', name: 'Kazus muhokamasi', n: 12, txt: 'A. kechasi uyiga bostirib kirgan B.ga pichoq bilan hujum qildi. B. o‘zini himoya qilib, A.ga og‘ir tan jarohati yetkazdi.\nSavol: B.ning harakati zaruriy mudofaa chegarasidami?' },
    { t: 'taqdim', name: 'Taqdimot', n: 10, sl: [{ k: 't', h: 'Zaruriy mudofaa belgilari', txt: 'Tajovuz real, hozir sodir bo‘layotgan va ijtimoiy xavfli bo‘lishi kerak.' }, { k: 'q', q: 'Zaruriy mudofaa JKning qaysi moddasida?', o: ['37-modda', '38-modda', '39-modda'], c: 0 }] },
    { t: 'ovoz', name: 'Ovoz berish', n: 2, q: 'B. aybdormi?', o: ['Ha', 'Yo‘q'] }, { t: 'ochiq', name: 'Ochiq savol', n: 3, q: 'Mudofaa chegarasidan chiqish nima?' }, { t: 'uy', name: 'Uyga vazifa', n: 10 } ] },
];
const FANLAR = Object.entries(FAN_DEF).map(([id, f]) => {
  const T = topics(id);
  return { id, n: f.n, c: f.c?.[0], st: f.st, kurs: f.k, m: T.length, q: T.reduce((a, t) => a + (t.mc?.length || 0) + (t.tn?.length || 0), 0) };
});
const AK = [['ai-yurist', 'Yurist uchun sun’iy intellekt', 'Texnologiya'], ['shartnoma', 'Shartnoma', 'Biznes'], ['soliq', 'Soliq', 'Biznes'], ['sud-yuristi', 'Sud yuristi', 'Amaliyot'], ['kelajak-yuristi', 'Kelajak yuristi', 'Karyera']].map(([kod, nom, yonalish]) => ({ kod, nom, yonalish, turi: 'Doyse Akademiya', tayyor: kod !== 'soliq' }));
const stats = { n: { talaba: 18240, ustoz: 312, dars: 1460, javob: 2_140_000 }, p: { m: 49000, y: 390000, v: 149000 }, exam: '2027-03-15', fans: FANLAR };

const MQ = n =>
  Array.from({ length: n }, (_, i) => ({
    id: 'q' + i,
    t: 'm03',
    q: ['Jinoyat tarkibining majburiy belgilari qaysilar?', "Qasd qilish necha turga bo'linadi?", 'Jinoiy javobgarlik qaysi yoshdan boshlanadi (umumiy qoida)?', "Ishtirokchilik shakllariga nima kirmaydi?"][i % 4],
    o: [["Obyekt, obyektiv tomon, subyekt, subyektiv tomon", 'Faqat obyekt va subyekt', "Motiv va maqsad", 'Oqibat va sabab'], ["Ikki: to'g'ri va egri", 'Uch', "To'rt", 'Bitta'], ['16 yosh', '14 yosh', '18 yosh', '13 yosh'], ['Tashkilotchilik', 'Dalolatchilik', 'Yordamchilik', 'Yashirish (oldindan va\'da qilinmagan)']][i % 4],
    c: 0,
    e: "Jinoyat kodeksining tegishli moddasi bo'yicha to'g'ri javob birinchi variant.",
    s: 'JK, 20-modda',
  }));
let SERT_T = null;
const CHAT = [
  { id: 'm1', n: 'Malika', t: 'Salom! Ertangi sinov imtihoniga kim tayyor?', ts: Date.now() - 3600e3, me: 0 },
  { id: 'm2', n: 'Jasur', t: 'Men 54–62-moddalarni takrorlayapman 🙂', ts: Date.now() - 3000e3, me: 0 },
  { id: 'm3', n: 'Sardor', t: 'Men ham. Kechqurun blits o‘ynaymizmi?', ts: Date.now() - 1200e3, me: 1, o: 3, rx: [['👍', 2, 1]] },
  { id: 'm4', n: 'Malika', t: '', stk: 'olov', ts: Date.now() - 1100e3, me: 0, lk: { fr: 'fr_oltin', nc: '#c99400', un: 'Bilimdon' } },
  { id: 'm5', n: 'Jasur', t: 'Kim yordam beradi?', card: { k: 'q', t: 'Zaruriy mudofaa chegarasidan chiqish qaysi moddada?', o: ['JK 37', 'JK 38', 'JK 40', 'JK 41'] }, ts: Date.now() - 900e3, me: 0, q: { n: 'Sardor', t: 'Kechqurun blits o‘ynaymizmi?' } },
  { id: 'm6', n: 'Doyse', t: 'Malika «Oltin ramka» (Afsonaviy) bezagini oldi!', sys: 1, ts: Date.now() - 600e3, me: 0 },
  { id: 'm7', n: 'Jasur', t: '', duel: 'Dab12cd', ts: Date.now() - 300e3, me: 0 },
];
const DMX = [...CHAT.slice(0, 3), { id: 'm9', n: 'Sardor', t: 'Ertaga 9:00 da kutubxonada 👍', ts: Date.now() - 200e3, me: 1, o: 1 }];
const chatMock = b => (String(b.room).startsWith('f:') ? { ok: 1, list: DMX, seen: Date.now() - 100e3, canPin: 1 } : { ok: 1, list: CHAT, pin: CHAT[0], canPin: 1, modCost: 1 });
const SHOP = [
  { id: 'fr_oltin', n: 'Oltin ramka', p: 500, r: 'a', ic: '🖼️', cos: 'fr', cur: 't' },
  { id: 'nc_kok', n: 'Ko‘k ism', p: 120, r: 'n', ic: '🎨', cos: 'nc', cur: 't' },
  { id: 'un_bilimdon', n: '«Bilimdon» unvoni', p: 300, r: 'e', ic: '🏷️', cos: 'un', cur: 't' },
  { id: 'th_tun', n: 'Tungi mavzu', p: 80, r: 'o', ic: '🌙', cos: 'th', cur: 't' },
  // 17.12: Doysecha kiyimlari (dk)
  ...[['kozoynak', 90, 'o'], ['bolga', 180, 'n'], ['mantiya', 360, 'e'], ['toj', 2000, 'a'], ['babochka', 40, 'o'], ['gul', 50, 'o'], ['sharf', 80, 'o'], ['kepka', 100, 'o'], ['naushnik', 150, 'n'], ['portfel', 220, 'n'], ['detektiv', 300, 'e'], ['tarozi', 450, 'e']].map(([k, p, r]) => ({ id: 'dk_' + k, n: 'Doysecha: ' + k, p, r, ic: '📁', cos: 'dk', cur: 't' })),
];
const AQ = [
  { id: 7, type: 'single', stem: 'Quyidagilardan jismoniy shaxslar (a) va yuridik shaxslar (b) ni aniqlang. (Davlat va huquq asoslari, 8-sinf darsligi, 1–2-dars)', payload: { statements: ['1) O‘zbekiston Respublikasining fuqarolari', '2) maktablar', '3) fuqaroligi bo‘lmagan shaxslar', '4) quruvchi tashkilotlar', '5) boshqa davlatlarning fuqarolari', '6) xayriya jamg‘armalari'], options: ['(a) – 1, 5; (b) – 2, 3, 4, 6', '(a) – 1, 2, 5; (b) – 3, 4, 6', '(a) – 1, 3, 5; (b) – 2, 4, 6', '(a) – 3, 5; (b) – 1, 2, 4, 6'] } },
  { id: 1, type: 'single', stem: 'Jinoyat tarkibining nechta elementi bor?', payload: { options: ['2', '3', '4', '5'] } },
  { id: 2, type: 'multi', stem: 'Qaysilari subyektiv tomon belgilari?', payload: { options: ['Ayb', 'Motiv', 'Joy', 'Maqsad'] } },
  { id: 3, type: 'ordering', stem: 'Tartiblang', payload: { items: ['Tayyorgarlik', 'Suiqasd', 'Tamom bo‘lgan jinoyat'] } },
  { id: 4, type: 'matching', stem: 'Moslang', payload: { left: ['Obyekt', 'Subyekt'], right: ['Ijtimoiy munosabat', 'Shaxs'] } },
];
const APLUS = {
  'mashq.start': () => ({ ok: true, id: 901 }),
  'dars.read': () => ({ ok: 1 }),
  'dars.start': j => (j.id === 102 ? { ok: 0, reason: 'template' } : { ok: 1, id: j.id === 3 ? 902 : 901 }),
  'dars.join': () => ({ ok: 1, message: 'Chek admin tekshiruviga yuborildi.' }),
  'dars.tempo': j => ({ ok: 1, tempo: j.tempo }),
  'dars.payme': () => ({ ok: 1, url: 'https://checkout.paycom.uz/test' }),
  attempt: j => ({ ok: 1, attempt: { id: +j.id, mode: +j.id === 902 ? 'mock' : 'practice', question_ids: AQ.map(q => q.id), deadline_at: new Date(Date.now() + 5400e3).toISOString(), finished_at: +j.id === 903 ? 1 : null, correct_count: 3, scaled_score: 61, grade: 'B', breakdown: { byDoc: [{ title: 'Jinoyat kodeksi', earned: 8, max: 10 }, { title: 'JPK', earned: 4, max: 10 }] } }, questions: AQ, answers: [] }),
  answer: j => ({ ok: 1, correct: j.q === 1 ? (j.response.index === 2) : true, answer: j.q === 1 ? { index: 2 } : j.response, explanation: 'JK 16-modda: obyekt, obyektiv tomon, subyekt, subyektiv tomon.', sourceNote: 'JK 16-m.' }),
  finish: () => ({ ok: 1 }),
  'mock.save': () => ({ ok: 1 }),
  'mock.finish': () => ({ ok: 1 }),
};
const POST = {
  'web.kitob.och': b => ({ ok: 1, n: 170, m: 12, e: 1, s: 'x', belgi: '1234', id: b.id, narx: { nom: 'Davlat va huquq asoslari', pdf: 5000, rangli: 35000, 'oq-qora': 25000 } }),
  'web.kitob.buy': () => ({ ok: 1, id: 'B123456789', pending: 1, amount: 5000, karta: 'Karta: 8600 0000 0000 0001' }),
  'web.kitob.bosma': () => ({ ok: 1, id: 'P12345678', jami: 35000 }),
  'm6.fr': () => ({ ok: 1, list: [{ id: 7, name: 'Dilnoza Aliyeva', ini: 'DA', streak: 5, today: 1, xp: 1200, pair: 1 }, { id: 9, name: 'Jasur Karimov', ini: 'JK', streak: 0, today: 0, xp: 640 }] }),
  'y9.rooms': () => ({ ok: 1, rooms: [
    { room: '', title: 'Umumiy chat', last: { n: 'Sardor', t: CHAT.at(-1).t, ts: CHAT.at(-1).ts }, unread: 2 },
    { room: 'fan', title: 'Jinoyat huquqi · fan chati', last: { n: 'Aziz', t: '«Qasd» tushunchasini kim tushuntiradi?', ts: Date.now() - 900e3 }, unread: 4 },
    { room: 'g', title: '7-guruh', last: { n: 'Ustoz', t: 'Ertaga 21:00 da dars', ts: Date.now() - 7200e3 }, unread: 1 },
    { room: 't', title: 'Adolat jamoasi', last: null, unread: 0 },
    { room: 'f:a1', title: 'Malika R.', onl: 1, last: { n: 'Malika', t: 'Rahmat!', ts: Date.now() - 86400e3 * 2 }, unread: 0 },
    { room: 'f:c7', title: 'Aziza Q.', yangi: 1, last: { n: 'Aziza', t: 'Salom, 104-guruhdanman. Birga tayyorlanamizmi?', ts: Date.now() - 1800e3 }, unread: 1 },
  ] }),
  'ij.ping': () => ({ ok: 1 }),
  'ij.people': () => {
    const t = Date.now();
    const P = (id, n, o = {}) => ({ id, n, gr: '103', sabab: '', onl: false, t: 0, d: '', ...o });
    return {
      ok: 1,
      men: { id: 'me00000001', n: 'Sulton J.', h: 1, nt: 'Bugun JK 37–41 takror 📚' },
      notes: [P('a3', 'Dilnoza A.', { onl: true, t, d: 'Darsda', nt: 'Ertaga sinovga kim tayyor? 🙋‍♀️' }), P('b1', 'Otabek N.', { t: t - 3600e3, nt: 'Konstitutsiya 100% ✅' })],
      stories: [P('a1', 'Malika R.', { onl: true, t, d: 'Sertifikat testini ishlayapti', st: [{ u: '/rasm/kampus/imtihon.webp', t: 'Bugungi natijam 92% 🎉', ts: t - 3600e3 }] }), P('a5', 'Shahzoda M.', { onl: true, t, st: [{ u: '/rasm/kampus/kutubxona.webp', t: '', ts: t - 7200e3 }] })],
      jami: 37,
      onlayn: [
        P('a1', 'Malika R.', { onl: true, t, d: 'Sertifikat testini ishlayapti', sabab: '103-guruhdoshingiz' }),
        P('a2', 'Jasur K.', { onl: true, t, d: "O'yin o'ynayapti", sabab: "Do'stingiz" }),
        P('a3', 'Dilnoza A.', { onl: true, t, d: 'Darsda', sabab: '103-guruhdoshingiz' }),
        P('a4', 'Bekzod T.', { onl: true, t, d: '', sabab: 'Hozir onlayn' }),
        P('a5', 'Shahzoda M.', { onl: true, t, d: "Kitob o'qiyapti", sabab: 'Bu hafta faol · 420 ball' }),
      ],
      tavsiya: [
        P('a1', 'Malika R.', { onl: true, t, d: 'Sertifikat testini ishlayapti', sabab: '103-guruhdoshingiz' }),
        P('a3', 'Dilnoza A.', { onl: true, t, d: 'Darsda', sabab: '103-guruhdoshingiz' }),
        P('b1', 'Otabek N.', { t: t - 3600e3, sabab: '103-guruhdoshingiz' }),
        P('b2', 'Nilufar S.', { t: t - 7200e3, sabab: 'Bu hafta faol · 380 ball' }),
      ],
      dostlar: [P('a2', 'Jasur K.', { onl: true, t, d: "O'yin o'ynayapti", sabab: "Do'stingiz" })],
      lenta: [
        { id: 'a1', n: 'Malika R.', m: 'Sertifikat testini ishlayapti', ts: t - 120e3, onl: true },
        { id: 'a2', n: 'Jasur K.', m: "O'yin o'ynayapti", ts: t - 600e3, onl: true },
        { id: 'b1', n: 'Otabek N.', m: 'Bugun 48 ta savol ishladi · 81% to‘g‘ri', ts: t - 3600e3, akt: 1 },
        { id: 'a3', n: 'Dilnoza A.', m: 'Darsda', ts: t - 5400e3, onl: true },
        // M6 (13.12): bir odam bir necha marta — bitta qator bo'lishi kerak
        { id: 's1', n: 'Sabrina Husanova', m: "O'yin o'ynayapti", ts: t - 12 * 3600e3 },
        { id: 's1', n: 'Sabrina Husanova', m: 'Darsda', ts: t - 12 * 3600e3 - 60e3 },
        { id: 's1', n: 'Sabrina Husanova', m: "Kurs o'qiyapti", ts: t - 12 * 3600e3 - 120e3 },
      ],
    };
  },
  'ij.all': b => ({ ok: 1, list: Array.from({ length: 6 }, (_, i) => ({ id: 'a' + i, n: ['Madina Karimova', 'Jasur Toshev', 'Nodira Aliyeva', 'Bekzod Rahimov', 'Sevara Qodirova', 'Otabek Yusupov'][i], gr: '10' + (i % 5), sabab: '', onl: i < 2, t: Date.now() - i * 36e5, d: '' })), keyingi: b.o ? null : 30 }),
  'ij.find': b => ({ ok: 1, list: String(b.q).length > 1 ? [{ id: 'c1', n: 'Aziza ' + b.q, gr: '104', sabab: '', onl: false, t: Date.now() - 86400e3, d: '' }] : [] }),
  'ij.kim': () => ({ ok: 1, kim: { id: 'c1', n: 'Aziza Q.', onl: true, d: 'Darsda' } }),
  'ij.block': () => ({ ok: 1, on: 1 }),
  'ij.note': b => ({ ok: 1, nt: b.m || '' }),
  'ij.follow': b => ({ ok: 1, on: b.on ? 1 : 0 }),
  'ij.story': () => ({ ok: 1, st: [{ u: '/rasm/kampus/imtihon.webp', t: '', ts: Date.now() }] }),
  'ij.story.del': () => ({ ok: 1 }),
  'ij.story.rep': () => ({ ok: 1 }),
  'ij.profil': b => ({ ok: 1, p: { id: b.id, n: 'Dilnoza A.', gr: '103', onl: true, t: Date.now(), d: 'Darsda', nt: 'Ertaga sinovga kim tayyor? 🙋‍♀️', kz: 0, kuz: 48, kzn: 31, dost: 0, akt: { n: 612, ok: 498, kun: 21 } } }),
  'y9.chat': b => chatMock(b),
  'y9.react': b => chatMock(b),
  'y9.pin': () => ({ ok: 1, list: CHAT }),
  'y9.del': () => ({ ok: 1, list: CHAT }),
  'y9.report': () => ({ ok: 1 }),
  'y9.ntf': b => ({ ok: 1, on: b.on == null ? 1 : b.on }),
  'y9.shop': () => ({ ok: 1, yb: 315, items: [{ id: 'g1', n: 'Kitob: Qonunchilik to‘plami', d: 'Bosma nashr, yetkazib beriladi', p: 2500, q: 5 }, { id: 'g2', n: 'Doyse futbolkasi', p: 4000, q: 2 }, { id: 'g0', n: 'iPad (bosh sovrin)', p: 0, q: 1, grand: 1 }], orders: [{ id: 'o1', item: 'Doyse daftari', st: 'new' }], season: { name: 'Qish poygasi', until: Date.now() + 9 * 864e5, top: [{ name: 'Malika R.', yb: 940 }, { name: 'Jasur T.', yb: 720 }, { name: 'Sardor A.', yb: 315, me: 1 }], mine: 315, place: 3 }, packs: [{ k: '300', n: 300, p: 9000, b: 50 }, { k: '1k', n: 1000, p: 25000 }, { k: '5k', n: 5000, p: 99000 }, { k: '12k', n: 12000, p: 199000 }] }),
  'y9.hist': () => ({ ok: 1, list: [{ w: 'Bugungi vazifa', n: 10, t: Date.now() - 3600e3 }, { w: 'Duel g‘alabasi', n: 10, t: Date.now() - 86400e3 }, { w: 'Ko‘k ism', n: -120, t: Date.now() - 2 * 86400e3 }], quiz: 42 }),
  'y9.buy': () => ({ ok: 1, yb: 215 }),
  'y9.gift': () => ({ ok: 1, yb: 295 }),
  'y9.coin.buy': () => ({ ok: 1, url: 'https://checkout.paycom.uz/test' }),
  'y9.ann': () => ({ ok: 1, list: [{ n: 'Malika R.', item: 'Oltin ramka', r: 'a', ts: Date.now() - 600e3 }, { n: 'Bekzod', item: '«Bilimdon» unvoni', r: 'e', ts: Date.now() - 86400e3 }] }),
  'bz.list': () => ({ ok: 1, list: [{ id: 'b1', item: 'nc_kok', n: 'Ko‘k ism', p: 100, r: 'n', ic: '🎨', seller: 'Jasur' }], mine: [] }),
  'au.list': () => ({ ok: 1, list: [{ id: 'a1', n: 'Afsonaviy ramka', ic: '🖼️', r: 'a', bid: 650, by: 'Malika', ends: Date.now() + 5 * 3600e3, doyse: 1 }] }),
  'au.mine': () => ({ ok: 1, list: [] }),
  'shop.buy': () => ({ ok: 1, coins: 195 }),
  'shop.equip': () => ({ ok: 1 }),
  'live.ulov': () => ({ ok: 1, u: 'raketa' }),
  'y8.pas': () => ({ ok: 1, code: 'DY4821' }),
  'mur.list': () => ({ ok: 1, list: [{ k: 'u', t: 'Salom, to‘lov o‘tmadi', ts: Date.now() - 7200e3 }, { k: 'a', t: 'Assalomu alaykum! Chekni yuboring, tekshiramiz.', ts: Date.now() - 3600e3 }] }),
  'mur.send': () => ({ ok: 1 }),
  'web.dars.ai': () => ({ ok: 1, title: 'Zaruriy mudofaa: amaliy dars', sg: [{ t: 'sorov', name: "Kirish so'rovi", n: 3 }, { t: 'zanjir', k: 'quiz', name: 'Viktorina', n: 10 }, { t: 'kazus', name: 'Kazus', n: 12 }, { t: 'sorov', name: 'Yakuniy savol', n: 3 }, { t: 'uy', name: 'Uyga vazifa', n: 10 }], paid: 100 }),
  'duel.new': () => ({ ok: 1, id: 'Dab12cd' }),
  'y9.say': b => (CHAT.push({ id: 'm' + (CHAT.length + 1), n: 'Sardor', t: String(b.t || ''), ts: Date.now(), me: 1 }), { ok: 1, list: CHAT }),
  'web.ak.save': () => ({ ok: 1 }),
  'web.ak.final': () => ({ ok: 1, ball: 85 }),
  'web.ak.dars': () => ({ err: 'lock' }),
  'web.ak.me': () => ({ ok: 1, daraja: { asosiy: { n: 'Asosiy', narx: 149000, t: 'Barcha darslar, testlar va sertifikat' }, optimal: { n: 'Optimal', narx: 249000, t: 'Asosiy + amaliy topshiriqlarni ustoz tekshiradi' }, ekspert: { n: 'Ekspert', narx: 449000, t: 'Optimal + ustoz bilan shaxsiy sessiya' } } }),
  'web.ak.buy': () => ({ ok: 1, url: 'https://checkout.paycom.uz/test' }),
  'web.ak.prog': () => ({ ok: 1, p: { 'ai-yurist': { m1d1: 90, m1d2: 80 } }, f: {}, c: {}, r: [] }),
  // 17.12: SOXTA_ISM1=1 — ism-familiya hali tasdiqlanmagan (majburiy oyna); botdagi «Brauzerda davom etish» (#wo=) havolasi
  'web.fans': () => (ROL === 'mehmon' ? { err: 'auth' } : { ok: 1, name: ISM1 ? 'Sardor 🔥' : 'Sardor Aliyev', ism1: ISM1 ? 1 : 0, prem: process.env.SOXTA_LIMIT === '1' ? 0 : 1, my: [{ fan: 'jh' }, { fan: 'fh' }], last: 'jh', staff: ROL === 'ustoz', pref: globalThis.PREF || null }),
  'web.fio': b => ((ISM1 = 0), { ok: 1, name: String(b.name || '') }),
  'web.login.start': () => ({ ok: 1, code: 'abcdefgh23', k: 'k'.repeat(24), num: 482193, bot: 'doyse_uz_bot' }),
  'web.login.poll': () => ({ ok: 1, wait: 1 }),
  'web.login.once': b => (/^[a-z0-9]{32}$/.test(String(b.t || '')) ? { ok: 1, token: 'w'.repeat(32), name: 'Sardor' } : { err: 'expired' }),
  // 17.12: sayt ⇄ mini app sozlamalari (xotirada)
  'web.pref': j => ((globalThis.PREF = { v: { ...(globalThis.PREF?.v || {}), ...j.v }, ts: Date.now() }), { ok: 1, ts: globalThis.PREF.ts }),
  'web.use': () => ({ ok: 1, stok: 'S' }),
  'web.who': () => ({ ok: 1, name: 'Sardor Aliyev', creator: ROL === 'ustoz' || ROL === 'admin', staff: false, admin: ROL === 'admin', groups: [{ id: 'g1', n: 'A+ 3-guruh' }] }),
  // 17.12: Doysecha pet o'yinlari (PET_MS — taymerni sinash uchun qisqa)
  'pet.savol': () => ({ ok: 1, id: 'jh:m01:tn:0', q: 'Jinoyat qonuni orqaga qaytish kuchiga ega bo‘lishi mumkin, agar u qilmishning jinoiyligini bekor qilsa.', o: ['To‘g‘ri', 'Noto‘g‘ri'], fan: 'jh', mavzu: 'Jinoyat qonuni', coin: 1 }),
  'pet.javob': b => ({ ok: 1, togri: Number(b.j) === 0, c: 0, e: 'JK 13-modda: qilmishning jinoiyligini bekor qiluvchi qonun orqaga qaytadi.', coin: Number(b.j) === 0 ? 1 : 0 }),
  'pet.taymer': b => (b.amal === 'boshla' ? { ok: 1, ms: Number(process.env.PET_MS) || 25 * 60e3, coin: 5 } : b.amal === 'tugat' ? { ok: 1, coin: 5 } : { ok: 1 }),
  'pet.tugilgan': b => ({ ok: 1, md: b.md || '' }),
  'pet.sovga': () => ({ ok: 1, bugun: true, coin: 20 }),
  'pet.ovqat': (() => { let n = 0; return () => (++n > 3 ? { err: 'toq' } : { ok: 1, coins: 250 - n * 5, qoldi: 3 - n }); })(),
  'v33.home': () => ({ ok: 1, xp: 4820, coins: 315, streak: { streak: 12, today: 8 }, dt: { n: 20, answered: 8 }, shop: SHOP, fr: 'fr_oltin', ul: 'ul_raketa', own: ['nc_kok', 'fr_oltin', 'ul_raketa', 'ul_velosiped', 'ul_ot', 'dk_kepka', 'dk_babochka'], dk: 'dk_kepka', lk: { fr: 'fr_oltin' } }),
  'me.stats': () => ({ ok: 1, place: 87, gplace: 2, total: 1840, correct: 1422, best: 21, wk: 640, rank: { name: 'Kumush', next: { name: 'Oltin', at: 6000 } }, badges: [{ b: 'f', name: 'Birinchi qadam' }] }),
  // 12.12: Notes / GIPER / qonun o'yini (namunaviy — haqiqiy matn R2 va D1 da)
  'sert.note': b => (['konst', 'darslik-8-1-2', 'darslik-9-1'].includes(b.m) ? { ok: 1, html: '<h2>' + b.m + ' — konspekt (namuna)</h2><p>Haqiqiy konspekt R2 «notes/' + b.m + '.html» dan keladi.</p>' } : { ok: 1, locked: 1, html: '<h2>' + b.m + '</h2><p>Boshlanishi…</p>' }),
  'sert.giper': b => (Number(b.n) === 1 ? { ok: 1, html: '<h2>1-kun (namuna)</h2><p>GIPER materiali R2 dan keladi.</p>' } : { err: 'premium' }),
  'sert.set': () => ({ ok: 1, title: 'Konstitutsiya', q: MQ(8).map(x => ({ q: x.q, o: x.o, c: 0, e: x.e, s: x.s })), p: [['Prezident', 'Davlat rahbari'], ['Senat', 'Yuqori palata'], ['Oliy Majlis', 'Parlament']], t: [], w: [] }),
  'sert.home': () => ({ ok: 1, bestRasmiy: 72, kirgan: 1, rasmiy: { y1: 32, y2: 3, o: 10, vaqt: 5400, variant: 40 }, variantlar: { 1: 67, 2: 80, 3: 44 }, qonunlar: [{ id: 'kons', n: 1, nom: 'Konstitutsiya', bolim: 2, lex: 'https://lex.uz/docs/6445145', soni: { y1: 40, y2: 30, o: 70 }, best: 82 }, { id: 'bayroq', n: 2, nom: 'Davlat bayrog‘i to‘g‘risida', bolim: 2, soni: { y1: 20, y2: 5, o: 10 }, best: null }, { id: 'jk', n: 13, nom: 'Jinoyat kodeksi', bolim: 3, lex: 'https://lex.uz/docs/111453', soni: { y1: 60, y2: 40, o: 100 }, best: 64 }] }),
  'sert.test': b => {
    if (process.env.SOXTA_LIMIT === '1' && !b.mashq && b.tur !== 'chemp') return { err: 'limit', max: 1 }; // 21.12: kuniga 1 bepul test tugagan
    const n = b.tur === 'rasmiy' || b.tur === 'chemp' ? 45 : 18;
    const sv = Array.from({ length: n }, (_, i) => {
      const t760 = n === 45,
        o = t760 ? i >= 35 : i % 9 === 8,
        y2 = t760 ? i >= 32 && i < 35 : i % 7 === 3;
      if (y2 && t760) return { i, tur: 'y2', q: `${i + 1}. Vaziyat: Malika xususiy korxonaga ishga kirmoqchi. To'g'ri xulosani aniqlang.`, o: ['A javob', 'B javob', 'C javob', 'D javob', 'E javob', 'F javob'] };
      return { i, tur: o ? 'o' : y2 ? 'y2' : 'y1', q: o ? `${i + 1}. Konstitutsiyaning qaysi moddasi so'z erkinligini kafolatlaydi? (raqam bilan)` : `${i + 1}. O'zbekiston Respublikasi Konstitutsiyasiga ko'ra, quyidagilardan qaysi biri Oliy Majlis palatalarining birgalikdagi vakolatiga kiradi?`, o: o ? null : ["Konstitutsiyaga o'zgartish kiritish", 'Hukumatni tuzish', "Sudyalarni lavozimga tayinlash", 'Prokurorni saylash'] };
    });
    // 18.12: raqamlangan fikrli savol namunasi (bazadagi Senat savoli kabi)
    sv[0] = { i: 0, tur: 'y1', q: 'Quyidagilardan qaysilari Senatning mutlaq vakolatlariga kiradi?\n1) Prezidentning taqdimiga binoan Vazirlar Mahkamasi a’zoligiga nomzodlarni ko‘rib chiqish va ma’qullash\n2) Prezidentning taqdimiga binoan Markaziy bank boshqaruvi raisini tayinlash va lavozimidan ozod etish\n3) Prezidentning taqdimiga binoan amnistiya to‘g‘risidagi hujjatlarni qabul qilish\n4) Vazirlar Mahkamasining taqdimiga binoan Davlat byudjetini qabul qilish\n5) mahalliy vakillik organlarining qonunchilikka mos bo‘lmagan qarorlarini bekor qilish\n(“O‘zbekiston Respublikasi Oliy Majlisining Senati to‘g‘risida”gi Konstitutsiyaviy qonunning 9-moddasi)', o: ['1, 2, 4', '2, 3, 5', '1, 3, 5', '3, 4, 5'] };
    if (n !== 45) sv[2] = { i: 2, tur: 'y2', q: 'Quyidagilardan jismoniy shaxslar (a) va yuridik shaxslar (b) ni aniqlang.\n1) O‘zbekiston Respublikasining fuqarolari\n2) maktablar\n3) fuqaroligi bo‘lmagan shaxslar\n4) quruvchi tashkilotlar\n5) boshqa davlatlarning fuqarolari\n6) xayriya jamg‘armalari', o: ['(a) – 1, 5; (b) – 2, 3, 4, 6', '(a) – 1, 2, 5; (b) – 3, 4, 6', '(a) – 1, 3, 5; (b) – 2, 4, 6', '(a) – 3, 5; (b) – 1, 2, 4, 6'] };
    SERT_T = sv;
    return { ok: 1, id: 'u1', vaqt: b.tur === 'rasmiy' ? 5400 : n * 60, title: b.variant ? b.variant + '-variant' : b.tur === 'rasmiy' ? 'Rasmiy formatdagi sinov' : 'Konstitutsiya', savollar: sv };
  },
  'sert.saqla': () => ({ ok: 1 }),
  'sert.check': b => ({ ok: b.j === 1 ? 1 : 0, c: 1, e: '9-modda: Markaziy bank raisini tayinlash, amnistiya va mahalliy vakillik organlari qarorlarini bekor qilish — Senatning mutlaq vakolatlari.', s: 'Senat to‘g‘risidagi Konstitutsiyaviy qonun, 9-modda' }),
  'sert.finish': b => {
    const res = (SERT_T || []).map((s, i) => {
      const a = b.javoblar?.[i];
      if (s.tur === 'o') { const ok = String(a || '').trim() === '33'; return { i, tur: 'o', ok: ok ? 1 : 0, javob: '33-modda', sizniki: a || '', e: "Har kim fikrlash, so'z va e'tiqod erkinligi huquqiga ega.", s: 'Konstitutsiya, 33-modda' }; }
      return { i, tur: s.tur, ok: a === 0 ? 1 : 0, c: 0, javob: s.o[0], e: "Konstitutsiyaga o'zgartish kiritish palatalarning birgalikdagi vakolatidir.", s: 'Konstitutsiya, 93-modda' };
    });
    const tur = {};
    for (const x of res) { const t = (tur[x.tur] ||= { togri: 0, jami: 0 }); t.jami++; if (x.ok) t.togri++; }
    const togri = res.filter(x => x.ok).length;
    return { ok: 1, togri, jami: res.length, tur, res, kech: 0, xp: 2 * togri, coin: togri };
  },
  'dt.get': () => ({ ok: 1, d: '2026-12-11', qs: MQ(5), a: [null, null, null, null, null], done: 0 }),
  'dt.ans': b => ({ ok: 1, a: [], right: 3, ...(b.ans ? { done: 1, res: { coins: 15, streak: 13 } } : {}) }),
  'blitz.start': b => ({ ok: 1, sec: b.sprint ? 180 : 25, qs: MQ(b.sprint ? 20 : 10), sid: 'bz1' }),
  'blitz.done': () => ({ ok: 1, n: 10, right: 7 }),
  'diag.start': () => ({ ok: 1, qs: MQ(12) }),
  'diag.finish': () => ({ ok: 1, n: 12, ok_: 8, pct: 67, level: 'B', weak: [{ t: 'm03', name: 'Jinoyat tarkibi' }, { t: 'm07', name: 'Ishtirokchilik' }] }),
  'smart.start': () => ({ ok: 1, qs: MQ(10).map((q, i) => ({ ...q, why: i < 2 ? 'x' : i < 5 ? 'w' : undefined })) }),
  'sert.xk': () => ({ ok: 1, qs: MQ(10) }),
  'xk.due': () => ({ ok: 1, qs: MQ(6) }),
  'xk.ans': () => ({ ok: 1, n: 2 }),
  'act.add': () => ({ ok: 1 }),
  'weak.ans': () => ({ ok: 1 }),
  'sim.start': () => ({ ok: 1, n: 12, min: 60, qs: MQ(12).map(({ c, e, ...q }) => q) }),
  'sim.finish': b => { const a = b.ans || []; const rev = MQ(12).map((q, i) => ({ id: q.id, c: 0, a: a[i] ?? null, e: q.e, s: q.s })); const right = rev.filter(x => x.a === 0).length; const pct = Math.round((right * 100) / 12); return { ok: 1, n: 12, right, pct, grade: pct >= 86 ? 5 : pct >= 71 ? 4 : pct >= 56 ? 3 : 2, gname: pct >= 86 ? 'a’lo' : pct >= 71 ? 'yaxshi' : pct >= 56 ? 'qoniqarli' : 'qoniqarsiz', late: 0, cert: pct >= 71 ? 'XAB12CD34' : undefined, rev }; },
  cards: () => ({ ok: 1, fan: 'jh', cards: [{ t: 'm01', f: 'Jinoyat qonuni', b: 'Jinoyat kodeksi — jinoiy javobgarlik asoslari va jazolarni belgilovchi yagona qonun.', a: '1' }, { t: 'm01', f: 'Qonunning orqaga qaytish kuchi', b: 'Qilmishning jinoiyligini bekor qiluvchi yoki jazoni yengillashtiruvchi qonun orqaga qaytish kuchiga ega.', a: '13' }, { t: 'm03', f: 'Jinoyat tarkibi', b: 'Obyekt, obyektiv tomon, subyekt va subyektiv tomon.', s: 'Darslik, 3-mavzu' }, { t: 'm09', f: 'Zaruriy mudofaa', b: 'Tajovuzdan himoyalanishda tajovuzchiga zarar yetkazish, agar chegaradan chetga chiqilmagan bo‘lsa — jinoyat emas.', a: '37' }] }),
  'm6.duel.rand': () => ({ ok: 1, id: 'R1', fan: 'jh', opp: { name: 'Dilnoza A.', ini: 'DA', xp: 1200, ok: 6 }, qs: MQ(10), per: 12 }),
  'm6.duel.rand.done': b => { const me = (b.ans || []).filter(x => x === 0).length; return { ok: 1, win: me > 6 ? 1 : 0, coin: me > 6 ? 5 : 0, me, opp: 6 }; },
  'duel.mine': () => ({ ok: 1, list: [{ id: 'D1', vs: 'Jasur T.', st: 'end', ts: Date.now() - 864e5 }, { id: 'D2', vs: '', st: 'wait', ts: Date.now() - 3600e3 }] }),
  'duel.new': () => ({ ok: 1, id: 'D2', link: 'https://t.me/doyse_uz_bot?startapp=duel_D2' }),
  'duel.state': b => b.id === 'D2' ? { ok: 1, me: 'a', st: 'wait', a: { name: 'Siz', n: 0, s: 0 }, b: null, now: Date.now(), per: 12, n: 10 } : b.id === 'D1' ? { ok: 1, me: 'a', st: 'end', a: { name: 'Siz', n: 10, s: 7 }, b: { name: 'Jasur T.', n: 10, s: 5 }, now: Date.now(), per: 12, n: 10, res: { a: 7, b: 5, win: 'a' }, elo: 1024 } : { ok: 1, me: 'a', st: 'run', a: { name: 'Siz', n: 0, s: 0 }, b: { name: 'Jasur T.', n: 2, s: 1 }, t0: (globalThis.T0 ||= Date.now() + 3000), now: Date.now(), per: 12, n: 10, qs: MQ(10).map(({ c, e, ...q }) => q) },
  'duel.ans': () => ({ ok: 1, right: 1, c: 0 }),
  'duel.cancel': () => ({ ok: 1 }),
  'web.kz.baho': () => ({ ok: 1, jami: 72, umumiy: 'Masala to‘g‘ri qo‘yilgan, qoida aniq. Qo‘llashda ikkinchi zarbani alohida tahlil qiling.', parts: [{ k: 'masala', ball: 22, izoh: 'Aniq.' }, { k: 'qoida', ball: 20, izoh: 'JK 37-modda to‘g‘ri.' }, { k: 'qollash', ball: 14, izoh: 'Ikkinchi zarba tahlili yetarli emas.' }, { k: 'xulosa', ball: 16, izoh: 'Malaka to‘g‘ri, asos qisqa.' }] }),
  'contest.get': () => ({ ok: 1, cid: 'C1', st: 'open', open: Date.now() - 3600e3, close: Date.now() + 7200e3, now: Date.now(), n: 22, min: 16, fmt: 'aralash', nfmt: 'klassik', my: null, t0: Date.now(), qs: [{ k: 'mc', q: 'Jinoiy javobgarlik qaysi yoshdan boshlanadi (umumiy qoida)?', o: ['16 yosh', '14 yosh', '18 yosh', '13 yosh'] }, { k: 'ts', ttl: 'Jinoyat turlari', q: 'Qasddan odam o‘ldirish', o: ['Ijtimoiy xavfi katta bo‘lmagan', 'Og‘ir', 'O‘ta og‘ir', 'Unchalik og‘ir bo‘lmagan'] }, { k: 'jf', ttl: 'Modda va mazmun', L: ['JK 37', 'JK 38', 'JK 97', 'JK 104'], R: ['Qasddan odam o‘ldirish', 'Zaruriy mudofaa', 'Badanga og‘ir shikast', 'Oxirgi zarurat'] }] }),
  // 18.12: chempionat sahifasi — SOXTA_CHM=soon|bugun|open
  'contest.hall': () => {
    const t = Date.now(), H = process.env.SOXTA_CHM || 'soon';
    const T = (...L) => L.map(([name, score, ms]) => ({ name, gr: '', score, ms }));
    const w = (d, list) => ({ d, open: Date.parse(d + 'T15:00:00Z'), list });
    const weeks = [
      w('2026-12-13', [{ cid: 'chemp20261213', fan: 'sert', nom: 'A+ Sertifikat', k: 27, n: 45, top: T(['Sabrina Husanova', 41, 3810000], ['Abdumannonov Dilshod', 18, 402000], ['Samandar Qosimov', 18, 455000], ['Ilyasova Azima', 17, 300000], ['Shodiyev Umidjon', 16, 500000], ['Normatova Odina', 15, 420000], ['Artur Bakarov', 15, 600000], ['Davlatboyev Sarvarbek', 14, 380000], ['Raimjonova Durdonaxon', 13, 610000], ['Mr Bekali', 12, 700000]) }, { cid: 'c2026-12-13_dhn', fan: 'dhn', nom: 'Davlat va huquq nazariyasi', k: 6, n: 20, top: T(['Xakimov Jonibek', 17, 377000], ['Qurbonov Furqat', 13, 368000]) }]),
      w('2026-12-06', [{ cid: 'c2026-12-06', fan: 'jh', nom: 'Jinoyat huquqi', k: 21, n: 20, top: T(['Abdumannonov Dilshod', 18, 586000], ['Yupiterlik Erkinova', 16, 309000], ['Samandar Qosimov', 16, 813000]) }]),
      w('2026-11-29', [{ cid: 'chemp2911', fan: 'sert', nom: 'A+ Sertifikat', k: 13, n: 45, top: T(['Ilyasova Azima', 25, 818000], ['Artur Bakarov', 12, 303000], ['Xoʻjaqulov Nurbek', 12, 701000]) }]),
      w('2026-11-22', [{ cid: 'c2026-11-22', fan: 'jh', nom: 'Jinoyat huquqi', k: 24, n: 20, top: T(['Ziyayev Shavkat', 18, 552000], ['Axmedova Amira', 16, 554000]) }]),
    ];
    const c = weeks[0].list[0];
    const open = H === 'open' ? t - 300e3 : H === 'bugun' ? t + 3 * 3600e3 + 125e3 : Date.parse('2026-12-20T15:00:00Z') > t ? Date.parse('2026-12-20T15:00:00Z') : t + 2 * 864e5 + 5 * 3600e3 + 61e3;
    return { ok: 1, now: t, st: H === 'open' ? 'open' : 'soon', cid: 'chemp20261220', open, close: H === 'open' ? t + 85 * 60e3 : open + 90 * 60e3, min: 90, n: 45, fmt: 'sert', my: { k: 'chemp20261213', togri: 33, jami: 45, orin: 4 }, ...(H === 'open' ? { cnt: 143 } : {}), weeks, champ: { ...c.top[0], n: c.n, k: c.k, d: weeks[0].d, fan: 'jh', nom: c.nom } };
  },
  'contest.submit': () => ({ ok: 1, score: 2.5, n: 4, ms: 312000, ex: 0 }),
  // L7: doska sinovi uchun o'yinchilar
  ...((globalThis.ISMLAR = ['Jasur T.', 'Malika R.', 'Sardor', 'Bekzod', 'Dilnoza A.', 'Aziz', 'Madina', 'Shahzod', 'Nilufar', 'Otabek', 'Kamola', 'Javohir', 'Sevara', 'Bobur', 'Zarina', 'Umid', 'Feruza', 'Doniyor', 'Laylo', 'Ulug‘bek']), {}),
  'web.live.new': b => ({ ok: 1, code: b.chain ? '222222' : '482913' }),
  'web.live.soni': () => ({ ok: 1, n: Number(process.env.SOXTA_DARSDA ?? 32) }),
  'kvota.ol': (b) => ({ ok: 1, n: Number(b?.n) || 10, qoldi: 10 }),
  'kvota.holat': () => ({ ok: 1, qoldi: process.env.SOXTA_LIMIT === '1' ? 0 : 10, max: 20 }),
  'web.ev': () => ({ ok: 1 }),
  'web.bahor.test': () => ({ ok: 1, nom: {}, qs: [
    { id: 'q12166', t: 'Huquq nazariyasi', r: 1, q: 'Biror bir mamlakat ichida amalga oshiriladigan funksiyalar davlatning ichki funksiyalari hisoblanadi. Quyidagilardan davlatning iqtisodiy (a) va ijtimoiy (b) sohadagi ichki funksiyalarini aniqlang.', k: '', b: ['1) iqtisodiy siyosatni ishlab chiqish va iqtisodiyotga ta’sir o‘tkazish;', '2) mulk daxlsizligini ta’minlash;', '3) aholining yordamga muhtoj qismini himoyalash;', '4) pul aylanmasi ustidan nazorat;', '5) aholini ijtimoiy ne’matlar bilan ta’minlash;', '6) bozor munosabatlarining huquqiy asoslari va narx siyosatini yo‘lga qo‘yish.'], o: ['a-1, 6; b-2, 5', 'a-1, 6; b-3, 5', 'a-1, 4; b-2, 3', 'a-3, 5; b-2, 4'], c: 1 },
    { id: 'q10908', t: 'Jinoyat Kodeksi', r: 1, q: 'Ushbu moddaning ajratib ko‘rsatilgan qismi huquq normasining qaysi tarkibiy qismi (elementi)ga oid?', k: 'Jinoyat kodeksi, 148-modda: Bila turib, g‘ayriqonuniy ravishda ishdan bo‘shatish, shunday qilmishlar uchun ma’muriy jazo qo‘llanilganidan keyin sodir etilsa, bazaviy hisoblash miqdorining yigirma besh baravarigacha miqdorda jarima yoki uch yilgacha muayyan huquqdan mahrum qilish yoki uch yilgacha axloq tuzatish ishlari bilan jazolanadi.', b: [], o: ['dispozitsiya', 'gipoteza', 'promulgatsiya', 'sanksiya'], c: 3 },
    { id: 'q10923', t: 'Oila kodeksi', q: 'Ota-ona hamda bolalarning aliment huquqi va majburiyatlariga oid noto‘g‘ri ma’lumotni aniqlang. (Oila kodeksi, 96-, 98-, 99-, 110-moddalar, 2026-yil 1-avgust holatiga ko‘ra)', k: '', b: [], o: ['ota-ona voyaga yetmagan bolalariga ta’minot berish uchun aliment to‘lash tartibini o‘zaro kelishgan holda belgilashga haqlidirlar', 'voyaga yetgan, mehnatga layoqatli bolalardan undiriladigan aliment miqdori sud tomonidan qat’iy pul summasida belgilanadi', 'mehnatga layoqatsiz, yordamga muhtoj voyaga yetgan bolalar ota-onadan ta’minot olish huquqiga ega', 'aliment faqat sud qarori bilan undirilishi mumkin'], c: 3 },
    { id: 'q10924', t: 'Fuqarolik kodeksi', q: 'Vorislik huquqiga oid to‘g‘ri ma’lumotlarni aniqlang. (O‘zbekiston Respublikasi Fuqarolik kodeksi, 1151–1153-moddalar, 2026-yil 1-avgust holatiga ko‘ra)', k: '', b: ['1) agar hozir bo‘lmagan merosxo‘r xabar qilingan paytdan e’tiboran olti oy ichida qolgan merosxo‘rlarni merosni taqsimlash haqidagi kelishuvdan xabardor qilmasa, u bu kelishuvga rozi deb hisoblanadi;', '2) meros mol-mulkni taqsimlash merosxo‘rlarning kelishuviga binoan amalga oshiriladi;', '3) homilador ayol merosxo‘r bo‘lsa, meros taqsimoti bola tug‘ilgunga qadar to‘xtatilmaydi;', '4) merosxo‘rlar o‘rtasida kelishuvga erishilmasa, nizo sud tartibida hal qilinadi.'], o: ['3, 4', '2, 4', '1, 2', '1, 3'], c: 1 },
    { id: 'q10938', t: 'Mehnat kodeksi', q: 'Shtat qisqarishi munosabati bilan mehnat shartnomasini bekor qilish niyati haqida ish beruvchi xodimni kamida qancha vaqt oldin yozma ravishda ogohlantirishi shart? (Mehnat kodeksi, 2026-yil 1-avgust holatiga ko‘ra)', k: '', b: [], o: ['bir oy', 'ikki hafta', 'uch kun', 'ikki oy'], c: 3 },
  ] }),
  'live.join': () => ({ ok: 1, pid: 'p' + Math.random().toString(36).slice(2, 8), title: 'Zaruriy mudofaa' }),
  'live.state': b => {
    if (b.code === '000000') { globalThis.LB ||= Date.now(); const k = Math.min(ISMLAR.length, Math.floor((Date.now() - LB) / 700)); return { ok: 1, title: 'Zaruriy mudofaa', ph: 'lobby', i: 0, n: 10, board: ISMLAR.slice(0, k).map(n => ({ n, s: 0, ok: 0, no: 0 })) }; }
    if (/^90\d{4}$/.test(b.code)) { const K = ['quiz', 'juft', 'xot', 'tas', 'ana', 'mill', 'mole', 'bal', 'plane', 'maze', 'hang', 'ord', 'norma', 'gold', 'race', 'byuro', 'tower', 'fish', 'court', 'surv', 'yol', 'dalil', 'kodeks'][+b.code.slice(4) % 23]; return { ok: 1, title: 'Zaruriy mudofaa', mode: 'chain', ph: 'play', st: 0, chain: [{ k: K, n: 8 }], board: ISMLAR.slice(0, 9).map((n, j) => ({ n, s: 900 - j * 90, h: 8 - (j % 8), so: Math.max(0, 7 - j), d: j === 0 ? 1 : 0 })) }; }
    // 16.12: o'yin ichidagi variantlar — 71<o'yin 0 bal,1 race,2 plane,3 fish,4 yol,5 mole,6 maze,7 gold,8 tower><0 savol,1 javob ochilgan>0
    // 17.12: 72<NN qolgan 14 o'yin: 00 quiz … 13 ord><0/1 ochilgan><0/1 uzun javob>
    // 22.12: o'z tezligida (doskada 3D poyga): 730000 Labirint, 731000 Qal'a — o'quvchilar har xil tezlikda oldinga
    if (/^73\d{4}$/.test(b.code)) { globalThis.L73 ||= Date.now(); const e = (Date.now() - L73) / 1000; const sc = b.code[2] === '1' ? 'minora' : 'maze'; const n = 10; const N = +b.code.slice(3, 5) || 14; return { ok: 1, title: 'Jinoiy javobgarlikdan ozod qilish', sc, ph: 'q', i: 0, n, ends: L73 + 300000, o: { rj: 'self', tm: 0 }, q: { q: 'O‘z tezligida', o: ['A', 'B', 'C', 'D'] }, me: { s: 0, a: null }, board: ISMLAR.slice(0, N).map((nm, j) => { const i = Math.min(n, Math.floor(2 + e * (0.12 + ((j * 37) % 11) / 40))); const ok = Math.max(0, i - (j % 3)); return { n: nm, i, ok, no: i - ok, s: ok * 100 + (j % 5) * 7 }; }).sort((a, c) => c.s - a.s) }; }
    if (/^72\d{4}$/.test(b.code)) b = { ...b, code: '71' + b.code[4] + b.code[4] + b.code[5] + '0', k72: ['quiz', 'mill', 'norma', 'byuro', 'court', 'surv', 'dalil', 'kodeks', 'juft', 'xot', 'tas', 'ana', 'hang', 'ord'][+b.code.slice(2, 4) % 14] };
    if (/^71\d{4}$/.test(b.code)) { const k = b.k72 || ['bal', 'race', 'plane', 'fish', 'yol', 'mole', 'maze', 'gold', 'tower'][+b.code[2] % 9]; const rev = b.code[3] === '1'; globalThis.L71 ||= Date.now(); return { ok: 1, title: 'Jinoiy javobgarlikdan ozod qilish', sc: k, ph: rev ? 'rev' : 'q', i: 6, n: 8, ends: L71 + 30000, o: { tm: 30 }, q: { q: 'JK 64-modda 5-qism: ijtimoiy xavfi katta bo‘lmagan jinoyatda mutlaq chegara necha yil?', o: b.code[4] === '1' ? ['Shaxs o‘zga mulkni egallagan paytdan', 'Mulk sotilganda', 'Jinoyat fosh bo‘lganda, tergovchi ishni qo‘zg‘atgan kundan boshlab', '5 yil'] : ['8 yil', '10 yil', '25 yil', '5 yil'], ...(rev ? { c: 1, e: 'JK 64-modda, 5-qism.' } : {}) }, ...(rev ? { dist: [3, 14, 2, 1] } : {}), me: { s: 0, a: null }, board: ISMLAR.slice(0, 8).map((n, j) => ({ n, s: 900 - j * 80, ok: 5, no: 1, ...(b.code[5] === '1' && j % 3 !== 2 ? { u: ['ajdar', 'raketa', 'mototsikl', 'ot', 'tank', 'vertolyot', 'delfin', 'velosiped'][j] } : {}) })) }; }
    if (b.code === '666666') return { ok: 1, title: 'Zaruriy mudofaa', mode: 'chain', ph: 'gap', st: 0, left: 12000, chain: [{ k: 'race', n: 8 }, { k: 'fish', n: 6 }], board: ISMLAR.slice(0, 12).map((n, j) => ({ n, s: 1200 - j * 70 })) };
    if (b.code === '777777') return { ok: 1, title: 'Jamoa o‘yini', mode: 'chain', teams: 3, ph: 'play', st: 0, chain: [{ k: 'tower', n: 8 }], board: ISMLAR.slice(0, 12).map((n, j) => ({ n, t: j % 3, s: 900 - j * 50, h: 6 - (j % 4), so: 5 - (j % 4) })) };
    if (b.code === '888888') { globalThis.L8 ||= Date.now(); const t = Math.floor((Date.now() - L8) / 2500); const rev = t % 2 === 1; const i = Math.floor(t / 2); return { ok: 1, title: 'Aralash: 5 mavzu', sc: 'gold', ph: rev ? 'rev' : 'q', i, n: 40, ends: Date.now() + 15000, q: { q: 'Zaruriy mudofaa qaysi moddada?', o: ['JK 37', 'JK 38', 'JK 39', 'JK 40'], ...(rev ? { c: 0, e: 'JK 37-modda.' } : {}) }, ...(rev ? { dist: [9, 2, 1, 0] } : {}), board: ISMLAR.slice(0, 12).map((n, j) => { const ok = Math.max(0, i + (rev ? 1 : 0) - (j % 4 === 3 ? Math.ceil(i / 2) : 0)); const no = i + (rev ? 1 : 0) - ok; return { n, s: ok * (900 - j * 40), ok, no }; }).sort((a, c) => c.s - a.s) }; }
    if (b.code === '444444') return { ok: 1, title: 'Aralash: 5 mavzu', sc: 'akvarium', ph: 'rev', i: 10, n: 40, q: { q: 'Darslikka ko‘ra o‘g‘rilik tajovuzi qachondan boshlanadi?', o: ['Shaxs o‘zga mulkni egallagan paytdan', 'Mulk sotilganda', 'Mulk yashirilganda', 'Jinoyat fosh bo‘lganda'], c: 0, e: 'O‘g‘rilik mulk egallangan paytdan tugallangan hisoblanadi.' }, dist: [12, 3, 4, 1], board: ISMLAR.map((n, j) => ({ n, s: 4000 - j * 130 + (j % 3) * 90, ok: 11, no: 0 })).sort((a, c) => c.s - a.s) };
    if (b.code === '333333' || b.code === '555555') { globalThis.LQ ||= Date.now(); const k = Math.floor((Date.now() - LQ) / 600); return { ok: 1, title: 'Aralash: 5 mavzu', auto: 1, sc: b.code === '333333' ? 'poyga' : 'minora', ph: 'q', i: 10, n: 40, ends: LQ + 30000, q: { q: 'Darslikka ko‘ra o‘g‘rilik tajovuzi qachondan boshlanadi?', o: ['Shaxs o‘zga mulkni egallagan paytdan', 'Mulk sotilganda', 'Mulk yashirilganda', 'Jinoyat fosh bo‘lganda'] }, board: ISMLAR.map((n, j) => ({ n, s: 4000 - j * 130, ok: j < k ? 11 : 10, no: 0 })) }; }
    if (b.code === '222222') return { ok: 1, title: 'Zaruriy mudofaa — o‘yinli dars', mode: 'chain', ph: 'play', st: 1, chain: [{ k: 'quiz', n: 3 }, { k: 'race', n: 8 }, { k: 'court', n: 8 }], board: (() => { globalThis.ZV ||= Date.now(); const t = Math.floor((Date.now() - ZV) / 1500); return [['Jasur T.', 1, 0.9], ['Malika R.', 0.8, 0.7], ['Sardor', 0.6, 0.5], ['Bekzod', 0.45, 0.4]].map(([n, v, q]) => { const hh = Math.min(8, Math.floor(t * v)); const so = Math.round(hh * q); return { n, s: 300 + so * 110, ss: so * 110, h: hh, so, d: hh >= 8 ? 1 : 0 }; }).sort((a, c) => c.s - a.s); })() }; globalThis.LV ||= { t: Date.now() }; const e = (Date.now() - LV.t) / 1000; const ph = b.code === '111111' ? 'end' : e < 4 ? 'lobby' : 'q'; const board = [{ n: 'Siz', s: 640, ok: 1, no: 0 }, { n: 'Jasur T.', s: 820, ok: 1, no: 0 }, { n: 'Malika R.', s: 400, ok: 0, no: 1 }, { n: 'Bekzod', s: 300, ok: 0, no: 1 }]; return { ok: 1, title: 'Zaruriy mudofaa', ph, i: 0, n: 10, ends: LV.t + 24000, q: ph === 'lobby' ? null : { q: 'Zaruriy mudofaa qaysi moddada?', o: ['JK 37', 'JK 38', 'JK 39', 'JK 40'], ...(ph !== 'q' ? { c: 0, e: 'JK 37-modda.' } : {}) }, me: { s: 640, a: null, pu: { ff: 1, x2: 0, sh: 1 }, st: 1, narx: 15 }, board: board.sort((a, c) => c.s - a.s), ...(ph === 'end' ? { mine: [{ q: 'Zaruriy mudofaa qaysi moddada?', o: ['JK 37', 'JK 38'], c: 0, e: 'JK 37' }], rep: { n: 10, rows: [{ n: 'Malika R.', s: 400, f: 1, a: [] }], hard: [{ i: 3, q: 'Oxirgi zarurat chegarasi', p: 25 }] } } : {}) }; },
  'live.ans': () => ({ ok: 1 }),
  'live.pu': () => ({ ok: 1, cut: [2, 3] }),
  'web.live.next': () => ({ ok: 1 }),
  'sert.my': () => ({ ok: 1, list: [{ id: 'a', tur: 'rasmiy', qonun: null, togri: 31, jami: 45, ts: Date.now() - 864e5 }, { id: 'b', tur: 'mavzu', qonun: 'kons', nom: 'Konstitutsiya', togri: 15, jami: 18, ts: Date.now() - 3 * 864e5 }, { id: 'c', tur: 'rasmiy', qonun: 'chemp2911', togri: 28, jami: 45, ts: Date.now() - 12 * 864e5 }] }),
  'web.play.home': () => ({ ok: 1, prem: 0, left: 2, max: 3 }),
  'web.play': () => ({ ok: 1, left: 1, max: 3 }),
  'web.result': () => ({ ok: 1, act: 1 }),
  'oyin3.ord': () => ({ ok: 1, sets: [{ title: 'Voqealarni yil bo‘yicha tartiblang', items: ['BMT tashkil topdi', 'Inson huquqlari deklaratsiyasi', 'Venа konvensiyasi', 'Rim statuti'], years: [1945, 1948, 1969, 1998] }] }),
  'dars.home': () => ({ ok: 1, tasks: [{ title: 'Jinoyat tarkibi', n: 20, deadline: Date.now() + 86400e3 }] }),
  'ses.liga': () => ({ ok: 1, list: [{ name: 'Madina', xp: 1200 }, { name: 'Sardor', xp: 980 }, { name: 'Jasur', xp: 870 }] }),
  'web.gt.my': () => ({ ok: 1, list: [{ id: 1, cls: '3-guruh', gid: 'jh-m01-quiz', title: 'Jinoyat tarkibi', n: 20, until: Date.now() + 2 * 864e5 }, { id: 2, mine: 1, done: 7, cls: '3-guruh', gid: 'fh-m02-quiz', title: 'Mulk huquqi', nq: 10, by: 'Sardor Aliyev', until: Date.now() + 4 * 864e5 }] }),
  'web.cls.my': () => ({ ok: 1, list: ROL === 'mehmon' ? [] : [{ id: 'c1', nom: '3-guruh', fan: 'jh', ustoz: 'Aziz Karimov' }] }),
  'web.cls.view': () => ({ ok: 1, nom: '3-guruh', rating: [{ o: 1, name: 'Madina', ball: 320 }, { o: 2, name: 'Sardor', ball: 290, me: 1 }] }),
  'web.aplus': j =>
    APLUS[j.x] ? APLUS[j.x](j) : j.x === 'dars.home' && ROL === 'guruhsiz' ? { ok: 1, join: { status: 'open', name: 'Sardor Aliyev', has_phone: 0, payme: 1, card: { number: '8600 1234 5678 9012', holder: 'A. Karimov', note: '' }, groups: [{ id: 7, name: 'A+ 4-guruh', teacher_name: 'Aziz Karimov', members: 18, options: [{ code: 'm1', title: '1 oy', price_uzs: 290000 }, { code: 'm3', title: '3 oy', price_uzs: 690000, list_price_uzs: 870000 }] }, { id: 9, name: 'A+ BAHOR · 1-oqim', teacher_name: 'Sultan Juraev', members: 11, options: [{ code: 'oy', title: 'Oylik', price_uzs: 69000, list_price_uzs: 99000 }, { code: 'paket', title: 'Imtihongacha (13-mart)', price_uzs: 179000, list_price_uzs: 297000 }] }, { id: 10, name: 'A+ LIVE · ustoz bilan', teacher_name: 'Sultan Juraev', members: 4, options: [{ code: 'oy', title: 'Oylik', price_uzs: 290000 }] }, { id: 11, name: 'A+ 1:1 · Individual', teacher_name: 'Sultan Juraev', members: 1, options: [{ code: 'sakkiz', title: '8 dars', price_uzs: 990000, list_price_uzs: 1200000 }, { code: 'bir', title: '1 dars', price_uzs: 150000 }] }] } } :
    j.x === 'dars.home'
      ? { ok: 1, student: { group: { id: 1, name: 'A+ 3-guruh', paid_until: new Date(Date.now() + 7 * 864e5).toISOString() }, is_today: 1, topic: 'Jinoyat tarkibi', steps: [{ key: 'read', n: 1, title: 'Material o‘qish', state: 'done' }, { key: 'quiz', n: 2, title: 'Test 20 savol', state: 'todo', assignmentId: 101, chip: 'Boshlash' }, { key: 'kazus', n: 3, title: 'Kazus', state: 'todo', assignmentId: 102 }], debts: [{ id: 9, title: 'Kazus: o‘g‘irlik', sub: '2 kun kechikdi' }], rating: [{ place: 1, name: 'Madina', total: 410 }, { place: 2, name: 'Sardor', total: 380, me: 1 }], my_place: 2, past: [], material: { id: 55, topic: 'Jinoyat tarkibi', label: '11-dekabr materiali', read: 0, files: [{ title: 'Jinoyat tarkibi — konspekt', url: 'https://example.com/a.pdf' }, { title: 'Sud amaliyoti', url: '' }], key_numbers: [{ n: 'JK 14', l: 'jinoyat tushunchasi' }, { n: 'JK 16', l: 'tarkib' }] }, live: { title: 'Jonli quiz: tarkib', mine: 8, total: 10, place: 3 } } }
      : { ok: 1, tasks: [{ id: 3, title: 'Haftalik test', question_count: 30, due_at: new Date(Date.now() + 3 * 864e5).toISOString(), done: false }], attendance: [{ day: '09.12', ok: true }, { day: '10.12', ok: false }], questions: [], paid_until: new Date(Date.now() + 7 * 864e5).toISOString() },
  'sub.status': () => ({ ok: 1, until: Date.now() + 20 * 864e5, plans: [{ k: 'm', price: 49000, days: 30 }, { k: 'y', price: 390000, perMonth: 32500, days: 365 }], methods: { click: 1, payme: 1, stars: 1, manual: 1 } }),
  'stripe.holat': () => ({ ok: 1, on: 1, trial: 0, narx: { premium: { m: 19990, q: 49900, y: 99000 }, vip: { m: 49990, q: 129900, y: 449900 } }, subs: [{ tarif: 'premium', k: 'm', st: 'trialing', end: Date.now() + 5 * 864e5, cancel: 0 }] }),
  'stripe.new': () => ({ ok: 1, url: '/kabinet/tolovlar?stripe=ok', trial: 7 }),
  'web.ust.me': () => (ROL === 'ustoz' ? { ok: 1, ust: { holat: 'ok', ism: 'Aziz Karimov', ish: 'TDYU' }, vip: 0, lim: { cls: 3, stud: 60 }, cls: USTCLS } : { ok: 1, ust: null }),
  'dip.get': j => (j.d === 'ABC123' ? { ok: 1, dip: { kind: 'stud', name: 'Rahimova Madina', gr: 'JH-3', mon: '2026-11', monName: { uz: 'noyabr', ru: 'ноябрь', en: 'November' }, score: 412, team: 'Adolat', ts: Date.now() } } : { err: 'nf' }),
  room: j => (j.room === 'AB123' ? { ok: 1, gr: 'JH-3', teams: ['Qalqon', 'Adolat', 'Lex'], ren: {}, lobby: 0 } : { err: 'room' }),
  join: j => (!j.name ? { err: 'name' } : { ok: 1, name: j.name, team: j.team || 'Qalqon' }),
  ans: () => ({ ok: 1 }),
  exit: () => ({ ok: 1, n: 1 }),
  soya: () => ({ ok: 1, o: 2 }),
  st: () => {
    const f = process.env.SEM_PH || 'q';
    const base = { ok: 1, gr: 'JH-3', mid: 'm03', ph: f, stg: 'b', qi: 2, qn: 8, n: 23, teams: ['Qalqon', 'Adolat', 'Lex'], ren: {}, plan: { a: 'T', b: 'J', c: 'D', d: 'T', z: 'T' }, open: 'q17', cap: { Qalqon: 'Aliyev Sardor' }, soyaU: [], hide: {}, sv: Date.now() };
    if (f === 'q') return { ...base, q: { id: 'q17', typ: 'mc', t: 'Zaruriy mudofaa holatida yetkazilgan zarar qachon jinoyat hisoblanmaydi?', s: 'JK 37-modda', o: ['Tajovuzga mutanosib bo‘lsa', 'Har qanday holatda', 'Faqat sudda isbotlansa', 'Politsiya ruxsat bersa'], sec: 45, left: 31000 } };
    if (f === 'se') return { ...base, pct: 68, res: { pct: 68, t: { Qalqon: { p: 74, pts: 41, o: 1 }, Adolat: { p: 66, pts: 35, o: 1 }, Lex: { p: 51, pts: 22, o: 0 } }, mvp: { n: 'Rahimova Madina', tm: 'Adolat', pts: 12 }, pp: { 'Aliyev Sardor': [9, 3, 4, 4] } } };
    if (f === 'vote') return base;
    if (f === 'end') return { ...base, ended: 1, fin: { t: [{ n: 'Qalqon', p: 128 }, { n: 'Adolat', p: 117 }, { n: 'Lex', p: 90 }], mv: [{ n: 'Rahimova Madina', t: 'Adolat', k: 2 }], ps: { 'Aliyev Sardor': [14, 18, 42, 60] } } };
    return base;
  },
  'web.ust.set': j => ({ ok: 1, ust: { holat: 'ok', ism: j.ism, ish: j.ish } }),
  'web.cls.new': j => (String(j.nom || '').length < 3 ? { err: 'nom' } : !j.fan ? { err: 'fan' } : { ok: 1, cls: { id: 'newcls01', nom: j.nom, fan: j.fan, ochiq: 0, kod: 'abc777', on: 1, n: 0 } }),
  'web.cls.set': j => ({ ok: 1, cls: { ...USTCLS.find(c => c.id === j.id), ...(j.nom ? { nom: j.nom } : {}), ...(j.on != null ? { on: j.on } : {}), ...(j.ochiq != null ? { ochiq: j.ochiq ? 1 : 0 } : {}) } }),
  'web.cls.members': () => ({ ok: 1, list: [{ n: 1, ts: Date.now() - 9 * 864e5, name: 'Madina Rahimova' }, { n: 2, ts: Date.now() - 6 * 864e5, name: 'Sardor Aliyev' }, { n: 3, ts: Date.now() - 2 * 864e5, name: 'Jasur Tursunov' }] }),
  'web.cls.kick': () => ({ ok: 1 }),
  'web.cls.task.new': j => (!j.gid ? { err: 'gid' } : { ok: 1, id: 't9' }),
  'web.cls.task.del': () => ({ ok: 1 }),
  'web.cls.journal': () => ({ ok: 1, tasks: [{ id: 't1', title: 'Zaruriy mudofaa', gid: 'jh-m03-quiz', until: Date.now() + 2 * 864e5 }, { id: 't2', title: 'Jinoyat tarkibi', gid: 'jh-m02-quiz', until: Date.now() - 864e5 }], lives: [{ title: 'Seminar 1', ts: Date.now() - 4 * 864e5 }], rows: [{ n: 1, name: 'Madina Rahimova', t: [90, 85], l: [100], ball: 275, avg: 92 }, { n: 2, name: 'Sardor Aliyev', t: [60, null], l: [70], ball: 130, avg: 65 }, { n: 3, name: 'Jasur Tursunov', t: [null, 40], l: [null], ball: 40, avg: 40 }] }),
  'web.cls.info': j => (j.kod === 'abc123' ? { ok: 1, nom: '3-guruh JH', fan: 'jh', ustoz: 'Aziz Karimov', n: 12 } : { err: 'kod' }),
  'web.cls.join': j => (!j.name ? { err: 'fio', name: 'Sardor' } : { ok: 1, id: 'c1', nom: '3-guruh JH' }),
  'web.dars.list': j => ({ ok: 1, les: DARSLAR, live: globalThis.LIVE, ot: { namuna01: { n: 4, ts: Date.now() - 2 * 864e5 } }, ...(j.guruhlar ? { guruhlar: [{ c: 'c:cls00001', nom: '3-guruh JH', n: 24 }, { c: 'g:105', nom: '105-guruh' }] } : {}) }),
  'web.dars.pult': j => (globalThis.LIVE ? { ok: 1, live: globalThis.LIVE } : { ok: 1, live: { id: 'namuna01', i: j.cmd === 'next' ? 2 : 1, code: '482913', pl: j.cmd ? { n: 1, cmd: j.cmd } : null }, dars: { nm: 'Zaruriy mudofaa', sg: DARSLAR[0].sg.map(x => ({ t: x.t, name: x.name })) } }),
  'duel.fanlar': () => ({ ok: 1, list: [{ id: 'jh', n: 'Jinoyat huquqi' }, { id: 'kh', n: 'Konstitutsiyaviy huquq' }, { id: 'fh', n: 'Fuqarolik huquqi' }] }),
  'web.dars.ulash': () => ({ ok: 1 }),
  'web.dars.korish': j => { const l = DARSLAR.find(x => x.id === j.id); return l ? { ok: 1, ozi: 0, by: 'Nodira Karimova', les: { nm: l.nm, fanN: l.fanN, sg: l.sg.map(x => ({ t: x.t, name: x.name, n: x.n })), qs: 0 } } : { err: 'id' }; },
  'web.dars.nusxa': () => ({ ok: 1, id: 'namuna01' }),
  'web.dars.save': j => {
    const l = { ...j.les, id: j.les?.id || 'd' + Date.now().toString(36), ts: Date.now() };
    const i = DARSLAR.findIndex(x => x.id === l.id);
    i < 0 ? DARSLAR.unshift(l) : (DARSLAR[i] = l);
    return { ok: 1, les: l };
  },
  'web.dars.live': j => ((globalThis.LIVE = j.end ? null : { id: j.id, i: j.i, j: j.j, code: j.code, codes: j.codes, sinov: j.sinov, ts: Date.now() }), j.end ? { ok: 1, run: { id: 'run00001', nm: 'Zaruriy mudofaa', acc: 72, n: 3, sg: 7, hard: ['Oxirgi zarurat chegarasi'], rows: [{ tg: 1, n: 'Madina', ok: 9, tot: 10, b: 95 }] } } : { ok: 1, live: { id: j.id, i: j.i, j: j.j, code: j.code, codes: j.codes, v: j.v, t0: j.t0 } }),
  'web.dars.ans': j => (j.i === 3 ? { ok: 1, N: 12, c: [8, 3, 1] } : j.i === 4 ? { ok: 1, N: 20, c: [13, 7] } : { ok: 1, N: 3, L: [{ p: 'p1', t: 'Tajovuz xavfiga nomutanosib zarar yetkazish', n: 'Madina', st: 1 }, { p: 'p2', t: 'Himoya vositasi tajovuzdan kuchli bo‘lsa', n: 'Sardor' }] }),
  'web.dars.votes': () => ({ ok: 1, v: [4, 9] }),
  'web.dars.muhr': () => ({ ok: 1 }),
  'web.dars.hw': () => ({ ok: 1, n: 1 }),
  'web.dars.runs': j => (j.id ? { ok: 1, run: { id: j.id, nm: 'Zaruriy mudofaa', ts: Date.now() - 3600e3, tags: ['3-guruh'], acc: 72, n: 3, hard: ['Oxirgi zarurat chegarasi', 'Jinoyat tarkibi elementlari'], rows: [{ n: 'Madina', ok: 9, tot: 10, b: 95 }, { n: 'Sardor', ok: 7, tot: 10, b: 80 }, { n: 'Jasur', ok: 5, tot: 10, b: 60 }], cls: 'c:cls00001', xato: [{ q: 'Oxirgi zarurat chegarasidan chiqish qachon jinoyat bo‘ladi?', k: ['Sardor', 'Jasur'] }, { q: 'Jinoyat tarkibi elementlari qaysilar?', k: ['Jasur'] }, { q: 'Zaruriy mudofaa JKning qaysi moddasida?', k: ['Sardor'] }] }, kelmadi: ['Aziz Tursunov', 'Dilnoza Karimova'], tasks: [{ id: 't1', title: 'Zaruriy mudofaa — uyga', until: Date.now() + 2 * 864e5, done: [{ n: 'Madina', b: 90 }] }] } : { ok: 1, runs: [{ id: 'run00001', nm: 'Zaruriy mudofaa', ts: Date.now() - 3600e3, tags: ['3-guruh'], acc: 72, n: 3 }] }),
  'web.dars.run.del': () => ({ ok: 1 }),
  'web.dosye.live': j => (j.code === '222222' ? { ok: 1, nm: 'Zaruriy mudofaa', i: 4, j: 0, n: 7, sg: { t: 'ovoz', name: 'Ovoz berish', n: 2, q: 'B. aybdormi?', o: ['Ha', 'Yo‘q'] }, code: '222222', v: [0, 0], voted: false, ans: null } : j.code === '333333' ? { ok: 1, nm: 'Zaruriy mudofaa', i: 2, j: 0, n: 7, sg: { t: 'kazus', name: 'Kazus muhokamasi', n: 12, txt: 'A. kechasi uyiga bostirib kirgan B.ga pichoq bilan hujum qildi.\nSavol: B.ning harakati zaruriy mudofaa chegarasidami?' }, code: '333333', v: [2, 3], voted: false } : { ok: 1, off: 1 }),
  'web.dosye.ans': () => ({ ok: 1 }),
  'web.dosye.vote': () => ({ ok: 1 }),
  'web.dosye.my': () => ({ ok: 1, runs: [{ id: 'run00001', nm: 'Zaruriy mudofaa', set: 'jh-m03', fanN: 'Jinoyat huquqi', tags: ['3-guruh'], ts: Date.now() - 3600e3, ust: 'Aziz Karimov', sgL: [{ t: 'sorov', name: 'Isitish' }, { t: 'zanjir', name: 'Viktorina' }, { t: 'kazus', name: 'Kazus muhokamasi' }, { t: 'uy', name: 'Uyga vazifa' }], b: 80, place: 2, n: 3, acc: 72, top: [{ n: 'Madina', b: 95 }, { n: 'Sardor', b: 80 }, { n: 'Jasur', b: 60 }], tasks: [{ id: 't1', gid: 'jh-m03-quiz', title: 'Zaruriy mudofaa — uyga', until: Date.now() + 2 * 864e5, open: 1, best: null, n: 0 }] }, { id: 'run00002', nm: 'Jinoyat tarkibi', fanN: 'Jinoyat huquqi', tags: [], ts: Date.now() - 9 * 864e5, ust: 'Aziz Karimov', sgL: [{ t: 'zanjir', name: 'Viktorina' }], b: 70, place: 4, n: 12, acc: 64, top: [], tasks: [{ id: 't0', gid: 'jh-m01-quiz', title: 'Tarkib — uyga', until: Date.now() - 864e5, open: 0, best: 8, n: 10 }] }] }),
  'web.dosye.run': j => ({ ok: 1, run: { id: j.id, nm: 'Zaruriy mudofaa', b: 80, place: 2, n: 3, acc: 72, top: [{ n: 'Madina', b: 95 }, { n: 'Sardor', b: 80 }, { n: 'Jasur', b: 60 }], hard: ['Oxirgi zarurat chegarasi'] } }),
  'ug.get': j => ({ ok: 1, id: 'u-' + j.id, gid: j.id, type: j.id === 'omad1' ? 'omad' : 'quiz', title: 'Mening testim', by: 'Sardor', set: { tm: 0, sh: 1 }, items: j.id === 'omad1' ? [{ t: 'Madina' }, { t: 'Sardor' }, { t: 'Jasur' }] : [{ q: 'Zaruriy mudofaa qaysi moddada?', o: ['37', '38', '39', '40'], c: 0, e: 'JK 37' }, { q: 'Oxirgi zarurat qaysi moddada?', o: ['37', '38', '39'], c: 1 }, { q: 'Jinoyat tarkibi nechta elementdan iborat?', o: ['2', '3', '4'], c: 2 }], top: [{ n: 'Madina', ok: 3, nn: 3 }], r: 4.5, k: 2 }),
  'ug.res': () => ({ ok: 1 }),
  'web.rate': () => ({ ok: 1, r: 4.6, k: 3, my: 5 }),
  'web.ug.mine': () => ({ ok: 1, list: [{ id: 'abc123defg', title: 'Mening testim', type: 'quiz', n: 3, p: 14, r: 4.5, k: 2, st: 'wait', ts: Date.now() - 864e5 }, { id: 'xyz987kart', title: 'Atamalar', type: 'xotira', n: 8, p: 3, r: 0, k: 0, st: '', ts: Date.now() - 5 * 864e5 }] }),
  'web.ug.stats': j => ({ ok: 1, game: { id: j.id, title: 'Mening testim', type: 'quiz', n: 3, p: 14, r: 4.5, k: 2, st: 'wait' }, rows: [{ n: 'Madina', ok: 3, nn: 3, t: Date.now() - 3600e3 }, { n: 'Jasur', ok: 2, nn: 3, t: Date.now() - 7200e3 }] }),
  'web.ug.save': j => (String(j.g?.title || '').length < 3 ? { err: 'title' } : { ok: 1, id: j.g.id || 'new1234567', st: j.g.pub ? 'wait' : '' }),
  'web.ug.ai': j => (j.src === 'bank' ? { ok: 1, title: 'Bazadan test', items: [{ q: 'Zaruriy mudofaa qaysi moddada?', o: ['37', '38', '39', '40'], c: 0, e: 'JK 37' }, { q: 'Oxirgi zarurat qaysi moddada?', o: ['37', '38', '39', '40'], c: 1, e: '' }, { q: 'Aqli noraso shaxs?', o: ['17', '18', '19', '20'], c: 1, e: '' }], bank: 1 } : { ok: 1, title: j.topic, items: Array.from({ length: j.n || 8 }, (_, i) => ({ q: (i + 1) + '. ' + j.topic + ' bo‘yicha namuna savol?', o: ['Birinchi javob', 'Ikkinchi javob', 'Uchinchi javob', 'To‘rtinchi javob'], c: i % 4, e: 'Namuna izoh' })) }),
  'web.ug.del': () => ({ ok: 1 }),
  'web.dars.del': j => (DARSLAR.splice(DARSLAR.findIndex(x => x.id === j.id) >>> 0, 1), { ok: 1 }),
  // Y17 (15.12): Yangi yil marafoni (namuna: 3 kun olingan, bugun 10/10 — olish mumkin)
  'web.marafon': j => {
    const kun = Array.from({ length: 17 }, (_, i) => `2026-12-${String(15 + i).padStart(2, '0')}`);
    const MF = (globalThis.MF ||= new Set());
    if (j.ol) MF.add('2026-12-15');
    return { ok: 1, ochiq: 1, bugun: '2026-12-15', javob: 12, kerak: 10, kun: 20, nishon: 10, bonus: 200, nishonOldi: 0, kunlar: kun.map(d => ({ d, h: MF.has(d) ? 'oldi' : d === '2026-12-15' ? 'tayyor' : 'keyin' })), ...(j.ol ? { olindi: 20 } : {}) };
  },
  'web.bayram': j => ({ ok: 1, m: j.set || 'auto' }),
  // 15.12: admin yuklagan qo'shiqlar (xotirada)
  'web.musiqa': j => {
    if (j.del) MUS.splice(MUS.findIndex(x => x.k === j.del) >>> 0, 1);
    return { ok: 1, l: MUS.map(x => ({ k: x.k, n: x.n })) };
  },
  'web.ai.ask': j => ({ ok: 1, answer: 'Namuna javob: ' + j.q, m: 'JK 14-modda', next: 'Jinoyat tarkibi elementlari qaysilar?', left: 9 }),
};

const MUS = [];
createServer((q, s) => {
  const u = new URL(q.url, 'http://x');
  const yoz = o => (s.writeHead(200, { 'content-type': 'application/json' }), s.end(JSON.stringify(o)));
  if (q.method === 'POST' && u.pathname === '/api/mus/up') {
    const qism = [];
    return q.on('data', c => qism.push(c)).on('end', () => {
      const buf = Buffer.concat(qism);
      const tur = buf.slice(0, 3).toString() === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) ? 'mp3' : buf.slice(4, 8).toString() === 'ftyp' ? 'm4a' : buf.slice(0, 4).toString() === 'OggS' ? 'ogg' : '';
      if (!tur) return yoz({ err: 'type' });
      const k = Math.random().toString(36).slice(2, 14).padEnd(12, 'a') + '.' + tur;
      MUS.push({ k, n: decodeURIComponent(q.headers['x-nom'] || '') || 'Qo‘shiq', buf, ct: { mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg' }[tur] });
      yoz({ ok: 1, k, l: MUS.map(x => ({ k: x.k, n: x.n })) });
    });
  }
  if (q.method === 'GET' && u.pathname.startsWith('/api/mus/')) {
    const m = MUS.find(x => x.k === u.pathname.slice(9));
    if (!m) return (s.writeHead(404), s.end());
    s.writeHead(200, { 'content-type': m.ct, 'content-length': m.buf.length });
    return s.end(m.buf);
  }
  if (q.method === 'GET') {
    const a = u.searchParams.get('action');
    if (a === 'stats') return yoz(stats);
    if (a === 'kanal') return yoz({ ok: 1, kanal: 'huquq_juraev', nom: 'HUQUQ JURAEV', foto: '/api/kr?u=x', list: [ // M1-M5 (13.12): rasm proksi yiqilsa ham karta toza
      { id: 3, url: 'https://t.me/huquq_juraev/3', matn: 'Duelga chaqiraman, kim tayyor? Bugun kechqurun', ts: Date.now() - 3600e3, rasm: '', duel: 'DUVBRC3C' },
      { id: 2, url: 'https://t.me/huquq_juraev/2', matn: 'Bosma nusxa tayyor! Bu safar ulgurib qoling. Qo‘llanma va Qonunchilik to‘plamini so‘rab yurganlarga xushxabar: kitoblarning bosma varianti chiqdi.', ts: Date.now() - 7200e3, rasm: '/rasm/kampus/imtihon.webp' },
      { id: 1, url: 'https://t.me/huquq_juraev/1', matn: 'Ertaga soat 20:00 da jonli dars bo‘ladi', ts: Date.now() - 86400e3, rasm: '/api/kr?u=yoq' } ] });
    if (a === 'musiqa') return yoz({ ok: 1, l: MUS.map(x => ({ k: x.k, n: x.n })) });
    if (a === 'bayram') return yoz({ ok: 1, m: process.env.BAYRAM || 'auto' }); // Y2 (15.12)
    if (a === 'oyinlar') return yoz({ ok: 1, list: OYINLAR });
    if (a === 'baza') { const g = bazaDars(u.searchParams.get('set'), u.searchParams.get('n')); return yoz(g || { err: 'set' }); }
    if (a === 'ak') {
      const kod = u.searchParams.get('kod');
      if (!kod) return yoz({ ok: 1, kurslar: AK });
      const k = AK.find(x => x.kod === kod);
      const did = u.searchParams.get('dars');
      if (did) return yoz(did === 'm1d1' || did === 'm1d2' ? { ok: 1, dars: { id: did, nom: did === 'm1d1' ? '1.1. Sun\'iy intellekt va huquq' : '1.2. Shartnoma tuzishda AI', daqiqa: 15, kirish: 'Bu darsda sun\'iy intellekt vositalarini yuridik amaliyotda qanday qo\'llash mumkinligini ko\'rib chiqamiz.\n\nAsosiy e\'tibor — xavfsizlik va mas\'uliyat.', bolimlar: [{ sarlavha: 'Asosiy tushuncha', matn: 'AI vositasi hujjat loyihasini tayyorlaydi, yakuniy qarorni esa yurist qabul qiladi.' }, { sarlavha: 'Amaliy qadamlar', matn: '1) Topshiriqni aniq yozing.\n2) Natijani qonun matni bilan solishtiring.\n3) Maxfiy ma\'lumotni yubormang.' }], namuna: { sarlavha: 'AI ga topshiriq', oldin: 'Shartnoma yozib ber.', keyin: 'Toshkentdagi 2 xonali kvartira uchun 1 yillik ijara shartnomasi loyihasini tuz. FK 535-moddasiga tayan, ijara haqi va kafolat pulini alohida band qil.', izoh: 'Aniq topshiriq — aniq natija.' }, tuzoq: 'AI keltirgan modda raqamlarini har doim Lex.uz da tekshiring.', eslab_qol: ['AI — yordamchi, qaror yuristda', 'Maxfiylikni saqlang'], test: [{ q: 'Yakuniy javobgarlik kimda?', o: ['Yuristda', 'AI dasturida', 'Mijozda', 'Hech kimda'] }, { q: 'AI keltirgan moddani nima qilish kerak?', o: ['Rasmiy manbada tekshirish', 'Darhol ishlatish', 'O\'chirish', 'E\'tibor bermaslik'] }] } } : { err: 'lock' });
      return yoz(k ? { ok: 1, kurs: { kod, nom: k.nom, modullar: [1, 2, 3].map(m => ({ nom: `${m}-modul: ${['Asoslar', 'Amaliyot', 'Murakkab holatlar'][m - 1]}`, darslar: [1, 2, 3].map(d => ({ id: `m${m}d${d}`, nom: `${m}.${d}. Dars mavzusi`, daqiqa: 12 + d * 3 })) })), test_yopiq: 20 } } : { err: 'nf' });
    }
    if (a === 'kb') { // kitob sahifasi: sinovda /tmp/tk2/<id>/<p>.jpg bo'lsa o'sha, bo'lmasa 404
      try { const f = readFileSync('/tmp/tk2/' + u.searchParams.get('id').replace(/[^a-z0-9-]/g, '') + '/' + (+u.searchParams.get('p')) + '.jpg'); s.writeHead(200, { 'content-type': 'image/jpeg' }); return s.end(f); } catch { s.writeHead(404); return s.end(); }
    }
    if (a === 'hamjamiyat') return yoz({ ok: 1, list: [{ id: 'kut00001', title: 'Zaruriy mudofaa: 10 savol', type: 'quiz', n: 10, p: 128, by: 'Aziz Karimov', st: 'ok' }, { id: 'kut00002', title: 'Jinoyat tarkibi atamalari', type: 'xotira', n: 12, p: 64, by: 'Madina Rahimova', st: 'ok' }], creators: [] });
    if (a === 'oyin') { const g = oyinGet(u.searchParams.get('id')); return yoz(g || { err: 'id' }); }
    return yoz({ err: 'unknown' });
  }
  let b = '';
  q.on('data', c => (b += c)).on('end', () => {
    let j = {};
    try { j = JSON.parse(b || '{}'); } catch {}
    // N/B-tur (14.12): jonli xona — haqiqiy server mantiqi (namunaviy kodlardan tashqari)
    const MOCK = /^(000000|111111|222222|333333|444444|555555|666666|777777|888888|482913|90\d{4}|7[123]\d{4})$/;
    if (JH.AMALLAR.has(j.a) && !(j.code && MOCK.test(String(j.code))) && !(j.a === 'web.live.new' && process.env.JONLI_SOXTA)) return JH.jonliAmal(j).then(yoz, e => (console.error(e), yoz({ err: 'x' })));
    const f = POST[j.a];
    yoz(f ? f(j) : { err: 'unknown' });
  });
}).listen(PORT, '127.0.0.1', () => console.log(`soxta API: http://127.0.0.1:${PORT}  rol=${ROL}  (Vite: DOYSE_API=http://127.0.0.1:${PORT})`));
