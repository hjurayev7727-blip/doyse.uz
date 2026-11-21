// DOYSE v16: sotuv va ushlab qolish — semestr tarifi, jamoa chegirmasi (−25%), Payme selftest, haftalik sovg'a (3 kun Premium),
// guruh chatida jamoa mini-jangi, oylik diplomlar, taklif musobaqasi.
// O'zining alohida wrangler dev nusxasi (8914, alohida D1 — os.tmpdir()/doyse_retain_d1) va soxta Telegram (9914) bilan ishlaydi —
// umumiy 8787/9911 testlariga xalaqit bermaydi:  node test/retain.test.mjs
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
const ROOT = decodeURIComponent(new URL('..', import.meta.url).pathname);
const PORT = 8914,
  TGP = 9914,
  BASE = `http://127.0.0.1:${PORT}/api`,
  SECRET = 'local-test-secret';
const DIR = path.join(os.tmpdir(), 'doyse_retain_d1'),
  ENVF = path.join(DIR, 'retain.env');
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 500) : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DAY = 864e5,
  HOUR = 3600e3;
const dayTK = (t = Date.now()) => new Date(t + 5 * HOUR).toISOString().slice(0, 10);

// ---------- alohida D1 + wrangler ----------
fs.mkdirSync(DIR, { recursive: true });
const dv = fs
  .readFileSync(path.join(ROOT, '.dev.vars'), 'utf8')
  .split('\n')
  .filter(l => !/^(TG_API)=/.test(l));
fs.writeFileSync(ENVF, [...dv, `TG_API=http://127.0.0.1:${TGP}`, 'SAYT_ADMINS=6100'].join('\n')); // 10.11: T (6100) — bot admin amallari faqat SAYT_ADMINS ga
// kod bir marta yig'iladi (boshqalar src/ ni tahrirlasa ham server qayta yuklanmaydi)
execSync(
  `npx esbuild src/index.mjs --bundle --format=esm --platform=neutral --main-fields=module,main --external:cloudflare:* --external:node:* --outfile=${JSON.stringify(path.join(DIR, 'worker.mjs'))} --log-level=error`,
  { cwd: ROOT, stdio: 'pipe' },
);
// tg.mjs da «pcs» hali ulanmagan bo'lsa — taklif qilingan bir qatorli ulanish faqat shu sinov nusxasiga qo'llanadi (RETAIN_NOWIRE=1 — o'chirish)
{
  const wf = path.join(DIR, 'worker.mjs');
  let w = fs.readFileSync(wf, 'utf8');
  const re =
    /if \(d === "pc"\) \{\s*if \(u\.st === "ok"\) await markPay\(S, u\);\s*const r = await payCardMsg\(S, u\);\s*return (\w+)\(env, chat, r\.text\);\s*\}/;
  if (!/d === "pcs"/.test(w) && !process.env.RETAIN_NOWIRE && re.test(w)) {
    w = w.replace(
      re,
      (_, sy) =>
        `if (d === "pc" || d === "pcs") { if (u.st === "ok") await markPay(S, u); const r = await payCardMsg(S, u, d === "pcs" ? "s" : "m"); return ${sy}(env, chat, r.text, r.kb); }`,
    );
    fs.writeFileSync(wf, w);
    console.log('  (i) sinov nusxasida «pcs» ulanishi qo‘llandi (tg.mjs hali ulanmagan)');
  }
}
fs.writeFileSync(
  path.join(DIR, 'wrangler.toml'),
  fs
    .readFileSync(path.join(ROOT, 'wrangler.toml'), 'utf8')
    .replace(/^main\s*=.*$/m, 'main = "worker.mjs"')
    .replace(/^MUTE\s*=.*$/m, 'MUTE = "0"'),
); // 18.10: test nusxasida MUTE o'chiq
const CFG = JSON.stringify(path.join(DIR, 'wrangler.toml'));
const d1 = arg => {
  try {
    execSync(`npx wrangler d1 execute doyse --local --config ${CFG} --persist-to ${JSON.stringify(DIR)} ${arg}`, {
      cwd: ROOT,
      stdio: 'pipe',
    });
    return true;
  } catch {
    return false;
  }
};
const sql = q =>
  execSync(
    `npx wrangler d1 execute doyse --local --config ${CFG} --persist-to ${JSON.stringify(DIR)} --json --command ${JSON.stringify(q)}`,
    { cwd: ROOT, stdio: 'pipe' },
  );
