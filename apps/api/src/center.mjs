// v11: Mini App «Mashg'ulot markazi» API'lari (center.mjs; hub.mjs — RoomHub, boshqa fayl!) — kunlik ish, statistika/unvon/nishonlar, reyting, imtihon rejimi,
// JK kartochkalari, sertifikat, haftalik musobaqa, jonli duel, referal havolasi.
import { onFO } from './fo.mjs';
import { fmtSrc } from './manba.mjs';
import { now, rnd, dayTK, rateOk, miniUrl } from './util.mjs';
import { QZ as QZ0, CARDS } from './quiz_data.mjs';
import { DQ } from './darslik_data.mjs';
// 13.10 (QARORLAR-QUIZ-NURPAY 15): kunlik ish, duel — eski quiz + darslik banki (manba matni to'liq — fmtSrc emas)
const QZ = QZ0.concat(DQ.map(q => ({ ...q, sd: 1 })));
import { DK } from './darslik_data.mjs';
const DCARDS = DK.map(c => ({ id: c.id, t: c.t, f: c.f, b: c.bk, s: '(Manba: ' + c.s + ')' })); // 13.10 darslik kartochkalari
import { GAMES } from './games_data.mjs';
import { whoAuth, yoOchiq, premiumOf, grantDays } from './premium.mjs';
import { enqueue } from './outbox.mjs';
import { quizMistakes } from './series.mjs';
import {
  addAct,
  streakOf,
  scoreOf,
  streakSql,
  scoreSql,
  rankOf,
  BADGES,
  award,
  badgeSql,
  withAplusBadges,
  badgeSync,
  topWeek,
  topicsOf,
  refCode,
  botName,
  weekStart,
  tkDow,
  tkHour,
  HOUR,
  DAY,
  msgOf,
  capSend,
} from './engage.mjs';
import { detApp } from './detective.mjs';
import { freeUse } from './modes.mjs';
import { getQZ } from './learn.mjs';
import { seenOrder, seenAdd } from './gameq.mjs';
import { ARENAS, ARENA, arenaOfGr, arenaOfW } from './arena.mjs'; // v30: Duel va Musobaqa arena fanlarida ham (o'z banki, 4 variantli savollar)
import { chHafta, chTarix, chempMukofot, chempEloni, CH_SERT } from './chemp-hafta.mjs';
import { webWho } from './sayt.mjs'; // 18.12: haftalik sertifikat chempionati
import { contestCoins, ctNew, CT_MINSC, noCoinAct, coinSpend, giveCoins, coinLog, coinBanned } from './v33.mjs'; // musobaqa sovrini — coin (18.10 dan faqat coin)
import { CH } from './chemp_data.mjs'; // 29.11 chempionati savollari (DOY-0038)

const byId = new Map(QZ.map(q => [q.id, q]));
// Eski (o'chirilgan/qayta raqamlangan) id — QZ[0] emas, id bo'yicha barqaror boshqa savol (duel ikkala tomonga bir xil)
// v30: arena savollari (mc/kz — 4 variant, to'g'ri javob o[0], QZ bilan bir xil shakl); id lar ('h…') QZ bilan to'qnashmaydi
const ARQ = new Map(),
  arqFill = () => {
    for (const a of ARENAS) for (const q of a.Q) if (q.k !== 'tn' && (q.o || []).length === 4) ARQ.set(q.id, q);
  };
arqFill();
onFO(arqFill); // 19.11: arena savollari — FO (R2) yuklangach ham to'ldiriladi
const arPool = A => (A ? A.Q.filter(q => ARQ.has(q.id)) : null);
const qById = id => byId.get(id) || ARQ.get(id);
const qFan = id => ARENAS.find(A => A.BY.has(id)) || null; // savol qaysi arena fanidan (JH — null)
const qOf = id =>
  byId.get(id) || ARQ.get(id) || QZ[[...String(id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % QZ.length];
// Haftalik reyting (me.stats dagi o'rin uchun) — og'ir agregatsiya, 5 daqiqa xotirada keshlanadi
// tezlik-v6: 10 daqiqa; agregatsiya xato bersa — shu haftaning eski ro'yxati qaytadi (me.stats yiqilmasin)
let TWC = { k: '', ts: 0, list: [] };
const TOPC = new Map(),
  ACT_DAY = 300; // 'top' keshi; act.add orqali kunlik javoblar chegarasi
async function topWeekCached(S) {
  const k = weekStart();
  if (TWC.k === k && now() - TWC.ts < 10 * 60e3) return TWC.list;
  let list;
  try {
    list = (await topWeek(S, null, 2000, false, '', true)).map(x => ({ pk: x.pk, k: x.k, p: x.p }));
  } catch (e) {
    if (TWC.k === k) return TWC.list;
    throw e;
  } // 12.11 28-poll: o'rin — odam bo'yicha umumiy ro'yxatda (#/reyting bilan bir xil)
  TWC = { k, ts: now(), list };
  return list;
}
// Deterministik aralashtirish (urug' bo'yicha)
function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffled = (a, r) => {
  const x = a.slice();
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
};
// Savolni mijozga: variantlar aralashtirilgan, to'g'ri javob indeksi (c) — faqat kerak bo'lsa
function view(q, r, withC) {
  const idx = shuffled([0, 1, 2, 3], r);
  const o = {
    id: q.id,
    t: q.t,
    q: q.q,
    o: idx.map(i => q.o[i]),
    ...(q.s ? { s: q.sd ? '(Manba: ' + q.s + ')' : fmtSrc(q.s, 'uz') } : {}),
  };
  if (withC) {
    o.c = idx.indexOf(0);
    o.e = q.e;
  }
  return { o, c: idx.indexOf(0) };
}
// A — talabaning arena fani (null — JH). 11.10: arena talabasiga hech qachon JH savoli berilmaydi (bank kichik bo'lsa — borlari)
const pickSet = (topics, n, seed, A, B = QZ) => {
  if (A) return shuffled(arPool(A), rng(seed)).slice(0, n); // B: var.start — eski bank (V1–V10 qat'iy, natijalar shunga bog'liq)
  const pool = B.filter(q => !topics.length || topics.includes(q.t));
  return shuffled(pool.length >= n ? pool : B, rng(seed)).slice(0, n);
};
const auth = async (S, b) => {
  const w = await whoAuth(S, b);
  return w;
};
// 16.11 Mini App v6 asinxron dueli (mini6.mjs m6.duel.rand): duel.* bilan bir xil manba — 10 ta 4 variantli savol, to'g'ri javob (c) va izoh bilan
export const duelQs = (seed, A) => {
  const r = rng(seed);
  return pickSet([], 10, seed, A).map(q => view(q, r, true).o);
};

// ---------- v15 anti-cheat: test paytida ilovadan chiqish ----------
// 1-chiqish — qizil ogohlantirish; 2-chiqish — joriy savol 0 ball; 3-chiqish — test yakunlanadi + o'qituvchilarga bot xabari.
// Holat: {n — chiqishlar soni (≤3), x — 0 ball bo'lgan savol indekslari}. Mijoz hisoblagichi (n) faqat oshadi.
export const VAR_N = 10; // v21: imtihon variantlari soni
export const EXAM_MIN = 32,
  CT_MIN = 16,
  DUEL_PER = 12; // vaqtlar −20%: imtihon 40→32 daq, musobaqa 20→16 daq, duel 15→12 s
const KINDS = { exam: 'imtihon', contest: 'musobaqa', kun: 'kunlik ish', duel: 'duel' };
const xMerge = (o, n, q, xs, len) => {
  o.n = Math.max(o.n || 0, Math.min(3, Number(n) || 0));
  const s = new Set(o.x || []);
  if (Number(n) >= 2 && Number.isInteger(q) && q >= 0 && q < len) s.add(q);
  if (Array.isArray(xs)) for (const i of xs) if (Number.isInteger(i) && i >= 0 && i < len) s.add(i);
  o.x = [...s].sort((a, b) => a - b);
  return o;
};
// cres.ans: eski format — to'g'ri javoblar massivi; v15 — {c, n, x} (sxema o'zgarmaydi)
const cAns = s => {
  let j;
  try {
    j = JSON.parse(s || '[]');
  } catch {
    j = [];
  }
  return Array.isArray(j) ? { c: j, n: 0, x: [] } : { c: j.c || [], n: j.n || 0, x: j.x || [] };
};
async function cheatTell(S, w, kind, extra = '') {
  const { results } = await S.db.prepare("SELECT tg FROM tg_user WHERE r = 't' AND blocked = 0").all();
  const txt =
    '🚨 <b>Testdan 3 marta chiqdi</b>\n' +
    esc(w.name) +
    ' (' +
    esc(w.gr) +
    ') — ' +
    (KINDS[kind] || kind) +
    extra +
    '. Test avtomatik yakunlandi.';
  enqueue(
    S,
    results.map(t => msgOf(t.tg, txt)),
  );
}

// ---------- haftalik musobaqa: yakshanba 20:00–20:20 (Toshkent) ----------
export const contestId = (t = now()) => {
  const d = new Date(t + 5 * HOUR),
    back = d.getUTCDay();
  return 'c' + dayTK(t - back * DAY);
}; // shu haftaning yakshanbasi
// v30: arena fanlari musobaqasi — cid + '_<fan>' (masalan c2026-10-11_xoh): oyna o'sha, reyting alohida
export const ctFanSuf = w => {
  const A = arenaOfW(w);
  return A ? '_' + A.id : '';
};
// 29.11.2026 (egasi, DOY-0038): yakshanba chempionati 21:00 da, 30 daqiqa, sovrin TOP-3 ga coin
export const CH_DAY = '2026-11-29';
export const isCh = cid => cid.slice(1, 11) === CH_DAY;
const ctMin = cid => (isCh(cid) ? 30 : CT_MIN);
// chempionat savollari: CH.jh — asosiy cid, CH.dhn — cid_dhn; to'g'ri javob o[0] da (view shunday kutadi)
const chList = cid => (isCh(cid) ? (/_dhn$/.test(cid) ? CH.dhn : cid.length === 11 ? CH.jh : null) : null);
// havola ?hub=chjh|chdhn — talaba qaysi fanni tanlaganidan qat'i nazar o'sha chempionatga kiradi
const chSuf = (b, t) => (isCh(contestId(t)) ? ({ jh: '', dhn: '_dhn' }[b?.fan] ?? null) : null);
export function contestWin(cid) {
  const d0 = Date.parse(cid.slice(1, 11) + (isCh(cid) ? 'T21:00:00Z' : 'T20:00:00Z')) - 5 * HOUR,
    m = isCh(cid) ? 105 : 20; // 29.11: chempionat 22:15 gacha uzaytirildi (egasi 4-poll), shaxsiy vaqt 30 daqiqa (ctMin)
  return { open: d0, close: d0 + m * 60e3, grace: d0 + (m + 2) * 60e3 };
}
const contestQs = cid => pickSet([], 20, cid);
// v16: haftalik format almashadi (o'qituvchi qarori: bir xil bo'lmasin) — ISO hafta raqami w (musobaqa yakshanbasi bo'yicha):
// w%3==0 «Klassik» (20 test savoli), w%3==1 «Tasnif marafoni» (20 ta tasnif kartochkasi), w%3==2 «Aralash duel» (10 duel + 6 tasnif + 2 juftlash).
// Ball har doim 20 dan: test/tasnif — 1 ball; juftlash to'plami (4 juft) — 2 ball = to'g'ri juftlar / 2.
export const CT_FMTS = ['klassik', 'tasnif', 'aralash'];
export function isoWeek(day) {
  const d = new Date(String(day).slice(0, 10) + 'T00:00:00Z'),
    w = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - w);
  return Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY + 1) / 7);
}
export const contestFmt = cid => CT_FMTS[isoWeek(cid.slice(1)) % 3];
const nextCid = t => contestId(t + ((7 - tkDow(t)) % 7) * DAY); // shu kun yoki keyingi yakshanba (e'lonlar uchun)
const G_TS = [],
  G_JF = [],
  G_DU = []; // o'yin banki — barcha mavzulardan, barqaror tartibda
