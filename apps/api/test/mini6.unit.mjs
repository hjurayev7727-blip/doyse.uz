// Mini App v6 backend (src/mini6.mjs, 16.11): tarif chegaralari, bepul kunlik limit, m6.tq.done tekshiruvi, jokerlar, VIP.
// Haqiqiy SQL (node:sqlite, schema.sql) + asl Store: node --import ./test/_cfstub.mjs test/mini6.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { sha } from '../src/util.mjs';
import { PLAN_DEF, premiumOf } from '../src/premium.mjs';
import { PUBLIC_M6, TQ, JK, tierOf, topicPool, shortName, ansOk, sudRemind } from '../src/mini6.mjs';
import { CH_DAY } from '../src/center.mjs';
import { dayTK } from '../src/util.mjs';
import { PUBLIC_V33 } from '../src/v33.mjs';
import { SQ } from '../src/sinov_data.mjs';
import { contestWin } from '../src/center.mjs';
import { cokOf } from '../src/hamyon.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
for (const m of ['migrate_v31.sql'])
  try {
    D.exec(readFileSync(new URL('../' + m, import.meta.url), 'utf8'));
  } catch {}
D.exec(
  'CREATE TABLE IF NOT EXISTS tg_user (tg INTEGER PRIMARY KEY, r TEXT, lang TEXT, phone TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER DEFAULT 0, pk TEXT, gr TEXT, name TEXT)',
);
function stmt(q) {
  const st = D.prepare(q);
  let a = [];
  const o = {
    bind(...x) {
      a = x;
      return o;
    },
    async run() {
      return { meta: { changes: Number(st.run(...a).changes) } };
    },
    async first() {
      return st.get(...a) ?? null;
    },
    async all() {
      return { results: st.all(...a), meta: {} };
    },
  };
  return o;
}
const db = {
  prepare: stmt,
  batch: async list => {
    const r = [];
    for (const s of list) r.push(await s.all());
    return r;
  },
};
const mkS = () => new Store(db, {});
const put = (k, v) => D.prepare('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)').run(k, JSON.stringify(v));
const DAY = 864e5,
  day = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
async function user(tg, name, extra = {}) {
  const pk = 'u:' + tg + ':jh',
    tok = 'tok' + String(tg).padEnd(30, 'x');
  D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run(
    pk,
    tg,
    'jh',
    extra.gr ?? null,
    name,
    Date.now(),
  );
  D.prepare("INSERT INTO tg_user (tg, r, lang, st, pk, blocked) VALUES (?, 's', 'uz', 'ok', ?, 0)").run(tg, pk);
  put('sk_' + (await sha(tok)), { tg, pk, gr: 'MEHMON', name, exp: Date.now() + DAY });
  return { pk, stok: tok };
}
const call = (a, b) => PUBLIC_M6[a](mkS(), b);
const wrong = q => (Array.isArray(q.c) ? [] : Number(q.c) === 0 ? 1 : 0); // ataylab xato javob (a)
const ans = (qs, f = () => true) => qs.map((q, i) => ({ id: q.id, a: f(q, i) ? q.c : wrong(q) }));
let pass = 0;
const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));

// --- VIP: PLAN_DEF va premiumOf ---
ok(PLAN_DEF.vip_price === 49990 && PLAN_DEF.vip_days === 30, 'PLAN_DEF: vip 49 990 / 30 kun');
const F = await user(9001, 'Karimov Ali'),
  P = await user(9002, 'Valiyev Bek'),
  V = await user(9003, 'Toshev Sardor');
D.prepare("INSERT INTO sub (pk, until, trial, src, ts) VALUES (?, ?, 0, 'payme', ?)").run(
  P.pk,
  Date.now() + 10 * DAY,
  Date.now(),
);
put('vip_9003', { until: Date.now() + 20 * DAY, oid: 'Vx' });
ok((await premiumOf(mkS(), 'MEHMON', V.pk)).on === 1, 'VIP → premiumOf.on (barcha Premium eshiklari ochiq)');
ok((await premiumOf(mkS(), 'MEHMON', F.pk)).on === 0, 'bepul → premiumOf.on = 0');
const tiers = await Promise.all([F, P, V].map(async u => (await tierOf(mkS(), { pk: u.pk, gr: 'MEHMON' })).tier));
ok(tiers.join() === 'free,pro,vip', 'tierOf: free/pro/vip — ' + tiers);
const t3 = await call('m6.tier', { stok: V.stok });
ok(
  t3.tier === 'vip' &&
    t3.until > Date.now() &&
    t3.vip.price === 49990 &&
    t3.vip.was === 300000 &&
    Array.isArray(t3.owned),
  'm6.tier VIP: ' + JSON.stringify(t3),
);
ok((await call('m6.tier', {})).err === 'auth', 'anonim — auth');

