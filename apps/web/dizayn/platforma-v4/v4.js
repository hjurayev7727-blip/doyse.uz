/* DOYSE platforma v4 namunasi (qarorlar 75–86: yagona tizim, A+ bo'lim, Darslar, Seminar, Mini App v33 tili). v3 asosida.
   DOYSE platforma v3 namunasi (08.11.2026, qarorlar 55–74). build.py o'raydi: SNAP, IMG, OPENF + shu fayl + o'yin pleyeri (site/oyin.js dan).
   Raqamlar, ismlar va natijalar — NAMUNA: prodda Worker bazadan beradi (71-qaror). */
var $ = function (i) {
    return document.getElementById(i);
  },
  still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function el(t, c, x) {
  var e = document.createElement(t);
  if (c) e.className = c;
  if (x != null) e.textContent = x;
  return e;
}
function svg(s) {
  var d = el('div');
  d.innerHTML = s;
  return d.firstChild;
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}
function fmt(x) {
  return String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
var FANS = {
  jh: ['Jinoyat huquqi', '#F5B83D'],
  dhn: ['Davlat va huquq nazariyasi', '#12A27A'],
  xoh: ['Xalqaro ommaviy huquq', '#F5C451'],
  kh: ['Konstitutsiyaviy huquq', '#F28B9C'],
  fh: ['Fuqarolik huquqi', '#D9D4CB'],
  mol: ['Moliya huquqi', '#10B981'],
  mul: ['Mulk huquqi', '#84CC16'],
  mh: ['Mehnat huquqi', '#F97316'],
};
var I = {
  quiz: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="4" rx="2" fill="currentColor"/><rect x="3" y="10" width="13" height="4" rx="2" fill="currentColor" opacity=".6"/><rect x="3" y="16" width="16" height="4" rx="2" fill="currentColor" opacity=".6"/></svg>',
  tasnif:
    '<svg viewBox="0 0 24 24"><rect x="8" y="2" width="8" height="6" rx="1.5" fill="currentColor"/><path d="M3 12h5v9H3zM9.5 12h5v9h-5zM16 12h5v9h-5z" fill="currentColor" opacity=".6"/></svg>',
  xotira:
    '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor"/><rect x="13" y="3" width="8" height="8" rx="2" fill="currentColor" opacity=".5"/><rect x="3" y="13" width="8" height="8" rx="2" fill="currentColor" opacity=".5"/><rect x="13" y="13" width="8" height="8" rx="2" fill="currentColor"/></svg>',
  juft: '<svg viewBox="0 0 24 24"><circle cx="5" cy="6" r="2.5" fill="currentColor"/><circle cx="5" cy="18" r="2.5" fill="currentColor"/><circle cx="19" cy="6" r="2.5" fill="currentColor"/><circle cx="19" cy="18" r="2.5" fill="currentColor"/><path d="M7 6.5 17 17.5M7 17.5l10-11" stroke="currentColor" stroke-width="2"/></svg>',
  xron: '<svg viewBox="0 0 24 24"><path d="M2 12h20" stroke="currentColor" stroke-width="2"/><circle cx="5" cy="12" r="2.5" fill="currentColor"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/><circle cx="19" cy="12" r="2.5" fill="currentColor"/></svg>',
  gildirak:
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" stroke="currentColor" stroke-width="1.5"/></svg>',
  boron: '<svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor"/></svg>',
  krossvord:
    '<svg viewBox="0 0 24 24"><path d="M3 9h6V3h6v6h6v6h-6v6H9v-6H3z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  millioner:
    '<svg viewBox="0 0 24 24"><path d="M4 20h4v-4h4v-4h4V8h4V4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>',
  tergov:
    '<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="m15 15 6 6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
};
var T = {
  quiz: ['Viktorina', '#E9B44C', 'Savolga 4 javobdan birini tanlang. Tez javob qo‘shimcha ball beradi.'],
  tasnif: ['Tasnif', '#2BD4B4', 'Kartochkani to‘g‘ri guruhga suring yoki guruhni bosing.'],
  xotira: ['Xotira', '#A19C93', 'Kartalarni oching va mos juftlarni toping.'],
  juft: ['Juftlash', '#F2786B'],
  xron: ['Xronologiya', '#B2AEA7'],
  gildirak: ['G‘ildirak', '#F472B6'],
  boron: ['Bo‘ron', '#FB923C'],
  krossvord: ['Krossvord', '#A3E635'],
  millioner: ['Millioner', '#FACC15'],
  tergov: ['Tergov syujeti', '#EF4444'],
};
var NL = { quiz: ' savol', tasnif: ' kartochka', xotira: ' juft' };
var CUR = {};
function cov(fan, t, type) {
  return COV[fan + '-' + t] || IMG[type];
}
function art(type, seed, fan) {
  return (
    '<img src="' +
    (fan && CUR.fan == fan ? cov(fan, CUR.t, type) : IMG[type]) +
    '" alt="" loading="lazy" decoding="async">'
  );
}
var IC = {
  home: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  kashf: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  fan: '<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
  top: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>',
  my: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 10l3 2-3 2zM14 10h3M14 14h3"/>',
  sinf: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  fire: '<path d="M12 22c4 0 7-2.7 7-6.8 0-3.6-2.6-6.1-4.3-8.2-.3 2-1.3 3.2-2.4 3.7.3-2.9-.8-5.9-3.3-7.7.2 3.4-1.7 5.3-3 7.1C4.8 11.6 5 13.6 5 15.2 5 19.3 8 22 12 22z"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5h3.7a1.8 1.8 0 0 1 0 3.5h-2.4a1.8 1.8 0 0 0 0 3.5h3.7"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  share:
    '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
  star: '<path d="m12 2.6 2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.2l-5.8 3.2 1.2-6.5L2.6 9.4l6.5-.8z" fill="currentColor" stroke="none"/>',
  live: '<circle cx="12" cy="12" r="3"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>',
  task: '<path d="M9 11l2.5 2.5L16 9M5 4h14v16H5z"/>',
};
function ic(k) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    IC[k] +
    '</svg>'
  );
}