for (const [m, g] of Object.entries(GAMES).sort()) {
  (g.tasnif || []).forEach(set => {
    set.cards.forEach(c => {
      G_TS.push({ ttl: set.title, cats: set.cats, t: c.t, c: c.c, s: c.s });
    });
  });
  (g.juft || []).forEach(j => {
    if (j.pairs?.length === 4) G_JF.push(j);
  });
  (g.duel || []).forEach(d => {
    G_DU.push(d);
  });
}
const fs_ = s => (s ? { s: fmtSrc(s, 'uz') } : {});
const vMc = (q, r) => {
  const v = view(q, r, false);
  v.o.k = 'mc';
  return v;
};
const vTs = (x, r) => {
  const idx = shuffled(
    x.cats.map((_, i) => i),
    r,
  );
  return { o: { k: 'ts', ttl: x.ttl, q: x.t, o: idx.map(i => x.cats[i]), ...fs_(x.s) }, c: idx.indexOf(x.c) };
};
const vDu = (x, r) => {
  const idx = shuffled(
    x.o.map((_, i) => i),
    r,
  );
  return { o: { k: 'mc', q: x.q, o: idx.map(i => x.o[i]), ...fs_(x.s) }, c: idx.indexOf(x.c || 0) };
};
const vJf = (x, r) => {
  const li = shuffled([0, 1, 2, 3], r),
    ri = shuffled([0, 1, 2, 3], r);
  return {
    o: { k: 'jf', ttl: x.title, L: li.map(i => x.pairs[i][0]), R: ri.map(i => x.pairs[i][1]), ...fs_(x.s) },
    c: li.map(i => ri.indexOf(i)),
  };
};
// Musobaqa elementlari: tanlov — cid bo'yicha hammaga bir xil; variantlar/toifalar/juftlar tartibi — talaba bo'yicha (r)
export function contestItems(cid, r, fmt = contestFmt(cid)) {
  const L = chList(cid);
  if (L?.length) return shuffled(L, r).map(q => vMc(q, r));
  const R = rng(cid + ':' + fmt);
  const af = /_([a-z]+)$/.exec(cid);
  if (af) {
    const A = ARENAS.find(a => a.id === af[1]);
    const pool = A ? A.Q.filter(q => ARQ.has(q.id)) : [];
    if (pool.length >= 20)
      return shuffled(pool, R)
        .slice(0, 20)
        .map(q => vMc(q, r));
  } // v30: arena — 20 ta test (klassik)
  if (fmt === 'tasnif')
    return shuffled(G_TS, R)
      .slice(0, 20)
      .map(x => vTs(x, r));
  if (fmt === 'aralash') {
    const du = shuffled(G_DU, R).slice(0, 10),
      ts = shuffled(G_TS, R).slice(0, 6),
      jf = shuffled(G_JF, R).slice(0, 2);
    return [
      ...du.slice(0, 5).map(x => vDu(x, r)),
      ...ts.slice(0, 3).map(x => vTs(x, r)),
      vJf(jf[0], r),
      ...du.slice(5).map(x => vDu(x, r)),
      ...ts.slice(3).map(x => vTs(x, r)),
      vJf(jf[1], r),
    ];
  }
  return contestQs(cid).map(q => vMc(q, r));
}
// Ball: c[i] — son (test/tasnif, 1 ball) yoki massiv (juftlash: har to'g'ri juft 0,5 ball); x — 0 ball elementlar (2-chiqish)
export const ctScore = (c, ans, xs) =>
  c.reduce((s, x, i) => {
    if (xs.has(i)) return s;
    if (Array.isArray(x)) {
      const a = Array.isArray(ans[i]) ? ans[i] : [];
      return s + (x.filter((v, j) => a[j] === v).length * 2) / x.length;
    }
    return s + (ans[i] === x ? 1 : 0);
  }, 0);
const ctPts = c => c.reduce((s, x) => s + (Array.isArray(x) ? 2 : 1), 0);
// Faqat lokal test (TG_API — 127.0.0.1 dagi soxta Telegram): b.tt — server vaqtini «soxtalash»
const tNow = (S, b) => (b && b.tt && /^http:\/\/127\.0\.0\.1[:/]/.test(S.env?.TG_API || '') ? Number(b.tt) : now());