// --- mavzu testi: tarif chegaralari ---
const pool = topicPool('jh', 'm01');
ok(
  pool.length >= 30 && pool.every(q => q.m === 'm01' && q.c !== undefined && 'iz' in q),
  'm01 banki (38, chiqarilganlarsiz), c va iz bilan — ' + pool.length,
);
ok(
  topicPool('jh', 'zz9').length === 0 &&
    (await call('m6.tq', { stok: F.stok, fan: 'jh', topic: 'zz9' })).qs.length === 0,
  "bank yo'q — qs []",
);
let r = await call('m6.tq', { stok: F.stok, fan: 'jh', topic: 'm01', n: 20 });
ok(r.e === 'cap' && r.cap === TQ.free, 'bepul: n=20 > 10 → cap');
r = await call('m6.tq', { stok: P.stok, fan: 'jh', topic: 'm01', n: 30 });
ok(r.e === 'cap' && r.cap === TQ.pro, 'Premium: n=30 > 20 → cap');
r = await call('m6.tq', { stok: P.stok, fan: 'jh', topic: 'm01', n: 20 });
ok(r.ok && r.qs.length === 20 && r.left === -1, 'Premium: 20 savol, cheksiz');
r = await call('m6.tq', { stok: V.stok, fan: 'jh', topic: 'm01', n: 99 });
ok(r.ok && r.qs.length === pool.length && r.cap === pool.length, 'VIP: mavzudagi hammasi (' + pool.length + ')');
r = await call('m6.tq', { stok: V.stok, fan: 'jh', topic: 'm01', n: 10, types: ['tf'] });
ok(r.ok && r.qs.length > 0 && r.qs.every(q => q.typ === 'tf'), 'types filtri: faqat tf');
// bepul kunlik limit (16.11): YAKUNDA sanaladi — chiqib ketish limitni yemaydi; 3 ta yakun, 4-chisi — limit
const fq = () => call('m6.tq', { stok: F.stok, fan: 'jh', topic: 'm02', n: 5 });
const fdone = q => call('m6.tq.done', { stok: F.stok, fan: 'jh', topic: 'm02', res: ans(q.qs) });
r = await fq();
const r2 = await fq();
ok(r.left === 2 && r2.left === 2, 'bepul: yakunsiz chiqib qayta boshlash limitni yemaydi — ' + [r.left, r2.left]);
const lefts = [];
for (let i = 0; i < 3; i++) lefts.push((await fdone(await fq())).left);
ok(lefts.join() === '2,1,0', 'bepul: yakundan keyin qolgan 2,1,0 — ' + lefts);
r = await fq();
ok(r.e === 'limit' && r.left === 0, 'bepul: 3 ta yakundan keyin — limit');
const B = await user(9005, 'Boboyev Olim'); // ochiq sessiya chegarasi: yakunsiz 6 ta boshlash, 7-chisi — limit
const starts = [];
for (let i = 0; i < TQ.day + TQ.extra + 1; i++)
  starts.push((await call('m6.tq', { stok: B.stok, fan: 'jh', topic: 'm02', n: 5 })).e || 'ok');
ok(
  starts.slice(0, -1).every(x => x === 'ok') && starts.at(-1) === 'limit',
  'bepul: yakunsiz boshlash ' + (TQ.day + TQ.extra) + ' tagacha — ' + starts,
);
const tF = await call('m6.tier', { stok: F.stok });
ok(
  tF.tq.left === 0 && tF.day === TQ.day && tF.pro === TQ.pro && tF.free === TQ.free,
  'm6.tier: bugun qolgani 0; day/pro/free — ' + JSON.stringify({ day: tF.day, pro: tF.pro }),
);
ok(
  Number(D.prepare('SELECT v FROM kv WHERE k = ?').get('m6tq_' + day + '_9001').v) === 3,
  "hisob — Telegram akkaunt bo'yicha (m6tq_<kun>_<tg>)",
);

