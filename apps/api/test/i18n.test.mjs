// Doyse v10 (3-bosqich): til (savol/dalil tarjimasi, jonli seminar tillar bo'yicha) va shtab Mini App kirishi.
// Oldindan: sh test/reset.sh; node i18n/build.mjs; wrangler dev --local --test-scheduled --port 8787 (.dev.vars bilan).
import http from 'node:http';
import { createHmac } from 'node:crypto';
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local',
  SECRET = 'local-test-secret';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const CYR = /[Ѐ-ӿ]/;
const srv = http.createServer((q, s) => {
  q.resume();
  q.on('end', () => {
    s.writeHead(200, { 'content-type': 'application/json' });
    s.end('{"ok":true,"result":{}}');
  });
});
await new Promise(r => srv.listen(9911, '127.0.0.1', r));

let r = await api({ a: 'login', pw: 'testparol1' });
const TOK = r.tok;
const A = o => api({ tok: TOK, ...o });
await A({ a: 'open.set', gr: '105', open: ['m01', 'ev:m01e2'] });
await A({ a: 'plan.free', gr: '105', free: 1 }); // yakka mashq banki uchun (standart — pullik)

// --- 1. bank: til bo'yicha ---
const uz = await api({ a: 'bank', gr: '105' }),
  ru = await api({ a: 'bank', gr: '105', lang: 'ru' }),
  en = await api({ a: 'bank', gr: '105', lang: 'en' });
const id = 'm01a_0';
ok(
  uz.bank.Q[id].t !== ru.bank.Q[id].t &&
    CYR.test(ru.bank.Q[id].t) &&
    !CYR.test(en.bank.Q[id].t) &&
    en.bank.Q[id].t !== uz.bank.Q[id].t,
  'bank: savol matni tilda',
  [uz.bank.Q[id].t.slice(0, 40), ru.bank.Q[id].t.slice(0, 40), en.bank.Q[id].t.slice(0, 40)],
);
ok(
  ru.bank.Q[id].c === uz.bank.Q[id].c && JSON.stringify(ru.bank.Q[id].o) === '["Верно","Неверно"]',
  "bank: javob o'zgarmaydi, tf variantlari",
  ru.bank.Q[id],
);
const evq = Object.values(ru.bank.Q).find(q => q.typ === 'ev');
ok(
  !evq || evq.o.every(x => /^m\d\de\d$/.test(x)),
  'ev turidagi variantlar — dalil id lari (13.10: syujetsiz bankda ev yo‘q)',
  evq?.o,
);
ok(
  CYR.test(ru.ev.find(d => d.id === 'm01e2')?.matn || '') && ru.lang === 'ru',
  'ochiq dalil ruscha',
  ru.ev.map(d => d.id),
);
r = await api({ a: 'bank', gr: '105', lang: 'xx' });
ok(r.lang === 'uz' && r.bank.Q[id].t === uz.bank.Q[id].t, "noma'lum til -> uz");

// --- 2. jonli seminar: HTTP st va WebSocket broadcast tillar bo'yicha ---
const ids = ['m01a_0', 'm01a_1', 'm01a_2'];
r = await A({ a: 'ses.open', gr: '105', mid: 'm01', stages: { a: ids } });
const ROOM = r.room;
const sidR = 'sidrrrrrrrrrrrr1',
  sidE = 'sideeeeeeeeeeee2',
  sidU = 'siduuuuuuuuuuuu3';
for (const [sid, n] of [
  [sidR, 'Ivanov Ivan'],
  [sidE, 'Smith John'],
  [sidU, 'Karimov Aziz'],
])
  await api({ a: 'join', room: ROOM, sid, team: 'BAYT', name: n });
function wsc(sid, lang) {
  const ws = new WebSocket(
    BASE.replace('http', 'ws') + '/ws?room=' + ROOM + '&sid=' + sid + (lang ? '&lang=' + lang : ''),
  );
  const C = { st: [] };
  ws.onmessage = e => {
    if (e.data === 'pong') return;
    const m = JSON.parse(e.data);
    if (m.t === 'st') C.st.push(m.d);
  };
  C.ready = new Promise(res => (ws.onopen = res));
  C.ws = ws;
  return C;
}
const wR = wsc(sidR, 'ru'),
  wE = wsc(sidE, 'en'),
  wU = wsc(sidU, '');
await Promise.all([wR.ready, wE.ready, wU.ready]);
await A({ a: 'ses.push', room: ROOM, ph: 'q', si: 0, idx: 1 });
await sleep(800);
const qR = wR.st.at(-1)?.q,
  qE = wE.st.at(-1)?.q,
  qU = wU.st.at(-1)?.q;
