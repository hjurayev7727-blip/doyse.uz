// DOYSE v16: o'qituvchi asboblari — kunlik hisobot, davomat jurnali, talaba kartasi, botdan seminar boshqarish.
// Ishga tushirish: node test/teacher.test.mjs
// O'z muhiti: alohida wrangler dev (8794, inspector 9234) + alohida D1 nusxasi (.wrangler/teacher_test) + soxta Telegram (9913).
// Boshqa testlar/agentlar ishlatadigan 8787 va umumiy .wrangler/state ga tegmaydi.
import http from 'node:http';
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
const ROOT = decodeURIComponent(new URL('..', import.meta.url).pathname),
  DIR = ROOT + '.wrangler/teacher_test';
const PORT = 8794,
  BASE = 'http://127.0.0.1:' + PORT + '/api',
  SECRET = 'local-test-secret';
const ENVP = { ...process.env, PATH: process.env.HOME + '/.local/node/bin:' + process.env.PATH };
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 600) : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const sh = cmd => execSync(cmd, { cwd: ROOT, env: ENVP, stdio: 'pipe' });
const sql = q => {
  const f = DIR + '/_t.sql';
  fs.writeFileSync(f, q);
  return sh(
    'npx wrangler d1 execute doyse --local --persist-to ' + JSON.stringify(DIR) + ' --file ' + JSON.stringify(f),
  );
};

// --- muhit: toza D1 ---
fs.rmSync(DIR, { recursive: true, force: true });
sh('npx wrangler d1 execute doyse --local --persist-to ' + JSON.stringify(DIR) + ' --file schema.sql');
sh('npx wrangler d1 execute doyse --local --persist-to ' + JSON.stringify(DIR) + ' --file test/seed.sql');
// soatlik cron ichidagi bir martalik prod ko'chirishlari (APP_URL = doyse.uz bo'lsa ro'yxatlarni almashtiradi) — bu nusxada o'tkazib yuboriladi
fs.writeFileSync(
  DIR + '/_t.sql',
  "INSERT OR IGNORE INTO kv (k, v) VALUES ('roster_v2', '1'), ('roster105_v1', '1'), ('fix_v3', '1');",
);
sh(
  'npx wrangler d1 execute doyse --local --persist-to ' +
    JSON.stringify(DIR) +
    ' --file ' +
    JSON.stringify(DIR + '/_t.sql'),
);

// --- soxta Telegram (9913) ---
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
    res.end(JSON.stringify({ ok: true, result: { message_id: CALLS.length } }));
  });
});
await new Promise(r => srv.listen(9913, '127.0.0.1', r));

const W = spawn(
  'npx',
  [
    'wrangler',
    'dev',
    '--local',
    '--port',
    String(PORT),
    '--inspector-port',
    '9234',
    '--persist-to',
    DIR,
    '--test-scheduled',
    '--var',
    'TG_API:http://127.0.0.1:9913',
    '--var',
    'MUTE:0',
    '--var',
    'SAYT_ADMINS:5301',
    '--show-interactive-dev-session=false',
  ],
  { cwd: ROOT, env: ENVP, detached: true, stdio: ['ignore', 'pipe', 'pipe'] },
);
let wlog = '';
W.stdout.on('data', d => {
  wlog += d;
});
W.stderr.on('data', d => {
  wlog += d;
});
const stop = () => {
  try {
    process.kill(-W.pid, 'SIGTERM');
  } catch {}
  try {
    execSync("pkill -f 'wrangler dev --local --port " + PORT + "'");
  } catch {}
  srv.close();
}; // wrangler/workerd bolalari ham
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
let up = false;
for (let i = 0; i < 120 && !up; i++) {
  await sleep(1000);
  try {
    const r = await api({ a: 'ping' });
    up = !!r;
  } catch {}
}
if (!up) {
  console.error('wrangler ishga tushmadi\n' + wlog.slice(-3000));
  stop();
  process.exit(1);
}