// 28.11: «boshqalar %» — 20 javobdan keyin, faqat mc/tf
{
  const q0 = (await call('m6.tq', { stok: V.stok, fan: 'jh', topic: 'm01', n: 40, types: ['tf'] })).qs[0];
  ok(q0 && !q0.pc, 'foiz: namuna yetarli bo‘lmasa yo‘q');
  D.prepare('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)').run('qs_jh_' + q0.id, JSON.stringify([15, 5]));
  const q1 = (await call('m6.tq', { stok: V.stok, fan: 'jh', topic: 'm01', n: 40, types: ['tf'] })).qs.find(
    q => q.id === q0.id,
  );
  ok(q1?.pc?.join() === '75,25', 'foiz: variantlar bo‘yicha ' + JSON.stringify(q1?.pc));
  await call('m6.tq.done', { stok: V.stok, fan: 'jh', topic: 'm01', res: [{ id: q0.id, a: 1 }] });
  ok(
    JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get('qs_jh_' + q0.id).v).join() === '15,6',
    'foiz: yakunda sanaladi',
  );
}

// --- m6.tq.done tekshiruvi ---
r = await call('m6.tq', { stok: P.stok, fan: 'jh', topic: 'm03', n: 10 });
const ids = r.qs.map(q => q.id),
  mc = r.qs.find(q => q.typ === 'mc' || q.typ === 'tf');
ok(
  (await call('m6.tq.done', { stok: P.stok, fan: 'jh', topic: 'm04', res: [{ id: ids[0], ok: 1 }] })).e === 'sess',
  'boshqa mavzu — sess',
);
ok(
  (await call('m6.tq.done', { stok: P.stok, fan: 'jh', topic: 'm03', res: [{ id: 'm05a_0', ok: 1 }] })).e === 'bad',
  'berilmagan id — bad',
);
ok(
  (
    await call('m6.tq.done', {
      stok: P.stok,
      fan: 'jh',
      topic: 'm03',
      res: [
        { id: ids[0], ok: 1 },
        { id: ids[0], ok: 1 },
      ],
    })
  ).e === 'bad',
  'takror id — bad',
);
ok(
  (
    await call('m6.tq.done', {
      stok: P.stok,
      fan: 'jh',
      topic: 'm03',
      res: ids.concat(ids[0]).map(id => ({ id, ok: 1 })),
    })
  ).e === 'bad',
  'res > n — bad',
);
const res = ans(r.qs, q => q.id !== mc?.id);
const q03 = r.qs;
r = await call('m6.tq.done', { stok: P.stok, fan: 'jh', topic: 'm03', res });
ok(
  r.ok && r.pct === (mc ? 90 : 100) && r.xp === 2 * r.right && r.coin >= r.right,
  'yakun (server baholadi): ' + JSON.stringify({ ...r, res: undefined }),
);
ok(
  ansOk([0, 2], [2, 0]) &&
    !ansOk([0, 2], [0]) &&
    ansOk(3, 3) &&
    ansOk(12.5, '12,5') &&
    !ansOk(1, -1) &&
    !ansOk(0, undefined) &&
    !ansOk(0, ''),
  'ansOk: multi, num, timeout, javobsiz',
);
const cheat = await call('m6.tq', { stok: P.stok, fan: 'jh', topic: 'm04', n: 5 });
const ch = await call('m6.tq.done', {
  stok: P.stok,
  fan: 'jh',
  topic: 'm04',
  res: cheat.qs.map(q => ({ id: q.id, ok: 1 })),
});
ok(
  ch.ok && ch.right === 0 && ch.xp === 0,
  "mijoz «ok: 1» yuborsa ham — javobsiz 0 to'g'ri: " + JSON.stringify({ right: ch.right, xp: ch.xp }),
);
ok(
  (await call('m6.tq.done', { stok: P.stok, fan: 'jh', topic: 'm03', res })).e === 'nosess',
  'qayta yuborish — nosess (bir marta)',
);
const act = D.prepare('SELECT n, ok FROM act WHERE pk = ?').get(P.pk);
ok(act.n === 15 && act.ok === r.right, 'faollik act (10 + 5 javobsiz): ' + JSON.stringify(act));
const lt = JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get('lt_' + P.pk).v);
ok(lt.m03?.[0] === 10, 'zaif mavzular (lt_, nz.my): ' + JSON.stringify(lt));
if (mc) {
  const xk = JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get('xk_' + P.pk)?.v || '{}');
  ok(xk['q6:' + mc.id]?.[0] === 0, 'xato Xato kitobiga q6: bilan: ' + JSON.stringify(xk));
  const due = await PUBLIC_V33['xk.due'](mkS(), { stok: P.stok, tt: 0 });
  ok(due.ok && due.total >= 1, "xk.due kitobni ko'radi (muddati ertaga): total " + due.total);
}

