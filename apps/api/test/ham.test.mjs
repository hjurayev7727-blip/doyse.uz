// 08.10: Hamjamiyat guruhi testlari: node test/ham.test.mjs
// Oldindan: sh test/reset.sh; wrangler dev --local --test-scheduled --port 8787 (.dev.vars: TG_API=http://127.0.0.1:9911, BOT_USERNAME=doyse_test_bot).
// Tekshiriladi: oddiy guruh xabarlari — hech qanday javob va D1 so'rovi yo'q; @eslatma/javob — qisqa javob (JK moddasi), limit 5/kun;
// qo'shilish so'rovi — faqat botni boshlaganlar tasdiqlanadi; /start — approveChatJoinRequest; kunlik post — bir marta.
import http from 'node:http';
const BASE = 'http://127.0.0.1:8787/api',
  SECRET = 'local-test-secret',
  HAM = -1003651189754,
  BOT = 'doyse_test_bot';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();

const CALLS = [];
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
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, result: { message_id: CALLS.length, poll: { id: 'P' + CALLS.length } } }));
  });
});
await new Promise(r => srv.listen(9911, '127.0.0.1', r));
const callsTo = (chat, from, m) => CALLS.slice(from).filter(c => c.p.chat_id === chat && (!m || c.method === m));

let upd = 7e5;
const hook = body =>
  fetch(BASE + '/tg', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': SECRET },
    body: JSON.stringify({ update_id: upd++, ...body }),
  });
const from = id => ({ id, is_bot: false, first_name: 'H' + id, language_code: 'uz' });
const gmsg = (id, text, extra = {}) =>
  hook({
    message: {
      message_id: upd,
      from: from(id),
      chat: { id: HAM, type: 'supergroup', title: 'Hamjamiyat' },
      date: 1,
      text,
      ...extra,
    },
  });

const r0 = await api({ a: 'login', pw: 'testparol1' });
const TOK = r0.tok;
ok(TOK, 'login');
const A = o => api({ tok: TOK, ...o });

// --- 1. oddiy xabarlar: javob yo'q ---
let n0 = CALLS.length;
await gmsg(8001, 'Assalomu alaykum, hammaga!');
await gmsg(8001, '/bind 105'); // Hamjamiyatda bind ishlamaydi
await gmsg(8001, 'JK 97 haqida kim biladi?'); // eslatmasiz — jim
await gmsg(8001, '@doyse_test_bot2 salom'); // boshqa bot nomi
await hook({
  message: {
    message_id: 5,
    from: from(777000),
    sender_chat: { id: -1001, type: 'channel' },
    is_automatic_forward: true,
    chat: { id: HAM, type: 'supergroup' },
    text: 'Kanal posti @' + BOT,
  },
});
await hook({
  message: {
    message_id: 6,
    from: { id: 1087968824, is_bot: true, first_name: 'Group' },
    sender_chat: { id: HAM, type: 'supergroup' },
    chat: { id: HAM, type: 'supergroup' },
    text: '@' + BOT,
  },
});
await gmsg(8001, 'javob', {
  reply_to_message: { message_id: 3, from: { id: 42, is_bot: true, username: 'aplushuquq_bot' } },
}); // boshqa botga javob
await hook({
  message: {
    message_id: 7,
    from: from(8001),
    chat: { id: -100777, type: 'supergroup' },
    text: 'oddiy xabar boshqa guruhda',
  },
});
await sleep(300);
ok(CALLS.length === n0, 'oddiy guruh xabarlariga hech qanday so‘rov yo‘q', CALLS.slice(n0));

