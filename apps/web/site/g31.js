/* DOYSE v32 «O'yinlar» (docs/QARORLAR-v32.md #10–15, docs/API-v32.md, namuna dizayn/v32/namuna.html 6–8).
   Ro'yxat: g31.list — ochiq o'yinlar katta rangli kartalar, qolganlari «🔒 Tez kunda · sana» + «🔔 Xabar ber» (qurilmada eslab qolinadi). Faqat Premium.
   ☄️ Atamalar yomg'iri — 11.10: haqiqiy yomg'ir — atamalar yuqoridan tushadi, ta'rif pastda; 3 jon, tezlashadi, seriya ko'paytiruvchisi. Kartalar — talaba fanidan (server).
   🔗 Zanjir — 5 holat × 3 qadam (JH: Jinoyat · Bosqich · Modda; DHN «Tushuncha zanjiri»: Tushuncha · Turi · Manba — r.lb), har javobdan keyin izoh + manba; xato — shu holat zanjiri tugaydi.
   Yakunda g31.finish {id, n, ok} → {xp, best}. talaba.html/center.js yordamchilari: api, cId, needId, esc, sv, ld, vib, sOK, sBAD, sWIN, confetti, premSheet, PREM, TGW. */
(() => {
  const st = document.createElement('style');
  st.textContent =
    '#g3Ov{position:fixed;inset:0;z-index:105;display:flex;flex-direction:column;padding:calc(14px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom));background:var(--x-bg,#F1F4F2);color:var(--x-ink,#13201E);transform:translateY(100%);transition:transform .3s cubic-bezier(.2,.9,.3,1);overflow-y:auto}' +
    '#g3Ov.on{transform:none}#g3Ov .gh{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:800}#g3Ov .gx{width:34px;height:34px;border-radius:50%;border:0;background:rgba(127,127,127,.18);color:inherit;font-size:16px;cursor:pointer;flex:none}' +
    '#g3Ov h2{font:900 24px var(--fd,system-ui);margin:0}#g3Ov .dm{opacity:.62;font-size:12.5px}' +
    '.g3C{border-radius:20px;padding:15px;margin-bottom:12px;color:#fff;cursor:pointer}.g3C .ei{font-size:32px;line-height:1}.g3C b{display:block;font:900 20px var(--fd,system-ui);margin:4px 0 2px}.g3C .sm{font-size:13px;opacity:.92;margin-bottom:10px}' +
    '.g3C .pl{display:inline-block;background:#fff;border-radius:13px;padding:9px 16px;font-weight:800;font-size:13.5px}' +
    '.g3L{display:flex;gap:10px;align-items:center;border-radius:18px;padding:12px 13px;margin-bottom:10px;background:var(--x-card,#fff);box-shadow:var(--x-sh,0 1px 2px rgba(0,0,0,.08))}.g3L .ei{font-size:26px;filter:grayscale(.6);opacity:.6}.g3L .tx{flex:1;min-width:0}' +
    '.g3L button{border:0;border-radius:99px;padding:7px 11px;font-weight:800;font-size:12px;background:var(--x-sf,#E9EFEC);color:inherit;cursor:pointer;white-space:nowrap}.g3L button.on{color:var(--x-emd,#0F7654)}' +
    /* yomg'ir (11.10: haqiqiy yomg'ir — atamalar yuqoridan tushadi, ta'rif pastda; rAF + transform) */
    '#g3Ov.yom{background:linear-gradient(180deg,#23211E,#3C3A34 55%,#6F6A61);color:#fff;overflow:hidden;padding-bottom:calc(10px + env(safe-area-inset-bottom))}#g3Ov .hb{display:flex;justify-content:space-between;align-items:center;font-weight:800;margin-top:8px}#g3Ov .hb .sc{font:900 24px var(--fd,system-ui);font-variant-numeric:tabular-nums}' +
    '#g3Ov .hb .ic{width:20px;height:20px}#g3Ov .cb{font-weight:900;font-size:13px;padding:3px 9px;border-radius:99px;background:rgba(255,255,255,.14);min-width:42px;text-align:center}#g3Ov .cb.hot{background:#F59E0B;color:#23211E;animation:g3p .35s}@keyframes g3p{50%{transform:scale(1.25)}}' +
    '#g3Ov .ar{position:relative;flex:1;min-height:200px;margin:8px -16px 0;overflow:hidden;touch-action:manipulation}#g3Ov .ar:after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:linear-gradient(90deg,transparent,#D8D6D2,transparent);box-shadow:0 0 14px #C3C0BA}' +
    '#g3Ov .dp{position:absolute;top:0;width:calc(50% - 18px);border:0;border-radius:16px;padding:11px 10px;min-height:52px;font-weight:800;font-size:14px;line-height:1.25;font-family:inherit;color:#23211E;background:rgba(255,255,255,.95);box-shadow:0 6px 16px rgba(0,0,0,.3);cursor:pointer;will-change:transform;-webkit-tap-highlight-color:transparent}' +
    '#g3Ov .dp:before{content:"";position:absolute;left:50%;top:-10px;width:2px;height:10px;margin-left:-1px;background:linear-gradient(transparent,rgba(255,255,255,.8))}#g3Ov .dp.ok{background:#A7F3D0;color:#064E3B;transition:transform .25s,opacity .3s .1s;opacity:0}#g3Ov .dp.no{background:#FCA5A5;color:#7F1D1D;transition:opacity .35s;opacity:0;pointer-events:none}#g3Ov .dp.ms{background:#FDE68A;color:#78350F;opacity:1}' +
    '#g3Ov .df{flex:none;border-radius:18px;padding:12px 14px;margin-top:10px;background:rgba(255,255,255,.96);color:#23211E;font-size:14.5px;line-height:1.42;font-weight:600;box-shadow:0 -4px 20px rgba(0,0,0,.25);max-height:34vh;overflow-y:auto}#g3Ov .df .t{font-size:11px;font-weight:800;opacity:.55;letter-spacing:.6px;margin-bottom:4px;text-transform:uppercase}' +
    '#g3Ov .fl{position:absolute;inset:0;pointer-events:none}#g3Ov .fl.no{animation:g3fl .4s}@keyframes g3fl{0%{background:rgba(239,68,68,.35)}100%{background:transparent}}#g3Ov .pt{position:absolute;font:900 20px var(--fd,system-ui);color:#FDE68A;pointer-events:none;animation:g3up .7s forwards}@keyframes g3up{to{transform:translateY(-40px);opacity:0}}' +
    '#g3Ov .in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;gap:10px}#g3Ov .in .bt{max-width:280px}' +
    'html.lite #g3Ov .dp{box-shadow:none}html.lite #g3Ov .dp:before,html.lite #g3Ov .ar:after{display:none}html.lite #g3Ov .cb.hot{animation:none}' +
    /* zanjir */
    '#g3Ov.zan{background:#FFF7ED;color:#3B1D0B}#g3Ov .ch{display:flex;gap:6px;margin:12px 0}#g3Ov .ch span{font-size:11px;font-weight:800;padding:3px 9px;border-radius:99px;background:#FED7AA}#g3Ov .ch .k{background:#16A34A;color:#fff}#g3Ov .ch .x{background:#787268;color:#fff}#g3Ov .ch .c{background:#E11D48;color:#fff}' +
    '#g3Ov .hl{background:#fff;border-radius:18px;padding:14px;border:1px solid #FBD5B0;font-size:14.5px;line-height:1.5}#g3Ov .q{font:800 15.5px var(--fd,system-ui);margin:14px 0 10px}' +
    '#g3Ov .zo{display:block;width:100%;text-align:left;border:1px solid #FBD5B0;background:#fff;color:inherit;border-radius:13px;padding:12px;margin-bottom:8px;font-weight:700;font-size:14px;font-family:inherit;cursor:pointer}#g3Ov .zo.ok{background:#DCFCE7;border:2px solid #16A34A}#g3Ov .zo.no{background:#FEE2E2;border:2px solid #DC2626}' +
    '#g3Ov .ex{margin-top:4px;font-size:13px;line-height:1.5;border-radius:12px;padding:10px}#g3Ov .ex.k{background:#ECFDF5;color:#065F46}#g3Ov .ex.x{background:#FEF2F2;color:#991B1B}#g3Ov .ex .s{opacity:.75;margin-top:4px}' +
    /* natija */
    '#g3Ov .rs{text-align:center;padding-top:24px}#g3Ov .rs .ei{font-size:54px}#g3Ov .rs .big{font:900 56px var(--fd,system-ui);margin:6px 0 0}#g3Ov .rs p{margin:4px 0;opacity:.85}' +
    '#g3Ov .bt{display:block;width:100%;border:0;border-radius:16px;padding:15px;font-weight:900;font-size:15px;font-family:inherit;margin-top:10px;cursor:pointer;background:var(--x-em,#1A9E89);color:#fff}#g3Ov .bt.g{background:transparent;color:inherit;border:2px solid rgba(127,127,127,.35)}';
  document.head.appendChild(st);
})();

