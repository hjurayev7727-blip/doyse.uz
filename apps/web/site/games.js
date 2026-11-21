/* DOYSE fan o'yinlari va «dunyolari» (10.10, docs/QARORLAR-OYINLAR.md, namuna dizayn/fanlar/oyinlar.html). Server: src/games.mjs (fg.home / fg.start / fg.done / fg.top).
   Arena fanlari: fon va emblema (kasb dunyosi), Tayyorlov tepasida kasb unvoni kartasi + 3 o'yin (nomi bilan, Premium), Profil (v30 uslubida, fan nomi to'g'ri).
   O'yin ekrani — o'z oynasi (#fgOv), javoblar serverda baholanadi; natija: ⭐, XP, haftalik o'rin, nishon, keyin izoh va manbalar. */
(function () {
  const st = document.createElement('style');
  st.textContent =
    /* dunyolar (fon + emblema) */
    'body.fgw #home,body.fgw #mashq,body.fgw #stat{position:relative}' +
    'body.w-xoh{--fgbg:radial-gradient(circle at 18% 12%,#EFEFED 0,transparent 38%),radial-gradient(circle at 85% 70%,#E8E7E4 0,transparent 45%),#F5F5F4}' +
    'body.w-kh{--fgbg:repeating-linear-gradient(0deg,#F3F2F1 0,#F3F2F1 28px,#E8E7E5 29px)}' +
    'body.w-fh{--fgbg:linear-gradient(180deg,#FBF8F1,#F3EEE2)}' +
    'body.w-mh{--fgbg:repeating-linear-gradient(90deg,transparent 0 31px,#FDE6D2 31px 32px),repeating-linear-gradient(0deg,#FFF7EF 0 31px,#FDE6D2 31px 32px)}' +
    'body.w-mol{--fgbg:linear-gradient(160deg,#EFFBF5,#F4F4F2)}body.w-mul{--fgbg:linear-gradient(170deg,#F5FBEA,#EEF6E0)}body.w-dhn{--fgbg:linear-gradient(180deg,#EEF8F7,#F1F0EE)}' +
    'body.fgw,body.fgw #app{background:var(--fgbg)!important;background-attachment:fixed!important}' +
    '#fgEmb{position:fixed;right:-34px;top:70px;font-size:210px;opacity:.06;transform:rotate(-12deg);pointer-events:none;z-index:0}' +
    /* kasb unvoni */
    '.fgRk{margin:4px 0 14px;border-radius:22px;padding:16px;color:#fff;background:linear-gradient(135deg,var(--dh),var(--dh2));box-shadow:0 5px 0 var(--dhd);position:relative;overflow:hidden}' +
    '.fgRk small{font-size:11px;letter-spacing:1.5px;font-weight:800;opacity:.85;text-transform:uppercase}.fgRk b{display:block;font-weight:900;font-size:22px;margin:2px 0}' +
    '.fgRk .ln{display:flex;gap:4px;margin-top:10px}.fgRk .ln span{flex:1;height:6px;border-radius:6px;background:rgba(255,255,255,.3)}.fgRk .ln span.on{background:#fff}.fgRk .nx{font-size:12px;margin-top:6px;opacity:.92}' +
    /* o'yin kartalari */
    '.fgC{display:flex;gap:14px;align-items:center;background:#fff;border-radius:22px;padding:14px;margin-bottom:12px;border:2px solid var(--line);box-shadow:0 5px 0 var(--line);cursor:pointer;position:relative}' +
    '.fgC:active{transform:translateY(3px);box-shadow:0 2px 0 var(--line)}.fgC .ic{width:56px;height:56px;border-radius:18px;display:grid;place-items:center;font-size:29px;flex:none;color:#fff;background:linear-gradient(135deg,var(--dh),var(--dh2))}' +
    '.fgC.sig{border-color:var(--dh);box-shadow:0 5px 0 var(--dhd)}.fgC.sig .ic{width:64px;height:64px;font-size:33px}.fgC b{font-weight:900;font-size:16.5px;display:block}.fgC small{color:var(--dim);font-size:12.5px;line-height:1.35;display:block}' +
    '.fgC .mt{display:flex;gap:8px;margin-top:5px;font-size:12px;font-weight:700;color:var(--dim)}.fgC .st{color:#F5B83D;letter-spacing:1px}.fgC .lk{position:absolute;right:12px;top:10px;font-size:11px;font-weight:800;background:#FFF4DA;color:#9A6400;border-radius:99px;padding:3px 8px}' +
    /* o'yin oynasi */
    '#fgOv{position:fixed;inset:0;z-index:105;color:#fff;display:flex;flex-direction:column;padding:calc(16px + env(safe-area-inset-top)) 18px calc(18px + env(safe-area-inset-bottom));background:linear-gradient(160deg,var(--dh),var(--dh2));transform:translateY(100%);transition:transform .3s cubic-bezier(.2,.9,.3,1);overflow-y:auto}' +
    '#fgOv.on{transform:none}#fgOv .gh{display:flex;justify-content:space-between;align-items:center;font-weight:800}#fgOv .gh button{width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.18);color:#fff;font-size:17px;cursor:pointer}' +
    '#fgOv .fg_gbar{height:7px;border-radius:7px;background:rgba(255,255,255,.2);margin:12px 0}#fgOv .fg_gbar b{display:block;height:100%;border-radius:7px;background:#fff;transition:width .3s}#fgOv .fg_gt{font-size:12px;font-weight:800;opacity:.85}' +
    "#fgOv .fg_gq{font:600 19px/1.38 'Source Serif 4',Georgia,serif;margin:8px 0 14px}" +
    '#fgOv .fg_opt{display:block;width:100%;text-align:left;border:0;border-radius:16px;padding:14px;margin:0 0 9px;font-weight:600;font-size:15px;background:rgba(255,255,255,.14);color:#fff;cursor:pointer;font-family:inherit}' +
    '#fgOv .fg_opt.ok{background:#22C55E}#fgOv .fg_opt.no{background:#E5484D}' +
    '#fgOv .fg_ev{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.14);border-radius:16px;padding:13px;margin-bottom:9px;cursor:pointer;font-weight:700;font-size:14.5px}' +
    '#fgOv .fg_ev .n{width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.2);display:grid;place-items:center;font-weight:900;flex:none}#fgOv .fg_ev.on .n{background:#fff;color:var(--dhd)}#fgOv .fg_ev.ok{background:#22C55E}#fgOv .fg_ev.no{background:#E5484D}#fgOv .fg_ev .y{margin-left:auto;font-weight:900}' +
    "#fgOv .fg_card{width:100%;min-height:220px;border-radius:24px;background:#fff;color:var(--txt);padding:22px;display:flex;flex-direction:column;justify-content:center;text-align:center;font:600 19px/1.4 'Source Serif 4',serif;box-shadow:0 18px 40px rgba(0,0,0,.25);transition:transform .22s,opacity .22s;margin:auto 0 16px}" +
    '#fgOv .fg_swb{display:flex;gap:12px}#fgOv .fg_swb button{flex:1;border:0;border-radius:18px;padding:18px 8px;font-weight:900;font-size:15.5px;cursor:pointer;color:#fff;font-family:inherit}' +
    '#fgOv .fg_cats{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:auto}#fgOv .fg_cats button{border:2px dashed rgba(255,255,255,.5);background:rgba(255,255,255,.1);color:#fff;border-radius:16px;padding:14px 8px;font-weight:800;font-size:13.5px;cursor:pointer;min-height:64px;font-family:inherit}' +
    '#fgOv .fg_cats button.ok{background:#22C55E;border-style:solid}#fgOv .fg_cats button.no{background:#E5484D;border-style:solid}' +
    "#fgOv .fg_item{background:#fff;color:var(--txt);border-radius:20px;padding:20px;text-align:center;font:600 18px/1.4 'Source Serif 4',serif;margin:18px 0;box-shadow:0 12px 30px rgba(0,0,0,.2)}" +
    '#fgOv .fg_pairs{display:grid;grid-template-columns:1fr 1fr;gap:8px}#fgOv .fg_pairs button{border:0;border-radius:14px;padding:11px 8px;font-weight:700;font-size:12.5px;line-height:1.3;background:rgba(255,255,255,.14);color:#fff;cursor:pointer;min-height:56px;font-family:inherit}' +
    '#fgOv .fg_pairs button.sel{background:#fff;color:var(--dhd)}#fgOv .fg_pairs button.done{background:#22C55E;opacity:.75}#fgOv .fg_pairs button.no{background:#E5484D}' +
    '#fgOv .fg_bets{display:flex;gap:8px;margin:6px 0 14px}#fgOv .fg_bets button{flex:1;border:2px solid rgba(255,255,255,.4);background:transparent;color:#fff;border-radius:14px;padding:11px 4px;font-weight:900;font-size:15px;cursor:pointer;font-family:inherit}#fgOv .fg_bets button.on{background:#fff;color:var(--dhd)}' +
    '#fgOv .fg_chips{display:flex;flex-wrap:wrap;gap:8px}#fgOv .fg_chips button{border:2px solid rgba(255,255,255,.4);background:rgba(255,255,255,.08);color:#fff;border-radius:99px;padding:10px 14px;font-weight:700;font-size:13.5px;cursor:pointer;font-family:inherit;text-align:left}' +
    '#fgOv .fg_chips button.on{background:#fff;color:var(--dhd)}#fgOv .fg_chips button.ok{background:#22C55E;border-color:#22C55E;color:#fff}#fgOv .fg_chips button.no{background:#E5484D;border-color:#E5484D;color:#fff}#fgOv .fg_chips button.miss{border-color:#86EFAC;border-style:dashed}' +
    '#fgOv .fg_num{display:flex;gap:10px;align-items:center;margin:10px 0}#fgOv .fg_num input{flex:1;min-width:0;border:0;border-radius:16px;padding:16px;font-weight:900;font-size:26px;text-align:center}#fgOv .fg_num span{font-weight:800;font-size:16px}' +
    '#fgOv .fg_kp{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:auto}#fgOv .fg_kp button{border:0;border-radius:14px;padding:15px;font-weight:900;font-size:20px;background:rgba(255,255,255,.15);color:#fff;cursor:pointer;font-family:inherit}' +
    '#fgOv .fg_go{display:block;width:100%;border:0;border-radius:18px;padding:16px;font-weight:900;font-size:16px;background:#fff;color:var(--dhd);cursor:pointer;margin-top:12px;box-shadow:0 5px 0 rgba(0,0,0,.25);font-family:inherit}' +
    '#fgOv .fg_go.fg_gh2{background:transparent;color:#fff;box-shadow:none;border:2px solid rgba(255,255,255,.5)}' +
    '#fgOv .fg_fb{border-radius:16px;padding:12px 14px;margin-top:10px;font-size:13.5px;line-height:1.45;background:rgba(255,255,255,.14)}' +
    '#fgOv .fg_res{display:flex;flex-direction:column;align-items:center;text-align:center;padding-top:20px}#fgOv .fg_res .s{font-size:50px;letter-spacing:6px}#fgOv .fg_res h2{font-weight:900;font-size:30px;margin:10px 0 4px}#fgOv .fg_res p{margin:4px 0;opacity:.92}' +
    '#fgOv .fg_bdg{margin-top:14px;background:rgba(255,255,255,.18);border-radius:16px;padding:12px 16px;font-weight:800}#fgOv .fg_lot{background:rgba(255,255,255,.12);border:2px dashed rgba(255,255,255,.4);border-radius:18px;padding:12px;margin-bottom:10px;text-align:center;font-weight:800}#fgOv .fg_lot b{font-weight:900;font-size:26px;display:block}' +
    '#fgOv .fg_rv{background:rgba(255,255,255,.12);border-radius:14px;padding:10px 12px;margin:8px 0;font-size:13px;line-height:1.45;text-align:left;width:100%}';
  document.head.appendChild(st);
})();