try {
  const to = (chat, m = 'sendMessage', from = 0) =>
    CALLS.slice(from)
      .filter(c => c.p.chat_id === chat && c.method === m)
      .map(c => c.p);
  const edits = (chat, from = 0) => to(chat, 'editMessageText', from);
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
      callback_query: {
        id: 'q' + upd,
        from: from(id),
        data,
        message: { message_id: 77, chat: { id, type: 'private' } },
      },
    });

  let r = await api({ a: 'login', pw: 'testparol1' });
  const TOK = r.tok;
  ok(TOK, 'login', r);
  const A = (o, ms) => api({ tok: TOK, ...o });

  // o'qituvchi + talaba (bot)
  const T = 5301,
    U = 5302;
  r = await A({ a: 'tg.code' });
  await say(T, '/start t_' + r.code);
  ok(
    /seminar/.test(to(T).pop()?.text || '') &&
      /\/panel$/.test(to(T).pop()?.reply_markup?.inline_keyboard?.[0]?.[0]?.web_app?.url || ''),
    "o'qituvchi: klaviatura o‘rniga «📲 DOYSE» (09.10 sodda)",
    to(T).pop(),
  );
  ok(
    CALLS.some(
      c => c.method === 'setMyCommands' && c.p.scope?.chat_id === T && c.p.commands.some(x => x.command === 'seminar'),
    ),
    "o'qituvchi chatiga buyruqlar",
  );
  await say(U, '/start');
  await tap(U, 'l_uz');
  await say(U, '', { contact: { phone_number: '998901110000', user_id: U } });
  await tap(U, 'g_105');
  await say(U, 'Testov Ali'); // v23: PIN so'ralmaydi
  ok(/Tayyor/.test(to(U).pop()?.text || ''), "talaba ro'yxatdan o'tdi", to(U).pop());

  // ro'yxat (tartib: Testov, Birinchi, Ikkinchi, Uchinchi, To'rtinchi)
  r = await A({
    a: 'roster.set',
    gr: '105',
    text: 'Bayt: Testov Ali, Birinchi Talaba, Ikkinchi Talaba;\nLogos: Uchinchi Talaba, Tortinchi Talaba',
  });
  ok(r.ok && r.n === 5, "ro'yxat", r);

  // talaba /seminar bosa olmaydi
  let c0 = CALLS.length;
  await say(U, '/seminar');
  ok(!to(U, 'sendMessage', c0).some(m => /guruhni tanlang/.test(m.text)), "talabaga /seminar yo'q");

  // --- 4) botdan seminar ---
  c0 = CALLS.length;
  await say(T, '/seminar');
  let m = to(T, 'sendMessage', c0).pop();
  ok(
    m &&
      /guruhni tanlang/.test(m.text) &&
      m.reply_markup.inline_keyboard.flat().some(b => b.callback_data === 'ts:g:105'),
    '/seminar → guruhlar',
    m,
  );
  await tap(T, 'ts:g:105');
  m = edits(T).pop();
  ok(
    m &&
      /mavzuni tanlang/.test(m.text) &&
      m.reply_markup.inline_keyboard.some(row => row[0].callback_data === 'ts:m:105:m01'),
    'guruh → mavzular',
    m,
  );
  await tap(T, 'ts:m:105:m01');
  m = edits(T).pop();
  const ROOM = (
    (m?.reply_markup?.inline_keyboard || []).flat().find(b => /^tc:n:/.test(b.callback_data))?.callback_data || ''
  ).slice(5);
  ok(
    ROOM.length === 5 && m.text.includes(ROOM) && /Lobbi/.test(m.text) && /Xona ochildi/.test(m.text),
    'xona ochildi + panel',
    m,
  );
  r = await api({ a: 'room', room: ROOM });
  ok(r.ok && r.gr === '105' && r.lobby === 1, 'xona serverda (shtab bilan bir xil)', r);
  await sleep(1500);
  ok(
    to(U).some(x => x.reply_markup?.inline_keyboard?.[0]?.[0]?.web_app?.url?.endsWith('?room=' + ROOM)),
    'talabaga «seminar boshlandi» xabari',
  );

  // talabalar qo'shiladi (6 kishi: 4 ro'yxatdan + 2 mehmon); To'rtinchi kelmaydi
  const P = [
    ['Testov Ali', 'BAYT'],
    ['Birinchi Talaba', 'BAYT'],
    ['Ikkinchi Talaba', 'BAYT'],
    ['Uchinchi Talaba', 'LOGOS'],
    ['Mehmon Birinchi', 'SIGMA'],
    ['Mehmon Ikkinchi', 'SIGMA'],
  ];
  const sid = i => 'sidteacher' + String(i).padStart(6, '0');
  for (let i = 0; i < P.length; i++) {
    r = await api({ a: 'join', room: ROOM, sid: sid(i), team: P[i][1], name: P[i][0] });
    if (r.err === 'pend') {
      await A({ a: 'ses.approve', room: ROOM, sid: sid(i), team: P[i][1], add: 0 });
      r = await api({ a: 'join', room: ROOM, sid: sid(i), team: P[i][1], name: P[i][0] });
    } // v16: ro'yxatda yo'q — ustoz tasdig'i
    ok(r.ok, 'join ' + P[i][0], r);
  }
  await tap(T, 'tc:r:' + ROOM);
  m = edits(T).pop();
  ok(/Qo‘shilgan: <b>6<\/b>/.test(m.text), "panel: 6 qo'shilgan", m.text);

  // begona (talaba) tugmani bosa olmaydi
  c0 = CALLS.length;
  await tap(U, 'tc:n:' + ROOM);
  ok(!edits(U, c0).length, 'talaba boshqara olmaydi');
  r = await api({ a: 'st', room: ROOM });
  ok(r.ph === 'lobby', 'xona hali lobbida', r.ph);

  // ▶ Keyingi → 1-savol; ⏸ / ▶ Davom
  await tap(T, 'tc:n:' + ROOM);
  m = edits(T).pop();
  r = await api({ a: 'st', room: ROOM, sid: sid(0) });
  ok(
    r.ph === 'q' && r.qi === 0 && r.open && /Savol ochiq/.test(m.text) && /savol 1\//.test(m.text),
    'Keyingi → 1-savol',
    { st: r.ph, qi: r.qi, t: m.text },
  );
  // chiqish (anti-cheat): Ikkinchi Talaba ilovadan chiqdi
  r = await api({ a: 'exit', room: ROOM, sid: sid(2), q: r.open });
  ok(r.ok && r.n === 1, 'exit yozildi', r);
  await sleep(600);
  await tap(T, 'tc:p:' + ROOM);
  m = edits(T).pop();
  r = await api({ a: 'st', room: ROOM });
  ok(
    r.pz === 1 &&
      /Pauza/.test(m.text) &&
      /▶ Davom/.test(JSON.stringify(m.reply_markup)) &&
      /chiqqanlar: 1/.test(m.text),
    '⏸ pauza',
    { pz: r.pz, t: m.text },
  );
  await sleep(600);
  await tap(T, 'tc:p:' + ROOM);
  r = await api({ a: 'st', room: ROOM });
  ok(r.pz === 0 && r.reveal === 0, '▶ davom', r);

  // to'liq o'tkazish: har savolda hamma javob beradi, «▶ Keyingi» — javob, keyingi savol, bosqich yakuni, … , ovoz, yakun
  const seen = new Set();
  let phs = new Set(),
    ended = false,
    steps = 0,
    se = 0;
  for (let i = 0; i < 400 && !ended; i++) {
    const st = await api({ a: 'st', room: ROOM, sid: sid(0) });
    if (st.ended) {
      ended = true;
      break;
    }
    phs.add(st.ph);
    if (st.ph === 'q' && !st.reveal && st.open && !seen.has(st.open)) {
      seen.add(st.open);
      for (let j = 0; j < P.length; j++) await api({ a: 'ans', room: ROOM, sid: sid(j), q: st.open, v: j % 2 ? 1 : 0 });
    }
    if (st.ph === 'vote' && !seen.has('vote')) {
      seen.add('vote');
      for (let j = 0; j < P.length; j++) await api({ a: 'ans', room: ROOM, sid: sid(j), q: st.open, v: 0 });
    }
    await tap(T, 'tc:n:' + ROOM);
    steps++;
    if (st.ph === 'se') se++;
    await sleep(560); // bot callback cheklovi: 10 s da 20 ta
  }
  const fin = edits(T).pop();
  ok(
    ended && ['q', 'se', 'vote', 've'].every(p => phs.has(p)) && se >= 2,
    'Keyingi bilan butun seminar: savollar → bosqichlar → ovoz → yakun',
    { ended, phs: [...phs], se, steps },
  );
  ok(
    /yakunlandi/i.test(fin?.text || '') && /Yangi seminar/.test(JSON.stringify(fin?.reply_markup)),
    'yakun paneli',
    fin,
  );
  await sleep(1500);
  ok(
    to(T).some(x => /Seminar|seminar/.test(x.text) && x.text.includes('105')),
    "o'qituvchiga seminar hisoboti (notifySeminar)",
  );

  // ikkinchi xona: ochiq xona bor ekan → «Yangisini ochish» (eskisi yakunlanadi), keyin 🏁 tasdiq bilan
  await tap(T, 'ts:g:105');
  m = edits(T).pop();
  ok(/mavzuni tanlang/.test(m.text), 'yakunlangan xonadan keyin — yana mavzular', m.text);
  await tap(T, 'ts:m:105:m02');
  m = edits(T).pop();
  const R2 = (
    (m?.reply_markup?.inline_keyboard || []).flat().find(b => /^tc:n:/.test(b.callback_data))?.callback_data || ''
  ).slice(5);
  await sleep(600);
  await tap(T, 'ts:g:105');
  m = edits(T).pop();
  ok(
    R2 &&
      /ochiq seminar bor/.test(m.text) &&
      m.text.includes(R2) &&
      JSON.stringify(m.reply_markup).includes('ts:new:105'),
    'ochiq xona aniqlandi',
    m.text,
  );
  await sleep(600);
  await tap(T, 'ts:new:105');
  await sleep(600);
  await tap(T, 'ts:m:105:m03');
  m = edits(T).pop();
  const R3 = (
    (m?.reply_markup?.inline_keyboard || []).flat().find(b => /^tc:n:/.test(b.callback_data))?.callback_data || ''
  ).slice(5);
  r = await api({ a: 'st', room: R2 });
  ok(R3 && R3 !== R2 && r.ended === 1 && new RegExp('Eski xona ' + R2).test(m.text), 'yangi xona, eskisi yakunlandi', {
    R2,
    R3,
    st: r.ended,
    t: m.text,
  });
  await sleep(600);
  await tap(T, 'tc:e:' + R3);
  m = edits(T).pop();
  ok(/yakunlansinmi/.test(m.text) && JSON.stringify(m.reply_markup).includes('tc:E:' + R3), "🏁 → tasdiq so'raladi", m);
  r = await api({ a: 'st', room: R3 });
  ok(r.ended === 0, 'tasdiqsiz yopilmaydi', r.ended);
  await sleep(600);
  await tap(T, 'tc:E:' + R3);
  m = edits(T).pop();
  r = await api({ a: 'st', room: R3 });
  ok(r.ended === 1 && /yakunlandi/i.test(m.text), '🏁 tasdiq → yakunlandi', { e: r.ended, t: m.text });
  await sleep(600);
  await tap(T, 'tc:n:ZZZZZ');
  m = edits(T).pop();
  ok(/topilmadi/.test(m.text), "noma'lum xona", m.text);

  // --- qo'shimcha ma'lumot: to'lov, uy vazifasi, kunlik ish anti-cheat, server xatosi ---
  const today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10),
    tnow = Date.now();
  sql(`INSERT INTO pay (id, pk, gr, name, method, amount, days, status, ts, done) VALUES ('TP1', 'a:105:testov ali', '105', 'Testov Ali', 'payme', 49000, 120, 'paid', ${tnow}, ${tnow});
       INSERT INTO kv (k, v) VALUES ('hwdone_${today}_a:105:testov ali', '{"ts":${tnow},"gr":"105","pk":"a:105:testov ali"}');
       INSERT INTO kv (k, v) VALUES ('kx_${today}_a:105:birinchi talaba', '{"n":3,"x":[1]}');
       INSERT INTO kv (k, v) VALUES ('errs', '[{"t":${tnow},"w":"hub ans","m":"test"}]') ON CONFLICT(k) DO UPDATE SET v = excluded.v;`);

  // --- 1) kunlik hisobot ---
  r = await A({ a: 'teacher.daily' });
  const txt = (r.msgs || []).join('\n\n'),
    g105 = (txt.split('<b>105</b>')[1] || '').split('\n\n')[0];
  ok(r.ok && /Kunlik hisobot/.test(txt), 'hisobot matni', r);
  ok(
    /Seminar: .*qatnashdi/.test(g105) && /Kelmadi \(1\): Tortinchi Talaba/.test(g105),
    '105: seminar + kelmaganlar',
    g105,
  );
  ok(/faol: <b>[1-9]/.test(g105), '105: faol talabalar', g105);
  ok(/Uy vazifasi: 1 bajardi/.test(g105), '105: uy vazifasi', g105);
  ok(/To‘lov: 1 ta · 49 000 so‘m/.test(g105), "105: to'lov", g105);
  ok(/Yangi ro‘yxat: 1/.test(g105), "105: yangi ro'yxat", g105);
  ok(
    /Halollik: .*Birinchi Talaba \(kunlik ish, 3× ⛔\)/.test(g105) && /Ikkinchi Talaba \(seminar, 1×\)/.test(g105),
    '105: halollik (seminar + kunlik ish)',
    g105,
  );
  ok(/Server xatolari: 1 \(hub ans\)/.test(txt), 'server xatolari', txt.slice(-300));
  ok(/<b>104<\/b>[^\n]*\n📚 Seminar: bo‘lmadi/.test(txt), "bo'sh guruh: seminar bo'lmadi", txt);
  c0 = CALLS.length;
  r = await A({ a: 'teacher.daily', send: 1 });
  await sleep(2000);
  ok(
    r.ok && r.sent >= 1 && to(T, 'sendMessage', c0).some(x => /Kunlik hisobot/.test(x.text)),
    'hisobot botga yuborildi',
    r,
  );
  c0 = CALLS.length;
  await say(T, '📋 Bugungi hisobot');
  ok(
    to(T, 'sendMessage', c0).some(x => /Kunlik hisobot/.test(x.text)),
    '«📋 Bugungi hisobot» tugmasi',
  );
  c0 = CALLS.length;
  await say(U, '/hisobot');
  ok(!to(U, 'sendMessage', c0).some(x => /Kunlik hisobot/.test(x.text)), "talabaga hisobot yo'q");
  // --- 2) davomat jurnali ---
  r = await A({ a: 'att.journal', gr: '105' });
  ok(r.ok && r.roster === 5 && r.dates.length === 1 && r.dates[0].d === today, 'jurnal: 1 seminar', r);
  ok(
    r.rows?.map(x => x.name).join('|') ===
      'Testov Ali|Birinchi Talaba|Ikkinchi Talaba|Uchinchi Talaba|Tortinchi Talaba',
    "jurnal: ro'yxat tartibi",
    r.rows?.map(x => x.name),
  );
  ok(
    r.rows?.[0].cells[0].p === 1 &&
      typeof r.rows[0].cells[0].s === 'number' &&
      r.rows[4].cells[0].p === 0 &&
      r.rows[0].att === 1 &&
      r.rows[4].att === 0,
    'jurnal: ✓ ball / —',
    r.rows,
  );
  ok(r.rows?.[2].ex === 1, 'jurnal: chiqish soni', r.rows?.[2]);
  ok(
    (r.extra || []).some(x => x.name === 'Mehmon Birinchi'),
    "jurnal: ro'yxatda yo'q qatnashchilar",
    r.extra,
  );
  r = await A({ a: 'att.journal', gr: '105', from: '2020-01-01', to: '2020-01-02' });
  ok(r.ok && r.dates.length === 0 && r.rows.length === 5, "jurnal: bo'sh oraliq", r);
  r = await A({ a: 'att.journal', gr: 'X' });
  ok(r.err === 'gr', "jurnal: noto'g'ri guruh", r);

  // --- 3) talaba kartasi ---
  r = await A({ a: 'stud.find', q: 'testov' });
  ok(r.ok && r.list.some(x => x.gr === '105' && x.name === 'Testov Ali' && x.src.includes('bot')), 'qidiruv', r);
  r = await A({ a: 'stud.find', q: 'a' });
  ok(r.err === 'q', "qidiruv: qisqa so'rov", r);
  r = await A({ a: 'stud.card', gr: '105', name: 'testov ali' });
  ok(
    r.ok &&
      r.name === 'Testov Ali' &&
      r.profile.team === 'BAYT' &&
      r.profile.inRoster === 1 &&
      r.profile.tg.length === 1 &&
      r.profile.tg[0].ph === '…0000',
    'karta: profil',
    r.profile,
  );
  ok(r.profile?.pays?.[0]?.amount === 49000, "karta: to'lovlar", r.profile?.pays);
  ok(
    r.seminars?.length === 1 &&
      r.seminars[0].p === 1 &&
      typeof r.seminars[0].score === 'number' &&
      /1-mavzu/.test(r.seminars[0].mnom),
    'karta: seminarlar',
    r.seminars,
  );
  ok(r.hw?.on === 1 && r.hw.n === 1, 'karta: uy vazifasi', r.hw);
  ok(r.sum?.att === 1 && r.sum.total === 1, 'karta: qatnashish', r.sum);
  r = await A({ a: 'stud.card', gr: '105', name: 'Ikkinchi Talaba' });
  ok(r.ok && r.seminars[0].ex === 1, 'karta: seminardagi chiqish', r.seminars);
  r = await A({ a: 'stud.card', pk: 'a:105:birinchi talaba' });
  ok(r.ok && r.cheats.some(x => x.src === 'kunlik ish' && x.n === 3), 'karta (pk): kunlik ish anti-cheat', r.cheats);
  r = await A({ a: 'stud.card', gr: '105', name: 'Yoq Odam' });
  ok(r.err === 'none', 'karta: topilmadi', r);
  r = await api({ a: 'stud.card', gr: '105', name: 'Testov Ali' });
  ok(r.err === 'auth', 'karta: tokensiz rad', r);

  // cron (soatlik): faqat 21:00–02:59 da va kuniga bir marta
  const h = new Date(Date.now() + 5 * 3600e3).getUTCHours(),
    win = h >= 21 || h < 3;
  c0 = CALLS.length;
  await fetch('http://127.0.0.1:' + PORT + '/__scheduled?cron=' + encodeURIComponent('0 * * * *'));
  await sleep(5000);
  const n1 = to(T, 'sendMessage', c0).filter(x => /Kunlik hisobot/.test(x.text)).length;
  c0 = CALLS.length;
  await fetch('http://127.0.0.1:' + PORT + '/__scheduled?cron=' + encodeURIComponent('0 * * * *'));
  await sleep(5000);
  const n2 = to(T, 'sendMessage', c0).filter(x => /Kunlik hisobot/.test(x.text)).length;
  ok(win ? n1 >= 1 && n2 === 0 : n1 === 0 && n2 === 0, 'cron: vaqt oynasi va kuniga bir marta (soat ' + h + ')', {
    n1,
    n2,
  });
} catch (e) {
  fails.push('XATO: ' + (e?.stack || e));
} finally {
  stop();
}

console.log(`\nteacher: ${pass} o'tdi, ${fails.length} xato`);
fails.forEach(f => {
  console.log('  ✗ ' + f);
});
process.exit(fails.length ? 1 : 0);