export const PUBLIC_HUB = {
  // Kunlik ish: hammaga bir xil 5 savol (bepul). Javoblar bilan qaytariladi (mashq rejimi)
  async 'kun.get'(S, b) {
    const w = await auth(S, b),
      gr = w?.gr || String(b.gr || ''),
      day = dayTK();
    const A = w ? arenaOfW(w) : arenaOfGr(gr),
      topics = A ? [] : await topicsOf(S, gr),
      r = rng('kun' + day);
    const qs = pickSet(topics, 5, 'kun' + day + (A ? A.id : topics.join('')), A).map(q => view(q, r, true).o);
    const done = w ? await S.get('kd_' + day + '_' + w.pk, 0) : 0;
    return { ok: 1, day, qs, done };
  },
  async 'kun.done'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    const day = dayTK(),
      k = 'kd_' + day + '_' + w.pk;
    if (await S.get(k, 0)) return { ok: 1, dup: 1 };
    const ok = Math.max(0, Math.min(5, Number(b.ok) || 0));
    await S.set(k, 1);
    await addAct(S, w.pk, 5, ok);
    return { ok: 1, ...(await streakOf(S, w.pk)) };
  },
  // Yakka mashqdagi javoblar (streak va reyting uchun) — mijoz to'plab yuboradi
  async 'act.add'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (!rateOk('act:' + w.pk, 30)) return { err: 'slow' };
    let n = Math.max(0, Math.min(50, Number(b.n) || 0)),
      ok = Math.max(0, Math.min(n, Number(b.ok) || 0));
    // 16.11 audit: son mijozdan keladi (savollar mijozda aralashtiriladi — serverda javobni tekshirib bo'lmaydi); shu amal orqali kuniga ≤ ACT_DAY
    if (n) {
      const had = Number(
          (await S.db.prepare('SELECT n FROM act WHERE pk = ? AND day = ?').bind(w.pk, dayTK()).first())?.n || 0,
        ),
        cut = Math.max(0, Math.min(n, ACT_DAY - had));
      if (cut < n) {
        ok = Math.min(ok, cut);
        n = cut;
      }
    }
    if (n) {
      await addAct(S, w.pk, n, ok);
      await noCoinAct(S, w.pk, ok); // 28.11: tekshirilmagan natija coin bermaydi
    }
    return { ok: 1, ...(await streakOf(S, w.pk)) };
  },
  // Men: streak, unvon, nishonlar, haftalik o'rin, referal havolasi
  async 'me.stats'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    // tezlik-v6: mustaqil o'qishlar — bitta db.batch() (bitta borib-kelish); kv kalitlari keshga, premiumOf/S.get ulardan o'qiydi
    const kdk = 'kd_' + dayTK() + '_' + w.pk,
      kk = ['cfg_' + w.gr, 'tp_' + w.pk, 'pkt_' + w.pk, kdk, 'sx_' + w.pk, 'fzd_' + w.pk]; // v33: fzd_ — muzlatilgan kunlar (streakOf)
    const [str, sp, sa, ss, bsr, tgr, refr, kvr] = await S.db.batch([
      streakSql(S, w.pk),
      ...scoreSql(S, w.pk),
      badgeSql(S, w.pk),
      S.db.prepare('SELECT tg FROM tgu WHERE pk = ?').bind(w.pk),
      S.db
        .prepare('SELECT COUNT(*) n, SUM(done) d FROM ref WHERE by_tg = COALESCE((SELECT tg FROM tgu WHERE pk = ?), 0)')
        .bind(w.pk),
      S.db.prepare(`SELECT k, v FROM kv WHERE k IN (${kk.map(() => '?').join(',')})`).bind(...kk),
    ]);
    kk.forEach(k => {
      S.cache.set(k, undefined);
    });
    for (const r of kvr.results) S.put(r.k, r.v);
    const st = await streakOf(S, w.pk, str.results),
      sc = await scoreOf(S, w.pk, [sp.results[0], sa.results[0], ss.results[0]]),
      rk = rankOf(sc.score);
    const [p, all] = await Promise.all([premiumOf(S, w.gr, w.pk), topWeekCached(S)]);
    // 12.11 28-poll: o'rin — odam bo'yicha umumiy reytingda (Telegram akkaunt; hamma fan yig'iladi) — #/reyting dagi o'rin bilan bir xil
    const bs = bsr.results,
      got = await badgeSync(S, w.pk, new Set(bs.map(x => x.b)), sc, st);
    for (const b of got) bs.push({ b, ts: now() });
    const bsAll = await withAplusBadges(S, tgr.results[0]?.tg || w.tg, bs);
    const me = String(w.tg || w.pk),
      fl = all,
      tg = tgr.results[0],
      refs = refr.results[0],
      mine = fl.findIndex(x => x.k === me);
    const gmine = -1; // guruh o'rni endi alohida hisoblanmaydi (guruh — reytingdagi filtr)
    const kd = (await S.get(kdk, 0)) ? 1 : 0; // v14: bugungi kunlik ish bajarilgan (har qurilmada bir xil)
    const sxo = await S.get('sx_' + w.pk, null); // v19: jonli seminarlar tarixi va prestiji
    // v20: «Bu hafta» prestiji serverdan — haftalik faollik (to'g'ri ×2) + shu haftadagi seminar prestiji
    const ws = weekStart(),
      wk =
        2 * (mine >= 0 ? fl[mine].p || 0 : 0) +
        (sxo?.h || []).filter(x => String(x.d) >= ws).reduce((a, x) => a + (x.x || 0), 0);
    return {
      ok: 1,
      ...st,
      kd,
      day: dayTK(),
      score: sc.score,
      xp: sc.xp,
      sx: sc.sx || 0,
      wk,
      sem: (sxo?.h || []).slice(-10).reverse(),
      total: sc.n,
      correct: sc.ok,
      rank: rk,
      prem: p.on ? 1 : 0,
      premUntil: p.until || 0,
      free: p.free ? 1 : 0,
      premGrace: p.grace ? p.graceUntil : 0,
      premTemp: p.temp ? 1 : 0,
      premTrial: p.trial ? 1 : 0,
      badges: bsAll.map(x => ({ b: x.b, name: x.name || BADGES[x.b] || x.b, ts: x.ts })),
      allBadges: BADGES,
      place: mine >= 0 ? mine + 1 : 0,
      gplace: gmine >= 0 ? gmine + 1 : 0,
      ref: tg ? 'https://t.me/' + botName(S.env || {}) + '?startapp=ref_' + refCode(tg.tg) : '',
      refs: { n: refs?.n || 0, done: refs?.d || 0 },
    };
  },
  // v20: «Kunning ishi» Mini App ichida (op: — / clue / acc)
  async 'det.app'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    return detApp(S, w, b);
  },
  async top(S, b) {
    // 12.11 28-poll: standart — bir odam bir qator (hamma fan); fan yoki guruh — filtr
    // 16.11 audit: ochiq amal — 10 daqiqalik kesh (izolyatda) + index.mjs dagi D1 limiti; har chaqiruv haftalik faollikni o'qimaydi
    const gr = String(b.gr || '').slice(0, 12),
      fan = /^[a-z]{2,4}$/.test(String(b.fan || '')) ? String(b.fan) : '',
      ck = weekStart() + '|' + gr + '|' + fan,
      hit = TOPC.get(ck);
    let v = hit && now() - hit.t < 10 * 60e3 ? hit.v : null;
    if (!v) {
      const list = await topWeek(S, gr || null, 20, false, gr ? '' : fan, !gr && !fan);
      v = { week: weekStart(), list: list.map(({ pk, k, ...x }) => ({ ...x, _k: String(k), _pk: pk })) }; // _k/_pk — faqat keshda, javobda yo'q
      if (TOPC.size > 200) TOPC.clear();
      TOPC.set(ck, { t: now(), v });
    }
    // «me» — keshdan keyin, so'rov egasiga qarab (kirmagan bo'lsa — yo'q)
    const w = b.stok || b.pin ? await auth(S, b).catch(() => null) : null,
      me = w ? String(w.tg || w.pk) : '';
    return {
      ok: 1,
      week: v.week,
      list: v.list.map(({ _k, _pk, ...x }) => (w && (_k === me || _pk === w.pk) ? { ...x, me: 1 } : x)),
    };
  },
  // Botdagi quizda xato qilingan (keyin to'g'ri yechilmagan) savollar — Xatolar jildi uchun (Premium)
  async qmist(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (!yoOchiq(await premiumOf(S, w.gr, w.pk), 'f')) return { err: 'premium' };
    if (arenaOfW(w)) return { ok: 1, list: [], bot: botName(S.env || {}) }; // bot quizi — faqat JH savollari
    const u = await S.db.prepare('SELECT tg FROM tgu WHERE pk = ?').bind(w.pk).first();
    if (!u) return { ok: 1, list: [] };
    const ids = await quizMistakes(S, u.tg, 50);
    return {
      ok: 1,
      list: ids
        .map(id => byId.get(id))
        .filter(Boolean)
        .map(q => ({ id: q.id, t: q.t, q: q.q, a: q.o[0], e: q.e })),
      bot: botName(S.env || {}),
    };
  },
  // ---------- Premium: imtihon rejimi (30 savol, 40 daqiqa) ----------
  async 'exam.start'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (!yoOchiq(await premiumOf(S, w.gr, w.pk), 'f')) return { err: 'premium' };
    const A = arenaOfW(w),
      topics = b.all || A ? [] : await topicsOf(S, w.gr),
      id = 'E' + rnd(10),
      r = rng(id);
    const all = A ? arPool(A) : await getQZ(S),
      tp = all.filter(q => !topics.length || topics.includes(q.t)),
      base = tp.length >= 30 ? tp : all; // v32: tahrirlangan bank (getQZ) + ko'rilmaganlar avval
    const pk30 = (await seenOrder(S, w.pk, base, r)).slice(0, 30);
    await seenAdd(
      S,
      w.pk,
      pk30.map(q => q.id),
    );
    const qs = pk30.map(q => view(q, r, false));
    await S.set('ex_' + id, {
      pk: w.pk,
      ids: qs.map(x => x.o.id),
      c: qs.map(x => x.c),
      t0: now(),
      name: w.name,
      gr: w.gr,
    });
    return { ok: 1, id, qs: qs.map(x => x.o), min: EXAM_MIN, t0: now() };
  },
  // v21: imtihon variantlari V1–V10 — butun kurs, qat'iy savollar to'plami (har kimda bir xil); bepul kuniga 1 (freeUse 'v')
  async 'var.start'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    const n = Number(b.n);
    if (!(n >= 1 && n <= VAR_N)) return { err: 'n' };
    if (!rateOk('vs:' + w.pk, 6)) return { err: 'slow' };
    const f = await freeUse(S, w, 'v');
    if (f.err) return f;
    const id = 'E' + rnd(10),
      r = rng(id),
      qs = pickSet([], 30, 'V' + n, arenaOfW(w), QZ0).map(q => view(q, r, false));
    await S.set('ex_' + id, {
      pk: w.pk,
      ids: qs.map(x => x.o.id),
      c: qs.map(x => x.c),
      t0: now(),
      name: w.name,
      gr: w.gr,
      v: n,
    });
    return { ok: 1, id, v: n, qs: qs.map(x => x.o), min: EXAM_MIN, t0: now() };
  },
  async 'exam.finish'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    const k = 'ex_' + String(b.id || ''),
      ex = await S.get(k);
    if (!ex || ex.pk !== w.pk) return { err: 'none' };
    if (ex.done) return { ok: 1, ...ex.res };
    const ans = Array.isArray(b.ans) ? b.ans : [],
      late = now() - ex.t0 > (EXAM_MIN + 5) * 60e3; // 32 daqiqa + 5 daqiqa (uxlagan telefon, sekin tarmoq) — javoblar to'liq baholanadi
    const xo = xMerge({ n: ex.xn || 0, x: ex.xq || [] }, b.xn, -1, b.x, ex.ids.length),
      xs = new Set(xo.x); // v15: chiqishlar — 0 ball savollar
    if (xo.n >= 3 && (ex.xn || 0) < 3) await cheatTell(S, w, 'exam');
    ex.xn = xo.n;
    ex.xq = xo.x;
    const per = {};
    let ok = 0;
    const rev = ex.ids.map((id, i) => {
      const q = qById(id),
        good = !late && !xs.has(i) && ans[i] === ex.c[i];
      if (good) ok++;
      if (q) {
        (per[q.t] = per[q.t] || { n: 0, ok: 0 }).n++;
        if (good) per[q.t].ok++;
      }
      return { id, a: ans[i] ?? null, c: ex.c[i], e: q?.e || '', ...(xs.has(i) ? { x: 1 } : {}) };
    });
    const pct = Math.round((ok * 100) / ex.ids.length),
      grade = pct >= 86 ? 5 : pct >= 71 ? 4 : pct >= 56 ? 3 : 2;
    const res = { score: ok, n: ex.ids.length, pct, grade, per, rev, late: late ? 1 : 0, ms: now() - ex.t0, ex: xo.n };
    ex.done = 1;
    ex.res = res;
    await S.set(k, ex);
    if (ex.v) {
      const vk = 'vb_' + w.pk,
        vb = (await S.get(vk)) || {};
      if (!vb[ex.v] || pct > vb[ex.v]) {
        vb[ex.v] = pct;
        await S.set(vk, vb);
      }
      res.v = ex.v;
    } // v21: variant — eng yaxshi natija
    await addAct(S, w.pk, ex.ids.length, ok);
    if (grade === 5) {
      const u = await S.db.prepare('SELECT tg, lang FROM tgu WHERE pk = ?').bind(w.pk).first();
      await award(S, w.pk, ['exam'], u);
    }
    if (grade >= 4 && !String(w.pk).startsWith('ko_')) {
      const cid = 'X' + rnd(8);
      await S.set('ct_' + cid, {
        name: w.name,
        gr: w.sgr || '',
        kind: 'exam',
        pct,
        grade,
        ts: now(),
        ...(xo.n ? { ex: xo.n } : {}),
      });
      res.cert = cid;
      ex.res = res;
      await S.set(k, ex);
    }
    return { ok: 1, ...res };
  },
  // ---------- Premium: JK kartochkalari ----------
  async cards(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    const A = arenaOfW(w),
      K = A
        ? A.K.map((c, i) => ({ id: A.idp + 'y.' + i, t: c.t, f: c.f, b: c.b, s: c.s || '' }))
        : CARDS.concat(DCARDS); // 11.10: arena talabasiga — o'z fani kartochkalari
    if (!yoOchiq(await premiumOf(S, w.gr, w.pk), 'f'))
      return { err: 'premium', fan: A ? A.id : 'jh', sample: K.slice(0, 3) };
    return { ok: 1, fan: A ? A.id : 'jh', cards: K };
  },
  // Sertifikatni tekshirish (ochiq)
  async 'cert.get'(S, b) {
    const c = await S.get('ct_' + String(b.id || '').replace(/[^A-Za-z0-9]/g, ''));
    return c ? { ok: 1, id: b.id, ...c } : { err: 'none' };
  },

  // ---------- haftalik musobaqa ----------
  async 'contest.get'(S, b) {
    const w = await auth(S, b),
      t = tNow(S, b),
      cid = contestId(t) + (chSuf(b, t) ?? (w ? ctFanSuf(w) : '')),
      win = contestWin(cid),
      fmt = /_[a-z]+$/.test(cid) ? 'klassik' : contestFmt(cid);
    const st = t < win.open ? 'soon' : t <= win.close ? 'open' : 'closed';
    const out = {
      ok: 1,
      cid,
      st,
      open: win.open,
      close: win.close,
      now: t,
      n: chList(cid)?.length || 20,
      ...(chList(cid) ? { title: 'Yakshanba chempionati · ' + (/_dhn$/.test(cid) ? 'DHN' : 'Jinoyat huquqi') } : {}),
      min: ctMin(cid),
      fmt,
      nfmt: /_[a-z]+$/.test(cid) ? 'klassik' : contestFmt(nextCid(t + (st === 'closed' ? DAY : 0))),
    }; // v30: arena fanlarida doim klassik (20 test)   // n — eng yuqori ball; nfmt — navbatdagi musobaqa formati   // now — telefon soati noto'g'ri bo'lsa ham taymer server vaqti bo'yicha
    if (w) {
      const r = await S.db
        .prepare('SELECT score, ms, done, ts, ans FROM cres WHERE cid = ? AND pk = ?')
        .bind(cid, w.pk)
        .first();
      out.my = r ? { score: r.score, ms: r.ms, done: r.done, t0: r.ts, ex: cAns(r.ans).n } : null;
    }
    // S40 (12.12): O'yinlar > Musobaqa kartasi uchun — qatnashishni boshlamasdan holat, ishtirokchilar soni, o'tgan hafta g'oliblari
    if (b.peek) {
      const c = await S.db.prepare('SELECT COUNT(*) AS n FROM cres WHERE cid = ?').bind(cid).first();
      out.cnt = c?.n || 0;
      const oc = contestId(t - 7 * DAY) + (cid.match(/_[a-z]+$/)?.[0] || '');
      const { results } = await S.db
        .prepare('SELECT name, score FROM cres WHERE cid = ? AND done = 1 ORDER BY score DESC, ms ASC LIMIT 3')
        .bind(oc)
        .all();
      out.oldin = results || [];
      return out;
    }
    if (st === 'open' && w && !out.my?.done) {
      const r = rng(cid + w.pk);
      const v = contestItems(cid, r, fmt);
      await S.db
        .prepare('INSERT OR IGNORE INTO cres (cid, pk, name, gr, ans, ts) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(cid, w.pk, w.name, w.sgr || '', JSON.stringify(v.map(x => x.c)), t)
        .run();
      out.qs = v.map(x => x.o);
      out.t0 = out.my?.t0 || t;
      out.ex = out.my?.ex || 0; // v15: shaxsiy 16 daqiqa birinchi ochilgan paytdan
    }
    if (st === 'closed' || out.my?.done) {
      const { results } = await S.db
        .prepare(
          'SELECT name, gr, score, ms, ans FROM cres WHERE cid = ? AND done = 1 ORDER BY score DESC, ms ASC LIMIT 10',
        )
        .bind(cid)
        .all();
      out.top = results.map(({ ans, ...x }) => ({ ...x, ex: cAns(ans).n })); // ⚠ N — testdan chiqishlar (to'g'ri javoblar mijozga bermaydi)
    }
    return out;
  },
  // 18.12 (Sultan 5-punkt): /chempionat sahifasi va bosh sahifa. 18.12 17:06 Sultan: chempionat — har yakshanba 20:00, 90 daqiqa,
  // A+ sertifikat formatida (chemp-hafta.mjs). «Doyse chempioni» — eng oxirgi yopilgan chempionat 1-o'rni (keyingisi aniqlanguncha).
  // Arxivda yangi sertifikat chempionatlari va eski haftalik fanlar musobaqalari (cres) birga, 16 hafta.
  async 'contest.hall'(S, b) {
    const t = tNow(S, b),
      H = chHafta(t),
      st = t < H.open ? 'soon' : 'open';
    const out = {
      ok: 1,
      now: t,
      st,
      cid: H.k,
      open: H.open,
      close: H.close,
      min: CH_SERT.min,
      n: CH_SERT.y1 + CH_SERT.y2 + CH_SERT.o,
      fmt: 'sert',
    };
    if (st === 'open') {
      const c = await S.db.prepare('SELECT COUNT(*) AS n FROM sert_urinish WHERE qonun = ?').bind(H.k).first();
      out.cnt = c?.n || 0;
    } else if (!b.tt) await chempMukofot(S, t).catch(e => console.error('chpz', e?.stack || e));
    const from = dayTK(t - 16 * 7 * DAY),
      { results } = await S.db
        .prepare(
          'SELECT cid, name, gr, score, ms, rk, k FROM (SELECT cid, name, gr, score, ms, ROW_NUMBER() OVER (PARTITION BY cid ORDER BY score DESC, ms ASC) AS rk, COUNT(*) OVER (PARTITION BY cid) AS k FROM cres WHERE done = 1 AND cid >= ?) WHERE rk <= 10 ORDER BY cid DESC, rk',
        )
        .bind('c' + from)
        .all();
    const by = new Map(),
      hafta = d => (by.has(d) || by.set(d, new Map()), by.get(d));
    for (const x of await chTarix(S, from, st === 'open' ? H.k : null)) hafta(x.kun).set(x.cid, x); // sertifikat chempionati — hafta boshida
    for (const r of results || []) {
      const d = r.cid.slice(1, 11),
        fan = r.cid.slice(12) || 'jh',
        W = hafta(d);
      if (!W.has(r.cid))
        W.set(r.cid, {
          cid: r.cid,
          fan,
          nom: fan === 'jh' ? 'Jinoyat huquqi' : ARENA[fan]?.n || fan.toUpperCase(),
          k: r.k,
          n: chList(r.cid)?.length || 20,
          top: [],
        });
      W.get(r.cid).top.push({
        name: r.name || 'Talaba',
        gr: r.gr || '',
        score: Math.round(r.score * 10) / 10,
        ms: r.ms,
      });
    }
    const ustun = x => (x.fan === 'sert' ? 2 : x.fan === 'jh' ? 1 : 0);
    out.weeks = [...by.entries()]
      .sort((a, c) => (a[0] < c[0] ? 1 : -1))
      .map(([d, W]) => ({
        d,
        open: contestWin('c' + d).open,
        list: [...W.values()].map(({ kun, ...x }) => x).sort((a, c) => ustun(c) - ustun(a) || c.k - a.k),
      }));
    const w = out.weeks[0];
    if (w) {
      const m = w.list[0];
      out.champ = { ...m.top[0], n: m.n, k: m.k, d: w.d, fan: m.fan, nom: m.nom };
    }
    // o'z natijasi (ulashish kartochkasi uchun): eng oxirgi tugatgan sertifikat chempionati va o'rni
    const me = b.token || b.stok ? await webWho(S, b).catch(() => null) : null;
    if (me?.tg) {
      const u = await S.db
        .prepare(
          "SELECT qonun, togri, jami, tugadi - ts AS ms FROM sert_urinish WHERE tg = ? AND qonun LIKE 'chemp%' AND tugadi IS NOT NULL ORDER BY ts DESC LIMIT 1",
        )
        .bind(me.tg)
        .first();
      if (u && !(st === 'open' && u.qonun === H.k)) {
        const o = await S.db
          .prepare(
            'SELECT COUNT(*) AS n FROM sert_urinish WHERE qonun = ? AND tugadi IS NOT NULL AND (togri > ? OR (togri = ? AND tugadi - ts < ?))',
          )
          .bind(u.qonun, u.togri, u.togri, u.ms)
          .first();
        out.my = { k: u.qonun, togri: u.togri, jami: u.jami, orin: (o?.n || 0) + 1 };
      } else if (u) out.my = { k: u.qonun, togri: u.togri, jami: u.jami, kutish: 1 };
    }
    return out;
  },
  async 'contest.submit'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    const t = tNow(S, b),
      cid = contestId(t) + (chSuf(b, t) ?? ctFanSuf(w)),
      win = contestWin(cid);
    if (t < win.open || t > win.grace) return { err: 'closed' };
    const r = await S.db.prepare('SELECT * FROM cres WHERE cid = ? AND pk = ?').bind(cid, w.pk).first();
    if (!r) return { err: 'none' };
    if (r.done) return { ok: 1, score: r.score, dup: 1 };
    const a = cAns(r.ans),
      c = a.c,
      ans = Array.isArray(b.ans) ? b.ans : [],
      prev = a.n;
    xMerge(a, b.xn, -1, b.x, c.length);
    const late = t - r.ts > (ctMin(cid) + 2) * 60e3,
      xs = new Set(a.x); // v15: shaxsiy vaqt 16 daqiqa (+2 daqiqa tarmoq uchun)
    const score = late ? 0 : ctScore(c, ans, xs),
      ms = Math.min(t - r.ts, ctMin(cid) * 60e3);
    const u = await S.db
      .prepare('UPDATE cres SET score = ?, ms = ?, done = 1, ans = ? WHERE cid = ? AND pk = ? AND done = 0')
      .bind(score, ms, JSON.stringify(a), cid, w.pk)
      .run();
    if (!u.meta.changes) return { ok: 1, score: r.score, dup: 1 };
    if (a.n >= 3 && prev < 3) await cheatTell(S, w, 'contest');
    const pts = ctPts(c);
    await addAct(S, w.pk, pts, Math.floor(score));
    return { ok: 1, score, n: pts, ms, ex: a.n, ...(late ? { late: 1 } : {}) };
  },

  // ---------- jonli duel (Premium chaqiradi, taklif qilingan do'st — bepul) ----------
  // S39 (13.12): duel chaqiruvida fan tanlash ro'yxati (standart — Jinoyat huquqi)
  async 'duel.fanlar'() {
    return { ok: 1, list: [{ id: 'jh', n: 'Jinoyat huquqi' }, ...ARENAS.map(a => ({ id: a.id, n: a.n }))] };
  },
  async 'duel.new'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (!yoOchiq(await premiumOf(S, w.gr, w.pk), 'f')) return { err: 'premium' };
    if (!rateOk('dn:' + w.pk, 10)) return { err: 'slow' };
    // v30: «qaysi fandan?» (standart — joriy fan). 11.10: faqat talaba yozilgan fan (aks holda — joriy fan)
    const bf = String(b.fan || ''),
      cur = arenaOfW(w),
      A =
        bf && bf !== (cur ? cur.id : 'jh') && (bf === 'jh' || ARENA[bf]) // P65/S39 (13.12): istalgan fan, yozilish shart emas
          ? ARENA[bf] || null
          : cur;
    // Mini App v6: {to: m6.fr dagi do'st id} — faqat o'z do'stiga to'g'ridan-to'g'ri chaqiruv (boshqa odam qo'shila olmaydi: kv dto_<id>)
    let to = null;
    if (b.to != null) {
      const { friendPk } = await import('./mini6.mjs');
      to = await friendPk(S, w, String(b.to).slice(0, 20));
      if (!to) return { err: 'friend' };
    }
    const id = 'D' + rnd(7),
      qs = pickSet([], 10, id, A).map(q => q.id),
      link = 'https://t.me/' + botName(S.env || {}) + '?startapp=duel_' + id;
    // 28.11 (egasi 20-poll): coin stavkasi — chegarasiz; garov yaratishda yechiladi, g'olib 2× (platforma 10%) oladi
    const stake = Math.max(0, Math.floor(Number(b.stake) || 0));
    if (stake) {
      if (await coinBanned(S, w.pk)) return { err: 'ban' };
      if (!(await coinSpend(S, w.pk, stake)).ok) return { err: 'coins', need: stake };
      await S.set('dsk_' + id, stake);
      await coinLog(S, 'stavka', w.pk, stake, '', id);
    }
    await S.db
      .prepare("INSERT INTO duel (id, a, an, qids, st, ts) VALUES (?, ?, ?, ?, 'wait', ?)")
      .bind(id, w.pk, w.name, JSON.stringify(qs), now())
      .run();
    await S.set('dfan_' + id, A?.id || 'jh');
    if (!to) return { ok: 1, id, link, ...(stake ? { stake } : {}) };
    await S.set('dto_' + id, to);
    const u = await S.db.prepare('SELECT tg, lang FROM tgu WHERE pk = ? AND blocked = 0').bind(to).first();
    const { capTakeTg } = await import('./xabarcap.mjs');
    const sent = u && S.env?.OUTBOX && (await capTakeTg(S, u.tg, 'norm')) ? 1 : 0;
    if (sent)
      enqueue(S, [
        {
          m: 'sendMessage',
          p: {
            chat_id: u.tg,
            text:
              {
                ru: '⚔️ ' + w.name + ' вызывает вас на дуэль: 10 вопросов. Вызов действует 24 часа.',
                en: '⚔️ ' + w.name + ' challenges you to a duel: 10 questions. The challenge lasts 24 hours.',
              }[u.lang] || '⚔️ ' + w.name + ' sizni duelga chaqirdi: 10 ta savol. Chaqiruv 24 soat amal qiladi.',
            reply_markup: {
              inline_keyboard: [[{ text: { ru: 'Принять', en: 'Accept' }[u.lang] || 'Qabul qilish', url: link }]],
            },
          },
        },
      ]);
    return { ok: 1, id, link, to: 1, sent };
  },
  async 'duel.join'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    const d = await S.db
      .prepare('SELECT * FROM duel WHERE id = ?')
      .bind(String(b.id || ''))
      .first();
    if (!d) return { err: 'none' };
    if (d.a === w.pk || d.b === w.pk) return { ok: 1, me: d.a === w.pk ? 'a' : 'b' };
    if (d.st === 'cancel') return { err: 'cancel' };
    if (d.b || d.st !== 'wait') return { err: 'busy' };
    if (now() - d.ts > DAY) return { err: 'old' };
    {
      const to = await S.get('dto_' + d.id);
      if (to && to !== w.pk) return { err: 'busy' };
    } // do'stga atalgan chaqiruv
    const ids0 = JSON.parse(d.qids || '[]'),
      DA = ids0.length ? qFan(ids0[0]) : null;
    // P65 (12.12, Sultan): «fan tanlash» darvozasi yo'q — istalgan fan dueliga hamma kira oladi
    // Kecha yaratilgan duel: savollar bazasi yangilangan bo'lsa (id yo'q) — savollar qayta tanlanadi
    const ids = JSON.parse(d.qids || '[]'),
      qids =
        ids.length === 10 && ids.every(id => byId.has(id) || ARQ.has(id))
          ? d.qids
          : JSON.stringify(pickSet([], 10, d.id + 'r', DA).map(q => q.id));
    const stake = Number(await S.get('dsk_' + d.id)) || 0;
    if (stake) {
      if (await coinBanned(S, w.pk)) return { err: 'ban' };
      if (!(await coinSpend(S, w.pk, stake)).ok) return { err: 'coins', need: stake, stake };
    }
    const r = await S.db
      .prepare("UPDATE duel SET b = ?, bn = ?, st = 'run', t0 = ?, qids = ? WHERE id = ? AND b IS NULL")
      .bind(w.pk, w.name, now() + 5000, qids, d.id)
      .run();
    if (!r.meta.changes) {
      if (stake) await giveCoins(S, w.pk, stake);
      return { err: 'busy' };
    }
    if (stake) await coinLog(S, 'stavka', w.pk, stake, d.a, d.id);
    // 28.11 (egasi 20-poll): havola orqali duelga kirgan har yangi odam uchun chaqiruvchiga coin (kuniga 5 tagacha kishi)
    if (!(await S.get('dji_' + d.a + '_' + w.pk))) {
      await S.set('dji_' + d.a + '_' + w.pk, now());
      const { earnCoins } = await import('./v33.mjs');
      const c = await S.db
        .prepare(
          "INSERT INTO kv (k, v) VALUES (?1, '1') ON CONFLICT(k) DO UPDATE SET v = CAST(v AS INTEGER) + 1 WHERE CAST(v AS INTEGER) < 5 RETURNING v",
        )
        .bind('djc_' + dayTK() + '_' + d.a)
        .first();
      if (c) await earnCoins(S, d.a, 10);
    }
    return { ok: 1, me: 'b' };
  },
  // Holat (har 1 soniyada so'raladi): savollar t0 dan keyin beriladi; har savolga 12 soniya (v15: 15 → 12)
  async 'duel.state'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    const d = await S.db
      .prepare('SELECT * FROM duel WHERE id = ?')
      .bind(String(b.id || ''))
      .first();
    if (!d) return { err: 'none' };
    const me = d.a === w.pk ? 'a' : d.b === w.pk ? 'b' : null;
    if (!me) return { err: 'auth' };
    const ap = JSON.parse(d.ap || '[]'),
      bp = JSON.parse(d.bp || '[]'),
      sc = p => p.filter(x => x.ok).length;
    const out = {
      ok: 1,
      me,
      st: d.st,
      a: { name: d.an, n: ap.length, s: sc(ap) },
      b: d.b ? { name: d.bn, n: bp.length, s: sc(bp) } : null,
      t0: d.t0,
      now: now(),
      per: DUEL_PER,
      n: 10,
    };
    const stk = Number(await S.get('dsk_' + d.id)) || 0;
    if (stk) out.stake = stk; // 28.11: coin stavkasi
    if (d.st === 'run' && now() >= d.t0) {
      const ids = JSON.parse(d.qids),
        r = rng(d.id);
      out.qs = ids.map(id => view(qOf(id), r, false).o);
      if (now() > d.t0 + 10 * DUEL_PER * 1e3 + 5000 || (ap.length >= 10 && bp.length >= 10))
        await duelEnd(S, d, ap, bp, out);
    }
    if (d.st === 'end') out.res = duelRes(d, ap, bp);
    if (out.st === 'end') out.elo = await eloOf(S, w.pk);
    return out;
  },
  async 'duel.ans'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    const d = await S.db
      .prepare('SELECT * FROM duel WHERE id = ?')
      .bind(String(b.id || ''))
      .first();
    if (!d || d.st !== 'run' || now() < d.t0) return { err: 'state' };
    const me = d.a === w.pk ? 'a' : d.b === w.pk ? 'b' : null;
    if (!me) return { err: 'auth' };
    const col = me === 'a' ? 'ap' : 'bp',
      prog = JSON.parse(d[col] || '[]'),
      i = Number(b.i);
    if (i !== prog.length || i >= 10) return { ok: 1, dup: 1 };
    const ids = JSON.parse(d.qids),
      r = rng(d.id),
      c = ids.map(id => view(qOf(id), r, false).c);
    const dx = await S.get('dx_' + d.id + '_' + me, null); // v15: 2-chiqishdagi savol — 0 ball
    const ok = b.v === c[i] && !dx?.x?.includes(i) && now() <= d.t0 + (i + 1) * DUEL_PER * 1e3 + 3000;
    prog.push({ ok: ok ? 1 : 0, t: now() - d.t0 });
    await S.db.prepare(`UPDATE duel SET ${col} = ? WHERE id = ?`).bind(JSON.stringify(prog), d.id).run();
    return { ok: 1, right: ok ? 1 : 0, c: c[i] };
  },
  // v14: kutilayotgan duelni bekor qilish (havola endi ishlamaydi)
  async 'duel.cancel'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    const r = await S.db
      .prepare("UPDATE duel SET st = 'cancel' WHERE id = ? AND a = ? AND st = 'wait' AND b IS NULL")
      .bind(String(b.id || ''), w.pk)
      .run();
    if (!r.meta.changes) return { err: 'state' };
    const stake = Number(await S.get('dsk_' + String(b.id || ''))) || 0;
    if (stake) await giveCoins(S, w.pk, stake);
    return { ok: 1 };
  },
  async 'duel.mine'(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    const { results } = await S.db
      .prepare('SELECT id, an, bn, st, ts, a, b FROM duel WHERE (a = ?1 OR b = ?1) ORDER BY ts DESC LIMIT 10')
      .bind(w.pk)
      .all();
    return { ok: 1, list: results.map(x => ({ id: x.id, vs: x.a === w.pk ? x.bn : x.an, st: x.st, ts: x.ts })) };
  },
  // v15 anti-cheat: {kind: exam|contest|duel|kun, id, q — joriy savol indeksi, n — mijozdagi chiqishlar soni}
  async cheat(S, b) {
    const w = await auth(S, b);
    if (!w) return { err: 'auth' };
    if (!rateOk('cx:' + w.pk, 20)) return { err: 'slow' };
    const kind = String(b.kind || ''),
      id = String(b.id || ''),
      q = Number(b.q),
      n = Number(b.n) || 1;
    let o, prev;
    if (kind === 'exam') {
      const k = 'ex_' + id,
        ex = await S.get(k);
      if (!ex || ex.pk !== w.pk) return { err: 'none' };
      if (ex.done) return { ok: 1, n: ex.xn || 0, done: 1 };
      prev = ex.xn || 0;
      o = xMerge({ n: prev, x: ex.xq || [] }, n, q, null, ex.ids.length);
      ex.xn = o.n;
      ex.xq = o.x;
      await S.set(k, ex);
    } else if (kind === 'contest') {
      const cid = contestId(tNow(S, b)),
        r = await S.db.prepare('SELECT ans, done FROM cres WHERE cid = ? AND pk = ?').bind(cid, w.pk).first();
      if (!r) return { err: 'none' };
      const a = cAns(r.ans);
      if (r.done) return { ok: 1, n: a.n, done: 1 };
      prev = a.n;
      o = xMerge(a, n, q, null, a.c.length);
      await S.db
        .prepare('UPDATE cres SET ans = ? WHERE cid = ? AND pk = ? AND done = 0')
        .bind(JSON.stringify(o), cid, w.pk)
        .run();
    } else if (kind === 'duel') {
      const d = await S.db.prepare('SELECT * FROM duel WHERE id = ?').bind(id).first();
      if (!d) return { err: 'none' };
      const me = d.a === w.pk ? 'a' : d.b === w.pk ? 'b' : null;
      if (!me) return { err: 'auth' };
      const k = 'dx_' + d.id + '_' + me;
      o = (await S.get(k, null)) || { n: 0, x: [] };
      prev = o.n;
      xMerge(o, n, q, null, 10);
      await S.set(k, o);
      // 3-chiqish: qolgan savollar javobsiz (0 ball) — o'yinchi uchun duel tugaydi
      if (o.n >= 3 && d.st === 'run') {
        const col = me === 'a' ? 'ap' : 'bp',
          p = JSON.parse(d[col] || '[]'),
          tt = now() - d.t0;
        while (p.length < 10) p.push({ ok: 0, t: tt });
        await S.db.prepare(`UPDATE duel SET ${col} = ? WHERE id = ?`).bind(JSON.stringify(p), d.id).run();
      }
    } else if (kind === 'kun') {
      const k = 'kx_' + dayTK() + '_' + w.pk;
      o = (await S.get(k, null)) || { n: 0, x: [] };
      prev = o.n;
      xMerge(o, n, q, null, 5);
      await S.set(k, o);
    } else return { err: 'kind' };
    if (o.n >= 3 && prev < 3) await cheatTell(S, w, kind);
    return { ok: 1, n: o.n, x: o.x };
  },
};
function duelRes(d, ap, bp) {
  // Durangda — umumiy vaqt: 10 tasiga javob bergan bo'lsa oxirgi javob vaqti, aks holda duel oxiri (120 s) + har javobsiz savolga 12 s
  // (oldin: oxirgi javob vaqti — 5 ta javob berib chiqib ketgan o'yinchi yutib qolardi)
  const s = p => p.filter(x => x.ok).length,
    t = p => (p.length >= 10 ? p[9].t : 10 * DUEL_PER * 1e3 + (10 - p.length) * DUEL_PER * 1e3);
  const sa = s(ap),
    sb = s(bp);
  const win = sa > sb ? 'a' : sb > sa ? 'b' : t(ap) < t(bp) ? 'a' : t(bp) < t(ap) ? 'b' : null;
  return { a: sa, b: sb, win };
}
// duel reytingi (Elo): boshlang'ich 1000, K=24
export function elo(ra, rb, win) {
  const e = 1 / (1 + 10 ** ((rb - ra) / 400)),
    d = Math.round(24 * ((win === 'a' ? 1 : win === 'b' ? 0 : 0.5) - e));
  return [ra + d, rb - d];
}
const eloOf = async (S, pk, fan) => Number(await S.get(fan ? 'elof_' + fan + '_' + pk : 'elo_' + pk)) || 1000;
async function eloUpdate(S, a, b, win, fan) {
  const [ra, rb] = elo(await eloOf(S, a), await eloOf(S, b), win);
  await S.set('elo_' + a, ra);
  await S.set('elo_' + b, rb);
  // fan bo'yicha reyting (Liga → Fan Elo, profil): elof_<fan>_<pk>
  const [fa, fb] = elo(await eloOf(S, a, fan), await eloOf(S, b, fan), win);
  await S.set('elof_' + fan + '_' + a, fa);
  await S.set('elof_' + fan + '_' + b, fb);
}
async function duelEnd(S, d, ap, bp, out) {
  const r = await S.db.prepare("UPDATE duel SET st = 'end' WHERE id = ? AND st = 'run'").bind(d.id).run();
  out.st = 'end';
  out.res = duelRes(d, ap, bp);
  if (!r.meta.changes) return;
  await addAct(S, d.a, ap.length, out.res.a);
  if (d.b) await addAct(S, d.b, bp.length, out.res.b);
  const wpk = out.res.win === 'a' ? d.a : out.res.win === 'b' ? d.b : null;
  if (d.b) await eloUpdate(S, d.a, d.b, out.res.win, (await S.get('dfan_' + d.id)) || 'jh');
  const stake = Number(await S.get('dsk_' + d.id)) || 0;
  if (stake && d.b) {
    if (wpk) {
      const prize = Math.floor(stake * 2 * 0.9);
      await giveCoins(S, wpk, prize);
      await coinLog(S, 'yutuq', wpk, prize, wpk === d.a ? d.b : d.a, d.id);
      out.prize = prize;
    } else {
      await giveCoins(S, d.a, stake);
      await giveCoins(S, d.b, stake);
    }
  }
  if (wpk) {
    const u = await S.db.prepare('SELECT tg, lang FROM tgu WHERE pk = ?').bind(wpk).first();
    await award(S, wpk, ['duel'], u);
  }
}

