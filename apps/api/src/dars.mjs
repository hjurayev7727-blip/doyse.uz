// Ustoz paneli (14.11.2026, 24 + 12 + 12-poll): markaziy obyekt — Dars = mavzu + bosqichlar tasmasi. Dars guruhga BOG'LANMAGAN:
// har o'tkazishda kim kod bilan kirsa — o'sha qatnashadi; guruh belgisi (tags) faqat yorliq. Har o'tkazish — alohida yozuv (natija).
// Dvigatellar o'zgarmagan: zanjir va nazorat xonalari (sayt3 web.live.new), klassik seminar (sem33), vazifa (gt_ / gtr_).
// kv: drs_<tg>  ustoz darslari [] (MAX tagacha)     drsl_<tg> doskadagi dars { id, i, code, codes, v, t0 }
//     drn_<tg>_<id> dars o'tkazilishi (natija): { id, les, nm, set, tags, ts, n, acc, hard, rows: [{ tg?, n, ok, tot, b }] }
//     drj_<talaba tg> talaba qatnashgan o'tkazishlar [id] — vazifa shular orqali yetadi (sayt3 taskGroups: 'r' + id → gt_r<id>_<vazifa>)
//     drx_<dars> ulashilgan dars → egasi tg (faqat ustoz «Ulashish»ni bosganda yoziladi)
//     drsj_<tg>_<sinf> Guruhlar paneli: sinf xonasi keshi (10 daqiqa)
import { who } from './sayt.mjs';
import { now, rnd, dayTK, kvUpdate } from './util.mjs';
import { ugTeacher, ugPremium, ustOpen, kvRange, parse, liveOk, xatolar, gameMeta, ugValid } from './sayt3.mjs';
import { ask, cost, month, rl } from './sayt4.mjs';
import { journal as clsJournal, LIM } from './sinf.mjs';
import { grJournal } from './teacher.mjs';
import { nameOfTg, creatorIsmi } from './fio.mjs';
import { getUser } from './tg.mjs';
import { ZK } from './zanjir.mjs';
import { savolTekshir } from './jonli-sozlama.mjs';
import { suratYasa, suratOl, suratlar, savollar, testmi, nazoratYarat, darsNazorati, togri } from './nazorat.mjs';

export const MAX = 120,
  SG_MAX = 40, // 18.12: raundlar (20 savoldan) bosqich sonini oshiradi
  DAY = 864e5,
  RUNS = 80;
// bosqich turlari: n — o'yin, so'rov va nazoratda savol soni; kazus, metodika, video va notesda daqiqa
export const TUR = {
  zanjir: [1, 200], // 18.12: savollar soni cheklanmaydi (Sultan) — telefonda 200 tagacha
  sorov: [1, 10],
  nazorat: [10, 10],
  kazus: [3, 40],
  metod: [3, 60],
  video: [1, 60],
  notes: [3, 40],
  uy: [1, 30],
  sem: [1, 1],
  taqdim: [3, 60],
  ochiq: [1, 20],
  ovoz: [1, 10],
  bulut: [1, 10],
  belgi: [1, 15],
  jadval: [1, 15],
  yoqlama: [1, 15], // QR yo'qlama — kim ulansa ro'yxatda
  doska: [1, 200], // doska o'yini (g) — n ta savol
  // 17.12 (ma'ruza vositalari): Siz sudyasiz (taymer + hukm), shartlar ro'yxati (bir nechtasini belgilash), qaror daraxti (bosqichli ovoz)
  sudya: [1, 10],
  shart: [1, 15],
  daraxt: [1, 20],
  turnir: [4, 20], // Duel turnir — n savol 4 bosqichga (guruh, chorak, yarim final, final)
};
export const DOSKA_G = [
  'omad',
  'gildirak',
  'katak',
  'quti',
  'bahs',
  'millioner',
  'tergov',
  'arqon',
  'bomba',
  'rasm',
  'konvert',
]; // 15.11: taqdimot va yangi javob turlari — n daqiqa
const short = (v, n) => {
  const t = strFull(v, 400);
  if (t.length <= n) return t;
  const c = t.slice(0, n - 1),
    i = c.lastIndexOf(' ');
  return (i > n * 0.5 ? c.slice(0, i) : c).replace(/[\s,;:.\-–—]+$/, '') + '…';
}; // 20.11: nom so'z o'rtasida kesilmasin
const strFull = (v, n) =>
  Array.from(String(v ?? ''), c => (c < ' ' && c !== '\n' ? ' ' : c))
    .join('')
    .trim()
    .slice(0, n);
const str = (v, n) =>
  Array.from(String(v ?? ''), c => (c < ' ' && c !== '\n' ? ' ' : c))
    .join('')
    .trim()
    .slice(0, n);
const SET_RE = /^[a-z0-9]{1,12}-[a-z0-9]{1,12}$/,
  CLS_RE = /^(g:[A-Za-z0-9_-]{1,16}|c:[a-z0-9]{8})$/,
  ID_RE = /^[a-z0-9]{8}$/,
  ABC = 'abcdefghijkmnpqrstuvwxyz23456789';

export function cleanSg(L) {
  return (Array.isArray(L) ? L : [])
    .slice(0, SG_MAX)
    .map(x => {
      const t = String(x?.t || ''),
        lim = TUR[t];
      if (!lim) return null;
      const o = {
        t,
        name: short(x.name, 60) || 'Bosqich',
        n: Math.max(lim[0], Math.min(lim[1], Math.round(Number(x.n)) || lim[0])),
      };
      if (t === 'zanjir') o.k = ZK.includes(x.k) ? x.k : 'quiz';
      if (t === 'doska') o.g = DOSKA_G.includes(x.g) ? x.g : 'omad';
      if (['zanjir', 'sorov', 'doska'].includes(t) && [10, 20, 30, 45, 60].includes(Number(x.tm))) o.tm = Number(x.tm); // savol vaqti
      if (t === 'kazus' && x.txt) o.txt = str(x.txt, 1500);
      if ((t === 'metod' || t === 'kazus') && x.ref) o.ref = str(x.ref, 24).replace(/[^\w-]/g, ''); // metodika yoki Doyse kazusi
      if (t === 'video' && /^[A-Za-z0-9_-]{11}$/.test(String(x.yt || ''))) o.yt = String(x.yt);
      if (t === 'video' && MP4_RE.test(String(x.mp4 || ''))) o.mp4 = String(x.mp4); // 17.12: yuklangan yoki saytdagi mp4
      if (t === 'video' && x.mp4 && POSTER_RE.test(String(x.pos || ''))) o.pos = String(x.pos);
      if (ANS_T.includes(t)) Object.assign(o, cleanAnsSg(t, x));
      return o;
    })
    .filter(Boolean);
}
// 15.11: taqdimot (slaydlar: t — matn/rasm, q — tekshiruv savoli, p — PDF) va javob turlari; javob kalitlari (c, ok, it[].c) talabaga ko'rsatilmaydi (dosye stageView)
export const ANS_T = ['taqdim', 'ochiq', 'ovoz', 'bulut', 'belgi', 'jadval', 'sudya', 'shart', 'daraxt'],
  FILE_RE = /^\d{1,15}\/[a-z0-9]{12}\.(pdf|png|jpg|webp|mp4)$/,
  // 17.12: video — ustoz yuklagan mp4 (/api/tq/...) yoki saytning o'z videosi (/video/..., /jazo/<dars>/v/...)
  MP4_RE = /^(\d{1,15}\/[a-z0-9]{12}\.mp4|\/(video|jazo)\/[a-z0-9-]{1,40}(\/v)?\/[a-z0-9_-]{1,40}\.mp4)$/,
  POSTER_RE =
    /^(\d{1,15}\/[a-z0-9]{12}\.(png|jpg|webp)|\/(video|jazo)\/[a-z0-9-]{1,40}(\/v)?\/[a-z0-9_-]{1,40}\.(jpg|webp|png))$/,
  RASM_RE = /^\d{1,15}\/[a-z0-9]{12}\.(png|jpg|webp)$/,
  // slayd rasmi: yuklangan fayl yoki saytdagi qolip rasmi
  SL_IMG_RE = /^(\d{1,15}\/[a-z0-9]{12}\.(png|jpg|webp)|\/rasm\/[a-z0-9_/-]{1,80}\.(png|jpg|webp))$/,
  SL_MAX = 120; // 18.12: ma'ruza bitta uzluksiz bosqich
