// Mini App v6 (docs/MINI6-REJA.md, 16.11 — egasi tasdiqladi): yangi backend amallari.
// Tarif (free | pro | vip), mavzu testi (tarif chegarasi, bepul kuniga 3), jokerlar, do'stlar, asinxron duel, faollik taqvimi,
// reyting qo'shnilari, doimiy guruh kartasi, «O'zingiz uchun dars», Sud zaliga yozilish.
// Auth — whoAuth (stok yoki gr+name+pin), anonim — { err: 'auth' }. Cheklov xatolari: { err: X, e: X } (e — MINI6-REJA shartnomasi).
// D1 o'qishini tejash: holat kv kalitlarida (faqat kalit bo'yicha, LIKE yo'q), og'ir ro'yxatlar (haftalik reyting) — isolate xotirasida 10 daqiqa.
// kv kalitlari:
//   m6tq_<kun>_<tg|pk>  bugun YAKUNLANGAN bepul mavzu testlari soni (3; atomar UPSERT … RETURNING) — 16.11: yakunda sanaladi, chiqib ketish limitni yemaydi
//   m6ts_<kun>_<tg|pk>  bugun boshlangan bepul testlar (≤ TQ.day + TQ.extra — yakunlamay qayta boshlash bilan cheksiz savol olinmasin)
//   m6bn_<kun>_<tg|pk>  bugun berilgan yakun bonuslari soni (≤ TQ.bday)
//   m6s_<pk>            oxirgi berilgan mavzu testi {fan, topic, tps, ids, cs, fr, cid, ts} — m6.tq.done bir marta tekshiradi va o'chiradi (cs — javob kaliti, natija serverda baholanadi)
//   m6d_<pk>            asinxron duel sessiyasi {id, fan, cs, opp, xp, ts}
//   m6dp_<fan>          duel natijalari havzasi [{pk, name, ini, xp, ok, ts}] (≤ 60; pk mijozga chiqmaydi)
//   m6dw_<kun>_<tg|pk>  bugun coin berilgan duel g'alabalari soni
//   m6fr_<pk>           do'stlar ro'yxati keshi {ts, list} (1 soat)
//   m6ml_<pk>           «O'zingiz uchun dars» [≤ 5]
//   m6sv_<pk>           «O'zingizni sinab ko'ring» oxirgi to'plami {ids, sample, ts} — m6.sinov.done bir marta
//   m6svb_<pk>          shu testning eng yaxshi natijasi {pct, n, right, ts}
//   m6sud_<cid>         Sud zaliga yozilganlar {pk: initsiallar} (atomar json_set/json_remove)
//   m6sdr_<cid>         Sud zali eslatmasi {pk: tg} — boshlanishidan 1 soat oldin m6Hourly yuboradi (m6sdrs_<cid> — bir marta)
//   m6sudl_<cid>        tugagan musobaqa TOP-3 keshi
import { now, dayTK, rnd, rateOk, sha, str, miniUrl, kvUpdate } from './util.mjs';
import { whoAuth, premiumOf, paymeSiteOrder, PLAN_DEF, planOf } from './premium.mjs';
import { Q, bankFor, isMission, langOf, TOPICS } from './game.mjs';
import { ARENA, arenaOfW } from './arena.mjs';
import { rng, shuf } from './gameq.mjs';
import { sertQs } from './modes.mjs';
import { addAct, scoreOf, topWeek, weekStart, msgOf, STREAK_N, HOUR, DAY } from './engage.mjs';
import { capTakeTg } from './xabarcap.mjs';
import { enqueue } from './outbox.mjs';
import { ltBump } from './learn.mjs';
import { xkRecord, coinSpend, earnCoins, pairStreak, Q6, XK6, looks, examSeason } from './v33.mjs';
import { contestId, contestWin, ctFanSuf, duelQs, DUEL_PER } from './center.mjs';
import { tgOf, wkOf } from './hamyon.mjs';
import { groupCfg } from './group.mjs';
import { grMems } from './mem.mjs';
import { SQ } from './sinov_data.mjs';

// ---------- sozlamalar ----------
export const MORE = { ai: 60, tq: 120, fu: 120 }; // 28.11: limitdan keyin yana bir marta — coin narxi
export const TQ = { free: 10, pro: 20, min: 5, day: 3, extra: 3, bonus: 5, bday: 5 }; // mavzu testi: tarif chegarasi, eng kam savol, bepul kunlik soni, yakunlanmagan qo'shimcha boshlash, yakun bonusi (coin, ≥ 5 savol) va kunlik bonus soni
export const JK = { 50: 20, mod: 30 }; // jokerlar narxi (coin)
export const DUEL6 = { win: 10, day: 5, ttl: 3600e3, pool: 60 }; // g'alaba coinsi, kuniga coinli g'alaba, sessiya muddati, havza hajmi
const ML_MAX = 5,
  FR_TTL = 3600e3,
  TOP_TTL = 10 * 60e3,
  FR_DAYS = 60;
export const PERM_GRS = new Set(['103', '104', '105']); // doimiy guruhlar (STANDART-V4: guruh kartasi faqat shularga)
export const TYPES = new Set(
  Object.values(Q)
    .map(q => q.typ)
    .concat('mc'),
);
const isKo = pk => String(pk || '').startsWith('ko_');
const fail = e => ({ err: e, e });
const tNow = (S, b) => (b?.tt && /^http:\/\/127\.0\.0\.1[:/]/.test(S.env?.TG_API || '') ? Number(b.tt) : now()); // faqat lokal test (v33.mjs dagi kabi)

// Ism: to'liq «Ism Familiya» va initsiallar (Q8, 12.12)
export function shortName(name) {
  const p = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!p.length) return { name: 'Talaba', ini: 'T' };
  // Q7/Q8 (12.12 Sultan): hamma joyda to'liq ism-familiya. «Familiya Ism [Otasining ismi]» → «Ism Familiya»;
  // «Ism Familiya» (Telegram tartibi) o'zgarishsiz; otasining ismi tashlanadi.
  const fam = /(ov|ev|yev|ova|eva|yeva|iy|ий|ая|ин|ина|ов|ев|ова|ева)$/i;
  let ism = p[0],
    familiya = p[1] || '';
  if (p.length > 1 && fam.test(p[0]) && !fam.test(p[1])) [ism, familiya] = [p[1], p[0]];
  const toliq = (familiya ? ism + ' ' + familiya : ism).slice(0, 40);
  return { name: toliq, ini: (ism[0] + (familiya[0] || '')).toUpperCase() };
}
const iniOf = name => shortName(name).ini;
// Fan: so'ralgani (jh yoki arena fani) yoki talabaning joriy fani
const curFan = w => arenaOfW(w)?.id || 'jh';
const fanKey = (f, w) => {
  f = String(f || '');
  return f === 'jh' || ARENA[f] ? f : curFan(w);
};

