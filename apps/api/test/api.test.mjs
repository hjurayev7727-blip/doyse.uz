// DOYSE v8 API avtotestlari: node test/api.test.mjs [baseUrl]
// Oldindan: schema.sql + test/seed.sql (parol "testparol1") mahalliy D1 ga yuklangan bo'lishi kerak.
const BASE = process.argv[2] || 'http://127.0.0.1:8787/api';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ping / init / auth
const ping = await (await fetch(BASE + '?action=ping')).json();
ok(ping.ok && ping.v === 10 && ping.q === 570, 'ping', ping);
let r = await api({ a: 'init' });
ok(r.ok && r.v === 10 && r.set === 1 && r.setup === 0, 'init', r);
ok((await api({ a: 'cfg' })).err === 'auth', 'admin tokensiz');
ok((await api({ a: 'me', code: 'X' })).err === 'unknown', "eski kod amali yo'q");
r = await api({ a: 'roster.set', gr: '105', text: 'X: A B' });
ok(r.err && !r.ok, 'roster.set — faqat admin (tokensiz rad etiladi)', r);
r = await api({ a: 'login', pw: 'xato123456' });
ok(r.err === 'pw' && r.left === 4, 'login xato', r);
r = await api({ a: 'login', pw: 'testparol1' });
ok(r.tok?.length === 48, 'login', r);
const TOK = r.tok,
  A = o => api({ tok: TOK, ...o });

// guruh sozlamalari
r = await A({ a: 'cfg' });
ok(r.ok && r.groups['105'].teams.length === 5 && !('roster' in r.groups['105']), 'cfg', r);
r = await A({ a: 'teams.set', gr: '105', teams: ['o‘g‘lonlar', 'Logos', 'SIGMA', 'SIGMA'] });
ok(r.ok && r.teams.join() === 'OʻGʻLONLAR,LOGOS,SIGMA', 'teams.set', r);
r = await A({ a: 'teams.set', gr: '105', teams: [] });
ok(r.err === 'teams', "teams.set bo'sh");
r = await A({ a: 'cfg' });
ok(r.groups['105'].teams[0] === 'OʻGʻLONLAR', 'teams saqlangan');
r = await api({ a: 'teams', gr: '105' });
ok(r.ok && r.teams.length === 3 && r.live === '', 'teams (talaba)', r);
r = await A({ a: 'open.set', gr: '105', open: ['m01', 'm02', 'ev:m02e3', 'bad', 'm99'] });
ok(r.ok && r.open.join() === 'm01,m02,ev:m02e3', 'open.set', r);
await A({ a: 'plan.free', gr: '105', free: 1 }); // v10: standart — pullik, bu test bank tarkibini tekshiradi
r = await api({ a: 'bank', gr: '105' });
const ids = Object.keys(r.bank?.Q || {});
ok(
  r.ok && ['m01', 'm02', 'm09', 'm15'].every(m => ids.some(i => r.bank.Q[i].m === m)),
  'bank: yakka mashqda barcha missiyalar',
  ids.length,
);
ok(
  r.ev
    .map(d => d.id)
    .sort()
    .join() === 'm01e1,m02e1,m02e3',
  'bank ev',
  r.ev?.map(d => d.id),
);
ok((await api({ a: 'bank', gr: 'G1' })).err === 'gr', "bank noto'g'ri guruh");
r = await A({ a: 'bank.all' });
ok(
  r.ok &&
    Object.keys(r.bank.Q).filter(
      id => !id.startsWith('g_') && !/^(dh|xo|kh|fh|mo|mu|mh|dq|gm)_/.test(id) && !/^np\d/.test(id),
    ).length === 570 &&
    Object.keys(r.bank.Q).filter(id => id.startsWith('dh_')).length === 599 &&
    Object.keys(r.bank.Q).some(id => /^g_m\d\d_[tjd]/.test(id)),
  'bank.all',
);

// jonli seminar
const Q = (await A({ a: 'bank.all' })).bank.Q;
const byStage = s =>
  Object.values(Q)
    .filter(q => q.st === 'm01' + s)
    .map(q => q.id);
