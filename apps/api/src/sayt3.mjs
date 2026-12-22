// doyse.uz platformasi — 3-bosqich + 30-poll sayqali (docs/QARORLAR-SAYT-v2.md 106–127). Yangi D1 jadvali yo'q — hammasi kv da:
//   op_<oyinId>          {p, rs, rk} katalog o'yini o'ynalish/baho     orr_<id>_<tg> — foydalanuvchi bahosi (katalog va u-<id>)
//   feed                 oxirgi 30 natija (ro'yxatdagi to'liq ism-familiya, 124-qaror)
//   ug_<id>              foydalanuvchi o'yini (12 tur), st: '' | 'wait' | 'ok' | 'no'     ugl_<tg> — muallif ro'yxati
//   ugpub                tasdiqlangan ommaviy o'yinlar id ro'yxati       ugq — admin tasdiq navbati
//   ugr_<id>             o'yin natijalari (har foydalanuvchining eng yaxshisi, 100 tagacha)    ugm_<id> — rasm (data URL)
//   cw_<hafta>           haftalik Creator reytingi {tg: {n, p}}
//   gt_<gr>_<id>         Creator topshirig'i (istalgan o'yin)   gtr_<id>_<tg> — talaba natijasi (+ xato savollar)
//   lr_<kod> / la_<kod>_<pid> — jonli xona holati / o'yinchi javoblari     lvg_<gr> — guruhga ochilgan xona kodi (lg_ emas: u jamoa ligasi)     lvj_<gr>_<ts> — guruh jurnali (jonli o'yin natijasi)
//   vid_<fan>-<t>        umumiy mavzu videosi (admin yoki tasdiqlangan Creator videosi)   vidc_<id> — Creator videosi (guruhlari uchun)
import { creatorIsmi, texnikIsm } from './fio.mjs';
import { who, webWho, session, oyinList, oyinGet } from './sayt.mjs';
import { getUser, checkInitData } from './tg.mjs';
import { issueToken } from './auth.mjs';
import { enrollments } from './fan.mjs';
import { memsOfTg } from './mem.mjs';
import { earnCoins, spendCoins, ulovOf } from './v33.mjs';
import { ugNotify, rl, siteAdmin } from './sayt4.mjs';
import { now, rateOk, dayTK, kvUpdate } from './util.mjs';
import { GROUPS } from './game.mjs';
import { isArenaGr } from './arena.mjs';
import { wkey, liveOpen, MIN_Q, score100, idle } from './jonli.mjs';
import * as JS from './jonli-sozlama.mjs';
import { openRoomOf } from './room.mjs';
import { PU, NARX, SERIYA, fresh, acc, activate, answer, oldingi, report, mistakes, right, hisob } from './shoh.mjs';
import { whoAuth, premiumOf, extPrem, vipOf, yoOchiq } from './premium.mjs';
import {
  cleanChain,
  teamsOf,
  total,
  zfresh,
  sync,
  zhit,
  zpu,
  stageDone,
  advance,
  tick,
  hard,
  row,
  HIT_MAX,
} from './zanjir.mjs';

const MIN = 60e3,
  DAY = 864e5;
export const parse = s => {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
};
export const kvRange = async (S, pre) =>
  (
    await S.db
      .prepare('SELECT k, v FROM kv WHERE k >= ? AND k < ?')
      .bind(pre, pre + '￿')
      .all()
  ).results;
const LIVE_SONI = { t: 0, n: 0 };
const rid = n =>
  [...crypto.getRandomValues(new Uint8Array(n))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');
const str = (v, n) =>
  String(v ?? '')
    .replace(/[\u0000-\u001f]/g, ' ')
    .trim()
    .slice(0, n);
const optOf = u => parse(u?.opt || '{}') || {};
const uid = v =>
  String(v || '')
    .replace(/^u-/, '')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 12);
const week = () => Math.floor((now() + 3 * DAY) / (7 * DAY));
const r1 = c => (c.rk ? Math.round((c.rs / c.rk) * 10) / 10 : 0);

/* ---------- kim: talaba / Creator (= seminarchi ustoz, 114) / Premium ---------- */
async function teacherOf(S, tg) {
  const u = await getUser(S, tg);
  // 16-poll (1): sayt admini ham saytda seminar ochadi — id '' → issueToken to'liq admin tokeni (Shtab paneli bilan bir xil huquq)
  if (siteAdmin(S, tg, u)) return { id: '', name: u.name, groups: GROUPS.filter(g => g !== 'MEHMON' && !isArenaGr(g)) }; // 12.11 28-poll: fan arenalari (DHN, XOH…) sayt ro'yxatlarida yo'q — ular talaba profili guruhi, sinf emas
  if (!u || u.r !== 'w' || u.st !== 'ok' || u.blocked) return null;
  return (await S.get('tch', [])).find(x => x.id === optOf(u).tid && x.on !== 0) || null;
}
// 12.11 28-poll: ariza bilan tasdiqlangan ochiq ustoz (ust_<tg>) — mashq cheksiz, AI oyiga 20 (VIP — cheksiz). Universitet paneli, video va kazus huquqi bermaydi (ugTeacher)
export async function ustOpen(S, tg) {
  const u = await S.get('ust_' + tg);
  return u && u.holat === 'ok' ? { vip: Number(u.vip_until) > now() ? 1 : 0 } : null;
}
export const ugTeacher = (S, tg) => teacherOf(S, tg),
  ugPremium = (S, tg) => premiumTg(S, tg);
// 24-poll (7-savol): bitta Premium — A+ obunasi saytdagi Doyse Premium'ni ham ochadi. kv apr_<tg> = { until } — web.aplus 'home' javobidan yoziladi
export const premiumOwn = (S, tg) => premiumTg(S, tg, true); // faqat Doyse o'zi bergani (A+ ga shu yuboriladi — aylana bo'lmasin)
// 12.11 28-poll: bitta qoida — sayt ham Mini App bilan bir xil hisoblaydi (premiumOf: obuna, imtiyozli kunlar, bepul guruh, sinov, VIP, A+); profilsiz akkaunt — VIP/A+
async function premiumTg(S, tg, own = false) {
  for (const e of await enrollments(S, tg))
    for (const g of new Set([e.gr, e.sgr].filter(Boolean))) if ((await premiumOf(S, g, e.pk, own)).on) return true; // fan guruhi va seminar guruhi (bepul guruh ikkalasida bo'lishi mumkin)
  return !!(await extPrem(S, tg, own));
}
// 18.12 (Sultan, 15 karta): akkauntning Premium darajasi — { on, vip, yo }. yo: 's' | 'f' — bitta yo'nalish; '' — ikkalasi (VIP, sinov, eski obuna, A+)
export async function premiumTgP(S, tg) {
  let best = null;
  for (const e of await enrollments(S, tg))
    for (const g of new Set([e.gr, e.sgr].filter(Boolean))) {
      const p = await premiumOf(S, g, e.pk);
      if (!p.on) continue;
      if (p.vip || !p.yo) return { on: 1, vip: p.vip ? 1 : 0, yo: '' };
      best = best && best.yo !== p.yo ? { on: 1, vip: 0, yo: '' } : { on: 1, vip: 0, yo: p.yo };
    }
  if (best) return (await vipOf(S, tg)) ? { on: 1, vip: 1, yo: '' } : best;
  if (await extPrem(S, tg)) return { on: 1, vip: await vipOf(S, tg), yo: '' };
  return { on: 0, vip: 0, yo: '' };
}
export const ugYo = async (S, tg, y) => yoOchiq(await premiumTgP(S, tg), y);
async function teacherScope(S, b) {
  // sayt sessiyasi → Creator va uning guruhlari
  const s = await who(S, b.token);
  if (!s) return { err: 'auth' };
  const T = await teacherOf(S, s.tg);
  if (!T) return { err: 'noteacher' };
  return { s, T };
}

/* ---------- o'ynalish, baho, jonli lenta ---------- */
async function feedAdd(S, tg, it) {
  const u = await getUser(S, tg),
    name = u && u.st === 'ok' && (u.r === 's' || u.r === 'w') ? str(u.name, 60) : '';
  const F = (await S.get('feed')) || [];
  F.unshift({ n: name, ...it, t: now() });
  await S.set('feed', F.slice(0, 30));
  return name;
}
// web.result (sayt.mjs) har katalog natijasida chaqiradi
export async function onPlay(S, g, tg, ok, n, wq) {
  const k = 'op_' + g.id,
    c = (await S.get(k)) || { p: 0, rs: 0, rk: 0 };
  c.p++;
  await S.set(k, c);
  const name = await feedAdd(S, tg, { id: g.id, title: g.title, type: g.type, ok, nn: n });
  await gtRecord(S, tg, name, g.id, ok, n, wq);
}
export async function jonli(S) {
  // GET /api?action=jonli (60 s kesh)
  const c = {};
  for (const r of await kvRange(S, 'op_')) {
    const v = parse(r.v);
    if (v) c[r.k.slice(3)] = { p: v.p, r: r1(v), k: v.rk };
  }
  return { ok: 1, feed: (await S.get('feed')) || [], c };
}

/* ---------- foydalanuvchi o'yinlari: 12 tur (106) ---------- */
export const UTYPES = [
  'quiz',
  'tasnif',
  'xotira',
  'juft',
  'tf',
  'tartib',
  'bosh',
  'gildirak',
  'anagram',
  'kross',
  'soz',
  'guruh',
  'millioner',
  'norma',
  'katak',
  'quti',
  'omad',
  'bahs',
];
const IMG_RE = /^[a-z0-9]{10}$/;
const jkSrc = m => {
  m = String(m || '')
    .replace(/[^0-9⁰¹²³⁴⁵⁶⁷⁸⁹]/g, '')
    .slice(0, 6);
  return m ? 'JK ' + m + '-modda (lex.uz)' : '';
};
function qItem(x) {
  return {
    q: str(x?.q, 300),
    o: (Array.isArray(x?.o) ? x.o : [])
      .slice(0, 4)
      .map(o => str(o, 160))
      .filter(Boolean),
    c: Number(x?.c),
    e: str(x?.e, 400),
    s: jkSrc(x?.m) || str(x?.s, 60),
    ...(IMG_RE.test(x?.im) ? { im: x.im } : {}),
  };
}
const qBad = x => x.q.length < 3 || x.o.length < 2 || !Number.isInteger(x.c) || x.c < 0 || x.c >= x.o.length;
const word = w => str(w, 24).replace(/\s+/g, '');
const QN = {
  quiz: [3, 40],
  bosh: [3, 40],
  gildirak: [3, 40],
  millioner: [5, 15],
  katak: [6, 10],
  quti: [6, 12],
  bahs: [1, 10],
}; // viktorina formatidagi turlar: [min, max] savol
const nGaps = q => (q.match(/\[[^\][]{1,40}\]/g) || []).length;
export function ugValid(g) {
  const type = String(g?.type || ''),
    title = str(g?.title, 80);
  if (!UTYPES.includes(type)) return { err: 'type' };
  if (title.length < 3) return { err: 'title' };
  const st = g?.set || {},
    set = {
      tm: [0, 10, 20, 30, 60].includes(Number(st.tm)) ? Number(st.tm) : 0,
      sh: st.sh === 0 ? 0 : 1,
      tr: [0, 1, 3].includes(Number(st.tr)) ? Number(st.tr) : 0,
      col: /^#[0-9a-fA-F]{6}$/.test(st.col || '') ? st.col : '',
    };
  const base = { type, title, set },
    items = Array.isArray(g.items) ? g.items : [],
    err = { err: 'items' };
  if (QN[type]) {
    const [lo, hi] = QN[type],
      it = items.slice(0, hi).map(qItem);
    if (it.length < lo || it.some(qBad) || (type === 'bosh' && it.some(x => !x.q.includes('___')))) return err;
    return { ...base, items: it };
  }
  if (type === 'tasnif' || type === 'guruh') {
    const cats = (Array.isArray(g.cats) ? g.cats : [])
      .slice(0, 4)
      .map(c => str(c, 40))
      .filter(Boolean);
    const it = items.slice(0, 40).map(x => ({
      t: str(x?.t, 160),
      c: Number(x?.c),
      e: str(x?.e, 300),
      ...(IMG_RE.test(x?.im) ? { im: x.im } : {}),
    }));
    if (
      cats.length < 2 ||
      it.length < 4 ||
      it.some(x => x.t.length < 2 || !Number.isInteger(x.c) || x.c < 0 || x.c >= cats.length)
    )
      return err;
    return { ...base, cats, items: it };
  }
  if (type === 'tf') {
    const it = items.slice(0, 40).map(x => ({ t: str(x?.t, 200), c: Number(x?.c) ? 1 : 0, e: str(x?.e, 300) }));
    if (it.length < 3 || it.some(x => x.t.length < 3)) return err;
    return { ...base, items: it };
  }
  if (type === 'norma') {
    // [so'z] — bo'sh joy (1–6 ta), o — chalg'ituvchilar (ixtiyoriy)
    const it = items.slice(0, 20).map(x => ({
      q: str(x?.q, 800),
      o: (Array.isArray(x?.o) ? x.o : [])
        .slice(0, 4)
        .map(o => str(o, 40))
        .filter(Boolean),
      e: str(x?.e, 400),
      s: jkSrc(x?.m) || str(x?.s, 60),
    }));
    if (!it.length || it.some(x => nGaps(x.q) < 1 || nGaps(x.q) > 6)) return err;
    return { ...base, items: it };
  }
  if (type === 'omad') {
    const it = items.slice(0, 30).map(x => ({ t: str(x?.t, 60) }));
    if (it.length < 2 || it.some(x => !x.t)) return err;
    return { ...base, items: it };
  }
  if (type === 'tartib') {
    const it = items.slice(0, 12).map(x => ({ t: str(x?.t, 160) }));
    if (it.length < 3 || it.some(x => x.t.length < 2)) return err;
    return { ...base, items: it };
  }
  if (type === 'anagram' || type === 'kross' || type === 'soz') {
    const max = type === 'soz' ? 10 : 12,
      it = items.slice(0, max).map(x => ({ w: word(x?.w), h: str(x?.h, 160) }));
    if (
      it.length < (type === 'anagram' ? 3 : 4) ||
      it.some(x => x.w.length < 2 || (type !== 'soz' && x.h.length < 2) || (type === 'soz' && x.w.length > 12))
    )
      return err;
    return { ...base, items: it };
  }
  const pairs = (Array.isArray(g.pairs) ? g.pairs : []).slice(0, 12).map(p => [str(p?.[0], 60), str(p?.[1], 96)]); // xotira, juft
  if (pairs.length < 3 || pairs.some(p => !p[0] || !p[1])) return err;
  return { ...base, pairs };
}
const ugCard = g => ({
  id: g.id,
  title: g.title,
  type: g.type,
  n: (g.items || g.pairs || []).length,
  p: g.p || 0,
  r: r1(g),
  k: g.rk || 0,
  by: g.by === 'Shtab' ? '' : g.by, // 26.11: texnik nom (bot admin kodi) muallif sifatida ko'rinmasin
  cr: g.cr ? 1 : 0,
  st: g.st || '',
  why: g.st === 'no' ? g.why || '' : '',
  feat: g.feat ? 1 : 0,
  ts: g.ts,
});
async function ugPubIdx(S, id, on) {
  const L = (await S.get('ugpub')) || [],
    has = L.includes(id);
  if (on && !has) {
    L.unshift(id);
    await S.set('ugpub', L.slice(0, 500));
  }
  if (!on && has)
    await S.set(
      'ugpub',
      L.filter(x => x !== id),
    );
}
async function ugQueue(S, id, on) {
  const Q = (await S.get('ugq')) || [];
  await S.set('ugq', on ? [id, ...Q.filter(x => x !== id)].slice(0, 300) : Q.filter(x => x !== id));
}

