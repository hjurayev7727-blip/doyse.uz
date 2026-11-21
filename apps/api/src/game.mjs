// O'yin mazmuni: savollar banki, dalillar, javobni tekshirish.
import { setBotTexts } from './i18n.mjs'; // 15.11: admin tahrir qilgan bot matnlari
import { BANK1, BANK2, BANK3, CASE_EV, CASE_GUMON } from './data.mjs';
import { TR } from './data_tr.mjs';
import { MANBA } from './manba_data.mjs';
import { fmtSrc } from './manba.mjs';
import { GQ, rng, shuf } from './gameq.mjs';
import { ARENAS, ARENA_GRS, arenaOfMid } from './arena.mjs';
import { DQ } from './darslik_data.mjs';
import { OD } from './ochiq_dars.mjs';
import { SZ, PAIRS } from './data_sz.mjs';
import { NP } from './nurpay_data.mjs';
const srcOf = q => MANBA[q.id] || q.src || '';
const srcTxt = (q, lang) => (q.dq ? '(Manba: ' + q.sx + ')' : q.sx ? '📚 Manba: ' + q.sx : fmtSrc(srcOf(q), lang)); // DHN: «Darslik, 3-bob, 3.2» to'g'ridan-to'g'ri
const withSrc = (q, lang) => (q.sx || srcOf(q) ? { ...q, s: srcTxt(q, lang) } : q); // savol tagidagi manba qatori (quiz/MANBA.md)

// v10: guruhlar ro'yxati D1 da (`groups` kaliti), shtabdan qo'shiladi. Massiv joyida yangilanadi (import qilganlar ham ko'radi).
const DEFAULT_GROUPS = ['105', '104', '103'];
export const GROUPS = DEFAULT_GROUPS.slice();
export const GROUP_RE = /^[0-9A-Za-z-]{1,12}$/;
// tezlik-v6: har API so'rovida D1 o'qilmasin — izolyatda ~60 s kesh. Shu izolyatdagi yozuvchilar GROUPS ni o'zi yangilaydi; boshqa izolyatlar ≤60 s eski ro'yxatni ko'radi.
let groupsT = 0;
export const GROUPS_TTL = 60e3;
export async function loadGroups(S, force = false) {
  if (!force && groupsT && Date.now() - groupsT < GROUPS_TTL) return GROUPS;
  await S.load(['groups', 'txt_bot']); // 15.11: admin tahrir qilgan bot matnlari — shu bitta so'rovda (i18n.mjs setBotTexts)
  const g = await S.get('groups', null);
  setBotTexts(await S.get('txt_bot', null));
  groupsT = Date.now();
  const list = Array.isArray(g) ? g.map(String).filter(x => GROUP_RE.test(x) && !SYS_GRS.has(x)) : [];
  GROUPS.splice(0, GROUPS.length, ...(list.length ? list : DEFAULT_GROUPS));
  return GROUPS;
}
export const DEFAULT_TEAMS = ['BAYT', 'LOGOS', 'SIGMA', 'QALQON', 'AMID'];
export const STAGES = ['a', 'b', 'c', 'd', 'z']; // BLITS, BRIFING, EKSPERTIZA, KARTOTEKA, VERDIKT
export const SUSPECTS = CASE_GUMON.length; // «SOYA kim?» ovozidagi gumonlanuvchilar soni
export const EVIDENCE = CASE_EV;

export const Q = Object.assign({}, BANK1.Q, BANK2.Q, BANK3.Q); // 570 savol
// 05.10: texnik savollar (modda/qism raqami) — yangi seminar va mashqlarga tushmaydi (x:1); eski natijalar uchun Q da qoladi (quiz/tech570.json)
export const TECH_DROP = ['m01c_4', 'm02c_3', 'm02c_7', 'm04b_3', 'm05a_1', 'm06a_5'];
for (const id of TECH_DROP) if (Q[id]) Q[id] = { ...Q[id], x: 1 };
// 13.10 (QARORLAR-QUIZ-NURPAY 21): bosqich savollari SYUJETSIZ (src/data_sz.mjs, id bo'yicha); asl NurPay syujeti data.mjs da — NurPay o'yini uchun
for (const [id, x] of Object.entries(SZ))
  if (Q[id]) {
    const { ttl, ...uz } = x.uz;
    Q[id] = { ...Q[id], typ: x.typ, c: x.c, ...(x.u ? { u: x.u } : {}), ...uz, ...(ttl ? { ttl } : {}) };
    if (x.typ !== 'err' && !x.uz.o.length) delete Q[id].o;
    for (const L of ['ru', 'en'])
      if (TR[L]?.q && x[L]) {
        const { ttl: t2, ...rest } = x[L];
        TR[L].q[id] = { ...rest, ...(t2 ? { ttl: t2 } : {}) };
      }
  }
