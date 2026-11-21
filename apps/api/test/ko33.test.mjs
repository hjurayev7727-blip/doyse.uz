// 13.10 Talaba ko'zi va admin «uning nomidan» (QARORLAR-QUIZ-NURPAY 66–71): node test/ko33.test.mjs [baseUrl]
// Oldindan: sh test/reset.sh; wrangler dev --local (8787, BOT_TOKEN=test).
import { createHmac } from 'node:crypto';
import { execSync } from 'node:child_process';
const BASE = process.argv[2] || 'http://127.0.0.1:8787/api',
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
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });
const ID = 871300000 + Math.floor(Math.random() * 1e5),
  I = () => initData({ id: ID, first_name: 'K' });
await api({ a: 'tg.reg', init: I(), gr: '104', name: 'Ko‘zi Sinov' });
await A({ a: 'mem.add', tg: ID, gr: '104' });
const me = await api({ a: 'tg.auth', init: I() });
ok(me.ok && me.gr === '104', 'talaba 104 da', me);
const pk = JSON.parse(
  execSync(
    'npx wrangler d1 execute doyse --local --json --command ' + JSON.stringify('SELECT pk FROM mem WHERE tg = ' + ID),
    { stdio: 'pipe' },
  ).toString(),
)[0].results[0]?.pk;
ok(pk, 'talaba pk', pk);

let r = await A({ a: 'ko.start', gr: '104', tier: 'f' });
ok(r.ok && r.stok && r.tier === 'f', 'test profil (darhol)', r);
// 14.10: admin demo talaba — Premium kartasi ko'rinadi, lekin to'lov va sinov yaratilmaydi
for (const x of [{ a: 'sub.trial' }, { a: 'pay.new', method: 'payme' }]) {
  const e = await api({ ...x, stok: r.stok });
  ok(e.err === 'ko', 'demo talaba — ' + x.a + ' yo‘q', e);
}
r = await A({ a: 'ko.start', gr: '104', pk });
ok(r.ok && r.tier === 'r' && /^Ko.zi Sinov$/.test(r.name) && !r.full, 'haqiqiy talaba — ko‘zi bilan', r);
let w = await api({ a: 'shop.buy', stok: r.stok, id: 'fz' });
ok(w.err === 'ko', 'ko‘zi bilan — yozuv yo‘q', w);
r = await A({ a: 'ko.start', gr: '105', pk });
ok(r.err === 'pk', 'boshqa guruh nomidan — yo‘q', r);
r = await A({ a: 'ko.start', gr: '104', pk, full: 1 });
ok(r.ok && r.tier === 'a' && r.full === 1, 'admin — uning nomidan (to‘liq)', r);
w = await api({ a: 'shop.buy', stok: r.stok, id: 'fz' });
ok(w.err !== 'ko', 'uning nomidan — amallar haqiqiy', w);
const h = await api({ a: 'v33.home', stok: r.stok });
ok(h.ok, 'uning nomidan — bosh sahifa', h.err);

console.log(`ko33: ${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => console.log('  ✗ ' + f));
process.exit(fails.length ? 1 : 0);
