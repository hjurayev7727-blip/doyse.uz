// Doyse v9 yangi imkoniyatlari testlari: node test/v9.test.mjs [baseUrl]
// Oldindan: toza D1 (schema.sql + test/seed.sql, parol "testparol1").
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const BASE = process.argv[2] || 'http://127.0.0.1:8787/api';
const sql = q =>
  execSync(`npx wrangler d1 execute doyse --local --command ${JSON.stringify(q)}`, {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    stdio: 'pipe',
  });
const WSB = BASE.replace(/^http/, 'ws') + '/ws';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const sleep = ms => new Promise(r => setTimeout(r, ms));

// WebSocket mijozi: RPC + kelgan holatlar
function wsClient(q) {
  const ws = new WebSocket(WSB + '?' + new URLSearchParams(q));
  const C = { ws, st: [], chg: 0, pend: {}, seq: 0, open: false };
  C.ready = new Promise((res, rej) => {
    ws.onopen = () => {
      C.open = true;
      res();
    };
    ws.onerror = e => rej(e);
  });
  ws.onmessage = e => {
    if (e.data === 'pong') {
      C.pong = 1;
      return;
    }
    const m = JSON.parse(e.data);
    if (m.t === 'st') C.st.push(m.d);
    else if (m.t === 'chg') C.chg++;
    else if (m.id != null && C.pend[m.id]) {
      C.pend[m.id](m.r);
      delete C.pend[m.id];
    }
  };
  C.rpc = o =>
    new Promise(res => {
      const id = ++C.seq;
      C.pend[id] = res;
      ws.send(JSON.stringify({ id, ...o }));
      setTimeout(() => {
        if (C.pend[id]) {
          delete C.pend[id];
          res({ timeout: 1 });
        }
      }, 5000);
    });
  C.last = () => C.st[C.st.length - 1];
  C.close = () => {
    try {
      ws.close();
    } catch {}
  };
  return C;
}
const waitFor = async (fn, ms = 4000) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    if (fn()) return true;
    await sleep(50);
  }
  return false;
};

let r = await api({ a: 'login', pw: 'testparol1' });
const TOK = r.tok;
ok(TOK, 'login', r);
const A = o => api({ tok: TOK, ...o });

// --- 1. default open [] va jamoa nomini o'zgartirish (ren + liga ko'chishi) ---
r = await api({ a: 'bank', gr: '104' });
ok(
  r.ok && r.open.length === 15 && Object.keys(r.bank.Q).length === 0,
  'standart: yakka mashqda 15 missiya ochiq, pullik guruhda savol yo‘q',
  r.open,
);
r = await A({
  a: 'liga.add',
  gr: '104',
  delta: { BAYT: 5, LOGOS: 2.5 },
  hist: { d: '2026-09-23', mid: 'm01', room: 'AAAAA' },
});
ok(r.ok && r.cum.BAYT === 5 && r.cum.LOGOS === 2.5 && r.hist.length === 1, 'liga.add', r);
r = await A({ a: 'liga.add', gr: '104', delta: { BAYT: 1 }, hist: { d: '2026-09-23', mid: 'm01', room: 'AAAAA' } });
ok(r.cum.BAYT === 6 && r.hist.length === 1, 'liga.add qayta (hist dublikatsiz)', r);
r = await A({ a: 'teams.set', gr: '104', teams: ['BAYT-2', 'LOGOS', 'SIGMA'], ren: { BAYT: 'BAYT-2' } });
ok(
  r.ok && r.ren.BAYT === 'BAYT-2' && r.cum['BAYT-2'] === 6 && r.cum.BAYT === undefined,
  "teams.set ren + liga ko'chdi",
  r,
);
r = await api({ a: 'teams', gr: '104' });
ok(r.ren.BAYT === 'BAYT-2' && r.ok2.split(',').length === 15, 'teams: ren va ok2', r);
r = await A({ a: 'teams.set', gr: '104', teams: ['BAYT-3', 'LOGOS', 'SIGMA'], ren: { 'BAYT-2': 'BAYT-3' } });
ok(r.ren.BAYT === 'BAYT-3' || r.ren['BAYT-2'] === 'BAYT-3', 'ren zanjiri', r.ren);

// --- 2. jonli seminar: WebSocket orqali ---
const Q = (await A({ a: 'bank.all' })).bank.Q;
const byStage = s =>
  Object.values(Q)
    .filter(q => q.st === 'm02' + s)
    .map(q => q.id);
const stages = { a: byStage('a').slice(0, 2), b: [], c: [], d: [], z: byStage('z').slice(0, 1) };
r = await A({ a: 'ses.open', gr: '104', mid: 'm02', stages });
const ROOM = r.room;
ok(r.ok, 'ses.open', r);

