// v33 (docs/QARORLAR-v33.md, 20-poll 11.10 kech; docs/API-v33-S1.md): talaba serveri —
// unvonlar (Bronza → Kumush → Oltin → Olmos), coin + do'kon, kunlik serial, «Xato kitobi» (1-3-7-14), aqlli «Bugungi vazifa»
// (5 yangi + 3 takror + 2 seminarga), do'st bilan juft seriya, imtihon simulyatori, hammasi bitta `v33.home` so'rovida.
// Auth — whoAuth (stok yoki gr+name+pin). D1 o'qishini tejash: holat kv kalitlarida, home — bitta db.batch().
// kv kalitlari (pk — fan profili):
//   w3t_<tg>  hamyon — Telegram akkauntga bitta (12.11, hamyon.mjs; + pks{} — qo'shilgan profillar); Telegramsiz profil — w3_<pk>
//   w3_<pk>   hamyon {o0 — coin hisobi boshlangan paytdagi to'g'ri javoblar, b — bonus coin, s — sarflangan coin, xs — sarflangan XP,
//             fz — muzlatishlar, h5 — 50/50, hn — maslahat, own{} — kosmetika, fr/th — taqilgan ramka/mavzu, pw — Premium olingan hafta,
//             rk — oxirgi ko'rilgan unvon, m7/m30/m100 — seriya bonuslari}
//   fzd_<pk>  muzlatilgan kunlar ['YYYY-MM-DD'] (engage.streakOf hisobga oladi)
//   xk_<pk>   Xato kitobi {qid: [bosqich 0..3, due ms, necha marta xato]} — qoida takror.mjs da (1-3-7-14 kun)
//   dt_<pk>   Bugungi vazifa {d, ids, cs, why, a, done}
//   ser3_<pk> serial {st — boshlangan kun raqami, d{qism: to'g'ri}}; 13.10: JH — ser4_<pk> (NurPay serial; eski ser3_ arxivda qoladi)
//   sim_<pk>  simulyator sessiyasi; simr_<pk> oxirgi natija; simw_<hafta>_<pk> bepul haftalik belgi
//   ji3_<pk> / jc3_<kod> — juft taklif kodi; jr3_<pk> {id, w}; jp3_<id> {a, b, ts, d{kun: bitlar}}  (sr_/pa_ prefikslari band — series.mjs, tg callback)
import { now, dayTK, rnd, rateOk, miniUrl, kvUpdate } from './util.mjs';
import { botInsta2 } from './botinsta.mjs';
import { fmtSrc } from './manba.mjs';
import { rng, shuf, seenOrder, seenAdd } from './gameq.mjs';
import { whoAuth, premiumOf, grantDays, planOf, priceFor, offerOf, salePrice, PLAN_DEF } from './premium.mjs';
import {
  addAct,
  award,
  streakOf,
  streakSql,
  scoreOf,
  scoreSql,
  topicsOf,
  weekStart,
  botName,
  msgOf,
  capSend,
  HOUR,
  DAY,
} from './engage.mjs';
import { getQZ, qzById, ltBump } from './learn.mjs';
import { isMission, Q } from './game.mjs';
import { liveOpen } from './jonli.mjs';
import { groupCfg } from './group.mjs';
import { ARENAS, arenaOfW } from './arena.mjs';
import { openTopics } from './dhn.mjs';
import { contestId, contestWin, contestFmt } from './center.mjs';
import { SERIAL } from './serial_data.mjs';
import { XKS, javobYoz, qisqart, sertYoz, xkDueIds, xkStat } from './takror.mjs';
import { webWho } from './sayt.mjs';
import { tgApi } from './outbox.mjs';
import {
  walletEnsure as hamyon,
  wkOf,
  pksOf,
  tgOf,
  COIN_RULE,
  balOf,
  earnedOf,
  balSql,
  earnSets,
  giveSets,
  EARN,
} from './hamyon.mjs';