const stages = { a: byStage('a').slice(0, 2), b: byStage('b').slice(0, 1), c: [], d: [], z: [] };
r = await A({ a: 'ses.open', gr: '105', mid: 'm01', stages });
ok(r.ok && r.room.length === 5 && r.open.includes('ev:m01e1'), 'ses.open', r);
const ROOM = r.room;
r = await api({ a: 'teams', gr: '105' });
ok(r.live === ROOM, 'teams.live');
r = await A({ a: 'cfg' });
ok(
  r.groups['105'].live?.room === ROOM && r.groups['105'].live.mid === 'm01' && r.groups['104'].live === null,
  'cfg.live',
  r.groups['105'].live,
);
r = await api({ a: 'room', room: ROOM.toLowerCase() });
ok(r.ok && r.gr === '105' && r.lobby === 1, 'room', r);
const S1 = 'sidaaaaaaaaaaaa1',
  S2 = 'sidbbbbbbbbbbbb2';
r = await api({ a: 'join', room: ROOM, sid: S1, team: 'LOGOS', name: 'Ali' });
ok(r.err === 'name', "join ismsiz/1 so'z", r);
r = await api({ a: 'join', room: ROOM, sid: S1, team: 'LOGOS', name: 'Aliyev <b>Ali' });
ok(r.ok && r.name === 'Aliyev Bali', 'join', r);
r = await api({ a: 'join', room: ROOM, sid: S1, team: 'LOGOS', name: 'Aliyev Ali' });
ok(r.dup === 1, 'join dup');
r = await api({ a: 'join', room: ROOM, sid: S2, team: 'NOPE', name: 'Valiyev Vali' });
ok(r.err === 'team', "join noto'g'ri jamoa");
r = await api({ a: 'join', room: ROOM, sid: 'x', team: 'LOGOS', name: 'Valiyev Vali' });
ok(r.err === 'sid', 'join sid');
await api({ a: 'join', room: ROOM, sid: S2, team: 'SIGMA', name: 'Valiyev Vali' });
r = await api({ a: 'st', room: ROOM, sid: S1 });
ok(r.ok && r.ph === 'lobby' && r.n === 2 && r.q === null, 'st lobby', r);

const q0 = Q[stages.a[0]];
r = await A({ a: 'ses.push', room: ROOM, ph: 'q', si: 0, idx: 0 });
ok(r.ok && r.open === q0.id, 'ses.push q', r);
r = await api({ a: 'st', room: ROOM, sid: S1 });
ok(r.q?.id === q0.id && r.q.c === undefined && r.q.left > 0, 'st savol (javobsiz)', r.q);
const good = q0.typ === 'multi' ? q0.c.join(',') : q0.c;
r = await api({ a: 'ans', room: ROOM, sid: S1, team: 'LOGOS', q: q0.id, v: good });
ok(r.ok && !r.dup, 'ans', r);
r = await api({ a: 'ans', room: ROOM, sid: S1, team: 'LOGOS', q: q0.id, v: good });
ok(r.dup === 1, 'ans dup');
r = await api({ a: 'ans', room: ROOM, sid: S2, team: 'SIGMA', q: 'boshqa', v: 0 });
ok(r.err === 'closed', 'ans yopiq savol');
r = await api({ a: 'ans', room: ROOM, sid: 'sidcccccccccccc3', team: 'SIGMA', q: q0.id, v: good });
ok(r.err === 'nojoin', "ans qo'shilmagan");
r = await api({ a: 'st', room: ROOM, sid: S1 });
ok(r.my && r.my.ok === undefined, 'st my (ochilmagan)', r.my);
r = await A({ a: 'ses.push', room: ROOM, reveal: 1 });
r = await api({ a: 'st', room: ROOM, sid: S1 });
ok(r.reveal === 1 && r.my?.ok === 1 && r.q.c !== undefined, 'st reveal', r.my);
r = await api({ a: 'ans', room: ROOM, sid: S2, team: 'SIGMA', q: q0.id, v: good });
ok(r.err === 'revealed', 'ans reveal dan keyin');

r = await A({ a: 'ses.push', room: ROOM, ph: 'q', si: 0, idx: 1, pz: 1 });
r = await api({ a: 'st', room: ROOM, sid: S2 });
ok(r.pz === 1 && r.q.left > 0, 'pauza', r.pz);
r = await api({ a: 'ans', room: ROOM, sid: S2, team: 'SIGMA', q: stages.a[1], v: 0 });
ok(r.err === 'paused', 'ans pauzada');
await A({ a: 'ses.push', room: ROOM, pz: 0, lk: 1 });
r = await api({ a: 'ans', room: ROOM, sid: S2, team: 'SIGMA', q: stages.a[1], v: 0 });
ok(r.err === 'locked', 'ans qulf');
await A({ a: 'ses.push', room: ROOM, lk: 0 });
r = await api({ a: 'ans', room: ROOM, sid: S2, team: 'SIGMA', q: stages.a[1], v: 0 });
ok(r.ok || r.err === 'bad', 'ans 2', r);