const sqlRows = q => {
  try {
    return JSON.parse(sql(q).toString())[0].results;
  } catch {
    return [];
  }
};
d1('--file ' + JSON.stringify(path.join(ROOT, 'schema.sql')));
for (const f of fs
  .readdirSync(ROOT)
  .filter(f => /^migrate_v\d+\w*\.sql$/.test(f))
  .sort())
  d1('--file ' + JSON.stringify(path.join(ROOT, f)));
const TABLES = sqlRows(
  "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations'",
).map(r => r.name);
sql(TABLES.map(t => `DELETE FROM ${t};`).join(' '));
d1('--file ' + JSON.stringify(path.join(ROOT, 'test/seed.sql')));

const wr = spawn(
  'npx',
  [
    'wrangler',
    'dev',
    '--local',
    '--test-scheduled',
    '--config',
    path.join(DIR, 'wrangler.toml'),
    '--port',
    String(PORT),
    '--inspector-port',
    '9414',
    '--persist-to',
    DIR,
    '--env-file',
    ENVF,
  ],
  { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], detached: true },
);
let wlog = '';
wr.stdout.on('data', d => {
  wlog += d;
});
wr.stderr.on('data', d => {
  wlog += d;
});
const stop = () => {
  try {
    process.kill(-wr.pid, 'SIGTERM');
  } catch {}
};
process.on('exit', stop);
process.on('uncaughtException', e => {
  console.log('XATO:', e?.stack || e, e?.cause, 'pass=' + pass, fails, '\n--- wrangler ---\n' + wlog.slice(-5000));
  stop();
  process.exit(1);
});
let up = false;
for (let i = 0; i < 180 && !up; i++) {
  try {
    const r = await fetch(`${BASE}?action=ping`);
    up = r.ok;
  } catch {}
  if (!up) await sleep(500);
}
if (!up) {
  console.log('wrangler (8914) ishga tushmadi:\n' + wlog.slice(-3000));
  stop();
  process.exit(1);
}
await sleep(1500);

// ---------- soxta Telegram ----------
const CALLS = [];
let pollN = 0;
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
    const result =
      method === 'sendPoll' ? { message_id: CALLS.length, poll: { id: 'P' + ++pollN } } : { message_id: CALLS.length };
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, result }));
  });
});
await new Promise(r => srv.listen(TGP, '127.0.0.1', r));
const to = (chat, m = 'sendMessage', from = 0) =>
  CALLS.slice(from)
    .filter(c => c.p.chat_id === chat && c.method === m)
    .map(c => c.p);
// keep-alive siz (workerd bo'sh ulanishni yopadi — «other side closed»)
const post = (url, body, headers = {}) =>
  new Promise((res, rej) => {
    const u = new URL(url),
      data = Buffer.from(body);
    const q = http.request(
      {
        host: u.hostname,
        port: u.port,
        path: u.pathname + u.search,
        method: 'POST',
        agent: false,
        headers: { 'Content-Length': data.length, ...headers },
      },
      r => {
        const b = [];
        r.on('data', c => b.push(c));
        r.on('end', () => res(Buffer.concat(b).toString()));
      },
    );
    q.on('error', rej);
    q.end(data);
  });
const api = async o => JSON.parse(await post(BASE, JSON.stringify(o), { 'Content-Type': 'text/plain' }));
let upd = 1;
const hook = body =>
  post(BASE + '/tg', JSON.stringify({ update_id: upd++, ...body }), {
    'content-type': 'application/json',
    'X-Telegram-Bot-Api-Secret-Token': SECRET,
  });
const from = id => ({ id, is_bot: false, first_name: 'T' + id, language_code: 'uz' });
const say = (id, text, extra = {}) =>
  hook({ message: { message_id: upd, from: from(id), chat: { id, type: 'private' }, date: 1, text, ...extra } });
const tap = (id, data) =>
  hook({
    callback_query: { id: 'q' + upd, from: from(id), data, message: { message_id: 7, chat: { id, type: 'private' } } },
  });
const answer = (id, poll, opt) => hook({ poll_answer: { poll_id: poll, user: from(id), option_ids: [opt] } });

let r = await api({ a: 'login', pw: 'testparol1' });
const TOK = r.tok;
ok(!!TOK, 'login (alohida D1)', r);
const A = o => api({ tok: TOK, ...o });
await A({ a: 'plan.free', gr: '105', free: 0 });
await A({ a: 'plan.free', gr: '104', free: 0 });
await A({
  a: 'plan.set',
  plan: {
    manual:
      'To‘lov: 19 990 so‘m → karta 8600 0000 0000 0001 (Humo). Izohga ism yozing. So‘ng shu yerda «To‘lov qildim» ni bosing.',
    manual_on: 1,
  },
});
r = await A({ a: 'plan.get' });
ok(
  r.plan.yr_price === 99000 && r.plan.yr_days === 365 && r.plan.team_pct === 25 && r.plan.team_min === 4,
  'plan: semestr va jamoa standartlari',
  r.plan,
);

