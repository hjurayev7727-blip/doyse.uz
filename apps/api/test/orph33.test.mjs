// 14.10: jurnalda bor, Guruhimda yo'q (mem.orph) — botdagi guruhsiz talabani bir bosishda qo'shish (mem.add)
// Oldindan: sh test/reset.sh; wrangler dev --local (8787, BOT_TOKEN=test). Ishga tushirish: node test/orph33.test.mjs [baseUrl]
import { createHmac } from 'node:crypto';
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
const R = Math.floor(Math.random() * 1e5),
  ID = 873100000 + R,
  NA = 'Orphanov Botir' + String.fromCharCode(97 + (R % 26)),
  NB = 'Yoqov Tolib' + String.fromCharCode(97 + (R % 26));
const TM = (await A({ a: 'mem.list', gr: '104' })).teams?.[0]?.t || '';
let r = await A({ a: 'roster.addOne', gr: '104', name: NA, team: TM });
ok(r.ok, 'jurnalga A', r);
r = await A({ a: 'roster.addOne', gr: '104', name: NB, team: TM });
ok(r.ok, 'jurnalga B', r);
r = await api({ a: 'tg.reg', init: initData({ id: ID, first_name: 'B' }), name: NA, fresh: 1 });
ok(r.ok || r.stok, 'A botda (guruhsiz)', r);
r = await A({ a: 'mem.orph', gr: '104' });
const a = (r.list || []).find(x => x.name === NA),
  b = (r.list || []).find(x => x.name === NB);
ok(r.ok && a && a.tg === ID && a.gr === '', 'orph: A — botda, guruhsiz', r.list);
ok(b && !b.tg, 'orph: B — botga kirmagan', b);
r = await A({ a: 'mem.add', gr: '104', tg: ID });
ok(r.ok && r.pk, 'A qo‘shildi', r);
r = await A({ a: 'mem.orph', gr: '104' });
ok(r.ok && !(r.list || []).some(x => x.name === NA), 'qo‘shilgandan keyin orph da yo‘q', r.list);
r = await A({ a: 'mem.list', gr: '104' });
ok(
  [...(r.none || []), ...(r.teams || []).flatMap(t => t.list)].some(x => x.name === NA),
  'Guruhimda bor',
  r.none,
);
await A({ a: 'roster.del', gr: '104', name: NA });
await A({ a: 'roster.del', gr: '104', name: NB });

console.log(`orph33: ${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => console.log('  ✗ ' + f));
process.exit(fails.length ? 1 : 0);
