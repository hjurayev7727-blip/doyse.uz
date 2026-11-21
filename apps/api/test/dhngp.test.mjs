// 18.10 (12-poll): DHN guruhi — texnik xabarlargina tozalanadi, 08:00 e'lon, 21:00 10 savollik turnir (TOP-5), yakshanba TOP-10, JH 12:00 turniri DHN ga kelmaydi, qaytish taklifi.
// Oldindan: sh test/reset.sh; wrangler dev --local --test-scheduled --port 8787 (.dev.vars bilan). node test/dhngp.test.mjs
import http from 'node:http';
import { execSync } from 'node:child_process';
import { DQ } from '../src/dhn_data.mjs';
import { isTechMsg } from '../src/tgmsg.mjs';
const BASE = 'http://127.0.0.1:' + (process.env.WPORT || 8787) + '/api',
  SECRET = 'local-test-secret',
  DHN = -1004333402453;
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 500) : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const sql = q => {
  const r = execSync('npx wrangler d1 execute doyse --local --json --command ' + JSON.stringify(q), {
    stdio: 'pipe',
  }).toString();
  return JSON.parse(r)[0]?.results || [];
};

const CALLS = [];
let pid = 0;
const MEMBERS = { 7001: ['left', 'Aliyev', 'Jasur'], 7002: ['left', 'a', ''], 7003: ['member', 'Karimova', 'Dilnoza'] };
const srv = http.createServer((req, res) => {
  const b = [];
  req.on('data', c => b.push(c));
  req.on('end', () => {
    const method = req.url.split('/').pop();
    let p = {};
    try {
      p = JSON.parse(Buffer.concat(b).toString());
    } catch {}
    CALLS.push({ method, p });
    let result = { message_id: CALLS.length };
    if (method === 'sendPoll') result = { message_id: CALLS.length, poll: { id: 'G' + ++pid } };
    if (method === 'getChatMember') {
      const m = MEMBERS[p.user_id] || ['left', 'X', ''];
      result = { status: m[0], user: { id: p.user_id, first_name: m[1], last_name: m[2] } };
    }
    if (method === 'createChatInviteLink') result = { invite_link: 'https://t.me/+TEST' };
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, result }));
  });
});
await new Promise(r => srv.listen(9911, '127.0.0.1', r));
const to = (chat, m = 'sendMessage', from = 0) =>
  CALLS.slice(from)
    .filter(c => c.p.chat_id === chat && c.method === m)
    .map(c => c.p);
let upd = 1;
const hook = body =>
  fetch(BASE + '/tg', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': SECRET },
    body: JSON.stringify({ update_id: upd++, ...body }),
  });
const user = id => ({ id, is_bot: false, first_name: 'Talaba' + id, last_name: 'Test', language_code: 'uz' });
const gmsg = (id, extra) =>
  hook({
    message: { message_id: 1000 + upd, from: user(id), chat: { id: DHN, type: 'supergroup' }, date: 1, ...extra },
  });
const answer = (id, poll, opt) => hook({ poll_answer: { poll_id: poll, user: user(id), option_ids: [opt] } });

// --- 0. isTechMsg (sof) ---
ok(
  isTechMsg({ new_chat_members: [{}] }) &&
    isTechMsg({ left_chat_member: {} }) &&
    isTechMsg({ text: '/start@doyse_uz_bot' }) &&
    isTechMsg({ pinned_message: {} }),
  'texnik xabarlar',
);
ok(
  !isTechMsg({ text: 'Ustoz, 3-savolni tushunmadim' }) &&
    !isTechMsg({ text: 'a /b' }) &&
    !isTechMsg({ photo: [{}] }) &&
    !isTechMsg(null),
  'talaba xabari texnik emas',
);

const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
  A = o => api({ tok: TOK, ...o });

// --- 1. webhook: talaba xabari tozalash jadvaliga yozilmaydi, texnik xabar yoziladi ---
sql('DELETE FROM tg_msg');
await gmsg(7101, { text: 'Assalomu alaykum, bugungi mavzu qaysi?' });
await gmsg(7101, { new_chat_members: [user(7101)] });
await gmsg(7101, { text: '/quiz' });
await sleep(400);
const rows = sql('SELECT mid FROM tg_msg WHERE chat = ' + DHN + ' AND mid >= 1000'); // < 1000 — botning o'z xabarlari (outbox), ular tozalanadi
ok(rows.length === 2, 'faqat 2 texnik xabar yozildi (talaba matni yo‘q)', rows);