// atomik maydon oshirish: o'yin obyektini to'liq qayta yozmaydi (admin tasdig'i yoki muallif tahriri bilan to'qnashmaydi)
async function bump(S, k, f, inc) {
  const r = await S.db
    .prepare(
      "UPDATE kv SET v = json_set(v, '$." +
        f +
        "', COALESCE(json_extract(v, '$." +
        f +
        "'), 0) + ?) WHERE k = ? RETURNING json_extract(v, '$." +
        f +
        "') n",
    )
    .bind(inc, k)
    .first();
  S.cache?.delete?.(k);
  return Number(r?.n || 0);
}
// natija: TOP (har o'yinchining eng yaxshisi), o'ynalish, haftalik Creator reytingi, coin (115/128), topshiriq
async function ugResult(S, g, tg, name, ok, n) {
  const gk = 'ug_' + g.id;
  await bump(S, gk, 'p', 1);
  if (tg && tg !== g.tg) {
    // haftalik reyting — faqat kirgan o'yinchilar (mehmon so'rovi bilan sun'iy oshirib bo'lmaydi)
    const wk = 'cw_' + week(),
      W = (await S.get(wk)) || {},
      a = W[g.tg] || { n: g.by, p: 0 };
    a.p++;
    a.n = g.by;
    W[g.tg] = a;
    await S.set(wk, W);
  }
  if (tg) {
    const k = 'ugr_' + g.id,
      R = (await S.get(k)) || [],
      i = R.findIndex(x => x.tg === tg),
      row = { tg, n: name || 'O‘yinchi', ok, nn: n, t: now(), tries: 1 };
    if (i < 0) R.push(row);
    else {
      row.tries = (R[i].tries || 1) + 1;
      if (ok / n >= R[i].ok / R[i].nn) R[i] = row;
      else R[i].tries = row.tries;
    }
    R.sort((a, b) => b.ok / b.nn - a.ok / a.nn || a.t - b.t);
    await S.set(k, R.slice(0, 100));
    // coin (115): har 100 ta TURLI kirgan o'yinchi (muallifdan boshqa) — 50 coin; mehmon va qayta o'ynash hisoblanmaydi
    if (i < 0 && tg !== g.tg && g.st === 'ok') {
      const uq = await bump(S, gk, 'uq', 1);
      if (uq > 0 && uq % 100 === 0) {
        const m = (await memsOfTg(S, g.tg))[0];
        if (m) await earnCoins(S, m.pk, 50);
        await bump(S, gk, 'coins', 50);
      }
    }
  }
}

/* ---------- Creator topshirig'i: istalgan o'yin guruhga (109, 120) ---------- */
export async function gameMeta(S, gid) {
  if (gid.startsWith('u-')) {
    const g = await S.get('ug_' + uid(gid));
    // S52 (12.12): vazifa kartasida savollar soni
    return g ? { gid, title: g.title, type: g.type, nq: (g.items || g.pairs || g.q || []).length || 0 } : null;
  }
  const g = oyinList().find(x => x.id === gid);
  return g ? { gid, title: g.title, type: g.type, nq: g.n || 0 } : null;
}
// 14-poll 3-bosqich: topshiriq kaliti — universitet guruhi (gr) yoki ustoz sinfi ('c' + sinf id, src/sinf.mjs)
// 14.11: 'r' + dars o'tkazilishi (dars.mjs) — vazifa shu darsda qatnashganlarga beriladi (drj_<tg>)
export async function taskGroups(S, tg) {
  return [
    ...(await enrollments(S, tg)).map(e => e.gr),
    ...((await S.get('clsj_' + tg)) || []).map(id => 'c' + id),
    ...((await S.get('drj_' + tg)) || []).map(id => 'r' + id),
  ];
}
async function gtRecord(S, tg, name, gid, ok, n, wq) {
  const G = await taskGroups(S, tg);
  if (!G.length) return;
  if (!name) name = (await getUser(S, tg))?.name || '';
  for (const gr of G)
    for (const r of await kvRange(S, 'gt_' + gr + '_')) {
      const t = parse(r.v);
      if (!t || t.gid !== gid || t.until < now()) continue;
      const k = 'gtr_' + t.id + '_' + tg,
        p = (await S.get(k)) || { name, best: 0, n, tries: 0, wq: [] };
      p.tries++;
      p.name = name || p.name;
      p.n = n;
      if (ok >= p.best) {
        p.best = ok;
        p.wq = (Array.isArray(wq) ? wq : []).slice(0, 40).map(x => str(x, 160));
      }
      p.ts = now();
      await S.set(k, p);
    }
}

/* ---------- jonli xona: Creator o'yinini kod + QR bilan (112) ---------- */
const LIVE_T = ['quiz', 'bosh', 'gildirak', 'tf', 'millioner', 'kross'];
const MIL = [100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000]; // millioner zinasi: savol soni kam bo'lsa teng oraliqda, oxirgisi doim 1 000 000
const liveQs = g =>
  g.type === 'tf'
    ? g.items.map(x => ({ q: x.t, o: ['To‘g‘ri', 'Noto‘g‘ri'], c: x.c ? 0 : 1, e: x.e, ...(x.k ? { k: x.k } : {}) }))
    : g.type === 'kross'
      ? g.items.map(x => ({ q: x.h, w: wkey(x.w) }))
      : g.items.map((x, i, a) => ({
          q: x.q,
          o: x.o,
          c: x.c,
          e: x.e,
          ...(x.k ? { k: x.k } : {}),
          ...(g.type === 'millioner' ? { pts: MIL[Math.round(((i + 1) * 15) / a.length) - 1] } : {}),
        }));