// ---------- tarif ----------
export async function vipUntil(S, tg) {
  if (!tg) return 0;
  await S.load(['ust_' + tg, 'vip_' + tg]);
  return Math.max(Number((await S.get('ust_' + tg))?.vip_until) || 0, Number((await S.get('vip_' + tg))?.until) || 0);
}
// VIP — ustun (Premium ham ochiq: premiumOf → extPrem); Premium — premiumOf ning hamma yo'li (obuna, guruh, sinov, A+)
export async function tierOf(S, w) {
  const tg = w.tg || (isKo(w.pk) ? null : await tgOf(S, w.pk)),
    vu = await vipUntil(S, tg);
  if (vu > now()) return { tier: 'vip', until: vu, tg };
  const p = await premiumOf(S, w.gr, w.pk);
  return p.on ? { tier: 'pro', until: p.until || 0, tg } : { tier: 'free', until: 0, tg };
}
export const capOf = (tier, total) => (tier === 'vip' ? total : tier === 'pro' ? TQ.pro : TQ.free);

// 28.11 (egasi 24-poll): «boshqalar qaysi variantni tanladi» — faqat mc/tf (variant tartibi hammada bir xil);
// foiz 20 ta javob yig'ilgandan keyin ko'rsatiladi. kv: qs_<fan>_<savol> = [variant sanog'i]
export const PEER_MIN = 20;
const peerable = q => q.typ === 'mc' || q.typ === 'tf';
async function withPeers(S, fan, qs) {
  return Promise.all(
    qs.map(async q => {
      const d = peerable(q) && (await S.get('qs_' + fan + '_' + q.id)),
        n = d ? d.reduce((a, v) => a + v, 0) : 0;
      return n >= PEER_MIN ? { ...q, pc: q.o.map((_, i) => Math.round(((d[i] || 0) * 100) / n)) } : q;
    }),
  );
}
async function countPeers(S, fan, res) {
  for (const x of res) {
    const a = x?.a;
    if (!Number.isInteger(a) || a < 0 || a > 5) continue;
    await kvUpdate(S, 'qs_' + fan + '_' + String(x.id), [], d => {
      const r = [...d];
      while (r.length <= a) r.push(0);
      r[a]++;
      return r;
    });
  }
}

// ---------- mavzu testi ----------
// Bank ko'rinishi `bank` amalidagidek (withSrc(localize(q)) — javob c va izoh iz bilan). JH — 7 turli bank (Q); arena fani — A.Q:
// «tn» (to'g'ri/noto'g'ri, 2 variant) → tf, qolgani (mc, kz — 4 variantli kazus) → mc
export function topicPool(fan, topic, L = 'uz') {
  topic = String(topic || '');
  if (fan === 'jh')
    return isMission(topic) ? Object.values(bankFor([topic], L, null).bank.Q).filter(q => q.m === topic) : [];
  const A = ARENA[fan];
  if (!A) return [];
  return A.Q.filter(q => q.t === topic && Array.isArray(q.o) && q.o.length >= 2).map(q => ({
    id: q.id,
    typ: q.k === 'tn' ? 'tf' : 'mc',
    t: q.q,
    o: q.o,
    c: q.c || 0,
    iz: q.e || '',
    m: topic,
    ...(q.s ? { s: '📚 Manba: ' + q.s } : {}),
  }));
}
// Fan mavzulari xaritasi: [{id, name, cnt, ty}] — cnt: ishlatsa bo'ladigan savollar, ty: bor turlar. Bank kodda — D1 o'qilmaydi, isolate keshi
const TLC = new Map();
export function topicList(fan, L = 'uz') {
  const k = fan + '|' + L;
  if (TLC.has(k)) return TLC.get(k);
  const A = ARENA[fan],
    ids = fan === 'jh' ? Object.keys(TOPICS) : A ? A.TOPICS : [];
  const out = ids
    .map(id => {
      const p = topicPool(fan, id, L);
      return {
        id,
        name: fan === 'jh' ? TOPICS[id][L] || TOPICS[id].uz : A.T[id],
        cnt: p.length,
        ty: [...new Set(p.map(q => q.typ))],
      };
    })
    .filter(t => t.cnt);
  TLC.set(k, out);
  return out;
}
const tpsOf = b =>
  Array.isArray(b.topics) ? [...new Set(b.topics.map(String))].slice(0, 15) : [String(b.topic || '')];
const tpKey = a => a.slice().sort().join(',');
const topicOfQ = (fan, id) => (fan === 'jh' ? Q[id]?.m : ARENA[fan]?.BY.get(id)?.t);
// Bepul kunlik hisob: 3 tagacha oshiradi va yangi sonni qaytaradi; chegara to'lgan bo'lsa — 0 (bitta atomar so'rov)
export async function tqTake(S, day, id, pre = 'm6tq_', max = TQ.day) {
  const r = await S.db
    .prepare(
      "INSERT INTO kv (k, v) VALUES (?1, '1') ON CONFLICT(k) DO UPDATE SET v = CAST(v AS INTEGER) + 1 WHERE CAST(v AS INTEGER) < ?2 RETURNING v",
    )
    .bind(pre + day + '_' + id, max)
    .first();
  S.cache.delete(pre + day + '_' + id);
  return r ? Number(r.v) : 0;
}
// Javob kaliti: c — variant indeksi (mc/tf/err/sort/num) yoki indekslar massivi (multi); a — talaba javobi (Mini App Z.al[i]). Mijozning «ok» iga ishonilmaydi
export const ansOk = (c, a) =>
  Array.isArray(c)
    ? Array.isArray(a) && a.length === c.length && c.every(x => a.includes(x))
    : a != null && a !== '' && !Array.isArray(a) && Number(String(a).replace(',', '.')) === Number(c);
const tqLeft = async (S, day, id) => Math.max(0, TQ.day - (Number(await S.get('m6tq_' + day + '_' + id)) || 0));
// Bir martalik o'chirish: ikki parallel yakundan faqat bittasi o'tadi
async function takeOnce(S, k) {
  const r = await S.db.prepare('DELETE FROM kv WHERE k = ?').bind(k).run();
  S.cache.delete(k);
  return r.meta.changes > 0;
}

// ---------- «O'zingizni sinab ko'ring» (JH 500 test: 16.11 — 300, 17.11 — +200) ----------
// Premium 20/30/50, VIP yana 'all' (hammasi, 500); bepul — doim bir xil 5 ta namuna (har xil bo'limdan bittadan oson), xp/coin yo'q
export const SV = { n: [20, 30, 50], sample: 5 };
const LVO = { o: 0, or: 1, q: 2 },
  SVBY = new Map(SQ.map(q => [q.id, q]));