// ---------- musobaqa e'lonlari va yakunlash (har soatlik cron chaqiradi) ----------
const CT = {
  uz: {
    rem: '⏰ <b>1 soatdan keyin — haftalik musobaqa!</b>\nBugun 20:00 da — <b>{f}</b>: {r}\n16 daqiqa. Sovrin: TOP-10 ga coin. Kirish 20:00 da bot orqali.',
    ann: '🏆 <b>Ertaga 20:00 da — haftalik Doyse musobaqasi!</b>\nBu hafta formati — <b>{f}</b>: {r}\n16 daqiqa · barcha mavzulardan · 20 ball.\nSovrin: TOP-10 ga coin.',
    go: '🏁 <b>Musobaqa boshlandi!</b> Bu hafta — <b>{f}</b>: {r}\nVaqt: 16 daqiqa. Sovrin: TOP-10 ga coin.',
    btn: '🏁 Musobaqaga kirish',
    res: '🏆 <b>Musobaqa yakunlandi</b>\nSiz {i}-o‘rin: {s}/20',
    prize: '\n🎁 Sovg‘a: {d} kun Premium!',
    coins: '\ncoin +{n} coin — Doyse Shop’da sarflang!',
    klassik: 'Klassik',
    tasnif: 'Tasnif marafoni',
    aralash: 'Aralash duel',
    r_klassik: '20 ta test savoli, har biri 1 ball.',
    r_tasnif: '20 ta holat — har birini to‘g‘ri toifaga ajrating, har biri 1 ball.',
    r_aralash: '10 ta test + 6 ta tasnif (1 balldan) + 2 ta juftlash (har to‘g‘ri juft 0,5 ball) = 20 ball.',
  },
  ru: {
    rem: '⏰ <b>Через 1 час — еженедельный турнир!</b>\nСегодня в 20:00 — <b>{f}</b>: {r}\n16 минут. Приз: коины для TOP-10. Вход в 20:00 через бот.',
    ann: '🏆 <b>Завтра в 20:00 — еженедельный турнир Doyse!</b>\nФормат недели — <b>{f}</b>: {r}\n16 минут · по всем темам · 20 баллов.\nПриз: коины для TOP-10.',
    go: '🏁 <b>Турнир начался!</b> На этой неделе — <b>{f}</b>: {r}\nВремя: 16 минут. Приз: коины для TOP-10.',
    btn: '🏁 Войти в турнир',
    res: '🏆 <b>Турнир завершён</b>\nВаше место: {i} — {s}/20',
    prize: '\n🎁 Приз: {d} дней Premium!',
    coins: '\ncoin +{n} коинов — тратьте в Doyse Shop!',
    klassik: 'Классика',
    tasnif: 'Марафон классификации',
    aralash: 'Смешанная дуэль',
    r_klassik: '20 тестовых вопросов, по 1 баллу.',
    r_tasnif: '20 ситуаций — отнесите каждую к верной категории, по 1 баллу.',
    r_aralash:
      '10 тестов + 6 карточек классификации (по 1 баллу) + 2 задания на пары (0,5 балла за верную пару) = 20 баллов.',
  },
  en: {
    rem: '⏰ <b>In 1 hour — the weekly contest!</b>\nToday at 20:00 — <b>{f}</b>: {r}\n16 minutes. Prize: coins for the TOP-10. Join at 20:00 via the bot.',
    ann: "🏆 <b>Tomorrow at 20:00 — the weekly Doyse contest!</b>\nThis week's format — <b>{f}</b>: {r}\n16 minutes · all topics · 20 points.\nPrize: coins for the TOP-10.",
    go: '🏁 <b>The contest has started!</b> This week — <b>{f}</b>: {r}\nTime: 16 minutes. Prize: coins for the TOP-10.',
    btn: '🏁 Join the contest',
    res: '🏆 <b>Contest finished</b>\nYour place: {i} — {s}/20',
    prize: '\n🎁 Prize: {d} days of Premium!',
    coins: '\ncoin +{n} coins — spend them in Doyse Shop!',
    klassik: 'Classic',
    tasnif: 'Sorting marathon',
    aralash: 'Mixed duel',
    r_klassik: '20 multiple-choice questions, 1 point each.',
    r_tasnif: '20 cases — sort each into the right category, 1 point each.',
    r_aralash:
      '10 questions + 6 sorting cards (1 point each) + 2 matching sets (0.5 point per correct pair) = 20 points.',
  },
};
const ct = (L, k, v = {}) => ((CT[L] || CT.uz)[k] || CT.uz[k]).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
const ctf = (L, k, cid) => {
  const f = contestFmt(cid);
  return ct(L, k, { f: ct(L, f), r: ct(L, 'r_' + f) });
}; // e'lon + shu haftaning formati va qoidasi

