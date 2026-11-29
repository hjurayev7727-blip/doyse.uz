// Doyse v10 (2-bosqich) Telegram testlari: node test/tg.test.mjs
// Oldindan: sh test/reset.sh; wrangler dev --local --test-scheduled --port 8787 (.dev.vars bilan: TG_API=http://127.0.0.1:9911).
// Soxta Telegram API (9911) barcha bot so'rovlarini yozib oladi.
import http from 'node:http';
import { createHmac } from 'node:crypto';
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local',
  SECRET = 'local-test-secret';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 500) : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();

// --- soxta Telegram ---
const CALLS = [];
const srv = http.createServer((req, res) => {
  const b = [];
  req.on('data', c => b.push(c));
  req.on('end', () => {
    const method = req.url.split('/').pop(),
      raw = Buffer.concat(b).toString();
    let p = {};
    try {
      p = JSON.parse(raw);
    } catch {
      p = { _multipart: raw.length, chat_id: Number((raw.match(/name="chat_id"\r\n\r\n(-?\d+)/) || [])[1]) };
    }
    CALLS.push({ method, p });
    let result = { message_id: CALLS.length };
    if (method === 'getWebhookInfo') result = { url: 'https://x/api/tg', pending_update_count: 0 };
    if (p.chat_id === 999) {
      res.writeHead(403);
      return res.end(
        JSON.stringify({ ok: false, error_code: 403, description: 'Forbidden: bot was blocked by the user' }),
      );
    }
    if (p.chat_id === 998) {
      res.writeHead(403);
      return res.end(
        JSON.stringify({
          ok: false,
          error_code: 403,
          description: "Forbidden: bot can't initiate conversation with a user",
        }),
      );
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, result }));
  });
});
await new Promise(r => srv.listen(9911, '127.0.0.1', r));
const sent = (chat, from = 0) =>
  CALLS.slice(from)
    .filter(c => c.p.chat_id === chat && c.method === 'sendMessage')
    .map(c => c.p);
const lastText = chat => (sent(chat).pop() || {}).text || '';

let upd = 1;
const hook = (body, secret = SECRET) =>
  fetch(BASE + '/tg', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': secret },
    body: JSON.stringify({ update_id: upd++, ...body }),
  });
const from = id => ({ id, is_bot: false, first_name: 'T' + id, language_code: 'uz' });
const say = (id, text, extra = {}) =>
  hook({ message: { message_id: upd, from: from(id), chat: { id, type: 'private' }, date: 1, text, ...extra } });
const tap = (id, data) =>
  hook({
    callback_query: { id: 'q' + upd, from: from(id), data, message: { message_id: 1, chat: { id, type: 'private' } } },
  });

let r = await api({ a: 'login', pw: 'testparol1' });
const TOK = r.tok;
ok(TOK, 'login');
const A = o => api({ tok: TOK, ...o });

// --- 0. xavfsizlik ---
r = await hook({ message: { text: '/start' } }, 'wrong');
ok(r.status === 403, "noto'g'ri secret -> 403", r.status);