export const SV_SAMPLE = [1, 3, 5, 7, 9].map(b => SQ.find(q => q.lv === 'o' && q.bo === b)); // bo'limlar 1–10 — namuna bo'ylab yoyilgan
// Toifalar (daraja × bo'lim, 30 ta) navbat bilan: darajalar almashib keladi (o, or, q, o, …), har daraja ichida bo'limlar tasodifiy — n kam bo'lsa ham ulush teng.
// Natija tartibi: Oson → O'rta → Qiyin (daraja ichida tasodifiy)
export function sinovPick(n, r) {
  const C = new Map();
  for (const q of SQ) {
    const k = q.lv + q.bo;
    (C.get(k) || C.set(k, []).get(k)).push(q);
  }
  const by = ['o', 'or', 'q'].map(lv =>
    shuf(
      [...C.entries()].filter(([k]) => C.get(k)[0].lv === lv).map(([, a]) => shuf(a, r)),
      r,
    ),
  );
  const B = [];
  for (let i = 0; i < Math.max(...by.map(x => x.length)); i++) for (const x of by) if (x[i]) B.push(x[i]);
  const out = [];
  for (let i = 0; out.length < n && B.some(b => i < b.length); i++)
    for (const b of B) if (i < b.length && out.length < n) out.push(b[i]);
  return out.sort((a, b) => LVO[a.lv] - LVO[b.lv]); // barqaror saralash — daraja ichidagi tasodifiy tartib qoladi
}
// Variantlar aralashtiriladi, to'g'ri javob indeksi telefonga boradi (m6.tq dagi qaror bilan bir xil)
const svQ = (q, r) => {
  const ord = shuf([0, 1, 2, 3], r);
  return { id: q.id, typ: 'mc', t: q.q, o: ord.map(i => q.o[i]), c: ord.indexOf(q.c), lv: q.lv, bo: q.bo };
};
const pctOf = g => (g[0] ? Math.round((g[1] * 100) / g[0]) : null);

// ---------- reyting (haftalik, `top` bilan bir xil) — isolate keshi ----------
const TOPC = new Map();
export async function weekList(S, gr, fan) {
  const ck = (gr || '') + '|' + (fan || ''),
    wk = weekStart(),
    c = TOPC.get(ck);
  if (c && c.wk === wk && now() - c.ts < TOP_TTL) return c.list;
  let list;
  try {
    list = await topWeek(S, gr || null, gr ? 400 : 2000, false, gr ? '' : fan, !gr && !fan);
  } catch (e) {
    if (c?.wk === wk) return c.list;
    throw e;
  }
  if (TOPC.size > 50) TOPC.clear();
  TOPC.set(ck, { wk, ts: now(), list });
  return list;
}
// Akkauntning hamma fan profillari (engage.PKS bilan bir xil)
const pksOfAcct = async (S, pk) =>
  (
    await S.db
      .prepare('SELECT ?1 AS pk UNION SELECT m2.pk FROM mem m1 JOIN mem m2 ON m2.tg = m1.tg WHERE m1.pk = ?1')
      .bind(pk)
      .all()
  ).results.map(r => r.pk);

// ---------- Sud zali (yakshanba 20:00 musobaqasi — v33.home dagi hisob) ----------
function sudCid(t) {
  let cid = contestId(t + ((7 - new Date(t + 5 * HOUR).getUTCDay()) % 7) * DAY);
  if (t > contestWin(cid).grace) cid = contestId(t + 7 * DAY);
  return cid;
}
async function sudView(S, w, t) {
  const cid = sudCid(t);
  await S.load(['m6sud_' + cid, 'm6sdr_' + cid]);
  const o = (await S.get('m6sud_' + cid)) || {},
    keys = Object.keys(o),
    rem = (await S.get('m6sdr_' + cid)) || {};
  const lcid = contestId(Date.parse(cid.slice(1, 11) + 'T12:00:00Z') - 7 * DAY) + ctFanSuf(w),
    lk = 'm6sudl_' + lcid;
  let last = await S.get(lk);
  if (!last && t > contestWin(lcid).grace) {
    // tugagan musobaqa — natija o'zgarmaydi, bir marta hisoblab kv ga
    const { results } = await S.db
      .prepare('SELECT name, score FROM cres WHERE cid = ? AND done = 1 ORDER BY score DESC, ms ASC LIMIT 3')
      .bind(lcid)
      .all();
    last = results.map(r => ({ name: shortName(r.name).name, ini: iniOf(r.name), score: r.score }));
    await S.set(lk, last);
  }
  const win = contestWin(cid);
  return {
    ok: 1,
    cid,
    open: win.open,
    close: win.close,
    joined: o[w.pk] ? 1 : 0,
    rem: rem[w.pk] ? 1 : 0,
    n: keys.length,
    faces: keys.slice(-5).map(k => o[k]),
    last: last || [],
  };
}

// ---------- asinxron duel ----------
// 16.11: havza bo'sh — faqat «Doysecha» (haqiqiy talaba ismi bilan o'ynalmagan o'yin ko'rsatilmaydi)
const botOpp = xp => ({ name: 'Doysecha', ini: 'D', xp, ok: 4 + Math.floor(Math.random() * 3), bot: 1 });

// ---------- do'stlar ----------
function streakFrom(days) {
  // days: Map kun → javoblar; bugun yoki kechadan orqaga ≥ 10 javobli ketma-ket kunlar
  let t = now();
  if ((days.get(dayTK(t)) || 0) < STREAK_N) t -= DAY;
  let s = 0;
  while ((days.get(dayTK(t)) || 0) >= STREAK_N) {
    s++;
    t -= DAY;
  }
  return s;
}
// Do'stlar pk lari (juft seriya sherigi + oxirgi FR_DAYS kundagi duel sheriklari, ≤ 10) → Map(pk → {pair?, ps?})
export async function friendMap(S, w) {
  const P = new Map(),
    pr = await S.get('jr3_' + w.pk);
  if (pr?.w) {
    const pa = await S.get('jp3_' + pr.id);
    P.set(pr.w, { pair: 1, ps: pa ? pairStreak(pa, now()) : 0 });
  }
  // duel jadvalida a/b indeksi yo'q (server-A: migratsiya) — natija 1 soat kv da keshlanadi (m6fr_); 16.11: faqat oxirgi FR_DAYS kun
  const t0 = now() - FR_DAYS * DAY;
  const { results: ds } = await S.db
    .prepare('SELECT a, b FROM duel WHERE (a = ?1 OR b = ?1) AND b IS NOT NULL AND ts > ?2 ORDER BY ts DESC LIMIT 30')
    .bind(w.pk, t0)
    .all();
  for (const d of ds) {
    const o = d.a === w.pk ? d.b : d.a;
    if (o && o !== w.pk && !P.has(o) && P.size < 10) P.set(o, {});
  }
  return P;
}
export const friendId = async pk => (await sha('m6fr|' + pk)).slice(0, 10);
// m6.fr dagi do'st id → pk (faqat chaqiruvchining do'sti bo'lsa; aks holda null)
export async function friendPk(S, w, id) {
  for (const pk of (await friendMap(S, w)).keys()) if ((await friendId(pk)) === id) return pk;
  return null;
}
async function friends(S, w) {
  const P = await friendMap(S, w),
    t0 = now() - FR_DAYS * DAY;
  if (!P.size) return [];
  const pks = [...P.keys()],
    ph = pks.map(() => '?').join(',');
  const [mr, ar] = await S.db.batch([
    S.db.prepare(`SELECT pk, name FROM mem WHERE pk IN (${ph})`).bind(...pks),
    S.db.prepare(`SELECT pk, day, n, ok FROM act WHERE pk IN (${ph}) AND day >= ?`).bind(...pks, dayTK(t0)),
  ]); // xp — oxirgi FR_DAYS kun
  const nm = new Map(mr.results.map(r => [r.pk, r.name])),
    D = new Map(),
    X = new Map();
  for (const r of ar.results) {
    (D.get(r.pk) || D.set(r.pk, new Map()).get(r.pk)).set(r.day, r.n);
    X.set(r.pk, (X.get(r.pk) || 0) + r.ok);
  }
  const out = [];
  for (const pk of pks) {
    const f = P.get(pk),
      name = nm.get(pk) || '';
    out.push({
      id: await friendId(pk),
      name: name ? shortName(name).name : 'Talaba',
      ini: iniOf(name),
      streak: f.pair ? f.ps : streakFrom(D.get(pk) || new Map()),
      today: D.get(pk)?.has(dayTK()) ? 1 : 0,
      xp: 2 * (X.get(pk) || 0),
      ...(f.pair ? { pair: 1 } : {}),
    });
  }
  return out;
}

