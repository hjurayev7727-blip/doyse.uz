/* DHN Arena (09.10, 16-poll, docs/QARORLAR-DHN.md) — DOYSE ichida 2-fan «Davlat va huquq nazariyasi».
   Bosh sahifa tepasida fan almashtirgich (⚖ Jinoyat huquqi | 🏛 DHN, tanlov eslab qolinadi). DHN tanlanganda:
   Blits (10 savol · har biriga 20 s) — har kuni birinchi bo'lib taklif qilinadi; 15 mavzu yo'li; Diagnostika; Xatolar; Kartochkalar; haftalik Blits TOP-10.
   Javoblar act.add orqali umumiy XP/seriyaga qo'shiladi. Server: src/dhn.mjs. startapp: hub_dhn (Blits bilan ochiladi). */
let FAN = null,
  DHH = null,
  DH = null,
  DHC = null;
const dhDay = () => tkDay();
const dhMs = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' s';
const dhOpenTxt = () => {
  const o = (DHH && DHH.open) || [];
  const N = ((DHH && DHH.topics) || []).length || 15;
  return o.length && o.length < N ? o.map(t => +t.slice(1)).join(', ') + '-mavzulardan' : N + ' mavzudan aralash';
};
/* 09.10 kech: arena fanlari reestri (src/arena.mjs bilan bir xil) — nom, belgi, ranglar; talaba guruhidan */
const AR_C = {
  DHN: { lab: 'DHN-1', s: 'DHN', n: 'Davlat va huquq nazariyasi', ic: '🏛', c: ['#12A27A', '#68635A', '#59554D'] },
  XOH: { lab: 'XOH-1', s: 'XOH', n: 'Xalqaro ommaviy huquq', ic: '🌐', c: ['#F5C451', '#726D63', '#4E4B44'] },
  KH: { lab: 'KH-1', s: 'KH', n: 'Konstitutsiyaviy huquq', ic: '🇺🇿', c: ['#F28B9C', '#BE185D', '#86198F'] },
  FH: { lab: 'FH-1', s: 'FH', n: 'Fuqarolik huquqi', ic: '📜', c: ['#D9D4CB', '#605C53', '#43403A'] },
  MOL: { lab: 'MOL-1', s: 'Moliya', n: 'Moliya huquqi', ic: '💰', c: ['#10B981', '#047857', '#065F46'] },
  MUL: { lab: 'MUL-1', s: 'Mulk', n: 'Mulk huquqi', ic: '🏠', c: ['#84CC16', '#3F6212', '#365314'] },
  MH: { lab: 'MH-1', s: 'Mehnat', n: 'Mehnat huquqi', ic: '👷', c: ['#F97316', '#C2410C', '#9A3412'] },
};
const grN = () => (ME && ME.sgr ? ME.sgr + '-guruh' : ''); /* v31: faqat seminar guruhi (arena fani guruhsiz) */
const ARU = () => AR_C[(typeof ME !== 'undefined' && ME && ME.gr) || ''] || AR_C.DHN,
  AI = () => ARU().ic,
  AS = () => ARU().s,
  AN = () => ARU().n;
function arColors() {
  const c = ARU().c,
    r = document.documentElement.style;
  r.setProperty('--dh', c[0]);
  r.setProperty('--dh2', c[1]);
  r.setProperty('--dhd', c[2]);
}
const dhSrc = s =>
  s
    ? '<div class="dhSrc">' +
      String(s)
        .split(' | ')
        .map(x => '📚 Manba: ' + esc(x))
        .join('<br>') +
      '</div>'
    : '';

(function () {
  const st = document.createElement('style');
  st.textContent =
    ':root{--dh:#12A27A;--dh2:#68635A;--dhd:#59554D}' +
    '#dhnH .card.dhHero{background:linear-gradient(135deg,var(--dh),var(--dh2))!important;border:0!important;box-shadow:0 5px 0 var(--dhd)!important;color:#fff;cursor:pointer}' +
    '.dhHero .dim{color:rgba(255,255,255,.85)!important}.dhHero .tagA{background:rgba(255,255,255,.2);color:#D7FFFB}' +
    '.dhBtn{background:#fff!important;color:var(--dhd)!important;box-shadow:0 4px 0 rgba(0,0,0,.18)!important;font-weight:900}' +
    '.dhG{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}.dhG button{border:0;border-radius:14px;padding:12px 4px;font-weight:800;font-size:12.5px;color:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px}' +
    '.dhG button span{font-size:22px}.dhG button:nth-child(1){background:#7E796E;box-shadow:0 4px 0 #524E47}.dhG button:nth-child(2){background:#E5484D;box-shadow:0 4px 0 #A92F33}.dhG button:nth-child(3){background:#F59E0B;box-shadow:0 4px 0 #B45309}' +
    '.dhT{display:flex;gap:10px;align-items:center;padding:10px 12px;margin:6px 0;cursor:pointer}.dhT .nn{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:13px;background:#E6F7F6;color:var(--dhd);flex:none}' +
    '.dhT .nn.ok{background:var(--dh);color:#fff}.dhT .bb{height:5px;border-radius:5px;background:#EBEAE8;margin-top:5px}.dhT .bb b{display:block;height:5px;border-radius:5px;background:var(--dh)}' +
    '.dhSrc{font-size:12px;color:var(--dhd);margin-top:6px;font-weight:700}' +
    '.dhTN{display:flex;gap:10px;margin-top:12px}.dhTN button{flex:1;padding:16px 0;border-radius:14px;border:0;font-weight:900;font-size:16px;color:#fff;cursor:pointer}' +
    '.dhTN button:first-child{background:#16A34A;box-shadow:0 4px 0 #0F7A36}.dhTN button:last-child{background:#E5484D;box-shadow:0 4px 0 #A92F33}.dhTN button:disabled{opacity:.45}.dhTN button.pick{outline:4px solid #22211E;opacity:1}' +
    '.dhTop{display:flex;justify-content:space-between;padding:7px 4px;border-bottom:1px solid var(--line);font-size:13.5px}.dhTop.me{background:#E6F7F6;border-radius:8px}' +
    '.dhCard{min-height:210px;border-radius:20px;padding:22px 18px;display:flex;flex-direction:column;justify-content:center;text-align:center;cursor:pointer;user-select:none;background:linear-gradient(135deg,var(--dh),var(--dh2));color:#fff;box-shadow:0 6px 0 var(--dhd)}' +
    '.dhCard.back{background:#fff;color:var(--txt);border:2px solid var(--line);box-shadow:0 6px 0 var(--line);text-align:left}' +
    '#sheet.dhFull{align-items:stretch}#sheet.dhFull #sheetIn{max-width:none;max-height:none;height:100%;border-radius:0;transform:none;display:flex;flex-direction:column;padding:calc(16px + env(safe-area-inset-top)) 18px calc(20px + env(safe-area-inset-bottom))}' +
    '#sheet.dhFull .dhQ{font-size:21px;margin:18px 0 16px}#sheet.dhFull .dhO{padding:17px 16px;font-size:16px;margin:8px 0}#sheet.dhFull .dhTN button{padding:26px 0;font-size:20px}#sheet.dhFull .dhTimer{height:9px}' +
    ".dhQ{font-weight:800;font-size:16px;line-height:1.45;margin:8px 0 10px;font-family:'Source Serif 4',Georgia,serif}.dhO{display:block;width:100%;text-align:left;margin:6px 0;padding:12px 14px}" +
    '.kO{display:flex;gap:10px;align-items:center;width:100%;text-align:left;border:0;border-radius:16px;margin:8px 0;padding:16px;color:#fff;font-weight:800;font-size:16px;line-height:1.35;box-shadow:0 4px 0 rgba(0,0,0,.25);cursor:pointer}.kO span{font-size:20px;flex:none}.kO:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.25)}' +
    'body.dhnU .evB,body.dhnSem .evB{display:none!important}' +
    '.dhSpin{width:38px;height:38px;border-radius:50%;border:4px solid #CDEFEC;border-top-color:var(--dh);margin:22px auto 0;animation:dhsp 1s linear infinite}@keyframes dhsp{to{transform:rotate(360deg)}}' +
    '.dhTimer{height:6px;border-radius:6px;background:#EBEAE8;margin:8px 0}.dhTimer b{display:block;height:6px;border-radius:6px;background:var(--dh);transition:width 1s linear}';
  document.head.appendChild(st);
})();

