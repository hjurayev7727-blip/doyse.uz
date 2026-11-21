// Ko'p fanli DOYSE (09.10): node test/fan.multi.test.mjs  (oldindan: sh test/reset.sh; wrangler dev --local --port 8787)
import { createHmac } from 'node:crypto';
import { execSync } from 'node:child_process';
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const sql = q => execSync('npx wrangler d1 execute doyse --local --command ' + JSON.stringify(q), { stdio: 'pipe' });
function initData(user, extra = {}) {
  const p = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: 'AAA',
    user: JSON.stringify(user),
    ...extra,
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
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok;
await api({ a: 'dhn.setup', tok: TOK });
const ID = 870500000 + Math.floor(Math.random() * 1e5),
  I = (x = {}) => initData({ id: ID, first_name: 'T' }, x);
// v31: ro'yxat — guruhsiz; seminar guruhi — admin/ustoz havolasi (bu yerda admin «mem.add»)
let r = await api({ a: 'tg.reg', init: I(), gr: '105', name: 'Ikkifan Aziz' });
ok(r.ok && r.fan === 'jh' && r.sgr === '', 'JH talaba ro‘yxatdan o‘tdi (guruhsiz)', r);
r = await api({ a: 'mem.add', tok: TOK, tg: ID, gr: '105' });
ok(r.ok, 'admin 105 ga qo‘shdi', r);
r = await api({ a: 'tg.auth', init: I() });
ok(r.ok && r.gr === '105' && r.sgr === '105', 'tg.auth: 105', r);
const JH = r.stok;
r = await api({ a: 'fan.list', init: I() });
ok(r.ok && r.my.length === 1 && r.my[0].fan === 'jh' && r.my[0].label === '105', 'fan.list: mening fanim — JH', r.my);
ok(
  r.fans.find(f => f.id === 'dhn').st === 'open' && r.fans.find(f => f.id === 'fh').st === 'soon',
  'reestr: DHN ochiq, FH tez kunda',
  r.fans,
);
ok(!r.groups, 'v31: fanga qo‘shilishda guruh tanlanmaydi', r.groups);
r = await api({ a: 'fan.join', init: I(), fan: 'dhn' });
ok(r.ok && r.gr === 'DHN' && r.fan === 'dhn' && r.sgr === '' && r.stok, 'DHN ga qo‘shildi (guruhsiz)', r);
const DH = r.stok;
r = await api({ a: 'fan.join', init: I(), gr: 'DHN' });
ok(r.err === 'have', 'ikkinchi marta — yo‘q', r);
r = await api({ a: 'fan.list', init: I() });
ok(r.my.length === 2 && r.my[0].fan === 'dhn', 'endi 2 fan, oxirgisi birinchi', r.my);
r = await api({ a: 'tg.auth', init: I() });
ok(r.ok && r.gr === 'DHN', 'tg.auth: joriy fan — DHN', r.gr);
r = await api({ a: 'tg.auth', init: I(), gr: '105' });
ok(r.ok && r.gr === '105' && r.stok, 'tg.auth gr=105 — JH profiliga qaytdi', r.gr);
r = await api({ a: 'fan.use', init: I(), gr: 'DHN' });
ok(r.ok && r.gr === 'DHN', 'fan.use DHN', r);
r = await api({ a: 'fan.use', init: I(), gr: '104' });
ok(r.err === 'gr', 'yozilmagan guruh — yo‘q', r);
// seriya har fanda alohida
await api({ a: 'act.add', stok: DH, n: 10, ok: 8 });
const sd = await api({ a: 'me.stats', stok: DH }),
  sj = await api({ a: 'me.stats', stok: JH });
ok(sd.streak === 1 && sj.streak === 0, 'seriya: DHN da bor, JH da yo‘q (har fanda alohida)', {
  dhn: sd.streak,
  jh: sj.streak,
});
// Premium bitta — barcha fanlar
const pkJ = (await api({ a: 'me.stats', stok: JH })).ok ? null : null;
sql(
  `INSERT INTO sub (pk, until, trial, src, ts) VALUES ('u:${ID}:jh', ${Date.now() + 5 * 864e5}, 0, 'manual', ${Date.now()}) ON CONFLICT(pk) DO UPDATE SET until = excluded.until`,
);
r = await api({ a: 'dhn.home', stok: DH });
ok(r.prem === 1, 'JH da to‘langan Premium DHN da ham ochiq', r.prem);
// seminar QR: faqat JH dagi talaba DHN seminari QR ini skanerlasa — avtomatik DHN ga yoziladi
const ID2 = ID + 1,
  I2 = (x = {}) => initData({ id: ID2, first_name: 'T' }, x);
await api({ a: 'tg.reg', init: I2(), gr: '104', name: 'Qrov Bobur' });
const room = (await api({ a: 'ses.open', tok: TOK, gr: 'DHN', mid: 'dmx', ts: ['d01'] })).room;
r = await api({ a: 'tg.auth', init: I2({ start_param: 'r_' + room }) });
ok(r.ok && r.gr === 'DHN' && r.room === room, 'seminar QR → avtomatik DHN ga yozildi', r);
r = await api({ a: 'fan.list', init: I2() });
ok(r.my.length === 2, 'endi 2 fan (JH + DHN)', r.my);
r = await api({ a: 'tg.auth', init: I2(), room });
ok(r.gr === 'DHN', 'ilova ?room= bilan ham — DHN', r.gr);
console.log(`Ko‘p fan: ${pass} o‘tdi, ${fails.length} xato`);
fails.forEach(f => console.log('  ✗ ' + f));
process.exit(fails.length ? 1 : 0);
