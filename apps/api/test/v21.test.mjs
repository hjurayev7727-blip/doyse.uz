// DOYSE v21 (08.10, docs/QARORLAR-v21.md) testlari: node test/v21.test.mjs
// Oldindan: sh test/reset.sh; wrangler dev --local --test-scheduled --port 8787 (.dev.vars: TG_API=http://127.0.0.1:9911).
// Tekshiriladi: ilova ichida ro'yxat (tg.reg), yangi rejimlar va bepul limit (+ −20% taklif), variantlar, chek ilovada (+24 soat Premium),
// rad etilganda vaqtinchalik Premium o'chishi, muddat eslatmalari (−3/−1/0, grace), erta uzaytirish bonusi, ommaviy xabar (sinov → takrorsiz), shikoyat, jurnal.
import http from 'node:http';
import { createHmac } from 'node:crypto';
import { execSync } from 'node:child_process';
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local',
  SECRET = 'local-test-secret',
  DAY = 864e5;
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const until = async (f, ms = 20000) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    if (f()) return true;
    await sleep(300);
  }
  return false;
}; // mahalliy outbox navbati sekin bo'lishi mumkin
const sql = q => execSync(`npx wrangler d1 execute doyse --local --command ${JSON.stringify(q)}`, { stdio: 'pipe' });

const CALLS = [];
const srv = http.createServer((req, res) => {
  const b = [];
  req.on('data', c => b.push(c));
  req.on('end', () => {
    const method = req.url.split('/').pop(),
      raw = Buffer.concat(b).toString('latin1');
    let p = {};
    try {
      p = JSON.parse(raw);
    } catch {
      p = { _multipart: raw.length, chat_id: Number((raw.match(/name="chat_id"\r\n\r\n(-?\d+)/) || [])[1]) };
    }
    CALLS.push({ method, p });
    let result = { message_id: CALLS.length };
    if (method === 'sendPhoto' && p._multipart)
      result = { message_id: 77, photo: [{ file_id: 'SMALL' }, { file_id: 'CHEK_FID' }] };
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, result }));
  });
});
await new Promise(r => srv.listen(9911, '127.0.0.1', r));
const to = (chat, m, from = 0) =>
  CALLS.slice(from)
    .filter(c => c.method === m && c.p.chat_id === chat)
    .map(c => c.p);
let upd = 1;
const hook = body =>
  fetch(BASE + '/tg', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': SECRET },
    body: JSON.stringify({ update_id: upd++, ...body }),
  });
const say = (id, text) =>
  hook({
    message: {
      message_id: upd,
      from: { id, is_bot: false, first_name: 'T' },
      chat: { id, type: 'private' },
      date: 1,
      text,
    },
  });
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

let r = await api({ a: 'login', pw: 'testparol1' });
const TOK = r.tok;
ok(TOK, 'login');
const A = o => api({ tok: TOK, ...o });
const ID0 = Number(process.env.ID0) || 100000 + Math.floor(Math.random() * 80000) * 10; // ID0 — admin; worker SAYT_ADMINS da bo'lishi shart (test/_shtab_run.sh)   // har yugurishda yangi chat id (mahalliy outbox navbatida eski xabarlar qolishi mumkin)
const T = ID0;
r = await A({ a: 'tg.code' });
await say(T, '/start t_' + r.code);
await sleep(300); // admin bot akkaunti
await A({ a: 'plan.set', plan: { manual: 'Karta: 8600 0000 0000 0001 (Humo). Izohga ism yozing.', manual_on: 1 } });
await A({ a: 'plan.free', gr: '105', free: 0 });
await A({ a: 'plan.free', gr: '104', free: 0 });

// ===== 1. ilova ichida ro'yxat =====
const U = ID0 + 1,
  I1 = initData({ id: U, first_name: 'Aziz', last_name: 'Karimov', language_code: 'uz' }, { start_param: 'g_105' });