/* ---------- DHN bosh sahifasi joyi (v32: yashirin #fanSw va fanSet olib tashlandi — fan almashtirish xt sarlavhasida, v3Fans) ---------- */
function fanApply() {
  const h = $('homeA');
  if (!h) return;
  dhInstall();
  FAN = isDhnU() ? 'dhn' : 'jh';
  if (FAN === 'dhn') arColors();
  const c = $('center');
  let d = $('dhnH');
  if (!d) {
    d = document.createElement('div');
    d.id = 'dhnH';
    if (c) c.after(d);
    else h.prepend(d);
  }
  if (c) c.style.display = FAN === 'dhn' ? 'none' : '';
  d.style.display = FAN === 'dhn' ? '' : 'none';
  if (FAN === 'dhn') {
    dhPaint();
    if (!DHH && !dhLoad.ld) dhLoad();
  }
  if (isDhnU()) dhMashq();
}
const _mhDh = modeHub;
modeHub = function (h) {
  const cm = /^dhnc_([A-Za-z0-9]{4,6})$/.exec(h || '');
  if (cm) {
    FAN = 'dhn';
    sv('fan', 'dhn');
    sv('dhB_' + ((typeof ME !== 'undefined' && ME && ME.gr) || '') + '_' + tkDay(), 1);
    setTimeout(() => {
      fanApply();
      dhCls(cm[1]);
    }, 500);
    return true;
  }
  if (h === 'dhn' || h === 'dhn_blitz') {
    FAN = 'dhn';
    sv('fan', 'dhn');
    setTimeout(() => {
      fanApply();
      dhIntro(1);
    }, 500);
    return true;
  }
  return _mhDh(h);
};

async function dhLoad(intro) {
  if (!cId()) return;
  dhLoad.ld = 1;
  const ck = 'dhh_' + ((ME && ME.gr) || '');
  if (!DHH) {
    const c = ld(ck, null);
    if (c && c.ok) {
      DHH = c;
      try {
        dhPaint();
        if (isDhnU() && $('mashq') && !$('mashq').classList.contains('hide')) dhMashq();
      } catch (e) {}
    }
  } /* keshdan darhol (09.10 kech) */
  try {
    const r = await api(Object.assign({ a: 'dhn.home' }, cId()), 10000, 0, true);
    if (r && r.ok) {
      DHH = r;
      sv(ck, r);
      dhPaint();
      if (isDhnU() && $('mashq') && !$('mashq').classList.contains('hide')) dhMashq();
      if (
        FAN === 'dhn' &&
        !ld('dhB_' + ((typeof ME !== 'undefined' && ME && ME.gr) || '') + '_' + dhDay(), 0) &&
        !$('sheet').classList.contains('on') &&
        !DHC_ON &&
        !(DH && !DH.end) &&
        !/hub=dhnc_/.test(location.search)
      )
        setTimeout(() => dhIntro(), intro ? 300 : 900);
    }
  } catch (e) {}
  dhLoad.ld = 0;
}

/* ---------- DHN bosh sahifasi ---------- */
function dhPaint() {
  const d = $('dhnH');
  if (!d) return;
  const H = DHH || {},
    s = CST || {};
  const nm = String((ME && ME.name) || '')
      .trim()
      .split(/\s+/),
    first = nm[1] || nm[0] || '',
    done = ld('dhB_' + ((typeof ME !== 'undefined' && ME && ME.gr) || '') + '_' + dhDay(), 0),
    me = H.me;
  const op = H.open || [],
    tp = (H.topics || [])
      .map((x, i) => {
        const p = (H.prog || {})[x.t] || [0, 0],
          acc = p[0] ? Math.round((p[1] * 100) / p[0]) : 0,
          ok = p[0] >= 5 && acc >= 80,
          isO = !op.length || op.includes(x.t);
        return (
          '<div class="card glass dhT" style="' +
          (isO ? '' : 'opacity:.55') +
          '" onclick="dhTopic(\'' +
          x.t +
          '\')"><div class="nn' +
          (ok ? ' ok' : '') +
          '">' +
          (ok ? '✓' : i + 1) +
          '</div><div style="flex:1;min-width:0"><div style="font-weight:800;font-size:13.5px;line-height:1.3">' +
          esc(x.n) +
          '</div><div class="bb"><b style="width:' +
          acc +
          '%"></b></div></div><div class="dim" style="font-size:11.5px;white-space:nowrap">' +
          (p[0] ? acc + '%' : isO ? '<b style="color:var(--dhd)">o‘tilgan</b>' : 'keyinroq') +
          '</div></div>'
        );
      })
      .join('');
  d.innerHTML =
    '<div class="hA"><div><div class="dim">' +
    (grN() ? esc(grN()) + ' · ' : '') +
    esc(AN()) +
    '</div><div class="hi"><span>Salom</span>, ' +
    esc(
      (() => {
        const w = String((ME && ME.name) || '')
          .trim()
          .split(/\s+/);
        return w[1] || w[0] || '';
      })(),
    ) +
    '</div></div><div class="pillS">🔥 ' +
    (s.streak || 0) +
    '</div></div>' +
    '<div class="card glass dhHero" onclick="dhIntro()"><span class="tagA">⚡ BLITS · ' +
    (done ? 'BUGUN O‘YNALDI' : 'BUGUNGI') +
    '</span><div style="font:900 24px var(--hf,inherit);margin:8px 0 2px">10 savol · har biriga 20 s</div>' +
    '<div class="dim" style="font-size:13px">' +
    (me
      ? 'Bu hafta: <b style="color:#fff">' + me.s + '/10 · ' + dhMs(me.ms) + '</b> · ' + me.place + '-o‘rin'
      : 'Haftalik TOP-10 ga kiring — tezlik va aniqlik') +
    '</div>' +
    '<button class="btn dhBtn mt" onclick="event.stopPropagation();dhStart(\'b\')">' +
    (done ? '↻ Yana o‘ynash' : 'BLITSNI BOSHLASH') +
    '</button></div>' +
    '<div class="dhG"><button onclick="dhStart(\'d\')"><span>🧭</span>Diagnostika</button><button onclick="dhStart(\'x\')"><span>🔁</span>Xatolar' +
    (H.mist ? ' (' + H.mist + ')' : '') +
    '</button><button onclick="dhCardsPick()"><span>🃏</span>Kartochka</button></div><div class="dhG" style="margin-top:8px"><button onclick="dhVarSheet()"><span>🎓</span>Imtihon</button><button onclick="dhStart(\'s\')"><span>🧠</span>Aqlli mashq</button></div>' +
    (H.diag
      ? '<div class="card glass" style="font-size:13px;margin-bottom:8px">🧭 Darajangiz: <b style="color:var(--dhd)">' +
        esc(H.diag.level) +
        '</b> · ' +
        H.diag.pct +
        '%' +
        (H.diag.weak && H.diag.weak.length
          ? '<div class="dim" style="margin-top:3px">Zaif: ' + H.diag.weak.map(x => esc(x.n)).join(', ') + '</div>'
          : '') +
        '</div>'
      : '') +
    '<h2 style="margin:14px 0 4px;font-size:18px">' +
    (((DHH && DHH.topics) || []).length || 15) +
    ' mavzu</h2>' +
    (tp || '<div class="dim">Yuklanmoqda…</div>') +
    '<h2 style="margin:16px 0 6px;font-size:18px">🏆 Haftalik Blits TOP-10</h2><div class="card glass">' +
    ((H.top || []).length
      ? H.top
          .map(
            (x, i) =>
              '<div class="dhTop' +
              (x.me ? ' me' : '') +
              '"><span>' +
              (['🥇', '🥈', '🥉'][i] || i + 1 + '.') +
              ' ' +
              esc(x.nm) +
              ' <span class="dim" style="font-size:11.5px">' +
              esc(x.gr) +
              '</span></span><b>' +
              x.s +
              '/10 · ' +
              dhMs(x.ms) +
              '</b></div>',
          )
          .join('')
      : '<div class="dim" style="font-size:13px">Bu hafta hali hech kim o‘ynamadi — birinchi bo‘ling!</div>') +
    '</div>';
}

/* ---------- to'liq ekran (09.10 poll: Blits talaba telefonida butun ekranni egallaydi) ---------- */
const dhFull = on => {
  dhObs();
  const sh = $('sheet');
  if (sh) sh.classList.toggle('dhFull', !!on);
  if (on)
    try {
      TGW && TGW.expand && TGW.expand();
    } catch (e) {}
};
// oyna yopilganda to'liq ekran rejimi o'chadi (closeSheet ilova skriptida keyinroq e'lon qilinadi — shuning uchun kuzatuvchi)
function dhObs() {
  const sh = $('sheet');
  if (dhObs.d || !sh) return;
  dhObs.d = 1;
  new MutationObserver(() => {
    if (!sh.classList.contains('on') && sh.classList.contains('dhFull')) sh.classList.remove('dhFull');
  }) /* faqat bor bo'lsa: classList.remove klass bo'lmasa ham atributni qayta yozadi → kuzatuvchi cheksiz aylanardi (qotish, 09.10) */
    .observe(sh, { attributes: true, attributeFilter: ['class'] });
}

