// Masofaviy guruh (21.10): faqat YANGI guruh (grp.mnew) — mavjud guruh va talabalar o'zgarmaydi, ularga bot xabari yo'q.
// Masofaviy darsda ro'yxatsiz talaba faqat ism yozib, tasdiqsiz kiradi; hamma o'zi uchun («jamoa» = o'z ismi); hisobotda mehmon va TOP-10.
// node test/masofaviy.test.mjs (oldindan: sh test/reset.sh; wrangler dev --local --port 8787)
const BASE = 'http://127.0.0.1:8787/api';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });

await A({ a: 'tg.req', on: 1 }); // «bot majburiy» — masofaviy guruhda qo'llanmaydi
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
const T104 = (await api({ a: 'teams', gr: '104' })).teams || [];

// mavjud guruhni masofaviy qilib bo'lmaydi
let r = await A({ a: 'grp.masof', gr: '104', on: 1 });
ok(r.err === 'old', 'eski guruh — masofaviy emas', r);
r = await A({ a: 'grp.masof', gr: '104' });
ok(r.ok && r.masof === 0, '104 belgisi yo‘q', r);

// ustoz yangi masofaviy guruh yaratadi — o'ziga biriktiriladi
await A({ a: 'tch.set', name: 'Masofa Ustoz', groups: ['105'], pw: 'masofaparol5' });
const L5 = await api({ a: 'login', pw: 'masofaparol5' }),
  T = o => api({ tok: L5.tok, ...o });
// 15.11 (8-poll): ustoz guruhni SO'RAYDI (tugash sanasi bilan), admin tasdiqlaydi
const UNTIL = new Date(Date.now() + 5 * 3600e3 + 30 * 864e5).toISOString().slice(0, 10);
r = await T({ a: 'grp.mnew', gr: 'm-1' });
ok(r.err === 'until', 'tugash sanasisiz — rad', r);
r = await T({ a: 'grp.mnew', gr: 'm-1', until: UNTIL });
ok(r.ok && r.gr === 'M-1' && r.pending === 1, 'ustoz — so‘rov yuborildi', r);
r = await T({ a: 'grp.approve', gr: 'M-1' });
ok(r.err, 'ustoz o‘zi tasdiqlay olmaydi', r);
r = await A({ a: 'grp.reqs' });
ok(r.ok && r.list.some(x => x.g === 'M-1' && x.until === UNTIL), 'admin so‘rovni ko‘radi', r);
r = await A({ a: 'grp.approve', gr: 'M-1' });
ok(r.ok && r.gr === 'M-1' && r.masof === 1 && r.until === UNTIL, 'admin tasdiqladi — guruh ochildi', r);
r = await A({ a: 'grp.reqs' });
ok(r.ok && !r.list.some(x => x.g === 'M-1'), 'so‘rov ro‘yxatdan chiqdi', r);
r = await A({ a: 'grp.mnew', gr: 'M-1', until: UNTIL });
ok(r.err === 'have', 'band nom', r);
r = await A({ a: 'grp.mnew', gr: 'yomon nom!', until: UNTIL });
ok(r.err === 'gr', 'noto‘g‘ri nom', r);
r = await A({ a: 'grp.mnew', gr: 'XOH', until: UNTIL });
ok(r.err === 'gr', 'fan kodi — guruh emas', r);
r = await T({ a: 'whoami' });
ok((r.groups || []).includes('M-1') && r.groups.includes('105'), 'ustozga biriktirildi', r);
r = await A({ a: 'grp.masof', gr: 'M-1' });
ok(r.ok && r.masof === 1, 'M-1 — masofaviy', r);
const TM = (await api({ a: 'teams', gr: 'M-1' })).teams || [];
await A({ a: 'roster.addOne', gr: 'M-1', name: 'Ruyxatli Talaba', team: TM[0] });

r = await T({ a: 'ses.open', gr: 'M-1', mid: 'm01', stages });
ok(r.ok && r.room, 'ustoz masofaviy dars ochdi', r);
const ROOM = r.room;
r = await api({ a: 'room', room: ROOM });
ok(r.ok && r.gst === 1 && !r.lec, 'xona: mehmon kira oladi (gst)', r);

const S1 = 'sidmsf000000001a',
  S2 = 'sidmsf000000002b',
  S3 = 'sidmsf000000003c',
  S4 = 'sidmsf000000004d';