// ---------- sozlamalar (docs/API-v33-S1.md da hujjatlangan) ----------
export const RANKS33 = [
  ['bronza', 'Bronza', 0],
  ['kumush', 'Kumush', 1500],
  ['oltin', 'Oltin', 5000],
  ['olmos', 'Olmos', 12000],
]; // XP (engage.scoreOf: xp + 2×to'g'ri + seminar prestiji)
export const COIN = { welcome: 50, dt: 10, ep: 5, m7: 50, m30: 200, m100: 500 }; // + har to'g'ri javob (act.ok) — 1 coin
// 28.11 (egasi): coin sekinlashdi (10 javob = 1 coin, kuniga ≤ 30) — narxlar ÷10. 11.10 (egasi, 8-poll): Doyse Shop arzon bo'lmasin — mehnat bilan yetiladi (1 to'g'ri javob = 1 coin). Narx bo'yicha o'sish tartibida
export const SHOP = [
  { id: 'bg', ic: '🪪', n: 'Guvohnoma foni', d: 'profil foni', p: 30, cur: 't', cos: 'm6', r: 'o' }, // 16.11 Mini App v6 kosmetikasi (cos 'm6' — egalik own{} da; taqish Mini App v6 mijozida)
  { id: 'hn', ic: '💡', n: 'Maslahat', d: 'seminarda 1 marta', p: 40, cur: 't', max: 9 },
  { id: 'h5', ic: '✂️', n: '50/50', d: 'seminarda 1 marta', p: 60, cur: 't', max: 9 },
  { id: 'hat', ic: '🎩', n: 'Doysecha shlyapasi', d: 'Doysecha kiyimi', p: 70, cur: 't', cos: 'm6', r: 'o' },
  { id: 'fz', ic: '❄️', n: 'Seriyani muzlatish', d: '1 kun himoya', p: 80, cur: 't', max: 3 },
  { id: 'fr_oltin', ic: '🖼️', n: 'Oltin ramka', d: 'profil hoshiyasi', p: 300, cur: 't', cos: 'fr', r: 'e' },
  { id: 'th_tungi', ic: '🎨', n: '«Tungi sud» mavzusi', d: 'ilova ko‘rinishi', p: 500, cur: 't', cos: 'th', r: 'e' },
  // 28.11 (egasi 20-poll): Premium coinga — coin endi faqat server baholagan natijadan (noCoinAct), 11.11 dagi xavf yopildi
  { id: 'pr_oy', ic: '⭐', n: 'Premium · 1 oy', d: 'hamma imkoniyat', p: 1500, cur: 't', days: 30, every: 0 },
  // 28.11 (egasi 20-poll): ko'rinadigan bezaklar — reyting, chat, duel, profil va storyda. r: o oddiy · n noyob · e epik · a afsonaviy;
  // lim — afsonaviylar umumiy soni (tugasa qaytmaydi); ach — faqat yutuq bilan olinadi (sotilmaydi, obro' belgisi)
  { id: 'fr_bronza', ic: '🟤', n: 'Bronza ramka', d: 'avatar hoshiyasi', p: 60, cur: 't', cos: 'fr', r: 'o' },
  { id: 'fr_kumush', ic: '⚪', n: 'Kumush ramka', d: 'avatar hoshiyasi', p: 160, cur: 't', cos: 'fr', r: 'n' },
  { id: 'fr_olmos', ic: '💎', n: 'Olmos ramka', d: 'avatar hoshiyasi', p: 1200, cur: 't', cos: 'fr', r: 'a', lim: 100 },
  {
    id: 'fr_jonli',
    ic: '✨',
    n: 'Jonli ramka',
    d: 'aylanuvchi hoshiya',
    p: 1800,
    cur: 't',
    cos: 'fr',
    r: 'a',
    lim: 50,
  },
  {
    id: 'fr_seriya',
    ic: '🔥',
    n: 'Olov ramka',
    d: '30 kunlik seriya yutug‘i',
    p: 0,
    cur: 't',
    cos: 'fr',
    r: 'e',
    ach: 'seriya30',
  },
  { id: 'nc_qizil', ic: '🔴', n: 'Qizil ism', d: 'ism rangi', p: 80, cur: 't', cos: 'nc', r: 'o' },
  { id: 'nc_kok', ic: '🔵', n: 'Ko‘k ism', d: 'ism rangi', p: 180, cur: 't', cos: 'nc', r: 'n' },
  { id: 'nc_tilla', ic: '🟡', n: 'Tilla ism', d: 'ism rangi', p: 400, cur: 't', cos: 'nc', r: 'e' },
  {
    id: 'nc_kamalak',
    ic: '🌈',
    n: 'Kamalak ism',
    d: 'jilolanuvchi ism',
    p: 1400,
    cur: 't',
    cos: 'nc',
    r: 'a',
    lim: 100,
  },
  { id: 'un_tergovchi', ic: '🔎', n: '«Tergovchi» unvoni', d: 'ism ostida', p: 100, cur: 't', cos: 'un', r: 'o' },
  { id: 'un_advokat', ic: '🛡️', n: '«Advokat» unvoni', d: 'ism ostida', p: 200, cur: 't', cos: 'un', r: 'n' },
  { id: 'un_prokuror', ic: '⚖️', n: '«Prokuror» unvoni', d: 'ism ostida', p: 200, cur: 't', cos: 'un', r: 'n' },
  { id: 'un_sudya', ic: '👨‍⚖️', n: '«Sudya» unvoni', d: 'ism ostida', p: 500, cur: 't', cos: 'un', r: 'e' },
  { id: 'un_raisi', ic: '🏛️', n: '«Sud raisi» unvoni', d: 'ism ostida', p: 1600, cur: 't', cos: 'un', r: 'a', lim: 30 },
  {
    id: 'un_100kun',
    ic: '💯',
    n: '«100 kun» unvoni',
    d: '100 kunlik seriya yutug‘i',
    p: 0,
    cur: 't',
    cos: 'un',
    r: 'a',
    ach: 'seriya100',
  },
  { id: 'dk_kozoynak', ic: '👓', n: 'Doysecha ko‘zoynagi', d: 'maskot kiyimi', p: 90, cur: 't', cos: 'dk', r: 'o' },
  { id: 'dk_bolga', ic: '🔨', n: 'Sudya bolg‘achasi', d: 'maskot kiyimi', p: 180, cur: 't', cos: 'dk', r: 'n' },
  { id: 'dk_mantiya', ic: '🥋', n: 'Sudya mantiyasi', d: 'maskot kiyimi', p: 360, cur: 't', cos: 'dk', r: 'e' },
  { id: 'dk_toj', ic: '👑', n: 'Doysecha toji', d: 'maskot kiyimi', p: 2000, cur: 't', cos: 'dk', r: 'a', lim: 20 },
  // 17.12 (Sultan karta 12): Do'kondagi «Doysecha» bo'limi — yana 8 kiyim (sayt ui/maskot.js da chiziladi)
  { id: 'dk_babochka', ic: '🎀', n: 'Babochka', d: 'maskot kiyimi', p: 40, cur: 't', cos: 'dk', r: 'o' },
  { id: 'dk_gul', ic: '🌸', n: 'Bahor guli', d: 'maskot kiyimi', p: 50, cur: 't', cos: 'dk', r: 'o' },
  { id: 'dk_sharf', ic: '🧣', n: 'Qishki sharf', d: 'maskot kiyimi', p: 80, cur: 't', cos: 'dk', r: 'o' },
  { id: 'dk_kepka', ic: '🧢', n: 'Talaba kepkasi', d: 'maskot kiyimi', p: 100, cur: 't', cos: 'dk', r: 'o' },
  { id: 'dk_naushnik', ic: '🎧', n: 'Quloqchin', d: 'maskot kiyimi', p: 150, cur: 't', cos: 'dk', r: 'n' },
  { id: 'dk_portfel', ic: '💼', n: 'Advokat portfeli', d: 'maskot kiyimi', p: 220, cur: 't', cos: 'dk', r: 'n' },
  { id: 'dk_detektiv', ic: '🕵️', n: 'Detektiv shlyapasi', d: 'maskot kiyimi', p: 300, cur: 't', cos: 'dk', r: 'e' },
  { id: 'dk_tarozi', ic: '⚖️', n: 'Adolat tarozisi', d: 'maskot kiyimi', p: 450, cur: 't', cos: 'dk', r: 'e' },
  {
    id: 'gb_konst',
    ic: '📜',
    n: '«Konstitutsiya» guvohnomasi',
    d: 'guvohnoma dizayni',
    p: 180,
    cur: 't',
    cos: 'gb',
    r: 'n',
  },
  { id: 'gb_oltin', ic: 'coin', n: 'Oltin guvohnoma', d: 'guvohnoma dizayni', p: 440, cur: 't', cos: 'gb', r: 'e' },
  {
    id: 'th_konst',
    ic: '🇺🇿',
    n: '«Konstitutsiya» mavzusi',
    d: 'ilova ko‘rinishi',
    p: 300,
    cur: 't',
    cos: 'th',
    r: 'n',
  },
  {
    id: 'th_oltin',
    ic: '🏆',
    n: '«Oltin» mavzusi',
    d: 'ilova ko‘rinishi',
    p: 1000,
    cur: 't',
    cos: 'th',
    r: 'a',
    lim: 200,
  },
  // bayram to'plamlari — faqat shu kunlari sotiladi (MM-DD, Toshkent vaqti)
  {
    id: 'fr_konst',
    ic: '🇺🇿',
    n: 'Konstitutsiya ramkasi',
    d: '8-dekabr to‘plami',
    p: 240,
    cur: 't',
    cos: 'fr',
    r: 'e',
    on: ['12-01', '12-10'],
  },
  {
    id: 'fr_yangiyil',
    ic: '🎄',
    n: 'Yangi yil ramkasi',
    d: 'bayram to‘plami',
    p: 240,
    cur: 't',
    cos: 'fr',
    r: 'e',
    on: ['12-15', '01-15'], // Y17 (15.12): Yangi yil mavsumi bilan bir xil oyna
  },
  // Y17 (15.12): Yangi yil to'plami — faqat mavsumda sotiladi
  {
    id: 'nc_qor',
    ic: '❄️',
    n: 'Qor ism',
    d: 'ism rangi · bayram to‘plami',
    p: 150,
    cur: 't',
    cos: 'nc',
    r: 'n',
    on: ['12-15', '01-15'],
  },
  {
    id: 'un_qorbobo',
    ic: '🎅',
    n: '«Qorbobo» unvoni',
    d: 'ism ostida · bayram to‘plami',
    p: 220,
    cur: 't',
    cos: 'un',
    r: 'n',
    on: ['12-15', '01-15'],
  },
  {
    id: 'dk_shapka',
    ic: '🧣',
    n: 'Qorbobo shapkasi',
    d: 'maskot kiyimi · bayram to‘plami',
    p: 120,
    cur: 't',
    cos: 'dk',
    r: 'o',
    on: ['12-15', '01-15'],
  },
  {
    id: 'fr_navruz',
    ic: '🌷',
    n: 'Navro‘z ramkasi',
    d: 'bayram to‘plami',
    p: 240,
    cur: 't',
    cos: 'fr',
    r: 'e',
    on: ['03-15', '03-25'],
  },
  // 17.12 (Sultan, do'kon 8 karta): poyga transportlari — bitta taqilgani hamma jonli poygada (doska va telefonda) chiqadi.
  // Qaytarilmaydi, bozor/auksionga qo'yilmaydi (canSell, bz.put); bepul — o'yinning o'z transporti (taqilmagan bo'lsa).
  ...[
    ['velosiped', '🚲', 'Velosiped', 30, 'o'],
    ['kart', '🏎️', 'Kart', 30, 'o'],
    ['delfin', '🐬', 'Delfin', 30, 'o'],
    ['qayiq', '🚤', 'Qayiq', 60, 'n'],
    ['mototsikl', '🏍️', 'Mototsikl', 60, 'n'],
    ['ot', '🐎', 'Ot', 60, 'n'],
    ['samolyot', '✈️', 'Samolyot', 120, 'e'],
    ['vertolyot', '🚁', 'Vertolyot', 120, 'e'],
    ['tank', '🛡️', 'Tank', 120, 'e'],
    ['lokomotiv', '🚂', 'Lokomotiv', 250, 'a'],
    ['raketa', '🚀', 'Raketa', 250, 'a'],
    ['ajdar', '🐉', 'Ajdar', 250, 'a'],
  ].map(([k, ic, n, p, r]) => ({ id: 'ul_' + k, ic, n, d: 'poyga transporti', p, cur: 't', cos: 'ul', r })),
  // 11.11 (xavfsizlik): «Premium 7 kun» (3000 coin) sotuvdan olindi — mashq natijasini mijoz yuboradi (act.add), server tekshira olmaydi: soxta ball coinga, coin Premiumga aylanardi
  // 13.10 (qaror 89): «Huquq bilimdoni» nishoni sotuvdan olindi; 12.11 (qaror 27): nishonlar sotilmaydi, mehnat bilan olinadi (engage.mjs BADGES, me.stats)
  // 12.11 (qaror 26): «Doyse sertifikati» (6000 coin) sotuvdan olindi — sertifikat Akademiya kursi yakunida beriladi (akprog.mjs); sotib olganlarga shop.cert ishlayveradi
];
export const SHOP_BY = new Map(SHOP.map(x => [x.id, x]));
// 17.12: jonli xonaga kirganda taqilgan transport — 'velosiped' kabi rasm kaliti ('' — o'yinning o'z transporti)
export async function ulovOf(S, tg, pk) {
  const k = /^\d+$/.test(String(tg || '')) ? 'w3t_' + tg : pk ? await wkOf(S, pk) : '';
  const id = k ? String((await S.get(k))?.ul || '') : '';
  return SHOP_BY.get(id)?.cos === 'ul' ? id.slice(3) : '';
}
export const SLOTS = ['fr', 'th', 'nc', 'un', 'dk', 'gb', 'ul']; // taqiladigan joylar
// 28.11 (egasi 20-poll): aksiyalar — bayram oynasi, kunlik chegirma (-30%, kuniga bitta bezak), imtihon mavsumi (yanvar, iyun)
const md = t => dayTK(t).slice(5);
export const onSale = (it, t = now()) => {
  if (!it.on) return true;
  const [a, z] = it.on,
    d = md(t);
  return a <= z ? d >= a && d <= z : d >= a || d <= z;
};
export const dealOf = (t = now()) => {
  const L = SHOP.filter(x => x.cos && x.cos !== 'm6' && x.cos !== 'ul' && !x.ach && !x.lim && !x.on && x.p),
    d = dayTK(t);
  let h = 0;
  for (const ch of d) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return L[h % L.length]?.id || '';
};
export const priceOf = (it, t = now()) => (it.id === dealOf(t) ? Math.round((it.p * 0.7) / 10) * 10 : it.p);
export const examSeason = (t = now()) => ['01', '06'].includes(dayTK(t).slice(5, 7));
// Boshqalarga ko'rinadigan ko'rinish (reyting, chat, duel): taqilgan bezaklar
export const lookOf = wal => {
  const o = {};
  for (const f of ['fr', 'nc', 'un', 'dk']) if (wal?.[f]) o[f] = wal[f];
  return o;
};
export async function looks(S, pks) {
  const M = new Map();
  for (const pk of [...new Set(pks)].slice(0, 60)) {
    const wl = isKo(pk) ? null : await S.get(await wkOf(S, pk));
    const l = lookOf(wl);
    if (Object.keys(l).length) M.set(pk, l);
  }
  return M;
}
// yutuq bezaklari: seriya rekordi bo'yicha avtomatik beriladi
const ACH = { seriya30: st => (st.best || st.streak || 0) >= 30, seriya100: st => (st.best || st.streak || 0) >= 100 };
export const DT = { N: 10, NEW: 5, MIST: 3, SEM: 2 };
export const SIM = { N: 50, MIN: 60, GRACE: 2 };
const STREAK_N = 10,
  PAIR_DAYS = 400,
  SER_HOUR = 9; // serialning yangi qismi har kuni 09:00 (Toshkent) da ochiladi
const MISSIONS = Array.from({ length: 15 }, (_, i) => 'm' + String(i + 1).padStart(2, '0'));
export const gradeOf = pct =>
  pct >= 86 ? [5, 'a’lo'] : pct >= 71 ? [4, 'yaxshi'] : pct >= 56 ? [3, 'qoniqarli'] : [2, 'qoniqarsiz'];

// Faqat lokal test (TG_API — 127.0.0.1): b.tt — server vaqtini «soxtalash» (center.mjs dagi kabi)
const tNow = (S, b) => (b && b.tt && /^http:\/\/127\.0\.0\.1[:/]/.test(S.env?.TG_API || '') ? Number(b.tt) : now());
const isKo = pk => String(pk || '').startsWith('ko_');
const parse = v => {
  try {
    return v == null ? null : JSON.parse(v);
  } catch {
    return null;
  }
};

// ---------- savollar: JH banki (getQZ), arena fanlari (A.Q), serial ----------
const SER_BY = new Map();
for (const [fan, sr] of Object.entries(SERIAL))
  sr.eps.forEach((ep, i) => {
    ep.q.forEach((q, j) => {
      const id = 's' + fan[0] + String(i + 1).padStart(2, '0') + '_' + (j + 1);
      q.id = id;
      SER_BY.set(id, { ...q, fan, ser: 1 });
    });
  });
// Talaba fani: stok dagi fan (arena — DHN, XOH, …) yoki JH
const fanOf = w => {
  const A = arenaOfW(w);
  return A ? { id: A.id, A } : { id: 'jh', A: null };
};
// Savol shu fan bankidanmi (serial — o'z fani; arena — A.BY; JH — hech bir arena bankida yo'q)
const inFan = (q, F) => !!q && (q.ser ? q.fan === F.id : F.A ? F.A.BY.has(q.id) : !ARENAS.some(A => A.BY.has(q.id)));
// 16.11 Mini App v6 (mini6.mjs m6.tq.done): mavzu testidagi 7 turli bank xatolari kitobda «q6:<id>» bo'lib turadi —
// faqat variantli turlar (mc, tf), mashq ko'rinishiga keltiriladi. Prefiks — eski mijozlar yuboradigan bank idlari (xk.ans) avvalgidek yozilmaydi
export const Q6 = 'q6:',
  XK6 = new Set(['mc', 'tf']);
