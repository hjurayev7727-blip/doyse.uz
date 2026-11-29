// Doyse v22 (09.10, docs/QARORLAR-v22-rollar.md) testlari: node test/v22.test.mjs
// Oldindan: sh test/reset.sh; wrangler dev --local --test-scheduled --port 8787 (.dev.vars: TG_API=http://127.0.0.1:9911).
// Tekshiriladi: pn.today (admin / ustoz — o'z guruhi), «Talaba ko'zi» (natija yozilmaydi, Bepul/Premium), chek rasmi (pay.photo),
// panelda rad etish → talabaga xabar, ustoz: o'z guruhiga xabar va Premium ro'yxati, bot: «📲 Panel» va «Doyse» tugmasi.
import http from 'node:http';
import { createHmac } from 'node:crypto';
import { execSync } from 'node:child_process';
const BASE = 'http://127.0.0.1:8787/api',
  TOKEN = '123456:TEST-token-only-for-local',
  SECRET = 'local-test-secret';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 400) : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 20000) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    if (f()) return true;
    await sleep(300);
  }
  return false;
};
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const sql = q => execSync(`npx wrangler d1 execute doyse --local --command ${JSON.stringify(q)}`, { stdio: 'pipe' });

const CALLS = [],
  JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(4000, 9)]);