{
  const bw = wsClient({ room: 'ZZZZZ' });
  let rej = false;
  try {
    await bw.ready;
  } catch {
    rej = true;
  }
  ok(rej, "ws: yo'q xona rad");
}
{
  const g = await fetch(BASE + '/ws?room=' + ROOM);
  ok(g.status === 426, "ws: upgrade'siz GET 426", g.status);
}

const SA = 'sidwsaaaaaaaaaa1',
  SB = 'sidwsbbbbbbbbbb2';
const a1 = wsClient({ room: ROOM, sid: SA });
await a1.ready;
ok(a1.open, 'ws ulandi');
// eski jamoa nomi (BAYT) bilan qo'shilish -> yangi nomga o'tadi
r = await a1.rpc({ a: 'join', sid: SA, team: 'BAYT', name: 'Karimov Aziz' });
ok(r.ok && r.team === 'BAYT-3', 'ws join, eski jamoa -> yangi', r);
r = await a1.rpc({ a: 'st', sid: SA });
ok(r.ok && r.ph === 'lobby' && r.n === 1 && r.ren && r.sv > 0, 'ws st', r);
const t1 = wsClient({ room: ROOM, role: 't' });
await t1.ready;
r = await t1.rpc({ a: 'ses.data' });
ok(r.err === 'auth', 'shtab ws avtorizatsiyasiz rad', r);
r = await t1.rpc({ a: 'auth', tok: 'x'.repeat(48) });
ok(r.err === 'auth', "shtab ws noto'g'ri token");
r = await t1.rpc({ a: 'auth', tok: TOK });
ok(r.ok, 'shtab ws auth');
r = await a1.rpc({ a: 'ses.push', ph: 'q', si: 0, idx: 0 });
ok(r.err === 'role', 'talaba ses.push qila olmaydi', r);

// HTTP orqali qo'shilgan talaba -> shtabga chg, talabalarga n yangilanadi
const n0 = a1.st.length,
  c0 = t1.chg;
r = await api({ a: 'join', room: ROOM, sid: SB, team: 'LOGOS', name: 'Olimova Nigora' });
ok(r.ok, 'http join');
ok(await waitFor(() => t1.chg > c0), 'shtab chg (join)');
ok(await waitFor(() => a1.st.length > n0 && a1.last().n === 2), 'talabaga yangi n (broadcast)', a1.last());

// shtab savolni ochadi (ws) -> talabaga darhol holat
const q0 = Q[stages.a[0]];
const n1 = a1.st.length,
  tPush = Date.now();
r = await t1.rpc({ a: 'ses.push', ph: 'q', si: 0, idx: 0, left: 2500 });
ok(r.ok && r.open === q0.id && r.dl > 0, 'ws ses.push', r);
ok(await waitFor(() => a1.st.length > n1 && a1.last().q?.id === q0.id), 'broadcast: savol', a1.last()?.ph);
ok(Date.now() - tPush < 1500, 'broadcast tez (<1,5 s)', Date.now() - tPush);
ok(a1.last().q.c === undefined && Array.isArray(a1.last().kk), "broadcastda javob yo'q, kk bor");
const good = q0.typ === 'multi' ? q0.c.join(',') : q0.c;
const c1 = t1.chg;
r = await a1.rpc({ a: 'ans', sid: 'boshqasiddddddd9', q: q0.id, v: good });
ok(r.ok && !r.dup, 'ws ans (sid ulanishdan olinadi)', r);
r = await a1.rpc({ a: 'ans', q: q0.id, v: good });
ok(r.dup === 1, 'ws ans dup');
ok(await waitFor(() => t1.chg > c1), 'shtab chg (ans)');
r = await t1.rpc({ a: 'ses.data', since: 0 });
ok(
  r.ok &&
    r.answers.length === 1 &&
    r.answers[0].sid === SA &&
    r.answers[0].team === 'BAYT-3' &&
    r.answers[0].name === 'Karimov Aziz',
  'ses.data (ism/jamoa join dan)',
  r.answers,
);
ok(r.room.dl > 0 && r.room.sv > 0, 'ses.data dl/sv');
// muddat tugaganda alarm -> reveal broadcast (shtab hech narsa bosmaydi)
ok(
  await waitFor(() => a1.last().reveal === 1 && a1.last().q?.c !== undefined, 7000),
  'alarm: muddat tugagach avtomatik reveal',
  a1.last()?.reveal,
);

// kick -> kk ro'yxatida
r = await t1.rpc({ a: 'ses.kick', sid: SB });
ok(r.ok, 'ws kick');
ok(await waitFor(() => (a1.last().kk || []).includes(SB)), 'kk broadcast');
await t1.rpc({ a: 'ses.unkick', sid: SB });

// ping/pong (DO uyg'otilmaydi)
a1.ws.send('ping');
ok(await waitFor(() => a1.pong), 'ping-pong');

