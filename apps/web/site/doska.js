/* DOYSE v33 — sinfxona doskasi (C3). Faqat ko'rsatadi: hech qanday seminar amali yo'q (kalit ham «faqat ko'rish»).
   Oqim: dk.qr (katta QR) → ustoz skanerlaydi (dk.pair {scan}) → dk.poll → kalit localStorage da (eslab qolinadi)
   → dk.live (cur) → WebSocket role=t + auth → {t:'bd'} holat / {t:'ba'} javoblar soni; uzilsa — oxirgi holat + dk.view so'rovi.
   Eski 4 raqamli kod (dk.new) — «Kod bilan ulash»; eski (seminar yurituvchi) kalit bilan — avvalgi iframe (shtab?dk=) yo'li.
   data.js dan: API, api, esc. lib/qrcode.min.js — QR modeli (SVG o'zimiz chizamiz). */

const $ = id => document.getElementById(id),
  LS = 'dyD_';
const sv = (k, v) => {
  try {
    localStorage.setItem(LS + k, JSON.stringify(v));
  } catch (e) {}
};
const ld = (k, d) => {
  try {
    const v = localStorage.getItem(LS + k);
    return v ? JSON.parse(v) : d;
  } catch (e) {
    return d;
  }
};
const TOK = () => {
  const t = ld('tok', null);
  return t && t.exp > Date.now() ? t.t : '';
};
let DEV = ld('dev', '');
if (!/^[a-z0-9]{32}$/.test(DEV)) {
  DEV = Array.from(
    crypto.getRandomValues(new Uint8Array(32)),
    b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36],
  ).join('');
  sv('dev', DEV);
}

const LOGO =
  '<svg viewBox="30 40 140 140" aria-hidden="true"><g transform="rotate(-34 100 156)"><rect x="80" y="54" width="40" height="100" rx="8" fill="#F5B83D" stroke="#0B2A26" stroke-width="7"/></g><rect x="80" y="54" width="40" height="100" rx="8" fill="#F28B9C" stroke="#0B2A26" stroke-width="7"/><g transform="rotate(34 100 156)"><rect x="80" y="54" width="40" height="100" rx="8" fill="#F97316" stroke="#0B2A26" stroke-width="7"/></g><path d="M40 104a8 8 0 0 1 8-8h104a8 8 0 0 1 8 8v58a12 12 0 0 1-12 12H52a12 12 0 0 1-12-12z" fill="#1A9E89" stroke="#0B2A26" stroke-width="8" stroke-linejoin="round"/><path d="M50 108h100" stroke="#fff" stroke-width="5" opacity=".4" stroke-linecap="round"/></svg>';
const BOC = [
  ['#E5533A', '▲'],
  ['#716C62', '◆'],
  ['#E3920F', '●'],
  ['#68635A', '■'],
  ['#12A27A', '★'],
  ['#D63A7C', '✚'],
];
const TC = [
  ['#4FE6CB', '#0E8F7A'],
  ['#6B6660', '#1D1C19'],
  ['#FFFFFF', '#BDB8AF'],
  ['#FFD978', '#E3920F'],
  ['#FFA48E', '#E5533A'],
  ['#7AF0B2', '#079669'],
  ['#FFA3C8', '#D63A7C'],
  ['#FF8A80', '#B3261E'],
];
const FAN = ['#F5B83D', '#12A27A', '#F5C451', '#F28B9C', '#D9D4CB', '#10B981', '#84CC16', '#F97316'];
const KN = {
  a: ['⚡', 'Blits'],
  b: ['🧩', 'Brifing'],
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
const SL = ['a', 'b', 'c', 'd', 'z'];
const kn = (d, k) => (k === 'b' && d && d.fan && d.fan !== 'jh' ? ['📂', 'Vaziyat'] : KN[k] || ['•', String(k || '')]);
const ini = n =>
  String(n || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0] || '')
    .join('')
    .toUpperCase();
const num = v => {
  v = Number(v) || 0;
  return Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',');
};
const grN = d =>
  d && d.gr
    ? /^\d+$/.test(d.gr)
      ? d.gr + '-guruh'
      : /^\d+(-\d+)+$/.test(d.gr)
        ? d.gr.split('-').join(' · ') + ' · ma’ruza'
        : d.gr
    : '';
const two = n => String(n).padStart(2, '0');

/* ---------- holat ---------- */
let MODE = '',
  ROOM = '',
  D = null,
  KEY = '',
  PREV = '',
  NM = ld('nm', ''),
  VIEW = (ld('tok', {}) || {}).v === 1,
  IGN = ld('ign', ''),
  TOP = [],
  T_TOP = 0;
let WS = null,
  WSN = 0,
  WSOK = 0,
  RETRY = 0,
  LASTM = 0,
  GONE = 0,
  NETF = 0,
  DL = 0,
  PZL = 0,
  ENDQ = '',
  SLIDE = 0;
let T_P = 0,
  T_L = 0,
  T_WS = 0,
  T_VP = 0,
  PR = null,
  RACE = [],
  GRP = [],
  DZI = 0;

/* ---------- sahna masshtabi (1920×1080 → istalgan ekran) ---------- */
function fit() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  $('bd').style.transform = 'translate(-50%,-50%) scale(' + s + ')';
}
addEventListener('resize', fit);
fit();

/* ---------- tarmoq ---------- */
async function call(o, ms) {
  try {
    const r = await api(o, ms || 9000, 0, true);
    NETF = 0;
    return r;
  } catch (e) {
    NETF++;
    return null;
  } finally {
    netChip();
  }
}
const offline = () => NETF >= 2 || (ROOM && !WSOK && D && !D.ended);
function netChip() {
  const c = $('nmc');
  if (!c) return;
  const off = offline();
  c.className = 'bchip lg-b ' + (off ? 'w' : 'g');
  c.textContent = off ? '⟳ Qayta ulanmoqda…' : '● ' + (NM || 'Doska');
}

/* ---------- QR (lib/qrcode.min.js modeli → SVG) ---------- */
function qrSvg(text) {
  try {
    const div = document.createElement('div'),
      q = new QRCode(div, { text, width: 64, height: 64, correctLevel: QRCode.CorrectLevel.M }),
      m = q._oQRCode,
      n = m.getModuleCount();
    let p = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m.isDark(r, c)) p += 'M' + c + ' ' + r + 'h1v1h-1z';
    return (
      '<svg viewBox="-1 -1 ' +
      (n + 2) +
      ' ' +
      (n + 2) +
      '" shape-rendering="crispEdges" role="img" aria-label="QR kod"><path d="' +
      p +
      '" fill="#04110E"/></svg>'
    );
  } catch (e) {
    return '<div style="color:#000;font-size:28px">QR chizilmadi</div>';
  }
}

/* ---------- ustki qator ---------- */
function topBar(mid) {
  const x = (D && D.x) || {},
    on = !!ROOM && !!D;
  return (
    '<div class="btop lg-s"><span class="lg">' +
    LOGO +
    '</span><span class="wmb">Doyse</span>' +
    (mid ? '<span style="margin-left:18px">' + mid + '</span>' : '') +
    '<span class="sp"></span>' +
    (on
      ? '<div class="bsnd"><span class="' +
        (x.snd && !MUTE ? '' : 'off') +
        '" title="Effektlar">🔊</span><span class="' +
        (x.mus && !MUTE ? '' : 'off') +
        '" title="Musiqa">🎵</span><small>Ovoz ustoz pultidan</small></div>'
      : '') +
    '<span class="bchip g lg-b" id="nmc">● ' +
    esc(NM || 'Doska') +
    '</span></div>'
  );
}
function frame(mid, body) {
  $('bd').innerHTML = topBar(mid) + '<div class="bbody">' + body + '</div>';
  netChip();
  window.LG && window.LG.scan($('bd'));
} // 16.11: glass.js skaneri yo'q — shisha klassi shablonda, linza shu chaqiruvda

