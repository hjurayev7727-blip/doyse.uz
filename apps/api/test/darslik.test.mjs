// 13.10 (docs/QARORLAR-DARSLIK.md): «📘 Darslik testi» — src/darslik_data.mjs banki + dars.start (src/modes.mjs).
// O'z serverini ishga tushiradi: wrangler dev --port 8798, soxta Telegram — 9913.  Ishga tushirish: node test/darslik.test.mjs
import http from 'node:http';
import { execSync, spawn } from 'node:child_process';
import { DQ, DK } from '../src/darslik_data.mjs';
import { QZ } from '../src/quiz_data.mjs';

const ROOT = decodeURIComponent(new URL('..', import.meta.url).pathname),
  PORT = 8798,
  TGP = 9913,
  BASE = `http://127.0.0.1:${PORT}/api`;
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
      if (i > 6) throw e;
      await sleep(1000);
    }
  }
}; // d1 execute paytida server qisqa qayta yuklanadi
const api = async o =>
  (await rf(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const sql = q =>
  execSync('npx wrangler d1 execute doyse --local --command ' + JSON.stringify(q.replace(/\s+/g, ' ')), {
    cwd: ROOT,
    stdio: 'pipe',
  }).toString();

// ---------- 0. bank (server kerak emas) ----------
const SRC =
  /^Rustambayev M\.X\., Nurmuhammedova G\.B\. "Jinoyat huquqi" – 2026\. [IVX]+ BOB\. .+\. \d+-§\. .+\. \d+-bet(; JK .+)?$/;
const T10 = Array.from({ length: 10 }, (_, i) => 'm' + String(i + 1).padStart(2, '0'));
ok(DQ.length >= 300, 'DQ: kamida 300 savol', DQ.length);
for (const t of T10)
  ok(DQ.filter(q => q.t === t).length >= 25, 'har mavzuda ≥ 25 savol: ' + t, DQ.filter(q => q.t === t).length);
ok(
  DQ.every(q => T10.includes(q.t)),
  'faqat m01–m10',
);
ok(
  DQ.every(q => q.o.length === 4 && new Set(q.o).size === 4 && q.q && q.e),
  '4 xil variant, q va e bor',
  DQ.find(q => !(q.o.length === 4 && new Set(q.o).size === 4 && q.q && q.e)),
);
ok(
  DQ.every(q => SRC.test(q.s)),
  'manba formati (bob · § · bet [; JK])',
  DQ.filter(q => !SRC.test(q.s))
    .slice(0, 3)
    .map(q => q.s),
);
ok(
  DK.every(k => SRC.test(k.s) && k.f && k.bk),
  'kartochka: f, javob, manba',
  DK.find(k => !(SRC.test(k.s) && k.f && k.bk)),
);
ok(new Set(DQ.map(q => q.id)).size === DQ.length, 'id takrorlanmaydi');
const old = new Set(QZ.map(q => q.q.toLowerCase()));
ok(
  DQ.every(q => !old.has(q.q.toLowerCase())),
  'eski QZ bilan aynan takror yo‘q',
);
ok(
  DQ.every(q => !/[Ѐ-ӿ]/.test(q.q + q.o.join('') + q.e)),
  'kirill harfi yo‘q',
);

// ---------- server ----------
const tgSrv = http.createServer((req, res) => {
  req.resume();
  req.on('end', () => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end('{"ok":true,"result":{"message_id":1}}');
  });
});
await new Promise(r => tgSrv.listen(TGP, '127.0.0.1', r));
const up = async () => {
  try {
    return (await fetch(BASE + '?action=ping')).ok;
  } catch {
    return false;
  }
};
const wr = spawn(
  'npx',
  [
    'wrangler',
    'dev',
    '--local',
    '--port',
    String(PORT),
    '--inspector-port',
    '9340',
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
const fin = code => {
  try {
    process.kill(-wr.pid, 'SIGTERM');
  } catch {}
  tgSrv.close();
  process.exit(code);
};
try {
  if (!(await up())) {
    console.error(log.slice(-3000));
    throw new Error('wrangler dev ishga tushmadi');
  }
  const N = 'Darslik Test',
    PK = 'a:105:' + N.toLowerCase(),
    S1 = { gr: '105', name: N, pin: '2291' };
  sql(
    `DELETE FROM kv WHERE k LIKE 'fu_%${PK}' OR k LIKE 'sn_${PK}%' OR k = 'np_${PK}'; DELETE FROM prog WHERE k = '${PK}';`,
  );
  let r = await api({ a: 'prog.save', ...S1, blob: { v: 6, ts: Date.now(), xp: 0, prog6: {}, mist6: {} } });
  ok(r.ok, 'profil', r);
  r = await api({ a: 'dars.start', ...S1, mid: 'm05' });
  ok(r.ok && r.qs.length === 10 && r.qs.every(q => q.t === 'm05'), 'dars.start m05: 10 savol', r);
  ok(
    r.qs?.every(q => q.c >= 0 && q.c < 4 && /^\(Manba: Rustambayev/.test(q.s)),
    'to‘g‘ri indeks va «(Manba: …)» qatori',
    r.qs?.[0],
  );
  ok(
    r.qs?.every(q => DQ.find(x => x.id === q.id)?.o[0] === q.o[q.c]),
    'aralashtirilgan variantda c to‘g‘ri javobga ishora qiladi',
  );
  r = await api({ a: 'dars.start', ...S1, mid: 'm05' });
  ok(r.err === 'limit', 'bepul: kuniga 1 marta', r);
  r = await api({ a: 'dars.start', ...S1, mid: 'm12' });
  ok(r.err === 'topic', 'm12 — darslik testi yo‘q', r);
  r = await api({ a: 'dars.start', gr: '105', name: N, pin: '0000', mid: 'm01' });
  ok(r.err === 'auth', 'noto‘g‘ri PIN — auth', r);
  // ---------- 13.10 Quiz bandi (QARORLAR-QUIZ-NURPAY 1–8) ----------
  const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok,
    A = o => api({ tok: TOK, ...o });
  r = await A({
    a: 'ses.open',
    gr: '104',
    mid: 'm05',
    plan: [
      { k: 'a', n: 4 },
      { k: 'Q', n: 12, ts: ['m05', 'm06'] },
      { k: 'b', n: 3, ts: ['m01', 'm02'] },
    ],
  });
  ok(
    r.ok && r.plan?.a === 'Q' && r.stages.a.length === 24 && r.stages.a.every(id => id.startsWith('dq_')),
    'Quiz — 1-band, 2 mavzu × 12 = 24 savol',
    r.plan,
  );
  ok(
    r.stages.a && new Set(r.stages.a.map(id => DQ.find(q => 'dq_' + q.id === id)?.t)).size === 2,
    'Quiz: ikkala mavzudan savol',
  );
  const QR = r.room;
  r = await A({ a: 'ses.open', gr: '104', mid: 'm05', plan: 'auto' });
  ok(r.ok && r.plan?.a === 'Q', 'avto reja ham Quiz bilan boshlanadi', r.plan);
  r = await A({ a: 'ses.open', gr: '104', mid: 'm05', plan: [{ k: 'Q', n: 3 }] });
  ok(r.ok && r.stages.a.length === 10, 'Quiz: har mavzudan kamida 10', r.stages?.a?.length);
  r = await A({
    a: 'ses.open',
    gr: '104',
    mid: 'm05',
    plan: [
      { k: 'N', n: 8 },
      { k: 'M', n: 1 },
    ],
  });
  ok(r.ok && Object.values(r.plan || {}).includes('N'), 'NurPay bobi bandi', r.plan);
  // ---------- NurPay o'yini ----------
  r = await api({ a: 'np.home', ...S1 });
  ok(r.ok && r.ch.length === 15 && r.next === 'm01' && r.chars.length >= 5, 'np.home: 15 bob, qahramonlar', r);
  r = await api({ a: 'np.start', ...S1, mid: 'm02' });
  ok(r.err === 'lock', 'np: 2-bob 1-bobsiz yopiq', r);
  r = await api({ a: 'np.start', ...S1, mid: 'm01' });
  ok(
    r.ok && r.qs.length >= 8 && r.intro && r.qs.every(q => q.o.length === 4 && q.c >= 0),
    'np.start: kirish + 8–10 savol',
    r,
  );
  r = await api({ a: 'np.done', ...S1, mid: 'm01', ok: 7 });
  ok(r.ok && r.next === 'm02' && r.done === 1, 'np.done: keyingi bob ochiladi', r);
  // ---------- Quiz vazifasi (QARORLAR-QUIZ-NURPAY 33, 35–37) ----------
  r = await A({ a: 'qvz.new', gr: '105', ts: ['m05', 'm06'], n: 10, until: Date.now() + 864e5 });
  ok(r.ok && r.item.ts.length === 2, 'qvz.new', r);
  const QV = r.item?.id;
  r = await A({ a: 'qvz.new', gr: '105', ts: ['m05'], n: 10, until: Date.now() - 1 });
  ok(r.err === 'until', 'qvz.new: o‘tgan muddat — xato', r);
  r = await api({ a: 'qvz.my', ...S1 });
  ok(r.ok && r.list.some(v => v.id === QV && v.total === 20 && v.best === null), 'qvz.my: vazifa ko‘rinadi', r);
  r = await api({ a: 'qvz.start', ...S1, id: QV });
  ok(
    r.ok && r.qs.length === 20 && r.qs.every(q => q.sec >= 15 && q.sec <= 75 && /^\(Manba: /.test(q.s)),
    'qvz.start: 20 savol, vaqt, manba',
    r.qs?.[0],
  );
  r = await api({ a: 'qvz.done', ...S1, id: QV, ok: 12 });
  ok(r.ok && r.best === 12 && r.tries === 1, 'qvz.done: 1-urinish', r);
  r = await api({ a: 'qvz.done', ...S1, id: QV, ok: 9 });
  ok(r.ok && r.best === 12 && r.tries === 2 && !r.nb, 'qvz.done: eng yaxshisi qoladi', r);
  r = await A({ a: 'qvz.list', gr: '105' });
  ok(
    r.ok && r.list.find(v => v.id === QV)?.rows.some(x => x.best === 12 && x.tries === 2),
    'qvz.list: ustoz natijani ko‘radi',
    r,
  );
  // ---------- Moslashtirish ----------
  r = await api({ a: 'mos.get', ...S1, mid: 'm07' });
  ok(
    (r.ok && r.sets.length >= 1 && r.sets.every(s => s.l.length === 4 && s.c.length === 4)) || r.err === 'limit',
    'mos.get: 4 juftlik to‘plamlar',
    r,
  );
} catch (e) {
  fails.push('XATO: ' + e.stack);
  console.error(log.slice(-1500));
}
console.log(`darslik: ${pass} ✓, ${fails.length} ✗`);
fails.forEach(f => {
  console.log('✗ ' + f);
});
fin(fails.length ? 1 : 0);