// 11.10 (egasi): musobaqa ketayotganda hali kirmaganlarga bir martalik qo'shimcha eslatma (bot DM, faqat qatnashmaganlar)
export async function contestNudge(S, t = now()) {
  const env = S.env || {},
    cid = contestId(t),
    w = contestWin(cid);
  if (!env.BOT_TOKEN || !env.OUTBOX) return { err: 'bot' };
  if (t < w.open || t > w.close - 3 * 60e3) return { err: 'time' };
  if (
    (
      await S.db
        .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
        .bind('ct_nudge_' + cid, '1')
        .run()
    ).meta.changes === 0
  )
    return { err: 'done' };
  const left = Math.max(1, Math.round((w.close - t) / 60e3)),
    app = miniUrl(env, '?hub=contest');
  const { results } = await S.db
    .prepare(
      "SELECT u.tg, u.lang FROM tg_user u WHERE u.r = 's' AND u.st = 'ok' AND u.blocked = 0 AND NOT EXISTS (SELECT 1 FROM cres c JOIN mem m ON m.pk = c.pk WHERE m.tg = u.tg AND c.cid >= ? AND c.cid < ?)",
    )
    .bind(cid, cid + '\uffff')
    .all();
  const TX = {
    uz: [
      '⏳ <b>Haftalik musobaqa davom etyapti!</b>\nYopilishiga {n} daqiqa qoldi — hali ulgurasiz. Sovrin: TOP-10 ga coin.',
      '🏁 Musobaqaga kirish',
    ],
    ru: [
      '⏳ <b>Еженедельный турнир идёт!</b>\nДо закрытия {n} мин. — ещё успеете. Приз: коины для TOP-10.',
      '🏁 Войти в турнир',
    ],
    en: [
      '⏳ <b>The weekly contest is on!</b>\n{n} min left — you can still make it. Prize: coins for the TOP-10.',
      '🏁 Join the contest',
    ],
  };
  let n = 0;
  for (const u of results) {
    const L = TX[u.lang] || TX.uz;
    if (
      await capSend(
        S,
        u.tg,
        [msgOf(u.tg, L[0].replace('{n}', left), { inline_keyboard: [[{ text: L[1], web_app: { url: app } }]] })],
        'must',
      )
    )
      n++;
  }
  return { ok: 1, sent: n, of: results.length, left };
}