function q6Of(id) {
  const q = Q[id.slice(Q6.length)];
  return q && !q.x && XK6.has(q.typ) && Array.isArray(q.o)
    ? { id, t: q.m, q: String(q.t || '').replace(/\[\[(.+?)\]\]/g, '$1'), o: q.o, c: q.c || 0, e: q.iz || '' }
    : null;
}
async function qGet(S, id) {
  id = String(id || '');
  if (!id) return null;
  if (id.startsWith(Q6)) return q6Of(id);
  const j = (await qzById(S)).get(id);
  if (j) return j;
  for (const A of ARENAS) {
    const q = A.BY.get(id);
    if (q) return q;
  }
  return SER_BY.get(id) || null;
}
// Savolni mijozga: variantlar aralashtirilgan, c — to'g'ri javob indeksi (mashq rejimi), manba «📚 Manba: …» ko'rinishida
const srcOf = q =>
  q.ser
    ? q.fan === 'jh'
      ? fmtSrc(q.s, 'uz')
      : '📚 Manba: ' + q.s
    : q.a !== undefined || /^\d/.test(String(q.s || ''))
      ? fmtSrc(q.s || q.a, 'uz')
      : q.s
        ? '📚 Manba: ' + q.s
        : '';
function pub(q, r, withC = true) {
  if (q.k === 'tn')
    return { id: q.id, t: q.t, k: 'tn', q: q.q, o: q.o, ...(withC ? { c: q.c, e: q.e } : {}), s: srcOf(q), _c: q.c };
  const p = shuf(
      q.o.map((_, i) => i),
      r,
    ),
    c = p.indexOf(q.c || 0);
  return {
    id: q.id,
    t: q.t,
    ...(q.k ? { k: q.k } : {}),
    q: q.q,
    o: p.map(i => q.o[i]),
    ...(withC ? { c, e: q.e } : {}),
    s: srcOf(q),
    _c: c,
  };
}
const strip = x => {
  const { _c, ...o } = x;
  return o;
};
// Fan bo'yicha mashq havzasi (ochiq mavzular) va seminar mavzusi
async function poolOf(S, w, F, examOnly = false) {
  if (F.A) {
    const ts = await openTopics(S, F.A);
    const p = F.A.Q.filter(q => ts.includes(q.t) && (!examOnly || q.k !== 'tn'));
    return p.length ? p : F.A.Q.filter(q => !examOnly || q.k !== 'tn');
  }
  const ts = await topicsOf(S, w.gr),
    all = await getQZ(S),
    p = all.filter(q => !ts.length || ts.includes(q.t));
  return p.length ? p : all;
}
// Keyingi seminar mavzusi: guruhda (sgr) hali ochilmagan birinchi mavzu (hammasi ochiq bo'lsa — oxirgisi). Guruhsiz — null
async function semTopic(S, w, F) {
  if (!w.sgr) return null;
  const order = F.A ? F.A.TOPICS : MISSIONS,
    open = F.A ? await openTopics(S, F.A) : ((await groupCfg(S, w.sgr)).open || []).filter(isMission);
  return order.find(t => !open.includes(t)) || order[order.length - 1] || null;
}

// ---------- hamyon (coin, inventar) ----------
// 12.11 (19-qaror): hamyon — Telegram akkauntga bitta (hamyon.mjs: w3t_<tg>, eski profil hamyonlari bir marta qo'shiladi)
const walletEnsure = (S, pk, okTotal) =>
  isKo(pk) ? { o0: okTotal, b: 0, s: 0, xs: 0, fz: 0, h5: 0, hn: 0, own: {} } : hamyon(S, pk, okTotal, COIN.welcome);
const walGet = async (S, pk) => S.get(await wkOf(S, pk));
// 26.11: poyga va do'kon uchun — joriy balans va jami topilgan (sarflanganini ayirmasdan) coin
export async function coinBal(S, pk) {
  const ok = (await scoreOf(S, pk)).cok;
  return coinsOf((await S.get(await wkOf(S, pk))) || { o0: ok }, ok);
}
export async function coinEarned(S, pk) {
  const ok = (await scoreOf(S, pk)).cok,
    w = (await S.get(await wkOf(S, pk))) || { o0: ok };
  return Math.max(0, Math.floor(ok - (w.o0 || 0) + (w.b || 0)));
}
// 28.11 (egasi: «hammasi serverda baholansin»): mijoz yuborgan (tekshirilmagan) to'g'ri javoblar XP va seriyaga qo'shiladi,
// lekin coin bermaydi — hamyon offseti (o0) shuncha oshadi. Coin faqat server baholagan oqimlardan (vazifa, test, sinov, duel, serial, blits).
export async function noCoinAct(S, pk, ok) {
  ok = Math.max(0, Math.floor(Number(ok) || 0));
  if (!ok || isKo(pk)) return;
  if (!(await walGet(S, pk))) return void (await walletEnsure(S, pk, (await scoreOf(S, pk)).cok));
  await wAtomic(S, pk, [['$.o0', J('$.o0') + ' + ' + ok / COIN_RULE.per]]); // 28.11: coin birligida (10 javob = 1 coin)
}
// afsonaviy soni: shl_<id> — sotilgan nusxalar (atomar)
async function limTake(S, it) {
  const r = await S.db
    .prepare(
      "INSERT INTO kv (k, v) VALUES (?1, '1') ON CONFLICT(k) DO UPDATE SET v = CAST(v AS INTEGER) + 1 WHERE CAST(v AS INTEGER) < ?2 RETURNING v",
    )
    .bind('shl_' + it.id, it.lim)
    .first();
  S.cache.delete('shl_' + it.id);
  return !!r;
}
async function limGive(S, it) {
  await S.db
    .prepare('UPDATE kv SET v = CAST(v AS INTEGER) - 1 WHERE k = ? AND CAST(v AS INTEGER) > 0')
    .bind('shl_' + it.id)
    .run();
  S.cache.delete('shl_' + it.id);
}
async function shopList(S) {
  const out = [];
  const t = now(),
    deal = dealOf(t);
  for (const it of SHOP) {
    const { id, ic, n, d, p, cur, cos, r, lim, ach, on } = it;
    if (on && !onSale(it, t)) continue;
    const x = {
      id,
      ic,
      n,
      d,
      p: priceOf(it, t),
      ...(id === deal ? { was: p } : {}),
      ...(on ? { bay: 1 } : {}),
      cur,
      ...(cos ? { cos } : {}),
      ...(r ? { r } : {}),
      ...(ach ? { ach: 1 } : {}),
    };
    if (lim) x.left = Math.max(0, lim - (Number(await S.get('shl_' + id)) || 0));
    out.push(x);
  }
  return out;
}
// noyob va undan yuqori xarid — ilovadagi «Yangi afsonalar» lentasi (oxirgi 30) va kanal uchun haftalik ro'yxat
async function annPush(S, w, it) {
  await kvUpdate(S, 'tg_ann', [], L =>
    [
      {
        n: String(w.name || '')
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .join(' '),
        id: it.id,
        it: it.n,
        r: it.r,
        ts: now(),
      },
      ...L,
    ].slice(0, 30),
  );
}
// 28.11 (egasi 20-poll, stavka/bozor xavfi qabul qilingan): coin harakatlari jurnali va bloklash.
// cjl — oxirgi 1000 yozuv {t, k, pk, n, to, x}; cban — {pk: 1} stavka, bozor va sovg'adan bloklangan.
export async function coinLog(S, k, pk, n, to = '', x = '') {
  await kvUpdate(S, 'cjl', [], L =>
    [{ t: now(), k, pk, n, ...(to ? { to } : {}), ...(x ? { x } : {}) }, ...L].slice(0, 1000),
  );
}
export const coinBanned = async (S, pk) => !!((await S.get('cban')) || {})[pk];
// kosmetikani egasidan olish (bozorga qo'yish) / berish (sotib olgan)
export async function ownTake(S, pk, id) {
  const k = await wkOf(S, pk),
    sl = SHOP_BY.get(id)?.cos;
  const r = await S.db
    .prepare(
      `UPDATE kv SET v = json_remove(${sl && SLOTS.includes(sl) ? `CASE WHEN json_extract(v, '$.${sl}') = ? THEN json_set(v, '$.${sl}', '') ELSE v END` : 'v'}, '$.own.${id}') WHERE k = ? AND json_extract(v, '$.own.${id}') IS NOT NULL`,
    )
    .bind(...(sl && SLOTS.includes(sl) ? [id] : []), k)
    .run();
  S.cache.delete(k);
  return r.meta.changes > 0;
}
export async function ownGive(S, pk, id) {
  if (isKo(pk)) return false;
  const ok = (await scoreOf(S, pk)).cok;
  await walletEnsure(S, pk, ok);
  return wAtomic(S, pk, [['$.own.' + id, '1']], `json_extract(v, '$.own.${id}') IS NULL`);
}
// 28.11 (egasi 20-poll): mavsum poygasi — topilgan + sarflangan (ishlatilgan) coin; boylar — balans; kolleksiya — bezaklar darajasi bo'yicha
export async function coinStat(S, pk) {
  const ok = (await scoreOf(S, pk)).cok;
  return statOf((await S.get(await wkOf(S, pk))) || { o0: ok }, ok);
}
// 09.12 (DOY-0043): ko'p odam uchun bitta batch — har biriga 4 so'rovdan ketma-ket (170 kishi ≈ 700 so'rov) do'kon va Boshni 11–20 s ochardi
export async function coinStats(S, pks) {
  const J = JSON.stringify(pks),
    [T, C] = await S.db.batch([
      S.db.prepare('SELECT pk, tg FROM mem WHERE tg IS NOT NULL AND pk IN (SELECT value FROM json_each(?))').bind(J),
      S.db
        .prepare(
          `WITH g AS (SELECT p.value root, COALESCE(m2.pk, p.value) pk FROM json_each(?) p LEFT JOIN mem m1 ON m1.pk = p.value LEFT JOIN mem m2 ON m2.tg = m1.tg)
           SELECT root, SUM(c) cok FROM (SELECT g.root, MIN(SUM(a.ok) / ${COIN_RULE.per}, ${COIN_RULE.day}) c FROM g JOIN act a ON a.pk = g.pk WHERE a.day >= '${COIN_RULE.from}' GROUP BY g.root, a.day) GROUP BY root`,
        )
        .bind(J),
    ]),
    tg = new Map(T.results.map(r => [r.pk, r.tg])),
    cok = new Map(C.results.map(r => [r.root, r.cok])),
    key = pk => (tg.has(pk) ? 'w3t_' + tg.get(pk) : 'w3_' + pk);
  await S.load(pks.map(key));
  return new Map(
    await Promise.all(
      pks.map(async pk => {
        const ok = cok.get(pk) || 0;
        return [pk, statOf((await S.get(key(pk))) || { o0: ok }, ok)];
      }),
    ),
  );
}
function statOf(w, ok) {
  const own = Object.keys(w.own || {})
    .map(id => SHOP_BY.get(id))
    .filter(x => x?.cos);
  return {
    earned: earnedOf(w, ok),
    spent: w.s || 0,
    bal: coinsOf(w, ok),
    kol: own.reduce((a, x) => a + ({ o: 1, n: 3, e: 8, a: 25 }[x.r] || 1), 0),
    kn: own.length,
  };
}
const coinsOf = balOf;
// Atomar o'zgartirish: json_set juftliklari (path, ifoda) + qo'shimcha WHERE shart. Qaytaradi: o'zgardimi
async function wAtomic(S, pk, sets, where = '1', binds = []) {
  const k = await wkOf(S, pk),
    expr = sets.map(([p, e]) => `'${p}', ${e}`).join(', ');
  const r = await S.db
    .prepare(`UPDATE kv SET v = json_set(v, ${expr}) WHERE (${where}) AND k = ?`)
    .bind(...binds, k)
    .run(); // ? tartibi: sets → where → k
  S.cache.delete(k);
  return r.meta.changes > 0;
}
const J = p => `COALESCE(json_extract(v, '${p}'), 0)`;
// 29.11 (egasi 16-poll): kirim-chiqim tarixi — cjh_<hamyon>, oxirgi 40 yozuv. Yozilmay qolsa ham coin amali buzilmaydi.
const histAdd = async (S, pk, n, why) =>
  kvUpdate(S, 'cjh_' + (await wkOf(S, pk)), [], L => [{ t: now(), n, w: why }, ...L].slice(0, 40)).catch(() => {});
