// Ochiq dars yuklama testi: dars ekrani (od.get 0,7 s, od.st 2 s), pult (ses.pult + od.get 1,5 s), 28 talaba javoblari — N soniya.
// node test/od_load.mjs [baseUrl] [soniya] [poll=1|0]
const BASE = process.argv[2] || 'http://127.0.0.1:8787/api',
  SEC = +(process.argv[3] || 60),
  POLL = process.argv[4] !== '0';
const api = async o => {
  const r = await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } });
  if (r.status !== 200) throw new Error('HTTP ' + r.status + ' ' + o.a);
  return r.json();
};
const S = { ok: 0, bad: 0, err: {} };
const run = async o => {
  try {
    const r = await api(o);
    S.ok++;
    return r;
  } catch (e) {
    S.bad++;
    S.err[e.message] = (S.err[e.message] || 0) + 1;
    return null;
  }
};
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => run({ tok: TOK, ...o });
const o = await A({
  a: 'ses.open',
  gr: '103',
  mid: 'm08',
  drv: 1,
  od: 1,
  quiet: 1,
  ag: ['1-guruh', '2-guruh', '3-guruh', '4-guruh'],
  plan: [{ k: 'Q', n: 10 }],
});
const R = o.room,
  K = (await A({ a: 'ses.pult', room: R })).odk,
  sids = [];
for (let i = 0; i < 28; i++) {
  const sid = ('ld' + i).padEnd(14, 'x');
  sids.push(sid);
  await run({ a: 'join', room: R, sid, team: (i % 4) + 1 + '-guruh', name: 'Talaba ' + i });
}
await A({ a: 'ses.cmd', room: R, c: 'play', v: 0 });
// WebSocket mijozlar: doska (ko'rish kaliti) va ustoz pulti; WS=1 bo'lsa har 20 s da doska uziladi va qayta ulanadi
const WSON = process.env.WS === '1',
  WSB = BASE.replace(/^http/, 'ws') + '/ws?role=t&room=' + R;
const dev = 'ldev' + Math.random().toString(36).slice(2).padEnd(28, 'x'),
  c0 = await api({ a: 'dk.qr', dev });
await A({ a: 'dk.pair', scan: 'dk_' + c0.code });
const DKT = (await api({ a: 'dk.poll', dev })).tok;
let wsd = null,
  wst = null,
  wsm = 0;
const ulan = tk => {
  const w = new WebSocket(WSB);
  w.onopen = () => w.send(JSON.stringify({ a: 'auth', tok: tk, id: 1 }));
  w.onmessage = () => wsm++;
  w.onerror = () => {
    S.err.ws = (S.err.ws || 0) + 1;
  };
  return w;
};
if (WSON) {
  wsd = ulan(DKT);
  wst = ulan(TOK);
}
const end = Date.now() + SEC * 1000,
  iv = [];
if (WSON)
  iv.push(
    setInterval(() => {
      try {
        wsd.close();
      } catch {}
      wsd = ulan(DKT);
    }, 20000),
  );
if (POLL) {
  iv.push(setInterval(() => run({ a: 'od.get', k: K }), 700));
  iv.push(setInterval(() => run({ a: 'od.st', k: K, st: { b: 6, i: 20, n: 40, t: 'Blits', tm: '05:00' } }), 2000));
  iv.push(
    setInterval(() => {
      A({ a: 'ses.pult', room: R });
      run({ a: 'od.get', k: K });
    }, 1500),
  );
  iv.push(setInterval(() => run({ a: 'st', room: R }), 1000));
}
while (Date.now() < end) {
  const P = await A({ a: 'ses.pult', room: R });
  if (P?.st?.ph !== 'q') break;
  if (P.q && !P.st.reveal)
    await Promise.all(
      sids.map(sid =>
        run({ a: 'ans', room: R, sid, q: P.q.id, v: Math.random() < 0.7 ? P.q.c : (P.q.c + 1) % 4, ms: 3000 }),
      ),
    );
  await new Promise(z => setTimeout(z, 5000));
}
// Duel (zaxira o'yin) — 28 talaba juftma-juft
if (process.env.DUEL === '1') {
  let P = await A({ a: 'ses.pult', room: R });
  if (P.st.ph === 'q') {
    for (let i = 0; i < 12 && P.st.ph === 'q'; i++) {
      await A({ a: 'ses.cmd', room: R, c: 'skip' });
      P = await A({ a: 'ses.pult', room: R });
    }
  }
  await A({ a: 'ses.cmd', room: R, c: 'add', v: 1 });
  for (let i = 0; i < 40; i++) {
    P = await A({ a: 'ses.pult', room: R });
    if (P?.st?.ph !== 'q') break;
    if (P.q && !P.st.reveal)
      await Promise.all(
        sids.map(sid =>
          run({ a: 'ans', room: R, sid, q: P.q.id, v: Math.random() < 0.6 ? P.q.c : (P.q.c + 1) % 4, ms: 2500 }),
        ),
      );
    await new Promise(z => setTimeout(z, 4000));
  }
  console.log('duel tugadi:', (await A({ a: 'ses.pult', room: R }))?.st?.ph);
}
iv.forEach(clearInterval);
try {
  wsd?.close();
  wst?.close();
} catch {}
await A({ a: 'ses.cmd', room: R, c: 'end' });
console.log(
  `yuklama (${POLL ? 'polling' : 'pollingsiz'}${WSON ? ' + WebSocket' : ''}): ${S.ok} ok, ${S.bad} xato, ws xabar ${wsm}`,
  JSON.stringify(S.err),
);
process.exit(S.bad ? 1 : 0);