/* ---------- ma'lumot (namuna raqamlar: id dan barqaror) ---------- */
var D = SNAP.list.filter(function (g) {
    return OPENF.indexOf(g.fan) >= 0;
  }),
  BY = {};
D.forEach(function (g) {
  BY[g.id] = g;
});
function hs(s) {
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function st(g) {
  var h = hs(g.id);
  return { plays: 180 + (h % 4600), avg: 56 + (h % 36), rate: (4.2 + (h % 8) / 10).toFixed(1), likes: 20 + (h % 380) };
}
var TP = [],
  TPK = {};
D.forEach(function (g) {
  var k = g.fan + '-' + g.t;
  if (!TPK[k]) {
    TPK[k] = { k: k, fan: g.fan, t: g.t, title: g.title, games: [] };
    TP.push(TPK[k]);
  }
  TPK[k].games.push(g);
});
var NAMES = [
  'Dilnoza Karimova',
  'Jasur Toshmatov',
  'Madina Yusupova',
  'Bekzod Rahimov',
  'Shahzoda Aliyeva',
  'Sardor Qodirov',
  'Nilufar Ergasheva',
  'Otabek Nazarov',
  'Zarina Xolmatova',
  'Akmal Saidov',
  'Kamola Mirzayeva',
  'Doniyor Usmonov',
  'Feruza Abdullayeva',
  'Islom Jo‘rayev',
  'Malika Tursunova',
  'Aziz Hamroyev',
  'Gulnoza Sobirova',
  'Shohruh Ismoilov',
  'Lola Qurbonova',
  'Javohir Ahmedov',
];
var ME = { name: 'Aziza Rahimova', xp: 2380, coin: 1240, streak: 12, games: 86, acc: 78 };
var RANKS = [
  ['bronza', 'Bronza', '🥉', 0],
  ['kumush', 'Kumush', '🥈', 1500],
  ['oltin', 'Oltin', '🥇', 5000],
  ['olmos', 'Olmos', '💎', 12000],
];
function rankOf(xp) {
  var r = RANKS[0];
  RANKS.forEach(function (x) {
    if (xp >= x[3]) r = x;
  });
  return r;
}
var guest = false;
function myBest(g) {
  var h = hs('me' + g.id) % 10;
  return h < 6 ? null : { p: 50 + (hs(g.id + 'p') % 50), s: 1 + (hs(g.id + 's') % 3) };
}
function ini(n) {
  return n
    .split(' ')
    .map(function (x) {
      return x[0];
    })
    .join('')
    .slice(0, 2);
}
var AVC = ['#E3BE6B', '#2BD4B4', '#A19C93', '#B2AEA7', '#F2786B', '#84CC16'];
function av(n, cls) {
  var c = AVC[hs(n) % AVC.length];
  return (
    '<span class="av' +
    (cls ? ' ' + cls : '') +
    '" style="background:linear-gradient(160deg,#fff8,' +
    c +
    ')">' +
    esc(ini(n)) +
    '</span>'
  );
}
function stars(n) {
  var s = '<span class="my">';
  for (var i = 0; i < 3; i++) s += '<svg viewBox="0 0 24 24" class="' + (i < n ? 'on' : '') + '">' + IC.star + '</svg>';
  return s + '</span>';
}

/* ---------- karta ---------- */
function gk(g, opt) {
  opt = opt || {};
  var s = st(g),
    b = myBest(g);
  return (
    '<div class="gk" data-go="#/o/' +
    g.id +
    '" style="--a:' +
    T[g.type][1] +
    ';--c:' +
    FANS[g.fan][1] +
    '"><div class="cv"><img src="' +
    cov(g.fan, g.t, g.type) +
    '" alt="" loading="lazy">' +
    '<span class="cvt"><i>' +
    I[g.type] +
    '</i>' +
    T[g.type][0] +
    '</span>' +
    (!guest && b ? stars(b.s) : '') +
    '<div class="cvs"><span>' +
    ic('play') +
    fmt(s.plays) +
    '</span><span>' +
    ic('star') +
    s.rate +
    '</span><span>' +
    s.avg +
    '%</span></div></div>' +
    '<div class="bd"><span class="tag" style="--c:' +
    FANS[g.fan][1] +
    '">' +
    esc(FANS[g.fan][0]) +
    '</span><b>' +
    esc(g.title) +
    '</b>' +
    (opt.prog != null ? '<div class="pr"><i style="width:' + opt.prog + '%"></i></div>' : '') +
    '<div class="au"><i>D</i>DOYSE · ' +
    g.n +
    NL[g.type] +
    (opt.note ? ' · <span style="color:var(--no)">' + opt.note + '</span>' : '') +
    '</div></div></div>'
  );
}
function pick(n, seed, f) {
  var L = D.filter(
    f ||
      function () {
        return true;
      },
  ).slice();
  L.sort(function (a, b) {
    return hs(a.id + seed) - hs(b.id + seed);
  });
  return L.slice(0, n);
}
function cl(c, i) {
  var L = D.filter(c[2]),
    im = L.slice(0, 3)
      .map(function (g) {
        return '<img src="' + cov(g.fan, g.t, g.type) + '" alt="">';
      })
      .join('');
  return (
    '<div class="cl" data-go="#/kashf/' +
    i +
    '"><div class="st3">' +
    im +
    '</div><span>' +
    L.length +
    ' o‘yin</span><b>' +
    esc(c[0]) +
    '</b><span>' +
    esc(c[1]) +
    '</span></div>'
  );
}

/* ---------- ko'rinishlar ---------- */
var V = {};
// 16.11 audit: soxta «jonli lenta» (tasodifiy ism va natija) o'chirildi — ijtimoiy isbot faqat serverdagi haqiqiy raqam bilan
var feedT = null;
function feedOn() {}
function top(n, seed) {
  return NAMES.slice()
    .sort(function (a, b) {
      return hs(a + seed) - hs(b + seed);
    })
    .slice(0, n)
    .map(function (nm, i) {
      return {
        n: nm,
        xp: Math.round(4200 * Math.pow(0.86, i) + (hs(nm + seed) % 90)),
        g: ['101', '102', '103', '104', '105'][hs(nm) % 5] + '-guruh',
      };
    });
}

var kf = { fan: 'all', typ: 'all', sort: 'pop', lim: 24, col: -1 };

var FG = {
  jh: ['#FF9A7A', '#D9472B'],
  dhn: ['#3BE0C4', '#0E8F7A'],
  xoh: ['#D1CFCA', '#6E6960'],
  kh: ['#B5B2AA', '#625E55'],
  fh: ['#BEBBB4', '#514E47'],
  mol: ['#7EE2B8', '#047857'],
  mul: ['#C7EE6B', '#3F6212'],
  mh: ['#FFB27A', '#C2410C'],
};
function fanTiles() {
  return (
    '<div class="fanrow">' +
    Object.keys(FANS)
      .map(function (f) {
        var on = OPENF.indexOf(f) >= 0,
          n = TP.filter(function (t) {
            return t.fan == f;
          }).length,
          t0 = TP.filter(function (t) {
            return t.fan == f;
          })[0];
        return (
          '<div class="fpx' +
          (on ? '' : ' off') +
          '"' +
          (on ? ' data-go="#/fanlar/' + f + '"' : ' data-soon="' + FANS[f][0] + ' tez kunda"') +
          ' style="--fa:' +
          FG[f][0] +
          ';--fb:' +
          FG[f][1] +
          '">' +
          (t0 ? '<img src="' + cov(f, t0.t) + '" alt="">' : '') +
          '<span>' +
          (on ? n + ' mavzu' : 'Tez kunda') +
          '</span><b>' +
          FANS[f][0] +
          '</b></div>'
        );
      })
      .join('') +
    '</div>'
  );
}
V.fanlar = function (a) {
  if (a[1]) return fanPage(a[1]);
  return (
    '<div class="hd"><h2 style="font-size:clamp(28px,3vw,38px)">Fanlar</h2><span class="sub2">Fan → mavzu → dars va o‘yin</span></div>' +
    fanTiles()
  );
};
function fanPage(f) {
  var L = TP.filter(function (t) {
    return t.fan == f;
  });
  return (
    '<section class="fh2" style="--c:' +
    FANS[f][1] +
    ';background:linear-gradient(135deg,' +
    FG[f][0] +
    ',' +
    FG[f][1] +
    ')"><div class="bc"><a href="#/fanlar">Fanlar</a> / ' +
    FANS[f][0] +
    '</div><h1>' +
    FANS[f][0] +
    '</h1><p style="color:#B7C9C1">' +
    L.length +
    ' mavzu · ' +
    D.filter(function (x) {
      return x.fan == f;
    }).length +
    ' o‘yin. Har mavzuda uch tur.</p></section>' +
    '<div class="hd"><h2>Mavzular</h2></div><div class="tps">' +
    L.map(function (t, i) {
      var p = guest ? 0 : hs(t.k) % 100;
      return (
        '<div class="tp2" style="grid-template-columns:96px 1fr auto"><img src="' +
        cov(t.fan, t.t) +
        '" alt="" style="width:96px;aspect-ratio:16/9;object-fit:cover;border-radius:12px"><div><b>' +
        esc(t.title) +
        '</b>' +
        (guest
          ? ''
          : '<div class="pr"><i style="width:' +
            p +
            '%"></i></div><small class="sub2">' +
            p +
            '% o‘zlashtirildi</small>') +
        '</div><div class="mdt"><button data-go="#/darslar/m/' +
        t.k +
        '" style="--a:#999389"><i>▶</i>Dars</button>' +
        t.games
          .map(function (g) {
            return (
              '<button data-go="#/o/' +
              g.id +
              '" style="--a:' +
              T[g.type][1] +
              '"><i>' +
              I[g.type] +
              '</i>' +
              T[g.type][0] +
              '</button>'
            );
          })
          .join('') +
        '</div></div>'
      );
    }).join('') +
    '</div>'
  );
}

var rk = { tab: 'w', fan: 'jh' };

var myt = 'last';
var CLS = [
  ['301-guruh', 'Jinoyat huquqi', 28, 'K7Q2'],
  ['302-guruh', 'Jinoyat huquqi', 25, 'M3X9'],
  ['Konstitutsiya to‘garagi', 'Konstitutsiyaviy huquq', 14, 'R8T4'],
];
var stab = 't';
var wz = { s: 1, t: 'quiz', items: [], title: 'Mening viktorinam', fan: 'kh' };
function loginNeed() {
  return '<div class="cd" style="text-align:center;padding:48px 20px"><h2 style="font-size:32px">Kirish kerak</h2><p class="sub2" style="margin:8px 0 18px">Bu bo‘lim shaxsiy: natija, seriya va liga Telegram profilingiz bilan saqlanadi.</p><button class="pill" data-login>Telegram bilan kirish</button></div>';
}

/* ---------- qobiq va marshrut ---------- */
var NAV = [
    ['home', '#/', 'Bosh', 'home', '#3BE0C4', '#0E8F7A'],
    ['kashf', '#/kashf', 'O‘yinlar', 'kashf', '#D1CFCA', '#6E6960'],
    ['darslar', '#/darslar', 'Darslar', 'fan', '#B5B2AA', '#625E55'],
    ['aplus', '#/aplus', 'A+ Sertifikat', 'top', '#F5C451', '#302E2A'],
    ['seminar', '#/seminar', 'Seminar', 'live', '#FFB27A', '#D9472B'],
    ['reyting', '#/reyting', 'Reyting', 'top', '#FFE08A', '#C98300'],
    ['fanlar', '#/fanlar', 'Fanlar', 'fan', '#BEBBB4', '#514E47'],
  ],
  NAVU = [
    ['sinf', '#/sinf', 'Sinflar', 'sinf', '#7EE2B8', '#047857'],
    ['my', '#/my', 'Mening o‘yinlarim', 'my', '#C7EE6B', '#3F6212'],
  ];
var Q = '';
function shell() {
  var nv = function (x) {
      return (
        '<a class="ni" data-nav="' +
        x[0] +
        '" href="' +
        x[1] +
        '"><span class="ie" style="--ta:' +
        x[4] +
        ';--tb:' +
        x[5] +
        '">' +
        (x[0] == 'aplus' ? '<b style="font:800 10px Bricolage">A+</b>' : ic(x[3])) +
        '</span>' +
        x[2] +
        '</a>'
      );
    },
    r = rankOf(ME.xp),
    nx = RANKS[RANKS.indexOf(r) + 1];
  $('sb').innerHTML =
    '<a class="brand" href="#/"><svg><use href="#logo"/></svg>DOYSE</a>' +
    NAV.map(nv).join('') +
    '<div class="sbh">Ustoz</div>' +
    NAVU.map(nv).join('') +
    '<button class="pill" data-go="#/yarat">' +
    ic('plus').replace('<svg', '<svg width="18" height="18"') +
    ' O‘yin yaratish</button>' +
    '<div class="sbf">' +
    (guest
      ? ''
      : '<div class="lg2"><span>' +
        r[2] +
        ' ' +
        r[1] +
        ' ligasi</span><b>' +
        fmt(ME.xp) +
        ' XP</b><div class="xb"><i style="width:' +
        Math.round(((ME.xp - r[3]) / (nx[3] - r[3])) * 100) +
        '%"></i></div><span>' +
        nx[1] +
        'gacha ' +
        fmt(nx[3] - ME.xp) +
        ' XP</span></div>') +
    '<button class="ni" data-lite>' +
    ic('eye') +
    'Oddiy rejim</button><a class="ni" href="https://t.me/doyse_uz_bot/app">' +
    ic('play') +
    'Telegram ilovasi</a></div>';
}
function route() {
  var h = location.hash.replace(/^#\/?/, '').split('/'),
    k = h[0] || 'home';
  if (k == 'o' && !h[1]) k = 'kashf';
  if (!V[k]) k = 'home';
  [].forEach.call(document.querySelectorAll('[data-nav]'), function (a) {
    a.classList.toggle('on', a.dataset.nav == k || (k == 'o' && a.dataset.nav == 'kashf') || (k == 'yarat' && false));
  });
  [].forEach.call(document.querySelectorAll('.bt a'), function (a) {
    a.classList.toggle('on', a.dataset.nav == k);
  });
  $('vw').innerHTML = V[k](h);
  if (k == 'home') feedOn();
  else clearInterval(feedT);
  if (!/^#\/(kashf|reyting|my|sinf)/.test(location.hash) || k == 'o') scrollTo(0, 0);
}
function rerender() {
  shell();
  top2();
  route();
}
addEventListener('hashchange', function () {
  route();
});
$('q').addEventListener('input', function () {
  Q = this.value.trim().toLowerCase();
  kf.lim = 24;
  if (!/^#\/kashf/.test(location.hash)) location.hash = '#/kashf';
  else route();
});
addEventListener('keydown', function (e) {
  if ((e.metaKey || e.ctrlKey) && e.key == 'k') {
    e.preventDefault();
    $('q').focus();
  }
});
var tt;
function toast(m) {
  var t = $('toast');
  t.textContent = m;
  t.classList.add('on');
  clearTimeout(tt);
  tt = setTimeout(function () {
    t.classList.remove('on');
  }, 2600);
}
function login(on) {
  $('login').classList.toggle('on', on);
}
$('login').onclick = function (e) {
  if (e.target == this || e.target.hasAttribute('data-close')) login(false);
};
var TOK = null;
function saveRes() {
  return Promise.resolve(0);
}
document.addEventListener('click', function (e) {
  var t = e.target.closest(
    '[data-go],[data-play],[data-login],[data-soon],[data-theme],[data-sort],[data-kfan],[data-ktyp],[data-more],[data-col],[data-rt],[data-rf],[data-my],[data-st],[data-tpl],[data-wz],[data-wfan],[data-wq],[data-ai],[data-copy],[data-lite],[data-dt]',
  );
  if (!t || t === document.documentElement) return;
  var d = t.dataset;
  if (d.soon != null) {
    toast(d.soon);
    return;
  }
  if (d.go != null) {
    location.hash = d.go;
    return;
  }
  if (d.play != null) {
    var g = BY[d.play];
    CUR = { fan: g.fan, t: g.t };
    open({ id: g.id, n: g.n, type: g.type, fan: g.fan, title: g.title });
    return;
  }
  if (d.login != null) {
    login(true);
    return;
  }
  if (d.lite != null) {
    document.documentElement.classList.toggle('lite');
    toast(document.documentElement.classList.contains('lite') ? 'Oddiy rejim: animatsiyasiz' : 'Animatsiyali rejim');
    return;
  }
  if (d.dt) {
    dt = d.dt;
    route();
    return;
  }
  if (d.theme != null) {
    var L = document.documentElement.dataset.theme == 'light';
    document.documentElement.dataset.theme = L ? '' : 'light';
    try {
      localStorage.setItem('dy_theme', L ? '' : 'light');
    } catch (x) {}
    top2();
    return;
  }
  if (d.copy != null) {
    try {
      navigator.clipboard.writeText(d.copy);
    } catch (x) {}
    toast('Havola nusxalandi');
    return;
  }
  if (d.sort) kf.sort = d.sort;
  if (d.kfan) kf.fan = d.kfan;
  if (d.ktyp) kf.typ = d.ktyp;
  if (d.more != null) kf.lim += 24;
  if (d.col != null) kf.col = +d.col;
  if (d.rt) rk.tab = d.rt;
  if (d.rf) rk.fan = d.rf;
  if (d.my) myt = d.my;
  if (d.st) stab = d.st;
  if (d.tpl) wz.t = d.tpl;
  if (d.wz) wz.s = +d.wz;
  if (d.wfan) {
    wz.fan = d.wfan;
    wz.items = [];
  }
  if (d.wq) {
    var i = wz.items.indexOf(d.wq);
    if (i < 0) wz.items.push(d.wq);
    else wz.items.splice(i, 1);
  }
  if (d.ai != null) {
    var tq = ($('aiq') || {}).value || '';
    wz.title = tq ? tq.charAt(0).toUpperCase() + tq.slice(1) : wz.title;
    var pool = D.filter(function (g) {
      return g.fan == wz.fan && g.type == 'quiz';
    });
    var x = SNAP.games[(pool[0] || {}).id];
    if (x)
      wz.items = x.items.slice(0, 4).map(function (q) {
        return q.q;
      });
    toast('Namuna: AI taklifi o‘rniga bankdan 4 savol tanlandi');
  }
  if (d.wtt) 0;
  var tt2 = $('wtt');
  if (tt2) wz.title = tt2.value;
  var y = scrollY;
  route();
  scrollTo(0, y);
});
rerender();

/* ---------- Darslar (78-qaror): mavzu darslari, video kurslar, darslik banki, ustozli guruhlar (Dars tabi) ---------- */
var dt = 'm';
/* ---------- A+ Sertifikat (75-qaror): A+ bazasidan API, A+ ilovasi ham ishlaydi ---------- */

/* ---------- Seminar / Jonli ---------- */