export async function coinHist(S, pk) {
  const ok = (await scoreOf(S, pk)).cok,
    w = (await S.get(await wkOf(S, pk))) || { o0: ok };
  return {
    list: (await S.get('cjh_' + (await wkOf(S, pk)))) || [],
    quiz: Math.max(0, Math.floor(ok - (w.o0 || 0))),
    spent: w.s || 0,
  };
}
const PENDING = 'Navbatdagi mukofot';
async function addCoins(S, pk, n, once, why = 'Mukofot', mark = 1) {
  // topilgan bonus (kunlik tavan, sekinlashuv). once — '$.m7' kabi belgi: qiymati mark bo'lsa qayta berilmaydi
  // (bir martalik — 1; kuniga bir marta — kun satri). Qaytaradi: balansga qo'shilgan coin
  if (isKo(pk) || (!n && why !== PENDING)) return 0;
  const day = dayTK(),
    done = await wAtomic(
      S,
      pk,
      once ? [...earnSets(n, day), [once, mark === 1 ? '1' : `'${mark}'`]] : earnSets(n, day),
      // CAST: eski belgilar son (1), SQLite da son ≠ matn
      once ? `CAST(COALESCE(json_extract(v, '${once}'), '') AS TEXT) <> '${mark}'` : '1',
    );
  if (!done) return 0;
  const cok = (await scoreOf(S, pk)).cok,
    w = (await S.get(await wkOf(S, pk))) || {},
    got = balOf(w, cok) - balOf({ ...w, eb: (w.eb || 0) - (w.gl || 0) }, cok);
  if (got) await histAdd(S, pk, got, why);
  return got;
}
// topilmagan kirim: coin xaridi, o'tkazma, qaytarish — tavan va sekinlashuvsiz, poygaga sanalmaydi
export async function giveCoins(S, pk, n, why = 'Mukofot') {
  if (isKo(pk)) return false;
  await walletEnsure(S, pk, (await scoreOf(S, pk)).cok);
  if (!n) return false;
  const done = await wAtomic(S, pk, giveSets(n));
  if (done) await histAdd(S, pk, n, why);
  return done;
}
export async function earnCoins(S, pk, n, why) {
  if (isKo(pk) || !n) return 0;
  await walletEnsure(S, pk, (await scoreOf(S, pk)).cok);
  return addCoins(S, pk, n, undefined, why);
}
// Haftalik musobaqa sovrini — coin, har musobaqada (har fan alohida) bir marta.
// 11.10 musobaqasi (CT_OLD gacha): 500/300/200/100 + Premium kunlari (o'tkazilgan, o'zgarmaydi).
// 18.10 dan (egasi, 8-poll 11.10): Premium yo'q, faqat coin — TOP-10 ga 100, 90 … 10, kamida CT_MINSC/20 ball.
export const CT_OLD = '2026-10-11',
  CT_MINSC = 10;
export const CT_COINS = [100, 90, 80, 70, 60, 50, 40, 30, 20, 10],
  CT_COINS_OLD = [500, 300, 200, 100, 100, 100, 100, 100, 100, 100];
export const ctNew = cid => String(cid).slice(1, 11) > CT_OLD; // cid: 'cYYYY-MM-DD' yoki 'cYYYY-MM-DD_<fan>'
export async function contestCoins(S, pk, place, cid) {
  const n = (ctNew(cid) ? CT_COINS : CT_COINS_OLD)[place - 1];
  if (!n || isKo(pk)) return 0;
  await walletEnsure(S, pk, (await scoreOf(S, pk)).cok);
  return addCoins(S, pk, n, '$.ct_' + cid.replace(/[^a-z0-9]/gi, ''));
}
// Seminar yordami (S2/room ishlatadi): kind '50' | 'hint'. Inventarda bo'lsa — bittaga kamaytiradi va true
export async function useHelp(S, pk, kind) {
  const f = kind === '50' || kind === 'h5' ? '$.h5' : kind === 'hint' || kind === 'hn' ? '$.hn' : null;
  if (!f || !pk || isKo(pk)) return false;
  return wAtomic(S, pk, [[f, J(f) + ' - 1']], J(f) + ' > 0');
}
// Seriya bonuslari (7/30/100 kun) — bir martadan
async function streakBonus(S, pk, streak, wal = null) {
  // wal — ma'lum hamyon (berilgan bonuslar qayta so'ralmaydi)
  let got = 0;
  for (const [d, n] of [
    [7, COIN.m7],
    [30, COIN.m30],
    [100, COIN.m100],
  ])
    if (streak >= d && !wal?.['m' + d]) got += await addCoins(S, pk, n, '$.m' + d);
  return got;
}

// ---------- unvon ----------
export function rank33(xp) {
  let i = 0;
  RANKS33.forEach((r, k) => {
    if (xp >= r[2]) i = k;
  });
  const cur = RANKS33[i],
    nx = RANKS33[i + 1] || null;
  return {
    i,
    k: cur[0],
    name: cur[1],
    at: cur[2],
    xp,
    next: nx ? { k: nx[0], name: nx[1], at: nx[2] } : null,
    pct: nx ? Math.min(100, Math.floor(((xp - cur[2]) * 100) / (nx[2] - cur[2]))) : 100,
  };
}

// ---------- Xato kitobi (1-3-7-14, takror.mjs) ----------
const XK = pk => 'xk_' + pk;
// res: [{id, ok}]
export async function xkRecord(S, pk, res, t = now(), F = null) {
  if (!pk || isKo(pk) || !Array.isArray(res) || !res.length) return 0;
  const k = XK(pk),
    book = (await S.get(k)) || {};
  let ch = 0;
  if (!F) {
    const m = await S.db.prepare('SELECT fan FROM mem WHERE pk = ?').bind(pk).first();
    F = fanOf({ fan: m?.fan || 'jh' });
  } // kitob — fan profili: boshqa fan savoli yozilmaydi
  for (const x of res.slice(0, 80)) {
    const id = String(x?.id || '');
    if (!id || !inFan(await qGet(S, id), F)) continue;
    if (javobYoz(book, id, x.ok, t)) ch++;
  }
  if (!ch) return 0;
  await S.set(k, qisqart(book));
  return ch;
}
// Muddati kelgan savollar (≤ n) mashq ko'rinishida: xk.due va «Xatolar ustida ishlash» (modes.mjs smart.start) bitta navbatdan oladi
export async function xkNavbat(S, w, t = now(), n = 10) {
  const F = fanOf(w),
    book = (await S.get(XK(w.pk))) || {},
    r = rng('xk' + w.pk + t),
    qs = [];
  for (const id of xkDueIds(book, t)) {
    if (qs.length >= n) break;
    const q = await qGet(S, id);
    if (inFan(q, F)) qs.push({ ...strip(pub(q, r)), step: book[id][0] });
  }
  return { qs, ...xkStat(book, t) };
}

// ---------- serial ----------
const serDay = t => Math.floor((t + 5 * HOUR - SER_HOUR * HOUR) / DAY);
const serNextAt = t => (serDay(t) + 1) * DAY + SER_HOUR * HOUR - 5 * HOUR;
function serInfo(fan, st, t) {
  const sr = SERIAL[fan];
  if (!sr) return null;
  const d = st?.d || {},
    total = sr.eps.length,
    avail = st ? Math.min(total, serDay(t) - st.st + 1) : 1;
  const done = Object.keys(d).length,
    next = Array.from({ length: avail }, (_, i) => i + 1).find(i => d[i] === undefined) || 0;
  const ep = next || Math.min(total, avail + 1),
    e = sr.eps[ep - 1];
  return {
    fan,
    n: sr.n,
    e: sr.e,
    total,
    avail,
    done,
    ep,
    t: e.t,
    ready: next ? 1 : 0,
    miss: Math.max(0, avail - done - (next ? 1 : 0)),
    nextAt: avail < total ? serNextAt(t) : 0,
    end: done >= total ? 1 : 0,
  };
}

