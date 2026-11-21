// v31 (QARORLAR-PROFIL-v31): profil = Telegram + fan; seminar guruhi — ustoz havolasi; jamoa — bir marta, to'lgan jamoaga yo'q; ism — bir marta.
// node test/kirish.test.mjs (oldindan: sh test/reset.sh; wrangler dev --local --port 8787)
import { createHmac } from 'node:crypto';
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
function initData(user, extra = {}) {
  const p = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: 'AAA',
    user: JSON.stringify(user),
    ...extra,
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
  A = o => api({ tok: TOK, ...o });
const base = 871500000 + Math.floor(Math.random() * 1e5),
  I = (n, x) => initData({ id: base + n, first_name: 'K' }, x);

// 1) ro'yxat — faqat ism, guruhsiz
let r = await api({ a: 'tg.reg', init: I(1), gr: '105', name: 'Jamoaviy Bek' });
ok(r.ok && r.fan === 'jh' && r.sgr === '' && r.gr === 'MEHMON' && r.stok, 'ro‘yxat: guruhsiz (gr berilsa ham)', r);
const pk1 = (await api({ a: 'me.stats', stok: r.stok })).ok ? r : r;
// 2) ustoz havolasi
const L = await A({ a: 'grp.link', gr: '105' });
ok(L.ok && L.code && L.url.includes('startapp=j_'), 'grp.link', L);
r = await api({ a: 'tg.join', init: I(1), code: 'yoq' });
ok(r.err === 'code', 'noto‘g‘ri kod', r);
// v32: jurnalda (ro'yxatda) yo'q talaba — ustoz tasdig'i
r = await api({ a: 'tg.join', init: I(1), code: L.code });
ok(r.ok && r.pending?.gr === '105' && r.sgr === '', 'havola → so‘rov (jurnalda yo‘q), hozircha guruhsiz', r);
let M0 = await A({ a: 'mem.list', gr: '105' });
ok(M0.jreq?.length === 1 && M0.jreq[0].name === 'Jamoaviy Bek', 'ustoz panelida havola so‘rovi', M0.jreq);
r = await A({ a: 'mem.jreq', gr: '105', id: M0.jreq[0].id, ok: 1 });
ok(r.ok && r.done === 'ok', 'ustoz ruxsat berdi', r);
r = await api({ a: 'tg.teams', init: I(1) });
ok(r.ok && r.gr === '105' && !r.team && r.teams?.length > 1, 'endi 105, jamoa tanlash', r);
const T = r.teams.map(x => x.t);
r = await api({ a: 'tg.team', init: I(1), team: 'YOQ' });
ok(r.err === 'team', 'begona jamoa — yo‘q', r);
r = await api({ a: 'tg.team', init: I(1), team: T[1] });
ok(r.ok && r.team === T[1], 'jamoa tanlandi', r);
r = await api({ a: 'tg.team', init: I(1), team: T[2] });
ok(r.err === 'set', 'jamoani o‘zi almashtira olmaydi', r);
r = await api({ a: 'tg.auth', init: I(1) });
ok(r.ok && r.team === T[1] && r.sgr === '105' && !r.needTeam, 'keyingi kirish: guruh va jamoa', r);
// 3) jamoa to'lsa
ok((await A({ a: 'grp.tmax', gr: '105', n: 1 })).tmax === 1, 'tmax = 1');
await api({ a: 'tg.reg', init: I(2), name: 'Ikkinchi Talaba' });
r = await api({ a: 'tg.join', init: I(2), code: L.code });
M0 = await A({ a: 'mem.list', gr: '105' });
await A({ a: 'mem.jreq', gr: '105', id: M0.jreq[0].id, ok: 1 });
r = await api({ a: 'tg.teams', init: I(2) });
ok(r.ok && r.teams.find(x => x.t === T[1]).full === 1, 'to‘lgan jamoa belgilangan', r.teams);
r = await api({ a: 'tg.team', init: I(2), team: T[1] });
ok(r.err === 'full', 'to‘lgan jamoaga — yo‘q', r);
// 4) ustoz: ro'yxat, jamoaga o'tkazish, «Yangi havola»
let M = await A({ a: 'mem.list', gr: '105' });
const p2 = M.none?.[0]?.pk;
ok(M.ok && M.teams.find(x => x.t === T[1]).list.length === 1 && p2, 'mem.list jamoa bo‘yicha', M);
r = await A({ a: 'mem.team', gr: '105', pk: p2, team: T[3] });
ok(r.ok, 'ustoz jamoaga o‘tkazdi', r);
const L2 = await A({ a: 'grp.link', gr: '105', renew: 1 });
ok(L2.code && L2.code !== L.code, 'yangi havola', L2);
r = await api({ a: 'tg.join', init: I(3), code: L.code });
ok(r.err, 'eski havola ishlamaydi (ro‘yxatsiz ham)', r);
// ro'yxatga qo'shilgan talaba (ruxsat bilan) — keyingi havolada darhol: I(4) ro'yxatda bo'lsa
await A({ a: 'roster.addOne', gr: '104', name: 'Ruyxatli Talaba', team: 'BAYT' });
await api({ a: 'tg.reg', init: I(4), name: 'Ruyxatli Talaba' });
const L104 = await A({ a: 'grp.link', gr: '104' });
r = await api({ a: 'tg.join', init: I(4), code: L104.code });
ok(r.ok && r.sgr === '104' && !r.pending, 'jurnalda bor talaba — darhol qo‘shiladi', r);
r = await api({ a: 'tg.join', init: I(5), code: L104.code });
ok(r.err === 'noreg', 'ro‘yxatdan o‘tmagan — avval ism', r);
// 5) boshqa guruh havolasi — eski ustoz tasdig'i
const L4 = await A({ a: 'grp.link', gr: '104' });
r = await api({ a: 'tg.join', init: I(1), code: L4.code });
ok(r.ok && r.transfer?.to === '104' && r.sgr === '105', 'boshqa guruh — so‘rov, hozircha 105', r);
M = await A({ a: 'mem.list', gr: '105' });
ok(M.req?.length === 1, 'so‘rov ro‘yxatda', M.req);
r = await A({ a: 'mem.move', gr: '105', pk: M.req[0].pk, ok: 1 });
ok(r.ok && r.done === 'ok', 'ustoz tasdiqladi', r);
r = await api({ a: 'tg.auth', init: I(1) });
ok(
  r.sgr === '104' && r.team === '' && r.needTeam === 0,
  'endi 104, jamoasiz (oddiy ochilishda so‘ralmaydi — seminarda tanlaydi)',
  r,
);
// 6) ism — bir marta
r = await api({ a: 'me.rename', init: I(1), name: 'Jamoaviy Bekzod' });
ok(r.ok && r.name === 'Jamoaviy Bekzod', 'ism tuzatildi', r);
r = await api({ a: 'me.rename', init: I(1), name: 'Boshqa Ism' });
ok(r.err === 'once', 'ikkinchi marta — yo‘q', r);
// 7) guruhdan chiqarish — natija saqlanadi (pk o'zgarmaydi)
const before = (await api({ a: 'tg.auth', init: I(1) })).stok;
await api({ a: 'act.add', stok: before, n: 5, ok: 4 });
M = await A({ a: 'mem.list', gr: '104' });
const pk = M.none[0].pk;
r = await A({ a: 'mem.kick', gr: '104', pk });
ok(r.ok, 'chiqarildi', r);
r = await api({ a: 'tg.auth', init: I(1) });
ok(r.sgr === '' && r.gr === 'MEHMON', 'guruhsiz', r);
const st = await api({ a: 'me.stats', stok: r.stok });
ok(st.ok && st.total >= 5, 'natija saqlangan', st);
// 8) seminar QR: guruhsiz, jurnalda yo'q talaba — lobbida kutadi; ustoz «Guruhga» bossa — doimiy a'zo
const { QA } = await import('../src/game.mjs'),
  sids = k =>
    Object.keys(QA)
      .filter(id => id.startsWith('m01' + k))
      .slice(0, 2);
const room = (await A({ a: 'ses.open', gr: '103', mid: 'm01', stages: { a: sids('a'), b: sids('b') } })).room;
await api({ a: 'tg.reg', init: I(6), name: 'Qrli Mehmon' });
r = await api({ a: 'tg.auth', init: I(6, { start_param: 'r_' + room }) });
ok(r.ok && r.sgr === '' && r.room === room, 'QR — guruhga avtomatik qo‘shilmadi', r);
const st6 = r.stok;
r = await api({ a: 'join', room, sid: 'qrsid000000000006', name: 'Qrli Mehmon', team: 'BAYT', stok: st6 });
ok(r.err === 'pend', 'lobbida ustoz ruxsatini kutadi', r);
r = await A({ a: 'ses.approve', room, sid: 'qrsid000000000006', team: 'BAYT', add: 1 });
ok(r.ok, 'ustoz: guruhga qo‘shish', r);
r = await api({ a: 'tg.auth', init: I(6) });
ok(r.sgr === '103' && r.team === 'BAYT', 'endi 103 · BAYT (doimiy a’zo)', r);
r = await api({ a: 'join', room, sid: 'qrsid000000000006', name: 'Qrli Mehmon', team: 'BAYT', stok: r.stok });
ok(r.ok, 'seminarga kirdi', r);
r = await api({ a: 'cerr', k: 'js', m: 'TypeError: x', u: 'test', gr: '105' });
ok(r.ok, 'cerr qabul qilindi', r);
console.log(`Kirish: ${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => {
  console.log('  ✗ ' + f);
});
process.exit(fails.length ? 1 : 0);
