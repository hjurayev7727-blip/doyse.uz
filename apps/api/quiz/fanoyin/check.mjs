// Sifat tekshiruvi: node quiz/fanoyin/check.mjs — ver/ dagi hamma fayl: son, uzunlik, kirill, «ma'ruza/darslik», takror, qiyinlik; namuna HTML va index
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const D = fileURLToPath(new URL('./', import.meta.url));
const want = { gt: 6, gj: [4, 4], gd: 8, ob: 10, oj: [3, 3, 3, 3], om: 5, ot: 10, qz: 15, sy: 15 };
const files = fs
    .readdirSync(D + (process.env.DIR || 'ver'))
    .filter(n => n.endsWith('.json'))
    .sort(),
  seen = new Map(),
  rows = [];
let bad = 0;
for (const n of files) {
  const v = JSON.parse(fs.readFileSync(D + (process.env.DIR || 'ver') + '/' + n, 'utf8')),
    x = v.set,
    id = n.replace('.json', ''),
    P = [];
  const cnt = {
    gt: x.games.tasnif.reduce((a, s) => a + s.cards.length, 0),
    gj: x.games.juft.map(s => s.pairs.length),
    gd: x.games.duel.length,
    ob: x.oyin.boron.length,
    oj: x.oyin.juft.map(s => s.pairs.length),
    om: x.oyin.mos.length,
    ot: x.oyin.tasnif.reduce((a, s) => a + s.cards.length, 0),
    qz: x.quiz.length,
    sy: x.syujet.qs.length,
  };
  for (const k in want)
    if (!['gd', 'ob', 'qz', 'sy'].includes(k) || cnt[k] < want[k] - 2)
      if (JSON.stringify(cnt[k]) !== JSON.stringify(want[k])) P.push(`son ${k}=${JSON.stringify(cnt[k])}`);
  const all = JSON.stringify(x);
  if (/[Ѐ-ӿ]/.test(all)) P.push('kirill');
  if (/ma.ruza(?!chi)|darslik/i.test(all)) P.push('ma’ruza/darslik so‘zi');
  for (const s of [...x.games.tasnif, ...x.oyin.tasnif])
    if (s.cards.some(c => c.c < 0 || c.c >= s.cats.length)) P.push('tasnif indeks');
  for (const q of x.quiz) if (q.c < 0 || q.c >= q.o.length) P.push('quiz indeks');
  for (const q of x.games.duel) if (q.c !== 0) P.push('duel c≠0');
  const L = [0, 0, 0, 0];
  x.quiz.forEach(q => {
    L[q.l]++;
  });
  if (L[1] < 3 || L[2] < 4 || L[3] < 3) P.push(`qiyinlik ${L.slice(1)}`);
  for (const q of [...x.games.duel, ...x.oyin.boron, ...x.quiz, ...x.syujet.qs]) {
    if (new Set(q.o).size !== q.o.length) P.push('variant takror: ' + q.q.slice(0, 40));
    const k = q.q.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (seen.has(k)) P.push(`takror (${seen.get(k)}): ${q.q.slice(0, 40)}`);
    else seen.set(k, id);
  }
  if (P.length) bad++;
  rows.push({ id, ok: v.ok, P });
  if (!process.env.DIR) execFileSync('node', [D + 'namuna.mjs', ...id.split('_')]);
}
for (const r of rows) console.log(r.id, r.P.length ? '✗ ' + r.P.join('; ') : '✓');
console.log(`${files.length} mavzu, muammoli: ${bad}`);
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fan o‘yinlari</title>
<style>body{background:#0B1020;color:#E8ECF8;font:15px system-ui;max-width:700px;margin:auto;padding:16px}a{color:#F5B83D}li{margin:4px 0}.b{color:#F87171}</style>
<h1>XOH · KH · FH — o‘yin to‘plamlari</h1><ul>${rows.map(r => `<li><a href="${r.id}.html">${r.id}</a> ${r.P.length ? `<span class="b">${r.P.join('; ')}</span>` : '✓'}</li>`).join('')}</ul>`;
fs.writeFileSync(D + 'namuna/index.html', html);