/* ---------- Blits taklifi (DHN ochilganda — har kuni birinchi) ---------- */
function dhIntro(force) {
  if (
    !force &&
    ld('dhB_' + ((typeof ME !== 'undefined' && ME && ME.gr) || '') + '_' + dhDay(), 0) &&
    $('sheet').classList.contains('on')
  )
    return;
  dhFull(0);
  cSheet(
    '<div style="text-align:center"><div style="font-size:46px">⚡</div><h2 style="margin:4px 0">' +
      AS() +
      ' Blits</h2><div class="dim" style="font-size:14px;line-height:1.55">10 ta tezkor savol — <b>har biriga 20 soniya</b>.<br>To‘g‘ri/Noto‘g‘ri va 4 variantli savollar — ' +
      dhOpenTxt() +
      '.</div>' +
      '<div class="card glass mt" style="font-size:13px;text-align:left;line-height:1.6">✅ Har to‘g‘ri javob — XP va 🔥 seriya<br>🏆 Eng yaxshi natija — haftalik TOP-10 ga<br>🧭 Xatolar — zaif mavzular tahliliga</div>' +
      '<button class="btn mt" style="background:linear-gradient(135deg,var(--dh),var(--dh2))!important;color:#fff!important;box-shadow:0 4px 0 var(--dhd)!important" onclick="dhStart(\'b\')">BOSHLASH</button><button class="btn ghost mt" onclick="sv(\'dhB_\'+dhDay(),1);closeSheet()">Keyinroq</button></div>',
  );
}

/* ---------- Sinf Blitsi v3 — KAHOOT uslubi (09.10 poll): savol proyektorda, hamma bir vaqtda; telefon server holatini har ~1.5 s o'qiydi.
   Ekran faqat serverdan keladigan holatdan chiziladi — ilova fonga o'tsa/aloqa uzilsa, qaytganda o'zi davom etadi (qotmaydi). ---------- */
let KG = null,
  DHC_ON = 0; // KG: {code, st, off (server soati farqi), tm, ti, fails, ans:{qi,j}, seen:{}}
const KCOL = [
  ['#E5484D', '▲'],
  ['#726D63', '◆'],
  ['#E8A317', '●'],
  ['#16A34A', '■'],
];
const kNow = () => Date.now() + (KG ? KG.off : 0);
function kStop() {
  if (!KG) return;
  clearTimeout(KG.tm);
  clearInterval(KG.ti);
  KG = null;
}
function dhCls(code) {
  if (!needId()) return;
  DHC_ON = 1;
  code = String(code || '').toUpperCase();
  if (DH && !DH.end) {
    clearInterval(DH.tm);
    DH.end = 1;
  }
  if (KG && KG.code === code) return kPoll();
  kStop();
  KG = { code, fails: 0, off: 0, seen: {}, key: '' };
  dhFull(1);
  cSheet(
    '<div style="text-align:center;margin:auto 0"><div class="dhSpin"></div><div class="dim" style="margin-top:14px">Sinf Blitsiga ulanmoqda…</div></div>',
  );
  KG.ti = setInterval(kTick, 250);
  kPoll();
}
async function kPoll() {
  if (!KG) return;
  clearTimeout(KG.tm);
  const code = KG.code;
  let r = null;
  try {
    r = await api(Object.assign({ a: 'dhn.cls.st', code }, cId()), 8000, 0, true);
  } catch (e) {}
  if (!KG || KG.code !== code) return;
  if (!r || (!r.ok && r.err !== 'cls' && r.err !== 'auth')) {
    KG.fails++;
    kNet(1);
    KG.tm = setTimeout(kPoll, Math.min(5000, 1200 + KG.fails * 600));
    return;
  }
  KG.fails = 0;
  kNet(0);
  if (r.err === 'cls') {
    kStop();
    dhFull(0);
    return cSheet(
      '<div style="text-align:center"><div style="font-size:42px">🏁</div><h2 style="margin:4px 0">Sinf Blitsi yakunlangan</h2><div class="dim">Ustoz yangi QR ko‘rsatsa — o‘shani skanerlang.</div></div><button class="btn ghost mt" onclick="closeSheet()">' +
        AI() +
        ' ' +
        AS() +
        '</button>',
    );
  }
  if (r.err === 'auth') {
    kStop();
    dhFull(0);
    return cSheet('<div class="dim">Profilingiz tasdiqlanmadi — DOYSE boti orqali qayta kiring.</div>');
  }
  KG.off = r.now - Date.now();
  KG.st = r;
  kRender();
  const ph = r.ph,
    d =
      ph === 'pre'
        ? Math.max(300, Math.min(1500, r.qts - r.now))
        : ph === 'q' || ph === 'r'
          ? 1400
          : ph === 'end'
            ? 3000
            : 2000;
  KG.tm = setTimeout(kPoll, d);
}
function kNet(on) {
  const e = $('kNet');
  if (e) e.style.display = on ? 'block' : 'none';
}
const kBar =
  '<div id="kNet" style="display:none;background:#E5484D;color:#fff;border-radius:10px;padding:6px 10px;font-size:12.5px;font-weight:800;margin-bottom:8px;text-align:center">📶 Aloqa sekin — qayta ulanmoqda…</div>';