// --- 2. mavzular va 08:00 e'loni ---
let r = await A({ a: 'dhn.topics.set', fan: 'dhn', ts: ['d01', 'd02'] });
ok(r.ok, 'mavzular d01–d02', r);
let n0 = CALLS.length;
r = await A({ a: 'dhn.gp.run', slot: 'am' });
ok(r.ok && r.slot === 'am', 'am slot', r);
const am = to(DHN, 'sendMessage', n0)[0];
ok(
  am &&
    /Davlat va huquq nazariyasi/.test(am.text) &&
    /Bugungi savol:/.test(am.text) &&
    /21:00 da shu mavzular bo‘yicha 10 savollik quiz-turnir/.test(am.text) &&
    /A\) .+\nB\) .+\nC\) .+\nD\) .+/.test(am.text),
  'ertalabki e’lon matni',
  am?.text,
);
ok(
  /startapp=hub_dhn/.test(am?.reply_markup?.inline_keyboard?.[0]?.[0]?.url || ''),
  'e’londa Mini App tugmasi',
  am?.reply_markup,
);
ok(!/🤖|bot-nazoratchi/i.test(am?.text || ''), 'jiddiy ohang');
r = await A({ a: 'dhn.gp.run', slot: 'am' });
ok(r.skip === 'done', 'am kuniga bir marta', r);
ok(
  !sql('SELECT mid FROM tg_msg WHERE chat = ' + DHN + ' AND mid = ' + CALLS.length).length,
  'e’lon tozalashga yozilmaydi (keep)',
);

// --- 3. 21:00 turnir: 10 savol, mavzular ichida, ertalabki savol 1-chi, TOP-5 ---
n0 = CALLS.length;
r = await A({ a: 'dhn.gp.run', slot: 'quiz' });
ok(r.ok && r.n === 10, 'quiz slot: 10 savol', r);
await sleep(300);
const head = to(DHN, 'sendMessage', n0)[0];
ok(
  /quiz-turnir/.test(head?.text || '') && /10 ta savol, har biriga 30 soniya/.test(head.text),
  'turnir boshlanishi',
  head?.text,
);
let polls = to(DHN, 'sendPoll', n0);
ok(
  polls.length === 1 &&
    /^1\/10\. /.test(polls[0].question) &&
    polls[0].open_period === 30 &&
    polls[0].is_anonymous === false,
  '1-savol taymer bilan',
  polls[0],
);
const firstQ = (polls[0]?.question || '').replace(/^1\/10\. /, '');
ok(firstQ && am?.text.includes(firstQ.slice(0, 60)), 'ertalabki savol — turnirning 1-savoli');
for (let k = 0; k < 10; k++) {
  const p = to(DHN, 'sendPoll', n0).pop(),
    id = 'G' + pid;
  if (!p) break;
  if (k < 3) {
    await answer(8001, id, p.correct_option_id);
    await answer(8002, id, (p.correct_option_id + 1) % 4);
  }
  if (k < 6) await answer(8003, id, p.correct_option_id);
  await sleep(150);
  await A({ a: 'engage.run', part: 'tick', chat: DHN });
  await sleep(150);
}
polls = to(DHN, 'sendPoll', n0);
ok(polls.length === 10, 'turnir: 10 ta savol', polls.length);
const BYQ = new Map(DQ.map(q => [q.q, q]));
const qs = polls.map(p => BYQ.get(p.question.replace(/^\d+\/10\. /, '')));
ok(
  qs.every(q => q && ['d01', 'd02'].includes(q.t) && q.k !== 'tn'),
  'savollar faqat o‘tilgan mavzulardan, T/N yo‘q',
  qs.map(q => q?.t),
);
ok(new Set(qs.map(q => q?.id)).size === 10, 'savollar takrorlanmaydi');
ok(
  polls.every((p, i) => p.options.length === 4 && p.options[p.correct_option_id].text === qs[i].o[qs[i].c || 0]),
  'to‘g‘ri javob indeksi to‘g‘ri',
);
ok(
  polls.every(p => /^📚 (Odilqoriyev|Saydullayev), \d{4}, /.test(p.explanation || '') && p.explanation.length <= 200),
  'izohda qisqa manba',
  polls[0].explanation,
);
const fin = to(DHN, 'sendMessage', n0).pop();
ok(
  /Turnir yakunlandi/.test(fin?.text || '') &&
    /🥇 Talaba8003 Test — 6\/10/.test(fin.text) &&
    /🥈 Talaba8001 Test — 3\/10/.test(fin.text) &&
    /Talaba8002 Test — 0\/10/.test(fin.text),
  'TOP-5 natija',
  fin?.text,
);
ok(
  /startapp=hub_dhn/.test(fin?.text || '') && !/Ertaga 12:00/.test(fin.text),
  'yakunda Mini App havolasi, JH matni yo‘q',
);
r = await A({ a: 'dhn.gp.run', slot: 'quiz' });
ok(r.skip === 'done', 'quiz kuniga bir marta', r);