/* ================= EKRANLAR ================= */
/* 1) Ulash — katta QR */
function renderPair(r) {
  const code = MODE === 'code';
  const right = code
    ? '<div style="text-align:center"><div class="code4">' +
      String((r && r.code) || '····')
        .split('')
        .map(c => '<b>' + esc(c) + '</b>')
        .join('') +
      '</div><div class="bchip" style="margin-top:34px;font-size:28px" id="pt"></div></div>'
    : '<div style="text-align:center"><div class="bqr">' +
      (r && r.q ? qrSvg(r.q) : '<div style="color:#04110E;font-size:30px;font-weight:800">⟳ QR tayyorlanmoqda…</div>') +
      '</div><div class="bchip" style="margin-top:30px;font-size:32px;padding:14px 30px">📺 ' +
      esc(NM || 'Sinfxona doskasi') +
      '</div><div style="margin-top:18px;font-size:22px;opacity:.6;font-weight:700" id="pt"></div></div>';
  const steps = code
    ? [
        'Ustoz telefonida DOYSE → Seminar → «Doskani ulash»',
        '«Kod bilan» → shu 4 raqamni kiriting',
        'Hammasi — savollar shu yerda ko‘rinadi',
      ]
    : [
        'Ustoz telefonida DOYSE → Seminar → «Doskani ulash»',
        'Shu QR kodni skanerlang',
        'Hammasi — savollar shu yerda ko‘rinadi',
      ];
  frame(
    '',
    '<div class="bin" style="display:flex;align-items:center;gap:80px;width:100%;justify-content:center">' +
      '<div style="max-width:820px"><span class="bchip g" id="wk">☀️ Ekran o‘chmaydi ✓</span>' +
      '<div class="dsp" style="font-size:96px;font-weight:800;line-height:1;margin:30px 0 14px">Doskani ulash</div>' +
      '<div style="font-size:30px;opacity:.75;margin-bottom:40px;font-weight:600">Bir marta ulanadi — keyingi seminarlarda o‘zi chiqadi</div>' +
      steps.map((s, i) => '<div class="bstep"><b>' + (i + 1) + '</b>' + s + '</div>').join('') +
      '<div class="bcard" style="margin-top:36px;font-size:24px;font-weight:600;display:flex;gap:18px;align-items:center"><span style="font-size:40px">🔒</span><span>Doska <b>faqat ko‘rsatadi</b>, hech narsani boshqarmaydi. Boshqaruv faqat ustoz telefonida.</span></div>' +
      '<div style="margin-top:26px"><a href="#" class="lnk" data-act="pairModeL(event,' +
      (code ? 0 : 1) +
      ')">' +
      (code ? 'QR kod bilan ulash' : 'Kod bilan ulash') +
      '</a></div>' +
      '</div>' +
      right +
      '</div>',
  );
  wkBadge();
  pairT();
}
function pairT() {
  const e = $('pt');
  if (e && PR)
    e.textContent =
      (MODE === 'code' ? 'Kod ' : 'QR ') +
      Math.max(1, Math.ceil((PR.exp - Date.now()) / 60000)) +
      ' daqiqa amal qiladi';
}