r = await api({ a: 'tg.auth', init: I1 });
ok(r.err === 'noreg', 'yangi foydalanuvchi — noreg', r);
r = await api({ a: 'tg.reg', init: I1, gr: '105', name: 'Aziz' });
ok(r.err === 'name', 'bir so‘zli ism rad', r);
const n0 = CALLS.length;
r = await api({ a: 'tg.reg', init: I1, gr: '105', name: 'Karimov Aziz' });
ok(
  r.ok && r.fan === 'jh' && r.sgr === '' && r.name === 'Karimov Aziz' && r.stok,
  'tg.reg: ro‘yxatdan o‘tdi (v31: faqat ism, guruhsiz)',
  r,
);
const SU = { stok: r.stok };
r = await A({ a: 'mem.add', tg: U, gr: '105' });
ok(r.ok, 'v31: admin 105 ga qo‘shdi', r); // seminar guruhi — havola / admin
await until(() => to(U, 'sendMessage', n0).length);
ok(
  to(U, 'sendMessage', n0).some(m => m.reply_markup?.inline_keyboard?.[0]?.[0]?.web_app),
  'botga menyu (salom) yuborildi — v30: xabar ichidagi Mini App tugmasi',
  CALLS.slice(n0).map(c => [c.method, c.p.chat_id, String(c.p.text || '').slice(0, 30)]),
);
r = await api({ a: 'tg.auth', init: I1 });
ok(r.ok && r.gr === '105', 'qayta ochilganda — tg.auth ok', r);
r = await api({ a: 'tg.reg', init: I1, gr: '104', name: 'Boshqa Ism' });
ok(r.ok && r.gr === '105', 'ro‘yxatdagi talaba qayta ro‘yxatlanmaydi', r);
// v31 (poll #23): bir xil ism — ruxsat (profil Telegram ID ga bog'liq); Telegramga ulangan profil «Bu sizmisiz?» da chiqmaydi
const U2 = ID0 + 2,
  I2 = initData({ id: U2, first_name: 'Aziz' });
r = await api({ a: 'tg.reg', init: I2, gr: '105', name: 'Karimov Aziz', pick: 'a:105:karimov aziz' });
ok(r.err === 'pick', 'ulangan profilni tanlab bo‘lmaydi', r);
r = await api({ a: 'tg.reg', init: I2, gr: '105', name: 'Karimov Aziz' });
ok(r.ok && r.name === 'Karimov Aziz' && !r.similar, 'bir xil ism — alohida yangi profil', r);
await A({ a: 'mem.add', tg: U2, gr: '105' });
// PIN bilan himoyalangan mavjud profil (saytda yaratilgan)
await api({ a: 'prog.save', gr: '104', name: 'Toshev Bobur', pin: '4321', blob: { xp: 5, prog6: {}, mist6: {} } });
const U3 = ID0 + 3,
  I3 = initData({ id: U3, first_name: 'Bobur' });
const c3 = CALLS.length;
r = await api({ a: 'tg.reg', init: I3, name: 'Toshev Bobur' });
ok(
  r.similar?.[0]?.pk === 'a:104:toshev bobur' && r.similar[0].gr === '104',
  'v31: eski PIN li profil — «Bu sizmisiz?»',
  r,
);
r = await api({ a: 'tg.reg', init: I3, name: 'Toshev Bobur', pick: 'a:104:toshev bobur' });
ok(r.err === 'needpin', 'xavfsizlik: PIN li profil PINsiz ulanmaydi', r);
r = await api({ a: 'tg.reg', init: I3, name: 'Toshev Bobur', pick: 'a:104:toshev bobur', pin: '1111' });
ok(r.err === 'pin', 'xavfsizlik: noto‘g‘ri PIN rad', r);
r = await api({ a: 'tg.reg', init: I3, name: 'Toshev Bobur', pick: 'a:104:toshev bobur', pin: '4321' });
ok(r.ok && r.gr === '104' && r.sgr === '104', 'v23/v31: PIN li profil — ulandi (natija va guruh bilan)', r);
await until(() => to(T, 'sendMessage', c3).some(m => /PIN bilan yaratilgan/.test(m.text || '')));
ok(
  to(T, 'sendMessage', c3).some(
    m =>
      /PIN bilan yaratilgan/.test(m.text || '') &&
      m.reply_markup?.inline_keyboard?.[0]?.[0]?.callback_data === 'ux_' + U3,
  ),
  'v23: adminga «❌ Ajratish» xabari',
  to(T, 'sendMessage', c3).map(m => m.text),
);
const SU3 = { stok: r.stok };