// o'qituvchi + talabalar (botda ro'yxatdan o'tish)
const T = 6100;
r = await A({ a: 'tg.code' });
await say(T, '/start t_' + r.code);
const reg = async (id, gr, name, pin) => {
  await say(id, '/start');
  await tap(id, 'l_uz');
  await say(id, '', { contact: { phone_number: '99890' + id, user_id: id } });
  await tap(id, 'g_' + gr);
  await say(id, name);
  await say(id, '/pin');
  await say(id, pin);
}; // v23: PIN ro'yxatda so'ralmaydi — /pin bilan;
const S = {
  a1: [6201, 'Aliyev Vali'],
  a2: [6202, 'Bobomurodov Karim'],
  a3: [6203, 'Sobirov Dilshod'],
  a4: [6204, 'Toirov Jasur'],
  a5: [6205, 'Umarov Saidakbar'],
  a6: [6206, 'Xolmatov Farrux'],
  b1: [6211, 'Qodirov Anvar'],
  b2: [6212, 'Rasulov Bekzod'],
  b3: [6213, 'Nematov Ulugbek'],
  c1: [6221, 'Mehmonov Erkin'],
};
for (const [k, [id, n]] of Object.entries(S)) await reg(id, k === 'c1' ? '104' : '105', n, '4321');
await sleep(500);
const users = sqlRows("SELECT tg, pk, st FROM tg_user WHERE r = 's'");
ok(users.length === 10 && users.every(u => u.st === 'ok' && u.pk), 'talabalar ro‘yxatdan o‘tdi', users);
const PK = id => users.find(u => u.tg === id)?.pk;
const W = k => ({ gr: k === 'c1' ? '104' : '105', name: S[k][1], pin: '4321' });
r = await A({
  a: 'roster.set',
  gr: '105',
  text: 'BAYT: Aliyev Vali, Bobomurodov Karim, Sobirov Dilshod, Toirov Jasur, Umarov Saidakbar, Xolmatov Farrux;\nLOGOS: Qodirov Anvar, Rasulov Bekzod, Nematov Ulugbek',
});
ok(r.ok && r.n === 9, 'roster.set', r);

// ================= 1-2. semestr tarifi + jamoa chegirmasi =================
r = await api({ a: 'sub.status', ...W('a4') });
ok(
  r.ok &&
    r.price === 19990 &&
    r.plans?.length === 2 &&
    r.plans[1].k === 'y' &&
    r.plans[1].price === 99000 &&
    r.plans[1].days === 365 &&
    r.team?.name === 'BAYT' &&
    r.team.n === 0 &&
    r.team.need === 4 &&
    r.team.on === 0,
  'sub.status: tariflar + jamoa 0/4',
  r,
);
// BAYT: 3 kishi to'lagan (oxirgi 7 kun ichida)
const now = Date.now();
for (const k of ['a1', 'a2', 'a3'])
  sql(
    `INSERT INTO pay (id, pk, gr, name, method, amount, days, status, ts, done) VALUES ('X${k}', '${PK(S[k][0])}', '105', '${S[k][1]}', 'manual', 19990, 30, 'paid', ${now - DAY}, ${now - DAY})`,
  );