if (Object.keys(SZ).length) for (const id in Q) if (!SZ[id] && !Q[id].x) Q[id] = { ...Q[id], x: 1 }; // syujetsiz varianti yo'q (tekshiruvdan o'tmagan) — yangi seminar/mashqqa tushmaydi
// v15: QA — asosiy savollar + o'yin bosqichlari elementlari (src/gameq.mjs). Yakka mashq banki (bankFor) faqat Q dan.
// DHN (09.10 poll): 2-fan DOYSE jonli seminarida. DQ → QA formati (id 'dh_'+id, tn→tf, mc/kz→mc; kz — 'b' bosqichi «Vaziyat»).
// DQ da to'g'ri javob doim o[0] — seminar uchun variantlar savolga bog'langan barqaror tartibda aralashtiriladi.
// 09.10 kech: barcha arena fanlari (DHN d01, XOH x01, KH k01, FH f01; aralash — dmx/xmx/kmx/fmx), id — A.idp + id
export const isDMission = m => !!arenaOfMid(m);
function dqa(A, q) {
  const id = A.idp + q.id;
  if (q.k === 'tn')
    return { id, fan: A.id, m: q.t, st: q.t + 'a', typ: 'tf', t: q.q, o: q.o, c: q.c, iz: q.e, sx: q.s, sec: 25 };
  const p = shuf(
    q.o.map((_, i) => i),
    rng((A.id === 'dhn' ? 'dqa' : 'dqa' + A.id) + q.id),
  );
  return {
    id,
    fan: A.id,
    m: q.t,
    st: q.t + (q.k === 'kz' ? 'b' : 'a'),
    typ: 'mc',
    t: q.q,
    o: p.map(i => q.o[i]),
    c: p.indexOf(q.c || 0),
    iz: q.e,
    sx: q.s,
    sec: q.k === 'kz' ? 40 : 30,
  };
}
export const DQA = Object.fromEntries(ARENAS.flatMap(A => A.Q.map(q => [A.idp + q.id, dqa(A, q)])));
// 13.10 (QARORLAR-QUIZ-NURPAY 1–8): seminar «🎯 Quiz» bandi — darslik banki (DQ), st = mavzu + 'Q'.
// Vaqt — o'qish formulasi: (savol + variantlar) har 15 belgiga 1 s + 8 s, raqamli hisobga (h) +15 s, 15–75 s; room TIME_K (0,8) qisqartirishi oldindan qoplanadi.
export const quizSec = q =>
  Math.min(75, Math.max(15, Math.round((q.q.length + q.o.join('').length) / 15 + 8 + (q.h ? 15 : 0))));
export const DQQ = Object.fromEntries(
  DQ.concat(OD).map(q => {
    const p = shuf([0, 1, 2, 3], rng('dq' + q.id));
    return [
      'dq_' + q.id,
      {
        id: 'dq_' + q.id,
        fan: 'jh',
        m: q.t,
        st: q.t + 'Q',
        typ: 'mc',
        t: q.q,
        o: p.map(i => q.o[i]),
        c: p.indexOf(0),
        iz: q.e,
        sx: q.s,
        dq: 1,
        d: q.l || 2,
        sec: Math.round(quizSec(q) / 0.8),
        ...(q.od ? { od: 1 } : {}),
      },
    ];
  }),
);
// 13.10 (QARORLAR-QUIZ-NURPAY 22): «🧩 Moslashtirish» — atama ↔ ta'rif, 4 juftlik to'plam (Juftlash mexanizmi, st = mavzu + 'M')
export const MQQ = {};
for (const [m, ps] of Object.entries(PAIRS))
  for (let k = 0; k + 4 <= ps.length; k += 4) {
    const set = ps.slice(k, k + 4),
      id = `gm_${m}_${k / 4}`,
      p = shuf([0, 1, 2, 3], rng(id));
    MQQ[id] = {
      id,
      m,
      st: m + 'M',
      g: 'J',
      typ: 'pair',
      t: 'Atama ↔ ta’rif',
      l: set.map(x => x.a),
      o: p.map(i => set[i].b),
      c: set.map((_, i) => p.indexOf(i)),
      sec: 60,
      iz: set.map(x => x.a + ' — ' + x.s).join('; '),
    };
  }
