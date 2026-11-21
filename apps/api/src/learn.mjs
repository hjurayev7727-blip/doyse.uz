// v16: o'quv funksiyalari (o'qituvchi qarori, Poll #3 — 05.10):
//  1) Uyga vazifa — har seminardan keyin talabaga 10 savol: seminardagi o'z xatolari (missiya banki Q) + mavzu bo'yicha quiz (QZ);
//     muddat — keyingi seminar (yangi vazifa eskisini almashtiradi) yoki 7 kun. Bajarganga +5 shaxsiy liga ball.
//  2) Nazoratga tayyorlov — o'qituvchi guruh uchun sanalarni belgilaydi; talabada ortga sanoq; oxirgi 7 kunda kunlik
//     sinov imtihoni (20 savol, 25 daqiqa) va zaif mavzular rejasi; bot eslatmasi 7, 3, 1 kun qolganda (09:00).
//  3) Haftalik shaxsiy maqsad — masalan 50 savol/hafta (act jadvali); payshanba 19:00 da <50% bo'lsa eslatma, bajarilsa tabrik.
//  4) Savol muharriri (shtab) — quiz banki (QZ) savollarini tahrirlash / yangi qo'shish; ishga tushganda QZ bilan birlashtiriladi: getQZ(S).
//
// D1 kv kalitlari (yangi jadval yo'q):
//   qe_<id>                 {id,t,q,o[4],e,s,l,a?,ts,new?,del?}   — muharrir: QZ ustidan tahrir (id QZ dagidek) yoki yangi savol (id 'qe…')
//   qe_ver                  son                                     — muharrir versiyasi (getQZ keshi uchun)
//   hw_<pk>                 {id,gr,mid,d,due,ts,items[],ans[],fin?} — talabaning joriy uyga vazifasi (to'g'ri javoblar serverda)
//   hwg_<gr>_<id>           {id,gr,mid,mnom,d,due,ts,studs[{pk,n}]} — guruh bo'yicha berilgan vazifa (o'qituvchi ro'yxati)
//   hwdone_<gr>_<pk>_<id>   {id,gr,pk,name,mid,ok,n,pts:5,ts}       — ✅ BAJARILGAN vazifa: shaxsiy liga +5 (src/activity.mjs shu kalitlarni o'qiydi:
//                                                                    SELECT v FROM kv WHERE k >= 'hwdone_<gr>_' AND k < 'hwdone_<gr>`'  — qiymatdagi pk/pts ishlatilsin)
//   lt_<pk>                 {m01:[n,ok],…}                           — mavzular bo'yicha natija (seminar, vazifa, sinov imtihoni) — zaif mavzular uchun
//   nz_<gr>                 {items:[{name,date}]}                    — nazorat sanalari
//   mk_<id>, mkd_<kun>_<pk> — sinov imtihoni (kuniga bitta)
//   goal_<pk>               {n,ts}                                   — haftalik maqsad
//   lr_* (markOnce)         — eslatmalar bir martalik belgilari
import { now, rnd, str, dayTK, miniUrl } from './util.mjs';
import { QZ } from './quiz_data.mjs';
import { fmtSrc } from './manba.mjs';
import {
  Q,
  QA,
  STAGES,
  GROUPS,
  isGroup,
  isMission,
  mnomOf,
  MNOM,
  localize,
  publicQuestion,
  normalizeAnswer,
  isCorrect,
  langOf,
} from './game.mjs';
import { rng, shuf } from './gameq.mjs';
import { pkOfName } from './mem.mjs';
import { seenOrder, seenAdd } from './gameq.mjs';
import { simKey } from './names.mjs';
import { whoAuth } from './premium.mjs';
import { arenaOfW } from './arena.mjs';
import { enqueue } from './outbox.mjs';
import { addAct, capTake, msgOf, optOn, topicsOf, weekStart, tkHour, tkDow, quiet, HOUR, DAY } from './engage.mjs';

export const HW_N = 10,
  HW_WRONG_MAX = 6,
  HW_PTS = 5,
  HW_DAYS = 7;
export const MOCK_N = 20,
  MOCK_MIN = 25,
  NZ_WIN = 7;
const HW_TYP = new Set(['tf', 'mc', 'multi', 'num']); // Mini App da oddiy ko'rsatiladigan missiya savollari
const esc = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
const first = n => {
  const p = String(n || '')
    .trim()
    .split(/\s+/);
  return p[1] || p[0] || '';
};
const appUrl = (env, q = '') => miniUrl(env, q);
const ddmm = t => {
  const d = new Date(t + 5 * HOUR);
  return String(d.getUTCDate()).padStart(2, '0') + '.' + String(d.getUTCMonth() + 1).padStart(2, '0');
};
const kvRange = async (S, pre) =>
  (
    await S.db
      .prepare('SELECT k, v FROM kv WHERE k >= ? AND k < ?')
      .bind(pre, pre.slice(0, -1) + String.fromCharCode(pre.charCodeAt(pre.length - 1) + 1))
      .all()
  ).results;
const parse = v => {
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
};
const kvPut = (S, k, v) => {
  S.cache.set(k, v);
  return S.db
    .prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
    .bind(k, JSON.stringify(v));
};
async function markOnce(S, k) {
  const r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(k, String(now())).run();
  return r.meta.changes > 0;
}
// Faqat lokal test (soxta Telegram 127.0.0.1 da): b.tt — server vaqtini almashtirish
const tNow = (S, b) => (b && b.tt && /^http:\/\/127\.0\.0\.1[:/]/.test(S.env?.TG_API || '') ? Number(b.tt) : now());
const dayNum = d => Math.round(Date.parse(String(d).slice(0, 10) + 'T00:00:00Z') / DAY);

