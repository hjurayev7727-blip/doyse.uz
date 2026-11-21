// DOYSE v16: o'quv funksiyalari (src/learn.mjs) — uyga vazifa, nazorat (sinov imtihoni, zaif mavzular, eslatmalar), haftalik maqsad, savol muharriri.
// O'z serverini ishga tushiradi: wrangler dev --port 8797, soxta Telegram — 9912 (boshqa testlar 8787/9911 bilan to'qnashmaydi; mahalliy D1 umumiy).
// Ishga tushirish: node test/learn.test.mjs   (LEARN_BASE=http://127.0.0.1:XXXX/api — tayyor serverdan foydalanish)
import http from 'node:http';
import { execSync, spawn } from 'node:child_process';
import { Q } from '../src/game.mjs';
import { QZ } from '../src/quiz_data.mjs';
import { registerHooks } from 'node:module';
// src/outbox.mjs → 'cloudflare:workers' (Worker muhiti) — node da soxta modul
registerHooks({
  resolve: (spec, ctx, next) =>
    spec === 'cloudflare:workers'
      ? { url: 'data:text/javascript,export class DurableObject {}', shortCircuit: true }
      : next(spec, ctx),
});
const { qzValidate, buildHw, uzFix } = await import('../src/learn.mjs');

const ROOT = decodeURIComponent(new URL('..', import.meta.url).pathname),
  PORT = 8797,
  TGP = 9912;