const srv = http.createServer((req, res) => {
  const b = [];
  req.on('data', c => b.push(c));
  req.on('end', () => {
    if (req.url.includes('/file/bot')) {
      res.writeHead(200, { 'content-type': 'image/jpeg' });
      return res.end(JPG);
    }
    const method = req.url.split('/').pop(),
      buf = Buffer.concat(b),
      raw = buf.toString(/multipart/.test(req.headers['content-type'] || '') ? 'latin1' : 'utf8');
    let p = {};
    try {
      p = JSON.parse(raw);
    } catch {
      p = { _multipart: raw.length, chat_id: Number((raw.match(/name="chat_id"\r\n\r\n(-?\d+)/) || [])[1]) };
    }
    CALLS.push({ method, p });
    let result = { message_id: CALLS.length };
    if (method === 'sendPhoto' && p._multipart)
      result = { message_id: 77, photo: [{ file_id: 'S' }, { file_id: 'CHEK_FID' }] };
    if (method === 'getFile') result = { file_id: p.file_id, file_path: 'photos/chek.jpg' };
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
const ID0 = Number(process.env.ID0) || 300000 + Math.floor(Math.random() * 80000) * 10; // ID0 — admin; worker SAYT_ADMINS da bo'lishi shart (test/_shtab_run.sh)
let r = await api({ a: 'login', pw: 'testparol1' });
const TOK = r.tok;
ok(TOK, 'login');
const A = o => api({ tok: TOK, ...o });
const T = ID0;
r = await A({ a: 'tch.code' }).catch(() => null);
r = await A({ a: 'tg.code' });
await say(T, '/start t_' + r.code);
await sleep(300);
await A({ a: 'plan.set', plan: { manual: 'Karta: 8600 0000 0000 0001 (Humo).', manual_on: 1 } });
await A({ a: 'plan.free', gr: '105', free: 0 });
await A({ a: 'plan.free', gr: '104', free: 0 });
// talabalar
const U = ID0 + 1;
r = await api({ a: 'tg.reg', init: initData({ id: U, first_name: 'Aziz' }), gr: '105', name: 'Karimov Aziz' });
const SU = { stok: r.stok };
const U2 = ID0 + 2;
r = await api({ a: 'tg.reg', init: initData({ id: U2, first_name: 'Ali' }), gr: '104', name: 'Valiyev Ali' });
for (const [tg, gr] of [
  [U, '105'],
  [U2, '104'],
])
  await api({ a: 'mem.add', tok: TOK, tg, gr }); // v31: seminar guruhi — admin/havola
await api({ a: 'blitz.start', ...SU });
await api({ a: 'act.add', ...SU, n: 5, ok: 4 });

// ===== 1. pn.today =====
r = await A({ a: 'pn.today' });
ok(
  r.ok && r.role === 'a' && r.active >= 1 && r.newU >= 2 && 'revDay' in r && Array.isArray(r.pays) && r.alerts,
  'admin pn.today',
  r,
);
r = await A({ a: 'pn.today', g: '105' });
ok(
  r.ok && r.groups.length === 1 && Array.isArray(r.inactive) && Array.isArray(r.hw),
  'admin pn.today (bitta guruh): sustlar + vazifa',
  Object.keys(r),
);
// ustoz (faqat 104)
r = await A({ a: 'tch.set', name: 'Karimova Dilnoza', groups: ['104'], pw: 'ustozparol9' });
const TID = r.id;
const L = await api({ a: 'login', pw: 'ustozparol9' });
const W = o => api({ tok: L.tok, ...o });
ok(L.tok && L.role === 't', 'ustoz login', L);
r = await W({ a: 'pn.today' });
ok(
  r.ok && r.role === 't' && r.groups.join() === '104' && !('revDay' in r) && !r.pays,
  'ustoz pn.today — faqat 104, pulsiz',
  r,
);
r = await W({ a: 'pn.today', g: '105' });
ok(r.err === 'role', 'ustoz boshqa guruhni ko‘rmaydi', r);
r = await W({ a: 'sub.list', gr: '104' });
ok(r.ok, 'ustoz: o‘z guruhi Premium ro‘yxati', r);
r = await W({ a: 'sub.list', gr: '105' });
ok(r.err === 'role', 'ustoz: boshqa guruh Premium — yo‘q', r);
r = await W({ a: 'pay.photo', id: 'x' });
ok(r.err === 'role', 'ustoz: chek rasmi — yo‘q', r);

// ===== 2. «Talaba ko'zi bilan» =====
r = await W({ a: 'ko.start', gr: '105', tier: 'p' });
ok(r.err === 'role', 'ustoz boshqa guruh talabasi bo‘lolmaydi', r);
r = await W({ a: 'ko.start', gr: '104', tier: 'f' });
ok(r.ok && r.stok && r.tier === 'f', 'ustoz: ko.start (104, bepul)', r);
const KF = { stok: r.stok };
r = await api({ a: 'sub.status', ...KF });
ok(r.ok && r.on === 0, 'ko bepul: Premium yo‘q', { on: r.on });
r = await api({ a: 'me.stats', ...KF });
ok(r.ok && r.prem === 0, 'ko: me.stats o‘qiladi', r.err);
r = await api({ a: 'act.add', ...KF, n: 10, ok: 9 });
ok(r.err === 'ko', 'ko: faollik yozilmaydi', r);
r = await api({ a: 'pay.receipt', ...KF, img: 'x' });
ok(r.err === 'ko', 'ko: to‘lov yo‘q', r);
r = await api({ a: 'q.report', ...KF, txt: 'x' });
ok(r.err === 'ko', 'ko: shikoyat yo‘q', r);
r = await api({ a: 'blitz.start', ...KF });
ok(r.ok && r.qs.length === 10, 'ko bepul: blits ishlaydi', r.err);
r = await api({ a: 'blitz.start', ...KF });
ok(r.err === 'limit', 'ko bepul: limit ko‘rinadi', r);
r = await A({ a: 'ko.start', gr: '105', tier: 'p' });
const KP = { stok: r.stok };
ok(r.ok && r.tier === 'p', 'admin: ko.start (105, Premium)', r);
r = await api({ a: 'sub.status', ...KP });
ok(r.on === 1, 'ko Premium: Premium ochiq', { on: r.on });
r = await api({ a: 'exam.start', ...KP });
ok(r.ok && r.qs.length === 30, 'ko Premium: imtihon', r.err);
r = await api({ a: 'exam.finish', ...KP, id: r.id, ans: Array(30).fill(0) });
ok(r.ok && !r.cert, 'ko: imtihon natijasi, sertifikat yo‘q', r);
const actRows = execSync(
  `npx wrangler d1 execute doyse --local --json --command "SELECT COUNT(*) n FROM act WHERE pk LIKE 'ko_%'"`,
).toString();
ok(/"n":\s*0/.test(actRows), 'ko: act jadvalida yozuv yo‘q', actRows.slice(0, 200));

// ===== 3. chek rasmi panelda + rad etish → talabaga xabar =====
const png =
  'data:image/png;base64,' +
  Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(3000, 7)]).toString('base64');
r = await api({ a: 'pay.receipt', ...SU, img: png });
const PID = r.id;
ok(r.ok, 'chek yuklandi', r);
r = await A({ a: 'pay.photo', id: PID });
ok(r.ok && /^data:image\/jpeg;base64,/.test(r.img) && r.n === 1, 'admin: chek rasmi panelda', { n: r.n, err: r.err });
r = await A({ a: 'pn.today' });
ok(
  r.pays.some(p => p.id === PID),
  'Bugun: kutilayotgan chek',
  r.pays,
);
const c0 = CALLS.length;
r = await A({ a: 'pay.approve', id: PID, ok: 0 });
await until(() => to(U, 'sendMessage', c0).some(m => /tasdiqlanmadi/.test(m.text)));
ok(
  r.ok && to(U, 'sendMessage', c0).some(m => /tasdiqlanmadi/.test(m.text)),
  'panelda rad etish → talabaga xabar',
  to(U, 'sendMessage', c0),
);
r = await A({ a: 'al.list' });
ok(
  r.list.some(x => x.a === 'pay.approve'),
  'jurnal: panel qarori yozildi',
  r.list.slice(0, 3),
);

// ===== 4. ustoz: o'z guruhiga xabar =====
sql(
  `INSERT INTO tg_user (tg, r, lang, st, ts, seen, blocked, opt) VALUES (${ID0 + 9}, 'w', 'uz', 'ok', 1, 1, 0, '{"tid":"${TID}"}')`,
);
const B = { aud: 'gr', gr: '104', text: 'Ertaga seminar!\n\n2-qator', btn: '📲 Doyse ni ochish' };
r = await W({ a: 'bc.test', ...B, gr: '105' });
ok(r.err === 'role', 'ustoz: boshqa guruhga xabar — yo‘q', r);
r = await W({ a: 'bc.send', aud: 'all', text: 'x' });
ok(r.err === 'role', 'ustoz: hammaga xabar — yo‘q', r);
let g0 = CALLS.length;
r = await W({ a: 'bc.test', ...B });
await until(() => to(ID0 + 9, 'sendMessage', g0).length);
ok(
  r.ok &&
    to(ID0 + 9, 'sendMessage', g0).some(m => /SINOV/.test(m.text)) &&
    !to(T, 'sendMessage', g0).some(m => /SINOV/.test(m.text)),
  'ustoz sinovi — o‘ziga (adminga emas)',
  r,
);
g0 = CALLS.length;
r = await W({ a: 'bc.send', ...B });
await until(() => to(U2, 'sendMessage', g0).length);
ok(
  r.ok &&
    r.n === 1 &&
    to(U2, 'sendMessage', g0).some(m => /Ertaga seminar!\n\n2-qator/.test(m.text)) &&
    !to(U, 'sendMessage', g0).length,
  'ustoz xabari faqat 104 ga',
  r,
);
r = await W({ a: 'bc.list' });
ok(r.ok && r.list.length === 1 && r.list[0].gr === '104', 'ustoz: faqat o‘z xabarlari tarixi', r.list);

// ===== 5. bot: «📲 Panel», menyu tugmasi =====
g0 = CALLS.length;
await say(T, 'salom');
await sleep(500);
const tm = CALLS.slice(g0)
  .filter(c => c.p.chat_id === T && c.p.reply_markup?.inline_keyboard)
  .pop();
ok(
  CALLS.some(
    c => c.method === 'setChatMenuButton' && c.p.chat_id === T && /\/panel$/.test(c.p.menu_button?.web_app?.url || ''),
  ) && CALLS.some(c => c.p.chat_id === T && c.p.reply_markup?.remove_keyboard),
  'xodim: menyu tugmasi «Doyse» → panel, eski klaviatura olib tashlandi',
  CALLS.filter(c => c.p.chat_id === T).map(c => c.method),
);
ok(
  tm &&
    /Doyse/.test(tm.p.reply_markup.inline_keyboard[0][0].text) &&
    /\/panel$/.test(tm.p.reply_markup.inline_keyboard[0][0].web_app.url),
  'admin: klaviatura yo‘q, xabarda «📲 Doyse» (09.10 sodda)',
  tm?.p.reply_markup,
);
r = await api({ a: 'tg.auth', init: initData({ id: T }) });
ok(r.ok && r.staff === 't' && !!r.stok, '16.11: admin Mini App — talabadek (o‘z profili)', r);

// ===== 6. v23: kodsiz/parolsiz kirish =====
r = await api({ a: 'tg.alogin', init: initData({ id: T, first_name: 'Admin' }) });
ok(r.tok, 'v23: admin Telegram orqali parolsiz', r);
r = await api({ a: 'tg.alogin', init: initData({ id: U, first_name: 'Aziz' }) });
ok(r.err === 'noteacher', 'v23: talaba shtabga kira olmaydi', r);
// 10.11: ulangan, lekin SAYT_ADMINS da yo'q r='t' — to'liq token olmaydi
const T2 = ID0 + 8;
r = await A({ a: 'tg.code' });
g0 = CALLS.length;
await say(T2, '/start t_' + r.code);
await until(() => to(T2, 'sendMessage', g0).length);
ok(
  /faqat admin/.test(to(T2, 'sendMessage', g0).pop()?.text || '') &&
    (await api({ a: 'tg.auth', init: initData({ id: T2 }) })).teacher !== 1,
  '10.11: ro‘yxatda yo‘q akkaunt kod bilan admin bo‘lmaydi',
);
// 10.11 gacha ulangan, SAYT_ADMINS da yo'q r='t' (prodda bo'lishi mumkin) — bot admin amallari ham yopiq
sql(
  `INSERT INTO tg_user (tg, r, lang, st, ts, seen, blocked) VALUES (${T2}, 't', 'uz', 'ok', 1, 1, 0) ON CONFLICT(tg) DO UPDATE SET r = 't', st = 'ok', blocked = 0`,
);
r = await api({ a: 'tg.alogin', init: initData({ id: T2, first_name: 'Yordamchi' }) });
ok(r.err === 'noadmin' && !r.tok, 'eski yordamchi: admin tokeni yo‘q', r);
g0 = CALLS.length;
await say(T2, '/zaxira');
await sleep(400);
ok(
  !CALLS.slice(g0).some(c => c.method === 'sendDocument') &&
    to(T2, 'sendMessage', g0).some(m => /faqat admin/.test(m.text || '')),
  'eski yordamchi: /zaxira yopiq',
);
g0 = CALLS.length;
await say(T2, '/hisobot');
await sleep(400);
ok(
  to(T2, 'sendMessage', g0).every(m => !/Kunlik hisobot/.test(m.text || '')),
  'eski yordamchi: to‘liq hisobot yopiq',
);
r = await A({ a: 'tg.unteach', tg: T });
ok(r.err === 'owner', 'SAYT_ADMINS akkaunti olib tashlanmaydi', r);
r = await A({ a: 'tg.unteach', tg: T2 });
ok(r.ok, 'yordamchi olib tashlandi', r);
r = await api({ a: 'tg.alogin', init: initData({ id: T2 }) });
ok(r.err === 'noteacher', 'olib tashlangan kira olmaydi', r);
const NT = ID0 + 7;
g0 = CALLS.length;
await hook({
  message: {
    message_id: 1,
    from: { id: NT, is_bot: false, first_name: 'Nodira', last_name: 'Abdullayeva', username: 'nodira_a' },
    chat: { id: NT, type: 'private' },
    date: 1,
    text: '/start ustoz',
  },
});
await until(() => to(T, 'sendMessage', g0).some(m => /Ustoz so/.test(m.text || '')));
const rq = to(T, 'sendMessage', g0).find(m => /Ustoz so/.test(m.text || ''));
ok(
  rq &&
    /Nodira Abdullayeva/.test(rq.text) &&
    /nodira_a/.test(rq.text) &&
    rq.reply_markup.inline_keyboard.flat().some(b => b.callback_data === 'tg_' + NT + '_104'),
  'v23: ustoz so‘rovi adminga (guruh tugmalari bilan)',
  rq?.text,
);
r = await A({ a: 'tch.reqs' });
ok(r.ok && r.list.some(x => x.tg === NT) && /start=ustoz/.test(r.link), 'v23: panelda ustoz so‘rovlari', r);
const cb = data =>
  hook({
    callback_query: {
      id: 'q' + Math.random(),
      from: { id: T, first_name: 'Admin' },
      data,
      message: { message_id: 5, chat: { id: T, type: 'private' } },
    },
  });
g0 = CALLS.length;
await cb('ta_' + NT);
await sleep(400);
ok(!(await A({ a: 'tch.list' })).list.some(x => x.tg === NT), 'v23: guruhsiz tasdiqlanmaydi');
await cb('tg_' + NT + '_104');
await cb('tg_' + NT + '_103');
await sleep(300);
g0 = CALLS.length;
await cb('ta_' + NT);
await until(() => to(NT, 'sendMessage', g0).length);
const tl = (await A({ a: 'tch.list' })).list.find(x => x.tg === NT);
ok(
  tl && tl.groups.sort().join() === '103,104' && tl.name === 'Nodira Abdullayeva',
  'v23: ustoz qo‘shildi (103, 104)',
  tl,
);
ok(
  to(NT, 'sendMessage', g0).some(
    m => /Doyse ustozisiz/.test(m.text || '') && /\/panel/.test(JSON.stringify(m.reply_markup || {})),
  ),
  'v23: ustozga xush kelibsiz + Doyse (panel)',
  to(NT, 'sendMessage', g0).map(m => m.text),
);
r = await api({ a: 'tg.alogin', init: initData({ id: NT, first_name: 'Nodira' }) });
ok(r.tok && r.groups?.sort().join() === '103,104', 'v23: yangi ustoz parolsiz kiradi', r);
r = await api({ a: 'tg.auth', init: initData({ id: NT, first_name: 'Nodira' }) });
ok(r.ok && r.staff && !!r.stok, '16.11: ustoz Mini App — talabadek', r);
r = await A({ a: 'tch.reqs' });
ok(!r.list.some(x => x.tg === NT), 'v23: so‘rov yopildi', r.list);
g0 = CALLS.length;
r = await A({ a: 'tch.msg', id: tl.id, text: 'Salom, **Nodira opa**! <test>\n\nIkkinchi qator' });
await until(() => to(NT, 'sendMessage', g0).length);
const tmg = to(NT, 'sendMessage', g0).pop();
ok(
  r.ok &&
    /<b>Nodira opa<\/b>/.test(tmg?.text || '') &&
    /&lt;test&gt;\n\nIkkinchi qator/.test(tmg.text) &&
    /\/panel$/.test(tmg.reply_markup.inline_keyboard[0][0].web_app.url),
  'v23: ustozga xabar (qalin, xavfsiz HTML, Panel tugmasi)',
  tmg,
);
r = await W({ a: 'tch.msg', id: tl.id, text: 'x' });
ok(r.err === 'role', 'v23: ustoz boshqa ustozga yoza olmaydi', r);

srv.close();
console.log(`v22: ${pass} o'tdi, ${fails.length} xato`);
for (const f of fails) console.log('  ✗ ' + f);
process.exit(fails.length ? 1 : 0);