/* ---------- dunyolar va kasb unvonlari (har fanda 5 bosqich, XP shu fanda) ---------- */
const FGW = {
  dhn: { w: 'Davlat qurilishi', R: ['Kotib', 'Mutafakkir', 'Professor', 'Akademik', 'Davlat arbobi'] },
  xoh: { w: 'Diplomat', R: ['Attashe', 'Uchinchi kotib', 'Maslahatchi', 'Elchi', 'Favqulodda va muxtor elchi'] },
  kh: { w: 'Parlament', R: ['Deputat yordamchisi', 'Ekspert', 'Deputat', 'Senator', 'Konstitutsiyaviy sud sudyasi'] },
  fh: { w: 'Notarius', R: ['Yurist-stajyor', 'Yurist', 'Notarius', 'Advokat', 'Hakam (arbitr)'] },
  mh: {
    w: 'Kadrlar bo‘limi',
    R: ['Kadrlar inspektori', 'HR mutaxassisi', 'Mehnat inspektori', 'Bosh mehnat inspektori', 'Mehnat vaziri'],
  },
  mol: { w: 'Birja', R: ['Kassir', 'Buxgalter', 'Soliq inspektori', 'Moliya tahlilchisi', 'Markaziy bank raisi'] },
  mul: {
    w: 'Kim oshdi savdo',
    R: ['Kadastr muhandisi', 'Baholovchi', 'Rieltor', 'Mulk huquqi eksperti', 'Kadastr agentligi rahbari'],
  },
};
const FG_TH = [0, 150, 500, 1200, 3000];
const fgFan = () => (typeof v3Cur === 'function' ? v3Cur() : 'jh');
function fgRank() {
  const f = FGW[fgFan()];
  if (!f) return null;
  const xp = Number((typeof CST !== 'undefined' && CST && (CST.score ?? CST.xp)) || 0);
  let i = 0;
  FG_TH.forEach((t, j) => {
    if (xp >= t) i = j;
  });
  return { w: f.w, t: f.R[i], i, R: f.R, next: f.R[i + 1] || '', need: FG_TH[i + 1] != null ? FG_TH[i + 1] - xp : 0 };
}
function fgRankHtml() {
  const r = fgRank();
  if (!r) return '';
  return (
    '<div class="fgRk"><small>' +
    esc(r.w) +
    ' · unvoningiz</small><b>' +
    esc(r.t) +
    '</b><div class="ln">' +
    r.R.map((_, j) => '<span class="' + (j <= r.i ? 'on' : '') + '"></span>').join('') +
    '</div><div class="nx">' +
    (r.next
      ? 'Keyingisi: <b style="display:inline;font-size:13px">' + esc(r.next) + '</b> · ' + r.need + ' XP qoldi'
      : 'Eng yuqori unvon 🏆') +
    '</div></div>'
  );
}
function fgWorld() {
  const f = fgFan();
  document.body.classList.forEach(c => {
    if (/^w-/.test(c)) document.body.classList.remove(c);
  });
  if (!FGW[f]) {
    document.body.classList.remove('fgw');
    const e = document.getElementById('fgEmb');
    if (e) e.remove();
    return;
  }
  document.body.classList.add('fgw', 'w-' + f);
  let e = document.getElementById('fgEmb');
  if (!e) {
    e = document.createElement('div');
    e.id = 'fgEmb';
    document.body.appendChild(e);
  }
  e.textContent = (v3Def(f) || {}).ic || '';
}

