/* DOYSE v11 — «Mashg'ulot markazi» (talaba ilovasi): bugungi reja, streak, unvon, kunlik ish, imtihon rejimi,
   duel, musobaqa, reyting, nishonlar, JK kartochkalari, sertifikat, do'stni taklif, A+ Huquq banneri.
   talaba.html dagi umumiy yordamchilar ishlatiladi: $, esc, api, progId, ME, TGW, confetti, mName, closeSheet, premSheet. */
let CST = null,
  ACTQ = { n: 0, ok: 0, t: null };
// v33-S2: jonli seminar talabasi talaba.html da (liveRender/qView): «👀 Ustoz kuzatyapti» — rtConnect {t:'watch'}; 50/50 va maslahat (ses.help) — talaba.html lvHelp
const cId = () => progId();
const cSheet = h => {
  $('sheetIn').innerHTML = h;
  $('sheet').classList.remove('full');
  $('sheet').classList.add('on');
};
const fSheet = h => {
  cSheet(
    '<button class="yqx fsx" onclick="if(confirm(\'Chiqasizmi? Natija saqlanmaydi.\'))closeSheet()" aria-label="Yopish">✕</button>' +
      h,
  );
  $('sheet').classList.add('full');
  const b = $('sheetIn');
  if (b) b.scrollTop = 0;
}; // 13.10 (QARORLAR-QUIZ-NURPAY 38): test va mashqlar — to'liq ekran
const cLoad = () => cSheet('<div class="dim">Yuklanmoqda…</div>');
const cErr = r => (r && r.err === 'premium' ? (premSheet(), true) : false);
const BOT = () =>
  CST && CST.ref ? CST.ref.split('/')[3].split('?')[0] : (typeof TG !== 'undefined' && TG.bot) || 'doyse_uz_bot';
const tkDay = () => new Date(Date.now() + 18e6).toISOString().slice(0, 10);
const fmtT = s => {
  s = Math.max(0, Math.round(s));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
// Faol imtihon/musobaqa/duel: any=0 — oynada savol ko'rinib turibdi (fonni bosib yopilmaydi), any=1 — umuman davom etmoqda (SW qayta yuklamaydi)
function cBusy(any) {
  if (any)
    return !!(
      (EX && !EX.fin) ||
      (CT && !CT.done) ||
      (DU && DU.s && DU.s.st !== 'wait') ||
      (typeof MK !== 'undefined' && MK && !MK.fin)
    );
  return !!($('exT') || $('ctT') || $('duT') || $('mkT'));
}
function needId() {
  if (cId()) return true;
  alert('Avval profilingizga PIN o‘rnating («Natijam» → «Ism va PIN») yoki DOYSE boti orqali kiring.');
  return false;
}

/* --- v15 anti-cheat: savol oynasi ochiq turganda ilovadan chiqish (imtihon, musobaqa, kunlik ish, duel) ---
   1-chiqish — qizil ogohlantirish; 2-chiqish — joriy savol 0 ball; 3-chiqish — test yakunlanadi (serverda o'qituvchiga xabar).
   Chiqish: visibilitychange=hidden, oyna fokusi 1 s dan ko'p yo'qolishi (blur), Telegram 'deactivated'. Yashirin paytda savol xiralashadi;
   ism+vaqt suv belgisi; savol matnini belgilash/nusxalash/kontekst menyu taqiqlanadi. CSS shu yerda qo'shiladi (talaba.html ga tegmaymiz). */
let XC = null,
  XC_P = 0; // XC: {kind,id,mark — savol oynasidagi taymer/belgi id si,n,on(n,q),q()}; XC_P — qaytganda ko'rsatiladigan ogohlantirish (1..3)
const tt = s => (window.T ? T(s) : s);
const XC_MSG = [
  '⚠ Testdan chiqdingiz (1/3). Bu qayd etildi va o‘qituvchiga ko‘rinadi. Yana chiqsangiz — savol 0 ball.',
  '⚠ Testdan yana chiqdingiz (2/3). Bu savol 0 ball. Yana chiqsangiz — test yakunlanadi.',
  '⛔ Testdan 3 marta chiqdingiz. Test yakunlandi, o‘qituvchiga xabar yuborildi.',
];
function acCss() {
  if ($('acCss')) return;
  const s = document.createElement('style');
  s.id = 'acCss';
  s.textContent =
    '#sheetIn.acOn{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}body.acHid #sheetIn{filter:blur(18px)}' +
    '#acWm{position:fixed;inset:0;z-index:45;pointer-events:none;overflow:hidden;opacity:.08;color:#fff;font-weight:800;font-size:13px;line-height:3.2;white-space:nowrap;transform:rotate(-22deg) scale(1.5);text-align:center}' +
    '#acOv{position:fixed;inset:0;z-index:99;background:rgba(160,12,24,.97);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:28px;text-align:center;font-weight:800;font-size:19px;line-height:1.5}' +
    '#acOv button{background:#fff;color:#a00c18;border:0;border-radius:14px;padding:13px 28px;font-weight:900;font-size:16px}';
  document.head.appendChild(s);
}
const acLive = () => !!(XC && $('sheet') && $('sheet').classList.contains('on') && $(XC.mark));
// Suv belgisi (ism + vaqt) — faqat savol oynasi ochiq turganda ko'rinadi; matn daqiqada bir yangilanadi
function acWm() {
  let w = $('acWm');
  if (!w) {
    w = document.createElement('div');
    w.id = 'acWm';
    w.className = 'notr';
    document.body.appendChild(w);
  }
  w.style.display = acLive() ? '' : 'none';
  const d = new Date(),
    l =
      esc((ME && ME.name) || '') +
      ' · ' +
      String(d.getHours()).padStart(2, '0') +
      ':' +
      String(d.getMinutes()).padStart(2, '0') +
      ' · ' +
      d.toLocaleDateString();
  if (w.dataset.l !== l) {
    w.dataset.l = l;
    w.innerHTML = Array(40)
      .fill('<div>' + Array(4).fill(l).join(' &nbsp; ') + '</div>')
      .join('');
  }
}
// Boshlash: bir xil test (kind+id) qayta ochilsa — hisob saqlanadi (n0 — localStorage dan)
function acStart(kind, id, mark, n0, on, q) {
  acCss();
  acHook();
  if (!(XC && XC.kind === kind && XC.id === id)) XC = { kind, id, n: n0 || 0 };
  Object.assign(XC, { mark, on, q });
  const si = $('sheetIn');
  if (si) si.classList.add('acOn');
  setTimeout(acWm, 0);
  clearInterval(acWm.t);
  acWm.t = setInterval(() => {
    if (XC) acWm();
  }, 1000);
}
function acStop() {
  XC = null;
  clearInterval(acWm.t);
  const w = $('acWm');
  if (w) w.remove();
  const si = $('sheetIn');
  if (si) si.classList.remove('acOn');
  document.body.classList.remove('acHid');
}
async function acConfirm(m) {
  const a = XC;
  if (a) a.mute = 1;
  try {
    return await xConfirm(m);
  } finally {
    setTimeout(() => {
      if (a) a.mute = 0;
    }, 800);
  }
} // confirm() oynasi fokusni oladi — chiqish emas
function acLeave() {
  if (!acLive() || XC.away || XC.mute) return;
  XC.away = 1;
  document.body.classList.add('acHid');
  const a = XC,
    q = a.q ? a.q() : -1;
  a.n = Math.min(3, a.n + 1);
  XC_P = a.n;
  api(Object.assign({ a: 'cheat', kind: a.kind, id: a.id, q, n: a.n }, cId()), 8000, 0, true).catch(() => {});
  try {
    a.on && a.on(a.n, q);
  } catch (e) {}
}
function acBack() {
  document.body.classList.remove('acHid');
  if (XC) XC.away = 0;
  if (XC_P) {
    const n = XC_P;
    XC_P = 0;
    acShow(n);
  }
} // 3-chiqishda test yakunlangan (XC=null) bo'lsa ham ko'rsatiladi
function acShow(n) {
  let o = $('acOv');
  if (!o) {
    o = document.createElement('div');
    o.id = 'acOv';
    document.body.appendChild(o);
  }
  o.innerHTML =
    '<div style="font-size:54px">🚨</div><div>' +
    esc(tt(XC_MSG[Math.min(3, n) - 1])) +
    '</div><button onclick="this.parentNode.remove()">' +
    esc(tt('Tushundim')) +
    '</button>';
  try {
    navigator.vibrate && navigator.vibrate([200, 100, 200]);
  } catch (e) {}
}
let acBlurT = 0;
// v16: 3 soniyadan qisqa chiqish (qo'ng'iroq/bildirishnoma, tasodifiy tegish) hisoblanmaydi. Fonda taymerlar to'xtashi mumkin —
//   shuning uchun qaytgan paytda qancha yo'q bo'lgani o'lchanadi (Date.now farqi)
let acHidT = 0;
const AC_GRACE = 3000;
function acSoon() {
  if (!acLive() || XC.mute) return;
  document.body.classList.add('acHid');
  if (!acHidT) acHidT = Date.now();
}
function acRet() {
  const t = acHidT;
  acHidT = 0;
  if (t && Date.now() - t >= AC_GRACE) acLeave();
  acBack();
}
function acHook() {
  if (acHook.on) return;
  acHook.on = 1;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') acSoon();
    else acRet();
  });
  addEventListener('blur', () => {
    if (!acLive()) return;
    clearTimeout(acBlurT);
    acBlurT = setTimeout(() => {
      if (!document.hasFocus()) acSoon();
    }, 300);
  });
  addEventListener('focus', () => {
    clearTimeout(acBlurT);
    acRet();
  });
  const tg = () => {
    try {
      if (TGW && TGW.onEvent && !acHook.tg) {
        acHook.tg = 1;
        TGW.onEvent('deactivated', acSoon);
        TGW.onEvent('activated', acRet);
      }
    } catch (e) {}
  };
  tg();
  setTimeout(tg, 3000);
  const no = e => {
    if (XC && $('sheetIn') && $('sheetIn').contains(e.target)) e.preventDefault();
  };
  ['copy', 'cut', 'contextmenu', 'selectstart', 'dragstart'].forEach(t => {
    document.addEventListener(t, no);
  });
}
const acX = (x, i) => x && x.indexOf(i) >= 0;
const acZero =
  '<div style="color:var(--bad);font-weight:800;font-size:13px;margin:6px 0">🚫 Bu savol 0 ball — testdan chiqqaningiz uchun.</div>';

/* --- yakka mashqdagi javoblarni serverga (streak va reyting uchun) --- */
function actTrack(ok) {
  if (!cId()) return;
  ACTQ.n++;
  if (ok) ACTQ.ok++;
  clearTimeout(ACTQ.t);
  ACTQ.t = setTimeout(actFlush, ACTQ.n >= 10 ? 0 : 6000);
}
async function actFlush() {
  if (!ACTQ.n || !cId()) return;
  const n = ACTQ.n,
    ok = ACTQ.ok;
  ACTQ.n = 0;
  ACTQ.ok = 0;
  try {
    const r = await api(Object.assign({ a: 'act.add', n, ok }, cId()), 12000, 0, true);
    if (r.ok && CST) {
      CST.today = r.today;
      CST.streak = r.streak;
      centerPaint();
    }
  } catch (e) {
    ACTQ.n += n;
    ACTQ.ok += ok;
  }
}
addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') actFlush();
});

/* --- bosh sahifa kartochkasi --- */
let CST_TS = 0,
  PREM_SY = 0;