// --- 1. ro'yxatdan o'tish: yangi talaba ---
const U1 = 5001;
await say(U1, '/start');
ok(/Tilni tanlang/.test(lastText(U1)), '/start -> til', lastText(U1));
await tap(U1, 'l_ru');
ok(
  /Doyse/.test(lastText(U1)) && !/номер/.test(lastText(U1)),
  "v30: til ru -> «Doyse ni ochish» (telefon so'ralmaydi)",
  lastText(U1),
);
await say(U1, 'salom');
ok(sent(U1).pop()?.reply_markup?.inline_keyboard?.[0]?.[0]?.web_app, "v30: ilova tugmasi (ro'yxat ilovada)");
// kontakt baribir yuborilsa — eski bot oqimi ishlayveradi (orqaga moslik)
await say(U1, '', { contact: { phone_number: '+998901112233', user_id: 777 } });
ok(/своим/.test(lastText(U1)), 'begona raqam rad', lastText(U1));
await say(U1, '', { contact: { phone_number: '+998 90 111-22-33', user_id: U1 } });
ok(/группу/.test(lastText(U1)), "o'z raqami -> guruh", lastText(U1));
await tap(U1, 'g_104');
ok(/фамилию/.test(lastText(U1)), 'guruh -> ism', lastText(U1));
await say(U1, 'Ali');
ok(/минимум/.test(lastText(U1)), "bitta so'z rad");
await say(U1, 'Турсунов Бекзод'); // v23: PIN so'ralmaydi — ism bilan ro'yxat tugaydi
ok(
  /Готово/.test(lastText(U1)) && /Tursunov Bekzod/.test(lastText(U1)),
  "v23: ro'yxatdan o'tdi PINsiz (lotin ism)",
  lastText(U1),
);
ok(
  sent(U1).pop().reply_markup.inline_keyboard[0][0].web_app?.url.includes('/talaba'),
  'menyu: Mini App tugmasi (v30: xabar ichida, pastki klaviatura yo‘q)',
);
// sayt orqali shu ism + PIN ishlaydi
r = await api({ a: 'prog.load', gr: '104', name: 'Tursunov Bekzod', pin: '4455' });
ok(r.err, 'v23: sayt PINi tasodifiy — taxmin qilinmaydi', r);

// --- 2. mavjud profil (PIN bilan) + o'xshash ism ---
await api({ a: 'prog.save', gr: '105', name: 'Karimov Aziz', pin: '1234', blob: { xp: 90 } });
const U2 = 5002;
await say(U2, '/start');
await tap(U2, 'l_uz');
await say(U2, '', { contact: { phone_number: '998935556677', user_id: U2 } });
await tap(U2, 'g_105');
await say(U2, 'Karimova Aziz');
const pick = sent(U2).pop();
ok(
  /o‘xshash/.test(pick.text) && pick.reply_markup.inline_keyboard[0][0].text.includes('Karimov Aziz'),
  "o'xshash ism taklifi",
  pick,
);
await tap(U2, 'p_0');
ok(
  /Tayyor/.test(lastText(U2)) && /Karimov Aziz/.test(lastText(U2)),
  'v23: PIN li mavjud profil — PINsiz ulandi (natijalar saqlanadi)',
  lastText(U2),
);
// boshqa akkaunt shu ismni ololmaydi
const U3 = 5003;
await say(U3, '/start');
await tap(U3, 'l_uz');
await say(U3, '', { contact: { phone_number: '998900000003', user_id: U3 } });
await tap(U3, 'g_105');
await say(U3, 'Karimov Aziz');
ok(/boshqa Telegram/.test(lastText(U3)), 'band ism rad', lastText(U3));
await say(U3, 'Sobirov Jasur');
ok(/Tayyor/.test(lastText(U3)), 'U3 boshqa ism bilan (PINsiz)', lastText(U3));

// --- 3. menyu: natijam, sozlamalar ---
await say(U2, '📊 Natijam');
ok(/Karimov Aziz/.test(lastText(U2)) && /90 XP/.test(lastText(U2)), 'Natijam', lastText(U2));
await say(U2, '⚙️ Sozlamalar');
const setm = sent(U2).pop();
ok(setm.reply_markup.inline_keyboard.length === 7, 'sozlamalar tugmalari', setm);
await tap(U3, 'o_live'); // U3 seminar xabarini o'chiradi
await tap(U3, 'l_en');
ok(/Language: English/.test(lastText(U3)), 'til almashtirish', lastText(U3));