// 13.10 (QARORLAR-QUIZ-NURPAY 13): ustoz seminarda «🕵️ NurPay bobi» bandini tanlashi mumkin — bob savollari (4 variant, o[0] to'g'ri)
export const NPQ = Object.fromEntries(
  NP.ch.flatMap(c =>
    c.qs.map(q => {
      const p = shuf([0, 1, 2, 3], rng(q.id));
      return [
        q.id,
        {
          id: q.id,
          m: c.t,
          st: c.t + 'N',
          typ: 'mc',
          t: q.q,
          o: p.map(i => q.o[i]),
          c: p.indexOf(0),
          iz: q.e,
          ...(q.s ? { sx: q.s } : {}),
          d: 2,
          sec: 40,
        },
      ];
    }),
  ),
);
export const QA = Object.assign({}, Q, GQ, DQA, DQQ, MQQ, NPQ);
let BANK_ALL = null; // tezlik-v6: ~1,2 MB satr modul yuklanishida emas — birinchi bank.all so'rovida (izolyat boshlanishi tezlashadi)
export const bankAll = () =>
  BANK_ALL ||
  (BANK_ALL = JSON.stringify({
    ok: 1,
    bank: { Q: Object.fromEntries(Object.entries(QA).map(([id, q]) => [id, withSrc(q, 'uz')])) },
    ev: CASE_EV,
  })); // shtab uchun tayyor javob

// v15: o‘quv dasturidagi mavzu nomlari (o‘qituvchi qarori 05.10) — «3-mavzu. Jinoyat tushunchasi va tasnifi»
export const TOPICS = {
  m01: {
    uz: 'Jinoyat qonunchiligining vazifalari va prinsiplari',
    ru: 'Задачи и принципы уголовного законодательства',
    en: 'Tasks and principles of criminal legislation',
  },
  m02: {
    uz: 'Jinoyat qonunining vaqt va hudud bo‘yicha amal qilishi',
    ru: 'Действие уголовного закона во времени и в пространстве',
    en: 'Operation of criminal law in time and space',
  },
  m03: {
    uz: 'Jinoyat tushunchasi va tasnifi',
    ru: 'Понятие и классификация преступлений',
    en: 'Concept and classification of crimes',
  },
  m04: {
    uz: 'Jinoyat tarkibi: obyekt va obyektiv tomon',
    ru: 'Состав преступления: объект и объективная сторона',
    en: 'Elements of a crime: object and objective side',
  },
  m05: {
    uz: 'Jinoyatning subyektiv tomoni',
    ru: 'Субъективная сторона преступления',
    en: 'Subjective side of a crime',
  },
  m06: { uz: 'Jinoyat subyekti', ru: 'Субъект преступления', en: 'Subject of a crime' },
  m07: { uz: 'Tamom bo‘lmagan jinoyat', ru: 'Неоконченное преступление', en: 'Inchoate crime' },
  m08: { uz: 'Jinoyatda ishtirokchilik', ru: 'Соучастие в преступлении', en: 'Complicity in crime' },
  m09: {
    uz: 'Qilmishning jinoiyligini istisno qiluvchi holatlar',
    ru: 'Обстоятельства, исключающие преступность деяния',
    en: 'Circumstances excluding criminality of an act',
  },
  m10: { uz: 'Jinoyatlar ko‘pligi', ru: 'Множественность преступлений', en: 'Multiple crimes' },
  m11: {
    uz: 'Jazo tushunchasi, maqsadi va turlari',
    ru: 'Понятие, цели и виды наказания',
    en: 'Concept, purpose and types of punishment',
  },
  m12: { uz: 'Jazo tayinlash', ru: 'Назначение наказания', en: 'Sentencing' },
  m13: {
    uz: 'Jinoiy javobgarlikdan ozod qilish',
    ru: 'Освобождение от уголовной ответственности',
    en: 'Release from criminal liability',
  },
  m14: { uz: 'Jazodan ozod qilish', ru: 'Освобождение от наказания', en: 'Release from punishment' },
  m15: {
    uz: 'Sudlanganlik. Voyaga yetmaganlar javobgarligi',
    ru: 'Судимость. Ответственность несовершеннолетних',
    en: 'Criminal record. Liability of minors',
  },
};
const TOPN = { uz: n => n + '-mavzu. ', ru: n => 'Тема ' + n + '. ', en: n => 'Topic ' + n + '. ' };
export const MNOM = Object.fromEntries(Object.entries(TOPICS).map(([k, v]) => [k, TOPN.uz(Number(k.slice(1))) + v.uz]));
for (const A of ARENAS) {
  for (const [k, v] of Object.entries(A.T)) MNOM[k] = A.short + ' ' + TOPN.uz(Number(k.slice(1))) + v;
  MNOM[A.p + 'mx'] = A.short + ' · o‘tilgan mavzular';
}