async function centerCard(force) {
  const el = $('homeA');
  if (!el) return;
  let c = $('center');
  if (!c) {
    c = document.createElement('div');
    c.id = 'center';
    el.prepend(c);
  }
  centerPaint();
  if (!cId()) return;
  // me.stats og'ir — har renderPath/syncCfg da emas: 5 daqiqada bir marta (amal tugagach — force)
  if (!force && CST && Date.now() - CST_TS < 5 * 60e3) return;
  lrnLoad(); // v16: uyga vazifa, nazorat, haftalik maqsad (learn.mjs)
  try {
    const r = await api(Object.assign({ a: 'me.stats' }, cId()));
    if (r.ok) {
      CST = r;
      CST_TS = Date.now();
      centerPaint();
      if (typeof renderStat === 'function' && $('stat') && !$('stat').classList.contains('hide')) renderStat(); // v19: unvon serverdan
      // Premium holati o'zgargan (qo'lda/bot to'lovi, sovrin, referal) — bank va PREM yangilanadi (daqiqada ko'pi bilan 1 marta)
      if (
        typeof PREM !== 'undefined' &&
        ((r.prem ? 1 : 0) !== (PREM.on ? 1 : 0) || (r.prem && !r.free && (r.premUntil || 0) !== (PREM.until || 0))) &&
        Date.now() - PREM_SY > 60e3
      ) {
        PREM_SY = Date.now();
        syncCfg(true);
      }
    }
  } catch (e) {}
}
// v32: eski bosh sahifa chizgichi (centerPaint), newsV20 va PROF_X olib tashlandi — Bosh: xt.js centerPaint
const NEWS_T = 0;

/* v20: «Kunning ishi» — Mini App ichida (botga chiqmasdan): ish, gumonlanuvchilar, dalillar birma-bir, ayblov, izoh va huquqiy savol */
let KI = null;
async function kiOpen(id) {
  if (!needId()) return;
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'det.app', id: id || undefined }, cId()));
  } catch (e) {
    return cSheet('<div class="dim">Internet aloqasi yo‘q.</div>');
  }
  if (r.err === 'premium')
    return cSheet(
      '<h2 style="margin:0">🔒 Premium</h2><div class="dim mt">Arxivdagi ishlar — Premium. Kunning ishi bepul.</div>',
    );
  if (r.err === 'auth')
    return cSheet(
      '<div class="dim">Profilingiz tasdiqlanmadi — DOYSE boti orqali qayta kiring yoki «Profil» → «Ism va PIN».</div>',
    );
  if (!r.ok) return cSheet('<div class="dim">Hozircha ish yo‘q.</div>');
  KI = Object.assign(r, { shown: r.done ? r.nc : 0, cl: r.clues || [] });
  kiRender();
}
function kiRender() {
  const k = KI;
  let h =
    '<div class="tagA">🕵️ KUNNING ISHI</div><h2 style="margin:8px 0 6px">' +
    esc(k.title) +
    '</h2><div class="notr" style="font-size:14px;line-height:1.55">' +
    esc(k.intro) +
    '</div>' +
    '<div class="dim mt" style="font-size:12px;letter-spacing:2px">GUMONLANUVCHILAR</div>' +
    k.suspects
      .map(
        (x, i) =>
          '<div class="card glass" style="margin:8px 0;padding:10px 12px"><b class="notr">' +
          (i + 1) +
          '. ' +
          esc(x.n) +
          '</b><div class="dim notr" style="font-size:13px;margin-top:3px">«' +
          esc(x.alibi) +
          '»</div></div>',
      )
      .join('');
  for (let i = 0; i < k.shown; i++)
    h +=
      '<div class="card glass" style="margin:8px 0;padding:10px 12px;border-color:var(--gold)">🔍 <b>' +
      (i + 1) +
      '-dalil:</b> <span class="notr">' +
      esc(k.cl[i] || '') +
      '</span></div>';
  if (k.done) {
    const ok = k.right;
    h +=
      '<div class="izb' +
      (ok ? ' g' : '') +
      '"><b>' +
      (ok ? '✅ To‘g‘ri! Ish ochildi.' : '❌ Noto‘g‘ri. Aybdor: ' + esc(k.suspects[k.answer].n)) +
      '</b><div class="notr" style="margin-top:6px">' +
      esc(k.why || '') +
      '</div></div>';
    if (k.law)
      h +=
        '<div class="card glass mt"><div class="dim" style="font-size:12px;letter-spacing:2px">⚖️ HUQUQIY SAVOL</div><div class="notr" style="font-weight:700;margin:6px 0">' +
        esc(k.law.q) +
        '</div>' +
        (k.law._ord || (k.law._ord = shuffle([...k.law.o.keys()])))
          .map(i => {
            const o = k.law.o[i];
            return (
              '<button class="pill notr" id="kl' +
              i +
              '" style="display:block;width:100%;text-align:left;margin:6px 0;padding:11px 13px" onclick="kiLaw(' +
              i +
              ')">' +
              esc(o) +
              '</button>'
            );
          })
          .join('') +
        '<div id="klE"></div></div>';
  } else {
    if (k.shown < k.nc)
      h += '<button class="btn mt" onclick="kiClue()">🔍 ' + (k.shown + 1) + '-dalilni ochish</button>';
    if (k.shown >= 1)
      h +=
        '<div class="dim mt" style="font-size:13px">Aybdorni aniqladingizmi? Faqat bir marta tanlanadi.</div>' +
        k.suspects
          .map(
            (x, i) =>
              '<button class="btn ghost mt notr" onclick="kiAcc(' +
              i +
              ')">👉 ' +
              esc(x.n.split(' (')[0]) +
              '</button>',
          )
          .join('');
  }
  cSheet(h);
}
async function kiClue() {
  const k = KI;
  if (!k || k.shown >= k.nc) return;
  try {
    const r = await api(Object.assign({ a: 'det.app', id: k.id, op: 'clue', k: k.shown }, cId()));
    if (r.ok) {
      k.cl[r.k] = r.clue;
      k.shown = r.k + 1;
      try {
        sTICK();
      } catch (e) {}
      kiRender();
    }
  } catch (e) {}
}
async function kiAcc(i) {
  const k = KI;
  if (!k || k.done) return;
  try {
    const r = await api(Object.assign({ a: 'det.app', id: k.id, op: 'acc', i }, cId()));
    if (r.ok) {
      Object.assign(KI, r, { shown: r.nc, cl: r.clues || k.cl });
      try {
        r.right ? (sOK(), confetti(30)) : sBAD();
      } catch (e) {}
      kiRender();
      CST_TS = 0;
      centerCard(true);
    }
  } catch (e) {}
}
function kiLaw(i) {
  const L = KI && KI.law;
  if (!L || L._a != null) return;
  L._a = i;
  L.o.forEach((_, j) => {
    const b = $('kl' + j);
    if (b) {
      b.style.borderColor = j === L.c ? 'var(--ok)' : j === i ? 'var(--bad)' : '';
      b.disabled = true;
    }
  });
  $('klE').innerHTML =
    '<div class="izb' +
    (i === L.c ? ' g' : '') +
    '">' +
    (i === L.c ? '✅ To‘g‘ri' : '❌ Noto‘g‘ri') +
    (L.e ? ' — <span class="notr">' + esc(L.e) + '</span>' : '') +
    '</div>';
}

/* --- kunlik ish (5 savol, bepul) --- */
let DL = null;
async function dailyOpen() {
  acStop();
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'kun.get' }, cId() || { gr: ME && ME.gr }));
  } catch (e) {
    return cSheet('<div class="dim">Internet aloqasi yo‘q.</div>');
  }
  if (!r.ok) return cSheet('<div class="dim">Xatolik.</div>');
  DL = { qs: r.qs, i: 0, ok: 0, done: r.done };
  if (cId())
    acStart(
      'kun',
      r.day,
      'dlQ',
      0,
      (n, i) => {
        const q = DL && DL.qs[i];
        if (n === 2 && q && !q._x) {
          if (q._a === q.c) DL.ok--;
          q._a = -1;
          q._x = 1;
          dailyQ();
        }
        if (n >= 3) dailyEnd();
      },
      () => (DL ? DL.i : -1),
    );
  dailyQ();
}
function dailyQ() {
  const q = DL.qs[DL.i];
  if (!q) return dailyEnd();
  cSheet(
    '<div id="dlQ" class="dim" style="font-size:12px;letter-spacing:2px">📝 KUNLIK ISH · ' +
      (DL.i + 1) +
      '/' +
      DL.qs.length +
      ' · ' +
      esc(mName(q.t)) +
      '</div><div class="notr" style="font-weight:800;font-size:16px;line-height:1.45;margin:10px 0">' +
      esc(q.q) +
      '</div>' +
      (q.s
        ? '<div style="font-size:12.5px;color:var(--gold);opacity:.9;margin:-4px 0 10px">' + esc(q.s) + '</div>'
        : '') +
      (q._x ? acZero : '') +
      q.o
        .map(
          (o, k) =>
            '<button class="pill notr" id="do' +
            k +
            '" style="display:block;width:100%;text-align:left;margin:6px 0;padding:12px 14px" onclick="dailyAns(' +
            k +
            ')"' +
            (q._x ? ' disabled' : '') +
            '>' +
            esc(o) +
            '</button>',
        )
        .join('') +
      '<div id="dExp">' +
      (q._x
        ? '<button class="btn mt" onclick="DL.i++;dailyQ()">' +
          (DL.i + 1 < DL.qs.length ? 'Keyingisi' : 'Yakunlash') +
          '</button>'
        : '') +
      '</div>',
  );
}
function dailyAns(k) {
  const q = DL.qs[DL.i];
  if (q._a !== undefined) return;
  q._a = k;
  const ok = k === q.c;
  if (ok) DL.ok++;
  q.o.forEach((_, j) => {
    const b = $('do' + j);
    b.style.borderColor = j === q.c ? 'var(--ok)' : j === k ? 'var(--bad)' : '';
    b.style.opacity = j === q.c || j === k ? 1 : 0.55;
  });
  $('dExp').innerHTML =
    '<div class="card glass mt" style="font-size:13px;line-height:1.5"><b>' +
    (ok ? '✅ To‘g‘ri' : '❌ Noto‘g‘ri') +
    '</b> — <span class="notr">' +
    esc(q.e || '') +
    '</span></div><button class="btn mt" onclick="DL.i++;dailyQ()">' +
    (DL.i + 1 < DL.qs.length ? 'Keyingisi' : 'Yakunlash') +
    '</button>';
  ok ? sOK() : sBAD();
}
async function dailyEnd() {
  if (!DL || DL.end) return;
  DL.end = 1;
  acStop();
  let h =
    '<h2 style="margin:0">📝 Kunlik ish yakunlandi</h2><div style="font-size:42px;font-weight:900;margin:10px 0">' +
    DL.ok +
    ' / ' +
    DL.qs.length +
    '</div>';
  if (cId() && !DL.done) {
    try {
      const r = await api(Object.assign({ a: 'kun.done', ok: DL.ok }, cId()));
      if (r.ok) {
        sv('kd_' + tkDay(), 1);
        if (CST) {
          CST.kd = 1;
          CST.day = tkDay();
        }
      }
      if (r.ok && !r.dup) {
        if (CST) {
          CST.today = r.today;
          CST.streak = r.streak;
        }
        h += '<div class="dim">Bugun: ' + r.today + '/10 savol · streak ' + r.streak + ' 🔥</div>';
      }
    } catch (e) {}
  } else if (DL.done) {
    sv('kd_' + tkDay(), 1);
    if (CST) {
      CST.kd = 1;
      CST.day = tkDay();
    }
  }
  if (DL.done) h += '<div class="dim">Bugungi kunlik ish avval hisoblangan.</div>';
  if (DL.ok === DL.qs.length) confetti(40);
  cSheet(h + '<button class="btn mt" onclick="closeSheet();centerCard(1)">Yopish</button>');
}

/* --- imtihon rejimi (Premium): 30 savol, 40 daqiqa --- */
let EX = null;
// Imtihon holati qurilmada saqlanadi (oyna yopilsa / ilova qayta ochilsa — davom etadi). 'dy_ex' profil almashganda tozalanadi.
const EXK = 'dy_ex',
  EX_GR = 5 * 60e3; // server 32 daqiqa (v15: 40 → 32) + 5 daqiqa imkon beradi