let G3 = null,
  G3L = null;
const G3OY = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
];
const g3Dt = d => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || '');
  return m ? +m[3] + '-' + G3OY[+m[2] - 1] : '';
};
const g3Bg = g =>
  'linear-gradient(140deg,' + esc((g.c || [])[0] || '#646057') + ',' + esc((g.c || [])[1] || '#A09B91') + ')';
function g3El() {
  let o = $('g3Ov');
  if (!o) {
    o = document.createElement('div');
    o.id = 'g3Ov';
    document.body.appendChild(o);
  }
  return o;
}
function g3Show(h, k) {
  const o = g3El();
  o.className = (k || '') + (o.classList.contains('on') ? ' on' : '');
  o.innerHTML = h;
  o.scrollTop = 0;
  if (!o.classList.contains('on')) {
    clearTimeout(o._t);
    o._t = setTimeout(() => o.classList.add('on'), 16);
    try {
      TGW.BackButton.show();
      TGW.BackButton.onClick(g3Close);
    } catch (e) {}
  }
}
function g3Close() {
  g3End(1);
  const o = $('g3Ov');
  if (o) {
    clearTimeout(o._t);
    o.classList.remove('on');
  }
  try {
    TGW.BackButton.offClick(g3Close);
    TGW.BackButton.hide();
  } catch (e) {}
}
const g3X = '<button class="gx" onclick="g3Close()" aria-label="Yopish">✕</button>';