// ---------- bot matnlari (uz/ru/en) ----------
const TX = {
  uz: {
    hwNew:
      '📚 <b>Uyga vazifa</b> — {m}\n{n} ta savol: seminardagi xatolaringiz ({w} ta) va mavzu bo‘yicha savollar. Muddat: {d} (yoki keyingi seminargacha).\nBajarsangiz — shaxsiy ligaga <b>+5 ball</b>!',
    hwBtn: '📚 Vazifani ochish',
    hwDue: '⏰ {n}, uyga vazifa muddati ertaga tugaydi: {k}/{t} savol bajarildi. Yakunlang — shaxsiy ligaga +5 ball!',
    nz: '📅 <b>{x}</b> — {d} kun qoldi ({date}).\nMashg‘ulot markazida har kuni 20 savollik sinov imtihoni va zaif mavzular rejasi tayyor.',
    nz1: '📅 <b>{x}</b> — ertaga ({date})! Bugun oxirgi sinov imtihonini yeching va zaif mavzularni takrorlang.',
    nzBtn: '🎯 Tayyorlanish',
    goalLow: '🎯 {n}, haftalik maqsad: {d}/{g} savol. Hafta oxirigacha yana {r} ta — bugun boshlang!',
    goalOk: '🏁 Tabriklaymiz, {n}! Haftalik maqsad bajarildi: {d}/{g} savol.',
    goalBtn: '🎯 Mashq qilish',
  },
  ru: {
    hwNew:
      '📚 <b>Домашнее задание</b> — {m}\n{n} вопросов: ваши ошибки на семинаре ({w}) и вопросы по теме. Срок: {d} (или до следующего семинара).\nЗа выполнение — <b>+5 баллов</b> в личную лигу!',
    hwBtn: '📚 Открыть задание',
    hwDue: '⏰ {n}, срок домашнего задания истекает завтра: выполнено {k}/{t}. Завершите — +5 баллов в личную лигу!',
    nz: '📅 <b>{x}</b> — осталось {d} дн. ({date}).\nВ центре тренировок каждый день — пробный экзамен на 20 вопросов и план по слабым темам.',
    nz1: '📅 <b>{x}</b> — завтра ({date})! Решите сегодня последний пробный экзамен и повторите слабые темы.',
    nzBtn: '🎯 Готовиться',
    goalLow: '🎯 {n}, недельная цель: {d}/{g} вопросов. До конца недели ещё {r} — начните сегодня!',
    goalOk: '🏁 Поздравляем, {n}! Недельная цель выполнена: {d}/{g} вопросов.',
    goalBtn: '🎯 Тренироваться',
  },
  en: {
    hwNew:
      '📚 <b>Homework</b> — {m}\n{n} questions: your mistakes from the seminar ({w}) and topic questions. Due: {d} (or by the next seminar).\nComplete it for <b>+5 points</b> in your personal league!',
    hwBtn: '📚 Open homework',
    hwDue: '⏰ {n}, your homework is due tomorrow: {k}/{t} done. Finish it for +5 personal league points!',
    nz: '📅 <b>{x}</b> — {d} days left ({date}).\nThe practice centre has a daily 20-question mock exam and a weak-topics plan.',
    nz1: '📅 <b>{x}</b> is tomorrow ({date})! Take the last mock exam today and review your weak topics.',
    nzBtn: '🎯 Prepare',
    goalLow: '🎯 {n}, weekly goal: {d}/{g} questions. {r} more before the week ends — start today!',
    goalOk: '🏁 Congratulations, {n}! Weekly goal reached: {d}/{g} questions.',
    goalBtn: '🎯 Practice',
  },
};
export const ltx = (L, k, v = {}) =>
  ((TX[L] || TX.uz)[k] ?? TX.uz[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => (v[x] === undefined ? '' : esc(v[x])));

// =====================================================================
// 4) Savol muharriri: QZ + kv qe_* → getQZ(S)
// =====================================================================
let QZC = { ver: -1, list: QZ, by: new Map(QZ.map(q => [q.id, q])), ts: 0 };
export async function getQZ(S) {
  const ver = Number(await S.get('qe_ver', 0)) || 0;
  if (QZC.ver === ver && now() - QZC.ts < 10 * 60e3) return QZC.list;
  const rows = await kvRange(S, 'qe_'),
    ed = new Map();
  for (const r of rows) {
    if (r.k === 'qe_ver') continue;
    const v = parse(r.v);
    if (v && v.id) ed.set(v.id, v);
  }
  const list = [];
  for (const q of QZ) {
    const e = ed.get(q.id);
    if (e?.del) continue;
    list.push(e ? { ...q, ...pickQ(e) } : q);
  }
  for (const e of ed.values()) if (e.new && !e.del) list.push(pickQ(e));
  QZC = { ver, list, by: new Map(list.map(q => [q.id, q])), ts: now() };
  return list;
}
export async function qzById(S) {
  await getQZ(S);
  return QZC.by;
}
const pickQ = e => {
  const o = { id: e.id, t: e.t, q: e.q, o: e.o.slice(0, 4), e: e.e, l: e.l || 2 };
  if (e.s) o.s = e.s;
  if (e.a) o.a = e.a;
  return o;
};

// O'zbek lotin yozuvi: o'/g' → o‘/g‘, qolgan apostrof → ’ (tutuq belgisi)
export const uzFix = s =>
  String(s ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/([oOgG])['`ʻ‘’]/g, '$1‘')
    .replace(/(\p{L})['`ʼ](?=\p{L})/gu, '$1’');
const SRC_RE = /^\d{1,3}[¹²³⁴⁵⁶⁷⁸⁹⁰]*(:\d{1,2})?(;\d{1,3}[¹²³⁴⁵⁶⁷⁸⁹⁰]*(:\d{1,2})?)?$/;
const BAD_OPT = /^(hammasi|barchasi|hech (biri|qaysi)|yuqoridagilar|[a-d] va [a-d]\b)/i;
// FORMAT (quiz/QOIDALAR.md §4): q ≤ 250, variant ≤ 90 (4 ta, turli), e ≤ 190, manba «58:2» / «17» / «25:3;58:2» (MANBA.md §2)
export function qzValidate(b) {
  const errs = [],
    o = (Array.isArray(b.o) ? b.o : []).map(uzFix);
  const q = {
    t: String(b.t || ''),
    q: uzFix(b.q),
    o,
    e: uzFix(b.e),
    s: String(b.s ?? '')
      .replace(/\s+/g, '')
      .replace(/[.,]$/, ''),
    l: Number(b.l) || 2,
  };
  if (!isMission(q.t)) errs.push('mavzu (t) m01–m15 bo‘lishi kerak');
  if (q.q.length < 15) errs.push('savol juda qisqa (≥ 15 belgi)');
  if (q.q.length > 250) errs.push('savol ≤ 250 belgi (hozir ' + q.q.length + ')');
  if (o.length !== 4) errs.push('aniq 4 ta variant kerak');
  o.forEach((x, i) => {
    if (!x) errs.push(i + 1 + '-variant bo‘sh');
    else if (x.length > 90) errs.push(i + 1 + '-variant ≤ 90 belgi (hozir ' + x.length + ')');
    if (BAD_OPT.test(x)) errs.push(i + 1 + '-variant: «hammasi/hech biri/A va B» taqiqlangan');
  });
  if (new Set(o.map(x => x.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''))).size !== o.length)
    errs.push('variantlar bir-biridan farq qilishi kerak');
  if (o.length === 4 && o.every(Boolean)) {
    const L = o.map(x => x.length),
      mx = Math.max(...L),
      mn = Math.min(...L);
    if (L[0] === mx && mx > 2 * mn + 10 && mx - L.slice(1).sort((a, b) => b - a)[0] > 15)
      errs.push('to‘g‘ri javob boshqalaridan ancha uzun — variantlar ≈ teng uzunlikda bo‘lsin');
  }
  if (q.e.length < 10) errs.push('izoh (e) kerak: «JK N-m. K-q.: qoidaning mazmuni»');
  if (q.e.length > 190) errs.push('izoh ≤ 190 belgi (hozir ' + q.e.length + ')');
  if (q.s && !SRC_RE.test(q.s)) errs.push('manba formati: «58:2», «17» yoki «25:3;58:2»');
  if (![1, 2, 3].includes(q.l)) errs.push('qiyinlik 1/2/3');
  return { q, errs };
}

// =====================================================================
// Yordamchilar: talabalar, mavzu statistikasi
// =====================================================================
async function groupUsers(S, gr) {
  const { results } = await S.db
    .prepare(
      "SELECT tg, lang, gr, name, pk, opt FROM tgu WHERE r = 's' AND st = 'ok' AND blocked = 0 AND pk IS NOT NULL AND gr = ?",
    )
    .bind(gr)
    .all();
  return results;
}
const ltAdd = (lt, t, n, ok) => {
  if (!isMission(t) || !n) return;
  const x = lt[t] || [0, 0];
  lt[t] = [x[0] + n, x[1] + ok];
};
export async function ltBump(S, pk, t, n, ok) {
  if (String(pk || '').startsWith('ko_')) return; // v22: «Talaba ko'zi»
  const k = 'lt_' + pk,
    lt = (await S.get(k)) || {};
  ltAdd(lt, t, n, ok);
  await S.set(k, lt);
}

// Seminar yozuvidagi savol id lari: rec.ids → xona (room.stages) → matn bo'yicha tiklash (arxivda id yo'q)
const plainT = q => String(q?.t || '').replace(/\[\[(.+?)\]\]/g, '$1');
export function recIds(rec, room = null) {
  if (Array.isArray(rec.ids)) return rec.ids;
  if (room?.stages) return STAGES.flatMap(s => room.stages[s] || []);
  const by = new Map();
  for (const id in QA) {
    const q = QA[id];
    if (q.m === rec.mid || id.startsWith(rec.mid)) {
      const k = plainT(q).slice(0, 120);
      if (!by.has(k)) by.set(k, id);
    }
  }
  return (rec.qs || []).map(x => by.get(x.t) || null);
}

// =====================================================================
// 1) Uyga vazifa
// =====================================================================
export const hwKeyId = rec =>
  String(rec.id || rec.room + '_' + rec.ts)
    .replace(/[^A-Za-z0-9_-]/g, '')
    .slice(0, 40);
function zItem(q, r) {
  const p = shuf([0, 1, 2, 3], r);
  return { k: 'z', id: q.id, p, c: p.indexOf(0) };
}
// Talaba uchun 10 savol: xatolar (≤ 6, mos turdagi) + mavzu (QZ, rec.mid) → yetmasa ochiq mavzular
export function buildHw(wrongIds, mid, pool, seed, topics = []) {
  const r = rng(seed),
    items = [],
    seen = new Set();
  for (const id of shuf(
    wrongIds.filter(id => Q[id] && !Q[id].x && HW_TYP.has(Q[id].typ)),
    r,
  ).slice(0, HW_WRONG_MAX)) {
    items.push({ k: 'q', id });
    seen.add(id);
  }
  const add = list => {
    for (const q of shuf(list, r)) {
      if (items.length >= HW_N) break;
      if (!seen.has(q.id)) {
        seen.add(q.id);
        items.push(zItem(q, r));
      }
    }
  };
  add(pool.filter(q => q.t === mid));
  if (items.length < HW_N) add(pool.filter(q => topics.includes(q.t)));
  if (items.length < HW_N) add(pool);
  // tartib: xatolar va mavzu savollari aralash, lekin barqaror (seed)
  return shuf(items, r);
}

// results.mjs: seminar yakunlanib arxivlangach — onSeminarEnd(S, rec[, room]) (xato chiqarmaydi)
export async function onSeminarEnd(S, rec, room = null) {
  try {
    return await seminarHw(S, rec, room);
  } catch (e) {
    console.error('onSeminarEnd', e?.stack || e);
    return { err: String(e?.message || e) };
  }
}
async function seminarHw(S, rec, room, { force = false } = {}) {
  if (!rec || !rec.gr || !isMission(rec.mid) || !Array.isArray(rec.studs) || !rec.studs.length) return { skip: 'rec' };
  const id = hwKeyId(rec),
    gk = 'hwg_' + rec.gr + '_' + id;
  if (!force && (await S.get(gk))) return { ok: 1, dup: 1, id };
  const ids = recIds(rec, room),
    pool = await getQZ(S),
    topics = await topicsOf(S, rec.gr);
  const users = await groupUsers(S, rec.gr),
    byKey = new Map(users.map(u => [simKey(u.name), u]));
  const t = now(),
    due = t + HW_DAYS * DAY,
    studs = [],
    stmts = [],
    seenPk = new Set(),
    msgs = [];
  const people = rec.studs.filter(s => /[01]/.test(s.ok || ''));
  const ltKeys = [];
  const plan = [];
  for (const s of people) {
    const u = byKey.get(simKey(s.n)),
      pk = u?.pk || (await pkOfName(S, rec.gr, s.n));
    if (!pk || seenPk.has(pk)) continue;
    seenPk.add(pk);
    const ok = String(s.ok || ''),
      wrong = [];
    let n = 0,
      k = 0;
    for (let i = 0; i < ok.length; i++) {
      if (ok[i] === '0' && ids[i]) wrong.push(ids[i]);
      if (ok[i] === '0' || ok[i] === '1') {
        n++;
        if (ok[i] === '1') k++;
      }
    }
    plan.push({ s, u, pk, wrong, n, k });
    ltKeys.push('lt_' + pk);
  }
  await S.load(ltKeys);
  for (const x of plan) {
    const items = buildHw(x.wrong, rec.mid, pool, id + '|' + x.pk, topics);
    const lt = (await S.get('lt_' + x.pk)) || {};
    ltAdd(lt, rec.mid, x.n, x.k);
    stmts.push(
      kvPut(S, 'hw_' + x.pk, {
        id,
        gr: rec.gr,
        mid: rec.mid,
        d: rec.d || dayTK(t),
        due,
        ts: t,
        name: x.s.n,
        items,
        ans: [],
      }),
      kvPut(S, 'lt_' + x.pk, lt),
    );
    studs.push({ pk: x.pk, n: x.s.n, w: Math.min(x.wrong.length, HW_WRONG_MAX) });
    if (x.u) msgs.push({ u: x.u, w: items.filter(i => i.k === 'q').length });
  }
  stmts.push(
    kvPut(S, gk, {
      id,
      gr: rec.gr,
      mid: rec.mid,
      mnom: MNOM[rec.mid] || rec.mid,
      d: rec.d || dayTK(t),
      due,
      ts: t,
      studs,
    }),
  );
  for (let i = 0; i < stmts.length; i += 50) await S.db.batch(stmts.slice(i, i + 50));
  // bot xabari (Telegram talabalarga; kunlik limit — 'imp')
  let sent = 0;
  if ((S.env || {}).BOT_TOKEN) {
    const items = [];
    for (const m of msgs) {
      if (!optOn(m.u, 'rem')) continue;
      if (!(await capTake(S, m.u.tg, 'imp'))) continue;
      const L = m.u.lang;
      items.push(
        msgOf(m.u.tg, ltx(L, 'hwNew', { m: mnomOf(rec.mid, L), n: HW_N, w: m.w, d: ddmm(due) }), {
          inline_keyboard: [[{ text: ltx(L, 'hwBtn'), web_app: { url: appUrl(S.env || {}, '?hub=hw') } }]],
        }),
      );
      sent++;
    }
    if (items.length) enqueue(S, items);
  }
  return { ok: 1, id, n: studs.length, sent };
}

// Talabaga ko'rinish (to'g'ri javobsiz; javob berilganlari — natija va izoh bilan)
async function hwItemView(S, it, lang, a) {
  if (it.k === 'q') {
    const q0 = Q[it.id];
    if (!q0) return null;
    const pq = publicQuestion(q0, lang),
      o = {
        k: 'q',
        typ: q0.typ,
        q: plainT(pq),
        ...(pq.o ? { o: pq.o } : {}),
        ...(pq.u ? { u: pq.u } : {}),
        ...(pq.s ? { s: pq.s } : {}),
      };
    if (a) Object.assign(o, { a: a.a, ok: a.ok, c: q0.c, e: localize(q0, lang).iz || '' });
    return o;
  }
  const q = (await qzById(S)).get(it.id);
  if (!q) return null;
  const o = { k: 'z', typ: 'mc', q: q.q, o: it.p.map(i => q.o[i]), ...(q.s ? { s: fmtSrc(q.s, 'uz') } : {}) };
  if (a) Object.assign(o, { a: a.a, ok: a.ok, c: it.c, e: q.e || '' });
  return o;
}
const hwSum = (h, t) =>
  h
    ? {
        id: h.id,
        mid: h.mid,
        mnom: MNOM[h.mid] || h.mid,
        d: h.d,
        due: h.due,
        n: h.items.length,
        done: h.ans.filter(Boolean).length,
        good: h.ans.filter(a => a && a.ok).length,
        fin: h.fin ? 1 : 0,
        exp: !h.fin && t > h.due ? 1 : 0,
        pts: HW_PTS,
      }
    : null;

// =====================================================================
// 2) Nazorat: sanalar, sinov imtihoni, zaif mavzular
// =====================================================================
async function nzOf(S, gr, t = now()) {
  const c = (await S.get('nz_' + gr)) || { items: [] },
    today = dayNum(dayTK(t));
  const items = (c.items || [])
    .map(x => ({ name: x.name, date: x.date, days: dayNum(x.date) - today }))
    .filter(x => x.days >= 0)
    .sort((a, b) => a.days - b.days);
  return { items, win: items.some(x => x.days <= NZ_WIN) ? 1 : 0, next: items[0] || null };
}
// Zaif mavzular: lt_<pk> (seminar, vazifa, sinov) + bot quiz javoblari (qans/qpoll) — ochiq mavzular ichida, aniqlik bo'yicha
export async function weakTopics(S, pk, gr, limit = 3) {
  const topics = await topicsOf(S, gr),
    lt = { ...((await S.get('lt_' + pk)) || {}) };
  const u = await S.db.prepare('SELECT tg FROM tgu WHERE pk = ?').bind(pk).first();
  if (u?.tg) {
    const { results } = await S.db
      .prepare('SELECT p.qid, a.ok FROM qans a JOIN qpoll p ON p.id = a.poll WHERE a.tg = ? AND a.ts > ? LIMIT 3000')
      .bind(u.tg, now() - 90 * DAY)
      .all();
    const by = await qzById(S);
    for (const r of results) {
      const q = by.get(r.qid);
      if (q) ltAdd(lt, q.t, 1, r.ok ? 1 : 0);
    }
  }
  const rows = topics.map(t => {
    const x = lt[t] || [0, 0];
    return { t, name: MNOM[t] || t, n: x[0], acc: x[0] ? Math.round((x[1] * 100) / x[0]) : null };
  });
  // kam mashq qilingan (n < 5) mavzu ham «zaif» hisoblanadi — aniqlik noma'lum
  rows.sort((a, b) => (a.n < 5 ? -1 : a.acc) - (b.n < 5 ? -1 : b.acc) || a.n - b.n || a.t.localeCompare(b.t));
  return {
    all: rows,
    weak: rows
      .filter(r => r.n < 5 || r.acc < 70)
      .slice(0, limit)
      .map(r => ({ ...r, todo: r.n < 5 ? 10 : r.acc < 50 ? 15 : 10 })),
  };
}
function mockPick(pool, topics, weak, seed) {
  const r = rng(seed),
    fromT = pool.filter(q => !topics.length || topics.includes(q.t)),
    base = fromT.length >= MOCK_N ? fromT : pool;
  const w = shuf(
      base.filter(q => weak.includes(q.t)),
      r,
    ).slice(0, Math.floor(MOCK_N * 0.4)),
    ids = new Set(w.map(q => q.id));
  return shuf(
    w.concat(
      shuf(
        base.filter(q => !ids.has(q.id)),
        r,
      ).slice(0, MOCK_N - w.length),
    ),
    r,
  );
}

// =====================================================================
// PUBLIC (talaba; auth — whoAuth: stok yoki gr+name+pin)
// =====================================================================
export const PUBLIC_LEARN = {
  // Bosh sahifa kartochkasi uchun bitta so'rov: vazifa, nazorat, maqsad
  async 'learn.home'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const t = tNow(S, b),
      h = await S.get('hw_' + w.pk),
      nz = await nzOf(S, w.gr, t),
      g = await S.get('goal_' + w.pk);
    const mk = nz.win ? await S.get('mkd_' + dayTK(t) + '_' + w.pk) : null;
    return {
      ok: 1,
      hw: hwSum(h, t),
      nz: { ...nz, mock: mk ? (mk.done ? 2 : 1) : 0 },
      goal: g ? { n: g.n, done: await weekDone(S, w.pk, t) } : null,
    };
  },
  // ---- uyga vazifa ----
  async 'hw.get'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const h = await S.get('hw_' + w.pk);
    if (!h) return { ok: 1, hw: null };
    const lang = langOf(b.lang),
      t = tNow(S, b);
    const items = [];
    for (let i = 0; i < h.items.length; i++) items.push(await hwItemView(S, h.items[i], lang, h.ans[i]));
    return { ok: 1, hw: { ...hwSum(h, t), items } };
  },
  // javob: b.v (indeks / indekslar massivi / son) — 'a' amal nomi bilan band
  async 'hw.ans'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const k = 'hw_' + w.pk,
      h = await S.get(k);
    if (!h || h.id !== String(b.id || '')) return { err: 'none' };
    const i = Number(b.i),
      it = h.items[i],
      t = tNow(S, b);
    if (!it) return { err: 'bad' };
    if (h.ans[i]) return { ...hwSum(h, t), ok: 1, dup: 1 };
    if (!h.fin && t > h.due) return { err: 'expired' };
    let ok = 0,
      a;
    if (it.k === 'q') {
      const q = Q[it.id];
      a = normalizeAnswer(q, Array.isArray(b.v) ? b.v.join(',') : b.v);
      if (a === null) return { err: 'bad' };
      ok = isCorrect(q, a) ? 1 : 0;
    } else {
      a = Number(b.v);
      if (!(Number.isInteger(a) && a >= 0 && a < 4)) return { err: 'bad' };
      ok = a === it.c ? 1 : 0;
    }
    h.ans[i] = { a, ok };
    while (h.ans.length < h.items.length) h.ans.push(null);
    const view = await hwItemView(S, it, langOf(b.lang), h.ans[i]),
      out = { ok: 1, right: ok, c: view?.c, e: view?.e || '', s: view?.s || '' };
    const done = h.ans.filter(Boolean).length;
    if (done >= h.items.length && !h.fin) {
      h.fin = t;
      const okN = h.ans.filter(x => x && x.ok).length;
      await S.set('hwdone_' + h.gr + '_' + w.pk + '_' + h.id, {
        id: h.id,
        gr: h.gr,
        pk: w.pk,
        name: w.name || h.name,
        mid: h.mid,
        ok: okN,
        n: h.items.length,
        pts: HW_PTS,
        ts: t,
      });
      out.fin = { ok: okN, n: h.items.length, pts: HW_PTS };
    }
    await S.set(k, h);
    const topic = it.k === 'q' ? Q[it.id]?.m : (await qzById(S)).get(it.id)?.t;
    if (topic) await ltBump(S, w.pk, topic, 1, ok);
    await addAct(S, w.pk, 1, ok);
    return { ...hwSum(h, t), ...out };
  },
  // ---- nazorat ----
  async 'nz.my'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const t = tNow(S, b),
      nz = await nzOf(S, w.gr, t),
      wk = await weakTopics(S, w.pk, w.gr);
    const mk = await S.get('mkd_' + dayTK(t) + '_' + w.pk),
      last = await S.get('mkl_' + w.pk);
    return {
      ok: 1,
      ...nz,
      plan: wk.weak,
      topics: wk.all,
      mock: mk ? (mk.done ? 2 : 1) : 0,
      last: last || null,
      n: MOCK_N,
      min: MOCK_MIN,
    };
  },
  // Zaif mavzular bo'yicha mashq: 10 savol (javoblari bilan — mashq rejimi, act.add orqali hisoblanadi)
  async 'weak.get'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (arenaOfW(w)) return { err: 'fan', fan: arenaOfW(w).id }; // 11.10: JH banki — arena talabasiga berilmaydi
    const wk = await weakTopics(S, w.pk, w.gr),
      ts = wk.weak.map(x => x.t),
      pool = await getQZ(S),
      r = rng('wk' + w.pk + now());
    const list = (
      await seenOrder(
        S,
        w.pk,
        pool.filter(q => ts.includes(q.t)),
        r,
      )
    ).slice(0, 10);
    await seenAdd(
      S,
      w.pk,
      list.map(q => q.id),
    ); // v32
    return {
      ok: 1,
      topics: ts,
      qs: list.map(q => {
        const p = shuf([0, 1, 2, 3], r);
        return {
          id: q.id,
          t: q.t,
          q: q.q,
          o: p.map(i => q.o[i]),
          c: p.indexOf(0),
          e: q.e,
          ...(q.s ? { s: fmtSrc(q.s, 'uz') } : {}),
        };
      }),
    };
  },
  async 'weak.ans'(S, b) {
    // mashq javobi — mavzu statistikasi uchun (faollik act.add orqali alohida)
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const q = (await qzById(S)).get(String(b.id || ''));
    if (!q) return { err: 'none' };
    await ltBump(S, w.pk, q.t, 1, b.ok ? 1 : 0);
    return { ok: 1 };
  },
  async 'mock.start'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (arenaOfW(w)) return { err: 'fan', fan: arenaOfW(w).id }; // 11.10: JH banki — arena talabasiga berilmaydi
    const t = tNow(S, b),
      nz = await nzOf(S, w.gr, t);
    if (!nz.win) return { err: 'window' };
    const dk = 'mkd_' + dayTK(t) + '_' + w.pk,
      d = await S.get(dk);
    if (d) {
      const m = await S.get('mk_' + d.id);
      if (m) {
        if (m.done) return { ok: 1, done: 1, id: d.id, res: m.res };
        return { ok: 1, id: d.id, qs: await mockView(S, m), t0: m.t0, now: t, min: MOCK_MIN, resume: 1 };
      }
    }
    const id = 'K' + rnd(10),
      wk = await weakTopics(S, w.pk, w.gr),
      list = mockPick(
        await getQZ(S),
        await topicsOf(S, w.gr),
        wk.weak.map(x => x.t),
        id,
      ),
      r = rng(id + 'o');
    const m = {
      pk: w.pk,
      gr: w.gr,
      ids: list.map(q => q.id),
      p: list.map(() => shuf([0, 1, 2, 3], r)),
      t0: t,
      nz: nz.next?.name || '',
    };
    await S.set('mk_' + id, m);
    await S.set(dk, { id });
    return { ok: 1, id, qs: await mockView(S, m), t0: t, now: t, min: MOCK_MIN };
  },
  async 'mock.finish'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const k = 'mk_' + String(b.id || '').replace(/[^A-Za-z0-9]/g, ''),
      m = await S.get(k);
    if (!m || m.pk !== w.pk) return { err: 'none' };
    if (m.done) return { ok: 1, dup: 1, ...m.res };
    const t = tNow(S, b),
      late = t - m.t0 > (MOCK_MIN + 3) * 60e3,
      ans = Array.isArray(b.ans) ? b.ans : [];
    const xs = new Set((Array.isArray(b.x) ? b.x : []).filter(Number.isInteger)),
      by = await qzById(S),
      per = {};
    let ok = 0;
    const rev = m.ids.map((id, i) => {
      const q = by.get(id),
        c = m.p[i].indexOf(0),
        good = !late && !xs.has(i) && ans[i] === c;
      if (good) ok++;
      if (q) {
        const x = (per[q.t] = per[q.t] || { n: 0, ok: 0 });
        x.n++;
        if (good) x.ok++;
      }
      return {
        q: q?.q || '',
        o: q ? m.p[i].map(j => q.o[j]) : [],
        a: ans[i] ?? null,
        c,
        e: q?.e || '',
        ...(q?.s ? { s: fmtSrc(q.s, 'uz') } : {}),
        ...(xs.has(i) ? { x: 1 } : {}),
      };
    });
    const pct = Math.round((ok * 100) / m.ids.length),
      grade = pct >= 86 ? 5 : pct >= 71 ? 4 : pct >= 56 ? 3 : 2;
    const weak = Object.entries(per)
      .filter(([, x]) => x.ok / x.n < 0.6)
      .sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n)
      .map(([t, x]) => ({ t, name: MNOM[t] || t, n: x.n, ok: x.ok }));
    const res = {
      score: ok,
      n: m.ids.length,
      pct,
      grade,
      per,
      weak,
      rev,
      late: late ? 1 : 0,
      ms: t - m.t0,
      ex: Math.min(3, Number(b.xn) || 0),
    };
    m.done = 1;
    m.res = res;
    await S.set(k, m);
    await S.set('mkd_' + dayTK(m.t0) + '_' + w.pk, { id: k.slice(3), done: 1 });
    await S.set('mkl_' + w.pk, { pct, grade, ts: t });
    const lt = (await S.get('lt_' + w.pk)) || {};
    for (const [tp, x] of Object.entries(per)) ltAdd(lt, tp, x.n, x.ok);
    await S.set('lt_' + w.pk, lt);
    await addAct(S, w.pk, m.ids.length, ok);
    return { ok: 1, ...res };
  },
  // ---- haftalik maqsad ----
  async 'goal.get'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const g = await S.get('goal_' + w.pk);
    return {
      ok: 1,
      goal: g ? { n: g.n, done: await weekDone(S, w.pk, tNow(S, b)) } : null,
      week: weekStart(tNow(S, b)),
    };
  },
  async 'goal.set'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const n = Math.round(Number(b.n) || 0);
    if (n === 0) {
      await S.del('goal_' + w.pk);
      return { ok: 1, goal: null };
    }
    if (!(n >= 10 && n <= 1000)) return { err: 'range' };
    await S.set('goal_' + w.pk, { n, ts: now() });
    return { ok: 1, goal: { n, done: await weekDone(S, w.pk, tNow(S, b)) } };
  },
};
async function mockView(S, m) {
  const by = await qzById(S);
  return m.ids.map((id, i) => {
    const q = by.get(id) || { q: '—', o: ['—', '—', '—', '—'], t: '' };
    return { t: q.t, q: q.q, o: m.p[i].map(j => q.o[j]), ...(q.s ? { s: fmtSrc(q.s, 'uz') } : {}) };
  });
}
async function weekDone(S, pk, t = now()) {
  const r = await S.db
    .prepare('SELECT COALESCE(SUM(n), 0) n FROM act WHERE pk = ? AND day >= ?')
    .bind(pk, weekStart(t))
    .first();
  return r?.n || 0;
}