export async function contestHourly(S, force = null) {
  // 18.12 (Sultan): 20.12 dan yakshanba chempionati — A+ sertifikat formatida (chemp-hafta.mjs); eski fanlar musobaqasi e'lonlari to'xtaydi
  if (!force && now() >= Date.parse('2026-12-19T00:00:00Z')) {
    const out = {};
    try {
      out.el = await chempEloni(S);
      out.pz = await chempMukofot(S);
    } catch (e) {
      console.error('chemp', e?.stack || e);
    }
    return out;
  }
  const env = S.env || {},
    t = now(),
    h = force?.h ?? tkHour(t),
    dow = force?.dow ?? tkDow(t),
    out = {};
  if (!env.BOT_TOKEN || !env.OUTBOX) return out;
  const chats = async () => {
    const { results } = await S.db.prepare('SELECT DISTINCT chat FROM tg_chat').all();
    return results.map(r => r.chat);
  };
  const studs = async () =>
    (await S.db.prepare("SELECT tg, lang FROM tg_user WHERE r = 's' AND st = 'ok' AND blocked = 0").all()).results;
  const app = miniUrl(env, '?hub=contest');
  // guruh chatlarida web_app tugmasi ishlamaydi — bot havolasi: bosgan zahoti botda «Musobaqaga kirish» tugmasi (A+ dagidek bir bosishda kirish)
  const gkb = {
    inline_keyboard: [
      [{ text: '🏁 Musobaqaga kirish', url: 'https://t.me/' + botName(env) + '?startapp=hub_contest' }],
    ],
  };
  const mark = async k =>
    (await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(k, '1').run()).meta.changes > 0;
  const ncid = nextCid(t),
    chT = dayTK(t) === CH_DAY; // chempionat kuni: cron e'lonlari yo'q (egasi o'zi e'lon qiladi), natijalar 22:00 dan
  out.fmt = contestFmt(ncid); // e'lon qilinayotgan yakshanba (shanba — ertangi, yakshanba — bugungi) — format va qoida shu bo'yicha
  // shanba 18:00 — e'lon (guruh chatlari + talabalar)
  if (dow === 6 && h === 18 && (force || (await mark('ct_ann_' + dayTK(t))))) {
    for (const c of await chats()) enqueue(S, [msgOf(c, ctf('uz', 'ann', ncid), gkb)]);
    let n = 0;
    for (const u of await studs()) if (await capSend(S, u.tg, [msgOf(u.tg, ctf(u.lang, 'ann', ncid))], 'promo')) n++; // v32: e'lon — reklama ulushi
    out.ann = n;
  }
  // yakshanba 19:00 — 1 soat qoldi (talabalarga; guruh chatlariga ham)
  if (dow === 0 && h === 19 && !chT && (force || (await mark('ct_rem_' + dayTK(t))))) {
    for (const c of await chats()) enqueue(S, [msgOf(c, ctf('uz', 'rem', ncid), gkb)]);
    let n = 0;
    for (const u of await studs()) if (await capSend(S, u.tg, [msgOf(u.tg, ctf(u.lang, 'rem', ncid))], 'imp')) n++;
    out.rem = n;
  }
  // yakshanba 20:00 — boshlandi
  if (dow === 0 && h === 20 && !chT && (force || (await mark('ct_go_' + dayTK(t))))) {
    for (const c of await chats()) enqueue(S, [msgOf(c, ctf('uz', 'go', ncid), gkb)]);
    let n = 0;
    for (const u of await studs())
      if (
        await capSend(
          S,
          u.tg,
          [
            msgOf(u.tg, ctf(u.lang, 'go', ncid), {
              inline_keyboard: [[{ text: ct(u.lang, 'btn'), web_app: { url: app } }]],
            }),
          ],
          'must',
        )
      )
        n++; // boshlanish xabari limitga qaramay boradi (19:00 eslatma + kechki xabarlar uni to'smasin)
    out.go = n;
  }
  // yakshanba 21:00 — natijalar, sovrinlar
  if (dow === 0 && h >= (chT ? 23 : 21) && h <= 23) {
    out.fin = await contestFinish(S, contestId(t), force);
    for (const A of ARENAS)
      try {
        await contestFinish(S, contestId(t) + '_' + A.id, force, false);
      } catch (e) {
        console.error('ctfin ' + A.id, e?.stack || e);
      }
  } // v30: har fan musobaqasi — sovrin va shaxsiy natija (JH guruh chatlariga e'lon yo'q)   // 21:00 o'tib ketsa — 22/23 da qayta urinish (bir marta: ct_fin_ belgisi)
  return out;
}
export async function contestFinish(S, cid, force, chats = true) {
  const mark = async k =>
    (await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(k, '1').run()).meta.changes > 0;
  if (!force && !(await mark('ct_fin_' + cid))) return { skip: 1 };
  const { results } = await S.db
    .prepare(
      'SELECT c.pk, c.name, c.gr, c.score, c.ms, c.ans, u.tg, u.lang FROM cres c LEFT JOIN tgu u ON u.pk = c.pk WHERE c.cid = ? AND c.done = 1 ORDER BY c.score DESC, c.ms ASC',
    )
    .bind(cid)
    .all();
  // 11.10 gacha: Premium kunlari (v30: arena fanlarida faqat 1-o'ringa) + coin. 18.10 dan (8-poll): Premium yo'q — har fan reytingida TOP-10 ga coin, kamida CT_MINSC ball
  const nw = ctNew(cid),
    prize = nw ? [] : chats ? [30, 14, 7] : [30],
    medal = ['🥇', '🥈', '🥉'],
    won = [];
  for (let i = 0; i < results.length; i++) {
    const r = results[i],
      okSc = nw ? r.score >= CT_MINSC : r.score > 0;
    // sovrin (nishon, eski musobaqada Premium) har talabaga bir marta (force bilan qayta ishga tushirilsa ham qayta berilmaydi)
    if (i < (nw ? 3 : prize.length) && okSc && (await mark('ct_pz_' + cid + '_' + r.pk))) {
      if (!nw) await grantDays(S, r.pk, prize[i], 'contest');
      await award(S, r.pk, ['top3'], r.tg ? { tg: r.tg, lang: r.lang } : null);
    }
    let coins = 0;
    if (okSc && (!isCh(cid) || i < 3))
      try {
        coins = await contestCoins(S, r.pk, i + 1, cid);
      } catch (e) {
        console.error('ctcoins', e?.stack || e);
      } // TOP-10 ga coin ($.ct_<cid> — bir marta)
    if (coins) won.push({ i: i + 1, pk: r.pk, coins });
    if (r.tg)
      enqueue(S, [
        msgOf(
          r.tg,
          ct(r.lang, 'res', { i: i + 1, s: r.score }) +
            (i < prize.length && okSc ? ct(r.lang, 'prize', { d: prize[i] }) : '') +
            (coins ? ct(r.lang, 'coins', { n: coins }) : ''),
        ),
      ]);
  }
  const top = results
    .slice(0, 10)
    .map((r, i) => {
      const x = cAns(r.ans).n;
      return (
        (medal[i] || i + 1 + '.') +
        ' ' +
        esc(r.name) +
        ' (' +
        esc(r.gr) +
        ') — ' +
        r.score +
        '/20' +
        (x ? ' ⚠' + x : '')
      );
    })
    .join('\n');
  if (results.length && chats) {
    const { results: ch } = await S.db.prepare('SELECT DISTINCT chat FROM tg_chat').all();
    for (const c of ch) enqueue(S, [msgOf(c.chat, '🏆 <b>Haftalik musobaqa natijalari</b>\n\n' + top)]);
  }
  return { n: results.length, won };
}
const esc = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);

