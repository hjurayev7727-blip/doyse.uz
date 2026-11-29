/* Doyse v33 (docs/QARORLAR-v33.md, docs/API-v33-S1.md, tasdiqlangan namuna dizayn/v33/namuna.html) — talaba ilovasining oxirgi qatlami.
   5 tab: Bosh (Bugungi vazifa, seriya, haftalik o'rin → reyting, seminar, Kunlik serial, juft seriya) · Mashq (O'yinlar karuseli, Xato kitobi,
   Fan imtihoni, Kartochka, mavzular) · Doyse (bitta lenta: haftalik reyting, Sud zali, yangiliklar) · Dars (QR bilan kirish / guruh) ·
   Profil (unvon, fan, do'kon, sozlamalar). Savol ekrani: to'g'ri — nur + konfetti + haptik, xato — silkinish + izoh + manba + ovozli izoh.
   Ma'lumot: ochilishda bitta v33.home (keshdan darhol chiziladi). Eski qatlamlar (xt.js, v30.js, center.js, modes.js, dhn.js, g31.js) ishlashda davom etadi —
   bu fayl ularning ekranlarini almashtiradi, oynalari (mashq, duel, musobaqa, Premium…) o'zgarmaydi. Yordamchilar: api, cId, ME, CST, PREM, TGW, sv, ld, go, show. */
/* 3-bosqich (QARORLAR-SAYT-v2 108, 126): startapp=u_<id> — Creator o'yini sayt pleyerida, Telegram imzosi bilan (sessionStorage, URL da emas) avtomatik kirish */
(() => {
  try {
    var W = window.Telegram && Telegram.WebApp,
      ini = (W && W.initData) || '';
    if (!ini) {
      var h = new URLSearchParams(location.hash.slice(1));
      ini = h.get('tgWebAppData') || '';
    }
    var sp =
      new URLSearchParams(ini).get('start_param') ||
      new URLSearchParams(location.search).get('tgWebAppStartParam') ||
      '';
    if (/^u_[a-z0-9]{6,12}$/.test(sp)) {
      if (ini) sessionStorage.setItem('tg_init', ini);
      location.replace('/#/u/' + sp.slice(2));
    }
  } catch (e) {}
})(); // telegram-web-app.js kechikib yuklanadi — initData URL hash'dan (tgWebAppData)

