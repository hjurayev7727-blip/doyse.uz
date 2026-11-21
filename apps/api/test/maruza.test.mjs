// Ma'ruza (20.10): bir nechta guruh bitta xonada — jamoa = guruh, ro'yxatsiz talaba tasdiqsiz kiradi, natija faqat ma'ruza hisobotida.
// node test/maruza.test.mjs (oldindan: sh test/reset.sh; wrangler dev --local --port 8787)
const BASE = 'http://127.0.0.1:8787/api';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });

// 104 da ro'yxat bor — oddiy seminarda ro'yxatsiz talaba tasdiq kutadi; ma'ruzada kutmaydi
await A({ a: 'roster.addOne', gr: '104', name: 'Ruyxatli Talaba', team: 'BAYT' });
await A({ a: 'tg.req', on: 1 }); // «bot majburiy» — ma'ruzada qo'llanmaydi
const Q = (await A({ a: 'bank.all' })).bank.Q;
const stages = {
  a: Object.values(Q)
    .filter(q => q.st === 'm01a')
    .map(q => q.id)
    .slice(0, 3),
  b: [],
  c: [],
  d: [],
  z: [],
};

let r = await A({ a: 'ses.open', gr: '104', lec: ['104'], mid: 'm01', stages });
ok(r.err === 'lec', 'bitta guruh — ma’ruza emas', r);
r = await A({ a: 'ses.open', gr: '104', lec: ['105', '104', '104', 'YOQ'], mid: 'm01', stages });
ok(r.ok && r.room, 'ma’ruza ochildi', r);
const ROOM = r.room;
r = await api({ a: 'room', room: ROOM });
ok(
  r.ok && r.gr === '104-105' && r.lec === 1 && r.teams.join() === '104,105',
  'xona: guruh 104-105, jamoalar = guruhlar',
  r,
);
r = await api({ a: 'teams', gr: '104' });
ok(!r.live, 'guruhning oddiy jonli xonasi emas', r);

const S1 = 'sidlec000000001a',
  S2 = 'sidlec000000002b',
  S3 = 'sidlec000000003c';
r = await api({ a: 'join', room: ROOM, sid: S1, name: 'Yangi Talaba' });
ok(r.err === 'team', 'guruhsiz — guruh so‘raladi', r);
r = await api({ a: 'join', room: ROOM, sid: S1, team: '104', name: 'Yangi Talaba' });
ok(r.ok && r.team === '104', 'ro‘yxatsiz, botsiz — darhol kirdi', r);
r = await api({ a: 'join', room: ROOM, sid: S2, team: '105', name: 'Ikkinchi Talaba' });
ok(r.ok && r.team === '105', '105 dan', r);
r = await api({ a: 'join', room: ROOM, sid: S3, team: 'BAYT', name: 'Begona Jamoa' });
ok(r.err === 'team', 'boshqa jamoa nomi — yo‘q', r);
r = await A({ a: 'dk.state', room: ROOM });
ok(r.ok && !(r.pend || []).length, 'kutayotganlar yo‘q', r.pend);

const q0 = Q[stages.a[0]],
  good = q0.typ === 'multi' ? q0.c.join(',') : q0.c;
await A({ a: 'ses.push', room: ROOM, ph: 'q', si: 0, idx: 0 });
r = await api({ a: 'ans', room: ROOM, sid: S1, team: '104', q: q0.id, v: good });
ok(r.ok, 'javob', r);
r = await api({ a: 'ans', room: ROOM, sid: S2, team: '105', q: q0.id, v: good });
ok(r.ok, 'javob 2', r);

// pult kartasi: 104 ustozi (faqat 104) ma'ruzani ko'radi va boshqaradi
await A({ a: 'tch.set', name: 'Bitta Guruhli', groups: ['104'], pw: 'bittaparol8' });
const L1 = await api({ a: 'login', pw: 'bittaparol8' }),
  T1 = o => api({ tok: L1.tok, ...o });
r = await T1({ a: 'pn.today' });
ok(
  r.live?.some(x => x.room === ROOM && x.lec?.join() === '104,105'),
  'pult: jonli ma’ruza kartasi (104 ustozida)',
  r.live,
);
r = await T1({ a: 'ses.pult', room: ROOM });
ok(r.ok && r.lec?.length === 2, 'guruhlardan birining ustozi pultni ochadi', r.err);
// 22.10: doska — ma'ruza xonasini topadi (dk.live) va WebSocket'ga ulanadi (canRoom: «104-105» ustoz guruhi emas edi → auth)
r = await T1({ a: 'dk.live' });
ok(
  r.ok && r.cur === ROOM && r.rooms.filter(x => x.room === ROOM).length === 1 && r.rooms[0].gr === '104-105',
  'doska: jonli ma’ruza xonasi',
  r,
);
r = await new Promise(res => {
  const w = new WebSocket(BASE.replace(/^http/, 'ws') + '/ws?role=t&room=' + ROOM),
    t = setTimeout(() => res({ err: 'timeout' }), 5000);
  w.onopen = () => w.send(JSON.stringify({ a: 'auth', tok: L1.tok, id: 1 }));
  w.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id === 1) {
      clearTimeout(t);
      w.close();
      res(m.r);
    }
  };
  w.onerror = () => res({ err: 'ws' });
});
ok(r?.ok, 'doska/shtab WebSocket: ma’ruza xonasiga ulandi', r);
// hisobot: guruhlar kesimi + mehmon
r = await A({ a: 'ses.report', room: ROOM });
ok(
  r.ok &&
    r.lec?.length === 2 &&
    r.lec.find(g => g.g === '104').x === 1 &&
    r.guests?.length === 2 &&
    /Ma’ruza hisoboti · 104 · 105/.test(r.text) &&
    /Mehmonlar/.test(r.text),
  'ma’ruza hisoboti: guruhlar va mehmonlar',
  r.text,
);
const lg0 = (await A({ a: 'cfg' })).groups['104']?.liga;
r = await A({ a: 'ses.end', room: ROOM });
ok(r.ok && r.rec?.lec?.join() === '104,105' && r.rec.studs.length === 2, 'yakun: hisobot yozuvi', r.rec);
ok(!r.rec.liga, 'ligaga qo‘shilmadi', r.rec.liga);
const c = (await A({ a: 'cfg' })).groups;
ok(
  JSON.stringify(c['104']?.liga) === JSON.stringify(lg0) && JSON.stringify(c['105']?.liga?.cum || {}) === '{}',
  'guruh ligalari o‘zgarmadi',
  [c['104']?.liga, c['105']?.liga],
);
ok(!c['104-105'], 'ma’ruza guruhlar ro‘yxatiga qo‘shilmadi');
r = await T1({ a: 'pn.today' });
ok(!r.live?.some(x => x.room === ROOM), 'yopilgach karta yo‘qoladi', r.live);

// ustoz: faqat o'z guruhlari bilan ma'ruza
await A({ a: 'tch.set', name: 'Maruza Ustoz', groups: ['104'], pw: 'maruzaparol7' });
const L = await api({ a: 'login', pw: 'maruzaparol7' }),
  T = o => api({ tok: L.tok, ...o });
r = await T({ a: 'ses.open', gr: '104', lec: ['104', '105'], mid: 'm01', stages });
ok(r.err === 'role', 'begona guruh bilan ma’ruza — yo‘q', r);
await A({ a: 'tg.req', on: 0 });

console.log(pass + ' ✓' + (fails.length ? '\n✗ ' + fails.join('\n✗ ') : ''));
process.exit(fails.length ? 1 : 0);
