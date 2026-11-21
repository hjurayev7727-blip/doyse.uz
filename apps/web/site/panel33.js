/* DOYSE v33 — ustoz/admin paneli (C2). Dizayn: dizayn/v33/namuna.html (egasi tasdiqlagan). Qarorlar: docs/QARORLAR-v33.md. API: docs/API-v33-S2.md, API-v32.md.
   Rol almashtirgich «Talaba · Ustoz · Admin» (bir nechta roli borlarga); Ustoz: Bugun · Seminar · Guruhim · Jurnal · Vazifa; Admin: Bugun · Pul · Odamlar · Kontent · Yana.
   Seminar: konstruktor (ses.tpl, ses.plans) → lobbi → pult (ses.cmd, ses.pult, WebSocket; server boshqaradi — telefon uxlasa ham davom etadi) → dars hisoboti (ses.report).
   Globallar: data.js (api, esc, GROUPS, MISSIONS, TG, groupsSync, botLink), shtab21.js (renderXab, renderShk, renderAmal). */
const $ = id => document.getElementById(id);
const LS = 'dyT_';
function sv(k, v) {
  try {
    localStorage.setItem(LS + k, JSON.stringify(v));
  } catch (e) {}
}
function ld(k, d) {
  try {
    const v = localStorage.getItem(LS + k);
    return v ? JSON.parse(v) : d;
  } catch (e) {
    return d;
  }
}
let TOK = (() => {
    const t = ld('tok', null);
    return t && t.exp > Date.now() ? t.t : '';
  })(),
  ME = { role: 'a', name: '', groups: [] },
  VIEW = ld('pnView', 'a'),
  TAB = 'bugun',
  GR = ld('pnGr', ''),
  TD = null,
  GEN = 0;
const TGW = () => {
  const W = window.Telegram && Telegram.WebApp;
  return W && W.initData ? W : null;
};
async function adm(o, noRetry, ms) {
  const r = await api(Object.assign({ tok: TOK }, o), ms || 15000, 0, !!noRetry);
  if (r && r.err === 'auth') {
    TOK = '';
    sv('tok', null);
    location.reload();
  }
  return r;
}
const q0 = o => adm(o, true).catch(() => null); // ixtiyoriy ma'lumot — xato bo'lsa sahifa baribir chiziladi
// 22.10 (tezlik): arxivning yengil ro'yxati (mavzu/sana), 60 s keshda — har tab ~477 KB yuklamasin; Jurnal to'liq arxivni o'zi oladi
let ARC = null;
const archS = () =>
  ARC && Date.now() - ARC.t < 60e3
    ? Promise.resolve(ARC.v)
    : q0({ a: 'arch.list', slim: 1 }).then(v => {
        if (v && v.ok) ARC = { t: Date.now(), v };
        return v;
      });
// 22.10: panel xatolari kunlik jurnalga (cerr, k:'panel')
window.addEventListener('error', e => {
  try {
    api(
      {
        a: 'cerr',
        k: 'panel',
        m:
          String(e.message || '') +
          ' @' +
          String(e.filename || '')
            .split('/')
            .pop() +
          ':' +
          (e.lineno || 0),
        u: navigator.userAgent.slice(0, 80),
        gr: typeof GR === 'string' ? GR : '',
      },
      4000,
      0,
      true,
    ).catch(() => {});
  } catch (x) {}
});
const sum = n => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const tc = s => String(s || '').replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
const p2 = n => String(n).padStart(2, '0'),
  tm = t => {
    const d = new Date(t);
    return p2(d.getHours()) + ':' + p2(d.getMinutes());
  },
  dd = t => {
    const d = new Date(t);
    return p2(d.getDate()) + '.' + p2(d.getMonth() + 1);
  };
const ago = t => {
  const s = Math.max(0, ((Date.now() - t) / 1000) | 0);
  return s < 60 ? 'hozirgina' : s < 3600 ? ((s / 60) | 0) + ' daq oldin' : ((s / 3600) | 0) + ' soat oldin';
};
const WD2 =
  typeof LANG !== 'undefined' && LANG === 'ru'
    ? ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
    : ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh']; // 2 harfli qisqartmalar lug‘atga qo‘yilmaydi (ismlardagi «Sh.» bilan to‘qnashadi)
const WD = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'],
  MO = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const today = () => {
  const d = new Date();
  return WD[d.getDay()] + ', ' + d.getDate() + '-' + MO[d.getMonth()];
};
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
};
const ARF = {
    d: ['dhn', 'DHN'],
    x: ['xoh', 'XOH'],
    k: ['kh', 'KH'],
    f: ['fh', 'FH'],
    q: ['mol', 'Moliya'],
    u: ['mul', 'Mulk'],
    w: ['mh', 'Mehnat'],
  },
  ARN = Object.assign({}, DHN_NM);
const mnom = mid => {
  const a = ARF[String(mid || '')[0]];
  if (a && /^[dxkfquw](\d\d|mx)$/.test(mid)) {
    if (mid.endsWith('mx')) return a[1] + ' · o‘tilgan mavzular';
    return Number(mid.slice(1)) + '-mavzu. ' + (ARN[mid] || '');
  }
  const m = MISSIONS.find(x => x.id === mid);
  return m ? Number(m.n) + '-mavzu. ' + m.nom : mid || '';
};
const mshort = mid => {
  const m = MISSIONS.find(x => x.id === mid);
  return m ? m.nom : ARN[mid] || mnom(mid);
};
const FANS = {
  jh: ['⚖️', 'Jinoyat huquqi'],
  dhn: ['🏛️', 'DHN'],
  xoh: ['🌐', 'Xalqaro ommaviy huquq'],
  kh: ['🇺🇿', 'Konstitutsiyaviy huquq'],
  fh: ['📜', 'Fuqarolik huquqi'],
  mol: ['💰', 'Moliya huquqi'],
  mul: ['🏠', 'Mulk huquqi'],
  mh: ['👷', 'Mehnat huquqi'],
};
const ARG = { DHN: 'dhn', XOH: 'xoh', KH: 'kh', FH: 'fh', MOL: 'mol', MUL: 'mul', MH: 'mh' },
  fanOf = g => ARG[String(g)] || 'jh',
  grL = g => (ARG[String(g)] ? g + '-1' : String(g || '')),
  isAr = f => f && f !== 'jh';
const grN = g => (ARG[String(g)] ? String(g) : g + '-guruh');
const myGroups = () => (ME.role === 'a' ? GROUPS : ME.groups).filter(g => g !== 'MEHMON');
let ROWS = [];
const RI = x => (ROWS.push(x), ROWS.length - 1); // onclick ga ism/pk qo'yilmaydi (apostrof) — indeks

/* ---------- ko'rinish yordamchilari (namuna) ---------- */
const FANC = ['#F5B83D', '#12A27A', '#F5C451', '#F28B9C', '#D9D4CB', '#10B981', '#84CC16', '#F97316'];
const TC = {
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
const tile = (e, c = 'teal', cls = '') =>
  '<span class="tile ' + cls + '" style="--a:' + TC[c][0] + ';--b:' + TC[c][1] + '"><span>' + e + '</span></span>';
const cnt = (n, s = '') =>
  '<span class="cnt" data-n="' + (Number(n) || 0) + '" data-s="' + s + '">' + sum(n) + s + '</span>';
const fanbar = () => '<div class="fan">' + FANC.map(c => '<s style="background:' + c + '"></s>').join('') + '</div>';
const chev = '<svg class="chev" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>';
const ini = n =>
  String(n || '?')
    .trim()
    .split(/\s+/)
    .map(w => w[0] || '')
    .slice(0, 2)
    .join('')
    .toUpperCase();
const AVC = ['teal', 'violet', 'blue', 'pink', 'green', 'coral', 'gold', 'cyan'],
  avc = n => AVC[[...String(n)].reduce((a, c) => a + c.charCodeAt(0), 0) % AVC.length];
const av = (n, c) => {
  c = c || avc(n);
  return (
    '<span class="av" style="background:linear-gradient(140deg,' +
    TC[c][0] +
    ',' +
    TC[c][1] +
    ')">' +
    esc(ini(n)) +
    '</span>'
  );
};
function ring(pct, size, stroke, inner, track, col, id) {
  const r = (size - stroke) / 2,
    C = 2 * Math.PI * r;
  pct = Math.max(0, Math.min(1, pct || 0));
  return (
    '<div class="ring" style="width:' +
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
    '" style="stroke:' +
    (track || 'var(--card2)') +
    '" stroke-width="' +
    stroke +
    '"/><circle ' +
    (id ? 'id="' + id + '" ' : '') +
    'class="rp" cx="' +
    size / 2 +
    '" cy="' +
    size / 2 +
    '" r="' +
    r +
    '" style="stroke:' +
    (col || 'var(--ac)') +
    '" stroke-width="' +
    stroke +
    '" stroke-dasharray="' +
    C +
    '" stroke-dashoffset="' +
    C +
    '" data-to="' +
    C * (1 - pct) +
    '"/></svg><div class="rv">' +
    inner +
    '</div></div>'
  );
}
const I = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  users:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  book: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20M8 8h8M8 12h6"/>',
  task: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="m8 9 1.5 1.5L12 8M8 15l1.5 1.5L12 14M14.5 9.5H16M14.5 15.5H16"/>',
  pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2M7 6l9-3 1 3"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  grid: '<circle cx="6" cy="6" r="1.6"/><circle cx="12" cy="6" r="1.6"/><circle cx="18" cy="6" r="1.6"/><circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/><circle cx="6" cy="18" r="1.6"/><circle cx="12" cy="18" r="1.6"/><circle cx="18" cy="18" r="1.6"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
};
const ic = (n, s = 24) => '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '">' + I[n] + '</svg>';
const LOGO =
  '<svg viewBox="30 40 140 140"><g transform="rotate(-34 100 156)"><rect x="80" y="54" width="40" height="100" rx="8" fill="#F5B83D" stroke="#0B2A26" stroke-width="7"/></g><g><rect x="80" y="54" width="40" height="100" rx="8" fill="#F28B9C" stroke="#0B2A26" stroke-width="7"/></g><g transform="rotate(34 100 156)"><rect x="80" y="54" width="40" height="100" rx="8" fill="#F97316" stroke="#0B2A26" stroke-width="7"/></g><path d="M40 104a8 8 0 0 1 8-8h104a8 8 0 0 1 8 8v58a12 12 0 0 1-12 12H52a12 12 0 0 1-12-12z" fill="#1A9E89" stroke="#0B2A26" stroke-width="8" stroke-linejoin="round"/><path d="M50 108h100" stroke="#fff" stroke-width="5" opacity=".4" stroke-linecap="round"/></svg>';
const lite = () =>
  document.documentElement.classList.contains('lite') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const li = (e, c, t, d, on, right) =>
  '<div class="li' +
  (on ? ' pr" data-act="' + on : '') +
  '">' +
  tile(e, c, 'sm') +
  '<div class="col"><div class="t1" style="font-size:14px">' +
  t +
  '</div>' +
  (d ? '<div class="t2" style="font-size:11.5px">' + d + '</div>' : '') +
  '</div>' +
  (right == null ? (on ? chev : '') : right) +
  '</div>';
const SKEL =
  '<div class="card"><i class="sk" style="width:62%"></i><i class="sk" style="width:90%"></i><i class="sk" style="width:48%"></i></div><div class="card"><i class="sk" style="width:80%"></i><i class="sk" style="width:55%"></i></div>';

/* ---------- toast, varaq, tasdiq, haptika ---------- */
function toast(t) {
  const e = $('toast');
  e.textContent = t;
  e.classList.add('on');
  clearTimeout(e._t);
  e._t = setTimeout(() => e.classList.remove('on'), Math.max(1800, Math.min(5000, String(t).length * 55)));
}
function vib(k) {
  try {
    const H = TGW() && Telegram.WebApp.HapticFeedback;
    if (H) {
      if (k === 'success' || k === 'error' || k === 'warning') H.notificationOccurred(k);
      else H.impactOccurred(k || 'medium');
      return;
    }
  } catch (e) {}
  try {
    navigator.vibrate && navigator.vibrate(k === 'error' ? [30, 40, 30] : 14);
  } catch (e) {}
}
let SHD = null;
function sheet(h) {
  const s = $('sheet');
  s.innerHTML = '<div class="grab"></div>' + h;
  $('scrim').classList.add('open');
  s.classList.add('open');
  s.scrollTop = 0;
  return s;
}
function closeSh(v) {
  $('scrim').classList.remove('open');
  $('sheet').classList.remove('open');
  const f = SHD;
  SHD = null;
  if (f) f(v);
}
window.xConfirm = (m, o) =>
  new Promise(r => {
    o = o || {};
    if (SHD) SHD(false);
    sheet(
      '<div class="xcf"><p>' +
        esc(m).replace(/\n/g, '<br>') +
        '</p><div class="xbtns"><button class="btn gh" data-act="closeSh(false)">' +
        esc(o.no || 'Bekor qilish') +
        '</button><button class="btn' +
        (o.danger ? ' no' : '') +
        '" data-act="closeSh(true)">' +
        esc(o.ok || 'Tasdiqlash') +
        '</button></div></div>',
    );
    SHD = r;
    vib('warning');
  });
window.xPrompt = (m, v, o) =>
  new Promise(r => {
    o = o || {};
    if (SHD) SHD(null);
    sheet(
      '<div class="xcf"><p>' +
        esc(m).replace(/\n/g, '<br>') +
        '</p><input id="xPin" value="' +
        esc(v == null ? '' : v) +
        '" autocomplete="off" data-act-enter="xPok()"><div class="xbtns"><button class="btn gh" data-act="closeSh(null)">Bekor qilish</button><button class="btn" data-act="xPok()">' +
        esc(o.ok || 'Saqlash') +
        '</button></div></div>',
    );
    SHD = r;
    setTimeout(() => {
      const i = $('xPin');
      if (i) {
        i.focus();
        i.select();
      }
    }, 280);
  });
function xPok() {
  const i = $('xPin');
  closeSh(i ? i.value : null);
}

/* ---------- tema (Telegram / tizim) va oddiy rejim ---------- */
function themeSet() {
  const W = window.Telegram && Telegram.WebApp,
    dark = W && W.colorScheme ? W.colorScheme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = 'light'; /* 15.11: faqat yorug' tema */
  try {
    if (W && W.setHeaderColor) {
      const c = dark ? '#061210' : '#EDF3F1';
      W.setHeaderColor(c);
      W.setBackgroundColor(c);
      W.setBottomBarColor && W.setBottomBarColor(c);
    }
  } catch (e) {}
}
function liteSet(on) {
  if (on != null) sv('lite', on ? 1 : 0);
  const v = ld('lite', null);
  document.documentElement.classList.toggle(
    'lite',
    v == null ? (navigator.hardwareConcurrency || 8) <= 2 || (navigator.deviceMemory || 8) <= 2 : !!v,
  );
}
matchMedia('(prefers-color-scheme: dark)').addEventListener &&
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', themeSet);
themeSet();
liteSet();

/* ---------- kirish: Telegram (tg.alogin) yoki parol ---------- */
function loadTg() {
  return new Promise(r => {
    if (window.Telegram && Telegram.WebApp) return r(true);
    const s = document.createElement('script');
    s.src = 'https://telegram.org/js/telegram-web-app.js';
    s.onload = () => r(!!(window.Telegram && Telegram.WebApp));
    s.onerror = () => r(false);
    document.head.appendChild(s);
  });
}
// doska QR: Mini App startapp=dk_<kod> bilan (talaba.html ustozni shu yerga hash bilan yuboradi) yoki ?dk=<kod> (bot nomi yo'q bo'lsa)
const DKP = (() => {
  let sp = '';
  try {
    const h = new URLSearchParams(location.hash.slice(1));
    sp = h.get('tgWebAppStartParam') || new URLSearchParams(h.get('tgWebAppData') || '').get('start_param') || '';
  } catch (e) {}
  const q = new URLSearchParams(location.search).get('dk');
  return /^dk_[A-Za-z0-9]+$/.test(sp) ? sp : q && /^[A-Za-z0-9]+$/.test(q) ? 'dk_' + q : '';
})();
let NOADM = 0; // tg.alogin: akkaunt ulangan, lekin SAYT_ADMINS da yo'q
async function boot() {
  if (/tgWebAppData=/.test(location.hash) && (await loadTg())) {
    const W = Telegram.WebApp;
    try {
      W.ready();
      W.expand();
      W.onEvent('themeChanged', themeSet);
    } catch (e) {}
    themeSet();
    if (!TOK && W.initData) {
      let r;
      try {
        r = await api({ a: 'tg.alogin', init: W.initData });
      } catch (e) {}
      if (r && r.tok) {
        TOK = r.tok;
        sv('tok', { t: r.tok, exp: r.exp });
      } else if (r && r.err === 'noteacher') {
        location.replace('talaba' + location.hash);
        return;
      } else if (r && r.err === 'noadmin') NOADM = 1;
    }
  }
  if (!TOK) {
    $('gateT').innerHTML =
      (NOADM
        ? 'Bu akkaunt shtab admini emas. Admin paroli bilan kiring:'
        : 'DOYSE boti orqali kiring yoki parol bilan:') +
      '<input id="gPw" type="password" placeholder="Parol" style="margin-top:14px" data-act-enter="pwLogin()"><button class="btn w mt" data-act="pwLogin()">Kirish</button><div id="gErr" class="t2" style="color:var(--bad);margin-top:8px"></div>';
    return;
  }
  const w = await adm({ a: 'whoami' });
  if (!w || !w.ok) return;
  ME = { role: w.role, name: w.name || '', groups: w.groups || [] };
  if (w.groups && w.groups.length && w.role === 'a') GROUPS.splice(0, GROUPS.length, ...w.groups);
  if (ME.role !== 'a') VIEW = 't';
  if (!GR || !myGroups().includes(GR)) GR = myGroups()[0] || '';
  groupsSync().catch(() => {});
  const st = new URLSearchParams(location.search).get('t');
  if (st && (NAV[VIEW].some(n => n[0] === st) || st === 'sem')) TAB = st;
  if (st === 'sem' && VIEW === 'a') {
    VIEW = 't';
    sv('pnView', 't');
  } // shtabdan «Ma'ruza → pult»   // bot tugmalari: panel?t=sem
  try {
    const s = JSON.parse(sessionStorage.getItem('dySem') || 'null');
    if (s && s.room) Object.assign(SEM, s);
  } catch (e) {}
  $('gate').style.display = 'none';
  $('app').style.display = '';
  paint();
  go(TAB);
  try {
    if (DKP && sessionStorage.getItem('dyDk') !== DKP) {
      sessionStorage.setItem('dyDk', DKP);
      setTimeout(() => dkScanText(DKP), 400);
    }
  } catch (e) {}
}
async function pwLogin() {
  const pw = $('gPw').value;
  if (!pw) return;
  let r;
  try {
    r = await api({ a: 'login', pw }, 12000, 0, true);
  } catch (e) {
    return ($('gErr').textContent = 'Internet aloqasi yo‘q');
  }
  if (r && r.tok) {
    TOK = r.tok;
    sv('tok', { t: r.tok, exp: r.exp });
    boot();
    return;
  }
  $('gErr').textContent =
    r && r.err === 'locked'
      ? 'Juda ko‘p urinish — keyinroq'
      : r && r.err === 'tgonly'
        ? 'Admin faqat Telegram orqali kiradi — panelni botdan oching'
        : 'Parol noto‘g‘ri';
}
const wide = t => {
  try {
    sessionStorage.setItem('dyWide', '1');
    sessionStorage.setItem('dyGate', String(Date.now()));
    if (t) sessionStorage.setItem('dyTab', t);
  } catch (e) {}
  location.href = 'shtab' + location.hash;
};

/* ---------- sarlavha, rollar, tab-bar ---------- */
const NAV = {
  t: [
    ['bugun', 'Bugun', 'sun'],
    ['sem', 'Seminar', 'qr'],
    ['guruh', 'Guruhim', 'users'],
    ['jur', 'Jurnal', 'book'],
    ['vaz', 'Vazifa', 'task'],
  ],
  a: [
    ['bugun', 'Bugun', 'pulse'],
    ['pul', 'Pul', 'wallet'],
    ['odam', 'Odamlar', 'users'],
    ['kont', 'Kontent', 'layers'],
    ['yana', 'Yana', 'grid'],
  ],
};
const ROLES = () => (ME.role === 'a' ? ['talaba', 'ustoz', 'admin'] : ['talaba', 'ustoz']);
function paint() {
  const A = VIEW === 'a',
    R = A ? 'admin' : 'ustoz';
  document.body.dataset.role = R;
  const nm = ME.role === 'a' && !ME.name ? 'Admin' : ME.name;
  $('hdr').innerHTML =
    '<div class="logo">' +
    LOGO +
    '<div class="wm">Doyse<u>' +
    FANC.map(c => '<s style="background:' + c + '"></s>').join('') +
    '</u></div></div><span class="rb">' +
    (A ? 'Admin' : 'Ustoz') +
    '</span><div class="sp"></div>' +
    '<button class="ib pr" aria-label="Diqqat" data-act="go(\'bugun\')">' +
    ic('bell') +
    (TD && TD._todo ? '<span class="nd"></span>' : '') +
    '</button><button class="ava pr" aria-label="Profil" data-act="meSheet()">' +
    esc(ini(tc(nm))) +
    '</button>';
  const RL = ROLES(),
    ri = RL.indexOf(R);
  $('roles').innerHTML =
    RL.length > 1
      ? '<div class="thumb" style="width:calc((100% - 6px)/' +
        RL.length +
        ');transform:translateX(' +
        ri * 100 +
        '%)"></div>' +
        RL.map(
          r =>
            '<button class="' +
            (r === R ? 'on' : '') +
            '" data-act="roleGo(\'' +
            r +
            '\')"><i style="--c:' +
            { talaba: '#14A38B', ustoz: '#787268', admin: '#D99A1E' }[r] +
            '"></i>' +
            { talaba: 'Talaba', ustoz: 'Ustoz', admin: 'Admin' }[r] +
            '</button>',
        ).join('')
      : '';
  $('roles').style.display = RL.length > 1 ? '' : 'none';
  const cur = NAV[VIEW].some(n => n[0] === TAB) ? TAB : VIEW === 'a' ? 'yana' : 'bugun';
  $('tabs').innerHTML =
    '<div class="ind" id="ind"></div>' +
    NAV[VIEW]
      .map(([id, l, i]) => {
        const b = id === (VIEW === 't' ? 'guruh' : 'bugun') && TD && TD._todo ? TD._todo : '';
        return (
          '<button class="tab' +
          (id === cur ? ' on' : '') +
          '" data-act="go(\'' +
          id +
          '\')">' +
          ic(i) +
          l +
          (b ? '<span class="bd">' + b + '</span>' : '') +
          '</button>'
        );
      })
      .join('');
  requestAnimationFrame(moveInd);
}
function moveInd() {
  const b = document.querySelector('#tabs .tab.on'),
    ind = $('ind');
  if (!b || !ind) return;
  ind.style.width = b.offsetWidth + 'px';
  ind.style.transform = 'translateX(' + (b.offsetLeft - 6) + 'px)';
}
addEventListener('resize', moveInd);
function roleGo(r) {
  vib('light');
  if (r === 'talaba') return koGo(); /* 13.10 (qaror 66): darhol, to'liq ekran — test profil */
  const v = r === 'admin' ? 'a' : 't';
  if (v === VIEW) return;
  DIRN = v === 'a' ? 1 : -1;
  VIEW = v;
  sv('pnView', v);
  TAB = 'bugun';
  TD = null;
  paint();
  go('bugun');
}
function setGr(g) {
  GR = g;
  sv('pnGr', g);
  TD = null;
  go(TAB);
}
let DIRN = 1;
function go(t) {
  pultStop();
  const L = NAV[VIEW].map(x => x[0]);
  if (L.includes(t) && L.includes(TAB)) DIRN = L.indexOf(t) >= L.indexOf(TAB) ? 1 : -1;
  TAB = t;
  ROWS = [];
  paint();
  window.scrollTo(0, 0);
  const g = ++GEN;
  $('view').innerHTML = SKEL;
  setTimeout(() => {
    const v = $('view');
    if (g === GEN && v && v.querySelector('.sk') && !$('slowB'))
      v.insertAdjacentHTML(
        'afterbegin',
        '<div class="card empty" id="slowB">Internet sekin — yuklanmoqda… <b class="pr" style="color:var(--acT)" data-act="goTab()">Qayta urinish</b></div>',
      );
  }, 8000); // 22.10: 8 s dan oshsa
  const P =
    VIEW === 'a'
      ? { bugun: aBugun, pul: aPul, odam: aOdam, kont: aKont, yana: aYana, sem: pSem }
      : { bugun: uBugun, sem: pSem, guruh: uGuruh, jur: uJur, vaz: uVaz };
  Promise.resolve()
    .then(() => (P[t] || P.bugun)(g))
    .catch(e => {
      console.error(e);
      put(
        '<div class="card empty">Aloqa yo‘q yoki xato. <b class="pr" style="color:var(--acT)" data-act="goTab()">Qayta urinish</b></div>',
        g,
      );
    });
}
// sahifani chizish: o'tish animatsiyasi + kartalar ketma-ket paydo bo'ladi (≤300 ms), raqamlar sanaladi
function put(h, g, still) {
  if (g != null && g !== GEN) return false;
  const v = $('view');
  v.innerHTML = '<div class="' + (still ? '' : 'vin') + '" style="--dir:' + DIRN + '">' + h + '</div>';
  if (!still) {
    let i = 0;
    v.firstChild.querySelectorAll(':scope > *').forEach(el => {
      el.classList.add('st');
      el.style.setProperty('--i', Math.min(i++, 6));
    });
  }
  after(v, still);
  return true;
}
function after(root, still) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      root.querySelectorAll('.rp').forEach(c => {
        c.style.strokeDashoffset = c.dataset.to;
      });
      root.querySelectorAll('.bar i[data-w]').forEach(b => {
        b.style.width = b.dataset.w + '%';
      });
      root.querySelectorAll('[data-h]').forEach(b => {
        b.style.transform = 'scaleY(' + b.dataset.h + ')';
      });
      if (!still) root.querySelectorAll('.cnt').forEach(countUp);
      root.querySelectorAll('.seg').forEach(s => {
        const n = s.querySelectorAll('button').length,
          th = s.querySelector('.th'),
          k = [...s.querySelectorAll('button')].findIndex(b => b.classList.contains('on'));
        if (th) {
          th.style.width = 'calc((100% - 6px)/' + n + ')';
          th.style.transform = 'translateX(' + Math.max(0, k) * 100 + '%)';
        }
      });
    }),
  );
}
function countUp(el) {
  const to = +el.dataset.n,
    s = el.dataset.s || '',
    t0 = performance.now();
  if (lite()) {
    el.textContent = sum(to) + s;
    return;
  }
  const f = t => {
    const k = Math.min(1, (t - t0) / 300),
      e = 1 - (1 - k) ** 3;
    el.textContent = sum(to * e) + s;
    if (k < 1) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}
const seg = (L, cur, fn) =>
  '<div class="seg"><div class="th"></div>' +
  L.map(
    (l, i) => '<button class="' + (i === cur ? 'on' : '') + '" data-act="' + fn + '(' + i + ')">' + l + '</button>',
  ).join('') +
  '</div>';
const grChips = fn => {
  const gl = myGroups();
  return gl.length > 1
    ? '<div class="chips" style="margin:0 -16px 12px;padding:0 16px">' +
        gl
          .map(
            g =>
              '<span class="chip' +
              (g === GR ? ' ac' : '') +
              '" data-act="' +
              (fn || 'setGr') +
              "('" +
              g +
              '\')">' +
              FANS[fanOf(g)][0] +
              ' ' +
              esc(grN(g)) +
              '</span>',
          )
          .join('') +
        '</div>'
    : '';
};
const grPick = () =>
  '<span class="chip ac' +
  (myGroups().length > 1 ? ' pr" data-act="grSheet()' : '') +
  '">' +
  FANS[fanOf(GR)][0] +
  ' ' +
  esc(grN(GR)) +
  (myGroups().length > 1 ? ' ▾' : '') +
  '</span>';
function grSheet() {
  sheet(
    '<div class="t1" style="margin-bottom:6px">Guruh</div>' +
      myGroups()
        .map(
          g =>
            '<button class="sa" data-act="closeSh();setGr(\'' +
            g +
            '\')"><span style="width:28px;text-align:center">' +
            FANS[fanOf(g)][0] +
            '</span><span class="col">' +
            esc(grN(g)) +
            '</span>' +
            (g === GR ? '<b style="color:var(--acT)">✓</b>' : '') +
            '</button>',
        )
        .join('') +
      '<button class="btn gh w mt" data-act="closeSh()">Yopish</button>',
  );
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && PULT.room) pultRefresh();
});