// tezlik cheklovi: 10 s da 40 dan ko'p xabar -> ulanish yopiladi
const spam = wsClient({ room: ROOM, sid: 'sidspamspamspam1' });
await spam.ready;
let closed = false;
spam.ws.onclose = () => {
  closed = true;
};
for (let i = 0; i < 45; i++) spam.ws.send(JSON.stringify({ id: i, a: 'st' }));
ok(await waitFor(() => closed), 'spam ulanish yopildi');

// server holati: ulanishlar soni
r = await A({ a: 'srv.stat' });
const rr = (r.rooms || []).find(x => x.room === ROOM);
ok(r.ok && rr && rr.ws && rr.ws.s >= 1 && rr.ws.t === 1 && r.today.req > 0, 'srv.stat', {
  rooms: r.rooms,
  today: r.today,
});

// yakun -> ended broadcast
const n2 = a1.st.length;
r = await t1.rpc({ a: 'ses.end' });
ok(r.ok, 'ws ses.end');
ok(await waitFor(() => a1.st.length > n2 && a1.last().ended === 1), 'ended broadcast');
r = await t1.rpc({ a: 'ses.push', ph: 'q', si: 0, idx: 0 });
ok(r.err === 'ended', 'yopiq xonaga push rad', r);
a1.close();
t1.close();
spam.close();

// --- 3. talaba progressi: PIN ---
const P = { gr: '105', name: 'Tursunov Bekzod' };
r = await api({
  a: 'prog.save',
  ...P,
  pin: '1111',
  blob: { xp: 70, prog6: { 'm01.a': { stars: '<img src=x onerror=alert(1)>', done: 1, xp: 30 } } },
});
ok(r.ok, 'prog.save PIN bilan', r);
r = await api({ a: 'prog.load', ...P, pin: '1111' });
ok(r.blob?.xp === 70 && r.blob.prog6['m01.a'].stars === 0, 'prog.load: XSS tozalangan', r.blob);
r = await api({ a: 'prog.load', ...P, pin: '2222' });
ok(r.err === 'pin' && r.left === 4, "noto'g'ri PIN", r);
r = await api({ a: 'prog.save', ...P, pin: '2222', blob: { xp: 1 } });
ok(r.err === 'pin', "begona PIN bilan ustidan yozib bo'lmaydi", r);
for (let i = 0; i < 4; i++) r = await api({ a: 'prog.load', ...P, pin: '3333' });
ok(r.err === 'pinlock', '5 xato PIN -> blok', r);
r = await api({ a: 'prog.load', ...P, pin: '1111' });
ok(r.err === 'pinlock', "blokda to'g'ri PIN ham kutadi");