// R berilsa (savol-javob xonasi) — aniqlik: ok/no; host — ilovadan chiqishlar (f) ham
const boardAcc = (R, p, host) => {
  if (!R || R.mode) return {};
  const tm = p.tm != null ? { tm: p.tm } : {};
  if (R.o?.rj === 'self') {
    // N14: o'z tezligida — har o'yinchi o'z savolida
    let ok = 0;
    for (let i = 0; i < (p.i || 0); i++) if (right(R.qs[i], p.a?.[i])) ok++;
    return { ...tm, ok, no: (p.i || 0) - ok, i: p.i || 0 };
  }
  if (R.i < 0) return tm;
  const [ok, no] = acc(R, p);
  return {
    ...tm,
    ok,
    no,
    ...(host && p.f ? { f: p.f } : {}),
    ...(host && (R.ph === 'q' || R.ph === 'rev') && p.a?.[R.i] != null ? { j: 1 } : {}),
  };
};
// N4: savolni ochish — vaqt (savolning o'zi yoki umumiy), tartiblash savoli aralashtiriladi
function savolOch(R, i, t) {
  R.i = i;
  R.ph = 'q';
  R.revEnds = 0;
  R.qp = null;
  R.nav = null;
  R.cut = null;
  JS.aralash(R.qs[i]);
  R.ends = JS.savolTugash(R, R.qs[i], t);
}
// javob ochilgandan keyin: keyingi savol, savol taxtasi yoki yakun (N8 maqsadi)
async function keyingiQadam(S, R, code, t) {
  R.revEnds = 0;
  if (R.o?.mk && R.o.mk !== 'q') {
    const P = R.o.mk === 's' ? await zPlayers(S, code) : null;
    if (JS.maqsadTugadi(R, P, t)) return void (R.ph = 'end');
  }
  if (R.o?.rj === 'dg') {
    // B18: dars doskasi — navbatdagi savol (savol-javob bloki, arqon) yoki markazga qaytish
    if (R.ketma?.length) {
      const k = R.ketma.shift();
      savolOch(R, k.i ?? k, t);
      if (k.pts != null) R.qp = k.pts;
      (R.used ||= []).push(R.i);
    } else R.ph = 'dg';
    return;
  }
  if (R.o?.rj === 'tx') {
    const qoldi = (R.tx || []).some(g => g.q.some(i => !(R.used || []).includes(i)));
    R.ph = qoldi ? 'tx' : 'end';
    return;
  }
  if (R.i + 1 < R.qs.length) savolOch(R, R.i + 1, t);
  else R.ph = 'end';
}
// L1/M12: 6 asosiy sahna + 23 mexanika sahnasi (doskada faqat ko'rinish)
const SAHNA = [
  'poyga',
  'minora',
  'xazina',
  'akvarium',
  'tarozi',
  'arena',
  ...'quiz juft xot tas ana mill mole bal plane maze hang ord norma gold race byuro tower fish court surv yol dalil kodeks'.split(
    ' ',
  ),
];
async function liveBoard(S, code, R, host) {
  return (await kvRange(S, 'la_' + code + '_'))
    .map(r => parse(r.v))
    .filter(Boolean)
    .map(p => ({
      n: p.n,
      s: p.s,
      ...(p.u ? { u: p.u } : {}),
      ...(p.qh ? { qh: p.qh } : {}),
      ...(host && p.hn ? { hn: p.hn } : {}),
      ...boardAcc(R, p, host),
    }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 200);
}

async function liveGame(S, tg, gid, n) {
  // o'z o'yini yoki tasdiqlangan hamjamiyat o'yini; katalogdan — faqat viktorina
  if (gid.startsWith('u-')) {
    const g = await S.get('ug_' + uid(gid));
    return g && (g.tg === tg || g.st === 'ok') ? g : null;
  }
  const x = oyinGet(gid, n);
  return x?.type === 'quiz' ? x : null;
}
// 13.11: bir nechta mavzu bitta xonada — savollar navbatma-navbat qo'shiladi (40 talik chegarada har mavzudan bor)
async function liveMix(S, tg, b, n0, kod) {
  const n = kod ? 40 : n0; // dars ichida — butun bankdan: oldingi o'yinlarda berilmagan savollar tanlab olinadi
  const ids = (Array.isArray(b.gids) ? b.gids : [b.gid])
    .map(x => String(x || ''))
    .filter(Boolean)
    .slice(0, 5);
  const G = (await Promise.all(ids.map(id => liveGame(S, tg, id, n)))).filter(
    g => g && (ids.length < 2 || g.type === 'quiz'),
  );
  if (G.length < 2) return G[0] ? { ...G[0], items: G[0].items.map(x => ({ ...x, k: G[0].title })) } : null;
  const items = [];
  for (let i = 0; i < Math.max(...G.map(g => g.items.length)); i++)
    for (const g of G) if (g.items[i]) items.push({ ...g.items[i], k: g.title }); // N21: savol taxtasi ustunlari — mavzu nomi
  return { ...G[0], title: `Aralash: ${G.length} mavzu`, items };
}
// S1 (12.12): bitta dars — bitta PIN. Ustoz o'z xonasining kodini qayta ishlatadi: o'yinchilar (pid) qoladi, holati yangi o'yinga moslanadi.
async function reuseCode(S, s, b) {
  const c = String(b.code || '')
    .replace(/\D/g, '')
    .slice(0, 6);
  if (c.length !== 6) return '';
  const R = await S.get('lr_' + c);
  return R && R.host === s.tg && now() - R.ts < 3 * 3600e3 ? c : '';
}
// 15.12: oldingi o'yin natijasi (bos: bosqich → to'g'ri va ball; xq: xato savollar) o'yinchida qoladi, ball butun dars bo'yicha jamlanadi.
// otgan — xonadagi o'tgan bosqichlar: nomi va savollar soni (kech kelgan talabaga ham shu son bo'yicha hisoblanadi).
async function reseedPlayers(S, code, chain, R) {
  const pre = 'la_' + code + '_';
  const L = await kvRange(S, pre);
  const E = await S.get('lr_' + code);
  const otgan = E?.otgan || [];
  const tot = Math.max(0, ...L.map(x => liveOk(E, parse(x.v) || {})[1]));
  // g'ildirak va doskadagi arqonda test savoli yo'q, lekin ustoz qo'ygan ball bor — bosqich yozib qolinadi
  const jamN = R ? JS.jamoaSoni(R) : 0;
  const tmSaqla = jamN && jamN === JS.jamoaSoni(E || {}); // 16.12: ustoz ko'chirgan o'yinchi keyingi o'yinda ham o'z jamoasida
  const bor = tot || L.some(x => (parse(x.v)?.s || 0) > (parse(x.v)?.b0 || 0));
  for (const x of L) {
    const p = parse(x.v);
    if (!p) continue;
    const id = {
      n: p.n,
      ...(p.tg ? { tg: p.tg } : {}),
      ...(p.m ? { m: 1 } : {}),
      ...(p.pk ? { pk: p.pk } : {}),
      ...(p.kz ? { kz: p.kz } : {}),
      ...(p.f || p.f0 ? { f0: (p.f0 || 0) + (p.f || 0) } : {}), // oynadan chiqish soni keyingi o'yinda yo'qolmasin
      ...(p.hn ? { hn: p.hn } : {}),
      ...(p.f || p.f0 ? { f0: (p.f0 || 0) + (p.f || 0) } : {}), // oynadan chiqish soni keyingi o'yinda yo'qolmasin
      ...(bor || p.bos
        ? {
            bos: { ...p.bos, ...(bor ? { [otgan.length]: { ok: liveOk(E, p)[0], s: (p.s || 0) - (p.b0 || 0) } } : {}) },
          }
        : {}),
      xq: [...(p.xq || []), ...xatolar(E, p)].slice(-80),
      b0: p.s || 0,
    };
    const pid = x.k.slice(pre.length);
    let tm = tmSaqla ? (p.tm ?? p.t ?? null) : null;
    if (tm != null) JS.jamoaKochir(R, pid, tm);
    else tm = R ? JS.jamoagaQosh(R, pid) : null; // jamoali xona: eski o'yinchilar ham jamoalarga bo'linadi
    await S.set(
      x.k,
      chain
        ? { ...id, ...zfresh(0, null), s: p.s || 0, lt: now(), ...(tm != null ? { t: tm } : {}) }
        : { ...id, s: p.s || 0, a: {}, ...(tm != null ? { tm } : {}), ...fresh() },
    );
  }
  return { n: L.length, otgan: bor ? [...otgan, { t: E.nom || E.title, n: tot }] : otgan };
}
// S3 (12.12): avtomatik rejim — vaqt tugasa yoki (xost so'roviga ko'ra) hamma javob bersa javob ochiladi; REV_MS dan keyin keyingi savol
const REV_MS = 8000; // 15.12: to'g'ri javob, izoh va top-5 ni o'qishga ulgurish uchun
const TAN_MS = 5000; // 15.12: o'yin oldidan tanishtiruv — nomi va qoidasi doskada va telefonda
function boshla(R, t) {
  R.t0 = t;
  R.tanEnds = 0;
  if (R.o?.rj === 'tx' || R.o?.rj === 'dg') R.ph = R.o.rj;
  else if (R.o?.rj === 'self') (R.ph = 'q'), (R.i = 0);
  else savolOch(R, 0, t);
}
const tanishtir = (R, t) => ((R.ph = 'tan'), (R.tanEnds = t + TAN_MS));
// Pauza: hamma vaqt (savol, javob, tanishtiruv, doska o'yini taymeri) to'xtab turgan muddatga suriladi
async function davomEt(S, R, code, t) {
  const d = t - R.pz;
  delete R.pz;
  for (const k of ['ends', 'revEnds', 'tanEnds', 'gapEnds', 't0']) if (R[k]) R[k] += d;
  const o = R.dgs?.o;
  if (o) for (const k of ['ne', 'te', 'end']) if (o[k]) o[k] += d;
  if (R.o?.rj === 'self')
    for (const x of await kvRange(S, 'la_' + code + '_')) {
      const p = parse(x.v);
      if (p?.e > 1) (p.e += d), await S.set(x.k, p);
    }
}
// 16.12: o'z tezligida R.i joyida turadi — yakunda eng oldinga borgan o'yinchigacha suriladi, aks holda natija bitta savoldan hisoblanardi
async function selfYakun(S, R, code) {
  R.i = Math.max(0, ...(await zPlayers(S, code)).map(p => Math.min(p.i || 0, R.qs.length) - 1));
  R.ph = 'end';
}
// 16.12: xost sozlama yozayotganda kirgan o'yinchining jamoasi yo'qolmasin — kirish yozadigan maydonlar bazadagi holidan olinadi
const xonaYoz = (S, code, R) =>
  kvUpdate(
    S,
    'lr_' + code,
    R,
    X => {
      for (const k of ['tms', 'laq', 'ban']) if (X[k]) R[k] = X[k];
      return R;
    },
    40,
  );
async function autoStep(S, R, code, host) {
  const t = now();
  if (R.ph === 'tan') {
    if (t < R.tanEnds) return false;
    boshla(R, t);
    return true;
  }
  if (R.ph === 'q' && R.o?.rj === 'self') {
    // N14: o'z tezligida — vaqt maqsadi yoki hamma tugatgani
    let tamom = JS.maqsadTugadi(R, null, t);
    if (!tamom && host) {
      const P = await zPlayers(S, code);
      tamom = P.length > 0 && P.every(p => (p.i || 0) >= R.qs.length);
    }
    if (!tamom) return false;
    await selfYakun(S, R, code);
    await liveSave(S, R, code);
    return true;
  }
  if (R.ph === 'q') {
    let tamom = R.ends && t > R.ends + 800;
    if (!tamom && host) {
      // navbat bitta jamoada bo'lsa — faqat shu jamoa javobi kutiladi
      const P = (await zPlayers(S, code)).filter(p => R.nav == null || p.tm === R.nav);
      tamom = P.length > 0 && P.every(p => p.a?.[R.i] != null);
    }
    if (!tamom) return false;
    R.ph = 'rev';
    R.revEnds = R.auto ? t + REV_MS : 0; // doska o'yinida va savol taxtasida keyingisini ustoz tanlaydi
    return true;
  }
  if (R.ph === 'rev' && R.revEnds && t > R.revEnds) {
    await keyingiQadam(S, R, code, t);
    if (R.ph === 'tx' || R.ph === 'dg') R.revEnds = 0; // savol taxtasi / doska o'yini: keyingisini ustoz tanlaydi
    if (R.ph === 'end') await liveSave(S, R, code);
    return true;
  }
  return false;
}
async function liveCode(S) {
  // band kod boshqa ustoz xonasini bosib ketmasin
  for (let i = 0; i < 5; i++) {
    const c = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000)),
      R = await S.get('lr_' + c);
    if (!R || now() - R.ts > 3 * 3600e3) return c;
  }
  return '';
}
// [to'g'ri javoblar, javob berilgan savollar]: zanjir xonasi — o'yinchi hisobi; savol-javob xonasi — javoblar xaritasi (javobsiz savol = xato)
const qn = R => (R.chain ? total(R) : R.qs.length); // zanjir xonasida savollar mijozda — soni zanjirdan
export const liveOk = (R, p) => (R.chain ? [p.ok || 0, (p.ok || 0) + (p.no || 0)] : hisob(R, p).slice(0, 2));
/** Shu bosqichda xato qilingan savollar: [savol, to'g'ri javob]. */
export const xatolar = (R, p) => (R.chain ? (p.w || []).map(q => [q, '']) : hisob(R, p)[2]);
async function liveSave(S, R, code) {
  // jurnal: kim qatnashdi, necha ball (bir marta) — ustoz sinfi (clsl_) yoki universitet guruhi (lvj_)
  if (R.ph !== 'end' || !(R.cls || R.gr) || R.saved) return;
  // b — 100 ballik baho (oltin, qadam, million ball — har xil birlik; jurnalga bitta shkala)
  const P = (await kvRange(S, 'la_' + code + '_'))
      .map(x => parse(x.v))
      .filter(p => p?.tg)
      .map(p => {
        const [ok, n] = liveOk(R, p);
        return { ...p, ok, b: score100(ok, n, Math.min(MIN_Q, qn(R))) };
      }),
    k = now().toString(36);
  R.saved = 1;
  if (!P.length) return; // hech kim kirmagan xona jurnalga tushmaydi
  if (R.cls)
    await S.set('clsl_' + R.cls + '_' + k, {
      title: R.title,
      ts: now(),
      q: qn(R),
      rows: P.map(p => ({ tg: p.tg, n: p.hn || p.n, s: p.s, b: p.b })),
    });
  if (R.gr) {
    const rows = groupRows(P);
    await S.set('lvj_' + R.gr + '_' + k, {
      title: R.title,
      mode: R.mode || '',
      ts: now(),
      d: dayTK(now()),
      rows: rows.map(({ pk, ...r }) => r),
    });
    await liveXp(S, 'lv' + k, rows);
  }
}
// guruh a'zosi qayta kirgan bo'lsa (boshqa qurilma) — eng yaxshi natijasi bitta qator
const groupRows = P =>
  Object.values(
    P.filter(p => p.m).reduce((o, p) => {
      if (!o[p.tg] || p.s > o[p.tg].s) o[p.tg] = p;
      return o;
    }, {}),
  )
    .map(p => ({
      n: p.hn || p.n, // jurnalda laqab emas, asl ism
      s: p.s,
      ok: p.ok || 0,
      b: p.b,
      ...(p.pk ? { pk: p.pk } : {}),
      ...(p.t != null ? { t: p.t } : {}),
    }))
    .sort((a, b) => b.s - a.s);
// jonli o'yin XP si: to'g'ri javob +10 (20 tagacha) — seminar prestiji yoziladigan joyga (sx_<pk>.xp), unvonga qo'shiladi
async function liveXp(S, id, rows) {
  for (const r of rows) {
    if (!r.pk || !r.ok) continue;
    const o = await S.get('sx_' + r.pk, { xp: 0, r: {}, h: [] });
    if (o.r[id] != null) continue;
    const v = Math.min(20, r.ok) * 10;
    o.xp = (o.xp || 0) + v;
    o.r[id] = v;
    await S.set('sx_' + r.pk, o);
  }
}
const liveEnd = async (S, R, code) => {
  R.ph = 'end';
  await liveSave(S, R, code);
  await S.set('lr_' + code, R);
};
// 12.11 28-poll: bir guruh — bitta faollik. Guruhning ochiq jonli xonasi natijasi saqlanib yopiladi (yangi jonli o'yin yoki seminar boshlanganda)
export async function liveCloseGr(S, gr) {
  const code = await S.get('lvg_' + gr),
    R = code ? await S.get('lr_' + code) : null;
  if (R?.gr === gr && R.ph !== 'end') await liveEnd(S, R, code);
}
// xonani guruhga bog'lash: faqat shu guruh ustozi (sayt admini — hamma guruh). '' — bog'lanmagan, null — ruxsat yo'q
const liveGr = async (S, tg, gr) =>
  !gr ? '' : (await teacherOf(S, tg))?.groups?.map(String).includes(String(gr)) ? String(gr) : null;
const grOf = R => (R.gr ? { gr: R.gr } : {});
// xonaga kim kiryapti: sayt sessiyasi (token), Mini App sessiyasi (stok) yoki mehmon (ism). m — xona guruhining a'zosi (natijasi jurnalga)
async function liveWho(S, b, R) {
  const s = b.token ? await who(S, b.token) : null,
    w = !s && b.stok ? await whoAuth(S, { stok: b.stok }) : null;
  const e = R.gr && s ? (await enrollments(S, s.tg)).find(x => x.gr === R.gr) : null,
    m = !!e || (!!R.gr && w?.gr === R.gr);
  return {
    n: str(e?.name || s?.name || w?.name || b.name, 40),
    tg: s?.tg ?? w?.tg ?? w?.pk,
    m,
    pk: m ? e?.pk || w?.pk : undefined,
  }; // a'zo — jurnaldagi (ro'yxatdagi) ismi bilan
}
// 15.12: ismdoshlar doskada (avatar, o'rin, g'ildirak, ball berish) aralashmasin — «Aziza Karimova», «Aziza Karimova 2»
function yagonaIsm(n, P, nechta = 1) {
  const bor = new Set(P.map(p => p.n));
  if (!bor.has(n)) return n;
  let k = nechta + 1;
  while (bor.has(n + ' ' + k)) k++;
  return n + ' ' + k;
}
const pkey = (code, pid) => 'la_' + code + '_' + String(pid || '').replace(/[^a-z0-9]/g, '');
// o'yinchining kuchaytirgich holati: zaxira, seriya, shu savolga yoqilganlari; sovg'a — javob ochilganda
const meOf = (R, p, rev) =>
  R.ph === 'lobby'
    ? {}
    : {
        pu: { ...fresh().pu, ...p.pu },
        st: (p.st || 0) % SERIYA,
        narx: NARX,
        ...(p.u?.i === R.i ? { u: { cut: p.u.cut, x2: p.u.x2 ? 1 : 0, sh: p.u.sh && !p.u.shd ? 1 : 0 } } : {}),
        ...(rev && p.g?.i === R.i && R.o?.pu !== 0 ? { gift: p.g.k } : {}),
      };