// =====================================================================
// ADMIN (shtab)
// =====================================================================
const grOk = g => isGroup(String(g || ''));
export const ADMIN_LEARN = {
  // Guruh bo'yicha vazifalar: kim bajardi / kim yo'q
  async 'hw.list'(S, b) {
    const gr = String(b.gr || '');
    if (!grOk(gr)) return { err: 'gr' };
    const hws = (await kvRange(S, 'hwg_' + gr + '_'))
      .map(r => parse(r.v))
      .filter(Boolean)
      .sort((a, b) => b.ts - a.ts)
      .slice(0, Math.min(20, Number(b.limit) || 8));
    const done = new Map();
    for (const r of await kvRange(S, 'hwdone_' + gr + '_')) {
      const v = parse(r.v);
      if (v) done.set(v.id + '|' + v.pk, v);
    }
    const curKeys = [...new Set(hws.flatMap(h => h.studs.map(s => 'hw_' + s.pk)))];
    await S.load(curKeys);
    const { results: tgs } = await S.db
        .prepare("SELECT pk FROM tgu WHERE r = 's' AND gr = ? AND pk IS NOT NULL")
        .bind(gr)
        .all(),
      hasTg = new Set(tgs.map(x => x.pk));
    const t = now(),
      list = [];
    for (const h of hws) {
      const rows = [];
      for (const s of h.studs) {
        const d = done.get(h.id + '|' + s.pk),
          cur = await S.get('hw_' + s.pk);
        const k = d ? d.n : cur && cur.id === h.id ? cur.ans.filter(Boolean).length : 0;
        rows.push({
          name: s.n,
          pk: s.pk,
          done: d ? 1 : 0,
          ok: d ? d.ok : null,
          k,
          n: d ? d.n : cur && cur.id === h.id ? cur.items.length : HW_N,
          ts: d?.ts || 0,
          tg: hasTg.has(s.pk) ? 1 : 0,
          w: s.w || 0,
        });
      }
      rows.sort((a, b) => b.done - a.done || b.k - a.k || a.name.localeCompare(b.name));
      list.push({
        id: h.id,
        mid: h.mid,
        mnom: h.mnom,
        d: h.d,
        due: h.due,
        open: t <= h.due ? 1 : 0,
        n: rows.length,
        nd: rows.filter(r => r.done).length,
        rows,
      });
    }
    return { ok: 1, gr, list };
  },
  // Arxivdagi seminar uchun vazifani (qayta) berish: {id: arxiv id, force}
  async 'hw.make'(S, b) {
    if (b.rec && typeof b.rec === 'object' && /^http:\/\/127\.0\.0\.1[:/]/.test(S.env?.TG_API || ''))
      return seminarHw(S, b.rec, null, { force: !!b.force }); // faqat lokal test
    const row = await S.db
      .prepare('SELECT json FROM arch WHERE id = ?')
      .bind(String(b.id || ''))
      .first();
    if (!row) return { err: 'norec' };
    try {
      return await seminarHw(S, JSON.parse(row.json), null, { force: !!b.force });
    } catch (e) {
      return { err: String(e?.message || e) };
    }
  },
  // ---- nazorat sanalari ----
  async 'nz.get'(S, b) {
    if (b.gr) {
      if (!grOk(b.gr)) return { err: 'gr' };
      return { ok: 1, gr: b.gr, items: ((await S.get('nz_' + b.gr)) || { items: [] }).items };
    }
    const all = {};
    for (const g of GROUPS) all[g] = ((await S.get('nz_' + g)) || { items: [] }).items;
    return { ok: 1, all };
  },
  async 'nz.set'(S, b) {
    const gr = String(b.gr || '');
    if (!grOk(gr)) return { err: 'gr' };
    const items = (Array.isArray(b.items) ? b.items : [])
      .slice(0, 12)
      .map(x => ({ name: str(x?.name, 60).trim(), date: String(x?.date || '').slice(0, 10) }));
    for (const x of items)
      if (!x.name || !/^\d{4}-\d{2}-\d{2}$/.test(x.date) || isNaN(Date.parse(x.date + 'T00:00:00Z')))
        return { err: 'item', x };
    items.sort((a, b) => a.date.localeCompare(b.date));
    await S.set('nz_' + gr, { items, ts: now() });
    return { ok: 1, gr, items };
  },
  // ---- savol muharriri ----
  async 'qz.list'(S, b) {
    const list = await getQZ(S),
      ed = new Map();
    for (const r of await kvRange(S, 'qe_')) {
      if (r.k === 'qe_ver') continue;
      const v = parse(r.v);
      if (v?.id) ed.set(v.id, v);
    }
    const q = String(b.q || '')
        .toLowerCase()
        .trim(),
      t = String(b.t || ''),
      only = String(b.only || '');
    let L = list.map(x => ({ ...x, st: ed.get(x.id)?.new ? 'new' : ed.has(x.id) ? 'edit' : '' }));
    if (b.del) L = L.concat([...ed.values()].filter(e => e.del).map(e => ({ ...e, st: 'del' })));
    if (t) L = L.filter(x => x.t === t);
    if (only) L = L.filter(x => x.st === only);
    if (q) L = L.filter(x => (x.id + ' ' + x.q + ' ' + x.o.join(' ') + ' ' + x.e).toLowerCase().includes(q));
    const per = Math.min(100, Number(b.per) || 30),
      page = Math.max(0, Number(b.page) || 0);
    const byT = {};
    for (const x of list) byT[x.t] = (byT[x.t] || 0) + 1;
    return {
      ok: 1,
      total: L.length,
      page,
      per,
      items: L.slice(page * per, page * per + per),
      byT,
      nEd: [...ed.values()].filter(e => !e.new && !e.del).length,
      nNew: [...ed.values()].filter(e => e.new && !e.del).length,
    };
  },
  async 'qz.check'(S, b) {
    const { q, errs } = qzValidate(b);
    return { ok: errs.length ? 0 : 1, q, errs };
  },
  async 'qz.save'(S, b) {
    const { q, errs } = qzValidate(b);
    if (errs.length) return { err: 'valid', errs };
    const id = String(b.id || ''),
      by = await qzById(S),
      base = QZ.find(x => x.id === id),
      old = id ? await S.get('qe_' + id) : null;
    if (id && !base && !old) return { err: 'none' };
    // takror: boshqa savol bilan bir xil matn
    const dupe = [...by.values()].find(x => x.id !== id && x.q.toLowerCase() === q.q.toLowerCase());
    if (dupe) return { err: 'valid', errs: ['bunday savol bor: ' + dupe.id] };
    const nid = id || 'qe' + rnd(7).toLowerCase(),
      rec = { id: nid, ...q, ...(base?.a ? { a: base.a } : {}), ts: now(), ...(base ? {} : { new: 1 }) };
    if (!q.s) delete rec.s;
    await S.set('qe_' + nid, rec);
    await S.set('qe_ver', (Number(await S.get('qe_ver', 0)) || 0) + 1);
    return { ok: 1, id: nid, q: rec };
  },
  async 'qz.del'(S, b) {
    // asl QZ savoli — yashiriladi (qe_<id>.del); yangi qo'shilgan — butunlay o'chiriladi
    const id = String(b.id || ''),
      base = QZ.find(x => x.id === id),
      old = await S.get('qe_' + id);
    if (!base && !old) return { err: 'none' };
    if (base) await S.set('qe_' + id, { ...(old || base), id, del: 1, ts: now() });
    else await S.del('qe_' + id);
    await S.set('qe_ver', (Number(await S.get('qe_ver', 0)) || 0) + 1);
    return { ok: 1 };
  },
  async 'qz.reset'(S, b) {
    // asl QZ ko'rinishiga qaytarish (tahrir yoki yashirishni bekor qilish)
    const id = String(b.id || '');
    if (!QZ.some(x => x.id === id)) return { err: 'none' };
    await S.del('qe_' + id);
    await S.set('qe_ver', (Number(await S.get('qe_ver', 0)) || 0) + 1);
    return { ok: 1 };
  },
  // Qo'lda ishga tushirish (sinov): {h, dow}
  async 'learn.run'(S, b) {
    return {
      ok: 1,
      ...(await learnHourly(S, {
        h: b.h == null ? undefined : Number(b.h),
        dow: b.dow == null ? undefined : Number(b.dow),
        t: b.tt ? tNow(S, b) : undefined,
      })),
    };
  },
};

