// Yakuniy namuna uchun lokal demo ma'lumot (faqat lokal D1, test tokeni): 103-guruh, 12 talaba, Premium, o'tgan seminar, jonli seminar, Quiz vazifasi.
//   node test/_demo.mjs [base]  → test/_demo.json (tok, talaba havolalari, xona)
import { createHmac } from 'node:crypto';
import fs from 'node:fs';
const BASE = process.argv[2] || 'http://127.0.0.1:8790/api',
  TOKEN = '123456:TEST-token-only-for-local',
  SITE = 'http://localhost:8791';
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
const link = (id, name) =>
  SITE +
  '/talaba.html?shot=%S%#tgWebAppData=' +
  encodeURIComponent(
    initData({ id, first_name: name.split(' ')[1], last_name: name.split(' ')[0], language_code: 'uz' }),
  ) +
  '&tgWebAppVersion=8.0&tgWebAppPlatform=ios';
const L = await api({ a: 'login', pw: 'testparol1' });
if (!L.tok) throw new Error('login: ' + JSON.stringify(L));
const TOK = L.tok,
  A = o => api({ tok: TOK, ...o });
const NAMES = [
  'Saidova Gulnoza',
  'Mirzayev Otabek',
  'Islomov Shahzod',
  'Hamidova Zarina',
  'Karimova Dilnoza',
  'Toshpulatov Jasur',
  'Rahimova Sevara',
  'Ergashev Bekzod',
  'Qodirova Malika',
  'Usmonov Sardor',
  'Nazarova Ozoda',
  'Yusupov Doston',
];
const U = [];
for (const [i, n] of NAMES.entries()) {
  const id = 881400100 + i,
    init = initData({ id, first_name: n.split(' ')[1], last_name: n.split(' ')[0] });
  await api({ a: 'tg.reg', init, gr: '103', name: n });
  await A({ a: 'mem.add', tg: id, gr: '103' });
  const r = await api({ a: 'tg.auth', init });
  U.push({ id, n, stok: r.stok });
}
console.log('talabalar', U.filter(u => u.stok).length);
const g = await A({ a: 'sub.grant', gr: '103', name: NAMES[0], days: 30, note: 'demo' });
console.log('premium', g.ok, g.err || '');
// faollik: Kun testi va serial (reyting, seriya)
for (const u of U.slice(0, 9)) {
  const k = await api({ a: 'kun.get', stok: u.stok });
  if (k.ok) await api({ a: 'kun.done', stok: u.stok, ok: 3 + (u.id % 3) });
}
// o'tgan seminar (arxiv, liga, natijalar)
const sem = async (plan, finish) => {
  const r = await A({ a: 'ses.open', gr: '103', mid: 'm05', drv: 1, plan });
  const room = r.room;
  for (const [i, u] of U.slice(0, 10).entries())
    await api({ a: 'join', room, sid: ('dm' + i).padEnd(14, 'x'), team: ['BAYT', 'LOGOS', 'SIGMA'][i % 3], name: u.n });
  const cmd = c => A({ a: 'ses.cmd', room, c });
  let s = await cmd('next');
  for (let step = 0; step < (finish ? 120 : 1) && !(s.end || s.st?.ended); step++) {
    const P = await A({ a: 'ses.pult', room });
    if (P.st?.ph === 'q' && !P.st.reveal && P.q)
      for (const [i] of U.slice(0, 10).entries()) {
        if (i === 9) continue;
        const v = P.q.typ === 'pair' ? P.q.c.join(',') : i % 4 === 3 ? (P.q.c + 1) % (P.q.o?.length || 2) : P.q.c;
        await api({ a: 'ans', room, sid: ('dm' + i).padEnd(14, 'x'), q: P.oid || P.q.id, v });
      }
    if (!finish) break;
    s = await cmd('next');
  }
  return room;
};
await sem(
  [
    { k: 'Q', n: 10 },
    { k: 'B', n: 6, sec: 8 },
    { k: 'J', n: 2 },
    { k: 'z', n: 1 },
  ],
  true,
);
const live = await sem(
  [
    { k: 'Q', n: 10, ts: ['m05', 'm06'] },
    { k: 'B', n: 8, sec: 6 },
    { k: 'T', n: 6 },
    { k: 'J', n: 2 },
  ],
  false,
);
const qv = await A({ a: 'qvz.new', gr: '103', ts: ['m05', 'm06'], n: 10, until: Date.now() + 864e5 });
console.log('vazifa', qv.ok);
fs.writeFileSync(
  new URL('./_demo.json', import.meta.url),
  JSON.stringify(
    { tok: TOK, room: live, prem: link(U[0].id, NAMES[0]), free: link(U[1].id, NAMES[1]), pk0: null },
    null,
    1,
  ),
);
console.log('xona', live, 'ok');