/* ---------- Tayyorlov: unvon + o'yin kartalari ---------- */
let FGH = null;
async function fgHome(force) {
  if (!FGW[fgFan()] || typeof cId !== 'function' || !cId()) return null;
  if (FGH && !force) return FGH;
  try {
    const c = ld('fgh_' + ((ME && ME.gr) || ''), null);
    if (c && !FGH) FGH = c;
    const r = await api(Object.assign({ a: 'fg.home' }, cId()), 10000, 0, true);
    if (r && r.ok) {
      FGH = r;
      sv('fgh_' + ((ME && ME.gr) || ''), r);
    }
  } catch (e) {}
  return FGH;
}
function fgCardsHtml() {
  const H = FGH;
  if (!H || !H.list || !H.list.length) return '';
  return H.list
    .map(
      g =>
        '<div class="fgC' +
        (g.sig ? ' sig' : '') +
        '" onclick="fgPlay(\'' +
        g.k +
        '\')">' +
        (H.prem ? '' : '<span class="lk">🔒 Premium</span>') +
        '<span class="ic">' +
        g.ic +
        '</span><span style="flex:1;min-width:0"><b>' +
        esc(g.n) +
        '</b><small>' +
        esc(g.d) +
        '</small><span class="mt"><span class="st">' +
        '★'.repeat(g.st) +
        '☆'.repeat(3 - g.st) +
        '</span><span>' +
        (g.rank ? '🏆 ' + g.rank + '-o‘rin' : 'hali o‘ynalmagan') +
        '</span></span></span></div>',
    )
    .join('');
}
function fgPaintMashq() {
  const mq = document.getElementById('mqTools');
  if (!mq || !FGW[fgFan()]) return;
  let b = document.getElementById('fgBox');
  if (!b) {
    b = document.createElement('div');
    b.id = 'fgBox';
    const h = mq.querySelector('h2');
    if (h && h.nextSibling) mq.insertBefore(b, h.nextSibling);
    else mq.prepend(b);
  }
  b.innerHTML = fgRankHtml() + fgCardsHtml();
  if (!FGH)
    fgHome().then(() => {
      const x = document.getElementById('fgBox');
      if (x) x.innerHTML = fgRankHtml() + fgCardsHtml();
    });
}