// ---------- «O'zingiz uchun dars» ----------
export function mlClean(b) {
  const name = str(b.name, 60).trim();
  if (!name) return null;
  const topics = [...new Set((Array.isArray(b.topics) ? b.topics : []).map(String))]
    .filter(t => /^[A-Za-z]{1,4}\d{1,3}$/.test(t))
    .slice(0, 15);
  const types = [...new Set((Array.isArray(b.types) ? b.types : []).map(String))]
    .filter(t => /^[a-z0-9_]{1,12}$/.test(t))
    .slice(0, 8);
  const n = Math.round(Number(b.n));
  if (!topics.length || !types.length || !(n >= TQ.min && n <= 50)) return null;
  return { name, topics, types, n };
}

// Yakun bonusi (≥ TQ.min savol): kuniga ko'pi bilan TQ.bday marta (Premium/VIP cheksiz sessiya ochadi — coin fermasi bo'lmasin)
async function bonus(S, w, n, t) {
  if (n < TQ.min) return false;
  const id = w.tg || (await tgOf(S, w.pk)) || w.pk;
  return !!(await tqTake(S, dayTK(t), id, 'm6bn_', TQ.bday)) && (await earnCoins(S, w.pk, TQ.bonus));
}
// kv JSON obyektiga bitta kalitni atomar yozish (v — qiymat; null — o'chirish). Obyekt ≤ 5000 kalit; to'lgan bo'lsa — false
export async function jsonPut(S, k, key, v) {
  key = String(key);
  if (/["\\]/.test(key)) return false;
  const path = '$."' + key + '"';
  S.cache.delete(k);
  if (v == null) {
    await S.db.prepare('UPDATE kv SET v = json_remove(v, ?2) WHERE k = ?1').bind(k, path).run();
    return true;
  }
  const r = await S.db
    .prepare(`INSERT INTO kv (k, v) VALUES (?1, json_object(?2, json(?3))) ON CONFLICT(k) DO UPDATE SET v = json_set(kv.v, ?4, json(?3))
    WHERE json_type(kv.v, ?4) IS NOT NULL OR (SELECT COUNT(*) FROM json_each(kv.v)) < 5000 RETURNING 1`)
    .bind(k, key, JSON.stringify(v), path)
    .first();
  return !!r;
}
// Duel havzasi: shu odamning eski natijasi o'chadi, yangisi oxiriga, oxirgi DUEL6.pool tasi qoladi — bitta atomar so'rov
async function poolPut(S, k, x) {
  S.cache.delete(k);
  await S.db
    .prepare(`INSERT INTO kv (k, v) VALUES (?1, json_array(json(?2))) ON CONFLICT(k) DO UPDATE SET v = (
    SELECT json_group_array(json(x)) FROM (SELECT i, x FROM (SELECT i, x FROM (SELECT CAST(key AS INTEGER) i, value x FROM json_each(kv.v) WHERE json_extract(value, '$.pk') IS NOT ?3 UNION ALL SELECT 1e9, ?2) ORDER BY i DESC LIMIT ?4) ORDER BY i))`)
    .bind(k, JSON.stringify(x), x.pk, DUEL6.pool)
    .run();
}

export const PUBLIC_M6 = {
  // Tarif: { tier, until, owned (do'kon kosmetikasi), vip narxi, mavzu testi chegarasi }
  async 'm6.tier'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const T = await tierOf(S, w),
      wal = isKo(w.pk) ? null : await S.get(await wkOf(S, w.pk));
    return {
      ok: 1,
      tier: T.tier,
      until: T.until,
      owned: Object.keys(wal?.own || {}),
      vip: { price: PLAN_DEF.vip_price, days: PLAN_DEF.vip_days, was: (await planOf(S)).vip_was || 0 },
      tq: {
        cap: T.tier === 'vip' ? 0 : capOf(T.tier),
        left: T.tier === 'free' ? await tqLeft(S, dayTK(tNow(S, b)), T.tg || w.pk) : -1,
      }, // cap 0 — mavzudagi hammasi; left −1 — cheksiz
      day: TQ.day,
      pro: TQ.pro,
      free: TQ.free,
    }; // 16.11: Mini App matni («kuniga 3», «20 tagacha») shu sonlardan
  },
  // Duel kartasi: so'nggi 1 soatda natijasi havzada turgan raqiblar soni (o'zidan tashqari) — 0 bo'lsa mijoz matn ko'rsatmaydi
  async 'm6.duel.n'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const t = now(),
      A = arenaOfW(w),
      fan = A ? A.id : 'jh';
    return { ok: 1, n: ((await S.get('m6dp_' + fan)) || []).filter(x => x.pk !== w.pk && t - x.ts < HOUR).length };
  },
  // VIP xaridi: web.vip.buy (sayt) bilan bir xil buyurtma (V…, pk 'tg:<tg>', gr 'vip', note 'vip:30') → Payme → orderPaid → vipPaid → vip_<tg>/ust_<tg>
  async 'm6.vip.buy'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const tg = w.tg || (await tgOf(S, w.pk));
    if (!tg) return { err: 'tgonly' };
    if (!rateOk('m6vb:' + tg, 5)) return { err: 'slow' };
    if ((await S.get('ust_' + tg))?.holat === 'blok') return { err: 'noust' };
    // 16.11: har bosishda yangi `pay` qatori ochilmaydi — 30 daqiqa ichidagi ochiq (to'lanmagan) buyurtma qayta beriladi
    const ok0 = 'm6vbo_' + tg,
      o0 = await S.get(ok0);
    if (
      o0?.url &&
      now() - o0.ts < 30 * 60e3 &&
      o0.amount === PLAN_DEF.vip_price &&
      (await S.db.prepare('SELECT status FROM pay WHERE id = ?').bind(o0.id).first())?.status === 'new'
    )
      return { ok: 1, id: o0.id, url: o0.url, amount: o0.amount };
    // qaytish manzili berilmaydi — premium.payUrls Mini App'ga qaytaradi (payReturnUrl: t.me/<bot>?startapp=paid_<id>)
    const r = await paymeSiteOrder(S, {
      id: 'V' + rnd(9),
      pk: 'tg:' + tg,
      gr: 'vip',
      name: String(w.name || 'Foydalanuvchi').slice(0, 80),
      amount: PLAN_DEF.vip_price,
      note: 'vip:' + PLAN_DEF.vip_days,
    });
    if (r.ok) await S.set(ok0, { id: r.id, url: r.url, amount: r.amount, ts: now() });
    return r;
  },

  // Mavzular xaritasi: {fan} → {fan, list:[{id, name, cnt, ty}]}. Fan berilmasa — talabaning joriy fani (auth bilan)
  async 'm6.topics'(S, b) {
    let fan = String(b.fan || '');
    if (fan !== 'jh' && !ARENA[fan]) {
      const w = await whoAuth(S, b);
      if (!w) return { err: 'auth' };
      fan = curFan(w);
    }
    return { ok: 1, fan, list: topicList(fan, langOf(b.lang)) };
  },
  // Mavzu testi: {fan, topic | topics[], n, types[]} → {qs, cap, left}. Bepul: ≤ 10 savol, kuniga 3; Premium ≤ 20; VIP — mavzudagi (to'plamdagi) hammasi.
  // topics — «O'zingiz uchun dars»: n mavzularga teng bo'linadi (kam savolli mavzu qoldig'i boshqalardan), turlar topilmasa — bankdagi turlar
  async 'm6.tq'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (!rateOk('m6tq:' + w.pk, 20)) return { err: 'slow' };
    const fan = fanKey(b.fan, w),
      tps = tpsOf(b),
      multi = Array.isArray(b.topics),
      topic = tps[0] || '',
      types = (Array.isArray(b.types) ? b.types : []).map(String).filter(t => TYPES.has(t)),
      L = langOf(b.lang);
    let pools = tps.map(x => topicPool(fan, x, L));
    if (types.length) {
      const f = pools.map(p => p.filter(q => types.includes(q.typ)));
      if (!multi || f.some(p => p.length)) pools = f;
    }
    const total = pools.reduce((a, p) => a + p.length, 0);
    if (!total) return { ok: 1, fan, topic, ...(multi ? { topics: tps } : {}), qs: [], cap: 0, left: -1 };
    const T = await tierOf(S, w),
      cap = capOf(T.tier, total),
      t = tNow(S, b);
    let n = b.n == null || b.n === '' ? Math.min(10, cap) : Math.round(Number(b.n));
    if (!Number.isFinite(n)) return fail('n');
    if (T.tier === 'vip') n = Math.min(n, total);
    if (n > cap) return { ...fail('cap'), cap };
    n = Math.max(Math.min(TQ.min, total), n);
    let left = -1;
    const cid = T.tg || w.pk,
      fr = T.tier === 'free' && !isKo(w.pk) ? 1 : 0;
    if (fr) {
      // 16.11: limit yakunda yechiladi; boshlash soni — kunlik + TQ.extra (yakunlamay qayta-qayta boshlab savol yig'ilmasin)
      const l0 = await tqLeft(S, dayTK(t), cid);
      if (!l0) return { ...fail('limit'), left: 0, cap };
      if (!(await tqTake(S, dayTK(t), cid, 'm6ts_', TQ.day + TQ.extra))) return { ...fail('limit'), left: 0, cap };
      left = l0 - 1; // shu test yakunlangandan keyin qoladigani
    }
    const r = rng('m6tq' + w.pk + t),
      sh = pools.map(p => shuf(p, r)),
      qs = [];
    for (let i = 0; qs.length < n && sh.some(p => i < p.length); i++)
      for (const p of sh) if (i < p.length && qs.length < n) qs.push(p[i]); // navbat bilan — mavzularga teng
    const out = sh.length > 1 ? shuf(qs, r) : qs;
    if (!isKo(w.pk))
      await S.set('m6s_' + w.pk, {
        fan,
        topic,
        tps,
        ids: out.map(q => q.id),
        cs: Object.fromEntries(out.map(q => [q.id, q.c])),
        fr,
        cid,
        ts: t,
      });
    return {
      ok: 1,
      fan,
      topic,
      ...(multi ? { topics: tps } : {}),
      tier: T.tier,
      qs: await withPeers(S, fan, out),
      cap,
      left,
    };
  },
  // Yakun: {fan, topic | topics[], res:[{id, a}]} → {xp, coin, pct, tp:{mavzu: foiz}, left}. Faqat oxirgi berilgan to'plam, bir marta; har savol o'z mavzusiga yoziladi.
  // 16.11: a — talaba javobi (variant indeksi, multi — massiv, num — son); to'g'riligini server javob kaliti (cs) bilan baholaydi, mijozning «ok» i hisobga olinmaydi
  async 'm6.tq.done'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    if (!rateOk('m6td:' + w.pk, 20)) return { err: 'slow' };
    const k = 'm6s_' + w.pk,
      s = await S.get(k);
    if (!s) return fail('nosess');
    const fan = fanKey(b.fan, w),
      res = Array.isArray(b.res) ? b.res : [];
    if (s.fan !== fan || tpKey(tpsOf(b)) !== tpKey(s.tps || [s.topic])) return fail('sess');
    if (!res.length || res.length > s.ids.length) return fail('bad');
    const ids = new Set(s.ids),
      seen = new Set();
    for (const x of res) {
      const id = String(x?.id ?? '');
      if (!ids.has(id) || seen.has(id)) return fail('bad');
      seen.add(id);
    }
    if (!(await takeOnce(S, k))) return fail('nosess');
    await countPeers(S, s.fan, res);
    let left = -1;
    if (s.fr) {
      const used = await tqTake(S, dayTK(s.ts), s.cid);
      if (!used) return { ...fail('limit'), left: 0 };
      left = TQ.day - used;
    } // bepul: shu yerda sanaladi
    const cs = s.cs || {},
      list = res.map(x => ({ id: String(x.id), ok: ansOk(cs[String(x.id)], x.a) ? 1 : 0 })),
      n = list.length,
      ok = list.filter(x => x.ok).length,
      t = now();
    const by = new Map();
    for (const x of list) {
      const tp = topicOfQ(fan, x.id) || s.topic,
        g = by.get(tp) || by.set(tp, [0, 0]).get(tp);
      g[0]++;
      g[1] += x.ok;
    }
    await addAct(S, w.pk, n, ok); // faollik, seriya, reyting; XP = 2 × to'g'ri, coin = to'g'ri javoblar (engage.scoreOf, v33.coinsOf)
    if (fan === curFan(w)) {
      // Xato kitobi va zaif mavzular — talabaning shu fan profili (xk.due / nz.my shu profilni o'qiydi)
      if (fan === 'jh') {
        for (const [tp, g] of by) await ltBump(S, w.pk, tp, g[0], g[1]);
        await xkRecord(
          S,
          w.pk,
          list.filter(x => XK6.has(Q[x.id]?.typ)).map(x => ({ id: Q6 + x.id, ok: x.ok })),
          t,
          { id: 'jh', A: null },
        );
      } else await xkRecord(S, w.pk, list, t, { id: fan, A: ARENA[fan] });
    }
    const coin = ok + ((await bonus(S, w, n, t)) ? TQ.bonus : 0);
    return {
      ok: 1,
      xp: 2 * ok,
      coin,
      pct: Math.round((ok * 100) / n),
      n,
      right: ok,
      left,
      res: list,
      tp: Object.fromEntries([...by].map(([tp, g]) => [tp, Math.round((g[1] * 100) / g[0])])),
    };
  },

  // «O'zingizni sinab ko'ring»: {n: 20|30|50|'all'} → {qs, n, sample?, best}. Bepul — n ga qaramay 5 ta namuna; 'all' — faqat VIP
  async 'm6.sinov'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (!rateOk('m6sv:' + w.pk, 20)) return { err: 'slow' };
    const T = await tierOf(S, w),
      t = tNow(S, b),
      r = rng('m6sv' + w.pk + t),
      sample = T.tier === 'free';
    let pick;
    if (sample) pick = SV_SAMPLE;
    else {
      const all = b.n === 'all',
        n = Number(b.n);
      if (all && T.tier !== 'vip') return fail('tier');
      if (!all && !SV.n.includes(n)) return fail('n');
      pick = all ? sinovPick(SQ.length, r) : sinovPick(n, r);
    }
    const qs = pick.map(q => svQ(q, r));
    if (!isKo(w.pk))
      await S.set('m6sv_' + w.pk, {
        ids: qs.map(q => q.id),
        cs: Object.fromEntries(qs.map(q => [q.id, q.c])),
        sample: sample ? 1 : 0,
        ts: t,
      }); // cs — aralashtirilgan variantlardagi to'g'ri indeks
    return {
      ok: 1,
      tier: T.tier,
      n: qs.length,
      ...(sample ? { sample: true } : {}),
      qs,
      best: isKo(w.pk) ? null : (await S.get('m6svb_' + w.pk)) || null,
    };
  },
  // Yakun: {res:[{id, a}]} → {xp, coin, pct, n, right, byLvl:{oson, orta, qiyin}, byBo:{1..10}, best}. Namuna — xp/coin yo'q; bir marta. a — tanlangan variant (server baholaydi)
  async 'm6.sinov.done'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    if (!rateOk('m6svd:' + w.pk, 20)) return { err: 'slow' };
    const k = 'm6sv_' + w.pk,
      s = await S.get(k);
    if (!s) return fail('nosess');
    const res = Array.isArray(b.res) ? b.res : [];
    if (!res.length || res.length > s.ids.length) return fail('bad');
    const ids = new Set(s.ids),
      seen = new Set();
    for (const x of res) {
      const id = String(x?.id ?? '');
      if (!ids.has(id) || seen.has(id)) return fail('bad');
      seen.add(id);
    }
    if (!(await takeOnce(S, k))) return fail('nosess');
    const L = { o: [0, 0], or: [0, 0], q: [0, 0] },
      Bo = {};
    const cs = s.cs || {};
    let ok = 0;
    for (const x of res) {
      const q = SVBY.get(String(x.id)),
        v = ansOk(cs[String(x.id)], x.a) ? 1 : 0;
      ok += v;
      L[q.lv][0]++;
      L[q.lv][1] += v;
      const g = Bo[q.bo] || (Bo[q.bo] = [0, 0]);
      g[0]++;
      g[1] += v;
    }
    const n = res.length,
      pct = Math.round((ok * 100) / n);
    const out = {
      ok: 1,
      n,
      right: ok,
      pct,
      byLvl: { oson: pctOf(L.o), orta: pctOf(L.or), qiyin: pctOf(L.q) },
      byBo: Object.fromEntries(Object.entries(Bo).map(([k2, g]) => [k2, pctOf(g)])),
    };
    if (s.sample) return { ...out, xp: 0, coin: 0, sample: true };
    await addAct(S, w.pk, n, ok); // m6.tq bilan bir xil: XP = 2 × to'g'ri, coin = to'g'ri javoblar + yakun bonusi
    const coin = ok + ((await bonus(S, w, n, now())) ? TQ.bonus : 0);
    const bk = 'm6svb_' + w.pk,
      old = await S.get(bk);
    let best = old;
    if (!old || pct > old.pct || (pct === old.pct && n > old.n)) {
      best = { pct, n, right: ok, ts: now() };
      await S.set(bk, best);
    }
    return { ...out, xp: 2 * ok, coin, best };
  },

  // Joker: {kind:'50'|'mod'} → 10 / 15 coin atomar yechiladi
  async 'm6.jk'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    if (!rateOk('m6jk:' + w.pk, 30)) return { err: 'slow' };
    const kind = String(b.kind || ''),
      p = JK[kind];
    if (!p) return fail('kind');
    const r = await coinSpend(S, w.pk, p);
    return r.ok ? { ok: 1, kind, coin: r.coin } : { ...fail('coin'), coin: r.coin, need: p };
  },

  // Do'stlar: juft seriya sherigi + jonli duel sheriklari → {list:[{id, name, ini, streak, xp, pair?}]}
  // Liga → Fan Elo va profildagi fan reytinglari (duel natijalaridan; kv elof_<fan>_<pk>)
  async 'elo.home'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const fan = /^[a-z0-9_]{1,16}$/.test(String(b.fan || '')) ? String(b.fan) : 'jh',
      pre = 'elof_' + fan + '_',
      like = 'elof!_%!_';
    const [top, mine] = await Promise.all([
      S.db
        .prepare(
          // 29.11: k oralig'i — kv indeksidan o'qiydi (substr butun kv ni skanerlardi)
          'SELECT substr(k, ?1) pk, CAST(v AS INTEGER) r FROM kv WHERE k >= ?2 AND k < ?3 ORDER BY r DESC LIMIT 20',
        )
        .bind(pre.length + 1, pre, pre.slice(0, -1) + '`')
        .all(),
      S.db
        .prepare(
          "SELECT k, CAST(v AS INTEGER) r FROM kv WHERE k >= 'elof_' AND k < 'elof`' AND k LIKE ?1 ESCAPE '!' AND substr(k, -?2) = ?3",
        )
        .bind(like + '%', String(w.pk).length + 1, '_' + w.pk)
        .all(),
    ]);
    const pks = top.results.map(x => x.pk),
      names = new Map(
        pks.length
          ? (
              await S.db
                .prepare(`SELECT pk, name FROM mem WHERE pk IN (${pks.map(() => '?')})`)
                .bind(...pks)
                .all()
            ).results.map(r => [r.pk, r.name])
          : [],
      );
    return {
      ok: 1,
      fan,
      top: top.results.map((x, i) => ({
        place: i + 1,
        name: names.get(x.pk) ? shortName(names.get(x.pk)).name : 'Talaba',
        r: x.r,
        ...(x.pk === w.pk ? { me: 1 } : {}),
      })),
      mine: mine.results.map(x => ({ fan: x.k.slice(5, -(String(w.pk).length + 1)), r: x.r })),
    };
  },

  async 'm6.fr'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { ok: 1, list: [] };
    const k = 'm6fr_' + w.pk,
      c = await S.get(k);
    if (c && now() - c.ts < FR_TTL) return { ok: 1, list: c.list };
    const list = await friends(S, w);
    await S.set(k, { ts: now(), list });
    return { ok: 1, list };
  },

  // Asinxron duel: yaqin XP li talabaning saqlangan natijasi (havza bo'sh bo'lsa — anonim real aniqlikdagi raqib)
  async 'm6.duel.rand'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (!rateOk('m6dr:' + w.pk, 10)) return { err: 'slow' };
    const A = arenaOfW(w),
      sert = b.bank === 'sert', // 26.11 (egasi 4-poll): «Milliy sertifikat» dueli — sertifikat banki, alohida raqiblar havzasi
      fan = sert ? 'sert' : A ? A.id : 'jh',
      xp = (await scoreOf(S, w.pk)).score;
    const cand = ((await S.get('m6dp_' + fan)) || [])
      .filter(x => x.pk !== w.pk)
      .sort((a, c) => Math.abs(a.xp - xp) - Math.abs(c.xp - xp))
      .slice(0, 3);
    const c = cand[Math.floor(Math.random() * cand.length)],
      opp = c ? { name: c.name, ini: c.ini, xp: c.xp, ok: c.ok, ...(c.lk ? { lk: c.lk } : {}) } : botOpp(xp);
    const id = 'R' + rnd(8),
      qs = sert ? await sertQs(S, rng(id), { n: 10 }) : duelQs(id, A);
    if (qs.length < 5) return { err: 'kam' };
    if (!isKo(w.pk)) await S.set('m6d_' + w.pk, { id, fan, cs: qs.map(q => q.c), opp, xp, ts: now() });
    return { ok: 1, id, fan, opp, qs, per: DUEL_PER };
  },
  // {id, ans:[variant indekslari]} — server baholaydi (16.11: mijozning «ok» soni qabul qilinmaydi) → {win, coin}
  async 'm6.duel.rand.done'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const k = 'm6d_' + w.pk,
      s = await S.get(k);
    if (!s || s.id !== String(b.id || '')) return fail('nosess');
    if (now() - s.ts > DUEL6.ttl) {
      await takeOnce(S, k);
      return fail('old');
    }
    if (!(await takeOnce(S, k))) return fail('nosess');
    const N = s.cs.length,
      ok = Array.isArray(b.ans) ? s.cs.filter((c, i) => b.ans[i] === c).length : 0;
    const win = ok > s.opp.ok ? 1 : 0,
      t = now(),
      id = (await tgOf(S, w.pk)) || w.pk;
    await addAct(S, w.pk, N, ok);
    let coin = 0;
    if (win) {
      // coinli g'alaba — kuniga DUEL6.day ta (atomar hisob)
      const r = await S.db
        .prepare(
          "INSERT INTO kv (k, v) VALUES (?1, '1') ON CONFLICT(k) DO UPDATE SET v = CAST(v AS INTEGER) + 1 WHERE CAST(v AS INTEGER) < ?2 RETURNING v",
        )
        .bind('m6dw_' + dayTK(t) + '_' + id, DUEL6.day)
        .first();
      if (r) coin = await earnCoins(S, w.pk, DUEL6.win, 'Duel g‘alabasi');
    }
    const sn = shortName(w.name); // havza: tirik odam natijasi (raqiblar uchun) — 16.11: atomar (parallel yakunlar bir-birini o'chirmaydi)
    await poolPut(S, 'm6dp_' + s.fan, {
      pk: w.pk,
      name: sn.name,
      ini: sn.ini,
      xp: s.xp,
      ok,
      ts: t,
      lk: (await looks(S, [w.pk])).get(w.pk),
    });
    return { ok: 1, win, coin, me: ok, opp: s.opp.ok };
  },

  // Faollik taqvimi: oxirgi 84 kun (Toshkent), eskisidan — javoblar soni (akkauntning hamma fan profillari)
  async 'm6.cal'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const t = tNow(S, b),
      from = dayTK(t - 83 * DAY);
    const { results } = await S.db
      .prepare(
        'SELECT day, SUM(n) n FROM act WHERE pk IN (SELECT ?1 AS pk UNION SELECT m2.pk FROM mem m1 JOIN mem m2 ON m2.tg = m1.tg WHERE m1.pk = ?1) AND day >= ?2 GROUP BY day',
      )
      .bind(w.pk, from)
      .all();
    const m = new Map(results.map(r => [r.day, r.n]));
    return { ok: 1, from, days: Array.from({ length: 84 }, (_, i) => m.get(dayTK(t - (83 - i) * DAY)) || 0) };
  },

  // Haftalik reyting (`top` bilan bir xil): shohsupa, men atrofida (2 yuqori, men, 1 past), TOP-50 gacha XP
  // 28.11 (egasi 20-poll: «coinga hamma narsa»): limitga urilganda — coin bilan bugun yana bir marta.
  // Hisoblagich bittaga qaytariladi (tekshiruv kodi o'zgarmaydi). k: ai — AI so'rov, tq — mavzu testi, fu — bepul rejim (m: b blits, d diagnostika…)
  async 'm6.more'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const k = String(b.k || ''),
      p = MORE[k] && (examSeason() ? Math.round(MORE[k] / 2) : MORE[k]); // imtihon mavsumida yarim narx
    if (!p) return fail('bad');
    const T = await tierOf(S, w),
      d = dayTK(),
      id = T.tg || w.pk;
    const keys =
      k === 'ai' ? ['y8ai_' + d + '_' + id] : k === 'tq' ? ['m6tq_' + d + '_' + id, 'm6ts_' + d + '_' + id] : null;
    if (keys) {
      const used = Number(await S.get(keys[0])) || 0;
      if (!used) return fail('nolimit');
      if (!(await coinSpend(S, w.pk, p)).ok) return { ...fail('coins'), need: p };
      for (const x of keys) {
        await S.db
          .prepare('UPDATE kv SET v = CAST(v AS INTEGER) - 1 WHERE k = ? AND CAST(v AS INTEGER) > 0')
          .bind(x)
          .run();
        S.cache.delete(x);
      }
    } else {
      const m = String(b.m || '').slice(0, 3),
        fk = 'fu_' + d + '_' + w.pk,
        u = (await S.get(fk)) || {};
      if (!m || !u[m]) return fail('nolimit');
      if (!(await coinSpend(S, w.pk, p)).ok) return { ...fail('coins'), need: p };
      delete u[m];
      await S.set(fk, u);
      if (T.tg)
        await S.db
          .prepare('DELETE FROM kv WHERE k = ?')
          .bind('fub_' + d + '_' + T.tg)
          .run();
      S.cache.delete('fub_' + d + '_' + T.tg);
    }
    return { ok: 1, spent: p };
  },
  async 'm6.near'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const fan = /^[a-z]{2,4}$/.test(String(b.fan || '')) ? String(b.fan) : '';
    const list = await weekList(S, '', fan),
      mine = new Set(await pksOfAcct(S, w.pk)),
      tg = w.tg ? String(w.tg) : '';
    const xp = x => 2 * (x.p || 0),
      i = list.findIndex(x => mine.has(x.pk) || (tg && x.k === tg));
    const row = (x, j) => ({ place: j + 1, name: x.name, xp: xp(x), me: j === i ? 1 : 0 });
    let near, place, toTop50;
    if (i >= 0) {
      place = i + 1;
      near = list.slice(Math.max(0, i - 2), i + 2).map(x => row(x, list.indexOf(x)));
      toTop50 = place <= 50 ? 0 : 2 * (list[49].p - list[i].p + 1);
    } else {
      place = list.length + 1;
      near = list
        .slice(-2)
        .map(x => row(x, list.indexOf(x)))
        .concat({ place, name: w.name, xp: 0, me: 1 });
      toTop50 = list.length >= 50 ? 2 * (list[49].p + 1) : 2;
    }
    // 28.11 (egasi 20-poll): taqilgan bezaklar reytingda ko'rinadi (lk: fr ramka · nc ism rangi · un unvon · dk Doysecha kiyimi)
    const L = await looks(
      S,
      [...list.slice(0, 3), ...list.slice(Math.max(0, i - 2), i + 2)].map(x => x.pk),
    );
    const lk = pk => (L.get(pk) ? { lk: L.get(pk) } : {});
    near.forEach(n => {
      const x = list[n.place - 1];
      if (x) Object.assign(n, lk(x.pk));
    });
    return {
      ok: 1,
      week: weekStart(),
      top3: list.slice(0, 3).map(x => ({ name: x.name, xp: xp(x), ...lk(x.pk) })),
      near,
      place,
      toTop50,
    };
  },

  // Doimiy guruh kartasi (103/104/105): {grp: {gid, teacher, n, faces, days, next, rank} | null}. Jadval saqlanmagan bo'lsa — days [], next null
  async 'm6.grp'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const g = String(w.sgr || '');
    if (!PERM_GRS.has(g)) return { ok: 1, grp: null };
    await S.load(['cfg_' + g, 'tch']);
    const c = await groupCfg(S, g),
      T = ((await S.get('tch')) || []).filter(x => x.on !== 0 && (x.groups || []).map(String).includes(g));
    const M = await grMems(S, g),
      L = await weekList(S, g, ''),
      ri = L.findIndex(x => x.pk === w.pk);
    const days = Array.isArray(c.days) ? c.days.map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 6) : [];
    return {
      ok: 1,
      grp: {
        gid: g,
        teacher: T[0]?.name || '',
        n: M.length,
        faces: M.filter(m => m.pk !== w.pk)
          .slice(0, 5)
          .map(m => iniOf(m.name)),
        days,
        next: typeof c.next === 'string' ? c.next : null,
        rank: ri >= 0 ? ri + 1 : 0,
      },
    };
  },

  // «O'zingiz uchun dars» (Premium/VIP): saqlash (id bilan — tahrir) va ro'yxat, ko'pi bilan 5 ta
  async 'm6.ml.save'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    if ((await tierOf(S, w)).tier === 'free') return fail('pro');
    const x = mlClean(b);
    if (!x) return fail('bad');
    const k = 'm6ml_' + w.pk,
      L = (await S.get(k)) || [],
      id = String(b.id || ''),
      i = id ? L.findIndex(m => m.id === id) : -1;
    if (i >= 0) L[i] = { ...L[i], ...x, ts: now() };
    else {
      if (L.length >= ML_MAX) return { ...fail('max'), max: ML_MAX };
      L.push({ id: rnd(6), ...x, ts: now() });
    }
    await S.set(k, L);
    return { ok: 1, list: L };
  },
  async 'm6.ml.list'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if ((await tierOf(S, w)).tier === 'free') return fail('pro');
    return { ok: 1, list: (await S.get('m6ml_' + w.pk)) || [] };
  },

  // Sud zali (yakshanba 20:00): {joined, rem, n, faces, last}
  async 'm6.sud'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    return sudView(S, w, tNow(S, b));
  },
  // «Qatnashaman»: {on: 1|0} (berilmasa — almashtiradi). Yozilgan — eslatma ham oladi; chiqqan — eslatmadan ham chiqadi
  async 'm6.sud.join'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    if (!rateOk('m6sj:' + w.pk, 10)) return { err: 'slow' };
    const t = tNow(S, b),
      cid = sudCid(t),
      on = b.on == null ? !((await S.get('m6sud_' + cid)) || {})[w.pk] : !!Number(b.on);
    if (!(await jsonPut(S, 'm6sud_' + cid, w.pk, on ? iniOf(w.name) : null))) return fail('full');
    await jsonPut(S, 'm6sdr_' + cid, w.pk, on ? w.tg || (await tgOf(S, w.pk)) || null : null);
    return sudView(S, w, t);
  },
  // «Eslatma»: faqat eslatmani yoqadi/o'chiradi ({on}), ro'yxatga yozmaydi va undan chiqarmaydi
  async 'm6.sud.remind'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    if (!rateOk('m6sj:' + w.pk, 10)) return { err: 'slow' };
    const tg = w.tg || (await tgOf(S, w.pk));
    if (!tg) return { err: 'tgonly' };
    const t = tNow(S, b),
      cid = sudCid(t),
      on = b.on == null ? !((await S.get('m6sdr_' + cid)) || {})[w.pk] : !!Number(b.on);
    if (!(await jsonPut(S, 'm6sdr_' + cid, w.pk, on ? tg : null))) return fail('full');
    return sudView(S, w, t);
  },
};