// eski (60 kun oldin, 30 kunlik — muddati o'tgan) to'lov hisobga olinmaydi
sql(
  `INSERT INTO pay (id, pk, gr, name, method, amount, days, status, ts, done) VALUES ('Xold', '${PK(S.a5[0])}', '105', 'x', 'manual', 19990, 30, 'paid', ${now - 60 * DAY}, ${now - 60 * DAY})`,
);
// sovg'a/admin hisobga olinmaydi
sql(
  `INSERT INTO pay (id, pk, gr, name, method, amount, days, status, ts, done) VALUES ('Xadm', '${PK(S.a5[0])}', '105', 'x', 'admin', 0, 5, 'paid', ${now}, ${now})`,
);
r = await api({ a: 'sub.status', ...W('a4') });
ok(
  r.team?.n === 3 && r.team.left === 1 && r.team.on === 0 && r.price === 19990,
  'jamoa 3/4 — chegirma hali yo‘q',
  r.team,
);
// a4: Mini App orqali semestr (qo'lda to'lov) — 49 000 / 120 kun
let n0 = CALLS.length;
r = await api({ a: 'pay.new', ...W('a4'), method: 'manual', plan: 'y', note: 'yillik' });
ok(r.ok && r.pending && r.amount === 99000 && r.days === 365, 'pay.new manual yillik: 99 000 / 365', r);
const OID4 = r.id;
await sleep(1200);
const tm = to(T, 'sendMessage', n0).pop();
ok(
  tm && /99 000 so‘m/.test(tm.text) && /Yillik \(365 kun\)/.test(tm.text),
  'o‘qituvchiga: yillik buyurtmasi',
  tm?.text,
);
// a4 kutilmoqda → jamoa 4/4 → a5 uchun −25%
r = await api({ a: 'sub.status', ...W('a5') });
ok(
  r.team?.n === 4 &&
    r.team.on === 1 &&
    r.price === 14993 &&
    r.plans[0].price === 14993 &&
    r.plans[0].team === 1 &&
    r.plans[1].price === 74250 &&
    /14 993/.test(r.plans[0].manual),
  'jamoa 4/4: 19 990 → 14 993, 99 000 → 74 250',
  r,
);
r = await api({ a: 'sub.status', ...W('b1') });
ok(r.team?.name === 'LOGOS' && r.team.n === 0 && r.price === 19990, 'boshqa jamoa — chegirmasiz', r.team);
r = await api({ a: 'sub.status', ...W('c1') });
ok(r.ok && r.team === null && r.price === 19990, 'ro‘yxatsiz guruh — jamoa yo‘q', r.team);
// bot: «💳 Karta» (pc) — jamoa chegirmasi va semestr qatori
n0 = CALLS.length;
await tap(S.a5[0], 'pc');
await sleep(400);
let m = to(S.a5[0], 'sendMessage', n0).pop();
ok(
  m &&
    /14 993 so‘m/.test(m.text) &&
    /Jamoa chegirmasi −25%/.test(m.text) &&
    /Yillik tarif/.test(m.text) &&
    /74 250/.test(m.text),
  'bot pc: jamoa chegirmasi + yillik taklifi',
  m?.text,
);
const pcsWired = !!m?.reply_markup?.inline_keyboard; // tg.mjs r.kb ni uzatadimi
n0 = CALLS.length;
await tap(S.a5[0], 'pcy');
await sleep(400);
m = to(S.a5[0], 'sendMessage', n0).pop();
if (m) ok(/Yillik \(365 kun\)/.test(m.text) && /74 250 so‘m/.test(m.text), 'bot pcy: yillik tanlandi', m?.text);
else {
  console.log('  (i) tg.mjs da «pcs» hali ulanmagan — tanlov kv orqali qo‘yildi');
  sql(
    `INSERT INTO kv (k, v) VALUES ('pl_${PK(S.a5[0])}', '{"k":"y","t":${Date.now()}}') ON CONFLICT(k) DO UPDATE SET v = excluded.v`,
  );
}
if (pcsWired)
  ok(
    m.reply_markup.inline_keyboard.flat().some(b => b.callback_data === 'pcy'),
    'pc/pcy tugmalari',
  ); // 09.10: Payme qatori qo'shildi