/* ---------- zanjir xonasi (13.11 24-poll): bitta kod — bir nechta o'yin ketma-ket; qoidalar: zanjir.mjs ---------- */
const zPlayers = async (S, code) => (await kvRange(S, 'la_' + code + '_')).map(x => parse(x.v)).filter(Boolean);
async function chainNew(S, s, b) {
  const chain = cleanChain(b.chain),
    ids = (Array.isArray(b.sets) ? b.sets : [])
      .map(x => String(x || '').replace(/[^a-z0-9-]/gi, ''))
      .filter(Boolean)
      .slice(0, 8);
  // shortcut: ap-… (A+ mavzusi) to'plami serverda tekshirilmaydi — savollarni har mijoz A+ dan o'zi oladi; A+ slug ro'yxati bilan tekshirish kerak bo'lsa shu yerga qo'shiladi
  const T = ids.map(id => oyinGet(id + '-quiz', 1)).filter(Boolean),
    X = ids.filter(id => /^ap-[a-z0-9-]{2,60}$/.test(id));
  if (!chain.length || !(T.length + X.length)) return { err: 'type' };
  if (!(await rl(S, 'ln:' + s.tg, 30, 3600))) return { err: 'slow' };
  const qayta = await reuseCode(S, s, b);
  const code = qayta || (await liveCode(S));
  if (!code) return { err: 'slow' };
  const gr = await liveGr(S, s.tg, b.gr);
  if (gr == null) return { err: 'role' };
  if (gr) {
    if (await openRoomOf(S, gr)) return { err: 'busy' };
    await liveCloseGr(S, gr);
  }
  const cls = b.cls ? await S.get('cls_' + String(b.cls).replace(/[^a-z0-9]/g, '')) : null; // ochiq sinf darsi (Ustoz studiyasi) — natija sinf jurnaliga (clsl_)
  const eskiBer = qayta ? (await S.get('lr_' + code))?.ber : null;
  const R0 = { teams: teamsOf(b.teams) };
  const { n: bor, otgan } = qayta ? await reseedPlayers(S, code, true, R0) : { n: 0, otgan: [] };
  await S.set('lr_' + code, {
    host: s.tg,
    title: T.length > 1 ? `Aralash: ${T.length} mavzu` : T[0]?.title || String(b.title || 'A+ mavzu').slice(0, 80),
    ...(b.title ? { nom: str(b.title, 80) } : {}),
    ...(otgan.length ? { otgan } : {}),
    ...(eskiBer ? { ber: eskiBer } : {}),
    mode: 'chain',
    chain,
    sets: T.map(g => g.fan + '-' + g.t).concat(X),
    ...R0,
    st: 0,
    ph: bor ? 'play' : 'lobby', // S1: dars davomida o'yinchilar xonada — keyingi o'yin darhol boshlanadi
    ts: now(),
    ...(gr ? { gr } : {}),
    ...(cls && cls.tg === s.tg ? { cls: cls.id } : {}),
  });
  if (gr) await S.set('lvg_' + gr, code);
  return { ok: 1, code, ...(qayta ? { qayta: 1 } : {}) };
}
async function chainState(S, b, code, R) {
  if (tick(R, now())) await S.set('lr_' + code, R);
  const P = await zPlayers(S, code),
    end = R.ph === 'end';
  const out = {
    ok: 1,
    title: R.title,
    mode: 'chain',
    ph: R.ph,
    st: R.st,
    chain: R.chain,
    sets: R.sets,
    teams: R.teams,
    left: R.ph === 'gap' ? Math.max(0, R.gapEnds - now()) : 0,
    log: R.log || [],
    ...grOf(R),
    board: P.map(p => row(p, R.st))
      .sort((a, c) => c.s - a.s)
      .slice(0, 60),
    ...(end ? { hard: hard(P) } : {}),
  };
  const p = b.pid ? await S.get(pkey(code, b.pid)) : null;
  if (b.pid && !p) out.chiq = 1;
  if (p) {
    sync(p, R.st);
    out.me = { ...row(p, R.st), pu: p.pu, x2: p.x2 ? 1 : 0 };
  }
  return out;
}
// kech qo'shilgan — joriy o'yindan, 0 balldan; jamoa bo'lsa kichigiga
async function chainJoin(S, code, R, pid, who) {
  let t = null;
  // 16.12: 30 talaba birga kirganda ham jamoalar teng — savol-javob xonasidagi kabi atomik yozuv
  if (R.teams) await kvUpdate(S, 'lr_' + code, R, X => ((t = JS.jamoagaQosh(X, pid)), X), 40);
  await S.set('la_' + code + '_' + pid, { ...who, ...zfresh(R.st, null), ...(t != null ? { t } : {}), lt: now() });
  return { ok: 1, pid, title: R.title, n: who.n };
}
// bosqich yopiladi (hamma tugatdi yoki ustoz «Keyingi» bosdi); yakunda jurnal
async function chainAdvance(S, R, code, P) {
  advance(R, P, now());
  await liveSave(S, R, code);
  R.ts = now();
  await S.set('lr_' + code, R);
}

/* ---------- Telegram SDK-siz yuborish yo'q: SMS olib tashlandi (125) ---------- */