/* ---------- 👤 profil varag'i: oddiy rejim, doskalar, yo'riqnoma, chiqish ---------- */
function meSheet() {
  const A = ME.role === 'a',
    on = document.documentElement.classList.contains('lite');
  sheet(
    '<div class="row" style="margin-bottom:10px"><span class="ava">' +
      esc(ini(tc(ME.name || 'Admin'))) +
      '</span><div class="col"><div class="t1">' +
      esc(A && !ME.name ? 'Admin' : tc(ME.name)) +
      '</div><div class="t2">' +
      myGroups()
        .map(g => FANS[fanOf(g)][0] + ' ' + esc(grL(g)))
        .join(' · ') +
      '</div></div></div>' +
      '<div class="li">' +
      tile('⚡', 'gold', 'sm') +
      '<div class="col"><div class="t1" style="font-size:14px">Oddiy rejim</div><div class="t2" style="font-size:11.5px">Animatsiya, soya va blur o‘chadi</div></div><button class="tg' +
      (on ? ' on' : '') +
      '" aria-label="Oddiy rejim" data-act="liteTog(this)"></button></div>' +
      '<button class="sa" data-act="closeSh();subOpen(\'dk\')">' +
      tile('📺', 'teal', 'sm') +
      'Doskalar</button>' +
      (VIEW === 't'
        ? '<button class="sa" data-act="closeSh();subOpen(\'xab\')">' +
          tile('📣', 'coral', 'sm') +
          'Guruhga xabar</button><button class="sa" data-act="wide(\'learn\')">' +
          tile('📚', 'blue', 'sm') +
          'O‘quv: nazorat sanalari, savollar</button>'
        : '') +
      '<button class="sa" data-act="helpSheet()">' +
      tile('❓', 'slate', 'sm') +
      'Yo‘riqnoma</button><button class="sa red" data-act="logout()">' +
      tile('⎋', 'pink', 'sm') +
      'Chiqish</button><button class="btn gh w mt" data-act="closeSh()">Yopish</button>',
  );
}
function helpSheet() {
  sheet(
    '<div class="t1" style="margin-bottom:8px">Panel qanday ishlaydi</div><div style="font-size:14px;line-height:1.65;font-weight:600">' +
      (VIEW === 'a'
        ? '<b>Bugun</b> — tushum, faollik va diqqat talab ishlar.<br><b>Pul</b> — cheklarni tasdiqlash, to‘lovlar, Premium berish.<br><b>Odamlar</b> — talabalar, ustozlar, guruhlar; har qatorda «⋯».<br><b>Kontent</b> — fanlar, o‘yinlar, savollar, yangiliklar.<br><b>Yana</b> — seminar, ommaviy xabar, shikoyatlar, doska, sozlama; «Texnik» ichida lidlar, jurnal, server.'
        : '<b>Bugun</b> — bir bosishda seminar (oxirgi reja bilan) va diqqat talab ishlar.<br><b>Seminar</b> — konstruktor → lobbi (QR) → pult → dars hisoboti.<br><b>Guruhim</b> — so‘rovlar, jamoalar, havola va QR.<br><b>Jurnal</b> — davomat, baholar, zaif mavzular xaritasi.<br><b>Vazifa</b> — uyga vazifa: kim bajardi, kim yo‘q.') +
      '<br><br>📺 <b>Doska</b> — sinf kompyuterida doyse.uz/doska. Ekrandagi QR ni «Doskani ulash» bilan skanerlang — doska eslab qolinadi va faqat ko‘rsatadi. Boshqaruv — shu telefonda; telefon ekrani o‘chsa ham seminar to‘xtamaydi.</div><button class="btn gh w mt" data-act="closeSh()">Yopish</button>',
  );
}
async function logout() {
  if (!(await xConfirm('Paneldan chiqasizmi?', { ok: 'Chiqish', danger: 1 }))) return;
  try {
    await adm({ a: 'logout' }, true);
  } catch (e) {}
  TOK = '';
  sv('tok', null);
  location.reload();
}

/* ---------- 🎓 Talaba roli: talaba ilovasi «Talaba ko'zi bilan» (natija hech qayerga yozilmaydi) ---------- */
let KO_T = 'f',
  KO_G = '';
async function koGo(pk, gr, full) {
  const gl = myGroups();
  if (!KO_G) KO_G = gl.includes(GR) ? GR : gl[0];
  vib('light');
  if (
    full &&
    !(await xConfirm('Talaba nomidan kirasiz: barcha amallar haqiqiy bo‘ladi va jurnalga yoziladi.', { ok: 'Kirish' }))
  )
    return;
  const r = await adm(
    Object.assign({ a: 'ko.start', gr: gr || KO_G, tier: KO_T }, pk ? { pk, full: full ? 1 : 0 } : {}),
    true,
  );
  if (!r || !r.ok) return toast('Xato: ' + (r && r.err));
  const ko = { stok: r.stok, gr: r.gr, tier: r.tier, exp: r.exp, name: r.name || '', full: r.full || 0, back: 'panel' };
  // 16.11: Telegram ichida — yangi Mini App (mini.doyse.uz) da ochiladi; sessiya xeshda o'tadi (sessionStorage domenlararo o'tmaydi)
  if (/tgWebAppData=/.test(location.hash) && /^(www\.)?doyse\.uz$/.test(location.hostname)) {
    ko.back = 'https://doyse.uz/panel';
    location.href =
      'https://mini.doyse.uz/?ko=1#dyko=' + encodeURIComponent(JSON.stringify(ko)) + '&' + location.hash.slice(1);
    return;
  }
  try {
    sessionStorage.setItem('dyKo', JSON.stringify(ko));
  } catch (e) {}
  location.href = 'talaba?ko=1' + location.hash;
}

/* =================================================================== */
/* ============================== USTOZ ============================== */
/* =================================================================== */
let LASTP = null,
  NEXTM = '';
async function uBugun(g) {
  const f = fanOf(GR),
    [r, pl, ml, wk, dk, ar, tp] = await Promise.all([
      adm({ a: 'pn.today', g: GR }),
      q0({ a: 'ses.plans', fan: f }),
      q0({ a: 'mem.list', gr: GR }),
      q0({ a: 'sem.weak', gr: GR }),
      q0({ a: 'dk.list' }),
      archS(),
      isAr(f) ? q0({ a: 'dhn.topics.get', fan: f }) : null,
    ]);
  if (g !== GEN) return;
  if (!r || !r.ok) return put('<div class="empty">Xato: ' + esc(r && r.err) + '</div>', g);
  TD = r;
  const pend = r.live.reduce((a, x) => a + x.pend.length, 0),
    jr = ml && ml.ok ? (ml.jreq || []).length + (ml.req || []).filter(x => x.from === GR).length : 0,
    hw = (r.hw || [])[0];
  TD._todo = pend + jr;
  paint();
  LASTP = (pl && pl.last && pl.last[f]) || null;
  const done = ((ar && ar.list) || []).filter(x => x.gr === GR).map(x => x.mid || x.m);
  if (isAr(f)) {
    ((tp && tp.all) || []).forEach(x => {
      ARN[x.t] = x.n;
    });
    NEXTM = ((tp && tp.open) || []).slice(-1)[0] || '';
  } else NEXTM = (MISSIONS.find(m => !done.includes(m.id)) || MISSIONS[0]).id;
  const D = (dk && dk.list) || [],
    dn = D[0] ? D[0].nm : '',
    first = tc(ME.name).split(' ')[1] || tc(ME.name).split(' ')[0] || '';
  const live = r.live.find(x => x.gr === GR);
  let h =
    '<div class="row" style="margin:2px 2px 12px"><div class="col"><div class="t2">' +
    today() +
    '</div><div class="dsp" style="font-size:24px;font-weight:800">Xush kelibsiz' +
    (first ? ', ' + esc(first) : '') +
    '</div></div>' +
    (myGroups().length > 1 ? grPick() : '') +
    '</div>';
  if (live)
    h +=
      '<div class="hero pr" data-act="semOpenRoom(\'' +
      live.room +
      '\')">' +
      fanbar() +
      '<div class="t2" style="font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase">Seminar davom etmoqda</div><div class="row" style="margin-top:4px"><div class="col"><div class="dsp" style="font-size:27px;font-weight:800;line-height:1.05">' +
      esc(grN(GR)) +
      ' · ' +
      esc(live.room) +
      '</div><div class="t2" style="margin-top:4px">' +
      (live.pend.length ? live.pend.length + ' ta kirish so‘rovi · ' : '') +
      'pult shu telefonda</div></div><span class="live" style="color:#fff">Jonli</span></div><button class="btn wh w" style="margin-top:14px;height:52px;font-size:16px">📱 Pultni ochish</button></div>';
  else {
    const n = LASTP ? LASTP.plan.length : 0;
    h +=
      '<div class="hero pr" data-act="quickStart(this)">' +
      fanbar() +
      '<div class="t2" style="font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase">Bir bosishda · ' +
      (LASTP ? 'oxirgi reja bilan' : 'avtomatik reja bilan') +
      '</div>' +
      '<div class="row" style="margin-top:4px"><div class="col"><div class="dsp" style="font-size:27px;font-weight:800;line-height:1.05">' +
      esc(grN(GR)) +
      ' · ' +
      tm(Date.now()) +
      '</div><div class="t2" style="margin-top:4px">' +
      (NEXTM ? '«' + esc(mshort(NEXTM)) + '»' : 'mavzu tanlanmagan') +
      (LASTP ? ' · ' + n + ' bosqich · ≈ ' + LASTP.min + ' daq' : ' · Avto') +
      '</div><div class="t2">📺 ' +
      (dn ? esc(dn) + ' · eslab qolingan' : 'doska ulanmagan — seminar telefonlarda ham ketadi') +
      '</div></div><span class="live" style="color:#fff">Hozir</span></div>' +
      '<button class="btn wh w" style="margin-top:14px;height:52px;font-size:16px" id="qsB">▶ Boshlash</button></div>';
  }
  h +=
    '<div class="g3">' +
    [
      [r.sems.length, 'seminar bugun', '📅', 'violet', '', "go('sem')"],
      [pend + jr, 'so‘rov', '📨', 'coral', '', "go('guruh')"],
      [hw && hw.n ? Math.round((hw.nd * 100) / hw.n) : 0, 'vazifa', '✅', 'green', '%', "go('vaz')"],
    ]
      .map(
        ([n, l, e, c, s, on]) =>
          '<div class="card pr" style="padding:12px 10px" data-act="' +
          on +
          '">' +
          tile(e, c, 'sm') +
          '<div class="dsp" style="font-size:24px;font-weight:800;margin-top:8px">' +
          cnt(n, s) +
          '</div><div class="t2" style="font-size:11.5px">' +
          l +
          '</div></div>',
      )
      .join('') +
    '</div>';
  h += r.sems
    .map(
      s =>
        '<div class="card pr" data-act="go(\'jur\')"><div class="row"><div style="text-align:center;width:54px;flex:none"><div class="dsp" style="font-size:19px;font-weight:800">' +
        tm(s.ts) +
        '</div><span class="t2" style="font-size:11px">bo‘ldi</span></div><div class="col" style="border-left:1px solid var(--line);padding-left:12px"><div class="t1">' +
        esc(grN(s.gr)) +
        '</div><div class="t2">«' +
        esc(mshort(s.mid)) +
        '» · ' +
        s.n +
        ' talaba</div></div><span class="chip ok">✓</span></div></div>',
    )
    .join('');
  const W = (wk && wk.ok && wk.weak) || [],
    inact = r.inactive || [],
    att = [];
  if (W[0])
    att.push(
      li(
        '🗺️',
        'coral',
        'Zaif mavzular xaritasi',
        '«' + esc(W[0].n) + '» — ' + esc(grN(W[0].gr)) + ' · ' + W[0].pct + '%',
        "go('jur')",
      ),
    );
  if (jr) att.push(li('📨', 'violet', jr + ' ta guruhga qo‘shilish so‘rovi', esc(grN(GR)), "go('guruh')"));
  if (inact.length)
    att.push(
      li(
        '😴',
        'slate',
        inact.length + ' talaba faol emas',
        esc(tc(inact[0].name)) + (inact.length > 1 ? ' va yana ' + (inact.length - 1) : ''),
        'inactSheet()',
      ),
    );
  if (hw && hw.open && hw.n > hw.nd)
    att.push(
      li(
        '📝',
        'gold',
        'Vazifa: ' + (hw.n - hw.nd) + ' kishi topshirmagan',
        '«' + esc(hw.mnom || '') + '» · muddat ' + dd(hw.due),
        "go('vaz')",
      ),
    );
  h +=
    '<div class="h2 dsp">Diqqat</div><div class="card" style="padding:6px 14px">' +
    (att.join('') || '<div class="empty">Hammasi joyida 👏</div>') +
    '</div>';
  if (pend)
    h +=
      '<div class="h2 dsp">Kirish so‘rovlari <small>' +
      pend +
      '</small></div><div class="card" style="padding:6px 14px">' +
      r.live.flatMap(x => x.pend.map(p => pendRow(x.room, x.gr, p))).join('') +
      '</div>';
  put(h, g);
}
function inactSheet() {
  const L = (TD && TD.inactive) || [];
  sheet(
    '<div class="t1" style="margin-bottom:6px">😴 Faol bo‘lmaganlar</div>' +
      L.map(
        x =>
          '<div class="li">' +
          av(tc(x.name), 'slate') +
          '<div class="col"><div class="t1" style="font-size:14px">' +
          esc(tc(x.name)) +
          '</div><div class="t2" style="font-size:11.5px">' +
          [x.missed2 ? 'oxirgi 2 seminarga kelmagan' : '', x.idle7 ? (x.idle || 7) + ' kun kirmagan' : '']
            .filter(Boolean)
            .join(' · ') +
          '</div></div>' +
          (x.tg ? '<a class="btn s gh" href="tg://user?id=' + x.tg + '">Yozish</a>' : '') +
          '</div>',
      ).join('') +
      '<button class="btn gh w mt" data-act="closeSh()">Yopish</button>',
  );
}
const pendRow = (room, gr, p) => {
  const i = RI({ room, sid: p.sid });
  return (
    '<div class="li" style="flex-wrap:wrap">' +
    av(tc(p.name), 'slate') +
    '<div class="col"><div class="t1" style="font-size:14px">' +
    esc(tc(p.name)) +
    '</div><div class="t2" style="font-size:11.5px">' +
    esc(grN(gr)) +
    (p.team ? ' · ' + esc(p.team) : '') +
    ' · jurnalda yo‘q</div></div><button class="rmx" aria-label="Rad etish" data-act="pendDo(' +
    i +
    ',0)">✕</button>' +
    '<div style="display:flex;gap:6px;width:100%;padding-left:48px"><button class="btn s okb" style="flex:1;height:32px;font-size:12px;padding:0 6px" data-act="pendDo(' +
    i +
    ',1,0)">Bugungi seminarga</button><button class="btn s gh" style="flex:1;height:32px;font-size:12px;padding:0 6px" data-act="pendDo(' +
    i +
    ',1,1)">Guruhga</button></div></div>'
  );
}; // v32: ustoz tanlaydi — mehmon yoki doimiy a'zo
async function pendDo(i, ok, add) {
  const x = ROWS[i];
  vib();
  const r = await adm({ a: ok ? 'ses.approve' : 'ses.reject', room: x.room, sid: x.sid, add: add ? 1 : 0 }, true);
  toast(
    r && r.ok
      ? ok
        ? add
          ? 'Guruhga qo‘shildi ✓'
          : 'Bugungi seminarga qo‘shildi ✓'
        : 'Rad etildi'
      : 'Xato: ' + (r && r.err),
  );
  if (PULT.room) pultRefresh(1);
  else go(TAB);
}
async function quickStart(el) {
  if (quickStart.busy) return;
  quickStart.busy = 1;
  const b = $('qsB');
  if (b) b.textContent = '⏳ Ochilmoqda…';
  vib();
  const f = fanOf(GR),
    o = {
      a: 'ses.open',
      gr: GR,
      drv: 1,
      plan: (LASTP && LASTP.plan) || 'auto',
      ...(({ err, ...x }) => x)(modeP(GR, 0)),
    };
  if (isAr(f)) {
    if (!NEXTM) {
      quickStart.busy = 0;
      toast('Avval mavzuni tanlang');
      return go('sem');
    }
    Object.assign(o, { mid: NEXTM, ts: [NEXTM] });
  } else o.mid = NEXTM;
  let r;
  try {
    r = await adm(o, true, 30000);
  } catch (e) {}
  quickStart.busy = 0;
  if (!r || !r.room) {
    if (b) b.textContent = '▶ Boshlash';
    return toast('Ochib bo‘lmadi: ' + ((r && r.err) || 'aloqa'));
  }
  semSet({ room: r.room, mode: 'lobby' });
  vib('success');
  TAB = 'sem';
  go('sem');
}