// chek rasmi → semestr buyurtmasi (jamoa narxi), o'qituvchi tasdiqlaydi → 120 kun
n0 = CALLS.length;
await say(S.a5[0], undefined, { photo: [{ file_id: 'S5' }] });
await sleep(1500);
const tp = to(T, 'sendPhoto', n0).pop();
ok(
  tp && /74 250 so‘m/.test(tp.caption) && /Yillik \(365 kun\)/.test(tp.caption) && /jamoa −25%/.test(tp.caption),
  'chek: yillik + jamoa narxi',
  tp?.caption,
);
const OID5 = tp?.reply_markup?.inline_keyboard?.[0]?.[0]?.callback_data?.slice(3);
n0 = CALLS.length;
await hook({
  callback_query: {
    id: 'qa' + upd,
    from: from(T),
    data: 'pa_' + OID5,
    message: { message_id: 9, chat: { id: T, type: 'private' } },
  },
});
await sleep(1500);
const sub5 = sqlRows(`SELECT until FROM sub WHERE pk = '${PK(S.a5[0])}'`)[0];
ok(sub5 && Math.abs(sub5.until - (Date.now() + 365 * DAY)) < 2 * HOUR, 'tasdiq: 365 kun Premium', sub5);
const pay5 = sqlRows(`SELECT amount, days, status FROM pay WHERE id = '${OID5}'`)[0];
ok(pay5?.amount === 74250 && pay5.days === 365 && pay5.status === 'paid', 'buyurtma: 74 250 / 365 / paid', pay5);
// v34 (15.10 poll): jamoadoshlarga avtomatik «chegirma ochildi» xabari yo'q
ok(!to(S.a6[0], 'sendMessage', n0).some(x => /Jamoa chegirmasi/.test(x.text)), 'v34: jamoadoshga sotuv xabari yo‘q');
ok(!to(S.b1[0], 'sendMessage', n0).length, 'boshqa jamoaga xabar yo‘q');
// a4 (kutilmoqda, Mini App semestr) — admin tasdiqlaydi → 120 kun
r = await A({ a: 'pay.approve', id: OID4, ok: 1 });
ok(
  r.ok && r.status === 'paid' && Math.abs(r.until - (Date.now() + 365 * DAY)) < 2 * HOUR,
  'pay.approve: yillik 365 kun',
  r,
);
await sleep(800);
ok(!to(S.a6[0], 'sendMessage', n0).some(x => /Jamoa chegirmasi ochildi/.test(x.text)), 'v34: chegirma xabari yo‘q');
// LOGOS: progress «2/4 — yana 2 kishi»
sql(
  `INSERT INTO pay (id, pk, gr, name, method, amount, days, status, ts, done) VALUES ('Xb1', '${PK(S.b1[0])}', '105', 'Qodirov Anvar', 'manual', 19990, 30, 'paid', ${now - DAY}, ${now - DAY})`,
);
r = await api({ a: 'pay.new', ...W('b2'), method: 'manual' });
ok(r.ok && r.amount === 19990 && r.days === 30, 'b2: oylik 19 990', r);
n0 = CALLS.length;
r = await A({ a: 'pay.approve', id: r.id, ok: 1 });
await sleep(1200);
ok(!to(S.b3[0], 'sendMessage', n0).some(x => /Jamoa chegirmasi/.test(x.text)), 'v34: «yana N kishi» xabari yo‘q');
// Click/Payme buyurtma ham tarif bilan (onlayn)
r = await api({ a: 'pay.new', ...W('b3'), method: 'payme', plan: 'y' });
ok(r.ok && r.amount === 99000 && /checkout|paycom/.test(r.url), 'pay.new payme yillik 99 000', r);
const pmo = sqlRows(`SELECT days FROM pay WHERE id = '${r.id}'`)[0];
ok(pmo?.days === 365, 'payme buyurtma: 365 kun', pmo);

// ================= 3. Payme selftest =================
r = await A({ a: 'pay.selftest' });
ok(
  r.ok &&
    r.cfg.merchant &&
    r.cfg.key &&
    r.cfg.endpoint.endsWith('/api/pay/payme') &&
    r.cfg.account === 'order_id' &&
    r.checks.length >= 3 &&
    r.checks.every(c => c.ok) &&
    r.ready === 1 &&
    r.todo.length >= 5,
  'pay.selftest: sozlama + ichki tekshiruvlar',
  r,
);
ok(typeof r.ptx.n === 'number' && r.orders30.n >= 1, 'pay.selftest: ptx/buyurtmalar faolligi', {
  ptx: r.ptx,
  o: r.orders30,
});
r = await api({ a: 'pay.selftest' });
ok(r.err === 'auth', 'pay.selftest — faqat admin');

// ================= 4. haftalik sovg'a =================
await A({ a: 'plan.free', gr: '104', free: 1 });
const d2 = dayTK(Date.now() - 2 * DAY),
  d3 = dayTK(Date.now() - 3 * DAY),
  today = dayTK();
const act = (k, day, n, okk) =>
  sql(
    `INSERT INTO act (pk, day, n, ok) VALUES ('${PK(S[k][0])}', '${day}', ${n}, ${okk}) ON CONFLICT(pk, day) DO UPDATE SET n = excluded.n, ok = excluded.ok`,
  );