export const PUBLIC_SAYT3 = {
  // Mini App ichidan sayt sahifasi ochilganda (startapp=u_…, 126): imzolangan initData → sayt sessiyasi, qayta kirishsiz
  async 'web.login.init'(S, b) {
    // 13.12: prod API'da APLUS_BOT_TOKEN yo'q — A+ imzosini A+ workerning o'zi tekshiradi (service binding, APLUS_SSO_SECRET, apps/aplus api/ichki/init)
    // 24.11 (APL-0010, yagona platforma): @aplushuquq_bot Mini App'i ham doyse.uz ni ochadi — uning imzosi APLUS_BOT_TOKEN bilan tekshiriladi.
    // Telegram ID ikkala botda bir xil, shuning uchun hisob bitta.
    const d =
      (await checkInitData(b.init, S.env?.BOT_TOKEN, DAY)) ||
      (S.env?.APLUS_BOT_TOKEN ? await checkInitData(b.init, S.env.APLUS_BOT_TOKEN, DAY) : null) ||
      (await aplusInit(S, b.init));
    if (!d) return { err: 'init' };
    const u = await getUser(S, d.user.id);
    return session(S, d.user.id, u?.name || [d.user.first_name, d.user.last_name].filter(Boolean).join(' '));
  },
  // kim: Creator (ustoz), Premium, o'yin limiti (117)
  async 'web.who'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const T = await teacherOf(S, s.tg),
      prem = await premiumTg(S, s.tg),
      n = ((await S.get('ugl_' + s.tg)) || []).length;
    const u = await getUser(S, s.tg),
      O = T ? null : await ustOpen(S, s.tg);
    return {
      ok: 1,
      admin: siteAdmin(S, s.tg, u) ? 1 : 0,
      staff: u && (u.r === 't' || u.r === 'w') && u.st === 'ok' ? 1 : 0,
      creator: T ? 1 : 0,
      groups: T ? T.groups : [],
      prem: prem ? 1 : 0,
      ug: n,
      lim: T || O || prem ? 0 : 1,
      ust: O ? 1 : 0,
    };
  },
  // Creator (seminarchi ustoz) panel tokeni — faqat o'z guruhlari (scope.mjs teacherCall). Sayt admini — to'liq admin tokeni (16-poll).
  async 'web.tok'(S, b) {
    const r = await teacherScope(S, b);
    if (r.err) return r;
    return { ...(await issueToken(S, r.T.id)), name: r.T.name, groups: r.T.groups };
  },
  async 'web.rate'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    let id = String(b.id || '').slice(0, 60),
      v = Number(b.v);
    if (!(Number.isInteger(v) && v >= 1 && v <= 5)) return { err: 'bad' };
    if (id.startsWith('u-')) id = 'u-' + uid(id); // xavfsizlik: «u-<id>.» kabi variantlar alohida baho bo'lib qolmasin
    const rk = 'orr_' + id + '_' + s.tg,
      old = Number(await S.get(rk)) || 0;
    if (id.startsWith('u-')) {
      const g = await S.get('ug_' + uid(id));
      if (!g) return { err: 'bad' };
      const rs = await bump(S, 'ug_' + g.id, 'rs', v - old),
        rkn = old ? g.rk || 0 : await bump(S, 'ug_' + g.id, 'rk', 1);
      await S.set(rk, v);
      return { ok: 1, r: rkn ? Math.round((rs / rkn) * 10) / 10 : 0, k: rkn, my: v };
    }
    if (!oyinList().some(x => x.id === id)) return { err: 'bad' };
    const k = 'op_' + id,
      c = (await S.get(k)) || { p: 0, rs: 0, rk: 0 };
    c.rs += v - old;
    if (!old) c.rk++;
    await S.set(k, c);
    await S.set(rk, v);
    return { ok: 1, r: r1(c), k: c.rk, my: v };
  },
  async 'web.myrate'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    return { ok: 1, v: Number(await S.get('orr_' + String(b.id || '') + '_' + s.tg)) || 0 };
  },

  // ---- o'yin yaratish ----
  async 'web.ug.save'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const g = ugValid(b.g);
    if (g.err) return g;
    const lk = 'ugl_' + s.tg,
      L = (await S.get(lk)) || [];
    let id = uid(b.g?.id),
      old = null;
    if (id) {
      old = await S.get('ug_' + id);
      if (!old || old.tg !== s.tg) return { err: 'own' };
    } else {
      const prem = (await teacherOf(S, s.tg)) || (await ustOpen(S, s.tg)) || (await premiumTg(S, s.tg));
      if (!prem && L.length >= 1) return { err: 'limit', prem: 1 }; // 117: bepul — 1 ta
      if (L.length >= 500) return { err: 'limit' };
      id = rid(10);
      L.unshift(id);
      await S.set(lk, L);
    }
    const T = (await teacherOf(S, s.tg)) || (await ustOpen(S, s.tg));
    // 16.12 (Sultan, 47 karta 4: «Har doim»): Creator o'yini doim ochiq — admin navbatisiz Kutubxonaga chiqadi;
    // 3 ta shikoyat olgan (shk_ug_<id>) yoki admin rad etgan o'yin qaytib chiqmaydi
    const yashir = old?.st === 'no' || ((await S.get('shk_ug_' + id)) || []).length >= 3;
    const want = 0;
    const st = yashir ? 'no' : 'ok';
    const it = {
      ...g,
      id,
      tg: s.tg,
      by: s.name,
      cr: T ? 1 : 0,
      st,
      p: old?.p || 0,
      rs: old?.rs || 0,
      rk: old?.rk || 0,
      coins: old?.coins || 0,
      c: old?.c || now(),
      ts: now(),
    };
    await S.set('ug_' + id, it);
    await ugPubIdx(S, id, st === 'ok');
    await ugQueue(S, id, !!want);
    return { ok: 1, id, st };
  },
  async 'web.ug.mine'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const L = (await S.get('ugl_' + s.tg)) || [];
    await S.load(L.map(id => 'ug_' + id));
    const out = [];
    for (const id of L) {
      const g = await S.get('ug_' + id);
      if (g) out.push({ ...ugCard(g), coins: g.coins || 0 });
    }
    return { ok: 1, list: out };
  },
  async 'web.ug.del'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const id = uid(b.id),
      g = await S.get('ug_' + id);
    if (!g || g.tg !== s.tg) return { err: 'own' };
    for (const x of g.items || []) if (x.im) await S.del('ugm_' + x.im); // o'yin rasmlari ham o'chiriladi
    await S.del('ug_' + id);
    await S.del('ugr_' + id);
    await ugPubIdx(S, id, false);
    await ugQueue(S, id, false);
    const lk = 'ugl_' + s.tg;
    await S.set(
      lk,
      ((await S.get(lk)) || []).filter(x => x !== id),
    );
    return { ok: 1 };
  },
  // muallif: barcha natijalar (113)
  async 'web.ug.stats'(S, b) {
    const s = await webWho(S, b); // 26.11: Mini App (stok) ham
    if (!s) return { err: 'auth' };
    const g = await S.get('ug_' + uid(b.id));
    if (!g || g.tg !== s.tg) return { err: 'own' };
    return { ok: 1, game: ugCard(g), rows: ((await S.get('ugr_' + g.id)) || []).map(({ tg, ...r }) => r) };
  },
  // rasm: mijoz 640px gacha kichraytirib webp/jpeg data URL yuboradi (≤150 KB)
  async 'web.ug.img'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const d = String(b.data || '');
    if (!/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(d) || d.length > 200e3) return { err: 'img' };
    if (!rateOk('ugimg:' + s.tg, 30) || !(await rl(S, 'imgd:' + s.tg, 30, 86400))) return { err: 'limit' }; // kuniga 30 ta rasm
    const id = rid(10);
    await S.set('ugm_' + id, { d, tg: s.tg, t: now() });
    return { ok: 1, id };
  },
  // havola bilan ochiladi; muallif Telegram ID si chiqmaydi; TOP-10 (113)
  async 'ug.get'(S, b) {
    const g = await S.get('ug_' + uid(b.id));
    if (!g) return { err: 'id' };
    const { tg, rs, coins, ...pub } = g,
      top = ((await S.get('ugr_' + g.id)) || []).slice(0, 10).map(r => ({ n: r.n, ok: r.ok, nn: r.nn }));
    if (pub.by === 'Shtab') pub.by = '';
    return { ok: 1, ...pub, r: r1(g), k: g.rk || 0, id: 'u-' + g.id, gid: g.id, fan: 'u', t: '', top };
  },
  async 'ug.res'(S, b) {
    const g = await S.get('ug_' + uid(b.id));
    if (!g) return { err: 'id' };
    if (!rateOk('ugres:' + g.id, 120)) return { ok: 1 };
    const s = b.token ? await who(S, b.token) : null;
    if (!(await rl(S, 'ures:' + (s ? s.tg : b._ip || '-'), s ? 200 : 60, 3600))) return { ok: 1 }; // bazadagi cheklov: kirgan — 200/soat, mehmon IP — 60/soat
    const n = Math.max(1, Math.min(Number(b.n) || 1, 60)),
      ok = Math.max(0, Math.min(Number(b.ok) || 0, n));
    let name = '';
    if (s) {
      name = await feedAdd(S, s.tg, { id: 'u-' + g.id, title: g.title, type: g.type, ok, nn: n });
      await gtRecord(S, s.tg, name, 'u-' + g.id, ok, n, b.wq);
    }
    await ugResult(S, g, s?.tg || 0, name || s?.name, ok, n);
    return { ok: 1 };
  },

  // ---- Creator: topshiriq (istalgan o'yin) ----
  async 'web.gt.new'(S, b) {
    const r = await teacherScope(S, b);
    if (r.err) return r;
    const gr = String(b.gr || '');
    if (!r.T.groups.includes(gr)) return { err: 'role' };
    const m = await gameMeta(S, String(b.gid || ''));
    if (!m) return { err: 'gid' };
    const until = Number(b.until) || 0;
    if (until < now() + 600e3 || until > now() + 31 * DAY) return { err: 'until' };
    const id = now().toString(36);
    await S.set('gt_' + gr + '_' + id, { id, gr, ...m, until, c: now(), by: r.T.name, tg: r.s.tg }); // U24: muallif
    return { ok: 1, id };
  },
  async 'web.gt.list'(S, b) {
    const r = await teacherScope(S, b);
    if (r.err) return r;
    const gr = String(b.gr || '');
    if (!r.T.groups.includes(gr)) return { err: 'role' };
    const L = (await kvRange(S, 'gt_' + gr + '_'))
      .map(x => parse(x.v))
      .filter(Boolean)
      .sort((a, c) => c.c - a.c)
      .slice(0, 12);
    for (const t of L) {
      const rows = (await kvRange(S, 'gtr_' + t.id + '_')).map(x => parse(x.v)).filter(Boolean);
      const wq = {};
      for (const p of rows) for (const q of p.wq || []) wq[q] = (wq[q] || 0) + 1;
      t.rows = rows
        .map(p => ({ name: p.name, best: p.best, n: p.n, tries: p.tries }))
        .sort((a, c) => c.best / c.n - a.best / a.n);
      t.hard = Object.entries(wq)
        .sort((a, c) => c[1] - a[1])
        .slice(0, 5)
        .map(([q, k]) => ({ q, k })); // 120: qaysi savolda ko'p xato
    }
    return { ok: 1, list: L };
  },
  async 'web.gt.del'(S, b) {
    const r = await teacherScope(S, b);
    if (r.err) return r;
    const gr = String(b.gr || '');
    if (!r.T.groups.includes(gr)) return { err: 'role' };
    await S.del('gt_' + gr + '_' + String(b.id || '').replace(/[^a-z0-9]/g, ''));
    return { ok: 1 };
  },
  // talaba: o'z guruhlaridagi ochiq topshiriqlar
  async 'web.gt.my'(S, b) {
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const out = [];
    for (const gr of await taskGroups(S, s.tg))
      for (const r of await kvRange(S, 'gt_' + gr + '_')) {
        const t = parse(r.v);
        if (!t || t.until < now() - 3 * DAY) continue;
        const p = await S.get('gtr_' + t.id + '_' + s.tg);
        // U24 (13.12): o'zi bergan topshiriq — «Siz bergan · guruh · N bajardi»
        const mine = t.tg ? t.tg === s.tg : !!(s.name && t.by === s.name);
        out.push({
          mine: mine ? 1 : 0,
          done: mine ? (await kvRange(S, 'gtr_' + t.id + '_')).length : undefined,
          id: t.id,
          cls: t.cls || null,
          gid: t.gid,
          title: t.title,
          type: t.type,
          until: t.until,
          by: t.by,
          nq: t.nq || 0,
          open: t.until > now() ? 1 : 0,
          best: p ? p.best : null,
          n: p?.n || 0,
        });
      }
    return { ok: 1, list: out.sort((a, c) => a.until - c.until) };
  },

  // ---- jonli xona (112): faqat savol-javobli turlar ----
  async 'web.live.new'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' }; // Mini App (stok) ham xona ochadi
    if (b.chain) return chainNew(S, s, b);
    const g =
      b.gid || b.gids
        ? await liveMix(
            S,
            s.tg,
            b,
            b.o?.mk === 'q' ? JS.savolSoni(b.o.mv) : ['dg', 'tx'].includes(b.o?.rj) ? 40 : 10,
            b.code,
          )
        : null; // 15.12: bitta xonada 11 doska o'yini — mavzuning hamma savoli
    let qs = g && LIVE_T.includes(g.type) ? liveQs(g) : [];
    // N6/N9: yaratuvchining o'z savollari (7 tur) — tayyor to'plamga qo'shiladi yoki o'zi yetarli
    const oz = (Array.isArray(b.qs) ? b.qs : []).slice(0, 300).map(JS.savolTekshir).filter(Boolean);
    qs = b.faqatOz ? oz : [...qs, ...oz];
    if (qs.length < (oz.length ? 1 : 3)) return { err: 'type' };
    if (!(await rl(S, 'ln:' + s.tg, 30, 3600))) return { err: 'slow' };
    const qayta = await reuseCode(S, s, b);
    const code = qayta || (await liveCode(S));
    if (!code) return { err: 'slow' };
    // 15.12: darsning keyingi o'yinida savol takrorlanmasin — avval berilmaganlari; bank tugasa eng oldin berilgani
    const eski = qayta ? await S.get('lr_' + code) : null;
    const ber = eski?.ber || [];
    if (!b.faqatOz && ber.length)
      qs = qs
        .map(Q => [ber.lastIndexOf(Q.q), Q])
        .sort((a, c) => a[0] - c[0])
        .map(x => x[1]);
    const gr = await liveGr(S, s.tg, b.gr);
    if (gr == null) return { err: 'role' };
    if (gr) {
      if (await openRoomOf(S, gr)) return { err: 'busy' };
      await liveCloseGr(S, gr);
    } // seminar ochiq — avval u yakunlanadi (o'zi yopilmaydi: arxiv, liga va uy vazifasini ishga tushiradi)
    const cls = b.cls ? await S.get('cls_' + String(b.cls).replace(/[^a-z0-9]/g, '')) : null; // 14-poll: sinf seminari — natija sinf jurnaliga
    // 16.12: ustoz doskada tanlagan sur'at va o'chirgan kuchaytirgich darsning keyingi o'yinida ham saqlanadi
    const sur = b.auto == null ? eski?.sur : null;
    const bo = { ...b.o };
    if (sur === 'ozi' && bo.rj == null) bo.rj = 'self';
    if (bo.pu == null && eski?.o?.pu === 0) bo.pu = 0;
    const o = JS.sozlama(bo, g?.type === 'kross' ? 45 : g?.type === 'millioner' ? 30 : 20);
    // N4: savolga alohida vaqt/ball (indeks bo'yicha)
    if (b.qt && typeof b.qt === 'object')
      for (const [i, v] of Object.entries(b.qt)) {
        const Q = qs[+i];
        if (!Q || !v) continue;
        if (v.t != null) Q.t = JS.vaqt(v.t);
        if ([0, 1, 2].includes(+v.p) && v.p != null) Q.p = +v.p;
      }
    qs = qs.slice(
      0,
      o.mk === 'q'
        ? o.mv
        : b.code && !['dg', 'tx'].includes(o.rj)
          ? Math.max(10, oz.length)
          : 40 + (b.faqatOz ? 0 : oz.length),
    ); // N8 (17.12: ustozning o'z savoli 40 ta tavsiyadan tashqari saqlanadi): savollar soni maqsadi
    const tm = o.tm;
    const R0 = { tm, qs, o };
    const { n: bor, otgan } = qayta ? await reseedPlayers(S, code, false, R0) : { n: 0, otgan: [] };
    const tx = o.rj === 'tx' ? JS.taxtaQur(qs) : null;
    if (o.rj === 'tx' && tx.length < 2) return { err: 'type' };
    await S.set('lr_' + code, {
      host: s.tg,
      title: str(b.title, 80) || g?.title || 'Jonli o‘yin',
      ...(otgan.length ? { otgan } : {}),
      ber: [...ber, ...qs.map(Q => Q.q)].slice(-200),
      qs,
      o,
      ...(tx ? { tx, used: [] } : {}),
      ...(R0.tms ? { tms: R0.tms } : {}),
      // S1: dars ichida qayta ishlatilgan xona — o'yinchilar bor, birinchi savol darhol
      i: -1,
      ...(bor ? { ph: 'tan', tanEnds: now() + TAN_MS } : { ph: 'lobby' }),
      ...(b.tan || qayta ? { tan: 1, nom: str(b.title, 80) } : {}),
      // dars bosqichi bitta doska o'yini bo'lsa (g'ildirak, arqon) — o'sha o'yin ochiq holda boshlanadi
      ...(o.rj === 'dg' && b.dgs && JSON.stringify(b.dgs).length < 2000 ? { dgs: b.dgs } : {}),
      ts: now(),
      tm,
      ...(sur ? { sur } : {}),
      auto: b.auto === 0 || sur === 'ustoz' || o.rj === 'tx' || o.rj === 'dg' ? 0 : 1, // S3: standart — avtomatik (vaqt tugasa yoki hamma javob bersa keyingisi)
      ...(SAHNA.includes(b.sc) ? { sc: b.sc } : {}), // L1 (14.12): doska sahnasi (poyga, minora, ...) — faqat ko'rinish
      // 17.12 (Duel turnir): keyingi bosqichga o'tganlar — faqat shular javob beradi, qolganlar tomoshabin
      ...(Array.isArray(b.faqat) && b.faqat.length ? { faqat: b.faqat.slice(0, 200).map(x => str(x, 60)) } : {}),
      ...(b.tur ? { tur: str(b.tur, 40) } : {}),
      ...(cls && cls.tg === s.tg ? { cls: cls.id } : {}),
      ...(gr ? { gr } : {}),
    });
    if (gr) await S.set('lvg_' + gr, code); // guruh talabalari ilovada «Jonli o'yin» tugmasini ko'radi (live.my)
    return { ok: 1, code, ...(qayta ? { qayta: 1 } : {}) };
  },
  // 17.12 (Duel turnir): chempion e'lon qilinadi — telefonida sertifikat chiqadi (faqat xona egasi)
  async 'web.live.champ'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (!R || R.host !== s.tg) return { err: 'code' };
    R.champ = { n: str(b.n, 60), t: str(b.t, 80), d: now() };
    await S.set('lr_' + code, R);
    return { ok: 1 };
  },
  // 17.12 (Sultan, do'kon): telefonda «Transportim»dan keyin — o'yinchi yozuvidagi transport hamyondagi taqilgani bilan yangilanadi
  async 'live.ulov'(S, b) {
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      k = pkey(code, b.pid),
      p = b.pid ? await S.get(k) : null;
    if (!p) return { err: 'pid' };
    const u = await ulovOf(S, p.tg, p.pk).catch(() => '');
    if ((p.u || '') !== u) {
      const { u: _u, ...q } = p;
      await S.set(k, u ? { ...q, u } : q);
    }
    return { ok: 1, u };
  },
  // 22.12 (Sultan karta: «o'quvchi qahramonini telefonda tanlaydi»): 3D Labirint/Qal'a — yigit/qiz va rang (doskada ham shu)
  async 'live.qah'(S, b) {
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      k = pkey(code, b.pid),
      p = b.pid ? await S.get(k) : null;
    if (!p) return { err: 'pid' };
    const qh = /^[yq][0-7]$/.test(String(b.qh || '')) ? String(b.qh) : '';
    if (!qh) return { err: 'qh' };
    if (p.qh !== qh) await S.set(k, { ...p, qh });
    return { ok: 1, qh };
  },
  async 'live.join'(S, b) {
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (!R || now() - R.ts > 3 * 3600e3) return { err: 'code' };
    if (!rateOk('lj:' + code, 200) || !(await rl(S, 'lj:' + code, 300, 3600))) return { err: 'slow' };
    let { n, tg, m, pk } = await liveWho(S, b, R);
    if (R.gr && !m) return { err: 'member' }; // guruh xonasiga faqat guruh a'zolari
    // S10 (13.12): mehmon (akkauntsiz) kira olmaydi — Telegram yoki kirish shart; lokal sinov muhitida JONLI_MEHMON=1
    if (!tg && S.env?.JONLI_MEHMON !== '1') return { err: 'auth' };
    if (n.length < 2) return { err: 'name' };
    if (tg && (R.ban || []).includes(tg)) return { err: 'ban' }; // M8: ustoz chiqarib yuborgan
    const pre = 'la_' + code + '_',
      was = tg ? (await kvRange(S, pre)).find(x => parse(x.v)?.tg === tg) : null;
    if (was) return { ok: 1, pid: was.k.slice(pre.length), title: R.title, n: parse(was.v).n, back: 1 }; // qayta kirgan o'z ballini davom ettiradi
    if (R.o?.ism !== 'laqab') n = yagonaIsm(n, await zPlayers(S, code));
    const pid = rid(8);
    const asl = n;
    const ul = await ulovOf(S, tg, pk).catch(() => ''); // 17.12: do'kondan taqilgan poyga transporti
    if (R.o?.ism !== 'laqab' && !JS.sozFiltr(n)) n = JS.laqab(pid + code, R.laq || []);
    const hn = n !== asl ? { hn: asl } : {}; // asl ism — faqat ustozga
    if (R.chain)
      return chainJoin(S, code, R, pid, {
        n,
        ...hn,
        ...(tg ? { tg } : {}),
        ...(m ? { m: 1 } : {}),
        ...(pk ? { pk } : {}),
        ...(ul ? { u: ul } : {}),
      });
    // N15: kech qo'shilish taqiqlangan bo'lsa; laqab yoki yomon so'zli ism o'rniga laqab
    if (R.o?.late === 0 && R.ph !== 'lobby') return { err: 'late' };
    if (R.o?.ism === 'laqab') hn.hn = asl;
    let tm = null;
    // 15.12: 30 talaba birga kirganda xona yozuvi ustma-ust tushmasin (jamoa yo'qolishi, boshlangan o'yin lobbyga qaytishi) — atomik yozuv
    if (R.o?.jam || R.o?.ism === 'laqab')
      await kvUpdate(
        S,
        'lr_' + code,
        R,
        X => {
          // laqab ham shu yozuv ichida tanlanadi: bir vaqtda kirgan ikki o'yinchiga bir xil laqab tushmasin
          if (R.o.ism === 'laqab') (n = JS.laqab(pid + code, X.laq || [])), (X.laq = [...(X.laq || []), n].slice(-300));
          tm = JS.jamoagaQosh(X, pid); // N11: jamoa (eng kichigiga)
          return X;
        },
        40,
      );
    await S.set('la_' + code + '_' + pid, {
      n,
      ...hn,
      s: 0,
      a: {},
      ...(tg ? { tg } : {}),
      ...(m ? { m: 1 } : {}),
      ...(pk ? { pk } : {}),
      ...(ul ? { u: ul } : {}),
      ...(tm != null ? { tm } : {}),
      ...fresh(),
    });
    // bir vaqtda kirgan ikki ismdosh: pid tartibi bo'yicha keyingisiga raqam qo'shiladi
    const pre2 = (await kvRange(S, pre)).map(x => [x.k.slice(pre.length), parse(x.v)]).filter(x => x[1]);
    if (pre2.some(([k, p]) => p.n === n && k < pid)) {
      const ism = yagonaIsm(
        n,
        pre2.map(x => x[1]),
        pre2.filter(([k, p]) => p.n === n && k < pid).length,
      );
      const p = await S.get(pre + pid);
      if (p) (n = ism), await S.set(pre + pid, { ...p, n });
    }
    return { ok: 1, pid, title: R.title, n, ...(tm != null ? { tm } : {}) };
  },
  async 'live.my'(S, b) {
    // talaba: guruhiga ochilgan jonli xona (kod termasdan kiradi)
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    for (const gr of await taskGroups(S, s.tg)) {
      const code = await S.get('lvg_' + gr),
        R = code ? await S.get('lr_' + code) : null;
      if (idle(R, now())) await liveEnd(S, R, code);
      if (R?.gr === gr && liveOpen(R, now())) return { ok: 1, code, title: R.title, mode: R.mode || '', gr };
    }
    return { ok: 1 };
  },
  async 'web.live.jr'(S, b) {
    // ustoz: guruhning jonli o'yinlari jurnali (oxirgi 20)
    const r = await teacherScope(S, b);
    if (r.err) return r;
    const gr = String(b.gr || '');
    if (!r.T.groups.map(String).includes(gr)) return { err: 'role' };
    return {
      ok: 1,
      list: (await kvRange(S, 'lvj_' + gr + '_'))
        .map(x => parse(x.v))
        .filter(Boolean)
        .sort((a, c) => c.ts - a.ts)
        .slice(0, 20),
    };
  },
  // 18.12 (Sultan): Dars sahifasidagi «N kishi hozir darsda» — ochiq jonli xonalardagi haqiqiy o'yinchilar soni (30 s kesh)
  async 'web.live.soni'(S) {
    if (LIVE_SONI.t > now() - 30e3) return { ok: 1, n: LIVE_SONI.n };
    const r = await S.db
      .prepare(
        "SELECT COUNT(*) AS n FROM kv a JOIN kv r ON r.k = 'lr_' || substr(a.k, 4, 6) WHERE a.k >= 'la_' AND a.k < 'la_~' AND substr(a.k, 10, 1) = '_' AND json_extract(r.v, '$.ts') > ? AND IFNULL(json_extract(r.v, '$.ph'), '') <> 'end'",
      )
      .bind(now() - 3 * 3600e3)
      .first()
      .catch(() => null);
    LIVE_SONI.n = Number(r?.n) || 0;
    LIVE_SONI.t = now();
    return { ok: 1, n: LIVE_SONI.n };
  },
  async 'live.state'(S, b) {
    // kodlarni terib chiqishga qarshi: IP limiti faqat NOTO'G'RI kodga (12.11: sinf bitta Wi-Fi IP dan kiradi — 22+ o'yinchi umumiy limitga urilardi)
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (!R) return rateOk('ls:' + (b._ip || '-'), 30) ? { err: 'code' } : { err: 'slow' };
    if (R.chain) return chainState(S, b, code, R);
    if (R.mode) return { err: 'code' }; // eski rejimli xona (14.11 dan yo'q)
    if (idle(R, now())) await liveEnd(S, R, code); // 10 daqiqa harakatsiz: natija saqlanib yopiladi
    // 15.12: avtomatik bo'lmagan xonada ham vaqt tugasa yoki hamma javob bersa javob ochiladi (faqat doska so'roviga)
    if (!R.pz && (R.auto || R.ph === 'tan' || (b.host && R.ph === 'q')) && (await autoStep(S, R, code, !!b.host))) {
      R.ts = now();
      await S.set('lr_' + code, R);
    }
    const self = R.o?.rj === 'self';
    const p = b.pid ? await S.get(pkey(code, b.pid)) : null;
    if (b.pid && !p) return { ok: 1, chiq: 1, title: R.title, ph: R.ph }; // 16.12: ustoz chiqargan — telefon kutib turmasin
    // N14: o'z tezligida — o'yinchining o'z savoli; vaqti o'tgan savol javobsiz o'tadi
    if (self && p && R.ph === 'q') {
      let ozg = false;
      if (!R.pz && p.e && now() > p.e + 1500 && (p.i || 0) < R.qs.length)
        (p.i = (p.i || 0) + 1), (p.e = 0), (p.st = 0), (ozg = true);
      if (!p.e && (p.i || 0) < R.qs.length) {
        JS.aralash(R.qs[p.i || 0]);
        p.e = JS.savolTugash(R, R.qs[p.i || 0], now()) || 1;
        ozg = true;
      }
      if (ozg) await S.set(pkey(code, b.pid), p);
    }
    const qi = self ? (p ? p.i || 0 : -1) : R.i;
    const q = qi >= 0 ? R.qs[qi] : null,
      rev = R.ph === 'rev' || R.ph === 'end';
    const out = {
      ok: 1,
      title: R.title,
      ph: R.ph,
      i: R.i,
      n: R.qs.length,
      ...grOf(R),
      ends: R.ends || 0,
      ...(R.auto ? { auto: 1, revEnds: R.revEnds || 0 } : {}),
      ...(R.sc ? { sc: R.sc } : {}),
      ...(R.o ? { o: JS.ochiq(R.o) } : {}),
      ...(R.tx
        ? {
            tx: R.tx.map(g => ({
              n: g.n,
              q: g.q.map(i => ({ i, v: R.qs[i].pts, u: (R.used || []).includes(i) ? 1 : 0 })),
            })),
          }
        : {}),
      ...(R.t0 && R.o?.mk === 't' ? { tugash: R.t0 + R.o.mv * 60e3 } : {}),
      ...(R.tp ? { tp: R.tp } : {}),
      ...(R.cut && R.ph === 'q' ? { cut: R.cut } : {}),
      ...(R.nav != null && R.ph === 'q' ? { nav: R.nav } : {}),
      ...(R.qp != null ? { qp: R.qp } : {}),
      ...(R.pz ? { pz: 1 } : {}),
      ...(R.ph === 'tan' ? { tanEnds: R.tanEnds } : {}),
      ...(R.nom ? { nom: R.nom } : {}),
      ...(R.tur ? { tur: R.tur } : {}),
      ...(R.champ ? { champ: R.champ } : {}),
      ...(R.dgs ? { dgs: R.dgs } : {}),
      // doska o'yinida qayta berilgan savol (asl) — asl raqami bilan
      ...(R.used ? { used: R.o?.rj === 'dg' ? R.used.map(i => R.qs[i]?.asl ?? i) : R.used } : {}),
      q: !q || (self && (p?.i || 0) >= R.qs.length) ? null : JS.savolKorinish(q, rev),
    };
    if (self) {
      out.ends = p?.e > 1 ? p.e : 0;
      out.i = qi;
    }
    const host = !!(b.host && (b.token || b.stok) && (await webWho(S, b))?.tg === R.host);
    if (p) {
      out.me = {
        s: p.s,
        a: p.a[qi] ?? null,
        ...meOf(R, p, rev),
        ...(p.tm != null ? { tm: p.tm } : {}),
        ...(p.n ? { n: p.n } : {}),
      };
      if (self) {
        out.me.fin = (p.i || 0) >= R.qs.length ? 1 : 0;
        out.me.qi = p.i || 0; // 22.12: telefondagi 3D qahramon — o'z yo'lida qayerda
        if (p.qh) out.me.qh = p.qh;
      }
      const ko = q && !rev ? JS.korinadi(R, p.tm, b.pid, q) : null; // N11: hamkorlikda — variantlarning bir qismi
      if (ko) out.me.ko = ko;
    }
    if (p && R.faqat && !R.faqat.includes(p.n)) out.me.out = 1; // 17.12: turnirdan chiqqan
    if (p && R.ph === 'end') out.mine = mistakes(R, p);
    // 15.12: dars yakunlandi — talabaning butun dars bo'yicha xatolari (savol va to'g'ri javob)
    if (p && R.yop) {
      out.yop = R.yop;
      out.xato = [...new Map([...(p.xq || []), ...xatolar(R, p)].map(x => [x[0], x])).values()].slice(0, 40);
    }
    if (rev || R.ph === 'lobby' || host) out.board = await liveBoard(S, code, R, host); // savol paytida jadval faqat xostga
    // L6 (14.12): javob ochilgach — har variantni nechta o'yinchi tanlagani (doskadagi diagramma)
    if (q && (R.ph === 'rev' || (host && b.dist && R.ph === 'q'))) {
      // B9 «Sinfdan so'rash»: xost savol ochiq paytida ham taqsimotni ko'radi
      const P = (await kvRange(S, 'la_' + code + '_')).map(x => parse(x.v)).filter(Boolean);
      const d = JS.taqsimot(q, P, R.i);
      if (d.o) out.dist = d.o;
      else out.tq = d; // slayder qiymatlari, so'z buluti, tartib to'g'ri/xato
    }
    // B8/B11: bahs va konvert — doska o'yinlari markazida xost oldingi ovoz taqsimotini so'raydi (faqat so'rovda, har poll emas)
    if (host && b.dist && b.di != null && R.ph === 'dg' && R.qs[+b.di]) {
      const P = (await kvRange(S, 'la_' + code + '_')).map(x => parse(x.v)).filter(Boolean);
      out.dd = JS.taqsimot(R.qs[+b.di], P, +b.di);
    }
    if (host && R.o?.rj === 'dg') {
      out.savol = R.qs.map((Q, i) => (Q.tur || Q.asl != null ? -1 : i)).filter(i => i >= 0);
      out.ogzaki = R.qs.map((Q, i) => (Q.tur === 'og' ? i : -1)).filter(i => i >= 0);
      // oxirgi savolga kim to'g'ri javob berdi — doska o'yini natijasi shundan (ballsiz rejimda ham)
      if (R.ph === 'dg' && R.dgs?.k?.q && R.qs[R.i])
        out.togri = (await zPlayers(S, code))
          .filter(p => p.a?.[R.i] != null && right(R.qs[R.i], p.a[R.i]))
          .map(p => p.n);
    }
    if (host && R.ph === 'end')
      out.rep = report(R, (await kvRange(S, 'la_' + code + '_')).map(x => parse(x.v)).filter(Boolean));
    return out;
  },
  async 'live.ans'(S, b) {
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (R?.mode) return { err: 'phase' }; // zanjir xonasida javob — live.hit
    if (R?.ph !== 'q') return { err: 'phase' };
    if (R.pz) return { err: 'pauza' };
    const k = 'la_' + code + '_' + String(b.pid || '').replace(/[^a-z0-9]/g, ''),
      p = await S.get(k);
    if (!p) return { err: 'pid' };
    const self = R.o?.rj === 'self';
    const i = self ? p.i || 0 : R.i;
    const Q = R.qs[i];
    if (!Q) return { err: 'phase' };
    if (p.a[i] != null) return { ok: 1, dup: 1 };
    if (R.faqat && !R.faqat.includes(p.n)) return { err: 'out' }; // 17.12: turnirdan chiqqan — tomoshabin
    if (R.nav != null && p.tm !== R.nav) return { err: 'nav' }; // B6: navbatdagi jamoa javob beradi
    if (R.cut && R.cut.includes(Number(b.j)) && !Q.tur) return { err: 'j' };
    const ends = self ? p.e : R.ends;
    if (ends > 1 && now() > ends + 1500) return { err: 'phase' }; // vaqt tugadi (1,5 s tarmoq uchun)
    const tar = JS.ballTarkib(R, Q, Math.max(0, (ends || 0) - now()));
    const pts = (tar.asos + tar.tez) * tar.kar;
    const old = oldingi(R, i, p.tm);
    if (old >= 0 && p.a[old] == null) p.st = 0; // oldingi savol javobsiz — seriya uziladi (hamma savol turida)
    let r;
    if (Q.w) {
      // krossvord / yozib javob: so'z to'g'ri bo'lguncha qayta urinish mumkin (o'z tezligida — bitta urinish)
      const ok = wkey(b.w) === Q.w;
      if (!ok && !self) return { ok: 1, no: 1 };
      p.a[i] = ok ? 1 : 0;
      if (ok) (p.s += pts), (p.st = (p.st || 0) + 1);
      else p.st = 0;
      r = { right: ok ? 1 : 0, d: ok ? pts : 0 };
    } else if (Q.tur) {
      r = JS.turJavob(p, i, Q, b, pts);
      if (r.err) return r;
    } else {
      const j = Number(b.j);
      if (!Number.isInteger(j) || j < 0 || j >= Q.o.length || (p.u?.i === i && p.u.cut.includes(j)))
        return { err: 'j' };
      // N11: hamkorlikda a'zo faqat o'ziga ko'ringan variantni bosadi
      const ko = JS.korinadi(R, p.tm, String(b.pid || '').replace(/[^a-z0-9]/g, ''), Q);
      if (ko && !ko.includes(j)) return { err: 'j' };
      // 16.12: jamoadoshlar bir lahzada bossa ham jamoa javobi bitta — birinchisi (aks holda a'zolar balli har xil bo'lib qolardi)
      if (R.o?.hk && p.tm != null) {
        const y = i + '_' + p.tm;
        const H = await kvUpdate(
          S,
          'lhk_' + code,
          {},
          X => (X.t === R.t0 && X.b[y] ? undefined : { t: R.t0, b: { ...(X.t === R.t0 ? X.b : {}), [y]: k } }),
          40,
        );
        if (H.b[y] !== k) return { ok: 1, dup: 1 };
      }
      r = answer(p, i, Q, j, pts, Math.random, { old, sovga: R.o?.pu !== 0 });
      if (r.again) {
        await S.set(k, p);
        return { ok: 1, again: 1, cut: r.cut };
      }
    }
    const x2 = p.u?.i === i && p.u.x2 ? 2 : 1;
    if (r.d > 0 && r.d !== pts * x2)
      (tar.asos = r.d), (tar.tez = 0), (tar.kar = 1); // slayderda yaqin javob — yarim ball
    else tar.kar *= x2;
    const bonus = r.right && r.d > 0 ? JS.seriyaBonus(R, p) : 0; // N7; ballsiz savolda bonus ham yo'q
    if (bonus) (p.s += bonus), (r.d = (r.d || 0) + bonus);
    p.bd = [i, r.d || 0]; // «O'tkazib yuborish»da qaytarib olinadi
    if (self) (p.i = i + 1), (p.e = 0);
    await S.set(k, p);
    // N11: hamkorlik — jamoadoshlar uchun ham shu javob yoziladi (bitta jamoa — bitta javob)
    if (R.o?.hk && !self && p.tm != null && !Q.tur)
      for (const pid of R.tms?.[p.tm] || []) {
        const kk = pkey(code, pid);
        if (kk === k) continue;
        const t = await S.get(kk);
        if (!t || t.a[i] != null) continue;
        t.a[i] = p.a[i];
        t.bd = [i, r.right ? r.d || 0 : 0];
        if (r.right) (t.s += r.d || 0), (t.st = (t.st || 0) + 1);
        else t.st = 0;
        await S.set(kk, t);
      }
    // S4 (12.12): to'g'ri/xato va ball darhol (1,5 soniya ko'rinadi); o'z tezligida — to'g'ri javob ham
    return {
      ok: 1,
      right: r.right == null ? null : r.right ? 1 : 0,
      d: r.d || 0,
      s: p.s,
      ...(r.d > 0 ? { tar: { ...tar, ser: bonus } } : {}), // 16.12: (asos + tezlik) × karra + seriya = d
      ...(r.gift ? { gift: r.gift } : {}),
      ...(self ? { tj: JS.savolKorinish(Q, true) } : {}),
    };
  },
  // zanjir xonasi: mijozdagi o'yinning har javobi (ok: 1/0); ball va seriyani server hisoblaydi
  async 'live.hit'(S, b) {
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (!R?.chain || R.ph !== 'play' || Number(b.st) !== R.st) return { err: 'phase' };
    const k = pkey(code, b.pid),
      p = await S.get(k);
    if (!p || p.cs == null) return { err: 'pid' };
    sync(p, R.st);
    if (p.d || p.h >= HIT_MAX || !rateOk('lh:' + k, 120)) return { err: 'slow' };
    const r = zhit(p, !!b.ok, b.ok ? '' : str(b.q, 160));
    p.lt = now();
    await S.set(k, p);
    return { ok: 1, ...r, s: p.s, st: p.st, pu: p.pu };
  },
  // o'yinchi bosqichni tugatdi; hamma tugatgan bo'lsa — oraliq reyting
  async 'live.fin'(S, b) {
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (!R?.chain || R.ph !== 'play' || Number(b.st) !== R.st) return { ok: 1 };
    const k = pkey(code, b.pid),
      p = await S.get(k);
    if (!p || p.cs == null) return { err: 'pid' };
    sync(p, R.st);
    p.d = 1;
    p.lt = now();
    await S.set(k, p);
    const P = await zPlayers(S, code);
    if (stageDone(P, R.st, now())) await chainAdvance(S, R, code, P);
    return { ok: 1 };
  },
  // kuchaytirgich: zaxirada bo'lsa — shu savolga yoqiladi; bo'lmasa — coin evaziga olinadi (keyingi bosishda yoqiladi)
  async 'live.pu'(S, b) {
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (R?.chain && R.ph === 'play') {
      const zk = pkey(code, b.pid),
        zp = await S.get(zk);
      if (!zp || !zpu(sync(zp, R.st), String(b.k || ''))) return { err: 'pu' };
      await S.set(zk, zp);
      return { ok: 1, pu: zp.pu };
    }
    if (!R || R.mode || R.ph !== 'q') return { err: 'phase' };
    if (R.o?.pu === 0) return { err: 'pu' }; // N10: yaratuvchi o'chirgan
    const k = pkey(code, b.pid),
      p = await S.get(k),
      pu = String(b.k || '');
    if (!p) return { err: 'pid' };
    if (!PU.includes(pu) || !rateOk('lp:' + k, 30)) return { err: 'pu' };
    if (p.pu?.[pu] > 0) {
      const ii = R.o?.rj === 'self' ? p.i || 0 : R.i;
      const r = activate(p, pu, ii, R.qs[ii]);
      if (r.ok) await S.set(k, p);
      return r;
    }
    const pk = p.pk || (p.tg ? (await memsOfTg(S, p.tg))[0]?.pk : null);
    if (!pk || !(await spendCoins(S, pk, NARX))) return { err: 'coins', need: NARX };
    p.pu = { ...fresh().pu, ...p.pu, [pu]: 1 };
    await S.set(k, p);
    return { ok: 1, bought: 1 };
  },
  // talaba savol ochiq paytida ilovadan chiqdi (visibilitychange) — xost reytingi va hisobotida ko'rinadi
  async 'live.exit'(S, b) {
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (!R || R.mode || R.ph !== 'q') return { ok: 1 };
    const k = pkey(code, b.pid),
      p = await S.get(k);
    if (!p || p.a[R.i] != null || !rateOk('lx:' + k, 6)) return { ok: 1 };
    p.f = (p.f || 0) + 1;
    await S.set(k, p);
    return { ok: 1 };
  },
  // M8 (14.12): xost doskada avatarga bosib o'yinchini chiqaradi (noo'rin ism) — shu Telegram akkaunti bu xonaga qayta kira olmaydi
  async 'web.live.kick'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (!R || R.host !== s.tg) return { err: 'own' };
    const n = String(b.n || '').slice(0, 80);
    const pre = 'la_' + code + '_';
    const P = (await kvRange(S, pre)).filter(x => parse(x.v)?.n === n);
    if (!P.length) return { ok: 1, n: 0 };
    await kvUpdate(
      S,
      'lr_' + code,
      R,
      X => {
        for (const x of P) {
          const p = parse(x.v);
          if (p?.tg && !(X.ban ||= []).includes(p.tg)) X.ban.push(p.tg);
          JS.jamoaKochir(X, x.k.slice(pre.length)); // 16.12: chiqarilgan o'yinchi jamoada joy egallab turmasin
        }
        X.ban = (X.ban || []).slice(-200);
        return X;
      },
      40,
    );
    for (const x of P) await S.del(x.k);
    return { ok: 1, n: P.length };
  },
  // 16.12: ustoz o'yinchining ismini tuzatadi (nom) yoki boshqa jamoaga o'tkazadi (tm) — lobbyda va o'yinlar orasida
  async 'web.live.oyinchi'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (!R || R.host !== s.tg) return { err: 'own' };
    const pre = 'la_' + code + '_';
    const L = (await kvRange(S, pre)).map(x => [x.k, parse(x.v)]).filter(x => x[1]);
    const x = L.find(y => y[1].n === String(b.n || ''));
    if (!x) return { err: 'n' };
    const yoz = {};
    if (b.nom != null) {
      const nom = str(b.nom, 40);
      if (nom.length < 2) return { err: 'name' };
      yoz.n = yagonaIsm(
        nom,
        L.filter(y => y !== x).map(y => y[1]),
      );
    }
    if (b.tm != null) {
      const tm = Number(b.tm);
      if (!Number.isInteger(tm) || tm < 0 || tm >= JS.jamoaSoni(R)) return { err: 'tm' };
      if (R.ph === 'q') return { err: 'phase' }; // ochiq savolda navbat va hamkorlik jamoaga bog'liq
      await kvUpdate(S, 'lr_' + code, R, X => (JS.jamoaKochir(X, x[0].slice(pre.length), tm), X), 40);
      yoz[R.chain ? 't' : 'tm'] = tm;
    }
    await kvUpdate(S, x[0], x[1], p => ({ ...p, ...yoz }));
    return { ok: 1, n: yoz.n || x[1].n };
  },
  // 16.12: laqabli xonada o'yinchi o'ziga laqab tanlaydi (faqat lobbyda)
  async 'live.laqab'(S, b) {
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (R?.o?.ism !== 'laqab' || R.ph !== 'lobby') return { err: 'phase' };
    const k = pkey(code, b.pid),
      p = await S.get(k);
    if (!p) return { err: 'pid' };
    if (!rateOk('ll:' + k, 10)) return { err: 'slow' };
    const n = str(b.n, 24).replace(/\s+/g, ' ');
    if (n.length < 2 || !JS.sozFiltr(n)) return { err: 'name' };
    if ((await zPlayers(S, code)).some(x => x.n !== p.n && x.n.toLowerCase() === n.toLowerCase()))
      return { err: 'band' };
    await kvUpdate(S, k, p, x => ({ ...x, n }));
    return { ok: 1, n };
  },
  // N4/N9/N16-N17: xost o'yin davomida sozlamalarni o'zgartiradi — vaqt, ball, tema, musiqa, sahna; savolga alohida vaqt/ball;
  // yangi savol qo'shish (keyingi savollar orasiga) yoki olib tashlash. Rejim va jamoalar o'zgarmaydi.
  async 'web.live.cfg'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (!R || R.host !== s.tg) return { err: 'own' };
    if (R.chain || R.mode) return { err: 'mode' };
    if (!(await rl(S, 'lc:' + code, 3000, 3600))) return { err: 'slow' }; // 15.12: 120 edi — doska o'yini har savolda 3–4 marta yozadi, darsning yarmida to'xtab qolardi
    R.o ||= JS.sozlama({}, R.tm);
    // 16.12: sur'at — 'ustoz' (tugma bilan) | 'avto' | 'ozi' (har kim o'z tezligida; faqat o'yin boshlanmasdan)
    if (b.sur != null) {
      const bosh = ['lobby', 'tan'].includes(R.ph);
      if (!['ustoz', 'avto', 'ozi'].includes(b.sur)) return { err: 'sur' };
      if (['tx', 'dg'].includes(R.o.rj)) return { err: 'mode' };
      if (!bosh && (b.sur === 'ozi' || R.o.rj === 'self')) return { err: 'phase' };
      if (bosh) R.o.rj = b.sur === 'ozi' ? 'self' : 'oddiy';
      R.auto = b.sur === 'ustoz' ? 0 : 1;
      if (R.ph === 'rev') R.revEnds = R.auto ? now() + REV_MS : 0;
      R.sur = b.sur;
    }
    if (b.o && typeof b.o === 'object') {
      const yangi = JS.sozlama({ ...R.o, ...b.o }, R.tm);
      for (const key of JS.OZGARUVCHAN) R.o[key] = yangi[key];
      R.tm = R.o.tm;
    }
    if (b.sc != null && SAHNA.includes(b.sc)) R.sc = b.sc;
    // B18: doska o'yini holati (pleylist, ochilgan kataklar, pog'ona…) — doska yangilansa tiklanadi
    if (b.dgs !== undefined) {
      const j = JSON.stringify(b.dgs ?? null);
      if (j.length > 8000) return { err: 'big' };
      R.dgs = b.dgs;
    }
    const erk = R.ph === 'lobby' ? 0 : R.i + 1; // o'tib ketgan va ochiq savol o'zgarmaydi
    for (const [i, v] of Object.entries(b.qt && typeof b.qt === 'object' ? b.qt : {})) {
      const Q = R.qs[+i];
      if (!Q || +i < erk || !v) continue;
      if (v.t != null) Q.t = JS.vaqt(v.t);
      if (v.p != null && [0, 1, 2].includes(+v.p)) Q.p = +v.p;
    }
    if (b.del != null && +b.del >= erk && R.qs[+b.del] && R.qs.length > 1 && !R.tx) R.qs.splice(+b.del, 1);
    if (b.add && !R.tx && R.qs.length < 60) {
      const Q = JS.savolTekshir(b.add);
      if (!Q) return { err: 'q' };
      R.qs.splice(Math.max(erk, Math.min(R.qs.length, b.at == null ? R.qs.length : +b.at)), 0, Q);
    }
    R.ts = now();
    await xonaYoz(S, code, R);
    return {
      ok: 1,
      o: JS.ochiq(R.o),
      n: R.qs.length,
      qs: R.qs.map((Q, i) => ({
        i,
        q: Q.q.slice(0, 80),
        tur: Q.tur || (Q.w ? 'yoz' : Q.o?.length === 2 && Q.o[0] === 'To‘g‘ri' ? 'tf' : 'test'),
        t: Q.t ?? null,
        p: Q.p ?? null,
        ...(Q.k ? { k: Q.k } : {}),
      })),
      // B5/B10: og'zaki savol va dalil — xost to'liq savolni (javobi bilan) ko'radi
      ...(b.qq != null && R.qs[+b.qq] ? { q1: { ...JS.savolKorinish(R.qs[+b.qq], true), i: +b.qq } } : {}),
    };
  },
  // N21: savol taxtasi — xost katakni tanlaydi (doskada yoki pultda)
  async 'web.live.pick'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (!R || R.host !== s.tg) return { err: 'own' };
    let i = Number(b.i);
    if (R.ph === 'dg' || (R.o?.rj === 'dg' && R.ph === 'rev')) {
      // B-tur: doska o'yini (12 katak, g'ildirak, quti, millioner, arqon…) savolni ochadi: qiymat, navbatdagi jamoa, keyingi savollar navbati
      if (!R.qs[i]) return { err: 'q' };
      // 15.12: savollar tugagach qayta beriladi — nusxa yangi raqam oladi, aks holda oldingi javob qabul qilingan bo'lib turardi
      if ((R.used || []).includes(i)) {
        if (R.qs.length >= 200) return { err: 'q' };
        R.qs.push({ ...R.qs[i], asl: R.qs[i].asl ?? i });
        i = R.qs.length - 1;
      }
      savolOch(R, i, now());
      if (b.pts != null) R.qp = Math.max(-5000, Math.min(5000, Math.round(+b.pts) || 0));
      if (b.nav != null && R.o?.jam) (R.nav = +b.nav), ((R.nq ||= {})[i] = R.nav);
      R.ketma = (Array.isArray(b.ketma) ? b.ketma : []).slice(0, 40).filter(k => R.qs[k?.i ?? k]);
      (R.used ||= []).push(i);
    } else {
      if (R.ph !== 'tx' || !R.tx?.some(g => g.q.includes(i)) || (R.used || []).includes(i)) return { err: 'phase' };
      (R.used ||= []).push(i);
      savolOch(R, i, now());
    }
    R.ts = now();
    await S.set('lr_' + code, R);
    return { ok: 1, ph: R.ph, i };
  },
  // 15.12: ustoz pauzasi (on: 1 | 0) — vaqt to'xtaydi, telefonda «Pauza»
  async 'web.live.pauza'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (!R || R.host !== s.tg) return { err: 'own' };
    if (R.chain) return { err: 'mode' };
    if (b.on && !R.pz && !['lobby', 'end'].includes(R.ph)) R.pz = now();
    else if (!b.on && R.pz) await davomEt(S, R, code, now());
    R.ts = now();
    await S.set('lr_' + code, R);
    return { ok: 1, pz: R.pz ? 1 : 0 };
  },
  // 15.12: savolni o'tkazib yuborish — hisobga kirmaydi, berilgan ball qaytarib olinadi
  async 'web.live.otkaz'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (!R || R.host !== s.tg) return { err: 'own' };
    if (R.chain || R.mode || !['q', 'rev'].includes(R.ph) || R.o?.rj === 'self') return { err: 'phase' };
    if (R.pz) await davomEt(S, R, code, now());
    (R.skip ||= []).push(R.i);
    for (const x of await kvRange(S, 'la_' + code + '_')) {
      const p = parse(x.v);
      if (p?.bd?.[0] !== R.i || !p.bd[1]) continue;
      p.s = Math.max(0, p.s - p.bd[1]);
      p.bd = null;
      await S.set(x.k, p);
    }
    if (R.dgs?.k) R.dgs = { ...R.dgs, k: null }; // doska o'yini: bu savol natijasi qo'llanmaydi
    await keyingiQadam(S, R, code, now());
    await liveSave(S, R, code);
    R.ts = now();
    await S.set('lr_' + code, R);
    return { ok: 1, ph: R.ph, i: R.i };
  },
  // 15.12: telefonsiz doska — ustoz ro'yxatdan o'yinchi qo'shadi (g'ildirak, bomba, jamoalar va yakuniy ball shular bilan)
  async 'web.live.ism'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (!R || R.host !== s.tg) return { err: 'own' };
    if (!R.o?.tel0) return { err: 'mode' };
    const L = [...new Set((Array.isArray(b.L) ? b.L : []).map(x => str(x, 40)).filter(x => x.length > 1))].slice(0, 60);
    const bor = new Map((await kvRange(S, 'la_' + code + '_')).map(x => [parse(x.v)?.n, x.k]));
    for (const [n, k] of bor) if (!L.includes(n)) await S.del(k);
    R.tms = {}; // ro'yxat o'zgarsa jamoalar qayta teng bo'linadi
    for (const n of L) {
      const k = bor.get(n) || 'la_' + code + '_' + rid(8);
      const p = (bor.has(n) && (await S.get(k))) || { n, s: 0, a: {}, ...fresh() };
      const tm = JS.jamoagaQosh(R, k.slice(10));
      await S.set(k, { ...p, ...(tm != null ? { tm } : {}) });
    }
    R.ts = now();
    await S.set('lr_' + code, R);
    return { ok: 1, n: L.length };
  },
  // B-tur: ustoz ball beradi yoki ayiradi — o'yinchiga (ism) yoki jamoaga (og'zaki javob, bomba, konvert, hodisa kartasi)
  async 'web.live.ball'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const code = String(b.code || '')
      .replace(/\D/g, '')
      .slice(0, 6);
    let R = await S.get('lr_' + code);
    if (!R || R.host !== s.tg) return { err: 'own' };
    if (R.chain || R.mode) return { err: 'mode' };
    const chek = b.tm != null ? 1e6 : 10000; // 16.12: jamoalar farqi 10 000 dan oshadi — «Almashtir» kartasi ballni yo'qotardi
    const d = Math.max(-chek, Math.min(chek, Math.round(+b.d) || 0));
    // 16.12: ikki doska ochiq bo'lsa bitta natija (arqon g'olibi, xavfli katak, bomba) ikki marta yozilmasin
    if (b.kk) {
      const kk = String(b.kk).slice(0, 40);
      let bor = false;
      const Y = await kvUpdate(
        S,
        'lr_' + code,
        R,
        X => ((bor = (X.bk || []).includes(kk)) ? undefined : { ...X, bk: [...(X.bk || []), kk].slice(-20) }),
        40,
      );
      if (bor) return { ok: 1, dup: 1 };
      R = Y;
    }
    if (b.tm != null) {
      const tm = +b.tm;
      if (!(tm >= 0 && tm < 8)) return { err: 'tm' };
      R.tp ||= {};
      R.tp[tm] = (R.tp[tm] || 0) + d;
      R.ts = now();
      await S.set('lr_' + code, R);
      return { ok: 1, tp: R.tp };
    }
    const n = String(b.n || '').slice(0, 80);
    const x = (await kvRange(S, 'la_' + code + '_')).find(r => parse(r.v)?.n === n);
    if (!x) return { err: 'n' };
    const p = parse(x.v);
    p.s = Math.max(0, (p.s || 0) + d);
    await S.set(x.k, p);
    return { ok: 1, s: p.s };
  },
  // B9: millioner yordami «50/50» — hamma uchun ikkita xato variant olib tashlanadi
  async 'web.live.cut'(S, b) {
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (!R || R.host !== s.tg) return { err: 'own' };
    const Q = R.qs?.[R.i];
    if (R.ph !== 'q' || !Q?.o || Q.c == null || R.cut) return { err: 'phase' };
    const w = Q.o.map((_, j) => j).filter(j => j !== Q.c);
    if (w.length < 2) return { err: 'phase' }; // ikki variantda 50/50 ma'nosiz
    R.cut = [];
    const nechta = Math.min(2, w.length - 1); // 16.12: w qisqarib borgani uchun 4 variantda ham bittasi olinardi
    while (R.cut.length < nechta) R.cut.push(w.splice(Math.floor(Math.random() * w.length), 1)[0]);
    await S.set('lr_' + code, R);
    return { ok: 1, cut: R.cut };
  },
  async 'web.live.next'(S, b) {
    // xost: lobby → savol → javob ochish → keyingi … → yakun (26.11: Mini App xosti — stok)
    const s = await webWho(S, b);
    if (!s) return { err: 'auth' };
    const code = String(b.code || '')
        .replace(/\D/g, '')
        .slice(0, 6),
      R = await S.get('lr_' + code);
    if (!R || R.host !== s.tg) return { err: 'own' };
    if (R.pz) await davomEt(S, R, code, now());
    if (R.chain) {
      // Boshlash → o'yin; o'yin paytida — erta yopish; oraliqda — kutmasdan keyingisi
      if (R.ph === 'lobby') R.ph = 'play';
      else if (R.ph === 'gap') {
        R.gapEnds = 0;
        tick(R, now());
      } else if (R.ph === 'play') {
        await chainAdvance(S, R, code, await zPlayers(S, code));
        return { ok: 1, ph: R.ph, i: R.st };
      }
    } else if (R.mode) R.ph = 'end';
    else if (R.ph === 'lobby' && R.tan) tanishtir(R, now());
    else if (R.ph === 'lobby' || R.ph === 'tan') boshla(R, now());
    else if (R.o?.rj === 'self')
      await selfYakun(S, R, code); // N14: o'z tezligida — Boshlash, keyin Yakunlash
    else if (R.ph === 'tx' || R.ph === 'dg')
      R.ph = 'end'; // taxta / doska markazida «Yakunlash»
    else if (R.ph === 'q') (R.ph = 'rev'), (R.revEnds = R.auto ? now() + REV_MS : 0);
    else await keyingiQadam(S, R, code, now());
    await liveSave(S, R, code);
    R.ts = now();
    await xonaYoz(S, code, R);
    return { ok: 1, ph: R.ph, i: R.i };
  },

  // ---- video: Creator o'z guruhlari uchun (121); umumiyga admin tasdig'i ----
  async 'web.vid.save'(S, b) {
    const r = await teacherScope(S, b);
    if (r.err) return r;
    const v = vidValid(b);
    if (v.err) return v;
    const id =
        String(b.id || '')
          .replace(/[^a-z0-9]/g, '')
          .slice(0, 12) || rid(10),
      old = await S.get('vidc_' + id);
    if (old && old.tid !== r.T.id) return { err: 'own' };
    await S.set('vidc_' + id, {
      ...v,
      id,
      tid: r.T.id,
      by: r.T.name,
      groups: r.T.groups,
      pub: b.pub ? 'wait' : '',
      ts: now(),
    });
    return { ok: 1, id };
  },
  async 'web.vid.mine'(S, b) {
    const r = await teacherScope(S, b);
    if (r.err) return r;
    return { ok: 1, list: (await kvRange(S, 'vidc_')).map(x => parse(x.v)).filter(v => v && v.tid === r.T.id) };
  },
  async 'web.vid.my'(S, b) {
    // talaba: guruhi Creator'larining videolari (mavzu bo'yicha)
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const G = new Set((await enrollments(S, s.tg)).map(e => e.gr)),
      o = {};
    for (const x of await kvRange(S, 'vidc_')) {
      const v = parse(x.v);
      if (v && v.groups.some(g => G.has(g)) && !o[v.key]) o[v.key] = v;
    }
    return { ok: 1, v: o };
  },
};
function vidValid(b) {
  const key = String(b.key || '');
  if (!/^[a-z0-9]+-[a-z0-9]+$/.test(key)) return { err: 'key' };
  const m = String(b.yt || '').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/),
    yt = m ? m[1] : String(b.yt || '');
  if (!/^[A-Za-z0-9_-]{11}$/.test(yt)) return { err: 'yt' };
  const qs = (Array.isArray(b.qs) ? b.qs : [])
    .slice(0, 12)
    .map(x => ({
      at: Math.max(1, Math.round(Number(x?.at) || 0)),
      q: str(x?.q, 300),
      o: (Array.isArray(x?.o) ? x.o : [])
        .slice(0, 4)
        .map(o => str(o, 160))
        .filter(Boolean),
      c: Number(x?.c) || 0,
      e: str(x?.e, 300),
    }))
    .filter(x => x.q && x.o.length >= 2 && x.c < x.o.length)
    .sort((a, c) => a.at - c.at);
  return { key, yt, title: str(b.title, 120), qs };
}

