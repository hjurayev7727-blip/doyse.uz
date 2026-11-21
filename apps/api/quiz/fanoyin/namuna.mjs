// Namuna sahifasi: node quiz/fanoyin/namuna.mjs <fan> <tNN> → quiz/fanoyin/namuna/<fan>_<tNN>.html (ver bo'lsa ver, aks holda gen)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const D = fileURLToPath(new URL('./', import.meta.url));
const [f, t] = process.argv.slice(2);
const vp = D + `ver/${f}_${t}.json`,
  v = fs.existsSync(vp) ? JSON.parse(fs.readFileSync(vp, 'utf8')) : null;
const x = v ? v.set : JSON.parse(fs.readFileSync(D + `gen/${f}_${t}.json`, 'utf8'));
const h = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const src = s => (s ? `<div class="src">📚 Manba: ${h(s)}</div>` : '');
const opts = (o, c) =>
  `<ol class="o">${o.map((a, i) => `<li class="${i === c ? 'ok' : ''}">${h(a)}</li>`).join('')}</ol>`;
const qa = (q, c, n) =>
  `<div class="card"><div class="q"><b>${n}.</b> ${h(q.q)}</div>${opts(q.o, c)}<div class="e">${h(q.e)}</div>${src(q.s)}</div>`;
const tasnif = L =>
  L.map(
    s => `<div class="card"><div class="q"><b>${h(s.title)}</b></div><div class="cats">${s.cats.map((c, i) => `<span>${i + 1}. ${h(c)}</span>`).join('')}</div>
  ${s.cards.map(k => `<div class="tc"><div>${h(k.t)}</div><div class="ans">→ ${h(s.cats[k.c])}</div><div class="e">${h(k.e)}</div>${src(k.s)}</div>`).join('')}</div>`,
  ).join('');
const juft = L =>
  L.map(
    s =>
      `<div class="card"><div class="q"><b>${h(s.title)}</b></div><table>${s.pairs.map(p => `<tr><td>${h(p[0])}</td><td>↔</td><td>${h(p[1])}</td></tr>`).join('')}</table>${s.e ? `<div class="e">${h(s.e)}</div>` : ''}${src(s.s)}</div>`,
  ).join('');
const LV = ['', 'oson', 'o‘rta', 'qiyin'],
  K = { mc: 'test', tn: 'to‘g‘ri/noto‘g‘ri', kz: 'kazus' };
const lv = x.quiz.reduce((a, q) => (a[q.l]++, a), [0, 0, 0, 0]);
const sy = x.syujet;
const sec = (id, ic, n, body) => `<section id="${id}"><h2>${ic} ${n}</h2>${body}</section>`;
const html = `<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${f.toUpperCase()} ${t} o‘yinlar</title>
<style>:root{--bg:#0B1020;--c:#141B33;--t:#E8ECF8;--m:#9AA6C8;--g:#F5B83D;--ok:#1F9D6B}
body{margin:0;background:var(--bg);color:var(--t);font:15px/1.5 system-ui,sans-serif}main{max-width:820px;margin:auto;padding:16px}
h1{color:var(--g);font-size:22px}h2{border-bottom:1px solid #2A3560;padding-bottom:6px;margin-top:32px}
nav a{color:var(--m);margin-right:10px;font-size:13px}.card{background:var(--c);border-radius:12px;padding:12px 14px;margin:10px 0}
.o{margin:6px 0;padding-left:22px}.o li.ok{color:#6EE7B7;font-weight:600}.e{color:var(--m);font-size:13px;margin-top:4px}
.src{color:var(--g);font-size:12px;margin-top:4px}.cats span{display:inline-block;background:#24305A;border-radius:8px;padding:2px 8px;margin:2px;font-size:13px}
.tc{border-top:1px dashed #2A3560;padding:8px 0}.ans{color:#6EE7B7;font-size:13px}table{width:100%;border-collapse:collapse}td{padding:4px;border-bottom:1px solid #222B4D;vertical-align:top}
.tag{font-size:11px;color:var(--m);margin-right:6px}.intro{font-style:italic;color:#C9D2EE}.why{background:#2A1F0B;color:#F8D9A0;padding:10px;border-radius:10px;font-size:13px;white-space:pre-wrap}</style></head><body><main>
<h1>${f.toUpperCase()} · ${t} — o‘yinlar namunasi</h1>
<div class="e">Hajm: JH ning yarmi · Opus yozdi${v ? ', Opus tekshirdi' : ' (tekshiruv hali yo‘q)'} · Quiz qiyinligi: oson ${lv[1]} / o‘rta ${lv[2]} / qiyin ${lv[3]}</div>
${v ? `<div class="why"><b>Tekshiruv:</b> ${v.ok ? 'o‘zgarishsiz' : h(v.why)}</div>` : ''}
<nav><a href="#gt">Tasnif</a><a href="#gj">Juftlash</a><a href="#gd">Duel</a><a href="#ob">Bo‘ron</a><a href="#oj">Juftlash 2</a><a href="#om">Moslashtirish</a><a href="#ot">Tasnif 2</a><a href="#qz">Quiz</a><a href="#sy">Syujet</a></nav>
${sec('gt', '🗂', `Tasnif (${x.games.tasnif.reduce((n, s) => n + s.cards.length, 0)} karta)`, tasnif(x.games.tasnif))}
${sec('gj', '🔗', `Juftlash (${x.games.juft.length}×4)`, juft(x.games.juft))}
${sec('gd', '⚔', `Duel (${x.games.duel.length})`, x.games.duel.map((q, i) => qa(q, q.c, i + 1)).join(''))}
${sec('ob', '⚡', `Bo‘ron (${x.oyin.boron.length})`, x.oyin.boron.map((q, i) => qa(q, 0, i + 1)).join(''))}
${sec('oj', '🔗', `Juftlash — bir ekran (${x.oyin.juft.length}×3)`, juft(x.oyin.juft))}
${sec('om', '🧩', `Moslashtirish (${x.oyin.mos.length})`, `<div class="card"><table>${x.oyin.mos.map(p => `<tr><td><b>${h(p.a)}</b></td><td>${h(p.b)}${p.s ? `<div class="src">${h(p.s)}</div>` : ''}</td></tr>`).join('')}</table></div>`)}
${sec('ot', '🗂', `Tasnif 2 (${x.oyin.tasnif.reduce((n, s) => n + s.cards.length, 0)} karta)`, tasnif(x.oyin.tasnif))}
${sec('qz', '📝', `Quiz / Blits (${x.quiz.length})`, x.quiz.map((q, i) => qa({ ...q, q: q.q }, q.c, `${i + 1}<span class="tag"> ${K[q.k]} · ${LV[q.l]}</span>`)).join(''))}
${sec(
  'sy',
  '🕵',
  `Syujet: ${h(sy.title)} — ${h(sy.nom)}`,
  `<div class="card"><b>Qahramonlar:</b>${sy.chars.map(c => `<div class="e"><b>${h(c.kod)}</b> ${h(c.ism)} — ${h(c.rol)}</div>`).join('')}</div>
  <div class="card intro">${h(sy.intro)}</div>${sy.qs.map((q, i) => qa(q, 0, i + 1)).join('')}<div class="card intro">${h(sy.outro)}</div>`,
)}
</main></body></html>`;
fs.mkdirSync(D + 'namuna', { recursive: true });
fs.writeFileSync(D + `namuna/${f}_${t}.html`, html);
console.log('namuna', D + `namuna/${f}_${t}.html`);