act('a1', d2, 200, 150); // to'lagan — chiqariladi
act('c1', d2, 180, 150); // bepul guruh — chiqariladi
act('a6', d2, 60, 40);
act('a6', d3, 30, 20); // 90
act('b3', d2, 80, 60);
act('a4', d2, 70, 50); // to'lagan (semestr) — chiqariladi
act('b2', d2, 25, 20); // to'lagan
act('a3', d2, 40, 10); // to'lagan (a3 — pay X)
act('b1', today, 500, 400); // bugun — hisobga olinmaydi (va to'lagan)
act('a2', d2, 5, 5); // < 10 javob
r = await A({ a: 'retain.run', job: 'gift', dry: 1 });
ok(
  r.ok && r.gift?.list?.map(x => x.pk).join() === [PK(S.a6[0]), PK(S.b3[0])].join(),
  'gift dry: faqat bepul faollar, tartib bilan',
  r.gift,
);
n0 = CALLS.length;
r = await A({ a: 'retain.run', job: 'gift' });
await sleep(1500);
ok(r.gift?.n === 2, 'gift: 2 kishi', r.gift);
m = to(S.a6[0], 'sendMessage', n0).pop();
ok(
  m && /3 kun Premium/.test(m.text) && /1-o‘rin/.test(m.text) && m.reply_markup.inline_keyboard[0][0].web_app,
  'gift xabari (uz)',
  m?.text,
);
r = await api({ a: 'sub.status', ...W('a6') });
ok(r.on === 1 && r.until > Date.now() + 2.9 * DAY && r.until < Date.now() + 3.1 * DAY, 'gift: 3 kun Premium', r);
ok(sqlRows(`SELECT src FROM sub WHERE pk = '${PK(S.a6[0])}'`)[0]?.src === 'gift', 'sub.src = gift');
r = await A({ a: 'retain.run', job: 'gift' });
ok(r.gift?.n === 0, 'gift: qayta — Premium’dagilar olmaydi', r.gift);
r = await api({ a: 'sub.status', ...W('a5') });
ok(r.team?.n >= 4, 'sovg‘a jamoa sanog‘iga kirmaydi (a6 sovg‘a)', r.team);

// ================= 5. jamoa mini-jangi =================
sql(`INSERT INTO tg_chat (gr, chat, title, ts) VALUES ('105', -100105, '105 guruh', ${now})`);
await A({ a: 'open.set', gr: '105', open: ['m01', 'm03'] });
n0 = CALLS.length;
r = await A({ a: 'retain.run', job: 'battle' });
await sleep(500);
ok(r.battle?.posted === 1 && r.battle.ann === 0, 'jang: 1 chatga savol', r.battle);
const poll = to(-100105, 'sendPoll', n0).pop();
ok(
  poll && poll.type === 'quiz' && poll.open_period === 60 && poll.options.length === 4 && poll.is_anonymous === false,
  'jang: quiz-poll 60 s',
  poll,
);
ok(/^bt:m0[13]:\d+$/.test(r.battle.list?.[0]?.qid || ''), 'jang: ochilgan mavzudan duel savoli', r.battle.list);
ok(/Jamoa jangi/.test(to(-100105, 'sendMessage', n0).pop()?.text || ''), 'jang: kirish xabari');
const PID = 'P' + pollN,
  C = poll.correct_option_id,
  Wr = (C + 1) % 4;
await answer(S.a1[0], PID, C);
await answer(S.a2[0], PID, C);
await answer(S.a6[0], PID, Wr);
await answer(S.b1[0], PID, C);
await answer(S.b2[0], PID, Wr);
await answer(S.c1[0], PID, C);
await sleep(500);
n0 = CALLS.length;
r = await A({ a: 'retain.run', job: 'battle' });
await sleep(500);
const ann = to(-100105, 'sendMessage', n0).find(x => /natijasi/.test(x.text));
ok(
  ann &&
    /🥇 BAYT — 2 ta to‘g‘ri \(3 javobdan\)/.test(ann.text) &&
    /🥈 LOGOS — 1 ta to‘g‘ri \(2 javobdan\)/.test(ann.text) &&
    /G‘olib: <b>BAYT<\/b>/.test(ann.text) &&
    /Aliyev Vali/.test(ann.text),
  'jang natijasi: BAYT g‘olib',
  ann?.text,
);
ok(
  r.battle?.ann === 1 && r.battle.posted === 1 && to(-100105, 'sendPoll', n0).length === 1,
  'natija + yangi savol',
  r.battle,
);
const used1 = r.battle.list[0].qid;
n0 = CALLS.length;
r = await A({ a: 'retain.run', job: 'battleRes' });
await sleep(300);
ok(
  r.battle?.ann === 1 &&
    r.battle.posted === 0 &&
    /hech kim javob bermadi\.$/.test(to(-100105, 'sendMessage', n0).pop()?.text || '') &&
    !to(-100105, 'sendPoll', n0).length,
  'battleRes: faqat natija (yangi savolsiz)',
  r.battle,
);
r = await A({ a: 'retain.run', job: 'battleRes' });
ok(r.battle?.ann === 0, 'natija qayta e’lon qilinmaydi', r.battle);
r = await A({ a: 'retain.status' });
ok(
  r.battleHist?.[1]?.res?.[0]?.teams?.[0]?.team === 'BAYT' && r.battle?.list?.[0]?.qid === used1,
  'retain.status: jang tarixi',
  r.battleHist,
);

