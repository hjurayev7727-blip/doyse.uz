// Mini App v6 backend (src/mini6.mjs, 16.11): tarif chegaralari, bepul kunlik limit, m6.tq.done tekshiruvi, jokerlar, VIP.
// Haqiqiy SQL (node:sqlite, schema.sql) + asl Store: node --import ./test/_cfstub.mjs test/mini6.unit.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Store } from '../src/store.mjs';
import { sha } from '../src/util.mjs';
import { PLAN_DEF, premiumOf } from '../src/premium.mjs';
import { PUBLIC_M6, TQ, JK, tierOf, topicPool, shortName } from '../src/mini6.mjs';
import { PUBLIC_V33 } from '../src/v33.mjs';

const D = new DatabaseSync(':memory:');
D.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
for (const m of ['migrate_v31.sql']) try { D.exec(readFileSync(new URL('../' + m, import.meta.url), 'utf8')); } catch {}
D.exec('CREATE TABLE IF NOT EXISTS tg_user (tg INTEGER PRIMARY KEY, r TEXT, lang TEXT, phone TEXT, st TEXT, tmp TEXT, opt TEXT, ts INTEGER, seen INTEGER, blocked INTEGER DEFAULT 0, pk TEXT, gr TEXT, name TEXT)');
function stmt(q) {
  const st = D.prepare(q); let a = [];
  const o = {
    bind(...x) { a = x; return o; },
    async run() { return { meta: { changes: Number(st.run(...a).changes) } }; },
    async first() { return st.get(...a) ?? null; },
    async all() { return { results: st.all(...a), meta: {} }; }
  };
  return o;
}
const db = { prepare: stmt, batch: async list => { const r = []; for (const s of list) r.push(await s.all()); return r; } };
const mkS = () => new Store(db, {});
const put = (k, v) => D.prepare('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)').run(k, JSON.stringify(v));
const DAY = 864e5, day = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
async function user(tg, name, extra = {}) {
  const pk = 'u:' + tg + ':jh', tok = 'tok' + String(tg).padEnd(30, 'x');
  D.prepare('INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES (?, ?, ?, ?, ?, ?)').run(pk, tg, 'jh', extra.gr ?? null, name, Date.now());
  D.prepare("INSERT INTO tg_user (tg, r, lang, st, pk, blocked) VALUES (?, 's', 'uz', 'ok', ?, 0)").run(tg, pk);
  put('sk_' + await sha(tok), { tg, pk, gr: 'MEHMON', name, exp: Date.now() + DAY });
  return { pk, stok: tok };
}
const call = (a, b) => PUBLIC_M6[a](mkS(), b);
let pass = 0; const bad = [];
const ok = (c, m) => (c ? pass++ : bad.push(m));

// --- VIP: PLAN_DEF va premiumOf ---
ok(PLAN_DEF.vip_price === 49000 && PLAN_DEF.vip_days === 30, 'PLAN_DEF: vip 49 000 / 30 kun');
const F = await user(9001, 'Karimov Ali'), P = await user(9002, 'Valiyev Bek'), V = await user(9003, 'Toshev Sardor');
D.prepare("INSERT INTO sub (pk, until, trial, src, ts) VALUES (?, ?, 0, 'payme', ?)").run(P.pk, Date.now() + 10 * DAY, Date.now());
put('vip_9003', { until: Date.now() + 20 * DAY, oid: 'Vx' });
ok((await premiumOf(mkS(), 'MEHMON', V.pk)).on === 1, 'VIP → premiumOf.on (barcha Premium eshiklari ochiq)');
ok((await premiumOf(mkS(), 'MEHMON', F.pk)).on === 0, 'bepul → premiumOf.on = 0');
const tiers = await Promise.all([F, P, V].map(async u => (await tierOf(mkS(), { pk: u.pk, gr: 'MEHMON' })).tier));
ok(tiers.join() === 'free,pro,vip', 'tierOf: free/pro/vip — ' + tiers);
const t3 = await call('m6.tier', { stok: V.stok });
ok(t3.tier === 'vip' && t3.until > Date.now() && t3.vip.price === 49000 && Array.isArray(t3.owned), 'm6.tier VIP: ' + JSON.stringify(t3));
ok((await call('m6.tier', {})).err === 'auth', 'anonim — auth');