function exSave() {
  try {
    if (EX && !EX.fin)
      localStorage.setItem(
        EXK,
        JSON.stringify({
          id: EX.id,
          qs: EX.qs,
          ans: EX.ans,
          i: EX.i,
          end: EX.end,
          x: EX.x || [],
          xn: (XC && XC.id === EX.id ? XC.n : EX.xn) || 0,
        }),
      );
  } catch (e) {}
}
function exLoad() {
  let x = null;
  try {
    x = JSON.parse(localStorage.getItem(EXK) || 'null');
  } catch (e) {}
  if (x && x.id && Array.isArray(x.qs) && Date.now() < x.end + EX_GR) return x;
  try {
    localStorage.removeItem(EXK);
  } catch (e) {}
  return null;
}
function examIntro() {
  if (!needId()) return;
  const sv = EX && !EX.fin ? EX : exLoad();
  cSheet(
    '<h2 style="margin:0">🎓 Imtihon rejimi</h2><div class="dim" style="font-size:13.5px;line-height:1.55;margin:8px 0 12px">30 ta savol · 32 daqiqa · ochilgan mavzulardan. Oxirida baho (5/4/3/2), mavzular bo‘yicha tahlil va har savolga izoh. «4» va «5» — sertifikat.</div>' +
      (sv
        ? '<button class="btn" onclick="examResume()">▶ Imtihonni davom ettirish</button><div class="dim" style="font-size:12.5px;margin:6px 0 10px;text-align:center">' +
          sv.ans.filter(x => x !== null).length +
          '/' +
          sv.qs.length +
          ' · ' +
          fmtT((sv.end - Date.now()) / 1000) +
          '</div>'
        : '') +
      '<button class="btn' +
      (sv ? ' ghost' : '') +
      '" onclick="examStart(0)">Ochilgan mavzular bo‘yicha</button><button class="btn ghost mt" onclick="examStart(1)">Butun kurs (1–15)</button>',
  );
}
function exTimer() {
  clearInterval(EX.tm);
  EX.tm = setInterval(() => {
    if (!EX || EX.fin) return;
    const t = $('exT');
    if (!t) return;
    const left = (EX.end - Date.now()) / 1000;
    t.textContent = fmtT(left);
    if (left <= 0) {
      clearInterval(EX.tm);
      examFinish();
    }
  }, 1000);
}
function examResume() {
  if (!(EX && !EX.fin)) {
    const x = exLoad();
    if (!x) return examIntro();
    if (EX) clearInterval(EX.tm);
    EX = x;
  }
  if (Date.now() >= EX.end) return examFinish();
  exAC();
  examQ();
  exTimer();
}
// v15: imtihon anti-cheat — 2-chiqish: joriy savol 0 ball; 3-chiqish: avtomatik yakunlash
function exAC() {
  EX.x = EX.x || [];
  acStart(
    'exam',
    EX.id,
    'exT',
    EX.xn || 0,
    (n, i) => {
      if (!EX || EX.fin) return;
      EX.xn = n;
      if (n === 2 && i >= 0 && !acX(EX.x, i)) {
        EX.x.push(i);
        exSave();
        if ($('exT')) examQ();
      }
      if (n >= 3) examFinish();
    },
    () => (EX && !EX.fin ? EX.i : -1),
  );
}
async function examStart(all) {
  if (EX && !EX.fin && !(await xConfirm('Boshlangan imtihon bekor qilinadi. Yangisini boshlaysizmi?'))) return;
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'exam.start', all: all ? 1 : 0 }, cId()));
  } catch (e) {
    return cSheet('<div class="dim">Internet aloqasi yo‘q.</div>');
  }
  if (cErr(r)) return;
  if (!r.ok) return cSheet('<div class="dim">Xatolik: ' + esc(r.err) + '</div>');
  if (EX) clearInterval(EX.tm);
  EX = { id: r.id, qs: r.qs, ans: Array(r.qs.length).fill(null), i: 0, end: Date.now() + r.min * 60e3, x: [], xn: 0 };
  exAC();
  examQ();
  exTimer();
}
function exAns(k) {
  if (acX(EX.x, EX.i)) return;
  EX.ans[EX.i] = k;
  if (EX.i < EX.qs.length - 1) EX.i++;
  examQ();
}
function examQ() {
  const q = EX.qs[EX.i],
    a = EX.ans[EX.i],
    zx = acX(EX.x, EX.i);
  exSave();
  fSheet(
    '<div style="display:flex;justify-content:space-between;font-size:12px" class="dim"><span>🎓 ' +
      (EX.i + 1) +
      '/' +
      EX.qs.length +
      ' · javob berildi: ' +
      EX.ans.filter(x => x !== null).length +
      '</span><b id="exT" style="color:var(--gold)">' +
      fmtT((EX.end - Date.now()) / 1000) +
      '</b></div>' +
      '<div class="notr" style="font-weight:800;font-size:15.5px;line-height:1.45;margin:10px 0">' +
      esc(q.q) +
      '</div>' +
      (q.s
        ? '<div style="font-size:12.5px;color:var(--gold);opacity:.9;margin:-4px 0 10px">' + esc(q.s) + '</div>'
        : '') +
      (zx ? acZero : '') +
      q.o
        .map(
          (o, k) =>
            '<button class="pill notr" style="display:block;width:100%;text-align:left;margin:6px 0;padding:12px 14px;' +
            (a === k ? 'border-color:var(--gold);background:rgba(241,198,90,.14)' : '') +
            (zx ? 'opacity:.45' : '') +
            '" onclick="exAns(' +
            k +
            ')"' +
            (zx ? ' disabled' : '') +
            '>' +
            esc(o) +
            '</button>',
        )
        .join('') +
      '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn ghost" style="flex:1" onclick="EX.i=Math.max(0,EX.i-1);examQ()">◀</button><button class="btn ghost" style="flex:1" onclick="EX.i=Math.min(EX.qs.length-1,EX.i+1);examQ()">▶</button></div>' +
      '<button class="btn mt" onclick="acConfirm(\'Imtihonni yakunlaysizmi?\').then(y=>y&&examFinish())">Yakunlash</button>',
  );
}
async function examFinish() {
  if (!EX || EX.fin) return;
  clearInterval(EX.tm);
  if (EX.busy) return;
  EX.busy = 1;
  cLoad();
  let r;
  const xn = Math.max(EX.xn || 0, XC && XC.id === EX.id ? XC.n : 0);
  try {
    r = await api(Object.assign({ a: 'exam.finish', id: EX.id, ans: EX.ans, x: EX.x || [], xn }, cId()));
  } catch (e) {
    EX.busy = 0;
    return fSheet(
      '<div class="dim">Internet aloqasi yo‘q — qayta urining.</div><button class="btn mt" onclick="examFinish()">Qayta yuborish</button>',
    );
  }
  EX.busy = 0;
  if (!r.ok) {
    if (r.err === 'none') {
      EX.fin = 1;
      try {
        localStorage.removeItem(EXK);
      } catch (e) {}
    }
    return fSheet('<div class="dim">Xatolik: ' + esc(r.err) + '</div>');
  }
  EX.fin = 1;
  try {
    localStorage.removeItem(EXK);
  } catch (e) {}
  if (XC && XC.kind === 'exam') acStop();
  const per = Object.entries(r.per || {})
    .sort()
    .map(
      ([t, x]) =>
        '<div style="display:flex;justify-content:space-between;font-size:13px;margin:3px 0"><span>' +
        esc(mName(t)) +
        '</span><b>' +
        x.ok +
        '/' +
        x.n +
        '</b></div>',
    )
    .join('');
  const rev = EX.qs
    .map((q, i) => {
      const v = r.rev[i],
        ok = v.a === v.c && !v.x;
      return (
        '<div class="card glass" style="font-size:13px;line-height:1.45;margin:6px 0">' +
        (v.x ? '🚫' : ok ? '✅' : '❌') +
        ' <b class="notr">' +
        esc(q.q) +
        '</b><div class="dim" style="margin-top:4px">To‘g‘ri javob: <span class="notr">' +
        esc(q.o[v.c]) +
        '</span>' +
        (ok || v.a === null ? '' : ' · Sizniki: <span class="notr">' + esc(q.o[v.a]) + '</span>') +
        '</div><div class="notr" style="margin-top:4px">' +
        esc(v.e) +
        '</div></div>'
      );
    })
    .join('');
  if (r.grade >= 4) confetti(50);
  fSheet(
    '<h2 style="margin:0">🎓 Natija: <span>«' +
      r.grade +
      '»</span></h2><div style="font-size:40px;font-weight:900;margin:8px 0">' +
      r.score +
      ' / ' +
      r.n +
      ' <span class="dim" style="font-size:18px">(' +
      r.pct +
      '%)</span></div>' +
      (r.late ? '<div style="color:var(--bad)">Vaqt tugaganidan keyin yuborildi.</div>' : '') +
      (r.ex ? '<div style="color:var(--bad);font-weight:800">⚠ Testdan chiqishlar: ' + r.ex + '</div>' : '') +
      (r.cert
        ? '<button class="btn mt" onclick="certOpen(\'' + r.cert + '\')">📜 Sertifikatni olish (PDF)</button>'
        : '') +
      '<h3>Mavzular bo‘yicha</h3>' +
      per +
      '<h3>Savollar tahlili</h3>' +
      rev +
      '<button class="btn mt" onclick="closeSheet();centerCard(1)">Yopish</button>',
  );
}

/* --- sertifikat: tekshirish (profilsiz ham), chop etish / PDF (Telegramda — tashqi brauzerda) --- */
const certUrl = (id, pr) =>
  location.origin + location.pathname + '?cert=' + encodeURIComponent(id) + (pr ? '&print=1' : '');
const certDs = ts => {
  const d = new Date(ts);
  return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear();
};
function certHtml(r, id) {
  return (
    '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DOYSE sertifikat ' +
    esc(id) +
    '</title><style>@page{size:A4 landscape;margin:0}body{margin:0;font-family:Georgia,serif;background:#fff}.c{width:297mm;height:210mm;box-sizing:border-box;padding:22mm;border:10px double #b8892c;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#1a1a1a}h1{font-size:42px;letter-spacing:8px;color:#b8892c;margin:0}h2{font-size:30px;margin:18px 0 6px}.s{font-size:18px;line-height:1.6;max-width:200mm}.f{margin-top:26px;font-size:13px;color:#555}</style></head><body><div class="c"><h1>DOYSE</h1><div class="s" style="margin-top:6px">JINOYAT HUQUQI · UMUMIY QISM</div><h2>SERTIFIKAT</h2><div class="s">Ushbu sertifikat <b>' +
    esc(r.name) +
    '</b>' +
    (r.gr && r.gr !== 'MEHMON' ? ' (' + esc(r.gr) + ')' : '') +
    'ga DOYSE platformasida imtihon rejimini <b>' +
    r.pct +
    '%</b> natija bilan «<b>' +
    r.grade +
    '</b>» bahoga topshirgani uchun berildi.</div><div class="f">Sana: ' +
    certDs(r.ts) +
    ' · ID: ' +
    esc(id) +
    ' · Tekshirish: doyse.uz/talaba?cert=' +
    esc(id) +
    '</div></div><script>onload=()=>setTimeout(()=>print(),300)</script></body></html>'
  );
}
let CERT = null;
async function certOpen(id) {
  cLoad();
  let r;
  try {
    r = await api({ a: 'cert.get', id });
  } catch (e) {
    return cSheet('<div class="dim">Internet aloqasi yo‘q.</div>');
  }
  if (!r.ok)
    return cSheet(
      '<h2 style="margin:0">📜 Sertifikat</h2><div class="card glass mt" style="border-color:var(--bad)">❌ Sertifikat topilmadi yoki ID noto‘g‘ri.</div>',
    );
  CERT = { id, r };
  cSheet(
    '<h2 style="margin:0">📜 Sertifikat</h2><div class="card glass mt" style="border-color:var(--ok)"><div style="color:var(--ok);font-weight:800">✅ Haqiqiy sertifikat</div><div class="notr" style="font-size:18px;font-weight:900;margin:8px 0">' +
      esc(r.name) +
      ' <span class="dim">' +
      (r.gr && r.gr !== 'MEHMON' ? ' (' + esc(r.gr) + ')' : '') +
      '</span></div><div style="font-size:13.5px;line-height:1.7">Imtihon rejimi: <b>' +
      r.pct +
      '%</b> · «<b>' +
      r.grade +
      '</b>»<br>' +
      (r.ex ? '<span style="color:var(--bad)">⚠ Testdan chiqishlar: ' + r.ex + '</span><br>' : '') +
      'Sana: ' +
      certDs(r.ts) +
      '<br>ID: ' +
      esc(id) +
      '</div></div><button class="btn mt" onclick="certPrint()">🖨 Chop etish / PDF</button>',
  );
}
function certPrint() {
  if (!CERT) return;
  const u = certUrl(CERT.id, 1);
  try {
    if (TGW) {
      TGW.openLink(u);
      return;
    }
  } catch (e) {} // Telegram WebView chop etolmaydi — tashqi brauzerda ochiladi
  const w = window.open('', '_blank');
  if (w) {
    w.document.write(certHtml(CERT.r, CERT.id));
    w.document.close();
  } else location.href = u;
}
// ?cert=ID&print=1 — butun sahifa chop etiladigan sertifikat bilan almashtiriladi
async function certPage(id) {
  let r;
  try {
    r = await api({ a: 'cert.get', id });
  } catch (e) {
    r = null;
  }
  if (!r || !r.ok) {
    document.body.innerHTML =
      '<div style="padding:40px;font-family:sans-serif">Sertifikat topilmadi: ' + esc(id) + '</div>';
    return;
  }
  document.open();
  document.write(certHtml(r, id));
  document.close();
}