/* ---------- 🎓 Seminar: konstruktor → lobbi → pult → hisobot ---------- */
const SEM = { room: '', mode: '' };
function semSet(o) {
  Object.assign(SEM, o);
  try {
    sessionStorage.setItem('dySem', JSON.stringify(SEM));
  } catch (e) {}
}
function semOpenRoom(room) {
  semSet({ room, mode: '' });
  if (TAB === 'sem') go('sem');
  else {
    TAB = 'sem';
    go('sem');
  }
}
const K = {
  lo: 0,
  lec: [],
  gr: '',
  fan: '',
  mids: [],
  src: '',
  st: [],
  kd: {},
  tpl: [],
  last: null,
  my: [],
  max: 5,
  zLast: 0,
  topics: [],
  open: [],
  done: [],
  warn: '',
};
const KC = {
  a: 'gold',
  b: 'blue',
  c: 'violet',
  d: 'slate',
  z: 'pink',
  T: 'teal',
  J: 'cyan',
  D: 'coral',
  Y: 'coral',
  B: 'gold',
};
const KNOTE = {
  J: f => (isAr(f) ? 'atama ↔ ta’rif' : ''),
  Y: () => 'jamoaviy',
  D: () => '3 raund',
  Q: () => 'har mavzudan · darslik',
  M: () => 'atama ↔ ta’rif',
};
async function pSem(g) {
  if (SEM.room && SEM.mode === 'rep') return semRep(g);
  if (SEM.room) {
    const P = await adm({ a: 'ses.pult', room: SEM.room }, true).catch(() => null);
    if (g !== GEN) return;
    if (P && P.ok) {
      if (SEM.mode === 'rep' || P.st.ended) return semRep(g);
      return P.st.ph === 'lobby' ? semLobby(g, P) : semPult(g, P);
    }
    semSet({ room: '', mode: '' });
  }
  const gl = myGroups(),
    fans = [...new Set(gl.map(fanOf))];
  if (!K.gr || !gl.includes(K.gr)) K.gr = gl.includes(GR) ? GR : gl[0] || '';
  K.fan = fanOf(K.gr);
  if (!fans.includes(K.fan)) K.fan = fans[0] || 'jh';
  const [t, tpl, pl, dk, ar, cf, tp] = await Promise.all([
    q0(VIEW === 't' ? { a: 'pn.today', g: K.gr } : { a: 'pn.today' }),
    q0({
      a: 'ses.tpl',
      gr: K.gr,
      ...(isAr(K.fan) ? (K.mids.length ? { ts: K.mids } : {}) : { mid: K.mids[0] || undefined }),
    }),
    q0({ a: 'ses.plans' }),
    q0({ a: 'dk.list' }),
    archS(),
    q0({ a: 'cfg' }),
    isAr(K.fan) ? q0({ a: 'dhn.topics.get', fan: K.fan }) : null,
  ]);
  if (g !== GEN) return;
  K.kd = {};
  ((tpl && tpl.kinds) || []).forEach(x => {
    K.kd[x.k] = x;
  });
  K.tpl = (tpl && tpl.tpl) || [];
  K.max = (tpl && tpl.max) || 5;
  K.zLast = tpl ? tpl.zLast : K.fan === 'jh' ? 1 : 0;
  K.my = (pl && pl.list) || [];
  K.last = (pl && pl.last && pl.last[K.fan]) || null;
  K.done = ((ar && ar.list) || []).filter(x => x.gr === K.gr).map(x => x.mid || x.m);
  K.dk = (dk && dk.list) || [];
  K.open = (((cf && cf.groups) || {})[K.gr] || {}).open || [];
  if (isAr(K.fan)) {
    ((tp && tp.all) || []).forEach(x => {
      ARN[x.t] = x.n;
    });
    K.topics = ((tp && tp.all) || []).map(x => x.t);
    const op = (tp && tp.open) || [];
    if (!K.mids.length || !K.mids.every(m => K.topics.includes(m))) K.mids = op.slice(-1);
  } else if (!K.mids.length || !MISSIONS.some(m => m.id === K.mids[0]))
    K.mids = [(MISSIONS.find(m => !K.done.includes(m.id)) || MISSIONS[0]).id];
  K.pool = ld('kPool_' + K.fan, null);
  if (!K.src || !K.st.length) ksrc(K.src || 'avto', 1); // 13.10 (QARORLAR-QUIZ-NURPAY 58–61, 81): faqat Avto va Konstruktor
  const live = ((t && t.live) || []).filter(x => gl.includes(x.gr) || x.lec); // ma'ruza — guruhlaridan biri ustozniki (server tekshiradi)
  let h = live
    .map(
      x =>
        '<div class="hero pr" data-act="semOpenRoom(\'' +
        x.room +
        '\')"><div class="row"><div class="col"><div class="t2" style="font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase">Jonli seminar</div><div class="dsp" style="font-size:22px;font-weight:800">' +
        esc(x.lec ? x.lec.join(' · ') + ' · Ma’ruza' : grN(x.gr)) +
        ' · ' +
        esc(x.room) +
        '</div><div class="t2">' +
        (x.pend.length ? x.pend.length + ' ta kirish so‘rovi · ' : '') +
        'pultni ochish</div></div><span class="live" style="color:#fff">Jonli</span></div></div>',
    )
    .join('');
  const D = K.dk[0];
  h += '<div class="h2 dsp">Seminar konstruktori</div>';
  h +=
    '<div class="card"><div class="row">' +
    tile('📺', 'teal', 'sm') +
    '<div class="col"><div class="t1" style="font-size:14px">' +
    (D ? esc(D.nm) : 'Doska ulanmagan') +
    '</div><div class="t2" style="font-size:11.5px;' +
    (D ? 'color:var(--ok)' : '') +
    '">' +
    (D ? '● eslab qolingan · seminar ochilsa o‘zi chiqadi' : 'Sinfdagi kompyuterda doyse.uz/doska → QR') +
    '</div></div><button class="btn s gh" data-act="dkScan()">Doskani ulash</button></div></div>';
  const fg = gl.filter(x => fanOf(x) === K.fan);
  if (K.gr && MSF[K.gr] == null) {
    MSF[K.gr] = 0;
    adm({ a: 'grp.masof', gr: K.gr }, true)
      .then(r => {
        if (r && r.ok && r.masof) {
          MSF[r.gr] = 1;
          if (TAB === 'sem') go('sem');
        }
      })
      .catch(() => {});
  } // masofaviy belgisi (21.10)
  h +=
    '<div class="card"><div class="lbl2">' +
    (K.lo ? 'Ma’ruza · guruhlarni belgilang' : 'Guruh') +
    '</div><div class="chips">' +
    fg
      .map(
        x =>
          '<span class="chip' +
          ((K.lo ? K.lec.includes(x) : x === K.gr) ? ' ac' : '') +
          '" data-act="kGr(\'' +
          x +
          '\')">' +
          esc(grN(x)) +
          '</span>',
      )
      .join('') +
    (fg.length > 1
      ? '<span class="chip' + (K.lo ? ' ac' : '') + '" data-act="kLec()">🎓 Ma’ruza (bir nechta guruh)</span>'
      : '') +
    '</div>' +
    (K.lo || !K.gr
      ? ''
      : MSF[K.gr]
        ? '<div class="t2" style="margin-top:10px;line-height:1.45"><b>🌐 Masofaviy guruh</b> — hamma o‘zi uchun, ro‘yxatsizlar ham faqat ism bilan kiradi. Talabalarga havola: doyse.uz/r/KOD</div>'
        : '<div class="row" style="margin-top:10px;gap:10px"><div class="col"><div class="t1" style="font-size:14px">🌐 Masofaviy (Teams) dars</div><div class="t2" style="line-height:1.45">Yangi alohida guruh ochiladi. Mavjud guruhlar va talabalar o‘zgarmaydi.</div></div><button class="btn s" style="flex:none" data-act="kMnew()">➕ Yaratish</button></div>') +
    (fans.length > 1
      ? '<div class="lbl2">Fan</div>' +
        seg(
          fans.map(f => FANS[f][0] + ' ' + FANS[f][1]),
          fans.indexOf(K.fan),
          'kFan',
        )
      : '') +
    '<div class="lbl2"' +
    (fans.length > 1 ? ' style="margin-top:0"' : '') +
    '>Mavzu · bir nechtasi mumkin</div><div class="chips">' +
    (isAr(K.fan)
      ? K.topics
          .map(
            m =>
              '<span class="chip' +
              (K.mids.includes(m) ? ' ac' : '') +
              '" data-act="kMid(\'' +
              m +
              '\')">' +
              Number(m.slice(1)) +
              '. ' +
              esc(ARN[m] || m) +
              '</span>',
          )
          .join('')
      : '<div class="kmg">' +
        MISSIONS.map(
          m =>
            '<span class="chip' +
            (K.mids.includes(m.id) ? ' ac' : '') +
            '" data-act="kMid(\'' +
            m.id +
            '\')"><b>' +
            Number(m.n) +
            '.</b> ' +
            esc(m.nom) +
            '</span>',
        ).join('') +
        '</div>') +
    '</div></div>';
  if (K.gr && !(MSF[K.gr] && !K.lo)) {
    const so = ld(soK(), 0),
      AG = ld('ag_' + K.gr, []); // 22.10 (QARORLAR-REJIM-DUEL; 2-poll): rejim har xona ochishda — Har kim o'zi / Jamoalar / Akademik guruhlar; oxirgi tanlov eslab qolinadi
    h +=
      '<div class="card"><div class="lbl2">Kim bilan o‘ynaymiz?</div>' +
      seg(
        ['👤 Har kim o‘zi', K.lo ? '👥 Guruhlar' : '👥 Jamoalar'].concat(K.lo ? [] : ['🎓 Akad. guruhlar']),
        so === 1 ? 0 : so === 2 && !K.lo ? 2 : 1,
        'kSolo',
      ) +
      '<div class="t2" style="margin-top:8px;line-height:1.45">' +
      (so === 1
        ? K.lo
          ? 'Har talaba alohida: doskada TOP-10 va guruhlar o‘rtachasi. Natija — faqat ma’ruza hisobotida.'
          : 'Shaxsiy ball va TOP-10. Shaxsiy liga va jurnalga yoziladi, jamoa ligasi o‘zgarmaydi.'
        : so === 2 && !K.lo
          ? 'Akademik guruhlar bir-biriga qarshi: talaba kirishda guruhini tanlaydi. Jamoa ligasiga yozilmaydi.'
          : K.lo
            ? 'Guruhlar bir-biriga qarshi: guruh balli — a’zolar o‘rtachasi.'
            : 'Guruh jamoalari bellashadi, jamoa ligasiga yoziladi.') +
      '</div>' +
      (!K.lo && so
        ? '<div class="row pr" style="margin-top:10px;gap:8px" data-act="kAg()"><span class="t1" style="font-size:14px">🎓 ' +
          (AG.length
            ? esc(AG.join(' · '))
            : so === 2
              ? '<span style="color:var(--bad)">Akademik guruhlarni kiriting</span>'
              : 'Akademik guruhlar (ixtiyoriy)') +
          '</span><span class="chip">✎</span></div>'
        : '') +
      '</div>';
  }
  h += '<div id="kplan">' + planHtml() + '</div>';
  if (!isAr(K.fan))
    h +=
      '<div class="card" style="padding:6px 14px"><div class="li" data-act="kTog(\'od\')" style="cursor:pointer">' +
      tile('📖', 'gold', 'sm') +
      '<div class="col"><div class="t1" style="font-size:14px">Ochiq dars ekranlari</div><div class="t2" style="font-size:11.5px">Doskada dars (doyse.uz/od), pultda boshqaruv va «+ O‘yin»</div></div><button class="tg' +
      (K.od ? ' on' : '') +
      '" aria-label="Ochiq dars"></button></div>' +
      (K.od
        ? '<div class="li" data-act="kTog(\'oq\')" style="cursor:pointer">' +
          tile('🔕', 'blue', 'sm') +
          '<div class="col"><div class="t1" style="font-size:14px">Sinov</div><div class="t2" style="font-size:11.5px">Talabalarga bot xabari yuborilmaydi (repetitsiya uchun)</div></div><button class="tg' +
          (K.oq ? ' on' : '') +
          '" aria-label="Sinov"></button></div>'
        : '') +
      '</div>'; // 30.10 ochiq dars
  h += '<button class="btn w" id="kGo" data-act="kOpen()">Lobbini ochish ▶</button>'; // 13.10 (qaror 61): «💾 Saqlash» yo'q — reja o'zi eslab qolinadi
  put(h, g);
  requestAnimationFrame(() => {
    const c = document.querySelector('#view .chips .chip.ac');
    if (c && c.scrollIntoView) c.parentNode.scrollLeft = c.offsetLeft - 40;
  });
}
function kFan(i) {
  const gl = myGroups(),
    fans = [...new Set(gl.map(fanOf))];
  K.fan = fans[i];
  K.gr = gl.find(x => fanOf(x) === K.fan);
  K.lo = 0;
  K.lec = [];
  K.mids = [];
  K.src = '';
  K.st = [];
  go('sem');
}
const MSF = {};
async function kMnew() {
  const v = String(
    (await xPrompt('Yangi masofaviy guruh nomi (masalan: M1 yoki M-101). Mavjud guruhlarga tegilmaydi.', '')) || '',
  )
    .trim()
    .toUpperCase();
  if (!v) return;
  const u = String(
    (await xPrompt(
      'Kurs tugash sanasi (YYYY-OO-KK, masalan 2026-12-31). Shu sanadan keyin guruh ro‘yxatdan chiqadi.',
      '',
    )) || '',
  ).trim();
  if (!u) return;
  const r = await adm({ a: 'grp.mnew', gr: v, until: u }, true);
  if (!r || !r.ok)
    return toast(
      r && r.err === 'have'
        ? 'Bu nom band — boshqa nom yozing'
        : r && r.err === 'gr'
          ? 'Nom: lotin harf, raqam yoki «-», 12 belgigacha'
          : r && r.err === 'until'
            ? 'Sana: ertadan 1 yilgacha, 2026-12-31 kabi'
            : r && r.err === 'max'
              ? 'So‘rovlar yoki guruhlar chegarasi to‘lgan'
              : 'Xato: ' + (r && r.err),
    );
  if (r.pending) {
    vib('light');
    return toast('📨 ' + r.gr + ' guruhi uchun so‘rov yuborildi — admin tasdiqlagach ochiladi');
  }
  if (!ME.groups.includes(r.gr)) ME.groups.push(r.gr);
  if (!GROUPS.includes(r.gr)) GROUPS.push(r.gr);
  MSF[r.gr] = 1;
  K.gr = r.gr;
  GR = r.gr;
  sv('pnGr', GR);
  vib('light');
  toast('🌐 ' + r.gr + ' masofaviy guruhi yaratildi ✓');
  go('sem');
} // masofaviy (21.10): faqat yangi guruh; 15.11: ustoz — so'rov (admin tasdiqlaydi), tugash sanasi majburiy
const soK = () => 'solo_' + (K.lo ? 'lec' : K.gr);
function kSolo(i) {
  sv(soK(), i === 0 ? 1 : i === 2 ? 2 : 0);
  vib('light');
  go('sem');
}
async function kAg() {
  const v = await xPrompt('Akademik guruhlar (vergul bilan), masalan: 101, 102, 103', ld('ag_' + K.gr, []).join(', '));
  if (v == null) return;
  sv(
    'ag_' + K.gr,
    [
      ...new Set(
        String(v)
          .split(/[,;\n]+/)
          .map(x => x.trim().slice(0, 12))
          .filter(Boolean),
      ),
    ].slice(0, 12),
  );
  go('sem');
}
// xona ochish: rejim → solo / ag (akademik guruhlar); masofaviy guruhda doim individual
function modeP(gr, lo) {
  if (MSF[gr] && !lo) return {};
  const so = ld('solo_' + (lo ? 'lec' : gr), 0),
    ag = lo ? [] : ld('ag_' + gr, []),
    o = {};
  if (so === 1) o.solo = 1;
  if (so && ag.length) o.ag = ag;
  if (so === 2 && !lo && ag.length < 2) o.err = 'ag';
  return o;
}
function kLec() {
  K.lo = K.lo ? 0 : 1;
  K.lec = K.lo ? [K.gr] : [];
  vib('light');
  go('sem');
} // ma'ruza (20.10): bir nechta guruh bitta xonada, natija faqat hisobotda
function kGr(x) {
  if (K.lo) {
    const i = K.lec.indexOf(x);
    if (i >= 0) K.lec.splice(i, 1);
    else K.lec.push(x);
    vib('light');
    if (!K.lec.length) return go('sem');
    x = K.lec[0];
  }
  K.gr = x;
  GR = x;
  sv('pnGr', x);
  K.src = K.src === 'my' ? 'my' : K.src;
  go('sem');
}
function kMid(m) {
  const i = K.mids.indexOf(m);
  if (i >= 0) {
    if (K.mids.length > 1) K.mids.splice(i, 1);
  } else K.mids.push(m);
  if (!isAr(K.fan)) K.mids.sort(); // 13.10 (qaror 47): JH ham bir nechta mavzu — barcha bandlarga
  document.querySelectorAll('#view .card .chip[onclick^="kMid"]').forEach(c => {
    const id = (c.getAttribute('onclick').match(/'([^']+)'/) || [])[1];
    c.classList.toggle('ac', K.mids.includes(id));
  });
}
const kd = k => K.kd[k] || { k, ic: '•', n: k, u: 'savol', min: 1, max: 20, def: 4, sec: 30 };
function kload(plan) {
  K.st = (plan || [])
    .map(x => Object.assign({ k: x.k, n: x.n }, x.ts ? { ts: x.ts } : {}))
    .filter(x => K.kd[x.k] || !Object.keys(K.kd).length);
  kfix();
}
function kfix() {} // 13.10 (qaror 78): Verdikt majburiy emas — qulf va avtomatik qo'shish yo'q
const ksec = s => s.n * (s.k === 'Q' ? (s.ts || [1]).length : 1) * ((kd(s.k).sec || 30) + 8) + 40; // server: element × (vaqt + 6 s ochilish + 2 s) + har bosqichga 40 s
const kmin = () => Math.max(1, Math.round(K.st.reduce((a, s) => a + ksec(s), 0) / 60));
function stgHtml(s, i) {
  const d = kd(s.k),
    kn = K.src === 'kons'; // 13.10 (qaror 80): faqat nom + son
  return (
    '<div class="stg' +
    (kn && s.off ? ' koff' : '') +
    '" data-i="' +
    i +
    '"><span class="hd" data-act-pd="kdrag(event,this.parentNode)">⋮⋮</span>' +
    tile(d.ic, KC[s.k] || 'slate', 'sm') +
    '<div class="col"><div class="t1" style="font-size:15px">' +
    esc(d.n) +
    '</div>' +
    (s.k === 'B'
      ? '<div class="t2 pr" style="font-size:11px;color:var(--acT);font-weight:800" data-act="kbsec(' +
        i +
        ')">⏱ ' +
        (s.sec || 8) +
        ' s / savol ✎</div>'
      : '') +
    '</div>' +
    '<div class="stp"><button aria-label="Kamaytirish" data-act="kstep(' +
    i +
    ',-1)">−</button><b class="pr" data-act="knum(' +
    i +
    ')">' +
    s.n +
    '</b><button aria-label="Ko‘paytirish" data-act="kstep(' +
    i +
    ',1)">+</button></div>' +
    (kn
      ? '<button class="ktg' +
        (s.off ? '' : ' on') +
        '" data-act="ktg(' +
        i +
        ')" aria-label="Yoqish/o‘chirish"></button>'
      : '<button class="rmx" data-act="krm(' + i + ')" aria-label="O‘chirish">✕</button>') +
    '</div>'
  );
}
function planHtml() {
  const on = K.st.filter(s => !s.off);
  const h =
    '<div class="card"><div class="lbl2">Reja manbasi</div><div class="chips">' +
    [
      ['avto', '✨ Avto'],
      ['kons', '🧩 Konstruktor'],
    ]
      .map(
        ([k, l]) =>
          '<span class="chip' + (K.src === k ? ' ac' : '') + '" data-act="ksrc(\'' + k + '\')">' + l + '</span>',
      )
      .join('') +
    '</div></div>';
  return (
    h +
    '<div class="h2 dsp" style="font-size:15px">Bandlar · ' +
    on.length +
    (K.src === 'kons' ? ' / ' + K.st.length : '') +
    (K.src === 'avto'
      ? ' <button class="chip" style="margin-left:6px" data-act="ksrc(\'avto\')" aria-label="Aralashtirish">↻</button>'
      : '') +
    ' <small>≈ ' +
    kmin() +
    ' daqiqa</small></div><div class="tl">' +
    on.map(s => '<s style="flex-grow:' + ksec(s) + ';background:' + TC[KC[s.k] || 'slate'][1] + '"></s>').join('') +
    '</div><div id="stg">' +
    K.st.map(stgHtml).join('') +
    '</div>'
  );
}
function kplan(anim) {
  const el = $('kplan');
  if (!el) return;
  el.innerHTML = planHtml();
  if (anim && !lite())
    el.querySelectorAll('.stg').forEach((x, i) => {
      x.classList.add('st');
      x.style.setProperty('--i', i);
    });
}
function ksrc(k, quiet) {
  K.src = k;
  const all = Object.keys(K.kd);
  if (k === 'kons') {
    const P = K.pool || K.st.filter(x => !x.off).map(x => ({ k: x.k, n: x.n })); // birinchi marta — joriy (Avto) reja yoqilgan holda
    K.st = all.map(x => {
      const p = P.find(y => y.k === x);
      return Object.assign({ k: x, n: p ? p.n : kd(x).def || 4, off: !p }, p && p.sec ? { sec: p.sec } : {});
    });
    if (P.length)
      K.st.sort((a, b) => {
        const ia = P.findIndex(y => y.k === a.k),
          ib = P.findIndex(y => y.k === b.k);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      });
  } else {
    const P = K.pool && K.pool.length ? K.pool : all.map(x => ({ k: x, n: kd(x).def || 4 })),
      g = P.filter(x => x.k !== 'Q' && x.k !== 'z')
        .sort(() => Math.random() - 0.5)
        .slice(0, 2 + (Math.random() < 0.5)),
      q = P.find(x => x.k === 'Q'),
      z = P.find(x => x.k === 'z');
    K.st = (q ? [q] : [])
      .concat(g, z ? [z] : [])
      .map(x => Object.assign({ k: x.k, n: x.n }, x.sec ? { sec: x.sec } : {}));
  } // 13.10 (qaror 81): Avto — konstruktordagi tanlovdan Quiz + 2–3 band (+ Verdikt, agar tanlangan bo'lsa), har safar boshqacha
  if (!quiet) kplan(1);
}
function kpool() {
  if (K.src !== 'kons') return;
  K.pool = K.st.filter(s => !s.off).map(s => Object.assign({ k: s.k, n: s.n }, s.sec ? { sec: s.sec } : {}));
  sv('kPool_' + K.fan, K.pool);
} // reja o'zi eslab qolinadi (qaror 61)
async function kbsec(i) {
  const s = K.st[i],
    v = parseInt(await xPrompt('Bo‘ron: har savolga necha soniya? (3–30)', String(s.sec || 8)), 10);
  if (!v) return;
  s.sec = Math.max(3, Math.min(30, v));
  kpool();
  kplan(0);
} // 13.10 (qaror 63)
function ktg(i) {
  const s = K.st[i];
  if (s.off && K.st.filter(x => !x.off).length >= K.max) return toast('Ko‘pi bilan ' + K.max + ' band');
  s.off = !s.off;
  vib('light');
  kpool();
  kplan(0);
}
function kstep(i, d) {
  const s = K.st[i],
    x = kd(s.k),
    stp = s.k === 'D' ? 3 : 1;
  s.n = Math.min(x.max || 30, Math.max(x.min || 1, s.n + d * stp));
  vib('light');
  kpool();
  kplan(0);
}
/* 13.10 (QARORLAR-QUIZ-NURPAY 3): savol sonini erkin kiritish */
async function knum(i) {
  const s = K.st[i],
    x = kd(s.k),
    v = await xPrompt(
      (s.k === 'Q' && !isAr(K.fan) ? 'Har mavzudan savollar soni' : 'Soni') +
        ' (' +
        (x.min || 1) +
        '–' +
        (x.max || 30) +
        '):',
      String(s.n),
    );
  if (v == null) return;
  const n = parseInt(v, 10);
  if (!n) return;
  s.n = Math.min(x.max || 30, Math.max(x.min || 1, n));
  kpool();
  kplan(0);
}
function krm(i) {
  const el = $('stg').children[i];
  if (el) el.classList.add('out');
  setTimeout(
    () => {
      K.st.splice(i, 1);
      kplan(0);
    },
    lite() ? 0 : 240,
  );
}
// sudrab joylash: pointer hodisalari (sichqoncha va barmoq)
function kdrag(e, el) {
  e.preventDefault();
  const list = el.parentNode,
    h = el.querySelector('.hd') || e.currentTarget; // 17.11: delegatsiya (act.js) — currentTarget=document
  try {
    h.setPointerCapture(e.pointerId);
  } catch (_) {}
  let y0 = e.clientY;
  el.classList.remove('st');
  el.classList.add('drag');
  vib('light');
  const slide = (n, from) => {
    if (!lite() && n.animate)
      n.animate([{ transform: 'translateY(' + from + 'px)' }, { transform: 'none' }], {
        duration: 180,
        easing: 'cubic-bezier(.2,.8,.2,1)',
      });
  };
  h.onpointermove = ev => {
    const r = el.getBoundingClientRect(),
      mid = r.top + r.height / 2,
      pv = el.previousElementSibling,
      nx = el.nextElementSibling;
    if (pv && mid < pv.getBoundingClientRect().top + pv.offsetHeight / 2) {
      const t = el.offsetTop;
      list.insertBefore(el, pv);
      y0 += el.offsetTop - t;
      slide(pv, t - pv.offsetTop);
    } else if (nx && !nx.classList.contains('fix') && mid > nx.getBoundingClientRect().top + nx.offsetHeight / 2) {
      const t = el.offsetTop,
        tn = nx.offsetTop;
      list.insertBefore(nx, el);
      y0 += el.offsetTop - t;
      slide(nx, tn - nx.offsetTop);
    }
    el.style.transform = 'translateY(' + (ev.clientY - y0) + 'px)';
  };
  h.onpointerup = h.onpointercancel = () => {
    h.onpointermove = h.onpointerup = h.onpointercancel = null;
    K.st = [...list.children].map(c => K.st[+c.dataset.i]);
    kpool();
    kplan(0);
  };
}
const kBody = () => {
  const o = {
    a: 'ses.open',
    gr: K.gr,
    drv: 1,
    plan: K.st
      .filter(s => !s.off)
      .map(s =>
        Object.assign(
          { k: s.k, n: s.n },
          s.sec ? { sec: s.sec } : {},
          !isAr(K.fan) && K.mids.length > 1 ? { ts: K.mids } : {},
        ),
      ),
  }; /* 13.10: tepadagi mavzular — barcha bandlarga (qaror 47) */
  if (isAr(K.fan)) Object.assign(o, { mid: K.mids.length === 1 ? K.mids[0] : K.mids[0][0] + 'mx', ts: K.mids });
  else o.mid = K.mids[K.mids.length - 1];
  if (K.lo) o.lec = K.lec.slice();
  if (K.od && !isAr(K.fan)) {
    o.od = 1;
    if (K.oq) o.quiet = 1;
  }
  const { err, ...mp } = modeP(K.gr, K.lo);
  return Object.assign(o, mp);
};
async function kOpen() {
  if (!K.gr) return toast('Guruh yo‘q');
  if (K.lo && K.lec.length < 2) return toast('Ma’ruza uchun kamida 2 ta guruhni belgilang');
  if (!K.mids.length) return toast('Mavzuni tanlang');
  if (modeP(K.gr, K.lo).err) return toast('Kamida 2 ta akademik guruh kiriting (🎓 ✎)');
  const b = $('kGo');
  b.disabled = true;
  b.textContent = '⏳ Ochilmoqda…';
  vib();
  let r;
  try {
    r = await adm(kBody(), true, 30000);
  } catch (e) {}
  b.disabled = false;
  b.textContent = 'Lobbini ochish ▶';
  if (!r || !r.room)
    return toast(
      'Ochib bo‘lmadi: ' +
        ({ list: 'mavzuda savol yetarli emas', bad: 'mavzu tanlanmagan', ag: 'kamida 2 ta akademik guruh kerak' }[
          r && r.err
        ] ||
          (r && r.err) ||
          'aloqa'),
    );
  vib('success');
  semSet({ room: r.room, mode: 'lobby' });
  go('sem');
}

/* ---------- lobbi: QR, kutayotganlar, kirganlar ---------- */
const PULT = {
  room: '',
  P: null,
  pend: [],
  t: null,
  iv: null,
  down: 0,
  dirty: 0,
  busy: 0,
  skew: 0,
  w: {},
  rt: null,
  mode: '',
};
async function semLobby(g, P) {
  PULT.room = SEM.room;
  PULT.mode = 'lobby';
  PULT.P = P;
  semSet({ mode: 'lobby' });
  const d = await q0({ a: 'dk.state', room: SEM.room });
  if (g !== GEN) return;
  PULT.pend = (d && d.pend) || [];
  lobbyDraw(g);
  pwsStart(SEM.room);
  PULT.iv = setInterval(() => {
    if (!PWS.auth && !document.hidden) pultRefresh();
  }, 4000);
}
function lobbyDraw(g) {
  ROWS = [];
  const P = PULT.P,
    room = PULT.room,
    ns = P.st.ns || Object.keys(P.plan || {}).length;
  let h =
    '<div class="row" style="margin:4px 2px 10px"><div class="col"><div class="dsp" style="font-size:20px;font-weight:800">' +
    esc(P.lec ? P.lec.join(' · ') : grN(P.gr)) +
    (P.lec ? ' · Ma’ruza' : ' · Seminar') +
    '</div><div class="t2">' +
    esc(mshort(P.mid)) +
    (ns ? ' · ' + ns + ' bosqich' : '') +
    '</div></div><span class="live">Jonli</span></div>' +
    '<div class="card" style="text-align:center;padding-top:16px"><div class="qr" id="lqr"></div><div class="t2">yoki xona kodi</div><div class="dsp" style="font-size:34px;font-weight:800;letter-spacing:.18em;margin-left:.18em">' +
    esc(room) +
    '</div>' +
    '<div class="row" style="justify-content:center;gap:8px;margin-top:8px"><span class="chip ok">✓ <span id="ljn">' +
    P.cnt.all +
    '</span> kirdi</span>' +
    (PULT.pend.length ? '<span class="chip gold">' + PULT.pend.length + ' kutmoqda</span>' : '') +
    '</div></div>' +
    '<div class="h2 dsp">Lobbi <small>' +
    PULT.pend.length +
    ' kutmoqda</small></div><div class="card" style="padding:6px 14px">' +
    (PULT.pend.map(p => pendRow(room, P.gr, p)).join('') ||
      '<div class="t2" style="padding:12px 0;text-align:center">Kutayotgan yo‘q ✓ Ro‘yxatdagilar o‘zi kiradi</div>') +
    '</div>' +
    '<div class="pstat' +
    (P.bd ? '' : ' off') +
    '"><i></i>📺 ' +
    (P.bd
      ? 'Doska ulangan · QR doskada ham ko‘rinadi'
      : 'Doska ulanmagan — savollar talaba telefonlarida to‘liq chiqadi') +
    '</div>' +
    '<button class="btn w" style="height:56px;font-size:16.5px" data-act="pc(\'next\')">▶ Seminarni boshlash · pult</button><button class="btn gh w mt" data-act="semEnd()">✕ Seminarni bekor qilish</button>';
  if (P.odk)
    h =
      odCard(P) +
      '<div class="card" style="text-align:center"><span class="chip ok">✓ <span id="ljn">' +
      P.cnt.all +
      '</span> kirdi</span> <span class="t2">· xona ' +
      esc(room) +
      ' · QR doskada (1-bosqich)</span></div>' +
      (PULT.pend.length
        ? '<div class="card" style="padding:6px 14px">' + PULT.pend.map(p => pendRow(room, P.gr, p)).join('') + '</div>'
        : '') +
      '<button class="btn gh w mt" data-act="semEnd()">✕ Seminarni bekor qilish</button>'; // 30.10 ochiq dars: «Seminarni boshlash» yo'q — blits «Keyingi» bilan
  if (!put(h, g, g == null)) return;
  const url = botLink(room) || location.origin + '/talaba?room=' + room;
  qrLib().then(() => {
    const e = $('lqr');
    if (e && window.QRCode) {
      e.innerHTML = '';
      try {
        new QRCode(e, { text: url, width: 240, height: 240, correctLevel: QRCode.CorrectLevel.M });
      } catch (x) {}
    }
  });
}
function qrLib() {
  return window.QRCode
    ? Promise.resolve()
    : new Promise(z => {
        const sc = document.createElement('script');
        sc.src = 'lib/qrcode.min.js?v=10';
        sc.onload = z;
        sc.onerror = z;
        document.head.appendChild(sc);
      });
}