// --- mavzu testi: tarif chegaralari ---
const pool = topicPool('jh', 'm01');
ok(pool.length >= 30 && pool.every(q => q.m === 'm01' && q.c !== undefined && 'iz' in q), 'm01 banki (38, chiqarilganlarsiz), c va iz bilan — ' + pool.length);
ok(topicPool('jh', 'zz9').length === 0 && (await call('m6.tq', { stok: F.stok, fan: 'jh', topic: 'zz9' })).qs.length === 0, 'bank yo\'q — qs []');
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
// bepul kunlik limit: 3 ta, 4-si — limit (cap xatosi limitni yemaydi)
const lefts = [];
for (let i = 0; i < 3; i++) lefts.push((await call('m6.tq', { stok: F.stok, fan: 'jh', topic: 'm02', n: 10 })).left);
ok(lefts.join() === '2,1,0', 'bepul: qolgan 2,1,0 — ' + lefts);
r = await call('m6.tq', { stok: F.stok, fan: 'jh', topic: 'm02', n: 5 });
ok(r.e === 'limit' && r.left === 0, 'bepul: 4-test — limit');
ok((await call('m6.tier', { stok: F.stok })).tq.left === 0, 'm6.tier: bugun qolgani 0');
ok(Number(D.prepare('SELECT v FROM kv WHERE k = ?').get('m6tq_' + day + '_9001').v) === 3, 'hisob — Telegram akkaunt bo\'yicha (m6tq_<kun>_<tg>)');

// --- m6.tq.done tekshiruvi ---
r = await call('m6.tq', { stok: P.stok, fan: 'jh', topic: 'm03', n: 10 });
const ids = r.qs.map(q => q.id), mc = r.qs.find(q => q.typ === 'mc' || q.typ === 'tf');
ok((await call('m6.tq.done', { stok: P.stok, fan: 'jh', topic: 'm04', res: [{ id: ids[0], ok: 1 }] })).e === 'sess', 'boshqa mavzu — sess');
ok((await call('m6.tq.done', { stok: P.stok, fan: 'jh', topic: 'm03', res: [{ id: 'm05a_0', ok: 1 }] })).e === 'bad', 'berilmagan id — bad');
ok((await call('m6.tq.done', { stok: P.stok, fan: 'jh', topic: 'm03', res: [{ id: ids[0], ok: 1 }, { id: ids[0], ok: 1 }] })).e === 'bad', 'takror id — bad');
ok((await call('m6.tq.done', { stok: P.stok, fan: 'jh', topic: 'm03', res: ids.concat(ids[0]).map(id => ({ id, ok: 1 })) })).e === 'bad', 'res > n — bad');
const res = ids.map(id => ({ id, ok: id === mc?.id ? 0 : 1 }));
r = await call('m6.tq.done', { stok: P.stok, fan: 'jh', topic: 'm03', res });
ok(r.ok && r.pct === (mc ? 90 : 100) && r.xp === 2 * r.right && r.coin >= r.right, 'yakun: ' + JSON.stringify(r));
ok((await call('m6.tq.done', { stok: P.stok, fan: 'jh', topic: 'm03', res })).e === 'nosess', 'qayta yuborish — nosess (bir marta)');
const act = D.prepare('SELECT n, ok FROM act WHERE pk = ?').get(P.pk);
ok(act.n === 10 && act.ok === r.right, 'faollik act: ' + JSON.stringify(act));
const lt = JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get('lt_' + P.pk).v);
ok(lt.m03?.[0] === 10, 'zaif mavzular (lt_, nz.my): ' + JSON.stringify(lt));
if (mc) {
  const xk = JSON.parse(D.prepare('SELECT v FROM kv WHERE k = ?').get('xk_' + P.pk)?.v || '{}');
  ok(xk['q6:' + mc.id]?.[0] === 0, 'xato Xato kitobiga q6: bilan: ' + JSON.stringify(xk));
  const due = await PUBLIC_V33['xk.due'](mkS(), { stok: P.stok, tt: 0 });
  ok(due.ok && due.total >= 1, 'xk.due kitobni ko\'radi (muddati ertaga): total ' + due.total);
}