// --- m6.topics: har fan uchun mavzular xaritasi (bank kodda) ---
const tj = await call('m6.topics', { fan: 'jh' });
ok(
  tj.ok &&
    tj.fan === 'jh' &&
    tj.list.length === 15 &&
    tj.list[0].id === 'm01' &&
    tj.list[0].name.length > 5 &&
    tj.list.every(t => t.cnt >= 30 && t.ty.includes('mc')),
  'm6.topics jh: 15 mavzu — ' + JSON.stringify(tj.list[0]),
);
const td = await call('m6.topics', { fan: 'dhn' });
ok(
  td.ok && td.list.length === 15 && td.list.every(t => t.cnt > 0 && t.ty.every(y => y === 'mc' || y === 'tf')),
  'm6.topics dhn: 15 mavzu, faqat mc/tf — ' + JSON.stringify(td.list[0]),
);
const ts = await call('m6.topics', { fan: 'shh' });
ok(
  ts.list.length === 10 && ts.list[0].id === 'S01' && ts.list[0].cnt === 10,
  "m6.topics shh: 10 mavzu, S01 da 10 savol (19.11 to'ldirildi) — " + JSON.stringify(ts.list[0]),
);
ok(
  (await call('m6.topics', { fan: 'yoq' })).err === 'auth' && (await call('m6.topics', { stok: P.stok })).fan === 'jh',
  "m6.topics: noma'lum fan — joriy fan (auth bilan)",
);
r = await call('m6.tq', { stok: P.stok, fan: 'dht', topic: 'b01', n: 6 });
ok(
  r.ok &&
    r.qs.length === 6 &&
    r.qs.every(q => (q.typ === 'mc' || q.typ === 'tf') && q.o.length >= 2 && q.c !== undefined),
  'm6.tq arena (dht b01): 6 savol mc/tf — ' + r.qs.map(q => q.typ),
);
// --- bir nechta mavzuli to'plam («O'zingiz uchun dars») ---
r = await call('m6.tq', { stok: P.stok, fan: 'jh', topics: ['m05', 'm06'], n: 12 });
const cntBy = r.qs.reduce((a, q) => ((a[q.m] = (a[q.m] || 0) + 1), a), {});
ok(
  r.ok && r.qs.length === 12 && cntBy.m05 === 6 && cntBy.m06 === 6 && r.topics.join() === 'm05,m06',
  'multi: 12 savol, 6 + 6 — ' + JSON.stringify(cntBy),
);
ok(
  (await call('m6.tq.done', { stok: P.stok, fan: 'jh', topic: 'm05', res: [{ id: r.qs[0].id, ok: 1 }] })).e === 'sess',
  'multi: bitta mavzu bilan yakun — sess',
);
const mres = ans(r.qs, q => q.m === 'm05');
const md = await call('m6.tq.done', { stok: P.stok, fan: 'jh', topics: ['m06', 'm05'], res: mres });
ok(
  md.ok && md.tp.m05 === 100 && md.tp.m06 === 0 && md.pct === 50,
  "multi yakun: har savol o'z mavzusiga — " + JSON.stringify(md.tp),
);
const lt2 = JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get('lt_' + P.pk).v);
ok(
  lt2.m05?.[0] === 6 && lt2.m05?.[1] === 6 && lt2.m06?.[0] === 6 && lt2.m06?.[1] === 0,
  'multi: lt_ ikkala mavzuga — ' + JSON.stringify({ m05: lt2.m05, m06: lt2.m06 }),
);
r = await call('m6.tq', { stok: P.stok, fan: 'dhn', topics: ['d01', 'd02'], n: 10, types: ['multi'] });
ok(
  r.ok && r.qs.length === 10 && r.qs.every(q => q.typ === 'mc' || q.typ === 'tf'),
  "multi: bankda yo'q tur — bankdagi turlar (arena)",
);
r = await call('m6.tq', { stok: V.stok, fan: 'dht', topics: ['b01', 'b02'], n: 999 });
ok(r.ok && r.qs.length === 20 && r.cap === 20, "multi VIP: to'plamdagi hammasi (20)");
r = await call('m6.tq', { stok: P.stok, fan: 'jh', topics: ['m07', 'm08'], n: 30 });
ok(r.e === 'cap' && r.cap === TQ.pro, 'multi Premium: 30 > 20 → cap');