// 15.11 (8-poll): fanlar, MEHMON, DHN — tizim kodlari: ro'yxatda (GROUPS) yo'q, cron/ro'yxatlar ularni aylanmaydi, lekin kod sifatida haqiqiy
export const SYS_GRS = new Set([...ARENA_GRS, 'MEHMON', 'DHN']);
export const isGroup = g => GROUPS.includes(g) || SYS_GRS.has(g);
export const isMission = m => /^m(0[1-9]|1[0-5])$/.test(String(m));
export const isEvidence = x => /^m(0[1-9]|1[0-5])e[1-4]$/.test(String(x));
// Ochiq element: missiya ("m03") yoki alohida dalil ("ev:m03e2")
export const isOpenItem = x => isMission(x) || (String(x).startsWith('ev:') && isEvidence(String(x).slice(3)));

// Guruhga ochilgan dalillar: har ochiq missiyaning 1-dalili + alohida ochilganlari
export function openEvidenceIds(open = []) {
  const ids = open
    .map(x => (String(x).startsWith('ev:') ? String(x).slice(3) : isMission(x) ? x + 'e1' : ''))
    .filter(isEvidence);
  return [...new Set(ids)];
}
// v10: til — 'uz' (asl), 'ru', 'en'. Tarjimasi yo'q maydon o'zbekcha qoladi. Javob indekslari tilga bog'liq emas.
export const LANGS = ['uz', 'ru', 'en'];
export const langOf = l => (LANGS.includes(l) ? l : 'uz');
export function localize(q, lang) {
  const t = lang !== 'uz' && TR[lang]?.q[q.id];
  if (!t) return q;
  const o = { ...q };
  for (const k of ['t', 'iz', 'u', 'ttl']) if (t[k]) o[k] = t[k];
  if (t.o && q.typ !== 'ev') o.o = t.o;
  return o;
}
// Ochiq missiyalar bosqichlaridagi savollar soni (qulflangan bosqichlarni ko'rsatish uchun)
export function stageCounts(open = []) {
  const out = {};
  for (const id in Q) {
    const q = Q[id];
    if (q.x || !open.includes(q.m)) continue;
    const s = q.st.slice(3);
    (out[q.m] = out[q.m] || {})[s] = (out[q.m][s] || 0) + 1;
  }
  return out;
}
const evLoc = (d, lang) => {
  const t = lang !== 'uz' && TR[lang]?.ev[d.id];
  return t ? { ...d, ...t } : d;
};
export const evidenceDocs = (ids, lang = 'uz') =>
  [...new Set(ids)]
    .map(id => CASE_EV[id])
    .filter(Boolean)
    .map(d => evLoc(d, lang));
export const mnomOf = (mid, lang = 'uz') =>
  isDMission(mid)
    ? MNOM[mid] || mid
    : TOPICS[mid]
      ? (TOPN[lang] || TOPN.uz)(Number(mid.slice(1))) + (TOPICS[mid][lang] || TOPICS[mid].uz)
      : mid;