// GET /api?action=hamjamiyat — tasdiqlangan ommaviy o'yinlar + haftalik Creatorlar (107, 115)
export async function hamjamiyat(S) {
  const L = ((await S.get('ugpub')) || []).slice(0, 200);
  await S.load(L.map(id => 'ug_' + id));
  const list = [];
  for (const id of L) {
    const g = await S.get('ug_' + id);
    if (g && g.st === 'ok') list.push({ ...ugCard(g), _tg: g.by === 'Shtab' ? g.tg : undefined });
  }
  list.sort((a, b) => b.feat - a.feat); // 130: «Tavsiya» oldinda
  const W = (await S.get('cw_' + week())) || {},
    cr = Object.values(W)
      .sort((a, b) => b.p - a.p)
      .slice(0, 10);
  // 16.12 (47 karta 4): Creatorlar darslari — avtomatik ochiq (dars.mjs drPub)
  const les = ((await S.get('drpub')) || []).slice(0, 60);
  // 17.12 (Sultan karta 16): eski «Shtab» yozuvlari — profil ismiga (bir marta tuzatiladi va saqlanadi)
  let tuz = 0;
  for (const x of les)
    if (texnikIsm(x.by)) {
      const n = await creatorIsmi(S, await S.get('drx_' + x.id), '');
      if (n) (x.by = n), tuz++;
    }
  if (tuz) {
    const hamma = (await S.get('drpub')) || [];
    const M = new Map(les.map(x => [x.id, x.by]));
    await S.set(
      'drpub',
      hamma.map(x => (M.has(x.id) ? { ...x, by: M.get(x.id) } : x)),
    );
  }
  for (const x of list) if (texnikIsm(x.by) && x._tg) x.by = await creatorIsmi(S, x._tg, '');
  for (const x of list) delete x._tg;
  return { ok: 1, list, creators: cr, les };
}