// Har soatlik cron: eskirgan kunlik hisoblagichlar (kalit boshida sana — oraliq bo'yicha o'chirish, LIKE yo'q)
export async function m6Hourly(S, t = now()) {
  const d = dayTK(t - 3 * DAY);
  await S.db.batch(
    ['m6tq_', 'm6ts_', 'm6bn_', 'm6dw_'].map(p => S.db.prepare('DELETE FROM kv WHERE k >= ? AND k < ?').bind(p, p + d)),
  );
  return { sud: await sudRemind(S, t) };
}
// Sud zali: boshlanishidan 1 soat oldin eslatma yoqqanlarga (va yozilganlarga) — bir marta; jonli tadbir — xabar me'yorining 'seminar' istisnosi
export async function sudRemind(S, t = now()) {
  const env = S.env || {},
    cid = sudCid(t),
    left = contestWin(cid).open - t;
  if (!(left > 0 && left <= HOUR + 5 * 60e3) || !env.BOT_TOKEN || !env.OUTBOX) return 0;
  if (
    !(
      await S.db
        .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
        .bind('m6sdrs_' + cid, String(t))
        .run()
    ).meta.changes
  )
    return 0;
  const R = (await S.get('m6sdr_' + cid)) || {},
    tgs = [
      ...new Set(
        Object.values(R)
          .map(Number)
          .filter(x => x > 0),
      ),
    ],
    items = [];
  const kb = { inline_keyboard: [[{ text: 'Sud zaliga kirish', web_app: { url: miniUrl(env, '?hub=contest') } }]] };
  for (const tg of tgs)
    if (await capTakeTg(S, tg, 'seminar', t))
      items.push(
        msgOf(
          tg,
          '⚖️ <b>Sud zali bugun ' +
            new Date(contestWin(cid).open + 5 * HOUR).toISOString().slice(11, 16) +
            ' da</b> — 1 soatdan keyin boshlanadi.\nSiz eslatma so‘ragansiz: vaqtida kiring, ' +
            Math.round((contestWin(cid).close - contestWin(cid).open) / 60e3) +
            ' daqiqa davom etadi.',
          kb,
        ),
      );
  if (items.length) await enqueue(S, items);
  return items.length;
}