// 29.11.2026 (egasi, DOY-0038, 4 poll): chempionat e'lonlari — vaqt o'zgargani haqida darhol (kanal + guruhlar),
// asosiy afisha 20:55 da (kanal, guruhlar, Doyse bot talabalari, A+ bot foydalanuvchilari); har biri bir marta (kv belgisi).
// Navbatga hozir qo'yiladi, OUTBOX uni `at` vaqtida yuboradi (_d — boshqa xabarlarni ushlamaydi, _ab — A+ boti nomidan).
const CH_T55 = Date.parse('2026-11-29T15:55:00Z'),
  CH_T21 = Date.parse('2026-11-29T16:00:00Z'),
  CH_KANAL = '-1003824613070', // @huquq_juraev (v33 CHN) — username emas, raqamli id
  CH_L = s => 'https://t.me/doyse_uz_bot?startapp=hub_ch' + s;
export const CH_TIME =
  '⏰ <b>Diqqat: chempionat vaqti o‘zgardi!</b>\n\nBugungi yakshanba chempionati <b>20:00 da emas, 21:00 da</b> boshlanadi — Doyse platformasida.\n\nUch yo‘nalish: ⚖️ Jinoyat huquqi, 🏛 Davlat va huquq nazariyasi hamda 🎓 Huquq milliy sertifikati.\n\nKirish tugmalari <b>20:55 da</b> shu yerda e’lon qilinadi — kuzatib boring!\n\n📢 @huquq_juraev · 🤖 @doyse_uz_bot';
