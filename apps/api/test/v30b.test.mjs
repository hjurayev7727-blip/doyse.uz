// v30 audit qarorlari: node test/v30b.test.mjs (oldindan: sh test/reset.sh; wrangler dev --local --port 8787)
// 1) bepul Blits — kuniga 1 ta UMUMIY (JH Blitsi va arena Blitsi bitta limit); 2) arena Blits — avval ko'rilmagan savollar;
// 3) duel — «qaysi fandan?» (b.fan); 4) yangi fan musobaqasi sovrini faqat 1-o'ringa (kod: contestFinish chats=false).
import { createHmac } from 'node:crypto';
import { Q as MQ } from '../src/mh_data.mjs';
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const I = id => {
  const p = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: 'AAA',
    user: JSON.stringify({ id, first_name: 'T' }),
  });
  const d = [...p.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => k + '=' + v)
    .join('\n');
  p.set(
    'hash',
    createHmac('sha256', createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex'),
  );
  return p.toString();
};
const T = (await api({ a: 'login', pw: 'testparol1' })).tok;
await api({ a: 'dhn.setup', tok: T });
for (const f of ['xoh', 'mh']) await api({ a: 'fan.open', tok: T, fan: f, on: 1 });
await api({ a: 'plan.free', tok: T, gr: '105', free: 0 });
const ID = 880200000 + Math.floor(Math.random() * 9e4);
let r = await api({ a: 'tg.reg', init: I(ID), gr: '105', name: 'Blitsov Aziz' });
const JH = r.stok;
await api({ a: 'mem.add', tok: T, tg: ID, gr: '105' }); // v31: seminar guruhi — admin/havola
r = await api({ a: 'fan.join', init: I(ID), gr: 'MH' });
const MH = r.stok;
r = await api({ a: 'fan.join', init: I(ID), gr: 'XOH' });
const XO = r.stok;
// 1) umumiy bepul Blits
r = await api({ a: 'dhn.start', stok: MH, m: 'b' });
ok(r.ok && r.qs.length === 10, 'MH Blits — bepul (kunning birinchisi)', r.err);
r = await api({ a: 'dhn.start', stok: XO, m: 'b' });
ok(r.err === 'limit', 'XOH Blits — limit (umumiy)', r);
r = await api({ a: 'blitz.start', stok: JH });
ok(r.err === 'limit', 'JH Blits — limit (umumiy)', r);
r = await api({ a: 'dhn.home', stok: XO });
ok(r.used.b === 1, 'XOH uyida «bugun o‘ynaldi»', r.used);
// 2) ko'rilmagan savollar (Premium bilan bir necha Blits)
await api({ a: 'plan.free', tok: T, gr: 'MH', free: 1 });
const seen = new Set();
let rep = 0;
for (let i = 0; i < 6; i++) {
  r = await api({ a: 'dhn.start', stok: MH, m: 'b' });
  if (!r.ok) {
    ok(false, 'MH Blits ' + i, r);
    break;
  }
  for (const q of r.qs) {
    if (seen.has(q.q)) rep++;
    seen.add(q.q);
  }
  await api({ a: 'dhn.finish', stok: MH, ans: [] });
}
const tn = MQ.filter(q => q.k === 'tn').length;
ok(
  rep <= Math.max(0, 7 * 4 - tn),
  '6 ta Blitsda takror faqat T/N banki tugaganda (bank ' + tn + ' ta, 1-qadamdagi Blits bilan 7 ta)',
  { rep, uniq: seen.size },
);
// 3) duel — fan tanlash
await api({ a: 'plan.free', tok: T, gr: '105', free: 1 });
r = await api({ a: 'duel.new', stok: JH, fan: 'mh' });
ok(r.ok, 'duel.new fan=mh', r);
const B = ID + 1;
let x = await api({ a: 'tg.reg', init: I(B), gr: '104', name: 'Raqibov Bek' });
x = await api({ a: 'fan.join', init: I(B), gr: 'MH' }); // 11.10: raqib ham duel faniga yozilgan bo'lishi kerak
x = await api({ a: 'duel.join', stok: x.stok, id: r.id });
await new Promise(z => setTimeout(z, 5300));
x = await api({ a: 'duel.state', stok: JH, id: r.id });
const mq = new Set(MQ.map(q => q.q));
ok(x.qs && x.qs.length === 10 && x.qs.every(q => mq.has(q.q)), 'JH talabasi MH fanidan duel chaqirdi', x.qs && x.qs[0]);
console.log(fails.length ? '✗ ' + fails.length + ' xato:\n' + fails.join('\n') : '');
console.log(`v30b: ${pass} ✓, ${fails.length} ✗`);
process.exit(fails.length ? 1 : 0);
