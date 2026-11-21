// DHN jonli seminari (DOYSE seminar dvigateli): node test/dhnsem.test.mjs   (oldindan: sh test/reset.sh; wrangler dev --local --port 8787)
// Tekshiriladi: DHN guruhida ses.open (mavzular → ⚡ Blits + 📂 Vaziyat), dalil/SOYA/ovoz yo'q, javob/baholash, yakun → arxiv (fan), DHN statistikasi, liga yo'q.
import { createHmac } from 'node:crypto';
import { DQ } from '../src/dhn_data.mjs';
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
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
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });
await A({ a: 'dhn.setup' });
const reg = async (name, i) =>
  await api({
    a: 'tg.reg',
    init: initData(
      { id: 850000000 + i + Math.floor(Math.random() * 1e5) * 10, first_name: 'T' },
      { start_param: 'hub_dhnc_X' },
    ),
    gr: 'DHN',
    name,
    cls: undefined,
  });
const U1 = await reg('Dhnsem Alisher', 1),
  U2 = await reg('Dhnsem Malika', 2);
ok(U1.gr === 'DHN' && U2.gr === 'DHN', 'talabalar DHN guruhida', [U1.gr, U2.gr]);
let r = await A({ a: 'ses.open', gr: 'DHN', mid: 'dmx', ts: ['d01', 'd02', 'd03'], na: 10, nb: 3 });
ok(
  r.ok && r.fan === 'dhn' && r.mid === 'dmx' && r.stages.a.length === 10 && r.stages.b.length === 3,
  'ses.open DHN: Blits 10 + Vaziyat 3',
  r,
);
ok(
  r.stages.a.every(id => /^dh_/.test(id)) &&
    r.stages.a.filter(id => DQ.find(q => 'dh_' + q.id === id).k === 'tn').length === 4,
  '4 ta T/N + 6 variantli',
  r.stages.a,
);
ok(!r.open.some(x => String(x).startsWith('ev:')), 'dalil ochilmadi', r.open);
const ROOM = r.room,
  sid = n => 'sidDHN' + n + 'xxxxxxxxxx';
r = await A({ a: 'ses.open', gr: 'DHN', mid: 'd02', ts: ['d02'] });
ok(r.ok && r.mid === 'd02', 'bitta mavzu → mid d02', r.mid);
const ROOM2 = r.room; // ikkinchi xona birinchisini yopadi (guruhda bitta ochiq xona) — testni ROOM2 bilan davom ettiramiz
r = await api({ a: 'join', room: ROOM2, sid: sid(1), stok: U1.stok, name: 'Dhnsem Alisher' });
ok(r.ok && r.team === 'DHN', 'qo‘shildi (yagona jamoa avtomatik)', r);
await api({ a: 'join', room: ROOM2, sid: sid(2), stok: U2.stok, name: 'Dhnsem Malika' });
r = await api({ a: 'st', room: ROOM2 });
ok(r.ok && r.fan === 'dhn' && r.ph === 'lobby', 'telefon holati: fan=dhn', { fan: r.fan, ph: r.ph });
r = await A({ a: 'ses.data', room: ROOM2 });
const stages = await api({ a: 'st', room: ROOM2 });
const ids = await A({ a: 'ses.open', gr: 'DHN', mid: 'd02', ts: ['d02'] });
const R = ids.room;
const SA = ids.stages.a;
await api({ a: 'join', room: R, sid: sid(1), stok: U1.stok, name: 'Dhnsem Alisher' });
await api({ a: 'join', room: R, sid: sid(2), stok: U2.stok, name: 'Dhnsem Malika' });
for (let i = 0; i < SA.length; i++) {
  await A({ a: 'ses.push', room: R, ph: 'q', si: 0, idx: i });
  const s = await api({ a: 'st', room: R, sid: sid(1) });
  if (i === 0)
    ok(
      s.q &&
        s.q.id === SA[0] &&
        s.q.c === undefined &&
        s.q.s &&
        s.q.s.startsWith('📚 Manba: ') &&
        /Darslik, 20(18|21)\./.test(s.q.s),
      'savol telefonda (javobsiz, manba darslik)',
      s.q,
    );
  const src = DQ.find(q => 'dh_' + q.id === SA[i]),
    q = s.q,
    good = src.k === 'tn' ? src.c : q.o.indexOf(src.o[0]);
  const a1 = await api({ a: 'ans', room: R, sid: sid(1), q: SA[i], v: good });
  if (i === 0) ok(a1.ok, 'javob qabul', a1);
  await api({ a: 'ans', room: R, sid: sid(2), q: SA[i], v: i % 2 ? good : (good + 1) % q.o.length });
}
r = await A({ a: 'ses.push', room: R, ph: 'se', si: 0, idx: SA.length - 1 });
ok(r.ok, 'bosqich yakuni');
r = await api({ a: 'st', room: R });
ok(!r.ne, 'bosqich yakunida dalil yo‘q', r.ne);
r = await A({ a: 'ses.push', room: R, ph: 'vote', si: 0, idx: -1 });
ok(r.err === 'ph', 'DHN: ovoz berish yo‘q', r);
r = await api({ a: 'soya', room: R, sid: sid(1), q: SA[0] });
ok(r.err === 'type' || r.err, 'DHN: SOYA yo‘q', r);
r = await A({ a: 'ses.end', room: R });
ok(
  r.ok &&
    r.rec.fan === 'dhn' &&
    r.rec.ids.length === SA.length + ids.stages.b.length &&
    r.rec.mnom.startsWith('DHN 2-mavzu'),
  'yakun: arxiv (fan, ids, mavzu nomi)',
  { fan: r.rec?.fan, m: r.rec?.mnom },
);
const st1 = r.rec.studs.find(x => x.n === 'Dhnsem Alisher');
ok(st1 && (st1.ok.match(/1/g) || []).length === SA.length, 'Alisher — hammasi to‘g‘ri', st1);
r = await api({ a: 'dhn.home', stok: U1.stok });
ok((r.prog.d02 || [0])[0] === SA.length && r.prog.d02[1] === SA.length, 'DHN mavzu statistikasi yozildi', r.prog);
r = await api({ a: 'dhn.home', stok: U2.stok });
ok(r.mist >= 4, 'Malika xatolari DHN xatolar jildida', r.mist);
r = await A({ a: 'ses.end', room: R });
r = await api({ a: 'dhn.home', stok: U1.stok });
ok(r.prog.d02[0] === SA.length, 'qayta yakunlash — takror yozilmaydi', r.prog.d02);
r = await api({ a: 'pub', gr: 'DHN' });
ok(!Object.keys(r.cum || {}).length, 'liga yozilmadi', r.cum);
console.log(`DHN seminar: ${pass} o‘tdi, ${fails.length} xato`);
fails.forEach(f => console.log('  ✗ ' + f));
process.exit(fails.length ? 1 : 0);