/* 2) Kutish — ekran saqlovchi: soat, haftalik TOP-10, yangiliklar (navbatma-navbat) */
const NEWS = [
  ['🏅', 'Unvonlar', 'Bronza → Kumush → Oltin → Olmos. Har to‘g‘ri javob XP beradi — unvoningizni profilda ko‘ring.'],
  [
    '📖',
    'Kunlik serial',
    'Har kuni bitta qism: «Jinoyat ishi» (JH) va «Davlat qurish» (DHN). Qismni o‘qing, 3 savolga javob bering.',
  ],
  ['📕', 'Xato kitobi', 'Xato qilingan savollar 1, 3 va 7 kundan keyin o‘zi qaytadi — bilim mustahkam bo‘ladi.'],
  ['⚖️', 'Sud zali', 'Har yakshanba 20:00 — haftalik jonli musobaqa. Eng yaxshilar reytingda.'],
];
function renderIdle() {
  const d = new Date();
  frame(
    '',
    '<div class="bin drift" style="display:flex;gap:60px;width:100%">' +
      '<div class="col" style="justify-content:center"><span class="bchip g" id="wk" style="align-self:flex-start">☀️ Ekran o‘chmaydi ✓</span>' +
      '<div class="clock" id="clk" style="margin-top:34px">' +
      two(d.getHours()) +
      ':' +
      two(d.getMinutes()) +
      '</div>' +
      '<div style="font-size:34px;font-weight:700;opacity:.6;margin-top:10px" id="dt"></div>' +
      '<div class="dsp" style="font-size:64px;font-weight:800;margin-top:60px"><span class="pulse"></span>Seminar kutilmoqda</div>' +
      '<div style="font-size:30px;opacity:.72;font-weight:600;margin-top:18px;max-width:900px;line-height:1.45">Ustoz telefonida seminarni boshlasa — lobbi va savollar shu ekranda o‘zi paydo bo‘ladi.</div></div>' +
      '<div class="bside" style="width:640px;justify-content:center"><div class="bcard" id="sl" style="min-height:700px"></div></div></div>',
  );
  tickClock();
  wkBadge();
  slidePaint();
}
function slidePaint() {
  const el = $('sl');
  if (!el) return;
  const t = TOP.length ? 1 : 0,
    n = t + NEWS.length,
    i = SLIDE % n;
  let h; // TOP-10 bo'sh bo'lsa — faqat yangiliklar
  if (t && i === 0)
    h =
      '<div class="blbl">🏆 Bu hafta · TOP-10</div><div class="top5 t10">' +
      (TOP.length
        ? TOP.slice(0, 10)
            .map(
              (x, k) =>
                '<div class="tr5"><span class="n"' +
                (k < 3 ? ' style="opacity:1;color:var(--gold)"' : '') +
                '>' +
                (k + 1) +
                '</span><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
                esc(x.name || x.n || '') +
                '</span><span class="t">' +
                esc(x.gr === 'DHN' ? 'DHN' : x.gr || '') +
                '</span><span class="p">' +
                num(x.p || x.s || 0) +
                '</span></div>',
            )
            .join('')
        : '<div style="font-size:26px;opacity:.6">Bu hafta hali natija yo‘q</div>') +
      '</div>';
  else {
    const N = NEWS[i - t];
    h =
      '<div class="blbl">📣 DOYSE yangiliklari</div><div style="font-size:120px;line-height:1;margin:40px 0 30px">' +
      N[0] +
      '</div><div class="dsp" style="font-size:56px;font-weight:800;margin-bottom:22px">' +
      N[1] +
      '</div><div style="font-size:30px;line-height:1.5;opacity:.8;font-weight:600">' +
      N[2] +
      '</div>';
  }
  el.innerHTML =
    '<div class="slide">' +
    h +
    '</div><div class="dots">' +
    Array.from({ length: n }, (_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('') +
    '</div>';
}
function tickClock() {
  const c = $('clk');
  if (!c) return;
  const d = new Date();
  c.textContent = two(d.getHours()) + ':' + two(d.getMinutes());
  const t = $('dt');
  if (t) t.textContent = WD[d.getDay()] + ', ' + d.getDate() + '-' + MN[d.getMonth()];
}
const WD = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'],
  MN = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

/* 3) Seminar ekranlari — {t:'bd'} holatidan */
function midChip(d) {
  return '<span class="bchip">' + esc([grN(d), d.ttl].filter(Boolean).join(' · ') || 'Seminar') + '</span>';
}
function raceCard() {
  const L = (RACE || []).slice().sort((a, b) => b.p - a.p),
    mx = Math.max(1, ...L.map(t => t.p || 0)),
    T = (D && D.teams) || [];
  if (!L.length) return grpCard();
  return (
    '<div class="bcard race" id="race"><div class="blbl">🏁 Jamoalar poygasi</div>' +
    L.slice(0, 6)
      .map(t => {
        const c = TC[Math.max(0, T.indexOf(t.n)) % TC.length];
        return (
          '<div class="rr"><span class="nm">' +
          esc(t.n) +
          '</span><div class="tr"><i data-n="' +
          esc(t.n) +
          '" style="width:' +
          Math.max(2, ((t.p || 0) / mx) * 100) +
          '%;background:linear-gradient(90deg,' +
          c[0] +
          ',' +
          c[1] +
          ')"></i></div><b>' +
          num(t.p) +
          '</b></div>'
        );
      })
      .join('') +
    '</div>'
  );
}
// 22.10 (QARORLAR-REJIM-DUEL 4): ma'ruza «Har kim o'zi» — guruhlar o'rtachasi
function grpCard() {
  if (!GRP.length) return '';
  const L = GRP.slice().sort((a, b) => b.p - a.p),
    mx = Math.max(1, ...L.map(g => g.p || 0));
  return (
    '<div class="bcard race"><div class="blbl">👥 Guruhlar o‘rtachasi</div>' +
    L.map(
      (g, i) =>
        '<div class="rr"><span class="nm">' +
        esc(g.g) +
        '</span><div class="tr"><i style="width:' +
        Math.max(2, ((g.p || 0) / mx) * 100) +
        '%;background:linear-gradient(90deg,' +
        TC[i % TC.length][0] +
        ',' +
        TC[i % TC.length][1] +
        ')"></i></div><b>' +
        num(g.p) +
        '</b></div>',
    ).join('') +
    '</div>'
  );
}
// 22.10 (QARORLAR-REJIM-DUEL 11): Swiss — barcha juftliklar (sahifalab, 8 s), javob ochilgach raund hisobi (x.dz)
const DZN = 8;
function dzRows(d) {
  const u = d.duel || {},
    z = (d.x || {}).dz,
    M = z && z.k === u.k ? z.m : (u.p || []).map(p => [p[0], p[1], null, null, '']);
  return M;
}
function dzPage(d) {
  const M = dzRows(d),
    np = Math.max(1, Math.ceil(M.length / DZN)),
    i = DZI % np,
    sh = t => {
      if (t === '~') return '👤 Soya';
      const a = String(t).split(' ');
      return esc(a.length > 1 && t.length > 13 ? a[0] + ' ' + a[1][0] + '.' : t);
    };
  return (
    M.slice(i * DZN, i * DZN + DZN)
      .map(
        m =>
          '<div class="dzr"><span class="' +
          (m[4] && m[4] === m[0] ? 'w' : m[4] ? 'l' : '') +
          '">' +
          sh(m[0]) +
          '</span><b>' +
          (m[2] == null ? '⚔' : num(m[2]) + ':' + num(m[3])) +
          '</b><span class="' +
          (m[4] && m[4] === m[1] ? 'w' : m[4] ? 'l' : '') +
          '">' +
          sh(m[1]) +
          '</span></div>',
      )
      .join('') +
    (np > 1
      ? '<div class="pg">' +
        Array.from({ length: np }, (_, j) => '<i class="' + (j === i ? 'on' : '') + '"></i>').join('') +
        '</div>'
      : '')
  );
}
function dzCard(d) {
  const u = d.duel;
  if (!u || !u.sw || u.ph !== 'sw') return '';
  const real = (u.p || []).filter(p => p[1] !== '~').length;
  return (
    '<div class="bcard dz"><div class="blbl">⚔️ Juftliklar · ' +
    real +
    (u.p.length > real ? ' + soya' : '') +
    '</div><div id="dzp">' +
    dzPage(d) +
    '</div></div>'
  );
}
setInterval(() => {
  const e = $('dzp');
  if (!e || !D) return;
  const n = Math.ceil(dzRows(D).length / DZN);
  if (n < 2) return;
  DZI++;
  e.innerHTML = dzPage(D);
}, 8000);
const RC = 2 * Math.PI * 100;
function ringHtml() {
  return (
    '<div class="bring" id="rg"><svg width="230" height="230"><circle cx="115" cy="115" r="100" stroke="rgba(255,255,255,.1)" stroke-width="18"/><circle id="rgc" cx="115" cy="115" r="100" stroke="#5FD6C1" stroke-width="18" stroke-dasharray="' +
    RC +
    '" stroke-dashoffset="0" style="transition:stroke-dashoffset .25s linear"/></svg><div class="v" id="rgv"></div></div>'
  );
}
const qSize = t => {
  const n = String(t || '').length;
  return n > 260 ? ' xs' : n > 160 ? ' s' : n > 90 ? ' m' : '';
};
function srcLine(s) {
  s = String(s || '').trim();
  return s ? '<div class="src">' + esc(/^📚|^manba/i.test(s) ? s : '📚 Manba: ' + s) + '</div>' : '';
}

function optRows(q) {
  if (q.typ === 'ev')
    return (q.o || []).map((id, i) => {
      const e = (q.evo || []).find(z => z.id === id) || (q.evo || [])[i];
      return e ? (e.n || id) + (e.sarlavha ? ' · ' + e.sarlavha : '') : id;
    });
  if (q.typ === 'tf' && !(q.o || []).length) return ['To‘g‘ri', 'Noto‘g‘ri'];
  return q.o || [];
}
function qBody(d, rev) {
  const q = d.q,
    x = d.x || {},
    dist = Array.isArray(x.dist) ? x.dist : null; // dist — server bersa, har variant %
  const right = new Set(rev ? (q.typ === 'multi' ? (q.c || []).map(Number) : [Number(q.c)]) : []);
  let h = '';
  if (q.g === 'T')
    h +=
      '<div class="bttl">' +
      esc(q.ttl || 'Qaysi toifaga tegishli?') +
      '</div><div class="tcard">' +
      esc(q.t) +
      '</div>';
  else if (q.g === 'Y')
    h +=
      '<div class="bttl">' +
      esc(q.ttl || 'Atamani toping') +
      '</div><div class="bq' +
      qSize(q.t) +
      '">' +
      esc(q.t) +
      '</div>';
  else if (q.typ === 'err') {
    let k = 0;
    h +=
      '<div class="bttl">Xatoni toping</div><div class="bq' +
      qSize(q.t) +
      '">' +
      esc(q.t).replace(/\[\[(.+?)\]\]/g, (m, s) => {
        const i = k++;
        return (
          '<span class="frag' +
          (rev && i === Number(q.c) ? ' bad' : '') +
          '"><sup>' +
          String.fromCharCode(65 + i) +
          '</sup>' +
          s +
          '</span>'
        );
      }) +
      '</div>';
  } else
    h +=
      (q.ttl ? '<div class="bttl">' + esc(q.ttl) + '</div>' : '') +
      '<div class="bq' +
      (rev ? ' s' : qSize(q.t)) +
      '">' +
      esc(q.t) +
      '</div>';
  if (q.typ === 'pair') {
    const L = q.l || [],
      O = q.o || [],
      c = q.c || [];
    if (rev)
      return (
        h +
        '<div class="pairg" style="grid-template-columns:1fr">' +
        L.map(
          (l, i) =>
            '<div class="pj ok"><span class="k" style="--c:' +
            BOC[i % 4][0] +
            '">' +
            (i + 1) +
            '</span>' +
            esc(l) +
            '<span class="to">⟷ ' +
            esc(O[c[i]] || '') +
            '</span></div>',
        ).join('') +
        '</div>'
      );
    return (
      h +
      '<div class="pairg">' +
      L.map(
        (l, i) =>
          '<div class="pj"><span class="k" style="--c:#12A27A">' +
          (i + 1) +
          '</span>' +
          esc(l) +
          '</div><div class="pj"><span class="k" style="--c:' +
          BOC[i % 4][0] +
          '">' +
          String.fromCharCode(65 + i) +
          '</span>' +
          esc(O[i] || '') +
          '</div>',
      ).join('') +
      '</div>'
    );
  }
  if (q.typ === 'num')
    return (
      h +
      (rev
        ? '<div class="numbig">' + esc(q.c) + ' ' + esc(q.u || '') + '</div>'
        : '<div class="bcard" style="font-size:34px;font-weight:700;align-self:flex-start">🔢 Javobni raqam bilan kiriting' +
          (q.u ? ' · birlik: ' + esc(q.u) : '') +
          '</div>')
    );
  if (q.typ === 'err') return h;
  const rows = optRows(q),
    mx = Math.max(0, ...rows.map(o => String(o).length)),
    sz = mx > 110 ? ' xs' : mx > 55 || rows.length > 4 ? ' sm' : '';
  return (
    h +
    '<div class="bopts' +
    (rows.length > 4 && mx > 80 ? ' one' : '') +
    '">' +
    rows
      .map((o, i) => {
        const w = right.has(i),
          p = dist ? Math.round(dist[i] || 0) : null;
        return (
          '<div class="bo' +
          sz +
          (rev ? (w ? ' win' : ' dim') : '') +
          '" style="--c:' +
          BOC[i % BOC.length][0] +
          '">' +
          (rev && p != null ? '<span class="pf" data-pw="' + p + '"></span>' : '') +
          '<span class="sh">' +
          (rev && w
            ? '✓'
            : q.g === 'T'
              ? String.fromCharCode(65 + i)
              : q.typ === 'multi' && !rev
                ? '☐'
                : BOC[i % BOC.length][1]) +
          '</span><span>' +
          esc(o) +
          '</span>' +
          (rev && p != null ? '<span class="pc">' + p + '%</span>' : '') +
          '</div>'
        );
      })
      .join('') +
    '</div>'
  );
}
function duelLine(d) {
  const u = d.duel;
  if (u && u.sw)
    return u.ph === 'sw'
      ? '<div class="duel"><span class="bchip r">⚔️ Swiss · raund ' +
          (u.k + 1) +
          ' / ' +
          u.ns +
          '</span><span style="font-size:30px;opacity:.75">hamma juftlikda</span></div>'
      : (u.p || [])
          .map(
            p =>
              '<div class="duel"><span class="bchip r">⚔️ ' +
              (u.ph === 'sf' ? 'Yarim final' : 'Final') +
              '</span>' +
              esc(p[0]) +
              '<span class="vs">VS</span>' +
              esc(p[1]) +
              '</div>',
          )
          .join('');
  if (!u || !u.a) return '';
  const nm = u.two ? u.k + 1 + '-raund' : ['1-yarim final', '2-yarim final', 'Final'][u.k] || '';
  return (
    '<div class="duel"><span class="bchip r">⚔️ ' +
    esc(nm) +
    '</span>' +
    esc(u.a) +
    '<span class="vs">VS</span>' +
    esc(u.b || '—') +
    '</div>'
  );
}
function rainHtml() {
  let h = '<div class="rain" aria-hidden="true">';
  for (let i = 0; i < 26; i++)
    h +=
      '<i style="left:' +
      (i * 3.9 + Math.random() * 2).toFixed(1) +
      '%;animation-duration:' +
      (2.2 + Math.random() * 2.4).toFixed(2) +
      's;animation-delay:-' +
      (Math.random() * 4).toFixed(2) +
      's"></i>';
  return h + '</div>';
}
function renderQ(d) {
  const x = d.x || {},
    rev = !!d.reveal,
    q = d.q;
  if (!q) return renderWait(d, 'Savol yuklanmoqda…');
  const [ic, nm] = kn(d, d.kind);
  const head =
    '<div class="chips">' +
    (rev ? '<span class="bchip g">✓ To‘g‘ri javob</span>' : '') +
    '<span class="bchip">' +
    ic +
    ' ' +
    esc(nm) +
    ' · ' +
    (Number(d.qi) + 1) +
    ' / ' +
    Number(d.qn) +
    '</span>' +
    (x.ns > 1 ? '<span class="bchip">' + Number(x.pos) + ' / ' + Number(x.ns) + '-bosqich</span>' : '') +
    (rev && x.ans != null ? '<span class="bchip" id="bac">' + Number(x.ans) + ' kishi javob berdi</span>' : '') +
    (d.lk ? '<span class="bchip w">🔒 Ekranlar qulflangan</span>' : '') +
    '</div>';
  const fast =
    rev && x.fast && x.fast.length
      ? '<div class="bcard" style="margin-bottom:18px"><div class="blbl">⚡ Eng tez to‘g‘ri javob</div>' +
        x.fast
          .map(
            (f, i) =>
              '<div style="display:flex;align-items:center;gap:16px;font-size:30px;font-weight:800;margin-top:10px"><span>' +
              ['🥇', '🥈', '🥉'][i] +
              '</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
              esc(f.n) +
              '</span><span style="color:#FFD56E">' +
              (f.ms / 1000).toFixed(1).replace('.', ',') +
              ' s</span></div>',
          )
          .join('') +
        (x.avg
          ? '<div style="font-size:22px;opacity:.7;margin-top:12px">o‘rtacha: ' +
            (x.avg / 1000).toFixed(1).replace('.', ',') +
            ' s</div>'
          : '') +
        '</div>'
      : ''; // 13.10 (qaror 83)
  const sw = d.duel && d.duel.sw && d.duel.ph === 'sw'; // Swiss: o'ng ustunda juftliklar (eng tez javob o'rniga)
  const side = rev
    ? '<div class="bside bin">' +
      (sw ? dzCard(d) : fast) +
      '<div class="bcard" style="overflow:hidden"><div class="blbl">💡 Izoh</div><div class="iz' +
      (String(q.iz || '').length > 380 ? ' s' : '') +
      '">' +
      esc(q.iz || '—') +
      '</div>' +
      srcLine(q.s) +
      '</div>' +
      (!sw && RACE.length && String(q.iz || '').length < 300 ? raceCard() : '') +
      '</div>'
    : '<div class="bside bin"><div class="bcard" style="display:flex;align-items:center;gap:26px">' +
      ringHtml() +
      '<div><div class="cnt"><span id="ba">' +
      Number(x.ans || 0) +
      '</span><small>/<span id="bof">' +
      Number(x.act || d.n || 0) +
      '</span></small></div><div style="font-size:24px;font-weight:700;opacity:.7">javob berdi</div></div></div>' +
      (sw ? dzCard(d) : raceCard()) +
      (q.s && q.g !== 'Y'
        ? '<div class="bcard" style="font-size:24px;font-weight:700;opacity:.8">' +
          esc(/^📚/.test(q.s) ? q.s : '📚 ' + q.s) +
          '</div>'
        : '') +
      '</div>';
  frame(
    midChip(d),
    '<div class="bin col" style="position:relative">' +
      (d.kind === 'Y' && !rev ? rainHtml() : '') +
      '<div style="position:relative;z-index:1;display:flex;flex-direction:column;min-height:0">' +
      head +
      duelLine(d) +
      qBody(d, rev) +
      '</div></div>' +
      side,
  );
  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      document.querySelectorAll('#bd [data-pw]').forEach(e => {
        e.style.width = e.dataset.pw + '%';
      }),
    ),
  );
  timerPaint();
}
function renderLobby(d) {
  const x = d.x || {},
    T = d.teams || [],
    url = x.url || '';
  frame(
    midChip(d),
    '<div class="bin col" style="justify-content:center"><span class="bchip g" style="align-self:flex-start">🟢 Lobbi ochiq</span>' +
      '<div class="dsp" style="font-size:96px;font-weight:800;line-height:1;margin:30px 0 20px">Seminarga qo‘shiling</div>' +
      '<div style="font-size:32px;opacity:.75;font-weight:600">Telefon kamerasi bilan QR ni skanerlang yoki <b>' +
      esc(url.replace(/^https?:\/\//, '').replace(/\?.*$/, '')) +
      '</b> → xona kodi</div>' +
      '<div style="display:flex;align-items:baseline;gap:30px;margin-top:50px"><span class="big" id="lbn">' +
      Number(d.n || 0) +
      '</span><span style="font-size:44px;font-weight:800;opacity:.7">kishi qo‘shildi</span></div>' +
      (T.length > 1
        ? '<div class="teams">' +
          T.map((t, i) => '<span class="team" style="--c:' + TC[i % TC.length][1] + '">' + esc(t) + '</span>').join(
            '',
          ) +
          '</div>'
        : '') +
      '</div>' +
      '<div style="text-align:center;align-self:center" class="bin"><div class="bqr s">' +
      (url ? qrSvg(url) : '') +
      '</div><div style="margin-top:26px;font-size:24px;font-weight:700;opacity:.6">XONA KODI</div><div class="room">' +
      esc(ROOM) +
      '</div></div>',
  );
}
function renderSE(d) {
  const x = d.x || {},
    res = d.res || {},
    mv = res.mvp,
    [ic, nm] = kn(d, d.kind),
    top = (x.top || []).filter(p => !mv || p.n !== mv.n).slice(0, mv ? 4 : 5);
  const nx = nextKind(d),
    me = (x.top || []).find(p => mv && p.n === mv.n);
  frame(
    midChip(d),
    '<div class="bin col"><div class="h1">' +
      (x.ns > 1 ? Number(x.pos) + '-bosqich yakunlandi' : 'Bosqich yakunlandi') +
      ' · <em>' +
      ic +
      ' ' +
      esc(nm) +
      '</em></div>' +
      (mv
        ? '<div class="mvp"><div class="a">' +
          esc(ini(mv.n)) +
          '</div><div><div class="l">MVP</div><div class="n">' +
          esc(mv.n) +
          '</div><div class="d">' +
          num(mv.pts) +
          ' ball' +
          (me && me.ok != null ? ' · ' + num(me.ok) + ' ta to‘g‘ri' : '') +
          (mv.tm ? ' · ' + esc(mv.tm) : '') +
          '</div></div></div>'
        : '') +
      '<div class="top5">' +
      top
        .map(
          (p, i) =>
            '<div class="tr5"><span class="n">' +
            (i + (mv ? 2 : 1)) +
            '</span>' +
            esc(p.n) +
            '<span class="t">' +
            esc(p.t || '') +
            '</span><span class="p">' +
            num(p.p) +
            '</span></div>',
        )
        .join('') +
      '</div></div>' +
      '<div class="bside bin">' +
      raceCard() +
      (res.duel && res.duel.champ
        ? '<div class="bcard" style="font-size:30px;font-weight:800">⚔️ Duel chempioni: <span style="color:var(--gold)">' +
          esc(res.duel.champ) +
          '</span></div>'
        : '') +
      '<div class="bcard" style="text-align:center;font-size:26px;font-weight:700;opacity:.85">' +
      (nx ? 'Keyingi: ' + nx[0] + ' ' + esc(nx[1]) : 'Yakuniy natijalar tez orada') +
      '</div></div>',
  );
}
function nextKind(d) {
  const p = d.plan || {},
    i = SL.indexOf(d.stg);
  if (!d.x || !(d.x.pos < d.x.ns)) return null;
  for (let j = i + 1; j < SL.length; j++) {
    const k = p[SL[j]] || SL[j];
    if (p[SL[j]] || !d.plan) return kn(d, k);
  }
  return null;
}
// 13.11 4-poll: reyting qatorida aniqlik chizig'i (yashil — to'g'ri, qizil — xato yoki javobsiz) va ilovadan chiqish belgisi
function accBar(p) {
  if (!p.e) return '';
  const g = Math.min(100, Math.round(((p.ok || 0) * 100) / p.e));
  return (
    '<span class="acb" title="' +
    num(p.ok) +
    ' / ' +
    p.e +
    ' to‘g‘ri"><u class="g" style="width:' +
    g +
    '%"></u><u class="r" style="width:' +
    (100 - g) +
    '%"></u></span><span class="exf" title="' +
    (p.ex ? p.ex + ' marta ilovadan chiqdi' : '') +
    '">' +
    (p.ex ? '!' : '') +
    '</span>'
  );
}
// shohsupa: 3 → 2 → 1 ketma-ket chiqadi (kechikish CSS da), g'olib ustida nur va Doysecha
function shohsupa(L) {
  const X = (m, z) => (window.XD ? XD(m, z, null, 1) : '');
  return (
    '<div class="shp"><i class="bm"></i>' +
    [1, 0, 2]
      .filter(i => L[i])
      .map(
        i =>
          '<div class="p' +
          (i + 1) +
          '"><div class="who">' +
          X(i ? 'togri' : 'golib', i ? 120 : 150) +
          '<b>' +
          esc(L[i].n) +
          '</b><span>' +
          num(L[i].p) +
          ' ball</span></div><div class="blk">' +
          (i + 1) +
          '</div></div>',
      )
      .join('') +
    '</div>'
  );
}
function endCard(x) {
  if (x.acc == null) return '';
  return (
    '<div class="bcard"><div class="blbl">📊 Yakun</div><div class="est"><div><b>' +
    Number(x.acc) +
    '%</b><span>guruh aniqligi</span></div><div><b>' +
    Number(x.exn || 0) +
    '</b><span>ilovadan chiqqan</span></div></div>' +
    ((x.hard || []).length
      ? '<div class="blbl" style="margin-top:18px">Eng qiyin savollar</div>' +
        x.hard.map(h => '<div class="ehq"><span>' + esc(h.q) + '</span><b>' + Number(h.p) + '%</b></div>').join('')
      : '') +
    '</div>'
  );
}
function renderEnd(d) {
  const x = d.x || {},
    f = d.fin || {},
    T = (f.t || []).filter(t => t.n && t.n !== '—'),
    mv = f.mv || [],
    tm = T.length > 1,
    top = (x.top || []).slice(tm ? 0 : 3, tm ? 4 : 7);
  const pod = shohsupa(tm ? T : x.top || []),
    k0 = tm ? 1 : 4; // jamoasiz («Har kim o'zi») — shohsupada ishtirokchilar, ro'yxat 4-o'rindan
  frame(
    midChip(d),
    '<div class="bin col"><div class="h1">🎉 Seminar yakunlandi</div>' +
      pod +
      (top.length
        ? '<div class="blbl" style="margin-top:6px">🏅 ' +
          (tm ? 'Eng yaxshi ishtirokchilar' : 'Keyingi o‘rinlar') +
          '</div><div class="top5 t10">' +
          top
            .map(
              (p, i) =>
                '<div class="tr5"><span class="n"' +
                (tm && i < 3 ? ' style="opacity:1;color:var(--gold)"' : '') +
                '>' +
                (i + k0) +
                '</span>' +
                esc(p.n) +
                (p.mvp ? ' 👑' : '') +
                accBar(p) +
                '<span class="t">' +
                esc(p.t || '') +
                '</span><span class="p">' +
                num(p.p) +
                '</span></div>',
            )
            .join('') +
          '</div>'
        : '') +
      '</div>' +
      '<div class="bside bin">' +
      endCard(x) +
      (mv.length
        ? '<div class="bcard"><div class="blbl">👑 Bosqich MVPlari</div>' +
          mv
            .slice(0, 6)
            .map(
              m =>
                '<div style="display:flex;gap:14px;align-items:center;font-size:26px;font-weight:800;margin-bottom:12px"><span>👑</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
                esc(m.n) +
                '</span><span style="opacity:.6">×' +
                Number(m.k || 1) +
                '</span></div>',
            )
            .join('') +
          '</div>'
        : '') +
      (T.length > 3
        ? '<div class="bcard race"><div class="blbl">🏁 Jamoalar</div>' +
          T.map(
            (t, i) =>
              '<div class="rr"><span class="nm">' +
              (i + 1) +
              '. ' +
              esc(t.n) +
              '</span><b style="margin-left:auto">' +
              num(t.p) +
              '</b></div>',
          ).join('') +
          '</div>'
        : '') +
      '<div class="bcard" style="font-size:22px;font-weight:700;opacity:.85;text-align:center">Rahmat! Natijalar telefoningizda va ustoz hisobotida.</div></div>',
  );
}
function renderVote(d) {
  const ve = d.ph === 've';
  frame(
    midChip(d),
    '<div class="bin col" style="justify-content:center;align-items:center;text-align:center"><div style="font-size:160px;line-height:1">🕶</div><div class="dsp" style="font-size:96px;font-weight:800;margin:30px 0 20px">' +
      (ve ? 'Ovoz berish yakunlandi' : 'SOYA kim?') +
      '</div>' +
      '<div style="font-size:36px;opacity:.75;font-weight:600">' +
      (ve
        ? 'Natija telefonlaringizda. Yakunlash ustozda.'
        : 'Telefoningizda ovoz bering — kim jamoalarni chalg‘itdi?') +
      '</div></div>',
  );
}
function renderRank(d) {
  const x = d.x || {},
    top = (x.top || []).slice(0, 5);
  frame(
    midChip(d),
    '<div class="bin col"><div class="h1">🏆 Reyting</div><div class="top5">' +
      top
        .map(
          (p, i) =>
            '<div class="tr5"><span class="n"' +
            (i < 3 ? ' style="opacity:1;color:var(--gold)"' : '') +
            '>' +
            (i + 1) +
            '</span>' +
            esc(p.n) +
            (p.mvp ? ' 👑' : '') +
            accBar(p) +
            '<span class="t">' +
            esc(p.t || '') +
            '</span><span class="p">' +
            num(p.p) +
            '</span></div>',
        )
        .join('') +
      '</div></div><div class="bside bin">' +
      raceCard() +
      '</div>',
  );
}
function renderQrBig(d) {
  const url = (d.x || {}).url || '';
  frame(
    midChip(d),
    '<div class="bin col" style="align-items:center;justify-content:center;text-align:center"><div class="bqr" style="width:720px;height:720px">' +
      qrSvg(url) +
      '</div><div class="room" style="margin-top:26px">' +
      esc(ROOM) +
      '</div><div style="font-size:28px;opacity:.7;font-weight:700">' +
      esc(url.replace(/^https?:\/\//, '')) +
      '</div></div>',
  );
}
function renderWait(d, msg) {
  frame(
    d ? midChip(d) : '',
    '<div class="bin col" style="justify-content:center;align-items:center"><div class="dsp" style="font-size:72px;font-weight:800"><span class="pulse"></span>' +
      esc(msg) +
      '</div></div>',
  );
}

/* ---------- holatni chizish: kalit o'zgarsa — to'liq, aks holda faqat jonli qismlar ---------- */
// 30.10 ochiq dars: x.odk + x.ods — doska ustida dars ekranlari (doyse.uz/od); boshqaruv — Mini App pulti, o'yin boshlanganda server ods=0 qiladi
function odSync(d) {
  const x = d.x || {},
    on = !!(x.odk && x.ods && !d.ended && d.ph !== 'end');
  let f = $('odf');
  if (on && !f) {
    f = document.createElement('iframe');
    f.id = 'odf';
    f.allow = 'autoplay; fullscreen';
    f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:50;background:#000';
    document.body.appendChild(f);
  }
  if (f) {
    const src = '/od/?k=' + x.odk + '&r=' + encodeURIComponent(ROOM || '') + '&u=' + encodeURIComponent(x.url || '');
    if (on && f.dataset.s !== src) {
      f.dataset.s = src;
      f.src = src;
    }
    f.style.display = on ? 'block' : 'none';
  }
  let l = $('odl');
  const g = !!x.odk && !on && !d.ended && d.ph !== 'end' && d.ph !== 'lobby'; // o'yin paytida: tepada dars lentasi (komissiya — bu dars ichidagi bosqich)
  if (g && !l) {
    l = document.createElement('div');
    l.id = 'odl';
    l.style.cssText =
      'position:fixed;left:0;right:0;top:0;z-index:40;height:34px;display:flex;align-items:center;justify-content:center;gap:18px;background:repeating-linear-gradient(-45deg,#1e1a15 0 14px,#efd98a 14px 28px);font:700 15px/1 system-ui;letter-spacing:3px;color:#1e1a15;text-transform:uppercase';
    document.body.appendChild(l);
  }
  if (l) {
    const k = kn(d, d.kind)[1];
    l.innerHTML = g
      ? '<span style="background:#efd98a;padding:4px 14px">Jinoyat ishi № 314 · ' +
        (d.stg === 'a' ? '6-bosqich · Blits' : 'Zaxira o‘yin · ' + esc(k)) +
        '</span>'
      : '';
    l.style.display = g ? 'flex' : 'none';
  }
}
addEventListener('message', e => {
  if (e.origin === location.origin && e.data === 'od-tap') {
    try {
      const a = ac();
      if (a && a.resume) a.resume().then(sndHint, () => {});
    } catch (x) {}
  }
}); // dars ekranida bosish — doska ovozini ham ochadi
function paint(d) {
  if (!d || !d.ok) return;
  d.x = d.x || {};
  const was = D;
  D = d;
  odSync(d);
  if (d.x.race && d.x.race.length) RACE = d.x.race;
  if (d.x.grp) GRP = d.x.grp;
  if (d.ph === 'q' && d.q) {
    if (d.pz) {
      PZL = d.q.left || 0;
      DL = 0;
    } else DL = Date.now() + (d.q.left || 0);
  }
  const k = [
    d.ph,
    d.stg,
    d.qi,
    d.reveal ? 1 : 0,
    d.x.rk ? 1 : 0,
    d.x.qr ? 1 : 0,
    d.pz ? 1 : 0,
    d.lk ? 1 : 0,
    d.ended ? 1 : 0,
    d.open || '',
    (d.duel && (d.duel.a || (d.duel.sw ? d.duel.ph + d.duel.k : ''))) || '',
  ].join('|');
  if (k !== KEY) {
    const old = KEY;
    KEY = k;
    draw(d);
    if (old && was) fx(was, d);
  } else patch(d);
  music();
}
function draw(d) {
  const x = d.x;
  if (d.ended || d.ph === 'end') renderEnd(d);
  else if (x.qr) renderQrBig(d);
  else if (x.rk) renderRank(d);
  else if (d.ph === 'lobby') renderLobby(d);
  else if (d.ph === 'q') renderQ(d);
  else if (d.ph === 'se') renderSE(d);
  else if (d.ph === 'vote' || d.ph === 've') renderVote(d);
  else renderWait(d, 'Seminar davom etmoqda…');
  if (d.pz && !d.ended)
    $('bd').insertAdjacentHTML(
      'beforeend',
      '<div class="ovl bin"><div style="text-align:center"><div class="bigtx">⏸ Pauza</div><div style="font-size:34px;opacity:.7;font-weight:700;margin-top:16px">Ustoz davom ettirishini kuting</div></div></div>',
    );
}
function patch(d) {
  const x = d.x;
  const a = $('ba'),
    b = $('bof'),
    l = $('lbn');
  if (a) a.textContent = Number(x.ans || 0);
  if (b) b.textContent = Number(x.act || d.n || 0);
  if (l) l.textContent = Number(d.n || 0);
  const bac = $('bac');
  if (bac && x.ans != null) bac.textContent = Number(x.ans) + ' kishi javob berdi';
  const rc = $('race');
  if (rc && RACE.length) {
    const mx = Math.max(1, ...RACE.map(t => t.p || 0)),
      is = rc.querySelectorAll('i[data-n]');
    if (is.length === Math.min(6, RACE.length))
      is.forEach(i => {
        const t = RACE.find(z => z.n === i.dataset.n);
        if (t) {
          i.style.width = Math.max(2, (t.p / mx) * 100) + '%';
          i.closest('.rr').querySelector('b').textContent = num(t.p);
        }
      });
  }
  const top = $('nmc');
  if (!top) netChip();
}
// O'tish effektlari (birinchi chizishda — yo'q)
function fx(a, b) {
  if (b.ph === 'q' && b.reveal && !(a.ph === 'q' && a.reveal && a.open === b.open)) sfx('ok');
  else if (b.ph === 'q' && !b.reveal && a.open !== b.open) sfx('q');
  if ((b.ph === 'se' && a.ph !== 'se') || ((b.ended || b.ph === 'end') && !(a.ended || a.ph === 'end'))) {
    sfx('win');
    confetti();
  }
  if (b.ph === 'lobby' && a.ph !== 'lobby') sfx('pair');
}

/* taymer halqasi */
function timerPaint() {
  const v = $('rgv'),
    c = $('rgc');
  if (!v || !c || !D || !D.q || D.ph !== 'q' || D.reveal) return;
  const left = D.pz ? PZL : Math.max(0, DL - Date.now()),
    sec = Math.max(1, (D.q.sec || 60) * 1000),
    s = Math.ceil(left / 1000);
  v.textContent = s > 99 ? Math.floor(s / 60) + ':' + two(s % 60) : s;
  v.style.fontSize = s > 99 ? '68px' : '';
  c.style.strokeDashoffset = RC * (1 - Math.min(1, left / sec));
  $('rg').classList.toggle('low', s <= 5);
  c.style.stroke = s <= 5 ? '#FF6B70' : '#5FD6C1';
  if (left <= 0 && !D.pz && ENDQ !== D.open) {
    ENDQ = D.open;
    sfx('end');
  }
}
setInterval(() => {
  timerPaint();
  tickClock();
}, 250);

/* ---------- konfetti ---------- */
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const b = $('bd'),
    c = document.createElement('canvas');
  c.width = 1920;
  c.height = 1080;
  c.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:5';
  b.appendChild(c);
  const x = c.getContext('2d');
  const P = Array.from({ length: 220 }, () => ({
    x: Math.random() * 1920,
    y: -Math.random() * 400,
    vx: (Math.random() - 0.5) * 4,
    vy: Math.random() * 6 + 5,
    r: Math.random() * 14 + 10,
    c: FAN[(Math.random() * 8) | 0],
    a: Math.random() * 6,
    va: (Math.random() - 0.5) * 0.3,
  }));
  const t0 = performance.now();
  (function f(t) {
    const k = (t - t0) / 1000;
    x.clearRect(0, 0, 1920, 1080);
    P.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.a += p.va;
      x.save();
      x.globalAlpha = Math.max(0, 1 - k / 2.6);
      x.translate(p.x, p.y);
      x.rotate(p.a);
      x.fillStyle = p.c;
      x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
      x.restore();
    });
    k < 2.6 ? requestAnimationFrame(f) : c.remove();
  })(t0);
}

/* ================= OVOZ (WebAudio, tashqi fayl yo'q) =================
   Effektlar va musiqa ustoz pultidagi bayroqlarga (x.snd / x.mus) bo'ysunadi; MUTE — shu doskaning o'zida o'chirish. */
let AC = null,
  OUT = null,
  MUTE = ld('mute', 0),
  MT = 0,
  MNEXT = 0,
  MSTEP = 0;
function ac() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      OUT = AC.createGain();
      OUT.gain.value = 0.9;
      OUT.connect(AC.destination);
    } catch (e) {
      return null;
    }
  }
  if (AC.state === 'suspended') AC.resume().catch(() => {});
  return AC;
}
function tone(f, t0, dur, type, g) {
  const o = AC.createOscillator(),
    v = AC.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(f, t0);
  v.gain.setValueAtTime(0.0001, t0);
  v.gain.exponentialRampToValueAtTime(g || 0.2, t0 + 0.02);
  v.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(v).connect(OUT);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}