/* --- JK kartochkalari (Premium) --- */
let CD = null;
async function cardsOpen() {
  if (!needId()) return;
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'cards' }, cId()));
  } catch (e) {
    return;
  }
  if (r.err === 'premium') {
    CD = { all: r.sample, list: r.sample, i: 0, demo: 1 };
    return cardShow();
  }
  if (!r.ok) return;
  CD = { all: r.cards, list: r.cards, i: 0 };
  const ts = [...new Set(r.cards.map(c => c.t))].sort();
  cSheet(
    '<h2 style="margin:0">🃏 ' +
      (r.fan && r.fan !== 'jh' ? 'Kartochkalar' : 'JK kartochkalari') +
      '</h2><div class="dim" style="font-size:13px;margin:6px 0 10px">Mavzuni tanlang. Kartochkani bosing — orqasi ochiladi.</div>' +
      ts
        .map(
          t =>
            '<button class="pill" style="display:block;width:100%;text-align:left;margin:5px 0" onclick="CD.list=CD.all.filter(c=>c.t===\'' +
            t +
            '\');CD.i=0;cardShow()">' +
            esc(mName(t)) +
            '</button>',
        )
        .join(''),
  );
}
function cardShow() {
  const c = CD.list[CD.i];
  if (!c) return;
  cSheet(
    '<div class="dim" style="font-size:12px">' +
      esc(mName(c.t)) +
      ' · ' +
      (CD.i + 1) +
      '/' +
      CD.list.length +
      (CD.demo ? ' · namuna' : '') +
      '</div><div id="cardF" class="notr" onclick="this.dataset.b=this.dataset.b?\'\':\'1\';cardFlip()" style="cursor:pointer;min-height:190px;margin:12px 0;padding:22px 18px;border-radius:20px;border:1px solid var(--gold);background:rgba(241,198,90,.07);display:flex;align-items:center;justify-content:center;text-align:center;font-size:19px;font-weight:800;line-height:1.45">' +
      esc(c.f) +
      '</div>' +
      '<div style="display:flex;gap:8px"><button class="btn ghost" style="flex:1" onclick="CD.i=(CD.i-1+CD.list.length)%CD.list.length;cardShow()">◀</button><button class="btn ghost" style="flex:1" onclick="CD.i=(CD.i+1)%CD.list.length;cardShow()">▶</button></div>' +
      (CD.demo
        ? '<button class="btn mt" onclick="premSheet()">⭐ Barcha kartochkalar — Premium</button>'
        : '<button class="btn ghost mt" onclick="cardsOpen()">Mavzular</button>'),
  );
}
function cardFlip() {
  const c = CD.list[CD.i],
    el = $('cardF');
  el.style.fontSize = el.dataset.b ? '15px' : '19px';
  el.style.fontWeight = el.dataset.b ? '600' : '800';
  el.innerHTML = el.dataset.b
    ? esc(c.b) +
      '<div class="dim" style="font-size:12px;margin-top:10px">' +
      (c.a ? 'JK ' + esc(c.a) + '-m.' : esc(c.s || '')) +
      '</div>'
    : esc(c.f);
}

/* --- reyting, nishonlar, referal, detektiv --- */
// v32 (audit B2): yagona reyting oynasi — Umumiy · Guruh · Liga (guruh va liga faqat seminar guruhida); DOYSE tabi va Profil shu yerga olib keladi
async function topOpen(sc) {
  cLoad();
  const sg = ME && (ME.sgr || (ME.tg ? '' : ME.gr)),
    gr = sc === 'gr' && sg ? sg : '',
    lg = sc === 'liga' && sg;
  let r,
    h = '';
  try {
    r = lg ? await api({ a: 'pub', gr: sg }) : await api({ a: 'top', gr, fan: (ME && ME.fan) || '' });
  } catch (e) {
    return cSheet('<div class="dim">Internet aloqasi yo‘q.</div>');
  } // v31: umumiy — fan bo'yicha; guruh — faqat seminar guruhi
  const tab = (k, t) =>
    '<button class="pill' + ((sc || '') === k ? ' on' : '') + '" onclick="topOpen(\'' + k + '\')">' + t + '</button>';
  if (lg) {
    const rows = ((r && r.teams) || []).map(t => ({ t, p: (r.cum || {})[t] || 0 })).sort((a, b) => b.p - a.p);
    h = rows.length
      ? rows
          .map(
            (x, i) =>
              '<div style="display:flex;gap:10px;align-items:center;padding:9px 4px;border-bottom:1px solid var(--line)' +
              (x.t === ME.team ? ';background:var(--x-soft,rgba(245,184,61,.12))' : '') +
              '"><b style="width:28px">' +
              (i + 1) +
              '</b><span style="flex:1;font-weight:800">' +
              esc(x.t) +
              (x.t === ME.team ? ' · siz' : '') +
              '</span><b>' +
              Number(x.p) +
              '</b></div>',
          )
          .join('') +
        '<div class="dim" style="font-size:12px;margin-top:8px">Jamoalar ligasi — seminarlardagi jamoa ballari yig‘indisi.</div>'
      : '<div class="dim">Liga hali boshlanmagan.</div>';
  } else
    h =
      ((r && r.list) || [])
        .map(
          (x, i) =>
            '<div style="display:flex;gap:10px;align-items:center;padding:9px 4px;border-bottom:1px solid var(--line)"><b style="width:28px">' +
            (['🥇', '🥈', '🥉'][i] || i + 1) +
            '</b><span style="flex:1">' +
            esc(x.name) +
            ' ' +
            (x.gr && x.gr !== 'MEHMON' ? '<span class="dim" style="font-size:12px">' + esc(x.gr) + '</span>' : '') +
            '</span><b>' +
            x.p +
            '</b></div>',
        )
        .join('') +
      '<div class="dim" style="font-size:12px;margin-top:8px">Ball — shu hafta to‘g‘ri javoblar (quiz, kunlik ish, mashq, imtihon, musobaqa). Dushanba yangilanadi.</div>';
  cSheet(
    '<h2 style="margin:0">📊 Reyting</h2><div style="display:flex;gap:6px;margin:10px 0">' +
      tab('', 'Umumiy') +
      (sg ? tab('gr', esc(sg) + '-guruh') + tab('liga', 'Liga') : '') +
      '</div>' +
      h,
  );
}
function badgesOpen() {
  go('stat');
} // v32 (B5): nishonlar — faqat Profil bo'limida
function refOpen() {
  if (!needId()) return;
  const l = CST && CST.ref;
  if (!l) {
    const b = 'https://t.me/' + BOT() + '?startapp';
    return cSheet(
      '<h2 style="margin:0">🤝 Do‘stni taklif qiling</h2><div style="font-size:13.5px;line-height:1.55;margin:8px 0">Taklif havolasi DOYSE Telegram boti orqali beriladi. Botda shu guruh va ism bilan ro‘yxatdan o‘ting — keyin bu yerda shaxsiy havolangiz chiqadi.</div><a class="btn mt" style="display:block;text-decoration:none;text-align:center" href="' +
        b +
        '" target="_blank" rel="noopener">Botni ochish ▸</a>',
    );
  }
  cSheet(
    '<h2 style="margin:0">🤝 Do‘stni taklif qiling</h2><div style="font-size:13.5px;line-height:1.55;margin:8px 0">Do‘stingiz shu havola orqali botda ro‘yxatdan o‘tib, 10 ta savol yechsa — <b>ikkalangizga +3 kun Premium</b>.</div><div class="card glass" style="font-size:13px;word-break:break-all">' +
      esc(l) +
      '</div>' +
      '<button class="btn mt" onclick="shareLink(\'' +
      l +
      '\',\'DOYSE — jinoyat huquqini tergovchi kabi o‘rganamiz! Qo‘shil:\')">📤 Ulashish</button><div class="dim" style="font-size:12.5px;margin-top:8px">Taklif qilganlar: ' +
      (CST.refs?.n || 0) +
      ' · faol bo‘lganlar: ' +
      (CST.refs?.done || 0) +
      '</div>',
  );
}
function shareLink(u, t) {
  if (window.T) t = T(t);
  const s = 'https://t.me/share/url?url=' + encodeURIComponent(u) + '&text=' + encodeURIComponent(t);
  try {
    if (TGW) {
      TGW.openTelegramLink(s);
      return;
    }
  } catch (e) {}
  if (navigator.share) navigator.share({ url: u, text: t }).catch(() => {});
  else {
    try {
      navigator.clipboard.writeText(u);
    } catch (e) {}
    alert('Havola nusxalandi');
  }
}
function detOpen() {
  const u = 'https://t.me/' + BOT() + '?start=detektiv';
  try {
    if (TGW) {
      TGW.openTelegramLink(u);
      setTimeout(() => {
        try {
          TGW.close();
        } catch (e) {}
      }, 400);
      return;
    }
  } catch (e) {}
  location.href = u;
}

/* --- haftalik musobaqa --- */
let CT = null,
  CTG = 0; // CTG — taymer avlodi: qayta ochilganda eski taymer zanjiri to'xtaydi (ikki marta yuborilmaydi)