// ===== 2. rejimlar va bepul limit =====
r = await api({ a: 'mode.home', ...SU });
ok(r.ok && r.prem === 0 && r.n === 0 && r.total === 4 && !r.diag, 'mode.home boshlang‘ich', r);
r = await api({ a: 'blitz.start', ...SU });
ok(
  r.ok && r.qs.length === 10 && r.sec === 30 && r.qs.every(q => q.o.length === 4 && q.c >= 0),
  'blits: 10 × 30 s',
  r.qs?.length,
);
r = await api({ a: 'blitz.start', ...SU });
ok(
  r.err === 'limit' && r.offer && r.offer.price === 15200 && r.offer.until > Date.now(),
  'blits 2-marta — limit + −20% taklif',
  r,
);
r = await api({ a: 'sub.status', ...SU });
ok(r.price === 15200 && r.offerUntil > 0, 'taklif narxi to‘lov oynasida', { p: r.price });
r = await api({ a: 'smart.start', ...SU });
ok(r.ok && r.qs.length === 10, 'aqlli mashq: 10 savol', r.qs?.length);
r = await api({ a: 'smart.start', ...SU });
ok(
  (r.err === 'limit' && !r.offer?.price) || r.offer?.k === 'lim',
  'aqlli 2-marta — limit (taklif qayta yaratilmaydi)',
  r,
);
r = await api({ a: 'diag.start', ...SU });
const DQ = r.qs || [];
ok(r.ok && DQ.length >= 10, 'diagnostika (birinchisi bepul)', DQ.length);
r = await api({ a: 'diag.finish', ...SU, res: DQ.map((q, i) => ({ id: q.id, ok: i % 2 })) });
ok(
  r.ok && r.level && r.pct >= 40 && r.pct <= 60 && Object.keys(r.per).length >= 5,
  'diagnostika natijasi: daraja va mavzular',
  r,
);
r = await api({ a: 'diag.start', ...SU });
ok(r.ok, '2-diagnostika — kunlik bepul urinish', r.err);
r = await api({ a: 'diag.start', ...SU });
ok(r.err === 'limit', '3-diagnostika — limit', r);
r = await api({ a: 'mode.home', ...SU });
ok(r.n === 3 && r.diag?.level, 'mode.home: 3/4 ishlatildi + diagnostika saqlandi', r);
r = await api({ a: 'var.start', ...SU, n: 11 });
ok(r.err === 'n', 'variant raqami 1–10', r);
r = await api({ a: 'var.start', ...SU, n: 3 });
ok(r.ok && r.qs.length === 30 && r.v === 3, 'variant V3: 30 savol', r.qs?.length);
const VID = r.id,
  V1 = r.qs.map(q => q.id);
r = await api({ a: 'exam.finish', ...SU, id: VID, ans: Array(30).fill(0) });
ok(r.ok && r.v === 3, 'variant yakunlandi', r);
r = await api({ a: 'mode.home', ...SU });
ok(r.vars && r.vars[3] != null, 'variant natijasi saqlandi', r.vars);
r = await api({ a: 'var.start', ...SU, n: 3 });
ok(r.err === 'limit', 'variant — bepul kuniga 1', r);
r = await api({ a: 'var.start', ...SU3, n: 3 });
ok(r.ok && r.qs.map(q => q.id).join() === V1.join(), 'V3 hammada bir xil savollar', 0);

// ===== 3. chek ilova ichida + 24 soat vaqtinchalik Premium =====
const png =
  'data:image/png;base64,' +
  Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(3000, 7)]).toString('base64');
r = await api({ a: 'pay.receipt', ...SU, img: 'data:image/png;base64,AAAA' });
ok(r.err === 'img', 'juda kichik/buzuq rasm rad', r);
const c0 = CALLS.length;
r = await api({ a: 'pay.receipt', ...SU, img: png, plan: 'm' });
ok(r.ok && r.pending && r.temp > Date.now() + 23 * 3600e3, 'chek yuklandi — 24 soat Premium', r);
await until(() => to(T, 'sendPhoto', c0).some(p => p.photo === 'CHEK_FID'));
const ph = to(T, 'sendPhoto', c0);
ok(
  ph.some(p => p._multipart) &&
    ph.some(
      p =>
        p.photo === 'CHEK_FID' &&
        /15 200/.test(p.caption) &&
        p.reply_markup?.inline_keyboard?.[0]?.[0]?.callback_data?.startsWith('pa_'),
    ),
  'ustozga chek (file_id) + ✅/❌',
  ph.map(p => p.caption || p._multipart),
);
ok(
  CALLS.slice(c0).some(c => c.method === 'deleteMessage' && c.p.message_id === 77),
  'yuklash xabari o‘chirildi',
);
r = await api({ a: 'sub.status', ...SU });
ok(r.on === 1 && r.temp === 1 && r.pending === 1, 'sub.status: vaqtinchalik Premium', { on: r.on, temp: r.temp });
r = await api({ a: 'blitz.start', ...SU });
ok(r.ok, 'vaqtinchalik Premium — limitsiz', r.err);
r = await api({ a: 'me.stats', ...SU });
ok(r.prem === 1 && r.premTemp === 1, 'me.stats: premTemp', { p: r.prem, t: r.premTemp });
// rad etish → o'chadi, qayta berilmaydi
const PID = (await A({ a: 'pay.list', st: 'pending' })).list?.find(x => x.name === 'Karimov Aziz')?.id;
await hook({
  callback_query: {
    id: 'q1',
    from: { id: T, first_name: 'Adm' },
    data: 'pr_' + PID,
    message: { message_id: 1, chat: { id: T, type: 'private' } },
  },
});
await sleep(800);
r = await api({ a: 'sub.status', ...SU });
ok(r.on === 0 && !r.temp, 'rad etildi — vaqtinchalik Premium o‘chdi', { on: r.on });
r = await api({ a: 'pay.receipt', ...SU, img: png });
ok(r.ok && !r.temp, 'rad etilgandan keyin — vaqtinchalik Premium yo‘q', r);
r = await A({ a: 'al.list' });
ok(
  r.ok && r.list.some(x => x.a === 'pay.no' && /Bot/.test(x.who)),
  'jurnal: botdagi rad etish yozildi',
  r.list?.slice(0, 3),
);

