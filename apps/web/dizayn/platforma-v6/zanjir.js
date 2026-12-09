/* zanjir.js — jonli zanjir xonasining doskasi (13.11 24-poll): bitta kod — butun dars; to'liq ekran sahna, yonida reyting, burchakda QR.
   Holat: live.state (mode 'chain'); qoidalar: src/zanjir.mjs; o'yinchi tomoni: oyin3core.js live3 (window.O3S.live); chizmalar: oyin4art.js.
   Ekran faqat bosqich (ph:st) o'zgarganda qayta quriladi; o'yin paytida ustunlar va reyting joyida yangilanadi (animatsiya uzilmaydi). */
const ZJ = { key: '', mute: 0, end: 0, rk: {}, rk0: {}, st: {}, seen: new Set() };
const ZTC = [
  ['Ayblov', '#E5484D'],
  ['Himoya', '#D9D4CB'],
  ['Yashil', '#10B981'],
  ['Binafsha', '#F28B9C'],
];
const ZPC = [
  '#F5B400',
  '#E5484D',
  '#D9D4CB',
  '#10B981',
  '#F28B9C',
  '#F97316',
  '#F5C451',
  '#EC4899',
  '#84CC16',
  '#7C776C',
  '#1DB884',
  '#F43F5E',
];
const ZI = p =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
let zjAC;
// ovoz faqat doskada (12-poll), o'chirish tugmasi bilan
function zjBeep(f, d = 0.12, ty = 'triangle') {
  if (ZJ.mute) return;
  try {
    zjAC = zjAC || new AudioContext();
    const o = zjAC.createOscillator(),
      g = zjAC.createGain();
    o.type = ty;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.12, zjAC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, zjAC.currentTime + d);
    o.connect(g).connect(zjAC.destination);
    o.start();
    o.stop(zjAC.currentTime + d);
  } catch {
    /* ovozsiz brauzer */
  }
}
const zjFan = () => {
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => zjBeep(f, 0.25), i * 140);
  });
};
const zjAcc = r => (r.ok + r.no ? Math.round((r.ok * 100) / (r.ok + r.no)) : 0);
const zjNm = k => window.O3S?.name(k) || k;
const zjCol = (s, r, i) => (s.teams ? ZTC[r.t || 0][1] : ZPC[i % ZPC.length]);
const zjCode = c => String(c).replace(/(\d{3})(\d{3})/, '$1 $2');
function zjEl() {
  let e = $('zj');
  if (!e) {
    e = document.createElement('div');
    e.id = 'zj';
    document.body.appendChild(e);
    document.documentElement.classList.add('zjlock');
  }
  return e;
}
function zjClose() {
  $('zj')?.remove();
  document.documentElement.classList.remove('zjlock');
  ZJ.key = '';
}
// ——— setka (4-poll 3): tepada ingichka sarlavha, o'rtada bitta katta sahna + bitta panel, pastda xizmat qatori ———
const zjPer = (n, m, z, l) => O3Art.per(n, m, z, l);
const zjHead = (sub, title, btn) =>
  `<header class="zjh"><div><small>${sub}</small><h1>${title}</h1></div><span class="zjsp"></span>${btn || ''}` +
  `<button class="zjib${ZJ.mute ? ' off' : ''}" data-zjmute title="Ovoz" aria-label="Ovoz">${ZI('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9a4 4 0 0 1 0 6"/>')}</button><button class="zjib" data-zjfs title="To‘liq ekran" aria-label="To‘liq ekran">${ZI('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}</button><button class="zjib" data-zjx title="Yopish" aria-label="Yopish">${ZI('<path d="M6 6l12 12M18 6 6 18"/>')}</button></header>`;
const zjQr = code =>
  `<div class="zjqr"><div class="zjqq" id="zjq"></div><div><small>doyse.uz → Jonli</small>${zjCode(code)}</div></div>`;