// --- 4. o'qituvchi ulash ---
r = await A({ a: 'tg.code' });
ok(r.ok && r.link.includes('t.me/doyse_test_bot?start=t_'), 'tg.code', r);
const T1 = 6001;
await say(T1, '/start t_WRONGCOD');
ok(/Kod noto‘g‘ri/.test(lastText(T1)), "noto'g'ri kod");
await say(T1, '/start t_' + r.code);
ok(/o‘qituvchi sifatida/.test(lastText(T1)), "o'qituvchi ulandi", lastText(T1));
await say(T1, '/start t_' + r.code);
ok(/Kod noto‘g‘ri/.test(lastText(T1)), 'kod bir martalik');
await say(T1, '/holat');
ok(/Botdagi talabalar: 3/.test(lastText(T1)), '/holat', lastText(T1));
const nz = CALLS.length;
await say(T1, '/zaxira');
ok(
  CALLS.slice(nz).some(c => c.method === 'sendDocument' && c.p.chat_id === T1),
  '/zaxira fayl',
);
await say(U1, '/holat');
ok(!/Botdagi/.test(lastText(U1)), 'talaba /holat ololmaydi');
// 15.11: /mini_sinov — mini.doyse.uz tugmasi faqat SAYT_ADMINS ga
const kbUrl = chat =>
  ((sent(chat).pop() || {}).reply_markup?.inline_keyboard || [])
    .flat()
    .map(b => b.web_app?.url)
    .filter(Boolean);
await say(T1, '/mini_sinov');
ok(kbUrl(T1).includes('https://mini.doyse.uz'), '/mini_sinov admin', kbUrl(T1));
await say(U1, '/mini_sinov');
ok(!kbUrl(U1).includes('https://mini.doyse.uz'), 'talaba /mini_sinov ololmaydi', kbUrl(U1));
// guruh chatini bog'lash
await hook({
  message: {
    message_id: 1,
    from: from(U1),
    chat: { id: -100500, type: 'supergroup', title: '105' },
    text: '/bind 105',
  },
});
ok(/только|o‘qituvchi/.test((sent(-100500).pop() || {}).text || ''), "talaba chat bog'lay olmaydi");
await hook({
  message: {
    message_id: 2,
    from: from(T1),
    chat: { id: -100500, type: 'supergroup', title: '105-guruh' },
    text: '/bind 105',
  },
});
{
  const L = sent(-100500)
    .slice(-2)
    .map(x => x?.text || '');
  ok(
    /105 guruhiga bog‘landi/.test(L[0]) && /105-guruh talabalari/.test(L[1]),
    "o'qituvchi chatni bog'ladi + taklif xabari",
    L,
  );
}

// --- 5. Mini App: initData ---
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
  const secret = createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  p.set('hash', createHmac('sha256', secret).update(dcs).digest('hex'));
  return p.toString();
}
r = await api({
  a: 'tg.auth',
  init: initData({ id: U2, first_name: 'A' }).replace('first_name%22%3A%22A', 'first_name%22%3A%22B'),
});
ok(r.err === 'init', 'soxta initData rad', r);
r = await api({ a: 'tg.auth', init: initData({ id: 8888 }) });
ok(r.err === 'noreg' && r.bot === 'doyse_test_bot', "ro'yxatdan o'tmagan", r);
r = await api({ a: 'tg.auth', init: initData({ id: U2 }, { start_param: 'r_abc12' }) });
const STOK = r.stok;
ok(r.ok && r.gr === '105' && r.name === 'Karimov Aziz' && STOK && r.room === 'ABC12', 'tg.auth', r);
r = await api({ a: 'prog.load', gr: '105', name: 'Karimov Aziz', stok: STOK });
ok(r.ok && r.blob.xp === 90, 'stok bilan prog.load (PINsiz)', r);
r = await api({ a: 'prog.save', gr: '105', name: 'Karimov Aziz', stok: STOK, blob: { xp: 95 } });
ok(r.ok, 'stok bilan prog.save', r);
r = await api({ a: 'prog.load', gr: '105', name: 'Karimov Aziz', pin: '1234' });
ok(r.ok && r.blob.xp === 95, 'PIN saqlangan (sayt ishlaydi)', r);
r = await api({ a: 'prog.load', gr: '105', name: 'Sobirov Jasur', stok: STOK });
ok(r.ok && r.blob.xp === 95, "v31: stok faqat o'z profilini qaytaradi (gr/ism e'tiborsiz)", r);
r = await api({ a: 'tg.auth', init: initData({ id: T1 }) });
ok(
  r.ok && !r.teacher && r.staff === 't' && !!r.stok && r.fan === 'jh',
  "16.11: o'qituvchi Mini App — o'z talaba profili (guruhsiz JH)",
  r,
);