// --- «O'zingizni sinab ko'ring» (JH 500: s001–s300 + s301–s500) ---
ok(
  SQ.length === 500 &&
    new Set(SQ.map(q => q.id)).size === 500 &&
    SQ[0].id === 's001' &&
    SQ[299].id === 's300' &&
    SQ[499].id === 's500' &&
    new Set(SQ.map(q => q.q)).size === 500 &&
    SQ.every(
      q => q.o.length === 4 && q.c >= 0 && q.c < 4 && ['o', 'or', 'q'].includes(q.lv) && q.bo >= 1 && q.bo <= 10,
    ),
  'sinov banki: 300, s001…, 4 variant, lv/bo',
);
const LV3 = { o: 0, or: 1, q: 2 },
  ordered = qs => qs.every((q, i) => !i || LV3[qs[i - 1].lv] <= LV3[q.lv]);
const sf = await call('m6.sinov', { stok: F.stok, n: 50 }),
  sf2 = await call('m6.sinov', { stok: F.stok, n: 'all' });
ok(
  sf.sample === true &&
    sf.n === 5 &&
    sf.qs.map(q => q.id).join() === sf2.qs.map(q => q.id).join() &&
    sf.qs.every(q => q.lv === 'o') &&
    new Set(sf.qs.map(q => q.bo)).size === 5,
  'bepul: n ga qaramay bir xil 5 ta oson namuna — ' + sf.qs.map(q => q.id),
);
const okAns = q => q.o[q.c] === SQ.find(x => x.id === q.id).o[SQ.find(x => x.id === q.id).c];
ok(sf.qs.every(okAns) && sf.qs.some(q => q.c !== 0), "variantlar aralashgan, c to'g'ri variantga ishora qiladi");
const sfd = await call('m6.sinov.done', { stok: F.stok, res: ans(sf2.qs, (q, i) => i < 4) });
ok(
  sfd.ok &&
    sfd.sample &&
    sfd.xp === 0 &&
    sfd.coin === 0 &&
    sfd.pct === 80 &&
    sfd.byLvl.oson === 80 &&
    sfd.byLvl.qiyin === null,
  "namuna yakuni: xp/tanga yo'q, 80% — " + JSON.stringify(sfd),
);
ok(
  (await call('m6.sinov', { stok: P.stok, n: 'all' })).e === 'tier' &&
    (await call('m6.sinov', { stok: P.stok, n: 25 })).e === 'n',
  'Premium: all — tier, 25 — n',
);
for (const n of [20, 30, 50]) {
  const x = await call('m6.sinov', { stok: P.stok, n });
  const lv = x.qs.reduce((a, q) => ((a[q.lv] = (a[q.lv] || 0) + 1), a), {}),
    cat = x.qs.reduce((a, q) => ((a[q.lv + q.bo] = (a[q.lv + q.bo] || 0) + 1), a), {}),
    cv = Object.values(cat);
  ok(
    x.ok &&
      !x.sample &&
      x.qs.length === n &&
      new Set(x.qs.map(q => q.id)).size === n &&
      ordered(x.qs) &&
      Math.max(...Object.values(lv)) - Math.min(...Object.values(lv)) <= 1 &&
      Math.max(...cv) - Math.min(...cv) <= 1 &&
      x.qs.every(okAns),
    `Premium ${n}: teng ulush (daraja ${JSON.stringify(lv)}, toifa ${Math.min(...cv)}–${Math.max(...cv)}), Oson → Qiyin`,
  );
}
const sv = await call('m6.sinov', { stok: V.stok, n: 'all' });
ok(
  sv.ok &&
    sv.qs.length === 500 &&
    new Set(sv.qs.map(q => q.id)).size === 500 &&
    ordered(sv.qs) &&
    sv.qs[0].lv === 'o' &&
    sv.qs[499].lv === 'q',
  'VIP: hammasi (500), tartib bilan',
);
const svr = ans(sv.qs, q => q.lv === 'o');
ok((await call('m6.sinov.done', { stok: V.stok, res: svr.concat(svr[0]) })).e === 'bad', 'sinov.done: takror id — bad');
const svd = await call('m6.sinov.done', { stok: V.stok, res: svr });
const nO = SQ.filter(q => q.lv === 'o').length,
  b1 = SQ.filter(q => q.bo === 1),
  pO = Math.round((nO * 100) / SQ.length);