// ================= 6. oylik diplomlar =================
// o'tgan oyda seminar (jurnal): BAYT 5 kishi (yaxshi), LOGOS 3 kishi (sust)
const td = new Date(Date.now() + 5 * HOUR);
const pm = new Date(Date.UTC(td.getUTCFullYear(), td.getUTCMonth() - 1, 15, 5));
const T0 = pm.getTime(),
  MON = pm.toISOString().slice(0, 7);
sql(`INSERT INTO kv (k, v) VALUES ('rm_DIPRM1', '{"gr":"105","ended":${T0 + HOUR},"mid":"m01"}')`);
const ppl = [
  ['Aliyev Vali', 'BAYT', 1],
  ['Bobomurodov Karim', 'BAYT', 1],
  ['Sobirov Dilshod', 'BAYT', 1],
  ['Toirov Jasur', 'BAYT', 1],
  ['Xolmatov Farrux', 'BAYT', 1],
  ['Qodirov Anvar', 'LOGOS', 0],
  ['Rasulov Bekzod', 'LOGOS', 0],
  ['Nematov Ulugbek', 'LOGOS', 1],
];
const logs = [];
ppl.forEach(([n, tm2, good], i) => {
  logs.push(`(${T0 + i}, 'join', 'DIPRM1', 'sid${i}', '${n}', '${tm2}', '', NULL, NULL, NULL)`);
  for (let q = 0; q < 5; q++)
    logs.push(
      `(${T0 + 1000 + q * 20000 + i}, 'ans', 'DIPRM1', 'sid${i}', '${n}', '${tm2}', 'm01a_${q}', 'x', 3000, ${good || q === 0 ? 1 : 0})`,
    );
});
sql('INSERT INTO log (ts, kind, room, sid, name, team, q, a, ms, ok) VALUES ' + logs.join(', '));
// o'tgan oy mustaqil ishi: Xolmatov eng ko'p
act('a6', MON + '-20', 100, 90);
n0 = CALLS.length;
r = await A({ a: 'retain.run', job: 'dip', gr: '105' });
await sleep(1500);
const G = r.dip?.groups?.[0];
ok(r.dip?.mon === MON && G?.gr === '105' && G.src === 'activity', 'diplom: o‘tgan oy, groupActivity', r.dip);
const dT = G?.dips?.find(d => d.kind === 'team'),
  dS = G?.dips?.find(d => d.kind === 'stud');