// ---------- juft seriya ----------
const PR = pk => 'jr3_' + pk;
// d{kun: bitlar}: 1 — a bajardi, 2 — b bajardi, 4 — a muzlatdi, 8 — b muzlatdi
const pairOk = m => (m & 1 || m & 4) && (m & 2 || m & 8);
export function pairStreak(p, t) {
  const d = p?.d || {};
  let n = 0,
    x = t;
  if (!pairOk(d[dayTK(x)] || 0)) x -= DAY;
  while (pairOk(d[dayTK(x)] || 0)) {
    n++;
    x -= DAY;
  }
  return n;
}
async function pairMark(S, pk, bit, day) {
  const pr = await S.get(PR(pk));
  if (!pr?.id) return null;
  const k = 'jp3_' + pr.id,
    p = await S.get(k);
  if (!p) return null;
  const b = p.a === pk ? bit : bit * 2,
    cur = p.d?.[day] || 0;
  if (cur & b) return p;
  p.d = { ...(p.d || {}), [day]: cur | b };
  const keys = Object.keys(p.d).sort();
  if (keys.length > PAIR_DAYS) for (const x of keys.slice(0, keys.length - PAIR_DAYS)) delete p.d[x];
  await S.set(k, p);
  return p;
}
const appUrl = (env, q = '') => miniUrl(env, q);
async function pairNotify(S, w, p, t) {
  const other = p.a === w.pk ? p.b : p.a,
    m = p.d?.[dayTK(t)] || 0,
    otherDone = p.a === w.pk ? m & 2 : m & 1;
  if (otherDone) return 0;
  const u = await S.db.prepare('SELECT tg, lang FROM tgu WHERE pk = ? AND blocked = 0').bind(other).first();
  if (!u?.tg) return 0;
  const nm =
      String(w.name || '')
        .trim()
        .split(/\s+/)
        .slice(-1)[0] || 'Do‘stingiz',
    n = pairStreak(p, t); // bugun hali ikkalasi emas — kechagacha
  const b = '🔥 <b>' + nm.replace(/[<>&]/g, '') + '</b> ',
    txt =
      u.lang === 'ru'
        ? b +
          'выполнил(а) задание дня! Ваша парная серия' +
          (n ? ' (' + n + ' дн.)' : '') +
          ' теперь зависит от вас — 10 вопросов, примерно 6 минут.'
        : u.lang === 'en'
          ? b +
            'has done today’s task! Your pair streak' +
            (n ? ' (' + n + ' days)' : '') +
            ' now depends on you — 10 questions, about 6 minutes.'
          : b +
            'bugungi vazifani bajardi! Juft seriyangiz' +
            (n ? ' (' + n + ' kun)' : '') +
            ' endi sizga bog‘liq — 10 savol, taxminan 6 daqiqa.';
  return (await capSend(
    S,
    u.tg,
    [
      msgOf(u.tg, txt, {
        inline_keyboard: [
          [
            {
              text: { ru: '▶ Задание дня', en: '▶ Today’s task' }[u.lang] || '▶ Bugungi vazifa',
              web_app: { url: appUrl(S.env || {}, '?hub=dt') },
            },
          ],
        ],
      }),
    ],
    'norm',
  ))
    ? 1
    : 0;
}

// ---------- Bugungi vazifa ----------
async function dtBuild(S, w, F, t) {
  const r = rng('dt' + w.pk + dayTK(t)),
    pool = await poolOf(S, w, F),
    used = new Set(),
    out = [];
  const book = (await S.get(XK(w.pk))) || {};
  for (const id of xkDueIds(book, t)) {
    if (out.length >= DT.MIST) break;
    const q = await qGet(S, id);
    if (inFan(q, F)) {
      out.push([q, 'x']);
      used.add(id);
    }
  }
  const st = await semTopic(S, w, F);
  if (st) {
    const sp = F.A ? F.A.Q.filter(q => q.t === st) : (await getQZ(S)).filter(q => q.t === st);
    for (const q of (
      await seenOrder(
        S,
        w.pk,
        sp.filter(q => !used.has(q.id)),
        r,
      )
    ).slice(0, DT.SEM)) {
      out.push([q, 's']);
      used.add(q.id);
    }
  }
  for (const q of await seenOrder(
    S,
    w.pk,
    pool.filter(q => !used.has(q.id)),
    r,
  )) {
    if (out.length >= DT.N) break;
    out.push([q, 'n']);
    used.add(q.id);
  }
  await seenAdd(
    S,
    w.pk,
    out.filter(x => x[1] !== 'x').map(x => x[0].id),
  );
  const qs = out.map(([q, why]) => ({ ...pub(q, r), why }));
  return {
    d: dayTK(t),
    st,
    ids: qs.map(q => q.id),
    cs: qs.map(q => q._c),
    why: qs.map(q => q.why),
    a: qs.map(() => null),
    done: 0,
    qs: qs.map(strip),
  };
}
async function dtFinish(S, w, F, s, t) {
  const right = s.a.filter((a, i) => a === s.cs[i]).length,
    res = { n: s.ids.length, right, coins: 0 };
  if (
    !isKo(w.pk) &&
    (
      await S.db
        .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
        .bind('dtf_' + s.d + '_' + w.pk, String(t))
        .run()
    ).meta.changes
  ) {
    await addAct(S, w.pk, s.ids.length, right);
    await xkRecord(
      S,
      w.pk,
      s.ids.map((id, i) => ({ id, ok: s.a[i] === s.cs[i] })),
      t,
      F,
    );
    await S.set('kd_' + s.d + '_' + w.pk, 1); // eski «kunlik ish» belgisi (me.stats.kd) ham bajarilgan
    res.coins += await addCoins(S, w.pk, COIN.dt, '$.dtd', 'Kunlik topshiriq', dayTK());
    const stR = await streakOf(S, w.pk);
    res.streak = stR.streak;
    res.coins += await streakBonus(S, w.pk, stR.streak);
    const p = await pairMark(S, w.pk, 1, s.d);
    if (p) {
      res.pair = pairStreak(p, t);
      try {
        res.notified = await pairNotify(S, w, p, t);
      } catch (e) {
        console.error('pairNotify', e?.stack || e);
      }
    }
  }
  return res;
}

// ---------- simulyator ----------
async function simLeft(S, w, t, prem) {
  return prem ? -1 : (await S.get('simw_' + weekStart(t) + '_' + w.pk)) ? 0 : 1;
} // -1 — cheksiz

// ---------- muzlatish (soatlik cron va testlar) ----------
// Kecha seriya (≥10 javob) bajarilmagan, lekin undan oldingi kun seriya tirik bo'lsa — muzlatish sarflanadi (fzd_<pk> ga kun yoziladi).
// Juft seriya: kecha sherigi(lari) vazifani bajarmagan bo'lsa — muzlatishi bor sherik uchun sarflanadi (juftlik saqlanadi).
async function freezeUse(S, pk, day) {
  const fk = 'fzd_' + pk,
    L = (await S.get(fk)) || [];
  if (L.includes(day)) return true;
  if (!(await wAtomic(S, pk, [['$.fz', J('$.fz') + ' - 1']], J('$.fz') + ' > 0'))) return false;
  for (const p of await pksOf(S, pk)) {
    const k = 'fzd_' + p,
      D = (await S.get(k)) || [];
    if (!D.includes(day)) await S.set(k, D.concat(day).slice(-60));
  } // hamyon akkauntga — muzlatish akkauntning hamma profiliga
  return true;
}
export async function v33Hourly(S, t = now()) {
  const y = dayTK(t - DAY),
    y2 = dayTK(t - 2 * DAY),
    mk = 'v33fz_' + dayTK(t);
  if (await S.get(mk)) return { skip: 1 };
  let n = 0;
  const { results: ws } = await S.db
    .prepare(
      "SELECT k FROM kv WHERE ((k >= 'w3_' AND k < 'w3`') OR (k >= 'w3t_' AND k < 'w3t`')) AND json_extract(v, '$.fz') > 0",
    )
    .all();
  const done = new Set();
  for (const r of ws) {
    const tgk = r.k.startsWith('w3t_'),
      pk0 = tgk
        ? (
            await S.db
              .prepare('SELECT pk FROM mem WHERE tg = ? ORDER BY pk LIMIT 1')
              .bind(Number(r.k.slice(4)))
              .first()
          )?.pk
        : r.k.slice(3);
    if (!pk0) continue;
    if (!tgk && (await tgOf(S, pk0))) await walletEnsure(S, pk0, 0); // qo'shilmagan eski profil hamyoni — avval akkaunt hamyoniga
    const pks = await pksOf(S, pk0),
      key = await wkOf(S, pk0);
    if (done.has(key)) continue;
    done.add(key);
    const a = await S.db
        .prepare(
          `SELECT day, SUM(n) n FROM act WHERE pk IN (${pks.map(() => '?').join(',')}) AND day IN (?, ?) GROUP BY day`,
        )
        .bind(...pks, y, y2)
        .all(),
      m = new Map(a.results.map(x => [x.day, x.n]));
    const fz = (await Promise.all(pks.map(p => S.get('fzd_' + p)))).flatMap(x => x || []);
    if (
      (m.get(y) || 0) < STREAK_N &&
      !fz.includes(y) &&
      ((m.get(y2) || 0) >= STREAK_N || fz.includes(y2)) &&
      (await freezeUse(S, pk0, y))
    )
      n++;
  }
  const { results: ps } = await S.db.prepare("SELECT k, v FROM kv WHERE k >= 'jp3_' AND k < 'jp3`'").all();
  for (const r of ps) {
    const p = parse(r.v);
    if (!p?.a || !p?.b) continue;
    const m = p.d?.[y] || 0;
    if (pairOk(m) || !pairOk(p.d?.[y2] || 0)) continue; // kecha bajarilgan yoki undan oldin seriya yo'q
    let add = 0;
    if (!(m & 5) && (await freezeUse(S, p.a, y))) add |= 4;
    if (!(m & 10) && (await freezeUse(S, p.b, y))) add |= 8;
    if (add) {
      p.d = { ...p.d, [y]: m | add };
      await S.set(r.k, p);
      n++;
    }
  }
  // eskirgan bir martalik belgilar (kunlik/haftalik)
  await S.db.batch([
    S.db.prepare("DELETE FROM kv WHERE k >= 'dtf_' AND k < ?").bind('dtf_' + dayTK(t - 7 * DAY)),
    S.db.prepare("DELETE FROM kv WHERE k >= 'simw_' AND k < ?").bind('simw_' + dayTK(t - 21 * DAY)),
    S.db.prepare("DELETE FROM kv WHERE k >= 'v33fz_' AND k < ?").bind('v33fz_' + dayTK(t - 7 * DAY)),
  ]);
  await S.set(mk, { t, n });
  return { ok: 1, n };
}