/* ---------- 📱 pult («aylanib yurish rejimi»): server boshqaradi — telefon uxlasa ham davom etadi ---------- */
const PHN = {
  q: 'Savol',
  se: 'Bosqich yakuni',
  vote: '«SOYA kim?» ovozi',
  ve: 'Ovoz natijasi',
  end: 'Yakun',
  intro: 'Bosqich kirishi',
  lobby: 'Lobbi',
};
const KN = {
  a: ['⚡', 'Blits'],
  b: ['📋', 'Brifing'],
  c: ['🔬', 'Ekspertiza'],
  d: ['🗃', 'Kartoteka'],
  z: ['⚖️', 'Verdikt'],
  T: ['🗂', 'Tasnif'],
  J: ['🔗', 'Juftlash'],
  D: ['⚔️', 'Duel'],
  Y: ['☄️', 'Atamalar yomg‘iri'],
  Q: ['🎯', 'Quiz'],
  M: ['🧩', 'Moslashtirish'],
  N: ['🕵️', 'NurPay bobi'],
};
const knOf = (k, f) => (k === 'b' && isAr(f) ? ['📂', 'Vaziyat'] : KN[k] || ['•', k || '']);
async function semPult(g, P) {
  PULT.room = SEM.room;
  PULT.mode = 'pult';
  PULT.P = P;
  PULT.skew = P.st.sv ? P.st.sv - Date.now() : 0;
  semSet({ mode: 'pult' });
  const d = await q0({ a: 'dk.state', room: SEM.room });
  if (g !== GEN) return;
  PULT.pend = (d && d.pend) || [];
  pultDraw(g);
  pwsStart(SEM.room);
  PULT.iv = setInterval(() => {
    pultTick();
    if (!PWS.auth && !document.hidden && Date.now() - (PULT.at || 0) > 3000) pultRefresh();
  }, 1000);
}
function pultLeft() {
  const s = PULT.P && PULT.P.st;
  if (!s || s.ph !== 'q') return null;
  if (s.pz) return s.left || 0;
  return Math.max(0, (s.dl || 0) - (Date.now() + PULT.skew));
}
function pultTick() {
  const e = $('pleft');
  if (!e) return;
  const l = pultLeft();
  e.textContent = l == null ? '—' : '⏱ ' + ((l / 60000) | 0) + ':' + p2(Math.ceil(l / 1000) % 60);
}
// 22.10 (QARORLAR-REJIM-DUEL 5–9): Swiss Duel — raund, juftliklar soni, g'alaba bo'yicha yetakchilar; yarim final/finalda maydondagilar
function pDuel(d) {
  const real = d.p.filter(x => x[1] !== '~'),
    sh = d.p.length - real.length,
    W = d.wn || {},
    L = Object.keys(W)
      .sort((a, b) => W[b] - W[a])
      .slice(0, 6),
    nm = d.ph === 'sw' ? 'Swiss · raund ' + (d.k + 1) + '/' + d.ns : d.ph === 'sf' ? 'Yarim final' : 'Final';
  return (
    '<div class="card"><div class="lbl2">⚔️ Duel · ' +
    nm +
    '</div>' +
    (d.ph === 'sw'
      ? '<div class="t2" style="margin-bottom:8px">' +
        real.length +
        ' juftlik' +
        (sh ? ' + ' + sh + ' soyaga qarshi' : '') +
        ' · keyin: ' +
        (d.nr > d.ns ? 'yarim final, final' : 'yakun') +
        '</div>' +
        L.map(
          (t, i) =>
            '<div class="li"><span class="t2" style="width:18px">' +
            (i + 1) +
            '</span><div class="col"><div class="t1" style="font-size:14px">' +
            esc(tc(t)) +
            '</div></div><b>' +
            W[t] +
            ' g‘</b></div>',
        ).join('')
      : real
          .map(
            x =>
              '<div class="li"><div class="col"><div class="t1" style="font-size:14px">' +
              esc(tc(x[0])) +
              ' ⚔ ' +
              esc(tc(x[1])) +
              '</div></div></div>',
          )
          .join('') + '<div class="t2" style="margin-top:6px">Qolganlar tomosha qiladi — ular kutilmaydi.</div>') +
    '</div>'
  );
}
function pultDraw(g) {
  if (PULT.down) {
    PULT.dirty = 1;
    return;
  }
  PULT.dirty = 0;
  ROWS = [];
  const P = PULT.P,
    s = P.st,
    room = PULT.room,
    q = P.q,
    c = P.cnt || {},
    kn = knOf(s.kind, P.fan),
    end = s.ended;
  if (P.odk && !end) {
    const h =
      odCard(P) +
      (PULT.pend.length
        ? '<div class="h2 dsp" style="font-size:15px">Kirish so‘rovlari <small>' +
          PULT.pend.length +
          '</small></div><div class="card" style="padding:6px 14px">' +
          PULT.pend.map(p => pendRow(room, P.gr, p)).join('') +
          '</div>'
        : '') +
      '<button class="btn gh w" style="margin-top:14px" data-act="semEnd()">🏁 Seminarni yakunlash</button>';
    if (!put(h, g, g == null)) return;
    return pultTick();
  }
  const pct = c.ans ? Math.round((c.ok * 100) / c.ans) : 0,
    mainL =
      s.ph === 'q' ? (s.reveal ? 'Keyingi ▶' : 'Javobni ochish ▶') : s.ph === 'se' ? 'Keyingi bosqich ▶' : 'Davom ▶';
  let h =
    (P.odk ? odCard(P) : '') +
    '<div class="pstat' +
    (P.bd ? '' : ' off') +
    '"><i></i>📺 ' +
    (P.bd ? 'Doska ulangan' : 'Doska yo‘q — telefonlarda davom etadi') +
    '<span class="sp"></span>' +
    (s.snd ? '🔊' : '🔇') +
    ' ' +
    (s.mus ? '🎵' : '<s>🎵</s>') +
    '</div>' +
    '<div class="row" style="margin:0 2px 10px"><div class="col"><div class="t2">' +
    ((s.si || 0) + 1) +
    '/' +
    (s.ns || 1) +
    ' bosqich · ' +
    kn[0] +
    ' ' +
    esc(kn[1]) +
    '</div><div class="dsp" style="font-size:21px;font-weight:800">' +
    (s.ph === 'q' ? s.idx + 1 + '-savol / ' + s.qn : esc(PHN[s.ph] || s.ph)) +
    '</div></div>' +
    (s.pz
      ? '<span class="chip gold">⏸ Pauza</span>'
      : s.lk
        ? '<span class="chip">🔒 Qulf</span>'
        : '<span class="live">Jonli</span>') +
    '</div>';
  if (s.ph === 'q')
    h +=
      '<div class="card"><div class="row" style="gap:16px">' +
      ring(
        c.act ? c.ans / c.act : 0,
        104,
        10,
        '<div class="dsp" style="font-size:28px;font-weight:800" id="pans">' +
          (c.ans || 0) +
          '</div><div class="t2" style="font-size:11px">/ <span id="pof">' +
          (c.act || 0) +
          '</span></div>',
        'var(--card2)',
        'var(--ac)',
        'pring',
      ) +
      '<div class="col"><div class="t1">javob berdi</div><div class="t2" style="margin:2px 0 10px">Hozircha to‘g‘ri: <b style="color:var(--ok)">' +
      pct +
      '%</b></div><div class="row" style="gap:6px;flex-wrap:wrap"><span class="chip ac" id="pleft">⏱</span>' +
      (P.out.length ? '<span class="chip bad">' + P.out.length + ' chiqdi</span>' : '') +
      (s.reveal ? '<span class="chip ok">👁 ochiq</span>' : '') +
      '</div></div></div>' +
      (q ? pqHtml(P) : '') +
      '</div>' + // 13.10 (QARORLAR-QUIZ-NURPAY 50, 82): savol to'liq, jonli A/B/C/D, izoh+manba, javob berganlar vaqti bilan
      (s.reveal || !q
        ? ''
        : '<div class="chips wrap" style="margin:10px 0 0"><span class="chip pr" data-act="pc(\'swap\')">🔄 Boshqasi</span><span class="chip pr" data-act="pc(\'skip\')">⏭ O‘tkazish</span><span class="chip pr" style="color:var(--bad)" data-act="pBad()">⚠ Xato/bahsli</span></div>') +
      '<div class="chips wrap" style="margin:8px 0 0"><span class="t2" style="font-size:11.5px;align-self:center">Keyingilar:</span>' +
      [
        [1, '⬆ Qiyinroq'],
        [-1, '⬇ Osonroq'],
        [0, 'Aralash'],
      ]
        .map(
          ([v, l]) =>
            '<span class="chip pr' +
            ((P.lv || 0) === v ? ' ac' : '') +
            '" data-act="pc(\'lv\',' +
            v +
            ')">' +
            l +
            '</span>',
        )
        .join('') +
      '</div>';
  else if (s.ph === 'se')
    h +=
      '<div class="card">' +
      tile('🏁', 'gold', 'sm') +
      '<div class="t1" style="margin-top:8px">' +
      esc(kn[1]) +
      ' bosqichi yakunlandi</div><div class="t2" style="margin-top:2px">Natija va TOP-5 doskada. Keyingi bosqichni o‘zingiz boshlaysiz.</div></div>';
  else if (s.ph === 'vote' || s.ph === 've')
    h +=
      '<div class="card">' +
      tile('🕵️', 'violet', 'sm') +
      '<div class="t1" style="margin-top:8px">' +
      esc(PHN[s.ph]) +
      '</div><div class="t2" style="margin-top:2px">Talabalar telefonida ovoz berishmoqda.</div></div>';
  if (s.ph === 'q' && P.duel) h += pDuel(P.duel);
  if (!end)
    h +=
      (s.ph === 'q' && s.idx > 0
        ? '<button class="btn gh w" style="margin-bottom:8px" data-act="pc(\'prev\')">◀ Oldingi savol</button>'
        : '') +
      '<div class="pbig"><button class="pb next" data-act="pc(\'next\')">' +
      mainL +
      '</button>' +
      '<button class="pb' +
      (s.pz ? ' on' : '') +
      '" data-act="pc(\'' +
      (s.pz ? 'resume' : 'pause') +
      '\')" ' +
      (s.ph !== 'q' ? 'disabled' : '') +
      '><b>' +
      (s.pz ? '▶' : '⏸') +
      '</b>' +
      (s.pz ? 'Davom' : 'Pauza') +
      '</button>' +
      '<button class="pb" data-act="pc(\'reveal\')" ' +
      (s.ph !== 'q' || s.reveal ? 'disabled' : '') +
      '><b>👁</b>Javobni ochish</button><button class="pb' +
      (s.rk ? ' on' : '') +
      '" data-act="pc(\'rank\')"><b>🏆</b>Reyting</button></div>' +
      '<div class="chips wrap" style="margin-bottom:12px"><span class="chip pr" data-act="pc(\'t15\')">+15 s</span><span class="chip pr' +
      (s.lk ? ' ac' : '') +
      '" data-act="pc(\'lock\')">' +
      (s.lk ? '🔓 Ekranlarni ochish' : '🔒 Ekranlarni qulflash') +
      '</span><span class="chip pr' +
      (s.qr ? ' ac' : '') +
      '" data-act="pc(\'qr\')">🔳 Katta QR</span></div>';
  if (s.ph === 'q') {
    const M = P.miss || [];
    h +=
      '<div class="h2 dsp" style="font-size:15px">Javob bermaganlar <small>' +
      M.length +
      ' kishi</small></div><div class="card"><div class="nch">' +
      (M.map(m => {
        const i = RI({ s: m.sids, n: m.n }),
          w = PULT.w[m.n];
        return (
          '<button class="' +
          (w ? 'w' : '') +
          '" data-act="watch(' +
          i +
          ',this)"><i>' +
          esc(ini(m.n)) +
          '</i>' +
          esc(tc(m.n)) +
          (w ? ' 👀' : '') +
          '</button>'
        );
      }).join('') || '<span class="t2">Hamma javob berdi ✓</span>') +
      '</div><div class="t2" style="font-size:11px;margin-top:10px">Ismni bosing — talabaga ovozsiz «👀 Ustoz kuzatyapti» boradi</div></div>';
  }
  if (P.out.length)
    h +=
      '<div class="h2 dsp" style="font-size:15px">Ilovadan chiqqanlar <span class="rbadge" style="margin-left:6px">' +
      P.out.length +
      '</span></div><div class="card" style="padding:6px 14px">' +
      P.out
        .slice(0, 12)
        .map(
          o =>
            '<div class="li">' +
            av(tc(o.n), 'coral') +
            '<div class="col"><div class="t1" style="font-size:14px">' +
            esc(tc(o.n)) +
            '</div><div class="t2" style="font-size:11.5px">' +
            ago(o.lt) +
            (o.lock ? ' · javob yopildi' : '') +
            (o.t ? ' · ' + esc(o.t) : '') +
            '</div></div><span class="rbadge">' +
            o.ex +
            '</span><button class="ib pr" style="width:34px;height:34px;box-shadow:none" aria-label="Kuzatyapti" data-act="watch(' +
            RI({ s: o.sids, n: o.n }) +
            ',null)">👀</button></div>',
        )
        .join('') +
      '</div>';
  if (PULT.pend.length)
    h +=
      '<div class="h2 dsp" style="font-size:15px">Kirish so‘rovlari <small>' +
      PULT.pend.length +
      '</small></div><div class="card" style="padding:6px 14px">' +
      PULT.pend.map(p => pendRow(room, P.gr, p)).join('') +
      '</div>';
  if (!end)
    h +=
      '<div class="h2 dsp" style="font-size:15px">Ovoz <small>doskada</small></div><div class="card" style="padding:6px 14px">' +
      [
        ['🔊', 'blue', 'Effektlar', 'To‘g‘ri javob, taymer, g‘alaba', 'snd', s.snd],
        ['🎵', 'violet', 'Fon musiqasi', 'Savol paytida past ovozda', 'mus', s.mus],
        ['⏭', 'teal', 'Avtomatik o‘tish', 'Javob ochilgach 6 s dan keyin keyingi savol', 'aa', s.aa],
      ]
        .map(
          ([e, c, t, d, k, on]) =>
            '<div class="li">' +
            tile(e, c, 'sm') +
            '<div class="col"><div class="t1" style="font-size:14px">' +
            t +
            '</div><div class="t2" style="font-size:11.5px">' +
            d +
            '</div></div><button class="tg' +
            (on ? ' on' : '') +
            '" aria-label="' +
            t +
            '" data-act="pc(\'' +
            k +
            "'," +
            (on ? 0 : 1) +
            ')"></button></div>',
        )
        .join('') +
      '</div>' +
      '<button class="btn gh w" data-act="semEnd()">🏁 Seminarni yakunlash</button>';
  if (!put(h, g, g == null)) return;
  pultTick();
}
['pointerdown'].forEach(t => {
  document.addEventListener(
    t,
    e => {
      if (PULT.room && e.target.closest && e.target.closest('#view button,#view .chip')) PULT.down = 1;
    },
    true,
  );
});
['pointerup', 'pointercancel'].forEach(t => {
  document.addEventListener(
    t,
    () => {
      if (!PULT.down) return;
      PULT.down = 0;
      if (PULT.dirty) setTimeout(() => (PULT.mode === 'pult' ? pultDraw() : lobbyDraw()), 0);
    },
    true,
  );
});
function pqHtml(P) {
  const q = P.q,
    D = P.dist || {},
    tot = Object.values(D).reduce((a, b) => a + b, 0) || 1,
    lv = ['', 'oson', 'o‘rta', 'qiyin'][q.d] || '';
  let h =
    '<div class="sep" style="height:1px;background:var(--line);margin:12px 0 10px"></div><div class="row" style="gap:6px;margin-bottom:4px"><span class="t2" style="font-size:11px">' +
    esc(q.ttl || 'Savol') +
    '</span>' +
    (lv ? '<span class="chip" style="font-size:10.5px;padding:2px 8px">' + lv + '</span>' : '') +
    '</div><div class="t1" style="font-size:15.5px;line-height:1.45">' +
    esc(String(q.t || '')) +
    '</div>';
  if (Array.isArray(q.o) && q.o.length)
    h += q.o
      .map((o, j) => {
        const n = D[String(j)] || 0,
          p = Math.round((n * 100) / tot),
          ok = j === q.c;
        return (
          '<div style="margin:8px 0"><div class="row" style="gap:8px;font-size:13.5px;font-weight:700"><span class="pqk' +
          (ok ? ' ok' : '') +
          '">' +
          'ABCDE'[j] +
          '</span><span class="col"' +
          (ok ? ' style="color:var(--ok)"' : '') +
          '>' +
          esc(String(o)) +
          '</span><b>' +
          p +
          '%</b></div><div class="bar" style="margin-top:4px"><i style="width:' +
          p +
          '%;' +
          (ok ? 'background:var(--ok)' : '') +
          '"></i></div></div>'
        );
      })
      .join('');
  if (q.iz || q.sx)
    h +=
      '<details style="margin-top:8px"><summary class="t2" style="font-weight:800;cursor:pointer">💡 Izoh va manba</summary><div class="t2" style="font-size:12.5px;line-height:1.5;margin-top:6px">' +
      esc(q.iz || '') +
      (q.sx
        ? '<div style="color:var(--gold);margin-top:6px">(Manba: ' +
          esc(String(q.sx).replace(/^\(Manba:\s*|\)$/g, '')) +
          ')</div>'
        : '') +
      '</div></details>';
  const A = P.al || [];
  if (A.length) {
    const av = A.reduce((a, x) => a + x.ms, 0) / A.length;
    h +=
      '<div class="row" style="margin-top:12px"><b style="font-size:13px">⏱ Javob berganlar</b><span class="sp"></span><span class="t2" style="font-size:12px">o‘rtacha ' +
      (av / 1000).toFixed(1).replace('.', ',') +
      ' s</span></div><div style="max-height:220px;overflow:auto">' +
      A.map(
        x =>
          '<div class="row" style="gap:8px;font-size:13px;padding:5px 0;border-top:1px solid var(--line)"><span>' +
          (x.ok ? '✅' : '❌') +
          '</span><span class="col">' +
          esc(tc(x.n)) +
          '</span><b>' +
          (x.ms / 1000).toFixed(1).replace('.', ',') +
          ' s</b></div>',
      ).join('') +
      '</div>';
  }
  return h;
}
/* 30.10 ochiq dars: doskada dars ekranlari ↔ o'yin; dars pulti (doyse.uz/od/pult.html) shu yerda; «+ O'yin» — rejalashtirilmagan o'yin */
/* 30.10 ochiq dars: BITTA OQIM — bitta «Keyingi ▶»: dars ekranlari → blits ekranida DOYSE o'yinini boshlaydi → o'yin yakunida darsga qaytadi.
   Dars rejimida xavfli DOYSE tugmalari (reyting, katta QR, qulf, musiqa) yo'q — server ham rad etadi. */
