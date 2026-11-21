// v33: seminar yordami — ½ 50/50 va 💡 maslahat (ses.help, do'kon inventari, site/score.js da 50/50 bali ×0,5).
// Oldindan: sh test/reset.sh; wrangler dev --local --port 8787 (.dev.vars: TG_API — soxta Telegram shu portda tinglanadi).
import http from 'node:http';
import fs from 'node:fs';
import { createHmac } from 'node:crypto';
import { execSync } from 'node:child_process';
import { BANK1 } from '../src/data.mjs';
import '../../web/site/score.js';
const BASE = 'http://127.0.0.1:8787/api';
const VARS = Object.fromEntries(
  fs
    .readFileSync(new URL('../.dev.vars', import.meta.url), 'utf8')
    .split('\n')
    .filter(l => /^\w+=/.test(l))
    .map(l => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim()]),
);
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const sql = q =>
  execSync('npx wrangler d1 execute doyse --local --json --command ' + JSON.stringify(q), { stdio: 'pipe' }).toString();
const srv = http.createServer((req, res) => {
  req.resume();
  req.on('end', () => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end('{"ok":true,"result":{"message_id":1}}');
  });
});
await new Promise(r => srv.listen(Number(new URL(VARS.TG_API || 'http://127.0.0.1:9911').port), '127.0.0.1', r));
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
    createHmac('sha256', createHmac('sha256', 'WebAppData').update(VARS.BOT_TOKEN).digest()).update(dcs).digest('hex'),
  );
  return p.toString();
}
const Q = BANK1.Q,
  SC = globalThis.SEMSCORE;

// 0) hisob (sof funksiya): 50/50 bilan to'g'ri javob — bal ×0,5, to'g'ri javoblar soni o'zgarmaydi
{
  const rows = [
    { kind: 'join', sid: 's1', name: 'Ali Valiyev', team: 'X', ts: 1 },
    { kind: 'join', sid: 's2', name: 'Bek Toshev', team: 'X', ts: 1 },
    { kind: 'help', sid: 's1', q: 'q1', a: '{"k":"50","s":"a"}', ts: 2 },
    { kind: 'help', sid: 's2', q: 'q1', a: '{"k":"hint","s":"a"}', ts: 2 },
    { kind: 'ans', sid: 's1', q: 'q1', ok: 1, ms: 60000, ts: 3 },
    { kind: 'ans', sid: 's2', q: 'q1', ok: 1, ms: 60000, ts: 3 },
  ];
  const sc = SC.score({ rows, stages: { a: ['q1'] }, sec: () => 60 }),
    [a, b] = [sc.bySid.s1, sc.bySid.s2];
  ok(b.st.a.pts === (20 / 1.1) * 1 || Math.abs(b.st.a.pts - 18.2) < 0.05, 'maslahat — bal o‘zgarmaydi', b.st.a);
  ok(Math.abs(a.st.a.pts - b.st.a.pts / 2) < 0.06 && a.ok === 1 && b.ok === 1, '50/50 — bal yarmi, to‘g‘ri soni 1', [
    a.st.a,
    b.st.a,
  ]);
  ok(sc.grp.a.pct === 100, 'guruh foizi (dalil chegarasi) o‘zgarmaydi', sc.grp.a);
}

const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });
const base = 884400000 + Math.floor(Math.random() * 1e5),
  I = n => initData({ id: base + n, first_name: 'Y' });
const NM = ['Yordam Alisher', 'Yordam Botir', 'Yordam Sardor', 'Yordam Dilshod'],
  ST = [];
for (let i = 0; i < 4; i++) {
  if (i < 3) await A({ a: 'roster.addOne', gr: '105', name: NM[i], team: 'BAYT' });
  const r = await api({ a: 'tg.reg', init: I(i + 1), gr: '105', name: NM[i] });
  ST.push(r.stok || (await api({ a: 'tg.auth', init: I(i + 1) })).stok);
}
ok(ST.every(Boolean), 'talabalar ro‘yxatdan o‘tdi', ST);
const [sa, sb, sc3, sd] = ST,
  sid = n => 'sidHELP33x' + n + 'yyyyyyyy';

// 1) do'kon: A — 2 × 50/50, 1 × maslahat (tanga sinov uchun to'g'ridan-to'g'ri)
let h = await api({ a: 'v33.home', stok: sa });
ok(h.ok && h.inv.h5 === 0 && h.inv.hn === 0, 'boshida yordam yo‘q', h.inv);
const pkA = JSON.parse(sql(`SELECT pk FROM mem WHERE tg = ${base + 1}`))[0].results[0].pk;
sql(`UPDATE kv SET v = json_set(v, '$.b', json_extract(v, '$.b') + 1000) WHERE k = 'w3t_${base + 1}'`); // 12.11: hamyon akkauntga (hamyon.mjs)
for (const id of ['h5', 'h5', 'hn']) {
  const b = await api({ a: 'shop.buy', stok: sa, id });
  ok(b.ok, 'sotib olindi ' + id, b);
}
h = await api({ a: 'v33.home', stok: sa });
ok(h.inv.h5 === 2 && h.inv.hn === 1, 'inventar: 2 × 50/50, 1 × maslahat', h.inv);
await api({ a: 'v33.home', stok: sc3 });