const zjFoot = (code, mid) => `<footer class="zjf">${zjQr(code)}<div class="zjfm">${mid || ''}</div></footer>`;
const zjSub = (s, t) => `${t}${s.gr ? ` · ${esc(s.gr)}-guruh` : ''}`;
const zjDelta = (r, i) => {
  const d = (ZJ.rk0[r.n] ?? i) - i;
  return d > 0 ? `<i class="zjdl u">+${d}</i>` : d < 0 ? `<i class="zjdl d">${d}</i>` : '';
};
// shohsupa — sud minbari: 3 → 2 → 1 ketma-ket chiqadi (kechikish CSS da)
const zjPod = (B, big, dl) =>
  `<div class="zjpod${big ? ' big' : ''}">${[1, 0, 2]
    .filter(k => B[k])
    .map(
      k =>
        `<div class="p${k}" style="--dl:${dl[k]}s">${zjPer(B[k].n, k ? 'togri' : 'golib', k ? (big ? 120 : 96) : big ? 170 : 128, !k)}<b>${esc(B[k].n)}${big ? '' : zjDelta(B[k], k)}</b><small>${B[k].s} ball</small><div class="zjbx">${k ? '' : O3Art.prop.scales()}<span>${k + 1}</span></div></div>`,
    )
    .join('')}</div>`;
const zjRows = B =>
  B.slice(0, 12)
    .map(
      (r, i) =>
        `<div class="zjr${i ? '' : ' zt'}" style="--y:${i}"><span>${i + 1}</span>${zjPer(r.n, 'salom', 28)}<b>${esc(r.n)}${zjDelta(r, i)}</b><b>${r.s}</b><u><i style="width:${zjAcc(r)}%"></i></u></div>`,
    )
    .join('');
const zjPanel = (title, body) => `<aside class="zjrk"><h3>${title}</h3>${body}</aside>`;
// bosqich almashganda parda yopilib ochiladi, o'rtada nom (4-poll 4: jonli o'tishlar)
function zjCut(e, label, icon, draw) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return draw();
  const c = document.createElement('div');
  c.className = 'zjcut';
  c.innerHTML = `<i></i><i></i><b>${icon || ''}<span>${label}</span></b>`;
  document.body.appendChild(c);
  setTimeout(draw, 430);
  setTimeout(() => c.remove(), 1700);
  zjBeep(330, 0.25, 'sine');
}