const opts = (L, a, b, n) => {
  const o = (Array.isArray(L) ? L : [])
    .map(v => str(v, n))
    .filter(Boolean)
    .slice(0, b);
  return o.length >= a ? o : [];
}; // a tadan kam bo'lsa — bo'sh
const idx = (v, n) => {
  const k = Math.round(Number(v));
  return Number.isInteger(k) && k >= 0 && k < n ? k : 0;
};
export const sents = t =>
  String(t || '')
    .split(/(?<=[.!?;])\s+/)
    .map(x => x.trim())
    .filter(Boolean)
    .slice(0, 30); // matndan belgilash: gaplar
// slayd turlari: t — matn/rasm (M12 ko'rinishi: rasm fon, bandlar birma-bir), q — savol, p — PDF,
// 17.12 (ma'ruza vositalari): tl — vaqt chizig'i, fl — ag'dariladigan kartalar, tb — solishtirish jadvali, iq — modda matni (iqtibos)
const SL_K = ['tl', 'fl', 'tb', 'iq'];
function cleanSl(x) {
  const k = x?.k;
  if (k === 'q') {
    const o = opts(x.o, 2, 4, 80);
    return o.length ? { k, q: str(x.q, 300) || 'Savol', o, c: idx(x.c, o.length) } : null;
  }
  if (k === 'p')
    return FILE_RE.test(String(x.f || '')) && String(x.f).endsWith('.pdf')
      ? { k, f: String(x.f), h: str(x.h, 80) }
      : null;
  const img = SL_IMG_RE.test(String(x?.img || '')) ? { img: String(x.img) } : {};
  // 17.12: hamma turda ixtiyoriy tagsarlavha, pastki izoh va «majburiy/mumkin» belgisi
  const qo = {
    ...(x?.sub ? { sub: str(x.sub, 120) } : {}),
    ...(x?.note ? { note: str(x.note, 400) } : {}),
    ...(['mj', 'mm'].includes(x?.tag) ? { tag: x.tag } : {}),
    ...(k !== 't' && k !== 'iq' ? img : {}), // 17.12: rasm har qanday slaydda (yon, doira yoki tepada)
    ...(img.img && ['yon', 'doira', 'tepa'].includes(x?.ri) ? { ri: x.ri } : {}),
  };
  if (k === 'vz') {
    // 17.12: «Vaziyat» — qorong'i fon rasmli kazus slaydi (pptx dagi VAZIYAT 1..6)
    const txt = str(x.txt, 900);
    return txt || x.h ? { k, h: str(x.h, 160), txt, no: str(x.no, 40), ...qo } : null;
  }
  if (k === 'tl' || k === 'fl') {
    const A = k === 'tl' ? ['d', 't', 40, 200] : ['a', 'b', 80, 300];
    const it = (Array.isArray(x.it) ? x.it : [])
      .slice(0, 8)
      .map(y => ({ [A[0]]: str(y?.[A[0]], A[2]), [A[1]]: str(y?.[A[1]], A[3]) }))
      .filter(y => y[A[0]] || y[A[1]]);
    return it.length ? { k, h: str(x.h, 120), it, ...qo } : null;
  }
  if (k === 'kr') {
    const it = (Array.isArray(x.it) ? x.it : [])
      .slice(0, 6)
      .map(y => ({
        a: str(y?.a, 80),
        b: str(y?.b, 300),
        ...(y?.u ? { u: str(y.u, 20) } : {}),
        ...(Number.isInteger(y?.c) && y.c >= 0 && y.c < 6 ? { c: y.c } : {}),
        ...(Number.isFinite(+y?.w) && +y.w > 0 ? { w: Math.min(100, +y.w | 0) } : {}),
      }))
      .filter(y => y.a || y.b);
    // 17.12: qator — rangli qatorlar; bar — o'suvchi ustunlar; daraxt — ildiz + shoxlar; ikki — ikki ustunli taqqoslash
    return it.length
      ? {
          k,
          h: str(x.h, 120),
          it,
          ...(['son', 'raqam', 'qator', 'bar', 'daraxt', 'ikki'].includes(x.v) ? { v: x.v } : {}),
          ...(x.r ? { r: str(x.r, 160) } : {}),
          ...qo,
        }
      : null;
  }
  if (k === 'zr') {
    const it = (Array.isArray(x.it) ? x.it : [])
      .slice(0, 3)
      .map(y => ({
        a: str(y?.a, 60),
        b: str(y?.b, 120),
        s: (Array.isArray(y?.s) ? y.s : []).slice(0, 5).map(z => ({
          w: Math.max(2, Math.min(100, Number(z?.w) | 0)),
          c: ['g', 'h', 'x', 'r'].includes(z?.c) ? z.c : 'g',
          t: str(z?.t, 60),
        })),
      }))
      .filter(y => y.a && y.s.length);
    return it.length ? { k, h: str(x.h, 120), it, ...qo } : null;
  }
  if (k === 'tb') {
    const cols = (Array.isArray(x.cols) ? x.cols : []).slice(0, 4).map(v => str(v, 60));
    const n = cols.length;
    const rows = (Array.isArray(x.rows) ? x.rows : [])
      .slice(0, 10)
      .map(r => Array.from({ length: n }, (_, i) => str(Array.isArray(r) ? r[i] : '', 160)))
      .filter(r => r.some(Boolean));
    return n >= 2 && rows.length ? { k, h: str(x.h, 120), cols, rows, ...qo } : null;
  }
  if (k === 'iq') {
    const txt = str(x.txt, 900);
    return txt ? { k, h: str(x.h, 120), txt, src: str(x.src, 120), ...img, ...qo } : null;
  }
  const o = { k: 't', h: str(x?.h, 120), txt: str(x?.txt, 900), ...img, ...qo };
  if (x?.no) o.no = str(x.no, 40); // ustki kichik yozuv (masalan «I QISM»)
  return o.h || o.txt || o.img ? o : null;
}
export function cleanAnsSg(t, x) {
  if (t === 'taqdim') return { sl: (Array.isArray(x.sl) ? x.sl : []).slice(0, SL_MAX).map(cleanSl).filter(Boolean) };
  const q = str(x.q, 300);
  const txt0 = str(x.txt, 1500); // kazus matni (savoldan oldin)
  if (t === 'ovoz') {
    const o = opts(x.o, 2, 6, 80);
    const V = o.length ? o : ['Ha', 'Yoʻq'];
    return {
      q,
      o: V,
      ...(txt0 ? { txt: txt0 } : {}),
      ...(x.c != null && x.c !== '' ? { c: idx(x.c, V.length), e: str(x.e, 400) } : {}), // to'g'ri yechim — doskada oxirida ochiladi
    };
  }
  // 17.12: Siz sudyasiz — kazus, variantlar, taymer (soniya), to'g'ri hukm va izoh (doskada oxirida ochiladi)
  if (t === 'sudya') {
    const o = opts(x.o, 2, 4, 80);
    const V = o.length ? o : ['Ha', 'Yoʻq'];
    const tm = Math.round(Number(x.tm));
    return {
      q: q || 'Siz sudyasiz: qanday hukm?',
      o: V,
      ...(txt0 ? { txt: txt0 } : {}),
      tm: [15, 20, 30, 45, 60, 90].includes(tm) ? tm : 30,
      c: idx(x.c, V.length),
      e: str(x.e, 400),
    };
  }
  // 17.12: shartlar ro'yxati — talaba bajarilgan shartlarni belgilaydi (ok — to'g'ri to'plam)
  if (t === 'shart') {
    const o = opts(x.o, 2, 8, 120);
    if (!o.length) return { q, o: ['Shart 1', 'Shart 2'], ok: [] };
    return {
      q: q || 'Qaysi shartlar bajarilgan?',
      o,
      ...(txt0 ? { txt: txt0 } : {}),
      ok: [
        ...new Set(
          (Array.isArray(x.ok) ? x.ok : []).map(Number).filter(v => Number.isInteger(v) && v >= 0 && v < o.length),
        ),
      ],
      ...(x.e ? { e: str(x.e, 400) } : {}),
    };
  }
  // 17.12: qaror daraxti — tugunlar (Ha/Yo'q savoli), har javob keyingi tugun (raqam) yoki natija (matn)
  if (t === 'daraxt') {
    const raw = (Array.isArray(x.nd) ? x.nd : []).slice(0, 10);
    const n = raw.length;
    const to = v => (Number.isInteger(v) && v > 0 && v < n ? v : str(v, 160) || 'Natija');
    const nd = raw.map(y => ({ q: str(y?.q, 200) || 'Savol', to: [to(y?.to?.[0]), to(y?.to?.[1])] }));
    return {
      q: q || 'Qaror daraxti',
      ...(txt0 ? { txt: txt0 } : {}),
      nd: nd.length ? nd : [{ q: 'Savol', to: ['Ha', 'Yoʻq'] }],
    };
  }
  // ochiq savol: mez — namunaviy javob (AI bahosi va ustoz uchun, talabaga ko'rsatilmaydi)
  if (t === 'ochiq') return { q, ...(txt0 ? { txt: txt0 } : {}), ...(x.mez ? { mez: str(x.mez, 1500) } : {}) };
  if (t === 'belgi') {
    const txt = str(x.txt, 1200),
      n = sents(txt).length;
    return {
      q,
      txt,
      ok: [
        ...new Set((Array.isArray(x.ok) ? x.ok : []).map(Number).filter(v => Number.isInteger(v) && v >= 0 && v < n)),
      ].slice(0, 20),
    };
  }
  if (t === 'jadval') {
    const cats = opts(x.cats, 2, 4, 40),
      C = cats.length ? cats : ['Ha', 'Yoʻq'];
    return {
      q,
      cats: C,
      it: (Array.isArray(x.it) ? x.it : [])
        .slice(0, 12)
        .map(y => ({ x: str(y?.x, 80), c: idx(y?.c, C.length) }))
        .filter(y => y.x),
    };
  }
  return { q }; // ochiq, bulut
}
// daqiqa: savol-javob bosqichi — savoliga ~0,8 daq; klassik seminar — 80 daq; vazifa darsdan tashqari
export const minOf = s =>
  ['zanjir', 'sorov', 'nazorat', 'doska', 'turnir'].includes(s.t)
    ? Math.ceil(s.n * 0.8)
    : s.t === 'uy'
      ? 0
      : s.t === 'sem'
        ? 80
        : s.n;