// --- jokerlar ---
D.prepare("INSERT INTO act (pk, day, n, ok) VALUES (?, '2026-01-01', 100, 100)").run(F.pk);
put('w3t_9001', { o0: 100, b: 20, s: 0, xs: 0, fz: 0, h5: 0, hn: 0, own: {}, pks: { [F.pk]: 1 } });   // 20 tanga
r = await call('m6.jk', { stok: F.stok, kind: '50' });
ok(r.ok && r.coin === 10, '50/50: 20 → 10 tanga — ' + JSON.stringify(r));
r = await call('m6.jk', { stok: F.stok, kind: 'mod' });
ok(r.e === 'coin' && r.coin === 10 && r.need === JK.mod, 'mod 15 > 10 — coin');
ok((await call('m6.jk', { stok: F.stok, kind: 'x' })).e === 'kind', 'noma\'lum joker — kind');
const par = await Promise.all([1, 2].map(() => call('m6.jk', { stok: F.stok, kind: '50' })));
ok(par.filter(x => x.ok).length === 1, 'parallel ikki joker, 10 tanga — faqat bittasi: ' + JSON.stringify(par));

// --- yordamchilar ---
ok(JSON.stringify(shortName('Karimov Ali Valiyevich')) === JSON.stringify({ name: 'Valiyevich K.', ini: 'VK' }) && shortName('Ali').name === 'Ali', 'shortName');
const ml = await call('m6.ml.save', { stok: F.stok, name: 'Dars', topics: ['m01'], types: ['mc'], n: 10 });
ok(ml.e === 'pro', '«O\'zingiz uchun dars» — bepulga pro');
ok((await call('m6.ml.save', { stok: P.stok, name: 'Dars', topics: ['m01'], types: ['mc'], n: 10 })).list.length === 1, 'Premium — saqlandi');
const cal = await call('m6.cal', { stok: P.stok });
ok(cal.days.length === 84 && cal.days[83] === 10, 'm6.cal: 84 kun, bugun 10');

// --- duel, do'stlar, reyting, Sud zali, guruh (tutun testi) ---
const d1 = await call('m6.duel.rand', { stok: P.stok });
ok(d1.ok && d1.qs.length === 10 && d1.opp && d1.opp.bot === 1 && !('pk' in d1.opp), 'duel: havza bo\'sh — bot raqib, 10 savol');
const d1d = await call('m6.duel.rand.done', { stok: P.stok, id: d1.id, ans: d1.qs.map(q => q.c) });
ok(d1d.ok && d1d.me === 10 && d1d.win === 1 && d1d.coin === 10, 'duel: server baholadi, g\'alaba +10 — ' + JSON.stringify(d1d));
ok((await call('m6.duel.rand.done', { stok: P.stok, id: d1.id, ok: 10 })).e === 'nosess', 'duel: qayta yakun — nosess');
const d2 = await call('m6.duel.rand', { stok: V.stok });
ok(d2.opp.name === 'Bek V.' && d2.opp.ok === 10 && !d2.opp.bot, 'duel: havzadan real raqib («Ism F.»): ' + JSON.stringify(d2.opp));
ok((await call('m6.fr', { stok: P.stok })).list.length === 0, 'do\'stlar: yo\'q — []');
const nr = await call('m6.near', { stok: P.stok });
ok(nr.ok && nr.place >= 1 && nr.near.some(x => x.me) && Array.isArray(nr.top3), 'm6.near: ' + JSON.stringify(nr));
const sd = await call('m6.sud.join', { stok: P.stok });
ok(sd.joined === 1 && sd.n === 1 && sd.faces[0] === 'BV', 'Sud zali: yozildi');
ok((await call('m6.sud.join', { stok: P.stok })).joined === 0, 'Sud zali: bekor');
ok((await call('m6.grp', { stok: P.stok })).grp === null, 'guruh kartasi: 103–105 a\'zosi emas — null');
const G = await user(9004, 'Aliyev Vali', { gr: '103' });
const gc = await call('m6.grp', { stok: G.stok });
ok(gc.grp?.gid === '103' && gc.grp.n === 1 && Array.isArray(gc.grp.days) && gc.grp.next === null, '103 a\'zosi: ' + JSON.stringify(gc));

console.log(bad.length ? 'YIQILDI:\n - ' + bad.join('\n - ') : `mini6.unit: ${pass}/${pass} OK`);
process.exit(bad.length ? 1 : 0);
