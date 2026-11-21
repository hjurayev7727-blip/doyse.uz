// 13.10 yangi o'yinlar (QARORLAR-QUIZ-NURPAY 62–65, 109–110): Tayyorlov — Bo'ron, Juftlash, Tasnif; seminar — Bo'ron bandi (vaqtni ustoz belgilaydi), yangi Juftlash/Tasnif kontenti.
// Oldindan: sh test/reset.sh; wrangler dev --local (8787). Ishga tushirish: node test/oyin33.test.mjs [baseUrl]
const BASE = process.argv[2] || 'http://127.0.0.1:8787/api';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });

// Tayyorlov: Premium test profili
const ko = await A({ a: 'ko.start', gr: '104', tier: 'p' }),
  S = { stok: ko.stok };
let r = await api({ a: 'g31.list', ...S });
const L = (r.games || []).filter(g => ['boron', 'juft', 'tasnif'].includes(g.id));
ok(
  L.length === 3 && L.every(g => g.st === 'open'),
  'g31.list: Bo‘ron, Juftlash, Tasnif ochiq',
  r.games?.map(g => g.id + ':' + g.st),
);
r = await api({ a: 'g31.start', ...S, id: 'boron' });
ok(
  r.ok && r.qs.length === 15 && r.qs.every(q => q.o.length === 3 && q.c >= 0 && q.c < 3 && q.q) && r.sec === 8,
  'Bo‘ron: 15 savol, 3 variant, 8 s',
  r.qs?.[0],
);
r = await api({ a: 'g31.start', ...S, id: 'juft', ts: ['m05'] });
ok(
  r.ok &&
    r.sets.length === 5 &&
    r.sets.every(s => s.p.length === 3 && s.p.every(p => p[0] && p[1] && p[1].length <= 70)),
  'Juftlash: 5 to‘plam × 3 juft, qisqa ta’rif',
  r.sets?.[0],
);
r = await api({ a: 'g31.start', ...S, id: 'tasnif', ts: ['m05'] });
ok(
  r.ok && r.set && r.set.cards.length === 10 && r.set.cards.every(c => c.c >= 0 && c.c < r.set.cats.length),
  'Tasnif: 10 karta, toifa indeksi',
  r.set?.title,
);
const fr = await A({ a: 'ko.start', gr: '104', tier: 'f' });
r = await api({ a: 'g31.start', stok: fr.stok, id: 'boron' });
ok(r.err === 'premium', 'bepul — Premium kerak', r);

// Seminar: Bo'ron bandi — ustoz vaqti
r = await A({
  a: 'ses.open',
  gr: '104',
  mid: 'm05',
  plan: [
    { k: 'Q', n: 10 },
    { k: 'B', n: 6, sec: 5 },
    { k: 'J', n: 2 },
    { k: 'T', n: 4 },
  ],
});
const ROOM = r.room,
  sl = Object.entries(r.plan || {}).find(([, k]) => k === 'B')?.[0];
ok(
  r.ok && sl && r.stages[sl].length === 6 && r.stages[sl].every(id => /^g_m05_b\d+$/.test(id)),
  'ses.open: Bo‘ron bandi (6 savol)',
  r.plan,
);
const js = Object.entries(r.plan || {}).find(([, k]) => k === 'J')?.[0],
  ts = Object.entries(r.plan || {}).find(([, k]) => k === 'T')?.[0];
ok(js && ts && r.stages[js].length === 2 && r.stages[ts].length === 4, 'Juftlash va Tasnif bandlari', r.stages);
const cmd = c => A({ a: 'ses.cmd', room: ROOM, c });
r = await cmd('next'); // 1-band (Quiz)
for (let i = 0; i < 80 && !(r.st?.stg === sl && r.st.ph === 'q'); i++) r = await cmd('next');
const P = await A({ a: 'ses.pult', room: ROOM }),
  left = P.st.dl - P.st.sv;
ok(P.st.stg === sl && left > 4000 && left <= 11100, 'Bo‘ron savoli: ustoz belgilagan 5 s (+6 s ochilish)', {
  left,
  stg: P.st.stg,
});
r = await cmd('next');
r = await cmd('next');
const P2 = await A({ a: 'ses.pult', room: ROOM });
ok(P2.st.idx === 1 && P2.st.dl - P2.st.sv <= 5100, 'Bo‘ron 2-savol: 5 s', P2.st.dl - P2.st.sv);
await cmd('end');

console.log(`oyin33: ${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => console.log('  ✗ ' + f));
process.exit(fails.length ? 1 : 0);