/* 17.12 (Sultan, havola kartalari): dars havolasi doyse.uz/<fan>/<nom> — tiresiz qisqa nom, ustoz o'zgartira oladi; nom o'zgarsa eski havola yo'naltiriladi.
   kv: dsl_<fan>_<nom> → { id, tg } (eski nomlar ham qoladi). Ochiqlik (oc): ochiq (Kutubxona, sitemap) · havola (faqat havolasi bor) · yopiq. */
export const FAN_KOD = ['jh', 'dhn', 'fh', 'kh', 'mah'];
export const OC = ['ochiq', 'havola', 'yopiq'];
const SL_RE = /^[a-z0-9]{3,20}$/;
const SL_STOP = new Set([
  'maruza',
  'seminar',
  'darsi',
  'dars',
  'bilan',
  'uchun',
  'haqida',
  'qism',
  'mavzu',
  'kazus',
  'nazorat',
]);
export const fanKodi = les => {
  const f = String(les?.set || '').split('-')[0];
  return FAN_KOD.includes(f) ? f : 'dars';
};
/** «Huquqning shakli (manbalari) · ma'ruza» → manbalari; qavs bo'lmasa — birinchi mazmunli so'z. Faqat a-z va raqam, tiresiz. */
export function slugNomdan(nm) {
  const t = String(nm || '')
    .toLowerCase()
    .replace(/[ʻʼ’‘`'´]/g, '');
  const qavs = t.match(/\(([^)]{3,40})\)/)?.[1];
  const so = ((qavs || t).match(/[a-z]+/g) || []).filter(w => !SL_STOP.has(w) && w.length >= 4);
  const w = so.find(x => x.length <= 14) || (so[0] || 'dars').slice(0, 12);
  return w.slice(0, 14);
}
export const slugToza = x => {
  const t = String(x || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return SL_RE.test(t) ? t : '';
};
/** Bo'sh nom topadi (band bo'lsa 2, 3…). Eski nomlar o'chmaydi — shu dars bo'lsa o'zi qoladi. */
export async function slugBer(S, les, tg, tanlov) {
  const fk = fanKodi(les);
  const asos = slugToza(tanlov) || (les.fk === fk && les.sl ? les.sl : slugNomdan(les.nm));
  for (let n = 1; n < 60; n++) {
    const sl = (n === 1 ? asos : asos.slice(0, 18) + n).slice(0, 20);
    const k = 'dsl_' + fk + '_' + sl;
    const r = await S.get(k);
    if (!r || r.id === les.id) {
      if (!r) await S.set(k, { id: les.id, tg });
      return { fk, sl };
    }
    if (slugToza(tanlov) && n === 1) return { err: 'band' }; // ustoz o'zi tanlagan nom band
  }
  return { fk, sl: asos + rnd(3, ABC) };
}
export const cleanTags = L =>
  [...new Set((Array.isArray(L) ? L : []).map(x => str(x, 24)).filter(x => x && !/[<>"'`&]/.test(x)))].slice(0, 6); // guruh yoki sinf nomi — faqat yorliq