function sfx(k) {
  if (MUTE || (k !== 'pair' && !(D && D.x && D.x.snd))) return;
  const a = ac();
  if (!a || a.state !== 'running') return sndHint();
  const t = a.currentTime;
  if (k === 'end')
    [
      [440, 0],
      [330, 0.2],
    ].forEach(([f, d]) => {
      tone(f, t + d, 0.4, 'triangle', 0.28);
    });
  else if (k === 'ok')
    [523, 659, 784, 1047].forEach((f, i) => {
      tone(f, t + i * 0.09, 0.45, 'sine', 0.22);
    });
  else if (k === 'q') tone(880, t, 0.25, 'sine', 0.1);
  else if (k === 'pair')
    [659, 880].forEach((f, i) => {
      tone(f, t + i * 0.18, 0.5, 'sine', 0.25);
    });
  else if (k === 'win') {
    [
      [523, 0],
      [659, 0.15],
      [784, 0.3],
      [1047, 0.45],
      [784, 0.62],
      [1047, 0.76],
    ].forEach(([f, d]) => {
      tone(f, t + d, d > 0.7 ? 1 : 0.3, 'square', 0.07);
    });
    [
      [262, 0],
      [392, 0.45],
    ].forEach(([f, d]) => {
      tone(f, t + d, 1, 'triangle', 0.16);
    });
  }
}
const mf = m => 440 * 2 ** ((m - 69) / 12),
  PROG = [
    [57, 60, 64],
    [53, 57, 60],
    [48, 52, 55],
    [55, 59, 62],
  ],
  ARP = [0, 1, 2, 1, 0, 2, 1, 2];