function kTick() {
  if (!KG || !KG.st) return;
  const r = KG.st,
    t = kNow();
  if (r.ph === 'pre') {
    const e = $('kCd');
    if (e) e.textContent = Math.max(1, Math.ceil((r.qts - t) / 1000));
    if (t >= r.qts && !KG.pp) {
      KG.pp = 1;
      kPoll();
    }
  }
  if (r.ph === 'q') {
    const l = Math.max(0, r.qts + r.qsec * 1000 - t),
      e = $('kT'),
      b = $('kTb');
    if (e) {
      e.textContent = Math.ceil(l / 1000);
      e.style.color = l <= 5000 ? 'var(--bad)' : 'var(--dhd)';
    }
    if (b) b.style.width = l / (r.qsec * 10) + '%';
    if (l <= 0 && !KG.tp) {
      KG.tp = 1;
      kPoll();
    }
  }
}
function kRender() {
  const r = KG.st,
    qi = r.qi,
    mine = KG.ans && KG.ans.g === r.g && KG.ans.qi === qi ? KG.ans.j : r.a,
    key = [r.g, r.ph, qi, mine, r.pl].join('|');
  if (key === KG.key) return;
  KG.key = key;
  KG.pp = 0;
  KG.tp = 0;
  const hd =
    '<div class="dim" style="display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:900;letter-spacing:1px"><span>👨‍🏫 SINF BLITSI' +
    (r.g > 1 ? ' · ' + r.g + '-O‘YIN' : '') +
    '</span><span>' +
    (qi >= 0 && r.ph !== 'end' ? qi + 1 + '/' + r.n : '') +
    '</span></div>';
  if (r.ph === 'lobby')
    return cSheet(
      kBar +
        hd +
        '<div style="text-align:center;margin:auto 0"><div style="font-size:60px">✅</div><h2 style="margin:6px 0">Siz o‘yindasiz!</h2><div style="font-size:18px;font-weight:800;color:var(--dhd)">' +
        esc(r.nm) +
        '</div><div class="dim" style="margin-top:12px;font-size:14px;line-height:1.55">Ismingiz ekranda ko‘rinmoqda.<br>Ustoz o‘yinni boshlashini kuting.</div><div class="dhSpin"></div></div>',
    );
  if (r.ph === 'pre')
    return cSheet(
      kBar +
        hd +
        '<div style="text-align:center;margin:auto 0"><div class="dim" style="font-size:15px;font-weight:800">' +
        (qi + 1) +
        '-savol</div><div id="kCd" style="font:900 120px/1.1 var(--hf,inherit);color:var(--dhd);margin:18px 0">3</div><div class="dim">Diqqat — savol ekranda va telefoningizda</div></div>',
    );
  if (r.ph === 'pause')
    return cSheet(
      kBar +
        hd +
        '<div style="text-align:center;margin:auto 0"><div style="font-size:56px">⏸</div><h2>Ustoz pauza qildi</h2><div class="dim">Davom etishini kuting</div></div>',
    );
  if (r.ph === 'closed') {
    kStop();
    dhFull(0);
    return cSheet(
      '<div style="text-align:center"><div style="font-size:42px">🏁</div><h2 style="margin:4px 0">Sinf Blitsi yakunlandi</h2><div class="dim">Natijalar ustoz ekranida. Rahmat!</div></div><button class="btn ghost mt" onclick="closeSheet()">' +
        AI() +
        ' ' +
        AS() +
        '</button>',
    );
  }
  const q = r.q;
  if (r.ph === 'q' && q) {
    const tn = q.k === 'tn';
    if (mine != null)
      return cSheet(
        kBar +
          hd +
          '<div class="dhTimer"><b id="kTb" style="width:100%;transition:width .25s linear"></b></div><div style="text-align:center;margin:auto 0"><div style="font-size:50px">⏳</div><h2 style="margin:6px 0">Javobingiz qabul qilindi</h2>' +
          '<div style="display:inline-block;margin:10px 0;padding:12px 16px;border-radius:14px;color:#fff;font-weight:800;background:' +
          (tn ? (mine === 0 ? '#16A34A' : '#E5484D') : KCOL[mine][0]) +
          '">' +
          (tn ? '' : KCOL[mine][1] + ' ') +
          esc(q.o[mine]) +
          '</div><div class="dim">Boshqalar javob bermoqda… <b id="kT"></b></div></div>',
      );
    return cSheet(
      kBar +
        hd +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><span class="dim" style="font-size:12px;font-weight:800">' +
        (tn ? 'TO‘G‘RIMI?' : q.k === 'kz' ? '📂 VAZIYAT' : '') +
        '</span><b id="kT" style="font-size:26px;color:var(--dhd)">' +
        r.qsec +
        '</b></div><div class="dhTimer"><b id="kTb" style="width:100%;transition:width .25s linear"></b></div>' +
        '<div class="notr dhQ">' +
        esc(q.q) +
        '</div>' +
        (tn
          ? '<div class="dhTN"><button onclick="kAns(0)">✓ To‘g‘ri</button><button onclick="kAns(1)">✗ Noto‘g‘ri</button></div>'
          : q.o
              .map(
                (o, j) =>
                  '<button class="kO" style="background:' +
                  KCOL[j][0] +
                  '" onclick="kAns(' +
                  j +
                  ')"><span>' +
                  KCOL[j][1] +
                  '</span>' +
                  esc(o) +
                  '</button>',
              )
              .join('')),
    );
  }
  if (r.ph === 'r' && q) {
    const ok = mine === q.c,
      sk = 'g' + r.g + 'q' + qi;
    if (!KG.seen[sk]) {
      KG.seen[sk] = 1;
      if (mine != null) actTrack(ok);
      ok ? sOK() : mine != null ? sBAD() : 0;
      vib(ok ? 20 : [40, 60, 40]);
      if (ok) confetti(12);
    }
    return cSheet(
      kBar +
        hd +
        '<div style="text-align:center;margin:auto 0"><div style="font-size:64px">' +
        (ok ? '✅' : mine == null ? '⏱' : '❌') +
        '</div><h2 style="margin:4px 0;color:' +
        (ok ? 'var(--ok)' : 'var(--bad)') +
        '">' +
        (ok ? 'To‘g‘ri!' : mine == null ? 'Javob bermadingiz' : 'Noto‘g‘ri') +
        '</h2>' +
        '<div class="card glass" style="text-align:left;margin-top:12px;font-size:14px;line-height:1.5"><div class="dim" style="font-size:12px;font-weight:800">TO‘G‘RI JAVOB</div><b class="notr">' +
        esc(q.k === 'tn' ? (q.c === 0 ? 'To‘g‘ri' : 'Noto‘g‘ri') : q.o[q.c]) +
        '</b><div class="dim notr" style="margin-top:6px">' +
        esc(q.e || '') +
        '</div>' +
        dhSrc(q.s) +
        '</div>' +
        (r.pl
          ? '<div style="margin-top:14px;font-size:17px">Hozir <b style="color:var(--dhd);font-size:24px">' +
            r.pl +
            '-o‘rin</b> <span class="dim">/ ' +
            r.of +
            '</span></div>'
          : '') +
        '</div>',
    );
  }
  if (r.ph === 'end') {
    const sk = 'end' + r.g;
    if (!KG.seen[sk]) {
      KG.seen[sk] = 1;
      if (r.pl && r.pl <= 3) {
        confetti(60);
        try {
          sWIN();
        } catch (e) {}
      } else confetti(20);
    }
    const wr = (r.rev || []).filter(x => x.a !== x.c);
    return cSheet(
      kBar +
        hd +
        '<div style="text-align:center;margin-top:20px"><div style="font-size:56px">' +
        (['🥇', '🥈', '🥉'][r.pl - 1] || '🏁') +
        '</div><h2 style="margin:4px 0">O‘yin tugadi</h2><div style="font-size:46px;font-weight:900;margin:6px 0">' +
        (r.s ?? '—') +
        ' / ' +
        r.n +
        '</div>' +
        (r.pl
          ? '<div style="font-size:18px">Sinfda <b style="color:var(--dhd)">' +
            r.pl +
            '-o‘rin</b> <span class="dim">/ ' +
            r.of +
            '</span></div>'
          : '') +
        '<div style="color:var(--dhd);font-weight:900;margin-top:8px">📡 Natijangiz ustoz ekranida</div></div>' +
        (wr.length
          ? '<details class="card glass mt"><summary style="font-weight:800;cursor:pointer">Xatolarni ko‘rish (' +
            wr.length +
            ')</summary>' +
            wr
              .map(
                x =>
                  '<div style="border-top:1px solid var(--line);padding:8px 0;font-size:13px;line-height:1.45"><div class="notr" style="font-weight:700">' +
                  esc(x.q) +
                  '</div><div style="color:var(--ok);margin-top:3px">✓ ' +
                  esc(x.k === 'tn' ? (x.c === 0 ? 'To‘g‘ri' : 'Noto‘g‘ri') : x.o[x.c]) +
                  '</div><div class="dim notr">' +
                  esc(x.e || '') +
                  '</div>' +
                  dhSrc(x.s) +
                  '</div>',
              )
              .join('') +
            '</details>'
          : '') +
        '<div class="dim" style="text-align:center;font-size:13px;margin-top:12px">Ustoz yangi o‘yin boshlasa — shu yerda o‘zi ochiladi.</div><button class="btn ghost mt" onclick="kStop();closeSheet()">Chiqish</button>',
    );
  }
}
async function kAns(j) {
  if (!KG || !KG.st || KG.st.ph !== 'q') return;
  const r = KG.st,
    qi = r.qi,
    g = r.g,
    code = KG.code;
  if (KG.ans && KG.ans.g === g && KG.ans.qi === qi) return;
  KG.ans = { g, qi, j };
  vib(15);
  kRender();
  for (let k = 0; k < 3; k++) {
    let x = null;
    try {
      x = await api(Object.assign({ a: 'dhn.cls.ans', code, qi, j }, cId()), 6000, 0, true);
    } catch (e) {}
    if (x && (x.ok || x.err === 'late' || x.err === 'join')) {
      if (x.err === 'late' && KG && KG.ans && KG.ans.qi === qi) {
        KG.ans = null;
        kPoll();
      }
      return;
    }
    await new Promise(z => setTimeout(z, 900));
  }
  kNet(1);
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && KG) kPoll();
});
setTimeout(() => {
  try {
    TGW &&
      TGW.onEvent &&
      TGW.onEvent('activated', () => {
        if (KG) kPoll();
      });
  } catch (e) {}
}, 3000);