// --- 2. @eslatma — JK moddasi ---
n0 = CALLS.length;
await gmsg(8002, '@' + BOT + ' JK 97 nima?');
await sleep(200);
let s = callsTo(HAM, n0, 'sendMessage');
ok(s.length === 1 && /97-modda/.test(s[0].p.text) && /Qasddan odam oʻldirish/.test(s[0].p.text), 'JK 97 javobi', s);
ok(s[0]?.p.reply_parameters?.message_id > 0, 'javob — xabarga reply', s[0]?.p);
ok(s[0]?.p.reply_markup?.inline_keyboard?.[0]?.[0]?.url?.includes('?startapp=ham'), 'v21: bot tugmasi (Mini App)');
n0 = CALLS.length;
await gmsg(8003, '@' + BOT.toUpperCase() + ' 278-4-modda');
await sleep(200);
s = callsTo(HAM, n0, 'sendMessage');
ok(s.length === 1 && /278⁴-modda/.test(s[0].p.text), '278⁴ moddasi', s[0]?.p.text);
n0 = CALLS.length;
await gmsg(8004, 'rahmat', { reply_to_message: { message_id: 9, from: { id: 1, is_bot: true, username: BOT } } });
await sleep(200);
s = callsTo(HAM, n0, 'sendMessage');
ok(
  s.length === 1 && /DOYSE/.test(s[0].p.text) && /@aplushuquq_bot/.test(s[0].p.text),
  'bot xabariga javob — umumiy yo‘naltirish',
  s[0]?.p.text,
);

// --- 3. limit: 5/foydalanuvchi/kun ---
n0 = CALLS.length;
for (let i = 0; i < 7; i++) {
  await gmsg(8005, '@' + BOT + ' salom ' + i);
  await sleep(5100);
} // xotiradagi 10 s / 2 ta limitdan o'tish uchun
s = callsTo(HAM, n0, 'sendMessage');
ok(s.length === 5, 'kuniga 5 ta javob, keyin jim', s.length);

// --- 4. qo'shilish so'rovlari ---
const jr = (id, chat = HAM) =>
  hook({ chat_join_request: { chat: { id: chat, type: 'supergroup' }, from: from(id), user_chat_id: id, date: 1 } });
n0 = CALLS.length;
await jr(8101);
await sleep(150);
ok(!CALLS.slice(n0).some(c => c.method === 'approveChatJoinRequest'), 'botni boshlamagan — tasdiqlanmaydi');
await hook({
  message: { message_id: 1, from: from(8101), chat: { id: 8101, type: 'private' }, date: 1, text: '/start' },
});
await sleep(300);
let ap = CALLS.slice(n0).filter(c => c.method === 'approveChatJoinRequest');
ok(ap.length === 1 && ap[0].p.chat_id === HAM && ap[0].p.user_id === 8101, '/start -> approveChatJoinRequest', ap);
ok(
  CALLS.slice(n0).some(c => c.method === 'sendMessage' && c.p.chat_id === 8101 && /Tilni tanlang/.test(c.p.text)),
  '/start oddiy oqimi saqlangan',
);
n0 = CALLS.length;
await jr(8101);
await sleep(150);
ap = CALLS.slice(n0).filter(c => c.method === 'approveChatJoinRequest');
ok(ap.length === 1 && ap[0].p.user_id === 8101, 'botni boshlagan — so‘rov tasdiqlanadi', ap);
n0 = CALLS.length;
await jr(8101, -100999);
await sleep(150);
ok(CALLS.length === n0, 'boshqa chat so‘rovi — e’tiborsiz');

// --- 5. kunlik post ---
n0 = CALLS.length;
let r = await A({ a: 'ham.post' });
const polls = callsTo(HAM, n0, 'sendPoll');
ok(r.ok && polls.length === 1 && polls[0].p.type === 'quiz' && polls[0].p.is_anonymous === true, 'kunlik quiz post', {
  r,
  polls,
});
ok(
  polls[0]?.p.options?.length === 4 && polls[0].p.correct_option_id >= 0 && polls[0].p.question.length <= 300,
  'poll tuzilishi',
);
r = await A({ a: 'ham.post' });
ok(r.skip === 'done' && callsTo(HAM, n0, 'sendPoll').length === 1, 'bir kunda ikki marta chiqmaydi', r);
await fetch(BASE.replace('/api', '/__scheduled') + '?cron=' + encodeURIComponent('0 * * * *'));
await sleep(2500);
ok(callsTo(HAM, n0, 'sendPoll').length === 1, 'hourly cron — takror post yo‘q');

srv.close();
console.log(`\nHamjamiyat: ${pass} ta o'tdi, ${fails.length} ta xato`);
fails.forEach(f => {
  console.log('  ✗ ' + f);
});
process.exit(fails.length ? 1 : 0);