// Fon musiqasi: Am–F–C–G, 96 bpm, yumshoq bas + arpedjio (generatsiya — fayl yo'q)
function musTick() {
  const a = AC;
  if (!a || a.state !== 'running') return;
  const spb = 60 / 96 / 2;
  if (MNEXT < a.currentTime) MNEXT = a.currentTime + 0.05;
  while (MNEXT < a.currentTime + 0.3) {
    const ch = PROG[Math.floor(MSTEP / 8) % 4],
      i = MSTEP % 8;
    if (i === 0) tone(mf(ch[0] - 12), MNEXT, spb * 7, 'triangle', 0.05);
    tone(mf(ch[ARP[i]] + 12), MNEXT, spb * 1.6, 'sine', 0.028);
    MNEXT += spb;
    MSTEP++;
  }
}
function music() {
  const on =
    !MUTE &&
    !!ROOM &&
    !!D &&
    !!(D.x && D.x.mus) &&
    !(D.x.odk && D.x.ods) &&
    !D.ended &&
    !D.pz &&
    ['lobby', 'q', 'se'].includes(D.ph);
  if (on && !MT) {
    const a = ac();
    if (!a) return;
    MSTEP = 0;
    MNEXT = 0;
    MT = setInterval(musTick, 100);
    if (a.state !== 'running') sndHint();
  } else if (!on && MT) {
    clearInterval(MT);
    MT = 0;
  }
}
function sndHint() {
  const h = $('snd0');
  if (h) h.style.display = !MUTE && AC && AC.state !== 'running' ? 'block' : 'none';
}
function muteTg() {
  MUTE = MUTE ? 0 : 1;
  sv('mute', MUTE);
  $('muteB').textContent = MUTE ? '🔇 Ovoz: o‘chirilgan' : '🔊 Ovoz: yoqilgan';
  music();
  sndHint();
  if (D) (KEY = ''), paint(D);
}
['pointerdown', 'keydown'].forEach(t => {
  addEventListener(
    t,
    () => {
      if (AC && AC.state !== 'running')
        AC.resume()
          .then(sndHint)
          .catch(() => {});
      else if (!AC && !MUTE) ac();
      wake();
    },
    { passive: true },
  );
});