ok(
  svd.ok &&
    svd.n === 500 &&
    svd.right === nO &&
    svd.pct === pO &&
    svd.byLvl.oson === 100 &&
    svd.byLvl.orta === 0 &&
    svd.byLvl.qiyin === 0 &&
    Object.keys(svd.byBo).length === 10 &&
    svd.byBo['1'] === Math.round((b1.filter(q => q.lv === 'o').length * 100) / b1.length) &&
    svd.xp === 2 * nO &&
    svd.coin === nO + TQ.bonus &&
    svd.best.pct === pO,
  'sinov.done: hisob — ' + JSON.stringify({ ...svd, byBo: undefined }),
);
ok((await call('m6.sinov.done', { stok: V.stok, res: svr })).e === 'nosess', 'sinov.done: bir marta');
const sv2 = await call('m6.sinov', { stok: V.stok, n: 20 });
ok(sv2.best?.pct === pO, 'eng yaxshi natija saqlangan');
await call('m6.sinov.done', { stok: V.stok, res: ans(sv2.qs, () => false) });
ok(
  JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get('m6svb_' + V.pk).v).pct === pO,
  'yomonroq natija eng yaxshisini almashtirmaydi',
);

const bon = [];
for (let i = 0; i < 4; i++) {
  const q = await call('m6.tq', { stok: V.stok, fan: 'jh', topic: 'm06', n: 5 });
  const d = await call('m6.tq.done', { stok: V.stok, fan: 'jh', topic: 'm06', res: ans(q.qs) });
  bon.push(d.coin - d.right);
}
ok(
  bon.join() === '5,5,5,0' &&
    Number(D.prepare('SELECT v FROM kv WHERE k = ?').get('m6bn_' + day + '_9003').v) === TQ.bday,
  'yakun bonusi kuniga ' + TQ.bday + ' marta (2 tasi sinovda) — ' + bon,
);
ok(
  (await call('m6.duel.n', { stok: F.stok })).n >= 0 && (await call('m6.duel.n', {})).err === 'auth',
  'm6.duel.n: son, anonim — auth',
);

// --- Blits vaqti savollar hajmiga qarab (modes.mjs blitzSec): 25 / 30 / 45 ---
{
  const { blitzSec } = await import('../src/modes.mjs'),
    mk = len =>
      Array.from({ length: 10 }, () => ({
        q: 'x'.repeat(len - 40),
        o: ['aaaaaaaaaa', 'bbbbbbbbbb', 'cccccccccc', 'dddddddddd'],
      }));
  ok(
    blitzSec(mk(150)) === 25 &&
      blitzSec(mk(200)) === 25 &&
      blitzSec(mk(210)) === 30 &&
      blitzSec(mk(220)) === 30 &&
      blitzSec(mk(221)) === 45 &&
      blitzSec(mk(300)) === 45,
    'blitzSec: ≤2000 → 25, ≤2200 → 30, ko‘p → 45',
  );
}

// --- jokerlar ---
D.prepare("INSERT INTO act (pk, day, n, ok) VALUES (?, '2026-01-01', 100, 100)").run(F.pk);
put('w3t_9001', {
  o0: Number(D.prepare(`SELECT ${cokOf('(?)')} c`).get(F.pk).c), // 28.11: hamyon offseti — tanga birligida (hamyon.mjs COIN_RULE)
  b: 40,
  s: 0,
  xs: 0,
  fz: 0,
  h5: 0,
  hn: 0,
  own: {},
  pks: { [F.pk]: 1 },
}); // 40 tanga
r = await call('m6.jk', { stok: F.stok, kind: '50' });
ok(r.ok && r.coin === 20, '50/50: 40 → 20 tanga — ' + JSON.stringify(r));
r = await call('m6.jk', { stok: F.stok, kind: 'mod' });
ok(r.e === 'coin' && r.coin === 20 && r.need === JK.mod, 'mod 30 > 20 — coin');
ok((await call('m6.jk', { stok: F.stok, kind: 'x' })).e === 'kind', "noma'lum joker — kind");
const par = await Promise.all([1, 2].map(() => call('m6.jk', { stok: F.stok, kind: '50' })));
ok(par.filter(x => x.ok).length === 1, 'parallel ikki joker, 20 tanga — faqat bittasi: ' + JSON.stringify(par));