export const ADMIN_SAYT3 = {
  // 116: ommaviy o'yinlar navbati
  async 'ug.queue'(S) {
    const Q = (await S.get('ugq')) || [];
    await S.load(Q.map(id => 'ug_' + id));
    const out = [];
    for (const id of Q) {
      const g = await S.get('ug_' + id);
      if (g && g.st === 'wait') {
        const { tg, ...x } = g;
        out.push(x);
      }
    }
    return { ok: 1, list: out };
  },
  async 'ug.ok'(S, b) {
    const g = await S.get('ug_' + uid(b.id));
    if (!g) return { err: 'id' };
    g.st = 'ok';
    g.why = '';
    await S.set('ug_' + g.id, g);
    await ugPubIdx(S, g.id, true);
    await ugQueue(S, g.id, false);
    ugNotify(S, g, true);
    return { ok: 1 };
  }, // 132
  async 'ug.no'(S, b) {
    const g = await S.get('ug_' + uid(b.id));
    if (!g) return { err: 'id' };
    g.st = 'no';
    g.why = str(b.why, 200);
    await S.set('ug_' + g.id, g);
    await ugPubIdx(S, g.id, false);
    await ugQueue(S, g.id, false);
    ugNotify(S, g, false, g.why);
    return { ok: 1 };
  }, // 131
  // video: admin to'g'ridan-to'g'ri yoki Creator videosini umumiyga tasdiqlash (vidc id)
  async 'vid.set'(S, b) {
    if (b.from) {
      const v = await S.get('vidc_' + String(b.from));
      if (!v) return { err: 'id' };
      await S.set('vid_' + v.key, { yt: v.yt, title: v.title, qs: v.qs, by: v.by, ts: now() });
      v.pub = 'ok';
      await S.set('vidc_' + v.id, v);
      return { ok: 1, key: v.key };
    }
    const v = vidValid(b);
    if (v.err) return v;
    await S.set('vid_' + v.key, { yt: v.yt, title: v.title, qs: v.qs, ts: now() });
    return { ok: 1, key: v.key, n: v.qs.length };
  },
  async 'vid.no'(S, b) {
    const v = await S.get('vidc_' + String(b.id || ''));
    if (!v) return { err: 'id' };
    v.pub = 'no';
    v.why = str(b.why, 200);
    await S.set('vidc_' + v.id, v);
    return { ok: 1 };
  },
  async 'vid.queue'(S) {
    return { ok: 1, list: (await kvRange(S, 'vidc_')).map(x => parse(x.v)).filter(v => v && v.pub === 'wait') };
  },
  async 'vid.del'(S, b) {
    await S.del('vid_' + String(b.key || ''));
    return { ok: 1 };
  },
};
// GET /api?action=video — umumiy mavzu videolari
export async function videos(S) {
  const o = {};
  for (const r of await kvRange(S, 'vid_')) {
    const v = parse(r.v);
    if (v) o[r.k.slice(4)] = v;
  }
  return { ok: 1, v: o };
}
// GET /api/ugm/<id> — o'yin rasmi
export async function ugImg(S, id) {
  const v = await S.get(
    'ugm_' +
      String(id || '')
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 12),
  );
  if (!v?.d) return null;
  const m = v.d.match(/^data:(image\/[a-z]+);base64,(.*)$/);
  if (!m) return null;
  const bin = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0));
  return new Response(bin, {
    headers: { 'Content-Type': m[1], 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' },
  });
}

// 13.12: A+ bot Mini App initData — A+ worker tekshiradi (token faqat unda). Natija checkInitData bilan bir xil shaklda: { user }.
export async function aplusInit(S, init) {
  if (!S.env?.APLUS || !S.env.APLUS_SSO_SECRET || !init || typeof init !== 'string' || init.length > 4096) return null;
  try {
    const r = await S.env.APLUS.fetch('https://huquq.doyse.uz/api/ichki/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-doyse-secret': S.env.APLUS_SSO_SECRET },
      body: JSON.stringify({ init }),
    });
    if (!r.ok) return null;
    const j = await r.json();
    return j?.ok && Number.isSafeInteger(j.user?.id) && j.user.id > 0 ? { user: j.user } : null;
  } catch {
    return null;
  }
}