// v16: haftalik format almashadi (server: ISO hafta % 3). Elementlar: k='mc' — test/duel savoli, 'ts' — tasnif kartochkasi (toifa tugmalari), 'jf' — juftlash (chap → o'ng)
const CT_F = {
  klassik: ['📝', 'Klassik', '20 ta test savoli, har biri 1 ball.'],
  tasnif: ['🗂', 'Tasnif marafoni', '20 ta holat — har birini to‘g‘ri toifaga ajrating, har biri 1 ball.'],
  aralash: [
    '⚔️',
    'Aralash duel',
    '10 ta test + 6 ta tasnif (1 balldan) + 2 ta juftlash (har to‘g‘ri juft 0,5 ball) = 20 ball.',
  ],
};
const CT_PC = ['#f1c65a', '#bebbb4', '#afaba3', '#5af19b']; // juft ranglari
const ctFmtCard = (f, lbl) => {
  const x = CT_F[f] || CT_F.klassik;
  return (
    '<div class="card glass" style="margin:0 0 10px"><div class="dim" style="font-size:12px"><span>' +
    lbl +
    '</span></div><div style="font-size:17px;font-weight:900;margin:2px 0 4px">' +
    x[0] +
    ' <span>' +
    x[1] +
    '</span></div><div style="font-size:13px;line-height:1.5"><span>' +
    x[2] +
    '</span></div></div>'
  );
};
async function contestOpen() {
  if (!needId()) return;
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'contest.get' }, cId()));
  } catch (e) {
    return;
  }
  if (!r.ok) return;
  const top = (r.top || [])
    .map(
      (x, i) =>
        '<div style="display:flex;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)"><b style="width:26px">' +
        (['🥇', '🥈', '🥉'][i] || i + 1) +
        '</b><span style="flex:1">' +
        esc(x.name) +
        ' <span class="dim">' +
        (x.gr && x.gr !== 'MEHMON' ? esc(x.gr) : '') +
        '</span>' +
        (x.ex ? ' <span style="color:var(--bad);font-size:12px">⚠ ' + x.ex + '</span>' : '') +
        '</span><b>' +
        x.score +
        '</b></div>',
    )
    .join('');
  if (r.st === 'open' && r.qs) {
    const sk = 'dy_ct_' + r.cid;
    let sv = null;
    try {
      sv = JSON.parse(localStorage.getItem(sk) || 'null');
    } catch (e) {}
    let xs = null;
    try {
      xs = JSON.parse(localStorage.getItem(sk + 'x') || 'null');
    } catch (e) {}
    // v15: shaxsiy vaqt — birinchi ochilgandan 16 daqiqa (lekin 20:20 dan oshmaydi); server soati bo'yicha
    const n0 = r.now || Date.now(),
      lim = Math.min(r.close || n0, (r.t0 || n0) + (r.min || 16) * 60e3);
    CT = {
      qs: r.qs,
      fmt: r.fmt || 'klassik',
      pts: r.n || 20,
      ans: sv && sv.length === r.qs.length ? sv : Array(r.qs.length).fill(null),
      i: 0,
      sel: null,
      end: Date.now() + (lim - n0),
      sk,
      x: (xs && xs.x) || [],
      xn: Math.max(r.ex || 0, (xs && xs.n) || 0),
    };
    acStart(
      'contest',
      r.cid,
      'ctT',
      CT.xn,
      (n, i) => {
        if (!CT || CT.done) return;
        CT.xn = n;
        if (n === 2 && i >= 0 && !acX(CT.x, i)) {
          CT.x.push(i);
          if ($('ctT')) contestQ();
        }
        ctSave();
        if (n >= 3) contestSend();
      },
      () => (CT && !CT.done ? CT.i : -1),
    );
    if (Date.now() >= CT.end) return contestSend();
    return contestQ();
  }
  const head =
    '<h2 style="margin:0">🏆 Haftalik musobaqa</h2><div class="dim" style="font-size:13.5px;line-height:1.55;margin:6px 0 10px">Har yakshanba 20:00 · 16 daqiqa · 20 ball. 🪙 Sovrin: TOP-10 ga coin (har fanda alohida).</div>';
  const nx = r.nfmt ? ctFmtCard(r.nfmt, r.st === 'soon' ? 'Bugungi format' : 'Navbatdagi musobaqa formati') : '';
  if (r.st === 'soon')
    return cSheet(
      head +
        nx +
        '<div class="card glass" style="text-align:center"><div class="dim">Boshlanishiga</div><div style="font-size:30px;font-weight:900" id="ctCd"></div></div>' +
        (top ? '<h3>O‘tgan hafta</h3>' + top : ''),
      setTimeout(function cd() {
        const e = $('ctCd');
        if (!e) return;
        const s = (r.open - Date.now()) / 1000;
        e.textContent =
          s > 86400
            ? Math.floor(s / 86400) + ' kun ' + fmtT((s % 86400) / 60) + ' soat'
            : fmtT(s / 60) + ' soat'.replace(/^/, '');
        setTimeout(cd, 1000);
      }, 0),
    );
  cSheet(
    head +
      nx +
      (r.my && r.my.done ? '<div class="card glass">Sizning natijangiz: <b>' + r.my.score + '/20</b></div>' : '') +
      (top ? '<h3>Natijalar</h3>' + top : '<div class="dim">Natijalar yo‘q.</div>'),
  );
}
const ctN = () => CT.qs.length;
function ctPick(k) {
  if (!CT || CT.done || acX(CT.x, CT.i)) return;
  CT.ans[CT.i] = k;
  ctSave();
  if (CT.i < ctN() - 1) CT.i++;
  contestQ();
}
function ctGo(d) {
  CT.sel = null;
  CT.i = Math.max(0, Math.min(ctN() - 1, CT.i + d));
  contestQ();
}
// Juftlash: avval chapdagi tushuncha, keyin o'ngdagi javob; o'ngdagi band javob boshqa chapga berilsa — eskisidan olinadi
function ctJL(j) {
  if (!CT || acX(CT.x, CT.i)) return;
  CT.sel = CT.sel === j ? null : j;
  contestQ();
}
function ctJR(k) {
  if (!CT || acX(CT.x, CT.i)) return;
  const a = Array.isArray(CT.ans[CT.i]) ? CT.ans[CT.i].slice() : [null, null, null, null];
  if (CT.sel == null) {
    const j = a.indexOf(k);
    if (j < 0) return;
    CT.sel = j;
    return contestQ();
  }
  for (let j = 0; j < a.length; j++) if (a[j] === k) a[j] = null;
  a[CT.sel] = k;
  CT.sel = null;
  CT.ans[CT.i] = a;
  ctSave();
  contestQ();
}
function ctJClr() {
  if (!CT || acX(CT.x, CT.i)) return;
  CT.ans[CT.i] = null;
  CT.sel = null;
  ctSave();
  contestQ();
}
function contestQ() {
  const q = CT.qs[CT.i],
    a = CT.ans[CT.i],
    zx = acX(CT.x, CT.i),
    N = ctN(),
    k = q.k || 'mc',
    dis = zx ? ' disabled' : '',
    op = zx ? 'opacity:.45;' : '';
  const tag =
    k === 'ts'
      ? '🗂 <span>Tasnif</span>'
      : k === 'jf'
        ? '🔗 <span>Juftlash</span>'
        : CT.fmt === 'aralash'
          ? '⚔️ <span>Duel</span>'
          : '';
  const src = q.s
    ? '<div class="notr" style="font-size:12.5px;color:var(--gold);opacity:.9;margin:-4px 0 10px">' +
      esc(q.s) +
      '</div>'
    : '';
  let body;
  if (k === 'ts')
    body =
      '<div class="dim notr" style="font-size:12.5px;margin-top:8px">' +
      esc(q.ttl || '') +
      '</div><div class="notr card glass" style="font-weight:800;font-size:16px;line-height:1.5;margin:8px 0 10px;padding:16px">' +
      esc(q.q) +
      '</div>' +
      src +
      (zx ? acZero : '') +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      q.o
        .map(
          (o, j) =>
            '<button class="pill notr" style="min-height:64px;padding:12px 10px;border-radius:16px;font-size:14.5px;line-height:1.3;white-space:normal;' +
            (q.o.length % 2 && j === q.o.length - 1 ? 'grid-column:1/-1;' : '') +
            (a === j ? 'border-color:var(--gold);background:rgba(241,198,90,.18);' : '') +
            op +
            '" onclick="ctPick(' +
            j +
            ')"' +
            dis +
            '>' +
            esc(o) +
            '</button>',
        )
        .join('') +
      '</div>';
  else if (k === 'jf') {
    const p = Array.isArray(a) ? a : [null, null, null, null],
      done = p.filter(x => x != null).length,
      bd = c =>
        '<b style="display:inline-block;min-width:20px;height:20px;border-radius:10px;background:' +
        CT_PC[c] +
        ';color:#111;font-size:12px;text-align:center;line-height:20px;margin-right:6px">' +
        (c + 1) +
        '</b>';
    body =
      '<div class="dim notr" style="font-size:12.5px;margin-top:8px">' +
      esc(q.ttl || '') +
      '</div><div class="dim" style="font-size:12.5px;margin:6px 0 8px"><span>Avval chapdan, keyin o‘ngdan bosing — juft hosil bo‘ladi.</span> ' +
      done +
      '/' +
      q.L.length +
      '</div>' +
      src +
      (zx ? acZero : '') +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:start"><div>' +
      q.L.map(
        (t, j) =>
          '<button class="pill notr" style="display:block;width:100%;text-align:left;margin:0 0 8px;padding:11px 10px;border-radius:14px;font-size:13.5px;line-height:1.35;white-space:normal;' +
          (CT.sel === j
            ? 'border-color:var(--gold);background:rgba(241,198,90,.22);'
            : p[j] != null
              ? 'border-color:' + CT_PC[j] + ';'
              : '') +
          op +
          '" onclick="ctJL(' +
          j +
          ')"' +
          dis +
          '>' +
          (p[j] != null || CT.sel === j ? bd(j) : '') +
          esc(t) +
          '</button>',
      ).join('') +
      '</div><div>' +
      q.R.map((t, kk) => {
        const j = p.indexOf(kk);
        return (
          '<button class="pill notr" style="display:block;width:100%;text-align:left;margin:0 0 8px;padding:11px 10px;border-radius:14px;font-size:13.5px;line-height:1.35;white-space:normal;' +
          (j >= 0 ? 'border-color:' + CT_PC[j] + ';' : '') +
          op +
          '" onclick="ctJR(' +
          kk +
          ')"' +
          dis +
          '>' +
          (j >= 0 ? bd(j) : '') +
          esc(t) +
          '</button>'
        );
      }).join('') +
      '</div></div>' +
      (done && !zx
        ? '<button class="btn ghost" style="width:100%;margin-top:2px;font-size:13px" onclick="ctJClr()">↺ Tozalash</button>'
        : '');
  } else
    body =
      '<div class="notr" style="font-weight:800;font-size:15.5px;line-height:1.45;margin:10px 0">' +
      esc(q.q) +
      '</div>' +
      src +
      (zx ? acZero : '') +
      q.o
        .map(
          (o, j) =>
            '<button class="pill notr" style="display:block;width:100%;text-align:left;margin:6px 0;padding:12px 14px;' +
            (a === j ? 'border-color:var(--gold);background:rgba(241,198,90,.14);' : '') +
            op +
            '" onclick="ctPick(' +
            j +
            ')"' +
            dis +
            '>' +
            esc(o) +
            '</button>',
        )
        .join('');
  cSheet(
    '<div style="display:flex;justify-content:space-between;font-size:12px" class="dim"><span>🏆 ' +
      (CT.i + 1) +
      '/' +
      N +
      (tag ? ' · ' + tag : '') +
      '</span><b id="ctT" style="color:var(--gold)">' +
      fmtT((CT.end - Date.now()) / 1000) +
      '</b></div>' +
      '<div style="height:4px;border-radius:3px;background:rgba(255,255,255,.08);margin:6px 0 2px;overflow:hidden"><div style="height:100%;width:' +
      Math.round(((CT.i + 1) * 100) / N) +
      '%;background:var(--gold)"></div></div>' +
      body +
      '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn ghost" style="flex:1" onclick="ctGo(-1)">◀</button><button class="btn ghost" style="flex:1" onclick="ctGo(1)">▶</button></div><button class="btn mt" onclick="acConfirm(\'Javoblarni yuborasizmi? Qayta yuborib bo‘lmaydi.\').then(y=>y&&contestSend())">Yuborish</button>',
  );
  clearTimeout(CT.tm);
  const g = ++CTG;
  CT.tm = setTimeout(function t() {
    if (g !== CTG || !CT || CT.done) return;
    const e = $('ctT');
    if (!e) return;
    const s = (CT.end - Date.now()) / 1000;
    e.textContent = fmtT(s);
    if (s <= 0) return contestSend();
    CT.tm = setTimeout(t, 1000);
  }, 1000);
}
function ctSave() {
  try {
    localStorage.setItem(CT.sk, JSON.stringify(CT.ans));
    localStorage.setItem(CT.sk + 'x', JSON.stringify({ x: CT.x || [], n: CT.xn || 0 }));
  } catch (e) {}
} // oyna yopilsa ham javoblar saqlanadi — qayta ochganda davom etadi
async function contestSend() {
  if (!CT || CT.done || CT.busy) return;
  clearTimeout(CT.tm);
  CTG++;
  CT.busy = 1;
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'contest.submit', ans: CT.ans, x: CT.x || [], xn: CT.xn || 0 }, cId()));
  } catch (e) {
    CT.busy = 0;
    return cSheet(
      '<div class="dim">Aloqa yo‘q.</div><button class="btn mt" onclick="contestSend()">Qayta yuborish</button>',
    );
  }
  CT.busy = 0;
  if (r.ok || r.err === 'closed' || r.err === 'none') {
    CT.done = 1;
    try {
      localStorage.removeItem(CT.sk);
      localStorage.removeItem(CT.sk + 'x');
    } catch (e) {}
    if (XC && XC.kind === 'contest') acStop();
  }
  cSheet(
    r.ok
      ? '<h2>🏁 Qabul qilindi</h2><div style="font-size:40px;font-weight:900">' +
          r.score +
          ' / ' +
          (r.n || 20) +
          '</div>' +
          (r.ex ? '<div style="color:var(--bad);font-weight:800">⚠ Testdan chiqishlar: ' + r.ex + '</div>' : '') +
          '<div class="dim">Natijalar 21:00 da e’lon qilinadi.</div>'
      : '<div class="dim">Xatolik: ' + esc(r.err) + '</div>',
  );
}