// --- 6. seminar: boshlandi xabari, natija, hisobot ---
const bank = (await A({ a: 'bank.all' })).bank.Q;
const ids = Object.keys(bank)
  .filter(k => bank[k].st === 'm01a')
  .slice(0, 3);
let c0 = CALLS.length;
r = await A({ a: 'ses.open', gr: '105', mid: 'm01', stages: { a: ids } });
const ROOM = r.room;
ok(r.ok, 'ses.open');
await sleep(1500);
const liveMsg = sent(5002, c0).find(m => /Seminar boshlandi/.test(m.text));
ok(
  liveMsg && liveMsg.reply_markup.inline_keyboard[0][0].web_app.url.endsWith('?room=' + ROOM),
  'seminar boshlandi xabari + Mini App havolasi',
  sent(5002, c0),
);
ok(!sent(U3, c0).some(m => /started/.test(m.text)), "o'chirilgan xabarnoma yuborilmaydi");
ok(!sent(U1, c0).length, 'boshqa guruhga yuborilmaydi');
// join: stok ismi ustun
r = await api({ a: 'join', room: ROOM, sid: 'sidaaaaaaaaaaaa1', team: 'BAYT', name: 'Boshqa Ism', stok: STOK });
ok(r.ok && r.name === 'Karimov Aziz', 'join: tokendagi ism', r);
await A({ a: 'ses.push', room: ROOM, ph: 'q', si: 0, idx: 0 });
const q = bank[ids[0]];
await api({ a: 'ans', room: ROOM, sid: 'sidaaaaaaaaaaaa1', q: q.id, v: q.typ === 'multi' ? q.c.join(',') : q.c });
c0 = CALLS.length;
r = await A({ a: 'ses.end', room: ROOM });
ok(r.ok, 'ses.end');
await sleep(1500);
const res = sent(5002, c0).find(m => /Seminar yakuni/.test(m.text));
ok(res && /BAYT/.test(res.text) && /1 \/ 1/.test(res.text), 'shaxsiy natija', sent(5002, c0));
const rep = sent(T1, c0).find(m => /Seminar hisoboti/.test(m.text));
ok(rep && /Sobirov Jasur/.test(rep.text), "o'qituvchi hisoboti (kelmaganlar bilan)", rep);
c0 = CALLS.length;
await A({ a: 'ses.end', room: ROOM });
await sleep(800);
ok(!sent(5002, c0).length, "qayta yakunlash — takror xabar yo'q");

// --- 7. bot majburiy ---
r = await A({ a: 'tg.req', on: 1 });
ok(r.req === 1, 'tg.req on');
r = await api({ a: 'groups' });
ok(r.tgreq === 1 && r.bot === 'doyse_test_bot', 'groups: tgreq', r);
r = await A({ a: 'ses.open', gr: '105', mid: 'm01', stages: { a: ids } });
const R2 = r.room;
r = await api({ a: 'join', room: R2, sid: 'sidbbbbbbbbbbbb2', team: 'BAYT', name: 'Sayt Talaba' });
ok(r.err === 'tg', 'tokensiz join rad', r);
r = await api({ a: 'join', room: R2, sid: 'sidaaaaaaaaaaaa1', team: 'BAYT', name: 'x', stok: STOK });
ok(r.ok, 'token bilan join', r);
await A({ a: 'ses.end', room: R2 });
await A({ a: 'tg.req', on: 0 });