// --- yordamchilar ---
ok(
  JSON.stringify(shortName('Karimov Ali Valiyevich')) === JSON.stringify({ name: 'Valiyevich K.', ini: 'VK' }) &&
    shortName('Ali').name === 'Ali',
  'shortName',
);
const ml = await call('m6.ml.save', { stok: F.stok, name: 'Dars', topics: ['m01'], types: ['mc'], n: 10 });
ok(ml.e === 'pro', "«O'zingiz uchun dars» — bepulga pro");
ok(
  (await call('m6.ml.save', { stok: P.stok, name: 'Dars', topics: ['m01'], types: ['mc'], n: 10 })).list.length === 1,
  'Premium — saqlandi',
);
ok(
  (
    await call('m6.ml.save', { stok: P.stok, name: 'Shartnoma', topics: ['S01', 'S02'], types: ['vik'], n: 10 })
  ).list[1]?.topics.join() === 'S01,S02',
  'arena mavzu kodi katta harf bilan (S01) — saqlandi',
);
const cal = await call('m6.cal', { stok: P.stok });
ok(cal.days.length === 84 && cal.days[83] === 27, 'm6.cal: 84 kun, bugun 10 + 5 + 12 (multi)');

// --- duel, do'stlar, reyting, Sud zali, guruh (tutun testi) ---
const d1 = await call('m6.duel.rand', { stok: P.stok });
ok(
  d1.ok && d1.qs.length === 10 && d1.opp?.bot === 1 && d1.opp.name === 'Doysecha' && !('pk' in d1.opp),
  "duel: havza bo'sh — faqat «Doysecha», 10 savol",
);
const d1d = await call('m6.duel.rand.done', { stok: P.stok, id: d1.id, ans: d1.qs.map(q => q.c) });
ok(
  d1d.ok && d1d.me === 10 && d1d.win === 1 && d1d.coin === 10,
  "duel: server baholadi, g'alaba +10 — " + JSON.stringify(d1d),
);
ok((await call('m6.duel.rand.done', { stok: P.stok, id: d1.id, ok: 10 })).e === 'nosess', 'duel: qayta yakun — nosess');
const d2 = await call('m6.duel.rand', { stok: V.stok });
ok(
  d2.opp.name === 'Bek V.' && d2.opp.ok === 10 && !d2.opp.bot,
  'duel: havzadan real raqib («Ism F.»): ' + JSON.stringify(d2.opp),
);
const dF = await call('m6.duel.rand', { stok: F.stok }),
  dFd = await call('m6.duel.rand.done', { stok: F.stok, id: dF.id, ok: 10 });
ok(dFd.ok && dFd.me === 0 && dFd.win === 0, 'duel: mijozning «ok: 10» soni qabul qilinmaydi — ' + JSON.stringify(dFd));
const dpool = JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get('m6dp_jh').v);
ok(
  dpool.length === 2 && dpool.map(x => x.pk).join() === [P.pk, F.pk].join() && dpool[1].ok === 0,
  'duel havzasi (atomar json): tartib va qiymat — ' + dpool.map(x => x.name),
);
ok((await call('m6.fr', { stok: P.stok })).list.length === 0, "do'stlar: yo'q — []");
D.prepare("INSERT INTO duel (id, a, b, qids, ts) VALUES ('dz1', ?, ?, '[]', ?)").run(V.pk, F.pk, Date.now());
const fr = await call('m6.fr', { stok: V.stok });
ok(
  fr.list.length === 1 && fr.list[0].name === 'Ali K.' && !('pk' in fr.list[0]),
  "do'stlar: faqat «Ism F.» — " + JSON.stringify(fr.list),
);
const nr = await call('m6.near', { stok: P.stok });
ok(nr.ok && nr.place >= 1 && nr.near.some(x => x.me) && Array.isArray(nr.top3), 'm6.near: ' + JSON.stringify(nr));
const sd = await call('m6.sud.join', { stok: P.stok });
ok(sd.joined === 1 && sd.rem === 1 && sd.n === 1 && sd.faces[0] === 'BV', 'Sud zali: yozildi (eslatma ham yoqildi)');
let sr = await call('m6.sud.remind', { stok: P.stok, on: 0 });
ok(sr.joined === 1 && sr.rem === 0, "Sud zali: eslatmani o'chirish ro'yxatdan chiqarmaydi");
ok((await call('m6.sud.join', { stok: P.stok })).joined === 0, 'Sud zali: bekor');
sr = await call('m6.sud.remind', { stok: F.stok, on: 1 });
ok(sr.joined === 0 && sr.rem === 1 && sr.n === 0, "Sud zali: faqat eslatma — ro'yxatga yozilmaydi");
await Promise.all([V, F].map(u => call('m6.sud.join', { stok: u.stok, on: 1 })));
ok((await call('m6.sud', { stok: V.stok })).n === 2, 'Sud zali: parallel yozilish — ikkalasi ham qoldi (atomar)');
const sent = [],
  cid = sd.cid,
  open = contestWin(cid).open; // 29.11 chempionati 21:00 da — vaqt contestWin dan