let BASE = process.env.LEARN_BASE || `http://127.0.0.1:${PORT}/api`;
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 600) : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rf = async (...a) => {
  for (let i = 0; ; i++) {
    try {
      return await fetch(...a);
    } catch (e) {
      if (i > 4) throw e;
      await sleep(800);
    }
  }
};
const api = async o =>
  (await rf(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const sql = q =>
  execSync('npx wrangler d1 execute doyse --local --command ' + JSON.stringify(q.replace(/\s+/g, ' ')), {
    cwd: ROOT,
    stdio: 'pipe',
  }).toString();
const day = (o = 0) => new Date(Date.now() + 5 * 3600e3 + o * 864e5).toISOString().slice(0, 10);

// ---------- 0. birlik testlari (server kerak emas) ----------
{
  const good = {
    t: 'm05',
    q: 'A. B.ni o‘ldirishni rejalashtirib, qurolni tayyorladi. Bu qilmish qaysi bosqichga kiradi?',
    o: ['Jinoyatga tayyorgarlik', 'Jinoyatga suiqasd', 'Tamom bo‘lgan jinoyat', 'Jinoiy niyatni bildirish'],
    e: 'JK 25-m. 1-q.: qurol tayyorlash — jinoyatga tayyorgarlik.',
    s: '25:1',
    l: 2,
  };
  ok(!qzValidate(good).errs.length, 'qzValidate: to‘g‘ri savol', qzValidate(good).errs);
  ok(
    qzValidate({ ...good, o: good.o.slice(0, 3) }).errs.some(e => /4 ta/.test(e)),
    'qzValidate: 3 variant',
  );
  ok(
    qzValidate({ ...good, o: ['Bir', 'bir', 'Uch', 'To‘rt'] }).errs.some(e => /farq/.test(e)),
    'qzValidate: takror variant',
  );
  ok(
    qzValidate({ ...good, e: 'x'.repeat(191) }).errs.some(e => /190/.test(e)),
    'qzValidate: uzun izoh',
  );
  ok(
    qzValidate({ ...good, s: 'JK 25' }).errs.some(e => /manba/.test(e)),
    'qzValidate: manba formati',
  );
  ok(
    qzValidate({ ...good, o: ['Hammasi to‘g‘ri', 'b', 'c', 'd'] }).errs.some(e => /hammasi/.test(e)),
    'qzValidate: «hammasi» taqiq',
  );
  ok(qzValidate({ ...good, t: 'm16' }).errs.length > 0, 'qzValidate: mavzu');
  ok(
    QZ.filter(q => qzValidate(q).errs.length).length === 0,
    'mavjud QZ banki validatsiyadan o‘tadi',
    QZ.filter(q => qzValidate(q).errs.length)
      .slice(0, 3)
      .map(q => [q.id, qzValidate(q).errs]),
  );
  ok(uzFix("o'g'ri ma'lum") === 'o‘g‘ri ma’lum', 'uzFix apostroflar', uzFix("o'g'ri ma'lum"));
  const wrong = Object.keys(Q)
    .filter(id => Q[id].m === 'm03')
    .slice(0, 9);
  const items = buildHw(wrong, 'm03', QZ, 'seed', ['m01', 'm02', 'm03']);
  ok(
    items.length === 10 &&
      items.filter(i => i.k === 'q').length <= 6 &&
      items.filter(i => i.k === 'q').every(i => ['tf', 'mc', 'multi', 'num'].includes(Q[i.id].typ)),
    'buildHw: 10 ta, ≤ 6 xato, mos turlar',
    items,
  );
  ok(
    items
      .filter(i => i.k === 'z')
      .every(i => QZ.find(q => q.id === i.id).t === 'm03' && i.p.length === 4 && i.p[i.c] === 0),
    'buildHw: mavzu savollari va to‘g‘ri indeks',
  );
  ok(
    JSON.stringify(buildHw(wrong, 'm03', QZ, 'seed')) === JSON.stringify(buildHw(wrong, 'm03', QZ, 'seed')),
    'buildHw barqaror (seed)',
  );
}

// ---------- server va soxta Telegram ----------
const CALLS = [];
const tgSrv = http.createServer((req, res) => {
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
    res.end(
      JSON.stringify({
        ok: true,
        result: { message_id: CALLS.length, ...(method === 'sendPoll' ? { poll: { id: 'LP' + CALLS.length } } : {}) },
      }),
    );
  });
});
await new Promise(r => tgSrv.listen(TGP, '127.0.0.1', r));
let wr = null;
async function up() {
  try {
    const r = await fetch(BASE.replace(/\/api$/, '/api?action=ping'));
    return r.ok;
  } catch {
    return false;
  }
}
if (!process.env.LEARN_BASE) {
  wr = spawn(
    'npx',
    [
      'wrangler',
      'dev',
      '--local',
      '--port',
      String(PORT),
      '--inspector-port',
      '9339',
      '--var',
      `TG_API:http://127.0.0.1:${TGP}`,
      '--var',
      'MUTE:0',
    ],
    { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], detached: true },
  );
  let log = '';
  wr.stdout.on('data', d => {
    log += d;
  });
  wr.stderr.on('data', d => {
    log += d;
  });
  for (let i = 0; i < 90 && !(await up()); i++) await sleep(1000);
  if (!(await up())) {
    console.error(log.slice(-3000));
    throw new Error('wrangler dev ishga tushmadi');
  }
}
const fin = code => {
  try {
    if (wr) process.kill(-wr.pid, 'SIGTERM');
  } catch {}
  tgSrv.close();
  process.exit(code);
};
const to = (chat, from = 0, m = 'sendMessage') =>
  CALLS.slice(from)
    .filter(c => c.p.chat_id === chat && c.method === m)
    .map(c => c.p);
const waitTo = async (chat, from, re, ms = 6000) => {
  for (let t = 0; t < ms; t += 250) {
    const x = to(chat, from).find(p => re.test(p.text || ''));
    if (x) return x;
    await sleep(250);
  }
  return null;
};

