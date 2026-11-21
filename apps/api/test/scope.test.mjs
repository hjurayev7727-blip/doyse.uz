// v20: seminarchi ustoz huquqlari (faqat o'z guruhi) — sh test/reset.sh dan keyin
const API = 'http://127.0.0.1:8787/api';
const api = async o => {
  const t = await (
    await fetch(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://doyse.uz' },
      body: JSON.stringify(o),
    })
  ).text();
  try {
    return JSON.parse(t);
  } catch {
    return { raw: t.slice(0, 80) };
  }
};
let pass = 0,
  fail = [];
const ok = (c, m, x) => (c ? pass++ : fail.push(m + ' :: ' + JSON.stringify(x).slice(0, 200)));
const { tok } = await api({ a: 'login', pw: 'testparol1' });
const A = o => api({ tok, ...o });
let r = await A({ a: 'tch.set', name: 'Karimova Dilnoza', groups: ['104'], pw: 'ustozparol9' });
ok(r.ok, 'tch.set', r);
const tid = r.id;
r = await A({ a: 'tch.set', name: 'X', groups: ['104'], pw: 'testparol1' });
ok(r.err === 'same', 'admin paroli band', r);
r = await A({ a: 'tch.list' });
ok(r.ok && r.list.length === 1 && !('h' in r.list[0]) && r.list[0].pw === 1, 'tch.list (xeshsiz)', r);
const L = await api({ a: 'login', pw: 'ustozparol9' });
ok(L.tok && L.role === 't' && L.groups[0] === '104', 'ustoz login', L);
const T = o => api({ tok: L.tok, ...o });
r = await T({ a: 'whoami' });
ok(r.role === 't' && r.name === 'Karimova Dilnoza', 'whoami', r);
r = await T({ a: 'cfg' });
ok(r.ok && Object.keys(r.groups).join() === '104', 'cfg faqat 104', Object.keys(r.groups || {}));
r = await T({ a: 'ses.open', gr: '105', mid: 'm01', stages: {}, plan: 'auto' });
ok(r.err === 'role', '105 seminar — rad', r);
r = await T({ a: 'ses.open', gr: '104', mid: 'm01', stages: {}, plan: 'auto' });
ok(r.ok && r.room, '104 seminar — ruxsat', r);
const R = r.room;
r = await T({ a: 'ses.push', room: R, ph: 'q', si: 0, idx: 0 });
ok(r.ok, 'o‘z xonasi push', r);
const ro = await A({ a: 'ses.open', gr: '105', mid: 'm01', stages: {}, plan: 'auto' });
r = await T({ a: 'ses.push', room: ro.room, ph: 'q', si: 0, idx: 0 });
ok(r.err === 'role', 'begona xona push — rad', r);
r = await T({ a: 'ses.end', room: ro.room });
ok(r.err === 'role', 'begona xona end — rad', r);
for (const a of [
  'pay.list',
  'sub.grant',
  'tg.post',
  'bk.export',
  'groups.set',
  'chpw',
  'tch.list',
  'tch.set',
  'plan.free',
  'qz.save',
  'srv.stat',
  'arch.clear',
  'grow.send',
]) {
  r = await T({ a });
  ok(r.err === 'role' || r.err === 'unknown', 'taqiq ' + a, r);
}
r = await T({ a: 'roster.get', gr: '103' });
ok(r.err === 'role', '103 ro‘yxat — rad', r);
r = await T({ a: 'roster.get', gr: '104' });
ok(r.ok, '104 ro‘yxat', r);
r = await T({ a: 'att.journal', gr: '104' });
ok(r.ok, '104 jurnal', r);
r = await T({ a: 'att.journal' });
ok(r.err === 'role', 'guruhsiz jurnal — rad', r);
r = await T({ a: 'stud.find', q: 'a' });
ok(r.ok !== undefined || r.err !== 'role', 'stud.find (o‘z guruhi)', r);
r = await T({ a: 'ses.end', room: R });
ok(r.ok && r.rec.gr === '104', 'o‘z seminarini yakunlash', r.err);
r = await T({ a: 'arch.list' });
ok(
  r.ok && r.list.every(x => x.gr === '104'),
  'arxiv faqat 104',
  (r.list || []).map(x => x.gr),
);
r = await T({ a: 'ses.liga', id: r.list[0]?.id, adj: { BAYT: 1 } });
ok(r.ok, 'liga tuzatish (o‘z)', r);
await A({ a: 'tch.set', id: tid, name: 'Karimova Dilnoza', groups: ['104'], on: 0 });
r = await T({ a: 'cfg' });
ok(r.err === 'auth', 'o‘chirilgan ustoz — kira olmaydi', r);
r = await api({ a: 'login', pw: 'ustozparol9' });
ok(!r.tok, 'o‘chirilgan ustoz login yo‘q', r);
r = await A({ a: 'cfg' });
ok(r.ok && Object.keys(r.groups).length >= 3, 'admin hamma guruh', Object.keys(r.groups || {}));
await A({ a: 'ses.end', room: ro.room });
console.log(pass + ' o‘tdi, ' + fail.length + ' xato');
fail.forEach(f => console.log(' ✗ ' + f));