const OD = { t: '', tm: '', b: 0, gm: 0, busy: 0, z: 0 };
function odLabel(P) {
  const s = P.st || {};
  if (P.ods) return OD.gm && !(P.odp || []).includes('a') ? '🎯 Blitsni boshlash ▶' : 'Keyingi ▶';
  return s.ph === 'q'
    ? s.reveal
      ? 'Keyingi savol ▶'
      : 'Javobni ochish ▶'
    : s.ph === 'se'
      ? '📖 Darsga qaytish ▶'
      : 'Davom ▶';
}
function odCard(P) {
  const on = !!P.ods,
    s = P.st || {},
    ad = ['b', 'c', 'd'].filter(k => P.plan && P.plan[k]).length,
    kn = knOf(s.kind, P.fan);
  let h =
    '<div class="card" style="padding:12px"><div class="t2" id="odst" style="margin:0 2px 8px;font-weight:700">' +
    (on
      ? esc(OD.t || '📖 Dars ekrani')
      : '🎮 ' +
        esc(kn[1]) +
        (s.ph === 'q' ? ' · ' + (s.idx + 1) + '/' + s.qn + '-savol' : s.ph === 'se' ? ' · yakunlandi' : '')) +
    '</div>' +
    '<div class="row" style="gap:8px"><button class="btn gh" style="flex:1;height:68px;font-size:24px" data-act="odPrev()">◀</button><button class="btn" id="odk" style="flex:2.4;height:68px;font-size:19px" data-act="odNext()">' +
    odLabel(P) +
    '</button></div>';
  if (on)
    h +=
      '<div class="chips wrap" style="margin-top:8px">' +
      [1, 2, 3, 4, 5, 6, 7, 8]
        .map(
          n =>
            '<span class="chip pr' + (OD.b === n ? ' ac' : '') + '" data-act="odC(\'go\',' + n + ')">' + n + '</span>',
        )
        .join('') +
      '<span class="chip pr" data-act="odC(\'tmr\')">⏯ <b id="odtm">' +
      esc(OD.tm || '') +
      '</b></span><span class="chip pr" data-act="odC(\'sx\')">▦ Sxema</span></div>' +
      '<button class="btn gh w" style="margin-top:8px" data-act="odSheet(\'' +
      P.odk +
      '\')">🔑 Javob · 🧮 Ball · ⚠️ Agar…</button>';
  else if (s.ph === 'q')
    h +=
      '<div class="chips wrap" style="margin-top:8px"><span class="chip pr' +
      (s.pz ? ' ac' : '') +
      '" data-act="pc(\'' +
      (s.pz ? 'resume' : 'pause') +
      '\')">' +
      (s.pz ? '▶ Davom' : '⏸ Pauza') +
      '</span><span class="chip pr" data-act="pc(\'t15\')">+15 s</span><span class="chip ac" id="pleft">⏱</span><span class="chip">✍️ <b id="pans">' +
      ((P.cnt || {}).ans || 0) +
      '</b>/<span id="pof">' +
      ((P.cnt || {}).act || 0) +
      '</span></span></div>';
  h +=
    '<div style="margin-top:10px">' +
    (OD.z
      ? '<div class="chips wrap">' +
        (ad < 3
          ? '<span class="chip pr" data-act="odAdd(1)">⚔️ Duel</span><span class="chip pr" data-act="odAdd(2)">🔗 Juftlash</span><span class="chip pr" data-act="odAdd(3)">🗂 Tasnif</span>'
          : '<span class="t2">Zaxira o‘yin o‘rinlari to‘ldi (3/3)</span>') +
        (on ? '' : '<span class="chip pr" data-act="odForce()">📖 Darsni majburan ko‘rsatish</span>') +
        '<span class="chip" data-act="odZ(0)">✕</span></div>'
      : '<span class="chip pr" data-act="odZ(1)">➕ Zaxira o‘yin</span>') +
    '</div></div>';
  return h;
}
// «Keyingi»: har bosishda serverdan YANGI holat (xona + dars ekrani) olinadi, keyin qaror — eskirgan holat bilan noto'g'ri qadam bo'lmaydi; bosish tugaguncha qayta bosilmaydi
let odBusy = 0;
async function odFresh() {
  const [P2, g] = await Promise.all([q0({ a: 'ses.pult', room: PULT.room }), odApi({ a: 'od.get' })]);
  if (P2 && P2.ok) PULT.P = P2;
  if (g && g.st) OD.gm = g.st.gm ? 1 : 0;
  return PULT.P;
}
async function odNext() {
  if (odBusy || PULT.busy) return;
  const P0 = PULT.P;
  if (!P0) return;
  if (!P0.ods) return pc('next'); // o'yinda: DOYSE'ning o'z himoyasi — ekranda ko'ringan holat (at) bilan; o'yin avtomatik o'tib ketgan bo'lsa server «stale» deb rad etadi
  odBusy = 1;
  vib('medium');
  const k = $('odk');
  if (k) k.style.opacity = 0.55;
  try {
    const P = await odFresh();
    if (!P) return;
    if (!P.ods) {
      toast('Doskada o‘yin — holat yangilandi');
      return pultDraw();
    }
    if (OD.gm && !(P.odp || []).includes('a')) {
      odBusy = 0;
      return await pc('play', 0);
    }
    await odApi({ a: 'od.cmd', c: 'next' });
    setTimeout(odTick, 350);
  } finally {
    setTimeout(() => {
      odBusy = 0;
      const k2 = $('odk');
      if (k2) k2.style.opacity = '';
    }, 700);
  }
}
async function odPrev() {
  if (odBusy || PULT.busy) return;
  const P0 = PULT.P,
    s = (P0 && P0.st) || {};
  if (!P0) return;
  if (!P0.ods) {
    if (s.ph === 'q' && s.idx > 0) pc('prev');
    return;
  }
  odBusy = 1;
  try {
    await odApi({ a: 'od.cmd', c: 'prev' });
    setTimeout(odTick, 350);
  } finally {
    setTimeout(() => (odBusy = 0), 700);
  }
}
async function odForce() {
  if (!(await xConfirm('O‘yin to‘xtatilib, doskada dars ko‘rsatilsinmi?', { ok: 'Ha, darsga' }))) return;
  OD.z = 0;
  pc('ods', 1);
}
async function odApi(o) {
  const k = PULT.P && PULT.P.odk;
  if (!k) return null;
  try {
    return await (
      await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ k, ...o }) })
    ).json();
  } catch (e) {
    return null;
  }
}
let odLock = 0;
async function odC(c, v) {
  if ((c === 'next' || c === 'prev') && Date.now() - odLock < 450) return;
  odLock = Date.now();
  vib('light');
  const r = await odApi({ a: 'od.cmd', c, ...(v != null ? { v } : {}) });
  if (!r) toast('Yuborilmadi — internetni tekshiring');
  setTimeout(odTick, 400);
}
async function odTick() {
  if (!(PULT.P && PULT.P.odk && PULT.P.ods) || document.hidden || OD.busy) return;
  OD.busy = 1;
  const r = await odApi({ a: 'od.get' });
  OD.busy = 0;
  const s = r && r.st;
  if (!s) return;
  OD.t = (/bosqich/.test(s.t || '') ? '' : s.b + '-bosqich · ') + (s.t || '') + ' · ' + (s.i + 1) + '/' + s.n;
  OD.tm = s.tm || '';
  OD.b = s.b;
  OD.gm = s.gm ? 1 : 0;
  const e = $('odst'),
    m = $('odtm'),
    k = $('odk');
  if (e) e.textContent = OD.t;
  if (m) m.textContent = OD.tm;
  if (k) k.textContent = odLabel(PULT.P);
  document.querySelectorAll('#view .chip[onclick^="odC(\'go\'"]').forEach(x => {
    x.classList.toggle('ac', +x.textContent === s.b);
  });
}
setInterval(odTick, 1500);
function odSheet(k) {
  let w = $('odsh');
  if (!w) {
    w = document.createElement('div');
    w.id = 'odsh';
    w.style.cssText = 'position:fixed;inset:0;z-index:999;background:#16130f;display:flex;flex-direction:column';
    w.innerHTML =
      '<button data-act="hideP(this)" style="height:50px;border:0;background:#2a241b;color:#f4ecd8;font:700 16px system-ui">✕ Yopish — DOYSE pultiga qaytish</button><iframe style="flex:1;border:0;width:100%" src="/od/pult?e=1#' +
      k +
      '"></iframe>';
    document.body.appendChild(w);
  }
  w.style.display = 'flex';
}
async function odAdd(v) {
  if (
    !(await xConfirm(
      ['', '⚔️ Duel (3 raund)', '🔗 Juftlash (2 to‘plam)', '🗂 Tasnif (6 karta)'][v] +
        ' hozir boshlansinmi?\nDoskada darhol o‘yin chiqadi, tugagach «Darsga qaytish ▶».',
      { ok: 'Boshlash' },
    ))
  )
    return;
  OD.z = 0;
  pc('add', v);
}
async function pBad() {
  if (
    !(await xConfirm(
      'Savol «Xato/bahsli» deb belgilansinmi?\nSeminardan chiqadi (ballga ta’sir qilmaydi), bankda yashiriladi va admin navbatiga tushadi.',
      { ok: 'Belgilash', danger: 1 },
    ))
  )
    return;
  pc('bad');
}
async function pc(c, v) {
  if (PULT.busy) return;
  PULT.busy = 1;
  vib(c === 'next' ? 'medium' : 'light');
  const s = (PULT.P && PULT.P.st) || {};
  let r;
  try {
    r = await adm(
      {
        a: 'ses.cmd',
        room: PULT.room,
        c,
        ...(c === 'next' || c === 'reveal' ? { at: s.at } : {}),
        ...(v != null ? { v } : {}),
      },
      true,
      10000,
    );
  } catch (e) {}
  PULT.busy = 0;
  if (!r) {
    toast('Yuborilmadi — internetni tekshiring');
    return;
  }
  if (r.err === 'stale' && r.st) {
    PULT.P.st = r.st;
    toast('Holat yangilandi — yana bir bor bosing');
    return pultRefresh(1);
  }
  if (r.err) return toast(r.err === 'none' ? 'Shu mavzu va qiyinlikda boshqa savol qolmadi' : 'Xato: ' + r.err);
  if ({ skip: 1, bad: 1, swap: 1, lv: 1 }[c])
    toast(
      {
        skip: '⏭ O‘tkazildi — ballga ta’sir qilmaydi',
        bad: '⚠ Belgilandi: seminardan chiqdi, bankda yashirildi, admin navbatida',
        swap: '🔄 Boshqa savol',
        lv: v > 0 ? '⬆ Keyingi savollar qiyinroq' : v < 0 ? '⬇ Keyingi savollar osonroq' : 'Aralash tartib',
      }[c],
    );
  if (r.end || (r.st && r.st.ended)) {
    vib('success');
    pultStop();
    semSet({ mode: 'rep' });
    return go('sem');
  }
  PULT.P.st = r.st;
  PULT.skew = r.st.sv ? r.st.sv - Date.now() : PULT.skew;
  if (PULT.mode === 'lobby' && r.st.ph !== 'lobby') {
    pultStop();
    return go('sem');
  }
  if (c === 'next' && r.st.ph === 'q') PULT.w = {};
  pultRefresh(1);
}
async function pultRefresh(now) {
  clearTimeout(PULT.rt);
  if (!now) {
    PULT.rt = setTimeout(() => pultRefresh(1), 300);
    return;
  }
  const room = PULT.room;
  if (!room) return;
  const [P, d] = await Promise.all([q0({ a: 'ses.pult', room }), q0({ a: 'dk.state', room })]);
  if (room !== PULT.room) return;
  PULT.at = Date.now();
  if (!P || !P.ok) {
    if (P && P.err === 'room') {
      pultStop();
      semSet({ room: '', mode: '' });
      toast('Bu seminar yopilgan');
      go('sem');
    }
    return;
  }
  const was = PULT.P && PULT.P.st.ph;
  PULT.P = P;
  PULT.pend = (d && d.pend) || PULT.pend;
  PULT.skew = P.st.sv ? P.st.sv - Date.now() : PULT.skew;
  if (P.st.ended) {
    pultStop();
    semSet({ mode: 'rep' });
    return go('sem');
  }
  if (PULT.mode === 'lobby') {
    if (P.st.ph !== 'lobby') {
      pultStop();
      return go('sem');
    }
    return lobbyDraw();
  }
  if (was !== P.st.ph && P.st.ph === 'q') PULT.w = {};
  pultDraw();
}
async function watch(i, b) {
  const x = ROWS[i];
  const r = await adm({ a: 'ses.watch', room: PULT.room, sids: x.s }, true);
  if (r && r.ok) {
    vib('success');
    PULT.w[x.n] = 1;
    if (b) {
      b.classList.add('w');
      if (!/👀/.test(b.textContent)) b.append(' 👀');
    }
    toast(r.n ? '👀 yuborildi' : 'Talaba hozir ilovada emas');
  } else toast('Xato: ' + (r && r.err));
}
async function semEnd() {
  const lob = PULT.mode === 'lobby';
  if (
    !(await xConfirm(
      lob
        ? 'Seminar bekor qilinsinmi?'
        : 'Seminar hozir yakunlansinmi? Natijalar arxivga yoziladi, hisobot Telegram’ga boradi.',
      { ok: lob ? 'Bekor qilish' : 'Yakunlash', no: 'Ortga', danger: 1 },
    ))
  )
    return;
  const r = await adm({ a: 'ses.cmd', room: PULT.room, c: 'end' }, true, 20000);
  if (!r || r.err) return toast('Xato: ' + ((r && r.err) || 'aloqa'));
  pultStop();
  if (lob && !r.id) {
    semSet({ room: '', mode: '' });
    return go('sem');
  }
  semSet({ mode: 'rep' });
  go('sem');
}
function pultStop() {
  clearTimeout(PULT.rt);
  clearInterval(PULT.iv);
  PULT.iv = null;
  PULT.room = '';
  PULT.mode = '';
  pwsStop();
}
// xona WebSocket'i (role=t, ustoz kaliti): {t:'chg'} — o'zgarish, {t:'ba'} — javob berganlar soni. Uzilsa — 1/3/8/15 s dan qayta ulanadi; WS yo'q bo'lsa — so'rov.
const PWS = { ws: null, auth: 0, room: '', retry: 0, t: null, ping: null };
function pwsStop() {
  PWS.room = '';
  clearTimeout(PWS.t);
  clearInterval(PWS.ping);
  const w = PWS.ws;
  PWS.ws = null;
  PWS.auth = 0;
  if (w) {
    try {
      w.onclose = null;
      w.close();
    } catch (e) {}
  }
}
function pwsStart(room) {
  pwsStop();
  if (!('WebSocket' in window)) return;
  PWS.room = room;
  PWS.retry = 0;
  pwsConnect();
}
function pwsConnect() {
  const room = PWS.room;
  if (!room || PWS.ws) return;
  let ws;
  try {
    ws = new WebSocket(
      (/^https?:/.test(API)
        ? API.replace(/^http/, 'ws')
        : (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + API) +
        '/ws?role=t&room=' +
        encodeURIComponent(room),
    );
  } catch (e) {
    return;
  }
  PWS.ws = ws;
  ws.onopen = () => {
    PWS.retry = 0;
    clearInterval(PWS.ping);
    PWS.ping = setInterval(() => {
      try {
        ws.send('ping');
      } catch (e) {}
    }, 25000);
    try {
      ws.send(JSON.stringify({ id: 1, a: 'auth', tok: TOK }));
    } catch (e) {}
  };
  ws.onmessage = e => {
    if (e.data === 'pong') return;
    let m;
    try {
      m = JSON.parse(e.data);
    } catch (x) {
      return;
    }
    if (m.id === 1) {
      PWS.auth = m.r && m.r.ok ? 1 : 0;
      if (PWS.auth) pultRefresh();
      return;
    }
    if (m.t === 'ba' && PULT.P && PULT.mode === 'pult') {
      const c = PULT.P.cnt;
      c.ans = m.n;
      c.act = m.of;
      const a = $('pans'),
        o = $('pof'),
        rg = $('pring');
      if (a) a.textContent = m.n;
      if (o) o.textContent = m.of;
      if (rg) {
        const C = +rg.getAttribute('stroke-dasharray');
        rg.style.strokeDashoffset = C * (1 - (m.of ? m.n / m.of : 0));
      }
      clearTimeout(PULT.rt);
      PULT.rt = setTimeout(() => pultRefresh(1), 1500);
      return;
    }
    if (m.t === 'chg') pultRefresh();
  };
  ws.onclose = () => {
    clearInterval(PWS.ping);
    if (PWS.ws !== ws) return;
    PWS.ws = null;
    PWS.auth = 0;
    if (PWS.room !== room) return;
    PWS.t = setTimeout(pwsConnect, [1000, 3000, 8000, 15000][Math.min(PWS.retry++, 3)]);
    pultRefresh();
  };
  ws.onerror = () => {};
}

/* ---------- 🏁 dars hisoboti, maqtov / eslatma ---------- */
let REP = null;
async function semRep(g) {
  const r = await adm({ a: 'ses.report', room: SEM.room }, true, 20000).catch(() => null);
  if (g !== GEN) return;
  if (!r || !r.ok) {
    semSet({ room: '', mode: '' });
    return put(
      '<div class="empty">Hisobotni olib bo‘lmadi: ' +
        esc((r && r.err) || 'aloqa') +
        '</div><button class="btn w" data-act="go(\'sem\')">Yangi seminar</button>',
      g,
    );
  }
  REP = r;
  const wk = await q0({ a: 'sem.weak', ...(VIEW === 't' ? {} : { gr: r.gr }) });
  if (g !== GEN) return;
  HMR = wk;
  const hard = r.hard || null,
    T = r.teams || [],
    tmax = Math.max(1, ...T.map(x => x.p || 0)),
    M = ['🥇', '🥈', '🥉'];
  let h =
    '<div class="hero">' +
    fanbar() +
    '<div class="t2" style="font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase">Dars hisoboti</div><div class="dsp" style="font-size:24px;font-weight:800;line-height:1.1;margin:4px 0">' +
    esc(grN(r.gr)) +
    ' · ' +
    esc(mshort(r.mid)) +
    '</div>' +
    '<div class="t2">' +
    esc(
      String(r.d || '')
        .split('-')
        .reverse()
        .slice(0, 2)
        .join('.'),
    ) +
    (r.t0 ? ' · ' + tm(r.t0) + '–' + tm(r.t1 || Date.now()) : '') +
    ' · xona ' +
    esc(r.room) +
    '</div><span class="chip" style="margin-top:10px;background:rgba(255,255,255,.2);color:inherit;border:0">✈️ Telegram’ga yuborildi ✓</span></div>';
  h +=
    '<div class="g3">' +
    [
      [(r.att && r.att.x) || 0, 'davomat', '/' + ((r.att && r.att.y) || 0), '✅', 'green'],
      [r.avg || 0, 'o‘rtacha', '%', '📊', 'blue'],
      [r.min || 0, 'daqiqa', '', '⏱', 'violet'],
    ]
      .map(
        ([n, l, s, e, c]) =>
          '<div class="card" style="padding:12px 10px">' +
          tile(e, c, 'sm') +
          '<div class="dsp" style="font-size:22px;font-weight:800;margin-top:8px">' +
          cnt(n, s) +
          '</div><div class="t2" style="font-size:11.5px">' +
          l +
          '</div></div>',
      )
      .join('') +
    '</div>';
  if (hard && hard.t)
    h +=
      '<div class="card"><div class="lbl2">Eng qiyin savol</div><div class="t1" style="line-height:1.4;font-size:14.5px">' +
      esc(String(hard.t).slice(0, 220)) +
      '</div><div class="row" style="margin:10px 0 4px"><div class="col bar"><i data-w="' +
      (hard.ok || 0) +
      '" style="background:linear-gradient(90deg,#FF8A7A,#E5484D)"></i></div><b style="color:var(--bad)">' +
      (hard.ok || 0) +
      '%</b></div><div class="t2" style="font-size:11.5px">' +
      (hard.n || 0) +
      ' kishi javob berdi · keyingi darsda 5 daqiqa takror tavsiya etiladi</div></div>';
  if (T.length > 1)
    h +=
      '<div class="card"><div class="lbl2">Jamoalar</div>' +
      T.map(
        (x, i) =>
          '<div class="row" style="gap:10px;margin-bottom:8px"><span style="width:22px">' +
          (M[i] || i + 1) +
          '</span><b style="width:80px;font-size:13px;overflow:hidden;text-overflow:ellipsis">' +
          esc(x.n) +
          '</b><div class="col bar"><i data-w="' +
          Math.round(((x.p || 0) / tmax) * 100) +
          '" style="background:linear-gradient(90deg,' +
          TC[AVC[i % 8]][0] +
          ',' +
          TC[AVC[i % 8]][1] +
          ')"></i></div><b class="dsp" style="width:44px;text-align:right">' +
          Math.round(x.p || 0) +
          '</b></div>',
      ).join('') +
      '</div>';
  const row = (x, k) => {
    const i = RI({ gr: r.gr, name: x.n, k, pct: x.pct, topic: mshort(r.mid) });
    return (
      '<div class="li">' +
      av(tc(x.n), k === 'p' ? 'green' : 'coral') +
      '<div class="col"><div class="t1" style="font-size:14px">' +
      esc(tc(x.n)) +
      '</div><div class="t2" style="font-size:11.5px">' +
      [
        x.pct != null ? x.pct + '%' : '',
        x.mvp ? 'MVP' : '',
        x.t || '',
        x.ex ? x.ex + ' marta chiqdi' : '',
        x.miss ? x.miss + ' savolga javob bermadi' : '',
      ]
        .filter(Boolean)
        .map(esc)
        .join(' · ') +
      '</div></div><button class="btn s ' +
      (k === 'p' ? 'okb' : 'gh') +
      '" data-act="nudgeSheet(' +
      i +
      ')">' +
      (k === 'p' ? '👏 Maqtash' : '🔔 Eslatish') +
      '</button></div>'
    );
  };
  if ((r.stars || []).length)
    h +=
      '<div class="h2 dsp" style="font-size:15px">Yulduzlar ⭐</div><div class="card" style="padding:6px 14px">' +
      r.stars
        .slice(0, 6)
        .map(x => row(x, 'p'))
        .join('') +
      '</div>';
  if ((r.behind || []).length)
    h +=
      '<div class="h2 dsp" style="font-size:15px">Ortda qolayotganlar</div><div class="card" style="padding:6px 14px">' +
      r.behind
        .slice(0, 10)
        .map(x => row(x, 'r'))
        .join('') +
      '</div>';
  if (r.att && (r.att.absent || []).length)
    h +=
      '<div class="card"><div class="lbl2">Kelmaganlar · ' +
      r.att.absent.length +
      '</div><div class="t2" style="line-height:1.6">' +
      r.att.absent.map(n => esc(tc(n))).join(', ') +
      '</div></div>';
  h += hmHtml(wk) + '<button class="btn w" data-act="semReset()">Yangi seminar</button>';
  put(h, g);
}
const NUDGE_E = {
  often: 'Bu talabaga 6 soat ichida xabar yuborilgan',
  limit: 'Bugungi 40 ta xabar limiti tugadi',
  cap: 'Talabaning bugungi bot xabarlari limiti to‘lgan',
  nf: 'Talaba botda topilmadi',
};
async function nudgeSheet(i) {
  const x = ROWS[i],
    P = x.k === 'p';
  sheet(
    '<div class="row" style="margin-bottom:4px">' +
      av(tc(x.name), P ? 'green' : 'coral') +
      '<div class="col"><div class="t1">' +
      (P ? '👏 Maqtash' : '🔔 Eslatish') +
      '</div><div class="t2">' +
      esc(tc(x.name)) +
      ' · shaxsiy xabar (bot)</div></div></div><textarea class="msg" id="ndT" maxlength="700" placeholder="Matn tayyorlanmoqda…"></textarea><div class="row" style="gap:8px"><button class="btn gh" data-act="closeSh()">Bekor</button><button class="btn" style="flex:1" id="ndB" data-act="nudgeSend(' +
      i +
      ')">Yuborish</button></div>',
  );
  const r = await adm(
    {
      a: 'stud.nudge',
      gr: x.gr,
      name: x.name,
      k: x.k,
      ...(x.pct != null ? { pct: x.pct } : {}),
      ...(x.topic ? { topic: x.topic } : {}),
      dry: 1,
    },
    true,
  ).catch(() => null);
  const t = $('ndT');
  if (!t) return;
  if (r && r.ok) t.value = r.text;
  else {
    t.value = '';
    t.placeholder = NUDGE_E[r && r.err] || 'Matnni o‘zingiz yozing';
    if (r && r.err === 'often') {
      $('ndB').disabled = true;
    }
  }
}
async function nudgeSend(i) {
  const x = ROWS[i],
    text = ($('ndT').value || '').trim();
  if (!text) return toast('Matn yozing');
  $('ndB').disabled = true;
  const r = await adm({ a: 'stud.nudge', gr: x.gr, name: x.name, k: x.k, text }, true).catch(() => null);
  if (r && r.ok) {
    closeSh();
    vib('success');
    toast('Yuborildi: ' + tc(x.name).split(' ').slice(-1)[0] + ' ✓');
  } else {
    $('ndB').disabled = false;
    toast(NUDGE_E[r && r.err] || 'Xato: ' + (r && r.err));
  }
}
// zaif mavzular xaritasi (mavzu × guruh, to'g'ri javoblar ulushi)
const hcol = v => {
  const t = Math.max(0, Math.min(1, (v - 30) / 55)),
    a = t < 0.5 ? [229, 72, 77] : [233, 163, 27],
    b = t < 0.5 ? [233, 163, 27] : [18, 183, 106],
    k = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  return 'rgba(' + a.map((x, i) => Math.round(x + (b[i] - x) * k)).join(',') + ',.85)';
};
let HMALL = 0;
function hmHtml(r) {
  if (!r || !r.ok) return '';
  const G = r.groups || [],
    T = (r.topics || []).slice().sort((a, b) => (a.pct == null ? 101 : a.pct) - (b.pct == null ? 101 : b.pct)),
    L = HMALL ? T : T.slice(0, 8);
  const cols = 'minmax(120px,1.7fr) repeat(' + G.length + ',minmax(48px,1fr))',
    w = r.weak && r.weak[0];
  return (
    '<div class="card" id="hmC"><div class="row" style="margin-bottom:10px">' +
    tile('🗺️', 'coral', 'sm') +
    '<div class="col"><div class="t1">Zaif mavzular xaritasi</div><div class="t2" style="font-size:11.5px">To‘g‘ri javoblar ulushi · oxirgi ' +
    r.days +
    ' kun · ' +
    r.rooms +
    ' seminar</div></div></div>' +
    (T.length
      ? '<div style="overflow-x:auto;margin:0 -4px;padding:0 4px"><div class="hm" style="grid-template-columns:' +
        cols +
        '"><div class="hh"></div>' +
        G.map(g => '<div class="hh">' + esc(grL(g)) + '</div>').join('') +
        L.map(
          t =>
            '<div class="tp">' +
            esc(t.n) +
            '</div>' +
            G.map(g => {
              const c = (r.m[t.id] || {})[g];
              return c && c.n
                ? '<div style="background:' +
                    hcol(c.pct) +
                    ';color:#fff" title="' +
                    c.n +
                    ' javob">' +
                    c.pct +
                    '%</div>'
                : '<div class="na">—</div>';
            }).join(''),
        ).join('') +
        '</div></div><div class="lgd">30%<i></i>85%</div>' +
        (T.length > 8
          ? '<button class="btn s gh w mt" data-act="hmTog(this)">' +
            (HMALL ? 'Qisqartirish' : 'Hammasi · ' + T.length + ' mavzu') +
            '</button>'
          : '') +
        (w
          ? '<div class="t2" style="margin-top:10px">Eng zaif: «' +
            esc(w.n) +
            '» — ' +
            esc(grN(w.gr)) +
            ' · ' +
            w.pct +
            '%</div><button class="btn s gh w" style="margin-top:10px" data-act="grGo(\'' +
            esc(w.gr) +
            "','vaz')\">🎯 Eng zaif mavzuga vazifa berish</button>"
          : '')
      : '<div class="empty">Hali yakunlangan seminar yo‘q — xarita seminarlardan keyin to‘ladi</div>') +
    '</div>'
  );
}
let HMR = null;

/* ---------- 👥 Guruhim: so'rovlar, jamoalar, havola/QR ---------- */
let MEM = null;
async function uGuruh(g) {
  const [m, p] = await Promise.all([adm({ a: 'mem.list', gr: GR }), q0({ a: 'sub.list', gr: GR })]);
  if (g !== GEN) return;
  if (!m || !m.ok) return put(grChips() + '<div class="empty">Xato: ' + esc(m && m.err) + '</div>', g);
  MEM = m;
  const now = Date.now(),
    PL = ((p && p.list) || []).filter(x => x.until > now - 3 * 864e5),
    n = m.teams.reduce((a, t) => a + t.n, 0) + m.none.length,
    Q = [...(m.jreq || []).map(x => ({ ...x, j: 1 })), ...(m.req || []).filter(x => x.from === GR)];
  const gl = myGroups(),
    ib2 = (e, l, on) =>
      '<button class="ib pr" style="width:34px;height:34px" aria-label="' +
      l +
      '" data-act="' +
      on +
      '">' +
      e +
      '</button>';
  let h =
    '<div class="h2 dsp">Guruhim</div><div class="row" style="gap:6px;margin-bottom:12px"><div class="col chips" style="margin:0;padding:0">' +
    (gl.length > 1
      ? gl
          .map(
            x =>
              '<span class="chip' +
              (x === GR ? ' ac' : '') +
              '" data-act="setGr(\'' +
              x +
              '\')">' +
              esc(grN(x)) +
              '</span>',
          )
          .join('')
      : '<span class="chip ac">' + FANS[fanOf(GR)][0] + ' ' + esc(grN(GR)) + '</span>') +
    '</div>' +
    ib2('🔗', 'Havola va QR', 'grpSheet()') +
    ib2('📣', 'Guruhga xabar', "subOpen('xab')") +
    '</div>';
  if (Q.length)
    h +=
      '<div class="card" style="border:1.5px solid var(--coral)"><div class="row" style="margin-bottom:6px">' +
      tile('📨', 'coral', 'sm') +
      '<div class="col"><div class="t1">So‘rovlar</div><div class="t2" style="font-size:11.5px">Havola orqali kirmoqchi yoki guruh almashtirmoqchi</div></div><span class="chip bad">' +
      Q.length +
      '</span></div>' +
      Q.map(x => {
        const i = RI(x);
        return (
          '<div class="li">' +
          av(tc(x.name), 'slate') +
          '<div class="col"><div class="t1" style="font-size:14px">' +
          esc(tc(x.name)) +
          '</div><div class="t2" style="font-size:11.5px">' +
          (x.j ? 'havola orqali · jurnalda yo‘q' : esc(grN(x.to)) + 'ga o‘tmoqchi') +
          '</div></div><button class="btn s okb" style="width:36px;padding:0" aria-label="Qabul" data-act="reqDo(' +
          i +
          ',1,this)">✓</button><button class="btn s gh" style="width:36px;padding:0" aria-label="Rad" data-act="reqDo(' +
          i +
          ',0,this)">✕</button></div>'
        );
      }).join('') +
      '</div>';
  h +=
    '<div class="h2 dsp">Jamoalar <small>' +
    n +
    ' talaba · ' +
    m.teams.length +
    ' jamoa' +
    (m.tmax ? ' · ' + m.tmax + ' tagacha' : '') +
    '</small></div>';
  const TI = ['🛡️', '⚖️', '🏰', '🔎', '🦅', '🔥'],
    TCo = ['teal', 'violet', 'blue', 'gold', 'coral', 'green'];
  h += m.teams
    .map(
      (t, k) =>
        '<div class="card"><div class="row" style="margin-bottom:4px">' +
        tile(TI[k % 6], TCo[k % 6], 'sm') +
        '<div class="col"><div class="t1">' +
        esc(t.t) +
        '</div><div class="t2" style="font-size:11.5px">' +
        t.n +
        (m.tmax ? '/' + m.tmax : '') +
        ' a’zo' +
        (t.full ? ' · to‘ldi' : '') +
        '</div></div></div>' +
        t.list
          .slice(0, 3)
          .map(
            x =>
              '<div class="li pr" data-act="memSheet(' +
              RI(x.pk) +
              ')">' +
              av(tc(x.name), 'slate') +
              '<div class="col t1" style="font-size:14px">' +
              esc(tc(x.name)) +
              '</div>' +
              chev +
              '</div>',
          )
          .join('') +
        (t.list.length > 3
          ? '<div class="t2 pr" style="text-align:center;padding-top:8px;font-weight:700;color:var(--acT)" data-act="teamSheet(' +
            k +
            ')">+' +
            (t.list.length - 3) +
            ' kishi</div>'
          : '') +
        '</div>',
    )
    .join('');
  if (m.none.length)
    h +=
      '<div class="card pr" data-act="teamSheet(-1)"><div class="row">' +
      tile('🙋', 'slate', 'sm') +
      '<div class="col"><div class="t1">Jamoa tanlamagan</div><div class="t2" style="font-size:11.5px">' +
      m.none.length +
      ' talaba — seminarda tanlaydi</div></div>' +
      chev +
      '</div></div>';
  if (!m.teams.length && !m.none.length)
    h += '<div class="card empty">Hali a’zo yo‘q — «🔗» havola yoki QR ni talabalarga yuboring</div>';
  h += '<div id="orph"></div>'; // 14.10: jurnalda bor, Guruhimda yo'q
  if (PL.length)
    h +=
      '<div class="h2 dsp" style="font-size:15px">⭐ Premium <small>' +
      PL.length +
      '</small></div><div class="card" style="padding:6px 14px">' +
      PL.slice(0, 30)
        .map(x => {
          const d = Math.ceil((x.until - now) / 864e5);
          return (
            '<div class="li">' +
            av(tc(x.name), 'gold') +
            '<div class="col"><div class="t1" style="font-size:14px">' +
            esc(tc(x.name)) +
            '</div><div class="t2" style="font-size:11.5px">' +
            (x.trial && x.src === 'trial' ? 'sinov · ' : '') +
            dd(x.until) +
            ' gacha</div></div><span class="chip ' +
            (d <= 0 ? 'bad' : d <= 3 ? 'gold' : 'ok') +
            '">' +
            (d <= 0 ? 'tugagan' : d + ' kun') +
            '</span></div>'
          );
        })
        .join('') +
      '</div>';
  h +=
    '<label class="inp">' +
    ic('search') +
    '<input id="sq" placeholder="Talabani qidirish" data-act-in="studFindD()"></label><div id="sr"></div>';
  put(h, g);
  orphLoad(g);
}
/* 14.10: jurnal ro'yxatida bor, lekin Guruhimda (Telegram a'zolikda) yo'q — botda bo'lsa bir bosishda qo'shiladi */
async function orphLoad(g) {
  const r = await adm({ a: 'mem.orph', gr: GR }, true).catch(() => null),
    el = $('orph');
  if (!el || g !== GEN || !r || !r.ok || !r.list.length) return;
  el.innerHTML =
    '<div class="card" style="border:1.5px dashed var(--line)"><div class="row" style="margin-bottom:6px">' +
    tile('📋', 'blue', 'sm') +
    '<div class="col"><div class="t1">Jurnalda bor, ro‘yxatda yo‘q</div><div class="t2" style="font-size:11.5px">' +
    r.list.length +
    ' kishi · Guruhimga qo‘shilmagan</div></div></div>' +
    r.list
      .map(x => {
        const i = RI(x),
          can = x.tg && (!x.gr || VIEW === 'a');
        return (
          '<div class="li">' +
          av(tc(x.name), 'slate') +
          '<div class="col"><div class="t1" style="font-size:14px">' +
          esc(tc(x.name)) +
          '</div><div class="t2" style="font-size:11.5px">' +
          (!x.tg
            ? 'botga kirmagan — «🔗» havolani yuboring'
            : x.gr
              ? esc(grN(x.gr)) + 'da — o‘tish so‘rovi orqali'
              : 'botda bor · guruhsiz') +
          '</div></div>' +
          (can ? '<button class="btn s" data-act="orphAdd(' + i + ')">＋ Qo‘shish</button>' : '') +
          '</div>'
        );
      })
      .join('') +
    '</div>';
}
async function orphAdd(i) {
  const x = ROWS[i];
  if (
    x.gr &&
    !(await xConfirm(tc(x.name) + ' ' + grN(x.gr) + 'dan ' + grN(GR) + 'ga o‘tkaziladi.', { ok: 'O‘tkazish' }))
  )
    return;
  vib('light');
  const r = await adm({ a: 'mem.add', gr: GR, tg: x.tg }, true);
  if (!r || !r.ok) return toast('Xato: ' + (r && r.err));
  vib('success');
  toast('✅ ' + tc(x.name) + ' qo‘shildi');
  go('guruh');
}
async function reqDo(i, ok, b) {
  const x = ROWS[i],
    row = b.closest('.li');
  const r = x.j
    ? await adm({ a: 'mem.jreq', gr: GR, id: x.id, ok }, true)
    : await adm({ a: 'mem.move', gr: GR, pk: x.pk, ok }, true);
  if (r && r.ok) {
    vib('success');
    row.classList.add('out');
    toast(ok ? (x.j ? 'Guruhga qo‘shildi ✓' : 'O‘tkazildi ✓') : 'Rad etildi');
    setTimeout(() => go(TAB), lite() ? 0 : 260);
  } else toast('Xato: ' + (r && r.err));
}
function teamSheet(k) {
  const t = k < 0 ? { t: 'Jamoa tanlamagan', list: MEM.none } : MEM.teams[k];
  sheet(
    '<div class="t1">' +
      esc(t.t) +
      '</div><div class="t2" style="margin-bottom:6px">' +
      t.list.length +
      ' talaba · bosing — jamoaga o‘tkazish yoki chiqarish</div>' +
      t.list
        .map(
          x =>
            '<div class="li pr" data-act="memSheet(' +
            RI(x.pk) +
            ')">' +
            av(tc(x.name), 'slate') +
            '<div class="col t1" style="font-size:14px">' +
            esc(tc(x.name)) +
            '</div>' +
            chev +
            '</div>',
        )
        .join('') +
      '<button class="btn gh w mt" data-act="closeSh()">Yopish</button>',
  );
}
function memSheet(i) {
  const pk = ROWS[i],
    m = MEM && [...MEM.none, ...MEM.teams.flatMap(t => t.list.map(x => ({ ...x, team: t.t })))].find(x => x.pk === pk);
  if (!m) return;
  sheet(
    '<div class="row" style="margin-bottom:8px">' +
      av(tc(m.name)) +
      '<div class="col"><div class="t1">' +
      esc(tc(m.name)) +
      '</div><div class="t2">' +
      esc(grN(GR)) +
      (m.team ? ' · ' + esc(m.team) : ' · jamoasiz') +
      '</div></div></div><div class="lbl2">Jamoaga o‘tkazish</div><div class="chips wrap">' +
      MEM.teams
        .map(
          t =>
            '<span class="chip pr' +
            (t.t === m.team ? ' ac' : '') +
            '" data-act="memTeam(' +
            i +
            ',' +
            RI(t.t) +
            ')">' +
            esc(t.t) +
            ' · ' +
            t.n +
            '</span>',
        )
        .join('') +
      '</div>' +
      '<button class="sa" style="margin-top:12px" data-act="studCardOpen(' +
      RI({ gr: GR, name: m.name, pk: m.pk }) +
      ')">' +
      tile('👤', 'teal', 'sm') +
      'Profil kartasi</button><button class="sa red" data-act="memKick(' +
      i +
      ')">' +
      tile('⛔', 'pink', 'sm') +
      'Guruhdan chiqarish</button><button class="btn gh w mt" data-act="closeSh()">Yopish</button>',
  );
}
async function memTeam(i, j) {
  const r = await adm({ a: 'mem.team', gr: GR, pk: ROWS[i], team: ROWS[j] }, true);
  toast(r && r.ok ? ROWS[j] + ' jamoasiga o‘tkazildi ✓' : 'Xato: ' + (r && r.err));
  closeSh();
  go(TAB);
}
async function memKick(i) {
  if (!(await xConfirm('Talaba guruhdan chiqarilsinmi? Mashq natijalari saqlanadi.', { danger: 1, ok: 'Chiqarish' })))
    return;
  const r = await adm({ a: 'mem.kick', gr: GR, pk: ROWS[i] }, true);
  toast(r && r.ok ? 'Chiqarildi' : 'Xato: ' + (r && r.err));
  go(TAB);
}
async function grpSheet(renew, g) {
  g = g || GR;
  if (renew && !(await xConfirm('Yangi havola yaratilsinmi? Eski havola va QR ishlamay qoladi.', { ok: 'Yangilash' })))
    return;
  const r = await adm({ a: 'grp.link', gr: g, renew: renew ? 1 : 0 }, true);
  if (!r || !r.ok) return toast('Xato: ' + (r && r.err));
  sheet(
    '<div class="t1">🔗 ' +
      esc(grN(g)) +
      ' havolasi</div><div class="t2" style="line-height:1.5;margin-top:4px">Talaba bossa yoki QR ni skanerlasa — guruhga qo‘shiladi va jamoasini tanlaydi.</div><div class="qr" id="grpQr" style="margin-top:14px"></div>' +
      '<div class="li"><div class="col t2" style="word-break:break-all">' +
      esc(r.url) +
      '</div><button class="btn s" data-act="copyR(' +
      RI(r.url) +
      ')">Nusxa</button></div>' +
      '<div class="lbl2">Jamoada nechta talaba (0 — cheklovsiz)</div><div class="row"><input id="tmx" type="number" min="0" max="50" value="' +
      (r.tmax || 0) +
      '" style="width:96px"><button class="btn s" data-act="grpTmax(\'' +
      g +
      '\')">Saqlash</button></div>' +
      '<button class="btn gh w" style="margin-top:14px" data-act="grpSheet(1,\'' +
      g +
      '\')">♻️ Yangi havola</button><button class="btn gh w mt" data-act="closeSh()">Yopish</button>',
  );
  await qrLib();
  try {
    new QRCode($('grpQr'), { text: r.url, width: 220, height: 220 });
  } catch (e) {}
}
async function grpTmax(g) {
  const n = Number($('tmx').value) || 0;
  const r = await adm({ a: 'grp.tmax', gr: g, n }, true);
  toast(r && r.ok ? 'Saqlandi: ' + (r.tmax || 'cheklovsiz') : 'Xato: ' + (r && r.err));
}
function copyT(t) {
  try {
    navigator.clipboard.writeText(t).then(
      () => toast('Nusxa olindi ✓'),
      () => xPrompt('Havola', t, { ok: 'Yopish' }),
    );
  } catch (e) {
    xPrompt('Havola', t, { ok: 'Yopish' });
  }
}
async function studFind() {
  const q = (($('sq') || {}).value || '').trim(),
    el = $('sr');
  if (!el) return;
  if (q.length < 2) return (el.innerHTML = '');
  const r = await adm({ a: 'stud.find', q, ...(VIEW === 't' ? { gr: GR } : {}) });
  if (!$('sr')) return;
  el.innerHTML =
    '<div class="card" style="padding:6px 14px">' +
    (((r && r.list) || [])
      .slice(0, 12)
      .map(
        x =>
          '<div class="li pr" data-act="' +
          (VIEW === 'a' ? 'studMenu(' : 'studCardOpen(') +
          RI({ gr: x.gr, name: x.name, pk: x.pk || '' }) +
          ')">' +
          av(tc(x.name)) +
          '<div class="col"><div class="t1" style="font-size:14px">' +
          esc(tc(x.name)) +
          '</div><div class="t2" style="font-size:11.5px">' +
          esc(grN(x.gr)) +
          '</div></div>' +
          (VIEW === 'a' ? '<span class="ib" style="width:34px;height:34px;box-shadow:none">⋯</span>' : chev) +
          '</div>',
      )
      .join('') || '<div class="empty">Topilmadi</div>') +
    '</div>';
}
// talaba kartasi va «⋯» amallari (admin): profil, guruh/jamoa, Premium, botda yozish, akkaunt ko'chirish
let SC = null,
  SX = null,
  MT = '';
async function scLoad(i) {
  SX = ROWS[i];
  sheet('<div class="empty">Yuklanmoqda…</div>');
  const r = await adm({ a: 'stud.card', gr: SX.gr, name: SX.name, pk: SX.pk });
  if (!r || !r.ok) {
    sheet('<div class="empty">Topilmadi</div><button class="btn gh w" data-act="closeSh()">Yopish</button>');
    return 0;
  }
  SC = r;
  return 1;
}
async function studMenu(i) {
  if (await scLoad(i)) studMenuR();
}
async function studCardOpen(i) {
  if (await scLoad(i)) studCardR();
}
function studMenuR() {
  const r = SC,
    KP = (SX && SX.pk) || r.mpk || '',
    p = r.profile || {},
    pr = p.premium || {},
    tg = (p.tg || [])[0],
    it = (e, c, t, on, red) =>
      '<button class="sa' + (red ? ' red' : '') + '" data-act="' + on + '">' + tile(e, c, 'sm') + t + '</button>';
  sheet(
    '<div class="row" style="margin-bottom:8px">' +
      av(tc(r.name)) +
      '<div class="col"><div class="t1">' +
      esc(tc(r.name)) +
      '</div><div class="t2">' +
      esc(grN(r.gr)) +
      (p.team ? ' · ' + esc(p.team) : ' · jamoasiz') +
      ' · ' +
      (pr.on ? '⭐ ' + (pr.free ? 'bepul Premium' : dd(pr.until) + ' gacha') : 'bepul') +
      '</div></div></div>' +
      it('👤', 'teal', 'Profilni ko‘rish', 'studCardR()') +
      (KP
        ? it('👁', 'violet', 'Uning ko‘zi bilan (faqat ko‘rish)', "koGo('" + esc(KP) + "','" + esc(r.gr) + "')") +
          (VIEW === 'a'
            ? it(
                '🕶',
                'gold',
                'Uning nomidan kirish · jurnalga yoziladi',
                "koGo('" + esc(KP) + "','" + esc(r.gr) + "',1)",
              )
            : '')
        : '') +
      it('⭐', 'gold', 'Premium berish', 'grantSheet()') +
      it('🔀', 'violet', 'Guruh va jamoani o‘zgartirish', 'memGrSheet()') +
      (tg
        ? '<a class="sa" href="tg://user?id=' +
          tg.tg +
          '">' +
          tile('✉️', 'blue', 'sm') +
          'Botda yozish</a>' +
          it('🔁', 'slate', 'Yangi Telegram akkauntga ko‘chirish', 'acctMove(' + tg.tg + ')')
        : '<div class="t2" style="margin:8px 0">Telegram akkaunti bog‘lanmagan</div>') +
      '<button class="btn gh w mt" data-act="closeSh()">Bekor qilish</button>',
  );
}
function studCardR() {
  const r = SC,
    p = r.profile || {},
    pr = p.premium || {},
    s = r.sum || {},
    pc = r.practice || {};
  sheet(
    '<div class="row" style="margin-bottom:10px">' +
      av(tc(r.name)) +
      '<div class="col"><div class="t1">' +
      esc(tc(r.name)) +
      '</div><div class="t2">' +
      esc(grN(r.gr)) +
      (p.team ? ' · ' + esc(p.team) : '') +
      (p.status ? ' · ' + esc(p.status) : '') +
      '</div></div></div>' +
      '<div class="g2">' +
      [
        [(s.att || 0) + '/' + (s.total || 0), 'seminar'],
        [pc.n || 0, 'mashq javobi · ' + (pc.days || 0) + ' kun'],
        [
          pr.on ? (pr.free ? 'bepul' : dd(pr.until)) : '—',
          'Premium' + (pr.temp ? ' (chek)' : pr.grace ? ' (grace)' : ''),
        ],
        [pc.xp || 0, 'prestij'],
      ]
        .map(
          ([b, l]) =>
            '<div class="card" style="padding:12px"><div class="dsp" style="font-size:20px;font-weight:800">' +
            esc(b) +
            '</div><div class="t2" style="font-size:11.5px">' +
            esc(l) +
            '</div></div>',
        )
        .join('') +
      '</div>' +
      (p.tg || [])
        .map(
          u =>
            '<div class="li"><div class="col t2">Telegram' +
            (u.ph ? ' · ' + esc(u.ph) : '') +
            (u.b ? ' · <span class="chip bad">bloklagan</span>' : '') +
            '</div><a class="btn s gh" href="tg://user?id=' +
            u.tg +
            '">Yozish</a></div>',
        )
        .join('') +
      (p.pays && p.pays.length
        ? '<div class="lbl2">To‘lovlar</div>' +
          p.pays
            .slice(0, 6)
            .map(
              x =>
                '<div class="li t2"><div class="col">' +
                dd(x.ts) +
                ' · ' +
                esc(x.method) +
                ' · ' +
                sum(x.amount) +
                '</div><span class="chip ' +
                (x.status === 'paid' ? 'ok' : x.status === 'cancel' ? 'bad' : '') +
                '">' +
                esc(x.status) +
                '</span></div>',
            )
            .join('')
        : '') +
      (VIEW === 'a'
        ? '<button class="btn gh w mt" data-act="studMenuR()">‹ Amallar</button>'
        : (SX && SX.pk) || r.mpk
          ? '<button class="btn gh w mt" data-act="koGo(\'' +
            esc((SX && SX.pk) || r.mpk) +
            "','" +
            esc(r.gr) +
            '\')">👁 Uning ko‘zi bilan</button>'
          : '') +
      '<button class="btn gh w mt" data-act="closeSh()">Yopish</button>',
  );
} /* 14.10: ustoz ham (qaror 66) */
async function memGrSheet(g) {
  const r = SC,
    p = r.profile || {};
  g = g || r.gr;
  const m = await adm({ a: 'mem.list', gr: g }),
    T = m && m.ok ? m.teams.map(t => t.t) : [];
  MT = g === r.gr ? p.team || '' : '';
  sheet(
    '<div class="t1">' +
      esc(tc(r.name)) +
      '</div><div class="lbl2">Guruh</div><select id="mgr" data-act-ch="memGrSheet(this.value)">' +
      GROUPS.filter(x => x !== 'MEHMON')
        .map(x => '<option' + (x === g ? ' selected' : '') + '>' + esc(x) + '</option>')
        .join('') +
      '</select>' +
      '<div class="lbl2">Jamoa</div><div class="chips wrap" id="mtm">' +
      ['', ...T]
        .map(
          t =>
            '<span class="chip pr' +
            (t === MT ? ' ac' : '') +
            '" data-act="mtPick(' +
            RI(t) +
            ',this)">' +
            (t ? esc(t) : 'jamoasiz') +
            '</span>',
        )
        .join('') +
      '</div>' +
      '<button class="btn w" style="margin-top:14px" data-act="memAdd()">Saqlash</button><button class="btn gh w mt" data-act="studMenuR()">‹ Orqaga</button>',
  );
}
async function memAdd() {
  const gr = $('mgr').value,
    tg = ((SC.profile || {}).tg || [])[0];
  if (!tg && !SX.pk) return toast('Telegram akkaunti yo‘q — botga /start yozsin');
  if (!(await xConfirm(tc(SC.name) + ' → ' + gr + (MT ? ', ' + MT + ' jamoasi' : '') + '? (botga xabar boradi)')))
    return;
  const r = await adm({ a: 'mem.add', gr, team: MT, ...(tg ? { tg: tg.tg } : { pk: SX.pk }) }, true);
  toast(
    r && r.ok
      ? 'Saqlandi ✓'
      : 'Xato: ' +
          ({ noreg: 'talaba botda ro‘yxatdan o‘tmagan', team: 'bunday jamoa yo‘q' }[r && r.err] || (r && r.err)),
  );
}
function grantSheet() {
  sheet(
    '<div class="t1">⭐ Premium berish</div><div class="t2" style="margin-bottom:10px">' +
      esc(tc(SC.name)) +
      ' · ' +
      esc(grN(SC.gr)) +
      '</div><div class="chips wrap" style="margin-bottom:10px">' +
      [7, 30, 120].map(d => '<span class="chip pr" data-act="gdSet(' + d + ')">' + d + ' kun</span>').join('') +
      '</div><div class="row"><input id="gd" type="number" value="7" style="width:100px"><span class="t2 col">kun</span><button class="btn" data-act="grant()">Berish</button></div><button class="btn gh w" style="margin-top:12px" data-act="studMenuR()">‹ Orqaga</button>',
  );
}
async function grant() {
  const days = Number($('gd').value),
    gr = SC.gr,
    name = SC.name;
  if (!days) return;
  if (!(await xConfirm(tc(name) + ' ga ' + days + ' kun Premium berilsinmi?'))) return;
  const r = await adm({ a: 'sub.grant', gr, name, days, note: 'panel' }, true);
  toast(r && r.ok ? 'Berildi: ' + dd(r.until) + ' gacha ✓' : 'Xato: ' + (r && r.err));
}
async function acctMove(from) {
  const to = Number(await xPrompt('Yangi Telegram ID (talaba botga yozgan akkaunt):', ''));
  if (!to) return;
  if (!(await xConfirm('Barcha fan profillari ' + to + ' akkauntiga ko‘chirilsinmi?', { danger: 1, ok: 'Ko‘chirish' })))
    return;
  const r = await adm({ a: 'acct.move', from, to }, true);
  toast(
    r && r.ok
      ? 'Ko‘chirildi: ' + r.n + ' profil ✓'
      : 'Xato: ' +
          ({
            busy: 'yangi akkauntda shu fan profili bor',
            noto: 'yangi akkaunt botda yo‘q (avval /start)',
            none: 'profil topilmadi',
          }[r && r.err] ||
            (r && r.err)),
  );
}

/* ---------- 🗂 Jurnal: davomat / baholar, zaif mavzular xaritasi, oxirgi seminarlar ---------- */
let JSEG = 0,
  JR = null;
async function uJur(g) {
  const [j, w, a] = await Promise.all([
    adm({ a: 'att.journal', gr: GR }, false, 30000),
    q0({ a: 'sem.weak' }),
    q0({ a: 'arch.list' }),
  ]);
  if (g !== GEN) return;
  JR = j;
  HMR = w;
  const L = ((a && a.list) || []).filter(x => x.gr === GR);
  const h =
    '<div class="h2 dsp">Jurnal <span style="margin-left:auto"></span>' +
    grPick() +
    '</div>' +
    seg(['Davomat', 'Baholar'], JSEG, 'jSeg') +
    '<div id="jTb">' +
    jTable() +
    '</div>' +
    '<button class="btn gh w" style="margin-bottom:12px" data-act="wide(\'tch\')">⬇️ To‘liq jurnal (Excel, keng ekran)</button>' +
    hmHtml(w) +
    '<div class="h2 dsp" style="font-size:15px">Oxirgi seminarlar</div><div class="card" style="padding:6px 14px">' +
    (L.slice(0, 12)
      .map(
        x =>
          '<div class="li' +
          (x.room ? ' pr" data-act="semRepOpen(\'' + esc(x.room) + "')" : '"') +
          '>' +
          tile('🎓', 'violet', 'sm') +
          '<div class="col"><div class="t1" style="font-size:14px">' +
          esc(mshort(x.mid || x.m)) +
          '</div><div class="t2" style="font-size:11.5px">' +
          dd(x.ts) +
          ' · ' +
          (x.studs || []).length +
          ' talaba</div></div>' +
          (x.room ? '<span class="chip">Hisobot</span>' : '') +
          '</div>',
      )
      .join('') || '<div class="empty">Hali seminar yo‘q</div>') +
    '</div>' +
    '<div class="card" style="padding:6px 14px">' +
    [
      ['📊', 'blue', 'Faollik', 'Qatnashish, natija, halollik', 'act'],
      ['🗄', 'slate', 'Arxiv', 'Barcha seminarlar, CSV', 'arch'],
      ['🏆', 'gold', 'Liga', 'Jamoalar reytingi, diplomlar', 'liga'],
    ]
      .map(([e, c, t, d, k]) => li(e, c, t, d, "wide('" + k + "')"))
      .join('') +
    '</div>';
  put(h, g);
}
function jSeg(i) {
  JSEG = i;
  const s = document.querySelector('#view .seg');
  s.querySelectorAll('button').forEach((b, k) => {
    b.classList.toggle('on', k === i);
  });
  s.querySelector('.th').style.transform = 'translateX(' + i * 100 + '%)';
  $('jTb').innerHTML = jTable();
  after($('jTb'), 1);
}
function jTable() {
  const j = JR;
  if (!j || !j.ok) return '<div class="card empty">Jurnalni olib bo‘lmadi: ' + esc((j && j.err) || '') + '</div>';
  if (!j.dates.length) return '<div class="card empty">Hali seminar bo‘lmagan</div>';
  const k = Math.max(0, j.dates.length - 5),
    D = j.dates.slice(k);
  return (
    '<div class="card" style="padding:12px 12px 6px;overflow-x:auto"><table class="tbl"><tr><th>Talaba</th>' +
    D.map(
      d =>
        '<th title="' +
        esc(d.mnom || '') +
        '">' +
        esc(String(d.d).slice(8, 10) + '.' + String(d.d).slice(5, 7)) +
        '</th>',
    ).join('') +
    '<th>' +
    (JSEG ? 'o‘rt.' : '%') +
    '</th></tr>' +
    j.rows
      .map(r => {
        const C = r.cells.slice(k);
        return (
          '<tr><td>' +
          esc(
            tc(r.name)
              .split(' ')
              .slice(0, 2)
              .map((w, i) => (i ? w[0] + '.' : w))
              .join(' '),
          ) +
          '</td>' +
          C.map(c =>
            JSEG
              ? '<td><span class="dot ' +
                (c.p ? 'g' : 'n') +
                '">' +
                (c.p && c.s != null ? Math.round(c.s) : c.p ? '✓' : '—') +
                '</span></td>'
              : '<td><span class="dot ' + (c.p ? 'y' : 'n') + '">' + (c.p ? '✓' : '✕') + '</span></td>',
          ).join('') +
          '<td style="color:var(--dim)">' +
          (JSEG ? (r.avg != null ? Math.round(r.avg) : '—') : r.rate != null ? r.rate : '—') +
          '</td></tr>'
        );
      })
      .join('') +
    '</table></div>'
  );
}
function semRepOpen(room) {
  semSet({ room, mode: 'rep' });
  TAB = 'sem';
  go('sem');
}

/* ---------- 📝 Vazifa: berish (seminar bo'yicha) va nazorat ---------- */
let HW = null,
  HWO = {};
async function uVaz(g) {
  const [r, a, qv] = await Promise.all([
    adm({ a: 'hw.list', gr: GR, limit: 8 }, false, 30000),
    archS(),
    isAr(fanOf(GR)) ? null : adm({ a: 'qvz.list', gr: GR }, false, 20000),
  ]);
  if (g !== GEN) return;
  HW = r;
  const L = ((a && a.list) || []).filter(x => x.gr === GR && MISSIONS.some(m => m.id === (x.mid || x.m))).slice(0, 6),
    has = new Set(((r && r.list) || []).map(h => h.mid + '|' + h.d));
  let h =
    '<div class="h2 dsp">Vazifa <span style="margin-left:auto"></span>' +
    grPick() +
    '</div>' +
    (isAr(fanOf(GR)) ? '' : qvzForm() + qvzList(qv)); /* 13.10 Quiz vazifasi */
  h +=
    '<div class="card"><div class="t1" style="margin-bottom:10px">Yangi vazifa berish</div><div class="t2" style="margin-bottom:6px">Mavzu · yakunlangan seminar</div>' +
    (isAr(fanOf(GR))
      ? '<div class="t2">Bu fan uchun uyga vazifa hozircha yo‘q.</div>'
      : L.length
        ? '<div class="chips wrap" id="hwS">' +
          L.map(
            (x, i) =>
              '<span class="chip pr' +
              (i ? '' : ' ac') +
              '" data-id="' +
              esc(x.id) +
              '" data-act="hwChip(this)">' +
              dd(x.ts) +
              ' · ' +
              esc(mshort(x.mid || x.m).slice(0, 34)) +
              '</span>',
          ).join('') +
          '</div><div class="row" style="gap:8px;margin:12px 0">' +
          [
            ['Savollar', 'xatolar + 10 ta'],
            ['Muddat', '3 kun'],
          ]
            .map(
              ([a, b]) =>
                '<div class="col card" style="margin:0;padding:10px;box-shadow:none;background:var(--card2)"><div class="t2" style="font-size:11px">' +
                a +
                '</div><b>' +
                b +
                '</b></div>',
            )
            .join('') +
          '</div><div class="t2" style="font-size:11.5px;margin-bottom:10px">Seminar yakunida o‘zi beriladi — bu yerda qayta berasiz.</div><button class="btn w" data-act="hwMake()">Guruhga berish</button>'
        : '<div class="t2">Hali yakunlangan seminar yo‘q.</div>') +
    '</div>';
  h +=
    '<div class="h2 dsp">Joriy vazifalar</div>' +
    (r && r.ok && r.list.length
      ? r.list
          .map((x, i) => {
            const p = x.n ? Math.round((x.nd * 100) / x.n) : 0;
            return (
              '<div class="card"><div class="row pr" data-act="hwoTog(' +
              i +
              ')"><div class="col"><div class="t1" style="font-size:14px">' +
              esc(x.mnom || mshort(x.mid)) +
              '</div><div class="t2" style="font-size:11.5px">' +
              (x.open ? 'Muddat: ' + dd(x.due) + ' ' + tm(x.due) : 'Yopilgan · ' + dd(x.due)) +
              '</div></div><b class="dsp">' +
              x.nd +
              '/' +
              x.n +
              '</b></div><div class="bar" style="margin:10px 0"><i data-w="' +
              p +
              '"></i></div>' +
              '<div class="row" style="gap:6px;flex-wrap:wrap"><span class="chip ok">✓ ' +
              x.nd +
              ' bajardi</span><span class="chip bad">' +
              (x.n - x.nd) +
              ' bajarmadi</span><span class="chip pr" style="margin-left:auto" data-act="hwoTog(' +
              i +
              ')">' +
              (HWO[i] ? 'Yopish ▴' : 'Ro‘yxat ▾') +
              '</span></div>' +
              (HWO[i]
                ? '<div style="margin-top:8px">' +
                  x.rows
                    .map(
                      s =>
                        '<div class="li">' +
                        av(tc(s.name), s.done ? 'green' : 'slate') +
                        '<div class="col"><div class="t1" style="font-size:14px">' +
                        esc(tc(s.name)) +
                        '</div><div class="t2" style="font-size:11.5px">' +
                        (s.done
                          ? '✓ bajardi · ' + (s.ok != null ? s.ok + '/' + s.n + ' to‘g‘ri' : '')
                          : s.k
                            ? s.k + '/' + s.n + ' javob'
                            : 'boshlamagan') +
                        (s.tg ? '' : ' · botda yo‘q') +
                        '</div></div>' +
                        (!s.done && s.tg && x.open
                          ? '<button class="btn s gh" data-act="nudgeSheet(' +
                            RI({ gr: GR, name: s.name, k: 'r', topic: x.mnom || mshort(x.mid) }) +
                            ')">🔔</button>'
                          : '') +
                        '</div>',
                    )
                    .join('') +
                  '</div>'
                : '') +
              '</div>'
            );
          })
          .join('')
      : '<div class="card empty">Bu guruhda hali vazifa berilmagan. Seminar yakunlangach paydo bo‘ladi.</div>');
  put(h, g);
}
async function hwMake() {
  const c = document.querySelector('#hwS .chip.ac');
  if (!c) return;
  const id = c.dataset.id;
  let r = await adm({ a: 'hw.make', id }, true, 30000);
  if (
    r &&
    r.dup &&
    (await xConfirm(
      'Bu seminar uchun vazifa allaqachon berilgan. Qayta berilsinmi? (eski vazifa yangisi bilan almashadi)',
      { ok: 'Qayta berish' },
    ))
  )
    r = await adm({ a: 'hw.make', id, force: 1 }, true, 30000);
  else if (r && r.dup) return;
  toast(
    r && r.ok
      ? 'Vazifa ' + (r.n || 0) + ' talabaga berildi ✓' + (r.sent ? ' · ' + r.sent + ' tasiga bot xabari' : '')
      : r && r.skip
        ? 'Bu seminarda javob bergan talaba yo‘q'
        : 'Xato: ' + (r && r.err),
  );
  if (r && r.ok) go('vaz');
}

/* =================================================================== */
/* ============================== ADMIN ============================== */
/* =================================================================== */
async function aBugun(g) {
  const [r, tq, nd, ...ms] = await Promise.all([
    adm({ a: 'pn.today' }),
    q0({ a: 'tch.reqs' }),
    q0({ a: 'news.drafts' }),
    ...myGroups().map(x => q0({ a: 'mem.list', gr: x })),
  ]);
  if (g !== GEN) return;
  if (!r || !r.ok) return put('<div class="empty">Xato: ' + esc(r && r.err) + '</div>', g);
  TD = r;
  const pend = r.live.reduce((a, x) => a + x.pend.length, 0),
    tqn = ((tq && tq.list) || []).length,
    D = (nd && nd.ok && nd.list) || [];
  let tr = 0,
    jr = 0;
  ms.forEach((m, i) => {
    if (m && m.ok) {
      tr += (m.req || []).filter(x => x.from === myGroups()[i]).length;
      jr += (m.jreq || []).length;
    }
  });
  const al = r.alerts || {},
    bad = al.err > 0 || al.obLeft > 50 || al.rr > 3e6;
  TD._todo = (r.pays || []).length + pend + (r.qr || 0) + tqn + tr + jr;
  paint();
  let h =
    '<div class="row" style="margin:2px 2px 12px"><div class="col"><div class="t2">' +
    today() +
    ' · ' +
    tm(Date.now()) +
    '</div><div class="dsp" style="font-size:24px;font-weight:800">Bugun</div></div></div>';
  h +=
    '<div class="hero pr" style="padding:16px" data-act="go(\'pul\')"><div class="t2" style="font-weight:800;font-size:11px;letter-spacing:.06em;text-transform:uppercase">Bugungi tushum</div><div class="dsp" style="font-size:36px;font-weight:800">' +
    cnt(r.revDay) +
    ' <span style="font-size:16px">so‘m</span></div><div class="row" style="justify-content:space-between;margin-top:6px"><span class="chip" style="background:rgba(255,255,255,.35);color:inherit;border:0">Oy: ' +
    sum(r.revMon) +
    ' so‘m</span>' +
    ((r.pays || []).length
      ? '<span style="font-weight:800;font-size:12.5px">' + r.pays.length + ' chek kutmoqda</span>'
      : '') +
    '</div></div>';
  h +=
    '<div class="g2">' +
    [
      ['👥', 'Bugun faol', r.active, 'teal', "go('odam')"],
      ['✨', 'Yangi talaba', r.newU, 'violet', "go('odam')"],
      ['⭐', 'Faol Premium', r.prem, 'gold', "go('pul')"],
      ['🎓', 'Jonli seminar', r.live.length, 'blue', "go('sem')"],
    ]
      .map(
        ([e, l, n, c, on]) =>
          '<div class="card pr" data-act="' +
          on +
          '">' +
          tile(e, c, 'sm') +
          '<div class="dsp" style="font-size:24px;font-weight:800;margin-top:8px">' +
          cnt(n) +
          '</div><span class="t2">' +
          l +
          '</span></div>',
      )
      .join('') +
    '</div>';
  h += r.live
    .map(
      x =>
        '<div class="card pr" data-act="semOpenRoom(\'' +
        x.room +
        '\')"><div class="row">' +
        tile('📱', 'violet', 'sm') +
        '<div class="col"><div class="t1" style="font-size:14px">' +
        esc(grN(x.gr)) +
        ' · xona ' +
        esc(x.room) +
        '</div><div class="t2" style="font-size:11.5px">' +
        (x.pend.length ? x.pend.length + ' ta kirish so‘rovi · ' : '') +
        'pultni ochish</div></div><span class="live">Jonli</span></div></div>',
    )
    .join('');
  const A0 = r.a7 || [],
    A7 = [6, 5, 4, 3, 2, 1, 0].map(i => {
      const day = new Date(Date.now() + 5 * 3600e3 - i * 864e5).toISOString().slice(0, 10);
      return { day, n: (A0.find(x => x.day === day) || {}).n || 0 };
    });
  {
    const mx = Math.max(1, ...A7.map(x => x.n)),
      pts = A7.map((x, i) => [(i * 300) / (A7.length - 1), 74 - (x.n / mx) * 62]),
      ln = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' '),
      lp = pts[pts.length - 1];
    h +=
      '<div class="card"><div class="row"><div class="t1 col">7 kunlik faollik</div><span class="t2">talabalar · bugun ' +
      sum(A7[A7.length - 1].n) +
      '</span></div><svg viewBox="0 0 300 80" style="width:100%;height:80px;margin-top:6px;overflow:visible"><defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ac)" stop-opacity=".35"/><stop offset="1" stop-color="var(--ac)" stop-opacity="0"/></linearGradient></defs><path d="' +
      ln +
      ' L300 80 L0 80Z" fill="url(#ar)"/><path d="' +
      ln +
      '" fill="none" stroke="var(--ac)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="' +
      lp[0] +
      '" cy="' +
      lp[1] +
      '" r="5" fill="var(--ac)" stroke="var(--card)" stroke-width="3"/></svg>' +
      '<div class="row t2" style="justify-content:space-between;font-size:10.5px">' +
      A7.map(x => '<span>' + WD2[new Date(x.day + 'T12:00:00').getDay()] + '</span>').join('') +
      '</div></div>';
  }
  const it = [];
  if ((r.pays || []).length)
    it.push(li('🧾', 'gold', r.pays.length + ' ta chek', 'tasdiqlash kutilmoqda', "go('pul')"));
  if (tqn)
    it.push(
      li(
        '🎓',
        'violet',
        tqn + ' ustoz tasdiq kutmoqda',
        esc(
          (tq.list || [])
            .slice(0, 2)
            .map(x => x.name)
            .join(', '),
        ),
        "ODS=1;go('odam')",
      ),
    );
  if (tr || jr)
    it.push(
      li(
        '🔁',
        'blue',
        [tr ? tr + ' ta o‘tish so‘rovi' : '', jr ? jr + ' ta havola so‘rovi' : ''].filter(Boolean).join(' · '),
        'Odamlar → Guruhlar',
        "ODS=2;go('odam')",
      ),
    );
  if (r.qr) it.push(li('🚩', 'coral', r.qr + ' ta yangi shikoyat', 'savollar bo‘yicha', "subOpen('shk')"));
  if (D.length) it.push(li('📰', 'blue', D.length + ' ta yangilik qoralamasi', 'avtomatik tayyorlandi', "go('kont')"));
  if (bad)
    it.push(
      li(
        '🖥️',
        'slate',
        'Server: ogohlantirish',
        'xatolar ' + al.err + ' · D1 o‘qish ' + sum(al.rr) + ' / 3 mln' + (al.obLeft ? ' · navbat ' + al.obLeft : ''),
        "subOpen('srv')",
      ),
    );
  h +=
    '<div class="h2 dsp">Diqqat talab ' +
    (TD._todo ? '<span class="chip bad" style="margin-left:auto">' + TD._todo + '</span>' : '') +
    '</div><div class="card" style="padding:6px 14px">' +
    (it.join('') || '<div class="empty">Hammasi joyida — kutayotgan ish yo‘q 🎉</div>') +
    '</div>';
  if (pend)
    h +=
      '<div class="h2 dsp" style="font-size:15px">Kirish so‘rovlari <small>' +
      pend +
      '</small></div><div class="card" style="padding:6px 14px">' +
      r.live.flatMap(x => x.pend.map(p => pendRow(x.room, x.gr, p))).join('') +
      '</div>';
  h +=
    '<div class="h2 dsp" style="font-size:15px">Bugungi seminarlar</div><div class="card" style="padding:6px 14px">' +
    (r.sems
      .map(s => li('🎓', 'violet', esc(grN(s.gr)) + ' · ' + esc(mshort(s.mid)), tm(s.ts) + ' · ' + s.n + ' talaba'))
      .join('') || '<div class="empty">Bugun seminar bo‘lmagan</div>') +
    '</div>';
  put(h, g);
}