/* ---------- ro'yxat ---------- */
async function g31Open() {
  if (!needId()) return;
  vib(10);
  g3Show(
    '<div class="gh"><h2>O‘yinlar</h2>' + g3X + '</div><div class="dm" style="margin-top:20px">Yuklanmoqda…</div>',
  );
  let r;
  try {
    r = await api(Object.assign({ a: 'g31.list' }, cId()), 10000, 0, true);
  } catch (e) {}
  if (!r || !r.ok)
    return g3Show(
      '<div class="gh"><h2>O‘yinlar</h2>' +
        g3X +
        '</div><div class="dm" style="margin-top:20px">O‘yinlar yuklanmadi — internetni tekshirib, keyinroq urining.</div>',
    );
  G3L = r;
  g3List();
}
function g3List() {
  const r = G3L || {},
    L = r.games || [],
    op = L.filter(g => g.st === 'open'),
    so = L.filter(g => g.st !== 'open');
  g3Show(
    '<div class="gh"><h2>O‘yinlar</h2>' +
      g3X +
      '</div><div class="dm" style="margin:2px 0 14px">' +
      (r.prem ? 'Har hafta yangi o‘yin · ⭐ Premium' : '🔒 Faqat Premium a’zolar uchun') +
      '</div>' +
      op
        .map(
          g =>
            '<div class="g3C" style="background:' +
            g3Bg(g) +
            (r.prem ? '' : ';filter:grayscale(1);opacity:.6') +
            '" onclick="g31Play(\'' +
            esc(g.id) +
            '\')"><div class="ei noic">' +
            esc(g.ic || '🎮') +
            '</div><b>' +
            esc(g.n) +
            '</b><div class="sm">' +
            esc(g.d || '') +
            '</div><span class="pl" style="color:' +
            esc((g.c || [])[1] || '#46423C') +
            '">' +
            (r.prem ? 'O‘ynash' : '🔒 Faqat Premium') +
            '</span></div>',
        )
        .join('') +
      so
        .map(g => {
          const on = ld('g3b_' + g.id, 0);
          return (
            '<div class="g3L"><span class="ei noic">' +
            esc(g.ic || '🎮') +
            '</span><div class="tx"><b>' +
            esc(g.n) +
            '</b><div class="dm">🔒 Tez kunda' +
            (g.at ? ' · ' + g3Dt(g.at) : '') +
            '</div></div><button class="' +
            (on ? 'on' : '') +
            '" onclick="g3Bell(\'' +
            esc(g.id) +
            '\')">' +
            (on ? '✓ Xabar beramiz' : '🔔 Xabar ber') +
            '</button></div>'
          );
        })
        .join('') +
      (L.length ? '' : '<div class="dm">Hozircha o‘yin yo‘q.</div>'),
    'lst',
  );
}
function g3Bell(id) {
  const g = ((G3L && G3L.games) || []).find(x => x.id === id) || {};
  sv('g3b_' + id, 1);
  vib(10);
  v3Toast('🔔 «' + (g.n || 'O‘yin') + '» ochilganda xabar beramiz');
  g3List();
} // shortcut: faqat qurilmada; server bildirishnomasi kerak bo'lsa — g31.bell