r = await A({ a: 'ses.data', room: ROOM });
ok(r.ok && r.students.length === 2 && r.answers.length >= 1 && r.last > 0, 'ses.data', r);
const last = r.last;
r = await A({ a: 'ses.data', room: ROOM, since: last });
ok(r.delta === 1 && r.students.length === 0 && r.answers.length === 0, 'ses.data delta');
await A({ a: 'ses.kick', room: ROOM, sid: S2 });
r = await api({ a: 'st', room: ROOM, sid: S2 });
ok(r.kicked === 1, 'kick st');
r = await A({ a: 'ses.data', room: ROOM });
ok(r.students.length === 1 && r.kicked.includes(S2), 'kick data');
r = await A({ a: 'ses.unkick', room: ROOM, sid: S2 });
ok(r.kicked.length === 0, 'unkick');

r = await A({ a: 'ses.push', room: ROOM, ph: 'vote', si: 4, idx: -1 });
r = await api({ a: 'ans', room: ROOM, sid: S1, team: 'LOGOS', q: 'vote_m01', v: 1 });
ok(r.ok, 'ovoz', r);
r = await api({ a: 'ans', room: ROOM, sid: S2, team: 'SIGMA', q: 'vote_m01', v: 999 });
ok(r.err === 'bad', "ovoz noto'g'ri");
r = await api({ a: 'roomev', room: ROOM });
ok(r.ok && r.ev.length === 3, 'roomev', r.ev?.length);

// liga / arxiv / progress
r = await A({
  a: 'liga.set',
  gr: '105',
  cum: { LOGOS: 12.345, '<x>': 'a' },
  hist: [{ d: '2026-09-22', mid: 'm01', room: ROOM }],
});
ok(r.ok, 'liga.set');
r = await api({ a: 'pub', gr: '105' });
ok(r.cum.LOGOS === 12.3 && r.live === ROOM, 'pub', r);
r = await A({ a: 'arch.add', rec: { id: 'r1', gr: '105', ts: 1, x: 1 } });
ok(r.ok && !r.dup, 'arch.add');
r = await A({ a: 'arch.add', rec: { id: 'r1', gr: '105', ts: 1 } });
ok(r.dup === 1, 'arch dup');
r = await A({ a: 'arch.list' });
ok(r.list.length === 1 && r.list[0].x === 1, 'arch.list', r);
r = await api({ a: 'prog.save', gr: '105', name: '  Ali   Valiyev ', blob: { xp: 50 } });
ok(r.err === 'nopin', 'prog.save PINsiz', r);
r = await api({ a: 'prog.save', gr: '105', name: '  Ali   Valiyev ', pin: '1234', blob: { xp: 50 } });
ok(r.ok, 'prog.save', r);
r = await api({ a: 'prog.load', gr: '105', name: 'ali valiyev', pin: '1234' });
ok(r.blob?.xp === 50, 'prog.load', r);
r = await api({ a: 'prog.load', gr: '105', name: '' });
ok(r.err === 'nokey', 'prog ismsiz');

r = await A({ a: 'ses.end', room: ROOM });
ok(r.ok, 'ses.end');
r = await api({ a: 'st', room: ROOM, sid: S1 });
ok(r.ended === 1, 'st ended');
r = await api({ a: 'join', room: ROOM, sid: 'sidddddddddddd4', team: 'LOGOS', name: 'Test Test' });
ok(r.err === 'room', 'join yopiq');
r = await api({ a: 'teams', gr: '105' });
ok(r.live === '', 'live tozalangan');

r = await A({ a: 'logout' });
ok(r.ok, 'logout');
ok((await A({ a: 'cfg' })).err === 'auth', 'logoutdan keyin token yaroqsiz');
for (let i = 0; i < 5; i++) r = await api({ a: 'login', pw: 'xato123456' });
ok(r.err === 'locked', '5 xato — blok', r);
ok((await api({ a: 'login', pw: 'testparol1' })).err === 'locked', "blokda to'g'ri parol ham rad");

console.log(`${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => {
  console.log(' ✗ ' + f);
});
process.exit(fails.length ? 1 : 0);