/* ---------- 💳 Pul: cheklar (faqat shu yerda tasdiqlanadi), tushum, to'lovlar, Premium berish ---------- */
let PSEG = 2;
async function aPul(g) {
  const [t, pl, hh] = await Promise.all([
    adm({ a: 'pn.today' }),
    q0({ a: 'plan.get' }),
    q0({ a: 'pay.list', status: 'paid' }),
  ]);
  if (g !== GEN) return;
  if (t && t.ok) TD = t;
  const pays = (t && t.pays) || [],
    L = ((hh && hh.list) || []).filter(x => x.amount > 0 && x.method !== 'admin'),
    d0 = new Date();
  d0.setHours(0, 0, 0, 0);
  const from = [d0.getTime(), d0.getTime() - 6 * 864e5, new Date(d0.getFullYear(), d0.getMonth(), 1).getTime()][PSEG],
    P2 = L.filter(x => (x.done || x.ts) >= from),
    tot = P2.reduce((a, x) => a + x.amount, 0);
  const days = [...Array(7)].map((_, i) => {
      const a = d0.getTime() - (6 - i) * 864e5;
      return {
        a,
        s: L.filter(x => (x.done || x.ts) >= a && (x.done || x.ts) < a + 864e5).reduce((s, x) => s + x.amount, 0),
      };
    }),
    mx = Math.max(1, ...days.map(x => x.s));
  const P = (pl && pl.plan) || {};
  let h = '<div class="h2 dsp">Pul</div>';
  if (pays.length)
    h +=
      '<div class="card" style="border:1.5px solid var(--gold)"><div class="row" style="margin-bottom:6px">' +
      tile('🧾', 'gold', 'sm') +
      '<div class="col"><div class="t1">Tasdiqlash kutilmoqda</div><div class="t2" style="font-size:11.5px">Chekni ko‘rib tasdiqlang yoki rad eting</div></div><span class="chip gold">' +
      pays.length +
      '</span></div>' +
      pays
        .map(
          p =>
            '<div class="li pr" data-act="payView(\'' +
            esc(p.id) +
            '\')">' +
            av(tc(p.name), 'slate') +
            '<div class="col"><div class="t1" style="font-size:14px">' +
            esc(tc(p.name)) +
            '</div><div class="t2" style="font-size:11.5px">' +
            esc(grN(p.gr)) +
            ' · ' +
            sum(p.amount) +
            ' so‘m · ' +
            p.days +
            ' kun · ' +
            dd(p.ts) +
            ' ' +
            tm(p.ts) +
            '</div></div><span class="chip">Chek</span></div>',
        )
        .join('') +
      '</div>';
  h += seg(['Bugun', 'Hafta', 'Oy'], PSEG, 'pSeg');
  h +=
    '<div class="card"><div class="t2">' +
    ['Bugun', 'Oxirgi 7 kun', 'Shu oy'][PSEG] +
    ' · ' +
    P2.length +
    ' to‘lov</div><div class="dsp" style="font-size:32px;font-weight:800">' +
    cnt(tot) +
    ' <span style="font-size:15px;color:var(--dim)">so‘m</span></div>' +
    '<div style="display:flex;align-items:flex-end;gap:8px;height:110px;margin-top:12px">' +
    days
      .map(
        (x, i) =>
          '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end"><div data-h="' +
          Math.max(0.14, x.s / mx).toFixed(3) +
          '" title="' +
          sum(x.s) +
          ' so‘m" style="width:100%;height:100%;border-radius:9px 9px 4px 4px;background:' +
          (i === 6 ? 'var(--grad)' : 'var(--card2)') +
          ';border:1px solid var(--line);transform:scaleY(0);transform-origin:bottom;transition:transform .3s cubic-bezier(.2,.8,.2,1) ' +
          i * 25 +
          'ms"></div><span class="t2" style="font-size:10.5px">' +
          WD2[new Date(x.a).getDay()] +
          '</span></div>',
      )
      .join('') +
    '</div></div>';
  h +=
    '<div class="g2"><div class="card pr" data-act="wide(\'srv\')">' +
    tile('⭐', 'gold', 'sm') +
    '<div class="t1" style="margin-top:8px;font-size:14px">Premium</div><div class="t2">' +
    sum(P.price) +
    ' so‘m · ' +
    (P.days || '') +
    ' kun</div></div><div class="card pr" data-act="wide(\'srv\')">' +
    tile('🎓', 'violet', 'sm') +
    '<div class="t1" style="margin-top:8px;font-size:14px">Yillik</div><div class="t2">' +
    (P.yr_on ? sum(P.yr_price) + ' so‘m · ' + P.yr_days + ' kun' : 'o‘chiq') +
    '</div></div></div>';
  h +=
    '<div class="h2 dsp" style="font-size:15px">⭐ Premium berish</div><label class="inp">' +
    ic('search') +
    '<input id="sq" placeholder="Talaba familiyasi" data-act-in="studFindD()"></label><div id="sr"></div>';
  h +=
    '<div class="h2 dsp">So‘nggi to‘lovlar</div><div class="card" style="padding:6px 14px">' +
    (P2.slice(0, 30)
      .map(
        x =>
          '<div class="li">' +
          av(tc(x.name), 'slate') +
          '<div class="col"><div class="t1" style="font-size:14px">' +
          esc(tc(x.name)) +
          '</div><div class="t2" style="font-size:11.5px">' +
          (x.days >= 200 ? 'Yillik' : x.days >= 90 ? 'Semestr' : 'Premium') +
          ' · ' +
          esc({ payme: 'Payme', click: 'Click', stars: 'Stars', manual: 'Chek' }[x.method] || x.method) +
          ' · ' +
          esc(grN(x.gr)) +
          ' · ' +
          dd(x.done || x.ts) +
          ' ' +
          tm(x.done || x.ts) +
          '</div></div><b style="color:var(--ok)">+' +
          sum(x.amount) +
          '</b></div>',
      )
      .join('') || '<div class="empty">Bu davrda to‘lov yo‘q</div>') +
    '</div>';
  h +=
    '<div class="t2" style="text-align:center">Sinov ' +
    (P.trial || 0) +
    ' kun · jamoa −' +
    (P.team_pct || 0) +
    '% · <b class="pr" style="color:var(--acT)" data-act="wide(\'srv\')">Tariflarni tahrirlash</b></div>';
  put(h, g);
}
function pSeg(i) {
  PSEG = i;
  go('pul');
}
async function payView(id) {
  const p = ((TD && TD.pays) || []).find(x => x.id === id) || {};
  sheet(
    '<div class="row">' +
      av(tc(p.name || ''), 'gold') +
      '<div class="col"><div class="t1">' +
      esc(tc(p.name || '')) +
      '</div><div class="t2">' +
      esc(grN(p.gr || '')) +
      ' · ' +
      sum(p.amount) +
      ' so‘m · ' +
      (p.days || '') +
      ' kun</div></div></div><div id="pvImg" class="empty">Chek yuklanmoqda…</div><div class="row" style="gap:8px"><button class="btn okb" style="flex:1" data-act="payDo(\'' +
      esc(id) +
      '\',1)">✅ Tasdiqlash</button><button class="btn no" style="flex:1" data-act="payDo(\'' +
      esc(id) +
      '\',0)">❌ Rad etish</button></div><button class="btn gh w mt" data-act="closeSh()">Yopish</button>',
  );
  const r = await adm({ a: 'pay.photo', id }, true, 30000);
  const e = $('pvImg');
  if (!e) return;
  e.innerHTML =
    r && r.img
      ? '<img src="' + r.img + '" alt="Chek" style="width:100%;border-radius:14px;margin:10px 0">'
      : '<div class="empty">' +
        (r && r.none ? 'Chek rasmi yo‘q (botga yuborilgan bo‘lishi mumkin)' : 'Rasmni olib bo‘lmadi') +
        '</div>';
}
async function payDo(id, ok) {
  if (!ok && !(await xConfirm('Rad etilsinmi? Talabaga xabar boradi.', { ok: 'Rad etish', danger: 1 }))) return;
  const r = await adm({ a: 'pay.approve', id, ok: ok ? 1 : 0 }, true);
  closeSh();
  toast(r && r.ok ? (ok ? 'Tasdiqlandi — Premium berildi ✓' : 'Rad etildi') : 'Xato: ' + (r && r.err));
  go(TAB);
}