// =====================================================================
// Har soat (index.mjs cron): 09:00 — nazorat eslatmalari (7/3/1 kun), 18:00 — vazifa muddati ertaga, payshanba 19:00 — maqsad eslatmasi,
// har soat — maqsadi bajarilganlarni tabriklash. Toshkent vaqti.
// =====================================================================
export async function learnHourly(S, force = null) {
  const env = S.env || {};
  if (!env.BOT_TOKEN || !env.OUTBOX) return { skip: 'bot' };
  const t = force?.t ?? now(),
    h = force?.h ?? tkHour(t),
    dow = force?.dow ?? tkDow(t),
    day = dayTK(t),
    out = {};
  if (!force && quiet(t)) return { skip: 'quiet' };
  const items = [];
  // 09:00 — nazorat: 7, 3, 1 kun qolganda
  if (h === 9) {
    let n = 0;
    for (const g of GROUPS) {
      const nz = await nzOf(S, g, t);
      for (const x of nz.items) {
        if (![7, 3, 1].includes(x.days)) continue;
        if (!(await markOnce(S, 'lr_nz_' + g + '_' + x.date + '_' + x.days))) continue;
        for (const u of await groupUsers(S, g)) {
          if (!optOn(u, 'rem') || !(await capTake(S, u.tg, 'imp'))) continue;
          const L = u.lang,
            date = x.date.slice(8, 10) + '.' + x.date.slice(5, 7);
          items.push(
            msgOf(u.tg, ltx(L, x.days === 1 ? 'nz1' : 'nz', { x: x.name, d: x.days, date }), {
              inline_keyboard: [[{ text: ltx(L, 'nzBtn'), web_app: { url: appUrl(env, '?hub=nz') } }]],
            }),
          );
          n++;
        }
      }
    }
    out.nz = n;
  }
  // 18:00 — vazifa muddati ertaga tugaydi (bajarilmagan bo'lsa)
  if (h === 18) {
    let n = 0;
    const { results } = await S.db.prepare("SELECT k, v FROM kv WHERE k >= 'hw_' AND k < 'hw`'").all();
    for (const r of results) {
      const x = parse(r.v);
      if (!x || x.fin || !x.due || x.due < t || x.due - t > DAY) continue;
      const pk = r.k.slice(3),
        u = await S.db
          .prepare("SELECT tg, lang, name, opt FROM tgu WHERE pk = ? AND st = 'ok' AND blocked = 0")
          .bind(pk)
          .first();
      if (
        !u ||
        !optOn(u, 'rem') ||
        (await S.get('lr_hwd_' + x.id + '_' + pk)) != null ||
        !(await capTake(S, u.tg, 'core')) ||
        !(await markOnce(S, 'lr_hwd_' + x.id + '_' + pk))
      )
        continue; // v32: avval limit, keyin belgi
      items.push(
        msgOf(u.tg, ltx(u.lang, 'hwDue', { n: first(u.name), k: x.ans.filter(Boolean).length, t: x.items.length }), {
          inline_keyboard: [[{ text: ltx(u.lang, 'hwBtn'), web_app: { url: appUrl(env, '?hub=hw') } }]],
        }),
      );
      n++;
    }
    out.hwd = n;
  }
  // haftalik maqsad: tabrik (har soat), payshanba 19:00 — <50% bo'lsa eslatma
  const goals = await kvRange(S, 'goal_');
  if (goals.length) {
    const wk = weekStart(t),
      { results } = await S.db.prepare('SELECT pk, SUM(n) n FROM act WHERE day >= ? GROUP BY pk').bind(wk).all(),
      sum = new Map(results.map(r => [r.pk, r.n]));
    let ok = 0,
      low = 0;
    for (const r of goals) {
      const g = parse(r.v),
        pk = r.k.slice(5);
      if (!g?.n) continue;
      const d = sum.get(pk) || 0,
        reached = d >= g.n,
        nudge = !reached && dow === 4 && h === 19 && d < g.n / 2;
      if (!reached && !nudge) continue;
      const u = await S.db
        .prepare("SELECT tg, lang, name, opt FROM tgu WHERE pk = ? AND st = 'ok' AND blocked = 0")
        .bind(pk)
        .first();
      if (!u) continue;
      if (reached) {
        if (
          (await S.get('lr_glc_' + wk + '_' + pk)) != null ||
          !(await capTake(S, u.tg, 'imp')) ||
          !(await markOnce(S, 'lr_glc_' + wk + '_' + pk))
        )
          continue;
        items.push(msgOf(u.tg, ltx(u.lang, 'goalOk', { n: first(u.name), d, g: g.n })));
        ok++;
      } else {
        if (
          !optOn(u, 'rem') ||
          (await S.get('lr_gln_' + wk + '_' + pk)) != null ||
          !(await capTake(S, u.tg, 'norm')) ||
          !(await markOnce(S, 'lr_gln_' + wk + '_' + pk))
        )
          continue;
        items.push(
          msgOf(u.tg, ltx(u.lang, 'goalLow', { n: first(u.name), d, g: g.n, r: g.n - d }), {
            inline_keyboard: [[{ text: ltx(u.lang, 'goalBtn'), web_app: { url: appUrl(env, '?hub=goal') } }]],
          }),
        );
        low++;
      }
    }
    out.goalOk = ok;
    out.goalLow = low;
  }
  if (items.length) enqueue(S, items);
  out.day = day;
  return out;
}