/* --- jonli duel (Premium chaqiradi) --- */
let DU = null,
  DUG = 0; // DUG — so'rov zanjiri avlodi: bir vaqtda faqat bitta duel.state zanjiri (eskisi javobi kelsa — tashlanadi)
function duelMenu() {
  if (!needId()) return;
  cSheet(
    '<h2 style="margin:0">⚔️ Duel</h2><div class="dim" style="font-size:13.5px;line-height:1.55;margin:8px 0 12px">Do‘stingizni chaqiring: ikkalangiz bir vaqtda 10 ta savol yechasiz, har savolga 12 soniya. Kim ko‘proq va tezroq — g‘olib.</div>' +
      duelFanPick() +
      '<button class="btn" onclick="duelNew()">⚔️ Duelga chaqirish</button>',
  );
}
// v30 (audit poll): «qaysi fandan?» — talabaning fanlari (V3, v30.js); standart — joriy fan
let DUEL_FAN = '';
function duelFanPick() {
  const L = (typeof V3 !== 'undefined' && V3.L && V3.L.my) || [];
  if (L.length < 2) return '';
  const vc = typeof v3Cur === 'function' ? v3Cur() : '';
  if (DUEL_FAN && !L.some(x => x.fan === DUEL_FAN)) DUEL_FAN = '';
  const cur = DUEL_FAN || vc;
  return (
    '<div class="dim" style="font-size:12px;letter-spacing:1.5px;font-weight:800;margin:0 0 8px">QAYSI FANDAN?</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">' +
    L.map(x => {
      const f = v3Def(x.fan);
      return (
        '<button class="pill' +
        (x.fan === cur ? ' on' : '') +
        '" onclick="DUEL_FAN=\'' +
        x.fan +
        '\';duelMenu()">' +
        f.ic +
        ' ' +
        esc(f.sh || f.n) +
        '</button>'
      );
    }).join('') +
    '</div>'
  );
}
async function duelNew() {
  let r;
  try {
    r = await api(Object.assign({ a: 'duel.new', fan: DUEL_FAN || undefined }, cId()), 12000, 0, true);
  } catch (e) {
    return alert('Internet aloqasi yo‘q.');
  }
  if (cErr(r)) return;
  if (r.err === 'fan') {
    DUEL_FAN = '';
    return alert('Bu fanga yozilmagansiz — avval shu fanga o‘ting.');
  }
  if (!r.ok) return alert('Xatolik: ' + r.err);
  duelStop();
  DU = { id: r.id };
  shareLink(r.link, '⚔️ Seni DOYSE duelga chaqiraman! Jinoyat huquqi — 10 savol, 12 soniyadan:');
  duelKick();
}
async function duelJoin(id) {
  if (!needId()) return;
  let r;
  try {
    r = await api(Object.assign({ a: 'duel.join', id }, cId()));
  } catch (e) {
    return;
  }
  if (!r.ok)
    return cSheet(
      '<div class="dim">' +
        (r.err === 'busy'
          ? 'Bu duel band.'
          : r.err === 'old'
            ? 'Duel muddati o‘tgan.'
            : r.err === 'cancel'
              ? 'Duel bekor qilingan.'
              : r.err === 'fan'
                ? 'Bu duel boshqa fandan — avval o‘sha fanga o‘ting (Profil → Fanlar).'
                : 'Duel topilmadi.') +
        '</div>',
    );
  duelStop();
  DU = { id };
  duelKick();
}
// v14: kutilayotgan duel serverda ham bekor qilinadi — havola keyin ishlamaydi
async function duelCancel() {
  const id = DU && DU.id;
  duelStop();
  closeSheet();
  if (id)
    try {
      await api(Object.assign({ a: 'duel.cancel', id }, cId()), 8000, 0, true);
    } catch (e) {}
}
function duelStop() {
  DUG++;
  if (DU) clearTimeout(DU.t);
  DU = null;
  if (XC && XC.kind === 'duel') acStop();
}
function duelKick() {
  if (!DU) return;
  clearTimeout(DU.t);
  duelLoop(++DUG);
}
async function duelLoop(g) {
  if (!DU || g !== DUG) return;
  const nx = ms => {
    if (DU && g === DUG) {
      clearTimeout(DU.t);
      DU.t = setTimeout(() => duelLoop(g), ms);
    }
  };
  let r;
  try {
    r = await api(Object.assign({ a: 'duel.state', id: DU.id }, cId()), 8000, 0, true);
  } catch (e) {
    return nx(1500);
  }
  if (!DU || g !== DUG || !r.ok) return;
  DU.s = r;
  const me = r.me,
    op = me === 'a' ? r.b : r.a,
    mine = me === 'a' ? r.a : r.b;
  const bar =
    '<div style="display:flex;justify-content:space-between;font-weight:800;margin-bottom:8px"><span>Siz: ' +
    (mine ? mine.s : 0) +
    '</span><span>' +
    (op ? esc(op.name) : 'kutilmoqda…') +
    ': ' +
    (op ? op.s : 0) +
    '</span></div>';
  // kutish oynasi bir marta chiziladi — foydalanuvchi boshqa oynani ochsa, har 1,5 s da ustidan yozilmaydi
  if (r.st === 'wait') {
    if (!DU.ws) {
      DU.ws = 1;
      cSheet(
        '<h2 style="margin:0">⚔️ Raqib kutilmoqda…</h2><div class="dim" style="margin:8px 0">Havolani do‘stingizga yuboring. U kirishi bilan duel boshlanadi.</div><button class="btn ghost mt" onclick="duelCancel()">Bekor qilish</button>',
      );
    }
    return nx(1500);
  }
  if (r.st === 'end') {
    if (XC && XC.kind === 'duel') acStop();
    const w = r.res.win,
      won = w === me;
    if (won) confetti(50);
    cSheet(
      '<h2 style="margin:0">' +
        (w ? (won ? '🏆 G‘alaba!' : 'Mag‘lubiyat') : '🤝 Durang') +
        '</h2><div style="font-size:36px;font-weight:900;margin:10px 0">' +
        r.res[me] +
        ' : ' +
        r.res[me === 'a' ? 'b' : 'a'] +
        '</div>' +
        bar +
        '<button class="btn mt" onclick="closeSheet();centerCard(1)">Yopish</button>',
    );
    duelStop();
    return;
  }
  const per = r.per || 12;
  // v15: anti-cheat — 2-chiqish: joriy savol 0 ball (javob -1), 3-chiqish: qolgan savollar javobsiz (server to'ldiradi)
  if (!(XC && XC.kind === 'duel' && XC.id === DU.id))
    acStart(
      'duel',
      DU.id,
      'duT',
      0,
      (n, i) => {
        if (!DU) return;
        if (n === 2 && i >= 0) duelAns(i, -1);
        if (n >= 3) {
          DU.out = 1;
          setTimeout(duelKick, 1500);
        }
      },
      () => (DU && DU.shown != null && DU.sent !== DU.shown ? DU.shown : -1),
    );
  const el = (r.now - r.t0) / 1000;
  if (el < 0) {
    cSheet('<h2 style="text-align:center">' + Math.ceil(-el) + '</h2>' + bar);
    return nx(500);
  }
  const i = mine ? mine.n : 0;
  if (i >= 10 || !r.qs) {
    cSheet(bar + '<div class="dim">Raqib tugatishi kutilmoqda…</div>');
    return nx(1000);
  }
  const q = r.qs[i],
    left = Math.max(0, (i + 1) * per - el);
  if (DU.shown !== i) {
    DU.shown = i;
    cSheet(
      bar +
        '<div class="dim" style="display:flex;justify-content:space-between"><span>' +
        (i + 1) +
        '/10</span><b id="duT" style="color:var(--gold)">' +
        Math.ceil(left) +
        '</b></div><div class="notr" style="font-weight:800;font-size:15.5px;line-height:1.45;margin:10px 0">' +
        esc(q.q) +
        '</div>' +
        (q.s
          ? '<div style="font-size:12.5px;color:var(--gold);opacity:.9;margin:-4px 0 10px">' + esc(q.s) + '</div>'
          : '') +
        q.o
          .map(
            (o, k) =>
              '<button class="pill notr" style="display:block;width:100%;text-align:left;margin:6px 0;padding:12px 14px" onclick="duelAns(' +
              i +
              ',' +
              k +
              ')">' +
              esc(o) +
              '</button>',
          )
          .join(''),
    );
  } else {
    const t = $('duT');
    if (t) t.textContent = Math.ceil(left);
  }
  if (left <= 0 && DU.sent !== i) return duelAns(i, -1);
  nx(1000);
}
async function duelAns(i, v) {
  if (!DU || DU.sent === i) return;
  DU.sent = i;
  const id = DU.id;
  try {
    const r = await api(Object.assign({ a: 'duel.ans', id, i, v }, cId()));
    if (r.right) sOK();
    else if (v >= 0) sBAD();
  } catch (e) {}
  if (DU && DU.id === id) duelKick();
}

/* --- URL parametrlari: ?hub=daily|badges|contest|top, ?duel=ID, ?cert=ID --- */
function centerBoot() {
  const p = new URLSearchParams(location.search),
    h = p.get('hub'),
    d = p.get('duel'),
    c = p.get('cert');
  if (p.get('prem')) return setTimeout(premSheet, 600); // v21: «Uzaytirish» / startapp=pay
  if (h && typeof modeHub === 'function' && modeHub(h)) return; // v21: blitz, diag, smart, var, modes
  if (c) return certOpen(c.replace(/[^A-Za-z0-9]/g, ''));
  if (d) return duelJoin(d.replace(/[^A-Za-z0-9]/g, ''));
  if (h === 'hw') hwOpen();
  else if (h === 'nz') nzOpen();
  else if (h === 'goal') goalOpen();
  else if (h === 'daily') dailyOpen();
  else if (h === 'contest') contestOpen();
  else if (h === 'top') topOpen();
  else if (h === 'badges') setTimeout(badgesOpen, 1500);
}

/* --- v16: o'quv funksiyalari (src/learn.mjs): 📚 uyga vazifa, 📅 nazoratga tayyorlov (sinov imtihoni, zaif mavzular), 🎯 haftalik maqsad --- */
let LRN = null,
  HW = null,
  MK = null,
  WK = null;
const lLang = () => (typeof LANG !== 'undefined' ? LANG : 'uz');
const lDays = ts => Math.max(0, Math.ceil((ts - Date.now()) / 864e5));
const lDate = d => String(d).slice(8, 10) + '.' + String(d).slice(5, 7);
const lBar = (p, c) =>
  '<div style="height:6px;border-radius:6px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:6px"><div style="height:100%;width:' +
  Math.min(100, Math.round(p)) +
  '%;background:' +
  (c || 'linear-gradient(90deg,var(--gold),#f5d98b)') +
  '"></div></div>';
const lSrc = s =>
  s ? '<div style="font-size:12.5px;color:var(--gold);opacity:.9;margin:-4px 0 10px">' + esc(s) + '</div>' : '';