/* ---------- boshlash ---------- */
async function g31Play(id) {
  if (G3L && !G3L.prem) {
    g3Close();
    return premSheet();
  }
  vib(12);
  let r;
  try {
    r = await api(Object.assign({ a: 'g31.start', id }, cId()), 12000, 0, true);
  } catch (e) {}
  if (r && r.err === 'premium') {
    g3Close();
    return premSheet();
  }
  if (r && r.err === 'soon') return v3Toast('Bu o‘yin hali ochilmagan');
  if (!r || !r.ok) return v3Toast('Internet aloqasi yo‘q — qayta urining.');
  const g = ((G3L && G3L.games) || []).find(x => x.id === id) || { id, n: id, ic: '🎮' };
  if (['boron', 'juft', 'tasnif'].includes(id) && window.yOyin) {
    try {
      g3Close();
    } catch (e) {}
    return yOyin(id, r);
  } // 13.10: v33 ekranlari (QARORLAR-QUIZ-NURPAY 109–110)
  if (id === 'yomgir' && (r.cards || []).length) return g3Yom(g, r);
  if (id === 'zanjir' && (r.cases || []).length) return g3Zan(g, r);
  v3Toast('O‘yin ma’lumoti topilmadi');
}

/* ---------- ☄️ Atamalar yomg'iri (11.10: haqiqiy yomg'ir) ----------
   Pastda — ta'rif; 4 atama yuqoridan navbat bilan (2 qatorda) tushadi. To'g'ri atamani yerga yetmasdan bosing.
   Xato bosish yoki to'g'risi yerga tushsa — 1 jon. Har raundda tezlik oshadi; ketma-ket 3 to'g'ri — ko'paytiruvchi (×5 gacha).
   60 fps: bitta requestAnimationFrame sikli, faqat transform. Oddiy (lite) rejim — sekinroq, soya/effektsiz. Ilova yashirilsa — pauza. */