// 16.12 (Studiya konstruktori): darsga umumiy sozlama — savol vaqti, reyting chastotasi, musiqa (o'yinda doskadan almashtirsa bo'ladi)
function darsO(o) {
  if (!o || typeof o !== 'object') return {};
  const r = {};
  if ([10, 20, 30, 45, 60].includes(Number(o.tm))) r.tm = Number(o.tm);
  if ([0, 1, 2, 3, 5].includes(Number(o.lb))) r.lb = Number(o.lb);
  if (typeof o.mus === 'string' && /^(|[a-z]{2,10}|u-[a-z0-9]{12}|y-[\w-]{11})$/.test(o.mus)) r.mus = o.mus;
  const tgG = str(o.tgG, 80); // 17.12: dars oxirida TOP-10 yuboriladigan Telegram guruh nomi (bot shu guruhda bo'lishi kerak)
  if (tgG) r.tgG = tgG;
  return Object.keys(r).length ? { o: r } : {};
}
// 17.12: dars oxirida TOP-10 — Telegram guruhiga (nomi bo'yicha). Faqat ustoz o'sha guruhning admini bo'lsa (begona guruhga yozib bo'lmasin)
const escH = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
export async function topGuruhga(S, ustoz, nom, dars, rows) {
  const tok = S.env?.BOT_TOKEN;
  if (!tok || !S.db || !rows?.length) return 0;
  const t = String(nom).toLowerCase().trim();
  const { results } = await S.db.prepare('SELECT chat, title FROM tg_chat').all();
  const c =
    results.find(
      x =>
        String(x.title || '')
          .toLowerCase()
          .trim() === t,
    ) ||
    results.find(x =>
      String(x.title || '')
        .toLowerCase()
        .includes(t),
    );
  if (!c) return 0;
  const m = await fetch(
    'https://api.telegram.org/bot' + tok + '/getChatMember?chat_id=' + c.chat + '&user_id=' + Number(ustoz),
  )
    .then(x => x.json())
    .catch(() => null);
  if (!['creator', 'administrator'].includes(m?.result?.status)) return 0;
  const top = [...rows].sort((a, b) => (b.s || 0) - (a.s || 0)).slice(0, 10);
  const text =
    '🏆 <b>' +
    escH(dars) +
    '</b>\nDars yakunlandi. TOP-10:\n\n' +
    top
      .map((x, i) => (['🥇', '🥈', '🥉'][i] || i + 1 + '.') + ' ' + escH(x.n) + ' — <b>' + (x.s || 0) + '</b>')
      .join('\n');
  const r = await fetch('https://api.telegram.org/bot' + tok + '/sendMessage', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: c.chat, text, parse_mode: 'HTML', disable_web_page_preview: true }),
  })
    .then(x => x.json())
    .catch(() => null);
  return r?.ok ? 1 : 0;
}
const ssTozala = a => [...new Set((Array.isArray(a) ? a : []).map(String).filter(x => SET_RE.test(x)))].slice(0, 12);
export function cleanLes(b, old) {
  const qs = (Array.isArray(b?.qs) ? b.qs : []).slice(0, 400).map(savolTekshir).filter(Boolean); // o'z savollari (18.12: 80 → 400, bir nechta mavzudan) (bo'sh bo'lsa — mavzu banki)
  const set = SET_RE.test(String(b?.set || '')) ? String(b.set) : '';
  return {
    id: old?.id || rnd(8, ABC),
    nm: str(b?.nm, 80) || 'Nomsiz dars',
    set,
    ...(ssTozala(b?.ss).length ? { ss: ssTozala(b.ss) } : {}), // 18.12: bir nechta mavzudan tuzilgan dars
    fanN: str(b?.fanN, 60),
    tags: cleanTags(b?.tags),
    sg: cleanSg(b?.sg),
    ...(qs.length ? { qs } : {}),
    ...darsO(b?.o),
    ...(old?.sl ? { sl: old.sl, fk: old.fk } : {}),
    oc: OC.includes(b?.oc) ? b.oc : old?.oc || 'ochiq',
    ck: b && 'ck' in b ? (b.ck ? 1 : 0) : old?.ck ? 1 : 0, // 17.12: muallif ismi faqat ustoz xohlasa ko'rinadi
    ts: now(),
    c0: old?.c0 || now(),
  };
}
// bir darsdagi bir nechta xona (o'yinlar zanjiri, nazorat) natijasi → bitta ro'yxat: akkaunt (tg) yoki ism bo'yicha birlashtiriladi
export function mergeRows(L) {
  const M = new Map();
  for (const r of L) {
    const k = r.tg ? 't' + r.tg : 'n' + String(r.n || '').toLowerCase(),
      o = M.get(k) || { ...(r.tg ? { tg: r.tg } : {}), n: r.n, ok: 0, tot: 0, s: 0 };
    o.ok += r.ok;
    o.tot += r.tot;
    o.s += r.s || 0;
    if (r.bl) o.bl = [...(o.bl || []), ...r.bl];
    if (r.f) o.f = (o.f || 0) + r.f;
    if (r.a) o.a = { ...o.a, ...r.a };
    M.set(k, o);
  }
  return [...M.values()]
    .map(o => ({ ...o, b: o.tot ? Math.round((o.ok / o.tot) * 100) : 0 }))
    .sort((a, c) => c.s - a.s || c.b - a.b || String(a.n).localeCompare(String(c.n)));
}
export const accOf = rows => {
  const ok = rows.reduce((a, r) => a + r.ok, 0),
    tot = rows.reduce((a, r) => a + r.tot, 0);
  return tot ? Math.round((ok / tot) * 100) : 0;
};
// ikki jurnal → bitta ko'rinish (Guruhlar paneli): cols [{ t: 'd' dars | 'v' vazifa | 'm' ma'ruza, title, d }], rows [{ name, c: [0–100 | -1 qatnashdi | null], avg }]
export function roomOfCls(c, J) {
  const cols = [
    ...J.tasks.map(t => ({ t: 'v', id: t.id, title: t.title, d: t.until, open: t.until > now() ? 1 : 0 })),
    ...J.lives.map(l => ({ t: 'd', title: l.title, d: l.ts })),
  ];
  return {
    nom: c.nom,
    fan: c.fan,
    uni: 0,
    kod: c.kod,
    cols,
    rows: J.rows.map(r => ({ tg: r.tg, name: r.name, c: [...r.t, ...r.l], avg: r.avg })),
  };
}
// davomat (15.11, telefonsiz dars): kv dratt_<tg>_<sinf> { 'YYYY-MM-DD': [ism] }, oxirgi ATT_DAYS kun; jurnalga 'k' ustuni bo'lib qo'shiladi (ism bo'yicha)
export const ATT_DAYS = 40;
export const cleanAtt = L =>
  [...new Set((Array.isArray(L) ? L : []).map(x => str(x, 60)).filter(Boolean))].slice(0, 200);
async function davomat(S, tg, c, names) {
  const k = 'dratt_' + tg + '_' + c,
    A = (await S.get(k)) || {},
    d = dayTK();
  A[d] = cleanAtt(names);
  for (const old of Object.keys(A).sort().slice(0, -ATT_DAYS)) delete A[old];
  await S.set(k, A);
  await S.del('drsj_' + tg + '_' + c);
  return { n: A[d].length, d };
}
export function attCols(R, A) {
  const D = Object.keys(A || {}).sort(),
    key = n => String(n).toLowerCase();
  return {
    ...R,
    cols: [...R.cols, ...D.map(d => ({ t: 'k', title: 'Davomat', d }))],
    rows: R.rows.map(r => ({ ...r, c: [...r.c, ...D.map(d => (A[d].some(n => key(n) === key(r.name)) ? -1 : null))] })),
  };
}
export function roomOfGr(g, J) {
  const cols = (J.dates || []).map(h => ({
    t: h.task ? 'v' : h.lec ? 'm' : 'd',
    title: h.mnom || (h.lec ? 'Maʼruza' : 'Seminar'),
    d: h.d,
  }));
  return {
    nom: g + '-guruh',
    fan: '',
    uni: 1,
    cols,
    rows: (J.rows || []).map(r => ({
      name: r.name,
      c: r.cells.map(x => (x.s != null ? Math.round(x.s) : x.p ? -1 : null)),
      avg: r.avg == null ? null : Math.round(r.avg),
    })),
  };
}

export const DARS_AI_COIN = 100;
async function me(S, b) {
  // sessiya + ustoz (universitet yoki ochiq platforma)
  const s = await who(S, b.token);
  if (!s) return { err: 'auth' };
  const T = await ugTeacher(S, s.tg),
    O = T ? null : await ustOpen(S, s.tg);
  if (T || O) return { s, T, O };
  // 11.12 (Sultan: «hammaga och»): dars konstruktori har bir foydalanuvchiga — bepul limitlar bilan (O.vip=0); faqat bloklangan ustoz yopiq
  const u = await S.get('ust_' + s.tg);
  if (u?.holat === 'blok') return { err: 'noust' };
  return { s, T: null, O: { vip: Number(u?.vip_until) > now() ? 1 : 0, oddiy: 1 } };
}
// sinf ustozniki ekanini tekshiradi: g:<guruh> — biriktirilgan guruh, c:<id> — o'z ochiq sinfi
async function clsOf(S, r, c) {
  if (!CLS_RE.test(c)) return null;
  if (c[0] === 'g') {
    const g = c.slice(2);
    return (r.T?.groups || []).map(String).includes(g) ? { g } : null;
  }
  const x = await S.get('cls_' + c.slice(2));
  return x && x.tg === r.s.tg ? { cls: x } : null;
}
const list = async (S, tg) => (await S.get('drs_' + tg)) || [];
// S55 (13.12): dars boshida guruh tanlash — ustozning o'z sinflari (c:<id>) va biriktirilgan universitet guruhlari (g:<gr>)
async function guruhlar(S, r) {
  const L = [];
  for (const id of ((await S.get('clsu_' + r.s.tg)) || []).slice(0, 30)) {
    const c = await S.get('cls_' + id);
    if (c?.on !== false && c)
      L.push({ c: 'c:' + c.id, nom: str(c.nom, 60) || 'Sinf', n: ((await S.get('clsm_' + c.id)) || []).length });
  }
  for (const g of (r.T?.groups || []).slice(0, 30)) L.push({ c: 'g:' + g, nom: g + '-guruh' });
  return L;
}
// S54: guruh darsi vazifasi butun guruhga: c:<id> → 'c' + id, g:<gr> → gr (sayt3 taskGroups); guruhsiz — qatnashganlarga ('r' + o'tkazish)
const hwKey = run =>
  run.cls?.startsWith('c:') ? 'c' + run.cls.slice(2) : run.cls?.startsWith('g:') ? run.cls.slice(2) : 'r' + run.id;