async function lrnLoad() {
  if (!cId()) return;
  try {
    const r = await api(Object.assign({ a: 'learn.home' }, cId()), 12000, 0, true);
    if (r && r.ok) {
      LRN = r;
      centerPaint();
    }
  } catch (e) {}
}
function lrnHtml() {
  const L = LRN;
  if (!L) return '';
  let h = '';
  const card = (fn, body) =>
    '<div class="glass" onclick="' +
    fn +
    '" style="cursor:pointer;margin-top:8px;padding:10px 12px;border-radius:14px;border:1px solid rgba(241,198,90,.25)">' +
    body +
    '</div>';
  const hw = L.hw;
  if (hw && !hw.exp && Date.now() < hw.due) {
    h += card(
      'hwOpen()',
      '<div style="display:flex;justify-content:space-between;font-size:13.5px"><b>📚 Uyga vazifa · ' +
        hw.done +
        '/' +
        hw.n +
        '</b><span class="dim" style="font-size:12px">' +
        (hw.fin ? '✅ +' + hw.pts + ' liga' : lDays(hw.due) + ' kun qoldi') +
        '</span></div><div class="dim" style="font-size:12px;margin-top:2px">' +
        esc(mName(hw.mid)) +
        '</div>' +
        lBar((hw.done * 100) / hw.n, hw.fin ? 'var(--ok)' : ''),
    );
  }
  const nx = L.nz && L.nz.next;
  if (nx)
    h += card(
      'nzOpen()',
      '<div style="display:flex;justify-content:space-between;font-size:13.5px"><b>📅 ' +
        esc(nx.name) +
        '</b><span style="font-weight:900;color:var(--gold)">' +
        (nx.days ? nx.days + ' kun' : 'bugun') +
        '</span></div><div class="dim" style="font-size:12px;margin-top:2px">' +
        lDate(nx.date) +
        (L.nz.win
          ? ' · ' + (L.nz.mock === 2 ? '✅ bugungi sinov imtihoni yechildi' : '🎯 bugungi sinov imtihoni kutmoqda')
          : '') +
        '</div>',
    );
  // v30: haftalik maqsad kartasi olib tashlandi (poll #8)
  return h;
}

/* uyga vazifa: savol → javob → izoh va manba → keyingisi; 10/10 — +5 shaxsiy liga */
async function hwOpen() {
  if (!needId()) return;
  acStop();
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'hw.get', lang: lLang() }, cId()));
  } catch (e) {
    return cSheet('<div class="dim">Internet aloqasi yo‘q.</div>');
  }
  if (!r.ok) return cSheet('<div class="dim">Xatolik.</div>');
  if (!r.hw)
    return cSheet(
      '<h2 style="margin:0">📚 Uyga vazifa</h2><div class="dim" style="margin:10px 0">Hozircha vazifa yo‘q. Har seminardan keyin bu yerda 10 ta savol paydo bo‘ladi: seminardagi xatolaringiz va mavzu bo‘yicha savollar.</div><button class="btn mt" onclick="closeSheet()">Yopish</button>',
    );
  HW = r.hw;
  HW.sel = [];
  HW.i = HW.items.findIndex(x => x && x.a === undefined);
  if (HW.i < 0) HW.i = HW.items.length;
  hwQ();
}
function hwHead() {
  return (
    '<div id="hwQ" class="dim" style="font-size:12px;letter-spacing:1px">📚 UYGA VAZIFA · ' +
    Math.min(HW.i + 1, HW.n) +
    '/' +
    HW.n +
    ' · ' +
    esc(mName(HW.mid)) +
    '</div>' +
    lBar((HW.done * 100) / HW.n)
  );
}
function hwQ() {
  const q = HW.items[HW.i];
  if (!q) return hwEnd();
  if (HW.exp)
    return cSheet(
      hwHead() +
        '<div class="dim" style="margin:12px 0">⏰ Vazifa muddati tugagan. Keyingi seminardan keyin yangi vazifa beriladi.</div><button class="btn mt" onclick="closeSheet()">Yopish</button>',
    );
  let body = '';
  if (q.typ === 'num')
    body =
      '<input id="hwNum" inputmode="decimal" class="notr" style="width:100%;padding:12px;border-radius:12px;font-size:16px" placeholder="Son' +
      (q.u ? ' (' + esc(q.u) + ')' : '') +
      '"><button class="btn mt" onclick="hwSend($(\'hwNum\').value)">Javob berish</button>';
  else if (q.typ === 'multi')
    body =
      q.o
        .map(
          (o, k) =>
            '<button class="pill notr" id="ho' +
            k +
            '" style="display:block;width:100%;text-align:left;margin:6px 0;padding:12px 14px" onclick="hwTog(' +
            k +
            ')">☐ ' +
            esc(o) +
            '</button>',
        )
        .join('') + '<button class="btn mt" onclick="if(HW.sel.length)hwSend(HW.sel.slice())">Javob berish</button>';
  else
    body = q.o
      .map(
        (o, k) =>
          '<button class="pill notr" id="ho' +
          k +
          '" style="display:block;width:100%;text-align:left;margin:6px 0;padding:12px 14px" onclick="hwSend(' +
          k +
          ')">' +
          esc(o) +
          '</button>',
      )
      .join('');
  cSheet(
    hwHead() +
      '<div class="notr" style="font-weight:800;font-size:16px;line-height:1.45;margin:10px 0">' +
      esc(q.q) +
      '</div>' +
      lSrc(q.s) +
      body +
      '<div id="hwExp"></div>',
  );
}
function hwTog(k) {
  const i = HW.sel.indexOf(k);
  if (i < 0) HW.sel.push(k);
  else HW.sel.splice(i, 1);
  const q = HW.items[HW.i];
  q.o.forEach((o, j) => {
    const b = $('ho' + j);
    if (b) b.textContent = (HW.sel.includes(j) ? '☑ ' : '☐ ') + o;
  });
}
async function hwSend(a) {
  const i = HW.i,
    q = HW.items[i];
  if (!q || q.a !== undefined || HW.busy) return;
  if (q.typ === 'num' && !String(a).trim()) return;
  HW.busy = 1;
  let r;
  try {
    r = await api(Object.assign({ a: 'hw.ans', id: HW.id, i, v: a, lang: lLang() }, cId()));
  } catch (e) {
    HW.busy = 0;
    return alert(tt('Internet aloqasi yo‘q — qayta urinib ko‘ring.'));
  }
  HW.busy = 0;
  if (r.err === 'expired') {
    HW.exp = 1;
    return hwQ();
  }
  if (!r.ok) return alert(tt('Xatolik:') + ' ' + (r.err || ''));
  if (r.dup) return hwOpen();
  Object.assign(q, { a, ok: r.right, c: r.c, e: r.e });
  HW.done = r.done;
  HW.sel = [];
  if (r.fin) HW.fin = r.fin;
  if (q.o && q.typ !== 'num') {
    const cs = Array.isArray(r.c) ? r.c : [r.c],
      as = Array.isArray(a) ? a : [a];
    q.o.forEach((_, j) => {
      const b = $('ho' + j);
      if (!b) return;
      b.disabled = true;
      b.style.borderColor = cs.includes(j) ? 'var(--ok)' : as.includes(j) ? 'var(--bad)' : '';
      b.style.opacity = cs.includes(j) || as.includes(j) ? 1 : 0.55;
    });
  }
  $('hwExp').innerHTML =
    '<div class="card glass mt" style="font-size:13px;line-height:1.5"><b>' +
    (r.right ? '✅ To‘g‘ri' : '❌ Noto‘g‘ri') +
    '</b>' +
    (q.typ === 'num' && !r.right ? ' — to‘g‘ri javob: <b>' + esc(r.c) + '</b>' : '') +
    ' — <span class="notr">' +
    esc(r.e || '') +
    '</span>' +
    (r.s ? '<div style="color:var(--gold);margin-top:4px">' + esc(r.s) + '</div>' : '') +
    '</div><button class="btn mt" onclick="HW.i++;hwQ()">' +
    (HW.i + 1 < HW.n ? 'Keyingisi' : 'Yakunlash') +
    '</button>';
  r.right ? sOK() : sBAD();
}
function hwEnd() {
  const ok = HW.items.filter(x => x && x.ok).length,
    fin = HW.fin || HW.done >= HW.n;
  if (fin && ok === HW.n) confetti(40);
  else if (fin) confetti(20);
  cSheet(
    '<h2 style="margin:0">📚 Uyga vazifa' +
      (fin ? ' bajarildi' : '') +
      '</h2><div style="font-size:42px;font-weight:900;margin:10px 0">' +
      ok +
      ' / ' +
      HW.n +
      '</div>' +
      (fin ? '<div style="font-weight:800;color:var(--ok)">🏅 Shaxsiy ligaga +' + (HW.pts || 5) + ' ball</div>' : '') +
      '<div class="dim" style="font-size:12.5px;margin-top:6px">Xato qilgan savollaringizni «Xatolar jildi» va kunlik ishda takrorlang.</div><button class="btn mt" onclick="closeSheet();centerCard(1)">Yopish</button>',
  );
}

/* nazorat: ortga sanoq, kunlik sinov imtihoni (oxirgi 7 kun), zaif mavzular rejasi */
async function nzOpen() {
  if (!needId()) return;
  acStop();
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'nz.my' }, cId()));
  } catch (e) {
    return cSheet('<div class="dim">Internet aloqasi yo‘q.</div>');
  }
  if (!r.ok) return cSheet('<div class="dim">Xatolik.</div>');
  let h = '<h2 style="margin:0">📅 Nazoratga tayyorlov</h2>';
  if (!r.items.length)
    h += '<div class="dim" style="margin:10px 0">O‘qituvchi hali nazorat sanasini belgilamagan.</div>';
  else
    h += r.items
      .map(
        x =>
          '<div class="card glass" style="margin:8px 0;display:flex;justify-content:space-between;align-items:center"><div><b>' +
          esc(x.name) +
          '</b><div class="dim" style="font-size:12px">' +
          lDate(x.date) +
          '</div></div><div style="font-size:26px;font-weight:900;color:var(--gold)">' +
          (x.days ? x.days + ' <span style="font-size:13px">kun</span>' : 'bugun') +
          '</div></div>',
      )
      .join('');
  if (r.win)
    h +=
      '<div class="card glass" style="margin:8px 0"><b>🎯 Kunlik sinov imtihoni</b><div class="dim" style="font-size:12.5px;margin:4px 0 8px">' +
      r.n +
      ' savol · ' +
      r.min +
      ' daqiqa · ochilgan mavzulardan, zaif mavzularga urg‘u bilan. Kuniga bitta.' +
      (r.last ? ' Oxirgi natija: <b>' + r.last.pct + '%</b> (baho ' + r.last.grade + ').' : '') +
      '</div><button class="btn" onclick="mockStart()">' +
      (r.mock === 2 ? 'Bugungi natijani ko‘rish' : r.mock === 1 ? 'Davom etish' : 'Boshlash') +
      '</button></div>';
  else if (r.items.length)
    h += '<div class="dim" style="font-size:12.5px;margin:6px 0">Sinov imtihoni nazoratdan 7 kun oldin ochiladi.</div>';
  h +=
    '<h3 style="margin:14px 0 6px">📉 Zaif mavzular rejasi</h3>' +
    (r.plan.length
      ? r.plan
          .map(
            x =>
              '<div style="font-size:13px;margin:6px 0"><b>' +
              esc(mName(x.t)) +
              '</b><div class="dim" style="font-size:12px">' +
              (x.n < 5 ? 'kam mashq qilingan' : 'aniqlik ' + x.acc + '%') +
              ' · bugun ' +
              x.todo +
              ' ta savol</div>' +
              (x.acc != null && x.n >= 5 ? lBar(x.acc, x.acc < 50 ? 'var(--bad)' : '') : '') +
              '</div>',
          )
          .join('') + '<button class="btn ghost mt" onclick="weakOpen()">🎯 Zaif mavzular bo‘yicha 10 savol</button>'
      : '<div class="dim" style="font-size:13px">Zaif mavzu topilmadi — barakalla! Kunlik ishni davom ettiring.</div>');
  cSheet(h + '<button class="btn ghost mt" onclick="closeSheet()">Yopish</button>');
}
async function weakOpen() {
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'weak.get' }, cId()));
  } catch (e) {
    return cSheet('<div class="dim">Internet aloqasi yo‘q.</div>');
  }
  if (!r.ok || !r.qs.length)
    return cSheet(
      '<div class="dim">Savollar topilmadi.</div><button class="btn mt" onclick="nzOpen()">Orqaga</button>',
    );
  WK = { qs: r.qs, i: 0, ok: 0 };
  weakQ();
}
function weakQ() {
  const q = WK.qs[WK.i];
  if (!q) {
    if (WK.ok === WK.qs.length) confetti(30);
    return cSheet(
      '<h2 style="margin:0">🎯 Mashq yakunlandi</h2><div style="font-size:42px;font-weight:900;margin:10px 0">' +
        WK.ok +
        ' / ' +
        WK.qs.length +
        '</div><button class="btn mt" onclick="nzOpen()">Rejaga qaytish</button>',
    );
  }
  cSheet(
    '<div class="dim" style="font-size:12px;letter-spacing:1px">🎯 ZAIF MAVZULAR · ' +
      (WK.i + 1) +
      '/' +
      WK.qs.length +
      ' · ' +
      esc(mName(q.t)) +
      '</div><div class="notr" style="font-weight:800;font-size:16px;line-height:1.45;margin:10px 0">' +
      esc(q.q) +
      '</div>' +
      lSrc(q.s) +
      q.o
        .map(
          (o, k) =>
            '<button class="pill notr" id="wo' +
            k +
            '" style="display:block;width:100%;text-align:left;margin:6px 0;padding:12px 14px" onclick="weakAns(' +
            k +
            ')">' +
            esc(o) +
            '</button>',
        )
        .join('') +
      '<div id="wExp"></div>',
  );
}
function weakAns(k) {
  const q = WK.qs[WK.i];
  if (q._a !== undefined) return;
  q._a = k;
  const ok = k === q.c;
  if (ok) WK.ok++;
  actTrack(ok);
  try {
    api(Object.assign({ a: 'weak.ans', id: q.id, ok: ok ? 1 : 0 }, cId()), 8000, 0, true);
  } catch (e) {}
  q.o.forEach((_, j) => {
    const b = $('wo' + j);
    b.style.borderColor = j === q.c ? 'var(--ok)' : j === k ? 'var(--bad)' : '';
    b.style.opacity = j === q.c || j === k ? 1 : 0.55;
  });
  $('wExp').innerHTML =
    '<div class="card glass mt" style="font-size:13px;line-height:1.5"><b>' +
    (ok ? '✅ To‘g‘ri' : '❌ Noto‘g‘ri') +
    '</b> — <span class="notr">' +
    esc(q.e || '') +
    '</span><div style="text-align:right;margin-top:6px"><a href="#" class="dim" style="font-size:12px" onclick="event.preventDefault();qReport(WK.qs[WK.i],\'zaif\')">⚠️ Savolda xato bormi?</a></div></div><button class="btn mt" onclick="WK.i++;weakQ()">' +
    (WK.i + 1 < WK.qs.length ? 'Keyingisi' : 'Yakunlash') +
    '</button>';
  ok ? sOK() : sBAD();
}