// --- 4. JH 12:00 turniri DHN chatiga kelmaydi ---
sql(`INSERT OR REPLACE INTO tg_chat (gr, chat, title, ts) VALUES ('DHN', ${DHN}, 'DHN', 1)`);
n0 = CALLS.length;
r = await A({ a: 'engage.run', h: 12 });
await sleep(300);
ok(!to(DHN, 'sendPoll', n0).length && !to(DHN, 'sendMessage', n0).length, 'DHN guruhida JH turniri yo‘q', r);

// --- 5. yakshanba TOP-10: guruh quizlari + Blits ---
n0 = CALLS.length;
r = await A({ a: 'dhn.gp.run', slot: 'top' });
ok(r.ok && r.n >= 2, 'top slot', r);
const top = to(DHN, 'sendMessage', n0)[0];
ok(
  /Haftalik reyting · Davlat va huquq nazariyasi/.test(top?.text || '') &&
    /1\. Talaba8003 Test — 6 ball/.test(top.text) &&
    /2\. Talaba8001 Test — 3 ball/.test(top.text) &&
    !/Talaba8002/.test(top.text),
  'TOP-10 matni (0 balllilar yo‘q)',
  top?.text,
);
ok(/startapp=hub_dhn/.test(top?.reply_markup?.inline_keyboard?.[0]?.[0]?.url || ''), 'TOP-10 da Mini App tugmasi');

// --- 6. o'chirish ---
await A({ a: 'dhn.gp.set', on: 0 });
r = await A({ a: 'dhn.gp.status' });
ok(r.on === 0, 'jadval o‘chirildi', r);
await A({ a: 'dhn.gp.set', on: 1 });
r = await A({ a: 'dhn.gp.status' });
ok(r.on === 1, 'jadval yoqildi', r);

// --- 7. qaytish taklifi: faqat ismi endi to'liq bo'lgan va guruhdan chiqqanlar; go:1 siz yuborilmaydi ---
sql(
  `INSERT OR REPLACE INTO kv (k, v) VALUES ('dhn_kick_v35', '${JSON.stringify({
    list: [
      [7001, 'jasur'],
      [7002, 'a'],
      [7003, 'Dilnoza'],
    ],
  })}')`,
);
n0 = CALLS.length;
r = await A({ a: 'dhn.back.list' });
ok(
  r.ok && r.kicked === 3 && r.list.length === 1 && r.list[0].id === 7001 && r.list[0].nm === 'Aliyev Jasur',
  'ro‘yxat: faqat 7001',
  r,
);
ok(/12-oktabr/.test(r.text) && !to(7001, 'sendMessage', n0).length, 'list hech narsa yubormaydi');
r = await A({ a: 'dhn.back.send' });
ok(r.err === 'go' && !to(7001, 'sendMessage', n0).length, 'go:1 siz yuborilmaydi', r);
r = await A({ a: 'dhn.back.send', go: 1 });
const dm = to(7001, 'sendMessage', n0)[0];
ok(
  r.ok &&
    r.sent === 1 &&
    /Assalomu alaykum, Aliyev Jasur\./.test(dm?.text || '') &&
    dm.reply_markup.inline_keyboard[0][0].url === 'https://t.me/+TEST',
  'taklif yuborildi',
  { r, dm },
);
ok(!to(7002, 'sendMessage', n0).length && !to(7003, 'sendMessage', n0).length, 'boshqalarga yuborilmadi');
r = await A({ a: 'dhn.back.send', go: 1 });
ok(r.err === 'done', 'faqat bir marta', r);
r = await api({ a: 'dhn.back.list' });
ok(!r.ok, 'tokensiz ruxsat yo‘q', r);

srv.close();
console.log(`dhngp: ${pass} ✓, ${fails.length} ✗`);
fails.forEach(f => {
  console.log('  ✗ ' + f);
});
process.exit(fails.length ? 1 : 0);