const G3YS = { v0: 1 / 6.2, dv: 0.045, vmax: 1 / 2.3, lite: 0.68 }; // tezlik: maydon balandligi / soniya (boshida ~6 s), har raundda +4.5%, eng tezi ~2.3 s
function g3Yom(g, r) {
  if (G3) cancelAnimationFrame(G3.raf);
  G3 = {
    id: 'yomgir',
    fan: r.fan || '',
    g,
    cards: r.cards,
    i: 0,
    lv: r.lives || 3,
    sc: 0,
    cb: 0,
    n: 0,
    ok: 0,
    lite: typeof xLite === 'function' && xLite(),
  };
  g3Show(
    '<div class="gh"><span class="noic">' +
      esc(g.ic || '☄️') +
      ' ' +
      esc(g.n || '') +
      '</span>' +
      g3X +
      '</div><div class="ar"><div class="in"><div style="font-size:46px" class="noic">☄️</div><b style="font:900 22px var(--fd,system-ui)">Atamalar yog‘adi</b>' +
      '<div style="opacity:.85;line-height:1.5;max-width:300px">Pastdagi ta’rifga mos atamani <b>yerga tushmasdan</b> bosing. Xato bosish yoki o‘tkazib yuborish — 1 jon. Har to‘g‘ri javobdan keyin yomg‘ir tezlashadi.</div>' +
      '<button class="bt" onclick="g3YGo()">Boshlash</button></div></div>',
    'yom',
  );
}
function g3YGo() {
  vib(12);
  g3YC();
}
const g3Mul = () => Math.min(5, 1 + Math.floor(G3.cb / 3));
const g3Hearts = () =>
  [0, 1, 2]
    .map(
      i =>
        '<svg class="ic' +
        (i < G3.lv ? ' fill' : '') +
        '" style="color:' +
        (i < G3.lv ? '#F87171' : 'rgba(255,255,255,.35)') +
        '" aria-hidden="true"><use href="#i-heart"/></svg>',
    )
    .join('');