function zjLobby(e, s, code) {
  e.className = 'zj w-town';
  e.innerHTML =
    `<div class="o3bg">${O3Art.town()}</div>${zjHead(zjSub(s, `Jonli dars · ${s.chain.length} oʻyin`), esc(s.title))}` +
    `<div class="zjm lob"><section class="zjcard"><div class="zjqq" id="zjq"></div><div class="zjcd">${zjCode(code)}</div><ol class="zjst"><li>doyse.uz ni oching</li><li>«Jonli» ga kodni yozing yoki QR ni skanerlang</li><li>Bitta kod — butun dars</li></ol><button class="o3b o3lg" data-lnext>Boshlash</button></section>` +
    `<section class="zjplz"><h2><span id="zjjc">0</span> ishtirokchi</h2><div class="zjjl" id="zjjl"></div><p class="zjwt" id="zjwt">Ishtirokchilar shu maydonga yigʻiladi…</p></section></div>`;
  ZJ.seen = new Set();
}
function zjLobbyPatch(s) {
  const L = $('zjjl');
  if (!L) return;
  for (const r of s.board)
    if (!ZJ.seen.has(r.n)) {
      ZJ.seen.add(r.n);
      L.insertAdjacentHTML(
        'beforeend',
        `<div style="--i:${ZJ.seen.size}">${zjPer(r.n, 'salom', 74, 1)}<b>${esc(r.n)}</b></div>`,
      );
      zjBeep(500 + ZJ.seen.size * 30, 0.06);
    }
  $('zjjc').textContent = s.board.length;
  if (s.board.length) $('zjwt')?.remove();
}
function zjPlay(e, s, code) {
  const c = s.chain[s.st],
    sky = O3Art.world[c.k] === 'sky';
  e.className = 'zj w-' + O3Art.world[c.k];
  e.style.setProperty('--a', O3Art.col[c.k]);
  e.innerHTML =
    `<div class="o3bg">${O3Art.bg(c.k)}</div>${zjHead(zjSub(s, `${s.st + 1} / ${s.chain.length} · ${c.n} savol`), `<span class="zjgi">${O3Art.ic[c.k]}</span>${zjNm(c.k)}<small class="zjds">${esc(window.O3S?.kinds?.().find(t => t[0] === c.k)?.[3] || '')}</small>`, `<button class="o3b" data-lnext>${s.st + 1 < s.chain.length ? 'Keyingi oʻyin' : 'Yakunlash'}</button>`)}` +
    `<div class="zjm"><div class="zjs"><i class="zjfin">MARRA</i>${sky ? `<div class="zjtrn">${O3Art.loco}${[0, 1, 2].map(k => `<div class="o3cart" style="--c:${O3Art.pal[k]}"></div>`).join('')}</div>` : ''}<div id="zjsc" style="display:contents"></div><div class="zjfeed" id="zjfeed"></div></div>${zjPanel('Reyting · umumiy', '<div id="zjtm"></div><div class="zjrl" id="zjrl"></div>')}</div>` +
    zjFoot(code, '<span id="zjgt"></span><div class="zjgb"><i id="zjgi" style="width:0"></i></div>');
  ZJ.rk = {};
  ZJ.st = {};
  ZJ.rk0 = Object.fromEntries(s.board.map((r, i) => [r.n, i]));
}
function zjFeed(t) {
  const f = $('zjfeed');
  if (!f || f.children.length > 2) return;
  const d = document.createElement('div');
  d.innerHTML = t;
  f.appendChild(d);
  setTimeout(() => d.remove(), 3600);
}
function zjTeams(s) {
  if (!s.teams) return '';
  const T = ZTC.slice(0, s.teams).map(([n, c], t) => [
    n,
    c,
    s.board.filter(r => r.t === t).reduce((a, r) => a + r.s, 0),
  ]);
  const tilt =
    s.teams === 2
      ? Math.max(-14, Math.min(14, Math.round(((T[1][2] - T[0][2]) * 40) / Math.max(300, T[0][2] + T[1][2]))))
      : 0; // og'ir palla pastga
  return (
    (s.teams === 2 ? `<div class="zjsc"><i class="zjbeam" style="transform:rotate(${tilt}deg)"></i></div>` : '') +
    `<div class="zjtm">${T.map(([n, c, v]) => `<div style="--c:${c}">${n}<b>${v}</b></div>`).join('')}</div>`
  );
}
const zjAdd = (box, cls, n, html) => {
  const d = document.createElement('div');
  d.className = cls;
  d.dataset.n = n;
  d.innerHTML = html;
  box.appendChild(d);
  return d;
};
// reyting o'zgarishi: 2+ pog'ona ko'tarilish va 3/5 talik seriya — voqealar lentasiga
function zjNews(r, i, q) {
  const old = ZJ.rk[r.n];
  if (old != null && old - i >= 2) {
    q.classList.remove('zu');
    void q.offsetWidth;
    q.classList.add('zu');
    zjFeed(`<b>${esc(r.n)}</b> ${old - i} pogʻona koʻtarildi`);
  }
  if ((r.st === 3 || r.st === 5) && ZJ.st[r.n] !== r.st) zjFeed(`<b>${esc(r.n)}</b> — ${r.st} ta ketma-ket toʻgʻri`);
  ZJ.rk[r.n] = i;
  ZJ.st[r.n] = r.st;
}
function zjPlayPatch(s) {
  const sc = $('zjsc'),
    rl = $('zjrl');
  if (!sc || !rl) return;
  const c = s.chain[s.st],
    sky = O3Art.world[c.k] === 'sky',
    mx = Math.max(1, c.n * 125),
    B = s.board,
    by = n => x => x.dataset.n === n;
  $('zjgt').textContent = `${B.filter(r => r.d).length} / ${B.length} tugatdi`;
  $('zjgi').style.width = (B.length ? (B.filter(r => r.d).length * 100) / B.length : 0) + '%';
  $('zjtm').innerHTML = zjTeams(s);
  B.slice(0, 30).forEach((r, i) => {
    const p =
      [...sc.children].find(by(r.n)) ||
      zjAdd(
        sc,
        'zjp',
        r.n,
        `${sky ? '' : '<i class="zjtw"></i>'}<div class="zjav">${sky ? '<span class="zjbn"></span>' : ''}${zjPer(r.n, 'salom', 60)}</div><div class="zjnm"><b>${esc(r.n)}</b><i>0</i></div>`,
      );
    const q =
      [...rl.children].find(by(r.n)) ||
      zjAdd(rl, 'zjr', r.n, `<span></span>${zjPer(r.n, 'salom', 28)}<b>${esc(r.n)}</b><b>0</b><u><i></i></u>`);
    const av = p.querySelector('.zjav'),
      was = Number(p.dataset.v || 0);
    p.style.setProperty('--c', zjCol(s, r, i));
    p.style.setProperty('--h', Math.min(100, (r.ss / mx) * 100));
    p.classList.toggle('zd', !!r.d);
    p.querySelector('.zjnm i').textContent = r.ss;
    if (r.ss > was) {
      av.classList.remove('hop');
      void av.offsetWidth;
      av.classList.add('hop');
      zjBeep(700 + Math.min(r.st, 6) * 60, 0.05);
    }
    p.dataset.v = r.ss;
    if (sky) {
      const n = Math.min(5, r.st + 1),
        b = p.querySelector('.zjbn');
      if (Number(b.dataset.n) !== n) {
        b.dataset.n = n;
        b.innerHTML = O3Art.bunch(n);
      }
    }
    q.style.setProperty('--y', i);
    q.style.opacity = i > 11 ? 0 : 1;
    q.classList.toggle('zt', !i);
    q.children[0].textContent = i + 1;
    q.children[3].textContent = r.s;
    q.querySelector('u i').style.width = zjAcc(r) + '%';
    zjNews(r, i, q);
  });
}
function zjGap(e, s, code) {
  const B = s.board,
    nx = s.chain[s.st + 1],
    w = s.log[s.log.length - 1];
  e.className = 'zj w-town';
  e.innerHTML =
    `<div class="o3bg">${O3Art.town()}</div>${zjHead(zjSub(s, `${s.st + 1} / ${s.chain.length} tugadi${w?.w ? ` · ${zjNm(w.k)} gʻolibi: ${esc(w.w)}` : ''}`), 'Oraliq reyting', '<button class="o3b" data-lnext>Hozir boshlash</button>')}` +
    `<div class="zjm"><div class="zjstg">${zjPod(B, 0, [0.5, 0.9, 0.1])}</div>${zjPanel('Reyting', `<div class="zjrl">${zjRows(B)}</div>`)}</div>` +
    zjFoot(
      code,
      `<div class="zjnx"><span class="zjgi" style="--gc:${O3Art.col[nx.k]}">${O3Art.ic[nx.k]}</span><div><small>Keyingi oʻyin</small><b>${zjNm(nx.k)}</b></div><div class="zjcnt" id="zjcn"></div></div>`,
    );
  zjFan();
}
function zjEnd(e, s, code) {
  const B = s.board,
    ga = B.length ? Math.round(B.reduce((a, r) => a + zjAcc(r), 0) / B.length) : 0,
    lite = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cf = lite
    ? ''
    : Array.from(
        { length: 70 },
        (_, i) =>
          `<i class="zjcf" style="left:${(i * 37) % 100}%;background:${O3Art.pal[i % 5]};animation-duration:${3 + (i % 7) * 0.45}s;animation-delay:${2.4 - (i % 9) * 0.25}s"></i>`,
      ).join('');
  e.className = 'zj w-town';
  e.innerHTML =
    `<div class="o3bg">${O3Art.town()}${cf}</div>${zjHead(zjSub(s, `${s.chain.length} oʻyin · ${B.length} ishtirokchi`), 'Shohsupa')}` +
    `<div class="zjm end"><div class="zjstg">${B.length ? zjPod(B, 1, [1.1, 2.2, 0.2]) : '<p>Xonaga hech kim qoʻshilmadi.</p>'}</div>` +
    zjPanel(
      'Dars hisoboti',
      `<div class="zjrep"><div class="acc"><b>${ga}%</b><small>Guruh aniqligi</small></div>${s.log
        .filter(l => l.w)
        .map(
          l =>
            `<div><span class="zjgi" style="--gc:${O3Art.col[l.k]}">${O3Art.ic[l.k]}</span><small>${zjNm(l.k)} gʻolibi</small><b>${esc(l.w)}</b></div>`,
        )
        .join('')}` +
        `<div class="hard"><small>Eng qiyin savollar</small>${(s.hard || []).map(x => `<p>${esc(x.q)} <b>${x.n} xato</b></p>`).join('') || '<p>Xato yoʻq</p>'}</div>${s.gr ? '<p class="zjnote">Natija guruh jurnaliga yozildi.</p>' : ''}</div>`,
    ) +
    `</div>${zjFoot(code, '')}`;
  [392, 440, 523].forEach((f, k) => {
    setTimeout(() => zjBeep(f, 0.3), [200, 1100, 2200][k]);
  });
  setTimeout(zjFan, 2500);
}
const zjPatch = s => {
  if (s.ph === 'lobby') zjLobbyPatch(s);
  else if (s.ph === 'play') zjPlayPatch(s);
};
// liveTick (ustoz.js) zanjir xonasida shu yerga keladi
// biome-ignore lint/correctness/noUnusedVariables: ustoz.js dagi liveTick chaqiradi (fayllar bitta skriptga yig'iladi)
function zjTick(s, w, L) {
  if (s.ph === 'end') clearInterval(LVT);
  if (!L.host) return window.O3S.live(s, L);
  if (!w.dataset.zj) {
    w.dataset.zj = 1;
    w.innerHTML = '<p class="sub2">Doska ochiq.</p>';
  }
  const e = zjEl(),
    key = s.ph + ':' + s.st;
  if (s.ph === 'gap') ZJ.end = Date.now() + s.left;
  if (ZJ.key !== key) {
    const first = !ZJ.key,
      c = s.chain[s.st],
      draw = () => {
        ({ lobby: zjLobby, play: zjPlay, gap: zjGap, end: zjEnd })[s.ph](e, s, L.code);
        if ($('zjq')) qrIn('zjq', `https://doyse.uz/#/live/${L.code}`);
        zjPatch(s);
      };
    ZJ.key = key;
    if (first) draw();
    else
      zjCut(
        e,
        { play: zjNm(c.k), gap: 'Oraliq reyting', end: 'Shohsupa', lobby: '' }[s.ph],
        s.ph === 'play' ? O3Art.ic[c.k] : '',
        draw,
      );
    return;
  }
  zjPatch(s);
}
setInterval(() => {
  const c = $('zjcn');
  if (!c) return;
  const n = Math.max(0, Math.ceil((ZJ.end - Date.now()) / 1000));
  if (c.textContent !== String(n)) {
    c.textContent = n;
    if (n <= 5 && n > 0) zjBeep(660, 0.08);
  }
}, 250);
addEventListener('hashchange', () => {
  if (!onR(/#\/live\//)) zjClose();
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-zjmute],[data-zjfs],[data-zjx]');
  if (!t) return;
  if ('zjmute' in t.dataset) {
    ZJ.mute = !ZJ.mute;
    t.classList.toggle('off', !!ZJ.mute);
    return;
  }
  if ('zjfs' in t.dataset) {
    if (document.fullscreenElement) document.exitFullscreen();
    else $('zj')?.requestFullscreen?.();
    return;
  }
  zjClose();
  clearInterval(LVT);
  const bk = window.STU_BACK;
  window.STU_BACK = '';
  location.hash = bk || '#/kashf'; // dars efiridan ochilgan xona — efirga qaytadi (studiya.js)
});