/* ---------- mashq ijrochisi ---------- */
const DH_T = {
  b: ['⚡', 'Blits'],
  t: ['📝', 'Mavzu mashqi'],
  d: ['🧭', 'Diagnostika'],
  x: ['🔁', 'Xatolar'],
  v: ['🎓', 'Imtihon varianti'],
  s: ['🧠', 'Aqlli mashq'],
};
async function dhStart(m, t) {
  if (!needId()) return;
  if (DH && !DH.end && !(await xConfirm('Boshlangan mashq yakunlanmagan. Yangisini boshlaysizmi?'))) return;
  if (DH) clearInterval(DH.tm);
  kStop();
  dhFull(m === 'b');
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'dhn.start', m, t, v: m === 'v' ? t : undefined }, cId()), 12000, 0, true);
  } catch (e) {
    return cSheet('<div class="dim">Internet aloqasi yo‘q — qayta urining.</div>');
  }
  if (r && r.err === 'limit') {
    dhFull(0);
    return limitSheet(r);
  }
  if (r && r.err === 'empty' && m === 'v') {
    dhFull(0);
    return cSheet('<div class="dim">Bu variant uchun savol yetarli emas.</div>');
  }
  if (r && r.err === 'empty') {
    dhFull(0);
    return cSheet(
      '<h2 style="margin:0">🔁 Xatolar jildi bo‘sh</h2><div class="dim mt" style="font-size:14px">Blits yoki mavzu mashqida xato qilgan savollaringiz shu yerga tushadi.</div><button class="btn mt" onclick="dhStart(\'b\')">⚡ Blits</button>',
    );
  }
  if (!r || !r.ok || !r.qs || !r.qs.length) {
    dhFull(0);
    return cSheet('<div class="dim">Savollar topilmadi.</div>');
  }
  if (m === 'b') sv('dhB_' + ((typeof ME !== 'undefined' && ME && ME.gr) || '') + '_' + dhDay(), 1);
  DH = { m, t, qs: r.qs, i: 0, a: [], ok: 0, qsec: r.qsec || 0, tmin: r.tmin || 0, t0: Date.now() };
  if (DH.qsec) {
    DH.tm = setInterval(dhTick, 250);
  }
  if (DH.tmin) DH.tm = setInterval(dhVTick, 1000); // imtihon: umumiy vaqt (40 daqiqa), tugasa — yakun
  dhQ();
}
function dhVLeft() {
  return Math.max(0, DH.tmin * 60 - (Date.now() - DH.t0) / 1000);
}
function dhVFmt(l) {
  l = Math.ceil(l);
  return Math.floor(l / 60) + ':' + String(l % 60).padStart(2, '0');
}
function dhVTick() {
  if (!DH || DH.end) return clearInterval(DH && DH.tm);
  const l = dhVLeft(),
    e = $('dhVt');
  if (e) {
    e.textContent = dhVFmt(l);
    e.style.color = l <= 120 ? 'var(--bad)' : 'var(--dhd)';
  }
  if (l <= 0) dhEnd();
}
function dhVarSheet() {
  if (!needId()) return;
  cSheet(
    '<h2 style="margin:0 0 4px">🎓 Imtihon variantlari</h2><div class="dim" style="font-size:13px;margin-bottom:10px">40 daqiqa · har mavzudan 2 savol. Izoh va manba — yakunda.</div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px">' +
      Array.from({ length: (DHH && DHH.vars) || 10 }, (_, i) => i + 1)
        .map(
          n =>
            '<button class="btn" style="padding:12px 0;font-weight:900" onclick="dhStart(\'v\',' +
            n +
            ')">V' +
            n +
            '</button>',
        )
        .join('') +
      '</div>',
  );
}
// Blits: har savolga alohida taymer (20 s); vaqt tugasa — javobsiz (-1) va keyingi savol
function dhLeft() {
  return Math.max(0, DH.qsec - (Date.now() - (DH.qt0 || Date.now())) / 1000);
}
function dhTick() {
  if (!DH || DH.end) return clearInterval(DH && DH.tm);
  if (DH.a[DH.i] !== undefined) return;
  const l = dhLeft(),
    e = $('dhTm'),
    b = $('dhTb');
  if (e) {
    e.textContent = Math.ceil(l);
    e.style.color = l <= 5 ? 'var(--bad)' : 'var(--dhd)';
  }
  if (b) {
    b.style.width = (l * 100) / DH.qsec + '%';
    b.style.background = l <= 5 ? 'var(--bad)' : '';
  }
  if (l <= 0) dhAns(-1);
}
function dhQ() {
  const q = DH.qs[DH.i];
  if (!q) return dhEnd();
  const t = DH_T[DH.m];
  DH.qt0 = Date.now();
  const head =
    '<div style="display:flex;justify-content:space-between;align-items:center" class="dim"><span style="font-size:12px;letter-spacing:1px;font-weight:800">' +
    AI() +
    ' ' +
    t[0] +
    ' ' +
    (DH.cls ? 'SINF BLITSI · ' + DH.round + '-RAUND' : t[1].toUpperCase()) +
    ' · ' +
    (DH.i + 1) +
    '/' +
    DH.qs.length +
    '</span>' +
    (DH.qsec
      ? '<b id="dhTm" style="color:var(--dhd);font-size:24px;min-width:34px;text-align:right">' + DH.qsec + '</b>'
      : DH.tmin
        ? '<b id="dhVt" style="color:var(--dhd);font-size:22px;text-align:right">' + dhVFmt(dhVLeft()) + '</b>'
        : '') +
    '</div>' +
    (DH.qsec
      ? '<div class="dhTimer"><b id="dhTb" style="width:100%;transition:width .25s linear"></b></div>'
      : '<div class="dhTimer"><b style="width:' + Math.round((DH.i * 100) / DH.qs.length) + '%"></b></div>');
  const kz =
    q.k === 'kz'
      ? '<div style="font-size:11.5px;font-weight:900;color:#7E796E;letter-spacing:1px">📂 VAZIYAT</div>'
      : q.k === 'tn'
        ? '<div style="font-size:11.5px;font-weight:900;color:var(--dhd);letter-spacing:1px">TO‘G‘RIMI?</div>'
        : '';
  const body =
    q.k === 'tn'
      ? '<div class="dhTN"><button id="do0" onclick="dhAns(0)">✓ To‘g‘ri</button><button id="do1" onclick="dhAns(1)">✗ Noto‘g‘ri</button></div>'
      : q.o
          .map(
            (o, j) =>
              '<button class="pill notr dhO" id="do' + j + '" onclick="dhAns(' + j + ')">' + esc(o) + '</button>',
          )
          .join('');
  cSheet(head + kz + '<div class="notr dhQ">' + esc(q.q) + '</div>' + body + '<div id="dhExp"></div>');
}
function dhAns(j) {
  if (!DH || DH.end) return;
  const q = DH.qs[DH.i];
  if (!q || DH.a[DH.i] !== undefined) return;
  DH.a[DH.i] = j;
  const ok = j === q.c;
  if (ok) DH.ok++;
  actTrack(ok);
  if (DH.m === 'v') {
    const lastV = DH.i + 1 >= DH.qs.length;
    if (q.k === 'tn') {
      [0, 1].forEach(k => {
        const b = $('do' + k);
        if (b) {
          b.disabled = true;
          if (k === j) b.classList.add('pick');
        }
      });
    } else
      q.o.forEach((_, k) => {
        const b = $('do' + k);
        if (!b) return;
        b.disabled = true;
        b.style.borderColor = k === j ? 'var(--dhd)' : '';
        b.style.opacity = k === j ? 1 : 0.55;
      });
    vib(8);
    $('dhExp').innerHTML =
      '<button class="btn mt" onclick="DH.i++;dhQ()">' + (lastV ? 'Yakunlash' : 'Keyingisi') + '</button>';
    return;
  } // imtihon: javob to‘g‘riligi ko‘rsatilmaydi — izoh yakunda
  if (q.k === 'tn') {
    [0, 1].forEach(k => {
      const b = $('do' + k);
      if (b) {
        b.disabled = true;
        if (k === j) b.classList.add('pick');
      }
    });
  } else
    q.o.forEach((_, k) => {
      const b = $('do' + k);
      if (!b) return;
      b.disabled = true;
      b.style.borderColor = k === q.c ? 'var(--ok)' : k === j ? 'var(--bad)' : '';
      b.style.background = k === q.c ? '#E9F9EF' : k === j ? '#FDECEC' : '';
      b.style.opacity = k === q.c || k === j ? 1 : 0.5;
    });
  ok ? sOK() : sBAD();
  vib(ok ? 10 : [30, 40, 30]);
  const last = DH.i + 1 >= DH.qs.length;
  if (DH.m === 'b') {
    const e = $('dhExp');
    if (e)
      e.innerHTML =
        '<div style="text-align:center;font-weight:900;font-size:20px;margin-top:14px;color:' +
        (ok ? 'var(--ok)' : 'var(--bad)') +
        '">' +
        (ok
          ? '✓ To‘g‘ri'
          : j < 0
            ? '⏱ Vaqt tugadi'
            : '✗ ' + (q.k === 'tn' ? (q.c === 0 ? 'Bu gap to‘g‘ri edi' : 'Bu gap noto‘g‘ri edi') : 'Noto‘g‘ri')) +
        '</div>';
    setTimeout(
      () => {
        if (DH && !DH.end && DH.qs[DH.i] === q) {
          DH.i++;
          dhQ();
        }
      },
      ok ? 450 : 1100,
    );
    return;
  }
  $('dhExp').innerHTML =
    '<div class="card glass mt" style="font-size:13px;line-height:1.5"><b>' +
    (ok ? '✅ To‘g‘ri' : '❌ Noto‘g‘ri') +
    '</b>' +
    (q.k === 'tn' ? ' — bu gap <b>' + (q.c === 0 ? 'to‘g‘ri' : 'noto‘g‘ri') + '</b>' : '') +
    '. <span class="notr">' +
    esc(q.e || '') +
    '</span>' +
    dhSrc(q.s) +
    '<div style="text-align:right;margin-top:6px"><a href="#" class="dim" style="font-size:12px" onclick="event.preventDefault();qReport(DH.qs[DH.i],\'' +
    AS() +
    '\')">⚠️ Savolda xato bormi?</a></div></div><button class="btn mt" onclick="DH.i++;dhQ()">' +
    (last ? 'Natija' : 'Keyingisi') +
    '</button>';
}
async function dhEnd() {
  if (!DH || DH.end) return;
  DH.end = 1;
  clearInterval(DH.tm);
  const t = DH_T[DH.m];
  cLoad();
  let r = null;
  try {
    r = await api(Object.assign({ a: 'dhn.finish', ans: DH.a }, cId()), 12000, 0, true);
  } catch (e) {}
  const n = DH.qs.length,
    right = r && r.ok ? r.right : DH.ok,
    pct = Math.round((right * 100) / n),
    ms = (r && r.ms) || Date.now() - DH.t0;
  if (pct >= 80) confetti(40);
  else if (pct >= 50) confetti(15);
  DHH = null;
  dhLoad();
  let x = '';
  if (DH.m === 'b' && r && r.ok)
    x =
      '<div class="dim" style="font-size:14px">⏱ ' +
      dhMs(ms) +
      (r.cls
        ? ' · sinfda <b>' + r.cplace + '-o‘rin</b> / ' + r.cn
        : r.place
          ? ' · haftada <b>' + r.place + '-o‘rin</b> / ' + r.week
          : '') +
      '</div>' +
      (r.cls ? '<div style="color:var(--dhd);font-weight:900;margin-top:6px">📡 Natijangiz ustoz ekranida</div>' : '') +
      (r.best && !r.cls
        ? '<div style="color:var(--dhd);font-weight:900;margin-top:6px">🏆 Haftalik eng yaxshi natijangiz!</div>'
        : '');
  if (DH.m === 'd' && r && r.ok)
    x =
      '<div style="font-size:15px;margin:6px 0">Darajangiz: <b style="color:var(--dhd);font-size:22px">' +
      esc(r.level) +
      '</b></div>' +
      Object.entries(r.per || {})
        .sort()
        .map(([tp, v]) => {
          const p = Math.round((v[1] * 100) / v[0]),
            c = p >= 75 ? 'var(--ok)' : p >= 50 ? 'var(--gold)' : 'var(--bad)';
          return (
            '<div style="display:flex;justify-content:space-between;gap:8px;font-size:12.5px;margin:4px 0;text-align:left"><span>' +
            esc(dhName(tp)) +
            '</span><b style="color:' +
            c +
            '">' +
            v[1] +
            '/' +
            v[0] +
            '</b></div>'
          );
        })
        .join('') +
      (r.weak && r.weak.length
        ? '<div class="card glass mt" style="font-size:13px;text-align:left">🎯 Avval shu mavzularni mashq qiling: ' +
          r.weak
            .map(
              w => '<a href="#" onclick="event.preventDefault();dhStart(\'t\',\'' + w.t + '\')">' + esc(w.n) + '</a>',
            )
            .join(', ') +
          '</div>'
        : '');
  /*cls v2*/ if (false)
    DH.cls,
      DH.round,
      '<div style="font-size:52px;font-weight:900;margin:6px 0">' +
        right +
        ' / ' +
        n +
        '</div><div class="dim" style="font-size:15px">' +
        DH.round +
        '-raund · ⏱ ' +
        dhMs(ms) +
        (r && r.ok ? '<br>Jami: <b>' + r.tot + '</b> ball · sinfda <b>' + r.cplace + '-o‘rin</b> / ' + r.cn : '') +
        '</div><div style="color:var(--dhd);font-weight:900;margin-top:8px">📡 Natijangiz ustoz ekranida</div>';
  dhFull(0);
  const wrong = DH.qs.map((q, i) => ({ q, a: DH.a[i] })).filter(z => z.a !== z.q.c);
  cSheet(
    '<div style="text-align:center"><div class="dim" style="font-size:12px;letter-spacing:1.5px;font-weight:900">' +
      AI() +
      ' ' +
      AS() +
      ' · ' +
      t[1].toUpperCase() +
      '</div><div style="font-size:46px;font-weight:900;margin:6px 0">' +
      right +
      ' / ' +
      n +
      '</div>' +
      x +
      '</div>' +
      (DH.m === 'b'
        ? '<button class="btn mt" style="background:linear-gradient(135deg,var(--dh),var(--dh2))!important;color:#fff!important;box-shadow:0 4px 0 var(--dhd)!important" onclick="dhShare(' +
          right +
          ',' +
          ms +
          ')">📤 Natijani ulashish</button>'
        : '') +
      (wrong.length
        ? '<details class="card glass mt"><summary style="font-weight:800;cursor:pointer">Xatolarni ko‘rish (' +
          wrong.length +
          ')</summary>' +
          wrong
            .map(
              z =>
                '<div style="border-top:1px solid var(--line);padding:8px 0;font-size:13px;line-height:1.45"><div class="notr" style="font-weight:700">' +
                esc(z.q.q) +
                '</div><div style="color:var(--ok);margin-top:3px">✓ ' +
                esc(z.q.k === 'tn' ? (z.q.c === 0 ? 'To‘g‘ri' : 'Noto‘g‘ri') : z.q.o[z.q.c]) +
                '</div><div class="dim notr">' +
                esc(z.q.e || '') +
                '</div>' +
                dhSrc(z.q.s) +
                '</div>',
            )
            .join('') +
          '</details>'
        : '') +
      (DH.cls
        ? ''
        : '<button class="btn mt" onclick="dhStart(\'' +
          DH.m +
          "'" +
          (DH.t ? ",'" + DH.t + "'" : '') +
          ')">↻ Yana</button>') +
      '<button class="btn ghost mt" onclick="closeSheet()">' +
      AI() +
      ' ' +
      AS() +
      '</button>',
  );
}
const DHN_NM = {
  d01: 'Davlat va huquq nazariyasiga kirish',
  d02: 'Davlat va huquqning kelib chiqishi',
  d03: 'Davlat tushunchasi, belgilari, mohiyati va tiplari',
  d04: 'Davlatning funksiyalari',
  d05: 'Davlatning shakllari',
  d06: 'Davlat mexanizmi (apparati)',
  d07: 'Jamiyatning siyosiy tizimi va davlat',
  d08: 'Ijtimoiy munosabatlar va huquq',
  d09: 'Huquq tushunchasi, belgilari va mohiyati',
  d10: 'Huquq prinsiplari va funksiyalari',
  d11: 'Huquqiy ong va huquqiy madaniyat',
  d12: 'Huquq normalari',
  d13: 'Huquqning shakllari (manbalari)',
  d14: 'Huquq ijodkorligi',
  d15: 'Huquqiy munosabatlar',
}; // mavzu nomlari (src/dhn_data.mjs) — ilova yuklanishidan oldin ham
function dhName(t) {
  const x = ((DHH && DHH.topics) || dhName.c || []).find(z => z.t === t);
  return x ? x.n : DHN_NM[t] || t;
}