/* ---------- 👥 Odamlar: Talabalar · Ustozlar · Guruhlar, har qatorda «⋯» ---------- */
let ODS = 0,
  ODG = '',
  TCH = [],
  TQ = { list: [], link: '' },
  TQG = {},
  OGR = [];
async function aOdam(g) {
  const gl = myGroups();
  if (!gl.includes(ODG)) ODG = gl.includes(GR) ? GR : gl[0] || '';
  let h =
    '<div class="h2 dsp">Odamlar</div><label class="inp">' +
    ic('search') +
    '<input id="oq" placeholder="' +
    ['Ism yoki familiya', 'Ustoz ismi', 'Guruh'][ODS] +
    '" data-act-in="oFind(this.value)"></label>' +
    seg(['Talabalar', 'Ustozlar', 'Guruhlar'], ODS, 'oSeg') +
    '<div id="oP">';
  if (ODS === 0) {
    const s = await adm({ a: 'stud.list', gr: ODG });
    if (g !== GEN) return;
    const L = (s && s.list) || [];
    h +=
      '<div class="chips" style="margin:0 -16px 12px;padding:0 16px">' +
      gl
        .map(
          x =>
            '<span class="chip' +
            (x === ODG ? ' ac' : '') +
            '" data-act="odgGo(\'' +
            x +
            '\')">' +
            FANS[fanOf(x)][0] +
            ' ' +
            esc(grN(x)) +
            '</span>',
        )
        .join('') +
      '</div><div id="sr"></div>' +
      '<div class="t2" style="margin:0 2px 8px">' +
      L.length +
      ' ta · ' +
      esc(grN(ODG)) +
      '</div><div class="card" style="padding:6px 14px" id="plist">' +
      (L.map(
        x =>
          '<div class="li" data-n="' +
          esc(String(x.name).toLowerCase()) +
          '">' +
          av(tc(x.name)) +
          '<div class="col"><div class="t1" style="font-size:14.5px">' +
          esc(tc(x.name)) +
          '</div><div class="t2" style="font-size:11.5px">' +
          (x.sem ? x.sem + ' seminar' : 'seminarda yo‘q') +
          (x.prog ? ' · ' + sum(x.prog.xp || 0) + ' XP' : '') +
          '</div></div><button class="ib pr" style="width:34px;height:34px;box-shadow:none" aria-label="Amallar" data-act="studMenu(' +
          RI({ gr: ODG, name: x.name, pk: '' }) +
          ')">⋯</button></div>',
      ).join('') || '<div class="empty">Talaba yo‘q</div>') +
      '</div>';
  } else if (ODS === 1) {
    const [t, q] = await Promise.all([adm({ a: 'tch.list' }), q0({ a: 'tch.reqs' })]);
    if (g !== GEN) return;
    TCH = (t && t.list) || [];
    if (q && q.ok) TQ = q;
    h +=
      (TQ.list || [])
        .map(x => {
          TQG[x.tg] = TQG[x.tg] || new Set(x.groups || []);
          return (
            '<div class="card" style="border:1.5px solid var(--coral)"><div class="row">' +
            av(tc(x.name), 'coral') +
            '<div class="col"><div class="t1">' +
            esc(x.name) +
            '</div><div class="t2">' +
            (x.un ? '@' + esc(x.un) + ' · ' : '') +
            'ustoz bo‘lishni so‘radi</div></div></div><div class="lbl2">Fan va guruhlari</div><div class="chips wrap">' +
            gl
              .map(
                gg =>
                  '<span class="chip pr' +
                  (TQG[x.tg].has(gg) ? ' ac' : '') +
                  '" data-act="tqTog(' +
                  x.tg +
                  ",'" +
                  gg +
                  '\',this)">' +
                  FANS[fanOf(gg)][0] +
                  ' ' +
                  esc(grL(gg)) +
                  '</span>',
              )
              .join('') +
            '</div><div class="row" style="gap:8px;margin-top:10px"><button class="btn s okb" style="flex:1" data-act="tqDo(' +
            x.tg +
            ',1)">✓ Tasdiqlash</button><button class="btn s gh" data-act="tqDo(' +
            x.tg +
            ',0)">✕ Rad</button></div></div>'
          );
        })
        .join('') +
      '<div class="row" style="margin:0 2px 8px"><div class="t2 col">' +
      TCH.length +
      ' ta ustoz</div><button class="btn s" data-act="tchAddSheet()">＋ Taklif havolasi</button></div><div class="card" style="padding:6px 14px" id="plist">' +
      (TCH.map(
        (x, i) =>
          '<div class="li" data-n="' +
          esc(String(x.name).toLowerCase()) +
          '">' +
          av(tc(x.name), x.on === 0 ? 'slate' : 'violet') +
          '<div class="col"><div class="t1" style="font-size:14.5px">' +
          esc(x.name) +
          '</div><div class="t2" style="font-size:11.5px">' +
          (x.groups || []).map(gg => esc(grL(gg))).join(' · ') +
          (x.on === 0 ? ' · o‘chirilgan' : '') +
          '</div></div><button class="ib pr" style="width:34px;height:34px;box-shadow:none" aria-label="Amallar" data-act="tchEdit(' +
          i +
          ')">⋯</button></div>',
      ).join('') || '<div class="empty">Ustoz yo‘q</div>') +
      '</div>';
  } else {
    const [c, ...ms] = await Promise.all([q0({ a: 'cfg' }), ...gl.map(x => q0({ a: 'mem.list', gr: x }))]);
    if (g !== GEN) return;
    const G = (c && c.groups) || {};
    OGR = gl;
    const owner = gg =>
      TCH.filter(t => (t.groups || []).includes(gg))
        .map(t => t.name)
        .join(', ');
    if (!TCH.length) {
      const t = await q0({ a: 'tch.list' });
      TCH = (t && t.list) || [];
    }
    h +=
      '<div class="card" style="padding:6px 14px" id="plist">' +
      gl
        .map((gg, i) => {
          const m = ms[i] && ms[i].ok ? ms[i] : null,
            n = m ? m.teams.reduce((a, t) => a + t.n, 0) + m.none.length : '?',
            q = m ? (m.req || []).filter(x => x.from === gg).length + (m.jreq || []).length : 0,
            ow = owner(gg);
          return (
            '<div class="li" data-n="' +
            esc(String(gg).toLowerCase()) +
            '">' +
            tile('👥', AVC[i % 8], 'sm') +
            '<div class="col"><div class="t1" style="font-size:14.5px">' +
            FANS[fanOf(gg)][0] +
            ' ' +
            esc(grN(gg)) +
            ((G[gg] || {}).live ? ' <span class="live">jonli</span>' : '') +
            '</div><div class="t2" style="font-size:11.5px">' +
            n +
            ' talaba · ' +
            (m ? m.teams.length : 0) +
            ' jamoa' +
            (ow ? ' · ' + esc(ow) : '') +
            (q ? ' · <b style="color:var(--bad)">' + q + ' so‘rov</b>' : '') +
            '</div></div><button class="ib pr" style="width:34px;height:34px;box-shadow:none" aria-label="Amallar" data-act="grpMenu(\'' +
            gg +
            '\')">⋯</button></div>'
          );
        })
        .join('') +
      '</div>';
  }
  put(h + '</div>', g);
}
function oSeg(i) {
  ODS = i;
  go('odam');
}
function oFind(q) {
  q = q.toLowerCase().trim();
  document.querySelectorAll('#plist .li').forEach(l => {
    l.style.display = !q || (l.dataset.n || '').includes(q) ? '' : 'none';
  });
  if (ODS === 0) {
    const i = $('sq');
    clearTimeout(oFind.t);
    oFind.t = setTimeout(async () => {
      const el = $('sr');
      if (!el) return;
      if (q.length < 2) return (el.innerHTML = '');
      const r = await adm({ a: 'stud.find', q });
      if (!$('sr')) return;
      el.innerHTML =
        '<div class="lbl2">Barcha guruhlardan</div><div class="card" style="padding:6px 14px">' +
        (((r && r.list) || [])
          .slice(0, 12)
          .map(
            x =>
              '<div class="li">' +
              av(tc(x.name)) +
              '<div class="col"><div class="t1" style="font-size:14px">' +
              esc(tc(x.name)) +
              '</div><div class="t2" style="font-size:11.5px">' +
              esc(grN(x.gr)) +
              '</div></div><button class="ib pr" style="width:34px;height:34px;box-shadow:none" data-act="studMenu(' +
              RI({ gr: x.gr, name: x.name, pk: x.pk || '' }) +
              ')">⋯</button></div>',
          )
          .join('') || '<div class="empty">Topilmadi</div>') +
        '</div>';
    }, 400);
  }
}
function tqTog(tg, g, el) {
  const s = TQG[tg];
  s.has(g) ? s.delete(g) : s.add(g);
  el.classList.toggle('ac');
}
async function tqDo(tg, ok) {
  if (ok && !TQG[tg].size) return toast('Avval guruh(lar)ni belgilang');
  const r = await adm(ok ? { a: 'tch.approve', tg, groups: [...TQG[tg]] } : { a: 'tch.reject', tg }, true);
  toast(r && r.ok ? (ok ? 'Ustoz qo‘shildi — unga xabar bordi ✓' : 'Rad etildi') : 'Xato: ' + (r && r.err));
  go('odam');
}
async function tchAddSheet() {
  if (!TQ.link) {
    const q = await q0({ a: 'tch.reqs' });
    if (q && q.ok) TQ = q;
  }
  sheet(
    '<div class="t1">🧑‍🏫 Ustoz qo‘shish</div><div style="font-size:14px;line-height:1.6;font-weight:600;margin:8px 0">Kod ham, parol ham kerak emas:<br>1. Ustozga shu havolani yuboring.<br>2. U bosadi — sizga so‘rov keladi (botda va shu yerda).<br>3. Fan va guruhlarini belgilab «✓ Tasdiqlash» bosasiz.</div><div class="card" style="word-break:break-all;box-shadow:none;background:var(--card2)"><b>' +
      esc(TQ.link || '—') +
      '</b></div><button class="btn w" data-act="copyR(' +
      RI(TQ.link || '') +
      ')">📋 Havolani nusxalash</button><button class="btn gh w mt" data-act="closeSh()">Yopish</button>',
  );
}
let TE = null;
function tchEdit(i) {
  TE = { ...TCH[i], g: new Set(TCH[i].groups || []) };
  sheet(
    '<div class="row" style="margin-bottom:8px">' +
      av(tc(TE.name), 'violet') +
      '<div class="col"><div class="t1">' +
      esc(TE.name) +
      '</div><div class="t2">Ustoz' +
      (TE.on === 0 ? ' · o‘chirilgan' : '') +
      '</div></div></div><div class="lbl2">Fan va guruhlari</div><div class="chips wrap">' +
      myGroups()
        .map(
          g =>
            '<span class="chip pr' +
            (TE.g.has(g) ? ' ac' : '') +
            '" data-act="teTog(\'' +
            g +
            '\',this)">' +
            FANS[fanOf(g)][0] +
            ' ' +
            esc(grL(g)) +
            '</span>',
        )
        .join('') +
      '</div>' +
      '<button class="btn w" style="margin-top:14px" data-act="tchSave()">Saqlash</button><button class="sa ' +
      (TE.on === 0 ? '' : 'red') +
      '" style="margin-top:8px" data-act="tchSave(' +
      (TE.on === 0 ? 1 : 0) +
      ')">' +
      tile(TE.on === 0 ? '✅' : '⛔', TE.on === 0 ? 'green' : 'pink', 'sm') +
      (TE.on === 0 ? 'Huquqni qaytarish' : 'Huquqni olish (o‘chirib qo‘yish)') +
      '</button><button class="btn gh w mt" data-act="closeSh()">Yopish</button>',
  );
}
async function tchSave(on) {
  if (!TE.g.size) return toast('Kamida bitta guruh');
  if (on === 0 && !(await xConfirm(TE.name + ' ning ustozlik huquqi olinsinmi?', { danger: 1, ok: 'Olish' }))) return;
  const r = await adm(
    { a: 'tch.set', id: TE.id, name: TE.name, groups: [...TE.g], on: on != null ? on : TE.on === 0 ? 0 : 1 },
    true,
  );
  closeSh();
  toast(r && r.ok ? 'Saqlandi ✓' : 'Xato: ' + (r && r.err));
  go('odam');
}
function grpMenu(g) {
  sheet(
    '<div class="row" style="margin-bottom:8px">' +
      tile('👥', 'teal') +
      '<div class="col"><div class="t1">' +
      FANS[fanOf(g)][0] +
      ' ' +
      esc(grN(g)) +
      '</div><div class="t2">Guruh</div></div></div>' +
      '<button class="sa" data-act="grTGo(\'' +
      g +
      '\')">' +
      tile('📋', 'blue', 'sm') +
      'Ro‘yxat, jamoalar va so‘rovlar</button><button class="sa" data-act="grpSheet(0,\'' +
      g +
      '\')">' +
      tile('🔗', 'teal', 'sm') +
      'Taklif havolasi · QR</button><button class="sa" data-act="odsGo()">' +
      tile('🎓', 'violet', 'sm') +
      'Ustozni almashtirish</button><button class="btn gh w mt" data-act="closeSh()">Bekor qilish</button>',
  );
}