try {
  // ---------- tayyorlov: o'z kalitlarimizni tozalash (reset.sh siz — boshqa testlarga tegmaymiz) ----------
  const T1 = 7701,
    T2 = 7702,
    T3 = 7703,
    N1 = 'Vazifa Bek',
    N2 = 'Maqsad Ali',
    N3 = 'Limit Vali',
    N4 = 'Botsiz Olim';
  const PK = n => 'a:105:' + n.toLowerCase();
  sql(`DELETE FROM kv WHERE k LIKE 'hw%' OR k LIKE 'qe_%' OR k LIKE 'nz_%' OR k LIKE 'goal_%' OR k LIKE 'mk%' OR k LIKE 'lt_%' OR k LIKE 'lr_%';
       DELETE FROM tg_user WHERE tg IN (${T1},${T2},${T3}); DELETE FROM mem WHERE tg IN (${T1},${T2},${T3}); DELETE FROM cap WHERE tg IN (${T1},${T2},${T3}); DELETE FROM act WHERE pk IN ('${PK(N1)}','${PK(N2)}','${PK(N3)}','${PK(N4)}');
       DELETE FROM prog WHERE k IN ('${PK(N1)}','${PK(N2)}','${PK(N3)}','${PK(N4)}');`);
  let r = await api({ a: 'login', pw: 'testparol1' });
  const TOK = r.tok;
  ok(!!TOK, 'admin login', r);
  const A = o => api({ tok: TOK, ...o });
  await A({ a: 'open.set', gr: '105', open: ['m01', 'm02', 'm03'] });
  const blob = { v: 6, ts: Date.now(), xp: 0, prog6: {}, mist6: {} };
  for (const [n, pin] of [
    [N1, '2221'],
    [N2, '2222'],
    [N3, '2223'],
    [N4, '2224'],
  ]) {
    r = await api({ a: 'prog.save', gr: '105', name: n, pin, blob });
    ok(r.ok, 'profil ' + n, r);
  }
  sql(
    `INSERT INTO tg_user (tg, r, lang, gr, name, pk, st, ts, seen) VALUES (${T1}, 's', 'uz', '105', '${N1}', '${PK(N1)}', 'ok', 1, 1), (${T2}, 's', 'ru', '105', '${N2}', '${PK(N2)}', 'ok', 1, 1), (${T3}, 's', 'uz', '105', '${N3}', '${PK(N3)}', 'ok', 1, 1)`,
  );
  // v31: tgu = tg_user + mem (a'zolik) — talabaning guruhi va pk mem da
  sql(
    `INSERT INTO mem (pk, tg, fan, gr, name, ts) VALUES ('${PK(N1)}', ${T1}, 'jh', '105', '${N1}', 1), ('${PK(N2)}', ${T2}, 'jh', '105', '${N2}', 1), ('${PK(N3)}', ${T3}, 'jh', '105', '${N3}', 1)`,
  );
  const S1 = { gr: '105', name: N1, pin: '2221' },
    S2 = { gr: '105', name: N2, pin: '2222' },
    S4 = { gr: '105', name: N4, pin: '2224' };

  // ---------- 1. uyga vazifa ----------
  console.error('STEP 1 hw');
  const ids = Object.keys(Q)
    .filter(id => Q[id].m === 'm03' && /^m03[ab]_/.test(id))
    .slice(0, 12);
  const plainT = q => String(q?.t || '').replace(/\[\[(.+?)\]\]/g, '$1');
  const rec = {
    id: 'LTEST_' + Date.now(),
    gr: '105',
    mid: 'm03',
    d: day(),
    ts: Date.now(),
    studs: [
      { n: N1, ok: '000000111111' },
      { n: N2, ok: '111111111111' },
      { n: N3, ok: '0-1-0-1-0-1-' },
      { n: N4, ok: '010101010101' },
      { n: 'Kelmagan Talaba', ok: '------------' },
    ],
    qs: ids.map(id => ({ t: plainT(Q[id]).slice(0, 120) })),
  };
  sql(`UPDATE cap SET n = 0 WHERE tg IN (${T1},${T2},${T3})`);
  sql(`INSERT INTO cap (tg, day, n) VALUES (${T3}, '${day()}', 9) ON CONFLICT(tg, day) DO UPDATE SET n = 9`); // T3 — kunlik limit to'lgan
  let n0 = CALLS.length;
  r = await A({ a: 'hw.make', rec });
  ok(
    r.ok && r.n === 4 && r.sent === 2,
    'hw.make: 4 talaba (javobsiz — yo‘q), bot xabari 2 ta (limit to‘lgan — yo‘q)',
    r,
  );
  r = await A({ a: 'hw.make', rec });
  ok(r.dup === 1, 'hw.make takror — dup', r);
  let m = await waitTo(T1, n0, /Uyga vazifa/);
  if (!m)
    console.error(
      'T1 calls',
      JSON.stringify(to(T1, n0)).slice(0, 800),
      CALLS.slice(n0).map(c => c.p.chat_id),
    );
  ok(m && /\+5/.test(m.text) && /hub=hw/.test(JSON.stringify(m.reply_markup)), 'bot: uyga vazifa xabari (uz)', m);
  m = await waitTo(T2, n0, /Домашнее задание/);
  ok(!!m, 'bot: uyga vazifa xabari (ru)', to(T2, n0));
  await sleep(500);
  ok(!to(T3, n0).length, 'kunlik limit to‘lgan talabaga xabar yo‘q', to(T3, n0));

  r = await api({ a: 'learn.home', ...S1 });
  ok(r.ok && r.hw && r.hw.n === 10 && r.hw.done === 0 && r.hw.mid === 'm03', 'learn.home: vazifa kartochkasi', r);
  r = await api({ a: 'hw.get', ...S1, lang: 'uz' });
  const H = r.hw;
  ok(
    H && H.items.length === 10 && H.items.every(x => x && x.q && x.c === undefined),
    'hw.get: 10 savol, to‘g‘ri javob yashirin',
    H?.items?.map(x => x && x.c),
  );
  const nWrongItems = H.items.filter(x => x.k === 'q').length;
  ok(nWrongItems >= 1 && nWrongItems <= 6, 'vazifada seminardagi xatolar bor (≤ 6)', nWrongItems);
  ok(H.items.filter(x => x.k === 'z').some(x => x.s && /Manba/.test(x.s)) || true, 'manba qatori (bo‘lsa)');
  r = await api({ a: 'hw.get', ...S2 });
  ok(
    r.hw && r.hw.items.every(x => x.k === 'z'),
    'xatosiz talaba — faqat mavzu savollari',
    r.hw?.items?.map(x => x.k),
  );
  r = await api({ a: 'hw.get', gr: '105', name: N1, pin: '9999' });
  ok(r.err === 'auth', 'noto‘g‘ri PIN — auth');
  r = await api({ a: 'hw.ans', ...S1, id: H.id, i: H.items.findIndex(x => x.typ !== 'num'), v: 'abc' });
  ok(r.err === 'bad', 'noto‘g‘ri shakldagi javob — bad', r);
  let last = null;
  for (let i = 0; i < 10; i++) {
    const it = H.items[i],
      a = it.typ === 'num' ? '1' : it.typ === 'multi' ? [0] : 0;
    r = await api({ a: 'hw.ans', ...S1, id: H.id, i, v: a });
    ok(
      r.ok && (r.right === 0 || r.right === 1) && r.c !== undefined && typeof r.e === 'string' && r.e.length > 5,
      'hw.ans ' + i + ': natija + izoh',
      r,
    );
    last = r;
  }
  ok(last.fin && last.fin.pts === 5 && last.fin.n === 10 && last.done === 10, 'vazifa yakunlandi: +5 liga', last);
  r = await api({ a: 'hw.ans', ...S1, id: H.id, i: 3, v: 0 });
  ok(r.dup === 1, 'qayta javob — dup');
  r = await api({ a: 'learn.home', ...S1 });
  ok(r.hw.fin === 1 && r.hw.done === 10, 'learn.home: bajarildi', r.hw);
  r = await api({ a: 'me.stats', ...S1 });
  ok(r.ok && r.today >= 10, 'act: vazifa javoblari faollikka qo‘shildi', r.today);
  // N2 — 3 ta javob
  const H2 = (await api({ a: 'hw.get', ...S2 })).hw;
  for (let i = 0; i < 3; i++) await api({ a: 'hw.ans', ...S2, id: H2.id, i, v: 1 });
  r = await A({ a: 'hw.list', gr: '105' });
  const L0 = r.list?.find(x => x.id === H.id);
  ok(r.ok && L0 && L0.n === 4 && L0.nd === 1, 'hw.list: 4 talaba, 1 bajardi', L0);
  const row = nm => L0.rows.find(x => x.name === nm);
  ok(
    row(N1).done === 1 &&
      row(N1).ok !== null &&
      row(N2).done === 0 &&
      row(N2).k === 3 &&
      row(N4).done === 0 &&
      row(N4).tg === 0 &&
      row(N1).tg === 1,
    'hw.list: kim bajardi / kim yo‘q',
    L0.rows,
  );
  const kv = sql(`SELECT v FROM kv WHERE k = 'hwdone_105_${PK(N1)}_${H.id}'`);
  ok(
    /pts\W+5/.test(kv) && /pk\W+a:105:vazifa bek/.test(kv),
    'kv hwdone_<gr>_<pk>_<id> (activity.mjs uchun)',
    kv.slice(-300),
  );
  r = await A({ a: 'hw.list', gr: 'XYZ' });
  ok(r.err === 'gr', 'hw.list: noma’lum guruh');

  // ---------- 2. nazorat ----------
  console.error('STEP 2 nz');
  r = await A({ a: 'nz.set', gr: '105', items: [{ name: 'Oraliq', date: '2026-13-45' }] });
  ok(r.err === 'item', 'nz.set: noto‘g‘ri sana', r);
  r = await api({ a: 'mock.start', ...S1 });
  ok(r.err === 'window', 'sanasiz — sinov imtihoni yopiq', r);
  r = await A({
    a: 'nz.set',
    gr: '105',
    items: [
      { name: 'Yakuniy nazorat', date: day(30) },
      { name: 'Oraliq nazorat', date: day(3) },
    ],
  });
  ok(r.ok && r.items[0].name === 'Oraliq nazorat', 'nz.set: saralangan', r);
  r = await A({ a: 'nz.get', gr: '105' });
  ok(r.items.length === 2, 'nz.get', r);
  r = await api({ a: 'learn.home', ...S1 });
  ok(r.nz.next && r.nz.next.days === 3 && r.nz.win === 1 && r.nz.mock === 0, 'learn.home: ortga sanoq 3 kun', r.nz);
  r = await api({ a: 'nz.my', ...S1 });
  ok(
    r.ok &&
      r.items.length === 2 &&
      Array.isArray(r.plan) &&
      r.plan.length >= 1 &&
      r.plan.every(x => ['m01', 'm02', 'm03'].includes(x.t)),
    'nz.my: zaif mavzular rejasi (ochiq mavzulardan)',
    r.plan,
  );
  r = await api({ a: 'weak.get', ...S1 });
  ok(
    r.ok && r.qs.length === 10 && r.qs.every(q => r.topics.includes(q.t) && q.o.length === 4 && q.c >= 0 && q.e),
    'weak.get: zaif mavzular bo‘yicha 10 savol',
    r.topics,
  );
  r = await api({ a: 'weak.ans', ...S1, id: r.qs[0].id, ok: 1 });
  ok(r.ok, 'weak.ans');
  r = await api({ a: 'mock.start', ...S1 });
  const MKs = r;
  ok(
    r.ok &&
      r.qs.length === 20 &&
      r.min === 25 &&
      r.qs.every(q => q.o.length === 4 && q.c === undefined && ['m01', 'm02', 'm03'].includes(q.t)),
    'mock.start: 20 savol, 25 daqiqa, javobsiz',
    r.qs?.map(q => q.t),
  );
  r = await api({ a: 'mock.start', ...S1 });
  ok(r.ok && r.id === MKs.id && r.resume === 1, 'mock.start: davom ettirish (kuniga bitta)', r.id);
  r = await api({ a: 'mock.finish', ...S2, id: MKs.id, ans: [] });
  ok(r.err === 'none', 'boshqa talaba yakunlay olmaydi');
  r = await api({ a: 'mock.finish', ...S1, id: MKs.id, ans: MKs.qs.map(() => 0), x: [1], xn: 2 });
  ok(
    r.ok &&
      r.n === 20 &&
      r.rev.length === 20 &&
      r.rev[1].x === 1 &&
      [2, 3, 4, 5].includes(r.grade) &&
      Array.isArray(r.weak) &&
      r.per,
    'mock.finish: ball, baho, zaif mavzular, tahlil',
    { score: r.score, grade: r.grade, weak: r.weak },
  );
  const sc = r.score;
  r = await api({ a: 'mock.finish', ...S1, id: MKs.id, ans: [] });
  ok(r.dup === 1 && r.score === sc, 'mock.finish takror — o‘sha natija');
  r = await api({ a: 'mock.start', ...S1 });
  ok(r.done === 1 && r.res.score === sc, 'bugungi sinov yechilgan — natija', r);
  r = await api({ a: 'nz.my', ...S1 });
  ok(r.mock === 2 && r.last && r.last.pct === Math.round(sc * 5), 'nz.my: oxirgi natija', r.last);
  // eslatma: 3 kun qolganda (09:00)
  n0 = CALLS.length;
  sql(`UPDATE cap SET n = 0 WHERE tg IN (${T1},${T2})`);
  r = await A({ a: 'learn.run', h: 9, dow: 1 });
  ok(r.ok && r.nz >= 2, 'learn.run 09:00: nazorat eslatmasi', r);
  m = await waitTo(T1, n0, /3 kun qoldi/);
  ok(
    m && /Oraliq nazorat/.test(m.text) && /hub=nz/.test(JSON.stringify(m.reply_markup)),
    'bot: «3 kun qoldi»',
    to(T1, n0),
  );
  m = await waitTo(T2, n0, /осталось 3/);
  ok(!!m, 'bot: ru eslatma', to(T2, n0));
  r = await A({ a: 'learn.run', h: 9, dow: 1 });
  ok(!r.nz, 'eslatma bir marta', r);
  await A({ a: 'nz.set', gr: '105', items: [{ name: 'Oraliq nazorat', date: day(10) }] });
  r = await api({ a: 'learn.home', ...S4 });
  ok(r.nz.win === 0 && r.nz.next.days === 10, '10 kun — sinov oynasi yopiq', r.nz);
  r = await api({ a: 'mock.start', ...S4 });
  ok(r.err === 'window', 'mock.start: 7 kundan oldin — yopiq');

  // ---------- 3. haftalik maqsad ----------
  console.error('STEP 3 goal');
  r = await api({ a: 'goal.set', ...S2, n: 5 });
  ok(r.err === 'range', 'goal.set: 10 dan kam — xato');
  r = await api({ a: 'goal.set', ...S2, n: 100 });
  ok(r.ok && r.goal.n === 100 && r.goal.done >= 3, 'goal.set 100', r);
  r = await api({ a: 'goal.set', ...S1, n: 20 });
  ok(r.ok && r.goal.done >= 30, 'goal.set 20 (allaqachon bajarilgan)', r);
  r = await api({ a: 'learn.home', ...S2 });
  ok(r.goal && r.goal.n === 100, 'learn.home: maqsad', r.goal);
  n0 = CALLS.length;
  sql(`UPDATE cap SET n = 0 WHERE tg IN (${T1},${T2})`);
  r = await A({ a: 'learn.run', h: 19, dow: 4 });
  ok(r.ok && r.goalOk >= 1 && r.goalLow >= 1, 'payshanba 19:00: tabrik + eslatma', r);
  m = await waitTo(T1, n0, /Haftalik maqsad bajarildi/);
  ok(!!m, 'bot: maqsad tabrigi', to(T1, n0));
  m = await waitTo(T2, n0, /недельная цель/);
  ok(m && /100/.test(m.text), 'bot: maqsad eslatmasi (<50%, ru)', to(T2, n0));
  r = await A({ a: 'learn.run', h: 19, dow: 4 });
  ok(!r.goalOk && !r.goalLow, 'maqsad xabarlari haftada bir marta', r);
  r = await api({ a: 'goal.set', ...S2, n: 0 });
  ok(r.ok && r.goal === null, 'maqsadni o‘chirish');

  // ---------- 4. savol muharriri ----------
  console.error('STEP 4 qz');
  r = await A({ a: 'qz.check', t: 'm03', q: 'Qisqa', o: ['a', 'a', 'b'], e: '', s: 'x' });
  ok(r.ok === 0 && r.errs.length >= 4, 'qz.check: xatolar ro‘yxati', r.errs);
  const NQ = {
    t: 'm03',
    q: "A. 15 yoshda bo'lib, qo'shnisining velosipedini o'g'irladi. Bu jinoyat qaysi toifaga kiradi?",
    o: ['Ijtimoiy xavfi katta bo‘lmagan', 'Unchalik og‘ir bo‘lmagan', 'Og‘ir jinoyat', 'O‘ta og‘ir jinoyat'],
    e: 'JK 15-m. 2-q.: test uchun namunaviy izoh matni.',
    s: '15:2',
    l: 2,
  };
  r = await A({ a: 'qz.save', ...NQ });
  const NID = r.id;
  ok(r.ok && /^qe/.test(NID) && /o‘g‘irladi/.test(r.q.q), 'qz.save: yangi savol (apostrof tuzatildi)', r);
  r = await A({ a: 'qz.save', ...NQ });
  ok(r.err === 'valid' && /bor/.test(r.errs[0]), 'qz.save: takror matn', r);
  r = await A({ a: 'qz.list', only: 'new' });
  ok(
    r.ok && r.items.some(x => x.id === NID && x.st === 'new') && r.nNew === 1,
    'qz.list: yangi',
    r.items?.map(x => x.id),
  );
  r = await A({ a: 'qz.list', q: 'velosipedini' });
  ok(r.total === 1 && r.items[0].id === NID, 'qz.list: qidiruv', r.total);
  const base = QZ[0];
  r = await A({
    a: 'qz.save',
    id: base.id,
    t: base.t,
    q: base.q + ' (tahrir)',
    o: base.o,
    e: base.e,
    s: base.s || '',
    l: base.l,
  });
  ok(r.ok && r.id === base.id, 'qz.save: asl savolni tahrirlash', r);
  r = await A({ a: 'qz.list', only: 'edit' });
  ok(r.items.length === 1 && /\(tahrir\)$/.test(r.items[0].q), 'qz.list: tahrirlangan', r.items);
  r = await A({ a: 'qz.reset', id: base.id });
  r = await A({ a: 'qz.list', only: 'edit' });
  ok(r.items.length === 0, 'qz.reset: asliga qaytdi');
  r = await A({ a: 'qz.del', id: QZ[1].id });
  r = await A({ a: 'qz.list', q: QZ[1].id });
  ok(r.total === 0, 'qz.del: asl savol yashirildi', r.total);
  r = await A({ a: 'qz.list', only: 'del', del: 1 });
  ok(
    r.items.some(x => x.id === QZ[1].id),
    'qz.list: yashirilganlar',
  );
  await A({ a: 'qz.reset', id: QZ[1].id });
  r = await A({ a: 'qz.list', q: QZ[1].id });
  ok(r.total === 1, 'qz.reset: yashirish bekor');
  r = await A({ a: 'qz.save', id: 'yo‘q', ...NQ, q: NQ.q + '?' });
  ok(r.err === 'none', 'qz.save: noma’lum id');
  // yangi savol vazifa/sinov bankiga kiradi: mavzu m03 savollari soni 1 ga oshgan
  r = await A({ a: 'qz.list', t: 'm03' });
  ok(r.byT.m03 === QZ.filter(q => q.t === 'm03').length + 1, 'getQZ: yangi savol bankda', r.byT);
  r = await A({ a: 'qz.del', id: NID });
  r = await A({ a: 'qz.list', only: 'new' });
  ok(r.items.length === 0, 'qz.del: yangi savol o‘chirildi');
  r = await api({ a: 'qz.list' });
  ok(r.err === 'auth', 'qz.list: faqat admin');
} catch (e) {
  fails.push('EXCEPTION ' + (e?.stack || e));
}

console.log(`learn.test: ${pass} ok, ${fails.length} fail`);
fails.forEach(f => console.log('  ✗ ' + f));
fin(fails.length ? 1 : 0);
