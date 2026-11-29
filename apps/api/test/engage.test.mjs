// Doyse v11: quiz-polllar, faollik/streak, nishonlar, kunlik ish, imtihon, kartochkalar, musobaqa, duel, detektiv, referal, eslatmalar, limit, Lidlar.
const { DK: DK_ } = await import('../src/darslik_data.mjs'),
  CARDS_N = 150 + DK_.length; // 13.10: darslik kartochkalari ham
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
const rf = async (...a) => {
  for (let i = 0; ; i++) {
    try {
      return await fetch(...a);
    } catch (e) {
      if (i > 4) throw e;
      await new Promise(r => setTimeout(r, 800));
    }
  }
};
const api = async o =>
  (await rf(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const sql = q => {
  const r = execSync('npx wrangler d1 execute doyse --local --command ' + JSON.stringify(q), { stdio: 'pipe' });
  execSync('sleep 1');
  return r;
};

const CALLS = [];
let pid = 0;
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
      method === 'sendPoll' ? { message_id: CALLS.length, poll: { id: 'P' + ++pid } } : { message_id: CALLS.length };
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
  rf(BASE + '/tg', {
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
const answer = (id, poll, opt) => hook({ poll_answer: { poll_id: poll, user: from(id), option_ids: [opt] } });
const reg = async (id, name, pin, extra = '') => {
  await say(id, '/start' + extra);
  await tap(id, 'l_uz');
  await say(id, '', { contact: { phone_number: '99890' + id, user_id: id } });
  await tap(id, 'g_105');
  await say(id, name);
  await say(id, '/pin');
  await say(id, pin);
};

let r = await api({ a: 'login', pw: 'testparol1' });
const TOK = r.tok;
const A = o => api({ tok: TOK, ...o });
await A({ a: 'plan.free', gr: '105', free: 0 });
await A({ a: 'open.set', gr: '105', open: ['m01', 'm02', 'm03'] });

const U = 6200,
  V = 6300,
  W = 6400;
await reg(U, 'Faolov Bek', '1111');
const SU = { gr: '105', name: 'Faolov Bek', pin: '1111' };
r = await api({ a: 'me.stats', ...SU });
ok(r.ok && r.streak === 0 && r.rank.name === 'Bronza' && /startapp=ref_/.test(r.ref), "me.stats boshlang'ich", r);

console.error('STEP 1');
// --- 1. ertalabki quiz (08:00) ---
let n0 = CALLS.length;
r = await A({ a: 'engage.run', h: 8 });
ok(r.ok && r.am >= 1, 'engage 08:00', r);
const poll = to(U, 'sendPoll', n0).pop();
ok(
  poll &&
    poll.type === 'quiz' &&
    /Kunlik savol/.test(poll.question) &&
    poll.options.length === 4 &&
    poll.is_anonymous === false &&
    poll.reply_markup.inline_keyboard[0][0].callback_data === 'qn',
  'quiz-poll yuborildi',
  poll,
);
const P1 = 'P' + pid,
  C1 = poll.correct_option_id;
await answer(U, P1, C1);
await answer(U, P1, (C1 + 1) % 4);
await sleep(300);
r = await api({ a: 'me.stats', ...SU });
ok(
  r.total === 1 && r.correct === 1 && r.badges.some(b => b.b === 'first'),
  "javob hisoblandi (ikkinchi javob e'tiborsiz)",
  r,
);

console.error('STEP 2');
// --- 2. QuizBot uslubidagi test: menyu → uzunlik → taymerli savollar; bepul — kuniga 3 savol ---
n0 = CALLS.length;
await tap(U, 'qn');
await sleep(200);
let mm = to(U, 'sendMessage', n0).pop();
ok(
  mm &&
    /Test/.test(mm.text) &&
    mm.reply_markup.inline_keyboard.map(r => r[0].callback_data).join() === 'sm_mix,sm_top,sm_mis',
  'test menyusi',
  mm,
);
await tap(U, 'sm_mix');
await sleep(150);
mm = to(U, 'sendMessage', n0).pop();
ok(
  mm.reply_markup.inline_keyboard[0].map(b => b.callback_data).join() === 'sl_mix_5,sl_mix_10,sl_mix_20',
  'uzunlik tanlash',
);
n0 = CALLS.length;
await tap(U, 'sl_mix_5');
await sleep(300);
ok(
  /bepul limit/.test(
    to(U, 'sendMessage', n0)
      .map(m => m.text)
      .join(' '),
  ),
  "v14: bepul — 5 emas, qolgan 2 ta savol va'da qilinadi",
  to(U, 'sendMessage', n0).map(m => m.text),
);
let sp = to(U, 'sendPoll', n0);
ok(
  sp.length === 1 &&
    /^1\/2\. /.test(sp[0].question) &&
    [30, 45].includes(sp[0].open_period) &&
    sp[0].reply_markup.inline_keyboard[0][0].callback_data === 'sx',
  '1-savol taymer bilan',
  sp[0],
);
n0 = CALLS.length;
await answer(U, 'P' + pid, sp[0].correct_option_id);
await sleep(400);
sp = to(U, 'sendPoll', n0);
ok(sp.length === 1 && /^2\/2\. /.test(sp[0].question), 'javobdan keyin darhol 2-savol', sp[0]?.question);
n0 = CALLS.length;
await answer(U, 'P' + pid, (sp[0].correct_option_id + 1) % 4);
await sleep(400);
ok(!to(U, 'sendPoll', n0).length, "bepul: 3-savoldan keyin to'xtaydi (ertalabki + 2)");
ok(
  /Test yakunlandi/.test(
    to(U, 'sendMessage', n0)
      .map(m => m.text)
      .join(' '),
  ) && /Xatolar/.test(to(U, 'sendMessage', n0).pop().text),
  'qisman natija va xatolar',
  to(U, 'sendMessage', n0).pop()?.text,
);
n0 = CALLS.length;
await tap(U, 'sr');
await sleep(200);
ok(
  !to(U, 'sendPoll', n0).length &&
    /bepul savol yakunlandi/.test(
      to(U, 'sendMessage', n0)
        .map(m => m.text)
        .join(' '),
    ),
  "bepul limit tugagach — yangi test yo'q (14.10: xarajat ohangi)",
);
const qids = new Set(
  CALLS.filter(c => c.method === 'sendPoll' && c.p.chat_id === U).map(c =>
    c.p.question.replace(/^\d+\/\d+\. /, '').replace(/^🎯 Kunlik savol: /, ''),
  ),
);
ok(qids.size === 3, 'takrorlanmaydi', [...qids]);

// --- 3. kunlik ish (5 savol) va streak (10) ---
r = await api({ a: 'kun.get', ...SU });
ok(
  r.ok &&
    r.qs.length === 5 &&
    r.qs.every(q => ['m01', 'm02', 'm03'].includes(q.t) && q.o.length === 4 && q.c >= 0) &&
    r.done === 0,
  'kun.get: ochiq mavzulardan 5 ta',
  r.qs?.map(q => q.t),
);
r = await api({ a: 'kun.done', ...SU, ok: 4 });
ok(r.ok && r.today === 8, 'kun.done', r);
r = await api({ a: 'kun.done', ...SU, ok: 5 });
ok(r.dup === 1, 'kun.done bir marta');
r = await api({ a: 'me.stats', ...SU });
ok(r.kd === 1 && r.day, 'v14: me.stats.kd — kunlik ish belgisi serverda', r.kd);
n0 = CALLS.length;
r = await api({ a: 'act.add', ...SU, n: 4, ok: 3 });
ok(r.today === 12 && r.streak === 1 && r.alive, 'streak boshlandi (10 savol)', r);
for (let i = 0; i < 75 && !CALLS.slice(n0).some(c => c.p.chat_id === U && /nishon/.test(c.p.text || '')); i++)
  await sleep(200); // navbat (outbox) — 15 s gacha (yuklama ostida 5 s yetmaydi)
ok(
  CALLS.slice(n0).some(c => c.p.chat_id === U && /nishon/.test(c.p.text || '')),
  'nishon xabari',
);
r = await api({ a: 'me.stats', ...SU });
ok(
  r.badges.some(b => b.b === 'day10'),
  'day10 nishoni',
);
// o'tgan kunlar — 7 kunlik streak
for (let d = 1; d <= 6; d++)
  sql(
    `INSERT INTO act (pk, day, n, ok) VALUES ('a:105:faolov bek', '${new Date(Date.now() + 5 * 3600e3 - d * 864e5).toISOString().slice(0, 10)}', 12, 9)`,
  );
r = await api({ a: 'me.stats', ...SU });
ok(r.streak === 7 && r.best === 7, '7 kunlik streak', r);

console.error('STEP 4');
// --- 4. kechki eslatma (20:00): bugun < 10 bo'lganlarga ---
await reg(V, 'Sustov Ali', '2222');
const SV = { gr: '105', name: 'Sustov Ali', pin: '2222' };
await api({ a: 'act.add', ...SV, n: 3, ok: 2 });
n0 = CALLS.length;
r = await A({ a: 'engage.run', h: 20, dow: 3 });
ok(r.eve === 1, 'kechki eslatma faqat <10 ga', r);
await sleep(1500);
for (let i = 0; i < 25 && !/bugun 3\/10/.test(to(V, 'sendMessage', n0).pop()?.text || ''); i++) await sleep(200);
ok(
  /bugun 3\/10/.test(to(V, 'sendMessage', n0).pop()?.text || '') && !to(U, 'sendMessage', n0).length,
  'eslatma matni',
  to(V, 'sendMessage', n0),
);

console.error('STEP 5');
// --- 5. xabar limiti: kuniga 3 ta ---
n0 = CALLS.length;
await A({ a: 'engage.run', h: 8 });
await A({ a: 'engage.run', h: 8 });
const am = to(V, 'sendPoll', n0).length;
ok(am === 1, 'V: kunlik limit 2 (eslatma + 1 ta)', am);

console.error('STEP 6');
// --- 6. guruh chatida viktorina (12:00) ---
sql("INSERT OR REPLACE INTO tg_chat (gr, chat, title, ts) VALUES ('105', -500, 'G', 1), ('104', -500, 'G', 1)");
n0 = CALLS.length;
r = await A({ a: 'engage.run', h: 12 });
await sleep(300);
ok(
  r.grp === 1 &&
    to(-500, 'sendPoll', n0).length === 1 &&
    /Kunlik turnir/.test(to(-500, 'sendMessage', n0)[0]?.text || ''),
  'guruh turniri boshlandi (chat takrorlanmaydi)',
  r,
);
await answer(V, 'P' + pid, to(-500, 'sendPoll', n0)[0].correct_option_id);
await sleep(200);
await answer(6999, 'P' + pid, to(-500, 'sendPoll', n0)[0].correct_option_id);
await sleep(200);
for (let k = 0; k < 10; k++) {
  await A({ a: 'engage.run', part: 'tick', chat: -500 });
  await sleep(150);
}
ok(to(-500, 'sendPoll', n0).length === 10, 'turnir: 10 ta savol', to(-500, 'sendPoll', n0).length);
const fin = to(-500, 'sendMessage', n0).pop();
ok(
  /Turnir yakunlandi/.test(fin?.text || '') && /🥇 Sustov Ali — 1\/10/.test(fin.text) && /T6999/.test(fin.text),
  "turnir natijasi (ro'yxatsiz ishtirokchi ismi bilan)",
  fin?.text,
);
r = await api({ a: 'me.stats', ...SV });
ok(r.total === 4 && r.correct === 3, 'guruh viktorinasi ham hisoblanadi', r);

console.error('STEP 7');
// --- 7. reyting ---
r = await api({ a: 'top', gr: '105' });
ok(r.list[0].name === 'Faolov Bek' && r.list.length === 2 && !r.list[0].pk, 'haftalik reyting', r);

console.error('STEP 8');
// --- 8. Premium: imtihon, kartochkalar, duel ---
r = await api({ a: 'exam.start', ...SU });
ok(r.err === 'premium', 'imtihon — Premium');
r = await api({ a: 'cards', ...SU });
ok(r.err === 'premium' && r.sample.length === 3, 'kartochka — Premium (namuna)');
await A({ a: 'sub.grant', gr: '105', name: 'Faolov Bek', days: 30 });
r = await api({ a: 'cards', ...SU });
ok(r.ok && r.cards.length === CARDS_N, 'kartochkalar: eski + darslik');
r = await api({ a: 'exam.start', ...SU });
ok(r.ok && r.qs.length === 30 && r.qs.every(q => q.c === undefined), 'imtihon: 30 ta, javobsiz', r.qs?.[0]);
const EX = r.id;
r = await api({ a: 'exam.finish', ...SU, id: EX, ans: [] });
ok(
  r.ok && r.score === 0 && r.grade === 2 && r.rev.length === 30 && r.rev.every(x => x.c >= 0 && x.e),
  'imtihon natijasi + izohlar',
  { s: r.score, g: r.grade },
);
const EX2 = (await api({ a: 'exam.start', ...SU })).id;
const right =
  (await (async () => {
    const st = await A({ a: 'engage.run', h: 3 });
    return null;
  })(),
  null);
r = await api({ a: 'exam.finish', ...SU, id: EX2, ans: Array(30).fill(0) });
ok(r.ok && r.n === 30 && typeof r.pct === 'number', 'imtihon 2', r.pct);

// duel
r = await api({ a: 'duel.new', ...SV });
ok(r.err === 'premium', 'duel chaqirish — Premium');
r = await api({ a: 'duel.new', ...SU });
ok(r.ok && /startapp=duel_/.test(r.link), 'duel.new', r);
const DID = r.id;
n0 = CALLS.length;
await say(V, '/start duel_' + DID);
await sleep(200);
ok(/duelga chaqirishdi/.test(to(V, 'sendMessage', n0).pop()?.text || ''), 'duel havolasi botda');
r = await api({ a: 'duel.join', ...SV, id: DID });
ok(r.ok && r.me === 'b', 'duel.join (bepul talaba)', r);
r = await api({ a: 'duel.join', gr: '105', name: 'Begona Odam', pin: '9', id: DID });
ok(r.err, 'uchinchi kira olmaydi');
r = await api({ a: 'duel.state', ...SU, id: DID });
ok(r.st === 'run' && !r.qs && r.t0 > r.now, 'boshlanishi kutilmoqda', r);
await sleep(5200);
r = await api({ a: 'duel.state', ...SU, id: DID });
ok(r.qs?.length === 10, 'savollar keldi', r);
for (let i = 0; i < 10; i++) {
  await api({ a: 'duel.ans', ...SU, id: DID, i, v: 0 });
  await api({ a: 'duel.ans', ...SV, id: DID, i, v: 1 });
}
r = await api({ a: 'duel.ans', ...SU, id: DID, i: 3, v: 0 });
ok(r.dup, "qayta javob yo'q");
r = await api({ a: 'duel.state', ...SV, id: DID });
ok(r.st === 'end' && r.res && r.res.a + r.res.b > 0, 'duel tugadi', r.res);
// v14: kutilayotgan duelni bekor qilish — havola endi ishlamaydi
r = await api({ a: 'duel.new', ...SU });
const DX = r.id;
r = await api({ a: 'duel.cancel', ...SV, id: DX });
ok(r.err, 'begona duelni bekor qila olmaydi', r);
r = await api({ a: 'duel.cancel', ...SU, id: DX });
ok(r.ok, 'duel.cancel', r);
r = await api({ a: 'duel.join', ...SV, id: DX });
ok(r.err === 'cancel', "bekor qilingan duelga kirib bo'lmaydi", r);

console.error('STEP 8c');
// --- v15 anti-cheat: a:'cheat' — 1-chiqish qayd, 2-chiqish savol 0 ball, 3-chiqish yakun + o'qituvchiga xabar ---
const TCH = 6900;
sql(`INSERT OR REPLACE INTO tg_user (tg, r, lang, ts, blocked) VALUES (${TCH}, 't', 'uz', 1, 0)`);
r = await api({ a: 'exam.start', ...SU });
const EX3 = r.id;
ok(r.ok && r.min === 32, 'imtihon 32 daqiqa (−20%)', r.min);
r = await api({ a: 'cheat', ...SU, kind: 'exam', id: EX3, q: 0, n: 1 });
ok(r.ok && r.n === 1 && !r.x.length, 'cheat 1: faqat qayd', r);
r = await api({ a: 'cheat', ...SV, kind: 'exam', id: EX3, q: 0, n: 1 });
ok(r.err === 'none', "begona imtihonga cheat yo'q", r);
r = await api({ a: 'cheat', ...SU, kind: 'xyz', id: EX3, n: 1 });
ok(r.err === 'kind', "noma'lum tur", r);
r = await api({ a: 'cheat', ...SU, kind: 'exam', id: EX3, q: 4, n: 2 });
ok(r.ok && r.n === 2 && r.x.join() === '4', 'cheat 2: joriy savol 0 ball', r);
r = await api({ a: 'cheat', ...SU, kind: 'exam', id: EX3, q: 7, n: 1 });
ok(r.n === 2 && r.x.join() === '4', 'hisob kamaymaydi', r);
n0 = CALLS.length;
r = await api({ a: 'cheat', ...SU, kind: 'exam', id: EX3, q: 5, n: 3 });
ok(r.ok && r.n === 3 && r.x.join() === '4,5', 'cheat 3', r);
await sleep(1500);
ok(
  to(TCH, 'sendMessage', n0).filter(
    m => /3 marta chiqdi/.test(m.text) && /Faolov Bek \(105\)/.test(m.text) && /imtihon/.test(m.text),
  ).length === 1,
  "o'qituvchiga bot xabari",
  to(TCH, 'sendMessage', n0),
);
n0 = CALLS.length;
r = await api({ a: 'exam.finish', ...SU, id: EX3, ans: Array(30).fill(0), x: [9], xn: 3 });
ok(
  r.ok &&
    r.ex === 3 &&
    [4, 5, 9].every(i => r.rev[i].x === 1) &&
    r.score === r.rev.filter((v, i) => ![4, 5, 9].includes(i) && v.c === 0).length,
  'imtihon: 0 ball savollar serverda hisobga olinmaydi',
  { ex: r.ex, s: r.score },
);
await sleep(1200);
ok(!to(TCH, 'sendMessage', n0).length, "o'qituvchiga takroriy xabar yo'q");
r = await api({ a: 'cheat', ...SU, kind: 'exam', id: EX3, q: 1, n: 3 });
ok(r.ok && r.done, 'tugagan imtihon', r);
// musobaqa: joriy hafta yozuvi (cres) — vaqt oynasidan qat'i nazar
const tk = Date.now() + 5 * 3600e3,
  XCID = 'c' + new Date(tk - new Date(tk).getUTCDay() * 864e5).toISOString().slice(0, 10);
sql(
  `INSERT OR REPLACE INTO cres (cid, pk, name, gr, ans, ts) VALUES ('${XCID}', (SELECT pk FROM tg_user WHERE tg = ${U}), 'Faolov Bek', '105', '[0,1,2,3,0,1,2,3,0,1,2,3,0,1,2,3,0,1,2,3]', ${Date.now()})`,
);
r = await api({ a: 'cheat', ...SU, kind: 'contest', q: 3, n: 2 });
ok(r.ok && r.n === 2 && r.x.join() === '3', 'musobaqa: cheat 2', r);
r = await api({ a: 'contest.get', ...SU });
ok(r.my && r.my.ex === 2 && !r.my.ans, 'contest.get: my.ex', r.my);
r = await api({ a: 'cheat', ...SV, kind: 'contest', q: 3, n: 2 });
ok(r.err === 'none', "musobaqa yozuvi yo'q", r);
sql(`DELETE FROM cres WHERE cid = '${XCID}'`);
// duel: 2-chiqish — joriy savol to'g'ri bo'lsa ham 0; 3-chiqish — qolganlari javobsiz, duel o'yinchi uchun tugaydi
r = await api({ a: 'duel.new', ...SU });
const DC = r.id;
await api({ a: 'duel.join', ...SV, id: DC });
await sleep(5200);
r = await api({ a: 'duel.state', ...SU, id: DC });
ok(r.per === 12 && r.qs?.length === 10, 'duel: 12 soniya (−20%)', r.per);
r = await api({ a: 'duel.ans', ...SV, id: DC, i: 0, v: 0 });
const C0 = r.c;
r = await api({ a: 'cheat', ...SU, kind: 'duel', id: DC, q: 0, n: 2 });
ok(r.ok && r.x.join() === '0', 'duel: cheat 2', r);
r = await api({ a: 'duel.ans', ...SU, id: DC, i: 0, v: C0 });
ok(r.ok && r.right === 0, 'duel: 0 ball savol', r);
n0 = CALLS.length;
r = await api({ a: 'cheat', ...SU, kind: 'duel', id: DC, q: 1, n: 3 });
ok(r.ok && r.n === 3, 'duel: cheat 3', r);
r = await api({ a: 'duel.state', ...SV, id: DC });
ok(r.a.n === 10 && r.a.s === 0, 'duel: qolgan savollar javobsiz', r.a);
await sleep(1500);
ok(
  to(TCH, 'sendMessage', n0).some(m => /duel/.test(m.text)),
  "duel: o'qituvchiga xabar",
);
// kunlik ish (vaqtsiz): faqat qayd + 3-chiqishda xabar
r = await api({ a: 'cheat', ...SU, kind: 'kun', q: 1, n: 3 });
ok(r.ok && r.n === 3 && r.x.join() === '1', 'kunlik ish: cheat', r);
r = await api({ a: 'cheat', kind: 'kun', q: 1, n: 1, gr: '105', name: 'Begona Odam', pin: '9' });
ok(r.err === 'auth', 'cheat — profil kerak', r);

console.error('STEP 9');
// --- 8b. Premium: 10 savollik test, vaqt tugashi va pauza, Xatolarim ---
n0 = CALLS.length;
await tap(U, 'sl_m02_10');
await sleep(300);
sp = to(U, 'sendPoll', n0);
ok(sp.length === 1 && /^1\/10\. /.test(sp[0].question), "Premium: mavzu bo'yicha 10 savol", sp[0]?.question);
await A({ a: 'engage.run', part: 'tick', chat: U });
await sleep(300);
ok(to(U, 'sendPoll', n0).length === 2, 'vaqt tugadi → keyingisi');
n0 = CALLS.length;
await A({ a: 'engage.run', part: 'tick', chat: U });
await sleep(300);
ok(
  !to(U, 'sendPoll', n0).length && /2 ta savolga javob berilmadi/.test(to(U, 'sendMessage', n0).pop()?.text || ''),
  '2 ta javobsiz → pauza',
);
n0 = CALLS.length;
await tap(U, 'sc');
await sleep(300);
ok(/^3\/10\. /.test(to(U, 'sendPoll', n0)[0]?.question || ''), '▶ Davom etish');
n0 = CALLS.length;
await tap(U, 'sx');
await sleep(200);
ok(/to‘xtatildi/.test(to(U, 'sendMessage', n0).pop()?.text || ''), "⏹ To'xtatish");
n0 = CALLS.length;
await tap(U, 'sl_mis_5');
await sleep(300);
ok(to(U, 'sendPoll', n0).length === 1, 'Xatolarim testi (oldingi xato savol)');
r = await api({ a: 'qmist', ...SU });
ok(r.ok && r.list.length >= 1 && r.list[0].a && r.list[0].e, 'Mini App: quiz xatolari', r);
await tap(U, 'sx');

// --- 9. musobaqa ---
r = await api({ a: 'contest.get', ...SU });
ok(r.ok && ['soon', 'open', 'closed'].includes(r.st) && r.n === 20, 'contest.get', r.st);
sql('DELETE FROM cap');
n0 = CALLS.length;
r = await A({ a: 'engage.run', part: 'contest', h: 18, dow: 6 });
await sleep(1500);
ok(
  r.ann >= 2 &&
    to(-500, 'sendMessage', n0).some(m => /musobaqasi/.test(m.text)) &&
    to(U, 'sendMessage', n0).some(m => /musobaqasi/.test(m.text)),
  "shanba e'loni",
  r,
);
n0 = CALLS.length;
r = await A({ a: 'engage.run', part: 'contest', h: 19, dow: 0 });
await sleep(1500);
ok(
  r.rem >= 2 && to(U, 'sendMessage', n0).some(m => /1 soatdan keyin/.test(m.text)),
  'yakshanba 19:00 — 1 soat qoldi',
  r,
);
n0 = CALLS.length;
r = await A({ a: 'engage.run', part: 'contest', h: 20, dow: 0 });
await sleep(1500);
ok(r.go >= 2 && to(U, 'sendMessage', n0).some(m => /boshlandi/.test(m.text)), '20:00 — boshlandi (limitga qaramay)', r);
const FN = { klassik: 'Klassik', tasnif: 'Tasnif marafoni', aralash: 'Aralash duel' };
ok(
  FN[r.fmt] &&
    to(U, 'sendMessage', n0).some(m => /boshlandi/.test(m.text) && m.text.includes(FN[r.fmt])) &&
    to(-500, 'sendMessage', n0).some(m => m.text.includes(FN[r.fmt])),
  "v16: e'londa haftaning formati",
  r.fmt,
);

console.error('STEP 9b');
// --- 9b. v16: haftalik format almashadi (ISO hafta % 3) — soxta vaqt (b.tt, faqat lokal) bilan uch ketma-ket yakshanba 20:05 ---
const sqlJ = q =>
  JSON.parse(
    execSync('npx wrangler d1 execute doyse --local --json --command ' + JSON.stringify(q), {
      stdio: 'pipe',
    }).toString(),
  )[0].results;
const isoW = day => {
  const d = new Date(day + 'T00:00:00Z'),
    w = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - w);
  return Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
};
const tk0 = Date.now() + 5 * 3600e3,
  sun0 = new Date(tk0 + (((7 - new Date(tk0).getUTCDay()) % 7) + 7) * 864e5).toISOString().slice(0, 10); // keyingi haftaning yakshanbasi (joriy musobaqa bilan to'qnashmaydi)
const pkU = sqlJ(`SELECT pk FROM tg_user WHERE tg = ${U}`)[0].pk;
const CTW = {};
for (let k = 0; k < 3; k++) {
  const day = new Date(Date.parse(sun0) + k * 7 * 864e5).toISOString().slice(0, 10),
    tt = Date.parse(day + 'T15:05:00Z'); // 20:05 Toshkent
  const fmt = ['klassik', 'tasnif', 'aralash'][isoW(day) % 3];
  r = await api({ a: 'contest.get', ...SU, tt });
  ok(
    r.ok && r.st === 'open' && r.cid === 'c' + day && r.fmt === fmt && r.n === 20 && r.qs?.length,
    'v16 contest.get ochiq: ' + fmt,
    { st: r.st, cid: r.cid, fmt: r.fmt },
  );
  CTW[fmt] = { day, tt, cid: r.cid, qs: r.qs || [] };
}
ok(Object.keys(CTW).length === 3, 'v16: uch hafta — uch xil format', Object.keys(CTW));
const kinds = q => q.map(x => x.k).join('');
{
  const q = CTW.klassik.qs;
  ok(
    q.length === 20 && q.every(x => x.k === 'mc' && x.o.length === 4 && x.q && x.id),
    'klassik: 20 test savoli',
    kinds(q),
  );
}
{
  const q = CTW.tasnif.qs;
  ok(
    q.length === 20 && q.every(x => x.k === 'ts' && x.q && x.ttl && x.o.length >= 3 && x.o.length <= 4),
    'tasnif marafoni: 20 kartochka + toifa tugmalari',
    kinds(q),
  );
}
{
  const q = CTW.aralash.qs;
  ok(
    q.length === 18 &&
      q.filter(x => x.k === 'mc').length === 10 &&
      q.filter(x => x.k === 'ts').length === 6 &&
      q.filter(x => x.k === 'jf').length === 2 &&
      q.filter(x => x.k === 'jf').every(x => x.L.length === 4 && x.R.length === 4 && x.ttl),
    'aralash duel: 10 duel + 6 tasnif + 2 juftlash',
    kinds(q),
  );
  ok(
    q.some(x => x.s && /^📚 Manba: JK /.test(x.s)),
    'manba qatori',
    q
      .map(x => x.s)
      .filter(Boolean)
      .slice(0, 2),
  );
}
// hammaga bir xil elementlar (variantlar tartibi — talabaga qarab)
for (const f of ['tasnif', 'aralash']) {
  r = await api({ a: 'contest.get', ...SV, tt: CTW[f].tt });
  const sig = q =>
    q.map(x => (x.k === 'jf' ? x.L.slice().sort().join('|') : x.q + '#' + x.o.slice().sort().join('|'))).join('\n');
  ok(
    r.qs?.length === CTW[f].qs.length && sig(r.qs) === sig(CTW[f].qs),
    f + ': hammaga bir xil elementlar',
    r.qs?.length,
  );
  r = await api({ a: 'contest.get', ...SU, tt: CTW[f].tt });
  ok(
    sig(r.qs) === sig(CTW[f].qs) && JSON.stringify(r.qs) === JSON.stringify(CTW[f].qs),
    f + ": qayta ochilganda o'sha tartib",
    0,
  );
}
const ansC = s => {
  const j = JSON.parse(s);
  return Array.isArray(j) ? j : j.c;
}; // cres.ans: to'g'ri javoblar massivi yoki {c, n, x}
const corr = cid => ansC(sqlJ(`SELECT ans FROM cres WHERE cid = '${cid}' AND pk = '${pkU}'`)[0].ans);
// klassik: hammasi to'g'ri, 2-chiqishdagi savol (0) — 0 ball → 19
{
  const W = CTW.klassik,
    c = corr(W.cid);
  r = await api({ a: 'cheat', ...SU, kind: 'contest', q: 0, n: 2, tt: W.tt });
  ok(r.ok && r.x.join() === '0', 'klassik: cheat 2', r);
  r = await api({ a: 'contest.submit', ...SU, tt: W.tt + 60e3, ans: c, x: [0], xn: 2 });
  ok(r.ok && r.score === 19 && r.n === 20 && r.ex === 2, 'klassik: 19/20 (0-savol 0 ball)', r);
}
// tasnif: 1 ta xato + 2-chiqishdagi kartochka → 18
{
  const W = CTW.tasnif,
    c = corr(W.cid),
    a = c.slice();
  a[6] = (a[6] + 1) % W.qs[6].o.length;
  ok(
    c.length === 20 && c.every((x, i) => Number.isInteger(x) && x < W.qs[i].o.length),
    "tasnif: to'g'ri toifa indekslari",
    c,
  );
  r = await api({ a: 'cheat', ...SU, kind: 'contest', q: 5, n: 2, tt: W.tt });
  ok(r.ok && r.x.join() === '5', 'tasnif: cheat 2', r);
  r = await api({ a: 'contest.submit', ...SU, tt: W.tt + 60e3, ans: a });
  ok(r.ok && r.score === 18 && r.n === 20, 'tasnif: 18/20 (1 xato + 1 ta 0 ball)', r);
  r = await api({ a: 'contest.submit', ...SU, tt: W.tt + 90e3, ans: c });
  ok(r.ok && r.dup && r.score === 18, "tasnif: qayta yuborib bo'lmaydi", r);
}
// aralash: 1-juftlash to'liq to'g'ri, lekin 2-chiqishda — 0; 2-juftlash 2/4 to'g'ri → 1 ball; qolganlari to'g'ri → 20 − 2 − 1 = 17
{
  const W = CTW.aralash,
    c = corr(W.cid),
    J = W.qs.map((x, i) => (x.k === 'jf' ? i : -1)).filter(i => i >= 0),
    a = c.map(x => (Array.isArray(x) ? x.slice() : x));
  ok(
    J.length === 2 && J.every(i => Array.isArray(c[i]) && c[i].slice().sort().join() === '0,1,2,3'),
    "aralash: juftlash javobi — o'rin almashtirish",
    J.map(i => c[i]),
  );
  const j2 = a[J[1]];
  [j2[0], j2[1]] = [j2[1], j2[0]];
  r = await api({ a: 'cheat', ...SU, kind: 'contest', q: J[0], n: 2, tt: W.tt });
  ok(r.ok && r.x.join() === String(J[0]), 'aralash: cheat 2 juftlashda', r);
  r = await api({ a: 'contest.submit', ...SU, tt: W.tt + 60e3, ans: a });
  ok(r.ok && r.score === 17 && r.n === 20, "aralash: 17/20 (juft 0,5 balldan; 0 ball to'plam)", r);
  r = await api({ a: 'contest.get', ...SU, tt: W.tt + 61e3 });
  ok(r.my?.done && r.my.score === 17 && r.top?.[0]?.score === 17, "aralash: natijalar ro'yxati", r.top);
  // SV: juftlashda yarim javob (faqat 1 to'g'ri juft), qolganlari bo'sh → 0,5
  const cv = ansC(
      sqlJ(`SELECT ans FROM cres WHERE cid = '${W.cid}' AND pk = (SELECT pk FROM tg_user WHERE tg = ${V})`)[0].ans,
    ),
    av = cv.map(() => null);
  av[J[1]] = [cv[J[1]][0], null, null, null];
  r = await api({ a: 'contest.submit', ...SV, tt: W.tt + 60e3, ans: av });
  ok(r.ok && r.score === 0.5, "aralash: 1 to'g'ri juft = 0,5 ball", r);
}
r = await api({ a: 'contest.get', ...SU, tt: Date.parse(CTW.klassik.day + 'T14:00:00Z') });
ok(r.st === 'soon' && r.nfmt === 'klassik' && !r.qs, 'v16: soon — bugungi format (nfmt)', r);
r = await api({ a: 'contest.get', ...SU });
ok(
  ['klassik', 'tasnif', 'aralash'].includes(r.nfmt) && !r.qs?.some?.(x => x.k === undefined),
  'v16: nfmt real vaqtda',
  r.nfmt,
);
sql(`DELETE FROM cres WHERE cid IN ('${CTW.klassik.cid}', '${CTW.tasnif.cid}', '${CTW.aralash.cid}')`);

console.error('STEP 10');
// --- 10. detektiv ---
n0 = CALLS.length;
await say(U, '/detektiv');
await sleep(200);
const sm = to(U, 'sendMessage', n0).pop();
ok(
  sm && /Kunlik serial/.test(sm.text) && sm.reply_markup.inline_keyboard[0][0].web_app,
  '14.10: /detektiv → Kunlik serial (Mini App)',
  sm?.text?.slice(0, 60),
);
n0 = CALLS.length;
await tap(U, 'dt');
await sleep(200); // eski xabarlardagi tugma — ishlashda davom etadi
const dm = to(U, 'sendMessage', n0).pop();
ok(
  dm && /Gumonlanuvchilar/.test(dm.text) && /^dc_g\d\d_0$/.test(dm.reply_markup.inline_keyboard[0][0].callback_data),
  'detektiv ishi',
  dm?.text?.slice(0, 80),
);
const CID = dm.reply_markup.inline_keyboard[0][0].callback_data.split('_')[1];
n0 = CALLS.length;
await tap(U, 'dc_' + CID + '_1');
await sleep(200);
const cm = to(U, 'sendMessage', n0).pop();
ok(/2-dalil/.test(cm.text) && cm.reply_markup.inline_keyboard[1].length === 3, 'dalil + 3 gumonlanuvchi', cm);
n0 = CALLS.length;
for (let i = 0; i < 3; i++) await tap(U, 'da_' + CID + '_' + i);
await sleep(500);
ok(
  to(U, 'sendPoll', n0).length === 1 && to(U, 'sendMessage', n0).length >= 3,
  'ayblash — har ishda bir marta (huquqiy quiz 1 ta, takroriy bosish hisoblanmaydi)',
  to(U, 'sendMessage', n0).map(m => m.text.slice(0, 40)),
);
n0 = CALLS.length;
await tap(V, 'dl');
await sleep(200);
ok(/Gumonlanuvchilar/.test(to(V, 'sendMessage', n0).pop()?.text || ''), 'arxiv Premium emas → shu haftaning ishi');

console.error('STEP 11');
// --- 11. referal ---
const refLink = (await api({ a: 'me.stats', ...SU })).ref,
  code = refLink.split('ref_')[1];
await reg(W, 'Dostov Vali', '3333', ' ref_' + code);
const SW = { gr: '105', name: 'Dostov Vali', pin: '3333' };
r = await api({ a: 'sub.status', ...SW });
ok(r.on === 0, "do'st hali Premium emas");
n0 = CALLS.length;
await api({ a: 'act.add', ...SW, n: 10, ok: 7 });
await sleep(1200);
r = await api({ a: 'sub.status', ...SW });
ok(r.on === 1 && r.until > Date.now() + 2.9 * 864e5, "do'stga +3 kun", r);
ok(
  to(U, 'sendMessage', n0).some(m => /Do‘stingiz/.test(m.text)),
  'taklif qilganga xabar',
);
r = await api({ a: 'me.stats', ...SU });
ok(r.refs.done === 1 && r.badges.some(b => b.b === 'ref'), 'referal hisoblandi', r.refs);

console.error('STEP 12');
// --- 12. ro'yxatni tugatmagan ---
await say(6500, '/start');
await tap(6500, 'l_uz');
sql(`UPDATE tg_user SET seen = ${Date.now() - 2 * 3600e3} WHERE tg = 6500`);
n0 = CALLS.length;
r = await A({ a: 'engage.run', h: 15 });
ok(r.reg === 1, "ro'yxat eslatmasi", r);
await sleep(1500);
ok(
  to(6500, 'sendMessage', n0).some(m => m.reply_markup?.inline_keyboard?.[0]?.[0]?.web_app),
  'qadamdan davom (v30: telefon o‘rniga «Doyse ni ochish» — ro‘yxat ilovada)',
);
r = await A({ a: 'engage.run', h: 15 });
ok(r.reg === 0, 'bir marta');

console.error('STEP 13');
// --- 13. Lidlar ---
r = await A({ a: 'leads.list' });
const L1 = r.list.find(x => x.name === 'Faolov Bek'),
  L2 = r.list.find(x => x.tg === 6500);
ok(
  r.ok && L1 && L1.phone && L1.n > 10 && L1.prem === 'premium' && L2 && L2.reg === 0 && L2.step === 'app',
  'leads.list (v30: til → app)',
  { L1, L2 },
);
r = await api({ a: 'leads.list' });
ok(r.err, 'Lidlar faqat shtabga');

console.error('STEP 14');
// --- 14. sozlama: ertalabki savolni o'chirish ---
await tap(V, 'o_quiz');
n0 = CALLS.length;
sql('DELETE FROM cap');
await A({ a: 'engage.run', h: 8 });
ok(!to(V, 'sendPoll', n0).length && to(U, 'sendPoll', n0).length === 1, "o'chirilgan sozlama hurmat qilinadi");

// --- 15. dushanba: haftalik liga + o'tgan haftaning shaxsiy top-5 ---
const lw = new Date(Date.now() + 5 * 3600e3 - 7 * 864e5).toISOString().slice(0, 10);
sql(
  `INSERT OR REPLACE INTO act (pk, day, n, ok) VALUES ('a:105:sustov ali', '${lw}', 30, 25), ('a:105:faolov bek', '${lw}', 20, 12)`,
);
n0 = CALLS.length;
await fetch('http://127.0.0.1:8787/__scheduled?cron=' + encodeURIComponent('0 4 * * MON'));
await sleep(2500);
const lm = to(V, 'sendMessage', n0).pop();
ok(lm && /Shaxsiy top-5/.test(lm.text) && /Sustov Ali — 25/.test(lm.text), 'talabaga shaxsiy top-5', lm?.text);
ok(
  to(-500, 'sendMessage', n0).some(m => /eng faol talabalari/.test(m.text) && /Sustov Ali/.test(m.text)),
  'guruh chatiga umumiy top-10',
);

// --- 16. adashib boshqa guruhga yozilgan talabani qayta guruhlash ---
await A({ a: 'sub.grant', gr: '105', name: 'Sustov Ali', days: 4 });
r = await A({ a: 'lead.regroup', tg: V });
ok(r.ok && r.prev === 'a:105:sustov ali', 'lead.regroup', r);
await sleep(1200);
ok(
  to(V, 'sendMessage').some(m => /qayta tanlash imkonini/.test(m.text) && m.reply_markup?.inline_keyboard),
  'talabaga guruh tugmalari',
);
await tap(V, 'g_104');
await say(V, 'Sustov Ali');
await say(V, '/pin');
await say(V, '2222');
await sleep(500);
r = await A({ a: 'leads.list' });
const lv = r.list.find(x => x.tg === V);
ok(
  lv.gr === '104' && lv.reg === 1 && lv.prem === 'premium' && lv.n > 30,
  "yangi guruhda: Premium va faollik ko'chdi",
  lv,
);
r = await api({ a: 'sub.status', gr: '104', name: 'Sustov Ali', pin: '2222' });
ok(r.on === 1, 'yangi profil Premium', r);
// 25.10: PROMO_PAUSE_UNTIL (wrangler.toml) — shu sanagacha A+ reklamasi va 7 kunlik 9 900 taklifi yuborilmaydi
if (new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10) < '2026-11-02') {
  r = await A({ a: 'engage.run', h: 18, dow: 2 });
  ok(r.aplus === undefined && r.back?.d7 === 0, "promo pauza: A+ reklamasi va 9 900 taklifi yo'q", r);
}

console.log(pass + " o'tdi, " + fails.length + ' xato');
fails.forEach(f => {
  console.log(' ✗ ' + f);
});
srv.close();
process.exit(fails.length ? 1 : 0);