// Yakka mashq uchun bank: faqat ochiq missiyalar (javoblari bilan — ular seminarda o'tilgan)
const bankCache = new Map();
// v10: stages — faqat shu bosqichlar (premium bo'lmaganga ['a'] — BLITS)
export function bankFor(open = [], lang = 'uz', stages = null) {
  const mids = open.filter(isMission).sort(),
    key = lang + '|' + (stages ? 's' + stages.join('') : '*') + '|' + mids.join(','); // null (hammasi) va [] (hech biri) farqlanadi
  if (!bankCache.has(key)) {
    if (bankCache.size > 60) bankCache.clear();
    const q = {};
    for (const id in Q)
      if (!Q[id].x && mids.includes(Q[id].m) && (!stages || stages.includes(Q[id].st.slice(3))))
        q[id] = withSrc(localize(Q[id], lang), lang);
    const evIds = Object.values(q)
      .filter(x => x.typ === 'ev')
      .flatMap(x => x.o || []);
    bankCache.set(key, { bank: { Q: q }, evx: evidenceDocs(evIds, lang) });
  }
  return bankCache.get(key);
}

// Talabaga ko'rsatiladigan savol — to'g'ri javob va izohsiz
// 23.10 (poll): jonli darsda barcha savol/vazifalar vaqti ×1,5 — muddat (room), telefondagi chiziq (sec) va tezlik bonusi bir xil
export const TIME_X = 1.5;
export function publicQuestion(q0, lang = 'uz') {
  const q = localize(q0, lang);
  const o = { id: q.id, typ: q.typ, t: q.t, st: q.st, sec: q.sec || 60 };
  if (q.sx || srcOf(q)) o.s = srcTxt(q, lang);
  if (q.o) o.o = q.o;
  if (q.l) o.l = q.l; // v15: juftlash — chap ustun
  if (q.g) o.g = q.g; // v15: o'yin turi (T/J/D)
  if (q.u) o.u = q.u;
  if (q.ttl) o.ttl = q.ttl;
  if (q.typ === 'ev') o.evo = evidenceDocs(q.o || [], lang);
  return o;
}

const errParts = t => [...String(t).matchAll(/\[\[(.+?)\]\]/g)].map(m => m[1]);
const sortedList = arr =>
  arr
    .map(Number)
    .sort((a, b) => a - b)
    .join(',');

// Javobni tur bo'yicha me'yoriy ko'rinishga keltiradi; noto'g'ri shakl — null
export function normalizeAnswer(q, a) {
  if (q.typ === 'num') {
    const s = String(a ?? '')
      .replace(',', '.')
      .replace(/\s+/g, '')
      .slice(0, 14);
    return s !== '' && isFinite(Number(s)) ? s : null;
  }
  if (q.typ === 'pair') {
    // v15: juftlash — har chap element uchun o'ng variant indeksi (takrorlanmaydi)
    const n = (q.l || []).length,
      parts = String(a ?? '')
        .split(',')
        .map(Number);
    return parts.length === n && parts.every(x => Number.isInteger(x) && x >= 0 && x < n) && new Set(parts).size === n
      ? parts.join(',')
      : null;
  }
  if (q.typ === 'multi') {
    const n = (q.o || []).length,
      parts = String(a ?? '')
        .split(',')
        .filter(Boolean)
        .map(Number);
    const valid = parts.every(x => Number.isInteger(x) && x >= 0 && x < n) && new Set(parts).size === parts.length;
    return parts.length && valid ? sortedList(parts) : null;
  }
  const max = q.typ === 'err' ? errParts(q.t).length : (q.o || []).length,
    k = Number(a);
  return Number.isInteger(k) && k >= 0 && k < max ? k : null;
}

// v15: javob ulushi 0..1 (juftlash — to'g'ri juftlar / 4; qolganlari — 0 yoki 1)
export function okScore(q, a) {
  if (q.typ !== 'pair') return isCorrect(q, a) ? 1 : 0;
  const p = String(a ?? '').split(','),
    c = q.c || [];
  return c.length ? c.filter((x, i) => Number(p[i]) === x && p[i] !== '').length / c.length : 0;
}
export function isCorrect(q, a) {
  if (a === null || a === undefined || a === '') return false;
  if (q.typ === 'pair') return okScore(q, a) === 1;
  if (q.typ === 'multi') return String(a) === sortedList(q.c);
  if (q.typ === 'num') return Math.abs(Number(String(a).replace(',', '.')) - Number(q.c)) < 1e-9;
  return Number(a) === Number(q.c);
}