// S54: guruh a'zolaridan darsga kelmaganlar (ism bilan) — «qatnashmadi»
async function kelmadi(S, run) {
  if (!run.cls) return [];
  const bor = new Set(run.rows.map(x => x.tg).filter(Boolean)),
    nomlar = new Set(run.rows.map(x => String(x.n).toLowerCase()));
  if (run.cls.startsWith('c:')) {
    const M = (await S.get('clsm_' + run.cls.slice(2))) || [];
    const out = [];
    for (const m of M.slice(0, 200))
      if (!bor.has(m.tg)) out.push(str(await nameOfTg(S, m.tg, (await getUser(S, m.tg))?.name), 60) || 'Talaba');
    return out;
  }
  const J = await grJournal(S, run.cls.slice(2), dayTK(now() - 30 * DAY), dayTK()).catch(() => null);
  return (J?.rows || []).map(x => str(x.name, 60)).filter(n => n && !nomlar.has(n.toLowerCase()));
}
export const KZ_BALL = 100; // kazus bahosi 10 = 1000 ball (bitta tez to'g'ri javob bilan teng)
const SAVOL_BALL = 1000; // nazoratda tezlik yo'q: to'g'ri javob o'yindagi eng yuqori ballga teng
const runKey = (tg, id) => 'drn_' + tg + '_' + id;
// o'tkazilgan xonalar (faqat shu ustoz ochganlari) → qatnashganlar va eng qiyin savollar
async function runRows(S, tg, codes) {
  const rows = [],
    qs = [], // 16.12: darsda berilgan hamma savol (to'liq) — rows[].a belgilari shu tartibda
    X = {}; // S30 (13.12): savol → xato qilganlar (talaba × savol jadvali, eng qiyini tepada)
  for (const code of [
    ...new Set((Array.isArray(codes) ? codes : []).map(c => String(c).replace(/\D/g, '').slice(0, 6)).filter(Boolean)),
  ].slice(0, 12)) {
    const R = await S.get('lr_' + code);
    if (!R || R.host !== tg) continue;
    const PL = (await kvRange(S, 'la_' + code + '_'))
      .map(x => [x.k.slice(('la_' + code + '_').length), parse(x.v)])
      .filter(x => x[1]);
    const L = PL.map(x => x[1]);
    const SR = [...(await suratlar(S, code, (R.otgan || []).length)), suratYasa(R, PL)].map(x => {
      if (!x) return null;
      const bosh = qs.length;
      qs.push(...x.qs);
      return { ...x, bosh };
    });
    for (const [pid, p] of PL) {
      // 15.12: darsdagi hamma o'yin — o'tgan bosqichlar (R.otgan, p.bos) + oxirgisi; qatnashmagan bosqichi 0
      const O = R.otgan || [];
      const [ok1, tot1] = liveOk(R, p);
      const bl = O.map((x, i) => ({ t: x.t, n: x.n, ok: p.bos?.[i]?.ok || 0, s: p.bos?.[i]?.s || 0 }));
      if (tot1 || L.some(y => (y.s || 0) > (y.b0 || 0)))
        bl.push({ t: R.nom || R.title, n: tot1, ok: ok1, s: (p.s || 0) - (p.b0 || 0) });
      // ustoz tasdiqlagan ochiq javob (kazus): 0–10
      for (const [t, b] of Object.entries(p.kz || {})) bl.push({ t, n: 0, ok: 0, s: b * KZ_BALL, kz: b });
      const tot = bl.reduce((a, x) => a + x.n, 0);
      {
        const n = str(p.n, 60) || 'Talaba',
          a = {};
        for (const x of SR) for (const [i, v] of [...(x?.a[pid] || '')].entries()) a[x.bosh + i] = v;
        const f = (p.f0 || 0) + (p.f || 0); // boshqa oynaga o'tishlar
        rows.push({ tg: p.tg || 0, n, ok: bl.reduce((a, x) => a + x.ok, 0), tot, s: p.s || 0, bl, a, f });
        for (const q of [...(p.xq || []), ...(tot1 ? xatolar(R, p) : [])]) {
          const k = str(q[0], 200);
          if (k) (X[k] ||= new Set()).add(n);
        }
      }
    }
    for (const N of await darsNazorati(S, code)) {
      const bosh = qs.length;
      qs.push(...N.qs);
      for (const x of N.rows) {
        const n = str(x.n, 60) || 'Talaba',
          s = x.ok * SAVOL_BALL,
          a = {};
        [...x.a].forEach((v, i) => {
          a[bosh + i] = v;
          if (v !== '1') (X[str(N.qs[i].q, 200)] ||= new Set()).add(n);
        });
        rows.push({ ...x, n, tot: N.qs.length, s, bl: [{ t: N.title, n: N.qs.length, ok: x.ok, s }], a });
      }
    }
  }
  const xato = Object.entries(X)
    .map(([q, K]) => ({ q, k: [...K].slice(0, 200) }))
    .sort((a, c) => c.k.length - a.k.length)
    .slice(0, 40);
  const M = mergeRows(rows);
  // surati yo'q savollar (zanjir xonasi): faqat xato qilganlar ma'lum, qolganlari «?»
  const bor = new Set(qs.map(q => str(q.q, 200)));
  for (const x of xato)
    if (!bor.has(x.q)) {
      const i = qs.push({ q: x.q }) - 1;
      for (const y of M) (y.a ||= {})[i] = x.k.includes(y.n) ? '0' : '?';
    }
  const son = Math.min(qs.length, 200);
  for (const y of M) y.a = Array.from({ length: son }, (_, i) => y.a?.[i] || '-').join('');
  return { rows: M, hard: xato.slice(0, 3).map(x => x.q), xato, qs: qs.slice(0, 200) };
}

// 15.12: har dars necha marta o'tkazilgan va oxirgi marta qachon — natija yozuvlaridan (oxirgi RUNS ta)
export function otkazish(runs) {
  const M = {};
  for (const x of runs) {
    if (!x?.les) continue;
    const m = (M[x.les] ||= { n: 0, ts: 0 });
    m.n++;
    m.ts = Math.max(m.ts, x.ts || 0);
  }
  return M;
}
// ulashilgan dars: egasi bekor qilgan yoki o'chirgan bo'lsa — yo'q
async function ulashilgan(S, id) {
  const tg = ID_RE.test(String(id || '')) ? await S.get('drx_' + id) : null;
  const les = tg ? (await list(S, tg)).find(x => x.id === id) : null;
  return les ? { les, tg } : null;
}

// 16.12 (Sultan, 47 karta 4: «Har doim»): Creator ishi doim ochiq — saqlangan dars avtomatik Kutubxonaga chiqadi (drpub),
// havola orqali ko'rish/nusxa uchun drx_ ham yoziladi. 3 ta turli shikoyatdan keyin yashiriladi (drh_<id>), o'chirilsa — chiqadi.
const PUB_MAX = 300;
export async function drPub(S, les, tg, on, ism) {
  const L = ((await S.get('drpub')) || []).filter(x => x.id !== les.id);
  if (on && !les.tez && les.sg?.length && les.oc !== 'yopiq')
    await S.set('drx_' + les.id, tg); // havola orqali ko'rish (ochiq va faqat-havola)
  else if (les.oc === 'yopiq') await S.del('drx_' + les.id);
  if (
    on &&
    !les.tez &&
    les.sg?.length &&
    les.oc !== 'yopiq' &&
    les.oc !== 'havola' &&
    !(await S.get('drh_' + les.id))
  ) {
    const by = str(await creatorIsmi(S, tg, ism), 60);
    L.unshift({
      sl: les.sl,
      fk: les.fk,
      min: les.sg.reduce((a, x) => a + minOf(x), 0),
      id: les.id,
      nm: les.nm,
      by,
      fanN: les.fanN || '',
      n: les.sg.length,
      k: [...new Set(les.sg.map(x => (x.t === 'zanjir' ? x.k : x.t === 'doska' ? 'dg:' + x.g : x.t)))].slice(0, 3),
      ts: now(),
    });
  }
  await S.set('drpub', L.slice(0, PUB_MAX));
}