// ===== 4. erta uzaytirish +3 kun, grace, eslatmalar =====
const PK3 = 'a:104:toshev bobur',
  now = Date.now();
sql(
  `INSERT INTO sub (pk, until, trial, src, ts) VALUES ('${PK3}', ${now + 2 * DAY}, 0, 'manual', ${now}) ON CONFLICT(pk) DO UPDATE SET until = excluded.until, src = 'manual'`,
);
r = await api({ a: 'pay.receipt', ...SU3, img: png });
const OID = r.id;
const before = now + 2 * DAY;
await hook({
  callback_query: {
    id: 'q2',
    from: { id: T, first_name: 'Adm' },
    data: 'pa_' + OID,
    message: { message_id: 1, chat: { id: T, type: 'private' } },
  },
});
await sleep(800);
r = await api({ a: 'sub.status', ...SU3 });
ok(Math.round((r.until - before) / DAY) === 33, 'erta uzaytirish: 30 + 3 kun bonus', (r.until - before) / DAY);
sql(`UPDATE sub SET until = ${now - DAY}, src = 'manual' WHERE pk = '${PK3}'`);
r = await api({ a: 'sub.status', ...SU3 });
ok(r.on === 1 && r.grace === 1 && r.graceUntil > now + DAY, 'grace: tugagach 3 kun ochiq', { on: r.on, g: r.grace });
r = await api({ a: 'me.stats', ...SU3 });
ok(r.premGrace > now, 'me.stats: premGrace', r.premGrace);
sql(`UPDATE sub SET until = ${now - 4 * DAY} WHERE pk = '${PK3}'`);
r = await api({ a: 'sub.status', ...SU3 });
ok(r.on === 0, 'grace 3 kundan keyin tugaydi', r.on);
sql(`UPDATE sub SET until = ${now + 2.5 * DAY}, src = 'manual' WHERE pk = '${PK3}'`);
sql('DELETE FROM cap');
let g0 = CALLS.length;
r = await A({ a: 'grow.run', force: 1 });
await until(() => to(U3, 'sendMessage', g0).length);
let m = to(U3, 'sendMessage', g0).pop();
ok(
  r.pe === 1 && /tugaydi/.test(m?.text || '') && m.reply_markup.inline_keyboard[0][0].web_app,
  '−3 kun eslatma (Mini App tugmasi)',
  m?.text,
);
r = await A({ a: 'grow.run', force: 1 });
ok(!r.pe, 'eslatma takrorlanmaydi', r);
sql(`UPDATE sub SET until = ${now - 1.5 * DAY} WHERE pk = '${PK3}'`);
g0 = CALLS.length;
r = await A({ a: 'grow.run', force: 1 });
await until(() => to(U3, 'sendMessage', g0).length);
m = to(U3, 'sendMessage', g0).pop();
ok(r.pe === 1 && /2\/3/.test(m?.text || ''), 'grace 2-kun eslatmasi', m?.text);