function g3YHud() {
  const h = $('g3Hp'),
    s = $('g3Sc'),
    m = $('g3Cb');
  if (h) {
    h.innerHTML = g3Hearts();
    h.setAttribute('aria-label', 'Jonlar: ' + G3.lv);
  }
  if (s) s.textContent = G3.sc;
  if (m) {
    const k = g3Mul();
    m.textContent = '×' + k;
    m.classList.toggle('hot', k > 1);
  }
}
function g3YC() {
  const S = G3;
  if (!S || S.fin) return;
  const c = S.cards[S.i];
  if (!c || S.lv <= 0) return g3End();
  const tp = /^[a-z]?(\d+)$/i.exec(String(c.t || ''));
  g3Show(
    '<div class="gh"><span class="noic">' +
      esc(S.g.ic || '☄️') +
      ' ' +
      esc(S.g.n || '') +
      '</span>' +
      g3X +
      '</div>' +
      '<div class="hb"><span id="g3Hp">' +
      g3Hearts() +
      '</span><span class="sc" id="g3Sc" aria-live="polite">' +
      S.sc +
      '</span><span class="cb" id="g3Cb">×1</span></div>' +
      '<div class="ar" id="g3Ar"><div class="fl" id="g3Fl"></div>' +
      c.o
        .map(
          (o, k) =>
            '<button class="dp" id="g3D' +
            k +
            '" onpointerdown="g3YA(' +
            k +
            ',event)" onclick="g3YA(' +
            k +
            ',event)">' +
            esc(o) +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<div class="df"><div class="t">Ta’rif' +
      (tp ? ' · ' + +tp[1] + '-mavzu' : '') +
      ' · ' +
      (S.i + 1) +
      '/' +
      S.cards.length +
      '</div>' +
      esc(c.d) +
      '</div>',
    'yom',
  );
  g3YHud();
  const ar = $('g3Ar');
  if (!ar) return;
  const H = ar.clientHeight,
    W = ar.clientWidth,
    ds = c.o.map((_, k) => $('g3D' + k)),
    hs = ds.map(d => d.offsetHeight),
    gap = Math.max(54, Math.max(...hs) * 0.8);
  // 2 qator: navbat bo'yicha chap/o'ng; har keyingi tomchi balandroqdan — bittalab tushadi
  const ord = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
  S.dr = ds.map((d, k) => {
    const j = ord.indexOf(k);
    d.style.left = (j % 2 ? W / 2 + 6 : 12) + 'px';
    return { k, el: d, h: hs[k], y: -hs[k] - j * gap, dead: 0 };
  });
  S.dr.forEach(o => {
    o.el.style.transform = 'translate3d(0,' + o.y + 'px,0)';
  });
  S.v = Math.min(G3YS.vmax, G3YS.v0 * (1 + G3YS.dv * S.i)) * H * (S.lite ? G3YS.lite : 1);
  S.H = H;
  S.lock = 0;
  S.t0 = 0;
  cancelAnimationFrame(S.raf);
  S.raf = requestAnimationFrame(g3YF);
}
function g3YF(ts) {
  const S = G3;
  if (!S || S.fin || S.lock || S.id !== 'yomgir') return;
  if (document.hidden) {
    S.t0 = 0;
    S.raf = requestAnimationFrame(g3YF);
    return;
  } // pauza — ilova yashirin
  const dt = S.t0 ? Math.min(0.05, (ts - S.t0) / 1e3) : 0,
    c = S.cards[S.i];
  S.t0 = ts;
  for (const o of S.dr) {
    if (o.dead) continue;
    o.y += S.v * dt;
    o.el.style.transform = 'translate3d(0,' + o.y + 'px,0)';
    if (o.y + o.h >= S.H) {
      if (o.k === c.c) return g3YMiss(o);
      o.dead = 1;
      o.el.style.visibility = 'hidden';
    }
  } // noto'g'ri atama yerga tushdi — jarimasiz
  S.raf = requestAnimationFrame(g3YF);
}
function g3YPt(o, t) {
  const ar = $('g3Ar');
  if (!ar || G3.lite) return;
  const p = document.createElement('div');
  p.className = 'pt';
  p.textContent = t;
  p.style.left = parseFloat(o.el.style.left) + 20 + 'px';
  p.style.top = Math.max(10, o.y) + 'px';
  ar.appendChild(p);
  setTimeout(() => p.remove(), 750);
}
function g3YLose() {
  const S = G3;
  S.lv--;
  S.cb = 0;
  try {
    sBAD();
  } catch (e) {}
  vib([40, 30, 40]);
  const f = $('g3Fl');
  if (f && !S.lite) {
    f.classList.remove('no');
    void f.offsetWidth;
    f.classList.add('no');
  }
  g3YHud();
}
function g3YA(k, e) {
  const S = G3;
  if (e && e.cancelable) e.preventDefault();
  if (!S || S.lock || S.fin || S.id !== 'yomgir') return;
  const c = S.cards[S.i],
    o = S.dr && S.dr[k];
  if (!o || o.dead) return;
  if (k === c.c) {
    S.lock = 1;
    cancelAnimationFrame(S.raf);
    S.n++;
    S.ok++;
    S.cb++;
    const add = 100 * g3Mul();
    S.sc += add;
    try {
      sOK();
    } catch (e) {}
    vib(10);
    o.el.classList.add('ok');
    o.el.style.transform = 'translate3d(0,' + o.y + 'px,0) scale(1.15)';
    g3YPt(o, '+' + add);
    g3YHud();
    setTimeout(g3YNext, S.lite ? 250 : 400);
    return;
  }
  o.dead = 1;
  o.el.classList.add('no');
  g3YLose(); // xato bosish — 1 jon, raund davom etadi
  if (S.lv <= 0) {
    S.lock = 1;
    S.n++;
    cancelAnimationFrame(S.raf);
    const r = S.dr[c.c];
    if (r) r.el.classList.add('ms');
    setTimeout(g3End, 1100);
  }
}
function g3YMiss(o) {
  const S = G3;
  S.lock = 1;
  S.n++;
  g3YLose();
  o.el.classList.add('ms');
  o.el.style.transform = 'translate3d(0,' + (S.H - o.h - 4) + 'px,0)';
  setTimeout(g3YNext, 1100);
} // to'g'risi yerga tushdi — ko'rsatiladi
function g3YNext() {
  const S = G3;
  if (!S || S.fin) return;
  S.i++;
  if (S.lv <= 0 || S.i >= S.cards.length) return g3End();
  g3YC();
}

/* ---------- 🔗 Malakalash zanjiri ---------- */
const G3Z = ['Jinoyat', 'Bosqich', 'Modda'];
function g3Zan(g, r) {
  G3 = {
    id: 'zanjir',
    fan: r.fan || '',
    lb: r.lb || G3Z,
    g,
    cases: r.cases,
    ci: 0,
    si: 0,
    pk: null,
    n: 0,
    ok: 0,
    res: [],
  };
  g3ZD();
}
function g3ZD() {
  const cs = G3.cases[G3.ci],
    sp = cs.steps[G3.si],
    pk = G3.pk,
    rs = G3.res[G3.ci] || [],
    ok = pk === sp.c;
  const chips = cs.steps
    .map((_, j) => {
      const v = rs[j];
      return (
        '<span class="' +
        (v === true ? 'k' : v === false ? 'x' : j === G3.si ? 'c' : '') +
        '">' +
        (j + 1) +
        (v === true ? ' ✓ ' : v === false ? ' ✗ ' : ' · ') +
        (G3.lb[j] || 'Qadam') +
        '</span>'
      );
    })
    .join('');
  let h =
    '<div class="gh"><span class="noic">' +
    esc(G3.g.ic || '🔗') +
    ' Holat ' +
    (G3.ci + 1) +
    ' / ' +
    G3.cases.length +
    '</span>' +
    g3X +
    '</div><div class="ch">' +
    chips +
    '</div>' +
    '<div class="hl"><b>Holat.</b> ' +
    esc(cs.t) +
    '</div><div class="q">' +
    esc(sp.q) +
    '</div>' +
    sp.o
      .map(
        (o, k) =>
          '<button class="zo' +
          (pk == null ? '' : k === sp.c ? ' ok' : k === pk ? ' no' : '') +
          '"' +
          (pk == null ? ' onclick="g3ZA(' + k + ')"' : '') +
          '>' +
          'ABCD'[k] +
          '. ' +
          esc(o) +
          (pk != null && k === sp.c ? ' ✓' : '') +
          '</button>',
      )
      .join('');
  if (pk != null) {
    const more = ok && G3.si < cs.steps.length - 1,
      last = G3.ci >= G3.cases.length - 1;
    h +=
      '<div class="ex ' +
      (ok ? 'k' : 'x') +
      '">' +
      (ok ? '✓ ' : '✗ ') +
      esc(sp.e || '') +
      (sp.s
        ? '<div class="s">' +
          String(sp.s)
            .split(' | ')
            .map(x => '📚 Manba: ' + esc(x))
            .join('<br>') +
          '</div>'
        : '') +
      '</div>' +
      '<button class="bt" onclick="g3ZN()">' +
      (more ? 'Keyingi qadam ›' : last ? 'Natija ›' : 'Keyingi holat ›') +
      '</button>';
  }
  g3Show(h, 'zan');
}
function g3ZA(k) {
  if (!G3 || G3.pk != null) return;
  const sp = G3.cases[G3.ci].steps[G3.si],
    ok = k === sp.c;
  G3.pk = k;
  G3.n++;
  if (ok) G3.ok++;
  (G3.res[G3.ci] = G3.res[G3.ci] || [])[G3.si] = ok;
  try {
    ok ? sOK() : sBAD();
  } catch (e) {}
  vib(ok ? 10 : [40, 30, 40]);
  g3ZD();
}
function g3ZN() {
  const cs = G3.cases[G3.ci],
    ok = G3.pk === cs.steps[G3.si].c;
  G3.pk = null; // xato — shu holat zanjiri tugaydi
  if (ok && G3.si < cs.steps.length - 1) G3.si++;
  else {
    G3.ci++;
    G3.si = 0;
  }
  if (G3.ci >= G3.cases.length) return g3End();
  g3ZD();
}

/* ---------- yakun ---------- */
async function g3End(quit) {
  const S = G3;
  if (!S || S.fin) return;
  S.fin = 1;
  cancelAnimationFrame(S.raf);
  if (quit && !S.n) {
    G3 = null;
    return;
  } // hech narsa javob berilmagan — natija yuborilmaydi
  let r = null;
  try {
    r = await api(Object.assign({ a: 'g31.finish', id: S.id, n: S.n, ok: S.ok }, cId()), 12000, 0, true);
  } catch (e) {}
  if (quit) return;
  const yom = S.id === 'yomgir',
    bk = 'g3s_' + S.id + (S.fan && S.fan !== 'jh' ? '_' + S.fan : ''),
    pb = ld(bk, 0),
    val = yom ? S.sc : S.ok,
    rec = val > 0 && val > pb;
  if (rec) sv(bk, val);
  const tot = yom ? S.n : S.cases.reduce((a, c) => a + c.steps.length, 0);
  G3 = S;
  g3Show(
    '<div class="gh"><span class="noic">' +
      esc(S.g.ic || '🎮') +
      ' ' +
      esc(S.g.n || '') +
      '</span>' +
      g3X +
      '</div><div class="rs"><div class="ei noic">' +
      (rec ? '🏆' : esc(S.g.ic || '🎮')) +
      '</div>' +
      '<div class="big">' +
      (yom ? S.sc : S.ok + ' / ' + tot) +
      '</div><p>' +
      (yom ? S.ok + ' ta to‘g‘ri · ' + S.n + ' ta atama' : 'ta to‘g‘ri qadam') +
      '</p>' +
      '<p><b>' +
      (r && r.ok ? '+' + (r.xp || 0) + ' XP' : 'Natija saqlanmadi — internet yo‘q') +
      '</b></p><p class="dm">' +
      (yom ? 'Rekord: ' + Math.max(pb, val) + ' ball · ' : '') +
      'eng ko‘p to‘g‘ri: ' +
      Math.max(S.ok, (r && r.best) || 0) +
      '</p></div>' +
      '<button class="bt" onclick="g31Play(\'' +
      S.id +
      '\')">↻ Yana o‘ynash</button>' +
      (typeof v3ShareSheet === 'function' ? '<button class="bt g" onclick="g3Share()">📤 Ulashish</button>' : '') +
      '<button class="bt g" onclick="g3List()">O‘yinlar</button>',
    S.id === 'yomgir' ? 'yom' : 'zan',
  );
  if (rec)
    setTimeout(() => {
      try {
        xScene('trophy', 'Yangi rekord!', yom ? S.sc + ' ball' : S.ok + ' ta to‘g‘ri');
      } catch (e) {}
    }, 400);
  else {
    try {
      sWIN();
    } catch (e) {}
  }
  try {
    centerCard(1);
  } catch (e) {}
}
function g3Share() {
  const S = G3;
  if (!S) return;
  const yom = S.id === 'yomgir',
    big = yom ? String(S.sc) : S.ok + '/' + S.n,
    nm = S.g.n || '';
  g3Close();
  v3ShareSheet({
    tag: nm,
    big,
    sub: yom ? S.ok + ' ta to‘g‘ri' : 'to‘g‘ri qadam',
    cap: (S.g.ic || '🎮') + ' <b>' + esc(nm) + '</b>: ' + big + (yom ? ' ball' : '') + '\nSen nechta topasan? 👇',
    btn: (S.g.ic || '🎮') + ' Men ham o‘ynayman',
  });
}