// --- 4. zaxira: eksport / snapshot / tiklash / import ---
// v10: ses.end serverda arxiv yozadi — shu testda eski arxiv oqimi alohida tekshiriladi
r = await A({ a: 'arch.list' });
ok(r.list.length === 1 && r.list[0].srv === 1, 'v10: ses.end server arxivi', r.list?.length);
await A({ a: 'arch.clear', confirm: 'TOZALASH' });
await A({ a: 'arch.add', rec: { id: 'z1', gr: '105', ts: 5, studs: [] } });
r = await A({ a: 'bk.export', part: 'kv' });
ok(
  r.ok && r.rows.some(x => x[0] === 'cfg_104' && x[1].teams.includes('BAYT-3')),
  'bk.export kv',
  r.rows?.map(x => x[0]),
);
const kvRows = r.rows;
r = await A({ a: 'bk.export', part: 'arch' });
ok(r.ok && r.rows.length === 1 && r.rows[0].json.id === 'z1' && r.next === null, 'bk.export arch', r);
const archRows = r.rows;
r = await A({ a: 'bk.export', part: 'prog' });
ok(r.ok && r.rows.length === 1 && r.rows[0].ph.length === 64, 'bk.export prog', r);
const progRows = r.rows;
r = await A({ a: 'bk.snap', label: 'test' });
ok(r.ok && /^\d{4}-\d\d-\d\d-test-\d{4}$/.test(r.day), 'bk.snap', r);
const SNAP = r.day;
// v14: snapshotdan keyin — yangi talaba (PIN bilan) va mavjud talabaning yangiroq progressi; tiklash ularni o'chirmasligi kerak
r = await api({ a: 'prog.save', gr: '105', name: 'Keyin Keldi', pin: '4321', blob: { xp: 5 } });
ok(r.ok, 'snapshotdan keyin yangi talaba', r);
sql(`UPDATE prog SET ts = ts + 1000, json = '{"xp":99}' WHERE k = '${progRows[0].k}'`);
r = await A({ a: 'arch.clear' });
ok(r.err === 'confirm', 'arch.clear tasdiqsiz rad');
r = await A({ a: 'arch.clear', confirm: 'TOZALASH' });
ok(r.ok, 'arch.clear');
r = await A({ a: 'arch.list' });
ok(r.list.length === 0, "arxiv bo'sh");
r = await A({ a: 'bk.snaps' });
ok(r.ok && r.list.some(x => x.day === SNAP && x.a === 1 && x.p === 1), 'bk.snaps', r.list);
r = await A({ a: 'bk.restore', day: SNAP });
ok(r.ok && r.pre, 'bk.restore', r);
r = await A({ a: 'arch.list' });
ok(r.list.length === 1 && r.list[0].id === 'z1', 'tiklangan arxiv');
r = await api({ a: 'prog.load', gr: '105', name: 'Keyin Keldi', pin: '4321' });
ok(r.ok && r.blob?.xp === 5, "v14: tiklash keyin ro'yxatdan o'tganni (PIN bilan) o'chirmaydi", r);
r = await A({ a: 'bk.export', part: 'prog' });
ok(r.rows.find(x => x.k === progRows[0].k)?.json.xp === 99, 'v14: yangiroq progress saqlanadi', r.rows);
sql(`DELETE FROM prog WHERE k = '${progRows[0].k}'`);
await A({ a: 'bk.restore', day: SNAP });
r = await A({ a: 'bk.export', part: 'prog' });
ok(r.rows.find(x => x.k === progRows[0].k)?.json.xp === 70, "v14: yo'qolgan yozuv snapshotdan tiklanadi", r.rows);
// v14: obuna va to'lovlar zaxirasi
sql(`INSERT INTO sub (pk, until, trial, src, ts) VALUES ('a:105:keyin keldi', ${Date.now() + 9e8}, 1, 'stars', 1)`);
sql(
  `INSERT INTO pay (id, pk, gr, name, method, amount, days, status, ts) VALUES ('Dtest1', 'a:105:keyin keldi', '105', 'Keyin Keldi', 'manual', 19000, 30, 'paid', 5)`,
);
r = await A({ a: 'bk.export', part: 'sub' });
ok(r.ok && r.rows.length === 1 && r.rows[0].src === 'stars' && r.next === null, 'bk.export sub', r);
const subRows = r.rows;
r = await A({ a: 'bk.export', part: 'pay' });
ok(r.ok && r.rows.length === 1 && r.rows[0].id === 'Dtest1', 'bk.export pay', r);
const payRows = r.rows;
r = await A({ a: 'bk.import', part: 'sub', rows: [{ ...subRows[0], until: 5, src: 'trial' }] });
ok(r.ok && r.n === 1, 'bk.import sub', r);
r = await A({ a: 'bk.export', part: 'sub' });
ok(r.rows[0].until === subRows[0].until && r.rows[0].src === 'stars', 'import: kattaroq muddat qoladi', r.rows);
sql(`DELETE FROM pay`);
r = await A({ a: 'bk.import', part: 'pay', rows: payRows.concat([{ id: 'x y', pk: 'a', method: 'm', ts: 1 }]) });
ok(r.ok && r.n === 1, 'bk.import pay (yaroqsiz tashlanadi)', r);
r = await A({ a: 'bk.export', part: 'pay' });
ok(r.rows.length === 1 && r.rows[0].status === 'paid' && r.rows[0].amount === 19000, 'pay tiklandi', r.rows);
await A({ a: 'arch.clear', confirm: 'TOZALASH' });
r = await A({ a: 'bk.import', part: 'arch', rows: archRows });
ok(r.ok && r.n === 1, 'bk.import arch', r);
r = await A({ a: 'bk.import', part: 'kv', rows: kvRows.concat([['pw', { s: 'x', h: 'y' }]]) });
ok(r.ok && r.n === kvRows.length, "bk.import kv (pw o'tkazilmaydi)", r);
r = await A({ a: 'bk.import', part: 'prog', rows: progRows });
ok(r.ok && r.n === 1, 'bk.import prog', r);
r = await api({ a: 'login', pw: 'testparol1' });
ok(r.tok, "import dan keyin parol o'zgarmagan");

// --- 5. token alohida qatorda; chpw barcha tokenlarni bekor qiladi ---
const T2 = (await api({ a: 'login', pw: 'testparol1' })).tok;
r = await api({ a: 'chpw', tok: T2, old: 'testparol1', pw: 'yangiparol2' });
ok(r.tok && r.rc, 'chpw', r);
ok((await A({ a: 'cfg' })).err === 'auth', 'chpw dan keyin eski token bekor');
r = await api({ a: 'chpw', tok: r.tok, old: 'yangiparol2', pw: 'testparol1' });
ok(r.tok, 'parol qaytarildi');

console.log(`${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => {
  console.log(' ✗ ' + f);
});
process.exit(fails.length ? 1 : 0);
