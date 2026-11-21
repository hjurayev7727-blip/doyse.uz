// Arena fanlari (09.10 kech, TSUL): node test/arena.test.mjs   (oldindan: sh test/reset.sh; wrangler dev --local --test-scheduled --port 8787)
// Har fan (Xalqaro ommaviy, Konstitutsiyaviy, Moliya, Mulk huquqi): yopiq → admin ochadi → guruh avtomatik → talaba qo'shiladi →
// Blits / mavzu / kartochka → jonli seminar (o'z id prefiksi) → arxiv → yopiladi. Mavzu soni quiz/<fan>_tsul/topics.json dan.
import { createHmac } from 'node:crypto';
import fs from 'node:fs';
const BASE = process.env.API || 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
function initData(user) {
  const p = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: 'AAA',
    user: JSON.stringify(user),
  });
  const dcs = [...p.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => k + '=' + v)
    .join('\n');
  p.set(
    'hash',
    createHmac('sha256', createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(dcs).digest('hex'),
  );
  return p.toString();
}
const NM = ['Xalqarov Bobur', 'Konstitutsiyeva Laylo', 'Moliyaev Doston', 'Mulkova Sevara'];
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });
const FANS = [
  ['xoh', 'XOH', 'xo_', 'Xalqaro ommaviy huquq'],
  ['kh', 'KH', 'kh_', 'Konstitutsiyaviy huquq'],
  ['mol', 'MOL', 'mo_', 'Moliya huquqi'],
  ['mul', 'MUL', 'mu_', 'Mulk huquqi'],
];
let r = await A({ a: 'fan.st' });
const ST0 = Object.fromEntries((r.list || []).map(f => [f.id, f]));
r = await A({ a: 'fan.open', fan: 'yoq', on: 1 });
ok(r.err === 'fan', 'noma’lum fan ochilmaydi', r); // 10.10: barcha 6 fanda savol bor (100 tadan)
// «Faqat menga» (sinov): guruh bor, lekin talabaga ko'rinmaydi va qo'shilib bo'lmaydi; «Talaba ko'zi» uni ko'radi
{
  const I0 = initData({ id: 899000001, first_name: 'T' });
  await api({ a: 'tg.reg', init: I0, gr: '105', name: 'Sinovchi Tester', fresh: 1 });
  let t = await A({ a: 'fan.open', fan: 'mul', test: 1 });
  ok(
    t.ok && t.st === 'test' && !t.groups.includes('MUL'),
    'sinov: MUL ochildi, guruhlar ro‘yxatiga qo‘shilmadi (15.11)',
    t,
  );
  t = await api({ a: 'groups' });
  ok(t.ok && !t.groups.includes('MUL'), 'sinov: ommaviy guruhlar ro‘yxatida yo‘q', t.groups);
  t = await api({ a: 'fan.list', init: I0 });
  ok(
    t.fans.find(f => f.id === 'mul').st === 'soon' && !t.groups?.mul,
    'sinov: talabaga «tez kunda»',
    t.fans.find(f => f.id === 'mul'),
  );
  t = await api({ a: 'fan.join', init: I0, gr: 'MUL' });
  ok(t.err, 'sinov: talaba qo‘shila olmaydi', t);
  t = await A({ a: 'ko.start', gr: 'MUL', tier: 'p' });
  ok(t.ok, 'sinov: admin «Talaba ko‘zi» bilan ochadi', t);
  const k = await api({ a: 'groups', stok: t.stok });
  ok(!k.groups.includes('MUL'), 'sinov: fan — guruh emas, «Talaba ko‘zi»da ham ro‘yxatda yo‘q (15.11)', k.groups);
  t = await api({ a: 'dhn.home', stok: t.stok });
  ok(t.ok && t.fan === 'mul' && t.topics.length === 10, 'sinov: admin Mulk huquqi arenasini ko‘radi', t.err);
  t = await A({ a: 'fan.open', fan: 'mul', on: 0 });
  ok(t.ok && t.st === 'soon', 'sinov: yopildi', t);
}
let n = 0;
for (const [fan, GR, IDP, NAME] of FANS) {
  const T = JSON.parse(fs.readFileSync(`quiz/${fan}_tsul/topics.json`, 'utf8')),
    TK = Object.keys(T),
    f0 = ST0[fan];
  if (!f0 || !f0.q) {
    fails.push(fan + ': savollar yo‘q');
    continue;
  }
  ok(f0.st === 'soon' && f0.n === NAME, NAME + ': yopiq, to‘liq nom', f0);
  const U = { id: 891000000 + ++n * 1000 + Math.floor(Math.random() * 999), first_name: 'Ar' },
    I = initData(U);
  r = await api({ a: 'tg.reg', init: I, gr: '105', name: NM[n - 1], fresh: 1 });
  ok(r.ok, fan + ': JH talaba', r);
  r = await api({ a: 'fan.join', init: I, gr: GR });
  ok(r.err, fan + ': yopiq fanga qo‘shilmaydi', r);
  r = await A({ a: 'fan.open', fan, on: 1 });
  ok(r.ok && r.st === 'open' && r.groups.includes(GR), fan + ': ochildi, guruh ' + GR, r);
  r = await api({ a: 'fan.list', init: I });
  if (!r.fans) {
    fails.push(fan + ': fan.list ' + JSON.stringify(r));
    continue;
  }
  const fx = r.fans.find(f => f.id === fan);
  ok(fx.st === 'open' && fx.n === NAME, fan + ': fan tanlashda to‘liq nom', fx);
  r = await api({ a: 'fan.join', init: I, gr: GR });
  ok(r.ok && r.gr === GR && r.fan === fan, fan + ': qo‘shildi', r);
  const S = r.stok;
  r = await api({ a: 'dhn.home', stok: S });
  ok(
    r.ok &&
      r.fan === fan &&
      r.topics.length === TK.length &&
      r.topics.every(t => t.q >= 6 && t.k >= 2) &&
      r.fn === NAME,
    fan + ': bosh sahifa ' + TK.length + ' mavzu, har biri ≥6 savol, ≥2 karta (10.10: fan × 100 savol)',
    { fan: r.fan, t: r.topics?.map(t => t.q + '/' + t.k) },
  );
  r = await api({ a: 'dhn.start', stok: S, m: 'b' });
  ok(
    r.ok && r.qs.length === 10 && r.qs.every(q => TK.includes(q.t)) && new Set(r.qs.map(q => q.t)).size > 3,
    fan + ': Blits 10 savol (v30: ustozsiz fanda hamma mavzudan)',
    r.err || r.qs?.map(q => q.t),
  );
  const qs = r.qs || [];
  r = await api({ a: 'dhn.finish', stok: S, ans: qs.map(q => q.c) });
  ok(r.ok && r.right === qs.length, fan + ': Blits natija', r);
  r = await api({ a: 'dhn.cards', stok: S, t: TK[1] });
  ok(r.ok && r.cards.length >= 2, fan + ': kartochkalar (≥2 — 30 karta/fan)', r.err);
  r = await A({ a: 'ses.open', gr: GR, mid: TK[0], ts: [TK[0], TK[1]] });
  ok(
    r.ok &&
      r.fan === fan &&
      r.stages.a.length === 10 &&
      r.stages.a.every(id => id.startsWith(IDP)) &&
      r.stages.b.length >= 2,
    fan + ': jonli seminar',
    r.err || { a: r.stages?.a?.length, b: r.stages?.b?.length },
  );
  const R = r.room;
  r = await api({ a: 'join', room: R, sid: 'sidAR' + n + 'xxxxxxxxxxxx', stok: S, name: NM[n - 1] });
  ok(r.ok && r.team === GR, fan + ': seminarga qo‘shildi', r);
  r = await A({ a: 'ses.push', room: R, ph: 'q', si: 0, idx: 0 });
  r = await api({ a: 'st', room: R, sid: 'sidAR' + n + 'xxxxxxxxxxxx' });
  ok(
    r.q && r.q.id.startsWith(IDP) && (!r.q.s || (/^📚 Manba: /.test(r.q.s) && !/ma.ruza|darslig/i.test(r.q.s))),
    fan + ': savol telefonda; manba — faqat normativ hujjat',
    r.q && r.q.s,
  );
  r = await A({ a: 'ses.end', room: R });
  ok(r.ok && r.rec?.fan === fan, fan + ': arxiv', r.rec?.mnom);
  r = await A({ a: 'fan.open', fan, on: 0 });
  ok(r.ok && r.st === 'soon', fan + ': yopildi', r);
}
console.log(`Arena: ${pass} o‘tdi, ${fails.length} xato`);
fails.forEach(f => {
  console.log('  ✗ ' + f);
});
process.exit(fails.length ? 1 : 0);