r = await api({ a: 'join', room: ROOM, sid: S1 });
ok(r.err === 'name', 'ismsiz — ism so‘raladi', r);
r = await api({ a: 'join', room: ROOM, sid: S1, name: 'Yoshi Katta Talaba' });
ok(r.ok && r.team === 'Yoshi Katta Talaba', 'ro‘yxatsiz, botsiz — darhol kirdi, «jamoa» = o‘zi', r);
const t1 = r.team;
r = await api({ a: 'join', room: ROOM, sid: S2, name: 'Ruyxatli Talaba', team: TM[1] });
ok(r.ok && r.team === 'Ruyxatli Talaba', 'ro‘yxatdagi talaba ham o‘zi uchun', r);
r = await api({ a: 'join', room: ROOM, sid: S3, name: 'Ikkinchi Mehmon' });
ok(r.ok && r.team === 'Ikkinchi Mehmon', 'ikkinchi mehmon — o‘zi uchun', r);
r = await api({ a: 'join', room: ROOM, sid: S1, name: 'Yoshi Katta Talaba' });
ok(r.ok && r.team === t1, 'qayta kirish — o‘zgarmaydi', r);
r = await A({ a: 'dk.state', room: ROOM });
ok(r.ok && !(r.pend || []).length, 'kutayotganlar yo‘q', r.pend);

const q0 = Q[stages.a[0]],
  good = q0.typ === 'multi' ? q0.c.join(',') : q0.c;
await A({ a: 'ses.push', room: ROOM, ph: 'q', si: 0, idx: 0 });
for (const [sid, team] of [
  [S1, t1],
  [S2, 'Ruyxatli Talaba'],
]) {
  r = await api({ a: 'ans', room: ROOM, sid, team, q: q0.id, v: good });
  ok(r.ok, 'javob ' + sid.slice(-1), r);
}
r = await A({ a: 'ses.push', room: ROOM, ph: 'se', si: 0 });
ok(r.ok, 'bosqich yakuni', r);
r = await A({ a: 'ses.data', room: ROOM });
ok(
  r.ok && JSON.stringify(r).includes('"Yoshi Katta Talaba":{"p":'),
  'bosqich natijasi — har talaba alohida',
  JSON.stringify(r).slice(0, 200),
);
r = await A({ a: 'ses.report', room: ROOM });
ok(
  r.ok &&
    r.guests?.join() === 'Yoshi Katta Talaba,Ikkinchi Mehmon' &&
    /Mehmonlar/.test(r.text) &&
    /TOP-10/.test(r.text),
  'hisobot: mehmonlar va TOP-10',
  [r.guests, r.text],
);
r = await A({ a: 'ses.end', room: ROOM });
ok(
  r.ok &&
    r.rec?.masof === 1 &&
    r.rec.teams.every(t => ['Yoshi Katta Talaba', 'Ruyxatli Talaba', 'Ikkinchi Mehmon'].includes(t.name)),
  'yakun: «jamoalar» = qatnashchilar',
  r.rec && { masof: r.rec.masof, teams: r.rec.teams },
);
const cg = (await A({ a: 'cfg' })).groups;
ok(cg['M-1']?.teams?.join() === TM.join(), 'M-1 jamoalari o‘zgarmadi', cg['M-1']?.teams);
ok(
  !Object.keys(cg['M-1']?.liga?.cum || {}).some(k => /Talaba|Mehmon/.test(k)),
  'ligaga odam ismlari tushmadi',
  cg['M-1']?.liga?.cum,
);
ok(cg['104']?.teams?.join() === T104.join(), '104 o‘zgarmadi', cg['104']?.teams);

// eski guruh — eski qoida: ro'yxatda yo'q talaba bot yoki ustoz tasdig'ini kutadi
r = await A({ a: 'ses.open', gr: '104', mid: 'm01', stages });
const R2 = r.room;
r = await api({ a: 'room', room: R2 });
ok(r.ok && !r.gst, 'oddiy xona — gst yo‘q', r);
r = await api({ a: 'join', room: R2, sid: S4, name: 'Notanish Mehmon', team: T104[0] });
ok(r.err === 'tg' || r.err === 'pend', 'oddiy guruh — eski qoida (bot yoki tasdiq)', r);
await A({ a: 'ses.end', room: R2 });
await A({ a: 'tg.req', on: 0 });

console.log(pass + ' ✓' + (fails.length ? '\n✗ ' + fails.join('\n✗ ') : ''));
process.exit(fails.length ? 1 : 0);