// ===== 5. ommaviy xabar: sinov → yuborish → takrorsiz =====
r = await A({ a: 'bc.count', aud: 'gr', gr: '105' });
ok(r.ok && r.n === 2, 'auditoriya: 105 guruh', r);
const B = { aud: 'gr', gr: '105', text: 'Ertaga seminar 14:00 da!', btn: '📲 DOYSE ni ochish' };
r = await A({ a: 'bc.send', ...B });
ok(r.err === 'notest', 'sinovsiz yuborilmaydi', r);
g0 = CALLS.length;
r = await A({ a: 'bc.test', ...B });
await until(() => to(T, 'sendMessage', g0).length);
ok(r.ok && to(T, 'sendMessage', g0).some(x => /SINOV/.test(x.text)), 'sinov adminning botiga', r);
g0 = CALLS.length;
r = await A({ a: 'bc.send', ...B });
await until(() => to(U, 'sendMessage', g0).length);
ok(
  r.ok &&
    r.n === 2 &&
    to(U, 'sendMessage', g0).some(x => /Ertaga seminar/.test(x.text) && x.reply_markup.inline_keyboard[0][0].web_app),
  '2 kishiga yuborildi (Mini App tugmasi)',
  r,
);
r = await A({ a: 'bc.send', ...B });
ok(r.ok && r.n === 0 && r.already === 2, 'qayta yuborish — takrorlanmaydi', r);
const U4 = ID0 + 4;
r = await api({ a: 'tg.reg', init: initData({ id: U4, first_name: 'Ali' }), gr: '105', name: 'Valiyev Ali' });
await A({ a: 'mem.add', tg: U4, gr: '105' });
r = await A({ a: 'bc.send', ...B });
ok(r.ok && r.n === 1 && r.total === 3, 'yangi qo‘shilganga — faqat unga', r);
r = await A({ a: 'bc.send', ...B, text: B.text + '!' });
ok(r.err === 'notest', 'matn o‘zgarsa — yana sinov kerak', r);
r = await A({ a: 'bc.list' });
ok(r.ok && r.list[0]?.sent === 3, 'tarix: 3 kishiga', r.list?.[0]);

// ===== 6. shikoyat va jurnal =====
r = await api({ a: 'q.report', ...SU, id: 'qx1', q: 'Savol matni', txt: 'B javob ham to‘g‘ri' });
ok(r.ok, 'shikoyat yuborildi', r);
r = await A({ a: 'qr.list' });
ok(r.ok && r.open === 1 && r.list[0].txt === 'B javob ham to‘g‘ri', 'shtab: shikoyatlar ro‘yxati', r);
r = await A({ a: 'qr.set', k: r.list[0].k, st: 'done' });
r = await A({ a: 'qr.list' });
ok(r.open === 0, 'hal qilindi', r);
r = await A({ a: 'al.list' });
ok(
  r.list.some(x => x.a === 'bc.send' && x.who === 'Admin') && !r.list.some(x => x.a === 'bc.count'),
  'jurnal: yozish amallari bor, o‘qish yo‘q',
  r.list?.map(x => x.a).slice(0, 8),
);

// ===== 7. havolalar Mini App'ga =====
r = await api({ a: 'me.stats', ...SU });
ok(/\?startapp=ref_/.test(r.ref), 'taklif havolasi startapp', r.ref);
r = await api({
  a: 'tg.reg',
  init: initData({ id: ID0 + 5, first_name: 'X' }, { start_param: 'ref_' + (ID0 + 1).toString(36) }),
  gr: '104',
  name: 'Rahimov Sardor',
});
ok(r.ok, 'ref_ startapp bilan ro‘yxat', r);

// ===== 8. v22: seminarchi ustoz (r='w') Mini App'da — panelga (guruhsiz talaba ilovasiga emas) =====
const W1 = ID0 + 9;
sql(`INSERT INTO tg_user (tg, r, lang, st, ts, seen, blocked) VALUES (${W1}, 'w', 'uz', 'ok', 1, 1, 0)`);
r = await api({ a: 'tg.auth', init: initData({ id: W1, first_name: 'Ustoz' }) });
ok(r.ok && r.staff === 'w' && !!r.stok, '16.11: seminarchi ustoz — Mini App talabadek (o‘z profili)', r);
r = await api({ a: 'tg.reg', init: initData({ id: W1, first_name: 'Ustoz' }), gr: '105', name: 'Ustozov Ustoz' });
ok(
  (r.staff === 'w' && !!r.stok) || r.err === 'role',
  '16.11: ro‘yxatdan o‘tgan ustoz tg.reg da ham o‘z profili bilan',
  r,
);

srv.close();
console.log(`v21: ${pass} o'tdi, ${fails.length} xato`);
for (const f of fails) console.log('  ✗ ' + f);
process.exit(fails.length ? 1 : 0);