/* ---------- mavzu: mashq + kartochkalar ---------- */
function dhTopic(t) {
  const H = DHH || {},
    x = (H.topics || []).find(z => z.t === t);
  if (!x) return;
  dhName.c = H.topics;
  const p = (H.prog || {})[t] || [0, 0];
  cSheet(
    '<div class="dim" style="font-size:12px;font-weight:900;letter-spacing:1px">' +
      Number(t.slice(1)) +
      '-MAVZU</div><h2 style="margin:4px 0 6px">' +
      esc(x.n) +
      '</h2><div class="dim" style="font-size:13px">' +
      (p[0] ? 'Yechilgan: ' + p[0] + ' · to‘g‘ri ' + Math.round((p[1] * 100) / p[0]) + '%' : 'Hali mashq qilinmagan') +
      ' · bankda ' +
      x.q +
      ' savol</div>' +
      '<button class="btn mt" onclick="dhStart(\'t\',\'' +
      t +
      '\')">📝 Mashq · 10 savol</button><button class="btn ghost mt" onclick="dhCards(\'' +
      t +
      '\')">🃏 Kartochkalar · ' +
      x.k +
      ' ta</button><button class="btn ghost mt" onclick="closeSheet()">Yopish</button>',
  );
}
function dhCardsPick() {
  const H = DHH || {};
  cSheet(
    '<h2 style="margin:0 0 8px">🃏 Tushuncha kartochkalari</h2><div class="dim" style="font-size:13px;margin-bottom:6px">Atama → ta’rif. Kartani bosing — orqasi ochiladi.</div>' +
      (H.topics || [])
        .map(
          (x, i) =>
            '<div class="card glass dhT" onclick="dhCards(\'' +
            x.t +
            '\')"><div class="nn">' +
            (i + 1) +
            '</div><div style="flex:1;font-weight:800;font-size:13.5px">' +
            esc(x.n) +
            '</div><span class="dim">' +
            x.k +
            ' ›</span></div>',
        )
        .join('') +
      '<button class="btn ghost mt" onclick="closeSheet()">Yopish</button>',
  );
}
async function dhCards(t) {
  if (!needId()) return;
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'dhn.cards', t }, cId()), 10000, 0, true);
  } catch (e) {}
  if (!r || !r.ok || !r.cards.length) return cSheet('<div class="dim">Kartochkalar topilmadi.</div>');
  DHC = { t, n: r.n, c: r.cards, i: 0, f: 0, k: ld('dhK_' + t, {}) };
  dhCardQ();
}
function dhCardQ() {
  const c = DHC.c[DHC.i],
    kn = Object.keys(DHC.k).filter(i => DHC.k[i]).length;
  cSheet(
    '<div class="dim" style="display:flex;justify-content:space-between;font-size:12px;font-weight:800"><span>🃏 ' +
      esc(DHC.n) +
      '</span><span>' +
      (DHC.i + 1) +
      '/' +
      DHC.c.length +
      ' · bilaman ' +
      kn +
      '</span></div>' +
      '<div class="dhCard mt' +
      (DHC.f ? ' back' : '') +
      '" onclick="DHC.f=!DHC.f;vib(8);dhCardQ()">' +
      (DHC.f
        ? '<div style="font-weight:800;font-size:13px;color:var(--dhd);margin-bottom:6px">' +
          esc(c.f) +
          '</div><div class="notr" style="font-size:15px;line-height:1.55">' +
          esc(c.b) +
          '</div>' +
          dhSrc(c.s)
        : '<div style="font:900 21px/1.35 \'Source Serif 4\',Georgia,serif">' +
          esc(c.f) +
          '</div><div style="opacity:.8;font-size:12px;margin-top:14px">bosing — javob</div>') +
      '</div>' +
      '<div style="display:flex;gap:8px;margin-top:14px"><button class="btn ghost" style="flex:1" onclick="dhCardNx(0)">↺ Takrorlash</button><button class="btn" style="flex:1" onclick="dhCardNx(1)">✓ Bilaman</button></div><button class="btn ghost mt" onclick="dhCardsPick()">Mavzular</button>',
  );
}
function dhCardNx(k) {
  DHC.k[DHC.i] = k;
  sv('dhK_' + DHC.t, DHC.k);
  DHC.f = 0;
  if (DHC.i + 1 >= DHC.c.length) {
    const kn = Object.values(DHC.k).filter(Boolean).length;
    confetti(kn === DHC.c.length ? 30 : 10);
    return cSheet(
      '<div style="text-align:center"><div style="font-size:42px">🃏</div><h2 style="margin:4px 0">' +
        kn +
        ' / ' +
        DHC.c.length +
        ' bilaman</h2><div class="dim" style="font-size:13px">' +
        esc(DHC.n) +
        '</div></div>' +
        '<button class="btn mt" onclick="dhStart(\'t\',\'' +
        DHC.t +
        '\')">📝 Endi mashq · 10 savol</button><button class="btn ghost mt" onclick="DHC.i=0;dhCardQ()">↻ Qaytadan</button><button class="btn ghost mt" onclick="dhCardsPick()">Mavzular</button>',
    );
  }
  DHC.i++;
  dhCardQ();
}

