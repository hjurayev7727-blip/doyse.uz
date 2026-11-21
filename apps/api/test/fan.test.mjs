// v12.3: ertalabki quiz 30 dan ko'p talabaga — QuizTimer DO orqali 30 tadan bo'laklab (Cloudflare ≤ 50 tashqi so'rov chegarasi)
// Oldindan: sh test/reset.sh; wrangler dev --local --test-scheduled --port 8787
import http from 'node:http';
import { execSync } from 'node:child_process';
const BASE = 'http://127.0.0.1:8787/api';
let pass = 0;
const fails = [];
const ok = (c, m, x) =>
  c ? pass++ : fails.push(m + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : ''));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async o =>
  (await fetch(BASE, { method: 'POST', body: JSON.stringify(o), headers: { 'Content-Type': 'text/plain' } })).json();
const CALLS = [];
let pid = 0;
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
    res.end(
      JSON.stringify({
        ok: true,
        result:
          method === 'sendPoll'
            ? { message_id: CALLS.length, poll: { id: 'F' + ++pid } }
            : { message_id: CALLS.length },
      }),
    );
  });
});
await new Promise(r => srv.listen(9911, '127.0.0.1', r));
const N = 70,
  rows = [];
for (let i = 0; i < N; i++)
  rows.push(`(${7000 + i}, 's', 'ok', 0, 'pk_fan_${i}', '105', 'uz', 'Fan ${i}', ${Date.now()})`);
execSync(
  'npx wrangler d1 execute doyse --local --command ' +
    JSON.stringify(`INSERT INTO tg_user (tg, r, st, blocked, pk, gr, lang, name, ts) VALUES ${rows.join(',')}`),
  { stdio: 'pipe' },
);
execSync(
  'npx wrangler d1 execute doyse --local --command ' +
    JSON.stringify(
      "INSERT OR IGNORE INTO mem (pk, tg, fan, gr, name, ts) SELECT pk, tg, 'jh', gr, name, ts FROM tg_user WHERE r = 's' AND pk IS NOT NULL",
    ),
  { stdio: 'pipe' },
); // v31: a'zolik (ko'chirishdan keyingi holat)
await sleep(1000);
const TOK = (await api({ a: 'login', pw: 'testparol1' })).tok;
const r = await api({ tok: TOK, a: 'engage.run', h: 8 });
ok(r.ok && /navbat: 70/.test(String(r.am)), '08:00 — DO navbatiga qo‘yildi', r);
for (let i = 0; i < 40 && CALLS.filter(c => c.method === 'sendPoll').length < N; i++) await sleep(500);
const polls = CALLS.filter(c => c.method === 'sendPoll'),
  who = new Set(polls.map(c => c.p.chat_id));
ok(who.size === N, 'hamma 70 talabaga yetdi', who.size);
ok(
  polls.every(c => /\n\n📚 Manba: JK|^[^📚]*$/u.test(c.p.question)),
  'savol + manba qatori',
);
const withSrc = polls.filter(c => c.p.question.includes('📚 Manba: JK')).length;
ok(withSrc > 0, 'manba qatori bor', withSrc);
// 09:00 — yetmaganlarga qayta urinish: 10 kishining qpoll yozuvi yo'q (yetmagan) deb faraz qilinadi
execSync(
  'npx wrangler d1 execute doyse --local --command ' +
    JSON.stringify('DELETE FROM qpoll WHERE tg BETWEEN 7000 AND 7009'),
  { stdio: 'pipe' },
);
await sleep(1000);
const n0 = CALLS.length;
const r9 = await api({ tok: TOK, a: 'engage.run', h: 9 });
await sleep(1500);
const re = CALLS.slice(n0)
  .filter(c => c.method === 'sendPoll')
  .map(c => c.p.chat_id);
ok(
  /10/.test(String(r9.am2)) && re.length === 10 && re.every(t => t >= 7000 && t <= 7009),
  '09:00 qayta urinish — faqat yetmagan 10 kishiga',
  { am2: r9.am2, n: re.length },
);
console.log(pass + " o'tdi, " + fails.length + ' xato');
fails.forEach(f => console.log(' ✗ ' + f));
srv.close();
process.exit(fails.length ? 1 : 0);