/** Ochiq sahifa (kirishsiz): fan + nom (yoki id) bo'yicha. Eski nom yangisiga yo'naltiradi (client sl farqini ko'radi). */
export async function darsOchiq(S, fan, sl, id) {
  let tg, dId;
  if (id && ID_RE.test(String(id))) {
    dId = String(id);
    tg = await S.get('drx_' + dId);
  } else if (FAN_KOD.includes(fan) || fan === 'dars') {
    const reg = SL_RE.test(String(sl || '')) ? await S.get('dsl_' + fan + '_' + sl) : null;
    if (reg) ({ id: dId, tg } = reg);
  }
  const les = tg ? (await list(S, tg)).find(x => x.id === dId) : null;
  if (!les || les.oc === 'yopiq' || !les.sg?.length) return null;
  return {
    ok: 1,
    id: les.id,
    nm: les.nm,
    fk: les.fk || fanKodi(les),
    sl: les.sl || '',
    fanN: les.fanN || '',
    oc: les.oc || 'ochiq',
    by: les.ck ? str(await creatorIsmi(S, tg, (await getUser(S, tg))?.name), 60) : '',
    min: les.sg.reduce((a, x) => a + minOf(x), 0),
    qs: les.qs?.length || 0,
    sg: les.sg.map(x => ({ t: x.t, name: x.name, n: x.n, min: minOf(x) })),
    ts: les.ts,
  };
}
/** Ochiq darslar ro'yxati (faqat «Ochiq»): fan bo'yicha yoki hammasi. */
export async function darslarOchiq(S, fan) {
  return ((await S.get('drpub')) || []).filter(x => x.sl && (!fan || x.fk === fan)).slice(0, 100);
}