/* ---------- o'yin oynasi ---------- */
let FGR = null;
const fgEl = () => {
  let o = document.getElementById('fgOv');
  if (!o) {
    o = document.createElement('div');
    o.id = 'fgOv';
    document.body.appendChild(o);
  }
  return o;
};
function fgOpen(h) {
  const o = fgEl();
  o.innerHTML = h;
  clearTimeout(o._t);
  o._t = setTimeout(() => o.classList.add('on'), 16);
}
function fgClose() {
  const o = document.getElementById('fgOv');
  if (o) {
    clearTimeout(o._t);
    o.classList.remove('on');
  }
  FGR = null;
  fgHome(1).then(() => {
    try {
      fgPaintMashq();
    } catch (e) {}
  });
}
function fgHead(t, i, n) {
  const g = FGR.g;
  return (
    '<div class="gh"><span>' +
    g.ic +
    ' ' +
    esc(g.n) +
    '</span><button onclick="fgClose()">✕</button></div><div class="fg_gbar"><b style="width:' +
    Math.round((i / Math.max(1, n)) * 100) +
    '%"></b></div><div class="fg_gt">' +
    t +
    '</div>'
  );
}
async function fgPlay(k) {
  vib(12);
  const H = FGH || {};
  if (!H.prem) {
    const g = (H.list || []).find(x => x.k === k) || {};
    return fgOpen(
      '<div class="gh"><span>' +
        (g.ic || '') +
        ' ' +
        esc(g.n || '') +
        '</span><button onclick="fgClose()">✕</button></div><div class="fg_res"><div style="font-size:64px">🔒</div><h2>Premium o‘yin</h2><p>' +
        esc(g.d || '') +
        '</p><p style="font-size:13px">Bitta obuna — barcha fanlarning barcha o‘yinlari</p><button class="fg_go" onclick="fgClose();premSheet()">⭐ Premiumni ochish</button></div>',
    );
  }
  fgOpen('<div class="fg_res"><p>Yuklanmoqda…</p></div>');
  let r;
  try {
    r = await api(Object.assign({ a: 'fg.start', g: k }, cId()), 12000, 0, true);
  } catch (e) {}
  if (!r || !r.ok) {
    if (r && r.err === 'premium') {
      fgClose();
      return premSheet();
    }
    return fgOpen(
      '<div class="gh"><span></span><button onclick="fgClose()">✕</button></div><div class="fg_res"><p>Internet aloqasi yo‘q — qayta urining.</p></div>',
    );
  }
  FGR = Object.assign(r, { ans: [], bets: [], t0: Date.now() });
  ({
    tasnif: fgTasnif,
    swipe: fgSwipe,
    pair: fgPair,
    xron: fgXron,
    bet: fgBet,
    auction: fgAuction,
    contract: fgContract,
    num: fgNum,
    kadr: fgKadr,
    mc: fgMc,
  })[r.e]();
}
async function fgFinish() {
  const R = FGR;
  if (!R) return;
  fgOpen('<div class="fg_res"><p>Baholanmoqda…</p></div>');
  let d;
  try {
    d = await api(
      Object.assign({ a: 'fg.done', rid: R.rid, ans: R.ans, bets: R.bets, ms: Date.now() - R.t0 }, cId()),
      12000,
      0,
      true,
    );
  } catch (e) {}
  if (!d || !d.ok)
    return fgOpen(
      '<div class="gh"><span></span><button onclick="fgClose()">✕</button></div><div class="fg_res"><p>Natijani saqlab bo‘lmadi — qayta urining.</p></div>',
    );
  try {
    if (d.stars >= 2) confetti(d.stars === 3 ? 40 : 15);
    xHap(d.stars >= 2 ? 'success' : 'warning');
  } catch (e) {}
  R.done = d;
  const g = R.g;
  fgOpen(
    fgHead('Natija', 1, 1) +
      '<div class="fg_res"><div class="s">' +
      '⭐'.repeat(d.stars) +
      '<span style="opacity:.3">' +
      '⭐'.repeat(3 - d.stars) +
      '</span></div><h2>' +
      d.score +
      ' / ' +
      d.n +
      '</h2>' +
      (d.coins != null ? '<p>🪙 ' + d.coins + ' coin</p>' : '') +
      '<p>+' +
      d.xp +
      ' XP · seriya saqlandi 🔥</p><p>🏆 Haftalik TOP-10: <b>' +
      (d.rank || '—') +
      '-o‘rin</b></p>' +
      (d.badge ? '<div class="fg_bdg">🏅 Yangi nishon: «' + esc(d.badge) + '»</div>' : '') +
      '<button class="fg_go" onclick="fgReview()">📖 Javoblar va manbalar</button><button class="fg_go" onclick="fgPlay(\'' +
      g.k +
      '\')">↻ Yana</button><button class="fg_go fg_gh2" onclick="fgTop()">🏆 TOP-10</button><button class="fg_go fg_gh2" onclick="fgClose()">Tayyorlovga</button></div>',
  );
  if (typeof v3ShareSheet === 'function') {
  } // ulashish — Blits natijasidagidek (keyingi bosqich)
  try {
    if (typeof CST !== 'undefined') CST_TS = 0;
    centerCard && centerCard(1);
  } catch (e) {}
}
function fgReview() {
  const R = FGR,
    d = R && R.done;
  if (!d) return;
  const rv = d.rev || [],
    it = R.items || [];
  const line = (i, txt, ok) =>
    '<div class="fg_rv">' +
    (ok ? '✅' : '❌') +
    ' ' +
    txt +
    (rv[i] && rv[i].e ? '<div style="opacity:.85;margin-top:4px">' + esc(rv[i].e) + '</div>' : '') +
    (rv[i] && rv[i].s
      ? '<div style="opacity:.75;margin-top:4px;font-size:12px">' +
        String(rv[i].s)
          .split(' | ')
          .map(x => '📚 ' + esc(x))
          .join('<br>') +
        '</div>'
      : '') +
    '</div>';
  let h = '';
  const per = d.per || [];
  if (R.e === 'tasnif')
    h = it.map((x, i) => line(i, esc(x.t) + ' → <b>' + esc(R.cats[d.key[i]]) + '</b>', per[i])).join('');
  else if (R.e === 'swipe')
    h = it.map((x, i) => line(i, esc(x.t) + ' → <b>' + esc(R.L[d.key[i]]) + '</b>', per[i])).join('');
  else if (R.e === 'pair')
    h = R.L.map((l, i) => line(i, '<b>' + esc(l) + '</b> — ' + esc(R.R[d.key[i]]), per[i])).join('');
  else if (R.e === 'xron')
    h = d.key
      .map((pos, j) => line(pos, j + 1 + '. ' + esc(it[pos].t) + ' — <b>' + (rv[pos] && rv[pos].y) + '</b>', per[j]))
      .join('');
  else if (R.e === 'contract')
    h = it
      .map((x, i) => line(i, '<b>' + esc(x.title) + '</b>: ' + d.key[i].map(j => esc(x.o[j])).join('; '), per[i]))
      .join('');
  else if (R.e === 'num')
    h = it.map((x, i) => line(i, esc(x.q) + ' → <b>' + d.key[i] + ' ' + esc(x.u) + '</b>', per[i])).join('');
  else h = it.map((x, i) => line(i, esc(x.q) + ' → <b>' + esc(x.o[d.key[i]]) + '</b>', per[i])).join('');
  fgOpen(
    fgHead('Javoblar va manbalar', 1, 1) +
      (R.title ? '<div class="fg_gq" style="font-size:16px">' + esc(R.title) + '</div>' : '') +
      h +
      '<button class="fg_go" onclick="fgPlay(\'' +
      R.g.k +
      '\')">↻ Yana</button><button class="fg_go fg_gh2" onclick="fgClose()">Tayyorlovga</button>',
  );
}
async function fgTop() {
  const R = FGR;
  if (!R) return;
  let r;
  try {
    r = await api(Object.assign({ a: 'fg.top', g: R.g.k }, cId()), 10000, 0, true);
  } catch (e) {}
  const L = (r && r.list) || [];
  fgOpen(
    fgHead('Haftalik TOP-10', 1, 1) +
      (L.length
        ? L.map(
            (x, i) =>
              '<div class="fg_rv" style="display:flex;gap:10px;' +
              (x.me ? 'background:rgba(255,255,255,.3)' : '') +
              '"><b>' +
              (['🥇', '🥈', '🥉'][i] || i + 1) +
              '</b><span style="flex:1">' +
              esc(x.n) +
              '</span><b>' +
              x.s +
              '</b></div>',
          ).join('')
        : '<div class="fg_rv">Bu hafta hali natija yo‘q.</div>') +
      '<button class="fg_go" onclick="fgPlay(\'' +
      R.g.k +
      '\')">↻ O‘ynash</button><button class="fg_go fg_gh2" onclick="fgClose()">Tayyorlovga</button>',
  );
}