/* ================= EKRAN O'CHMASIN: Wake Lock + zaxira ko'rinmas video ================= */
let WL = null,
  WLV = null;
async function wake() {
  if (document.visibilityState !== 'visible') return;
  if ('wakeLock' in navigator) {
    if (WL && !WL.released) return wkBadge();
    try {
      WL = await navigator.wakeLock.request('screen');
      WL.addEventListener('release', () => {
        WL = null;
        wkBadge();
      });
      return wkBadge();
    } catch (e) {}
  }
  vidKeep();
  wkBadge();
}
// Zaxira: canvas oqimi → yashirin, ovozsiz, cheksiz video (CSP: srcObject — tashqi manzil yo'q)
function vidKeep() {
  if (WLV) {
    WLV.play().catch(() => {});
    return;
  }
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 2;
    const x = c.getContext('2d');
    if (!c.captureStream) return;
    const v = document.createElement('video');
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('aria-hidden', 'true');
    v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none';
    v.srcObject = c.captureStream(2);
    document.body.appendChild(v);
    let k = 0;
    setInterval(() => {
      x.fillStyle = k++ & 1 ? '#04110E' : '#04110F';
      x.fillRect(0, 0, 2, 2);
    }, 500);
    v.play().catch(() => {});
    WLV = v;
  } catch (e) {}
}
function wkBadge() {
  const b = $('wk');
  if (b) b.textContent = WL || WLV ? '☀️ Ekran o‘chmaydi ✓' : '☀️ Ekran o‘chmaydi';
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    wake();
    if (TOK() && MODE !== 'pair' && MODE !== 'code') livePoll();
  }
});
setInterval(() => {
  if (!WL) wake();
}, 60e3);