// 2) xona: a — tf (JK moddali) + err (moddasiz), b — 2 × mc (4 variant), z — Verdikt
const stages = { a: ['m01a_0', 'm01a_7'], b: ['m01b_1', 'm01b_3'], z: ['m01z_1'] };
let r = await A({ a: 'ses.open', gr: '105', mid: 'm01', stages });
ok(r.ok, 'ses.open', r);
const R = r.room;
for (let i = 0; i < 3; i++) {
  r = await api({ a: 'join', room: R, sid: sid(i), stok: ST[i], name: NM[i], team: 'BAYT' });
  ok(r.ok, 'qo‘shildi ' + i, r);
}
const help = (i, kind, stok = ST[i]) => api({ a: 'ses.help', room: R, sid: sid(i), stok, kind });
r = await help(0, '50');
ok(r.err === 'closed', 'lobbida — yopiq', r);
r = await api({ a: 'ses.help', room: R, sid: sid(0), kind: '50' });
ok(r.err === 'auth', 'tokensiz — auth', r);
r = await help(0, 'x');
ok(r.err === 'kind', 'noma’lum tur', r);

// a-bosqich, 1-savol (tf): 50/50 mumkin emas, maslahat — JK moddasi nomi (javobsiz)
await A({ a: 'ses.push', room: R, ph: 'q', si: 0, idx: 0 });
r = await help(0, '50');
ok(r.err === 'type', 'tf — 50/50 yo‘q', r);
r = await help(0, 'hint');
ok(r.ok && r.kind === 'hint' && /JK \d+-modda/.test(r.hint) && !r.hide, 'maslahat: JK moddasi', r);
ok(!r.hint.includes(Q.m01a_0.o[Q.m01a_0.c]), 'maslahatda to‘g‘ri javob yo‘q', r.hint);
r = await help(0, 'hint');
ok(r.err === 'used', 'bosqichda ikkinchi yordam — rad', r);
r = await help(3, 'hint', sd);
ok(r.err === 'nojoin', 'xonaga qo‘shilmagan', r);
for (let i = 0; i < 2; i++) await api({ a: 'ans', room: R, sid: sid(i), q: 'm01a_0', v: Q.m01a_0.c });
await A({ a: 'ses.push', room: R, ph: 'q', si: 0, idx: 1 });
r = await help(0, '50');
ok(r.err === 'type', 'err — 50/50 yo‘q', r);
r = await help(0, 'hint');
ok(r.err === 'used', 'shu bosqichda boshqa savolda ham — rad', r);
h = await api({ a: 'v33.home', stok: sa });
ok(h.inv.h5 === 2 && h.inv.hn === 0, 'maslahat sarflandi (rad etilganlar — yo‘q)', h.inv);
for (let i = 0; i < 2; i++) await api({ a: 'ans', room: R, sid: sid(i), q: 'm01a_7', v: Q.m01a_7.c });

// b-bosqich, 1-savol (mc, 4 variant)
await A({ a: 'ses.push', room: R, ph: 'q', si: 1, idx: 0 });
const q1 = Q.m01b_1;
await api({ a: 'ans', room: R, sid: sid(1), q: 'm01b_1', v: q1.c });
r = await help(1, '50');
ok(r.err === 'answered', 'javob bergandan keyin — rad', r);
r = await help(2, '50');
ok(r.err === 'none', 'inventarsiz — none', r);
r = await help(0, '50');
ok(
  r.ok &&
    r.kind === '50' &&
    r.hide.length === 2 &&
    !r.hide.includes(q1.c) &&
    r.hide.every(i => i >= 0 && i < q1.o.length && i !== q1.c),
  '50/50: 2 ta noto‘g‘ri yashirildi',
  [r, q1.c],
);
r = await help(0, '50');
ok(r.err === 'used', '50/50 — bosqichda 1 marta', r);
h = await api({ a: 'v33.home', stok: sa });
ok(h.inv.h5 === 1, 'inventar kamaydi: 50/50 = 1', h.inv);
r = await api({ a: 'ans', room: R, sid: sid(0), q: 'm01b_1', v: q1.c });
ok(r.ok, 'A javob berdi', r);
r = await A({ a: 'ses.pult', room: R });
ok(r.cnt.hp5 === 1 && r.cnt.hpn === 1, 'pult: ishlatilgan yordamlar soni (rad etilganlar yo‘q)', r.cnt);
// yashirilgan 50/50 lar har doim noto'g'ri (ko'p marta — tasodif)
await A({ a: 'ses.push', room: R, ph: 'q', si: 1, idx: 1 });
for (let i = 0; i < 2; i++) await api({ a: 'ans', room: R, sid: sid(i), q: 'm01b_3', v: Q.m01b_3.c });
await A({ a: 'ses.push', room: R, reveal: 1 });
r = await help(2, 'hint');
ok(r.err === 'closed', 'javob ochilgandan keyin — yopiq', r);

// Verdikt — yordamsiz
await A({ a: 'ses.push', room: R, ph: 'q', si: 4, idx: 0 });
r = await help(0, '50');
ok(r.err === 'type', 'Verdikt — yordam yo‘q', r);
h = await api({ a: 'v33.home', stok: sa });
ok(h.inv.h5 === 1, 'rad etilganda inventar o‘zgarmaydi', h.inv);

// 3) yakun: A va B bir xil javoblar, A — b-bosqichda 50/50 → bal kamroq, to'g'ri soni teng
r = await A({ a: 'ses.end', room: R });
ok(r.ok, 'ses.end', r);
const fin = (await api({ a: 'st', room: R })).fin,
  pa = fin?.ps?.[SC.pkey(NM[0])],
  pb = fin?.ps?.[SC.pkey(NM[1])];
ok(pa && pb && pa[0] === pb[0] && pa[0] === 4, 'to‘g‘ri javoblar soni teng (4)', [pa, pb]);
ok(pa && pb && pb[2] - pa[2] >= 3, '50/50 bilan bal kamroq (≤ 50%)', [pa, pb]);

srv.close();
console.log(`\n${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => {
  console.log('  ✗', f);
});
process.exit(fails.length ? 1 : 0);