// --- 8. yangi missiya, guruh chatiga post, bloklagan foydalanuvchi ---
c0 = CALLS.length;
await A({ a: 'open.set', gr: '105', open: ['m01', 'm02'] });
await sleep(1200);
ok(
  sent(5002, c0).filter(m => /Yangi missiya/.test(m.text)).length === 1 &&
    sent(5002, c0).some(m => (m.text.match(/Yangi missiya/g) || []).length === 2),
  'yangi missiyalar — bitta xabarda 2 tasi (v32)',
  sent(5002, c0),
);
c0 = CALLS.length;
await A({ a: 'open.set', gr: '105', open: ['m01', 'm02'] });
await sleep(800);
ok(!sent(5002, c0).length, "o'zgarmagan — xabar yo'q");
await A({ a: 'liga.add', gr: '105', delta: { BAYT: 3, SIGMA: 1 } });
r = await A({ a: 'tg.post', gr: '105', kind: 'liga' });
ok(r.ok && /BAYT/.test(sent(-100500).pop().text), 'liga guruh chatiga', r);
r = await A({ a: 'tg.post', gr: '104', kind: 'liga' });
ok(r.err === 'nochat', 'chatsiz guruh');
// 999 — botni bloklagan
await say(999, '/start');
await tap(999, 'l_uz');
await say(999, '', { contact: { phone_number: '998900000999', user_id: 999 } });
await tap(999, 'g_105');
await say(999, 'Bloklov Bek');
await say(999, '1111');
// 998 — Mini App orqali kelgan, botda /start bosmagan (25.10: blocked = 2)
await say(998, '/start');
await tap(998, 'l_uz');
await say(998, '', { contact: { phone_number: '998900000998', user_id: 998 } });
await tap(998, 'g_105');
await say(998, 'Startsiz Bek');
await say(998, '1111');
await A({ a: 'open.set', gr: '105', open: ['m01', 'm02', 'm03'] });
await sleep(1500);
r = await A({ a: 'tg.status' });
ok(
  r.ok && r.users.b === 1 && r.users.ns === 1 && r.users.s >= 3 && r.users.t === 1 && r.chats.length === 1 && r.wh?.url,
  'tg.status (bloklagan belgilandi)',
  r,
);

// --- 9. kunlik: hisobot + zaxira fayli ---
c0 = CALLS.length;
await fetch(BASE.replace('/api', '/__scheduled') + '?cron=0+19+*+*+*');
await sleep(2000);
ok(
  sent(T1, c0).some(m => /Kunlik holat/.test(m.text)) &&
    CALLS.slice(c0).some(c => c.method === 'sendDocument' && c.p.chat_id === T1),
  'kunlik hisobot + zaxira',
  CALLS.slice(c0).map(c => c.method),
);
// haftalik liga (dushanba 04 UTC)
c0 = CALLS.length;
await fetch(BASE.replace('/api', '/__scheduled') + '?cron=' + encodeURIComponent('0 4 * * MON'));
await sleep(1500);
ok(
  sent(5002, c0).some(m => /Haftalik liga/.test(m.text)),
  'haftalik liga',
  sent(5002, c0),
);

// --- 10. bog'lanishni uzish ---
r = await A({ a: 'tg.linked', gr: '105' });
ok(
  r.list.some(x => x.n === 'Karimov Aziz' && x.ph === '…6677'),
  'tg.linked',
  r,
);
r = await A({ a: 'tg.unlink', gr: '105', name: 'Karimov Aziz' });
ok(r.ok, 'tg.unlink');
r = await api({ a: 'prog.load', gr: '105', name: 'Karimov Aziz', stok: STOK });
ok(r.err === 'stok', 'uzilgach token bekor', r);
await say(U3, 'Karimov Aziz'); // U3 hozir 'ok' holatida — menyu
r = await A({ a: 'tg.setup' });
ok(
  r.ok === 1 &&
    CALLS.some(c => c.method === 'setWebhook' && c.p.url.endsWith('/api/tg') && c.p.secret_token === SECRET),
  'tg.setup',
  r,
);

console.log(pass + " o'tdi, " + fails.length + ' xato');
fails.forEach(f => {
  console.log(' ✗ ' + f);
});
srv.close();
process.exit(fails.length ? 1 : 0);