/* ================= ULASH ================= */
function stopAll() {
  [T_P, T_L, T_WS, T_VP].forEach(clearTimeout);
  closeWs();
}
async function pairMode(code) {
  stopAll();
  MODE = code ? 'code' : 'pair';
  ROOM = '';
  D = null;
  KEY = '';
  legacyOff();
  music();
  renderPair(null);
  const my = MODE,
    r = await call(code ? { a: 'dk.new', dev: DEV, v: 1 } : { a: 'dk.qr', dev: DEV }, 10000);
  if (MODE !== my) return;
  if (!r || !r.ok) {
    T_P = setTimeout(() => pairMode(code), 4000);
    return;
  }
  PR = r;
  renderPair(r);
  pairPoll();
}
async function pairPoll() {
  clearTimeout(T_P);
  const my = MODE;
  if (my !== 'pair' && my !== 'code') return;
  if (Date.now() > PR.exp - 20000) return pairMode(my === 'code');
  pairT();
  const r = await call({ a: 'dk.poll', dev: DEV }, 8000);
  if (MODE !== my) return;
  if (r && r.ok && r.tok) {
    VIEW = r.v === 1;
    NM = r.name || '';
    sv('tok', { t: r.tok, exp: r.exp, v: VIEW ? 1 : 0 });
    sv('nm', NM);
    sv('who', r.who || '');
    IGN = '';
    sv('ign', '');
    ac();
    sfx('pair');
    return idleMode();
  }
  T_P = setTimeout(pairPoll, 2500);
}
async function unpair() {
  cfgT(0);
  if (!confirm('Bu doska uziladi. Qayta ulash uchun ustoz yana QR ni skanerlaydi.')) return;
  const t = TOK();
  if (t) call({ a: 'logout', tok: t }, 5000);
  sv('tok', null);
  pairMode();
}

/* ================= KUTISH va SEMINARGA ULANISH ================= */
function idleMode() {
  stopAll();
  MODE = 'idle';
  ROOM = '';
  D = null;
  KEY = '';
  legacyOff();
  music();
  renderIdle();
  T_TOP = 0;
  livePoll();
}
setInterval(() => {
  if (MODE === 'idle') {
    SLIDE++;
    slidePaint();
  }
}, 12000);
async function livePoll() {
  clearTimeout(T_L);
  const tok = TOK();
  if (!tok) {
    if (MODE !== 'pair' && MODE !== 'code') pairMode();
    return;
  }
  const wantTop = !ROOM && Date.now() - T_TOP > 10 * 60e3,
    r = await call({ a: 'dk.live', tok, top: wantTop ? 1 : 0 }, 10000);
  if (MODE === 'pair' || MODE === 'code') return;
  if (r && r.err === 'auth') {
    sv('tok', null);
    return pairMode();
  }
  if (r && r.ok) {
    if (r.nm && r.nm !== NM) {
      NM = r.nm;
      sv('nm', NM);
      netChip();
    }
    VIEW = r.v === 1;
    if (wantTop) {
      T_TOP = Date.now();
      TOP = r.top || [];
      slidePaint();
    }
    if (ROOM && r.home === ROOM) {
      IGN = ROOM;
      sv('ign', IGN);
      return idleMode();
    } // telefon: «🏠 Doskani bo'shatish»
    const L = (r.rooms || []).filter(x => x.room !== IGN && x.room !== r.home),
      want = L.some(x => x.room === r.cur) ? r.cur : (L[0] || {}).room || '';
    if (want && want !== ROOM) {
      enterRoom(want);
      return;
    }
    if (ROOM && !L.some(x => x.room === ROOM)) {
      GONE = GONE || Date.now();
      if (Date.now() - GONE > 15 * 60e3) {
        IGN = ROOM;
        sv('ign', IGN);
        return idleMode();
      }
    } // yakun ekrani 15 daqiqa
    else GONE = 0;
  }
  T_L = setTimeout(livePoll, ROOM ? (WSOK ? 10000 : 5000) : 4000);
}
function enterRoom(room) {
  stopAll();
  ROOM = room;
  GONE = 0;
  D = null;
  KEY = '';
  RACE = [];
  RETRY = 0;
  if (!VIEW) {
    legacyOpen(room);
    T_L = setTimeout(livePoll, 6000);
    return;
  }
  MODE = 'live';
  legacyOff();
  renderWait(null, 'Seminarga ulanmoqda…');
  connect(room);
  T_VP = setTimeout(viewPoll, 2500);
  T_L = setTimeout(livePoll, 6000);
}