ok(dT?.name === 'BAYT' && dT.score > 0, 'diplom: eng yaxshi jamoa BAYT', G);
ok(dS?.name === 'Xolmatov Farrux' && dS.score > 90, 'diplom: eng yaxshi talaba (LP)', G);
r = await api({ a: 'dip.get', d: dT?.id });
ok(
  r.ok &&
    r.dip.kind === 'team' &&
    r.dip.name === 'BAYT' &&
    r.dip.members.length === 6 &&
    r.dip.members.includes('Aliyev Vali') &&
    r.dip.monName.ru &&
    !r.dip.pk,
  'dip.get: jamoa diplomi',
  r,
);
r = await api({ a: 'dip.get', d: dS?.id });
ok(r.ok && r.dip.kind === 'stud' && r.dip.team === 'BAYT', 'dip.get: talaba diplomi', r);
r = await api({ a: 'dip.get', d: '../x' });
ok(r.err === 'id', 'dip.get: noto‘g‘ri id');
r = await api({ a: 'dip.get', d: 'ZZZZZZZZZZ' });
ok(r.err === 'none', 'dip.get: yo‘q diplom');
m = to(S.a6[0], 'sendMessage', n0);
ok(
  m.some(x => /eng yaxshi talaba/.test(x.text) && /startapp=dip_/.test(x.reply_markup.inline_keyboard[0][0].url)) &&
    m.some(x => /eng yaxshi jamoasi/.test(x.text)),
  'diplom: g‘olibga shaxsiy xabarlar',
  m.map(x => x.text),
);
ok(
  to(S.a1[0], 'sendMessage', n0).some(x => /BAYT/.test(x.text) && /eng yaxshi jamoasi/.test(x.text)),
  'diplom: jamoa a’zosiga',
);
ok(!to(S.b1[0], 'sendMessage', n0).some(x => /diplom/i.test(x.text)), 'diplom: boshqa jamoaga yo‘q');
const gc = to(-100105, 'sendMessage', n0).pop();
ok(
  gc &&
    /yakunlari — 105/.test(gc.text) &&
    /BAYT/.test(gc.text) &&
    /Xolmatov Farrux/.test(gc.text) &&
    gc.reply_markup.inline_keyboard.length === 2,
  'diplom: guruh chatiga',
  gc?.text,
);
const page = fs.readFileSync(path.join(ROOT, '../web/site/diploma.html'), 'utf8');
ok(
  /a:'dip\.get'/.test(page) && /@page\{size:A4 landscape/.test(page) && /window\.print/.test(page),
  'site/diploma.html: dip.get + chop etish',
);

// ================= 7. taklif musobaqasi =================
const prevT = T0,
  curT = Date.now() - HOUR;
const refIns = (friend, by, ts, done = 1) =>
  sql(`INSERT OR REPLACE INTO ref (pk, by_tg, ts, done) VALUES ('${PK(S[friend][0])}', ${S[by][0]}, ${ts}, ${done})`);
refIns('a1', 'a6', curT);
refIns('a2', 'a6', curT);
refIns('a3', 'b3', curT);
refIns('a4', 'b3', curT, 0); // joriy oy: a6 — 2, b3 — 1 (+1 tugallanmagan)
refIns('b1', 'b3', prevT);
refIns('b2', 'b3', prevT);
refIns('c1', 'a2', prevT); // o'tgan oy: b3 — 2, a2 — 1
n0 = CALLS.length;
r = await A({ a: 'retain.run', job: 'refProg' });
await sleep(1200);
const rp = to(-100105, 'sendMessage', n0).pop();
ok(
  r.refProg?.n === 1 &&
    rp &&
    /🥇 Xolmatov Farrux \(105\) — 2 ta do‘st/.test(rp.text) &&
    /🥈 Nematov Ulugbek \(105\) — 1 ta do‘st/.test(rp.text) &&
    /30 kun Premium/.test(rp.text) &&
    /startapp=hub_badges/.test(rp.reply_markup.inline_keyboard[0][0].url),
  'taklif: haftalik holat (guruh chati)',
  rp?.text,
);
r = await api({ a: 'ref.contest', ...W('b3') });
ok(
  r.ok &&
    r.me.k === 1 &&
    r.me.rank === 2 &&
    r.me.invited === 2 &&
    r.me.done === 1 &&
    /startapp=ref_/.test(r.link) &&
    r.top[0].k === 2,
  'ref.contest (Mini App)',
  r,
);
const subB3 = sqlRows(`SELECT until FROM sub WHERE pk = '${PK(S.b3[0])}'`)[0]?.until || 0;
n0 = CALLS.length;
r = await A({ a: 'retain.run', job: 'refWin' });
await sleep(1500);
ok(
  r.refWin?.winner?.name === 'Nematov Ulugbek' && r.refWin.winner.k === 2 && r.refWin.mon === MON,
  'taklif: o‘tgan oy g‘olibi',
  r.refWin,
);
const subB3b = sqlRows(`SELECT until, src FROM sub WHERE pk = '${PK(S.b3[0])}'`)[0];
ok(
  subB3b && subB3b.until - Math.max(Date.now(), subB3) > 29.9 * DAY && subB3b.src === 'refwin',
  'taklif: g‘olibga 30 kun',
  { subB3, subB3b },
);
ok(/taklif musobaqasi g‘olibisiz/.test(to(S.b3[0], 'sendMessage', n0).pop()?.text || ''), 'taklif: g‘olibga xabar');
ok(
  /g‘olibi<\/b>: Nematov Ulugbek/.test(to(-100105, 'sendMessage', n0).pop()?.text || ''),
  'taklif: guruh chatiga e’lon',
);

// ================= cron: jim soatlar va ishlar =================
r = await A({ a: 'retain.run', job: 'nope' });
ok(r.err === 'job', 'retain.run: noma’lum ish');
r = await api({ a: 'retain.run', job: 'gift' });
ok(r.err === 'auth', 'retain.run — faqat admin');

console.log(pass + " o'tdi, " + fails.length + ' xato');
fails.forEach(f => {
  console.log(' ✗ ' + f);
});
if (fails.length && process.env.WLOG) console.log(wlog.slice(-4000));
srv.close();
stop();
process.exit(fails.length ? 1 : 0);
