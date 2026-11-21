// Doska (09.10): node test/doska.test.mjs   (oldindan: sh test/reset.sh; wrangler dev --local --port 8787)
// Tekshiriladi: 4 raqamli juftlash, doska kaliti faqat seminar amallari (pul/odamlar yopiq), dk.live, telefon pulti → WebSocket (rc),
// doska holati → dk.state, ustoz doskasi faqat o'z guruhlari, uzish → kalit darhol ishlamaydi.
const BASE = 'http://127.0.0.1:8787/api';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });
await A({ a: 'dhn.setup' });
const dev = () =>
  Array.from({ length: 32 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');

// 1) juftlash
const D1 = dev();
let r = await api({ a: 'dk.new', dev: 'bad' });
ok(r.err === 'dev', 'noto‘g‘ri qurilma id rad', r);
r = await api({ a: 'dk.new', dev: D1 });
ok(r.ok && /^\d{4}$/.test(r.code), '4 raqamli kod', r);
const C1 = r.code;
r = await api({ a: 'dk.poll', dev: D1 });
ok(r.ok && r.wait && !r.tok, 'hali ulanmagan', r);
r = await A({ a: 'dk.pair', code: '0000' === C1 ? '0001' : '0000' });
ok(r.err === 'code', 'noto‘g‘ri kod rad', r);
r = await api({ a: 'dk.pair', code: C1 });
ok(r.err === 'auth', 'kalitsiz ulab bo‘lmaydi', r);
r = await A({ a: 'dk.pair', code: C1 });
ok(r.ok && r.name === 'Doska 1' && r.exp > Date.now() + 864e5, 'admin doskani uladi', r);
r = await A({ a: 'dk.pair', code: C1 });
ok(r.err === 'code', 'kod bir martalik', r);
r = await api({ a: 'dk.poll', dev: D1 });
ok(r.ok && r.tok && r.tok.length >= 40, 'doska kalitni oldi', { ...r, tok: !!r.tok });
const DK = r.tok;
r = await api({ a: 'dk.poll', dev: D1 });
ok(r.wait && !r.tok, 'kalit ikkinchi marta berilmaydi', r);
const K = o => api({ tok: DK, ...o });

// 2) doska kaliti — faqat seminar amallari
r = await K({ a: 'whoami' });
ok(r.ok && r.role === 't' && r.dk === 1, 'whoami: doska (admin emas)', r);
for (const a of [
  'pay.list',
  'stud.find',
  'stud.card',
  'leads.list',
  'bc.send',
  'tch.list',
  'srv.stat',
  'bk.export',
  'pn.today',
  'dk.pair',
  'sub.grant',
  'tch.set',
  'roster.get',
]) {
  r = await K({ a, q: 'ab', gr: 'DHN' });
  ok(r.err === 'role', 'doskaga yopiq: ' + a, r);
}
r = await K({ a: 'arch.list' });
ok(r.ok && r.list.length === 0, 'arxiv — bo‘sh', r);
r = await K({ a: 'cfg' });
ok(r.ok && r.groups, 'cfg ochiq (jamoalar)', Object.keys(r));
r = await K({ a: 'dk.live', top: 1 });
ok(r.ok && r.rooms.length === 0 && Array.isArray(r.top), 'dk.live: seminar yo‘q', r);

// 3) seminar telefondan ochiladi → doska ko'radi
r = await A({ a: 'ses.open', gr: 'DHN', mid: 'd01', ts: ['d01'] });
ok(r.ok, 'telefon: DHN seminar ochildi', r);
const R = r.room;
r = await K({ a: 'dk.live' });
ok(r.ok && r.rooms.some(x => x.room === R && x.gr === 'DHN'), 'doska jonli xonani ko‘rdi', r);
r = await K({ a: 'ses.data', room: R });
ok(r.ok && r.room, 'doska: ses.data', r.err);
r = await K({ a: 'ses.push', room: R, ph: 'q', si: 0, idx: 0 });
ok(r.ok, 'doska: ses.push', r);

// 4) pult: dk.cmd → doska WebSocket; doska holati → dk.state
const ws = new WebSocket('ws://127.0.0.1:8787/api/ws?role=t&room=' + R);
const got = [];
let auth = null;
await new Promise((res, rej) => {
  ws.onopen = res;
  ws.onerror = rej;
  setTimeout(rej, 5000);
});
ws.onmessage = e => {
  let m;
  try {
    m = JSON.parse(e.data);
  } catch {
    return;
  }
  if (m.id === 1) auth = m.r;
  else if (m.t === 'rc') got.push(m.c);
};
ws.send(JSON.stringify({ id: 1, a: 'auth', tok: DK }));
await new Promise(r => setTimeout(r, 400));
ok(auth && auth.ok, 'doska WebSocket avtorizatsiyasi', auth);
r = await A({ a: 'dk.state', room: R });
ok(r.ok && r.dk === 1 && !r.s, 'pult: doska ulangan, holat hali yo‘q', r);
ws.send(JSON.stringify({ a: 'dkst', s: { ph: 'q', go: '👁 Javobni ochish', q: '1 / 10' } }));
await new Promise(r => setTimeout(r, 300));
r = await A({ a: 'dk.state', room: R });
ok(r.ok && r.s && r.s.go === '👁 Javobni ochish' && r.age < 5000 && r.gr === 'DHN', 'pult doska holatini ko‘radi', r);
r = await A({ a: 'dk.cmd', room: R, c: 'go' });
ok(r.ok && r.n === 1, 'pult buyrug‘i 1 doskaga', r);
r = await A({ a: 'dk.cmd', room: R, c: 'rm -rf' });
ok(r.err === 'c', 'noma’lum buyruq rad', r);
await new Promise(r => setTimeout(r, 300));
ok(got.join() === 'go', 'doska «go» buyrug‘ini oldi', got);
// oddiy (doska bo'lmagan) shtab ulanishi buyruq olmaydi
const ws2 = new WebSocket('ws://127.0.0.1:8787/api/ws?role=t&room=' + R);
const got2 = [];
await new Promise((res, rej) => {
  ws2.onopen = res;
  ws2.onerror = rej;
  setTimeout(rej, 5000);
});
ws2.onmessage = e => {
  let m;
  try {
    m = JSON.parse(e.data);
  } catch {
    return;
  }
  if (m.t === 'rc') got2.push(m.c);
};
ws2.send(JSON.stringify({ id: 1, a: 'auth', tok: TOK }));
await new Promise(r => setTimeout(r, 300));
ws2.send(JSON.stringify({ a: 'dkst', s: { ph: 'hack' } }));
await new Promise(r => setTimeout(r, 200));
r = await A({ a: 'dk.cmd', room: R, c: 'pz' });
await new Promise(r => setTimeout(r, 300));
ok(r.n === 1 && got2.length === 0 && got.join() === 'go,pz', 'buyruq faqat doskaga (shtab emas)', {
  n: r.n,
  got,
  got2,
});
r = await A({ a: 'dk.state', room: R });
ok(r.s.ph === 'q', 'oddiy shtab doska holatini yozolmaydi', r.s);
r = await A({ a: 'dk.cmd', room: R, c: 'home' });
r = await K({ a: 'dk.live' });
ok(r.home === R, '«Doskani bo‘shatish» doskaga dk.live orqali ham yetadi', r);
ws.close();
ws2.close();

// 5) ustoz doskasi — faqat o'z guruhlari
r = await A({ a: 'tch.set', name: 'Doska Ustoz', groups: ['103'], pw: 'ustozparol9' });
ok(r.ok, 'ustoz (103)', r);
const TT = (await api({ a: 'login', pw: 'ustozparol9' })).tok,
  T = o => api({ tok: TT, ...o });
const D2 = dev();
const C2 = (await api({ a: 'dk.new', dev: D2 })).code;
r = await T({ a: 'dk.pair', code: C2 });
ok(r.ok && r.name === 'Doska 1', 'ustoz o‘z doskasini uladi', r);
const DT = (await api({ a: 'dk.poll', dev: D2 })).tok,
  KT = o => api({ tok: DT, ...o });
r = await KT({ a: 'dk.live' });
ok(r.ok && !r.rooms.some(x => x.gr === 'DHN'), 'ustoz doskasi DHN xonasini ko‘rmaydi', r);
r = await KT({ a: 'ses.push', room: R, ph: 'q', si: 0, idx: 1 });
ok(r.err === 'role', 'ustoz doskasi boshqa guruh xonasini boshqara olmaydi', r);
r = await T({ a: 'dk.cmd', room: R, c: 'go' });
ok(r.err === 'role', 'ustoz pulti boshqa guruhga yuborolmaydi', r);
r = await T({ a: 'dk.list' });
ok(r.ok && r.list.length === 1 && !r.list[0].h, 'ustoz faqat o‘z doskalarini ko‘radi (xeshsiz)', r);
r = await A({ a: 'dk.list' });
ok(r.ok && r.list.length === 1 && r.list[0].nm === 'Doska 1', 'admin doskalari', r);
r = await T({ a: 'dk.del', id: (await A({ a: 'dk.list' })).list[0].id });
ok(r.err === 'none', 'ustoz admin doskasini uza olmaydi', r);

// 6) uzish — kalit darhol ishlamaydi
r = await A({ a: 'dk.del', id: (await A({ a: 'dk.list' })).list[0].id });
ok(r.ok, 'admin doskani uzdi', r);
r = await K({ a: 'whoami' });
ok(r.err === 'auth', 'uzilgan doska kaliti ishlamaydi', r);
r = await A({ a: 'dk.list' });
ok(r.ok && r.list.length === 0, 'ro‘yxatdan o‘chdi', r);
r = await KT({ a: 'logout' });
r = await T({ a: 'dk.list' });
ok(r.ok && r.list.length === 0, 'doskada «uzish» — telefondagi ro‘yxatdan ham ketadi', r);
r = await A({ a: 'ses.end', room: R });

console.log(`doska: ${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => console.log('  ✗ ' + f));
process.exit(fails.length ? 1 : 0);