/* WebSocket: role=t + faqat ko'rish kaliti → serverda 'v' roli; xabarlar: bd (holat), ba (javoblar soni) */
function wsUrl(room) {
  return (
    (/^https?:/.test(API)
      ? API.replace(/^http/, 'ws')
      : (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + API) +
    '/ws?role=t&room=' +
    encodeURIComponent(room)
  );
}
function closeWs() {
  WSN++;
  WSOK = 0;
  if (WS) {
    try {
      WS.onclose = null;
      WS.close();
    } catch (e) {}
    WS = null;
  }
}
function connect(room) {
  closeWs();
  const my = WSN;
  let ws;
  try {
    ws = new WebSocket(wsUrl(room));
  } catch (e) {
    return wsRetry(my);
  }
  WS = ws;
  ws.onopen = () => {
    LASTM = Date.now();
    ws.send(JSON.stringify({ id: 1, a: 'auth', tok: TOK() }));
  };
  ws.onmessage = e => {
    if (my !== WSN) return;
    LASTM = Date.now();
    let m;
    try {
      m = JSON.parse(e.data);
    } catch (x) {
      return;
    }
    if (m.id === 1 && m.r) {
      if (m.r.ok) {
        WSOK = 1;
        RETRY = 0;
        netChip();
      } else {
        WSOK = 0;
        try {
          ws.close();
        } catch (x) {}
        livePoll();
      }
      return;
    } // kalit bekor bo'lgan bo'lsa — dk.live aniqlaydi
    if (m.t === 'bd') return paint(m.d);
    if (m.t === 'ba') {
      if (D && D.ph === 'q' && D.open === m.q) {
        D.x.ans = m.n;
        D.x.act = m.of;
        patch(D);
      }
      return;
    }
    if (m.r && m.r.ok && m.r.ph) paint(m.r);
  };
  ws.onclose = () => {
    if (my !== WSN) return;
    WSOK = 0;
    WS = null;
    netChip();
    wsRetry(my);
  };
  ws.onerror = () => {};
}
function wsRetry(my) {
  if (my !== WSN || !ROOM) return;
  if (D && D.ended) return viewPoll(); // yakunlangan xona — oxirgi holat turadi
  RETRY = Math.min(RETRY + 1, 6);
  clearTimeout(T_WS);
  T_WS = setTimeout(
    () => {
      if (my === WSN && ROOM && MODE === 'live') connect(ROOM);
    },
    Math.min(30000, 1000 * 2 ** (RETRY - 1)) * (0.8 + Math.random() * 0.4),
  );
  viewPoll();
}
// HTTP zaxira: WebSocket ulanmagan paytda dk.view (oxirgi holat ekranda qoladi)
async function viewPoll() {
  clearTimeout(T_VP);
  if (WSOK || !ROOM || MODE !== 'live') return;
  const room = ROOM,
    r = await call({ a: 'dk.view', tok: TOK(), room }, 8000);
  if (room !== ROOM) return;
  if (r && r.ok) paint(r);
  T_VP = setTimeout(viewPoll, D && D.ended ? 15000 : 2500);
}
// yurak urishi: 25 s da bir holat so'raladi; 70 s jim bo'lsa — ulanish o'lik, qaytadan
let HB = 2;
setInterval(() => {
  if (!WS || !WSOK) return;
  if (Date.now() - LASTM > 70e3) {
    try {
      WS.close();
    } catch (e) {}
    return;
  }
  try {
    WS.send(JSON.stringify({ id: ++HB, a: 'bd' }));
  } catch (e) {}
}, 25e3);

/* ---------- eski kalit (4 raqam bilan ulangan doska): avvalgi shtab?dk= iframe ---------- */
function legacyOpen(room) {
  MODE = 'old';
  let f = $('lgf');
  if (!f) {
    f = document.createElement('iframe');
    f.id = 'lgf';
    f.title = 'Seminar';
    f.allow = 'fullscreen; autoplay';
    f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;background:#fff;z-index:20';
    document.body.appendChild(f);
  }
  f.src = 'shtab?dk=' + encodeURIComponent(room);
  sfx('pair');
}
function legacyOff() {
  const f = $('lgf');
  if (f) f.remove();
}
addEventListener('message', e => {
  if (e.origin !== location.origin) return;
  const m = e.data || {};
  if (!m.dk || MODE !== 'old') return;
  if (m.e === 'auth') {
    sv('tok', null);
    pairMode();
  } else if (m.e === 'gone' || m.e === 'home') {
    IGN = ROOM;
    sv('ign', IGN);
    idleMode();
  } else if (m.e === 'load')
    setTimeout(() => {
      const f = $('lgf');
      if (f && ROOM) f.src = 'shtab?dk=' + encodeURIComponent(ROOM);
    }, 5000);
});

/* ================= sozlama burchagi: to'liq ekran, ovoz, uzish ================= */
function fs() {
  cfgT(0);
  const w = window.Telegram && Telegram.WebApp;
  try {
    if (w && w.requestFullscreen && w.platform && w.platform !== 'unknown') {
      w.isFullscreen ? w.exitFullscreen() : w.requestFullscreen();
      return;
    }
    if (document.fullscreenElement) document.exitFullscreen();
    else
      (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen).call(
        document.documentElement,
      );
  } catch (e) {}
}
function cfgT(on) {
  const m = $('cfgM');
  m.classList.toggle('on', on == null ? !m.classList.contains('on') : !!on);
  cfgShow();
}
let cfgTm = 0;
function cfgShow() {
  const c = $('cfg');
  c.classList.remove('hid');
  document.body.classList.remove('nocur');
  clearTimeout(cfgTm);
  cfgTm = setTimeout(() => {
    if (!$('cfgM').classList.contains('on')) {
      c.classList.add('hid');
      document.body.classList.add('nocur');
    }
  }, 3000);
}
['mousemove', 'touchstart'].forEach(t => {
  addEventListener(t, cfgShow, { passive: true });
});
addEventListener('keydown', e => {
  if (e.key === 'f' || e.key === 'F') fs();
  else if (e.key === 'Escape') cfgT(0);
});
$('muteB').textContent = MUTE ? '🔇 Ovoz: o‘chirilgan' : '🔊 Ovoz: yoqilgan';

/* ---------- Telegram Desktop / Mini App: to'liq ekran (Bot API 8.0), boshqa joyda — zararsiz ---------- */
function tgInit() {
  const w = window.Telegram && Telegram.WebApp;
  if (!w || (!w.initData && w.platform === 'unknown')) return;
  try {
    w.ready();
    w.expand();
    w.requestFullscreen && w.requestFullscreen();
    w.disableVerticalSwipes && w.disableVerticalSwipes();
    w.setHeaderColor && w.setHeaderColor('#04110E');
    w.setBackgroundColor && w.setBackgroundColor('#04110E');
  } catch (e) {}
}
if (window.Telegram && Telegram.WebApp) tgInit();
else if (/tgWebApp/.test(location.hash + location.search) || window.TelegramWebviewProxy) {
  const s = document.createElement('script');
  s.src = 'https://telegram.org/js/telegram-web-app.js';
  s.onload = tgInit;
  document.head.appendChild(s);
}

/* PWA: umumiy sw.js (oflaynda sahifa keshdan ochiladi) */
try {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js?v=10').catch(() => {});
} catch (e) {}

wake();
TOK() ? idleMode() : pairMode();
/* 17.11 CSP: data-act uchun (act.js) — havola # ga o'tmasin */
function pairModeL(e, n) {
  e.preventDefault();
  pairMode(n);
}
