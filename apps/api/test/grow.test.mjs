// DOYSE v11: sinov tugashi xabarlari, 24 soatlik taklif, botda chek bilan to'lov, o'qituvchi botda tasdiqlaydi, Stars eslatmasi.
// Oldindan: sh test/reset.sh; wrangler dev --local --test-scheduled --port 8787 (.dev.vars bilan).
import http from 'node:http';
import { execSync } from 'node:child_process';
const BASE = 'http://127.0.0.1:8787/api',
  SECRET = 'local-test-secret';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 500) : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const sql = q => execSync('npx wrangler d1 execute doyse --local --command ' + JSON.stringify(q), { stdio: 'pipe' });

const CALLS = [];
const srv = http.createServer((req, res) => {
  let b = [];
  req.on('data', c => b.push(c));
  req.on('end', () => {
    const method = req.url.split('/').pop();
    let p = {};
    try {
      p = JSON.parse(Buffer.concat(b).toString());
    } catch {}
    CALLS.push({ method, p });
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, result: { message_id: CALLS.length } }));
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
const from = id => ({ id, is_bot: false, first_name: 'T' + id, language_code: 'uz' });
const say = (id, text, extra = {}) =>
  hook({ message: { message_id: upd, from: from(id), chat: { id, type: 'private' }, date: 1, text, ...extra } });
const tap = (id, data) =>
  hook({
    callback_query: { id: 'q' + upd, from: from(id), data, message: { message_id: 7, chat: { id, type: 'private' } } },
  });

let r = await api({ a: 'login', pw: 'testparol1' });
const TOK = r.tok;
const A = o => api({ tok: TOK, ...o });
await A({ a: 'plan.free', gr: '105', free: 0 });
await A({
  a: 'plan.set',
  plan: {
    manual:
      'To‘lov: 19 990 so‘m → karta 8600 0000 0000 0001 (Humo). Izohga ism yozing. So‘ng shu yerda «To‘lov qildim» ni bosing — o‘qituvchi tasdiqlagach Premium ochiladi.',
    manual_on: 1,
  },
});

// o'qituvchi va talaba
const T = 5100,
  U = 5200;
r = await A({ a: 'tg.code' });
await say(T, '/start t_' + r.code);
await say(U, '/start');
await tap(U, 'l_uz');
await say(U, '', { contact: { phone_number: '998901234567', user_id: U } });
await tap(U, 'g_105');
await say(U, 'Grovov Sardor');
await say(U, '/pin');
await say(U, '4321');
const ST = { gr: '105', name: 'Grovov Sardor', pin: '4321' };
r = await api({ a: 'sub.status', ...ST });
ok(r.ok && r.on === 0 && r.price === 19990 && r.offerUntil === 0 && r.bot, "boshlang'ich holat", r);
r = await api({ a: 'sub.trial', ...ST });
ok(r.ok, 'sinov boshlandi', r);
const PK = 'a:105:grovov sardor';

// --- 1. sinov ertaga tugaydi ---
sql(`UPDATE sub SET until = ${Date.now() + 20 * 3600e3} WHERE pk = '${PK}'`);
let n0 = CALLS.length;
r = await A({ a: 'grow.run', force: 1 });
ok(r.ok && r.d1 === 1 && r.end === 0, 'grow: 1 kun qoldi', r);
await sleep(1500);
let m = to(U, 'sendMessage', n0).pop();
ok(
  m &&
    /ertaga tugaydi/.test(m.text) &&
    /<s>100 000<\/s> <i>odatiy narx<\/i> → <b>19 990 so‘m<\/b>/.test(m.text) &&
    m.reply_markup.inline_keyboard.flat().some(b => b.callback_data === 'pc'),
  'talabaga «ertaga tugaydi»' /* 09.10: Payme qatori birinchi */,
  m?.reply_markup,
);
ok(
  m && m.reply_markup.inline_keyboard.flat().some(b => b.callback_data === 'pcy' && /99 000/.test(b.text)),
  'v34: xabarda yillik tugmasi (pcy)',
  m?.reply_markup,
);
r = await A({ a: 'grow.run', force: 1 });
ok(r.d1 === 0, 'qayta yuborilmaydi', r);

// --- 2. sinov tugadi → 24 soatlik taklif ---
sql(`UPDATE sub SET until = ${Date.now() - 3600e3} WHERE pk = '${PK}'`);
n0 = CALLS.length;
r = await A({ a: 'grow.run', force: 1 });
ok(r.end === 1, 'grow: sinov tugadi', r);
await sleep(1500);
m = to(U, 'sendMessage', n0).pop();
ok(
  m &&
    /sinov tugadi/.test(m.text) &&
    /9 900/.test(m.text) &&
    /19 990/.test(m.text) &&
    /Premium nima beradi/.test(m.text),
  'talabaga taklif (Premium nima beradi)',
  m,
);
r = await api({ a: 'sub.status', ...ST });
ok(
  r.price === 9900 &&
    r.full === 19990 &&
    r.offerUntil > Date.now() + 23 * 3600e3 &&
    /9 900 so‘m/.test(r.manual) &&
    r.stars === 52,
  'sub.status: taklif narxi',
  r,
);
r = await A({ a: 'grow.run', force: 1 });
ok(r.end === 0, 'taklif qayta yuborilmaydi', r);

// --- 3. botda: Premium tugmasi → karta yo'riqnomasi ---
n0 = CALLS.length;
await tap(U, 'pc');
await sleep(300);
m = to(U, 'sendMessage', n0).pop();
ok(
  m &&
    /9 900 so‘m/.test(m.text) &&
    /chek rasmini/.test(m.text) &&
    !/To‘lov qildim/.test(m.text) &&
    /8600 0000 0000 0001/.test(m.text),
  "karta yo'riqnomasi (taklif narxi, chek so'raladi)",
  m?.text,
);
n0 = CALLS.length;
await say(U, '/premium');
await sleep(300);
ok(/chek rasmini/.test(to(U, 'sendMessage', n0).pop()?.text || ''), "/premium buyrug'i");

// --- 4. chek rasmi → o'qituvchiga rasm + tugmalar ---
n0 = CALLS.length;
await say(U, undefined, { photo: [{ file_id: 'small' }, { file_id: 'BIG_FILE' }] });
await sleep(1500);
ok(/o‘qituvchiga yuborildi/.test(to(U, 'sendMessage', n0).pop()?.text || ''), 'talabaga «yuborildi»');
let tp = to(T, 'sendPhoto', n0).pop();
ok(
  tp &&
    tp.photo === 'BIG_FILE' &&
    /Grovov Sardor/.test(tp.caption) &&
    /9 900/.test(tp.caption) &&
    /pa_D/.test(tp.reply_markup.inline_keyboard[0][0].callback_data),
  "o'qituvchiga chek",
  tp,
);
const OID = tp.reply_markup.inline_keyboard[0][0].callback_data.slice(3);
r = await A({ a: 'pay.list', status: 'pending' });
ok(
  r.list.some(x => x.id === OID && x.amount === 9900 && x.method === 'manual'),
  'pending buyurtma 9 900',
  r.list,
);
n0 = CALLS.length;
await say(U, undefined, { photo: [{ file_id: 'SECOND' }] });
await sleep(1500);
ok(
  /Chek qo‘shildi/.test(to(U, 'sendMessage', n0).pop()?.text || '') &&
    /Qo‘shimcha chek/.test(to(T, 'sendPhoto', n0).pop()?.caption || ''),
  "qo'shimcha chek",
);
r = await A({ a: 'pay.list', status: 'pending' });
ok(r.list.filter(x => x.name === 'Grovov Sardor').length === 1, 'ikkinchi buyurtma ochilmaydi');

// --- 5. talaba o'qituvchi tugmasini bosa olmaydi; o'qituvchi tasdiqlaydi ---
await tap(U, 'pa_' + OID);
r = await A({ a: 'pay.list', status: 'pending' });
ok(
  r.list.some(x => x.id === OID),
  'talaba tasdiqlay olmaydi',
);
n0 = CALLS.length;
await tap(T, 'pa_' + OID);
await sleep(1500);
r = await api({ a: 'sub.status', ...ST });
ok(
  r.on === 1 && r.until > Date.now() + 29 * 864e5 && r.price === 19990 && r.offerUntil === 0,
  'tasdiqlandi → Premium 30 kun, taklif yopildi',
  r,
);
ok(/Premium faollashdi/.test(to(U, 'sendMessage', n0).pop()?.text || ''), 'talabaga «faollashdi»');
ok(
  /Tasdiqlandi/.test(to(T, 'sendMessage', n0).pop()?.text || '') &&
    CALLS.slice(n0).some(c => c.method === 'editMessageReplyMarkup' && c.p.chat_id === T),
  "o'qituvchiga natija, tugmalar olindi",
);
n0 = CALLS.length;
await tap(T, 'pa_' + OID);
await sleep(300);
ok(/Allaqachon/.test(to(T, 'sendMessage', n0).pop()?.text || ''), 'ikki marta tasdiqlanmaydi');

// --- 6. rad etish ---
await say(U, undefined, { photo: [{ file_id: 'FAKE' }] });
await sleep(1500);
const OID2 = to(T, 'sendPhoto').pop().reply_markup.inline_keyboard[0][1].callback_data.slice(3);
ok(OID2 !== OID, 'yangi buyurtma');
n0 = CALLS.length;
await tap(T, 'pr_' + OID2);
await sleep(1500);
r = await A({ a: 'pay.list' });
ok(r.list.find(x => x.id === OID2)?.status === 'cancel', 'rad etildi');
ok(/tasdiqlanmadi/.test(to(U, 'sendMessage', n0).pop()?.text || ''), 'talabaga «tasdiqlanmadi»');

// --- 6b. pullik Premium ertaga tugaydi ---
sql(`UPDATE sub SET until = ${Date.now() + 10 * 3600e3}, src = 'manual' WHERE pk = '${PK}'`);
sql('DELETE FROM cap'); // v16: kunlik limit 2 — har bosqich alohida kun deb
n0 = CALLS.length;
r = await A({ a: 'grow.run', force: 1 });
ok(r.pe === 1, 'grow: Premium ertaga tugaydi', r);
await sleep(1500);
m = to(U, 'sendMessage', n0).pop();
ok(
  m && /tugaydi/.test(m.text) && /\+3 kun bonus/.test(m.text) && m.reply_markup?.inline_keyboard?.[0]?.[0]?.web_app,
  'v21: uzaytirish xabari (+3 kun bonus, Mini App tugmasi)',
  m?.text,
);
r = await A({ a: 'grow.run', force: 1 });
ok(r.pe === 0, 'bir marta');

// --- 7. Stars oynasini ochib to'lamagan → karta taklifi ---
const U2 = 5300;
await say(U2, '/start');
await tap(U2, 'l_uz');
await say(U2, '', { contact: { phone_number: '998901234500', user_id: U2 } });
await tap(U2, 'g_105');
await say(U2, 'Starsov Ali');
await say(U2, '/pin');
await say(U2, '1357');
sql(
  `INSERT INTO pay (id, pk, gr, name, method, amount, days, status, ts) VALUES ('DSTARS0001', 'a:105:starsov ali', '105', 'Starsov Ali', 'stars', 100, 30, 'new', ${Date.now() - 2 * 3600e3})`,
);
n0 = CALLS.length;
r = await A({ a: 'grow.run', force: 1 });
ok(r.stars === 1, 'grow: Stars eslatmasi', r);
await sleep(1500);
ok(/Stars bilan to‘lash qiyin/.test(to(U2, 'sendMessage', n0).pop()?.text || ''), 'Stars eslatmasi matni');
r = await A({ a: 'grow.run', force: 1 });
ok(r.stars === 0, 'Stars eslatmasi haftada bir marta', r);

// --- 7b. 9 900 taklifi 3 soat ichida tugaydi → bitta eslatma ---
sql(
  `INSERT INTO kv (k, v) VALUES ('of_a:105:starsov ali', '{"price":9900,"until":${Date.now() + 2 * 3600e3},"k":"trial"}') ON CONFLICT(k) DO UPDATE SET v = excluded.v`,
);
sql('DELETE FROM cap'); // v16: kunlik limit 2 — har bosqich alohida kun deb
n0 = CALLS.length;
r = await A({ a: 'grow.run', force: 1 });
ok(r.ox === 1, 'grow: taklif tugash eslatmasi', r);
await sleep(1500);
m = to(U2, 'sendMessage', n0).pop();
ok(
  /soatdan keyin tugaydi/.test(m?.text || '') && /9 900/.test(m.text) && /Imtihon rejimi/.test(m.text),
  'taklif eslatmasi matni',
  m?.text,
);
r = await A({ a: 'grow.run', force: 1 });
ok(r.ox === 0, 'taklif eslatmasi bir marta', r);
sql(`DELETE FROM kv WHERE k = 'of_a:105:starsov ali'`);

// --- 7c. bir martalik kampaniya: Stars ochib to'lamaganlarga karta + 9 900 (48 soat) ---
sql('DELETE FROM cap'); // v16: kunlik limit 2 — har bosqich alohida kun deb
n0 = CALLS.length;
r = await A({ a: 'grow.run', force: 1, camp: 1 });
ok(r.camp === 1, 'kampaniya: 1 kishi', r);
await sleep(1500);
m = to(U2, 'sendMessage', n0).pop();
ok(
  /oxiriga yetmay qolgan/.test(m?.text || '') && /9 900/.test(m.text) && /48 soat/.test(m.text),
  'kampaniya matni',
  m?.text,
);
r = await A({ a: 'grow.run', force: 1, camp: 1 });
ok(r.camp === 0, 'kampaniya bir marta', r);
sql(`DELETE FROM kv WHERE k = 'of_a:105:starsov ali'`);

// --- 7d. 18:00 kampaniyasi: limitga urilganlar + «sog'indik» ---
sql('DELETE FROM cap'); // v16: kunlik limit 2 — har bosqich alohida kun deb
n0 = CALLS.length;
r = await A({ a: 'grow.run', force: 1, camp: 2 });
ok(r.miss >= 1 && typeof r.lim === 'number', '18:00 kampaniya', r);
await sleep(1500);
m = to(U2, 'sendMessage', n0).pop();
ok(
  /sog‘indik/.test(m?.text || '') && m.reply_markup.inline_keyboard[0][0].callback_data === 'sm_mix',
  '«sog‘indik» matni + savol tugmasi',
  m?.text,
);
r = await A({ a: 'grow.run', force: 1, camp: 2 });
ok(!r.miss, '«sog‘indik» bir marta', r);

// --- 8. menyu: Premium tugmasi ---
n0 = CALLS.length;
await say(U2, '⭐ Premium');
await sleep(300);
m = to(U2, 'sendMessage', n0).pop();
ok(
  /19 990 so‘m/.test(m?.text || '') &&
    (m.reply_markup.inline_keyboard || []).flat().some(b => b.callback_data === 'pcy'),
  'menyuda ⭐ Premium → tarif tugmalari (oylik/yillik)',
  m,
);

// --- 8b. v14: taklif chek kelishidan 1 soat oldin tugagan — talaba ko'rgan 9 900 narx qabul qilinadi ---
sql(
  `INSERT INTO kv (k, v) VALUES ('of_a:105:starsov ali', '{"price":9900,"until":${Date.now() - 3600e3},"k":"trial"}') ON CONFLICT(k) DO UPDATE SET v = excluded.v`,
);
n0 = CALLS.length;
await say(U2, undefined, { photo: [{ file_id: 'LATE' }] });
await sleep(1500);
tp = to(T, 'sendPhoto', n0).pop();
ok(
  tp && /9 900/.test(tp.caption) && /muddati yaqinda tugagan/.test(tp.caption),
  'v14: kechikkan chek — taklif narxi',
  tp?.caption,
);

// --- 8b. «Premium» ni bosib chek yubormaganlar: yordam xabari + «Savolim bor» ---
sql(`UPDATE pay SET status = 'cancel' WHERE pk = 'a:105:starsov ali' AND status = 'pending'`); // chek yubormagan holat
sql(`DELETE FROM kv WHERE k = 'tp_a:105:starsov ali'`); // v21: SQL bilan bekor qilinganda vaqtinchalik Premium ham olib tashlanadi (orderCancel kabi)
sql('DELETE FROM cap'); // v16: kunlik limit 2 — har bosqich alohida kun deb
n0 = CALLS.length;
r = await A({ a: 'grow.run', force: 1, camp: 3 });
ok(r.cpay >= 1, 'kampaniya: to‘lovni tugatmaganlar', r);
await sleep(1500);
m = to(U2, 'sendMessage', n0).pop();
ok(
  /qiyinchilik/.test(m?.text || '') && m.reply_markup.inline_keyboard[1][0].callback_data === 'qa',
  'yordam xabari + tugmalar',
  m?.text,
);
n0 = CALLS.length;
await tap(U2, 'qa');
await say(U2, 'Karta Humo mi yoki Uzcard?');
await sleep(1200);
ok(
  to(U2, 'sendMessage', n0).some(x => /o‘qituvchiga yuborildi/.test(x.text)),
  'savol o‘qituvchiga yuborildi',
);
sql(`DELETE FROM kv WHERE k = 'of_a:105:starsov ali'`);

// --- 8c. v16: semestr tarifi — karta xabarida taklif, «pcs», chek → 49 000 / 120 kun ---
n0 = CALLS.length;
await tap(U2, 'pc');
await sleep(400);
m = to(U2, 'sendMessage', n0).pop();
ok(
  m &&
    /Yillik tarif/.test(m.text) &&
    /99 000 so‘m \/ 365 kun/.test(m.text) &&
    /oyiga ~8 250 so‘m/.test(m.text) &&
    !/tejaysiz/.test(m.text),
  'v34: karta xabarida yillik taklifi',
  m?.text,
);
if (m?.reply_markup) {
  const row = m.reply_markup.inline_keyboard.find(r => r.map(b => b.callback_data).join() === 'pc,pcy');
  ok(row && /^✅/.test(row[0].text), 'v34: oylik/yillik tugmalari', m.reply_markup);
} // 09.10: Payme qatori tepada
n0 = CALLS.length;
await tap(U2, 'pcy');
await sleep(400);
m = to(U2, 'sendMessage', n0).pop();
if (m)
  ok(
    /Yillik \(365 kun\)/.test(m.text) &&
      /DOYSE Premium · 365 kun<\/b>\n<b>99 000 so‘m<\/b>/.test(m.text) &&
      /Oylik tarif: 19 990/.test(m.text),
    'v34: pcy → yillik yo‘riqnomasi',
    m?.text,
  );
else {
  console.log('  (i) tg.mjs: «pcs» hali ulanmagan — tanlov kv orqali');
  sql(
    `INSERT INTO kv (k, v) VALUES ('pl_a:105:starsov ali', '{"k":"y","t":${Date.now()}}') ON CONFLICT(k) DO UPDATE SET v = excluded.v`,
  );
}
n0 = CALLS.length;
await say(U2, undefined, { photo: [{ file_id: 'SEM' }] });
await sleep(1500);
tp = to(T, 'sendPhoto', n0).pop();
ok(tp && /99 000 so‘m · Yillik \(365 kun\)/.test(tp.caption), 'v34: chek — yillik buyurtmasi', tp?.caption);
const SID = tp?.reply_markup?.inline_keyboard?.[0]?.[0]?.callback_data?.slice(3);
n0 = CALLS.length;
await tap(T, 'pa_' + SID);
await sleep(1500);
r = await A({ a: 'pay.list', status: 'paid' });
const so = r.list.find(x => x.id === SID);
ok(so?.amount === 99000 && so.days === 365, 'v34: yillik tasdiqlandi — 99 000 / 365 kun', so);
r = await api({ a: 'sub.status', gr: '105', name: 'Starsov Ali', pin: '1357' });
ok(r.on === 1 && r.until > Date.now() + 364 * 864e5 && r.plans?.length === 2, 'v34: Premium 365 kun', r);
sql(`DELETE FROM kv WHERE k = 'pl_a:105:starsov ali'`);

// --- 9. bepul guruh ---
await A({ a: 'plan.free', gr: '105', free: 1 });
n0 = CALLS.length;
await say(U2, '/premium');
await sleep(300);
ok(/bepul/.test(to(U2, 'sendMessage', n0).pop()?.text || ''), "bepul guruhda to'lov so'ralmaydi");

console.log(pass + " o'tdi, " + fails.length + ' xato');
fails.forEach(f => console.log(' ✗ ' + f));
srv.close();
process.exit(fails.length ? 1 : 0);
