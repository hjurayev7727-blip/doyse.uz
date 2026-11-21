/* DOYSE v6 «X — Seminar markazi» — talaba ekranlari (dizayn/v6f/toplam.html, X-toplam.png). Oxirgi skript: mavjud funksiyalar ustiga yoziladi,
   API chaqiruvlari va ma'lumot oqimi o'zgarmaydi. Bosh: jonli seminar + haftalik musobaqa, fanlar dastasi, guvohnoma. Tayyorlov: dasta → missiyalar (5 bosqich belgisi).
   Profil: guvohnoma, 9 unvon, 11 nishon. Mashq javobi — Doysecha bilan pastki varaq. Kerakli yadro: x.js (IC, XL, XD, xToast, xSheet, xConfirm). */
(function () {
  const $ = id => document.getElementById(id),
    E = s =>
      String(s == null ? '' : s).replace(
        /[&<>"']/g,
        c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
      );
  const DAY = 864e5,
    HR = 36e5;
  // fanlar: ikonka va dasta rangi (src/fan.mjs FAN_DEF tartibi)
  const XF = [
    ['jh', 'Jinoyat', 'scale', '#E9A20F'],
    ['dhn', 'DHN', 'landmark', '#12A27A'],
    ['xoh', 'XOH', 'globe', '#8B8579'],
    ['kh', 'Konstitutsiya', 'constitution', '#6F6A60'],
    ['fh', 'Fuqarolik', 'scroll', '#726D63'],
    ['mol', 'Moliya', 'coins', '#059669'],
    ['mul', 'Mulk', 'building', '#65A30D'],
    ['mh', 'Mehnat', 'briefcase', '#EA580C'],
  ];
  const XFI = Object.fromEntries(XF.map(f => [f[0], f]));
  window.XFI = XFI;
  // v30 fan reestri — emoji o'rniga SVG ikonka
  try {
    Object.keys(V3D).forEach(k => {
      if (XFI[k]) V3D[k].ic = IC(XFI[k][2]);
    });
  } catch (e) {}
  // jamoa ranglari (src/game.mjs DEFAULT_TEAMS) — boshqa nomlar uchun barqaror rang
  const TCOL = { BAYT: '#DC4E5C', LOGOS: '#9A948A', SIGMA: '#6B665D', QALQON: '#0E9F6E', AMID: '#F97316' },
    TPAL = ['#DC4E5C', '#9A948A', '#6B665D', '#0E9F6E', '#F97316', '#DB2777', '#8B8579', '#65A30D'];
  const tcol = n => {
    n = String(n || '');
    if (TCOL[n.toUpperCase()]) return TCOL[n.toUpperCase()];
    let h = 0;
    for (const c of n) h = (h * 31 + c.charCodeAt(0)) | 0;
    return TPAL[Math.abs(h) % TPAL.length];
  };
  const shd = (n, w) =>
    '<span class="xshd" style="width:' +
    (w || 34) +
    'px;height:' +
    Math.round((w || 34) * 1.12) +
    'px;background:' +
    tcol(n) +
    ';font-size:' +
    Math.round((w || 34) * 0.42) +
    'px">' +
    E(
      String(n || '?')
        .charAt(0)
        .toUpperCase(),
    ) +
    '</span>';
  window.xTeamCol = tcol;
  window.xShield = shd;
  const fanId = () => {
    try {
      return v3Cur();
    } catch (e) {
      return 'jh';
    }
  };
  const fanName = () => {
    try {
      const d = v3Def(fanId());
      return d.n;
    } catch (e) {
      return 'Jinoyat huquqi';
    }
  };
  const grL = () => {
    const g = (ME && ME.sgr) || '';
    return g ? g + '-guruh' : '';
  }; // v31: faqat seminar guruhi
  const nf = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  /* ---------- pastki menyu: SVG ikonkalar, markazda logo ---------- */
  function navPaint() {
    const nav = $('navIn');
    if (!nav) return;
    const M = {
      home: ['home', 'Bosh'],
      mashq: ['book', 'Tayyorlov'],
      cls: ['scale', 'Dars'],
      stat: ['user', 'Profil'],
    };
    nav.querySelectorAll('.nbt').forEach(b => {
      const v = b.dataset.v;
      if (M[v]) {
        const i = b.querySelector('.i');
        if (i) i.innerHTML = '<span>' + IC(M[v][0]) + '</span>';
        b.childNodes.forEach(n => {
          if (n.nodeType === 3 && n.textContent.trim()) n.textContent = M[v][1];
        });
      }
    });
    const em = nav.querySelector('.v3Em>span');
    if (em) em.innerHTML = '<img src="favicon.svg?v=1" width="34" height="34" alt="" style="display:block">';
  } // img: v30 ning «#navIn .v3Em svg path» rang qoidalari tegmaydi

  /* ---------- Telegram paneli X fonida ---------- */
  window.v3Theme = function () {
    try {
      if (TGW && TGW.initData) {
        document.documentElement.classList.toggle('dk', TGW.colorScheme === 'dark');
        if (!v3Theme.on && TGW.onEvent) {
          v3Theme.on = 1;
          TGW.onEvent('themeChanged', () => v3Theme());
        }
      }
    } catch (e) {}
    try {
      const id = fanId(),
        f = v3Def(id),
        r = document.documentElement.style;
      r.setProperty('--xfan', (XFI[id] || XF[0])[3]);
      if (TGW && TGW.setHeaderColor) {
        const dk = document.documentElement.classList.contains('dk');
        TGW.setHeaderColor(dk ? '#172220' : '#F1F4F2');
        TGW.setBackgroundColor && TGW.setBackgroundColor(dk ? '#172220' : '#F1F4F2');
        TGW.setBottomBarColor && TGW.setBottomBarColor(dk ? '#1E2C2A' : '#FFFFFF');
      }
    } catch (e) {}
  };

  /* ---------- Bosh: sarlavha (logo + seriya; fan nomi → v3Fans fan almashtirish, audit B4), yagona Premium kartasi v30 dan ---------- */
  const hdrHtml = () => {
    const s = (typeof CST !== 'undefined' && CST) || {};
    return (
      '<span style="display:flex;flex-direction:column;gap:3px;min-width:0"><span class="lg" onclick="go(\'doy\')">' +
      XL.full(42) +
      XL.wm() +
      '</span><small class="xfl" role="button" onclick="v3Fans()" style="cursor:pointer">' +
      E(fanName()) +
      ' ' +
      IC('chev-d', 'sm') +
      (grL() ? ' · ' + E(grL()) : '') +
      '</small></span><button class="xpill" onclick="go(\'stat\')" aria-label="Seriya">' +
      IC('flame', 'sm') +
      (s.streak || 0) +
      ' kun</button>'
    );
  };
  window.v3TopPaint = function () {
    const h = $('homeA');
    if (!h || !ME) return;
    let t = $('v3Top');
    if (!t) {
      t = document.createElement('div');
      t.id = 'v3Top';
      h.prepend(t);
    }
    t.className = 'xhdr';
    t.innerHTML = hdrHtml();
    try {
      v3OfferPaint(t);
    } catch (e) {}
    v3Theme();
  };

  /* haftalik musobaqa: yakshanba 20:00–20:20 (Toshkent, src/center.mjs contestWin) — mijoz soatidan, faqat raqam yangilanadi */
  function ctWin(t) {
    t = t || Date.now();
    const d = new Date(t + 5 * HR),
      back = d.getUTCDay(),
      sun = new Date(t + 5 * HR - back * DAY);
    let open = Date.UTC(sun.getUTCFullYear(), sun.getUTCMonth(), sun.getUTCDate(), 20) - 5 * HR;
    if (t > open + 20 * 6e4) open += 7 * DAY;
    return { open, close: open + 20 * 6e4 };
  }
  function ctHtml() {
    const w = ctWin(),
      now = Date.now(),
      live = now >= w.open;
    return (
      '<div class="xct solo" onclick="contestOpen()"><svg class="ic" aria-hidden="true"><use href="#i-trophy"/></svg><div style="min-width:0"><b>Haftalik musobaqa</b><small>' +
      (live ? 'Hozir · 16 daqiqa' : 'Yakshanba 20:00 · 16 daqiqa') +
      '</small><div class="xprz"><i style="background:#FFD66B;color:#4A2C00">🪙 TOP-10 ga coin</i></div></div>' +
      '<div class="xtm" id="xCt">' +
      ctCells() +
      '</div></div>'
    );
  }
  function ctCells() {
    const w = ctWin(),
      l = Math.max(0, (Date.now() >= w.open ? w.close : w.open) - Date.now()),
      z = x => String(x).padStart(2, '0');
    if (Date.now() >= w.open)
      return (
        '<span>' +
        z(Math.floor(l / 6e4)) +
        '<small>daq</small></span><span>' +
        z(Math.floor((l % 6e4) / 1e3)) +
        '<small>son</small></span>'
      );
    return (
      '<span>' +
      Math.floor(l / DAY) +
      '<small>kun</small></span><span>' +
      z(Math.floor((l % DAY) / HR)) +
      '<small>soat</small></span><span>' +
      z(Math.floor((l % HR) / 6e4)) +
      '<small>daq</small></span>'
    );
  }
  let CT_T = 0;
  function ctTick() {
    const e = $('xCt');
    if (!e) {
      clearInterval(CT_T);
      CT_T = 0;
      return;
    }
    const h = ctCells();
    if (e._h !== h) {
      e._h = h;
      e.innerHTML = h;
    }
  }

  /* Dars tabi: yagona seminar kartasi (jonli bo'lsa «Kirish», bo'lmasa keyingi mavzu) — xona kodi maydoni talaba.html renderCls da shu kartaning ichida */
  window.xClsHero = function () {
    const live = window.XLIVE || '',
      M = typeof MISSIONS !== 'undefined' ? MISSIONS : [],
      O = typeof OPEN !== 'undefined' ? OPEN : [];
    const opened = M.filter(m => O.includes(m.id)),
      last = opened[opened.length - 1],
      next = M.find(m => !O.includes(m.id));
    const team = ME && ME.team ? ' · jamoangiz <b>' + E(ME.team) + '</b>' : '';
    if (live) {
      const m = last || M[0] || { nom: 'Seminar' };
      return (
        '<span class="xlv xlive"><i></i>Jonli seminar · ' +
        E(grL()) +
        '</span><h2>' +
        E(m.nom) +
        '</h2><p>' +
        E(fanName()) +
        team +
        '</p><div class="row"><span style="font:600 13px var(--fb);color:#DDFBF3">Xona kodi <span class="code">' +
        E(live) +
        '</span></span><button class="xgo" onclick="xLiveGo()">' +
        IC('play', 'sm') +
        'Kirish</button></div>'
      );
    }
    const m = next || last;
    return (
      '<div style="display:flex;gap:12px;align-items:center"><div style="flex:1;min-width:0"><span class="xlv idle"><i></i>Seminar · ' +
      E(grL()) +
      '</span><h2>' +
      (m ? (next ? Number(m.n) + '-missiya: ' : '') + E(m.nom) : 'Seminarga kirish') +
      '</h2><p>' +
      (next ? 'Keyingi seminar mavzusi · ' : '') +
      E(fanName()) +
      team +
      '</p></div>' +
      XD('oylayapti', 84, '#E9A20F', 1) +
      '</div>'
    );
  };
  window.xLiveGo = () => {
    xHap('medium');
    if (window.XLIVE && !(typeof CR !== 'undefined' && CR)) CR = window.XLIVE;
    go('cls');
  };

  /* guvohnoma raqami va unvon (Profil) */
  const gvNo = () => {
    let h = 7;
    for (const c of String((ME && ME.name) || '')) h = (h * 31 + c.charCodeAt(0)) | 0;
    return String(Math.abs(h) % 10000).padStart(4, '0');
  };
  function rankInfo() {
    const PX = typeof PXV === 'function' ? PXV() : 0,
      { r, next } = rankOf(PX);
    return { PX, name: r[1], idx: RANKS.indexOf(r), next };
  }
  /* Bosh sahifa */
  window.centerPaint = function () {
    const c = $('center');
    if (!c) return;
    const s = (typeof CST !== 'undefined' && CST) || {};
    const nx =
        typeof nextStep === 'function'
          ? nextStep()
          : ['🎯', 'Aqlli mashq', 'Zaif mavzularingizdan 10 savol.', "modeStart('s')"],
      td = Math.min(10, s.today || 0);
    c.innerHTML =
      ctHtml() +
      '<div class="xsec"><b>Bugun</b><span>' +
      td +
      '/10 savol</span></div>' +
      '<div class="xrow" onclick="' +
      E(nx[3]) +
      '"><span class="rg" style="background:conic-gradient(var(--x-em) 0 ' +
      td * 10 +
      '%,var(--x-sf) 0)"><i>' +
      td +
      '/10</i></span><span style="flex:1;min-width:0"><b>' +
      E(String(nx[1])) +
      '</b><small>' +
      E(String(nx[2])) +
      '</small></span><span class="gx">' +
      IC('chev-r') +
      '</span></div>' +
      // v32 (B1): «Kunning ishi» alohida qatori olib tashlandi — «Bugungi qadam» (nextStep) va Tayyorlovda; (B6) Duel faqat shu yerda, qulf bir xil
      '<div class="xrow" onclick="g31Open()"><span class="ti" style="background:linear-gradient(135deg,#646057,#A09B91)">' +
      IC('dice') +
      '</span><span style="flex:1;min-width:0"><b>O‘yinlar</b><small>Atamalar yomg‘iri · Malakalash zanjiri' +
      (s.prem ? '' : ' · 🔒 Premium') +
      '</small></span><span class="gx">' +
      IC('chev-r') +
      '</span></div>' +
      '<div class="xrow" onclick="duelMenu()"><span class="ti" style="background:#6B665D">' +
      IC('swords') +
      '</span><span style="flex:1;min-width:0"><b>Duel' +
      (s.prem ? '' : ' ' + IC('lock', 'sm')) +
      '</b><small>Do‘stingizni 10 savolga chaqiring</small></span><span class="gx">' +
      IC('chev-r') +
      '</span></div>' +
      (typeof lrnHtml === 'function' ? lrnHtml() : '');
    if (!CT_T) CT_T = setInterval(ctTick, 1000);
    try {
      homeExtras();
    } catch (e) {}
    if (!NEWS_T && !ld('news21', 0)) {
      NEWS_T = 1;
      setTimeout(newsV21, 1500);
    }
    mqPaint(s);
    try {
      v3TopPaint();
    } catch (e) {}
    try {
      if (typeof fanApply === 'function') fanApply();
    } catch (e) {}
    rankChk();
  };
  // v32 (#7): unvon oshganda — daraja sahnasi (oddiy rejimda faqat xabar)
  function rankChk() {
    if (typeof CST === 'undefined' || !CST) return;
    const k = rankInfo(),
      p = ld('rkIdx', -1);
    if (p >= 0 && k.idx > p) xScene('medal', 'Yangi unvon!', k.name);
    if (k.idx !== p) sv('rkIdx', k.idx);
  }

  /* ---------- Tayyorlov: sarlavha + dasta (mqTools) va missiyalar (#path) ---------- */
  function mqPaint(s) {
    const mq = $('mqTools');
    if (!mq) return;
    s = s || {};
    mq.innerHTML =
      '<h2 class="xvh" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Tayyorlov</h2><div class="xhdr" style="padding-top:8px"><span class="lg">' +
      XL.full(36) +
      XL.wm() +
      '</span></div>' +
      '';
    try {
      if (typeof fgPaintMashq === 'function') fgPaintMashq();
    } catch (e) {}
  }
  function storyHtml() {
    const story = String((typeof CASE !== 'undefined' && CASE.qisqa) || '');
    return story
      ? '<details class="card glass storyA" style="margin-top:10px"><summary><span class="tagA">' +
          E((CASE && CASE.nom) || '') +
          '</span><div class="clampA">' +
          E(story) +
          '</div><div class="moreA">Batafsil ›</div></summary><div class="dim" style="font-size:12.5px;margin-top:8px">Seminarda o‘qituvchi har bosqichdan keyin yangi dalil ochadi.</div></details>'
      : '';
  }
  function toolsHtml() {
    const s = (typeof CST !== 'undefined' && CST) || {},
      due = typeof dueMist === 'function' ? dueMist().length : 0;
    const b = (ic, t, fn, p) =>
      '<button class="mqB" onclick="' +
      fn +
      '"><span>' +
      IC(ic) +
      '</span>' +
      t +
      (p && !s.prem ? ' ' + IC('lock', 'sm') : '') +
      '</button>';
    return (
      '<div class="xsec"><b>Mashq turlari</b><span>10 ta</span></div><div class="mqG">' +
      b('compass', 'Diagnostika', "modeStart('d')") +
      b('target', 'Aqlli mashq', "modeStart('s')") +
      b('zap', 'Blits', "modeStart('b')") +
      b('clipboard', 'Variantlar', "modeStart('v')") +
      b('edit', 'Kun testi', 'dailyOpen()') +
      b('cap', 'Imtihon', 'examIntro()', 1) +
      b('fingerprint', 'Kunning ishi', 'kiOpen()') +
      b('cards', 'Kartochka', 'cardsOpen()', 1) +
      b('dice', 'O‘yinlar', 'g31Open()', 1) +
      b('chart', 'Reyting', 'topOpen()') +
      '</div>' + // v32: Duel/Musobaqa — Boshda, Nishonlar — Profilda (B5, B6)
      '<div class="xrow" onclick="go(\'mist\')"><span class="ti" style="background:var(--x-co);color:var(--x-coi)">' +
      IC('archive') +
      '</span><span style="flex:1"><b>Xatolar jildi</b><small>' +
      (due ? due + ' ta takror kutmoqda' : 'Takror kutayotgan xato yo‘q') +
      '</small></span><span class="gx">' +
      IC('chev-r') +
      '</span></div>'
    );
  }
  window.renderPath = function () {
    const el = $('path');
    if (!el) return;
    const nOpen = MISSIONS.filter(m => OPEN.includes(m.id)).length;
    let curSet = false;
    let h =
      toolsHtml() +
      storyHtml() +
      '<div class="xsec"><b>' +
      E(fanName()) +
      ' · missiyalar</b><span>' +
      nOpen +
      ' / ' +
      MISSIONS.length +
      '</span></div><div class="xml">';
    MISSIONS.forEach(m => {
      const open = OPEN.includes(m.id),
        st = open ? mStars(m.id) : null;
      let cls = '',
        tail;
      if (!open) {
        cls = ' l';
        tail = IC('lock', 'sm');
      } else if (st.doneAll) {
        cls = ' d';
        tail = IC('check', 'sm');
      } else if (!curSet) {
        cls = ' c';
        curSet = true;
        tail = '<span class="go">' + IC('play', 'sm') + '</span>';
      } else tail = IC('chev-r', 'sm');
      let dots = '';
      if (open) {
        const ss = missionStages(m.id);
        let nx = false;
        dots =
          '<span class="xd5">' +
          ss
            .map(x => {
              const p = PROG[stKey(m.id, x.s)];
              if (p && p.done) return '<i class="f"></i>';
              if (!nx) {
                nx = true;
                return '<i class="n"></i>';
              }
              return '<i></i>';
            })
            .join('') +
          '</span>';
      }
      h +=
        '<button class="xms' +
        cls +
        '" data-m="' +
        m.id +
        '"><span class="mn">' +
        E(m.n) +
        '</span><span class="tx"><b>' +
        E(m.nom) +
        '</b>' +
        dots +
        '</span>' +
        tail +
        '</button>';
    });
    el.innerHTML = h + '</div>';
    el.querySelectorAll('.xms').forEach(
      b =>
        (b.onclick = () => {
          const id = b.dataset.m;
          if (OPEN.includes(id)) {
            xHap('light');
            openSheet(id);
          } else {
            xHap('warning');
            xToast('Bu missiyani ustoz seminarda ochadi');
          }
        }),
    );
    hdr();
    centerCard();
  };

  /* ---------- yakka mashq: javob varag'i (Doysecha) ---------- */
  const _ans = window.answer;
  window.answer = function (a) {
    const was = G && G.idx,
      before = $('qbox') && $('qbox').querySelectorAll('.izb').length;
    _ans.apply(this, arguments);
    try {
      if (!G || $('play').classList.contains('hide')) return;
      const iz = [...$('qbox').querySelectorAll('.izb')].pop();
      if (!iz || $('qbox').querySelectorAll('.izb').length === before) return;
      const ok = iz.classList.contains('g'),
        none = a === null || a === undefined || a === '';
      let f = $('xFb');
      if (!f) {
        f = document.createElement('div');
        f.id = 'xFb';
        f.setAttribute('role', 'status');
        document.body.appendChild(f);
      }
      const ttl = ok ? 'Barakalla! To‘g‘ri' : none ? 'Vaqt tugadi' : 'Hechqisi yo‘q!',
        over = G.over;
      f.className = ok ? 'ok' : 'no';
      f.innerHTML =
        '<span class="xfm">' +
        XD(ok ? 'togri' : 'hechqisi', 96, (XFI[fanId()] || XF[0])[3], 1) +
        '</span><div class="xfh">' +
        IC(ok ? 'check-c' : 'x-c') +
        '<span>' +
        ttl +
        '</span></div>';
      f.appendChild(iz);
      if (!ok && !G.review) {
        const n = document.createElement('div');
        n.style.cssText = 'font:600 12.5px var(--fb);margin-top:8px;display:flex;gap:6px;align-items:center';
        n.innerHTML = IC('archive', 'sm') + 'Xatolar jildiga qo‘shildi';
        f.appendChild(n);
      }
      if (!over) {
        const b = document.createElement('button');
        b.className = 'xb';
        b.textContent = ok ? 'Davom etish' : 'Tushundim';
        b.onclick = () => {
          xHap('light');
          nextQ();
        };
        f.appendChild(b);
      }
      void f.offsetWidth;
      f.classList.add('on');
      xHap(ok ? 'success' : 'error');
    } catch (e) {
      console.error(e);
    }
  };
  const fbOff = () => {
    const f = $('xFb');
    if (f) f.classList.remove('on');
  };
  const _nq = window.nextQ;
  window.nextQ = function () {
    fbOff();
    return _nq.apply(this, arguments);
  };
  const _show = window.show;
  window.show = function (v) {
    fbOff();
    const r = _show.apply(this, arguments);
    try {
      xAlive();
    } catch (e) {}
    return r;
  };
  // jonlar — SVG yuraklar (emoji emas)
  window.livesTxt = function () {
    if (G && G.review) return '';
    return '';
  };
  const _rq = window.renderQ;
  window.renderQ = function () {
    const r = _rq.apply(this, arguments);
    livesPaint();
    return r;
  };
  function livesPaint() {
    const e = $('lives');
    if (!e || !G) return;
    if (G.review) {
      e.innerHTML = IC('repeat');
      return;
    }
    const l = Math.max(0, Math.min(3, G.lives | 0));
    e.innerHTML = [0, 1, 2]
      .map(
        i =>
          '<svg class="ic' +
          (i < l ? ' fill' : '') +
          '" style="color:' +
          (i < l ? '#DC4E5C' : 'var(--x-line)') +
          '" aria-hidden="true"><use href="#i-heart"/></svg>',
      )
      .join('');
  }
  const _ans2 = window.answer;
  window.answer = function () {
    const r = _ans2.apply(this, arguments);
    livesPaint();
    return r;
  };

  /* ---------- Profil: guvohnoma · unvonlar · nishonlar ---------- */
  const BIC = {
    first: 'target',
    q100: 'chart',
    q500: 'book',
    day10: 'flame',
    streak7: 'flame',
    streak30: 'trophy',
    exam: 'cap',
    top3: 'medal',
    detective: 'fingerprint',
    duel: 'swords',
    ref: 'handshake',
  };
  const BNM = {
    first: 'Birinchi javob',
    q100: '100 ta javob',
    q500: '500 ta javob',
    day10: 'Birinchi streak kuni',
    streak7: '7 kunlik streak',
    streak30: '30 kunlik streak',
    exam: 'Imtihonda «a’lo»',
    top3: 'Musobaqa top-3',
    detective: 'Birinchi ish ochildi',
    duel: 'Duel g‘olibi',
    ref: 'Do‘st taklif qildi',
  };
  const _rs = window.renderStat;
  window.renderStat = function () {
    _rs.apply(this, arguments);
    const st = $('stat');
    if (!st) return;
    const s = (typeof CST !== 'undefined' && CST) || {},
      k = rankInfo();
    const got = new Set((s.badges || []).map(b => b.b)),
      keys = Object.keys(s.allBadges || {}).length ? Object.keys(s.allBadges) : Object.keys(BNM);
    const pct = k.next ? Math.min(1, k.PX / k.next[0]) : 1,
      nm = String((ME && ME.name) || '')
        .trim()
        .split(/\s+/);
    const id =
      '<div class="xidc"><div class="xidt"><span>DOYSE · GUVOHNOMA</span><span>№ ' +
      gvNo() +
      '</span></div><div class="bd"><div class="xph">' +
      XD('salom', 92, (XFI[fanId()] || XF[0])[3], 1) +
      '</div><div style="min-width:0"><h3>' +
      E(nm.length > 1 ? nm[1] + ' ' + nm[0].charAt(0) + '.' : nm[0] || '') +
      '</h3><div class="dim" style="font-size:13px">' +
      E(grL()) +
      (ME && ME.team ? ' · ' + E(ME.team) : '') +
      '</div><span class="xrk">' +
      IC('medal', 'sm') +
      E(k.name) +
      '</span></div></div>' +
      '<div class="ft"><div class="r"><span>' +
      nf(k.PX) +
      ' ball</span><span>' +
      (k.next ? nf(k.next[0]) + ' → ' + E(k.next[1]) : 'eng yuqori unvon') +
      '</span></div><div class="xbar"><b style="transform:scaleX(' +
      pct.toFixed(3) +
      ')"></b></div>' +
      '<div class="xmini"><span>' +
      IC('flame', 'sm f-fire') +
      (s.streak || 0) +
      ' kun seriya</span><span>' +
      IC('calendar', 'sm') +
      'Bu hafta ' +
      nf(Math.max(WX.w === weekISO() ? WX.xp : 0, s.wk || 0)) +
      '</span></div></div></div>';
    const lad =
      '<div class="xsec"><b>Unvonlar</b><span>' +
      (k.idx + 1) +
      ' / ' +
      RANKS.length +
      '</span></div><div class="xlad">' +
      RANKS.map(
        (r, i) => '<span class="' + (i < k.idx ? 'd' : i === k.idx ? 'c' : '') + '">' + E(r[1]) + '</span>',
      ).join('') +
      '</div>';
    const bd =
      '<div class="xsec"><b>Nishonlar</b><span>' +
      keys.filter(x => got.has(x)).length +
      ' / ' +
      keys.length +
      '</span></div><div class="xbdg">' +
      keys
        .map(
          b =>
            '<div class="' +
            (got.has(b) ? 'g' : '') +
            '"><i>' +
            IC(BIC[b] || 'medal', 'sm') +
            '</i>' +
            E(BNM[b] || String((s.allBadges || {})[b] || b).replace(/^\S+\s/, '')) +
            '</div>',
        )
        .join('') +
      '</div>';
    const h2 = st.querySelector('h2'),
      old = st.querySelector('.v3Id');
    if (old) old.outerHTML = '<div id="xId">' + id + lad + bd + '</div>';
    if (h2) {
      h2.outerHTML =
        '<div class="xhdr" style="padding-top:8px"><span class="lg">' + XL.full(36) + XL.wm() + '</span></div>';
    } // v32 (B5): «Nishonlar» tugmasi yo'q — bo'lim pastda
    rankChk();
  };

  /* ---------- v32 (#5–7): ko'rinish rejimi (x.js xView) — Profil kartasi, daraja/natija sahnasi ---------- */
  window.xViewCard = function () {
    const lite = xLite(),
      auto = !xView.saved();
    const sg = (on, v, t) =>
      '<b class="' + (on ? 'on' : '') + '" role="button" onclick="xViewSet(\'' + v + '\')">' + t + '</b>';
    return (
      '<div class="v3H">Ko‘rinish</div><div class="card glass"><div class="xseg">' +
      sg(!lite, 'rich', '✨ Animatsiyali') +
      sg(lite, 'lite', '⚡ Oddiy') +
      '</div>' +
      '<div class="dim" style="font-size:12.5px;line-height:1.5;margin-top:9px">' +
      (auto ? 'Telefoningiz uchun avtomatik tanlandi: <b>' + (lite ? 'Oddiy' : 'Animatsiyali') + '</b>. ' : '') +
      (lite
        ? 'Animatsiya, shisha effekt, katta rasm, ovoz va titrash o‘chirilgan — ilova tez va tejamkor.'
        : 'Silliq o‘tishlar, daraja sahnasi, ovoz va jonli fon. Ilova sekin ishlasa — «Oddiy» ni yoqing.') +
      '</div></div>'
    );
  };
  window.xViewSet = function (v) {
    xView(v);
    xHap('light');
    try {
      renderStat();
    } catch (e) {}
    xToast(v === 'lite' ? '⚡ Oddiy ko‘rinish yoqildi' : '✨ Animatsiyali ko‘rinish yoqildi');
  };
  // sahna: unvon oshdi / katta natija. Oddiy rejimda — faqat toast
  window.xScene = function (ic, t, sub) {
    if (xLite()) return xToast('✅ ' + t + (sub ? ' — ' + sub : ''));
    let o = $('xScn');
    if (!o) {
      o = document.createElement('div');
      o.id = 'xScn';
      document.body.appendChild(o);
    }
    o.innerHTML =
      '<div class="xsc"><span class="xsci">' +
      IC(ic, 'lg') +
      '</span><b>' +
      E(t) +
      '</b>' +
      (sub ? '<span>' + E(sub) + '</span>' : '') +
      '<button class="xb" onclick="document.getElementById(\'xScn\').classList.remove(\'on\')">Zo‘r!</button></div>';
    o.onclick = e => {
      if (e.target === o) o.classList.remove('on');
    };
    void o.offsetWidth;
    o.classList.add('on');
    try {
      sUP();
    } catch (e) {}
    try {
      confetti(40);
    } catch (e) {}
    xHap('success');
    clearTimeout(o._t);
    o._t = setTimeout(() => o.classList.remove('on'), 4500);
  };

  /* ---------- DOYSE markaz tabi: X sarlavha ---------- */
  const _doy = window.v3Doy;
  window.v3Doy = function () {
    _doy.apply(this, arguments);
    const el = $('doy'),
      lg = el && el.querySelector('.v3Lg');
    if (!lg) return;
    const d = lg.querySelector('small');
    lg.className = 'xhdr';
    lg.style.margin = '8px 0 6px';
    lg.innerHTML =
      '<span class="lg">' +
      XL.full(42) +
      XL.wm() +
      '</span>' +
      (d
        ? '<span class="xpill" style="font:700 13px var(--fb)">' + IC('calendar', 'sm') + E(d.textContent) + '</span>'
        : '');
    const sh = document.createElement('div');
    sh.style.cssText = 'font:700 12.5px var(--fb);color:var(--x-emt);margin:0 2px 12px';
    sh.textContent = 'Barcha huquq fanlari — bitta dosyeda';
    lg.after(sh);
  };

  /* ---------- o'rnatish ---------- */
  function boot() {
    document.documentElement.classList.add('x', 'xt');
    navPaint();
    try {
      v3Theme();
    } catch (e) {}
  }
  boot();
})();