(() => {
  const $ = id => document.getElementById(id),
    E = s =>
      String(s == null ? '' : s).replace(
        /[&<>"']/g,
        c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
      );
  const H5 = 5 * 36e5,
    DAY = 864e5,
    HTML = document.documentElement;
  const FAN = ['#F5B83D', '#12A27A', '#F5C451', '#F28B9C', '#D9D4CB', '#10B981', '#84CC16', '#F97316'];
  const T = {
    teal: ['#E0001B', '#9A0014'],
    gold: ['#2A2A28', '#111111'],
    coral: ['#E0001B', '#9A0014'],
    violet: ['#2A2A28', '#111111'],
    blue: ['#2A2A28', '#111111'],
    green: ['#E0001B', '#9A0014'],
    cyan: ['#2A2A28', '#111111'],
    pink: ['#E0001B', '#9A0014'],
    slate: ['#2A2A28', '#111111'],
    lime: ['#E0001B', '#9A0014'],
  };
  const fmt = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const lite = () => HTML.classList.contains('lite') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tile = (e, c = 'teal', cls = '') =>
    '<span class="ytile ' +
    cls +
    '" style="--a:' +
    T[c][0] +
    ';--b:' +
    T[c][1] +
    '"><span' +
    (e === '🔥' ? ' class="fl"' : '') +
    '>' +
    e +
    '</span>' +
    (e === '🏆' || e === '⭐' ? '<i class="sh"></i>' : '') +
    '</span>';
  const cnt = (n, suf = '') => '<span class="ycnt" data-n="' + (+n || 0) + '" data-s="' + suf + '">0' + suf + '</span>';
  const fanbar = () => ''; // 15.11 (egasi): ko'p rangli fan chizig'i yo'q
  const chev = '<svg class="ychev" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>';
  function ring(pct, size, stroke, inner, track = 'rgba(255,255,255,.22)', col = '#fff') {
    const r = (size - stroke) / 2,
      C = 2 * Math.PI * r,
      p = Math.max(0, Math.min(1, pct || 0));
    return (
      '<div class="yring" style="width:' +
      size +
      'px;height:' +
      size +
      'px"><svg width="' +
      size +
      '" height="' +
      size +
      '"><circle cx="' +
      size / 2 +
      '" cy="' +
      size / 2 +
      '" r="' +
      r +
      '" stroke="' +
      track +
      '" stroke-width="' +
      stroke +
      '"/><circle class="rp" cx="' +
      size / 2 +
      '" cy="' +
      size / 2 +
      '" r="' +
      r +
      '" stroke="' +
      col +
      '" stroke-width="' +
      stroke +
      '" stroke-dasharray="' +
      C +
      '" stroke-dashoffset="' +
      C +
      '" data-to="' +
      C * (1 - p) +
      '"/></svg><div class="rv">' +
      inner +
      '</div></div>'
    );
  }
  const ini = n =>
    String(n || '?')
      .trim()
      .split(/\s+/)
      .map(w => w[0] || '')
      .slice(0, 2)
      .join('')
      .toUpperCase();
  const LOGO =
    '<svg viewBox="0 0 58 50" aria-hidden="true"><path d="M2 8a6 6 0 0 1 6-6h14l6 6h22a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6z" fill="#F5B400"/><path d="M2 18h54" stroke="#D99A00" stroke-width="3"/></svg>'; // 15.11 (egasi): saytdagi sariq papka
  const I = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    mashq:
      '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 8h7M9 12h5"/>',
    doyse: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 6h3a3 3 0 0 1-3 4M7 6H4a3 3 0 0 0 3 4"/>',
    dars: '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  };
  const tr = s => (typeof window.T === 'function' ? window.T(s) : s); // lang.js tarjimasi — DOM dan tashqari matnlar (canvas, Telegram oynalari) uchun
  const ic = (n, s = 24) => '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '">' + I[n] + '</svg>';
  // unvon nomlari kod bo'yicha tarjima qilinadi — lug'atga qo'yilmaydi (Kumush, Olmos, Oltin — ism ham bo'ladi)
  const RN = {
      ru: { Bronza: 'Бронза', Kumush: 'Серебро', Oltin: 'Золото', Olmos: 'Алмаз' },
      en: { Bronza: 'Bronze', Kumush: 'Silver', Oltin: 'Gold', Olmos: 'Diamond' },
    },
    rn = n => ((typeof LANG !== 'undefined' && RN[LANG]) || {})[n] || n;
  const RANKS = [
    ['bronza', 'Bronza', '🥉', 0],
    ['kumush', 'Kumush', '🥈', 1500],
    ['oltin', 'Oltin', '🥇', 5000],
    ['olmos', 'Olmos', '💎', 12000],
  ].map(r => ((r[1] = rn(r[1])), r));
  const MC = {
    bronza: ['#F6C39A', '#B4682F', '#7A3F14'],
    kumush: ['#FFFFFF', '#C4C1BB', '#7D786D'],
    oltin: ['#FFEFA8', '#E9A923', '#8A5606'],
    olmos: ['#F7F6F6', '#BDBAB3', '#6F6A60'],
  };
  let MID = 0;
  function medal(k, s = 64) {
    const [a, b, c] = MC[k] || MC.bronza,
      id = 'ym' + ++MID;
    return (
      '<svg viewBox="0 0 100 120" width="' +
      s +
      '" height="' +
      Math.round(s * 1.2) +
      '" aria-hidden="true"><defs><linearGradient id="' +
      id +
      '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' +
      a +
      '"/><stop offset=".55" stop-color="' +
      b +
      '"/><stop offset="1" stop-color="' +
      c +
      '"/></linearGradient></defs>' +
      '<path d="M28 2h18l10 34H38z" fill="#716C62"/><path d="M54 2h18L62 36H44z" fill="#E5533A"/><path d="M46 2h8l2 34h-12z" fill="#fff" opacity=".8"/>' +
      '<circle cx="50" cy="74" r="40" fill="url(#' +
      id +
      ')" stroke="' +
      c +
      '" stroke-width="3"/><circle cx="50" cy="74" r="30" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" stroke-dasharray="3 4"/>' +
      (k === 'olmos'
        ? '<path d="M36 66h28l-14 22z M36 66l6-8h16l6 8" fill="#fff" fill-opacity=".85" stroke="' +
          c +
          '" stroke-width="2" stroke-linejoin="round"/>'
        : '<path d="M50 54l6 12 13 2-9.5 9 2.3 13L50 84l-11.8 6 2.3-13-9.5-9 13-2z" fill="#fff" fill-opacity=".9"/>') +
      '<ellipse cx="36" cy="52" rx="12" ry="6" fill="#fff" opacity=".35" transform="rotate(-30 36 52)"/></svg>'
    );
  }

  /* ---------- holat ---------- */
  let H = ld('v33h', null),
    HL = 0,
    TAB = 'home'; // H — v33.home javobi (keshdan darhol chiziladi)
  const auth = () => (typeof cId === 'function' && cId()) || null;
  const yApi = (o, ms) => api(Object.assign(o, auth() || {}), ms || 12000, 0, true);
  const fanId = () => {
    try {
      return v3Cur();
    } catch (e) {
      return (H && H.fan) || 'jh';
    }
  };
  const isArena = () => fanId() !== 'jh';
  const fanNm = () => {
    try {
      return v3Def(fanId()).n;
    } catch (e) {
      return 'Jinoyat huquqi';
    }
  };
  const fanSh = () => {
    try {
      return v3Def(fanId()).sh || { jh: 'JH' }[fanId()] || fanNm();
    } catch (e) {
      return 'JH';
    }
  };
  const newsNew = () => {
    let N = null;
    try {
      N = V3N || ld('v3news', null);
    } catch (e) {
      N = ld('v3news', null);
    }
    const seen = new Set(ld('v3seen', []));
    return ((N && N.list) || []).filter(n => !n.car && !seen.has(n.id)).length;
  };
  const fanIc = () => ({ jh: '⚖️', dhn: '🏛️' })[fanId()] || '📘';
  const prem = () => !!((H && H.prem) || (typeof CST !== 'undefined' && CST && CST.prem));
  const tpName = t => {
    try {
      if (/^m\d\d$/.test(t) && typeof mName === 'function') return mName(t);
      if (typeof dhName === 'function') return dhName(t);
    } catch (e) {}
    return t || '';
  };
  const vibOn = () => ld('vib33', 1) !== 0;
  function hap(t) {
    if (!vibOn()) return;
    try {
      const F = TGW && TGW.HapticFeedback;
      if (F && TGW.platform && TGW.platform !== 'unknown') {
        if (t === 'success' || t === 'error' || t === 'warning') F.notificationOccurred(t);
        else F.impactOccurred(t || 'light');
        return;
      }
    } catch (e) {}
    try {
      navigator.vibrate && navigator.vibrate(t === 'success' ? 18 : t === 'error' ? [30, 40, 30] : 10);
    } catch (e) {}
  }
  window.yHap = hap;
  function toast(t) {
    let e = $('yToast');
    if (!e) {
      e = document.createElement('div');
      e.id = 'yToast';
      e.className = 'ytoast noic';
      e.setAttribute('role', 'status');
      document.body.appendChild(e);
    }
    e.textContent = t;
    e.classList.add('on');
    clearTimeout(e._t);
    e._t = setTimeout(() => e.classList.remove('on'), 1900);
  }
  window.yToast = toast;
  function countUp(el) {
    const to = +el.dataset.n,
      s = el.dataset.s || '',
      d = 300,
      t0 = performance.now();
    if (lite()) {
      el.textContent = fmt(to) + s;
      return;
    }
    const f = t => {
      const k = Math.max(0, Math.min(1, (t - t0) / d)),
        e = 1 - (1 - k) ** 3;
      el.textContent = fmt(Math.round(to * e)) + s;
      if (k < 1) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }
  function after(root) {
    try {
      window.LG && LG.scan(root);
    } catch (e) {} // 16.11: glass.js skaneri yo'q — yangi chizilgan qismdagi .lg-s/.lg-b va [data-lg-tg]
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        root.querySelectorAll('.rp').forEach(c => {
          c.style.strokeDashoffset = c.dataset.to;
        });
        root.querySelectorAll('.ybar i[data-w]').forEach(b => {
          b.style.width = b.dataset.w + '%';
        });
        root.querySelectorAll('.ycnt').forEach(countUp);
      }),
    );
  }
  // ko'rinishni joylash: kirish animatsiyasi (kartalar ketma-ket), raqamlar sanaladi
  function paint(el, html, dir) {
    if (!el) return;
    el.innerHTML = '<div class="yv noic"><div class="yvin" style="--dir:' + (dir || 1) + '">' + html + '</div></div>';
    let i = 0;
    el.querySelectorAll('.yvin > *').forEach(x => {
      x.classList.add('yst');
      x.style.setProperty('--i', Math.min(i++, 10));
    });
    after(el);
  }
  function confetti() {
    if (lite()) return;
    const c = document.createElement('canvas');
    c.className = 'ycf';
    const W = innerWidth,
      Hh = innerHeight,
      d = devicePixelRatio || 1;
    c.width = W * d;
    c.height = Hh * d;
    document.body.appendChild(c);
    const x = c.getContext('2d');
    x.scale(d, d);
    const P = Array.from({ length: 90 }, () => ({
      x: W / 2 + (Math.random() - 0.5) * 60,
      y: Hh * 0.42,
      vx: (Math.random() - 0.5) * 9,
      vy: -Math.random() * 11 - 4,
      r: Math.random() * 6 + 4,
      c: FAN[(Math.random() * 8) | 0],
      a: Math.random() * 6,
      va: (Math.random() - 0.5) * 0.4,
    }));
    const t0 = performance.now();
    (function f(t) {
      const k = (t - t0) / 1000;
      x.clearRect(0, 0, W, Hh);
      P.forEach(p => {
        p.vy += 0.38;
        p.vx *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.a += p.va;
        x.save();
        x.globalAlpha = Math.max(0, 1 - k / 1.1);
        x.translate(p.x, p.y);
        x.rotate(p.a);
        x.fillStyle = p.c;
        x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
        x.restore();
      });
      k < 1.1 ? requestAnimationFrame(f) : c.remove();
    })(t0);
  }
  const sheet = h => {
    try {
      cSheet(h);
    } catch (e) {
      xSheet(h);
    }
  };

  /* ---------- ma'lumot: v33.home ---------- */
  function afterQuiz() {
    yLoad();
    try {
      centerCard(true);
    } catch (e) {}
  }
  async function yLoad() {
    if (!auth() || HL) return H;
    HL = 1;
    try {
      const r = await yApi({ a: 'v33.home' });
      if (r && r.ok) {
        H = r;
        sv('v33h', r);
        yRepaint();
        if (r.rank && r.rank.up) setTimeout(() => celebrate(r.rank.up), 600);
      }
    } catch (e) {}
    HL = 0;
    return H;
  }
  window.yLoad = yLoad;
  function yRepaint() {
    try {
      yHdr();
      pmMark();
    } catch (e) {}
    const v = TAB;
    try {
      if (v === 'home') yHome();
      else if (v === 'mashq') yMashq();
      else if (v === 'stat') yProfil();
      else if (v === 'doy') yDoy();
    } catch (e) {
      console.error(e);
    }
  }

  /* ---------- sarlavha + rol almashtirgich ---------- */
  function yHdr() {
    let h = $('yHdr');
    if (!h) {
      h = document.createElement('header');
      h.id = 'yHdr';
      h.className = 'noic lg-s';
      const a = $('app');
      a.insertBefore(h, a.firstChild);
      try {
        window.LG && LG.scan(a);
      } catch (e) {}
    }
    const rk = H && H.rank;
    h.innerHTML =
      '<span class="lg" onclick="go(\'home\')">' +
      LOGO +
      '<span class="wm">Doyse</span></span><span class="sp"></span>' +
      (rk
        ? '<span class="ychip rank" onclick="go(\'stat\')">' +
          (RANKS.find(r => r[0] === rk.k) || RANKS[0])[2] +
          ' ' +
          E(rn(rk.name)) +
          '</span>'
        : '') +
      '<span class="ychip ac" role="button" style="cursor:pointer" onclick="v3Fans()">' +
      fanIc() +
      ' ' +
      E(fanSh()) +
      '</span>' +
      '<button class="yib" onclick="go(\'doy\')" aria-label="Yangiliklar">' +
      ic('bell') +
      (newsNew() ? '<span class="nd"></span>' : '') +
      '</button>';
    HTML.classList.toggle('f-dhn', fanId() === 'dhn');
  }
  async function yRoles() {
    let t = null;
    try {
      t = JSON.parse(localStorage.getItem('dyT_tok') || 'null');
    } catch (e) {}
    if (!t || !(t.exp > Date.now()) || !t.t) return; // oddiy talabada ustoz kaliti yo'q — almashtirgich ko'rinmaydi (so'rov ham yo'q)
    let role = '';
    try {
      role = sessionStorage.getItem('y33role') || '';
    } catch (e) {}
    if (!role) {
      try {
        const w = await api({ a: 'whoami', tok: t.t }, 8000, 0, true);
        if (!w || !w.ok) return;
        role = w.role || 't';
        sessionStorage.setItem('y33role', role);
        sessionStorage.setItem('y33gr', (w.groups || [])[0] || '');
      } catch (e) {
        return;
      }
    }
    const demo = typeof KO !== 'undefined' && KO && !KO.name;
    if (typeof KO === 'undefined' || !KO) {
      if (await koDemo('f', 1)) return;
    } // 14.10: ustoz/admin «Talaba» — o'z profili emas, demo talaba
    const L = [
      ['talaba', 'Talaba', '#14A38B'],
      ['ustoz', 'Ustoz', '#787268'],
    ].concat(role === 'a' ? [['admin', 'Admin', '#D99A1E']] : []);
    let w = $('yRoleW');
    if (!w) {
      w = document.createElement('div');
      w.id = 'yRoleW';
      w.className = 'noic';
      $('yHdr').after(w);
    }
    w.innerHTML =
      '<nav class="yroles" style="--n:' +
      L.length +
      '" aria-label="Rol"><div class="thumb"></div>' +
      L.map(
        ([k, n, c], i) =>
          '<button class="' +
          (i ? '' : 'on') +
          '" onclick="yRole(\'' +
          k +
          '\')"><i style="--c:' +
          c +
          '"></i>' +
          n +
          '</button>',
      ).join('') +
      '</nav>' +
      (demo
        ? '<nav class="yroles ytier' +
          (KO.tier === 'p' ? ' p' : '') +
          '" style="--n:2" aria-label="Demo talaba"><div class="thumb"' +
          (KO.tier === 'p' ? ' style="transform:translateX(100%)"' : '') +
          '></div>' +
          [
            ['f', 'Bepul', '#14A38B'],
            ['p', '⭐ Premium', '#D99A1E'],
          ]
            .map(
              ([k, n, c]) =>
                '<button class="' +
                (KO.tier === k ? 'on' : '') +
                '" onclick="koDemo(\'' +
                k +
                '\')"><i style="--c:' +
                c +
                '"></i>' +
                n +
                '</button>',
            )
            .join('') +
          '</nav>'
        : '');
  }
  /* 14.10: admin/ustoz demo talabasi — «Bepul | Premium» (ko.start, natija hech qayerga yozilmaydi) */
  window.koDemo = async (tier, auto) => {
    let t = null;
    try {
      t = JSON.parse(localStorage.getItem('dyT_tok') || 'null');
    } catch (e) {}
    if (!t || !t.t) return 0;
    const K = typeof KO !== 'undefined' && KO;
    if (K && !K.name && K.tier === tier) return 1;
    if (!auto) hap('light');
    let gr = (K && K.gr) || '';
    try {
      gr = gr || sessionStorage.getItem('y33gr') || '';
    } catch (e) {}
    if (!gr) {
      try {
        const w = await api({ a: 'whoami', tok: t.t }, 8000, 0, true);
        gr = (w && w.ok && (w.groups || [])[0]) || '';
      } catch (e) {}
    }
    let r = null;
    if (gr)
      try {
        r = await api({ a: 'ko.start', tok: t.t, gr, tier }, 8000, 0, true);
      } catch (e) {}
    if (!r || !r.ok) {
      if (!auto) toast('Demo talaba ochilmadi' + (r && r.err ? ': ' + r.err : ''));
      return 0;
    }
    try {
      sessionStorage.setItem(
        'dyKo',
        JSON.stringify({ stok: r.stok, gr: r.gr, tier: r.tier, exp: r.exp, name: '', full: 0, back: 'panel' }),
      );
      Object.keys(localStorage)
        .filter(x => x.startsWith('dyko_'))
        .forEach(x => {
          localStorage.removeItem(x);
        });
    } catch (e) {}
    location.replace('talaba?ko=1&r=' + Date.now().toString(36) + location.hash);
    return 1;
  }; // r — bir xil manzil bo'lsa ham qayta yuklansin
  window.yRole = k => {
    if (k === 'talaba') return;
    hap('light');
    try {
      localStorage.setItem('dyT_pnView', JSON.stringify(k === 'admin' ? 'a' : 't'));
      if (typeof KO !== 'undefined' && KO) {
        sessionStorage.removeItem('dyKo');
        Object.keys(localStorage)
          .filter(x => x.startsWith('dyko_'))
          .forEach(x => {
            localStorage.removeItem(x);
          });
      }
    } catch (e) {}
    location.href = 'panel' + location.hash;
  }; // panel o'zi tg.alogin qiladi

  /* 13.10 (QARORLAR-QUIZ-NURPAY 42–46, 86–87): @huquq_juraev — test o'rtasida majburiy a'zolik, ilovadan chiqmasdan */
  const CHN_URL = 'https://t.me/huquq_juraev';
  window.yChnOk = yChnOk;
  /* 25.10 Huquq oilasi: kanal bonusi (+3 kun) — a'zolik ilgari tasdiqlangan (chnSub) talabaga ham bir marta; a'zo emaslarga kuniga bir tekshiruv */
  setTimeout(() => {
    try {
      if (!(typeof TGW !== 'undefined' && TGW && TGW.initData) || ld('chnB', 0) || Date.now() - ld('chnT', 0) < 864e5)
        return;
      sv('chnT', Date.now());
      yChnCheck().then(ok => {
        if (ok) sv('chnB', 1);
      });
    } catch (e) {}
  }, 4000); // modes.js va seminar lobbisi uchun
  const CHN_LEFT = [
    'Kanaldan chiqib ketdingizmi?',
    'Biz har bir a’zomizni ko‘rib turamiz — bizni tark etmang. Arzimas bir bosish bilan kanalimiz rivojiga hissa qo‘shing.',
  ];
  function yChnOk() {
    const demo = typeof KO !== 'undefined' && KO && !KO.name;
    return (!demo && !(typeof TGW !== 'undefined' && TGW && TGW.initData)) || Date.now() - ld('chnSub', 0) < 36e5;
  } // 29.11: tasdiq 1 soat eslab qolinadi — chiqib ketganga darvoza qaytadi. Telegram'siz kirganlar to'xtatilmaydi; admin demo talaba — a'zo bo'lmagan talabadek
  async function yChnCheck() {
    let r = null;
    try {
      r = await yApi({ a: 'chn.sub' }, 8000);
    } catch (e) {}
    yChnCheck.left = r && r.left; // bonusni olib chiqib ketgan
    if (r && r.ok && r.sub) {
      sv('chnSub', Date.now());
      if (r.bonus) toast('🎁 Kanal a’zoligi uchun +' + r.bonus + ' kun Premium qo‘shildi');
      return 1;
    }
    return 0;
  }
  window.yGate = async (cb, kind) => {
    if (await yChnCheck()) return cb(); // eslab qolish muddati o'tgan a'zo — jim tekshiruv, darvozasiz
    yGate.cb = cb; // kind: 'b' — Doyse banneri, 's' — seminarga kirish, aks holda — test
    const L = $('yL'),
      host = L && L.classList.contains('open') ? L : document.body; // test qatlami ichida — test orqada ko'rinib turadi
    let g = $('yGate');
    if (g) g.remove();
    g = document.createElement('div');
    g.id = 'yGate';
    g.className = 'ygate';
    g.innerHTML =
      '<div class="ygs" onclick="yGateX()"></div><div class="ygp"><div class="yrow" style="gap:12px;align-items:center"><span class="ytile" style="--a:#A4A097;--b:#514E47"><span>📢</span></span><div class="ycol"><div class="yt1" style="font-size:16px">' +
      (yChnCheck.left ? CHN_LEFT[0] : 'Bir qadam qoldi 🔥') +
      '</div><div class="yt2" style="font-size:12.5px;line-height:1.4">' +
      (yChnCheck.left
        ? CHN_LEFT[1] + '</div></div></div>'
        : 'Ustoz kanaliga qo‘shiling — ' +
          (kind === 'b'
            ? 'yangiliklar birinchi sizga'
            : kind === 's'
              ? 'shundan keyin seminarga kirasiz'
              : kind === 'w'
                ? 'keyingi savolgacha bir bosishda'
                : 'test shu joydan davom etadi') +
          '.</div></div></div>') +
      '<button class="ybtn w" id="yGateB" style="margin-top:12px;height:50px" onclick="yGateGo()">📢 A’zo bo‘lish</button></div>';
    host.appendChild(g);
  };
  window.yGateX = () => {
    const g = $('yGate');
    if (g) g.remove();
    yGate.cb = null;
  }; // yopilsa — keyingi savolda yana chiqadi (majburiy)
  window.yGateGo = async () => {
    const b = $('yGateB');
    if (b && b.dataset.w) {
      b.textContent = 'Tekshirilmoqda…';
      if (await yChnCheck()) return yGateDone();
      b.textContent = '📢 A’zo bo‘lish';
      b.dataset.w = '';
      return toast('Hali a’zo emassiz — kanalda «Join» ni bosing');
    }
    try {
      TGW.openTelegramLink(CHN_URL);
    } catch (e) {
      location.href = CHN_URL;
    }
    if (b) {
      b.dataset.w = 1;
      b.textContent = '✓ A’zo bo‘ldim — davom etish';
    }
    const on = async () => {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', on);
      if (await yChnCheck()) yGateDone();
    };
    document.addEventListener('visibilitychange', on);
  };
  function yGateDone() {
    const g = $('yGate');
    if (g) g.remove();
    hap('success');
    toast('Rahmat! Siz endi bizdasiz 💙');
    const cb = yGate.cb;
    yGate.cb = null;
    if (cb) setTimeout(cb, 250);
  }
  // 13.10: bepul limit chiziqchasi uchun mahalliy belgi. shortcut: server fu_* hisoblagichini ko'rmaydi (bosishni sanaydi) — aniq kerak bo'lsa h.fu ni qaytaring
  function yFu(n, set) {
    const k = 'fu_' + n + '_' + new Date().toISOString().slice(0, 10);
    try {
      if (set) {
        localStorage.setItem(k, '1');
        return 1;
      }
      return localStorage.getItem(k) === '1';
    } catch (e) {
      return 0;
    }
  }
  /* ---------- tab-bar ---------- */
  const TABS = [
    ['home', 'Bosh', 'home'],
    ['mashq', 'Tayyorlov', 'mashq'],
    ['doy', 'Doyse', 'doyse'],
    ['cls', 'Dars', 'dars'],
    ['stat', 'Profil', 'user'],
  ];
  function yNav() {
    const n = $('navIn');
    if (!n) return;
    n.innerHTML =
      '<div class="yind" id="yInd"></div>' +
      TABS.map(
        ([v, l, i]) =>
          '<button class="nbt ytab' +
          (v === TAB ? ' on' : '') +
          '" data-v="' +
          v +
          '" onclick="go(\'' +
          v +
          '\')">' +
          ic(i) +
          l +
          (v === 'doy' ? '<span class="bd" id="v3Bd" style="display:none">0</span>' : '') +
          (v === 'mashq' ? '<span class="bd hide" id="mBadge">0</span>' : '') +
          '</button>',
      ).join('');
    try {
      v3Badge();
    } catch (e) {}
    yInd();
    try {
      window.LG && LG.scan(n);
    } catch (e) {}
  }
  function yInd() {
    const b = document.querySelector('#navIn .ytab.on'),
      d = $('yInd');
    if (!b || !d) return;
    d.style.width = b.offsetWidth + 'px';
    d.style.transform = 'translateX(' + b.offsetLeft + 'px)';
  }
  addEventListener('resize', yInd);

  /* ---------- BOSH ---------- */
  const OY = [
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
    ],
    HAF = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
  /* 13.10 (QARORLAR-QUIZ-NURPAY 38, 85, 93): mavzu ichi — to'liq ekran, bitta ro'yxat, faqat nomlar; NurPay «dalillar» tugmasi yo'q */
  window.openSheet = mid => {
    if (typeof mById !== 'function') return;
    curM = mid;
    const m = mById(mid),
      ss = missionStages(mid);
    let prev = true;
    const R = [];
    if (/^m(0[1-9]|10)$/.test(mid)) R.push(['📘', 'Darslik testi', "yClose();modeStart('t','" + mid + "')"]);
    R.push(['🧩', 'Moslashtirish', "yClose();mosStart('" + mid + "')"]);
    ss.forEach(st => {
      const p = PROG[stKey(mid, st.s)],
        lock = !prev;
      prev = !!(p && p.done);
      R.push([
        st.meta[1],
        st.meta[0],
        lock ? "toast('Avval oldingi bosqichni yeching')" : "yClose();startStage('" + mid + "','" + st.s + "')",
        lock ? '🔒' : p && p.done ? '✓' : '',
      ]);
    });
    if (!PREM.on) {
      const have = new Set(ss.map(x => x.s));
      STAGES.forEach(s => {
        if ((PREM.stc[mid] || {})[s] && !have.has(s))
          R.push([STAGE_META[s][1], STAGE_META[s][0], 'premSheet()', '<span class="yplk">⭐ Premium</span>']);
      });
    }
    layer(
      '<div class="yqtop"><button class="yqx" onclick="yClose()" aria-label="Yopish">✕</button><div class="ycol"><div class="dsp" style="font-size:19px;font-weight:800;line-height:1.2">' +
        Number(m.n) +
        '. ' +
        E(m.nom) +
        '</div></div></div>' +
        '<div class="yqbody"><div class="yvin" style="--dir:1"><div class="ycard" style="padding:6px 14px">' +
        R.map(
          ([ic, n, fn, rt], i) =>
            '<div class="yli ypr yst" style="--i:' +
            i +
            '" onclick="' +
            fn +
            '">' +
            tile(ic, ['teal', 'green', 'gold', 'blue', 'violet', 'slate', 'coral', 'cyan'][i % 8], 'sm') +
            '<div class="ycol"><div class="yt1" style="font-size:15px">' +
            E(n) +
            '</div></div>' +
            (rt || chev) +
            '</div>',
        ).join('') +
        '</div></div></div>',
    );
  };
  window.yHome = yHome; // 13.10: modes.js (Quiz vazifasi yuklangach) qayta chizadi
  function yHome() {
    const host = $('homeA');
    if (!host || !ME) return;
    let el = $('yB');
    if (!el) {
      el = document.createElement('div');
      el.id = 'yB';
      host.prepend(el);
    }
    const h = H || {},
      dt = h.dt || { n: 10, answered: 0, done: 0, mix: { n: 5, x: 3, s: 2 } };
    if (dt.done) sv('dt1', 1);
    const s = h.streak || {},
      mx = dt.mix || {},
      now = new Date(Date.now() + H5),
      nm = String(ME.name || '')
        .trim()
        .split(/\s+/);
    const greet = now.getUTCHours() < 11 ? 'Xayrli tong' : now.getUTCHours() < 18 ? 'Xayrli kun' : 'Xayrli kech';
    const place = (typeof CST !== 'undefined' && CST && CST.place) || 0,
      sr = h.ser,
      pr = h.pair;
    let x =
      '<div class="yrow" style="margin:2px 2px 12px"><div class="ycol"><div class="yt2">' +
      HAF[now.getUTCDay()] +
      ', ' +
      now.getUTCDate() +
      '-' +
      OY[now.getUTCMonth()] +
      '</div><div class="dsp" style="font-size:24px;font-weight:800">' +
      greet +
      ', ' +
      E(nm[1] || nm[0] || '') +
      ' 👋</div></div></div>';
    if (h.lv)
      x +=
        '<a class="ycard ysud ypr" href="https://doyse.uz/#/live/' +
        E(h.lv.code) +
        '" onclick="if(typeof TGW!==\'undefined\'&&TGW&&TGW.openLink&&!TGW.web){event.preventDefault();TGW.openLink(this.href)}" style="display:block;text-decoration:none;margin-bottom:12px"><div class="yt2" style="font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase">Ustozingiz jonli o‘yin ochdi</div><div class="dsp" style="font-size:21px;font-weight:800;margin:4px 0 10px;color:#FFD98A">' +
        E(h.lv.title) +
        '</div><span class="ybtn s lg-b gold">Kirish ▶</span></a>'; // 12.11: guruhga bog'langan jonli xona — kod termasdan
    x += premBosh(); // 11.10: Premium — eng tepada, «Bugungi vazifa»dan oldin
    // Bugungi vazifa — katta hero
    x +=
      '<div class="yhero ypr" onclick="yDt()"><div class="yrow" style="align-items:flex-start"><div class="ycol">' +
      fanbar() +
      '<div class="yt2" style="font-weight:800;letter-spacing:.06em;text-transform:uppercase;font-size:11px">Bugungi vazifa</div>' +
      '<div class="dsp" style="font-size:30px;font-weight:800;line-height:1.05;margin:4px 0 8px">' +
      (dt.done ? 'Bajarildi ✓' : (dt.n || 10) + ' savol') +
      '</div>' +
      '<div class="yt2">' +
      (dt.done
        ? dt.right + ' / ' + dt.n + ' to‘g‘ri · ertaga yangisi'
        : '≈ 6 daqiqa · <b style="color:#fff">+10 🪙</b>') +
      '</div></div>' +
      ring(
        (dt.answered || 0) / (dt.n || 10),
        92,
        9,
        '<div class="dsp" style="font-size:24px;font-weight:800">' +
          (dt.answered || 0) +
          '<span style="font-size:14px;opacity:.7">/' +
          (dt.n || 10) +
          '</span></div><div style="font-size:10px;font-weight:700;opacity:.8;margin-top:2px">bajarildi</div>',
      ) +
      '</div>' +
      '<div class="ymix" style="margin:10px 0 0">' +
      (mx.n ? '<span>🆕 ' + mx.n + ' yangi</span>' : '') +
      (mx.x ? '<span>🔁 ' + mx.x + ' takror</span>' : '') +
      (mx.s ? '<span>🎯 ' + mx.s + ' seminarga</span>' : '') +
      '</div>' +
      (() => {
        const v = ((typeof QVZ !== 'undefined' && QVZ) || []).find(z => z.open);
        return v
          ? '<div class="yqvz" onclick="event.stopPropagation();modeStart(\'q\',\'' +
              E(v.id) +
              '\')">📝 Ustoz vazifasi · ' +
              v.ts.map(t => Number(t.slice(1))).join(', ') +
              '-mavzu · ' +
              qvzDue(v.until) +
              ' gacha' +
              (v.best != null ? ' · eng yaxshi ' + v.best + '/' + v.total : '') +
              ' ›</div>'
          : '';
      })() + // 13.10 (qaror 95): Quiz vazifasi — Bugungi vazifa ichida
      (dt.done
        ? ''
        : '<button class="ybtn wh w" style="margin-top:12px;height:50px;font-size:15.5px">▶ ' +
          (dt.answered ? 'Davom etish' : 'Boshlash') +
          '</button>') +
      '</div>';
    // seriya + haftalik o'rin
    const wk = Math.min(7, s.streak || 0);
    x +=
      '<div class="yg2"><div class="ycard ypr" onclick="go(\'stat\')"><div class="yrow" style="gap:10px">' +
      tile('🔥', 'coral', 'sm') +
      '<div><div class="ynum">' +
      cnt(s.streak || 0) +
      '</div><div class="yt2">kunlik seriya</div></div></div>' +
      '<div class="yweek">' +
      [0, 1, 2, 3, 4, 5, 6].map(i => '<i class="' + (i < wk ? 'on' : '') + '"></i>').join('') +
      '</div>' +
      (s.fz ? '<div class="yt2" style="font-size:11px;margin-top:6px">❄️ ' + s.fz + ' muzlatish zaxirada</div>' : '') +
      '</div>' +
      '<div class="ycard ypr" onclick="yRank()"><div class="yrow" style="gap:10px">' +
      tile('🏆', 'gold', 'sm') +
      '<div><div class="ynum">' +
      (place ? '#' + cnt(place) : '—') +
      '</div><div class="yt2">haftalik o‘rin</div></div></div>' +
      '<div style="margin-top:9px"><span class="ychip ac">To‘liq reyting ›</span></div></div></div>';
    // kunlik serial
    if (sr)
      x +=
        '<div class="ycard yserial ypr" onclick="ySer()"><div class="yrow"><div class="ycol"><div class="yt2" style="font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase">📺 Kunlik serial</div>' +
        '<div class="dsp" style="font-size:21px;font-weight:800;margin:3px 0 2px">' +
        E(sr.n) +
        ' · ' +
        sr.ep +
        '-qism</div><div class="yt2">«<span class="notr">' +
        E(sr.t) +
        '</span>» · ' +
        (sr.end
          ? 'serial tugadi — qayta ko‘rish'
          : sr.ready
            ? '3 savol · 4 daq' + (sr.miss ? ' · yana ' + sr.miss + ' qism kutmoqda' : '')
            : 'yangi qism ertaga 09:00 da') +
        '</div></div>' +
        '<span class="ytile lg" style="--a:#FF9C85;--b:#68635A"><span>' +
        E(sr.e || '🕵️') +
        '</span></span></div>' +
        '<div class="yeps">' +
        (() => {
          const N = Math.min(10, sr.total || 14),
            o = Math.floor((sr.ep - 1) / N) * N;
          return Array.from({ length: Math.min(N, (sr.total || 14) - o) }, (_, j) => {
            const i = o + j;
            return '<i class="' + (i < sr.done ? 'on' : i === sr.ep - 1 && sr.ready ? 'cur' : '') + '"></i>';
          }).join('');
        })() +
        '</div></div>'; // 13.10: NurPay — 150 qism; joriy mavzuning 10 qismi
    // juft seriya
    x += pr
      ? '<div class="ycard ypr" onclick="yPair()"><div class="yrow"><div class="yduo"><span class="yava">' +
        E(ini(ME.name)) +
        '</span><span class="fx"><span>🔥</span></span><span class="yava" style="background:linear-gradient(140deg,#FFA3C8,#D63A7C)">' +
        E(ini(pr.name)) +
        '</span></div>' +
        '<div class="ycol" style="margin-left:4px"><div class="yt1">Juft seriya · ' +
        cnt(pr.n || 0) +
        ' kun</div><div class="yt2">Siz ' +
        (pr.me ? '✓' : '⏳') +
        ' · ' +
        E(String(pr.name || '').split(/\s+/)[1] || pr.name) +
        ' ' +
        (pr.them ? '✓' : '⏳ kutilmoqda') +
        '</div></div>' +
        chev +
        '</div></div>'
      : '<div class="ycard ypr" onclick="yPair()"><div class="yrow">' +
        tile('🤝', 'pink') +
        '<div class="ycol"><div class="yt1">Do‘st bilan juft seriya</div><div class="yt2">Har kuni ikkalangiz vazifani bajaring — seriya birga o‘sadi</div></div>' +
        chev +
        '</div></div>';
    // seminar
    if (ME.sgr) {
      const live = window.XLIVE || '',
        M = typeof MISSIONS !== 'undefined' ? MISSIONS : [],
        O = typeof OPEN !== 'undefined' ? OPEN : [],
        nx = !isArena() && M.find(m => !O.includes(m.id));
      x +=
        '<div class="ycard ypr" onclick="go(\'cls\')"><div class="yrow">' +
        tile('⚖️', 'violet') +
        '<div class="ycol"><div class="yrow" style="gap:8px"><span class="yt1">Seminar</span>' +
        (live ? '<span class="ylive">Hozir jonli</span>' : '') +
        '</div>' +
        '<div class="yt2">' +
        E(ME.sgr) +
        '-guruh' +
        (ME.team ? ' · ' + E(ME.team) : '') +
        (nx ? ' · keyingi: «' + E(nx.nom) + '»' : '') +
        '</div></div>' +
        chev +
        '</div></div>';
    }
    paint(el, x);
    pmTimers();
    pmFx(el);
  }

  /* ---------- Bugungi vazifa ---------- */
  window.yDt = async () => {
    hap('light');
    if (!auth()) return needId && needId();
    let r;
    try {
      r = await yApi({ a: 'dt.get' });
    } catch (e) {}
    if (!r || !r.ok) return toast(r && r.err === 'slow' ? 'Biroz kuting…' : 'Internet aloqasi yo‘q — qayta urining');
    if (!r.qs || !r.qs.length) return toast('Bugun uchun savol topilmadi');
    const a = r.a || [];
    const start = a.findIndex(x => x === null);
    if (start < 0) return toast('✓ Bugungi vazifa bajarilgan — ertaga yangisi');
    quiz({
      kind: 'dt',
      title: 'Bugungi vazifa',
      qs: r.qs,
      start,
      prev: a.map((x, i) => (x === null ? null : x === r.qs[i].c ? 1 : 0)),
      onAns: (i, j) =>
        yApi({ a: 'dt.ans', i, j })
          .then(x => {
            if (x && x.done) {
              Q.fin = x;
              sv('dt1', 1);
            }
            return x;
          })
          .catch(() => null),
      end: async () => {
        if (Q.last) await Q.last;
        const f = Q.fin || {},
          res = f.res || {};
        result({
          chip: '🎯 Bugungi vazifa',
          coins: res.coins,
          streak: res.streak,
          sub: res.pair
            ? 'Juft seriya: sherigingizga xabar yuborildi'
            : 'Xatolar «Xato kitobi»ga qo‘shildi · 1-3-7 takror',
        });
        afterQuiz();
      },
    });
  };

  /* ---------- savol ekrani (umumiy) ---------- */
  let Q = null;
  function layer(h) {
    let L = $('yL');
    if (!L) {
      L = document.createElement('section');
      L.id = 'yL';
      L.className = 'noic';
      document.body.appendChild(L);
    }
    L.innerHTML = h;
    void L.offsetWidth;
    L.classList.add('open');
    try {
      window.LG && LG.scan(L);
    } catch (e) {}
    try {
      const B = TGW && TGW.BackButton;
      if (B) {
        B.offClick(yClose);
        B.onClick(yClose);
        B.show();
      }
    } catch (e) {}
    return L;
  }
  window.yClose = () => {
    const L = $('yL');
    if (L) L.classList.remove('open');
    clearInterval(Q && Q.tm);
    try {
      speechSynthesis.cancel();
    } catch (e) {}
    Q = null;
    try {
      TGW && TGW.BackButton && (TGW.BackButton.offClick(yClose), TGW.BackButton.hide());
    } catch (e) {}
  };
  // o: {kind, title, qs:[{id,t,q,o,c,e,s}], start, prev:[1|0|null], exam (javob ko'rsatilmaydi), onAns(i,j,ok), end()}
  function quiz(o) {
    Q = Object.assign({ i: o.start || 0, res: o.prev ? o.prev.slice() : [], ans: [] }, o);
    layer('');
    showQ();
  }
  function dotsHtml() {
    const Z = Q.qs;
    return Z.length > 20
      ? '<div class="ycol"><div class="ybar"><i style="width:' +
          Math.round((Q.i * 100) / Z.length) +
          '%"></i></div></div>'
      : '<div class="yqdots">' +
          Z.map(
            (_, k) =>
              '<i class="' +
              (Q.exam
                ? Q.ans[k] != null
                  ? 'cur'
                  : ''
                : Q.res[k] === 1
                  ? 'ok'
                  : Q.res[k] === 0
                    ? 'bad'
                    : k === Q.i
                      ? 'cur'
                      : '') +
              '"></i>',
          ).join('') +
          '</div>';
  }
  function showQ() {
    const Z = Q.qs,
      q = Z[Q.i];
    if (!q) return;
    if (Q.i >= 3 && !Q.exam && ld('dt1', 0) && !yChnOk()) return yGate(showQ); // 13.10: kanal a'zoligi majburiy — 16.11 (qaror 2c): birinchi kunlik vazifa tugagandan keyin
    const L = layer(
      '<div class="yqtop"><button class="yqx" onclick="yClose()" aria-label="Yopish">✕</button>' +
        dotsHtml() +
        '<b class="dsp" style="font-size:15px;white-space:nowrap">' +
        (Q.exam ? '<span id="yTm"></span> · ' : '') +
        (Q.i + 1) +
        '/' +
        Z.length +
        '</b></div>' +
        (Q.exam
          ? '<div class="ytimer"><i id="yTmr" style="transform:scaleX(' + Q.left() + ')"></i></div>'
          : '<div class="ytimer"><i class="yrun"></i></div>') + // namuna: 30 s vizual taymer (javobda to'xtaydi)
        '<div class="yqbody"><div class="yvin" style="--dir:1"><span class="ychip ac">' +
        (Q.kind === 'ser' ? '📺 ' : '') +
        E(tpName(q.t) || Q.title) +
        '</span><div class="yqcase notr">' +
        E(q.q) +
        '</div>' +
        (q.o || [])
          .map(
            (x, k) =>
              '<button class="yopt yst' +
              (Q.exam && Q.ans[Q.i] === k ? ' sel' : '') +
              '" style="--i:' +
              (k + 1) +
              '" data-k="' +
              k +
              '"><span class="k">' +
              (q.k === 'tn' ? (k ? '✗' : '✓') : 'ABCD'[k]) +
              '</span><span class="notr">' +
              E(x) +
              '</span></button>',
          )
          .join('') +
        '<div id="yExp"></div>' +
        (Q.exam
          ? '<div class="yrow" style="gap:8px;margin-top:12px">' +
            (Q.i ? '<button class="ybtn gh" style="flex:1" onclick="yNav2(-1)">← Oldingi</button>' : '') +
            '<button class="ybtn" style="flex:1.4" onclick="yNav2(1)">' +
            (Q.i < Z.length - 1 ? 'Keyingi →' : 'Yakunlash') +
            '</button></div><button class="ybtn gh w" style="margin-top:10px" onclick="ySimEnd()">Imtihonni yakunlash</button>'
          : '') +
        '</div></div>',
    );
    L.querySelectorAll('.yopt').forEach(b => {
      b.onclick = () => pick(+b.dataset.k);
    });
    L.querySelector('.yqbody').scrollTop = 0;
    if (Q.exam) tick();
  }
  function pick(k) {
    const q = Q.qs[Q.i],
      opts = [...$('yL').querySelectorAll('.yopt')];
    if (Q.exam) {
      Q.ans[Q.i] = k;
      opts.forEach((o, j) => {
        o.classList.toggle('sel', j === k);
      });
      hap('light');
      return;
    }
    if (Q.lock) return;
    Q.lock = 1;
    const ok = k === q.c;
    opts.forEach(o => {
      o.onclick = null;
      o.style.pointerEvents = 'none';
    });
    opts.forEach((o, j) => {
      if (j === q.c) o.classList.add('ok');
      else if (j === k) o.classList.add('bad');
      else o.classList.add('dim');
    });
    const tm = $('yL').querySelector('.ytimer .yrun');
    if (tm) tm.style.animationPlayState = 'paused';
    Q.res[Q.i] = ok ? 1 : 0;
    Q.ans[Q.i] = k;
    const d = $('yL').querySelectorAll('.yqdots i')[Q.i];
    if (d) d.className = ok ? 'ok' : 'bad';
    if (Q.onAns) Q.last = Q.onAns(Q.i, k, ok);
    if (ok) {
      opts[k].classList.add('yglow');
      confetti();
      const x = document.createElement('div');
      x.className = 'yxp';
      x.textContent = '+1 🪙';
      document.body.appendChild(x);
      setTimeout(() => x.remove(), 700);
      hap('success');
      try {
        sOK();
      } catch (e) {}
    } else {
      opts[k].classList.add('yshake');
      hap('error');
      try {
        sBAD();
      } catch (e) {}
    }
    const src = String(q.s || '')
        .trim()
        .replace(/^\(Manba:\s*([\s\S]*)\)$/, '$1'),
      srcH = src ? (/^📚/.test(src) ? E(src) : '📚 Manba: ' + E(src)) : '';
    $('yExp').innerHTML =
      '<div class="yexp"><div class="yrow" style="gap:8px;margin-bottom:6px"><span style="font-size:18px">' +
      (ok ? '✅' : '💡') +
      '</span><b style="color:' +
      (ok ? 'var(--y-ok)' : 'var(--y-bad)') +
      '">' +
      (ok ? 'To‘g‘ri!' : 'Noto‘g‘ri — to‘g‘ri javob: ' + (q.k === 'tn' ? (q.c ? '✗' : '✓') : 'ABCD'[q.c])) +
      '</b></div>' +
      (q.e
        ? '<div class="notr" style="font-size:14px;line-height:1.5;color:var(--y-tx2);font-weight:600">' +
          E(q.e) +
          '</div>' +
          (voice()
            ? '<button class="ysay" onclick="ySay(this)"><span class="yeq"><i></i><i></i><i></i><i></i></span>🔊 Izohni tinglash · AI ovoz</button>'
            : '')
        : '') +
      (srcH ? '<div class="src">' + srcH + '</div>' : '') +
      '</div>' +
      '<button class="ybtn w" style="margin-top:12px;height:50px" onclick="yNext()">' +
      (Q.i < Q.qs.length - 1 ? 'Keyingi savol →' : 'Natijani ko‘rish') +
      '</button>';
    setTimeout(() => {
      const b = $('yL') && $('yL').querySelector('.yqbody');
      if (b) b.scrollTo({ top: b.scrollHeight, behavior: lite() ? 'auto' : 'smooth' });
    }, 120);
  }
  window.yNext = () => {
    if (!Q) return;
    Q.lock = 0;
    try {
      speechSynthesis.cancel();
    } catch (e) {}
    Q.i++;
    if (Q.i < Q.qs.length) showQ();
    else Q.end();
  };
  // AI ovozli izoh — qurilmadagi speechSynthesis. shortcut: o'zbek ovozi kam qurilmada bor — topilmasa turk/rus/istalgan ovoz; server TTS kerak bo'lsa keyin
  function voice() {
    try {
      const V = speechSynthesis.getVoices();
      return (
        V.find(v => /^uz/i.test(v.lang)) ||
        V.find(v => /^tr/i.test(v.lang)) ||
        V.find(v => /^ru/i.test(v.lang)) ||
        V[0] ||
        null
      );
    } catch (e) {
      return null;
    }
  }
  try {
    speechSynthesis.getVoices();
    speechSynthesis.onvoiceschanged = () => {};
  } catch (e) {}
  window.ySay = b => {
    try {
      if (b.classList.contains('on')) {
        speechSynthesis.cancel();
        b.classList.remove('on');
        return;
      }
      const q = Q && Q.qs[Q.i];
      if (!q) return;
      const u = new SpeechSynthesisUtterance(q.e || ''),
        v = voice();
      if (v) {
        u.voice = v;
        u.lang = v.lang;
      }
      u.rate = 0.95;
      u.onend = u.onerror = () => b.classList.remove('on');
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
      b.classList.add('on');
      hap('light');
    } catch (e) {}
  };
  // natija: o {chip, coins, streak, sub, cliff, ep, grade}
  function result(o) {
    const Z = Q.qs,
      n = Q.res.filter(x => x === 1).length,
      pct = Z.length ? n / Z.length : 0,
      rk = H && H.rank;
    const st = (o.streak != null ? o.streak : H && H.streak && H.streak.streak) || 0,
      place = (typeof CST !== 'undefined' && CST && CST.place) || 0;
    Q.sum = { n, of: Z.length, pct: Math.round(pct * 100), title: o.chip };
    const L = layer(
      '<div class="yres yvin" style="--dir:1"><span class="ychip ac" style="margin-bottom:14px">' +
        E(o.chip) +
        '</span>' +
        ring(
          pct,
          150,
          13,
          '<div class="big">' +
            cnt(Math.round(pct * 100), '%') +
            '</div><div class="yt2">' +
            n +
            ' / ' +
            Z.length +
            ' to‘g‘ri</div>',
          'var(--x-sf)',
          'var(--ac)',
        ) +
        '<div class="dsp" style="font-size:25px;font-weight:800;margin:14px 0 4px">' +
        (o.grade || (pct === 1 ? 'Mukammal!' : pct >= 0.6 ? 'Zo‘r natija!' : 'Yaxshi urinish!')) +
        '</div>' +
        '<div class="yt2" style="margin-bottom:14px">' +
        E(o.sub || '') +
        '</div>' +
        '<div class="yg3" style="width:100%">' +
        [
          ['🪙', 'coin', o.coins != null ? '+' + (o.coins || 0) : '+' + n, 'gold'],
          ['🔥', 'seriya', String(st), 'coral'],
          ['🏆', 'o‘rin', place ? '#' + place : '—', 'violet'],
        ]
          .map(
            ([e, l, v, c], i) =>
              '<div class="ycard yst" style="--i:' +
              (i + 2) +
              ';padding:12px 8px;text-align:center"><div style="display:flex;justify-content:center;margin-bottom:6px">' +
              tile(e, c, 'sm') +
              '</div><div class="dsp" style="font-size:22px;font-weight:800">' +
              (/^[+#]?\d+$/.test(v) ? (v[0] === '+' || v[0] === '#' ? v[0] : '') + cnt(+v.replace(/\D/g, '')) : v) +
              '</div><div class="yt2" style="font-size:11.5px">' +
              l +
              '</div></div>',
          )
          .join('') +
        '</div>' +
        (o.cliff
          ? '<div class="ycard yserial yst" style="--i:5;width:100%;text-align:left"><div class="yt2" style="font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase">⏭ Davomi ertaga · 09:00</div><div class="notr" style="font-weight:700;line-height:1.45;margin-top:6px">' +
            E(o.cliff) +
            '</div></div>'
          : '') +
        (rk
          ? '<button class="ycard ypr yst" style="--i:6;width:100%;display:flex;align-items:center;gap:12px;text-align:left;background:linear-gradient(135deg,rgba(255,213,110,.25),rgba(245,122,93,.1));border-color:rgba(233,163,27,.45)" onclick="yGo(\'stat\')">' +
            medal(rk.k, 38) +
            '<span class="ycol"><span class="yt1" style="display:block">' +
            E(rn(rk.name)) +
            ' liga · ' +
            fmt(rk.xp) +
            ' XP</span><span class="yt2">' +
            (rk.next ? '«' + E(rn(rk.next.name)) + '» gacha ' + fmt(rk.next.at - rk.xp) + ' XP' : 'Eng yuqori liga') +
            '</span></span>' +
            chev +
            '</button>'
          : '') +
        '<div style="min-height:8px;flex:1"></div><div class="yrow" style="gap:8px;width:100%;margin-bottom:10px"><button class="ybtn gh" style="flex:1" onclick="yStory()">📤 Story’ga</button><button class="ybtn" style="flex:1.3;height:50px" onclick="yClose()">Yakunlash</button></div><button class="ybtn gh w" onclick="yGo(\'home\')">Bosh sahifaga</button></div>',
    );
    after(L);
    if (n) {
      confetti();
      hap('success');
    }
    pmGood(L, !o.noPm && n === Z.length && Z.length >= 5);
  }
  window.yGo = v => {
    yClose();
    go(v);
  };

  /* ---------- Xato kitobi ---------- */
  window.yXk = async () => {
    hap('light');
    let r;
    try {
      r = await yApi({ a: 'xk.due', n: 10 });
    } catch (e) {}
    if (!r || !r.ok) return toast('Internet aloqasi yo‘q — qayta urining');
    if (!r.qs.length)
      return sheet(
        '<h2 class="noic" style="margin:0 0 6px">📕 Xato kitobi</h2><div class="dim" style="font-size:14px;line-height:1.55">Bugun takrorlanadigan savol yo‘q. Kitobda: <b>' +
          (r.total || 0) +
          '</b> ta savol. Xato qilgan savolingiz 1, 3 va 7 kundan keyin qayta so‘raladi — to‘g‘ri topsangiz, kitobdan chiqadi.</div>',
      );
    const out = [];
    quiz({
      kind: 'xk',
      title: 'Xato kitobi',
      qs: r.qs,
      onAns: (i, j, ok) => {
        out.push({ id: r.qs[i].id, ok: ok ? 1 : 0 });
      },
      end: async () => {
        let x = null;
        try {
          x = await yApi({ a: 'xk.ans', res: out });
        } catch (e) {}
        result({
          chip: '📕 Xato kitobi',
          coins: null,
          sub:
            x && x.ok
              ? 'Kitobda qoldi: ' + x.total + ' ta · bugun yana ' + x.due + ' ta'
              : 'Natija saqlanmadi — internetni tekshiring',
        });
        afterQuiz();
      },
    });
  };
  // mijozda baholanadigan mashqlar (bosqich, Blits/Aqlli mashq, DHN rejimlari) — har javob «Xato kitobi»ga (docs/API-v33-S1.md: xk.ans)
  const XKB = [];
  let XKT = 0;
  function xkPush(id, ok) {
    if (!id || !auth() || (typeof KO !== 'undefined' && KO)) return;
    XKB.push({ id: String(id), ok: ok ? 1 : 0 });
    clearTimeout(XKT);
    XKT = setTimeout(xkFlush, XKB.length >= 20 ? 0 : 6000);
  }
  function xkFlush() {
    if (!XKB.length) return;
    const res = XKB.splice(0, 80);
    yApi({ a: 'xk.ans', res }).catch(() => {});
  }
  window.xkPush = xkPush;
  addEventListener('visibilitychange', () => {
    if (document.hidden) xkFlush();
  });
  function xkHooks() {
    const w = (n, f) => {
      const o = window[n];
      if (typeof o !== 'function' || o._y) return;
      const g = function () {
        return f.call(this, o, arguments);
      };
      g._y = 1;
      window[n] = g;
    };
    w('answer', function (o, a) {
      const g = typeof G !== 'undefined' && G,
        qq = g && !g.over && typeof q === 'function' ? q() : null,
        c0 = g && g.combo,
        m0 = g && g.mistakes;
      const r = o.apply(this, a);
      try {
        if (qq && qq.id && (g.combo !== c0 || g.mistakes !== m0)) xkPush(qq.id, g.combo > c0);
      } catch (e) {}
      return r;
    });
    w('modeAns', function (o, a) {
      const m = typeof MD !== 'undefined' && MD,
        qq = m && m.qs[m.i],
        was = qq && qq._a;
      const r = o.apply(this, a);
      try {
        if (qq && was === undefined && qq._a !== undefined) xkPush(qq.id, qq._a === qq.c);
      } catch (e) {}
      return r;
    });
    w('dhAns', function (o, a) {
      const d = typeof DH !== 'undefined' && DH,
        i = d && d.i,
        qq = d && d.qs[i],
        was = d && d.a[i];
      const r = o.apply(this, a);
      try {
        if (qq && was === undefined && d.a[i] !== undefined) xkPush(qq.id, d.a[i] === qq.c);
      } catch (e) {}
      return r;
    });
  }

  /* ---------- Kunlik serial ---------- */
  window.ySer = async ep => {
    hap('light');
    let r;
    try {
      r = await yApi({ a: 'ser.get', ep: ep || undefined });
    } catch (e) {}
    if (r && r.err === 'locked') {
      const t = new Date((r.nextAt || 0) + H5);
      return toast('Yangi qism ertaga ' + String(t.getUTCHours()).padStart(2, '0') + ':00 da ochiladi');
    }
    if (!r || !r.ok) return toast('Internet aloqasi yo‘q — qayta urining');
    const info = r.info || {};
    layer(
      '<div class="yqtop"><button class="yqx" onclick="yClose()">✕</button><div class="ycol"><div class="yt2" style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase">📺 Kunlik serial</div><div class="dsp" style="font-size:19px;font-weight:800">' +
        E(info.n) +
        ' · ' +
        r.ep +
        '-qism</div></div></div>' +
        '<div class="yqbody"><div class="yvin" style="--dir:1"><div class="ycard yserial yst" style="text-align:center;padding:26px 16px"><div style="font-size:64px;line-height:1">' +
        E(info.e || '🕵️') +
        '</div><div class="dsp" style="font-size:26px;font-weight:800;margin-top:10px">«<span class="notr">' +
        E(r.t) +
        '</span>»</div><div class="yt2">' +
        r.ep +
        '-qism · ' +
        r.qs.length +
        ' savol · 4 daqiqa</div></div>' +
        (r.s || [])
          .map((p, i) => '<p class="ystory-p yst notr" style="--i:' + (i + 1) + '">' + E(p) + '</p>')
          .join('') +
        (r.done
          ? '<div class="ycard yst" style="--i:5"><div class="yt1">✓ Bu qism yechilgan · ' +
            r.right +
            '/' +
            r.qs.length +
            '</div><div class="yt2 notr" style="margin-top:6px">' +
            E(r.cliff || '') +
            '</div></div>'
          : '') +
        '<button class="ybtn w yst" style="--i:6;height:52px;margin-top:6px" onclick="ySerGo()">' +
        (r.done ? 'Qayta yechish' : 'Tergovni boshlash') +
        ' · ' +
        r.qs.length +
        ' savol ▶</button></div></div>',
    );
    ySer.r = r;
  };
  window.ySerGo = () => {
    const r = ySer.r;
    if (!r) return;
    const ans = [];
    quiz({
      kind: 'ser',
      title: 'Kunlik serial',
      qs: r.qs,
      onAns: (i, j) => {
        ans[i] = j;
      },
      end: async () => {
        let x = null;
        try {
          x = await yApi({ a: 'ser.done', ep: r.ep, ans });
        } catch (e) {}
        result({
          chip: '📺 ' + ((r.info || {}).n || 'Serial') + ' · ' + r.ep + '-qism',
          coins: x && x.ok ? x.coins : null,
          cliff: (x && x.cliff) || r.cliff,
          sub: x && x.dup ? 'Bu qism avval yechilgan — natija hisoblanmadi' : 'Tergov davom etadi…',
        });
        afterQuiz();
      },
    });
  };

  /* 13.10 (QARORLAR-QUIZ-NURPAY 38): Kun testi — yarim oyna (cSheet) emas, serial kabi to'liq ekran */
  window.dailyOpen = async () => {
    hap('light');
    let r;
    try {
      r = await api(Object.assign({ a: 'kun.get' }, cId() || { gr: ME && ME.gr }));
    } catch (e) {}
    if (!r || !r.ok) return toast('Internet aloqasi yo‘q — qayta urining');
    quiz({
      kind: 'kun',
      title: '📝 Kun testi',
      qs: r.qs,
      end: async () => {
        const ok = Q.res.filter(x => x === 1).length;
        let x = null,
          sub = r.done ? 'Bugungi Kun testi avval hisoblangan' : '';
        if (cId() && !r.done) {
          try {
            x = await api(Object.assign({ a: 'kun.done', ok }, cId()));
          } catch (e) {}
          if (x && x.ok) {
            sv('kd_' + tkDay(), 1);
            if (typeof CST !== 'undefined' && CST) {
              CST.kd = 1;
              CST.day = tkDay();
              if (!x.dup) {
                CST.today = x.today;
                CST.streak = x.streak;
              }
            }
            if (!x.dup) sub = 'Bugun: ' + x.today + '/10 savol · seriya ' + x.streak + ' 🔥';
          }
        } else if (r.done) sv('kd_' + tkDay(), 1);
        result({ chip: '📝 Kun testi', sub });
        afterQuiz();
      },
    });
  };

  /* 13.10 (QARORLAR-QUIZ-NURPAY 62–65, 109–110): ⚡ Bo'ron, 🔗 Juftlash, 🗂 Tasnif — Tayyorlov o'yinlari (g31.start → yOyin) */
  const PJC2 = ['#f1c65a', '#d3d0cc', '#a5a198', '#ff8fa3', '#46e6a2', '#ffa45b'];
  const OYG = (window.OYG = {}),
    yShuf = a =>
      a
        .map(x => [Math.random(), x])
        .sort((p, q) => p[0] - q[0])
        .map(x => x[1]);
  function oyEnd(id, title, n, ok, sub) {
    let r = null;
    api(Object.assign({ a: 'g31.finish', id, n, ok }, cId()), 12000, 0, true)
      .then(x => {
        r = x;
      })
      .catch(() => {});
    layer(
      '<div class="yres yvin" style="--dir:1"><span class="ychip ac" style="margin-bottom:14px">' +
        E(title) +
        '</span><div class="dsp" style="font-size:64px;font-weight:800">' +
        ok +
        '<span style="font-size:28px;opacity:.5"> / ' +
        n +
        '</span></div><div class="dsp" style="font-size:24px;font-weight:800;margin:6px 0">' +
        (ok === n ? 'Mukammal!' : ok >= n * 0.6 ? 'Zo‘r natija!' : 'Yaxshi urinish!') +
        '</div><div class="yt2" style="margin-bottom:14px;text-align:center">' +
        E(sub || '') +
        '</div><button class="ybtn w" style="height:50px" onclick="yClose()">Yopish</button></div>',
    );
    if (ok === n && n) confetti();
  }
  window.yOyin = (id, r) => {
    OYG.id = id;
    OYG.r = r;
    if (id === 'boron') return yBoron(r);
    if (id === 'juft') return yJuft(r);
    if (id === 'tasnif') return yTasnif(r);
  };
  function yBoron(r) {
    const B = (OYG.b = { i: 0, ok: 0, combo: 0, qs: r.qs || [], sec: r.sec || 8 });
    bShow();
  }
  function bShow() {
    const B = OYG.b,
      q = B.qs[B.i];
    clearInterval(B.tm);
    if (!q) return oyEnd('boron', '⚡ Bo‘ron', B.qs.length, B.ok, 'Ketma-ket to‘g‘ri javoblar — combo');
    B.lock = 0;
    layer(
      '<div class="yqtop"><button class="yqx" onclick="clearInterval(OYG.b.tm);yClose()">✕</button><div class="ycol"><span class="ychip ac">⚡ Bo‘ron</span></div><b class="dsp" style="font-size:15px">' +
        (B.i + 1) +
        '/' +
        B.qs.length +
        '</b></div>' +
        '<div class="yqbody"><div class="yvin" style="--dir:1;text-align:center"><div class="bt-ring"><b id="bt">' +
        B.sec +
        '</b><small>soniya</small></div>' +
        (B.combo > 1
          ? '<span class="combo">🔥 combo x' + B.combo + '</span>'
          : '<span class="yt2" style="font-size:12px">ketma-ket to‘g‘ri — combo</span>') +
        '<div class="yqcase notr" style="font-size:19px;margin:14px 0 18px">' +
        E(q.q) +
        '</div>' +
        q.o
          .map(
            (x, k) =>
              '<button class="yopt yst" style="--i:' +
              (k + 1) +
              '" onclick="bPick(' +
              k +
              ')"><span class="k">' +
              'ABC'[k] +
              '</span><span class="notr">' +
              E(x) +
              '</span></button>',
          )
          .join('') +
        '</div></div>',
    );
    let l = B.sec;
    B.tm = setInterval(() => {
      l--;
      const e = $('bt');
      if (e) e.textContent = l;
      if (l <= 0) {
        clearInterval(B.tm);
        bPick(-1);
      }
    }, 1000);
  }
  window.bPick = k => {
    const B = OYG.b,
      q = B.qs[B.i];
    if (B.lock) return;
    B.lock = 1;
    clearInterval(B.tm);
    const ok = k === q.c;
    $('yL')
      .querySelectorAll('.yopt')
      .forEach((o, j) => {
        o.onclick = null;
        o.classList.add(j === q.c ? 'ok' : j === k ? 'bad' : 'dim');
      });
    if (ok) {
      B.ok++;
      B.combo++;
      hap('success');
    } else {
      B.combo = 0;
      hap('error');
    }
    setTimeout(() => {
      B.i++;
      bShow();
    }, 650);
  };
  function yTasnif(r) {
    const s = r.set;
    if (!s) return toast('Hozircha to‘plam yo‘q');
    OYG.t = { i: 0, ok: 0, s };
    tShow();
  }
  function tShow() {
    const T = OYG.t,
      c = T.s.cards[T.i];
    if (!c) return oyEnd('tasnif', '🗂 Tasnif', T.s.cards.length, T.ok, 'Har vaziyatni to‘g‘ri toifaga ajratish');
    T.lock = 0;
    layer(
      '<div class="yqtop"><button class="yqx" onclick="yClose()">✕</button><div class="yqdots">' +
        T.s.cards.map((_, k) => '<i class="' + (k < T.i ? 'ok' : k === T.i ? 'cur' : '') + '"></i>').join('') +
        '</div><b class="dsp" style="font-size:15px">' +
        (T.i + 1) +
        '/' +
        T.s.cards.length +
        '</b></div>' +
        '<div class="yqbody"><div class="yvin" style="--dir:1"><span class="ychip ac">🗂 Tasnif</span><div class="yt2" style="font-weight:800;margin:8px 0 10px">' +
        E(T.s.title) +
        '</div><div class="ycard tcard notr">' +
        E(c.t) +
        '</div><div class="tcats">' +
        T.s.cats
          .map(
            (x, k) =>
              '<button class="yopt yst" style="--i:' +
              (k + 1) +
              '" onclick="tPick(' +
              k +
              ')"><span class="notr">' +
              E(x) +
              '</span></button>',
          )
          .join('') +
        '</div><div id="yExp"></div></div></div>',
    );
  }
  window.tPick = k => {
    const T = OYG.t,
      c = T.s.cards[T.i];
    if (T.lock) return;
    T.lock = 1;
    const ok = k === c.c;
    if (ok) T.ok++;
    hap(ok ? 'success' : 'error');
    $('yL')
      .querySelectorAll('.tcats .yopt')
      .forEach((o, j) => {
        o.onclick = null;
        o.classList.add(j === c.c ? 'ok' : j === k ? 'bad' : 'dim');
      });
    $('yExp').innerHTML =
      '<div class="yexp"><b style="color:' +
      (ok ? 'var(--y-ok)' : 'var(--y-bad)') +
      '">' +
      (ok ? '✅ To‘g‘ri!' : '💡 To‘g‘ri toifa: ' + E(T.s.cats[c.c])) +
      '</b><div class="notr" style="font-size:14px;line-height:1.5;color:var(--y-tx2);font-weight:600;margin-top:4px">' +
      E(c.e || '') +
      '</div>' +
      (c.s
        ? '<div class="src">📚 Manba: JK ' +
          E(
            String(c.s)
              .replace(/^(\d+):(\d+)$/, '$1-m. $2-q.')
              .replace(/^(\d+)$/, '$1-m.'),
          ) +
          '</div>'
        : '') +
      '</div><button class="ybtn w" style="margin-top:12px;height:50px" onclick="OYG.t.i++;tShow()">' +
      (T.i < T.s.cards.length - 1 ? 'Keyingi →' : 'Natija') +
      '</button>';
  };
  function yJuft(r) {
    OYG.j = { k: 0, ok: 0, tot: 0, sets: r.sets || [] };
    jDraw();
  }
  function jDraw() {
    const S = OYG.j,
      s = S.sets[S.k];
    if (!s) return oyEnd('juft', '🔗 Juftlash', S.tot, S.ok, 'To‘g‘ri topilgan juftlar');
    S.R = yShuf(s.p.map((_, i) => i));
    S.pa = Array(s.p.length).fill(null);
    S.cur = 0;
    S.done = 0;
    layer(
      '<div class="yqtop"><button class="yqx" onclick="yClose()">✕</button><div class="yqdots">' +
        S.sets.map((_, i) => '<i class="' + (i < S.k ? 'ok' : i === S.k ? 'cur' : '') + '"></i>').join('') +
        '</div><b class="dsp" style="font-size:15px">' +
        (S.k + 1) +
        '/' +
        S.sets.length +
        '</b></div><div class="yqbody"><div class="yvin"><span class="ychip ac">🔗 Juftlash</span><div class="yqcase">' +
        E(s.t) +
        '</div>' +
        '<div class="yt2" style="font-size:12.5px;margin:-6px 0 8px">Chapdagi bandni bosing, so‘ng unga mos o‘ngdagi bandni bosing</div><div class="pjG"><div>' +
        s.p
          .map(
            (x, i) =>
              '<button class="ypj pjl" data-pl="' +
              i +
              '"><span class="pjn"></span><span class="notr">' +
              E(x[0]) +
              '</span></button>',
          )
          .join('') +
        '</div><div>' +
        S.R.map(
          r =>
            '<button class="ypj pjr" data-pk="' +
            r +
            '"><span class="pjn"></span><span class="notr">' +
            E(s.p[r][1]) +
            '</span></button>',
        ).join('') +
        '</div></div><div class="yt2" id="pjCnt" style="text-align:center;font-size:12.5px;margin-top:6px"></div><div id="yExp"><button class="ybtn w" style="margin-top:10px;height:50px" onclick="jSend()">Javobni yuborish</button></div></div></div>',
    );
    const L = $('yL');
    L.querySelectorAll('.pjl').forEach(b => {
      b.onclick = () => {
        if (S.done) return;
        S.cur = +b.dataset.pl;
        jPaint();
      };
    });
    L.querySelectorAll('.pjr').forEach(b => {
      b.onclick = () => {
        if (S.done) return;
        const k = +b.dataset.pk,
          j = S.pa.indexOf(k);
        if (S.cur == null) {
          if (j >= 0) {
            S.pa[j] = null;
            S.cur = j;
          }
        } else {
          if (j >= 0) S.pa[j] = null;
          S.pa[S.cur] = k;
          const nx = S.pa.findIndex(x => x === null);
          S.cur = nx >= 0 ? nx : null;
        }
        hap('light');
        jPaint();
      };
    });
    jPaint();
  }
  function jPaint(res) {
    const S = OYG.j,
      pa = S.pa,
      L = $('yL');
    L.querySelectorAll('.pjl').forEach(b => {
      const i = +b.dataset.pl,
        on = pa[i] != null;
      b.style.setProperty('--pc', PJC2[i % PJC.length]);
      b.classList.toggle('on', on);
      b.classList.toggle('cur', !res && S.cur === i);
      b.querySelector('.pjn').textContent = on ? i + 1 : '';
      if (res) {
        b.classList.toggle('ok', res[i] === 1);
        b.classList.toggle('bad', res[i] === 0);
      }
    });
    L.querySelectorAll('.pjr').forEach(b => {
      const k = +b.dataset.pk,
        i = pa.indexOf(k);
      b.classList.toggle('on', i >= 0);
      if (i >= 0) b.style.setProperty('--pc', PJC2[i % PJC.length]);
      b.querySelector('.pjn').textContent = i >= 0 ? i + 1 : '';
    });
    const c = $('pjCnt');
    if (c && !res) c.textContent = pa.filter(x => x != null).length + ' / ' + pa.length + ' juft';
  }
  window.jSend = () => {
    const S = OYG.j;
    if (S.pa.some(x => x === null)) {
      const c = $('pjCnt');
      if (c) c.textContent = 'Avval hamma juftni belgilang';
      hap('error');
      return;
    }
    S.done = 1;
    const res = S.pa.map((k, i) => (k === i ? 1 : 0)),
      n = res.filter(Boolean).length;
    S.ok += n;
    S.tot += res.length;
    jPaint(res);
    hap(n === res.length ? 'success' : 'error');
    const s = S.sets[S.k];
    $('pjCnt').innerHTML =
      '<b style="color:' +
      (n === res.length ? 'var(--y-ok)' : 'var(--y-bad)') +
      '">' +
      n +
      ' / ' +
      res.length +
      ' to‘g‘ri</b>' +
      (n < res.length
        ? '<div style="margin-top:6px;text-align:left">' +
          s.p.map((x, i) => (res[i] ? '' : '<div>✗ ' + E(x[0]) + ' → <b>' + E(x[1]) + '</b></div>')).join('') +
          '</div>'
        : '');
    $('yExp').innerHTML =
      '<button class="ybtn w" style="margin-top:12px;height:50px" onclick="OYG.j.k++;jDraw()">' +
      (S.k < S.sets.length - 1 ? 'Keyingi to‘plam →' : 'Natija') +
      '</button>';
  };

  /* ---------- juft seriya ---------- */
  window.yPair = async () => {
    hap('light');
    const p = H && H.pair;
    if (p)
      return sheet(
        '<h2 class="noic" style="margin:0 0 6px">🔥 Juft seriya · ' +
          (p.n || 0) +
          ' kun</h2><div class="dim" style="font-size:14px;line-height:1.55;margin-bottom:12px">Siz va <b>' +
          E(p.name) +
          '</b> har kuni Bugungi vazifani bajarsangiz — seriya o‘sadi. Biringiz bajarmasa, ikkalangizda uziladi (muzlatish himoya qiladi).</div>' +
          '<div class="card glass" style="font-size:14px">Bugun: siz ' +
          (p.me ? '✓' : '⏳') +
          ' · ' +
          E(p.name) +
          ' ' +
          (p.them ? '✓' : '⏳') +
          '</div><button class="btn ghost mt" onclick="yPairLeave()">Juftlikni bekor qilish</button>',
      );
    let r;
    try {
      r = await yApi({ a: 'pair.invite' });
    } catch (e) {}
    if (!r || !r.ok) return toast(r && r.err === 'paired' ? 'Siz allaqachon juftlikdasiz' : 'Internet aloqasi yo‘q');
    sheet(
      '<h2 class="noic" style="margin:0 0 6px">🤝 Do‘st bilan juft seriya</h2><div class="dim" style="font-size:14px;line-height:1.55;margin-bottom:12px">Havolani do‘stingizga yuboring. U ochishi bilan juftlik boshlanadi: har kuni ikkalangiz ham Bugungi vazifani bajarasiz.</div>' +
        '<div class="card glass" style="font-size:13px;word-break:break-all">' +
        E(r.url) +
        '</div><button class="btn mt" onclick="shareLink(\'' +
        E(r.url) +
        "','Keling, Doyse da juft seriya qilamiz — har kuni 10 ta savol 🔥')\">📤 Do‘stga yuborish</button>",
    );
  };
  window.yPairLeave = async () => {
    if (
      !(await xConfirm('Juft seriyani bekor qilasizmi? Ikkalangizda ham tugaydi.', {
        ok: 'Bekor qilish',
        no: 'Qolish',
        danger: 1,
      }))
    )
      return;
    try {
      await yApi({ a: 'pair.leave' });
    } catch (e) {}
    try {
      closeSheet();
    } catch (e) {}
    H && (H.pair = null);
    yRepaint();
    yLoad();
  };
  async function pairJoin() {
    let sp = '';
    try {
      sp =
        new URLSearchParams(location.search).get('sp') ||
        (TGW && TGW.initDataUnsafe && TGW.initDataUnsafe.start_param) ||
        '';
    } catch (e) {}
    if (!/^pair_[a-z0-9]{4,12}$/.test(sp) || ld('pj_' + sp, 0) || !auth() || (typeof KO !== 'undefined' && KO)) return;
    sv('pj_' + sp, 1);
    let r;
    try {
      r = await yApi({ a: 'pair.join', code: sp });
    } catch (e) {
      return;
    }
    if (r && r.ok) {
      toast('🔥 ' + (r.with || 'Do‘stingiz') + ' bilan juft seriya boshlandi!');
      hap('success');
      yLoad();
    } else if (r)
      toast(
        {
          self: 'Bu sizning havolangiz — do‘stingizga yuboring',
          paired: 'Siz allaqachon juftlikdasiz',
          taken: 'Do‘stingiz boshqa juftlikda',
          code: 'Havola eskirgan',
        }[r.err] || 'Juftlik bo‘lmadi',
      );
  }

  /* ---------- haftalik reyting (Bosh → «#N» kartasi) ---------- */
  function monLeft() {
    const t = Date.now() + H5,
      d = new Date(t),
      back = (d.getUTCDay() + 6) % 7,
      mon = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - back * DAY + 7 * DAY;
    return mon - t;
  }
  const cd = ms => {
    const s = Math.max(0, (ms / 1000) | 0),
      p = n => String(n).padStart(2, '0');
    return ((s / 86400) | 0) + ' k ' + p(((s % 86400) / 3600) | 0) + ':' + p(((s % 3600) / 60) | 0) + ':' + p(s % 60);
  };
  setInterval(() => {
    document.querySelectorAll('[data-ycd]').forEach(e => {
      e.textContent = cd(monLeft());
    });
    document.querySelectorAll('[data-ysz]').forEach(e => {
      const s = H && H.sud;
      if (s) e.textContent = Date.now() >= s.open ? 'Hozir jonli' : cd(s.open - Date.now());
    });
  }, 1000);
  window.yRank = async sc => {
    hap('light');
    sc = sc || '';
    const sg = ME && ME.sgr;
    const L = layer(
      '<div class="yqtop"><button class="yqx" onclick="yClose()">✕</button><div class="ycol"><div class="dsp" style="font-size:21px;font-weight:800">Haftalik reyting</div><div class="yt2">Tugashiga <b data-ycd>' +
        cd(monLeft()) +
        '</b></div></div><span class="ychip ac">' +
        fanIc() +
        ' ' +
        E(fanSh()) +
        '</span></div>' +
        (sg
          ? '<div style="padding:0 16px"><div class="yseg"><div class="th" style="width:calc((100% - 6px)/2);transform:translateX(' +
            (sc ? 100 : 0) +
            '%)"></div><button class="' +
            (sc ? '' : 'on') +
            '" onclick="yRank()">Umumiy</button><button class="' +
            (sc ? 'on' : '') +
            '" onclick="yRank(\'gr\')">' +
            E(sg) +
            '-guruh</button></div></div>'
          : '') +
        '<div class="yqbody" id="yRk"><div class="yt2" style="text-align:center;margin-top:30px">Yuklanmoqda…</div></div>',
    );
    let r;
    try {
      r = await api({ a: 'top', gr: sc === 'gr' ? sg : '' }, 10000, 0, true);
    } catch (e) {} // 12.11 28-poll: umumiy — bir odam bir qator, hamma fan
    const box = $('yRk');
    if (!box) return;
    const list = (r && r.list) || [];
    if (!list.length) {
      box.innerHTML =
        '<div class="yt2" style="text-align:center;margin-top:30px">Bu hafta hali natija yo‘q — birinchi bo‘ling!</div>';
      return;
    }
    const cb = yCB(),
      me = String((ME && ME.name) || '').trim(),
      top = list.slice(0, 3),
      PC = [
        ['#C7C4BE', '#918C81'],
        ['#FFD978', '#E3920F'],
        ['#F2B38B', '#B8693A'],
      ],
      AC = ['blue', 'pink', 'violet'];
    const pod = [top[1], top[0], top[2]]
      .map((x, k) => {
        if (!x) return '<div></div>';
        const p = [2, 1, 3][k],
          h = [62, 84, 48][k],
          g = PC[[0, 1, 2][k]];
        const mm = String(x.name).trim() === me;
        return (
          '<div><div class="av" style="background:linear-gradient(140deg,' +
          T[AC[k]][0] +
          ',' +
          T[AC[k]][1] +
          ')' +
          (mm ? ';box-shadow:0 0 0 3px var(--ac),0 6px 14px -6px rgba(0,0,0,.4)' : '') +
          '">' +
          E(ini(x.name)) +
          '</div><div style="font-size:12px;font-weight:800;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' +
          (mm ? ';color:var(--c-text)' : '') +
          '">' +
          E(String(x.name).split(/\s+/)[1] || x.name) +
          (mm ? ' · siz' + cb : '') +
          '</div><div class="yt2" style="font-size:11px;margin-bottom:6px">' +
          fmt(x.p) +
          ' ball</div><div class="st2" style="height:' +
          h +
          'px;background:linear-gradient(' +
          g[0] +
          ',' +
          g[1] +
          ')">' +
          p +
          '</div></div>'
        );
      })
      .join('');
    box.innerHTML =
      '<div class="yvin"><div class="ycard yst" style="padding-bottom:0"><div class="ypod">' +
      pod +
      '</div></div><div class="ycard yst" style="--i:1;padding:6px 14px' +
      (list.length > 3 ? '' : ';display:none') +
      '">' +
      list
        .slice(3, 50)
        .map((x, i) => {
          const m = String(x.name).trim() === me;
          return (
            '<div class="yli' +
            (m ? ' yme' + (cb ? ' yprr ypfx' : '') : '') +
            '">' +
            (m && cb ? '<div class="yedge" aria-hidden="true"><i></i></div>' : '') +
            '<b style="width:22px;color:var(--x-mute)">' +
            (i + 4) +
            '</b><span class="yava" style="width:36px;height:36px;border-radius:12px;font-size:13px;' +
            (m ? '' : 'background:linear-gradient(140deg,' + T.slate[0] + ',' + T.slate[1] + ')') +
            '">' +
            E(ini(x.name)) +
            '</span><div class="ycol"><div class="yt1" style="font-size:14px">' +
            E(x.name) +
            (m ? ' · siz' + cb : '') +
            '</div>' +
            (x.gr && x.gr !== 'MEHMON' ? '<div class="yt2" style="font-size:11.5px">' + E(x.gr) + '-guruh</div>' : '') +
            '</div><b class="dsp">' +
            fmt(x.p) +
            '</b></div>'
          );
        })
        .join('') +
      '</div>' +
      '<div class="yt2 yst" style="--i:2;text-align:center;line-height:1.5">' +
      (() => {
        const k = list.findIndex(x => String(x.name).trim() === me) + 1;
        return k > 5
          ? 'Yana ' + (k - 5) + ' o‘rin ko‘tarilsangiz — top-5 🏅<br>'
          : k
            ? 'Siz top-5 dasiz — shu sur’atda davom eting 🏅<br>'
            : '';
      })() +
      'Ball — shu hafta to‘g‘ri javoblar. Dushanba 00:00 da yangilanadi.' +
      (sg
        ? '<br><a href="#" class="ylink" onclick="event.preventDefault();yClose();topOpen(\'liga\')">Jamoalar ligasi ›</a>'
        : '') +
      '</div></div>';
    after(box);
    pmFx(box);
  };

  /* ---------- MASHQ ---------- */
  let G3 = ld('g3l', null);
  function yMashq() {
    const host = $('mqTools');
    if (!host || !ME) return;
    let el = $('yM');
    if (!el) {
      el = document.createElement('div');
      el.id = 'yM';
      host.prepend(el);
    }
    const h = H || {},
      xk = h.xk || { total: 0, due: 0, by: [] },
      sim = h.sim || {},
      ar = isArena(),
      pr = prem(),
      by = d => ((xk.by || []).find(x => x.d === d) || {}).n || 0;
    const games = [];
    const SD = { yomgir: '60 soniya · 3 jon', zanjir: ar ? '3 qadamda tushuncha' : '3 qadamda kazus' };
    ((G3 && G3.games) || [])
      .filter(g => g.st === 'open')
      .forEach(g => {
        games.push([
          g.ic || '🎮',
          g.n,
          SD[g.id] || g.d || '',
          g.id === 'yomgir' ? 'coral' : 'violet',
          'open',
          1,
          "g31Play('" + E(g.id) + "')",
        ]);
      });
    if (!games.length)
      games.push(
        ['☄️', 'Atamalar yomg‘iri', '3 jon · tezlik oshadi', 'coral', 'open', 1, 'g31Open()'],
        ar
          ? ['🔗', 'Tushuncha zanjiri', '3 qadamda tushuncha', 'violet', 'open', 1, 'g31Open()']
          : ['🔗', 'Malakalash zanjiri', '3 qadamda kazus', 'violet', 'open', 1, 'g31Open()'],
      );
    games.push(
      ['⚔️', 'Duel', 'Do‘st bilan 10 savol', 'blue', 'open', 1, 'duelMenu()'],
      ['⚡', 'Blits', '10 savol · 30 soniyadan', 'gold', 'open', 0, ar ? "dhStart('b')" : "modeStart('b')", 1],
    ); // 11.10: duel.new — Premium; Blits — bepul kuniga 1
    ((G3 && G3.games) || [])
      .filter(g => g.st !== 'open')
      .forEach((g, i) => {
        games.push([
          g.ic || '🎮',
          g.n,
          g.at ? dDate(g.at) : 'Tez kunda',
          ['blue', 'slate', 'green', 'gold'][i % 4],
          'soon',
          0,
          "yBell('" + E(g.id) + "','" + E(g.n) + "')",
        ]);
      });
    let x =
      '<div class="ycar" style="margin-top:4px">' +
      games
        .map(
          ([e, n, d, c, s, p, fn, f1]) =>
            '<button class="ygc ypr ' +
            s +
            '" style="--a:' +
            T[c][0] +
            ';--b:' +
            T[c][1] +
            '" onclick="' +
            (p && !pr ? 'yPrem()' : fn) +
            '">' +
            (s === 'soon'
              ? '<span class="ylock" style="color:#fff">🔒 Tez kunda</span>'
              : p && !pr
                ? '<span class="ylock">⭐ Premium</span>'
                : f1 && !pr
                  ? '<span class="ylock">1/kun · ⭐ ∞</span>'
                  : '') +
            '<span class="ge">' +
            e +
            '</span><span class="gn">' +
            E(n) +
            '</span><span class="gd">' +
            E(d) +
            '</span></button>',
        )
        .join('') +
      '</div>';
    const ls = sim.last; // 13.10 (QARORLAR-QUIZ-NURPAY 101): Xato kitobi, Imtihon, Kartochka — «Mashq turlari» bilan bitta ro'yxatda, bir uslubda
    const tools = [
      [
        '📕',
        'Xato kitobi',
        'yXk()',
        'coral',
        0,
        xk.due ? '<span class="ychip bad" style="font-size:11px">' + xk.due + '</span>' : '',
      ],
      [
        '🎓',
        'Fan imtihoni',
        !pr && sim.left === 0 ? 'yPrem()' : 'ySim()',
        'blue',
        0,
        pr
          ? ls
            ? '<b style="font-size:12.5px;color:var(--y-ok)">' + ls.pct + '%</b>'
            : ''
          : '<span class="yplk">' + (sim.left === 0 ? '⭐ Premium' : '1/hafta · ⭐ ∞') + '</span>',
      ],
      [
        '🃏',
        'Kartochka',
        !pr ? 'yPrem()' : ar ? 'dhCardsPick()' : 'cardsOpen()',
        'violet',
        0,
        pr ? '' : '<span class="yplk">⭐ Premium</span>',
      ],
    ];
    const md = tools.concat(
      ar
        ? [['🧭', 'Diagnostika', "dhStart('d')", 'cyan', 1]]
        : [
            ['🧭', 'Diagnostika', "modeStart('d')", 'cyan', 1],
            ['🎯', 'Aqlli mashq', "modeStart('s')", 'green', 1],
            ['📋', 'Imtihon variantlari', "modeStart('v')", 'blue', 1],
            ['📝', 'Kun testi', 'dailyOpen()', 'gold'],
          ],
    ); // 13.10 (qaror 104): «Kunning ishi» — Kunlik serialga qo'shildi
    const ORD = [
      'Kun testi',
      'Xato kitobi',
      'Diagnostika',
      'Aqlli mashq',
      'Imtihon variantlari',
      'Fan imtihoni',
      'Kartochka',
    ]; // 13.10 (qaror 107): bepul → 1/kun bepul → Premium, o'rganish yo'li
    const lab = n =>
      pr
        ? ''
        : n === 'Kartochka'
          ? '⭐ Premium'
          : n === 'Fan imtihoni'
            ? sim.left === 0
              ? '⭐ Premium'
              : '1/hafta bepul · ⭐ ∞'
            : n === 'Xato kitobi'
              ? xk.due
                ? xk.due + ' ta takror'
                : ''
              : '';
    yMashq.md = md
      .slice()
      .sort((a, b) => ((ORD.indexOf(a[1]) + 99) % 99) - ((ORD.indexOf(b[1]) + 99) % 99))
      .map(([e, n, fn, c, f1]) => {
        const lim = !pr && (f1 || n === 'Fan imtihoni'),
          used = lim && (n === 'Fan imtihoni' ? sim.left === 0 : yFu(n, 0)),
          t = lab(n) || (f1 && !pr ? '1/kun bepul · ⭐ ∞' : '');
        return (
          '<div class="yhero ypr ymx" onclick="' +
          (lim ? "yFu('" + n + "',1);" : '') +
          fn +
          '"><div class="yrow" style="align-items:center"><div class="ycol"><div class="dsp" style="font-size:20px;font-weight:800;line-height:1.1">' +
          n +
          '</div>' +
          (t ? '<div class="ymix" style="margin:8px 0 0"><span>' + t + '</span></div>' : '') +
          '</div>' +
          '<span class="ymi">' +
          e +
          '</span></div>' +
          (lim ? '<div class="ymlim"><i style="width:' + (used ? 100 : 0) + '%"></i></div>' : '') +
          '</div>'
        );
      })
      .join(''); // 13.10 (qaror 108): ilova rangi — Bugungi vazifa kartasi uslubi (var(--grad)), shisha ikonka va chiplar
    x += '<div class="yh2 dsp">O‘yinlar</div><div id="o3m"></div>'; // 13.11 (12-poll 12): O'yinlar v3 — sayt dvigateli (o3mini.js)
    x += yMashq.md; // 13.10: Mashq turlari — Mavzulardan oldin (barcha fanlar)
    if (ar) x += '<div class="yh2 dsp">Mavzular</div>';
    paint(el, x);
    if (window.o3miniPaint) o3miniPaint();
    if (!G3 && !yMashq.ld) {
      yMashq.ld = 1;
      yApi({ a: 'g31.list' })
        .then(r => {
          if (r && r.ok) {
            G3 = r;
            sv('g3l', r);
            try {
              G3L = r;
            } catch (e) {}
            if (TAB === 'mashq') yMashq();
          }
        })
        .catch(() => {});
    } else if (G3)
      try {
        if (!G3L) G3L = G3;
      } catch (e) {}
  }
  // JH «Mavzular» (namuna): missiyalar — 3D plitka, JK moddalari, yulduzlar bo'yicha foiz; yopiqlari — ustoz seminarda ochadi
  function yPath() {
    const el = $('path');
    if (!el || isArena() || typeof MISSIONS === 'undefined') return;
    if (!yMashq.md) yMashq();
    const O = typeof OPEN !== 'undefined' ? OPEN : [],
      nOpen = MISSIONS.filter(m => O.includes(m.id)).length,
      C = ['teal', 'blue', 'violet', 'coral', 'gold', 'green', 'cyan', 'pink'];
    const rows = MISSIONS.map((m, i) => {
      const o = O.includes(m.id);
      let p = 0;
      if (o)
        try {
          const st = mStars(m.id);
          p = st.max
            ? Math.round((st.got * 100) / st.max)
            : Math.round(
                (Object.keys(PROG)
                  .filter(k => k.startsWith(m.id + '.'))
                  .reduce((a, k) => a + ((PROG[k] && PROG[k].stars) || 0), 0) *
                  100) /
                  15,
              );
        } catch (e) {} // bank yuklanmagan (bepul) bo'lsa — 5 bosqich × 3 yulduz
      return (
        '<div class="yli ypr" data-m="' +
        E(m.id) +
        '" style="' +
        (o ? '' : 'opacity:.55') +
        '">' +
        tile(m.ikon || '📘', o ? C[i % C.length] : 'slate', 'sm') +
        '<div class="ycol"><div class="yrow" style="gap:6px"><span class="yt1" style="font-size:14.5px;flex:1;min-width:0;line-height:1.25">' +
        E(m.nom) +
        '</span><b style="font-size:12.5px;color:' +
        (!o ? 'var(--x-mute)' : p >= 80 ? 'var(--y-ok)' : p ? 'var(--y-tx2)' : 'var(--x-mute)') +
        '">' +
        (o ? p + '%' : '🔒') +
        '</b></div>' +
        '<div class="ybar" style="margin-top:6px"><i data-w="' +
        p +
        '"></i></div></div></div>'
      );
    }).join('');
    el.classList.add('y0');
    paint(
      el,
      '<div class="yh2 dsp">Mavzular <small>' +
        nOpen +
        ' / ' +
        MISSIONS.length +
        '</small></div><div class="ycard" style="padding:6px 14px">' +
        rows +
        '</div>',
    );
    el.querySelectorAll('[data-m]').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.m;
        if (O.includes(id)) {
          hap('light');
          openSheet(id);
        } else {
          hap('warning');
          toast('Bu mavzuni ustoz seminarda ochadi');
        }
      };
    });
  }
  const dDate = t => {
    const d = new Date((typeof t === 'string' ? Date.parse(t) : t) + H5); // g31: at — 'YYYY-MM-DD'
    return d.getUTCDate() + '-' + OY[d.getUTCMonth()];
  };
  window.yBell = (id, n) => {
    sv('g3b_' + id, 1);
    hap('light');
    toast('🔔 «' + n + '» ochilganda xabar beramiz');
  };
  // #mqTools ni boshqa qatlam (DHN dhMashq) qayta yozsa — v33 qismi qayta qo'yiladi
  function mqGuard() {
    const m = $('mqTools');
    if (!m || m._y) return;
    m._y = 1;
    new MutationObserver(() => {
      if (!$('yM') && TAB === 'mashq') yMashq();
    }).observe(m, { childList: true });
  }

  /* ---------- Fan imtihoni ---------- */
  window.ySim = () => {
    hap('light');
    const s = (H && H.sim) || {};
    sheet(
      '<h2 class="noic" style="margin:0 0 6px">🎓 Fan imtihoni</h2><div class="dim" style="font-size:14px;line-height:1.55;margin-bottom:12px">50 savol · 60 daqiqa. Javoblar oxirida ochiladi, so‘ng baho prognozi: 86% dan — 5, 71% dan — 4, 56% dan — 3. ' +
        (s.left === -1
          ? 'Premium: cheksiz urinish.'
          : s.left === 0
            ? 'Bepul urinish shu haftaga ishlatilgan — Premium bilan cheksiz.'
            : 'Bepul tarifda haftasiga 1 marta.') +
        '</div>' +
        (s.left === 0
          ? '<button class="btn" onclick="closeSheet();yPrem()">⭐ Premium</button>'
          : '<button class="btn" onclick="closeSheet();ySimGo()">Boshlash ▶</button>'),
    );
  };
  window.ySimGo = async () => {
    let r;
    try {
      r = await yApi({ a: 'sim.start' }, 20000);
    } catch (e) {}
    if (r && r.err === 'limit') return yLimit(r);
    if (!r || !r.ok) return toast('Internet aloqasi yo‘q — qayta urining');
    const T0 = Date.now(),
      ends = Date.now() + r.min * 60e3;
    quiz({
      kind: 'sim',
      title: 'Imtihon',
      qs: r.qs,
      exam: 1,
      ends,
      left: () => Math.max(0, (ends - Date.now()) / (r.min * 60e3)),
      end: () => ySimEnd(1),
    });
    Q.tm = setInterval(tick, 1000);
  };
  function tick() {
    if (!Q || !Q.exam) return;
    const l = Math.max(0, Q.ends - Date.now()),
      e = $('yTm'),
      b = $('yTmr');
    if (e) e.textContent = Math.floor(l / 6e4) + ':' + String(Math.floor((l % 6e4) / 1e3)).padStart(2, '0');
    if (b) b.style.transform = 'scaleX(' + Q.left() + ')';
    if (!l && !Q.done) ySimEnd(1);
  }
  window.yNav2 = d => {
    if (!Q) return;
    if (d > 0 && Q.i >= Q.qs.length - 1) return ySimEnd();
    Q.i = Math.max(0, Math.min(Q.qs.length - 1, Q.i + d));
    showQ();
  };
  window.ySimEnd = async force => {
    if (!Q || Q.kind !== 'sim' || Q.done) return;
    const n = Q.ans.filter(x => x != null).length;
    if (
      !force &&
      !(await xConfirm('Imtihonni yakunlaysizmi? Javob berilgan: ' + n + ' / ' + Q.qs.length, {
        ok: 'Yakunlash',
        no: 'Davom etish',
      }))
    )
      return;
    Q.done = 1;
    clearInterval(Q.tm);
    const ans = Q.qs.map((_, i) => (Q.ans[i] == null ? null : Q.ans[i]));
    let r;
    for (let k = 0; k < 3 && !(r && r.ok); k++) {
      try {
        r = await yApi({ a: 'sim.finish', ans }, 20000);
      } catch (e) {}
    }
    if (!r || !r.ok) {
      Q.done = 0;
      return toast('Natija yuborilmadi — internetni tekshirib, «Yakunlash» ni qayta bosing');
    }
    Q.res = Q.qs.map((q, i) => {
      const v = (r.rev || [])[i];
      return v ? (v.a === v.c ? 1 : 0) : 0;
    });
    const per = Object.entries(r.per || {})
      .sort((a, b) => a[1][1] / a[1][0] - b[1][1] / b[1][0])
      .slice(0, 4);
    result({
      chip: '🎓 Fan imtihoni',
      grade: r.grade + ' · ' + r.gname,
      coins: null,
      sub: (r.late ? 'Vaqt tugagandan keyin yuborildi · ' : '') + 'Baho prognozi',
    });
    const box = $('yL').querySelector('.yres');
    if (box && per.length) {
      const d = document.createElement('div');
      d.className = 'ycard';
      d.style.cssText = 'width:100%;text-align:left';
      d.innerHTML =
        '<div class="yt1" style="margin-bottom:8px">Zaif mavzular</div>' +
        per
          .map(
            ([t, [nn, ok]]) =>
              '<div style="margin-bottom:8px"><div class="yrow" style="gap:6px"><span class="yt2 ycol" style="color:var(--x-ink)">' +
              E(tpName(t)) +
              '</span><b style="font-size:12.5px">' +
              ok +
              '/' +
              nn +
              '</b></div><div class="ybar" style="margin-top:4px"><i data-w="' +
              Math.round((ok * 100) / nn) +
              '"></i></div></div>',
          )
          .join('');
      box.insertBefore(d, box.querySelector('.ycard.ypr') || null);
      after(box);
    }
    afterQuiz();
  };

  /* ---------- Doyse: bitta lenta ---------- */
  const CTF = {
    klassik: ['📝', 'Klassik', '20 ta test savoli'],
    tasnif: ['🗂', 'Tasnif marafoni', '20 ta holatni toifaga ajrating'],
    aralash: ['⚔️', 'Aralash duel', 'test + tasnif + juftlash'],
  };
  function yDoy() {
    const el = $('doy');
    if (!el) return;
    let N = null;
    try {
      N = V3N || ld('v3news', null);
    } catch (e) {
      N = ld('v3news', null);
    }
    const L = (N && N.list) || [],
      seen = new Set(ld('v3seen', [])),
      sud = (H && H.sud) || null,
      place = (typeof CST !== 'undefined' && CST && CST.place) || 0,
      f = CTF[(sud && sud.fmt) || 'klassik'] || CTF.klassik,
      rem = sud && ld('sudRem_' + sud.cid, 0);
    if (!yDoy.ck && !yChnOk() && !(typeof KO !== 'undefined' && KO && !KO.name)) {
      yDoy.ck = 1;
      yChnCheck().then(ok => {
        if (ok && TAB === 'doy') yDoy();
      });
    }
    let x =
      '<div class="yh2 dsp">Doyse</div>' +
      (yChnOk()
        ? ''
        : '<div class="ycard yrow ypr" style="gap:10px;padding:10px 12px;align-items:center" onclick="yGate(()=>yDoy(),\'b\')"><span class="ytile sm" style="--a:#A4A097;--b:#514E47"><span>📢</span></span><div class="ycol yt1" style="font-size:13.5px">Sulton Juraev | Huquq · AI</div><span class="ybtn s lg-b">A’zo bo‘lish</span></div>') +
      '<div class="yhero ypr" style="padding:16px" onclick="yRank()"><div class="yrow"><div class="ycol">' +
      fanbar() +
      '<div class="yt2" style="font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase">Haftalik reyting</div><div class="dsp" style="font-size:22px;font-weight:800;margin:3px 0">' +
      E(fanNm()) +
      '</div><div class="yt2">Tugashiga <b data-ycd style="color:#fff;font-variant-numeric:tabular-nums">' +
      cd(monLeft()) +
      '</b></div></div>' +
      '<div style="text-align:center"><div class="dsp" style="font-size:34px;font-weight:800">' +
      (place ? '#' + cnt(place) : '—') +
      '</div><div class="yt2" style="font-size:11px">sizning o‘rningiz</div></div></div></div>';
    if (sud)
      x +=
        '<div class="ycard ysud ypr" onclick="contestOpen()"><div class="yt2" style="font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase">⚖️ Sud zali · haftalik musobaqa</div>' +
        '<div class="dsp" style="font-size:23px;font-weight:800;margin:4px 0 2px;color:#FFD98A">' +
        (sud.live ? 'Hozir jonli!' : 'Yakshanba, 20:00') +
        '</div>' +
        '<div style="font-weight:600;font-size:13.5px;line-height:1.45;opacity:.9">Bu hafta: ' +
        f[0] +
        ' «' +
        f[1] +
        '» — ' +
        f[2] +
        '. 16 daqiqa. Sovrin: TOP-10 ga coin.</div>' +
        '<div class="yrow" style="margin-top:12px"><span class="ychip" style="background:rgba(255,255,255,.1);color:#FFD98A;border:0">⏳ <b data-ysz style="font-variant-numeric:tabular-nums">' +
        (sud.live ? 'Hozir jonli' : cd(sud.open - Date.now())) +
        '</b></span><span class="ycol"></span>' +
        (sud.live
          ? '<span class="ybtn s lg-b gold">Qatnashish ▶</span>'
          : '<button class="ybtn s lg-b gold" onclick="event.stopPropagation();ySudRem(this)">' +
            (rem ? '✓ Eslatiladi' : '🔔 Eslatma') +
            '</button>') +
        '</div></div>';
    const nn = L.filter(n => !n.car && !seen.has(n.id)).length;
    x +=
      '<div class="yh2 dsp" style="font-size:15px">Yangiliklar' +
      (nn ? '<small style="color:var(--y-bad)">' + nn + ' yangi</small>' : '') +
      '</div>';
    const cl = ['gold', 'coral', 'teal', 'blue', 'violet', 'green'];
    x +=
      L.map(
        (n, i) =>
          '<div class="ycard' +
          (n.go ? ' ypr' : '') +
          '"' +
          (n.go ? ' onclick="v3Act(\'' + E(n.go) + '\')"' : '') +
          '><div class="yrow" style="align-items:flex-start">' +
          tile(E(n.ic || '📰'), cl[i % cl.length]) +
          '<div class="ycol"><div class="yrow" style="gap:6px">' +
          (n.tag ? '<span class="ychip" style="padding:2px 8px;font-size:10.5px">' + E(n.tag) + '</span>' : '') +
          (seen.has(n.id) ? '' : '<span class="ychip bad" style="padding:2px 8px;font-size:10.5px">yangi</span>') +
          '<span class="ycol"></span><span class="yt2" style="font-size:11px">' +
          (typeof v3Ago === 'function' ? v3Ago(n.ts) : '') +
          '</span></div>' +
          '<div class="yt1" style="margin:6px 0 3px">' +
          E(n.t) +
          '</div>' +
          (n.d ? '<div class="yt2" style="line-height:1.45">' + E(n.d) + '</div>' : '') +
          '</div></div></div>',
      ).join('') +
      (L.length
        ? ''
        : '<div class="ycard"><div class="yrow" style="align-items:flex-start">' +
          tile('📰', 'slate') +
          '<div class="ycol"><div class="yt1" style="margin:2px 0 3px">Hozircha yangilik yo‘q</div><div class="yt2" style="line-height:1.45">Natijalar, yangi o‘yinlar va guruh ligasi xabarlari shu yerda chiqadi.</div></div></div></div>');
    x +=
      '<div class="ycard ypr" onclick="refOpen()"><div class="yrow">' +
      tile('🤝', 'violet') +
      '<div class="ycol"><div class="yt1">Do‘stni taklif qiling</div><div class="yt2">Ikkalangizga +3 kun Premium</div></div>' +
      chev +
      '</div></div>'; // 13.10: eski «Kanalimiz @huquq_klubi» kartasi o'rniga tepadagi banner (qaror 86)
    paint(el, x);
    setTimeout(() => {
      sv('v3seen', L.map(n => n.id).slice(0, 200));
      try {
        v3Badge();
      } catch (e) {}
      try {
        yHdr();
      } catch (e) {}
    }, 1500);
  }
  window.ySudRem = b => {
    const s = H && H.sud;
    if (!s) return;
    const on = !ld('sudRem_' + s.cid, 0);
    sv('sudRem_' + s.cid, on ? 1 : 0);
    b.textContent = on ? '✓ Eslatiladi' : '🔔 Eslatma';
    hap('light');
    toast(on ? 'Yakshanba 19:00 da bot eslatadi' : 'Eslatma o‘chirildi');
  }; // shortcut: bot hamma qatnashchiga 19:00 da eslatadi (center.mjs); bu faqat belgi

  /* ---------- DARS ---------- */
  function yCls() {
    const el = $('cls');
    if (!el) return;
    const h = (typeof LRN !== 'undefined' && LRN) || {},
      hw = h.hw,
      live = window.XLIVE || '',
      sg = ME && ME.sgr,
      ar = isArena();
    let x =
      '<div class="yh2 dsp">Dars' +
      (!ar && sg
        ? '<small><a href="#" class="ylink" onclick="event.preventDefault();go(\'jild\')">🗂 Dalillar</a></small>'
        : '') +
      '</div>';
    if (!sg) {
      x +=
        '<div class="yhero" style="text-align:center;padding:24px 18px 18px"><div style="width:88px;height:88px;margin:0 auto 12px;border-radius:26px;background:rgba(255,255,255,.16);display:grid;place-items:center;border:1px solid rgba(255,255,255,.3)"><svg viewBox="0 0 24 24" width="50" height="50" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
        I.qr +
        '</svg></div>' +
        '<div class="dsp" style="font-size:24px;font-weight:800;line-height:1.1">Seminarga QR orqali kiring</div><div class="yt2" style="margin:8px 6px 16px;line-height:1.45">Ustoz seminarni boshlaganda ekranda QR chiqadi. Uni skanerlang — seminarga va guruhingizga qo‘shilasiz.</div>' +
        '<button class="ybtn wh w" style="height:52px;font-size:16px" onclick="yScan()">📷 QR ni skanerlash</button></div>' +
        '<div class="ycard"><div class="yt1" style="margin-bottom:8px">Ustoz havolasi bo‘lsa</div>' +
        [
          ['1', 'Ustoz guruh chatiga maxsus havola yuboradi'],
          ['2', 'Havolani bosing — Doyse o‘zi ochiladi'],
          ['3', 'Ustoz tasdiqlagach, guruh va jamoangiz shu yerda ko‘rinadi'],
        ]
          .map(
            ([n, t]) =>
              '<div class="yrow" style="padding:6px 0;gap:10px"><span style="width:26px;height:26px;border-radius:9px;background:var(--soft);color:var(--c-text);display:grid;place-items:center;font-weight:800;font-size:13px;flex:none">' +
              n +
              '</span><span style="font-weight:600;font-size:13.5px">' +
              t +
              '</span></div>',
          )
          .join('') +
        '</div>';
    } else {
      const M = typeof MISSIONS !== 'undefined' ? MISSIONS : [],
        O = typeof OPEN !== 'undefined' ? OPEN : [],
        nx = !ar && M.find(m => !O.includes(m.id)),
        la = !ar && M.filter(m => O.includes(m.id)).pop();
      const lg = yCls.lg && yCls.lg.gr === sg ? yCls.lg : null,
        lt = lg ? (lg.teams || []).map(t => [t, +(lg.cum || {})[t] || 0]).sort((a, b) => b[1] - a[1]) : [],
        any = lt.some(t => t[1] > 0),
        mi = lt.findIndex(t => t[0] === ME.team);
      if (!lg && !yCls.lq) {
        yCls.lq = 1;
        api({ a: 'pub', gr: sg }, 10000, 0, true)
          .then(r => {
            yCls.lq = 0;
            if (r && r.ok) {
              yCls.lg = Object.assign(r, { gr: sg });
              const c = $('cls');
              if (c && !c.classList.contains('hide') && TAB === 'cls') yCls();
            }
          })
          .catch(() => {
            yCls.lq = 0;
          });
      }
      x +=
        '<div class="yhero"><div class="yrow"><div class="ycol">' +
        fanbar() +
        '<div class="yt2" style="font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase">' +
        E(sg) +
        '-guruh</div><div class="dsp" style="font-size:26px;font-weight:800">' +
        (ME.team ? E(ME.team) + ' jamoasi' : 'Jamoasiz') +
        '</div><div class="yt2">' +
        E(fanNm()) +
        '</div></div>' +
        (any && mi >= 0
          ? '<div style="text-align:center"><div class="dsp" style="font-size:30px;font-weight:800">' +
            cnt(mi + 1) +
            '<span style="font-size:15px">-o‘rin</span></div><div class="yt2" style="font-size:11px">guruh ligasida</div></div>'
          : '<span class="ytile lg" style="--a:rgba(255,255,255,.35);--b:rgba(255,255,255,.12)"><span>🛡️</span></span>') +
        '</div>' +
        (ME.team
          ? ''
          : '<button class="ybtn wh s" style="margin-top:12px" onclick="teamStart()">Jamoa tanlash ›</button>') +
        '</div>';
      x +=
        '<div class="ycard" style="border:1.5px solid ' +
        (live ? 'var(--ac)' : 'var(--x-line)') +
        '"><div class="yrow">' +
        tile('⚖️', 'violet') +
        '<div class="ycol"><div class="yrow" style="gap:8px"><span class="yt1">' +
        (live ? 'Seminar' : 'Keyingi seminar') +
        '</span>' +
        (live ? '<span class="ylive">Boshlandi</span>' : '') +
        '</div><div class="yt2">' +
        (live
          ? 'Xona kodi ' + E(live) + (la ? ' · «' + E(la.nom) + '»' : '')
          : nx
            ? '«' + E(nx.nom) + '»'
            : 'Ustoz seminarni boshlaganda shu yerda chiqadi') +
        '</div></div></div>' +
        (live
          ? '<button class="ybtn w" style="margin-top:12px" onclick="xLiveGo()">Seminarga kirish</button>'
          : '<button class="ybtn gh w" style="margin-top:12px" onclick="yScan()">📷 QR ni skanerlash</button>') +
        '</div>';
      if (hw && !hw.exp)
        x +=
          '<div class="ycard ypr" onclick="hwOpen()"><div class="yrow">' +
          tile('📝', 'gold') +
          '<div class="ycol"><div class="yt1">Uyga vazifa</div><div class="yt2">' +
          hw.n +
          ' savol · ' +
          (hw.fin ? '✅ bajarildi' : Date.now() < hw.due ? 'muddati ' + fmtDate(hw.due) : 'muddati o‘tdi') +
          '</div><div class="ybar" style="margin-top:8px"><i data-w="' +
          Math.round((hw.done * 100) / Math.max(1, hw.n)) +
          '"></i></div></div><b style="font-size:13px">' +
          hw.done +
          '/' +
          hw.n +
          '</b></div></div>';
      const TI = ['🛡️', '⚖️', '🏰', '🔎', '🦅', '🦁'],
        TC = ['teal', 'violet', 'blue', 'gold', 'coral', 'green'];
      x +=
        '<div class="yh2 dsp">Guruh ligasi <small class="ylink" onclick="topOpen(\'liga\')">Batafsil ›</small></div>' +
        (lt.length
          ? '<div class="ycard" style="padding:6px 14px">' +
            lt
              .map(([t, v], i) => {
                const me = t === ME.team;
                return (
                  '<div class="yli' +
                  (me ? ' yme' : '') +
                  '"><b style="width:18px;color:var(--x-mute)">' +
                  (i + 1) +
                  '</b>' +
                  tile(TI[i % 6], TC[i % 6], 'sm') +
                  '<span class="yt1 ycol">' +
                  E(t) +
                  (me ? ' · siz' : '') +
                  '</span><b class="dsp">' +
                  fmt(v) +
                  '</b></div>'
                );
              })
              .join('') +
            '</div>' +
            (any
              ? ''
              : '<div class="yt2" style="text-align:center;margin:-4px 0 12px">Ballar birinchi seminardan keyin yig‘iladi</div>')
          : '<div class="ycard ypr" onclick="topOpen(\'liga\')"><div class="yrow">' +
            tile('🏅', 'teal', 'sm') +
            '<div class="ycol"><div class="yt1" style="font-size:14px">Guruh ligasi</div><div class="yt2">Jamoalar seminar ballari</div></div>' +
            chev +
            '</div></div>');
    }
    x +=
      '<details class="ycard"><summary class="yrow" style="list-style:none;cursor:pointer">' +
      tile('🔢', 'slate', 'sm') +
      '<div class="ycol"><div class="yt1" style="font-size:14px">Kod bilan kirish</div><div class="yt2">Ekrandagi 5 belgili xona kodi</div></div>' +
      chev +
      '</summary>' +
      '<input id="roomIn" class="yinp" style="margin-top:12px" maxlength="6" placeholder="KOD" autocomplete="off" inputmode="latin"><div id="roomErr" class="yt2" role="alert" style="color:var(--y-bad);min-height:18px;margin:6px 2px"></div><button class="ybtn w" onclick="joinRoom($(\'roomIn\').value)">Kirish</button></details>';
    paint(el, x);
    const ri = $('roomIn');
    if (ri)
      ri.onkeydown = e => {
        if (e.key === 'Enter') joinRoom(ri.value);
      };
  }
  // QR skaner (Telegram 6.4+): r_<xona> — jonli seminar, j_<kod> — ustoz havolasi (guruhga), hub_dhnc_<kod> — DHN sinf blitsi, dk_ — doska (ustoz uchun)
  window.yScan = () => {
    hap('light');
    const W = TGW;
    if (!W || !W.showScanQrPopup || !(W.isVersionAtLeast && W.isVersionAtLeast('6.4'))) {
      const d = document.querySelector('#cls details');
      if (d) {
        d.open = true;
        const i = $('roomIn');
        i && i.focus();
      }
      return toast('Kamera shu ilovada ochilmadi — kodni kiriting');
    }
    try {
      W.showScanQrPopup({ text: tr('Ekrandagi QR kodni ramkaga joylang') }, s => {
        const k = yScanned(String(s || ''));
        if (k)
          try {
            W.closeScanQrPopup();
          } catch (e) {}
        return k;
      });
    } catch (e) {
      toast('Kamera ochilmadi');
    }
  };
  function yScanned(s) {
    let m = s.match(/startapp=([A-Za-z0-9_-]+)/) || s.match(/^([A-Za-z0-9_-]+)$/),
      p = m ? m[1] : '';
    const rq = s.match(/[?&]room=([A-Za-z0-9]{4,6})/i);
    if (rq) p = 'r_' + rq[1];
    if (/^r_[A-Za-z0-9]{4,6}$/.test(p)) {
      setTimeout(() => {
        go('cls');
        joinRoom(p.slice(2));
      }, 50);
      return true;
    }
    if (/^j_[A-Za-z0-9]{4,16}$/.test(p)) {
      setTimeout(() => yJoin(p.slice(2)), 50);
      return true;
    }
    if (/^hub_dhnc_[A-Za-z0-9]{4,6}$/.test(p)) {
      setTimeout(() => {
        try {
          modeHub(p.slice(4));
        } catch (e) {}
      }, 50);
      return true;
    }
    if (/^dk_/.test(p)) {
      setTimeout(() => toast('Bu — doska QR kodi. Uni ustoz o‘z panelidan skanerlaydi'), 50);
      return true;
    }
    if (/^pair_/.test(p)) {
      setTimeout(async () => {
        const r = await yApi({ a: 'pair.join', code: p }).catch(() => null);
        toast(r && r.ok ? '🔥 Juft seriya boshlandi!' : 'Juftlik bo‘lmadi');
        yLoad();
      }, 50);
      return true;
    }
    return false;
  }
  async function yJoin(code, name) {
    if (!TGW || !TGW.initData) return;
    toast('Guruhga ulanmoqda…');
    let r;
    try {
      r = await api({ a: 'tg.join', init: TGW.initData, code, name }, 12000, 0, true);
    } catch (e) {}
    if (r && (r.err === 'fio' || r.err === 'name')) {
      const v = prompt(
        (r.err === 'name' ? 'Familiya va ismni to‘liq yozing (masalan: Karimov Aziz).\n' : '') +
          'Guruhga qo‘shilish uchun familiya va ismingizni yozing. Ustoz ro‘yxatidagi bilan solishtiriladi, faqat bir marta so‘raladi:',
        name || r.name || '',
      );
      if (v && v.trim()) return yJoin(code, v.trim().slice(0, 60));
      return;
    } // 12.11 (11-qaror)
    if (r && r.ok) {
      if (name) sv('nch', 1);
      if (r.pending) return toast('So‘rov yuborildi: ' + r.pending.gr + '-guruhga qo‘shilishni ustozingiz tasdiqlaydi');
      if (r.transfer) return toast('So‘rov yuborildi: ' + r.transfer.to + '-guruhga o‘tishni ustozingiz tasdiqlaydi');
      ME = meFrom(r, ME);
      sv('me', ME);
      location.reload();
      return;
    }
    toast(r && r.err === 'code' ? 'QR kod eskirgan — ustozdan yangisini so‘rang' : 'Ulanib bo‘lmadi — qayta urining');
  }

  /* ---------- PROFIL ---------- */
  function yProfil() {
    const el = $('stat');
    if (!el || !ME) return;
    const h = H || {},
      rk = h.rank || { k: 'bronza', name: 'Bronza', xp: 0, pct: 0, next: { k: 'kumush', name: 'Kumush', at: 1500 } },
      st = h.stats || {},
      s = h.streak || {},
      ri = Math.max(
        0,
        RANKS.findIndex(r => r[0] === rk.k),
      ),
      fr = h.fr === 'fr_oltin';
    const C = (typeof CST !== 'undefined' && CST) || {},
      got = new Set((C.badges || []).map(b => b.b)),
      allB = Object.keys(C.allBadges || {});
    pmMark();
    const pv = prem() && !koM();
    if (pv) pmDefs();
    let x =
      '<div class="ycard' +
      (pv ? ' yprof ypfx' : '') +
      '" style="text-align:center;padding:20px 14px 16px">' +
      (pv ? pAur(14, 1) + '<div class="yppc">' : '') +
      '<div style="position:relative;width:92px;margin:0 auto 10px">' +
      ring(
        rk.pct != null ? rk.pct / 100 : 0,
        92,
        6,
        '<span class="yava" style="width:72px;height:72px;border-radius:50%;font-size:24px;' +
          (fr ? 'box-shadow:0 0 0 3px #FFD56E,0 0 18px 2px rgba(233,163,27,.6)' : '') +
          '">' +
          E(ini(ME.name)) +
          '</span>',
        'var(--x-sf)',
        fr ? '#E9A31B' : 'var(--ac)',
      ) +
      '<span style="position:absolute;right:-14px;bottom:-12px">' +
      medal(rk.k, 34) +
      '</span></div>' +
      '<div class="dsp" style="font-size:22px;font-weight:800;margin-top:10px">' +
      E(ME.name) +
      (pv ? CB : '') +
      '</div>' +
      '<div class="yt2">' +
      E(rn(rk.name)) +
      ' liga' +
      (ME.sgr ? ' · ' + E(ME.sgr) + '-guruh' : '') +
      (ME.team ? ' · ' + E(ME.team) : '') +
      '</div>' +
      '<div class="yrow" style="justify-content:center;gap:14px;margin:14px 0 6px">' +
      RANKS.map(
        ([k, n], i) =>
          '<div style="text-align:center;' +
          (i > ri ? 'opacity:.4;filter:grayscale(.7)' : '') +
          '">' +
          medal(k, i === ri ? 40 : 30) +
          '<div style="font-size:10.5px;font-weight:800;margin-top:2px;color:' +
          (i === ri ? 'var(--c-text)' : 'var(--x-mute)') +
          '">' +
          n +
          '</div></div>',
      ).join('') +
      '</div>' +
      '<div class="yrow yt2" style="justify-content:space-between;font-size:11.5px;margin-bottom:5px"><span>' +
      E(rn(rk.name)) +
      '</span><span><b style="color:var(--x-ink)">' +
      fmt(rk.xp) +
      '</b>' +
      (rk.next ? ' / ' + fmt(rk.next.at) + ' XP → ' + E(rn(rk.next.name)) : ' XP · eng yuqori') +
      '</span></div><div class="ybar"><i data-w="' +
      (rk.pct || 0) +
      '"></i></div>' +
      (pv ? '</div>' : '') +
      '</div>';
    x +=
      '<div class="yg2" style="grid-template-columns:repeat(4,1fr);gap:8px">' +
      [
        [st.total || 0, 'javob', ''],
        [st.acc || 0, 'aniqlik', '%'],
        [s.streak || 0, 'seriya', ''],
        [rk.xp || 0, 'XP · bilim', ''],
      ]
        .map(
          ([n, l, sf]) =>
            '<div class="ycard" style="padding:12px 4px;text-align:center"><div class="dsp" style="font-size:18px;font-weight:800">' +
            cnt(n, sf) +
            '</div><div class="yt2" style="font-size:11px">' +
            l +
            '</div></div>',
        )
        .join('') +
      '</div>';
    // fan almashtirgich: faqat ochiq fanlar, qolganlari «Tez orada»
    let FL = null;
    try {
      FL = V3.L;
    } catch (e) {}
    const cur = fanId(),
      fans = (FL && FL.fans) || [
        { id: 'jh', st: 'open' },
        { id: 'dhn', st: 'open' },
      ],
      mine = new Set(((FL && FL.my) || []).map(x => x.fan)),
      op = f => f.st === 'open' || (typeof KO !== 'undefined' && KO && f.st !== 'soon');
    const fs = fans.slice().sort((a, b) => op(b) - op(a)),
      nOp = fs.filter(op).length,
      more = Math.max(0, fs.length - nOp - 2); // namuna: ochiqlar + 2 ta «Tez orada», qolgani bitta qatorda
    x +=
      '<div class="yh2 dsp">Fan</div><div class="ycard" style="padding:6px 14px">' +
      fs
        .slice(0, nOp + 2)
        .map((f, i) => {
          let d = { n: f.id, ic: '📘' };
          try {
            d = v3Def(f.id);
          } catch (e) {}
          const o = op(f);
          return (
            '<div class="yli' +
            (o ? ' ypr' : '') +
            '"' +
            (o && f.id !== cur ? ' onclick="v3Tap(\'' + E(f.id) + '\')"' : '') +
            ' style="' +
            (o ? '' : 'opacity:.55') +
            '">' +
            tile(
              { jh: '⚖️', dhn: '🏛️' }[f.id] || '📘',
              o ? ['teal', 'blue', 'cyan', 'violet', 'green', 'gold', 'lime', 'coral'][i % 8] : 'slate',
              'sm',
            ) +
            '<div class="ycol"><div class="yt1" style="font-size:14.5px">' +
            E(d.n) +
            '</div>' +
            (o
              ? mine.has(f.id) && f.id !== cur
                ? '<div class="yt2" style="font-size:11.5px">Siz shu fandasiz</div>'
                : ''
              : '<div class="yt2" style="font-size:11.5px">Tez orada</div>') +
            '</div>' +
            (f.id === cur
              ? '<span class="ychip ac">✓ Tanlangan</span>'
              : o
                ? '<span class="ychip">Tanlash</span>'
                : '🔒') +
            '</div>'
          );
        })
        .join('') +
      (more
        ? '<div class="yli" style="opacity:.55">' +
          tile('📚', 'slate', 'sm') +
          '<div class="ycol"><div class="yt1" style="font-size:14.5px">Yana ' +
          more +
          ' fan</div><div class="yt2" style="font-size:11.5px">Tez orada</div></div>🔒</div>'
        : '') +
      '</div>';
    if (!FL && typeof v3Load === 'function' && !yProfil.ld) {
      yProfil.ld = 1;
      v3Load().then(() => {
        if (TAB === 'stat') yProfil();
      });
    }
    // do'kon
    const inv = h.inv || {},
      own = new Set(h.own || []),
      bal = h.coins || 0;
    if (h.cert)
      x +=
        '<div class="ycard ypr" onclick="yCert()"><div class="yrow">' +
        tile('📜', 'gold', 'sm') +
        '<div class="ycol"><div class="yt1" style="font-size:14.5px">Doyse sertifikati</div><div class="yt2">Ismingiz, fan va ligangiz bilan</div></div><span class="ybtn s lg-b gold">Sertifikatni ochish</span></div></div>';
    // Doyse Shop: narx + «yetishmaydi: N coin» (progress) — mehnat bilan yetiladi
    x +=
      '<div class="yh2 dsp">Doyse Shop <small style="color:var(--c-text)">🪙 <span class="ycnt" data-n="' +
      bal +
      '">0</span> coin</small></div><div class="yshop">' +
      (h.shop || [])
        .map(it => {
          const eq = /^(fr|th)_/.test(it.id),
            has = own.has(it.id),
            on = has && (h.fr === it.id || h.th === it.id),
            cntI = it.id === 'fz' ? inv.fz : it.id === 'h5' ? inv.h5 : it.id === 'hn' ? inv.hn : 0,
            need = Math.max(0, it.p - bal),
            wait = it.id === 'prem7' && h.premAt > Date.now();
          return (
            '<div class="ycard ypr" onclick="yBuy(\'' +
            E(it.id) +
            '\')">' +
            tile(
              it.ic,
              {
                fz: 'teal',
                fr_oltin: 'gold',
                th_tungi: 'violet',
                h5: 'coral',
                hn: 'blue',
                prem7: 'gold',
                nb_bilim: 'gold',
                cert: 'violet',
              }[it.id] || 'slate',
              'sm',
            ) +
            '<div class="yt1" style="font-size:13.5px;margin-top:8px;line-height:1.2">' +
            E(it.n) +
            '</div><div class="yt2" style="font-size:11px">' +
            E(it.d) +
            (cntI ? ' · bor: ' + cntI : '') +
            '</div>' +
            (has || wait || !need
              ? ''
              : '<div class="ybar" style="margin-top:6px;height:5px"><i data-w="' +
                Math.floor((bal * 100) / it.p) +
                '"></i></div><div class="yt2" style="font-size:10.5px;margin-top:3px">yetishmaydi: ' +
                fmt(need) +
                ' coin</div>') +
            '<span class="yprice">' +
            (has
              ? eq
                ? on
                  ? '✓ Taqilgan'
                  : 'Taqish'
                : '✓ Sizda'
              : wait
                ? '⏳ ' + fmtDate(h.premAt)
                : '🪙 ' + fmt(it.p)) +
            '</span></div>'
          );
        })
        .join('') +
      '</div>';
    // 13.10 (qaror 89): «Nishonlar» bo'limi olib tashlandi
    // seminar tarixi, Premium
    const sh = typeof semHist === 'function' ? semHist() : '';
    if (sh) x += '<div>' + sh + '</div>';
    x +=
      '<div class="ycard ypr" onclick="premSheet()"><div class="yrow">' +
      tile('⭐', 'gold', 'sm') +
      '<div class="ycol"><div class="yt1" style="font-size:14.5px">Premium</div><div class="yt2">' +
      (typeof PREM !== 'undefined' && PREM.on
        ? PREM.free
          ? 'Guruhingiz uchun bepul'
          : 'Faol · ' + fmtDate(PREM.until) + ' gacha'
        : 'Bepul tarif · imkoniyatlarni ko‘ring') +
      '</div></div>' +
      chev +
      '</div></div>';
    // sozlamalar
    const lt = HTML.classList.contains('lite');
    x +=
      '<div class="yh2 dsp">Sozlamalar</div><div class="ycard" style="padding:6px 14px">' +
      '<div class="yli">' +
      tile('⚡', 'gold', 'sm') +
      '<div class="ycol"><div class="yt1" style="font-size:14.5px">Oddiy rejim</div><div class="yt2" style="font-size:11.5px">Animatsiya, soya va blur o‘chadi' +
      (typeof xView === 'function' && !xView.saved() ? ' · avtomatik tanlandi' : '') +
      '</div></div><button class="ytg' +
      (lt ? ' on' : '') +
      '" aria-label="Oddiy rejim" onclick="yLite()"></button></div>' +
      '<div class="yli" style="display:block;padding:8px 0"><i data-lg-tg></i></div>' + // 15.11 (iOS 27): shaffoflik — Aniq / Standart / Tint (packages/ui/glass.js)
      '<div class="yli">' +
      tile('📳', 'violet', 'sm') +
      '<div class="ycol"><div class="yt1" style="font-size:14.5px">Titrash</div><div class="yt2" style="font-size:11.5px">Har javobda yengil titrash</div></div><button class="ytg' +
      (vibOn() ? ' on' : '') +
      '" aria-label="Titrash" onclick="yVib(this)"></button></div>' +
      '<div class="yli">' +
      tile('🔊', 'coral', 'sm') +
      '<div class="ycol"><div class="yt1" style="font-size:14.5px">Ovoz</div><div class="yt2" style="font-size:11.5px">To‘g‘ri/xato javob ovozi</div></div><button class="ytg' +
      (typeof SND !== 'undefined' && SND ? ' on' : '') +
      '" aria-label="Ovoz" onclick="SND=!SND;sv(\'snd\',SND);this.classList.toggle(\'on\',SND)"></button></div>' +
      '<div class="yli ypr" onclick="yLang()">' +
      tile('🌐', 'blue', 'sm') +
      '<div class="ycol"><div class="yt1" style="font-size:14.5px">Til</div></div><span class="yt2 notr">' +
      (typeof LANG !== 'undefined' && LANG === 'ru' ? 'Русский' : 'O‘zbekcha') +
      '</span>' +
      chev +
      '</div>' +
      (ME.sgr && !ME.team && !(typeof KO !== 'undefined' && KO)
        ? '<div class="yli ypr" onclick="teamStart()">' +
          tile('🛡️', 'teal', 'sm') +
          '<div class="ycol"><div class="yt1" style="font-size:14.5px">Jamoa tanlash</div></div>' +
          chev +
          '</div>'
        : '') +
      (TGW && TGW.initData && !(typeof KO !== 'undefined' && KO) && !ld('nch', 0)
        ? '<div class="yli ypr" onclick="renameMe()">' +
          tile('✏️', 'slate', 'sm') +
          '<div class="ycol"><div class="yt1" style="font-size:14.5px">Ismni tuzatish</div><div class="yt2" style="font-size:11.5px">Faqat bir marta</div></div>' +
          chev +
          '</div>'
        : '') +
      (TGW && TGW.initData && !TGW.web
        ? ''
        : '<div class="yli ypr" onclick="location.href=\'/?desk=1\'">' +
          tile('🖥', 'slate', 'sm') +
          '<div class="ycol"><div class="yt1" style="font-size:14.5px">Kompyuter ko‘rinishi</div></div>' +
          chev +
          '</div><div class="yli ypr" onclick="logoutMe()">' +
          tile('⎋', 'slate', 'sm') +
          '<div class="ycol"><div class="yt1" style="font-size:14.5px">Profildan chiqish</div></div>' +
          chev +
          '</div>') +
      '</div>';
    paint(el, x);
    pmFx(el);
  }
  window.yLang = () => {
    hap('light');
    sheet('<h2 class="noic" style="margin:0 0 10px">🌐 Til</h2><div id="langBox"></div>');
    setTimeout(() => {
      try {
        langPick($('langBox'));
      } catch (e) {}
    }, 0);
  };
  window.yLite = () => {
    const on = !HTML.classList.contains('lite');
    try {
      xView(on ? 'lite' : 'rich');
    } catch (e) {
      HTML.classList.toggle('lite', on);
    }
    hap('light');
    toast(on ? '⚡ Oddiy rejim yoqildi' : '✨ Animatsiyali rejim');
    yProfil();
  };
  window.yVib = b => {
    const on = !vibOn();
    sv('vib33', on ? 1 : 0);
    b.classList.toggle('on', on);
    if (on) hap('light');
  };
  window.yBuy = async id => {
    const it = ((H && H.shop) || []).find(x => x.id === id);
    if (!it) return;
    hap('light');
    if (/^(fr|th)_/.test(id) && (H.own || []).includes(id)) {
      const k = id.slice(0, 2),
        cur = H[k] === id;
      let r;
      try {
        r = await yApi({ a: 'shop.equip', [k]: cur ? '' : id });
      } catch (e) {}
      if (r && r.ok) {
        H.fr = r.fr;
        H.th = r.th;
        sv('v33h', H);
        yTheme();
        yProfil();
        toast(cur ? 'Olib qo‘yildi' : '✓ Taqildi');
      }
      return;
    }
    if ((H.own || []).includes(id)) return id === 'cert' ? yCert() : toast('Bu sizda bor');
    if ((H.coins || 0) < it.p) {
      hap('error');
      return toast('Yana ' + fmt(it.p - (H.coins || 0)) + ' coin kerak — mashq qiling 💪');
    }
    if (
      !(await xConfirm(it.ic + ' «' + it.n + '» — ' + fmt(it.p) + ' coin. Sotib olasizmi?', {
        ok: 'Sotib olish',
        no: 'Yo‘q',
      }))
    )
      return;
    let r;
    try {
      r = await yApi({ a: 'shop.buy', id });
    } catch (e) {}
    if (!r) return toast('Internet aloqasi yo‘q');
    if (r.ok) {
      hap('success');
      confetti();
      toast(it.ic + ' ' + it.n + (id === 'prem7' ? ' faollashdi ✓' : ' sotib olindi ✓'));
      if (/^(fr|th)_/.test(id)) await yApi({ a: 'shop.equip', [id.slice(0, 2)]: id }).catch(() => {});
      if (id === 'prem7')
        try {
          syncCfg(true);
        } catch (e) {}
      return yLoad();
    }
    hap('error');
    toast(
      {
        coins: 'Coin yetmaydi — mashq qiling 💪 (' + (r.have || 0) + ' / ' + (r.need || it.p) + ')',
        owned: 'Bu sizda bor',
        max: 'Zaxira to‘la (ko‘pi bilan ' + r.max + ')',
        month: 'Premium coin evaziga 30 kunda 1 marta',
        ko: 'Talaba ko‘zi rejimida xarid yo‘q',
      }[r.err] || 'Xarid bo‘lmadi — keyinroq urining',
    );
  };
  // «📜 Doyse sertifikati»: server joriy ism/fan/unvon bilan yozadi, site/diploma.html ochiladi (chop etish / PDF)
  window.yCert = async () => {
    hap('light');
    let r;
    try {
      r = await yApi({ a: 'shop.cert' });
    } catch (e) {}
    if (!r || !r.ok) return toast('Sertifikat ochilmadi — keyinroq urining');
    const u = r.url + '&l=' + ((typeof LANG !== 'undefined' && LANG) || 'uz');
    try {
      if (TGW && TGW.openLink) return TGW.openLink(u);
    } catch (e) {}
    window.open(u, '_blank');
  };
  function yTheme() {
    HTML.classList.toggle('th-tungi', !!(H && H.th === 'th_tungi'));
    try {
      if (TGW && TGW.setHeaderColor) {
        const c = HTML.classList.contains('th-tungi')
          ? '#0B0906'
          : HTML.classList.contains('dk')
            ? '#061210'
            : '#EDF3F1';
        TGW.setHeaderColor(c);
        TGW.setBackgroundColor && TGW.setBackgroundColor(c);
        TGW.setBottomBarColor && TGW.setBottomBarColor(c);
      }
    } catch (e) {}
  }

  /* ---------- unvon tantanasi va Story ---------- */
  function celebrate(up) {
    if (!up || !up.to) return;
    const ri = RANKS.findIndex(r => r[0] === up.to),
      o = ov('cel');
    o.innerHTML =
      '<div class="rays"></div><div style="position:relative;z-index:1;display:flex;flex-direction:column;align-items:center"><div style="color:#FFD98A;font-weight:800;letter-spacing:.12em;text-transform:uppercase;font-size:12px">Yangi liga</div>' +
      '<div class="ydrop" style="margin:18px 0 8px"><div class="yfloaty">' +
      medal(up.to, 150) +
      '</div></div><div class="dsp" style="font-size:40px;font-weight:800;line-height:1">' +
      E(rn(up.name) || RANKS[ri][1]) +
      '!</div>' +
      '<div style="opacity:.8;font-weight:600;margin-top:8px;max-width:270px;line-height:1.45">Siz ' +
      fmt(RANKS[ri][3]) +
      ' XP ga yetdingiz. Shu sur’atda davom eting!</div>' +
      '<div class="yladder">' +
      RANKS.map(
        ([k, n], i) =>
          '<div class="' + (i < ri ? 'on' : i === ri ? 'cur' : '') + '">' + medal(k, 30) + '<div>' + n + '</div></div>',
      ).join('') +
      '</div>' +
      '<button class="ybtn gold" style="width:280px;height:52px" onclick="yStory(1)">📤 Ulashish</button><button class="ybtn gh" style="width:280px;margin-top:10px;background:rgba(255,255,255,.08);color:#FFF4D6;border-color:rgba(255,255,255,.12)" onclick="yOvClose()">Davom etish</button></div>';
    if (pmOnce('good'))
      o.querySelector('div[style*="z-index:1"]').insertAdjacentHTML(
        'beforeend',
        '<div style="width:280px;margin-top:14px;text-align:left">' +
          softH('Premium bilan tezroq', 'Cheksiz mashq va o‘yinlar — keyingi ligaga yaqinroq') +
          '</div>',
      );
    confetti();
    hap('success');
    try {
      sUP();
    } catch (e) {}
  }
  window.yCelebrate = celebrate;
  function ov(cls) {
    let o = $('yOv');
    if (!o) {
      o = document.createElement('section');
      o.id = 'yOv';
      document.body.appendChild(o);
    }
    o.className = 'open noic ' + cls;
    return o;
  }
  window.yOvClose = () => {
    const o = $('yOv');
    if (o) o.className = '';
  };
  // 9:16 karta (1080×1920) — canvas; Telegram: v3Up → shareToStory, aks holda — ulashish/yuklab olish
  function storyCanvas(rankOnly) {
    const W = 1080,
      Hh = 1920,
      c = document.createElement('canvas');
    c.width = W;
    c.height = Hh;
    const x = c.getContext('2d'),
      cs = getComputedStyle(HTML),
      a1 = cs.getPropertyValue('--ac2').trim() || '#5FD6C1',
      a2 = cs.getPropertyValue('--acd').trim() || '#00594A';
    const g = x.createLinearGradient(0, 0, W, Hh);
    g.addColorStop(0, a1);
    g.addColorStop(0.45, cs.getPropertyValue('--ac').trim() || '#14A38B');
    g.addColorStop(1, a2);
    x.fillStyle = g;
    x.fillRect(0, 0, W, Hh);
    const rg = (cx, cy, r, col) => {
      const q = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      q.addColorStop(0, col);
      q.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = q;
      x.fillRect(0, 0, W, Hh);
    };
    rg(W - 120, 120, 700, 'rgba(255,255,255,.35)');
    rg(80, Hh - 80, 640, 'rgba(245,122,93,.55)');
    x.fillStyle = '#fff';
    x.textAlign = 'left';
    x.font = '800 64px "Bricolage Grotesque",system-ui';
    x.fillText('Doyse', 150, 160);
    x.fillStyle = '#1A9E89';
    x.strokeStyle = '#0B2A26';
    x.lineWidth = 6;
    x.beginPath();
    x.roundRect(70, 108, 64, 52, 10);
    x.fill();
    x.stroke();
    FAN.forEach((f, i) => {
      x.fillStyle = f;
      x.fillRect(70 + i * 24, 190, 22, 9);
    });
    const rk = H && H.rank,
      s = Q && Q.sum,
      st = (H && H.streak && H.streak.streak) || 0;
    x.textAlign = 'center';
    x.fillStyle = 'rgba(255,255,255,.85)';
    x.font = '800 40px system-ui';
    x.fillText(
      (rankOnly || !s ? tr('YANGI UNVON') : String(s.title || '').replace(/^\S+\s/, '')).toUpperCase(),
      W / 2,
      440,
    );
    x.fillStyle = '#fff';
    x.font = '800 300px "Bricolage Grotesque",system-ui';
    x.fillText(rankOnly || !s ? (RANKS.find(r => r[0] === (rk && rk.k)) || RANKS[0])[2] : s.pct + '%', W / 2, 760);
    x.font = '700 52px system-ui';
    x.fillStyle = 'rgba(255,255,255,.9)';
    x.fillText(tr(rankOnly || !s ? fmt(rk && rk.xp) + ' XP' : s.n + '/' + s.of + ' to‘g‘ri · ' + fanNm()), W / 2, 860);
    if (rk) {
      const [m1, m2, m3] = MC[rk.k] || MC.bronza,
        mg = x.createLinearGradient(W / 2 - 120, 1000, W / 2 + 120, 1240);
      mg.addColorStop(0, m1);
      mg.addColorStop(0.55, m2);
      mg.addColorStop(1, m3);
      x.fillStyle = mg;
      x.beginPath();
      x.arc(W / 2, 1120, 130, 0, 7);
      x.fill();
      x.lineWidth = 8;
      x.strokeStyle = m3;
      x.stroke();
      x.fillStyle = 'rgba(255,255,255,.92)';
      x.font = '120px system-ui';
      x.fillText('★', W / 2, 1162);
      x.fillStyle = '#fff';
      x.font = '800 72px "Bricolage Grotesque",system-ui';
      x.fillText(tr(rn(rk.name) + ' liga'), W / 2, 1350);
    }
    x.font = '800 46px system-ui';
    x.fillStyle = 'rgba(255,255,255,.95)';
    x.fillText(tr('🔥 ' + st + ' kun seriya'), W / 2, 1460);
    x.font = '700 44px system-ui';
    x.fillStyle = 'rgba(255,255,255,.9)';
    x.fillText(String((ME && ME.name) || '') + (ME && ME.sgr ? ' · ' + tr(ME.sgr + '-guruh') : ''), W / 2, Hh - 260);
    x.font = '800 42px system-ui';
    x.fillStyle = '#FFE29A';
    x.fillText(tr('doyse.uz · Sen ham sinab ko‘r → @doyse_uz_bot'), W / 2, Hh - 180);
    return c;
  }
  window.yStory = rankOnly => {
    hap('light');
    let c;
    try {
      c = storyCanvas(rankOnly);
    } catch (e) {
      return toast('Rasm tayyorlanmadi');
    }
    const url = c.toDataURL('image/jpeg', 0.88);
    yStory.u = url;
    yStory.c = c;
    const o = ov('st9');
    o.innerHTML =
      '<img class="stimg ydrop" src="' +
      url +
      '" alt="Story kartasi"><div style="color:rgba(255,255,255,.6);margin:14px 0 10px;font-size:12px;font-weight:600">9:16 · Telegram va Instagram story uchun</div>' +
      '<div class="yrow" style="gap:8px;width:280px">' +
      (TGW && TGW.shareToStory ? '<button class="ybtn" style="flex:1" onclick="yStoryGo()">Story’ga</button>' : '') +
      '<button class="ybtn gh" style="flex:1;background:rgba(255,255,255,.1);color:#fff;border-color:rgba(255,255,255,.15)" onclick="yStorySave()">' +
      (navigator.canShare ? 'Ulashish' : 'Saqlash') +
      '</button></div>' +
      '<button class="yqx" style="position:absolute;top:calc(16px + env(safe-area-inset-top));right:18px;background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.15);color:#fff" onclick="yOvClose()">✕</button>';
  };
  window.yStoryGo = async () => {
    toast('Story tayyorlanmoqda…');
    try {
      const u = await v3Up(yStory.u);
      TGW.shareToStory(u.url, { text: tr('Doyse da o‘qiyapman 🔥 @doyse_uz_bot') });
    } catch (e) {
      toast('Story ochilmadi — «Saqlash» ni bosing');
    }
  };
  window.yStorySave = () => {
    const c = yStory.c;
    if (!c) return;
    c.toBlob(
      b => {
        const f = new File([b], 'doyse-story.jpg', { type: 'image/jpeg' });
        if (navigator.canShare && navigator.canShare({ files: [f] }))
          return navigator.share({ files: [f], text: 'Doyse — @doyse_uz_bot' }).catch(() => {});
        if (TGW && TGW.downloadFile) {
          toast('Telegram fayl yuklashni so‘raydi');
          return;
        } // shortcut: TG downloadFile https URL talab qiladi — data: URL ishlamaydi
        const a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = 'doyse-story.jpg';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          URL.revokeObjectURL(a.href);
          a.remove();
        }, 500);
        toast('Rasm saqlandi ✓');
      },
      'image/jpeg',
      0.9,
    );
  };

  /* ---------- PREMIUM (11.10, 8-poll: «ilovaning asosiy maqsadi — Premium»; docs/QARORLAR-v33.md) ----------
   Bosh: eng tepada Premium kartasi (v33.home → pp). Chegirma va taymer — FAQAT serverdagi faol taklif (of_<pk>: lim/ref30/pay10…) bo'lsa;
   aks holda oddiy narx; chegirma ko'rsatilsa — bepul sinov tugmasi yo'q. Premium sahifasi (yPrem): 15 s slayd → narx → «Premium olish» → mavjud to'lov oynasi (premPlans, Payme…).
   Ko'rinish — «Kristall» (Premium Aurora 8-poll, B varianti: dizayn/v33/premium-aurora/namuna.html?v=b): aurora fon, shisha panellar, kristall qirralar,
   aylanuvchi kamalak chegara, kamalak yaltirash, uchqunlar (canvas ≤ 40, DPR ≤ 2), 3D egilish (barmoq / giroskop). Ekrandan tashqarida va yashirin oynada — pauza. */
  const pp = () => (H && H.pp) || null;
  const koM = () => typeof KO !== 'undefined' && !!KO && !!KO.name; // 14.10: haqiqiy talaba ko'zi — Premium bezaklari yashirin; admin demo talaba (ismsiz) — talaba qanday ko'rsa shunday
  const dLeft = t => Math.max(0, Math.ceil((t - Date.now()) / DAY));
  const offOn = p => !!(p && p.offerUntil > Date.now() && p.price < p.full);
  const disc = p => offOn(p) || !!(p && p.team && p.price < p.full); // ko'rsatilgan har qanday chegirma — sinov tugmasi yo'q
  const pOff = p => Math.max(1, Math.round((1 - p.price / p.full) * 100));
  const OFK = { 1111: '11.11 aksiyasi', lim: 'Faqat bugun', ref30: 'Do‘st taklifi', pay10: 'Faqat siz uchun' };
  const z2 = x => String(x).padStart(2, '0');
  const hmsH = l =>
    '<b>' +
    z2(Math.floor(l / 36e5)) +
    '</b><i>:</i><b>' +
    z2(Math.floor((l % 36e5) / 6e4)) +
    '</b><i>:</i><b>' +
    z2(Math.floor((l % 6e4) / 1e3)) +
    '</b>';
  const tmr = u =>
    '<span class="ytmr notr" role="timer" data-pmu="' + u + '">' + hmsH(Math.max(0, u - Date.now())) + '</span>';
  const CDK = [
    ['d', 'kun'],
    ['h', 'soat'],
    ['m', 'daqiqa'],
    ['s', 'soniya'],
  ];
  const cdV = (l, k) =>
    z2(
      k === 'd'
        ? Math.floor(l / DAY)
        : k === 'h'
          ? Math.floor((l % DAY) / 36e5)
          : k === 'm'
            ? Math.floor((l % 36e5) / 6e4)
            : Math.floor((l % 6e4) / 1e3),
    );
  const cdn = u =>
    '<div class="ypcdn" role="timer" data-pmc="' +
    u +
    '">' +
    CDK.map(
      ([k, n]) =>
        '<div><b class="notr" data-k="' +
        k +
        '">' +
        cdV(Math.max(0, u - Date.now()), k) +
        '</b><small>' +
        n +
        '</small></div>',
    ).join('') +
    '</div>';
  let PMT = 0;
  function pmTick() {
    const els = document.querySelectorAll('[data-pmu],[data-pmc]');
    if (!els.length) {
      clearInterval(PMT);
      PMT = 0;
      return;
    }
    let end = 0;
    els.forEach(e => {
      const l = +(e.dataset.pmu || e.dataset.pmc) - Date.now(),
        v = Math.max(0, l);
      if (l <= 0) end = 1;
      if (e.dataset.pmu) e.innerHTML = hmsH(v);
      else
        e.querySelectorAll('b[data-k]').forEach(b => {
          const t = cdV(v, b.dataset.k);
          if (b.textContent !== t) b.textContent = t;
        });
    });
    if (end) {
      clearInterval(PMT);
      PMT = 0;
      yLoad();
    }
  } // taklif / muddat tugadi — server holati bilan qayta chiziladi (kesh: offOn va end > hozir tekshiriladi)
  function pmTimers() {
    pmTick();
    if (!PMT && document.querySelector('[data-pmu],[data-pmc]')) PMT = setInterval(pmTick, 1000);
  }
  function priceH(p) {
    if (!p || !p.price) return '';
    const dd = p.days ? '<span>· <span class="notr">' + p.days + '</span> kun</span>' : '';
    if (offOn(p))
      return (
        '<div class="ypdeal"><span class="yoff">−' +
        pOff(p) +
        '% · ' +
        (OFK[p.offerK] || 'Shaxsiy taklif') +
        '</span>' +
        tmr(p.offerUntil) +
        '</div><div class="ypx"><b class="notr">' +
        fmt(p.price) +
        '</b><span>so‘m</span><s class="notr">' +
        fmt(p.full) +
        '</s>' +
        dd +
        '</div>'
      );
    if (p.team && p.price < p.full)
      return (
        '<div class="ypdeal"><span class="yoff tm">Jamoa chegirmasi −' +
        pOff(p) +
        '%</span></div><div class="ypx"><b class="notr">' +
        fmt(p.price) +
        '</b><span>so‘m</span><s class="notr">' +
        fmt(p.full) +
        '</s>' +
        dd +
        '</div>'
      );
    return (
      '<div class="ypx"><b class="notr">' +
      fmt(p.price) +
      '</b><span>so‘m' +
      (p.days ? ' · <span class="notr">' + p.days + '</span> kun' : '') +
      '</span></div>'
    );
  }

  /* Kristall qismlari: chizilgan SVG belgilar (emoji emas), gradientlar bir marta (#ypDefs) */
  const PI = {
    inf: '<path d="M12 12c-2-2.7-4-4-6-4a4 4 0 0 0 0 8c2 0 4-1.3 6-4zm0 0c2 2.7 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.3-6 4z"/>',
    game: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7 11v3M5.5 12.5h3"/><circle cx="15.5" cy="11.5" r=".9"/><circle cx="18" cy="13.8" r=".9"/>',
    cap: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/>',
    bolt: '<path d="M13.5 2 4 14h7l-1.5 8L20 10h-7z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    star: '<path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/>',
    puzzle: '<path d="M5 8h3a2 2 0 1 1 4 0h3v3a2 2 0 1 1 0 4v3h-3a2 2 0 1 0-4 0H5v-3a2 2 0 1 0 0-4z"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  };
  const pic = n => '<svg class="ypi" viewBox="0 0 24 24" aria-hidden="true">' + PI[n] + '</svg>';
  const CROWN =
    '<svg class="crw" viewBox="0 0 32 24" aria-hidden="true"><path d="M3 18.5 4.8 6l6.7 5.6L16 2l4.5 9.6L27.2 6 29 18.5z" fill="url(#ypcg)" stroke="#5A3A05" stroke-width="1.5" stroke-linejoin="round"/><rect x="3" y="18.5" width="26" height="4" rx="1.6" fill="url(#ypcg)" stroke="#5A3A05" stroke-width="1.4"/><circle cx="16" cy="12.5" r="2" fill="#807B6F"/><circle cx="8" cy="14" r="1.2" fill="#C3C0BA"/><circle cx="24" cy="14" r="1.2" fill="#2EE6A8"/></svg>';
  const CB =
    '<span class="ycb" role="img" aria-label="Premium a’zo" title="Premium a’zo"><svg viewBox="0 0 32 24" aria-hidden="true"><path d="M3 18.5 4.8 6l6.7 5.6L16 2l4.5 9.6L27.2 6 29 18.5zM3 19.5h26V23H3z" fill="#141312"/></svg></span>';
  window.yCB = () => (prem() && !koM() ? CB : ''); // ism yonidagi aurora toj (talaba.html seminar lobbisi ham ishlatadi)
  function pmMark() {
    HTML.classList.toggle('yprm', prem() && !koM());
  } // tab-bar ustidagi aurora chiziq
  function pmDefs() {
    if ($('ypDefs')) return;
    const d = document.createElement('div');
    d.id = 'ypDefs';
    d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    d.innerHTML =
      '<svg width="0" height="0"><defs><linearGradient id="ypag" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop offset="0" stop-color="#7CF5D0"/><stop offset=".5" stop-color="#D7D5D1"/><stop offset="1" stop-color="#C5C2BC"/></linearGradient>' +
      '<linearGradient id="ypig" gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="220" y2="0"><stop offset="0" stop-color="#7CF5D0"/><stop offset=".45" stop-color="#C3C0BA"/><stop offset="1" stop-color="#807B6F"/></linearGradient>' +
      '<linearGradient id="ypcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF4CC"/><stop offset=".55" stop-color="#F8C95A"/><stop offset="1" stop-color="#D9921A"/></linearGradient>' +
      '<linearGradient id="ypcapg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#545049"/><stop offset="1" stop-color="#1F1E1B"/></linearGradient></defs></svg>';
    document.body.appendChild(d);
  }
  const FAC =
    '<svg class="fc" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,0 46,0 18,44" fill="rgba(255,255,255,.05)"/><polygon points="46,0 100,0 100,26 64,38" fill="rgba(255,255,255,.035)"/><polygon points="18,44 64,38 100,26 100,70 40,100 0,100 0,62" fill="rgba(255,255,255,.02)" stroke="rgba(255,255,255,.07)" stroke-width=".3"/><polygon points="64,38 100,70 40,100" fill="rgba(215,213,209,.035)"/></svg>';
  const pAur = (n, edge) =>
    '<div class="ypa" aria-hidden="true"><i class="bl b1"></i><i class="bl b2"></i><i class="bl b3"></i>' +
    FAC +
    '</div><canvas class="ypcv" data-n="' +
    n +
    '" aria-hidden="true"></canvas><div class="ypscr"></div>' +
    (edge ? '<div class="yedge" aria-hidden="true"><i></i></div>' : '');
  const pEmb = c =>
    '<div class="yemb' +
    (c ? ' ' + c : '') +
    '" aria-hidden="true"><i class="eg"></i><i class="er"></i><div class="ec">' +
    LOGO +
    '</div>' +
    CROWN +
    '</div>';
  const pHero = (cls, fn, inner, n) =>
    '<div class="yphero ypfx' +
    (cls ? ' ' + cls : '') +
    '" data-tilt onclick="' +
    fn +
    '">' +
    pAur(n, 1) +
    '<div class="ypglare"></div><div class="yphc' +
    (cls === 'sm' ? ' mini' : '') +
    '">' +
    inner +
    '</div></div>';
  const pMini = (t, s, btn, fn, pct) =>
    pHero(
      'sm',
      fn,
      pEmb('s') +
        '<div class="tx"><b>' +
        pic('star') +
        '<span>' +
        t +
        '</span></b>' +
        (pct != null ? '<div class="ypdays"><i style="width:' + pct + '%"></i></div>' : '') +
        (s ? '<small>' + s + '</small>' : '') +
        '</div>' +
        (btn ? '<button class="yppb s">' + btn + '</button>' : ''),
      14,
    );
  const BENS = [
    ['inf', 'Cheksiz mashq'],
    ['game', 'Barcha o‘yinlar'],
    ['cap', 'Fan imtihoni'],
  ];
  function premBosh() {
    pmMark();
    if (koM()) return '';
    const p = pp(),
      on = prem();
    pmDefs();
    // 11.11: umumiy aksiya — Bosh tepasida hammaga (obunasizga ham, uzaytiruvchiga ham); guruhi bepul yoki cheki tekshirilayotganlarga emas
    if (p && p.offerK === '1111' && offOn(p) && !p.free && !p.temp)
      return pHero(
        '',
        'yPrem()',
        '<div class="ypht">' +
          pEmb() +
          '<div><h2 class="dsp">11.11 · Premium −' +
          pOff(p) +
          '%</h2><p>Faqat bugun, 23:59 gacha</p></div></div><div class="ypgrow"></div>' +
          '<div class="ypgb yppbx">' +
          priceH(p) +
          (p.yrSale ? '<div class="yt2">yoki yillik: <span class="notr">' + fmt(p.yrSale) + '</span> so‘m</div>' : '') +
          '</div><div class="ypacts"><button class="yppb">' +
          (on ? 'Uzaytirish' : 'Premium olish') +
          '</button></div>',
        28,
      );
    if (!on && !(p && (p.grace || p.temp))) return ''; // v34 (poll #3): obunasizga Bosh'da Premium kartasi yo'q — faqat bepul limit tugaganda
    const head = (t, s, c) =>
      '<div class="ypht">' +
      pEmb() +
      '<div><h2 class="dsp' +
      (c ? ' ' + c : '') +
      '">' +
      t +
      '</h2><p>' +
      s +
      '</p></div></div>';
    const bens =
      '<div class="ypgb ypbens">' +
      BENS.map(([i, t]) => '<div class="ypben"><span class="ti">' + pic(i) + '</span>' + t + '</div>').join('') +
      '</div>';
    const pbx = p && p.price ? '<div class="ypgb yppbx">' + priceH(p) + '</div>' : '';
    if (!p)
      return on
        ? ''
        : pHero(
            '',
            'yPrem()',
            head('Doyse Premium', 'Imtihonga cheklovsiz tayyorlaning') +
              bens +
              '<div class="ypgrow"></div><div class="ypacts"><button class="yppb">Premium olish</button></div>',
            28,
          );
    if (p.temp)
      return pMini(
        'Chek tekshirilmoqda',
        'Premium vaqtincha ochiq — tasdiqlangach muddat qo‘shiladi',
        '',
        'premPlans()',
      );
    if (on || p.grace) {
      const end = p.grace || p.until,
        d = dLeft(end),
        soon = !!end && d <= 3;
      if (p.free && !soon) return pMini('Premium', 'Guruhingiz uchun bepul', '', 'premPlans()');
      if (!p.grace && !soon)
        return pMini(
          'Premium · <span class="notr">' + d + '</span> kun qoldi',
          '<span class="notr">' + fmtDate(p.until) + '</span> gacha',
          'Uzaytirish',
          'premPlans()',
          Math.min(100, Math.round((d * 100) / 30)),
        );
      const bonus = !p.grace && !p.trial && !p.free; // EARLY_BONUS: faol pullik obunani muddatidan oldin uzaytirganda
      return pHero(
        '',
        'premPlans()',
        head(
          p.grace
            ? 'Premium muddati tugadi'
            : p.trial
              ? 'Sinov muddati tugayapti'
              : p.free
                ? 'Guruh Premiumi tugayapti'
                : 'Premium tugayapti',
          bonus
            ? 'Hozir uzaytirsangiz — <b style="color:#FFE38A">+3 kun bonus</b>.'
            : 'Uzaytiring — tayyorgarlik bir kun ham to‘xtamasin',
          's24',
        ) +
          '<span class="ypwarn">' +
          (p.grace
            ? 'Yana <span class="notr">' + d + '</span> kun ochiq'
            : '<span class="notr">' + d + '</span> kun qoldi') +
          '</span>' +
          (end > Date.now() ? cdn(end) : '') +
          '<div class="yplose"><div>' +
          pic('inf') +
          'Cheksiz mashq va Blits</div><div>' +
          pic('game') +
          'Barcha o‘yinlar va simulyator</div></div><div class="ypgrow"></div>' +
          pbx +
          '<div class="ypacts"><button class="yppb">' +
          (p.trial || p.free ? 'Premium olish' : 'Uzaytirish') +
          '</button></div>',
        26,
      );
    }
    return pHero(
      '',
      'yPrem()',
      head('Doyse Premium', 'Imtihonga cheklovsiz tayyorlaning') +
        bens +
        '<div class="ypgrow"></div>' +
        pbx +
        '<div class="ypacts"><button class="yppb">Premium olish</button>' +
        (p.trialDays && !disc(p)
          ? '<button class="ypgbtn" onclick="yTrial(event)"><span class="notr">' +
            p.trialDays +
            '</span> kun bepul</button>'
          : '') +
        '</div>',
      28,
    );
  }
  window.yTrial = async ev => {
    if (ev) ev.stopPropagation();
    if (typeof KO !== 'undefined' && KO) return koNo();
    hap('light');
    let r;
    try {
      r = await yApi({ a: 'sub.trial' });
    } catch (e) {}
    if (r && r.ok) {
      hap('success');
      confetti();
      toast('🎁 Sinov boshlandi — ' + fmtDate(r.until) + ' gacha');
      yPmClose();
      try {
        await syncCfg(true);
      } catch (e) {}
      yLoad();
      return;
    }
    toast(
      r && r.err === 'used'
        ? 'Sinov muddati avval ishlatilgan'
        : r && r.err === 'active'
          ? 'Premium allaqachon faol'
          : 'Internet aloqasi yo‘q — qayta urining',
    );
  };

  /* Uchqunlar (canvas, ≤ 40): ko'rinmasa (IntersectionObserver), oyna yashirin yoki lite bo'lsa — kadr chizilmaydi */
  const SPC = [
      [124, 245, 208],
      [154, 223, 255],
      [240, 171, 252],
      [255, 227, 138],
      [201, 184, 255],
    ],
    SPR = {},
    PSS = new Set(),
    PRO = new Set();
  let PRAF = 0;
  function spr(c) {
    const k = c.join();
    if (SPR[k]) return SPR[k];
    const s = document.createElement('canvas');
    s.width = s.height = 32;
    const g = s.getContext('2d'),
      r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, 'rgba(' + k + ',1)');
    r.addColorStop(0.22, 'rgba(' + k + ',.5)');
    r.addColorStop(1, 'rgba(' + k + ',0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 32, 32);
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.fillRect(15.4, 5, 1.2, 22);
    g.fillRect(5, 15.4, 22, 1.2);
    return (SPR[k] = s);
  }
  class PS {
    constructor(cv) {
      this.cv = cv;
      this.g = cv.getContext('2d');
      this.n = Math.min(+cv.dataset.n || 20, 40);
      this.vis = true;
      this.k = 0;
      this.w = 0;
      this.h = 0;
      this.p = Array.from({ length: this.n }, (_, i) => ({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.06,
        vy: (Math.random() - 0.5) * 0.06,
        s: 5 + Math.random() * 10,
        ph: Math.random() * 6.3,
        sp: 0.5 + Math.random() * 1.5,
        c: SPC[i % SPC.length],
      }));
      this.size(1);
    }
    size(first) {
      const w = this.cv.offsetWidth,
        h = this.cv.offsetHeight,
        d = Math.min(devicePixelRatio || 1, 2);
      if (!w || !h) return;
      for (const p of this.p) {
        p.x = first || !this.w ? p.x * w : (p.x * w) / this.w;
        p.y = first || !this.h ? p.y * h : (p.y * h) / this.h;
      }
      this.w = w;
      this.h = h;
      this.cv.width = Math.round(w * d);
      this.cv.height = Math.round(h * d);
      this.g.setTransform(d, 0, 0, d, 0, 0);
    }
    step(t) {
      if (!this.w || ++this.k % 90 === 0) {
        const w0 = this.w;
        if (this.cv.offsetWidth !== w0 || this.cv.offsetHeight !== this.h) this.size(!w0);
        if (!this.w) return;
      }
      const g = this.g,
        w = this.w,
        h = this.h;
      g.clearRect(0, 0, w, h);
      for (const p of this.p) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;
        g.globalAlpha = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 0.0015 * p.sp + p.ph));
        g.drawImage(spr(p.c), p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
      }
      g.globalAlpha = 1;
    }
  }
  function pKick() {
    if (!PRAF && PSS.size && !lite() && !document.hidden) PRAF = requestAnimationFrame(pLoop);
  }
  function pLoop(t) {
    PRAF = 0;
    let any = 0;
    PSS.forEach(s => {
      if (!s.cv.isConnected) {
        PSS.delete(s);
        return;
      }
      if (s.vis) {
        s.step(t);
        any = 1;
      }
    });
    if (any && !document.hidden && !lite()) PRAF = requestAnimationFrame(pLoop);
  }
  document.addEventListener('visibilitychange', pKick);
  const pio =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(es =>
          es.forEach(e => {
            const r = e.target,
              on = e.isIntersecting;
            r.classList.toggle('ypoff', !on);
            const cv = r.querySelector(':scope>.ypcv');
            if (cv && cv._ps) cv._ps.vis = on;
            if (on) pKick();
          }),
        )
      : null;
  /* 3D egilish: barmoq/sichqoncha + giroskop (iOS ruxsati birinchi bosishda so'raladi; rad etilsa — faqat barmoq) */
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  let GYA = 0,
    GYQ = 0;
  function pGyroAsk() {
    if (GYQ) return;
    GYQ = 1;
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') D.requestPermission().catch(() => {});
  }
  function pTilt(el) {
    if (el._tl) return;
    el._tl = 1;
    let tx = 0,
      ty = 0,
      rx = 0,
      ry = 0,
      raf = 0,
      act = 0;
    const em = el.querySelector('.yemb'),
      st = el.style;
    const step = () => {
      rx += (tx - rx) * 0.14;
      ry += (ty - ry) * 0.14;
      st.setProperty('--rx', rx.toFixed(2) + 'deg');
      st.setProperty('--ry', ry.toFixed(2) + 'deg');
      st.setProperty('--gx', (50 + ry * 5).toFixed(1) + '%');
      st.setProperty('--gy', (20 - rx * 6).toFixed(1) + '%');
      if (em) {
        em.style.setProperty('--px', (ry * 0.5).toFixed(1) + 'px');
        em.style.setProperty('--py', (-rx * 0.5).toFixed(1) + 'px');
      }
      raf = Math.abs(tx - rx) + Math.abs(ty - ry) > 0.02 ? requestAnimationFrame(step) : 0;
    };
    const go = () => {
        if (!raf) raf = requestAnimationFrame(step);
      },
      rs = () => {
        tx = ty = 0;
        act = 0;
        go();
      };
    el.addEventListener(
      'pointermove',
      e => {
        if (lite()) return;
        const r = el.getBoundingClientRect();
        ty = ((e.clientX - r.left) / r.width - 0.5) * 12;
        tx = -((e.clientY - r.top) / r.height - 0.5) * 9;
        act = 1;
        go();
      },
      { passive: true },
    );
    el.addEventListener('pointerleave', rs);
    el.addEventListener('pointercancel', rs);
    el.addEventListener('pointerup', e => {
      if (e.pointerType !== 'mouse') rs();
    });
    el.addEventListener('pointerdown', pGyroAsk, { passive: true });
    el._gyro = (b, g) => {
      if (act || lite() || el.classList.contains('ypoff')) return;
      tx = clamp(-(b - 40) / 3, -7, 7);
      ty = clamp(g / 3, -9, 9);
      go();
    };
    if (!GYA) {
      GYA = 1;
      addEventListener('deviceorientation', e => {
        if (e.beta == null) return;
        document.querySelectorAll('.yphero[data-tilt]').forEach(h => {
          h._gyro && h._gyro(e.beta, e.gamma);
        });
      });
    }
  }
  /* chizilgandan keyin: egilish, uchqunlar, pauza kuzatuvi */
  function pmFx(root) {
    if (!root) return;
    PRO.forEach(r => {
      if (!r.isConnected) {
        pio && pio.unobserve(r);
        PRO.delete(r);
      }
    });
    root.querySelectorAll('[data-tilt]').forEach(pTilt);
    (root.classList.contains('ypfx') ? [root] : [...root.querySelectorAll('.ypfx')]).forEach(r => {
      if (pio && !PRO.has(r)) {
        PRO.add(r);
        pio.observe(r);
      }
      const cv = r.querySelector(':scope>.ypcv');
      if (cv && !cv._ps && !lite()) {
        cv._ps = new PS(cv);
        PSS.add(cv._ps);
      }
    });
    pKick();
  }

  /* Premium sahifasi: 4 slayd × 3,75 s (ovozsiz, CSS/JS), chap 30% — oldingisi, qolgani — keyingisi, «O‘tkazib yuborish»; lite — darhol narx */
  const SL = [
    { t: 'Cheksiz mashq va Blits', x: 'Bepulda har rejim kuniga 1 marta. Premium bilan — xohlagancha.', k: 'inf' },
    { t: 'Barcha o‘yinlar', x: 'Har fanning o‘z o‘yinlari — tez, qiziq va foydali.', k: 'gm' },
    {
      t: 'Fan imtihoni cheksiz',
      x: 'Bepulda haftasiga 1 marta, Premium bilan — cheksiz. Xato kitobidagi savollarni mustahkamlang.',
      k: 'sim',
    },
    { t: 'Kartochkalar to‘liq', x: 'Barcha atama va ta’riflar, shaxsiy tahlil va batafsil izohlar.', k: 'cd' },
  ];
  const SLMS = 3750;
  let PMI = 0,
    PMTm = 0,
    PMR = null,
    PMW = '';
  const INF = 'M75 75C75 38 118 38 130 75S185 112 185 75 142 38 130 75 75 112 75 75Z';
  function pmVis(k) {
    if (k === 'inf')
      return (
        '<div class="ypinf ypflt"><svg viewBox="0 0 260 150" aria-hidden="true"><path class="ext" transform="translate(0 8)" d="' +
        INF +
        '"/><path class="base" d="' +
        INF +
        '"/><path class="hl" transform="translate(-1 -6)" d="M88 60C100 46 116 52 126 66M164 52c10 2 16 8 18 16"/><path class="run" pathLength="100" d="' +
        INF +
        '"/></svg></div><div class="ypbolt"><svg viewBox="0 0 24 24" aria-hidden="true">' +
        PI.bolt +
        '</svg></div>'
      );
    if (k === 'gm')
      return (
        '<div class="yptiles">' +
        [
          ['puzzle', '#34EDB4', '#0E8F78'],
          ['game', '#A19C93', '#57544C'],
          ['target', '#C0BDB6', '#605C53'],
        ]
          .map(([i, a, b], j) => '<i style="--i:' + j + ';--c1:' + a + ';--c2:' + b + '">' + pic(i) + '</i>')
          .join('') +
        '</div>'
      );
    if (k === 'sim')
      return (
        '<div class="ypgau ypflt"><svg class="g" viewBox="0 0 160 160" aria-hidden="true"><circle class="tr" cx="80" cy="80" r="66"/><circle class="pg" cx="80" cy="80" r="66" pathLength="100"/></svg><div class="num">5<small>a’lo · 86%</small></div>' +
        '<svg class="cap" viewBox="0 0 120 80" aria-hidden="true"><path d="M30 38v20c0 9 60 9 60 0V38L60 50z" fill="#191816" stroke="#3E3C36" stroke-width="2"/><path d="M4 30 60 8l56 22-56 22z" fill="url(#ypcapg)" stroke="#7A746A" stroke-width="2" stroke-linejoin="round"/><path d="M20 28 60 12" stroke="rgba(255,255,255,.35)" stroke-width="3" stroke-linecap="round"/><path d="M60 30 98 40v22" stroke="url(#ypcg)" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="98" cy="66" r="6" fill="url(#ypcg)"/><circle cx="60" cy="30" r="4" fill="url(#ypcg)"/></svg></div>'
      );
    return (
      '<div class="ypc4"><div class="ypflip"><div class="fr">Qasd</div><div class="bk">Oqibatini anglab, istab harakat qilish</div></div>' +
      '<div class="ypchart"><div class="bs">' +
      [78, 62, 30, 88, 54]
        .map((h, i) => '<i style="--h:' + h + '%;--i:' + i + '"' + (h < 40 ? ' class="lo"' : '') + '></i>')
        .join('') +
      '</div><small>Shaxsiy tahlil</small></div></div>'
    );
  }
  function pmSlide(i) {
    const el = $('yPmS');
    if (!el) return;
    PMI = i;
    clearTimeout(PMTm);
    const s = SL[i];
    $('yPm').classList.remove('end');
    $('yPm')
      .querySelectorAll('.bars i')
      .forEach((b, j) => {
        b.className = j < i ? 'done' : j === i ? 'run' : '';
      });
    el.innerHTML =
      '<div class="ypsl"><div class="ypill">' +
      pmVis(s.k) +
      '</div><div class="dsp ypt">' +
      s.t +
      '</div><div class="ypx2">' +
      s.x +
      '</div></div>';
    $('yPmF').innerHTML = '';
    PMTm = setTimeout(() => (i < SL.length - 1 ? pmSlide(i + 1) : yPmEnd()), SLMS);
  }
  function pmPlan() {
    const r = PMR,
      p = pp() || {};
    if (!r) return p; // sub.status — eng yangi narx (taklif / jamoa)
    const m = (r.plans || []).find(x => x.k === 'm') || {};
    return {
      price: r.price,
      full: r.full,
      days: r.days,
      offerUntil: r.offerUntil || 0,
      offerK: p.offerK || '',
      team: m.team ? 1 : 0,
      trialDays: !r.on && !r.trialUsed && r.trialDays > 0 ? r.trialDays : 0,
      yr: (r.plans || []).find(x => x.k === 'y'),
    };
  }
  window.yPmEnd = () => {
    clearTimeout(PMTm);
    const el = $('yPmS'),
      f = $('yPmF');
    if (!el) return;
    PMI = SL.length;
    $('yPm').classList.add('end');
    $('yPm')
      .querySelectorAll('.bars i')
      .forEach(b => {
        b.className = 'done';
      });
    const p = pmPlan();
    el.innerHTML =
      '<div class="ypend">' +
      pEmb('big') +
      '<div class="dsp ypt">Doyse Premium</div><div class="ypx2">Bitta obuna — barcha fanlar</div>' +
      '<ul class="ypchk">' +
      SL.map(s => '<li><span>' + pic('check') + '</span>' + s.t + '</li>').join('') +
      '</ul>' +
      (p.price
        ? '<div class="ypgb ypbig">' +
          priceH(p) +
          (p.yr && p.yr.price
            ? '<div class="yt2">yoki yillik: <span class="notr">' +
              fmt(p.yr.price) +
              '</span> so‘m · <span class="notr">' +
              (p.yr.days + (p.yr.creditDays || 0)) +
              '</span> kun</div>'
            : '') +
          '</div>'
        : '') +
      '</div>';
    f.innerHTML =
      '<button class="yppb" onclick="yPmBuy()">Premium olish</button>' +
      (p.trialDays && !disc(p)
        ? '<button class="ypgbtn" onclick="yTrial()"><span class="notr">' +
          p.trialDays +
          '</span> kun bepul sinab ko‘ring</button>'
        : '');
    pmTimers();
  };
  window.yPrem = o => {
    o = o || {};
    if ((prem() && !o.force) || koM()) return premPlans();
    if (!auth()) {
      try {
        return needId();
      } catch (e) {
        return;
      }
    }
    hap('light');
    pmDefs();
    let el = $('yPm');
    if (!el) {
      el = document.createElement('section');
      el.id = 'yPm';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Doyse Premium');
      document.body.appendChild(el);
    }
    PMW = o.why || '';
    PMR = null;
    el.className = 'open noic ypfx';
    el.innerHTML =
      pAur(40, 0) +
      '<div class="bars" aria-hidden="true">' +
      SL.map(() => '<i><b></b></i>').join('') +
      '</div><div class="top"><button class="yqx" onclick="yPmClose()" aria-label="Yopish">' +
      pic('x') +
      '</button><span class="br">' +
      pEmb('xs') +
      'Doyse Premium</span><button class="skip" onclick="yPmEnd()">O‘tkazib yuborish</button></div>' +
      (PMW === 'limit' ? '<div class="ypwhy">Bugungi bepul savollar tugadi. Premium bilan — cheksiz.</div>' : '') +
      '<div class="stage" id="yPmS"></div><div class="foot" id="yPmF"></div>';
    $('yPmS').onclick = e => {
      if (PMI >= SL.length) return;
      const r = e.currentTarget.getBoundingClientRect();
      if (e.clientX < r.left + r.width * 0.3) pmSlide(Math.max(0, PMI - 1));
      else if (PMI < SL.length - 1) pmSlide(PMI + 1);
      else yPmEnd();
    };
    try {
      const B = TGW && TGW.BackButton;
      if (B) {
        B.offClick(yPmClose);
        B.onClick(yPmClose);
        B.show();
      }
    } catch (e) {}
    yApi({ a: 'sub.status' })
      .then(r => {
        if (r && r.ok) {
          PMR = r;
          if (PMI >= SL.length) yPmEnd();
        }
      })
      .catch(() => {});
    if (lite() || o.end) yPmEnd();
    else pmSlide(0);
    pmFx(el);
  };
  window.yPmClose = () => {
    clearTimeout(PMTm);
    const el = $('yPm');
    if (el) el.className = '';
    try {
      const B = TGW && TGW.BackButton;
      if (B) {
        B.offClick(yPmClose);
        if (!($('yL') && $('yL').classList.contains('open'))) B.hide();
      }
    } catch (e) {}
  };
  window.yPmBuy = () => {
    hap('medium');
    yPmClose();
    if ($('yL') && $('yL').classList.contains('open')) yClose();
    premPlans();
  };
  /* Taklif lahzalari (11.10, 8-poll #4): (a) kunlik bepul limit, (b) zo'r natija / unvon, (c) yakshanba 18:00–20:00 musobaqa oldidan, (d) 3-ochilishda.
   Har biri kuniga ko'pi bilan 1 marta (localStorage dy_ypm_<k> = kun); jonli seminar / xona paytida — yo'q; seminar oldidan — yo'q. Lite: slaydsiz. */
  const tkNow = () => new Date(Date.now() + H5),
    tkDay = () => tkNow().toISOString().slice(0, 10);
  let PMS = 0; // shu ochilishda avtomatik taklif (c/d) ko'rsatildi
  function pmBusy() {
    return (
      prem() ||
      koM() ||
      !auth() ||
      !!window.XLIVE ||
      (typeof CR !== 'undefined' && !!CR) ||
      (typeof ROOMP !== 'undefined' && !!ROOMP) ||
      !!($('yPm') && $('yPm').classList.contains('open')) ||
      !!($('yL') && $('yL').classList.contains('open'))
    );
  }
  function pmOnce(k, auto) {
    if ((auto && (PMS || pmBusy())) || koM() || prem()) return false;
    const d = tkDay();
    if (ld('ypm_' + k, '') === d) return false;
    sv('ypm_' + k, d);
    if (auto) PMS = 1;
    return true;
  }
  const _ls = window.limitSheet;
  window.yLimit = window.limitSheet = r => {
    if (pmOnce('lim')) return yPrem({ why: 'limit' });
    if (typeof _ls === 'function') return _ls(r);
    yPrem({ why: 'limit', end: 1 });
  };
  const softH = (t, x) => (
    pmDefs(),
    '<div class="ypc ypsoft ypfx" onclick="' +
      'yOvClose();closeSheet();yPrem()' +
      '"><div class="yedge" aria-hidden="true"><i></i></div><div class="yrow">' +
      pEmb('s') +
      '<div class="ycol"><div class="yt1">' +
      t +
      '</div><div class="yt2">' +
      x +
      '</div></div><span class="yppb s">Ko‘rish</span></div></div>'
  );
  // (b) natija ekrani: 10/10 (≥ 5 savol) — yumshoq karta
  function pmGood(L, great) {
    if (!great || !L || !pmOnce('good')) return;
    const box = L.querySelector('.yres'),
      sp = box && box.querySelector('div[style*="min-height:8px"]');
    if (!box) return;
    const d = document.createElement('div');
    d.style.width = '100%';
    d.innerHTML = softH('Zo‘r natija! Shu sur’atni saqlang', 'Premium bilan — cheksiz mashq, Blits va barcha o‘yinlar');
    box.insertBefore(d, sp || null);
  }
  // (c) yakshanba 18:00–19:59 (Toshkent): haftalik musobaqa 20:00 da; (d) 3-ochilishdan boshlab bir marta
  function pmBoot() {
    const n = (+ld('yOpen', 0) || 0) + 1;
    sv('yOpen', n);
    setTimeout(() => {
      if (
        pmBusy() ||
        ($('introW') && !$('introW').classList.contains('hide')) ||
        ($('sheet') && $('sheet').classList.contains('on'))
      )
        return;
      const t = tkNow();
      if (t.getUTCDay() === 0 && t.getUTCHours() >= 18 && t.getUTCHours() < 20 && pmOnce('sud', 1))
        return sheet(
          '<div class="noic" style="text-align:center"><div style="font-size:46px">🏆</div><h2 style="margin:6px 0">Bugun 20:00 da haftalik musobaqa</h2><div class="dim" style="font-size:14px;line-height:1.55;margin-bottom:14px">TOP-10 ga coin. Premium bilan cheksiz Blits va o‘yinlarda hozirdan tayyorlaning.</div></div>' +
            '<button class="ybtn gold w shine" style="height:52px" onclick="closeSheet();yPrem()">⭐ Premium’ni ko‘rish</button><button class="ybtn gh w" style="margin-top:8px" onclick="closeSheet()">Keyinroq</button>',
        );
      if (n >= 3 && !ld('ypm_open3', 0) && pmOnce('open3', 1)) {
        sv('ypm_open3', 1);
        yPrem();
      }
    }, 3500);
  }

  /* ---------- o'rnatish: eski ekranlarni almashtirish ---------- */
  function install() {
    if (install.d) return;
    install.d = 1;
    HTML.classList.add('y33');
    if (!$('yBg')) {
      const b = document.createElement('div');
      b.id = 'yBg';
      b.innerHTML =
        '<div class="wave"><svg viewBox="0 0 1200 160" preserveAspectRatio="none"><path d="M0 90 Q150 40 300 90 T600 90 T900 90 T1200 90 V160 H0Z"/></svg><svg viewBox="0 0 1200 160" preserveAspectRatio="none"><path d="M0 110 Q150 70 300 110 T600 110 T900 110 T1200 110 V160 H0Z"/></svg></div>';
      document.body.prepend(b);
    }
    if (typeof KO !== 'undefined' && KO) document.body.classList.add('ko');
    yHdr();
    yNav();
    yTheme();
    mqGuard();
    xkHooks();
    // tab ekranlari
    window.centerPaint = () => {
      try {
        homeExtras();
      } catch (e) {}
      try {
        if (typeof fanApply === 'function') fanApply();
      } catch (e) {}
      if (TAB === 'home') yHome();
    };
    window.renderStat = () => {
      if (TAB === 'stat') yProfil();
    };
    const _rp = window.renderPath;
    window.renderPath = function () {
      const r = _rp.apply(this, arguments);
      try {
        yPath();
      } catch (e) {
        console.error(e);
      }
      return r;
    };
    window.v3Doy = () => {
      if (TAB === 'doy') yDoy();
    };
    const _rc = window.renderCls;
    window.renderCls = function () {
      const c = $('cls');
      if (typeof CR !== 'undefined' && CR) {
        c && c.classList.remove('y0');
        return _rc.apply(this, arguments);
      }
      c && c.classList.add('y0');
      yCls();
      if (typeof ROOMP !== 'undefined' && ROOMP && !yCls._auto) {
        yCls._auto = 1;
        setTimeout(() => joinRoom(ROOMP), 50);
      }
    };
    const _vb = window.v3Badge;
    if (typeof _vb === 'function')
      window.v3Badge = function () {
        const r = _vb.apply(this, arguments);
        try {
          const b = document.querySelector('#yHdr .yib');
          if (b) {
            const d = b.querySelector('.nd'),
              n = newsNew();
            if (n && !d) b.insertAdjacentHTML('beforeend', '<span class="nd"></span>');
            else if (!n && d) d.remove();
          }
        } catch (e) {}
        return r;
      };
    const _th = window.v3Theme;
    window.v3Theme = function () {
      try {
        _th && _th.apply(this, arguments);
      } catch (e) {}
      yTheme();
      try {
        yHdr();
      } catch (e) {}
    };
    const _sh = window.show;
    window.show = function (v) {
      const r = _sh.apply(this, arguments);
      const hd = $('yHdr'),
        rw = $('yRoleW'),
        hide = v === 'onb' || v === 'play' || v === 'res';
      if (hd) hd.style.display = hide ? 'none' : '';
      if (rw) rw.style.display = hide ? 'none' : '';
      return r;
    };
    const _go = window.go;
    window.go = function (v) {
      const L = TABS.map(t => t[0]),
        dir = L.indexOf(v) >= L.indexOf(TAB) ? 1 : -1;
      if (L.includes(v)) TAB = v;
      else if (v === 'mist' || v === 'jild') TAB = v;
      const r = _go.apply(this, arguments);
      yInd();
      try {
        if (v === 'home') yHome();
        else if (v === 'mashq') yMashq();
        else if (v === 'stat') yProfil();
        else if (v === 'doy') yDoy();
        else if (v === 'mist') {
        }
      } catch (e) {
        console.error(e);
      }
      if (v !== 'play') window.scrollTo(0, 0);
      return r;
    };
    const vis = TABS.map(t => t[0]).find(v => $(v) && !$(v).classList.contains('hide'));
    if (vis) {
      TAB = vis;
      yNav();
      if (vis === 'cls') window.renderCls();
      else yRepaint();
    }
    yRoles();
    yLoad().then(() => pairJoin());
    pmBoot();
    setInterval(() => {
      if (!document.hidden) yLoad();
    }, 5 * 60e3);
  }
  // bootMain dan keyin (dhn.js o'ramlari ustidan — bu qatlam eng tashqi bo'ladi)
  // eski «Doyse yangilandi» (v21) oynasi — v33 ekranlari o'rnida eskirgan
  window.newsV21 = () => {};
  const _bm = window.bootMain;
  window.bootMain = function () {
    const r = _bm.apply(this, arguments);
    try {
      if (ME) install();
    } catch (e) {
      console.error(e);
    }
    return r;
  };
  // v33: jonli seminar yordamlari (50/50, maslahat) — do'kondagi inventar H.inv.h5/hn; talaba.html lvHelp ishlatadi (ses.help)
  window.yInv = () => (H && H.inv) || {};
})();