/* ---------- dvigatellar ---------- */
function fgTasnif() {
  const R = FGR,
    n = R.items.length;
  let i = 0;
  const draw = pk => {
    const x = R.items[i];
    fgOpen(
      fgHead((R.title ? esc(R.title) + ' · ' : '') + (i + 1) + ' / ' + n, i, n) +
        '<div class="fg_item">' +
        esc(x.t) +
        '</div><div class="fg_cats" style="grid-template-columns:' +
        (R.cats.length === 3 ? '1fr 1fr 1fr' : '1fr 1fr') +
        '">' +
        R.cats
          .map(
            (c, j) => '<button class="' + (pk === j ? 'ok' : '') + '" onclick="fgT(' + j + ')">' + esc(c) + '</button>',
          )
          .join('') +
        '</div>',
    );
  };
  window.fgT = j => {
    R.ans[i] = j;
    vib(8);
    i++;
    i < n ? draw() : fgFinish();
  };
  draw();
}
function fgSwipe() {
  const R = FGR,
    n = R.items.length;
  let i = 0;
  const draw = () => {
    const x = R.items[i];
    fgOpen(
      fgHead(i + 1 + ' / ' + n, i, n) +
        '<div class="fg_card" id="fgCd">' +
        esc(x.t) +
        '</div><div class="fg_swb"><button style="background:#E5484D" onclick="fgS(0)">' +
        esc(R.L[0]) +
        '</button><button style="background:#22C55E" onclick="fgS(1)">' +
        esc(R.L[1]) +
        '</button></div>',
    );
  };
  window.fgS = v => {
    R.ans[i] = v;
    vib(8);
    const c = document.getElementById('fgCd');
    if (c) {
      c.style.transform = 'translateX(' + (v ? '' : '-') + '120%) rotate(' + (v ? '' : '-') + '14deg)';
      c.style.opacity = 0;
    }
    setTimeout(() => {
      i++;
      i < n ? draw() : fgFinish();
    }, 200);
  };
  draw();
}
function fgPair() {
  const R = FGR,
    n = R.L.length;
  let sel = null;
  const link = {};
  const COL = ['#5FD6C1', '#F5B83D', '#B3AFA8', '#FF8E7A', '#A9A59D']; // avval hammasini juftlaydi (xato qilishi mumkin), keyin «Tekshirish»
  const draw = () => {
    const lk = Object.keys(link).length,
      who = j => Object.keys(link).find(k => link[k] === j);
    fgOpen(
      fgHead('Chapdagi atamani o‘ngdagi ma’no bilan moslang', lk, n) +
        '<div class="fg_pairs" style="margin-top:14px">' +
        R.L.map(
          (t, i) =>
            '<button class="' +
            (sel === i ? 'sel' : '') +
            '" style="' +
            (link[i] != null ? 'box-shadow:inset 0 0 0 3px ' + COL[i] : '') +
            '" onclick="fgPL(' +
            i +
            ')">' +
            esc(t) +
            '</button><button style="' +
            (who(i) != null ? 'box-shadow:inset 0 0 0 3px ' + COL[who(i)] : '') +
            '" onclick="fgPR(' +
            i +
            ')">' +
            esc(R.R[i]) +
            '</button>',
        ).join('') +
        '</div>' +
        (lk === n ? '<button class="fg_go" onclick="fgPK()">✔ Tekshirish</button>' : ''),
    );
  };
  window.fgPL = i => {
    if (link[i] != null) delete link[i];
    sel = i;
    draw();
  };
  window.fgPR = j => {
    if (sel == null) return;
    for (const k in link) if (link[k] === j) delete link[k];
    link[sel] = j;
    sel = null;
    vib(8);
    draw();
  };
  window.fgPK = () => {
    for (let i = 0; i < n; i++) R.ans[i] = link[i];
    fgFinish();
  };
  draw();
}
function fgXron() {
  const R = FGR,
    n = R.items.length,
    pick = [];
  const draw = () => {
    fgOpen(
      fgHead('Eng eski hujjatdan boshlab bosing', pick.length, n) +
        '<div class="fg_gq">Qaysi biri birinchi?</div>' +
        R.items
          .map((x, i) => {
            const p = pick.indexOf(i);
            return (
              '<div class="fg_ev' +
              (p >= 0 ? ' on' : '') +
              '" onclick="fgX(' +
              i +
              ')"><span class="n">' +
              (p >= 0 ? p + 1 : '') +
              '</span>' +
              esc(x.t) +
              '</div>'
            );
          })
          .join(''),
    );
  };
  window.fgX = i => {
    if (pick.includes(i)) return;
    pick.push(i);
    vib(8);
    if (pick.length === n) {
      R.ans = pick.slice();
      fgFinish();
    } else draw();
  };
  draw();
}
function fgBet() {
  const R = FGR,
    n = R.items.length;
  let i = 0,
    b = 1;
  const draw = () => {
    const x = R.items[i];
    fgOpen(
      fgHead(i + 1 + ' / ' + n + ' · tikish 1–3 🪙', i, n) +
        '<div class="fg_gq">' +
        esc(x.q) +
        '</div><div class="fg_bets">' +
        [1, 2, 3]
          .map(v => '<button class="' + (b === v ? 'on' : '') + '" onclick="fgBB(' + v + ')">' + v + ' 🪙</button>')
          .join('') +
        '</div>' +
        x.o.map((o, j) => '<button class="fg_opt" onclick="fgBP(' + j + ')">' + esc(o) + '</button>').join(''),
    );
  };
  window.fgBB = v => {
    b = v;
    draw();
  };
  window.fgBP = j => {
    R.ans[i] = j;
    R.bets[i] = b;
    vib(8);
    i++;
    b = 1;
    i < n ? draw() : fgFinish();
  };
  draw();
}
function fgAuction() {
  const R = FGR,
    n = R.items.length;
  let i = 0,
    b = 1;
  const draw = () => {
    const x = R.items[i];
    fgOpen(
      fgHead('Lot ' + (i + 1) + ' / ' + n, i, n) +
        '<div class="fg_lot">🔨 Lot №' +
        (i + 1) +
        '<b>' +
        b * 100 +
        ' 🪙</b><div class="fg_bets" style="margin:8px 0 0">' +
        [1, 3, 5]
          .map(v => '<button class="' + (b === v ? 'on' : '') + '" onclick="fgAB(' + v + ')">' + v * 100 + '</button>')
          .join('') +
        '</div></div><div class="fg_gq">' +
        esc(x.q) +
        '</div>' +
        x.o.map((o, j) => '<button class="fg_opt" onclick="fgAP(' + j + ')">' + esc(o) + '</button>').join(''),
    );
  };
  window.fgAB = v => {
    b = v;
    draw();
  };
  window.fgAP = j => {
    R.ans[i] = j;
    R.bets[i] = b;
    vib(8);
    i++;
    b = 1;
    i < n ? draw() : fgFinish();
  };
  draw();
}
function fgContract() {
  const R = FGR,
    n = R.items.length;
  let i = 0,
    on = new Set();
  const draw = () => {
    const x = R.items[i];
    fgOpen(
      fgHead(i + 1 + ' / ' + n, i, n) +
        '<div class="fg_gq">✍ ' +
        esc(x.title) +
        '</div><div style="font-weight:800;font-size:13.5px;margin:-6px 0 12px;opacity:.9">' +
        esc(x.q || 'Muhim shartlarni belgilang') +
        '</div><div class="fg_chips">' +
        x.o
          .map(
            (c, j) =>
              '<button class="' + (on.has(j) ? 'on' : '') + '" onclick="fgCS(' + j + ')">' + esc(c) + '</button>',
          )
          .join('') +
        '</div><button class="fg_go" onclick="fgCD()">✍ Imzolash</button>',
    );
  };
  window.fgCS = j => {
    on.has(j) ? on.delete(j) : on.add(j);
    vib(6);
    draw();
  };
  window.fgCD = () => {
    R.ans[i] = [...on];
    on = new Set();
    i++;
    i < n ? draw() : fgFinish();
  };
  draw();
}
function fgNum() {
  const R = FGR,
    n = R.items.length;
  let i = 0,
    v = '';
  const draw = () => {
    const x = R.items[i];
    fgOpen(
      fgHead(i + 1 + ' / ' + n, i, n) +
        '<div class="fg_gq">' +
        esc(x.q) +
        '</div><div class="fg_num"><input readonly value="' +
        v +
        '" placeholder="?"><span>' +
        esc(x.u) +
        '</span></div><div class="fg_kp">' +
        [1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓']
          .map(k => '<button onclick="fgNK(\'' + k + '\')">' + k + '</button>')
          .join('') +
        '</div>',
    );
  };
  window.fgNK = k => {
    vib(6);
    if (k === '⌫') v = v.slice(0, -1);
    else if (k === '✓') {
      if (!v) return;
      R.ans[i] = Number(v);
      v = '';
      i++;
      return i < n ? draw() : fgFinish();
    } else if (v.length < 9) v += k;
    draw();
  };
  draw();
}
// 19.10: ⚡ Bo'ron / ⚔ Duel — ketma-ket test, R.sec bo'lsa har savolga taymer (vaqt tugasa — javobsiz)
function fgMc() {
  const R = FGR,
    n = R.items.length;
  let i = 0,
    tm = 0,
    left = 0;
  const draw = () => {
    clearInterval(tm);
    const x = R.items[i];
    left = R.sec || 0;
    fgOpen(
      fgHead(i + 1 + ' / ' + n + (left ? ' · <span id="fgSec">' + left + '</span> s' : ''), i, n) +
        '<div class="fg_gq">' +
        esc(x.q) +
        '</div>' +
        x.o.map((o, j) => '<button class="fg_opt" onclick="fgMP(' + j + ')">' + esc(o) + '</button>').join(''),
    );
    if (left)
      tm = setInterval(() => {
        if (FGR !== R || !document.getElementById('fgSec')) {
          clearInterval(tm);
          return;
        }
        left--;
        const e = document.getElementById('fgSec');
        if (e) e.textContent = left;
        if (left <= 0) fgMP(-1);
      }, 1000);
  };
  window.fgMP = j => {
    clearInterval(tm);
    R.ans[i] = j;
    vib(8);
    i++;
    i < n ? draw() : fgFinish();
  };
  draw();
}
function fgKadr() {
  const R = FGR,
    n = R.items.length;
  let i = 0;
  const draw = () => {
    const x = R.items[i];
    fgOpen(
      fgHead('Qadam ' + (i + 1) + ' / ' + n, i, n) +
        (i === 0
          ? '<div class="fg_fb" style="margin-top:4px">🗂 <b>' + esc(R.title) + '</b><br>' + esc(R.intro) + '</div>'
          : '') +
        '<div class="fg_gq">' +
        esc(x.q) +
        '</div>' +
        x.o.map((o, j) => '<button class="fg_opt" onclick="fgKP(' + j + ')">' + esc(o) + '</button>').join(''),
    );
  };
  window.fgKP = j => {
    R.ans[i] = j;
    vib(8);
    i++;
    i < n ? draw() : fgFinish();
  };
  draw();
}

/* ---------- arena Profili (v30 uslubida; fan nomi to'g'ri, kasb unvoni) ---------- */
function fgProfil() {
  const H = (typeof DHH !== 'undefined' && DHH) || {},
    s = (typeof CST !== 'undefined' && CST) || {},
    d = H.diag,
    f = v3Def(fgFan()),
    r = fgRank();
  if (!DHH && !dhLoad.ld)
    dhLoad().then(() => {
      if (!$('stat').classList.contains('hide')) fgProfil();
    });
  let n = 0,
    ok = 0;
  Object.values(H.prog || {}).forEach(x => {
    n += x[0];
    ok += x[1];
  });
  let h =
    '<h2 style="margin:8px 0">Profil</h2><div class="v3Id" style="--v3t:#fff"><div class="nm">' +
    esc((ME && ME.name) || '') +
    '</div><div class="sb">' +
    f.ic +
    ' ' +
    esc(f.n) +
    ' · ' +
    esc(v3Gl((ME && ME.gr) || '')) +
    '</div>' +
    '<div class="fg_kp"><div><b>' +
    esc(r ? r.t : '') +
    '</b><small>unvon</small></div><div><b>🔥 ' +
    (s.streak || 0) +
    '</b><small>seriya</small></div><div><b>' +
    Number(s.score || 0) +
    '</b><small>XP</small></div></div>' +
    (r && r.next
      ? '<div class="v3Bar"><i style="width:' +
        Math.min(
          100,
          Math.round(((Number(s.score || 0) - FG_TH[r.i]) * 100) / Math.max(1, FG_TH[r.i + 1] - FG_TH[r.i])),
        ) +
        '%"></i></div><div class="v3Nx">keyingi unvon: ' +
        esc(r.next) +
        ' · ' +
        r.need +
        ' XP</div>'
      : '') +
    '</div>';
  h += '<div id="v3Hub">' + (typeof v3HubCard === 'function' ? v3HubCard() : '') + '</div>';
  h += '<div id="v3Fans">' + (typeof v3FanCards === 'function' ? v3FanCards() : '') + '</div>';
  h +=
    '<div class="v3H">Natijalar</div><div class="card glass"><div class="rowline"><div style="flex:1">Yechilgan savollar</div><b>' +
    n +
    '</b></div><div class="rowline"><div style="flex:1">Aniqlik</div><b style="color:var(--dhd)">' +
    (n ? Math.round((ok * 100) / n) + '%' : '—') +
    '</b></div><div class="rowline"><div style="flex:1">Diagnostika</div><b>' +
    (d ? esc(d.level) + ' · ' + d.pct + '%' : '—') +
    '</b></div><div class="rowline"><div style="flex:1">Xatolar jildi</div><b>' +
    (H.mist || 0) +
    '</b></div>' +
    (H.me
      ? '<div class="rowline"><div style="flex:1">Haftalik Blits</div><b>' +
        H.me.s +
        '/10 · ' +
        H.me.place +
        '-o‘rin</b></div>'
      : '') +
    '</div>';
  h +=
    '<div class="v3H">Premium</div><div class="card glass" onclick="premSheet()" style="cursor:pointer">' +
    (PREM.on
      ? PREM.free
        ? '⭐ Premium — guruhingiz uchun bepul'
        : '⭐ Premium · ' + fmtDate(PREM.until) + ' gacha'
      : 'Bepul tarif · <b style="color:var(--gold)">Premium imkoniyatlari ›</b>') +
    '</div>';
  h +=
    (typeof xViewCard === 'function' ? xViewCard() : '') +
    '<div class="v3H">Sozlamalar</div><div class="card glass"><div id="langBox" style="margin:2px 0 10px"></div><button class="btn ghost" onclick="SND=!SND;sv(\'snd\',SND);fgProfil()">' +
    (SND ? '🔊 Ovoz: yoqilgan' : '🔇 Ovoz: o‘chirilgan') +
    '</button></div>';
  setTimeout(() => {
    try {
      langPick($('langBox'));
    } catch (e) {}
  }, 0);
  $('stat').innerHTML = h;
}

/* ---------- o'rnatish: dhn.js o'ramlari ustidan (dhInstall renderStat → fgProfil) ---------- */
if (typeof dhMashq === 'function') {
  const _m = window.dhMashq;
  window.dhMashq = function () {
    _m.apply(this, arguments);
    try {
      fgWorld();
      fgPaintMashq();
    } catch (e) {
      console.error(e);
    }
  };
}
if (typeof dhPaint === 'function') {
  const _p = window.dhPaint;
  window.dhPaint = function () {
    _p.apply(this, arguments);
    try {
      fgWorld();
    } catch (e) {}
  };
}