async function mockStart() {
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'mock.start' }, cId()));
  } catch (e) {
    return cSheet('<div class="dim">Internet aloqasi yo‘q.</div>');
  }
  if (r.err === 'window')
    return cSheet(
      '<div class="dim">Sinov imtihoni nazoratdan 7 kun oldin ochiladi.</div><button class="btn mt" onclick="nzOpen()">Orqaga</button>',
    );
  if (!r.ok) return cSheet('<div class="dim">Xatolik.</div>');
  if (r.done) return mockRes(r.res);
  const skew = Date.now() - (r.now || Date.now());
  MK = {
    id: r.id,
    qs: r.qs,
    ans: MK && MK.id === r.id ? MK.ans : r.qs.map(() => null),
    i: 0,
    end: r.t0 + skew + r.min * 60e3,
    x: MK && MK.id === r.id ? MK.x : [],
    fin: 0,
  };
  acStart(
    'mock',
    MK.id,
    'mkT',
    0,
    (n, i) => {
      if (!MK || MK.fin) return;
      MK.xn = n;
      if (n === 2 && i >= 0 && !acX(MK.x, i)) {
        MK.x.push(i);
        if ($('mkT')) mockQ();
      }
      if (n >= 3) mockFinish();
    },
    () => (MK && !MK.fin ? MK.i : -1),
  );
  mockQ();
  clearInterval(mockStart.t);
  mockStart.t = setInterval(() => {
    if (!MK || MK.fin) return clearInterval(mockStart.t);
    const t = $('mkT'),
      left = (MK.end - Date.now()) / 1000;
    if (t) t.textContent = fmtT(left);
    if (left <= 0) {
      clearInterval(mockStart.t);
      mockFinish();
    }
  }, 1000);
}
function mockQ() {
  const q = MK.qs[MK.i],
    a = MK.ans[MK.i],
    zx = acX(MK.x, MK.i),
    nd = MK.ans.filter(x => x !== null).length;
  cSheet(
    '<div style="display:flex;justify-content:space-between;align-items:center"><span class="dim" style="font-size:12px">🎯 SINOV · ' +
      (MK.i + 1) +
      '/' +
      MK.qs.length +
      ' · javob: ' +
      nd +
      '</span><b id="mkT" style="color:var(--gold)">' +
      fmtT((MK.end - Date.now()) / 1000) +
      '</b></div><div class="notr" style="font-weight:800;font-size:15.5px;line-height:1.45;margin:10px 0">' +
      esc(q.q) +
      '</div>' +
      lSrc(q.s) +
      (zx ? acZero : '') +
      q.o
        .map(
          (o, k) =>
            '<button class="pill notr" style="display:block;width:100%;text-align:left;margin:6px 0;padding:12px 14px;' +
            (a === k ? 'border-color:var(--gold);background:rgba(241,198,90,.12)' : '') +
            '" onclick="mockPick(' +
            k +
            ')"' +
            (zx ? ' disabled' : '') +
            '>' +
            esc(o) +
            '</button>',
        )
        .join('') +
      '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn ghost" style="flex:1" onclick="mockGo(-1)"' +
      (MK.i ? '' : ' disabled') +
      '>←</button><button class="btn ghost" style="flex:1" onclick="mockGo(1)"' +
      (MK.i < MK.qs.length - 1 ? '' : ' disabled') +
      '>→</button></div><button class="btn mt" onclick="acConfirm(tt(\'Sinov imtihonini yakunlaysizmi?\')).then(y=>{if(y)mockFinish()})">Yakunlash</button>',
  );
}
function mockPick(k) {
  if (!MK || MK.fin || acX(MK.x, MK.i)) return;
  MK.ans[MK.i] = k;
  if (MK.i < MK.qs.length - 1) MK.i++;
  mockQ();
}
function mockGo(d) {
  MK.i = Math.max(0, Math.min(MK.qs.length - 1, MK.i + d));
  mockQ();
}
async function mockFinish() {
  if (!MK || MK.fin || MK.busy) return;
  MK.busy = 1;
  clearInterval(mockStart.t);
  cLoad();
  let r;
  const xn = Math.max(MK.xn || 0, XC && XC.id === MK.id ? XC.n : 0);
  try {
    r = await api(Object.assign({ a: 'mock.finish', id: MK.id, ans: MK.ans, x: MK.x || [], xn }, cId()));
  } catch (e) {
    MK.busy = 0;
    return cSheet(
      '<div class="dim">Internet aloqasi yo‘q — natija yuborilmadi.</div><button class="btn mt" onclick="mockFinish()">Qayta yuborish</button>',
    );
  }
  MK.busy = 0;
  if (!r.ok) return cSheet('<div class="dim">Xatolik.</div>');
  MK.fin = 1;
  acStop();
  mockRes(r);
}
function mockRes(r) {
  if (r.grade === 5) confetti(40);
  cSheet(
    '<h2 style="margin:0">🎯 Sinov imtihoni natijasi</h2><div style="font-size:42px;font-weight:900;margin:8px 0">' +
      r.score +
      ' / ' +
      r.n +
      ' <span style="font-size:18px">(' +
      r.pct +
      '%)</span></div><div style="font-weight:800">Baho: ' +
      r.grade +
      (r.late ? ' · ⏰ vaqt tugagan' : '') +
      (r.ex ? ' · ⚠ chiqish: ' + r.ex : '') +
      '</div>' +
      (r.weak && r.weak.length
        ? '<h3 style="margin:12px 0 6px">📉 Zaif mavzular</h3>' +
          r.weak
            .map(
              x => '<div style="font-size:13px;margin:4px 0">' + esc(mName(x.t)) + ' — ' + x.ok + '/' + x.n + '</div>',
            )
            .join('')
        : '<div class="dim" style="margin:8px 0">Zaif mavzu yo‘q — a’lo!</div>') +
      '<h3 style="margin:12px 0 6px">Xatolar tahlili</h3>' +
      (r.rev || [])
        .filter(x => x.a !== x.c || x.x)
        .map(
          x =>
            '<div class="card glass" style="margin:6px 0;font-size:13px;line-height:1.45"><div class="notr" style="font-weight:700">' +
            esc(x.q) +
            '</div><div style="color:var(--ok);margin-top:4px">✓ ' +
            esc(x.o[x.c] || '') +
            '</div>' +
            (x.a != null && x.o[x.a] ? '<div style="color:var(--bad)">✗ ' + esc(x.o[x.a]) + '</div>' : '') +
            '<div class="dim notr" style="margin-top:4px">' +
            esc(x.e) +
            '</div>' +
            (x.s ? '<div style="color:var(--gold)">' + esc(x.s) + '</div>' : '') +
            '</div>',
        )
        .join('') +
      '<button class="btn mt" onclick="nzOpen()">Rejaga qaytish</button><button class="btn ghost mt" onclick="closeSheet();centerCard(1)">Yopish</button>',
  );
}

/* haftalik maqsad */
async function goalOpen() {
  if (!needId()) return;
  cLoad();
  let r;
  try {
    r = await api(Object.assign({ a: 'goal.get' }, cId()));
  } catch (e) {
    return cSheet('<div class="dim">Internet aloqasi yo‘q.</div>');
  }
  if (!r.ok) return cSheet('<div class="dim">Xatolik.</div>');
  const g = r.goal,
    cur = g ? g.n : 50;
  cSheet(
    '<h2 style="margin:0">🎯 Haftalik maqsad</h2><div class="dim" style="font-size:13px;line-height:1.5;margin:6px 0 10px">Haftasiga nechta savol yechasiz? Hamma mashqlar hisoblanadi: kunlik ish, quiz, vazifa, imtihon. Payshanba kuni maqsadning yarmiga yetmagan bo‘lsangiz — bot eslatadi, bajarsangiz — tabriklaydi.</div>' +
      (g
        ? '<div class="card glass" style="margin-bottom:10px"><b>Bu hafta: ' +
          g.done +
          ' / ' +
          g.n +
          '</b>' +
          lBar((g.done * 100) / g.n, g.done >= g.n ? 'var(--ok)' : '') +
          '</div>'
        : '') +
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">' +
      [30, 50, 100, 150]
        .map(
          n =>
            '<button class="pill' +
            (n === cur ? ' on' : '') +
            '" onclick="$(\'glN\').value=' +
            n +
            '">' +
            n +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<input id="glN" inputmode="numeric" value="' +
      cur +
      '" style="width:100%;padding:12px;border-radius:12px;font-size:16px;margin-top:10px"><div id="glErr" style="color:var(--bad);font-size:12.5px"></div>' +
      '<button class="btn mt" onclick="goalSet(+$(\'glN\').value)">Saqlash</button>' +
      (g ? '<button class="btn ghost mt" onclick="goalSet(0)">Maqsadni o‘chirish</button>' : ''),
  );
}
async function goalSet(n) {
  let r;
  try {
    r = await api(Object.assign({ a: 'goal.set', n }, cId()));
  } catch (e) {
    return;
  }
  if (r.err === 'range') {
    $('glErr').textContent = tt('10 dan 1000 gacha son kiriting.');
    return;
  }
  if (!r.ok) return;
  sOK();
  closeSheet();
  centerCard(1);
}