const env = {
  BOT_TOKEN: 'x',
  OUTBOX: {
    idFromName: () => 0,
    get: () => ({
      fetch: async (u, o) => {
        sent.push(...JSON.parse(o.body).items);
        return new Response('{}');
      },
    }),
  },
};
const Sr = new Store(db, env, { waitUntil: p => p });
ok((await sudRemind(Sr, open - 2 * 3600e3)) === 0, "eslatma: 2 soat oldin — yo'q");
const nR = await sudRemind(Sr, open - 3600e3);
await new Promise(r => setTimeout(r, 400));
// 29.11 (DOY-0038): chempionat kuni cron e'lonlari ataylab o'chiq — o'sha kuni eslatma 0 ta bo'lishi to'g'ri
const chKun = dayTK(open) === CH_DAY;
ok(
  chKun ? nR === 0 && sent.length === 0 :
  nR === 2 &&
    sent.length === 2 &&
    sent.every(x => /Sud zali/.test(x.p.text) && x.p.reply_markup.inline_keyboard[0][0].web_app),
  "eslatma: 1 soat oldin — eslatma so'raganlarga (F, V) — " + nR,
);
ok((await sudRemind(Sr, open - 3000e3)) === 0, 'eslatma: bir marta');
ok((await call('m6.grp', { stok: P.stok })).grp === null, "guruh kartasi: 103–105 a'zosi emas — null");
const G = await user(9004, 'Aliyev Vali', { gr: '103' });
const gc = await call('m6.grp', { stok: G.stok });
ok(
  gc.grp?.gid === '103' && gc.grp.n === 1 && Array.isArray(gc.grp.days) && gc.grp.next === null,
  "103 a'zosi: " + JSON.stringify(gc),
);

// --- VIP xaridi: ochiq buyurtma qayta beriladi, qaytish — Mini App (startapp=paid_) ---
put('plan', { payme: true });
const Sp = () => new Store(db, { PAYME_MERCHANT_ID: 'mid', PAYME_LIVE: '1', BOT_USERNAME: 'doyse_uz_bot' });
const v1 = await PUBLIC_M6['m6.vip.buy'](Sp(), { stok: F.stok }),
  v2 = await PUBLIC_M6['m6.vip.buy'](Sp(), { stok: F.stok });
const back = v1.url ? atob(v1.url.split('/').pop()) : '';
ok(
  v1.ok &&
    v2.id === v1.id &&
    v2.url === v1.url &&
    Number(D.prepare("SELECT COUNT(*) n FROM pay WHERE gr = 'vip' AND pk = 'tg:9001'").get().n) === 1,
  "vip.buy: ikkinchi bosish — o'sha buyurtma, yangi pay qatori yo'q",
);
ok(back.endsWith('c=https://t.me/doyse_uz_bot?startapp=paid_' + v1.id), 'vip.buy: qaytish Mini App ga — ' + back);
D.prepare("UPDATE pay SET status = 'paid' WHERE id = ?").run(v1.id);
ok(
  (await PUBLIC_M6['m6.vip.buy'](Sp(), { stok: F.stok })).id !== v1.id,
  "vip.buy: to'langan buyurtma qayta berilmaydi",
);

console.log(bad.length ? 'YIQILDI:\n - ' + bad.join('\n - ') : `mini6.unit: ${pass}/${pass} OK`);
process.exit(bad.length ? 1 : 0);