/* ---------- «DHN» guruhi — FAQAT DHN (09.10 poll): JH bosh sahifasi, JH mashq yo'li, JH profil (prestij/liga/missiyalar), JH tanishtiruv va yangiliklar ko'rinmaydi.
   talaba.html dagi funksiyalar dhn.js dan keyin e'lon qilinadi — shuning uchun birinchi chizishda bir marta almashtiriladi (dhInstall). ---------- */
const isDhnU = () =>
  !!(typeof ME !== 'undefined' && ME && AR_C[ME.gr]); /* 09.10 kech: barcha arena fanlari (DHN, XOH, KH, FH) */
function dhInstall() {
  if (dhInstall.d || typeof renderPath !== 'function') return;
  dhInstall.d = 1;
  const wrap = (n, f) => {
    try {
      const o = window[n];
      if (typeof o === 'function')
        window[n] = function () {
          return isDhnU() ? f.apply(this, arguments) : o.apply(this, arguments);
        };
    } catch (e) {}
  };
  wrap('renderPath', function () {
    dhMashq();
    try {
      hdr();
      centerCard();
    } catch (e) {}
  }); /* asl renderPath oxirida bosh sahifani chizadi — DHN da ham */
  wrap('renderStat', () => fgProfil());
  wrap('introShow', () => {});
  wrap('newsV21', () => {});
  wrap('newsV20', () => {});
  // DHN jonli seminari (DOYSE dvigateli, META.fan==='dhn'): lobbi/bosqich/yakun ekranlari DHN ko'rinishida; dalil, SOYA, ovoz yo'q
  const isSem = () => typeof META !== 'undefined' && META && META.fan && META.fan !== 'jh',
    W2 = (n, f) => {
      try {
        const o = window[n];
        if (typeof o === 'function')
          window[n] = function () {
            return isSem() ? f.apply(this, arguments) : o.apply(this, arguments);
          };
      } catch (e) {}
    };
  // v33 (S2): arena rejasi — o'rin → tur (a Blits, b Vaziyat, J Juftlash, D Duel, T Tasnif, Y Atamalar yomg'iri)
  const ARK = {
      Q: ['QUIZ', '🎯'],
      a: ['BLITS', '⚡'],
      b: ['VAZIYAT', '📂'],
      J: ['JUFTLASH', '🔗'],
      D: ['DUEL', '⚔️'],
      T: ['TASNIF', '🗂'],
      Y: ['ATAMALAR YOMG‘IRI', '☄️'],
    },
    arS = () => {
      const p = META.plan && typeof META.plan === 'object' && !Array.isArray(META.plan) ? Object.keys(META.plan) : [];
      return p.length ? p : ['a', 'b'];
    };
  W2('stMeta', (p, s) => ARK[(p && typeof p === 'object' && !Array.isArray(p) && p[s]) || s] || ['—', '']);
  W2(
    'stageBar',
    () =>
      '<div class="stepbar">' +
      arS()
        .map((s, i) => {
          const c = arS().indexOf(META.stg);
          return '<span class="' + (i < c || META.ph === 'end' ? 'done' : i === c ? 'on' : '') + '"></span>';
        })
        .join('') +
      '</div>',
  );
  W2('lvSoya', () => {});
  W2('introScreen', box => {
    document.body.classList.add('dhnSem');
    if (!DHH && !dhLoad.ld) dhLoad();
    const tp = META.tp || [];
    box.innerHTML =
      '<div class="glass card"><div class="qtag">' +
      AI() +
      ' ' +
      AS() +
      ' · JONLI SEMINAR</div><div style="font-weight:900;font-size:21px;line-height:1.3">' +
      (tp.length === 1 ? esc(dhName(tp[0])) : tp.map(t => +t.slice(1)).join(', ') + '-mavzular') +
      '</div>' +
      (tp.length > 1
        ? '<div class="recap mt">' +
          tp.map(t => '<div>' + +t.slice(1) + '. ' + esc(dhName(t)) + '</div>').join('') +
          '</div>'
        : '') +
      '<div class="dim" style="font-size:12px;letter-spacing:2px;margin:14px 0 6px">REJA</div><div style="font-weight:800;line-height:1.7">' +
      arS()
        .map(x => {
          const m = stMeta(META.plan, x);
          return m[1] + ' ' + m[0].charAt(0) + m[0].slice(1).toLowerCase();
        })
        .join('<br>') +
      '</div></div>' +
      '<div class="card glass center"><div class="dotp" style="font-weight:800">O‘qituvchi birinchi bosqichni boshlaydi…</div><div class="mt" style="font-size:13px;color:var(--ok)">✓ ' +
      esc(ME.name) +
      '<span id="lobCnt">' +
      (META.n ? ' · qo‘shilganlar: ' + Number(META.n) : '') +
      '</span></div></div>';
  });
  W2('stageEndScreen', box => {
    const s = META.stg,
      R = META.res || {},
      mp = (R.pp || {})[SEMSCORE.pkey(ME.name)],
      nm = stMeta(META.plan, s)[0] || '';
    box.innerHTML =
      '<div class="glass card center">' +
      stageBar() +
      '<div class="qtag">' +
      nm +
      ' YAKUNLANDI</div>' +
      (mp
        ? '<div style="font-size:46px;font-weight:900;color:var(--ok)">' +
          mp[1] +
          ' / ' +
          mp[2] +
          '</div><div class="dim">sizning to‘g‘ri javoblaringiz</div>'
        : '') +
      '<div class="dim" style="font-size:13px;margin-top:8px">guruh: ' +
      (Number(R.pct != null ? R.pct : META.pct) || 0) +
      '%</div></div>' +
      (R.mvp
        ? '<div class="card glass center" style="border-color:var(--gold)">⭐ <b>Eng yaxshi ishtirokchi:</b> ' +
          esc(R.mvp.n) +
          '</div>'
        : '') +
      '<div class="card glass center dim">Keyingi bosqichni o‘qituvchi boshlaydi…</div>';
  });
  W2('endScreen', (box, st) => {
    const R = clsRes[CR] || {},
      ids = Object.keys(R);
    let ok = ids.filter(k => R[k]).length,
      tot = ids.length;
    const ps = st && st.fin && st.fin.ps && st.fin.ps[SEMSCORE.pkey(ME.name)];
    if (ps) {
      ok = ps[0];
      tot = ps[1];
    }
    DHH = null;
    dhLoad();
    box.innerHTML =
      '<div class="glass card center"><div class="qtag">' +
      AI() +
      ' ' +
      AS() +
      ' · SEMINAR YAKUNLANDI</div><div style="font-size:52px;font-weight:900;margin:6px 0">' +
      ok +
      ' / ' +
      tot +
      '</div><div class="dim">to‘g‘ri javoblar · natijangiz ustozda</div>' +
      '<button class="btn mt" onclick="dhStart(\'x\')">🔁 Xatolarim ustida ishlash</button><button class="btn ghost mt" onclick="go(\'home\')">' +
      AI() +
      ' ' +
      AS() +
      '</button></div>';
  });
  if (isDhnU()) {
    document.body.classList.add('dhnU');
    arColors();
  }
}
function dhMashq() {
  const H = DHH || {},
    mq = $('mqTools'),
    pa = $('path');
  if (!mq || !pa) return;
  if (!DHH && !dhLoad.ld) dhLoad();
  const b = (ic, t, fn, c) =>
    '<button class="mqB" style="background:' +
    c +
    ';color:#fff;border:0" onclick="' +
    fn +
    '"><span>' +
    ic +
    '</span>' +
    t +
    '</button>';
  mq.innerHTML =
    '<h2 style="margin:8px 0">Tayyorlov · ' +
    AI() +
    ' ' +
    AS() +
    '</h2><div class="mqG">' +
    b('⚡', 'Blits', "dhStart('b')", '#12A27A') +
    b('🧭', 'Diagnostika', "dhStart('d')", '#7E796E') +
    b('🔁', 'Xatolar' + (H.mist ? ' (' + H.mist + ')' : ''), "dhStart('x')", '#E5484D') +
    b('🃏', 'Kartochka', 'dhCardsPick()', '#F59E0B') +
    b('🎓', 'Imtihon', 'dhVarSheet()', '#605C53') +
    b('🧠', 'Aqlli mashq', "dhStart('s')", '#14A38B') +
    b('⚔️', 'Duel', 'duelMenu()', '#726D63') +
    b('🏆', 'Musobaqa', 'contestOpen()', '#16A34A') +
    '</div><div style="text-align:center;margin:6px 0 2px"><span onclick="dhTopSheet()" style="cursor:pointer;font-weight:800;font-size:13px;color:var(--dhd)">⚡ Haftalik Blits TOP-10 ›</span></div>'; /* v30: Duel + Musobaqa (o'z fani banki); Sinf Blitsi — «Dars» tabida */
  const op = H.open || [];
  pa.innerHTML =
    '<h3 class="secH">' +
    ((H.topics || []).length || 15) +
    ' mavzu</h3>' +
    (H.topics || [])
      .map((x, i) => {
        const p = (H.prog || {})[x.t] || [0, 0],
          acc = p[0] ? Math.round((p[1] * 100) / p[0]) : 0,
          isO = !op.length || op.includes(x.t);
        return (
          '<div class="card glass dhT" style="' +
          (isO ? '' : 'opacity:.55') +
          '" onclick="dhTopic(\'' +
          x.t +
          '\')"><div class="nn' +
          (p[0] >= 5 && acc >= 80 ? ' ok' : '') +
          '">' +
          (i + 1) +
          '</div><div style="flex:1;min-width:0"><div style="font-weight:800;font-size:13.5px;line-height:1.3">' +
          esc(x.n) +
          '</div><div class="bb"><b style="width:' +
          acc +
          '%"></b></div></div><div class="dim" style="font-size:11.5px;white-space:nowrap">' +
          (p[0] ? acc + '%' : isO ? '<b style="color:var(--dhd)">o‘tilgan</b>' : 'keyinroq') +
          '</div></div>'
        );
      })
      .join('');
}
function dhTopSheet() {
  const H = DHH || {};
  cSheet(
    '<h2 style="margin:0 0 8px">🏆 Haftalik Blits TOP-10</h2><div class="card glass">' +
      ((H.top || []).length
        ? H.top
            .map(
              (x, i) =>
                '<div class="dhTop' +
                (x.me ? ' me' : '') +
                '"><span>' +
                (['🥇', '🥈', '🥉'][i] || i + 1 + '.') +
                ' ' +
                esc(x.nm) +
                '</span><b>' +
                x.s +
                '/10 · ' +
                dhMs(x.ms) +
                '</b></div>',
            )
            .join('')
        : '<div class="dim">Bu hafta hali hech kim o‘ynamadi.</div>') +
      '</div><button class="btn ghost mt" onclick="closeSheet()">Yopish</button>',
  );
}
/* ---------- ulashish kartasi ---------- */
function dhShareImg(s, ms) {
  const c = document.createElement('canvas');
  c.width = c.height = 1080;
  const x = c.getContext('2d'),
    g = x.createLinearGradient(0, 0, 1080, 1080);
  g.addColorStop(0, '#12A27A');
  g.addColorStop(1, '#68635A');
  x.fillStyle = g;
  x.fillRect(0, 0, 1080, 1080);
  x.fillStyle = 'rgba(255,255,255,.12)';
  x.beginPath();
  x.arc(900, 170, 260, 0, 7);
  x.fill();
  x.textAlign = 'center';
  x.fillStyle = '#D7FFFB';
  x.font = '800 46px system-ui,sans-serif';
  x.fillText(AI() + ' ' + AS() + ' · ⚡ BLITS', 540, 190);
  x.fillStyle = '#fff';
  x.font = '900 300px system-ui,sans-serif';
  x.fillText(s + '/10', 540, 560);
  x.font = '800 72px system-ui,sans-serif';
  x.fillText('⏱ ' + dhMs(ms), 540, 690);
  const nm = String((ME && ME.name) || '')
    .trim()
    .split(/\s+/);
  x.font = '700 50px system-ui,sans-serif';
  x.fillStyle = 'rgba(255,255,255,.9)';
  x.fillText((nm[1] || nm[0] || '') + ' · ' + AN(), 540, 800);
  x.font = '800 48px system-ui,sans-serif';
  x.fillStyle = '#FFE29A';
  x.fillText('Sen ham urinib ko‘r → @' + BOT(), 540, 960);
  return c.toDataURL('image/jpeg', 0.9);
}
function dhShare(s, ms) {
  if (typeof v3ShareSheet === 'function')
    return v3ShareSheet({
      fan: { DHN: 'dhn', XOH: 'xoh', KH: 'kh', FH: 'fh', MOL: 'mol', MUL: 'mul', MH: 'mh' }[ME && ME.gr] || 'dhn',
      tag: '⚡ Blits',
      big: s + '/10',
      sub: '⏱ ' + dhMs(ms),
      cap:
        AI() +
        ' <b>' +
        esc(AN()) +
        '</b> Blits: <b>' +
        s +
        '/10</b> · ' +
        dhMs(ms) +
        '\nSen nechta topasan? 10 ta tezkor savol 👇',
      btn: '⚡ Men ham yechaman',
    }); /* v30: tayyor kartochka + Story */
  let img = '';
  try {
    img = dhShareImg(s, ms);
  } catch (e) {}
  const link = 'https://t.me/' + BOT() + '?startapp=hub_dhn',
    txt =
      AI() +
      ' ' +
      AS() +
      ' Blits: ' +
      s +
      '/10 · ' +
      dhMs(ms) +
      '! ' +
      AN() +
      'dan 10 ta tezkor savol — sen nechta topasan?';
  cSheet(
    '<h2 style="margin:0 0 8px">📤 Natijani ulashish</h2>' +
      (img ? '<img src="' + img + '" style="width:100%;border-radius:16px;display:block">' : '') +
      '<button class="btn mt" onclick="dhShareGo(\'' +
      encodeURIComponent(link) +
      "','" +
      encodeURIComponent(txt) +
      '\')">✈️ Do‘stga yuborish</button><button class="btn ghost mt" onclick="closeSheet()">Yopish</button>',
  );
}
function dhShareGo(l, t) {
  const u = 'https://t.me/share/url?url=' + l + '&text=' + t;
  try {
    if (TGW && TGW.openTelegramLink) return TGW.openTelegramLink(u);
  } catch (e) {}
  window.open(u, '_blank');
}
window.addEventListener('load', () => {
  try {
    dhInstall();
  } catch (e) {}
}); // jonli seminarga to'g'ridan-to'g'ri kirilganda ham (bosh sahifasiz)