export const CH_ANN =
  '🏆 <b>YAKSHANBA CHEMPIONATI — 5 DAQIQADAN KEYIN!</b>\n\nBugun soat <b>21:00</b> da Doyse platformasida uch yo‘nalishda bilim bellashuvi boshlanadi:\n\n⚖️ <b>Jinoyat huquqi</b> — 30 savol · 30 daqiqa\n🏛 <b>Davlat va huquq nazariyasi</b> — 30 savol · 30 daqiqa\n🎓 <b>Huquq milliy sertifikati</b> — 45 talik rasmiy format · 90 daqiqa\n\n✅ Savollar yangi — chempionat uchun maxsus tuzilgan\n🥇 Har yo‘nalishda TOP-3 g‘olibga coin\n⏱ Har kim bir marta ishlaydi, tezlik ham hisobga olinadi\n\n👇 <b>Yo‘nalishingizni tanlang va 21:00 da birinchilardan bo‘lib boshlang!</b>\n\n📢 @huquq_juraev · 🤖 @doyse_uz_bot';
export const CH_KB = {
  inline_keyboard: [
    [{ text: '⚖️ Jinoyat huquqi — boshlash', url: CH_L('jh') }],
    [{ text: '🏛 Davlat va huquq nazariyasi — boshlash', url: CH_L('dhn') }],
    [{ text: '🎓 Huquq milliy sertifikati — boshlash', url: CH_L('sert') }],
  ],
};
export async function chAnnounce(S, t = now()) {
  const env = S.env || {};
  if (!env.OUTBOX || !env.BOT_TOKEN || t >= CH_T21 || dayTK(t) !== CH_DAY) return null;
  const mark = async k =>
      (await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(k, String(t)).run()).meta.changes > 0,
    chats = (await S.db.prepare('SELECT DISTINCT chat FROM tg_chat').all()).results.map(r => r.chat),
    out = {};
  // kanal alohida belgi bilan (birinchi deployda kanal manzili xato edi — guruh/talabalarga qayta ketmasin)
  if (await mark('ch_kanal_2911')) {
    await enqueue(S, [
      msgOf(CH_KANAL, CH_TIME),
      {
        m: 'sendPhoto',
        p: {
          chat_id: CH_KANAL,
          photo: (env.MINI_URL || 'https://mini.doyse.uz') + '/img/chemp-2911.jpg',
          caption: CH_ANN,
          parse_mode: 'HTML',
          reply_markup: CH_KB,
          _d: 1,
        },
        at: Math.max(t, CH_T55),
      },
    ]);
    out.kanal = 1;
  }
  if (await mark('ch_time_2911')) {
    await enqueue(
      S,
      chats.map(c => msgOf(c, CH_TIME)),
    );
    out.time = chats.length + 1;
  }
  if (await mark('ch_ann_2911')) {
    const at = Math.max(t, CH_T55),
      photo = (env.MINI_URL || 'https://mini.doyse.uz') + '/img/chemp-2911.jpg',
      ph = (c, ab) => ({
        m: 'sendPhoto',
        p: {
          chat_id: c,
          photo,
          caption: CH_ANN,
          parse_mode: 'HTML',
          reply_markup: CH_KB,
          _d: 1,
          ...(ab ? { _ab: 1 } : {}),
        },
        at,
      });
    const st = (
      await S.db.prepare("SELECT tg FROM tg_user WHERE r = 's' AND st = 'ok' AND blocked = 0").all()
    ).results.map(r => Number(r.tg));
    const seen = new Set(st);
    let ap = [];
    if (env.APLUS_BOT_TOKEN)
      try {
        ap = (
          await S.db
            .prepare('SELECT DISTINCT telegram_id t FROM profiles WHERE bot_enabled = 1 AND telegram_id IS NOT NULL')
            .all()
        ).results
          .map(r => Number(r.t))
          .filter(x => x > 0 && !seen.has(x));
      } catch (e) {
        console.error('chAnn ap', e?.stack || e);
      }
    const all = [...[...chats, ...st].map(c => ph(c)), ...ap.map(c => ph(c, 1))];
    for (let i = 0; i < all.length; i += 1000) await enqueue(S, all.slice(i, i + 1000)); // OUTBOX bitta so'rovda 2000 tagacha oladi
    out.ann = { chats: chats.length, st: st.length, ap: ap.length };
  }
  return out;
}

// 29.11 (egasi, 4-poll): «Chempionat boshlandi» — ikkala bot foydalanuvchilariga va kanalga oraliq natijalar (TOP-3 + qatnashchilar) bilan.
// Deploydan keyingi birinchi so'rovda bir marta (kv belgisi), 22:15 dan keyin yuborilmaydi.
const CH_T2215 = Date.parse('2026-11-29T17:45:00Z');
export const CH_GO =
  '🔥 <b>CHEMPIONAT BOSHLANDI — HOZIROQ QO‘SHILING!</b>\n\nDoyse yakshanba chempionati jonli davom etmoqda:\n\n⚖️ <b>Jinoyat huquqi</b> — 22:15 gacha · 30 savol\n🏛 <b>Davlat va huquq nazariyasi</b> — 22:15 gacha · 30 savol\n🎓 <b>Huquq milliy sertifikati</b> — 23:00 gacha · 45 talik\n\n🥇 Har yo‘nalishda TOP-3 g‘olibga coin. Har kim bir marta ishlaydi.\n\n👇 Yo‘nalishni tanlang — test darhol ochiladi.\n\n📢 @huquq_juraev · 🤖 @doyse_uz_bot';
async function chTop(S) {
  const row = async cid => {
    const { results } = await S.db
      .prepare('SELECT name, score FROM cres WHERE cid = ? AND done = 1 ORDER BY score DESC, ms ASC LIMIT 3')
      .bind(cid)
      .all();
    const n = (await S.db.prepare('SELECT COUNT(*) n FROM cres WHERE cid = ?').bind(cid).first())?.n || 0;
    return { top: results.map(r => [r.name, r.score + '/30']), n };
  };
  const sertTop = (
    await S.db
      .prepare(
        "SELECT g.name, u.togri FROM sert_urinish u LEFT JOIN tg_user g ON g.tg = u.tg WHERE u.qonun = 'chemp2911' AND u.tugadi IS NOT NULL ORDER BY u.togri DESC, u.tugadi - u.ts ASC LIMIT 3",
      )
      .all()
  ).results.map(r => [r.name || 'Talaba', r.togri + '/45']);
  const sn = (await S.db.prepare("SELECT COUNT(*) n FROM sert_urinish WHERE qonun = 'chemp2911'").first())?.n || 0;
  return [
    ['⚖️ Jinoyat huquqi', await row('c' + CH_DAY)],
    ['🏛 DHN', await row('c' + CH_DAY + '_dhn')],
    ['🎓 Milliy sertifikat', { top: sertTop, n: sn }],
  ];
}
export async function chGoAnnounce(S, t = now()) {
  const env = S.env || {};
  if (!env.OUTBOX || !env.BOT_TOKEN || t >= CH_T2215 || dayTK(t) !== CH_DAY) return null;
  if (
    !(await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind('ch_go_2911', String(t)).run()).meta
      .changes
  )
    return null;
  const md = ['🥇', '🥈', '🥉'],
    T = await chTop(S),
    res =
      '\n\n📊 <b>Oraliq natijalar</b>\n' +
      T.map(
        ([k, v]) =>
          '\n<b>' +
          k +
          '</b> — ' +
          v.n +
          ' qatnashchi\n' +
          (v.top.length
            ? v.top.map((x, i) => md[i] + ' ' + String(x[0]).replace(/[<>&]/g, '') + ' — ' + x[1]).join('\n')
            : 'natijalar hali yo‘q'),
      ).join('\n'),
    photo = (env.MINI_URL || 'https://mini.doyse.uz') + '/img/chemp-go-2911.jpg?v=2',
    ph = (c, cap, ab) => ({
      m: 'sendPhoto',
      p: { chat_id: c, photo, caption: cap, parse_mode: 'HTML', reply_markup: CH_KB, ...(ab ? { _ab: 1 } : {}) },
    });
  const capK = (CH_GO + res).slice(0, 1024);
  const st = (
    await S.db.prepare("SELECT tg FROM tg_user WHERE r = 's' AND st = 'ok' AND blocked = 0").all()
  ).results.map(r => Number(r.tg));
  const seen = new Set(st);
  let ap = [];
  if (env.APLUS_BOT_TOKEN)
    try {
      ap = (
        await S.db
          .prepare('SELECT DISTINCT telegram_id t FROM profiles WHERE bot_enabled = 1 AND telegram_id IS NOT NULL')
          .all()
      ).results
        .map(r => Number(r.t))
        .filter(x => x > 0 && !seen.has(x));
    } catch (e) {
      console.error('chGo ap', e?.stack || e);
    }
  await enqueue(S, [ph(CH_KANAL, capK)]);
  const all = [...st.map(c => ph(c, CH_GO)), ...ap.map(c => ph(c, CH_GO, 1))];
  for (let i = 0; i < all.length; i += 1000) await enqueue(S, all.slice(i, i + 1000));
  return { st: st.length, ap: ap.length };
}

// 29.11 (egasi): sertifikat chempionati TOP-3 ga coin (100/90/80, contestCoins — bir marta), 23:03 dan keyin birinchi so'rovda yoki 23:30 cron
export async function chSertAward(S, t = now()) {
  if (t < Date.parse('2026-11-29T18:03:00Z') || t > Date.parse('2026-12-01T00:00:00Z')) return null;
  if (
    !(await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind('ch_sert_pz', String(t)).run()).meta
      .changes
  )
    return null;
  const { results } = await S.db
    .prepare(
      "SELECT u.tg, g.pk, g.lang, g.name, u.togri FROM sert_urinish u JOIN tg_user g ON g.tg = u.tg WHERE u.qonun = 'chemp2911' AND u.tugadi IS NOT NULL AND u.tugadi <= ? AND g.pk IS NOT NULL ORDER BY u.togri DESC, u.tugadi - u.ts ASC LIMIT 3",
    )
    .bind(Date.parse('2026-11-29T18:02:00Z'))
    .all();
  const out = [];
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    let n = 0;
    try {
      n = await contestCoins(S, r.pk, i + 1, 'c' + CH_DAY + '_sert');
    } catch (e) {
      console.error('chSert', e?.stack || e);
    }
    out.push([r.name, r.togri, n]);
    if (n && r.tg)
      enqueue(S, [
        msgOf(
          r.tg,
          '🏆 <b>Tabriklaymiz!</b> Huquq milliy sertifikati chempionatida <b>' +
            (i + 1) +
            '-o‘rin</b> (' +
            r.togri +
            '/45). Hisobingizga <b>' +
            n +
            ' coin</b> qo‘shildi.',
        ),
      ]);
  }
  console.log('chSertAward', JSON.stringify(out));
  return out;
}