/* ---------- 📚 Kontent: fanlar, o'yinlar, savollar, yangiliklar ---------- */
let KNT = { f: [], g: [], d: [], n: [] };
async function aKont(g) {
  const [f, gm, nd, nl] = await Promise.all([
    q0({ a: 'fan.st' }),
    q0({ a: 'g31.adm' }),
    q0({ a: 'news.drafts' }),
    q0({ a: 'news.get' }),
  ]);
  if (g !== GEN) return;
  KNT = { f: (f && f.list) || [], g: (gm && gm.games) || [], d: (nd && nd.list) || [], n: (nl && nl.list) || [] };
  const fx = x => x.id === 'jh' || x.id === 'dhn',
    FC = ['teal', 'blue', 'slate', 'green', 'gold', 'pink', 'violet', 'coral'];
  let h =
    '<div class="h2 dsp">Kontent</div><div class="h2 dsp" style="font-size:15px;margin-top:0">Fanlar</div><div class="card" style="padding:6px 14px">' +
    (KNT.f
      .map((x, i) => {
        const st = fx(x) ? 'open' : x.st;
        return (
          '<div class="li">' +
          tile(x.ic || '📘', st === 'open' ? FC[i % 8] : 'slate', 'sm') +
          '<div class="col' +
          (fx(x) ? '' : ' pr" data-act="fanMenu(' + i + ')') +
          '"><div class="t1" style="font-size:14px">' +
          esc(x.n) +
          '</div><div class="t2" style="font-size:11.5px">' +
          (x.q ? sum(x.q) + ' savol' : 'savol yo‘q') +
          (x.k ? ' · ' + x.k + ' karta' : '') +
          (st === 'test' ? ' · 🧪 faqat sizga' : st === 'open' ? '' : ' · Tez orada') +
          '</div></div><button class="tg' +
          (st === 'open' ? ' on' : '') +
          (fx(x) ? '" disabled style="opacity:.6"' : '"') +
          ' aria-label="Ochiq" data-act="fanTog(\'' +
          x.id +
          "','" +
          (st === 'open' ? 'soon' : 'open') +
          "'," +
          i +
          ')"></button></div>'
        );
      })
      .join('') || '<div class="empty">Fanlar ro‘yxatini olib bo‘lmadi</div>') +
    '</div>';
  h +=
    '<div class="h2 dsp" style="font-size:15px">O‘yinlar · ⭐ Premium</div><div class="card" style="padding:6px 14px">' +
    (KNT.g
      .map(
        (x, i) =>
          '<div class="li pr" data-act="gmMenu(' +
          i +
          ')">' +
          tile(x.ic || '🎮', x.st === 'open' ? AVC[i % 8] : 'slate', 'sm') +
          '<div class="col"><div class="t1" style="font-size:14px">' +
          esc(x.n) +
          '</div><div class="t2" style="font-size:11.5px">' +
          (x.st === 'open'
            ? 'Ochiq · 7 kunda ' + sum(x.plays7 || 0) + ' o‘yin'
            : 'Ochilish: ' +
              (x.at
                ? esc(
                    /^\d{4}-\d\d-\d\d$/.test(x.at)
                      ? Number(x.at.slice(8)) + '-' + MO[Number(x.at.slice(5, 7)) - 1]
                      : x.at,
                  )
                : 'tez kunda')) +
          '</div></div>' +
          (x.st === 'open' ? '<span class="chip ok">Ochiq</span>' : '<span class="chip">Tez kunda</span>') +
          '</div>',
      )
      .join('') || '<div class="empty">O‘yinlar ro‘yxati hali yo‘q</div>') +
    '</div>';
  const qs = KNT.f.filter(x => x.q).slice(0, 4);
  if (qs.length)
    h +=
      '<div class="h2 dsp" style="font-size:15px">Savollar</div><div class="g2">' +
      qs
        .map(
          (x, i) =>
            '<div class="card pr" data-act="wide(\'learn\')">' +
            tile(x.ic || '📘', FC[i % 8], 'sm') +
            '<div class="dsp" style="font-size:22px;font-weight:800;margin-top:8px">' +
            cnt(x.q) +
            '</div><div class="t2">' +
            esc(x.id === 'jh' ? 'JH' : x.id === 'dhn' ? 'DHN' : x.n) +
            ' savollari</div>' +
            (x.k ? '<div style="margin-top:6px"><span class="chip gold">' + x.k + ' karta</span></div>' : '') +
            '</div>',
        )
        .join('') +
      '</div>';
  h +=
    '<div class="h2 dsp" style="font-size:15px">Yangilik qoralamalari <span class="chip ac" style="margin-left:auto">' +
    KNT.d.length +
    '</span></div>' +
    (KNT.d
      .map(
        (x, i) =>
          '<div class="card"><div class="row">' +
          tile(x.ic || '📰', AVC[i % 8], 'sm') +
          '<div class="col"><div class="t1" style="font-size:14px">' +
          esc(x.t) +
          '</div><div class="t2" style="font-size:11.5px">Avtomatik qoralama' +
          (x.tag || x.kind ? ' · ' + esc(x.tag || x.kind) : '') +
          '</div></div></div>' +
          (x.d
            ? '<div class="t2" style="margin-top:8px;line-height:1.45">' + esc(String(x.d).slice(0, 160)) + '</div>'
            : '') +
          '<div class="row" style="gap:8px;margin-top:10px"><button class="btn s okb" style="flex:1" data-act="nwPub(\'' +
          esc(x.id) +
          '\',this)">E’lon qilish</button><button class="btn s gh" data-act="nwDrop(\'' +
          esc(x.id) +
          '\',this)">O‘chirish</button></div></div>',
      )
      .join('') || '<div class="card t2" style="text-align:center">Qoralama yo‘q ✓</div>');
  h +=
    '<div class="h2 dsp" style="font-size:15px">E’lon qilingan <small data-act="nwForm()">＋ Yangilik</small></div><div class="card" style="padding:6px 14px">' +
    (KNT.n
      .slice(0, 12)
      .map((x, i) =>
        li(esc(x.ic || '📰'), 'slate', esc(x.t), (x.tag ? esc(x.tag) + ' · ' : '') + dd(x.ts), 'nwMenu(' + i + ')'),
      )
      .join('') || '<div class="empty">Hali yo‘q</div>') +
    '</div>';
  put(h, g);
}
function fanMenu(i) {
  const f = KNT.f[i],
    st = f.st,
    b = (m, l, c) =>
      '<button class="btn ' + c + ' w mt" data-act="fanTog(\'' + f.id + "','" + m + '\')">' + l + '</button>';
  sheet(
    '<div class="row">' +
      tile(f.ic || '📘', 'teal') +
      '<div class="col"><div class="t1">' +
      esc(f.n) +
      '</div><div class="t2">' +
      (f.q || 0) +
      ' savol' +
      (f.k ? ' · ' + f.k + ' karta' : '') +
      ' · hozir: ' +
      (st === 'open' ? 'ochiq' : st === 'test' ? 'faqat sizga' : 'Tez orada') +
      '</div></div></div>' +
      (f.q
        ? (st !== 'open' ? b('open', '✅ Hammaga ochish', 'okb') : '') +
          (st !== 'test' ? b('test', '🧪 Faqat menga (sinov)', 'gh') : '') +
          (st !== 'soon' ? b('soon', '🔒 Yopish («Tez orada»)', 'no') : '')
        : '<div class="empty">Savollar hali yo‘q — ochib bo‘lmaydi</div>') +
      '<div class="t2" style="margin-top:10px;line-height:1.5"><b>Faqat menga</b> — siz Seminar va «Talaba» roli orqali sinab ko‘rasiz; talabalar ko‘rmaydi.</div><button class="btn gh w mt" data-act="closeSh()">Yopish</button>',
  );
}
async function fanTog(f, m, i) {
  if (i != null) {
    const x = KNT.f[i];
    if (!x.q) return toast('Savollar hali yo‘q — ochib bo‘lmaydi');
  }
  if (m === 'open' && !(await xConfirm('Fan barcha talabalarga ochilsinmi?'))) return go(TAB);
  const r = await adm({ a: 'fan.open', fan: f, on: m === 'open' ? 1 : 0, test: m === 'test' ? 1 : 0 }, true);
  toast(
    r && r.ok
      ? { open: 'Hammaga ochildi ✓', test: '🧪 Faqat sizga ochildi', soon: 'Yopildi' }[m]
      : 'Xato: ' + (r && r.err),
  );
  if (r && r.ok && r.groups) GROUPS.splice(0, GROUPS.length, ...r.groups);
  closeSh();
  go(TAB);
}
function gmMenu(i) {
  const x = KNT.g[i];
  sheet(
    '<div class="row">' +
      tile(x.ic || '🎮', 'coral') +
      '<div class="col"><div class="t1">' +
      esc(x.n) +
      '</div><div class="t2">' +
      (x.st === 'open' ? 'ochiq' : 'yopiq' + (x.at ? ' · ochilish ' + esc(x.at) : '')) +
      ' · 7 kunda ' +
      (x.plays7 || 0) +
      ' o‘yin</div></div></div>' +
      (x.st === 'open'
        ? '<button class="btn no w mt" data-act="gmSet(' + i + ",'soon')\">🔒 Yopish («Tez kunda»)</button>"
        : '<button class="btn okb w mt" data-act="gmSet(' +
          i +
          ",'open')\">✅ Ochish (yangilik qoralamasi tayyorlanadi)</button>") +
      '<button class="btn gh w mt" data-act="gmAt(' +
      i +
      ')">📅 Ochilish sanasi</button><button class="btn gh w mt" data-act="closeSh()">Yopish</button>',
  );
}
async function gmSet(i, st, at) {
  const x = KNT.g[i];
  if (st === 'open' && !(await xConfirm(x.n + ' Premium talabalarga ochilsinmi?'))) return;
  const r = await adm({ a: 'g31.set', id: x.id, st, ...(at != null ? { at } : {}) }, true);
  toast(r && r.ok ? 'Saqlandi ✓' : 'Xato: ' + (r && r.err));
  closeSh();
  go(TAB);
}
async function gmAt(i) {
  const x = KNT.g[i],
    at = await xPrompt('Ochilish sanasi (YYYY-MM-DD):', x.at || '');
  if (at == null) return;
  if (at && !/^\d{4}-\d\d-\d\d$/.test(at)) return toast('Sana: 2026-10-18 ko‘rinishida');
  gmSet(i, x.st, at);
}
function nwMenu(i) {
  const x = KNT.n[i];
  sheet(
    '<div class="t1">' +
      esc(x.ic || '') +
      ' ' +
      esc(x.t) +
      '</div><div class="t2" style="margin:4px 0 10px">' +
      (x.tag ? esc(x.tag) + ' · ' : '') +
      dd(x.ts) +
      '</div><div style="font-size:14px;line-height:1.5;font-weight:600">' +
      esc(x.d || '') +
      '</div><button class="btn no w" style="margin-top:14px" data-act="nwDel(\'' +
      esc(x.id) +
      '\')">🗑 Talabalardan olib tashlash</button><button class="btn gh w mt" data-act="closeSh()">Yopish</button>',
  );
}
const cardOut = (b, fn) => {
  const c = b && b.closest('.card');
  if (c) {
    c.classList.add('out');
    setTimeout(fn, lite() ? 0 : 250);
  } else fn();
};
async function nwPub(id, b) {
  const r = await adm({ a: 'news.pub', id }, true);
  toast(r && r.ok ? '📢 E’lon qilindi ✓' : 'Xato: ' + (r && r.err));
  closeSh();
  if (r && r.ok) cardOut(b, () => go(TAB));
}
async function nwDrop(id, b) {
  if (!(await xConfirm('Qoralama o‘chirilsinmi?', { danger: 1, ok: 'O‘chirish' }))) return;
  const r = await adm({ a: 'news.drop', id }, true);
  toast(r && r.ok ? 'Qoralama o‘chirildi' : 'Xato: ' + (r && r.err));
  if (r && r.ok) cardOut(b, () => go(TAB));
}
async function nwDel(id) {
  if (!(await xConfirm('Yangilik talabalardan olib tashlansinmi?', { danger: 1, ok: 'O‘chirish' }))) return;
  const r = await adm({ a: 'news.del', id }, true);
  toast(r && r.ok ? 'O‘chirildi' : 'Xato: ' + (r && r.err));
  go(TAB);
}
function nwForm() {
  sheet(
    '<div class="t1" style="margin-bottom:10px">＋ Yangilik</div><input id="nwT" maxlength="90" placeholder="Sarlavha"><textarea id="nwD" rows="4" maxlength="220" placeholder="Qisqa matn (220 belgigacha)" style="margin-top:8px"></textarea><div class="row" style="margin-top:8px;gap:8px"><input id="nwTag" maxlength="20" placeholder="Teg: 🏆 Yutuqlar"><input id="nwIc" maxlength="8" placeholder="📰" style="width:80px"></div><button class="btn w" style="margin-top:12px" data-act="nwAdd()">📢 E’lon qilish</button><button class="btn gh w mt" data-act="closeSh()">Bekor qilish</button>',
  );
}
async function nwAdd() {
  const t = $('nwT').value.trim();
  if (!t) return toast('Sarlavha yozing');
  const r = await adm(
    {
      a: 'news.add',
      item: { t, d: $('nwD').value.trim(), tag: $('nwTag').value.trim(), ic: $('nwIc').value.trim() || '📰' },
    },
    true,
  );
  toast(r && r.ok ? '📢 E’lon qilindi ✓' : 'Xato: ' + (r && r.err));
  if (r && r.ok) {
    closeSh();
    go(TAB);
  }
}

/* ---------- ⋯ Yana: 5 ta asosiy + «Texnik» ---------- */
let TEX = 0;
async function aYana(g) {
  const t = TD || (await q0({ a: 'pn.today' }));
  if (g !== GEN) return;
  const qr = (t && t.qr) || 0;
  const L = [
    ['🎓', 'violet', 'Seminar va pult', 'Konstruktor, lobbi, jonli seminarni boshqarish', "go('sem')"],
    ['📣', 'coral', 'Ommaviy xabar', 'Bot orqali hammaga yoki segmentga · avval o‘zingizga sinov', "subOpen('xab')"],
    ['🚩', 'gold', 'Shikoyatlar', qr ? qr + ' ta yangi' : 'Savollar bo‘yicha', "subOpen('shk')", qr],
    ['📺', 'teal', 'Doska', 'doyse.uz/doska · QR bilan ulash', "subOpen('dk')"],
    ['⚙️', 'slate', 'Sozlama', 'Oddiy rejim, tariflar, yo‘riqnoma, chiqish', "subOpen('soz')"],
  ];
  const X = [
    ['🎯', 'Lidlar', 'Botdagi ro‘yxat voronkasi', "wide('lead')"],
    ['📜', 'Amallar jurnali', 'Kim, qachon, nima qildi', "subOpen('amal')"],
    ['🖥️', 'Server', 'D1 · Worker · xatolar · zaxira', "subOpen('srv')"],
    ['📚', 'O‘quv', 'Uyga vazifa, nazorat sanalari, savol muharriri', "wide('learn')"],
    ['🗄', 'Arxiv va liga', 'Barcha seminarlar, CSV, jamoalar reytingi', "wide('arch')"],
  ];
  put(
    '<div class="h2 dsp">Yana</div><div class="card" style="padding:6px 14px">' +
      L.map(([e, c, n, d, on, b]) =>
        li(e, c, n, d, on, (b ? '<span class="chip bad">' + b + '</span>' : '') + chev),
      ).join('') +
      '</div>' +
      '<div class="card" style="padding:6px 14px"><div class="li pr" data-act="texTog(this)">' +
      tile('🛠️', 'slate', 'sm') +
      '<div class="col"><div class="t1" style="font-size:14.5px">Texnik</div><div class="t2" style="font-size:11.5px">Lidlar, amallar jurnali, server</div></div>' +
      chev.replace('class="chev"', 'class="chev" style="' + (TEX ? 'transform:rotate(90deg)' : '') + '"') +
      '</div>' +
      '<div class="collapse' +
      (TEX ? ' open' : '') +
      '"><div>' +
      X.map(
        ([e, n, d, on]) =>
          '<div class="li pr" style="padding-left:12px" data-act="' +
          on +
          '"><span style="font-size:18px;width:24px;text-align:center">' +
          e +
          '</span><div class="col"><div class="t1" style="font-size:14px">' +
          n +
          '</div><div class="t2" style="font-size:11.5px">' +
          d +
          '</div></div>' +
          chev +
          '</div>',
      ).join('') +
      '</div></div></div>' +
      '<div class="t2" style="text-align:center;margin-top:6px;font-size:11.5px">DOYSE v33</div>',
    g,
  );
}
// ichki sahifalar (Yana va profil varag'idan): xabar, shikoyatlar, amallar, doskalar, sozlama, server
async function subOpen(k) {
  pultStop();
  const g = ++GEN;
  ROWS = [];
  const back = '<button class="btn s gh" style="margin-bottom:12px" data-act="goTab()">‹ Orqaga</button>';
  if (k === 'dk') {
    put(back + '<div class="h2 dsp">Doskalar</div><div id="dkL">' + SKEL + '</div>', g);
    return dkLoad();
  }
  if (k === 'soz') {
    const on = document.documentElement.classList.contains('lite');
    return put(
      back +
        '<div class="h2 dsp">Sozlama</div><div class="card" style="padding:6px 14px"><div class="li">' +
        tile('⚡', 'gold', 'sm') +
        '<div class="col"><div class="t1" style="font-size:14px">Oddiy rejim</div><div class="t2" style="font-size:11.5px">Animatsiya, soya va blur o‘chadi (kuchsiz telefonda o‘zi yoqiladi)</div></div><button class="tg' +
        (on ? ' on' : '') +
        '" data-act="liteTog(this)"></button></div>' +
        li('💳', 'gold', 'Tariflar va narxlar', 'Premium, yillik, sinov — keng ekranda', "wide('srv')") +
        li('🔐', 'violet', 'Parollar va rollar', 'Keng ekranda (shtab)', "wide('srv')") +
        li('❓', 'slate', 'Yo‘riqnoma', 'Panel va doska qanday ishlaydi', 'helpSheet()') +
        li('⎋', 'pink', 'Chiqish', 'Bu qurilmadan', 'logout()') +
        '</div>',
      g,
    );
  }
  if (k === 'srv') {
    put(back + '<div class="h2 dsp">Server</div>' + SKEL, g);
    const r = await q0({ a: 'srv.stat' });
    if (g !== GEN) return;
    const d = (r && r.today) || {},
      E = (r && r.errs) || [];
    return put(
      back +
        '<div class="h2 dsp">Server</div>' +
        (r && r.ok
          ? '<div class="g2">' +
            [
              ['📶', 'So‘rovlar', d.req || 0, 'blue'],
              ['❗', 'Xatolar', d.err || 0, d.err ? 'coral' : 'green'],
              ['📖', 'D1 o‘qish', d.rr || 0, 'violet'],
              ['⚡', 'D1 javob, ms', r.d1ms, 'teal'],
            ]
              .map(
                ([e, l, n, c]) =>
                  '<div class="card">' +
                  tile(e, c, 'sm') +
                  '<div class="dsp" style="font-size:22px;font-weight:800;margin-top:8px">' +
                  cnt(n) +
                  '</div><span class="t2">' +
                  l +
                  '</span></div>',
              )
              .join('') +
            '</div>' +
            '<div class="card"><div class="lbl2">Jonli xonalar · ' +
            (r.rooms || []).length +
            '</div>' +
            ((r.rooms || [])
              .map(
                x =>
                  '<div class="t2" style="padding:4px 0">' +
                  esc(grN(x.gr)) +
                  ' · ' +
                  esc(x.room) +
                  ' · ' +
                  esc(x.ph) +
                  ' · ' +
                  x.joined +
                  ' kishi</div>',
              )
              .join('') || '<div class="t2">yo‘q</div>') +
            '</div>' +
            '<div class="card"><div class="lbl2">Oxirgi xatolar · ' +
            E.length +
            '</div>' +
            (E.slice(-8)
              .reverse()
              .map(
                x =>
                  '<div class="t2" style="padding:4px 0;word-break:break-word">' +
                  esc(
                    typeof x === 'string'
                      ? x
                      : (x.k || x.w || '') + ' ' + (x.m || x.e || JSON.stringify(x)).slice(0, 140),
                  ) +
                  '</div>',
              )
              .join('') || '<div class="t2">yo‘q ✓</div>') +
            '</div>'
          : '<div class="card empty">Holatni olib bo‘lmadi</div>') +
        '<button class="btn gh w" data-act="wide(\'srv\')">Zaxira va batafsil — keng ekranda</button>',
      g,
    );
  }
  put(back + '<div id="' + k + '"></div>', g);
  const el = $(k);
  if (k === 'xab') {
    renderXab(el);
    if (VIEW === 't') {
      el.querySelector('h2').textContent = '📣 ' + grN(GR) + 'ga xabar';
      $('bcAud').innerHTML = '<option value="gr">gr</option>';
      $('bcAud').style.display = 'none';
      $('bcGr').innerHTML = '<option>' + esc(GR) + '</option>';
      const hs = $('bcHist');
      if (hs) hs.remove();
      bcCount();
    }
    return;
  } // ustoz: faqat o'z guruhi (server ham tekshiradi)
  if (k === 'shk') return renderShk(el);
  if (k === 'amal') return renderAmal(el);
}

/* ---------- 📺 doska: QR bilan ulash (Telegram skaneri), eslab qolingan doskalar ---------- */
async function dkLoad() {
  const r = await q0({ a: 'dk.list' });
  const el = $('dkL');
  if (!el) return;
  const L = (r && r.list) || [];
  el.innerHTML =
    '<div class="card"><div class="row">' +
    tile('📺', 'teal', 'sm') +
    '<div class="col"><div class="t1" style="font-size:14px">Doskani ulash</div><div class="t2" style="font-size:11.5px">Sinf kompyuterida doyse.uz/doska → ekrandagi QR</div></div><button class="btn s" data-act="dkScan()">Skanerlash</button></div></div>' +
    '<div class="card" style="padding:6px 14px">' +
    (L.map(x => {
      const i = RI(x);
      return (
        '<div class="li">' +
        tile('🖥️', x.v ? 'teal' : 'slate', 'sm') +
        '<div class="col"><div class="t1" style="font-size:14px">' +
        esc(x.nm) +
        '</div><div class="t2" style="font-size:11.5px">' +
        (x.v ? 'faqat ko‘rsatadi · ' : '') +
        'ulangan ' +
        dd(x.ts) +
        ' · ' +
        dd(x.exp) +
        ' gacha</div></div><button class="ib pr" style="width:34px;height:34px;box-shadow:none" aria-label="Nomini o‘zgartirish" data-act="dkRen(' +
        i +
        ')">✎</button><button class="btn s no" data-act="dkDel(' +
        i +
        ')">Uzish</button></div>'
      );
    }).join('') || '<div class="empty">Hali doska ulanmagan</div>') +
    '</div>' +
    '<div class="t2" style="line-height:1.5;padding:0 4px">🔒 Doska faqat ko‘rsatadi — hech narsani boshqarmaydi. Pul, talabalar ro‘yxati va sozlamalar unga yopiq. «Uzish» bilan darhol o‘chadi.</div>';
}
function dkScan() {
  const W = TGW();
  if (W && W.showScanQrPopup && (!W.isVersionAtLeast || W.isVersionAtLeast('6.4'))) {
    try {
      W.showScanQrPopup(
        {
          text:
            typeof window.T === 'function'
              ? window.T('Doskadagi QR kodni ramkaga to‘g‘rilang')
              : 'Doskadagi QR kodni ramkaga to‘g‘rilang',
        },
        t => {
          if (/dk_[A-Za-z0-9]{8,}/.test(t || '')) {
            setTimeout(() => dkScanText(t), 50);
            return true;
          }
          toast('Bu DOYSE doska QR kodi emas');
          return false;
        },
      );
      return;
    } catch (e) {}
  }
  // Telegram'siz (kompyuter brauzeri): QR havolasini yoki eski 4 raqamli kodni kiritish
  sheet(
    '<div class="t1" style="text-align:center">Doskani ulash</div><div class="t2" style="text-align:center;margin-top:4px">Telefonda DOYSE (Telegram) ichida «Doskani ulash» QR ni o‘zi skanerlaydi. Bu yerda — doskadagi havola yoki 4 raqamli kod:</div><div class="scan" id="scan"><b></b><b></b><b></b><b></b><div class="ln"></div></div>' +
      '<input id="dkC" placeholder="t.me/…?startapp=dk_… yoki 1234" autocomplete="off" data-act-enter="dkScanText(this.value)"><div class="row" style="gap:8px;margin-top:10px"><button class="btn gh" data-act="closeSh()">Bekor</button><button class="btn" style="flex:1" data-act="dkScanC()">Ulash</button></div>',
  );
}
async function dkScanText(t) {
  t = String(t || '').trim();
  if (!t) return;
  const old = /^\d{4}$/.test(t);
  const r = await adm(old ? { a: 'dk.pair', code: t } : { a: 'dk.pair', scan: t }, true).catch(() => null);
  if (r && r.ok) {
    vib('success');
    const s = $('scan');
    if (s) s.classList.add('ok');
    const i = RI({ id: r.id, nm: r.name });
    sheet(
      '<div class="scan ok"></div><div class="t1" style="text-align:center">📺 ' +
        esc(r.name) +
        ' ulandi ✓</div><div class="t2" style="text-align:center;margin:4px 0 12px">Eslab qolindi — seminar ochilsa o‘zi chiqadi. Doska faqat ko‘rsatadi.</div><div class="lbl2">Doska nomi</div><input id="dkN" maxlength="40" value="' +
        esc(r.name) +
        '"><div class="row" style="gap:8px;margin-top:10px"><button class="btn gh" data-act="closeSh()">Tayyor</button><button class="btn" style="flex:1" data-act="dkNameSave(' +
        i +
        ')">Nomni saqlash</button></div>',
    );
    if ($('dkL')) dkLoad();
    return;
  }
  toast(
    r && r.err === 'code'
      ? 'QR eskirgan yoki noto‘g‘ri — doskadagi yangi QR ni skanerlang'
      : 'Ulab bo‘lmadi: ' + ((r && r.err) || 'aloqa'),
  );
  vib('error');
}
async function dkNameSave(i) {
  const x = ROWS[i],
    name = ($('dkN').value || '').trim();
  if (!name) return;
  if (name === x.nm) return closeSh();
  const r = await adm({ a: 'dk.name', id: x.id, name }, true);
  closeSh();
  toast(r && r.ok ? 'Saqlandi: ' + name + ' ✓' : 'Xato: ' + (r && r.err));
  if ($('dkL')) dkLoad();
  if (TAB === 'sem' && !PULT.room) go('sem');
}
async function dkRen(i) {
  const x = ROWS[i],
    name = await xPrompt('Doska nomi:', x.nm);
  if (!name || name === x.nm) return;
  const r = await adm({ a: 'dk.name', id: x.id, name: name.slice(0, 40) }, true);
  toast(r && r.ok ? 'Saqlandi ✓' : 'Xato: ' + (r && r.err));
  dkLoad();
}
async function dkDel(i) {
  const x = ROWS[i];
  if (!(await xConfirm(x.nm + ' uzilsinmi? U darhol ishlamay qoladi.', { danger: 1, ok: 'Uzish' }))) return;
  const r = await adm({ a: 'dk.del', id: x.id }, true);
  toast(r && r.ok ? 'Uzildi' : 'Xato: ' + (r && r.err));
  dkLoad();
}

boot();

/* ---------- 13.10 Quiz vazifasi (docs/QARORLAR-QUIZ-NURPAY.md 33, 35–37): mavzular + har mavzudan son + muddat ---------- */
const QVF = { ts: [], n: 15, d: 0 },
  QVD = [
    ['Bugun 23:59', 0],
    ['Ertaga 23:59', 1],
    ['3 kun', 3],
    ['1 hafta', 7],
  ];
const qvzUntil = d => {
  const t = new Date();
  t.setDate(t.getDate() + d);
  t.setHours(23, 59, 0, 0);
  return t.getTime();
};
function qvzForm() {
  const M = MISSIONS.filter(m => /^m(0[1-9]|10)$/.test(m.id));
  return (
    '<div class="card"><div class="t1" style="margin-bottom:8px">🎯 Quiz vazifasi berish</div><div class="t2" style="margin-bottom:6px">Mavzular · bir nechtasi mumkin (darslik banki)</div>' +
    '<div class="chips wrap">' +
    M.map(
      m =>
        '<span class="chip pr' +
        (QVF.ts.includes(m.id) ? ' ac' : '') +
        '" data-act="qvT(\'' +
        m.id +
        '\')">' +
        Number(m.n) +
        '. ' +
        esc(m.nom).slice(0, 30) +
        '</span>',
    ).join('') +
    '</div>' +
    '<div class="row" style="margin-top:10px;gap:10px;align-items:center"><span class="t2">Har mavzudan</span><div class="stp"><button data-act="qvfN(-1)">−</button><b class="pr" data-act="qvN()">' +
    QVF.n +
    '</b><button data-act="qvfN(1)">+</button></div><span class="t2">savol</span></div>' +
    '<div class="t2" style="margin:10px 0 6px">Muddat</div><div class="chips wrap">' +
    QVD.map(
      ([l, d]) => '<span class="chip pr' + (QVF.d === d ? ' ac' : '') + '" data-act="qvfD(' + d + ')">' + l + '</span>',
    ).join('') +
    '</div>' +
    '<div class="t2" style="font-size:11.5px;margin:10px 0;line-height:1.45">Talaba muddatgacha istalgancha yechadi, jurnalga eng yaxshi natija tushadi. Har savolga vaqt — uzunligiga qarab.</div>' +
    '<button class="btn pr" data-act="qvGo()">Vazifani berish' +
    (QVF.ts.length ? ' · ' + QVF.ts.length * QVF.n + ' savol' : '') +
    '</button></div>'
  );
}
function qvT(m) {
  const i = QVF.ts.indexOf(m);
  i < 0 ? QVF.ts.push(m) : QVF.ts.splice(i, 1);
  go('vaz');
}
async function qvN() {
  const v = await xPrompt('Har mavzudan savollar soni (10–60):', String(QVF.n));
  const n = parseInt(v, 10);
  if (n) {
    QVF.n = Math.max(10, Math.min(60, n));
    go('vaz');
  }
}
async function qvGo() {
  if (!QVF.ts.length) return toast('Mavzuni tanlang');
  const r = await adm({ a: 'qvz.new', gr: GR, ts: QVF.ts, n: QVF.n, until: qvzUntil(QVF.d) }, true);
  if (r && r.ok) {
    toast('✅ Quiz vazifasi berildi');
    QVF.ts = [];
    go('vaz');
  } else toast('Xato: ' + (r && r.err));
}
function qvzList(qv) {
  const L = qv && qv.ok ? qv.list : [];
  if (!L.length) return '';
  return (
    '<div class="h2 dsp" style="font-size:15px">Quiz vazifalari</div>' +
    L.map(v => {
      const tot = v.n * v.ts.length,
        open = v.until > Date.now();
      return (
        '<div class="card"><div class="row"><div class="col"><div class="t1" style="font-size:14px">🎯 ' +
        v.ts.map(t => Number(t.slice(1))).join(', ') +
        '-mavzu · ' +
        tot +
        ' savol</div><div class="t2" style="font-size:11.5px">' +
        (open ? 'Muddat: ' + dd(v.until) + ' ' + tm(v.until) : 'Yakunlangan') +
        ' · ' +
        v.rows.length +
        ' kishi yechdi</div></div></div>' +
        (v.rows.length
          ? '<div style="margin-top:8px">' +
            v.rows
              .map(
                x =>
                  '<div class="row" style="padding:4px 0;font-size:13px"><span class="col">' +
                  esc(x.name) +
                  '</span><b>' +
                  x.best +
                  '/' +
                  tot +
                  '</b><span class="t2" style="width:70px;text-align:right">' +
                  x.tries +
                  ' urinish</span></div>',
              )
              .join('') +
            '</div>'
          : '') +
        '</div>'
      );
    }).join('')
  );
}
/* 17.11 xavfsizlik (CSP 'unsafe-inline'siz): data-act ichida faqat fn(literal) bo'ladi — murakkab ifodalar shu yerda (act.js) */
function goTab() {
  go(TAB);
}
function liteTog(el) {
  liteSet(!document.documentElement.classList.contains('lite'));
  el.classList.toggle('on');
}
function kTog(k) {
  K[k] = K[k] ? 0 : 1;
  vib('light');
  go('sem');
}
function odZ(z) {
  OD.z = z;
  pultDraw();
}
function hideP(el) {
  el.parentNode.style.display = 'none';
}
function semReset() {
  semSet({ room: '', mode: '' });
  go('sem');
}
function hmTog(el) {
  HMALL = !HMALL;
  el.closest('.card').outerHTML = hmHtml(HMR);
}
function grGo(g, t) {
  GR = g;
  sv('pnGr', GR);
  go(t);
}
function studFindD() {
  clearTimeout(studFind.t);
  studFind.t = setTimeout(studFind, 400);
}
function copyR(i) {
  copyT(ROWS[i]);
}
function mtPick(i, el) {
  MT = ROWS[i];
  document.querySelectorAll('#mtm .chip').forEach(e => {
    e.classList.toggle('ac', e === el);
  });
}
function gdSet(d) {
  $('gd').value = d;
}
function hwChip(el) {
  document.querySelectorAll('#hwS .chip').forEach(c => {
    c.classList.toggle('ac', c === el);
  });
}
function hwoTog(i) {
  HWO[i] = !HWO[i];
  go('vaz');
}
function odgGo(x) {
  ODG = x;
  go('odam');
}
function teTog(g, el) {
  TE.g.has(g) ? TE.g.delete(g) : TE.g.add(g);
  el.classList.toggle('ac');
}
function grTGo(g) {
  closeSh();
  GR = g;
  sv('pnGr', GR);
  VIEW = 't';
  sv('pnView', 't');
  go('guruh');
}
function odsGo() {
  closeSh();
  ODS = 1;
  go('odam');
}
function texTog(el) {
  TEX = !TEX;
  el.nextElementSibling.classList.toggle('open', !!TEX);
  el.querySelector('.chev').style.transform = TEX ? 'rotate(90deg)' : '';
}
function dkScanC() {
  dkScanText($('dkC').value);
}
function qvfN(d) {
  QVF.n = Math.min(60, Math.max(10, QVF.n + d));
  go('vaz');
}
function qvfD(d) {
  QVF.d = d;
  go('vaz');
}