// ---------- v33.home: Bosh/Profil uchun hammasi bitta so'rovda ----------
async function home(S, w, b) {
  const t = tNow(S, b),
    F = fanOf(w),
    day = dayTK(t),
    wk = weekStart(t);
  const kk = [
    await wkOf(S, w.pk),
    XK(w.pk),
    'dt_' + w.pk,
    SERK(F, w.pk),
    PR(w.pk),
    'simr_' + w.pk,
    'simw_' + wk + '_' + w.pk,
    'fzd_' + w.pk,
    'cfg_' + w.gr,
    'tp_' + w.pk,
    'kd_' + day + '_' + w.pk,
    'lvg_' + w.gr,
    ...(w.tg ? [XKS(w.tg)] : []), // 16.12 (P5): sertifikat takrori ham shu so'rovda
  ]; // lvg_ — guruhga ochilgan jonli o'yin kodi (shu so'rov ichida, qo'shimcha o'qishsiz)
  const [str, sp, sa, ss, kvr] = await S.db.batch([
    streakSql(S, w.pk),
    ...scoreSql(S, w.pk),
    S.db.prepare(`SELECT k, v FROM kv WHERE k IN (${kk.map(() => '?').join(',')})`).bind(...kk),
  ]);
  kk.forEach(k => {
    S.cache.set(k, undefined);
  });
  for (const r of kvr.results) S.put(r.k, r.v);
  const st = await streakOf(S, w.pk, str.results),
    sc = await scoreOf(S, w.pk, [sp.results[0], sa.results[0], ss.results[0]]);
  let wal = await walletEnsure(S, w.pk, sc.cok);
  if (!isKo(w.pk))
    for (const it of SHOP)
      if (it.ach && !wal.own?.[it.id] && ACH[it.ach]?.(st)) {
        await wAtomic(S, w.pk, [['$.own.' + it.id, '1']]);
        wal = await walGet(S, w.pk);
      }
  const rk = rank33(sc.score);
  let up = null;
  if (!isKo(w.pk)) {
    if (wal.rk === undefined)
      await wAtomic(S, w.pk, [['$.rk', String(rk.i)]]); // birinchi ko'rish — tantanasiz
    else if (
      rk.i > wal.rk &&
      (await wAtomic(S, w.pk, [['$.rk', String(rk.i)]], `COALESCE(json_extract(v, '$.rk'), -1) < ${rk.i}`))
    )
      up = { from: RANKS33[wal.rk]?.[0] || 'bronza', to: rk.k, name: rk.name };
    const bonus = await streakBonus(S, w.pk, st.streak, wal);
    const late =
      wal.q && (wal.gd !== dayTK() || wal.gn < EARN.day) ? await addCoins(S, w.pk, 0, undefined, PENDING) : 0;
    if (bonus || late || up) wal = (await walGet(S, w.pk)) || wal;
  }
  // 28.11: bog'liq bo'lmagan o'qishlar parallel (Bosh sahifa tezligi)
  const [p, book0, ds, serRaw, pr] = await Promise.all([
      premiumOf(S, w.gr, w.pk),
      S.get(XK(w.pk)),
      S.get('dt_' + w.pk),
      S.get(SERK(F, w.pk)),
      S.get(PR(w.pk)),
    ]),
    prem = p.on ? 1 : 0;
  // Bugungi vazifa: bugungi sessiya bo'lsa — uning holati, bo'lmasa — reja (aralashma)
  const book = book0 || {},
    xs = xkStat(book, t);
  let dt;
  if (ds && ds.d === day) {
    const a = ds.a.filter(x => x !== null).length;
    dt = {
      n: ds.ids.length,
      answered: a,
      right: ds.a.filter((x, i) => x === ds.cs[i]).length,
      done: ds.done ? 1 : 0,
      mix: {
        n: ds.why.filter(x => x === 'n').length,
        x: ds.why.filter(x => x === 'x').length,
        s: ds.why.filter(x => x === 's').length,
      },
    };
  } else {
    const x = Math.min(DT.MIST, xs.due),
      s = w.sgr ? DT.SEM : 0;
    dt = { n: DT.N, answered: 0, right: 0, done: 0, mix: { n: DT.N - x - s, x, s } };
  }
  // Serial (faqat JH va DHN)
  const ser = serInfo(F.id, serRaw, t);
  // Juft seriya
  let pair = null;
  if (pr?.id) {
    const pa = await S.get('jp3_' + pr.id);
    if (pa) {
      const m = pa.d?.[day] || 0,
        me = pa.a === w.pk,
        nm = await S.db.prepare('SELECT name FROM mem WHERE pk = ?').bind(pr.w).first();
      pair = {
        name: nm?.name || '',
        n: pairStreak(pa, t),
        me: (me ? m & 1 : m & 2) ? 1 : 0,
        them: (me ? m & 2 : m & 1) ? 1 : 0,
        since: pa.ts,
      };
    }
  }
  // Sud zali — mavjud yakshanba 20:00 musobaqasi
  let cid = contestId(t + ((7 - new Date(t + 5 * HOUR).getUTCDay()) % 7) * DAY);
  let win = contestWin(cid);
  if (t > win.grace) {
    cid = contestId(t + 7 * DAY);
    win = contestWin(cid);
  }
  const simr = await S.get('simr_' + w.pk);
  // 11.10 (Premium birinchi o'rinda): Bosh kartasi — holat + haqiqiy narx. Chegirma/taymer faqat serverdagi faol taklif (of_) yoki jamoa chegirmasi bo'lsa
  const pp = {
    until: p.until || 0,
    free: p.free ? 1 : 0,
    trial: p.trial ? 1 : 0,
    grace: p.grace ? p.graceUntil : 0,
    temp: p.temp ? 1 : 0,
  };
  // shortcut: umumiy aksiya tasmasi faqat PLAN_DEF dagi sana bo'yicha (D1 o'qishini tejash); aksiya plan.set orqali berilsa — shu yerda planOf kerak
  const sale1111 = PLAN_DEF.sale_until > now() && !p.free && !p.temp;
  if (sale1111 || !p.on || p.trial || p.grace || (p.until && p.until - now() <= 3 * DAY)) {
    // narx kerak: aksiya, bepul, sinov, imtiyoz yoki ≤ 3 kun qolgan
    const plan = await planOf(S),
      pr = await priceFor(S, plan, w.pk),
      of = pr.until ? await offerOf(S, w.pk) : null;
    Object.assign(pp, {
      price: pr.price,
      full: pr.full,
      days: pr.days,
      offerUntil: pr.until || 0,
      offerK: pr.sale ? '1111' : of?.k || '',
      yrSale: pr.sale && plan.yr_on ? salePrice(plan, plan.yr_price) : 0,
      team: pr.teamOn ? 1 : 0,
      trialDays: !p.on && !p.trialUsed && plan.trial > 0 ? plan.trial : 0,
    });
  }
  const lvc = await S.get('lvg_' + w.gr),
    lvr = lvc ? await S.get('lr_' + lvc) : null;
  return {
    ok: 1,
    t,
    fan: F.id,
    prem,
    pp,
    ...(lvr?.gr === w.gr && liveOpen(lvr, now()) ? { lv: { code: lvc, title: lvr.title } } : {}),
    rank: { ...rk, up },
    xp: sc.score,
    xpFree: Math.max(0, sc.score - (wal.xs || 0)),
    coins: coinsOf(wal, sc.cok),
    inv: { fz: wal.fz || 0, h5: wal.h5 || 0, hn: wal.hn || 0 },
    own: Object.keys(wal.own || {}),
    fr: wal.fr || '',
    th: wal.th || '',
    nc: wal.nc || '',
    un: wal.un || '',
    dk: wal.dk || '',
    gb: wal.gb || '',
    ul: wal.ul || '', // 17.12: taqilgan poyga transporti
    premAt: wal.pt ? wal.pt + 30 * DAY : 0, // coin evaziga Premium yana qachon olinadi (0 — hozir)
    streak: { ...st, fz: wal.fz || 0, frozen: ((await S.get('fzd_' + w.pk)) || []).slice(-7) },
    dt,
    xk: { ...xs, sert: w.tg ? xkStat(await S.get(XKS(w.tg)), t).due : 0 },
    ser,
    pair,
    sud: { cid, open: win.open, close: win.close, fmt: contestFmt(cid), live: t >= win.open && t <= win.close ? 1 : 0 },
    sim: { last: simr || null, left: await simLeft(S, w, t, prem) },
    stats: { total: sc.n, correct: sc.ok, acc: sc.n ? Math.round((sc.ok * 100) / sc.n) : 0 },
    nb: wal.own?.nb_bilim ? 1 : 0,
    cert: wal.own?.cert ? 1 : 0, // «Huquq bilimdoni» nishoni, Doyse sertifikati
    shop: await shopList(S),
    more: Object.fromEntries(
      Object.entries({ ai: 30, tq: 60, fu: 60 }).map(([k, v]) => [k, examSeason(t) ? Math.round(v / 2) : v]),
    ), // m6.more narxi
  };
}

const auth = (S, b) => whoAuth(S, b);
// 25.10 (Huquq oilasi, 12-poll): kanal a'zoligi uchun +3 kun Premium — Telegram akkauntiga bir marta (ko'p fanli profil takror olmaydi)
export const CHN_BONUS_DAYS = 3;
export const IG_BONUS_DAYS = 3; // 25.12 (Sultan): Instagramda kuzatgani uchun, bir marta
async function chnBonus(S, pk, tg) {
  const bk = 'chnb_' + tg;
  if (await S.get(bk)) return 0;
  await S.set(bk, now());
  await grantDays(S, pk, CHN_BONUS_DAYS, 'chn');
  await S.set('chnc_' + pk, { t: now() }); // coin darhol emas — chnCoin (bir martalikni chnb_<tg> kafolatlaydi)
  return CHN_BONUS_DAYS;
}
// 29.11 (egasi): 50 coin 7 kun a'zo qolgandan keyin — yangi akkaunt ochib, kirib-chiqib coin yig'ishga qarshi.
// Oraliqda kanaldan chiqsa — coin yo'qoladi (bonus bir marta, qayta kirsa ham qaytmaydi).
export const CHN_COIN = 50,
  CHN_COIN_WAIT = 7 * DAY,
  CHN_TTL = 3600e3; // 29.11 (egasi): a'zolik keshi 1 soat — chiqib ketgan odamga darvoza ko'pi bilan 1 soatda qaytadi
export const chnCoinDue = (p, t, sub) => (!p ? '' : !sub ? 'drop' : t - p.t >= CHN_COIN_WAIT ? 'pay' : 'wait');
const chnMember = cm =>
  ['member', 'administrator', 'creator'].includes(cm.result?.status) ||
  (cm.result?.status === 'restricted' && cm.result.is_member)
    ? 1
    : 0;
