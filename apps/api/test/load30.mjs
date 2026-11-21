// v30 yuklama sinovi (10.10): 30 ta talaba bir vaqtda — yangi fan (Mehnat huquqi) bo'yicha.
// 1) parallel: ro'yxat → fan.list → fan.intro → dhn.home → news.list;  2) jonli seminar: 30 kishi qo'shiladi, har savolda hammasi bir vaqtda st + ans;
// 3) yakun: arxivda 30 talaba, har birining javoblari to'g'ri hisoblangan. Kechikish (p50/p95) va xatolar soni chiqariladi.
// Ishga tushirish: sh test/reset.sh; node test/load30.mjs   (wrangler dev --local --port 8787)
import { createHmac } from 'node:crypto';
import { Q as MQ } from '../src/mh_data.mjs';
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local',
  N = 30;
const lat = {},
  errs = [];
const api = async (o, tag) => {
  const t = Date.now();
  try {
    const r = await (
      await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })
    ).json();
    (lat[tag || o.a] ||= []).push(Date.now() - t);
    if (r && r.err && !['have'].includes(r.err)) errs.push((tag || o.a) + ':' + r.err);
    return r;
  } catch (e) {
    errs.push((tag || o.a) + ':net');
    return {};
  }
};
function initData(id) {
  const p = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: 'AAA',
    user: JSON.stringify({ id, first_name: 'T' }),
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
  A = o => api({ tok: TOK, ...o }, 'admin:' + o.a);
await A({ a: 'dhn.setup' });
await A({ a: 'fan.open', fan: 'mh', on: 1 });
const NM = [
    'Aliyev',
    'Karimov',
    'Toshev',
    'Sobirov',
    'Rahimov',
    'Qodirov',
    'Yusupov',
    'Nazarov',
    'Ergashev',
    'Ismoilov',
  ],
  FN = ['Aziz', 'Bobur', 'Jasur'];
const ID0 = 870000000 + Math.floor(Math.random() * 1e5) * 100;
const U = Array.from({ length: N }, (_, i) => ({
  id: ID0 + i,
  name: NM[i % 10] + ' ' + FN[Math.floor(i / 10)],
  sid: 'sidLOAD' + String(i).padStart(3, '0') + 'xxxxxxxx',
}));
const t0 = Date.now();
await Promise.all(
  U.map(async u => {
    const I = initData(u.id);
    const r = await api({ a: 'tg.reg', init: I, gr: 'MH', name: u.name, fresh: 1 });
    u.stok = r.stok;
    u.gr = r.gr;
    await api({ a: 'fan.list', init: I });
    await api({ a: 'fan.intro', fan: 'mh' });
    await api({ a: 'dhn.home', stok: u.stok });
    await api({ a: 'news.list', fan: 'mh' });
  }),
);
const tReg = Date.now() - t0;
const regOk = U.filter(u => u.stok && u.gr === 'MH').length;
// jonli seminar
const o = await A({ a: 'ses.open', gr: 'MH', mid: 'wmx', ts: ['w01', 'w02', 'w03'], na: 10, nb: 3 }),
  R = o.room,
  SA = o.stages?.a || [];
await Promise.all(U.map(u => api({ a: 'join', room: R, sid: u.sid, stok: u.stok, name: u.name })));
let answered = 0;
for (let i = 0; i < SA.length; i++) {
  await A({ a: 'ses.push', room: R, ph: 'q', si: 0, idx: i });
  const src = MQ.find(q => 'mh_' + q.id === SA[i]);
  await Promise.all(
    U.map(async (u, k) => {
      const s = await api({ a: 'st', room: R, sid: u.sid });
      const q = s.q;
      if (!q || !src) return;
      const good = src.k === 'tn' ? src.c : q.o.indexOf(src.o[0]);
      const a = await api({ a: 'ans', room: R, sid: u.sid, q: SA[i], v: k % 3 ? good : (good + 1) % q.o.length });
      if (a.ok) answered++;
    }),
  );
}
await A({ a: 'ses.push', room: R, ph: 'se', si: 0, idx: SA.length - 1 });
const e = await A({ a: 'ses.end', room: R });
const studs = e.rec?.studs || [],
  right = studs.filter(s => (s.ok.match(/1/g) || []).length === SA.length).length;
const pct = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor(s.length * p))] || 0;
};
console.log(`Ro'yxat+fan oqimi: ${regOk}/${N} (${(tReg / 1000).toFixed(1)} s)`);
console.log(
  `Seminar: savollar ${SA.length}, javoblar qabul ${answered}/${N * SA.length}, arxivda ${studs.length} talaba, hammasi to'g'ri — ${right} (kutilgan ${U.filter((_, k) => k % 3 === 0).length ? N - Math.ceil(N / 3) : N})`,
);
for (const [k, v] of Object.entries(lat))
  if (!k.startsWith('admin:'))
    console.log(
      `  ${k.padEnd(10)} n=${String(v.length).padEnd(4)} p50 ${pct(v, 0.5)} ms · p95 ${pct(v, 0.95)} ms · max ${Math.max(...v)} ms`,
    );
console.log(`Xatolar: ${errs.length}${errs.length ? ' — ' + [...new Set(errs)].slice(0, 10).join(', ') : ''}`);
process.exit(errs.length || regOk < N || studs.length < N || answered < N * SA.length ? 1 : 0);