ok(qR && CYR.test(qR.t) && qR.t.includes('[['), "WS: ruscha savol (err bo'laklari bilan)", qR);
ok(qE && !CYR.test(qE.t) && qE.t !== qU?.t, 'WS: inglizcha savol', qE);
ok(
  qU && !CYR.test(qU.t) && qU.t.includes('[[') && /Manba: JK/.test(qU.s || ''),
  "WS: o'zbekcha savol (+ manba qatori)",
  qU,
);
ok(qR && /Источник: УК/.test(qR.s || ''), 'WS: ruscha manba qatori', qR);
r = await api({ a: 'st', room: ROOM, sid: sidR, lang: 'ru' });
ok(CYR.test(r.q.t), 'HTTP st ruscha');
// javob indeks bo'yicha — til ta'sir qilmaydi
const Q1 = (await A({ a: 'bank.all' })).bank.Q[ids[1]];
r = await api({ a: 'ans', room: ROOM, sid: sidR, q: ids[1], v: Q1.c });
ok(r.ok, 'ruscha talaba javobi');
await A({ a: 'ses.push', room: ROOM, ph: 'q', si: 0, idx: 1, reveal: 1 });
await sleep(600);
const rv = wR.st.at(-1);
ok(rv.reveal === 1 && CYR.test(rv.q.iz || ''), 'ochilgan izoh ruscha', rv.q);
r = await A({ a: 'ses.data', room: ROOM });
ok(r.answers.find(x => x.sid === sidR)?.ok === 1, "to'g'ri deb hisoblandi");
[wR, wE, wU].forEach(c => {
  c.ws.close();
});
await A({ a: 'ses.end', room: ROOM });

// --- 3. shtab Mini App: o'qituvchi Telegram + parol (bir marta) ---
function initData(user) {
  const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify(user) });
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
let u = 1;
const hook = b =>
  fetch(BASE + '/tg', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': SECRET },
    body: JSON.stringify({ update_id: u++, ...b }),
  });
r = await A({ a: 'tg.code' });
await hook({
  message: {
    message_id: 1,
    from: { id: 6100, is_bot: false, first_name: 'T' },
    chat: { id: 6100, type: 'private' },
    text: '/start t_' + r.code,
  },
});
r = await api({ a: 'tg.alogin', init: initData({ id: 6100 }) });
ok(r.tok && r.tok.length >= 40, 'v23: admin Telegram orqali parolsiz (birinchi martadan)', r);
ok((await api({ a: 'cfg', tok: r.tok })).ok, 'token shtab amallarida ishlaydi');
r = await api({ a: 'tg.alogin', init: initData({ id: 7777 }) });
ok(r.err === 'noteacher', 'begona akkaunt', r);
// 10.11: to'liq admin tokeni faqat SAYT_ADMINS dagi akkauntga (worker --var SAYT_ADMINS:6100,… bilan); ulangan, lekin ro'yxatda yo'q r='t' — 'noadmin'
r = await A({ a: 'tg.code' });
await hook({
  message: {
    message_id: 2,
    from: { id: 6101, is_bot: false, first_name: 'T2' },
    chat: { id: 6101, type: 'private' },
    text: '/start t_' + r.code,
  },
});
r = await api({ a: 'tg.auth', init: initData({ id: 6101 }) });
ok(!r.teacher, "ro'yxatda yo'q akkaunt kod bilan admin bo'lmaydi", r);
r = await api({ a: 'tg.alogin', init: initData({ id: 6101 }) });
ok(r.err === 'noteacher' && !r.tok, "ro'yxatda yo'q akkaunt: token yo'q", r);
r = await api({
  a: 'tg.alogin',
  init: initData({ id: 6100 }).replace(/hash=(\w)/, (m, c) => 'hash=' + (c === '0' ? '1' : '0')),
});
ok(r.err === 'init', 'soxta initData', r);
// v14: parol almashtirilsa — Telegramdagi shtab kirishi qayta parol so'raydi; o'qituvchini olib tashlash
let T3 = (await api({ a: 'login', pw: 'testparol1' })).tok;
r = await api({ a: 'chpw', tok: T3, old: 'testparol1', pw: 'yangiparol2' });
ok(r.tok, 'chpw', r);
r = await api({ a: 'tg.alogin', init: initData({ id: 6100 }) });
ok(r.tok, 'v23: parol almashsa ham Telegram kirishi ishlaydi (parol faqat brauzer uchun)', r);
r = await api({ a: 'tg.alogin', init: initData({ id: 6100 }) });
ok(r.tok, 'keyin yana parolsiz', r);
r = await api({ a: 'chpw', tok: r.tok, old: 'yangiparol2', pw: 'testparol1' });
T3 = r.tok;
ok(T3, 'parol qaytarildi');
r = await api({ a: 'tg.status', tok: T3 });
ok(r.ok && r.teachers?.some(x => x.tg === 6100 && x.adm === 0), "tg.status: o'qituvchilar ro'yxati", r.teachers);
r = await api({ a: 'tg.unteach', tok: T3, tg: 6100 });
ok(r.err === 'owner', '10.11: SAYT_ADMINS akkaunti olib tashlanmaydi', r);
r = await api({ a: 'acct.move', tok: T3, from: 6100, to: 7777 });
ok(r.err === 'owner', "10.11: SAYT_ADMINS akkaunti ko'chirilmaydi", r);
r = await api({ a: 'tg.alogin', init: initData({ id: 6100 }) });
ok(r.tok, 'admin hali kiradi', r);

console.log(pass + " o'tdi, " + fails.length + ' xato');
fails.forEach(f => {
  console.log(' ✗ ' + f);
});
srv.close();
process.exit(fails.length ? 1 : 0);