async function chnCoin(S, pk, t, sub) {
  const k = 'chnc_' + pk,
    d = chnCoinDue(await S.get(k), t, sub);
  if (d === 'drop' || d === 'pay') await S.del(k); // to'lashdan oldin o'chiriladi — ikki so'rov ikki marta to'lamaydi
  return d === 'pay' && (await earnCoins(S, pk, CHN_COIN, 'Kanal obunasi')) ? CHN_COIN : 0;
}
// Bosh sahifa ochilganda: 7 kun to'lgan kutayotgan coin bo'lsa — a'zolikni qayta tekshirib to'laydi yoki bekor qiladi
async function chnCoinTick(S, pk, t) {
  if (chnCoinDue(await S.get('chnc_' + pk), t, 1) !== 'pay') return 0;
  const u = await S.db.prepare('SELECT tg FROM tgu WHERE pk = ?').bind(pk).first();
  const cm = u?.tg ? await tgApi(S.env, 'getChatMember', { chat_id: CHN, user_id: u.tg }).catch(() => null) : null;
  return cm?.ok ? chnCoin(S, pk, t, chnMember(cm)) : 0; // tekshirib bo'lmasa — keyingi ochilishda
}
let biTekshirildi = false;
export const CHN = '-1003824613070'; // @huquq_juraev — raqamli id: username o'zgarsa ham ishlaydi
const SERK = (F, pk) => (F.id === 'jh' ? 'ser4_' : 'ser3_') + pk; // 13.10 (QARORLAR-QUIZ-NURPAY 103): JH serial = NurPay — yangi kalit, eski progress ser3_ da   // markaziy kanal (13.10: huquq_klubi o'rniga)
export const PUBLIC_V33 = {
  async 'v33.home'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    await chnCoinTick(S, w.pk, now()).catch(() => 0);
    if (!biTekshirildi) (biTekshirildi = true), S.later?.(botInsta2(S).catch(() => 0)); // 25.12: deploydan keyin darhol
    return home(S, w, b);
  },

  // ---------- do'kon ----------
  async 'shop.buy'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    if (!rateOk('shop:' + w.pk, 12)) return { err: 'slow' };
    const it = SHOP_BY.get(String(b.id || ''));
    if (!it) return { err: 'item' };
    const t = tNow(S, b),
      sc = await scoreOf(S, w.pk),
      wal = await walletEnsure(S, w.pk, sc.cok);
    if (it.cos && wal.own?.[it.id]) return { err: 'owned' };
    if (it.ach) return { err: 'ach' };
    if (!onSale(it, t)) return { err: 'item' };
    const P = priceOf(it, t);
    const nx = it.days ? (wal.pt || 0) + it.every * DAY : 0;
    if (nx > t) return { err: 'month', next: nx }; // Premium coin evaziga — `every` kunda bir marta
    const bal = coinsOf(wal, sc.cok);
    if (bal < P) return { err: 'coins', need: P, have: bal };
    const have = `${balSql(sc.cok)} >= ${P}`,
      sets = [['$.s', J('$.s') + ' + ' + P]];
    let where = have;
    if (it.cos) {
      sets.push(['$.own.' + it.id, '1']);
      where += ` AND json_extract(v, '$.own.${it.id}') IS NULL`;
    } else if (it.days) {
      sets.push(['$.pt', String(t)]);
      where += ` AND ${J('$.pt')} <= ${t - it.every * DAY}`;
    } // $.pt — oxirgi xarid vaqti
    else {
      if ((wal[it.id] || 0) >= it.max) return { err: 'max', max: it.max };
      sets.push(['$.' + it.id, J('$.' + it.id) + ' + 1']);
      where += ` AND ${J('$.' + it.id)} < ${it.max}`;
    }
    if (it.lim && !(await limTake(S, it))) return { err: 'sold' };
    if (!(await wAtomic(S, w.pk, sets, where))) {
      if (it.lim) await limGive(S, it);
      return { err: 'retry' };
    }
    await histAdd(S, w.pk, -P, it.n);
    if (it.cos && it.r && it.r !== 'o') {
      await annPush(S, w, it);
      await (await import('./y9.mjs'))
        .annChat(
          S,
          String(w.name || '')
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .join(' '),
          it.n,
          it.r,
        )
        .catch(() => 0);
    }
    const nw = await walGet(S, w.pk);
    if (it.days)
      return {
        ok: 1,
        id: it.id,
        until: await grantDays(S, w.pk, it.days, 'shop'),
        coins: coinsOf(nw, sc.cok),
        premAt: nw.pt + it.every * DAY,
      }; // 'shop' — faol pullik obuna manbasi saqlanadi (premium.mjs BONUS_SRC)
    return {
      ok: 1,
      id: it.id,
      coins: coinsOf(nw, sc.cok),
      inv: { fz: nw.fz || 0, h5: nw.h5 || 0, hn: nw.hn || 0 },
      own: Object.keys(nw.own || {}),
    };
  },
  // Kosmetikani taqish: fr / th — sotib olingan id yoki '' (yechish)
  async 'shop.equip'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const wal = await walGet(S, w.pk);
    if (!wal) return { err: 'item' };
    const sets = [];
    for (const f of SLOTS)
      if (b[f] !== undefined) {
        const id = String(b[f] || '');
        if (id && (!wal.own?.[id] || SHOP_BY.get(id)?.cos !== f)) return { err: 'item' };
        sets.push(['$.' + f, `'${id}'`]);
      }
    if (!sets.length) return { err: 'item' };
    await wAtomic(S, w.pk, sets);
    const nw = await walGet(S, w.pk);
    return { ok: 1, ...Object.fromEntries(SLOTS.map(f => [f, nw[f] || ''])) };
  },
  // «📜 Doyse sertifikati» (sotib olingan bo'lsa): site/diploma.html?d=<id> uchun yozuv (dip_<id>, retain.mjs dip.get) — har ochishda joriy ism, fan, unvon va sana
  async 'shop.cert'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const wal = await walGet(S, w.pk);
    if (!wal?.own?.cert) return { err: 'item' };
    let id = wal.ci;
    if (!id) {
      id = rnd(12);
      await wAtomic(S, w.pk, [['$.ci', `'${id}'`]]);
    }
    const t = tNow(S, b),
      F = fanOf(w),
      rk = rank33((await scoreOf(S, w.pk)).score);
    await S.set('dip_' + id, {
      id,
      kind: 'cert',
      gr: w.sgr || '',
      mon: dayTK(t).slice(0, 7),
      name: w.name,
      fan: F.A ? F.A.n : 'Jinoyat huquqi',
      rank: rk.name,
      score: rk.xp,
      ts: t,
    });
    return { ok: 1, id, url: (S.env?.APP_URL || 'https://doyse.uz') + '/diploma?d=' + id };
  },

  // ---------- Bugungi vazifa ----------
  async 'dt.get'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (!rateOk('dt:' + w.pk, 20)) return { err: 'slow' };
    const t = tNow(S, b),
      F = fanOf(w),
      k = 'dt_' + w.pk,
      cur = await S.get(k);
    if (cur && cur.d === dayTK(t)) return { ok: 1, d: cur.d, st: cur.st, qs: cur.qs, a: cur.a, done: cur.done };
    const s = await dtBuild(S, w, F, t);
    if (!isKo(w.pk)) await S.set(k, s);
    return { ok: 1, d: s.d, st: s.st, qs: s.qs, a: s.a, done: 0 };
  },
  // {i, j} — bitta javob (j — variant indeksi, -1 — javobsiz) yoki {ans: [...]} — bir nechta; birinchi javob hisoblanadi. Hammasi javob berilgach — yakun (bir marta)
  async 'dt.ans'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    if (!rateOk('dta:' + w.pk, 30)) return { err: 'slow' };
    const t = tNow(S, b),
      k = 'dt_' + w.pk,
      s = await S.get(k);
    if (!s || s.d !== dayTK(t)) return { err: 'nosess' };
    const list = Array.isArray(b.ans) ? b.ans.map((a, i) => [i, a]) : [[Number(b.i), b.j]];
    for (const [i, a] of list)
      if (
        Number.isInteger(i) &&
        i >= 0 &&
        i < s.ids.length &&
        s.a[i] === null &&
        Number.isInteger(a) &&
        a >= -1 &&
        a <= 3
      )
        s.a[i] = a;
    const all = s.a.every(x => x !== null),
      out = { ok: 1, a: s.a, right: s.a.filter((x, i) => x === s.cs[i]).length };
    if (all && !s.done) {
      s.done = 1;
      await S.set(k, s);
      out.done = 1;
      out.res = await dtFinish(S, w, fanOf(w), s, t);
    } else await S.set(k, s);
    return out;
  },

  // ---------- Xato kitobi ----------
  // Mijoz har mashqdan keyin yuboradi (Blits, Aqlli mashq, DHN, o'yinlar…): res [{id, ok}]
  // bank: 'sert' — sertifikat banki savollari (id — 's' + sert_savol.id), alohida kitob: fan profili shart emas
  async 'xk.ans'(S, b) {
    if (b.bank === 'sert') {
      const s = await webWho(S, b);
      if (!s?.tg || isKo(s.pk)) return { err: 'auth' };
      if (!rateOk('xks:' + s.tg, 20)) return { err: 'slow' };
      const res = (Array.isArray(b.res) ? b.res : [])
        .slice(0, 80)
        .map(x => ({ id: /^s\d{1,10}$/.test(String(x?.id || '')) ? String(x.id).slice(1) : '', ok: x?.ok ? 1 : 0 }))
        .filter(x => x.id);
      return { ok: 1, ...((await sertYoz(S, s.tg, res, { t: tNow(S, b), tekshir: true })) || { n: 0 }) };
    }
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    if (!rateOk('xk:' + w.pk, 20)) return { err: 'slow' };
    const t = tNow(S, b),
      n = await xkRecord(S, w.pk, Array.isArray(b.res) ? b.res : [], t, fanOf(w));
    return { ok: 1, n, ...xkStat((await S.get(XK(w.pk))) || {}, t) };
  },
  // Muddati kelgan savollar (eng eskisidan, ≤ 20) — mashq rejimida (c, e bilan); javoblar xk.ans orqali
  async 'xk.due'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    return { ok: 1, ...(await xkNavbat(S, w, tNow(S, b), Math.min(20, Number(b.n) || 10))) };
  },

  // ---------- 13.10 (QARORLAR-QUIZ-NURPAY 42–46, 86–87): @huquq_juraev a'zoligi ----------
  // Telegram'siz (kodli) kirganlar va tekshirib bo'lmasa (bot admin emas, tarmoq) — to'sqinlik qilinmaydi (sub:1).
  async 'chn.sub'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    const k = 'chn_' + w.pk,
      t = now(),
      c = await S.get(k);
    const u = await S.db.prepare('SELECT tg FROM tgu WHERE pk = ?').bind(w.pk).first();
    // Q5 (12.12): yangi sayt (hammaga=1) — Telegram'siz hisob ham to'xtatiladi: avval Telegram ulanadi, keyin a'zolik tekshiriladi
    if (!u?.tg) return b.hammaga ? { ok: 1, sub: 0, notg: 1 } : { ok: 1, sub: 1 };
    const ig = (await S.get('igb_' + u.tg)) ? 1 : 0; // 25.12: Instagram qadami (ig.ok)
    if (c && c.s && t - c.t < CHN_TTL) return { ok: 1, sub: 1, ig, bonus: await chnBonus(S, w.pk, u.tg) };
    if (!rateOk('chn:' + w.pk, 20)) return { ok: 1, sub: 0, ig };
    const cm = await tgApi(S.env, 'getChatMember', { chat_id: CHN, user_id: u.tg }).catch(() => null);
    if (!cm?.ok) return { ok: 1, sub: 1, ig };
    const sub = chnMember(cm);
    if (sub) await S.set(k, { s: 1, t });
    else if (c) await S.del(k);
    const bonus = sub ? await chnBonus(S, w.pk, u.tg) : 0;
    // left: bonusni olib chiqib ketgan — darvoza «qaytib keling» matni bilan, coinsiz (29.11 egasi)
    const left = sub ? 0 : (await S.get('chnb_' + u.tg)) ? 1 : 0;
    return { ok: 1, sub, ig, bonus, left, coin: await chnCoin(S, w.pk, t, sub) };
  },

  // ---------- 25.12 (Sultan): Instagram qadami ----------
  // Instagram obunani bildirmaydi — «Kuzatdim» ga ishoniladi; bonus Telegram akkauntiga bir marta (igb_<tg>).
  async 'ig.ok'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (!rateOk('ig:' + w.pk, 6)) return { err: 'slow' };
    const u = await S.db.prepare('SELECT tg FROM tgu WHERE pk = ?').bind(w.pk).first();
    const key = u?.tg ? 'igb_' + u.tg : 'igp_' + w.pk;
    if (await S.get(key)) return { ok: 1, bonus: 0 };
    await S.set(key, now());
    await kvUpdate(S, 'ig_soni', 0, n => (Number(n) || 0) + 1).catch(() => {});
    if (!u?.tg || isKo(w.pk)) return { ok: 1, bonus: 0 }; // bonus faqat Telegram hisobiga (ko'p akkaunt bilan yig'ishga qarshi)
    await grantDays(S, w.pk, IG_BONUS_DAYS, 'ig');
    return { ok: 1, bonus: IG_BONUS_DAYS };
  },

  // ---------- serial ----------
  async 'ser.get'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    const t = tNow(S, b),
      F = fanOf(w),
      sr = SERIAL[F.id];
    if (!sr) return { err: 'fan' };
    const k = SERK(F, w.pk);
    let st = await S.get(k);
    if (!st) {
      st = { st: serDay(t), d: {} };
      if (!isKo(w.pk)) await S.set(k, st);
    }
    const info = serInfo(F.id, st, t),
      ep = Number(b.ep) || info.ep;
    if (!(ep >= 1 && ep <= info.avail)) return { err: 'locked', nextAt: info.nextAt, info };
    const e = sr.eps[ep - 1],
      r = rng('sr' + w.pk + F.id + ep),
      done = st.d[ep] !== undefined;
    return {
      ok: 1,
      info,
      ep,
      t: e.t,
      s: e.s,
      qs: e.q.map(q => strip(pub({ ...q, ser: 1, fan: F.id }, r))),
      done: done ? 1 : 0,
      right: done ? st.d[ep] : null,
      cliff: done ? e.cliff : '',
    };
  },
  async 'ser.done'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const t = tNow(S, b),
      F = fanOf(w),
      sr = SERIAL[F.id];
    if (!sr) return { err: 'fan' };
    const k = SERK(F, w.pk),
      st = await S.get(k);
    if (!st) return { err: 'nosess' };
    const info = serInfo(F.id, st, t),
      ep = Number(b.ep);
    if (!(ep >= 1 && ep <= info.avail)) return { err: 'locked' };
    const e = sr.eps[ep - 1],
      r = rng('sr' + w.pk + F.id + ep),
      qs = e.q.map(q => pub({ ...q, ser: 1, fan: F.id }, r)),
      a = Array.isArray(b.ans) ? b.ans : [];
    const right = qs.filter((q, i) => a[i] === q._c).length,
      out = { ok: 1, ep, right, n: qs.length, cliff: e.cliff, coins: 0 };
    if (st.d[ep] === undefined) {
      st.d[ep] = right;
      await S.set(k, st);
      await addAct(S, w.pk, qs.length, right);
      await xkRecord(
        S,
        w.pk,
        qs.map((q, i) => ({ id: q.id, ok: a[i] === q._c })),
        t,
        F,
      );
      out.coins = await addCoins(S, w.pk, COIN.ep, '$.epd', 'Serial', dayTK());
    } else out.dup = 1;
    out.info = serInfo(F.id, st, t);
    return out;
  },

  // ---------- juft seriya ----------
  async 'pair.invite'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    if (await S.get(PR(w.pk))) return { err: 'paired' };
    let code = await S.get('ji3_' + w.pk);
    if (!code) {
      code = rnd(8, 'abcdefghjkmnpqrstuvwxyz23456789');
      await S.set('jc3_' + code, w.pk);
      await S.set('ji3_' + w.pk, code);
    }
    return { ok: 1, code, url: 'https://t.me/' + botName(S.env || {}) + '?startapp=pair_' + code };
  },
  async 'pair.join'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const code = String(b.code || '')
        .replace(/^pair_/, '')
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 12),
      by = code && (await S.get('jc3_' + code));
    if (!by) return { err: 'code' };
    if (by === w.pk) return { err: 'self' };
    if (await S.get(PR(w.pk))) return { err: 'paired' };
    if (await S.get(PR(by))) return { err: 'taken' };
    const id = rnd(10, 'abcdefghjkmnpqrstuvwxyz23456789');
    if (
      !(
        await S.db
          .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
          .bind(PR(by), JSON.stringify({ id, w: w.pk }))
          .run()
      ).meta.changes
    )
      return { err: 'taken' };
    S.cache.delete(PR(by));
    await S.set(PR(w.pk), { id, w: by });
    await S.set('jp3_' + id, { a: by, b: w.pk, ts: tNow(S, b), d: {} });
    await S.del('jc3_' + code);
    await S.del('ji3_' + by);
    const nm = await S.db.prepare('SELECT name FROM mem WHERE pk = ?').bind(by).first();
    return { ok: 1, with: nm?.name || '' };
  },
  async 'pair.leave'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const pr = await S.get(PR(w.pk));
    if (!pr) return { ok: 1 };
    await S.del(PR(w.pk));
    await S.del(PR(pr.w));
    await S.del('jp3_' + pr.id);
    return { ok: 1 };
  },

  // ---------- imtihon simulyatori ----------
  async 'sim.start'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (!rateOk('sim:' + w.pk, 4)) return { err: 'slow' };
    const t = tNow(S, b),
      F = fanOf(w),
      prem = (await premiumOf(S, w.gr, w.pk)).on;
    if (!prem && !isKo(w.pk)) {
      // bepul — haftasiga 1 marta (atomar belgi)
      const r0 = await S.db
        .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
        .bind('simw_' + weekStart(t) + '_' + w.pk, String(t))
        .run();
      S.cache.delete('simw_' + weekStart(t) + '_' + w.pk);
      if (!r0.meta.changes) return { err: 'limit', week: weekStart(t) };
    }
    const r = rng('sim' + w.pk + t),
      pool = await poolOf(S, w, F, true),
      qs = (await seenOrder(S, w.pk, pool, r)).slice(0, SIM.N).map(q => pub(q, r, false));
    await seenAdd(
      S,
      w.pk,
      qs.map(q => q.id),
    );
    if (!isKo(w.pk)) await S.set('sim_' + w.pk, { ts: t, ids: qs.map(q => q.id), cs: qs.map(q => q._c) });
    return { ok: 1, n: qs.length, min: SIM.MIN, ends: t + SIM.MIN * 60e3, qs: qs.map(strip) };
  },
  // ans — har savolga tanlangan variant indeksi (null — javobsiz). Vaqt tugagach ham qabul qilinadi (late: 1), mijoz taymer bilan o'zi yuboradi
  async 'sim.finish'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const t = tNow(S, b),
      s = await S.get('sim_' + w.pk);
    if (!s?.ids) return { err: 'nosess' };
    await S.del('sim_' + w.pk);
    const a = Array.isArray(b.ans) ? b.ans : [],
      rev = [],
      per = {};
    let right = 0,
      n = 0;
    for (let i = 0; i < s.ids.length; i++) {
      const q = await qGet(S, s.ids[i]);
      if (!q) continue;
      const ai = Number.isInteger(a[i]) ? a[i] : null,
        ok = ai === s.cs[i];
      if (ok) right++;
      if (ai !== null) n++;
      const p = per[q.t] || (per[q.t] = [0, 0]);
      p[0]++;
      if (ok) p[1]++;
      rev.push({ id: q.id, c: s.cs[i], a: ai, e: q.e, s: srcOf(q) });
    }
    const pct = s.ids.length ? Math.round((right * 100) / s.ids.length) : 0,
      [grade, gname] = gradeOf(pct);
    const late = t > s.ts + (SIM.MIN + SIM.GRACE) * 60e3 ? 1 : 0,
      res = { ts: t, n: s.ids.length, right, pct, grade, gname };
    await S.set('simr_' + w.pk, res);
    if (n) await addAct(S, w.pk, n, right);
    await xkRecord(
      S,
      w.pk,
      rev.filter(x => x.a !== null).map(x => ({ id: x.id, ok: x.a === x.c })),
      t,
      fanOf(w),
    );
    if (!fanOf(w).A)
      for (const [tp, [nn, ok]] of Object.entries(per)) if (isMission(tp)) await ltBump(S, w.pk, tp, nn, ok); // JH zaif mavzular statistikasi
    await examPrize(S, w, res, late);
    return { ok: 1, ...res, late, per, rev };
  },
};
// 12.11 (Fan imtihoni — saytda va Mini App'da bitta): «5» — nishon, «4» va «5» — sertifikat (center.mjs exam.finish qoidasi)
async function examPrize(S, w, res, late) {
  if (late) return; // vaqtdan keyin yuborilgan natija — mukofotsiz
  if (res.grade === 5)
    await award(S, w.pk, ['exam'], await S.db.prepare('SELECT tg, lang FROM tgu WHERE pk = ?').bind(w.pk).first());
  if (res.grade >= 4 && !isKo(w.pk)) {
    res.cert = 'X' + rnd(8);
    await S.set('ct_' + res.cert, {
      name: w.name,
      gr: w.sgr || '',
      kind: 'exam',
      pct: res.pct,
      grade: res.grade,
      ts: res.ts,
    });
  }
}
// 3-bosqich sayqali (QARORLAR-SAYT-v2 115): Creator o'yini har 100 o'ynalishda muallifga coin — sayt3.mjs chaqiradi
// Jonli o'yin kuchaytirgichi (sayt3.mjs live.pu): balans yetsa — atomar yechiladi (shop.buy sharti bilan bir xil)
export async function spendCoins(S, pk, n, why = 'Xarid') {
  if (isKo(pk)) return false;
  const ok = (await scoreOf(S, pk)).cok;
  await walletEnsure(S, pk, ok);
  const done = await wAtomic(S, pk, [['$.s', J('$.s') + ' + ' + n]], `${balSql(ok)} >= ${n}`);
  if (done) await histAdd(S, pk, -n, why);
  return done;
}
// 16.11 Mini App v6 jokerlari (mini6.mjs m6.jk): atomar yechish (spendCoins sharti) + yangi balans
export async function coinSpend(S, pk, n, why = 'Xarid') {
  if (isKo(pk)) return { ok: false, coin: 0 };
  const ok = (await scoreOf(S, pk)).cok;
  await walletEnsure(S, pk, ok);
  const done = await wAtomic(S, pk, [['$.s', J('$.s') + ' + ' + n]], `${balSql(ok)} >= ${n}`);
  if (done) await histAdd(S, pk, -n, why);
  return { ok: done, coin: coinsOf((await walGet(S, pk)) || {}, ok) };
}
// 28.11 (egasi 16-poll): «Yangi o'yin» start bonusi — bir martalik, faqat hisoblar yangidan boshlanganidan oldingi hamyonlarga; poygaga sanalmaydi
export const START_BONUS = { n: 50, before: Date.parse('2026-11-29T00:00:00+05:00') };
export async function startBonus(S, pk) {
  if (isKo(pk)) return 0;
  await walletEnsure(S, pk, (await scoreOf(S, pk)).cok);
  const w = (await walGet(S, pk)) || {};
  if (w.start || !(w.ts < START_BONUS.before)) return 0;
  const set = [...giveSets(START_BONUS.n), ['$.start', '1']]; // topilgan sanalmaydi — poygaga kirmaydi
  if (!(await wAtomic(S, pk, set, `json_extract(v, '$.start') IS NULL`))) return 0;
  await histAdd(S, pk, START_BONUS.n, 'Start bonusi');
  return START_BONUS.n;
}