export const PUBLIC_DARS = {
  async 'web.dars.list'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const used = r.O && !r.O.vip ? (await S.get('aiu_' + month() + '_' + r.s.tg)) || 0 : 0;
    return {
      ok: 1,
      les: await list(S, r.s.tg),
      live: (await S.get('drsl_' + r.s.tg)) || null,
      ai: r.O && !r.O.vip ? { used, lim: LIM.ai } : null,
      ot: b.ot ? otkazish((await kvRange(S, 'drn_' + r.s.tg + '_')).map(x => parse(x.v))) : undefined,
      guruhlar: b.guruhlar ? await guruhlar(S, r) : undefined,
    };
  },
  async 'web.dars.save'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const L = await list(S, r.s.tg),
      id = String(b.les?.id || ''),
      i = ID_RE.test(id) ? L.findIndex(x => x.id === id) : -1;
    if (i < 0 && L.length >= MAX) return { err: 'max', lim: MAX };
    const les = cleanLes(b.les, i >= 0 ? L[i] : null);
    const yo = await slugBer(S, les, r.s.tg, b.les?.sl && b.les.sl !== les.sl ? b.les.sl : '');
    if (yo.err) return { err: yo.err };
    Object.assign(les, yo);
    if (i >= 0) L[i] = les;
    else L.unshift(les);
    await S.set('drs_' + r.s.tg, L);
    await drPub(S, les, r.s.tg, true, r.s.name);
    return { ok: 1, les };
  },
  // 15.12: darsni havola orqali boshqa ustozga berish — ulash (egasi) → korish va nusxa (havolani ochgan ustoz)
  async 'web.dars.ulash'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const id = String(b.id || '');
    if (!(await list(S, r.s.tg)).some(x => x.id === id)) return { err: 'id' };
    const L = await list(S, r.s.tg);
    const les = L.find(x => x.id === id);
    if (les.oc === 'yopiq') return { err: 'yopiq' };
    if (!les.sl) {
      Object.assign(les, await slugBer(S, les, r.s.tg, ''));
      await S.set('drs_' + r.s.tg, L);
    }
    await S.set('drx_' + id, r.s.tg);
    return { ok: 1, fk: les.fk, sl: les.sl };
  },
  async 'web.dars.korish'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const u = await ulashilgan(S, b.id);
    if (!u) return { err: 'id' };
    const { nm, fanN, sg, qs } = u.les;
    return {
      ok: 1,
      ozi: u.tg === r.s.tg ? 1 : 0,
      by: u.les.ck ? str(await nameOfTg(S, u.tg, (await getUser(S, u.tg))?.name), 60) : '',
      fk: u.les.fk,
      sl: u.les.sl,
      les: { nm, fanN, sg: sg.map(x => ({ t: x.t, name: x.name, n: x.n })), qs: qs?.length || 0 },
    };
  },
  async 'web.dars.nusxa'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const u = await ulashilgan(S, b.id);
    if (!u) return { err: 'id' };
    const L = await list(S, r.s.tg);
    if (L.length >= MAX) return { err: 'max', lim: MAX };
    // 16.12 (47 karta, 8A): bir xil nomli nusxaga «(2)», «(3)» qo'shiladi — Ishlarimda farqlanadi
    const asl = String(u.les.nm || '').replace(/ \(\d+\)$/, '');
    let nm = asl;
    for (let i = 2; L.some(x => x.nm === nm) && i < 100; i++) nm = asl + ' (' + i + ')';
    const les = cleanLes({ ...u.les, nm, tags: [] }); // yangi id; guruh belgilari egasiniki — ko'chmaydi
    await S.set('drs_' + r.s.tg, [les, ...L]);
    return { ok: 1, id: les.id };
  },
  // 16.12 (47 karta 4): Kutubxonadagi Creator ishiga shikoyat — bir kishidan bir marta; 3 ta turli shikoyat bo'lsa ish yashiriladi
  async 'web.shikoyat'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const tur = b.tur === 'ug' ? 'ug' : 'dars';
    const id = String(b.id || '').slice(0, 40);
    if (!/^[\w-]{3,40}$/.test(id)) return { err: 'id' };
    const k = 'shk_' + tur + '_' + id;
    const L = (await S.get(k)) || [];
    if (!L.some(x => x.tg === r.s.tg)) L.push({ tg: r.s.tg, why: str(b.why, 200), ts: now() });
    await S.set(k, L.slice(0, 50));
    if (L.length >= 3) {
      if (tur === 'dars') {
        await S.set('drh_' + id, 1);
        await S.set(
          'drpub',
          ((await S.get('drpub')) || []).filter(x => x.id !== id),
        );
      } else
        await S.set(
          'ugpub',
          ((await S.get('ugpub')) || []).filter(x => x !== id),
        );
    }
    return { ok: 1 };
  },
  async 'web.dars.del'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    await S.set(
      'drs_' + r.s.tg,
      (await list(S, r.s.tg)).filter(x => x.id !== String(b.id || '')),
    );
    if (ID_RE.test(String(b.id || '')) && (await S.get('drx_' + b.id)) === r.s.tg) await S.del('drx_' + b.id);
    await drPub(S, { id: String(b.id || '') }, r.s.tg, false);
    if ((await S.get('drsl_' + r.s.tg))?.id === String(b.id || '')) await S.del('drsl_' + r.s.tg); // doskadagi dars o'chirilsa — doska yozuvi ham
    return { ok: 1 };
  },
  // doskadagi dars holati: sahifa yangilansa — shu bosqichdan davom etadi. end — dars yakuni: xonalardan natija yig'iladi
  async 'web.dars.live'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const k = 'drsl_' + r.s.tg,
      L = await list(S, r.s.tg),
      les = L.find(x => x.id === String(b.id || ''));
    if (!les) return { err: 'id' };
    const codes = [
      ...new Set(
        (Array.isArray(b.codes) ? b.codes : []).map(c => String(c).replace(/\D/g, '').slice(0, 6)).filter(Boolean),
      ),
    ].slice(0, 12);
    const avval = await S.get(k);
    const cls =
      typeof b.cls === 'string'
        ? b.cls && (await clsOf(S, r, b.cls))
          ? b.cls
          : ''
        : avval?.id === les.id
          ? avval.cls || ''
          : '';
    if (b.end) {
      // 16.12: ikki doska (yoki doska va pult) bir vaqtda yakunlasa natija ikki marta saqlanmasin
      let meniki = 0;
      await kvUpdate(S, k, null, X => {
        meniki = X?.id === les.id && !(now() - (X.yop || 0) < 30e3) ? 1 : 0;
        return meniki ? { ...X, yop: now() } : undefined;
      });
      if (!meniki) return { err: 'tugagan' };
      const { rows, hard: hq, xato, qs } = await runRows(S, r.s.tg, codes),
        id = rnd(8, ABC),
        sinov = avval?.id === les.id && avval.sinov;
      const run = {
        id,
        les: les.id,
        nm: les.nm,
        set: les.set,
        fanN: les.fanN,
        tags: les.tags || [],
        ...(cls ? { cls, clsNom: str(b.clsNom, 60) } : {}),
        ts: now(),
        sg: les.sg.length,
        n: rows.length,
        acc: accOf(rows),
        hard: hq.slice(0, 3),
        xato,
        rows: rows.slice(0, 200),
      };
      // telefonlarda shaxsiy natija: o'rin, ball va xatolar (sayt3 live.state yop)
      for (const c of codes) {
        const R = await S.get('lr_' + c);
        if (R?.host !== r.s.tg) continue;
        const { pz, ...X } = R;
        await S.set('lr_' + c, { ...X, ph: 'end', yop: sinov ? 'sinov' : id, ts: now() });
      }
      if (sinov) return (await S.del(k), { ok: 1, run, sinov: 1 }); // repetitsiya: hech narsa saqlanmaydi
      if (cls && run.rows.length)
        await davomat(
          S,
          r.s.tg,
          cls,
          run.rows.map(x => x.n),
        );
      await S.set(runKey(r.s.tg, id), run);
      if (les.o?.tgG) await topGuruhga(S, r.s.tg, les.o.tgG, les.nm, run.rows).catch(() => {});
      await S.set('drr_' + id, r.s.tg);
      await S.set('ntq_' + r.s.tg + '_' + id, qs);
      await S.del(k); // drr_ — talaba stoli o'tkazish egasini topadi (dosye.mjs)
      for (const p of run.rows)
        if (p.tg) {
          const j = ((await S.get('drj_' + p.tg)) || []).filter(x => x !== id);
          await S.set('drj_' + p.tg, [id, ...j].slice(0, 30));
        }
      // eng eski natijalar (RUNS dan ortig'i). 16.12: id tasodifiy, shuning uchun kalit emas, sana bo'yicha — yangi natija o'chib ketmasin
      const old = (await kvRange(S, 'drn_' + r.s.tg + '_')).sort(
        (a, c) => (parse(a.v)?.ts || 0) - (parse(c.v)?.ts || 0),
      );
      for (const x of old.slice(0, Math.max(0, old.length - RUNS))) {
        await S.del(x.k);
        await S.del('ntq_' + x.k.slice(4));
      }
      return { ok: 1, run };
    }
    const v = Array.isArray(b.v) ? b.v.slice(0, 2).map(x => Math.max(0, Math.min(999, Number(x) | 0))) : [0, 0];
    const live = {
      id: les.id,
      i: Math.max(0, Math.min(les.sg.length - 1, Number(b.i) | 0)),
      j: Math.max(0, Math.min(SL_MAX - 1, Number(b.j) | 0)),
      code: String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      codes,
      v,
      t0: Number(b.t0) || now(),
      ts: now(),
      ...(cls ? { cls } : {}),
      ...(b.sinov ? { sinov: 1 } : {}),
      ...(avval?.id === les.id && avval.pl ? { pl: avval.pl } : {}),
    };
    if (live.code || avval?.code) await suratOl(S, live.code || avval.code, r.s.tg);
    await S.set(k, live);
    return { ok: 1, live };
  },
  // S12 (13.12): ustoz telefoni — pult (doskadagi QR → /studiya/pult). Buyruq drsl_.pl ga yoziladi, doska har 2 soniyada o'qiydi.
  async 'web.dars.pult'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const k = 'drsl_' + r.s.tg,
      live = await S.get(k);
    if (!live) return { ok: 1, live: null };
    if (live.code) await suratOl(S, live.code, r.s.tg); // 16.12: doska har 2 soniyada so'raydi — tugagan o'yin javoblari keyingisigacha saqlanadi
    const cmd = String(b.cmd || '');
    if (['next', 'prev', 'go', 'end'].includes(cmd)) {
      if (!(await rl(S, 'pult:' + r.s.tg, 120, 60))) return { err: 'slow' };
      const i = Math.max(0, Math.min(99, Number(b.i) | 0));
      live.pl = { n: (live.pl?.n || 0) + 1, cmd, i, ts: now() };
      await S.set(k, live);
    }
    const les = (await list(S, r.s.tg)).find(x => x.id === live.id);
    return {
      ok: 1,
      live: { id: live.id, i: live.i, code: live.code, codes: live.codes, pl: live.pl || null },
      dars: les ? { nm: les.nm, sg: les.sg.map(x => ({ t: x.t, name: x.name })) } : null,
    };
  },
  // natijalar: o'tkazilgan darslar (yangi birinchi); id bilan — bitta yozuv va uning vazifalari (kim bajardi)
  async 'web.dars.runs'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    if (b.id) {
      const id = String(b.id).replace(/[^a-z0-9]/g, ''),
        run = await S.get(runKey(r.s.tg, id));
      if (!run) return { err: 'id' };
      const tasks = [],
        key = hwKey(run);
      for (const x of await kvRange(S, 'gt_' + key + '_')) {
        const t = parse(x.v);
        if (!t || (key !== 'r' + id && t.run !== id)) continue;
        const done = (await kvRange(S, 'gtr_' + t.id + '_')).map(y => parse(y.v)).filter(Boolean);
        tasks.push({
          id: t.id,
          title: t.title,
          gid: t.gid,
          until: t.until,
          done: done.map(p => ({ n: p.name, b: Math.round((p.best / Math.max(p.n, 1)) * 100) })),
        });
      }
      return {
        ok: 1,
        run,
        qs: ((await S.get('ntq_' + r.s.tg + '_' + id)) || []).map(q => ({ q: q.q, j: togri(q), o: testmi(q) ? 1 : 0 })),
        tasks,
        kelmadi: await kelmadi(S, run),
      };
    }
    return {
      ok: 1,
      runs: (await kvRange(S, 'drn_' + r.s.tg + '_'))
        .map(x => parse(x.v))
        .filter(Boolean)
        .sort((a, c) => c.ts - a.ts)
        .slice(0, RUNS),
    };
  },
  async 'web.dars.run.del'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const id = String(b.id || '').replace(/[^a-z0-9]/g, '');
    await S.del(runKey(r.s.tg, id));
    await S.del('ntq_' + r.s.tg + '_' + id);
    return { ok: 1 };
  },
  // vazifa — dars qatnashchilariga (run: gt_r<o'tkazish>_<id>, talabaga drj_ orqali yetadi) yoki guruhga (cls).
  // 16.12: manba — istalgan o'yin (gid), dars (les), sinf xatolari (run + xato); naz — nazorat ishi (nazorat.mjs)
  async 'web.dars.hw'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const id = String(b.run || '').replace(/[^a-z0-9]/g, ''),
      run = id ? await S.get(runKey(r.s.tg, id)) : null,
      cls = id ? run?.cls : String(b.cls || '');
    if (id ? !run : !(await clsOf(S, r, cls))) return { err: id ? 'id' : 'role' };
    const until = Number(b.until) || 0;
    if (until < now() + 600e3 || until > now() + 31 * DAY) return { err: 'until' };
    const key = hwKey(run || { cls }),
      bor = (await kvRange(S, 'gt_' + key + '_')).map(x => parse(x.v));
    if (id ? bor.filter(x => x?.run === id || key === 'r' + id).length >= 5 : bor.length >= 40) return { err: 'max' };
    let m = null;
    const manba = b.naz || b.xato || b.les;
    if (manba || b.n) {
      // 15.12: darsning o'z savollari bo'lsa — vazifa shu savollardan (b.n ta, tasodifiy), aks holda mavzu viktorinasi
      const M = manba
        ? await savollar(S, r.s.tg, b)
        : { title: run?.nm, qs: (await list(S, r.s.tg)).find(x => x.id === run?.les)?.qs || [] };
      const T = (M?.qs || []).filter(testmi),
        n = Math.max(4, Math.min(30, Number(b.n) | 0 || 10)),
        Q = (
          b.xato
            ? T
            : T.map(x => [Math.random(), x])
                .sort((a, c) => a[0] - c[0])
                .map(x => x[1])
        ).slice(0, n);
      const title = str(b.title, 80) || str(M?.title, 80);
      if (b.naz) {
        if (!Q.length) return { err: 'savol' };
        const tm = [10, 20, 30, 40, 60, 80].includes(Number(b.tm)) ? Number(b.tm) : 0;
        m = {
          gid: 'n-' + (await nazoratYarat(S, r.s.tg, { title, qs: Q, tm, until })),
          title,
          type: 'nazorat',
          nq: Q.length,
        };
      } else if (Q.length >= (manba ? 3 : 4)) {
        const g = ugValid({ type: 'quiz', title, items: Q.map(x => ({ q: x.q, o: x.o, c: x.c, e: x.e || '' })) });
        if (g.err) return g;
        const ug = rnd(10, ABC);
        await S.set('ug_' + ug, {
          ...g,
          id: ug,
          tg: r.s.tg,
          by: r.s.name,
          cr: 0,
          st: '',
          p: 0,
          rs: 0,
          rk: 0,
          coins: 0,
          c: now(),
          ts: now(),
          vaz: 1,
        });
        m = await gameMeta(S, 'u-' + ug);
      } else if (manba) return { err: 'savol' };
    }
    m ||= await gameMeta(S, String(b.gid || ''));
    if (!m) return { err: 'gid' };
    const tid = now().toString(36) + rnd(3, 'abcdefghijkmnpqrstuvwxyz'),
      u = await S.get('ust_' + r.s.tg);
    await S.set('gt_' + key + '_' + tid, {
      id: tid,
      gr: key,
      ...(id ? { run: id } : {}),
      ...(cls?.startsWith('c:') ? { cls: cls.slice(2) } : {}),
      ...m,
      until,
      c: now(),
      by: str(u?.ism || r.T?.name || r.s.name, 60),
    });
    if (cls?.startsWith('c:')) await S.del('clss_' + cls.slice(2)); // sinf kartasi statistikasi keshi
    const azo = cls?.startsWith('c:') ? ((await S.get('clsm_' + cls.slice(2))) || []).length : 0;
    return { ok: 1, id: tid, gid: m.gid, n: azo || (run ? run.rows.filter(p => p.tg).length : 0), guruh: cls ? 1 : 0 };
  },
  // Guruhlar paneli: sinf xonasi va jurnal (10 daqiqa kesh)
  async 'web.dars.room'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const c = String(b.c || ''),
      k = 'drsj_' + r.s.tg + '_' + c,
      old = b.force ? null : await S.get(k);
    if (old && now() - old.ts < 600e3) return { ok: 1, room: old.R };
    const x = await clsOf(S, r, c);
    if (!x) return { err: 'role' };
    const R = attCols(
      x.cls
        ? roomOfCls(x.cls, await clsJournal(S, x.cls))
        : roomOfGr(x.g, await grJournal(S, x.g, dayTK(now() - 90 * DAY), dayTK())),
      await S.get('dratt_' + r.s.tg + '_' + c),
    );
    R.id = c;
    await S.set(k, { ts: now(), R });
    return { ok: 1, room: R };
  },
  // bugungi davomat: doskada talaba o'z ismini bosadi (tlf.js); qayta yozilsa — shu kun almashtiriladi
  async 'web.dars.att'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const c = String(b.c || '');
    if (!(await clsOf(S, r, c))) return { err: 'role' };
    return { ok: 1, ...(await davomat(S, r.s.tg, c, b.names)) };
  },
  // AI ssenariy yig'adi: limit va byudjet — web.ug.ai bilan bitta hisob (aiu_, aib_)
  async 'web.dars.ai'(S, b) {
    const r = await me(S, b);
    if (r.err) return r;
    const env = S.env || {};
    if (env.AI_ON !== '1' || (!env.ANTHROPIC_API_KEY && !(env.AI_MOCK === '1' && env.APP_URL !== 'https://doyse.uz')))
      return { err: 'off' };
    // S16 (12.12): maqsad ixtiyoriy — yozilmasa mavzudan o'zi tuziladi. S18: davomiylik 45 yoki 80 daqiqa
    const dur = Number(b.dur) === 45 ? 45 : 80;
    let goal = str(b.goal, 400).trim();
    if (goal.length < 10)
      goal = `${str(b.title, 120) || 'Mavzu'} bo‘yicha asosiy tushunchalarni o‘zlashtirish va kazusda qo‘llay olish`;
    // 12.12 (Sultan, J20): oddiy foydalanuvchi uchun AI dars — 100 coin; Premium va ustozlarga bepul; AI xato bersa coin qaytadi
    const payPk = r.O?.oddiy && !(await ugPremium(S, r.s.tg)) ? r.s.pk || null : null;
    const uk = 'aiu_' + month() + '_' + r.s.tg,
      lim1 = r.O && !r.O.vip && !payPk;
    if (lim1 && ((await S.get(uk)) || 0) >= LIM.ai) return { err: 'month', lim: LIM.ai };
    const mk = 'aib_' + month(),
      B = (await S.get(mk)) || { usd: 0, n: 0 };
    if (B.usd >= (Number(env.AI_BUDGET_USD) || 10)) return { err: 'budget' };
    const { coinSpend, giveCoins } = payPk ? await import('./v33.mjs') : {};
    if (payPk && !(await coinSpend(S, payPk, DARS_AI_COIN, 'AI dars')).ok) return { err: 'coins', need: DARS_AI_COIN };
    const back = async e => {
      if (payPk) await giveCoins(S, payPk, DARS_AI_COIN, 'Qaytarildi');
      return { err: e };
    };
    if (!(await rl(S, 'aib:' + r.s.tg, 1, 20)) || !(await rl(S, 'aid:' + r.s.tg, 10, 86400))) return back('limit');
    const STR = { type: 'string' },
      schema = {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'sg'],
        properties: {
          title: STR,
          sg: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['t', 'k', 'name', 'n'],
              properties: {
                t: { type: 'string', enum: ['zanjir', 'sorov', 'nazorat', 'kazus', 'metod', 'notes', 'uy'] },
                k: STR,
                name: STR,
                n: { type: 'integer' },
              },
            },
          },
        },
      };
    const sys = `Siz O‘zbekistonda huquq fanidan dars beradigan tajribali metodistsiz. ${dur} daqiqalik amaliy dars ssenariysini bosqichlar ketma-ketligi sifatida tuzasiz. O‘zbek tilida, lotin yozuvida yozing. Har bosqich nomi (name) 50 belgidan oshmasin: qisqa, to‘liq so‘zlarda.`;
    const user = `Mavzu: ${str(b.title, 120) || 'ko‘rsatilmagan'}\nDars maqsadi: ${goal}\n\nBosqich turlari: zanjir — o‘quv o‘yini (k: quiz Viktorina, mill Millioner, race Poyga, bal Sharlar, fish Baliq ovi, plane Samolyot, tower Qal’a himoyasi, court Sud zali; n — savol soni 5–15); sorov — tezkor so‘rov yoki chiqish chiptasi (n — 3 savol); nazorat — baholanadigan test (n — 10); notes — mavzu qoidalari doskada (n — daqiqa); kazus — kazus va muhokama (n — daqiqa); metod — metodika: jigsaw, debat, sud o‘yini, dalil devori (n — daqiqa); uy — uyga vazifa (n — 10). k faqat zanjirda to‘ldiriladi, qolganlarida "". ${dur === 45 ? '4–6' : '5–8'} bosqich, jami ${dur} daqiqaga yaqin (oshmasin), oxirida chiqish chiptasi va uyga vazifa bo‘lsin.`;
    let gen;
    try {
      gen = await ask(env, sys, user, schema);
    } catch {
      return back('ai');
    }
    const sg = cleanSg(gen.data?.sg);
    if (!sg.length) return back('ai');
    if (lim1) await S.set(uk, ((await S.get(uk)) || 0) + 1);
    B.usd = Math.round((B.usd + cost(gen.usage)) * 1e4) / 1e4;
    B.n++;
    await S.set(mk, B);
    return {
      ok: 1,
      title: str(gen.data?.title, 80),
      sg,
      used: lim1 ? (await S.get(uk)) || 0 : 0,
      ...(payPk ? { paid: DARS_AI_COIN } : {}),
    };
  },
};
