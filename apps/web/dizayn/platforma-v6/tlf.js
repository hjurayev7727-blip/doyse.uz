/* ---------- 15.11.2026: TELEFONSIZ DARS (12-poll; namuna DOYSE/TELEFONSIZ-NAMUNA-1511.html).
   Doskaning oʻzida ishlaydi — talabaga telefon, QR va internet kerak emas: jamoalar oʻyini (2–6 jamoa, navbat bilan), ism gʻildiragi,
   guruhlarga boʻlish, taymer va ball, davomat (jurnalga: web.dars.att). Roʻyxat — guruh xonasidan (STU14.room) yoki ustoz yozgan ismlar.
   Oʻyin natijasi saqlanmaydi (faqat jamoa bali, doskada). Kirish: studiya bosh sahifasi va guruh xonasi (data-tlf).
   Klasslar «tlf-» prefiksi bilan; «oʻyin» U+02BB bilan — build «mashq»ga almashtirmaydi. ---------- */
{
const A = window.O3Art, I = (d, s = 22) => ic2(d, s);
const TC = ['#F5B400', '#4C8DFF', '#3CC47C', '#FF6B6B', '#A78BFA', '#FF9F45'], TN = ['Advokatlar', 'Prokurorlar', 'Sudyalar', 'Tergovchilar', 'Notariuslar', 'Ekspertlar'];
const IC = { play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', fs: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  snd: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 010 7"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9l5 6M21 9l-5 6"/>',
  wheel: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/>', grp: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c0-3.5 2.7-6 6-6s6 2.5 6 6M15 14.5c3 0 6 1.8 6 5.5"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>', check: '<path d="M4 12.5l5 5L20 6.5"/>' };
const S = { c: '', nom: '', names: [], teams: null, sc: [], n: 3, mute: false, att: new Set() };
const P = { q: 8, oral: 0, steal: 1, sec: 30, f: '', set: '' };
const W = { pool: [], rot: 0, last: '', norep: 1, busy: false }, T = { left: 180, set: 180, run: false, end: false };
let G = null, tk = 0, cur = null, ret = null, AC = null;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuf = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const split = n => { const t = Array.from({ length: n }, () => []); shuf(S.names).forEach((x, i) => t[i % n].push(x)); S.teams = t; S.n = n; S.sc = t.map(() => 0); };
const need = () => { if (!S.teams) split(clamp(S.n, 2, Math.min(6, S.names.length))); };
const maxN = () => Math.min(6, S.names.length);
const manual = () => { try { return JSON.parse(sget('tlf_names') || '[]'); } catch { return []; } };
function beep(f = 660, d = 0.14) { if (S.mute) return;
  try { AC = AC || new AudioContext(); const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; o.connect(g); g.connect(AC.destination);
    g.gain.setValueAtTime(0.15, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + d); o.start(); o.stop(AC.currentTime + d); } catch { /* ovozsiz ham ishlaydi */ } }
function setRoster(c, nom, names) { Object.assign(S, { c, nom, names: [...new Set(names.map(x => String(x || '').trim()).filter(Boolean))], teams: null, att: new Set() }); sset('tlf_c', c); }
const load = id => window.STU14.room(id).then(R => { if (!R?.rows) { toast('Guruh ochilmadi.'); return false; } setRoster(id, R.nom || window.STU14.cls().find(c => c.id === id)?.nom || 'Guruh', R.rows.map(r => r.name)); return true; });

/* ----- qobiq ----- */
const act = (a, v) => `data-tlf="${a}"${v == null ? '' : ` data-v="${esc(v)}"`}`;
const B = (cls, attr, h) => `<button class="stu-b ${cls.split(' ').filter(Boolean).map(x => `stu-${x}`).join(' ')}" ${attr}>${h}</button>`;
const seg = (k, v, opts) => `<span class="tlf-seg">${opts.map(([x, l]) => `<button class="${x === v ? 'tlf-on' : ''}" ${act('set', `${k}|${x}`)}>${l}</button>`).join('')}</span>`;
const stp = (a, v) => `<span class="tlf-stp">${B('wh sm', `${act(a, -1)} aria-label="Kamaytirish"`, '−')}<b>${v}</b>${B('wh sm', `${act(a, 1)} aria-label="Koʻpaytirish"`, '+')}</span>`;
const per = (i, mood, s = 46) => A.per(TN[i], mood, s);
const box = () => { let e = document.getElementById('tlf'); if (!e) { e = document.createElement('div'); e.id = 'tlf'; e.className = 'tlf'; e.hidden = true; document.body.appendChild(e); } return e; };
function show(title, body, fn) { clearInterval(tk); cur = fn; const e = box();
  e.innerHTML = `<div class="tlf-bar"><h2>${title}</h2><button class="tlf-ros" ${act('ros')}>${I(IC.grp, 18)}${esc(S.nom || 'Roʻyxat')} · ${S.names.length}</button><span class="tlf-sp"></span>${B('wh sm', `${act('mute')} aria-label="Ovoz"`, I(S.mute ? IC.mute : IC.snd))}${B('wh sm tlf-fs', `${act('fs')} aria-label="Toʻliq ekran"`, I(IC.fs))}${B('nv sm', `${act('x')} aria-label="Yopish"`, I(IC.x))}</div><div class="tlf-bd">${body}</div>`;
  e.hidden = false; document.documentElement.classList.add('tlf-open'); }
function close() { clearInterval(tk); G = null; T.run = false; cur = null; box().hidden = true; box().innerHTML = ''; document.documentElement.classList.remove('tlf-open'); if (document.fullscreenElement) document.exitFullscreen(); }
function open(t, cid) { ret = TOOLS[t]; const id = cid || S.c || sget('tlf_c') || window.STU14.cls()[0]?.id || 'm';
  if (id === S.c && S.names.length > 1) return ret();
  if (id !== 'm') return load(id).then(ok => (ok && S.names.length > 1 ? ret() : rosR()));
  setRoster('m', 'Oʻz roʻyxatim', manual()); return S.names.length > 1 ? ret() : rosR(); }

/* ----- roʻyxat: guruh yoki ustoz yozgan ismlar ----- */
function rosR() { const C = window.STU14.cls();
  show('Roʻyxat', `<div class="tlf-card tlf-ctr">${S.names.length < 2 ? '<p class="tlf-mu">Kamida 2 ta ism kerak. Guruhni tanlang yoki ismlarni yozing.</p>' : ''}
    ${C.length ? `<div class="tlf-fld"><span>Guruh</span><span class="tlf-seg">${C.map(c => `<button class="${c.id === S.c ? 'tlf-on' : ''}" ${act('rosc', c.id)}>${esc(c.nom)}</button>`).join('')}</span></div>` : ''}
    <label class="tlf-lb">Oʻz roʻyxatim — har qatorda bitta ism<textarea id="tlf-ta" rows="8">${esc((S.c === 'm' ? S.names : manual()).join('\n'))}</textarea></label>
    <div class="tlf-fld">${B('', act('rosm'), 'Shu roʻyxat bilan')}${S.names.length > 1 ? B('wh', act('rosb'), 'Ortga') : ''}</div></div>`, rosR); }

/* ----- telefonsiz oʻyin ----- */
const quizOf = set => (TPK[set]?.games || []).find(g => g.type === 'quiz')?.id || '';
function gSetup() { G = null; need(); const F = fans7(); P.f = P.f || TPK[P.set]?.fan || F[0]?.id || ''; const L = TP.filter(t => t.fan === P.f && quizOf(t.k));
  show('Telefonsiz oʻyin', `<div class="tlf-card tlf-ctr">
    <div class="tlf-fld"><span>Jamoalar</span>${stp('pn', S.n)}</div><div class="tlf-fld"><span>Savollar</span>${stp('pq', P.q)}</div>
    <div class="tlf-fld"><span>Savol</span>${seg('oral', P.oral, [[0, 'Ekranda'], [1, 'Ustoz ogʻzaki soʻraydi']])}</div>
    ${P.oral ? '' : `<div class="tlf-fld"><span>Fan</span><span class="tlf-seg">${F.map(f => `<button class="${f.id === P.f ? 'tlf-on' : ''}" ${act('pf', f.id)}>${esc(f.n)}</button>`).join('')}</span></div>
    <div class="tlf-tl">${L.map(t => `<button class="${t.k === P.set ? 'tlf-on' : ''}" ${act('pset', t.k)}>${esc(t.title)}</button>`).join('') || '<p class="tlf-mu">Bu fanda savollar hali yoʻq.</p>'}</div>`}
    <div class="tlf-fld"><span>Xato javobda</span>${seg('steal', P.steal, [[1, 'Keyingi jamoa oladi'], [0, 'Javob koʻrsatiladi']])}</div>
    <div class="tlf-fld"><span>Vaqt</span>${seg('sec', P.sec, [[20, '20 s'], [30, '30 s'], [45, '45 s'], [0, 'Cheksiz']])}</div>
    <div class="tlf-chips">${S.teams.map((t, i) => `<span class="tlf-chip" style="background:${TC[i]}55">${TN[i]} · ${t.length}</span>`).join('')}</div>
    <div>${B('lg', act('go'), `${I(IC.play)}Boshlash`)}</div></div>`, gSetup); }
function gStart() {
  const run = qs => { if (!qs.length) return toast('Bu mavzuda savollar topilmadi.'); S.sc = S.teams.map(() => 0);
    G = { i: 0, qs, turn: 0, stolen: false, done: false, res: '', off: [], pick: -1, who: '', left: P.sec }; gR(); gTimer(); };
  if (P.oral) return run(Array.from({ length: P.q }, () => ({ o: [], c: 1 })));
  if (!quizOf(P.set)) return toast('Avval mavzuni tanlang.');
  fetch(`/api?action=oyin&id=${quizOf(P.set)}`).then(r => r.json()).then(r => run(shuf((r?.items || []).filter(x => x?.q && Array.isArray(x.o))).slice(0, P.q)), () => toast('Savollar yuklanmadi.')); }
function gTimer() { clearInterval(tk); G.left = P.sec; if (!P.sec) return;
  tk = setInterval(() => { if (!G || G.done) return; G.left--; const e = document.getElementById('tlf-tm'); if (e) { e.textContent = G.left; e.classList.toggle('tlf-hot', G.left <= 5); }
    if (G.left <= 5 && G.left > 0) beep(440, 0.06); if (G.left <= 0) gAns(-1); }, 1000); }
function gAns(i) { if (!G || G.done) return; const ok = i === G.qs[G.i].c; G.pick = i; G.who = '';
  if (ok) { S.sc[G.turn] += G.stolen ? 50 : 100; G.done = true; G.res = 'ok'; beep(880, 0.2); }
  else if (P.steal && !G.stolen) { if (i >= 0) G.off.push(i); G.stolen = true; G.turn = (G.turn + 1) % S.n; beep(220, 0.25); gTimer(); }
  else { G.done = true; G.res = 'no'; beep(220, 0.25); }
  gR(); }
function gNext() { if (!G?.done) return; if (++G.i >= G.qs.length) return gEnd();
  Object.assign(G, { turn: G.i % S.n, stolen: false, done: false, res: '', off: [], pick: -1, who: '' }); gR(); gTimer(); }
function gBody(q) { const L = 'ABCDEF', cls = i => G.done ? (i === q.c ? 'tlf-ok' : i === G.pick ? 'tlf-no' : 'tlf-off') : G.off.includes(i) ? 'tlf-off' : '';
  if (P.oral) return `<div class="tlf-orl"><p class="tlf-qt">${G.done ? (G.res === 'ok' ? 'Toʻgʻri!' : 'Xato') : 'Ustoz savolni ogʻzaki soʻraydi'}</p>${G.done ? '' : `<div>${B('gr lg', act('ans', 1), `${I(IC.check)}Toʻgʻri`)}${B('lg tlf-rd', act('ans', 0), `${I(IC.x)}Xato`)}</div>`}</div>`;
  return `<p class="tlf-qt">${esc(q.q)}</p>${G.done && q.e ? `<p class="tlf-mu">${esc(q.e)}</p>` : ''}<div class="tlf-an${G.done ? ' tlf-lock' : ''}">${q.o.map((o, i) => `<button class="${cls(i)}" ${act('ans', i)}><i>${L[i] || i + 1}</i>${esc(o)}</button>`).join('')}</div>`; }
function gR() { const q = G.qs[G.i], max = Math.ceil(G.qs.length / S.n) * 100;
  show(`${TN[G.turn]} navbati`, `<div class="tlf-gm"><div class="tlf-card tlf-qc">
    <div class="tlf-top"><span class="tlf-chip">${G.i + 1} / ${G.qs.length}</span>${G.stolen && !G.done ? '<span class="tlf-chip tlf-warn">Imkoniyat oʻtdi · 50 ball</span>' : ''}${G.who ? `<span class="tlf-who">${esc(G.who)}</span>` : ''}${P.sec ? `<span class="tlf-tm" id="tlf-tm">${G.left}</span>` : ''}</div>
    ${gBody(q)}
    <div class="tlf-nx">${G.done ? `<b>${G.res === 'ok' ? `${TN[G.turn]}: +${G.stolen ? 50 : 100}` : 'Ball berilmadi'}</b><span class="tlf-sp"></span>${B('lg', act('next'), G.i + 1 < G.qs.length ? 'Keyingi savol' : 'Natijalar')}` : B('wh sm', act('who'), `${I(IC.wheel, 18)}Kim javob beradi?`)}</div></div>
    <div class="tlf-card tlf-tp">${S.teams.map((t, i) => `<div class="tlf-tr${i === G.turn && !G.done ? ' tlf-on' : ''}" style="--c:${TC[i]}">${per(i, i === G.turn ? 'oylayapti' : 'salom')}<div><b>${TN[i]}</b><small>${t.length} talaba</small></div><span class="tlf-s">${S.sc[i]}</span><div class="tlf-trk"><i style="width:${Math.min(100, S.sc[i] / max * 100)}%"></i></div></div>`).join('')}</div></div>`, gR); }
function gEnd() { clearInterval(tk); const r = S.teams.map((_, i) => i).sort((a, b) => S.sc[b] - S.sc[a]);
  const col = (i, h, p) => i === undefined ? '' : `<div>${per(i, p === 1 ? 'golib' : 'togri', 74)}<b>${TN[i]}</b><span class="tlf-chip">${S.sc[i]} ball</span><span class="tlf-blk" style="--c:${TC[i]};height:${h}px">${p}</span></div>`;
  G = null; beep(660, 0.15); setTimeout(() => beep(990, 0.3), 160);
  show('Natijalar', `<div class="tlf-pod"><h2>${TN[r[0]]} gʻolib!</h2><div class="tlf-pd">${col(r[1], 110, 2)}${col(r[0], 160, 1)}${col(r[2], 76, 3)}</div>
    <div class="tlf-chips">${r.slice(3).map((i, k) => `<span class="tlf-chip">${k + 4}. ${TN[i]} · ${S.sc[i]}</span>`).join('')}</div><div class="tlf-fld">${B('lg', act('open', 'game'), 'Yana oʻynash')}${B('wh lg', act('x'), 'Yopish')}</div></div>`, null); }

/* ----- ism gʻildiragi ----- */
function wOpen() { Object.assign(W, { pool: [...S.names], last: '', rot: 0, busy: false }); wR(); }
function wSvg() { const n = W.pool.length, a = 2 * Math.PI / n, pt = (t, r) => [100 + r * Math.sin(t), 100 - r * Math.cos(t)];
  if (n === 1) return `<circle cx="100" cy="100" r="96" fill="${TC[0]}" stroke="#0B1B3A" stroke-width="2"/><text x="100" y="60" text-anchor="middle" font-size="12" font-weight="800">${esc(W.pool[0])}</text>`;
  return W.pool.map((nm, i) => { const [x1, y1] = pt(i * a, 96), [x2, y2] = pt((i + 1) * a, 96), d = (i + 0.5) * a * 180 / Math.PI;
    return `<path d="M100 100L${x1} ${y1}A96 96 0 0 1 ${x2} ${y2}Z" fill="${TC[i % 6]}" stroke="#0B1B3A" stroke-width="1.5"/><text transform="rotate(${d - 90} 100 100)" x="188" y="103.5" text-anchor="end" font-size="${n > 24 ? 5 : n > 12 ? 8 : 11}" font-weight="800" fill="#0B1B3A">${esc(String(nm).slice(0, 16))}</text>`; }).join(''); }
function wR() { show('Ism gʻildiragi', `<div class="tlf-whl"><div class="tlf-wb"><span class="tlf-pin"></span><svg class="tlf-wl" id="tlf-wl" viewBox="0 0 200 200" style="transform:rotate(${W.rot}deg)">${wSvg()}<circle cx="100" cy="100" r="13" fill="#fff" stroke="#0B1B3A" stroke-width="3"/></svg></div>
    <div class="tlf-wr"><div class="tlf-card tlf-pick" id="tlf-pick">${esc(W.last) || 'Kim javob beradi?'}</div>${B('lg', act('spin'), `${I(IC.wheel)}Aylantirish`)}<div>${seg('norep', W.norep, [[1, 'Takrorlanmasin'], [0, 'Takrorlansin']])}</div><span class="tlf-chip">Gʻildirakda ${W.pool.length} ta ism</span></div></div>`, wR); }
function wSpin() { if (W.busy) return; if (!W.pool.length) { W.pool = [...S.names]; W.rot = 0; wR(); }
  const n = W.pool.length, i = Math.floor(Math.random() * n), el = document.getElementById('tlf-wl');
  W.rot = Math.ceil(W.rot / 360) * 360 + 1800 + 360 - (i + 0.5) * 360 / n; W.busy = true; el.getBoundingClientRect(); el.style.transform = `rotate(${W.rot}deg)`;
  const fin = () => { if (!W.busy || cur !== wR) return; W.busy = false; W.last = W.pool[i]; beep(880, 0.25);
    if (W.norep) { W.pool.splice(i, 1); W.rot = 0; wR(); } else document.getElementById('tlf-pick').textContent = W.last; };
  el.addEventListener('transitionend', fin, { once: true }); setTimeout(fin, 4300); }   // reduced-motion'da transitionend kelmaydi

/* ----- guruhlarga boʻlish ----- */
function grR() { need();
  show('Guruhlarga boʻlish', `<div class="tlf-fld"><span>Jamoalar soni</span>${stp('gn', S.n)}${B('wh', act('mix'), 'Qayta aralashtirish')}<span class="tlf-sp"></span>${B('', act('open', 'game'), `${I(IC.play)}Shu jamoalar bilan oʻyin`)}</div>
    <div class="tlf-cols">${S.teams.map((t, i) => `<div class="tlf-card tlf-col" style="--c:${TC[i]}"><div class="tlf-h">${per(i, 'salom', 34)}${TN[i]}</div><ol>${t.map(n => `<li>${esc(n)}</li>`).join('')}</ol></div>`).join('')}</div>`, grR); }

/* ----- taymer va ball ----- */
const mm = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
function tR() { need();
  show('Taymer va ball', `<div class="tlf-tmr"><div class="tlf-big${T.end ? ' tlf-end' : ''}" id="tlf-big">${mm(T.left)}</div><div>${seg('tset', T.set, [[60, '1 daqiqa'], [180, '3 daqiqa'], [300, '5 daqiqa'], [600, '10 daqiqa']])}</div>
    <div class="tlf-fld">${B('lg', act('trun'), T.run ? 'Pauza' : 'Boshlash')}${B('wh lg', act('trst'), 'Qayta')}</div>
    <div class="tlf-scs">${S.teams.map((_, i) => `<div class="tlf-card tlf-sc" style="--c:${TC[i]}"><b>${TN[i]}</b><span class="tlf-n">${S.sc[i]}</span><div>${B('wh sm', `${act('pt', `${i}|-1`)} aria-label="Ball ayirish"`, '−')}${B('sm', `${act('pt', `${i}|1`)} aria-label="Ball qoʻshish"`, '+')}</div></div>`).join('')}</div></div>`, tR);
  if (T.run) tk = setInterval(() => { T.left--; const e = document.getElementById('tlf-big'); if (e) e.textContent = mm(T.left);
    if (T.left <= 0) { T.run = false; T.end = true; for (const d of [0, 300, 600]) setTimeout(() => beep(880, 0.25), d); tR(); } }, 1000); }

/* ----- davomat: talaba oʻz ismini bosadi; «Jurnalga yozish» — web.dars.att (faqat guruh roʻyxatida) ----- */
function dR() { show(`Davomat · ${S.att.size} / ${S.names.length}`, `<div class="tlf-fld"><b>Ismingizni bosing</b><span class="tlf-sp"></span>${B('wh', act('aall'), 'Hammasi keldi')}${B('', act('asave'), `${I(IC.check)}Jurnalga yozish`)}</div>
    <div class="tlf-att">${S.names.map((n, i) => `<button class="tlf-at${S.att.has(n) ? ' tlf-in' : ''}" ${act('at', i)}>${esc(n)}<small>${S.att.has(n) ? 'Keldi' : 'Belgilanmagan'}</small></button>`).join('')}</div>`, dR); }
function attSave() { if (S.c === 'm') return toast('Bu roʻyxat guruhga bogʻlanmagan — jurnalga yozilmaydi.');
  api({ a: 'web.dars.att', token: SES, c: S.c, names: [...S.att] }).then(r => { if (!r.ok) return toast(['role', 'auth', 'noust'].includes(r.err) ? 'Namuna rejimida saqlanmaydi.' : 'Saqlanmadi. Qayta urinib koʻring.');
    window.STU14.reroom(S.c); toast(`Jurnalga yozildi: ${r.n} talaba keldi`); }); }

/* ----- amallar ----- */
const TOOLS = { game: gSetup, wheel: wOpen, grp: grR, timer: tR, att: dR };
const ACT = {
  open: v => { const [t, c] = String(v).split('|'); open(t, c); },
  x: close, fs: () => { if (document.fullscreenElement) document.exitFullscreen(); else box().requestFullscreen?.(); }, mute: () => { S.mute = !S.mute; cur?.(); },
  ros: () => { if (G) return toast('Oʻyin paytida roʻyxat almashtirilmaydi.'); ret = cur || ret; rosR(); }, rosb: () => (ret || close)(),
  rosc: v => load(v).then(ok => (ok && S.names.length > 1 ? (ret || rosR)() : rosR())),
  rosm: () => { const n = [...new Set(document.getElementById('tlf-ta').value.split('\n').map(x => x.trim()).filter(Boolean))].slice(0, 60); if (n.length < 2) return toast('Kamida 2 ta ism kerak.'); sset('tlf_names', JSON.stringify(n)); setRoster('m', 'Oʻz roʻyxatim', n); (ret || rosR)(); },
  set: v => { const [k, x] = v.split('|'), n = +x;
    if (k === 'norep') { W.norep = n; if (!n) { W.pool = [...S.names]; W.rot = 0; } return wR(); }
    if (k === 'tset') { Object.assign(T, { set: n, left: n, run: false, end: false }); return tR(); }
    P[k] = n; gSetup(); },
  pn: v => { split(clamp(S.n + +v, 2, maxN())); gSetup(); }, pq: v => { P.q = clamp(P.q + +v, 4, 20); gSetup(); }, pf: v => { P.f = v; P.set = ''; gSetup(); }, pset: v => { P.set = v; gSetup(); },
  gn: v => { split(clamp(S.n + +v, 2, maxN())); grR(); }, mix: () => { split(S.n); grR(); },
  go: gStart, next: gNext, spin: wSpin, ans: v => gAns(+v),
  who: () => { const t = S.teams[G.turn]; G.who = t[Math.floor(Math.random() * t.length)]; beep(700, 0.1); gR(); },
  trun: () => { if (T.left <= 0) T.left = T.set; T.end = false; T.run = !T.run; tR(); }, trst: () => { Object.assign(T, { left: T.set, run: false, end: false }); tR(); },
  pt: v => { const [i, d] = v.split('|').map(Number); S.sc[i] = Math.max(0, S.sc[i] + d); tR(); },
  at: v => { const n = S.names[+v]; if (S.att.has(n)) S.att.delete(n); else { S.att.add(n); beep(760, 0.08); } dR(); },
  aall: () => { for (const n of S.names) S.att.add(n); dR(); }, asave: attSave
};
document.addEventListener('click', e => { const el = e.target.closest('[data-tlf]'); if (!el) return; const f = ACT[el.dataset.tlf]; if (f) { e.preventDefault(); f(el.dataset.v, el); } });
document.addEventListener('keydown', e => { if (!G || box().hidden) return; const k = e.key.toLowerCase(), i = '1234'.includes(k) ? '1234'.indexOf(k) : 'abcd'.indexOf(k);
  if (G.done && (k === ' ' || k === 'enter')) { e.preventDefault(); gNext(); } else if (!G.done && !P.oral && k.length === 1 && i >= 0 && i < G.qs[G.i].o.length && !G.off.includes(i)) gAns(i); });
window.addEventListener('hashchange', () => { if (!box().hidden) close(); });

/* ----- kirish nuqtalari (studiya.js): bosh sahifa kartalari va guruh xonasi tugmalari ----- */
const CARD = [['game', 'play', '#F5B400', 'Telefonsiz oʻyin', '2–6 jamoa, navbat bilan'], ['wheel', 'wheel', '#A78BFA', 'Ism gʻildiragi', 'Kim javob beradi?'], ['grp', 'grp', '#4C8DFF', 'Guruhlarga boʻlish', 'Bir bosishda teng jamoalar'],
  ['timer', 'clock', '#FF9F45', 'Taymer va ball', 'Sanoq soati, jamoa bali'], ['att', 'check', '#3CC47C', 'Davomat', 'Talaba ismini oʻzi bosadi']];
window.TLF = {
  tiles: () => `<div class="tlf-tiles">${CARD.map(([t, ic, c, h, p]) => `<button class="stu-card stu-hv tlf-tl1" ${act('open', t)}><span class="tlf-i" style="--c:${c}">${I(IC[ic], 28)}</span><b>${h}</b><small>${p}</small></button>`).join('')}</div>`,
  tools: id => CARD.filter(x => ['game', 'wheel', 'att'].includes(x[0])).map(([t, , , h]) => B('sm wh', act('open', `${t}|${id}`), h)).join('')
};
}
