/* doyse.uz — 3-bosqich + 30-poll sayqali (QARORLAR-SAYT-v2 106–127). Server: src/sayt3.mjs.
   Creator (= ustoz, 114): studiya, 12 shablonli muharrir (jonli ko'rinish, matndan import, rasm, sozlamalar), Hamjamiyat katalogi (admin tasdig'i),
   o'yin sahifasi (TOP-10, baho, ulashish: sayt + Mini App), jonli xona, Sinflar (topshiriq istalgan o'yin, natija diagrammasi, talaba kartasi,
   jurnal + Excel, seminar, xabar, taklif havolasi), video ustida savol yozish, Bosh: lenta + topshiriqlar, Mini App'dan avtomatik kirish. */
Object.defineProperty(FANS, 'u', { value: ['Hamjamiyat', '#E3BE6B'], enumerable: false }); // fanlar ro'yxatida (Object.keys) chiqmasin
var WHO = null,
  TK = null,
  TKL = false,
  SGR = '',
  STAB = 'topshiriq',
  SDATA = {},
  JN = null,
  JNL = 0,
  VID = null,
  VIDM = null,
  UG = {},
  UMINE = null,
  HAM = null,
  HAML = 0,
  GTMY = null,
  MYR = {};
var UT = [
  'quiz',
  'tasnif',
  'xotira',
  'juft',
  'tf',
  'tartib',
  'bosh',
  'gildirak',
  'anagram',
  'kross',
  'soz',
  'guruh',
  'millioner',
  'norma',
  'katak',
  'quti',
  'omad',
  'bahs',
];
var KIND = {
  quiz: 'q',
  bosh: 'q',
  gildirak: 'q',
  millioner: 'q',
  norma: 'q',
  katak: 'q',
  quti: 'q',
  bahs: 'q',
  omad: 'ord',
  tasnif: 'cat',
  guruh: 'cat',
  tf: 'tf',
  tartib: 'ord',
  anagram: 'word',
  kross: 'word',
  soz: 'word',
  xotira: 'pair',
  juft: 'pair',
};
var LIVE = { quiz: 1, bosh: 1, gildirak: 1, tf: 1, millioner: 1, kross: 1 };
var UCOLS = ['', '#E3BE6B', '#2BD4B4', '#B2AEA7', '#A19C93', '#F2786B'];
var KC4 = ['#F2786B', '#868074', '#E9B44C', '#14A38B'],
  KL4 = ['▲', '◆', '●', '■'];
function tl(t) {
  return (T[t] || [t])[0];
}
function tapi(a, o) {
  var b = { a: a, tok: TK && TK.tok };
  for (var k in o || {}) b[k] = o[k];
  return api(b);
}
var MON = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'];
function dd(t) {
  var d = new Date(t);
  return d.getDate() + '-' + MON[d.getMonth()];
}
function ago(t) {
  var m = Math.round((Date.now() - t) / 6e4);
  return m < 1 ? 'hozir' : m < 60 ? m + ' daq oldin' : m < 1440 ? Math.round(m / 60) + ' soat oldin' : dd(t);
}
function onR(re) {
  return re.test(location.hash);
}
function miniUrl(id) {
  return 'https://t.me/doyse_uz_bot?startapp=u_' + id;
}
function qrIn(id, url) {
  setTimeout(function () {
    var q = $(id);
    if (q && url && window.QRCode && !q.firstChild)
      new QRCode(q, { text: url, width: 150, height: 150, correctLevel: QRCode.CorrectLevel.M });
  }, 0);
}
function whoLoad() {
  if (!SES) return Promise.resolve();
  return api({ a: 'web.who', token: SES }).then(function (r) {
    WHO = r.ok ? r : null;
    rerender();
  });
}
/* ---------- Mini App'dan kirish (126): talaba sahifasi start_param u_… → sessionStorage tg_init → sayt sessiyasi ---------- */
(function () {
  var ini = null;
  try {
    ini = sessionStorage.getItem('tg_init');
  } catch (e) {}
  if (ini) {
    try {
      sessionStorage.removeItem('tg_init');
    } catch (e) {}
    api({ a: 'web.login.init', init: ini }).then(function (r) {
      if (r.token) {
        SES = r.token;
        sset('dy_web', r.token);
        boot(true);
      }
    });
  }
})();
function meLoad() {
  whoLoad();
  if (SES)
    api({ a: 'web.gt.my', token: SES }).then(function (r) {
      GTMY = r.list || [];
      if (location.hash == '' || location.hash == '#/' || location.hash == '#/dars') route();
    });
}
var _boot = boot;
boot = function (f) {
  _boot(f);
  setTimeout(meLoad, 0);
};
if (SES) setTimeout(meLoad, 0); // real.js boot(false) bu fayldan oldin ishlagan
/* ---------- sidebar: «Ustoz» o'rniga «Creator» (114) ---------- */
var _shell = shell;
shell = function () {
  _shell();
  var sb = $('sb');
  if (!sb) return;
  if (!MEOK) {
    var lg = sb.querySelector('.lg2');
    if (lg) lg.remove();
  } // talaba profili yo'q (Creator, ro'yxatsiz) — liga/XP bloki ko'rsatilmaydi
  var h = sb.querySelector('.sbh'),
    cr = WHO && WHO.creator;
  if (!h) return;
  var n = h.nextSibling;
  while (n && !(n.classList && n.classList.contains('sbf'))) {
    var x = n.nextSibling;
    n.remove();
    n = x;
  }
  h.textContent = 'Ustoz';
  h.insertAdjacentHTML(
    'afterend',
    '<a class="ni" data-nav="creator" href="#/creator">' +
      ic('top') +
      'Studiya</a>' +
      (cr
        ? '<a class="ni" data-nav="sinf" href="#/sinf">' +
          ic('user') +
          'Sinflar</a><button class="pill" data-go="#/yarat">' +
          ic('plus').replace('<svg', '<svg width="18" height="18"') +
          ' O‘yin yaratish</button>'
        : '<a class="ni" data-nav="yarat" href="#/yarat">' + ic('plus') + 'O‘yin yaratish</a>'),
  );
};
/* ---------- jonli lenta (124): Bosh sahifada «Hozir o'ynashyapti», to'liq ism-familiya ---------- */
function jnLoad() {
  if (Date.now() - JNL < 60e3) return;
  JNL = Date.now();
  fetch('/api?action=jonli')
    .then(function (r) {
      return r.json();
    })
    .then(function (x) {
      if (!x.ok) return;
      JN = x;
      var f = $('jfeed');
      if (f) f.innerHTML = feedHtml(+f.dataset.n || 12);
      var c = $('ocnt');
      if (c) c.outerHTML = cntHtml(c.dataset.id);
    })
    .catch(function () {});
}
function feedHtml(n) {
  var F = (JN && JN.feed) || [];
  if (!F.length) return '<p class="sub2">Hali natija yo‘q — birinchi bo‘ling.</p>';
  return F.slice(0, n)
    .map(function (x) {
      var p = Math.round((x.ok / Math.max(1, x.nn)) * 100),
        go = String(x.id).indexOf('u-') == 0 ? '#/u/' + x.id.slice(2) : '#/o/' + x.id;
      return (
        '<div class="ch fdr" data-go="' +
        esc(go) +
        '">' +
        av(x.n || 'D') +
        '<div><b>' +
        esc(x.n || 'Bir o‘yinchi') +
        '</b><small>' +
        esc(x.title) +
        ' · ' +
        esc(tl(x.type)) +
        '</small></div><span><b style="color:' +
        (p >= 70 ? '#2BD4B4' : 'var(--gold)') +
        '">' +
        p +
        '%</b><small>' +
        ago(x.t) +
        '</small></span></div>'
      );
    })
    .join('');
}
function feedBlock(n, title) {
  jnLoad();
  return (
    '<div class="hd"><h2>' +
    (title || 'Jonli lenta') +
    '</h2><span class="sub2"><i class="live-dot"></i>saytdagi so‘nggi natijalar</span></div><div class="cd gl" id="jfeed" data-n="' +
    n +
    '">' +
    (JN ? feedHtml(n) : '<p class="sub2">Yuklanmoqda…</p>') +
    '</div>'
  );
}
setInterval(function () {
  if ($('jfeed') && document.visibilityState == 'visible') {
    JNL = 0;
    jnLoad();
  }
}, 30e3);
function cntHtml(id) {
  var c = JN && JN.c && JN.c[id];
  return (
    '<span id="ocnt" data-id="' +
    esc(id) +
    '" class="sub2">' +
    (c ? '▶ ' + c.p + ' marta ishlangan' + (c.k ? ' · ★ ' + c.r + ' (' + c.k + ' baho)' : '') : 'Hali baholanmagan') +
    '</span>'
  );
}
/* ---------- baho: to'ladigan yulduzlar (124) ---------- */
function starsHtml(id, v) {
  return (
    '<div class="rst" role="radiogroup" aria-label="Baho" data-rid="' +
    esc(id) +
    '">' +
    [1, 2, 3, 4, 5]
      .map(function (k) {
        return (
          '<button type="button" role="radio" aria-checked="' +
          (k == v) +
          '" class="' +
          (k <= v ? 'on' : '') +
          '" data-orate="' +
          k +
          '" data-oid="' +
          esc(id) +
          '" aria-label="' +
          k +
          ' yulduz">★</button>'
        );
      })
      .join('') +
    '</div>'
  );
}
function myRate(id) {
  if (!SES || MYR[id] != null) return;
  MYR[id] = 0;
  api({ a: 'web.myrate', token: SES, id: id }).then(function (r) {
    MYR[id] = r.v || 0;
    paintStars(id, MYR[id]);
  });
}
function paintStars(id, v) {
  [].forEach.call(document.querySelectorAll('.rst[data-rid="' + id + '"] button'), function (b, i) {
    b.classList.toggle('on', i < v);
    b.setAttribute('aria-checked', String(i + 1 == v));
  });
}
document.addEventListener('mouseover', function (e) {
  var b = e.target.closest && e.target.closest('.rst button');
  if (!b) return;
  var k = +b.dataset.orate;
  [].forEach.call(b.parentNode.children, function (x, i) {
    x.classList.toggle('hov', i < k);
  });
});
document.addEventListener('mouseout', function (e) {
  var r = e.target.closest && e.target.closest('.rst');
  if (r)
    [].forEach.call(r.children, function (x) {
      x.classList.remove('hov');
    });
});
var _uvo = V.o;
V.o = function (a) {
  var h = _uvo(a),
    g = BY[a[1]];
  if (!g) return h;
  jnLoad();
  myRate(g.id);
  return (
    h +
    '<div class="cd gl" style="margin-top:16px"><h2 style="font-size:20px;margin-bottom:6px">O‘yinni baholang</h2>' +
    cntHtml(g.id) +
    starsHtml(g.id, MYR[g.id] || 0) +
    '<p class="sub2" id="orl">' +
    (guest ? 'Baholash uchun kiring.' : '') +
    '</p><div class="acts2" style="margin-top:10px">' +
    (g.type == 'quiz'
      ? '<button class="ghost" data-live="' +
        g.id +
        '">' +
        ic('live').replace('<svg', '<svg width="18" height="18"') +
        ' Jonli o‘tkazish</button>'
      : '') +
    (WHO && WHO.creator ? '<button class="ghost" data-gtgame="' + g.id + '">Guruhga topshiriq</button>' : '') +
    '</div></div>'
  );
};
/* natija ekranida baho so'rash; xato savollar serverga (120) */
var _res = result;
result = function (ok, total, extra) {
  var g = G;
  _res(ok, total, extra);
  if (!g) return;
  var id = g.id,
    w = pin.querySelector('.intro');
  if (!w || id == 'u-preview') return;
  var d = el('div', 'rateq');
  d.innerHTML = '<b>O‘yin yoqdimi?</b>' + starsHtml(id, MYR[id] || 0);
  var sv = w.querySelector('.save');
  w.insertBefore(d, sv ? sv.nextSibling : null);
};
var _sr = saveRes;
saveRes = function (x) {
  var wq = (miss || []).map(function (m) {
    return m.q;
  });
  JNL = 0;
  if (x.id == 'u-preview') return Promise.resolve(0);
  if (String(x.id).indexOf('u-') == 0) {
    api({ a: 'ug.res', token: SES || undefined, id: x.id, n: x.n, ok: x.ok, wq: wq });
    delete UG[x.id.slice(2)];
    return Promise.resolve(0);
  }
  if (!SES) return Promise.resolve(0);
  return api({ a: 'web.result', token: SES, id: x.id, fan: G && G.fan, n: x.n, ok: x.ok, wq: wq }).then(function (r) {
    if (r.ok) MYRES[x.id] = { n: x.n, ok: x.ok };
    var s = document.querySelector('.save'); // fan — aralash mashq (mix-*) uchun
    if (s) {
      s.textContent = '';
      s.appendChild(
        el(
          'span',
          '',
          r.ok
            ? '✓ Natija profilingizga saqlandi' + (r.act ? ', seriya hisoblandi' : '') + '.'
            : 'Natija saqlanmadi. Internetni tekshirib, qayta urinib ko‘ring.',
        ),
      );
    }
    return r.ok;
  });
};
/* ---------- Bosh: lenta + topshiriqlar; bo'sh qiymatlar yashiriladi (123) ---------- */

var _sm = V.seminar;
V.seminar = function (a) {
  return _sm(a) + feedBlock(12);
};
/* ---------- Hamjamiyat o'yinlari (107) — Mashq sahifasida ---------- */
function hamLoad() {
  if (Date.now() - HAML < 60e3) return;
  HAML = Date.now();
  fetch('/api?action=hamjamiyat')
    .then(function (r) {
      return r.json();
    })
    .then(function (x) {
      HAM = x;
      if (onR(/#\/(kashf|creator)/)) route();
    })
    .catch(function () {});
}
function ugk(x) {
  return (
    '<div class="gk" data-go="#/u/' +
    x.id +
    '" style="--a:' +
    (T[x.type] || T.quiz)[1] +
    '"><div class="cv"><img src="' +
    (IMG[x.type] || IMG.quiz) +
    '" alt="" loading="lazy"><span class="cvt"><i>' +
    (I[x.type] || '') +
    '</i>' +
    esc(tl(x.type)) +
    '</span></div><div class="bd"><b>' +
    (x.feat ? '<span class="crb">Tavsiya</span> ' : '') +
    esc(x.title) +
    '</b><small>' +
    (x.cr ? '<span class="crb">Ustoz</span> ' : '') +
    esc(x.by || '') +
    ' · ▶ ' +
    (x.p || 0) +
    (x.k ? ' · ★ ' + x.r : '') +
    '</small></div></div>'
  );
}

/* ---------- O'yin sahifasi: #/u/<id> ---------- */
function ugGet(id, cb) {
  if (UG[id]) return cb(UG[id]);
  api({ a: 'ug.get', id: id }).then(function (r) {
    if (r.ok) UG[id] = r;
    cb(r);
  });
}
var LASTUG = null;
var _ag = again;
again = function () {
  if (G && String(G.id).indexOf('u-') == 0 && LASTUG) {
    playUg(LASTUG);
    return;
  }
  _ag();
}; // «Qayta o'ynash» — foydalanuvchi o'yini serverdan emas, xotiradan
function playUg(g) {
  LASTUG = g;
  var x = JSON.parse(JSON.stringify(g));
  if (x.set && x.set.sh !== 0 && x.items && x.type != 'tartib') x.items = shuffle(x.items);
  x.tm = (x.set && x.set.tm) || 0;
  open(x);
  if (x.set && x.set.col) $('pl').style.setProperty('--a', x.set.col);
}
V.u = function (a) {
  var id = a[1] || '',
    g = UG[id];
  if (!g) {
    ugGet(id, function () {
      if (location.hash == '#/u/' + id) route();
    });
    return '<div class="cd gl"><p class="sub2">Yuklanmoqda…</p></div>';
  }
  if (!g.ok)
    return '<div class="cd gl"><h2>O‘yin topilmadi</h2><p class="sub2">Havola noto‘g‘ri yoki o‘yin o‘chirilgan.</p></div>';
  var site = 'https://doyse.uz/#/u/' + id,
    mini = miniUrl(id),
    uidv = 'u-' + id,
    mine =
      UMINE &&
      UMINE.some(function (x) {
        return x.id == id;
      }),
    n = (g.items || g.pairs || []).length,
    col = (g.set && g.set.col) || (T[g.type] || T.quiz)[1];
  myRate(uidv);
  qrIn('qrb', mini);
  if (SES && !UMINE) mineLoad();
  return (
    '<section class="gh" style="--a:' +
    col +
    ';--kb:url(' +
    (IMG[g.type] || IMG.quiz) +
    ')"><div class="cvb"><img src="' +
    (IMG[g.type] || IMG.quiz) +
    '" alt=""></div><div><div class="bc"><a href="#/kashf">Mashq</a> / Hamjamiyat</div><h1>' +
    esc(g.title) +
    '</h1><p>' +
    esc(tl(g.type)) +
    ' · ' +
    n +
    ' element · ' +
    (g.cr ? '<span class="crb">Ustoz</span> ' : '') +
    esc(g.by || 'DOYSE') +
    ' · ▶ ' +
    (g.p || 0) +
    (g.k ? ' · ★ ' + g.r : '') +
    '</p>' +
    '<div class="acts2" style="margin-top:16px"><button class="pill" data-uplay="' +
    esc(id) +
    '">▶ O‘ynash</button>' +
    (LIVE[g.type] || LVGOLD[g.type]
      ? '<button class="ghost" style="color:#fff" data-live="' + uidv + '">Jonli o‘tkazish</button>'
      : '') +
    (WHO && WHO.creator
      ? '<button class="ghost" style="color:#fff" data-gtgame="' + uidv + '">Guruhga topshiriq</button>'
      : '') +
    (mine
      ? '<button class="ghost" style="color:#fff" data-wedit="' +
        id +
        '">Tahrirlash</button><a class="ghost" style="color:#fff" href="#/creator/' +
        id +
        '">Statistika</a>'
      : '') +
    '</div></div></section>' +
    '<div class="g2" style="margin-top:6px"><div><div class="hd"><h2>TOP-10</h2><span class="sub2">Eng yaxshi natijalar</span></div><div class="cd gl">' +
    (g.top && g.top.length
      ? '<div class="tl">' +
        g.top
          .map(function (r, i) {
            return (
              '<div class="tr"><span class="n">' +
              (i + 1) +
              '</span>' +
              av(r.n) +
              '<div><b>' +
              esc(r.n) +
              '</b></div><b>' +
              Math.round((r.ok / r.nn) * 100) +
              '%</b></div>'
            );
          })
          .join('') +
        '</div>'
      : '<p class="sub2">Hali natija yo‘q. Birinchi bo‘ling!</p>') +
    '</div>' +
    '<div class="hd"><h2>Baholang</h2></div><div class="cd gl">' +
    starsHtml(uidv, MYR[uidv] || 0) +
    '<p class="sub2" id="orl">' +
    (guest ? 'Baholash uchun kiring.' : '') +
    '</p><button class="ghost" style="min-height:36px;margin-top:8px" data-ureport="' +
    esc(id) +
    '">⚑ Xato haqida xabar berish</button></div></div>' +
    '<div><div class="hd"><h2>Ulashish</h2></div><div class="cd gl"><div class="shr"><div class="qrb" id="qrb"></div><div style="flex:1;display:grid;gap:8px;min-width:0"><small class="sub2">Telegram (Mini App)</small><input readonly value="' +
    mini +
    '"><button class="ghost" style="min-height:40px" data-copy="' +
    mini +
    '">Telegram havolasi</button><small class="sub2">Sayt</small><input readonly value="' +
    site +
    '"><button class="ghost" style="min-height:40px" data-copy="' +
    site +
    '">Sayt havolasi</button></div></div></div></div></div>'
  );
};
/* ---------- Creator studiyasi (114, 115) ---------- */
function mineLoad() {
  if (!SES) return;
  api({ a: 'web.ug.mine', token: SES }).then(function (r) {
    UMINE = r.list || [];
    if (onR(/#\/(yarat|creator|u\/)/) && !WZ) route();
  });
}
var STL = { '': ['Qoralama', ''], wait: ['Tekshiruvda', 'w'], ok: ['Katalogda', 'o'], no: ['Rad etildi', 'n'] };
V.creator = function (a) {
  if (guest) return loginNeed();
  if (a[1]) return statPage(a[1]);
  if (!UMINE) mineLoad();
  hamLoad();
  var L = UMINE || [],
    P = L.reduce(function (s, x) {
      return s + (x.p || 0);
    }, 0),
    C = L.reduce(function (s, x) {
      return s + (x.coins || 0);
    }, 0),
    rk = L.filter(function (x) {
      return x.k;
    }),
    R = rk.length
      ? Math.round(
          (rk.reduce(function (s, x) {
            return s + x.r;
          }, 0) /
            rk.length) *
            10,
        ) / 10
      : 0;
  var h =
    '<div class="hd"><div><h2>Mashqlarim</h2><span class="sub2">' +
    (WHO && (WHO.creator || WHO.ust) ? '<span class="crb">Ustoz</span> ' : '') +
    esc(ME.name || '') +
    (WHO && WHO.lim ? ' · bepul tarif: ' + WHO.lim + ' ta o‘yin' : '') +
    '</span></div><button class="pill" data-go="#/yarat">+ Yangi o‘yin</button></div>' +
    '<div class="kpis">' +
    [
      [L.length, 'o‘yin'],
      [P, 'marta ishlangan'],
      [R || '—', 'o‘rtacha baho'],
      [C, 'coin mukofot'],
    ]
      .map(function (x) {
        return '<div class="cd gl"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>';
      })
      .join('') +
    '</div>' +
    '<p class="sub2" style="margin:10px 0 0">Katalogdagi o‘yiningiz har 100 marta o‘ynalganda 50 coin olasiz (o‘zingiz o‘ynaganingiz hisoblanmaydi).</p>';
  h +=
    '<div class="hd"><h2>Mening o‘yinlarim</h2></div>' +
    (!UMINE
      ? '<p class="sub2">Yuklanmoqda…</p>'
      : !L.length
        ? '<div class="cd gl"><p class="sub2">Hali o‘yin yo‘q. «Yangi o‘yin» — ' +
          NTUR +
          ' ta shablondan birini tanlang.</p></div>'
        : L.map(mineRow).join(''));
  if (WHO && WHO.creator)
    h +=
      '<div class="hd"><h2>Video darslar</h2><a href="#/fanlar">Mavzuni tanlash</a></div><div class="cd gl"><p class="sub2">Mavzu sahifasida «Video qo‘shish»: YouTube havolasini qo‘yasiz va videoni ko‘rib turib savollarni joylaysiz. Guruhlaringiz talabalari darhol ko‘radi.</p></div>';
  var cr = (HAM && HAM.creators) || [];
  if (cr.length)
    h +=
      '<div class="hd"><h2>Hafta ustozlari</h2><span class="sub2">o‘yinlari eng ko‘p o‘ynalgan</span></div><div class="cd gl"><div class="tl">' +
      cr
        .map(function (c, i) {
          return (
            '<div class="tr"><span class="n">' +
            (i + 1) +
            '</span>' +
            av(c.n) +
            '<div><b>' +
            esc(c.n) +
            '</b></div><b>▶ ' +
            c.p +
            '</b></div>'
          );
        })
        .join('') +
      '</div></div>';
  return h;
};
function mineRow(x) {
  var s = STL[x.st] || STL[''];
  return (
    '<div class="ch myr"><span class="n4" style="--a:' +
    (T[x.type] || T.quiz)[1] +
    '">' +
    (I[x.type] || '') +
    '</span><div><b>' +
    esc(x.title) +
    '</b><small>' +
    esc(tl(x.type)) +
    ' · ' +
    x.n +
    ' element · ▶ ' +
    (x.p || 0) +
    (x.k ? ' · ★ ' + x.r : '') +
    ' <span class="stb ' +
    s[1] +
    '">' +
    s[0] +
    '</span>' +
    (x.feat ? ' <span class="crb">Tavsiya</span>' : '') +
    '</small>' +
    (x.st == 'no' && x.why ? '<small class="lexw">Sabab: ' + esc(x.why) + '</small>' : '') +
    '</div><div class="acts3"><a class="ghost" href="#/u/' +
    x.id +
    '">Ochish</a><button class="ghost" data-wedit="' +
    x.id +
    '">Tahrirlash</button><a class="ghost" href="#/creator/' +
    x.id +
    '">Statistika</a><button class="ghost" data-wrm="' +
    x.id +
    '" aria-label="O‘chirish">×</button></div></div>'
  );
}
var STAT = {};
function bars(bins, lbl) {
  var mx = Math.max.apply(null, bins.concat([1]));
  return (
    '<div class="bars">' +
    bins
      .map(function (b, i) {
        return (
          '<div><i style="height:' +
          Math.max(3, Math.round((b / mx) * 100)) +
          '%"></i><b>' +
          b +
          '</b><span>' +
          lbl(i) +
          '</span></div>'
        );
      })
      .join('') +
    '</div>'
  );
}
function statPage(id) {
  var s = STAT[id];
  if (!s) {
    STAT[id] = {};
    api({ a: 'web.ug.stats', token: SES, id: id }).then(function (r) {
      STAT[id] = r;
      route();
    });
    return '<p class="sub2">Yuklanmoqda…</p>';
  }
  if (!s.ok)
    return s.err
      ? '<div class="cd gl"><p class="sub2">Statistika faqat muallifga ko‘rinadi.</p></div>'
      : '<p class="sub2">Yuklanmoqda…</p>';
  var R = s.rows || [],
    bins = [0, 0, 0, 0, 0];
  R.forEach(function (r) {
    bins[Math.min(4, Math.floor((r.ok / r.nn) * 5))]++;
  });
  return (
    '<div class="bc" style="margin-bottom:10px"><a href="#/creator">Studiya</a> / Statistika</div><h1 class="cap" style="font-size:clamp(28px,3vw,44px);margin-bottom:14px">' +
    esc(s.game.title) +
    '</h1>' +
    '<div class="kpis">' +
    [
      [s.game.p, 'marta ishlangan'],
      [R.length, 'o‘yinchi'],
      [s.game.k ? '★ ' + s.game.r : '—', 'baho'],
      [
        R.length
          ? Math.round(
              (R.reduce(function (a, r) {
                return a + r.ok / r.nn;
              }, 0) /
                R.length) *
                100,
            ) + '%'
          : '—',
        'o‘rtacha',
      ],
    ]
      .map(function (x) {
        return '<div class="cd gl"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>';
      })
      .join('') +
    '</div>' +
    '<div class="g2" style="margin-top:6px"><div><div class="hd"><h2>Barcha natijalar</h2></div><div class="cd gl"><div class="tl">' +
    (R.length
      ? R.map(function (r, i) {
          return (
            '<div class="tr"><span class="n">' +
            (i + 1) +
            '</span>' +
            av(r.n) +
            '<div><b>' +
            esc(r.n) +
            '</b><small>' +
            r.tries +
            ' urinish · ' +
            dd(r.t) +
            '</small></div><b>' +
            r.ok +
            '/' +
            r.nn +
            '</b></div>'
          );
        }).join('')
      : '<p class="sub2">Hali natija yo‘q.</p>') +
    '</div></div></div>' +
    '<div><div class="hd"><h2>Natijalar taqsimoti</h2></div><div class="cd gl">' +
    bars(bins, function (i) {
      return i * 20 + '–' + (i * 20 + 20) + '%';
    }) +
    '</div></div></div>'
  );
}
/* ---------- Muharrir: 12 shablon (106, 110) ---------- */
var WZ = null,
  QPH = {
    bosh: 'Gap: bo‘sh joy o‘rniga ___ yozing',
    norma: 'Modda matni: bo‘sh joy bo‘ladigan so‘zni [kvadrat qavs] ichida yozing (1–6 ta)',
    bahs: 'Munozarali holat (✓ — huquqiy pozitsiya)',
    quti: 'Mini-kazus: 2–4 qator holat va savol',
  };
function blank(k) {
  return k == 'q'
    ? { q: '', o: ['', '', '', ''], c: 0, e: '' }
    : k == 'cat'
      ? { t: '', c: 0 }
      : k == 'tf'
        ? { t: '', c: 1, e: '' }
        : k == 'ord'
          ? { t: '' }
          : k == 'word'
            ? { w: '', h: '' }
            : ['', ''];
}
function wzNew(type) {
  var k = KIND[type],
    n = k == 'word' || k == 'cat' ? 4 : 3;
  WZ = {
    type: type,
    title: '',
    pub: 0,
    set: { tm: 0, sh: 1, tr: 0, col: '' },
    cats: type == 'guruh' ? ['1-guruh', '2-guruh'] : ['To‘g‘ri', 'Noto‘g‘ri'],
    items: [],
    pairs: [],
  };
  for (var i = 0; i < n; i++) (k == 'pair' ? WZ.pairs : WZ.items).push(blank(k));
}
function imgBtn(i, im) {
  return im
    ? '<span class="imth"><img src="/api/ugm/' +
        im +
        '" alt=""><button class="ghost" data-wimrm="' +
        i +
        '" aria-label="Rasmni olib tashlash">×</button></span>'
    : '<label class="ghost imb">🖼<span>Rasm</span><input type="file" accept="image/*" data-wimg="' +
        i +
        '" hidden></label>';
}
function lexB(x) {
  var c = x && x.lex;
  if (!c) return '';
  return (
    '<a class="lexb ' +
    (c.ok === 1 ? 'ok' : c.ok === 0 ? 'no' : '') +
    '" href="https://lex.uz/docs/111457" target="_blank" rel="noopener" title="' +
    esc(c.why || '') +
    '">' +
    (c.ok === 1 ? '✓' : c.ok === 0 ? '⚠' : '?') +
    ' JK ' +
    esc(c.m) +
    '-m.</a>'
  );
}
function wzRows() {
  var w = WZ,
    k = KIND[w.type],
    del = function (i) {
      return '<button class="ghost xb2" data-wdel="' + i + '" aria-label="O‘chirish">×</button>';
    };
  if (k == 'q')
    return w.items
      .map(function (x, i) {
        return (
          '<div class="cd gl wrow' +
          (x.lex && x.lex.ok === 0 ? ' lexbad' : '') +
          '"><div class="wrh"><b>' +
          (i + 1) +
          '</b>' +
          lexB(x) +
          imgBtn(i, x.im) +
          del(i) +
          '</div>' +
          (x.lex && x.lex.ok === 0 ? '<small class="lexw">⚠ ' + esc(x.lex.why) + '</small>' : '') +
          '<textarea data-wf="q" data-i="' +
          i +
          '" rows="2" placeholder="' +
          (QPH[w.type] || 'Savol matni') +
          '">' +
          esc(x.q) +
          '</textarea>' +
          x.o
            .map(function (o, j) {
              return (
                '<div class="wop"><button class="ghost ck' +
                (x.c == j ? ' on' : '') +
                '" data-wc="' +
                j +
                '" data-i="' +
                i +
                '" aria-pressed="' +
                (x.c == j) +
                '" aria-label="To‘g‘ri javob">' +
                (x.c == j ? '✓' : '') +
                '</button><input data-wf="o" data-i="' +
                i +
                '" data-j="' +
                j +
                '" value="' +
                esc(o) +
                '" placeholder="' +
                (w.type == 'bosh' && j == 0
                  ? 'To‘g‘ri so‘z'
                  : w.type == 'norma'
                    ? 'Chalg‘ituvchi so‘z (ixtiyoriy)'
                    : w.type == 'bahs'
                      ? 'Pozitsiya ' + String.fromCharCode(65 + j) + (j > 1 ? ' (ixtiyoriy)' : '')
                      : String.fromCharCode(65 + j) + ' javob') +
                '"></div>'
              );
            })
            .join('') +
          '<input data-wf="e" data-i="' +
          i +
          '" value="' +
          esc(x.e || '') +
          '" placeholder="Izoh (ixtiyoriy)"></div>'
        );
      })
      .join('');
  if (k == 'cat')
    return (
      '<div class="cd gl wrow"><b>' +
      (w.type == 'guruh' ? 'Guruhlar' : 'Toifalar') +
      '</b><div class="cats">' +
      w.cats
        .map(function (c, j) {
          return '<input data-wf="cat" data-j="' + j + '" value="' + esc(c) + '">';
        })
        .join('') +
      (w.cats.length < 4 ? '<button class="ghost" data-wcat aria-label="Toifa qo‘shish">+</button>' : '') +
      '</div></div>' +
      w.items
        .map(function (x, i) {
          return (
            '<div class="wline">' +
            imgBtn(i, x.im) +
            '<input data-wf="t" data-i="' +
            i +
            '" value="' +
            esc(x.t) +
            '" placeholder="Karta matni"><button class="ghost cyc" data-wcy="' +
            i +
            '">' +
            esc(w.cats[x.c] || '?') +
            '</button>' +
            del(i) +
            '</div>'
          );
        })
        .join('')
    );
  if (k == 'tf')
    return w.items
      .map(function (x, i) {
        return (
          lexB(x) +
          '<div class="wline wl2"><button class="ghost cyc tf' +
          x.c +
          '" data-wtf="' +
          i +
          '">' +
          (x.c ? '✓ To‘g‘ri' : '✗ Noto‘g‘ri') +
          '</button><input data-wf="t" data-i="' +
          i +
          '" value="' +
          esc(x.t) +
          '" placeholder="Tasdiq"><input data-wf="e" data-i="' +
          i +
          '" value="' +
          esc(x.e || '') +
          '" placeholder="Izoh" class="sm">' +
          del(i) +
          '</div>'
        );
      })
      .join('');
  if (k == 'ord')
    return (
      '<p class="sub2" style="margin-bottom:6px">' +
      (w.type == 'omad'
        ? 'Har qatorga bittadan: talaba ismi, mavzu yoki bob.'
        : 'To‘g‘ri tartibda yozing — o‘yinda aralashtiriladi.') +
      '</p>' +
      w.items
        .map(function (x, i) {
          return (
            '<div class="wline"><span class="n4">' +
            (i + 1) +
            '</span><input data-wf="t" data-i="' +
            i +
            '" value="' +
            esc(x.t) +
            '" placeholder="' +
            (i + 1) +
            '-qadam"><button class="ghost" data-wup="' +
            i +
            '" aria-label="Yuqoriga">↑</button>' +
            del(i) +
            '</div>'
          );
        })
        .join('')
    );
  if (k == 'word')
    return w.items
      .map(function (x, i) {
        return (
          '<div class="wline"><input data-wf="w" data-i="' +
          i +
          '" value="' +
          esc(x.w) +
          '" placeholder="So‘z (1 ta)" class="sm"><input data-wf="h" data-i="' +
          i +
          '" value="' +
          esc(x.h) +
          '" placeholder="' +
          (w.type == 'soz' ? 'Izoh (ixtiyoriy)' : 'Savol / ta’rif') +
          '">' +
          del(i) +
          '</div>'
        );
      })
      .join('');
  return w.pairs
    .map(function (p, i) {
      return (
        '<div class="wline"><input data-wf="pf" data-i="' +
        i +
        '" value="' +
        esc(p[0]) +
        '" placeholder="Atama" class="sm"><input data-wf="pb" data-i="' +
        i +
        '" value="' +
        esc(p[1]) +
        '" placeholder="Ta’rifi">' +
        del(i) +
        '</div>'
      );
    })
    .join('');
}
function prevHtml() {
  var w = WZ,
    k = KIND[w.type],
    g = wzGame(),
    c = w.set.col || (T[w.type] || T.quiz)[1],
    b = '';
  if (k == 'q') {
    var x = g.items && g.items[0];
    b = x
      ? (x.im ? '<img src="/api/ugm/' + x.im + '" alt="" class="pvimg">' : '') +
        '<div class="pvq">' +
        esc(x.q)
          .replace('___', '<u>&nbsp;?&nbsp;</u>')
          .replace(/\[[^\]]+\]/g, '<u>&nbsp;?&nbsp;</u>') +
        '</div><div class="pvo">' +
        x.o
          .map(function (o, j) {
            return '<span style="--k:' + KC4[j] + '">' + KL4[j] + ' ' + esc(o) + '</span>';
          })
          .join('') +
        '</div>'
      : '';
  } else if (k == 'cat')
    b =
      '<div class="pvc">' +
      (g.items && g.items[0] ? esc(g.items[0].t) : '') +
      '</div><div class="pvo">' +
      (g.cats || [])
        .map(function (c, j) {
          return '<span style="--k:' + KC4[j] + '">' + esc(c) + '</span>';
        })
        .join('') +
      '</div>';
  else if (k == 'tf')
    b =
      g.items && g.items[0]
        ? '<div class="pvc">' +
          esc(g.items[0].t) +
          '</div><div class="pvo"><span style="--k:#14A38B">✓ To‘g‘ri</span><span style="--k:#F2786B">✗ Noto‘g‘ri</span></div>'
        : '';
  else if (k == 'ord')
    b = (g.items || []).length
      ? '<div class="pvl">' +
        g.items
          .slice(0, 4)
          .map(function (x) {
            return '<span>⋮⋮ ' + esc(x.t) + '</span>';
          })
          .join('') +
        '</div>'
      : '';
  else if (k == 'word') {
    var x2 = g.items && g.items[0];
    b = x2
      ? '<div class="pvq">' +
        esc(x2.h || 'So‘zlarni toping') +
        '</div><div class="pvt">' +
        x2.w
          .toUpperCase()
          .split('')
          .map(function (ch) {
            return '<span>' + esc(w.type == 'kross' ? '' : ch) + '</span>';
          })
          .join('') +
        '</div>'
      : '';
  } else
    b = (g.pairs || []).length
      ? '<div class="pvo">' +
        g.pairs
          .slice(0, 4)
          .map(function (p) {
            return '<span>' + esc(p[0]) + '</span>';
          })
          .join('') +
        '</div>'
      : '';
  return (
    '<div class="pvw" style="--a:' +
    c +
    '"><small>' +
    esc(tl(w.type)) +
    ' · ' +
    esc(g.title || 'Nomsiz o‘yin') +
    '</small>' +
    (b || '<p class="sub2">Birinchi elementni to‘ldiring — ko‘rinish shu yerda chiqadi.</p>') +
    '</div>'
  );
}
function wzHtml() {
  var w = WZ;
  return (
    '<div class="bc" style="margin-bottom:10px"><a href="#/yarat" data-wback>O‘yin yaratish</a> / ' +
    esc(tl(w.type)) +
    '</div><div class="wzg"><div class="wmain"><input id="wtitle" class="wtt" value="' +
    esc(w.title) +
    '" placeholder="O‘yin nomi"><div class="acts2" style="margin:10px 0"><button class="ghost" data-wimp>📋 Matndan import</button><button class="ghost" data-wbankm>📚 Bankdan</button><button class="ghost" data-wai>✨ AI bilan</button></div><div id="wrows">' +
    wzRows() +
    '</div><button class="ghost" data-wadd>+ Qo‘shish</button></div>' +
    '<div class="wside"><div class="hd" style="margin-top:0"><h2 style="font-size:18px">Jonli ko‘rinish</h2><button class="ghost" style="min-height:34px" data-wplay>▶ Sinab ko‘rish</button></div><div id="wprev">' +
    prevHtml() +
    '</div>' +
    '<div class="cd gl"><h2 style="font-size:18px;margin-bottom:8px">Sozlamalar</h2><small class="sub2">Har savolga vaqt</small><div class="mdt">' +
    [
      [0, 'Odatiy'],
      [10, '10 s'],
      [20, '20 s'],
      [30, '30 s'],
      [60, '60 s'],
    ]
      .map(function (x) {
        return (
          '<button data-wset="tm" data-v="' + x[0] + '" aria-pressed="' + (w.set.tm == x[0]) + '">' + x[1] + '</button>'
        );
      })
      .join('') +
    '</div>' +
    '<small class="sub2">Urinishlar</small><div class="mdt">' +
    [
      [0, 'Cheksiz'],
      [1, '1 marta'],
      [3, '3 marta'],
    ]
      .map(function (x) {
        return (
          '<button data-wset="tr" data-v="' + x[0] + '" aria-pressed="' + (w.set.tr == x[0]) + '">' + x[1] + '</button>'
        );
      })
      .join('') +
    '</div>' +
    '<small class="sub2">Tartib</small><div class="mdt"><button data-wset="sh" data-v="1" aria-pressed="' +
    (w.set.sh !== 0) +
    '">Aralashtirish</button><button data-wset="sh" data-v="0" aria-pressed="' +
    (w.set.sh === 0) +
    '">Yozilgandek</button></div>' +
    '<small class="sub2">Rang</small><div class="sw">' +
    UCOLS.map(function (c) {
      return (
        '<button data-wset="col" data-v="' +
        c +
        '" aria-pressed="' +
        (w.set.col == c) +
        '" style="--c:' +
        (c || (T[w.type] || T.quiz)[1]) +
        '" aria-label="Rang ' +
        (c || 'odatiy') +
        '"></button>'
      );
    }).join('') +
    '</div></div>' +
    '<div class="cd gl"><button class="ghost" style="min-height:40px;margin-bottom:8px;width:100%" data-wpub aria-pressed="' +
    !!w.pub +
    '">' +
    (w.pub ? '✓ ' : '') +
    'Hamjamiyat katalogiga yuborish</button><p class="sub2" style="margin-bottom:10px">Katalogga admin tekshirgandan keyin chiqadi. Havola bilan esa darhol ulashiladi.</p><button class="pill" style="width:100%" data-wsave>Saqlash va ulashish</button><p class="sub2" id="werr" aria-live="polite" style="margin-top:8px"></p></div></div></div>'
  );
}
function wzSync() {
  var w = WZ;
  if (!w) return;
  var t = $('wtitle');
  if (t) w.title = t.value;
  [].forEach.call(document.querySelectorAll('[data-wf]'), function (x) {
    var f = x.dataset.wf,
      i = +x.dataset.i,
      j = +x.dataset.j,
      L = w.items;
    if (f == 'q') L[i].q = x.value;
    else if (f == 'o') L[i].o[j] = x.value;
    else if (f == 'e') L[i].e = x.value;
    else if (f == 't') L[i].t = x.value;
    else if (f == 'w') L[i].w = x.value;
    else if (f == 'h') L[i].h = x.value;
    else if (f == 'cat') w.cats[j] = x.value;
    else if (f == 'pf') w.pairs[i][0] = x.value;
    else if (f == 'pb') w.pairs[i][1] = x.value;
  });
}
function wzGame() {
  var w = WZ,
    k = KIND[w.type],
    g = { id: w.id || '', type: w.type, title: (w.title || '').trim(), pub: w.pub, set: w.set };
  if (k == 'q')
    g.items = w.items
      .map(function (x) {
        var keep = [],
          c = 0;
        x.o.forEach(function (s, j) {
          s = s.trim();
          if (s) {
            if (j == x.c) c = keep.length;
            keep.push(s);
          }
        });
        var r = { q: x.q.trim(), o: keep, c: c, e: (x.e || '').trim() };
        if (x.im) r.im = x.im;
        if (x.m) r.m = x.m;
        return r;
      })
      .filter(function (x) {
        return x.q;
      });
  else if (k == 'cat') {
    g.cats = w.cats
      .map(function (c) {
        return c.trim();
      })
      .filter(Boolean);
    g.items = w.items
      .filter(function (x) {
        return x.t.trim();
      })
      .map(function (x) {
        var r = { t: x.t.trim(), c: Math.min(x.c, g.cats.length - 1), e: '' };
        if (x.im) r.im = x.im;
        return r;
      });
  } else if (k == 'tf')
    g.items = w.items
      .filter(function (x) {
        return x.t.trim();
      })
      .map(function (x) {
        return { t: x.t.trim(), c: x.c, e: (x.e || '').trim() };
      });
  else if (k == 'ord')
    g.items = w.items
      .filter(function (x) {
        return x.t.trim();
      })
      .map(function (x) {
        return { t: x.t.trim() };
      });
  else if (k == 'word')
    g.items = w.items
      .filter(function (x) {
        return x.w.trim();
      })
      .map(function (x) {
        return { w: x.w.trim().replace(/\s+/g, ''), h: x.h.trim() };
      });
  else
    g.pairs = w.pairs
      .filter(function (p) {
        return p[0].trim() && p[1].trim();
      })
      .map(function (p) {
        return [p[0].trim(), p[1].trim()];
      });
  return g;
}
function prevUp() {
  var p = $('wprev');
  if (p) {
    wzSync();
    p.innerHTML = prevHtml();
  }
}
document.addEventListener('input', function (e) {
  if (e.target.closest && e.target.closest('[data-wf],#wtitle')) prevUp();
});
/* matndan import (110): bo'sh qator — yangi savol, * — to'g'ri javob; boshqa turlarda «a - b», «+ / -», «karta | toifa» */
var IMPH = {
  q: 'Savol matni\n*To‘g‘ri javob\nNoto‘g‘ri javob\nNoto‘g‘ri javob\nIzoh: ixtiyoriy\n\n(keyingi savol bo‘sh qatordan keyin)',
  cat: 'Karta matni | Toifa nomi',
  tf: '+ To‘g‘ri tasdiq\n- Noto‘g‘ri tasdiq',
  ord: '1-qadam\n2-qadam\n3-qadam',
  word: 'So‘z - savol yoki ta’rif',
  pair: 'Atama - ta’rifi',
};
function impParse(txt) {
  var w = WZ,
    k = KIND[w.type],
    L = txt.replace(/\r/g, '').split('\n'),
    out = [];
  if (k == 'q') {
    txt
      .replace(/\r/g, '')
      .split(/\n\s*\n/)
      .forEach(function (b) {
        var ls = b
          .split('\n')
          .map(function (s) {
            return s.trim();
          })
          .filter(Boolean);
        if (ls.length < 3) return;
        var x = { q: ls[0].replace(/^\d+[).]\s*/, ''), o: [], c: 0, e: '' };
        ls.slice(1).forEach(function (l) {
          if (/^izoh:/i.test(l)) {
            x.e = l.replace(/^izoh:\s*/i, '');
            return;
          }
          var s = l.replace(/^[A-Da-d][).]\s*/, '');
          if (/^\*/.test(s)) {
            x.c = x.o.length;
            s = s.slice(1).trim();
          }
          if (x.o.length < 4) x.o.push(s);
        });
        while (x.o.length < 4) x.o.push('');
        out.push(x);
      });
    return out;
  }
  L.forEach(function (l) {
    l = l.trim();
    if (!l) return;
    if (k == 'cat') {
      var p = l.split('|');
      if (p.length < 2) return;
      var cn = p[1].trim(),
        ci = w.cats.indexOf(cn);
      if (ci < 0 && w.cats.length < 4) {
        w.cats.push(cn);
        ci = w.cats.length - 1;
      }
      out.push({ t: p[0].trim(), c: Math.max(0, ci) });
    } else if (k == 'tf') out.push({ t: l.replace(/^[+-]\s*/, ''), c: /^-/.test(l) ? 0 : 1, e: '' });
    else if (k == 'ord') out.push({ t: l.replace(/^\d+[).]\s*/, '') });
    else {
      var m = l.split(/\s+[-–—]\s+|\t/);
      if (m.length < 2) return;
      out.push(
        k == 'word' ? { w: m[0].replace(/\s+/g, ''), h: m.slice(1).join(' - ') } : [m[0], m.slice(1).join(' - ')],
      );
    }
  });
  return out;
}
/* rasm: 640px gacha kichraytirib webp (110) */
function imgUp(file, cb) {
  var r = new FileReader();
  r.onload = function () {
    var im = new Image();
    im.onload = function () {
      var s = Math.min(1, 640 / Math.max(im.width, im.height)),
        c = document.createElement('canvas');
      c.width = Math.round(im.width * s);
      c.height = Math.round(im.height * s);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      var d = c.toDataURL('image/webp', 0.78);
      if (d.indexOf('data:image/webp') != 0) d = c.toDataURL('image/jpeg', 0.8);
      api({ a: 'web.ug.img', token: SES, data: d }).then(function (x) {
        if (x.ok) cb(x.id);
        else toast(x.err == 'img' ? 'Rasm juda katta.' : 'Rasm yuklanmadi.');
      });
    };
    im.src = r.result;
  };
  r.readAsDataURL(file);
}
document.addEventListener('change', function (e) {
  var t = e.target.closest && e.target.closest('[data-wimg]');
  if (!t || !t.files[0] || !WZ) return;
  wzSync();
  var i = +t.dataset.wimg;
  toast('Rasm yuklanmoqda…');
  imgUp(t.files[0], function (id) {
    WZ.items[i].im = id;
    $('wrows').innerHTML = wzRows();
    prevUp();
  });
});
V.yarat = function (a) {
  if (guest) return loginNeed();
  if (WZ) return wzHtml();
  if (!UMINE) mineLoad();
  var lim = WHO && WHO.lim && WHO.ug >= WHO.lim;
  return (
    '<div class="hd"><div><h2>O‘yin yaratish</h2><span class="sub2">' +
    NTUR +
    ' ta shablon · o‘zingiz yozing, matndan import qiling yoki bankdan oling</span></div><a href="#/creator">Studiya</a></div>' +
    (lim
      ? '<div class="cd gl prm"><div><b>Bepul tarifda 1 ta o‘yin.</b><span class="sub2"> Cheksiz yaratish — Premium. Yoki eski o‘yiningizni o‘chirib, yangisini yarating.</span></div><a class="pill" href="https://t.me/doyse_uz_bot?startapp=prem_doyse" target="_blank" rel="noopener">Premium</a></div>'
      : '') +
    '<div class="tpl12">' +
    UT.map(function (t) {
      return (
        '<button class="tp" data-wnew="' +
        t +
        '" style="--a:' +
        (T[t] || T.quiz)[1] +
        '"><i>' +
        (I[t] || '') +
        '</i><b>' +
        esc(tl(t)) +
        '</b><small>' +
        esc((T[t] || ['', '', ''])[2]) +
        '</small></button>'
      );
    }).join('') +
    '</div>' +
    '<div class="hd"><h2>Mening o‘yinlarim</h2></div>' +
    (!UMINE
      ? '<p class="sub2">Yuklanmoqda…</p>'
      : !UMINE.length
        ? '<div class="cd gl"><p class="sub2">Hali o‘yin yo‘q. Yuqoridan shablon tanlang.</p></div>'
        : UMINE.map(mineRow).join(''))
  );
};
V.my = function () {
  location.hash = '#/creator';
  return '';
};
/* ---------- Sinflar (Creator): 6 bo'lim (118–120) ---------- */
function tkLoad() {
  if (TKL || !SES) return;
  TKL = true;
  api({ a: 'web.tok', token: SES }).then(
    function (r) {
      if (!r.tok && r.err !== 'noteacher' && r.err !== 'auth') {
        TKL = false;
        setTimeout(function () {
          if (onR(/#\/sinf/)) route();
        }, 1500);
        return;
      }
      TK = r.tok ? r : { err: r.err };
      if (TK.groups && !SGR) SGR = TK.groups[0];
      if (onR(/#\/sinf/)) route();
    },
    function () {
      TKL = false;
      setTimeout(function () {
        if (onR(/#\/sinf/)) route();
      }, 1500);
    },
  );
} // vaqtinchalik xato — qayta so'raladi, faqat «ustoz emas» qotiriladi
function grLoad(g, force) {
  if (SDATA[g] && !force) return;
  SDATA[g] = {};
  Promise.all([
    tapi('qvz.list', { gr: g }),
    api({ a: 'web.gt.list', token: SES, gr: g }),
    tapi('hw.list', { gr: g, limit: 5 }),
    tapi('stud.list', { gr: g }),
    tapi('grp.link', { gr: g }),
  ]).then(function (r) {
    SDATA[g] = {
      q: r[0].list || [],
      gt: r[1].list || [],
      hw: r[2].list || [],
      st: r[3].list || [],
      link: r[4].url || '',
      ok: 1,
    };
    if (onR(/#\/sinf/)) route();
  });
}
var STABS = [
  ['topshiriq', 'Topshiriqlar'],
  ['talaba', 'Talabalar'],
  ['jurnal', 'Jurnal'],
  ['seminar', 'Seminar'],
  ['xabar', 'Xabar'],
  ['taklif', 'Taklif'],
];
function resBlock(rows, n0) {
  var bins = [0, 0, 0, 0, 0];
  rows.forEach(function (r) {
    var n = r.n || n0 || 1;
    bins[Math.min(4, Math.floor((r.best / n) * 5))]++;
  });
  return rows.length
    ? '<div class="rsb">' +
        bars(bins, function (i) {
          return i * 20 + '%+';
        }) +
        '<div class="tl">' +
        rows
          .slice(0, 10)
          .map(function (r, i) {
            return (
              '<div class="tr"><span class="n">' +
              (i + 1) +
              '</span>' +
              av(r.name) +
              '<div><b>' +
              esc(r.name) +
              '</b><small>' +
              r.tries +
              ' urinish</small></div><b>' +
              r.best +
              '/' +
              (r.n || n0) +
              '</b></div>'
            );
          })
          .join('') +
        '</div></div>'
    : '';
}
V.sinf = function (a) {
  if (guest) return loginNeed();
  if (!TK) {
    tkLoad();
    return '<div class="cd gl"><p class="sub2">Yuklanmoqda…</p></div>';
  }
  if (TK.err)
    return '<div class="hd"><div><h2>Sinflar</h2><span class="sub2">Ustozlar uchun</span></div></div><div class="cd gl" style="padding:32px"><h2 style="font-size:26px">Ustoz bo‘ling</h2><p class="sub2" style="margin:8px 0 18px">Ustoz sinf ochadi, vazifa beradi, jonli seminar o‘tadi va o‘z mashqini yaratadi. Arizani shu yerda qoldirasiz, admin tasdiqlaydi.</p><a class="pill" href="#/ustoz/ariza">Ariza qoldirish</a></div>';
  var g = SGR || TK.groups[0];
  grLoad(g);
  var d = SDATA[g] || {};
  var h =
    '<div class="hd"><div><h2>Sinflar</h2><span class="sub2"><span class="crb">Ustoz</span> ' +
    esc(TK.name) +
    ' · ' +
    TK.groups.length +
    ' guruh</span></div><a class="ghost" href="/panel" target="_blank" rel="noopener">To‘liq panel</a></div><div class="mdt" style="margin-bottom:10px">' +
    TK.groups
      .map(function (x) {
        return '<button data-sgr="' + esc(x) + '" aria-pressed="' + (x == g) + '">' + esc(x) + '</button>';
      })
      .join('') +
    '</div>' +
    '<div class="stabs" role="tablist">' +
    STABS.map(function (t) {
      return '<button role="tab" data-stab="' + t[0] + '" aria-selected="' + (STAB == t[0]) + '">' + t[1] + '</button>';
    }).join('') +
    '</div>';
  if (!d.ok) return h + '<div class="cd gl"><p class="sub2">Guruh ma’lumotlari yuklanmoqda…</p></div>';
  if (STAB == 'topshiriq') {
    var tasks = d.gt
      .map(function (t) {
        return {
          c: t.c,
          h:
            '<div class="cd gl tsk"><div class="tskh"><div><b>' +
            (I[t.type] || '') +
            ' ' +
            esc(t.title) +
            '</b><small>' +
            esc(tl(t.type)) +
            ' · ' +
            (t.until > Date.now() ? 'muddat: ' + dd(t.until) : 'yopilgan · ' + dd(t.until)) +
            ' · ' +
            t.rows.length +
            ' talaba</small></div><button class="ghost" data-gtdel="' +
            t.id +
            '">O‘chirish</button></div>' +
            resBlock(t.rows) +
            (t.hard && t.hard.length
              ? '<div class="hardq"><b>Ko‘p xato qilingan savollar</b>' +
                t.hard
                  .map(function (x) {
                    return '<div><span>' + esc(x.q) + '</span><em>' + x.k + ' ta</em></div>';
                  })
                  .join('') +
                '</div>'
              : '') +
            '</div>',
        };
      })
      .concat(
        d.q.map(function (it) {
          var rows = (it.rows || []).map(function (r) {
            return { name: r.name, best: r.best, n: r.n, tries: r.tries };
          });
          return {
            c: it.c,
            h:
              '<div class="cd gl tsk"><div class="tskh"><div><b>🎯 Darslik quizi · ' +
              it.ts.length +
              ' mavzu × ' +
              it.n +
              '</b><small>' +
              (it.until > Date.now() ? 'muddat: ' + dd(it.until) : 'yopilgan · ' + dd(it.until)) +
              ' · ' +
              rows.length +
              ' talaba</small></div><button class="ghost" data-qdel="' +
              esc(it.id) +
              '" data-g="' +
              esc(g) +
              '">O‘chirish</button></div>' +
              resBlock(rows, it.n * it.ts.length) +
              '</div>',
          };
        }),
      )
      .sort(function (x, y) {
        return y.c - x.c;
      });
    return (
      h +
      '<div class="acts2" style="margin-bottom:12px"><button class="pill" data-gtnew>+ O‘yin topshirig‘i</button><button class="ghost" data-qnew="' +
      esc(g) +
      '">+ Darslik quizi</button></div>' +
      (tasks.length
        ? tasks
            .map(function (x) {
              return x.h;
            })
            .join('')
        : '<div class="cd gl"><p class="sub2">Hali topshiriq yo‘q. Istalgan o‘yinni (o‘zingiznikini yoki katalogdagisini) muddat bilan bering — natija, taqsimot va qiyin savollar shu yerda.</p></div>') +
      '<div class="hd"><h2>Seminar vazifasi</h2><span class="sub2">Seminardan keyin · 10 savol</span></div>' +
      gmVazifa(g)
    );
  }
  if (STAB == 'talaba')
    return (
      h +
      '<div class="cd gl"><div class="tl">' +
      (d.st.length
        ? d.st
            .map(function (s, i) {
              var nm = s.canon || s.name;
              return (
                '<button class="tr trb" data-scard="' +
                esc(nm) +
                '"><span class="n">' +
                (i + 1) +
                '</span>' +
                av(nm) +
                '<div><b>' +
                esc(nm) +
                '</b></div><span class="sub2">›</span></button>'
              );
            })
            .join('')
        : '<p class="sub2">Guruhda hali talaba yo‘q. «Taklif» bo‘limidagi havolani yuboring.</p>') +
      '</div></div>'
    );
  if (STAB == 'jurnal') {
    if (!d.jr) {
      d.jr = {};
      tapi('att.journal', { gr: g }).then(function (r) {
        d.jr = r;
        route();
      });
      return h + '<p class="sub2">Jurnal yuklanmoqda…</p>';
    }
    var J = d.jr;
    if (!J.ok)
      return (
        h +
        (J.err
          ? '<div class="cd gl"><p class="sub2">Jurnal ochilmadi.</p></div>'
          : '<p class="sub2">Jurnal yuklanmoqda…</p>')
      );
    if (!J.dates.length)
      return h + '<div class="cd gl"><p class="sub2">Hali seminar o‘tkazilmagan — jurnal bo‘sh.</p></div>' + lvJr(g, d);
    return (
      h +
      '<div class="acts2" style="margin-bottom:10px"><button class="ghost" data-jcsv>⬇ Excel (CSV)</button></div><div class="cd gl jtab"><table><thead><tr><th>Talaba</th>' +
      J.dates
        .map(function (x) {
          return (
            '<th' +
            (x.lv || x.lec || x.task ? ' class="jlv" title="' + esc(x.mnom) + '"' : '') +
            '>' +
            esc(x.d.slice(5)) +
            (x.lv
              ? '<small>jonli</small>'
              : x.lec
                ? '<small>ma’ruza</small>'
                : x.task
                  ? '<small>' + esc(x.task) + '</small>'
                  : '') +
            '</th>'
          );
        })
        .join('') +
      '<th>%</th><th>O‘rt.</th></tr></thead><tbody>' +
      J.rows
        .map(function (r) {
          return (
            '<tr><td>' +
            esc(r.name) +
            '</td>' +
            r.cells
              .map(function (c) {
                return '<td class="' + (c.p ? 'p' : 'a') + '">' + (c.p ? (c.s != null ? c.s : '✓') : '—') + '</td>';
              })
              .join('') +
            '<td>' +
            (r.rate == null ? '' : r.rate) +
            '</td><td>' +
            (r.avg == null ? '' : r.avg) +
            '</td></tr>'
          );
        })
        .join('') +
      '</tbody></table></div>' +
      lvJr(g, d)
    );
  }
  if (STAB == 'seminar')
    return (
      h +
      '<div class="cd gl" style="padding:28px"><h2 style="font-size:24px">Seminar o‘tkazish</h2><p class="sub2" style="margin:8px 0 16px">Jonli doska: konstruktor, rejalar, QR bilan kirish va jamoalar. Doska yangi oynada ochiladi.</p><div class="acts2"><a class="pill" href="/doska" target="_blank" rel="noopener">Doskani ochish</a><a class="ghost" href="/panel" target="_blank" rel="noopener">Rejalar (panel)</a></div><p class="sub2" style="margin-top:14px">Istalgan o‘yinni Kahoot kabi jonli o‘tkazish ham mumkin: o‘yin sahifasida «Jonli o‘tkazish».</p></div>'
    );
  if (STAB == 'xabar')
    return (
      h +
      '<div class="cd gl"><h2 style="font-size:20px;margin-bottom:6px">Guruhga xabar (' +
      esc(g) +
      ')</h2><p class="sub2" style="margin-bottom:10px">Avval sizga sinov xabari boradi, keyin guruhga yuborasiz.</p><textarea id="bctx" rows="5" style="width:100%" placeholder="Xabar matni"></textarea><div class="acts2" style="margin-top:10px"><button class="ghost" data-bctest>1. Menga sinov</button><button class="pill" data-bcsend disabled>2. Guruhga yuborish</button></div><p class="sub2" id="bcst" aria-live="polite"></p></div>'
    );
  qrIn('tqr', d.link);
  return (
    h +
    '<div class="cd gl"><h2 style="font-size:20px;margin-bottom:6px">Guruhga taklif</h2><p class="sub2" style="margin-bottom:10px">Talaba havolani bossa yoki QR ni skanerlasa, Telegram ilovasida ' +
    esc(g) +
    ' guruhiga qo‘shiladi.</p><div class="shr"><div class="qrb" id="tqr"></div><div style="flex:1;display:grid;gap:8px;min-width:0"><input readonly value="' +
    esc(d.link) +
    '"><button class="ghost" style="min-height:40px" data-copy="' +
    esc(d.link) +
    '">Havolani nusxalash</button></div></div></div>'
  );
};
function cardModal(nm) {
  mdl('<h3>' + esc(nm) + '</h3><p class="sub2" id="scb">Yuklanmoqda…</p>');
  tapi('stud.card', { gr: SGR, name: nm }).then(function (r) {
    var b = $('scb');
    if (!b) return;
    if (!r.ok) {
      b.textContent = 'Karta ochilmadi.';
      return;
    }
    var s = r.sum || {},
      p = r.practice || {},
      q = r.quiz || {};
    b.outerHTML =
      '<div class="kpis sm">' +
      [
        [s.rate == null ? '—' : s.rate + '%', 'davomat'],
        [s.semAvg == null ? '—' : s.semAvg, 'seminar o‘rt.'],
        [p.days || 0, 'faol kun'],
        [p.n ? Math.round((p.ok / p.n) * 100) + '%' : '—', 'mashq aniqligi'],
        [p.xp || 0, 'XP'],
        [q.n ? q.ok + '/' + q.n : '—', 'quiz'],
      ]
        .map(function (x) {
          return '<div class="cd gl"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>';
        })
        .join('') +
      '</div>' +
      ((r.seminars || []).length
        ? '<b style="display:block;margin:12px 0 6px">Seminarlar</b><div class="tl">' +
          r.seminars
            .slice(0, 8)
            .map(function (x) {
              return (
                '<div class="tr"><span class="n">' +
                (x.p ? '✓' : '—') +
                '</span><div><b>' +
                esc(x.mnom || x.d) +
                '</b><small>' +
                esc(x.d) +
                '</small></div><b>' +
                (x.score == null ? '' : x.score) +
                '</b></div>'
              );
            })
            .join('') +
          '</div>'
        : '') +
      '<p class="sub2" style="margin-top:10px">To‘liq karta — <a href="/panel" target="_blank" rel="noopener">panelda</a>.</p>';
  });
}
function dayPick() {
  return (
    '<b style="display:block;margin:12px 0 6px">Muddat</b><div class="mdt" id="qd">' +
    [1, 3, 7, 14]
      .map(function (n, i) {
        return '<button data-qd="' + n + '" aria-pressed="' + (i == 1) + '">' + n + ' kun</button>';
      })
      .join('') +
    '</div>'
  );
}
function qNew(g) {
  var tops = TP.filter(function (t) {
    return t.fan == 'jh';
  });
  mdl(
    '<h3>Darslik quizi · ' +
      esc(g) +
      '</h3><p class="sub2">Darslik bankidan. Talabalar Telegram ilovasida bajaradi, natija Sinflarda.</p><b style="display:block;margin:12px 0 6px">Mavzular (10 tagacha)</b><div class="mdt" id="qts" style="max-height:220px;overflow:auto">' +
      tops
        .map(function (t) {
          return '<button data-qt="' + esc(t.t) + '" aria-pressed="false">' + esc(t.title) + '</button>';
        })
        .join('') +
      '</div>' +
      '<b style="display:block;margin:12px 0 6px">Har mavzudan savol</b><div class="mdt" id="qn">' +
      [10, 20, 30]
        .map(function (n, i) {
          return '<button data-qn="' + n + '" aria-pressed="' + (i == 0) + '">' + n + '</button>';
        })
        .join('') +
      '</div>' +
      dayPick() +
      '<div class="acts2" style="margin-top:16px"><button class="pill" data-qsave="' +
      esc(g) +
      '">Topshiriq berish</button><button class="ghost" data-x>Bekor</button></div><p class="sub2" id="qerr" aria-live="polite"></p>',
  );
}
function gtModal(gid) {
  var L = (UMINE || []).map(function (x) {
    return ['u-' + x.id, x.title, x.type];
  });
  if (!UMINE) mineLoad();
  mdl(
    '<h3>O‘yin topshirig‘i</h3><p class="sub2">O‘zingizning yoki katalogdagi o‘yin. Natija Sinflarda: taqsimot va qiyin savollar.</p><b style="display:block;margin:12px 0 6px">Guruh</b><div class="mdt" id="gtg">' +
      ((TK && TK.groups) || [])
        .map(function (x, i) {
          return (
            '<button data-gtg="' + esc(x) + '" aria-pressed="' + (SGR ? x == SGR : i == 0) + '">' + esc(x) + '</button>'
          );
        })
        .join('') +
      '</div>' +
      '<b style="display:block;margin:12px 0 6px">O‘yin</b><input id="gtq" placeholder="Qidirish: mavzu yoki nom" style="width:100%;margin-bottom:6px"><div class="mdt" id="gtl" style="max-height:220px;overflow:auto">' +
      gtList(L, gid, '') +
      '</div>' +
      dayPick() +
      '<div class="acts2" style="margin-top:16px"><button class="pill" data-gtsave>Topshiriq berish</button><button class="ghost" data-x>Bekor</button></div><p class="sub2" id="gterr" aria-live="polite"></p>',
  );
  setTimeout(function () {
    var q = $('gtq');
    if (q)
      q.oninput = function () {
        $('gtl').innerHTML = gtList(L, gid, q.value.toLowerCase());
      };
  }, 0);
}
function gtList(L, gid, q) {
  var all = L.concat(
    D.map(function (g) {
      return [g.id, g.title, g.type];
    }),
  );
  if (
    gid &&
    !all.some(function (x) {
      return x[0] == gid;
    })
  ) {
    var u = UG[gid.slice(2)];
    all.unshift([gid, u ? u.title : 'Tanlangan o‘yin', u ? u.type : 'quiz']);
  }
  return all
    .filter(function (x) {
      return x[0] == gid || !q || x[1].toLowerCase().indexOf(q) >= 0;
    })
    .slice(0, 60)
    .map(function (x) {
      return (
        '<button data-gtpick="' +
        esc(x[0]) +
        '" aria-pressed="' +
        (x[0] == gid) +
        '">' +
        esc(tl(x[2])) +
        ' · ' +
        esc(x[1]) +
        '</button>'
      );
    })
    .join('');
}
/* ---------- jonli xona (112): xost ekrani + o'yinchi telefoni, 1,5 s so'rov ---------- */
var LV = null,
  LVT = null;
V.live = function (a) {
  var code = (a[1] || '').replace(/\D/g, '');
  if (!code) {
    location.replace('#/dars');
    return '';
  } // 14.11: kodsiz /live cheksiz «ulanmoqda» edi — PIN formasiga
  if (!LV || LV.code != code) LV = { code: code, host: sget('lh_' + code) ? 1 : 0, pid: sget('lp_' + code) };
  clearInterval(LVT);
  LVT = setInterval(liveTick, 1500);
  setTimeout(liveTick, 0); // lh_: Mini App ochgan xona (o3mini.js) — sayt pleyerida xost
  return '<div id="lvw" class="lvw"><p class="sub2">Xonaga ulanmoqda…</p></div>';
};
function lopt(o, j, cls, btn) {
  return btn
    ? '<button style="--k:' +
        KC4[j] +
        '" class="' +
        cls +
        '" data-lans="' +
        j +
        '">' +
        KL4[j] +
        ' ' +
        esc(o) +
        '</button>'
    : '<span style="--k:' + KC4[j] + '" class="' + cls + '">' + KL4[j] + ' ' + esc(o) + '</span>';
}
function lvPts(s) {
  return s.q.pts ? ' · ' + String(s.q.pts).replace(/\B(?=(\d{3})+$)/g, ' ') + ' ball' : '';
}
// krossvord: ta'rif ostida harf kataklari; o'yinchi so'zni yozadi (javob ochilganda kataklar to'ladi)
function lvWord(s, canA) {
  var w = s.q.w || '',
    h = '<div class="lvw2">';
  for (var i = 0; i < s.q.len; i++) h += '<i>' + esc(w[i] || '') + '</i>';
  return (
    h +
    '</div>' +
    (canA
      ? '<div class="lvin"><input id="lword" maxlength="24" autocomplete="off" autocapitalize="characters" placeholder="' +
        s.q.len +
        ' harf"><button class="pill" data-lword>Yuborish</button></div>'
      : '')
  );
}
function lvSend() {
  var i = $('lword');
  if (!i || !i.value.trim()) return;
  api({ a: 'live.ans', code: LV.code, pid: LV.pid, w: i.value }).then(function (r) {
    if (r.no) {
      toast('Noto‘g‘ri — yana urinib ko‘ring');
      i.select();
    } else {
      $('lvw').dataset.k = '';
      liveTick();
    }
  });
}
document.addEventListener('click', function (e) {
  if (e.target.closest('[data-lword]')) lvSend();
});
document.addEventListener('keydown', function (e) {
  if (e.key == 'Enter' && e.target.id == 'lword') lvSend();
});
function liveTick() {
  if (!onR(/#\/live\//)) {
    clearInterval(LVT);
    return;
  }
  var L = LV;
  api({
    a: 'live.state',
    code: L.code,
    pid: L.pid || undefined,
    host: L.host || undefined,
    token: L.host ? SES : undefined,
  }).then(function (s) {
    var w = $('lvw');
    if (!w) return;
    if (!s.ok && s.err != 'code') return;
    if (s.mode === 'chain' && (L.host || L.pid)) return zjTick(s, w, L);
    if (!s.ok) {
      w.innerHTML = '<div class="cd gl"><h2>Xona topilmadi</h2><p class="sub2">Kodni tekshiring.</p></div>';
      clearInterval(LVT);
      return;
    }
    var left = Math.max(0, Math.round((s.ends - Date.now()) / 1000)),
      key =
        s.ph +
        '|' +
        s.i +
        '|' +
        JSON.stringify(s.board || '') +
        '|' +
        JSON.stringify(s.me || '') +
        '|' +
        (s.ph == 'q' ? left : '');
    if (w.dataset.k == key) return;
    w.dataset.k = key;
    var url = 'https://doyse.uz/#/live/' + L.code,
      brd = function (n) {
        return (s.board || [])
          .slice(0, n)
          .map(function (r, i) {
            return (
              '<div class="tr"><span class="n">' +
              (i + 1) +
              '</span>' +
              av(r.n) +
              '<div><b>' +
              esc(r.n) +
              '</b></div><b>' +
              r.s +
              '</b></div>'
            );
          })
          .join('');
      };
    if (L.host) {
      var hh =
        '<div class="lvh"><div><small class="sub2">Jonli xona</small><h1>' +
        esc(s.title) +
        '</h1></div><div class="lvc"><span>Kod</span><b>' +
        L.code +
        '</b></div></div>';
      if (s.ph == 'lobby') {
        w.innerHTML =
          hh +
          '<div class="g2"><div class="cd gl"><h2 style="font-size:20px">doyse.uz → Jonli → kod yoki QR</h2><div class="qrb" id="lqr2" style="margin-top:10px"></div>' +
          lvGrNote(s) +
          '</div><div class="cd gl"><h2 style="font-size:20px">O‘yinchilar (' +
          (s.board || []).length +
          ')</h2><div class="tl">' +
          brd(30) +
          '</div></div></div><button class="pill" data-lnext style="margin-top:14px">Boshlash ▶</button>';
        qrIn('lqr2', url);
        return;
      }
      if (s.ph == 'end') {
        w.innerHTML =
          hh +
          shEnd(s) +
          (window.STU_BACK
            ? '<p style="text-align:center;margin:18px 0"><a class="stu-b stu-lg" href="' +
              window.STU_BACK +
              '">Darsga qaytish</a></p>'
            : '');
        clearInterval(LVT);
        return;
      } // 14.11: ustoz paneli darsidan ochilgan nazorat xonasi
      w.innerHTML =
        hh +
        '<div class="cd gl lvq"><small>' +
        (s.i + 1) +
        ' / ' +
        s.n +
        (s.ph == 'q' ? ' · ⏱ ' + left + ' s' : '') +
        lvPts(s) +
        '</small><h2>' +
        esc(s.q.q) +
        '</h2>' +
        (s.q.o
          ? '<div class="lvo">' +
            s.q.o
              .map(function (o, j) {
                return lopt(o, j, s.ph == 'rev' ? (j == s.q.c ? 'ok' : 'dim') : '', 0);
              })
              .join('') +
            '</div>'
          : lvWord(s, 0)) +
        (s.ph == 'rev' && s.q.e ? '<p class="sub2" style="margin-top:10px">' + esc(s.q.e) + '</p>' : '') +
        '</div>' +
        shBoard(s) +
        '<button class="pill" data-lnext style="margin-top:14px">' +
        (s.ph == 'q' ? 'Javobni ochish' : s.i + 1 < s.n ? 'Keyingi savol ▶' : 'Yakunlash') +
        '</button>';
      return;
    }
    if (!L.pid && lvKnown() && !L.auto) {
      L.auto = 1;
      clearInterval(LVT);
      lvJoin(L.code).then(function (r) {
        if (!r.ok) liveTick();
      });
      return;
    } // tanilgan talaba (sayt yoki Mini App sessiyasi) — tugmasiz kiradi
    if (!L.pid) {
      w.innerHTML =
        '<div class="cd gl lvwait"><h2>' +
        esc(s.title) +
        '</h2><p class="sub2" style="margin:6px 0 12px">Xonaga qo‘shilish</p>' +
        (lvKnown() ? '' : '<input id="lname" placeholder="Ism-familiyangiz" style="width:100%;margin-bottom:10px">') +
        '<button class="pill" data-lin="' +
        L.code +
        '">Qo‘shilish</button></div>';
      clearInterval(LVT);
      return;
    }
    if (s.ph == 'lobby') {
      w.innerHTML =
        '<div class="cd gl lvwait"><h2>Siz xonadasiz ✓</h2><p class="sub2">Ustoz boshlashini kuting…</p><b>' +
        (s.board || []).length +
        ' o‘yinchi</b></div>';
      return;
    }
    if (s.ph == 'end') {
      w.innerHTML = shBye(s);
      clearInterval(LVT);
      return;
    }
    var mine = s.me && s.me.a,
      canA = mine == null && s.ph == 'q',
      old = $('lword'),
      val = old ? old.value : '',
      foc = old && document.activeElement === old; // har soniyada qayta chiziladi — yozilayotgan so'z saqlanadi
    w.innerHTML =
      '<div class="cd gl lvq"><small>' +
      (s.i + 1) +
      ' / ' +
      s.n +
      (s.ph == 'q' ? ' · ⏱ ' + left + ' s' : '') +
      lvPts(s) +
      ' · ' +
      ((s.me && s.me.s) || 0) +
      ' ball</small><h2>' +
      esc(s.q.q) +
      '</h2>' +
      (s.q.o
        ? '<div class="lvo">' +
          s.q.o
            .map(function (o, j) {
              return lopt(
                o,
                j,
                s.ph == 'rev'
                  ? j == s.q.c
                    ? 'ok'
                    : j == mine
                      ? 'no'
                      : 'dim'
                  : shCut(s, j)
                    ? 'cut'
                    : mine == j
                      ? 'sel'
                      : '',
                canA,
              );
            })
            .join('') +
          '</div>' +
          (canA ? shPuBar(s) : '')
        : lvWord(s, canA)) +
      (s.ph == 'rev'
        ? '<p class="sub2" style="margin-top:10px">' +
          ((s.q.o ? mine == s.q.c : mine != null) ? '✓ To‘g‘ri!' : '✗ Noto‘g‘ri.') +
          ' ' +
          esc(s.q.e || '') +
          shGift(s) +
          '</p>'
        : mine != null
          ? '<p class="sub2" style="margin-top:10px">Javob qabul qilindi.</p>'
          : '') +
      '</div>';
    var nw = $('lword');
    if (nw) {
      nw.value = val;
      if (foc) nw.focus();
    }
  });
}
/* ---------- mavzu videosi: umumiy + guruh Creator videolari; Creator video ustida savol yozadi (121, 122) ---------- */
var _lp = null,
  YTP = null,
  YTT = null,
  VREC = null,
  YTR = null;
// 15.11: mavzu sahifasi v19 dan beri yangi tuzilmada (section.kn19) — video bloki eski «Notes» sarlavhasi bo'lmasa Notes bo'limidan oldin qo'yiladi
var vIns = function (h, x) {
  var NT = '<div class="hd"><h2>Notes</h2>',
    KN = '<section class="kn19">';
  return h.indexOf(NT) >= 0
    ? h.replace(NT, x + NT)
    : h.replace(KN, '<section class="kn19 vds">' + x + '</section>' + KN);
};
// 15.11: v19.js dagi lessonPage blok ichida e'lon qilingan va shu o'rashni bosib ketardi — o'rash butun to'plam yuklangach qo'yiladi
Promise.resolve().then(function () {
  _lp = lessonPage;
  lessonPage = function (k) {
    var h = _lp(k);
    if (!VID) {
      fetch('/api?action=video')
        .then(function (r) {
          return r.json();
        })
        .then(function (x) {
          VID = x.v || {};
          route();
        })
        .catch(function () {
          VID = {};
        });
      return h;
    }
    if (SES && !VIDM) {
      VIDM = {};
      api({ a: 'web.vid.my', token: SES }).then(function (r) {
        VIDM = r.v || {};
        if (VIDM[k]) route();
      });
    }
    var v = (VIDM && VIDM[k]) || VID[k],
      cr = WHO && WHO.creator,
      add = cr
        ? '<button class="ghost" style="min-height:36px" data-vadd="' + esc(k) + '">+ Video qo‘shish</button>'
        : '';
    if (!v)
      return add
        ? vIns(
            h,
            '<div class="hd"><h2>Video dars</h2>' +
              add +
              '</div><div class="cd gl"><p class="sub2">Bu mavzuga hali video yo‘q.</p></div>',
          )
        : h;
    setTimeout(function () {
      vidInit(v, k);
    }, 0);
    return vIns(
      h,
      '<div class="hd"><h2>Video dars</h2><span class="sub2">' +
        (v.qs.length ? v.qs.length + ' ta savol video ichida' : '') +
        (v.by ? ' · ' + esc(v.by) : '') +
        '</span>' +
        add +
        (cr && v.id
          ? '<button class="ghost" style="min-height:36px" data-vstat="' + esc(v.id) + '">Natijalar</button>'
          : '') +
        '</div><div class="cd gl vbox"><div class="v169"><div id="ytp"></div></div><div id="vq" class="vq" hidden></div></div>',
    );
  };
});
function ytReady(cb) {
  if (window.YT && YT.Player) return cb();
  var prev = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = function () {
    prev && prev();
    cb();
  };
  if (!document.getElementById('ytapi')) {
    var s = document.createElement('script');
    s.id = 'ytapi';
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(s);
  }
}
// 15.11 (12-poll, 9-savol): javobsiz savoldan oldinga o'tib bo'lmaydi — o'tkazilsa nuqtaga qaytadi; javob va qayergacha ko'rilgani serverga (yengil.mjs web.vid.ans)
var vMs = function (a) {
  a = Math.round(a);
  return Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0');
};
function vAns(ref, i, ok, t) {
  if (SES) api({ a: 'web.vid.ans', token: SES, v: ref, i: i, ok: ok ? 1 : 0, t: Math.round(t) });
}
function vidInit(v, k) {
  clearInterval(YTT);
  var ref = v.id ? 'c_' + v.id : 'k_' + k;
  ytReady(function () {
    var el = $('ytp');
    if (!el || el.tagName != 'DIV') return;
    var done = {},
      open = -1,
      mx = 0,
      sent = 0,
      P = (YTP = new YT.Player(el, {
        host: 'https://www.youtube-nocookie.com',
        videoId: v.yt,
        width: '100%',
        height: '100%',
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onReady: function () {
            if (YTP !== P) return;
            clearInterval(YTT);
            YTT = setInterval(function () {
              if (!$('ytp') || YTP !== P) {
                clearInterval(YTT);
                return;
              }
              var t = P.getCurrentTime();
              if (open >= 0) {
                if (P.getPlayerState() == 1) P.pauseVideo();
                return;
              }
              for (var i = 0; i < v.qs.length; i++)
                if (!done[i]) {
                  var q = v.qs[i],
                    n = i;
                  if (t >= q.at) {
                    if (t > q.at + 2) P.seekTo(q.at, true);
                    P.pauseVideo();
                    open = n;
                    vidQ(q, function (ok) {
                      done[n] = 1;
                      open = -1;
                      vAns(ref, n, ok, Math.max(mx, q.at));
                    });
                  }
                  break;
                }
              if (open < 0 && t > mx) mx = t;
              if (open < 0 && ((sent === 0 && t > 1) || mx - sent >= 20)) {
                sent = mx;
                vAns(ref, null, 0, mx);
              }
            }, 500);
          },
        },
      }));
  });
}
function vidQ(q, cb) {
  var d = $('vq'),
    pw = $('ytp') && $('ytp').parentNode;
  if (!d) return;
  if (pw && innerWidth > 560) {
    if (d.parentNode !== pw) {
      pw.style.position = 'relative';
      pw.appendChild(d);
    }
  } else if (pw && d.previousElementSibling !== pw) pw.after(d);
  var A3 = window.O3Art;
  d.hidden = false;
  d.className = 'vq vq-sud';
  d.innerHTML =
    (A3 ? '<div class="vq-bg w-court"><div class="o3bg">' + A3.bg('court') + '</div></div>' : '') +
    '<div class="vqi"><div class="vq-hd">' +
    (window.XD ? XD('oylayapti', 76) : '') +
    '<div><small>Sud majlisi to‘xtatildi · ' +
    vMs(q.at) +
    '</small><h3>' +
    esc(q.q) +
    '</h3></div>' +
    (A3 ? '<span class="vq-gv">' + A3.prop.gavel() + '</span>' : '') +
    '</div><div class="lvo">' +
    q.o
      .map(function (o, j) {
        return '<button data-vj="' + j + '" style="--k:' + KC4[j % 4] + '">' + KL4[j % 4] + ' ' + esc(o) + '</button>';
      })
      .join('') +
    '</div><p class="sub2" id="vqe"></p></div>';
  d.onclick = function (e) {
    var b = e.target.closest('[data-vj]');
    if (!b || b.disabled) return;
    var j = +b.dataset.vj,
      ok = j == q.c,
      g = d.querySelector('.vq-gv');
    [].forEach.call(d.querySelectorAll('[data-vj]'), function (x, i) {
      x.disabled = true;
      x.classList.add(i == q.c ? 'ok' : i == j ? 'no' : 'dim');
    });
    if (g) g.classList.add('hit');
    var hd = d.querySelector('.vq-hd svg.xd');
    if (hd && window.XD) hd.outerHTML = XD(ok ? 'togri' : 'hechqisi', 76);
    $('vqe').textContent = (ok ? '✓ To‘g‘ri — majlis davom etadi. ' : '✗ To‘g‘ri javob belgilandi. ') + (q.e || '');
    setTimeout(function () {
      d.hidden = true;
      cb && cb(ok);
      YTP && YTP.playVideo();
    }, 2600);
  };
}
function vidRec(k) {
  VREC = { key: k, yt: '', qs: [], title: (TPK[k] || {}).title || '' };
  mdl(
    '<h3>Video qo‘shish · ' +
      esc(VREC.title) +
      '</h3><p class="sub2">YouTube havolasini qo‘ying («ro‘yxatda yo‘q» video ham bo‘ladi).</p><div style="display:flex;gap:8px;margin:10px 0"><input id="vyt" placeholder="https://youtu.be/…" style="flex:1;min-width:0"><button class="pill" data-vload>Yuklash</button></div><div class="v169" style="border-radius:12px;overflow:hidden;background:#000"><div id="ytrec"></div></div>' +
      '<div class="acts2" style="margin:10px 0"><button class="ghost" data-vmark disabled>⏸ Shu yerda savol</button></div><div id="vform"></div><div id="vlist"></div><button class="ghost" style="min-height:40px;margin-top:8px" data-vpub aria-pressed="false">Umumiy katalogga yuborish (admin tasdig‘i)</button><div class="acts2" style="margin-top:12px"><button class="pill" data-vsave>Saqlash</button><button class="ghost" data-x>Bekor</button></div><p class="sub2" id="verr" aria-live="polite"></p>',
  );
}
function vlistHtml() {
  return VREC.qs
    .map(function (q, i) {
      return (
        '<div class="ch fdr"><span class="n4">' +
        Math.floor(q.at / 60) +
        ':' +
        String(q.at % 60).padStart(2, '0') +
        '</span><div><b>' +
        esc(q.q) +
        '</b><small>' +
        esc(q.o[q.c]) +
        '</small></div><button class="ghost" data-vqrm="' +
        i +
        '" aria-label="O‘chirish">×</button></div>'
      );
    })
    .join('');
}
/* ---------- bosish hodisalari ---------- */
document.addEventListener(
  'click',
  function (e) {
    var t = e.target.closest(
      '[data-orate],[data-sgr],[data-stab],[data-scard],[data-jcsv],[data-bctest],[data-bcsend],[data-qnew],[data-qt],[data-qn],[data-qd],[data-qsave],[data-qdel],[data-gtnew],[data-gtgame],[data-gtg],[data-gtpick],[data-gtsave],[data-gtdel],[data-live],[data-lnext],[data-lin],[data-ljoin],[data-lans],[data-wnew],[data-wadd],[data-wdel],[data-wc],[data-wcy],[data-wtf],[data-wup],[data-wcat],[data-wset],[data-wimrm],[data-wimp],[data-wimpgo],[data-wbankm],[data-wbank],[data-wai],[data-wpub],[data-wsave],[data-wplay],[data-wback],[data-wedit],[data-wrm],[data-uplay],[data-vadd],[data-vload],[data-vmark],[data-vqadd],[data-vqrm],[data-vpub],[data-vsave]',
    );
    if (!t || t.disabled) return;
    var d = t.dataset;
    e.stopPropagation();
    if (d.orate) {
      if (guest) {
        login(1);
        return;
      }
      var oid = d.oid;
      paintStars(oid, +d.orate);
      api({ a: 'web.rate', token: SES, id: oid, v: +d.orate }).then(function (r) {
        if (r.ok) {
          MYR[oid] = r.my;
          var l = $('orl');
          if (l) l.textContent = 'Rahmat! O‘rtacha ★ ' + r.r + ' (' + r.k + ' baho)';
          else toast('Rahmat!');
          JNL = 0;
          jnLoad();
          if (oid.indexOf('u-') == 0) delete UG[oid.slice(2)];
        }
      });
      return;
    }
    if (d.sgr) {
      SGR = d.sgr;
      route();
      return;
    }
    if (d.stab) {
      STAB = d.stab;
      route();
      return;
    }
    if (d.scard) {
      cardModal(d.scard);
      return;
    }
    if (d.jcsv != null) {
      var J = SDATA[SGR].jr,
        rows = [
          ['Talaba'].concat(
            J.dates.map(function (x) {
              return x.d + (x.lv ? ' jonli' : x.lec ? ' ma’ruza' : x.task ? ' ' + x.task : '');
            }),
            ['Davomat %', 'O‘rtacha'],
          ),
        ].concat(
          J.rows.map(function (r) {
            return [r.name].concat(
              r.cells.map(function (c) {
                return c.p ? (c.s != null ? c.s : '+') : '-';
              }),
              [r.rate == null ? '' : r.rate, r.avg == null ? '' : r.avg],
            );
          }),
        );
      var csv =
          '\ufeff' +
          rows
            .map(function (r) {
              return r
                .map(function (v) {
                  return '"' + String(v).replace(/"/g, '""') + '"';
                })
                .join(';');
            })
            .join('\n'),
        a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      a.download = 'jurnal-' + SGR + '.csv';
      a.click();
      return;
    }
    if (d.bctest != null || d.bcsend != null) {
      var tx = $('bctx').value.trim(),
        st = $('bcst');
      if (!tx) {
        st.textContent = 'Matn yozing.';
        return;
      }
      t.disabled = true;
      tapi(d.bctest != null ? 'bc.test' : 'bc.send', { aud: 'gr', gr: SGR, text: tx }).then(function (r) {
        t.disabled = false;
        if (d.bctest != null) {
          if (r.ok) {
            st.textContent = 'Sinov xabari Telegramingizga yuborildi. Tekshirib, guruhga yuboring.';
            document.querySelector('[data-bcsend]').disabled = false;
          } else
            st.textContent = r.err == 'noadmin' ? 'Telegram akkauntingiz ulanmagan.' : 'Yuborilmadi (' + r.err + ').';
        } else
          st.textContent = r.ok
            ? '✓ Guruhga yuborildi.'
            : r.err == 'notest'
              ? 'Avval o‘zingizga sinov yuboring.'
              : 'Yuborilmadi (' + r.err + ').';
      });
      return;
    }
    if (d.qnew) {
      qNew(d.qnew);
      return;
    }
    if (d.qt != null || d.qn || d.qd || d.gtg || d.gtpick) {
      var multi = d.qt != null;
      if (!multi)
        [].forEach.call(t.parentNode.children, function (x) {
          x.setAttribute('aria-pressed', 'false');
        });
      var on = t.getAttribute('aria-pressed') != 'true';
      if (multi && on && document.querySelectorAll('#qts [aria-pressed=true]').length >= 10) return;
      t.setAttribute('aria-pressed', multi ? String(on) : 'true');
      return;
    }
    if (d.qsave) {
      var ts = [].map.call(document.querySelectorAll('#qts [aria-pressed=true]'), function (x) {
          return x.dataset.qt;
        }),
        n = +document.querySelector('#qn [aria-pressed=true]').dataset.qn,
        dy = +document.querySelector('#qd [aria-pressed=true]').dataset.qd;
      if (!ts.length) {
        $('qerr').textContent = 'Kamida 1 ta mavzu tanlang.';
        return;
      }
      t.disabled = true;
      tapi('qvz.new', { gr: d.qsave, ts: ts, n: n, until: Date.now() + dy * 864e5 }).then(function (r) {
        t.disabled = false;
        if (!r.ok) {
          $('qerr').textContent = r.err == 'ts' ? 'Bu mavzular darslik bankida yo‘q.' : 'Saqlanmadi (' + r.err + ').';
          return;
        }
        closeAll();
        toast('Topshiriq berildi');
        grLoad(d.qsave, 1);
      });
      return;
    }
    if (d.qdel) {
      uiAsk('Topshiriq o‘chirilsinmi?', { ok: 'O‘chirish', danger: 1 }).then(function (y) {
        if (y)
          tapi('qvz.del', { gr: d.g, id: d.qdel }).then(function () {
            grLoad(d.g, 1);
          });
      });
      return;
    }
    if (d.gtnew != null) {
      gtModal('');
      return;
    }
    if (d.gtgame) {
      if (!TK) {
        tkLoad();
        var gg0 = d.gtgame,
          tw = setInterval(function () {
            if (TK) {
              clearInterval(tw);
              if (TK.groups) gtModal(gg0);
              else toast('Topshiriq berish ustozlar uchun.');
            }
          }, 200);
      } else gtModal(d.gtgame);
      return;
    }
    if (d.gtsave != null) {
      var gg = document.querySelector('#gtg [aria-pressed=true]'),
        gp = document.querySelector('#gtl [aria-pressed=true]'),
        dy2 = +document.querySelector('#qd [aria-pressed=true]').dataset.qd;
      if (!gg || !gp) {
        $('gterr').textContent = 'Guruh va o‘yinni tanlang.';
        return;
      }
      t.disabled = true;
      api({
        a: 'web.gt.new',
        token: SES,
        gr: gg.dataset.gtg,
        gid: gp.dataset.gtpick,
        until: Date.now() + dy2 * 864e5,
      }).then(function (r) {
        t.disabled = false;
        if (!r.ok) {
          $('gterr').textContent = 'Saqlanmadi (' + r.err + ').';
          return;
        }
        closeAll();
        toast('Topshiriq berildi');
        SGR = gg.dataset.gtg;
        STAB = 'topshiriq';
        grLoad(SGR, 1);
        location.hash = '#/sinf';
      });
      return;
    }
    if (d.gtdel) {
      uiAsk('Topshiriq o‘chirilsinmi?', { ok: 'O‘chirish', danger: 1 }).then(function (y) {
        if (y)
          api({ a: 'web.gt.del', token: SES, gr: SGR, id: d.gtdel }).then(function () {
            grLoad(SGR, 1);
          });
      });
      return;
    }
    if (d.lnext != null) {
      t.disabled = true;
      api({ a: 'web.live.next', token: SES, code: LV.code }).then(function () {
        $('lvw').dataset.k = '';
        liveTick();
      });
      return;
    }
    if (d.ljoin != null) {
      var c = ($('lcode').value || '').replace(/\D/g, '');
      if (c.length != 6) {
        toast('6 xonali kodni kiriting');
        return;
      }
      location.hash = '#/live/' + c;
      return;
    }
    if (d.lin) {
      lvJoin(d.lin, $('lname') && $('lname').value);
      return;
    }
    if (d.lans != null) {
      [].forEach.call(t.parentNode.children, function (x) {
        x.disabled = true;
      });
      t.classList.add('sel');
      api({ a: 'live.ans', code: LV.code, pid: LV.pid, j: +d.lans }).then(function (r) {
        if (r.again) {
          toast('Ikkinchi imkon ishladi — yana urinib ko‘ring.');
          $('lvw').dataset.k = '';
          liveTick();
        }
      });
      return;
    }
    if (d.wnew) {
      if (WHO && WHO.lim && WHO.ug >= WHO.lim) {
        mdl(
          '<h3>Cheksiz yaratish — Premium</h3><p class="sub2" style="margin:8px 0 14px">Bepul tarifda 1 ta o‘yin yaratiladi. Premium bilan cheksiz o‘yin va boshqa imkoniyatlar. Yoki eski o‘yiningizni o‘chirib, yangisini yarating.</p><div class="acts2"><a class="pill" href="https://t.me/doyse_uz_bot?startapp=prem_doyse" target="_blank" rel="noopener">Premium olish</a><a class="ghost" href="#/creator">Mening o‘yinlarim</a></div>',
        );
        return;
      }
      wzNew(d.wnew);
      route();
      scrollTo(0, 0);
      return;
    }
    if (d.wback != null) {
      e.preventDefault();
      WZ = null;
      UMINE = null;
      route();
      return;
    }
    if (d.wedit) {
      ugGet(d.wedit, function (g) {
        if (!g.ok) return;
        var k = KIND[g.type];
        WZ = {
          id: d.wedit,
          type: g.type,
          title: g.title,
          pub: g.st == 'ok' || g.st == 'wait' ? 1 : 0,
          set: g.set || { tm: 0, sh: 1, tr: 0, col: '' },
          cats: g.cats || ['To‘g‘ri', 'Noto‘g‘ri'],
          pairs: (g.pairs || []).map(function (p) {
            return p.slice();
          }),
          items: (g.items || []).map(function (y) {
            if (k == 'q') {
              var o = y.o.slice();
              while (o.length < 4) o.push('');
              return { q: y.q, o: o, c: y.c, e: y.e || '', im: y.im };
            }
            return JSON.parse(JSON.stringify(y));
          }),
        };
        if (location.hash == '#/yarat') route();
        else location.hash = '#/yarat';
      });
      return;
    }
    if (d.wrm) {
      uiAsk('O‘yin o‘chirilsinmi? Havola ishlamay qoladi.', { ok: 'O‘chirish', danger: 1 }).then(function (y) {
        if (y)
          api({ a: 'web.ug.del', token: SES, id: d.wrm }).then(function () {
            delete UG[d.wrm];
            UMINE = null;
            whoLoad();
            route();
          });
      });
      return;
    }
    if (d.uplay) {
      var g2 = UG[d.uplay];
      if (g2 && g2.ok) playUg(g2);
      return;
    }
    if (d.vadd) {
      vidRec(d.vadd);
      return;
    }
    if (d.vload != null) {
      var m = ($('vyt').value || '').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
      if (!m) {
        $('verr').textContent = 'YouTube havolasi noto‘g‘ri.';
        return;
      }
      VREC.yt = m[1];
      ytReady(function () {
        if (YTR && YTR.destroy) YTR.destroy();
        YTR = new YT.Player('ytrec', {
          host: 'https://www.youtube-nocookie.com',
          videoId: VREC.yt,
          width: '100%',
          height: '100%',
          playerVars: { rel: 0, playsinline: 1 },
        });
        document.querySelector('[data-vmark]').disabled = false;
      });
      return;
    }
    if (d.vmark != null) {
      var at = Math.round(YTR && YTR.getCurrentTime ? YTR.getCurrentTime() : 0);
      YTR && YTR.pauseVideo && YTR.pauseVideo();
      $('vform').innerHTML =
        '<div class="cd gl wrow"><b>' +
        Math.floor(at / 60) +
        ':' +
        String(at % 60).padStart(2, '0') +
        ' dagi savol</b><textarea id="vqq" rows="2" placeholder="Savol"></textarea>' +
        (TPK[VREC.key]
          ? '<div class="vbank" id="vqb"><small class="sub2">Mavzu bankidan tanlang yoki o‘zingiz yozing</small></div>'
          : '') +
        [0, 1, 2, 3]
          .map(function (j) {
            return (
              '<div class="wop"><span class="n4">' +
              String.fromCharCode(65 + j) +
              '</span><input id="vqo' +
              j +
              '" placeholder="' +
              (j == 0 ? 'To‘g‘ri javob' : 'Noto‘g‘ri javob') +
              '"></div>'
            );
          })
          .join('') +
        '<input id="vqe2" placeholder="Izoh (ixtiyoriy)"><button class="pill" data-vqadd="' +
        at +
        '" style="margin-top:6px">Savolni qo‘shish</button></div>';
      vBank();
      return;
    }
    if (d.vqadd) {
      var o = [0, 1, 2, 3]
          .map(function (j) {
            return $('vqo' + j).value.trim();
          })
          .filter(Boolean),
        qq = $('vqq').value.trim();
      if (!qq || o.length < 2) {
        $('verr').textContent = 'Savol va kamida 2 javob kerak.';
        return;
      }
      VREC.qs.push({ at: +d.vqadd, q: qq, o: o, c: 0, e: $('vqe2').value.trim() });
      VREC.qs.sort(function (x, y) {
        return x.at - y.at;
      });
      $('vform').innerHTML = '';
      $('vlist').innerHTML = vlistHtml();
      YTR && YTR.playVideo && YTR.playVideo();
      return;
    }
    if (d.vqrm != null) {
      VREC.qs.splice(+d.vqrm, 1);
      $('vlist').innerHTML = vlistHtml();
      return;
    }
    if (d.vpub != null) {
      var on2 = t.getAttribute('aria-pressed') != 'true';
      t.setAttribute('aria-pressed', String(on2));
      t.textContent = (on2 ? '✓ ' : '') + 'Umumiy katalogga yuborish (admin tasdig‘i)';
      return;
    }
    if (d.vsave != null) {
      if (!VREC.yt) {
        $('verr').textContent = 'Avval videoni yuklang.';
        return;
      }
      t.disabled = true;
      api({
        a: 'web.vid.save',
        token: SES,
        key: VREC.key,
        yt: VREC.yt,
        title: VREC.title,
        qs: VREC.qs,
        pub: document.querySelector('[data-vpub]').getAttribute('aria-pressed') == 'true' ? 1 : 0,
      }).then(function (r) {
        t.disabled = false;
        if (!r.ok) {
          $('verr').textContent =
            r.err == 'noteacher' ? 'Video qo‘shish ustozlar uchun.' : 'Saqlanmadi (' + r.err + ').';
          return;
        }
        closeAll();
        toast('Video saqlandi — guruhlaringiz talabalari ko‘radi');
        VIDM = null;
        route();
      });
      return;
    }
    wzSync();
    var w = WZ;
    if (!w) return;
    var k = KIND[w.type],
      LST = k == 'pair' ? w.pairs : w.items;
    if (d.wadd != null) {
      LST.push(blank(k));
      $('wrows').innerHTML = wzRows();
      prevUp();
      return;
    }
    if (d.wdel != null) {
      LST.splice(+d.wdel, 1);
      $('wrows').innerHTML = wzRows();
      prevUp();
      return;
    }
    if (d.wc != null) {
      w.items[+d.i].c = +d.wc;
      $('wrows').innerHTML = wzRows();
      prevUp();
      return;
    }
    if (d.wcy != null) {
      var it = w.items[+d.wcy];
      it.c = (it.c + 1) % w.cats.length;
      $('wrows').innerHTML = wzRows();
      prevUp();
      return;
    }
    if (d.wtf != null) {
      var it2 = w.items[+d.wtf];
      it2.c = it2.c ? 0 : 1;
      $('wrows').innerHTML = wzRows();
      prevUp();
      return;
    }
    if (d.wup != null) {
      var i = +d.wup;
      if (i > 0) {
        var tmp = w.items[i - 1];
        w.items[i - 1] = w.items[i];
        w.items[i] = tmp;
        $('wrows').innerHTML = wzRows();
        prevUp();
      }
      return;
    }
    if (d.wcat != null) {
      w.cats.push(w.type == 'guruh' ? w.cats.length + 1 + '-guruh' : 'Toifa ' + (w.cats.length + 1));
      $('wrows').innerHTML = wzRows();
      prevUp();
      return;
    }
    if (d.wimrm != null) {
      delete w.items[+d.wimrm].im;
      $('wrows').innerHTML = wzRows();
      prevUp();
      return;
    }
    if (d.wset) {
      w.set[d.wset] = d.wset == 'col' ? d.v : +d.v;
      route();
      return;
    }
    if (d.wpub != null) {
      w.pub = w.pub ? 0 : 1;
      route();
      return;
    }
    if (d.wimp != null) {
      mdl(
        '<h3>Matndan import · ' +
          esc(tl(w.type)) +
          '</h3><p class="sub2">Word yoki matndan nusxa olib qo‘ying. Namuna:</p><pre class="impx">' +
          esc(IMPH[k]) +
          '</pre><textarea id="imptx" rows="10" style="width:100%"></textarea><div class="acts2" style="margin-top:10px"><button class="pill" data-wimpgo>Qo‘shish</button><button class="ghost" data-x>Bekor</button></div><p class="sub2" id="imperr"></p>',
      );
      return;
    }
    if (d.wimpgo != null) {
      var got = impParse($('imptx').value);
      if (!got.length) {
        $('imperr').textContent = 'Hech narsa topilmadi — namunadagi formatni tekshiring.';
        return;
      }
      var keep = LST.filter(function (x) {
        return k == 'pair' ? x[0] : x.q || x.t || x.w;
      });
      if (k == 'pair') w.pairs = keep.concat(got);
      else w.items = keep.concat(got);
      closeAll();
      route();
      toast(got.length + ' ta qo‘shildi');
      return;
    }
    if (d.wbankm != null) {
      mdl(
        '<h3>Bankdan to‘ldirish</h3><p class="sub2">Mavzuni tanlang — tayyor material qo‘shiladi, keyin tahrirlaysiz.</p><div class="mdt" style="max-height:340px;overflow:auto;margin-top:10px">' +
          TP.slice(0, 120)
            .map(function (t) {
              return (
                '<button data-wbank="' +
                esc(t.k) +
                '">' +
                esc(FANS[t.fan] ? FANS[t.fan][0] + ' · ' : '') +
                esc(t.title) +
                '</button>'
              );
            })
            .join('') +
          '</div>',
      );
      return;
    }
    if (d.wbank) {
      var tp = TPK[d.wbank];
      if (!tp) return;
      var pick = function (ty) {
          return tp.games.filter(function (x) {
            return x.type == ty;
          })[0];
        },
        src = k == 'cat' ? pick('tasnif') : k == 'pair' || k == 'word' ? pick('xotira') : pick('quiz');
      src = src || tp.games[0];
      closeAll();
      fetch('/api?action=oyin&id=' + src.id)
        .then(function (r) {
          return r.json();
        })
        .then(function (x) {
          if (!x.ok) return;
          if (!w.title) w.title = x.title;
          var add = [];
          if (x.items && x.type == 'quiz')
            x.items.forEach(function (y) {
              var o = y.o.slice(0, 4);
              if (k == 'q') {
                if (w.type == 'bosh') return;
                while (o.length < 4) o.push('');
                add.push({ q: y.q, o: o, c: y.c, e: y.e || '' });
              } else if (k == 'tf') {
                var wr = (y.c + 1) % y.o.length,
                  tru = Math.random() < 0.5;
                add.push({
                  t: y.q.replace(/\?\s*$/, '') + ' — ' + (tru ? y.o[y.c] : y.o[wr]),
                  c: tru ? 1 : 0,
                  e: y.e || '',
                });
              }
            });
          if (x.items && x.type == 'tasnif' && k == 'cat') {
            w.cats = x.cats.slice(0, 4);
            x.items.forEach(function (y) {
              add.push({ t: y.t, c: y.c });
            });
          }
          if (x.pairs)
            x.pairs.forEach(function (p) {
              if (k == 'pair') add.push([p[0], p[1]]);
              else if (k == 'word') {
                var wd = p[0].split(/\s+/)[0].replace(/[^A-Za-zʻʼ‘’'-]/g, '');
                if (wd.length >= 3 && wd.length <= 12) add.push({ w: wd, h: p[1] });
              }
            });
          if (!add.length) {
            toast('Bu mavzuda shu tur uchun tayyor material yo‘q — matndan import qiling');
            return;
          }
          var keep = LST.filter(function (y) {
            return k == 'pair' ? y[0] : y.q || y.t || y.w;
          });
          if (k == 'pair') w.pairs = keep.concat(add);
          else w.items = keep.concat(add);
          route();
          toast(add.length + ' ta qo‘shildi — tahrirlang');
        });
      return;
    }
    if (d.wai != null) {
      aiModal();
      return;
    }
    if (d.wsave != null) {
      var gm = wzGame();
      t.disabled = true;
      api({ a: 'web.ug.save', token: SES, g: gm }).then(function (r) {
        t.disabled = false;
        if (!r.ok) {
          $('werr').textContent =
            {
              title: 'Nomini yozing (kamida 3 harf).',
              limit: 'Bepul tarifda 1 ta o‘yin. Premium yoki eskisini o‘chiring.',
              type: 'Shablon noto‘g‘ri.',
              own: 'Bu o‘yin sizniki emas.',
            }[r.err] ||
            {
              q:
                w.type == 'bosh'
                  ? 'Kamida 3 ta gap: har birida ___ va 2+ javob.'
                  : 'Kamida 3 ta savol: matn va 2+ javob.',
              cat: 'Kamida 2 toifa va 4 karta.',
              tf: 'Kamida 3 ta tasdiq.',
              ord: 'Kamida 3 ta qadam.',
              word:
                w.type == 'soz'
                  ? '4–10 ta so‘z (12 harfgacha).'
                  : 'Kamida ' + (w.type == 'anagram' ? 3 : 4) + ' ta so‘z va savol.',
              pair: 'Kamida 3 ta juftlik.',
            }[k];
          return;
        }
        delete UG[r.id];
        STAT = {};
        WZ = null;
        UMINE = null;
        whoLoad();
        location.hash = '#/u/' + r.id;
        toast(
          r.st == 'wait' ? 'Saqlandi. Katalogga admin tekshiruvidan keyin chiqadi.' : 'Saqlandi. Havolani ulashing!',
        );
      });
      return;
    }
    if (d.wplay != null) {
      var pg = wzGame();
      pg.id = 'u-preview';
      pg.fan = 'u';
      pg.t = '';
      pg.n = 0;
      if (!((pg.items && pg.items.length) || (pg.pairs && pg.pairs.length))) {
        toast('Avval elementlarni to‘ldiring');
        return;
      }
      playUg(pg);
      return;
    }
  },
  true,
);
document.addEventListener(
  'click',
  function (e) {
    if (e.target.closest('[data-logout]')) {
      TK = null;
      TKL = false;
      SDATA = {};
      UMINE = null;
      WZ = null;
      WHO = null;
      GTMY = null;
      VIDM = null;
    }
  },
  true,
);
/* ---------- Sinflar: Guruh boshqaruvi va Vazifa (Mini App «Guruhim», «Vazifa» — 144) ---------- */
STABS.splice(1, 1, ['guruh', 'Guruh']);
STABS[0][1] = 'Vazifa'; // 12.11 28-poll: bitta «Vazifa» tabi — topshiriq, darslik quizi va seminar vazifasi birga
var GM = {},
  GMR = [];
function gmRI(x) {
  GMR.push(x);
  return GMR.length - 1;
}
function gmLoad(g, force) {
  if (GM[g] && !force) return;
  GM[g] = {};
  Promise.all([
    tapi('mem.list', { gr: g }),
    tapi('sub.list', { gr: g }),
    tapi('act.inactive', { gr: g }),
    tapi('mem.orph', { gr: g }),
  ]).then(function (r) {
    GM[g] = { m: r[0], p: r[1], ia: r[2], or: r[3], ok: 1 };
    if (onR(/#\/sinf/)) route();
  });
}
function gmRow(x, extra) {
  return (
    '<div class="tr"><span class="n">' +
    av(x.name) +
    '</span><div><b>' +
    esc(x.name) +
    '</b>' +
    (x.sub ? '<small>' + x.sub + '</small>' : '') +
    '</div>' +
    (extra || '') +
    '</div>'
  );
}
function gmGuruh(g) {
  gmLoad(g);
  var d = GM[g] || {};
  if (!d.ok) return '<div class="cd gl"><p class="sub2">Guruh yuklanmoqda…</p></div>';
  GMR = [];
  var m = d.m || {},
    teams = m.teams || [],
    none = m.none || [],
    Q = (m.jreq || [])
      .map(function (x) {
        return Object.assign({ j: 1 }, x);
      })
      .concat(
        (m.req || []).filter(function (x) {
          return x.from === g;
        }),
      ),
    n =
      teams.reduce(function (a, t) {
        return a + t.n;
      }, 0) + none.length,
    h = '';
  if (Q.length)
    h +=
      '<div class="cd gl tsk gmq"><div class="tskh"><div><b>📨 So‘rovlar (' +
      Q.length +
      ')</b><small>Havola orqali kirmoqchi yoki guruh almashtirmoqchi</small></div></div><div class="tl">' +
      Q.map(function (x) {
        var i = gmRI(x);
        return gmRow(
          { name: x.name, sub: x.j ? 'havola orqali · jurnalda yo‘q' : esc(x.to) + ' guruhiga o‘tmoqchi' },
          '<div class="acts3"><button class="pill" style="min-height:34px" data-gmreq="' +
            i +
            '" data-ok="1">Qabul</button><button class="ghost" data-gmreq="' +
            i +
            '" data-ok="0">Rad</button></div>',
        );
      }).join('') +
      '</div></div>';
  h +=
    '<div class="hd"><h2 style="font-size:20px">Jamoalar</h2><span class="sub2">' +
    n +
    ' talaba · ' +
    teams.length +
    ' jamoa' +
    (m.tmax ? ' · ' + m.tmax + ' tagacha' : '') +
    '</span></div>';
  h +=
    teams.length || none.length
      ? '<div class="gmteams">' +
        teams
          .map(function (t) {
            return (
              '<div class="cd gl"><b>' +
              esc(t.t) +
              '</b><small class="sub2"> · ' +
              t.n +
              (m.tmax ? '/' + m.tmax : '') +
              ' a’zo' +
              (t.full ? ' · to‘ldi' : '') +
              '</small><div class="tl" style="margin-top:6px">' +
              t.list
                .map(function (x) {
                  return (
                    '<button class="tr trb" data-gmmem="' +
                    gmRI(Object.assign({ team: t.t }, x)) +
                    '"><span class="n">' +
                    av(x.name) +
                    '</span><div><b>' +
                    esc(x.name) +
                    '</b></div><span class="sub2">›</span></button>'
                  );
                })
                .join('') +
              '</div></div>'
            );
          })
          .join('') +
        (none.length
          ? '<div class="cd gl"><b>Jamoa tanlamagan</b><small class="sub2"> · ' +
            none.length +
            '</small><div class="tl" style="margin-top:6px">' +
            none
              .map(function (x) {
                return (
                  '<button class="tr trb" data-gmmem="' +
                  gmRI(Object.assign({ team: '' }, x)) +
                  '"><span class="n">' +
                  av(x.name) +
                  '</span><div><b>' +
                  esc(x.name) +
                  '</b></div><span class="sub2">›</span></button>'
                );
              })
              .join('') +
            '</div></div>'
          : '') +
        '</div>'
      : '<div class="cd gl"><p class="sub2">Hali a’zo yo‘q — «Taklif» bo‘limidagi havola yoki QR ni yuboring.</p></div>';
  var or = (d.or && d.or.list) || [];
  if (or.length)
    h +=
      '<div class="hd"><h2 style="font-size:20px">Jurnalda bor, ro‘yxatda yo‘q</h2><span class="sub2">' +
      or.length +
      ' kishi</span></div><div class="cd gl"><div class="tl">' +
      or
        .map(function (x) {
          var i = gmRI(x);
          return gmRow(
            {
              name: x.name,
              sub: !x.tg
                ? 'botga kirmagan — taklif havolasini yuboring'
                : x.gr
                  ? esc(x.gr) + ' guruhida'
                  : 'botda bor · guruhsiz',
            },
            x.tg && !x.gr
              ? '<button class="ghost" style="min-height:34px" data-gmorph="' + i + '">+ Qo‘shish</button>'
              : '',
          );
        })
        .join('') +
      '</div></div>';
  var ia = (d.ia && d.ia.list) || [];
  if (ia.length)
    h +=
      '<div class="hd"><h2 style="font-size:20px">Faol bo‘lmaganlar</h2><span class="sub2">' +
      ia.length +
      ' kishi</span></div><div class="cd gl"><div class="tl">' +
      ia
        .map(function (x) {
          var i = gmRI({ gr: g, name: x.name, k: 'r' });
          return gmRow(
            {
              name: x.name,
              sub: [x.missed2 ? 'oxirgi 2 seminarga kelmagan' : '', x.idle7 ? (x.idle || 7) + ' kun kirmagan' : '']
                .filter(Boolean)
                .join(' · '),
            },
            x.tg ? '<button class="ghost" style="min-height:34px" data-gmnudge="' + i + '">🔔 Eslatish</button>' : '',
          );
        })
        .join('') +
      '</div></div>';
  var now = Date.now(),
    PL = ((d.p && d.p.list) || []).filter(function (x) {
      return x.until > now - 3 * 864e5;
    });
  if (PL.length)
    h +=
      '<div class="hd"><h2 style="font-size:20px">⭐ Premium</h2><span class="sub2">' +
      PL.length +
      '</span></div><div class="cd gl"><div class="tl">' +
      PL.slice(0, 40)
        .map(function (x) {
          var dl = Math.ceil((x.until - now) / 864e5);
          return gmRow(
            { name: x.name, sub: (x.src === 'trial' ? 'sinov · ' : '') + dd(x.until) + ' gacha' },
            '<span class="stb ' +
              (dl <= 0 ? 'n' : dl <= 3 ? 'w' : 'o') +
              '">' +
              (dl <= 0 ? 'tugagan' : dl + ' kun') +
              '</span>',
          );
        })
        .join('') +
      '</div></div>';
  h +=
    '<div class="hd"><h2 style="font-size:20px">Talabani qidirish</h2></div><div class="cd gl"><input id="gmq" placeholder="Ism yoki familiya (kamida 2 harf)" style="width:100%"><div class="tl" id="gmqr" style="margin-top:8px"></div></div>';
  setTimeout(function () {
    var q = $('gmq');
    if (q)
      q.oninput = function () {
        clearTimeout(q.t);
        q.t = setTimeout(function () {
          var v = q.value.trim(),
            o = $('gmqr');
          if (v.length < 2) {
            o.innerHTML = '';
            return;
          }
          tapi('stud.find', { gr: g, q: v }).then(function (r) {
            o.innerHTML =
              ((r && r.list) || [])
                .slice(0, 12)
                .map(function (x) {
                  return (
                    '<button class="tr trb" data-scard="' +
                    esc(x.name) +
                    '"><span class="n">' +
                    av(x.name) +
                    '</span><div><b>' +
                    esc(x.name) +
                    '</b><small>' +
                    esc(x.gr || '') +
                    '</small></div><span class="sub2">›</span></button>'
                  );
                })
                .join('') || '<p class="sub2">Topilmadi</p>';
          });
        }, 400);
      };
  }, 0);
  return h;
}
function gmMemModal(i) {
  var x = GMR[i],
    g = SGR,
    m = (GM[g] || {}).m || {};
  mdl(
    '<h3>' +
      esc(x.name) +
      '</h3><p class="sub2">' +
      esc(g) +
      (x.team ? ' · ' + esc(x.team) : ' · jamoasiz') +
      '</p><b style="display:block;margin:12px 0 6px">Jamoaga o‘tkazish</b><div class="mdt">' +
      (m.teams || [])
        .map(function (t) {
          return (
            '<button data-gmteam="' +
            i +
            '" data-t="' +
            esc(t.t) +
            '" aria-pressed="' +
            (t.t === x.team) +
            '">' +
            esc(t.t) +
            ' · ' +
            t.n +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      '<div class="acts2" style="margin-top:14px"><button class="ghost" data-scard="' +
      esc(x.name) +
      '">Profil kartasi</button><button class="ghost" data-gmnudge="' +
      gmRI({ gr: g, name: x.name, k: 'p' }) +
      '">👏 Maqtash</button><button class="ghost gmdanger" data-gmkick="' +
      i +
      '">Guruhdan chiqarish</button></div>',
  );
}
var NUDGE_ERR = {
  quiet: 'Tunda (22:00–08:00) eslatma yuborilmaydi — ertalab qayta urinib ko‘ring.',
  often: 'Bu talabaga yaqinda xabar yuborilgan — keyinroq.',
  nf: 'Talaba botda topilmadi.',
  text: 'Matn yozing.',
};
function gmNudge(i) {
  var x = GMR[i];
  mdl(
    '<h3>' +
      (x.k === 'p' ? '👏 Maqtash' : '🔔 Eslatish') +
      ' · ' +
      esc(x.name) +
      '</h3><p class="sub2">Shaxsiy xabar bot orqali boradi. Matnni tahrirlashingiz mumkin.</p><textarea id="ndT" rows="5" maxlength="700" style="width:100%;margin-top:8px" placeholder="Matn tayyorlanmoqda…"></textarea><div class="acts2" style="margin-top:10px"><button class="pill" data-gmnsend="' +
      i +
      '">Yuborish</button><button class="ghost" data-x>Bekor</button></div><p class="sub2" id="ndE"></p>',
  );
  tapi('stud.nudge', { gr: x.gr, name: x.name, k: x.k, dry: 1, topic: x.topic }).then(function (r) {
    var t = $('ndT');
    if (!t) return;
    if (r && r.ok) t.value = r.text;
    else {
      t.placeholder = 'Matnni o‘zingiz yozing';
      $('ndE').textContent = NUDGE_ERR[r && r.err] || '';
    }
  });
}
/* Vazifa: yakunlangan seminardan uyga vazifa (hw.make) + joriy vazifalar */
var VZ = {},
  VZO = {};
function vzLoad(g, force) {
  if (VZ[g] && !force) return;
  VZ[g] = {};
  Promise.all([tapi('hw.list', { gr: g, limit: 8 }), tapi('arch.list', { slim: 1 })]).then(function (r) {
    VZ[g] = { hw: r[0], ar: r[1], ok: 1 };
    if (onR(/#\/sinf/)) route();
  });
}
function gmVazifa(g) {
  vzLoad(g);
  var d = VZ[g] || {};
  if (!d.ok) return '<div class="cd gl"><p class="sub2">Yuklanmoqda…</p></div>';
  var ar = ((d.ar && d.ar.list) || [])
      .filter(function (x) {
        return x.gr === g && (x.mid || x.m);
      })
      .slice(0, 6),
    L = (d.hw && d.hw.list) || [];
  var h =
    '<div class="cd gl"><h2 style="font-size:20px;margin-bottom:6px">Yangi seminar vazifasi</h2><p class="sub2" style="margin-bottom:8px">Yakunlangan seminar mavzusi bo‘yicha: talabaning xatolari + 10 ta savol, muddat 3 kun. Talabalar Telegram ilovasida bajaradi.</p>' +
    (ar.length
      ? '<div class="mdt" id="vzS">' +
        ar
          .map(function (x, i) {
            return (
              '<button data-vzpick="' +
              esc(x.id) +
              '" aria-pressed="' +
              (i == 0) +
              '">' +
              dd(x.ts) +
              ' · ' +
              esc(String(x.mnom || x.mid || x.m).slice(0, 40)) +
              '</button>'
            );
          })
          .join('') +
        '</div><button class="pill" style="margin-top:10px" data-vzmake>Vazifa berish</button>'
      : '<p class="sub2">Bu guruhda yakunlangan seminar hali yo‘q.</p>') +
    '</div>';
  h +=
    '<div class="hd"><h2 style="font-size:20px">Joriy vazifalar</h2></div>' +
    (L.length
      ? L.map(function (x, i) {
          var p = x.n ? Math.round((x.nd * 100) / x.n) : 0,
            op = VZO[x.id];
          return (
            '<div class="cd gl tsk"><div class="tskh"><div><b>' +
            esc(x.mnom || 'Seminar') +
            '</b><small>' +
            (x.open ? 'Muddat: ' + dd(x.due) : 'Yopilgan · ' + dd(x.due)) +
            ' · ' +
            x.nd +
            '/' +
            x.n +
            ' bajardi</small></div><button class="ghost" data-vzopen="' +
            esc(x.id) +
            '">' +
            (op ? 'Yopish ▴' : 'Ro‘yxat ▾') +
            '</button></div><div class="gmbar" style="margin:10px 0"><i style="width:' +
            p +
            '%"></i></div>' +
            (op
              ? '<div class="tl">' +
                x.rows
                  .map(function (s) {
                    return gmRow(
                      {
                        name: s.name,
                        sub: s.done
                          ? '✓ bajardi' + (s.ok != null ? ' · ' + s.ok + '/' + s.n + ' to‘g‘ri' : '')
                          : s.k
                            ? s.k + '/' + s.n + ' javob'
                            : 'boshlamagan' + (s.tg ? '' : ' · botda yo‘q'),
                      },
                      !s.done && s.tg && x.open
                        ? '<button class="ghost" style="min-height:34px" data-gmnudge="' +
                            gmRI({ gr: g, name: s.name, k: 'r', topic: x.mnom }) +
                            '">🔔</button>'
                        : '',
                    );
                  })
                  .join('') +
                '</div>'
              : '') +
            '</div>'
          );
        }).join('')
      : '<div class="cd gl"><p class="sub2">Bu guruhda hali vazifa berilmagan.</p></div>');
  return h;
}
var _vsG = V.sinf;
V.sinf = function (a) {
  var h = _vsG(a);
  if (!TK || TK.err || (STAB != 'guruh' && STAB != 'vazifa')) return h;
  var g = SGR || TK.groups[0],
    i = h.indexOf('</div>', h.indexOf('class="stabs"'));
  if (i < 0) return h;
  return h.slice(0, i + 6) + (STAB == 'guruh' ? gmGuruh(g) : gmVazifa(g));
};
document.addEventListener(
  'click',
  function (e) {
    var t = e.target.closest(
      '[data-gmreq],[data-gmmem],[data-gmteam],[data-gmkick],[data-gmorph],[data-gmnudge],[data-gmnsend],[data-vzpick],[data-vzmake],[data-vzopen]',
    );
    if (!t || t.disabled) return;
    var d = t.dataset,
      g = SGR;
    e.stopPropagation();
    if (d.gmreq != null) {
      var x = GMR[+d.gmreq],
        ok = +d.ok;
      t.disabled = true;
      (x.j ? tapi('mem.jreq', { gr: g, id: x.id, ok: ok }) : tapi('mem.move', { gr: g, pk: x.pk, ok: ok })).then(
        function (r) {
          toast(r && r.ok ? (ok ? 'Qabul qilindi ✓' : 'Rad etildi') : uiErr(r && r.err));
          gmLoad(g, 1);
        },
      );
      return;
    }
    if (d.gmmem != null) {
      gmMemModal(+d.gmmem);
      return;
    }
    if (d.gmteam != null) {
      var m = GMR[+d.gmteam];
      tapi('mem.team', { gr: g, pk: m.pk, team: d.t }).then(function (r) {
        closeAll();
        toast(r && r.ok ? d.t + ' jamoasiga o‘tkazildi ✓' : uiErr(r && r.err));
        gmLoad(g, 1);
      });
      return;
    }
    if (d.gmkick != null) {
      var k = GMR[+d.gmkick];
      uiAsk(k.name + ' guruhdan chiqarilsinmi? Mashq natijalari saqlanadi.', { ok: 'Chiqarish', danger: 1 }).then(
        function (y) {
          if (y)
            tapi('mem.kick', { gr: g, pk: k.pk }).then(function (r) {
              closeAll();
              toast(r && r.ok ? 'Chiqarildi' : uiErr(r && r.err));
              gmLoad(g, 1);
            });
        },
      );
      return;
    }
    if (d.gmorph != null) {
      var o = GMR[+d.gmorph];
      t.disabled = true;
      tapi('mem.add', { gr: g, tg: o.tg }).then(function (r) {
        toast(r && r.ok ? o.name + ' qo‘shildi ✓' : uiErr(r && r.err));
        gmLoad(g, 1);
      });
      return;
    }
    if (d.gmnudge != null) {
      gmNudge(+d.gmnudge);
      return;
    }
    if (d.gmnsend != null) {
      var nx = GMR[+d.gmnsend],
        tx = ($('ndT').value || '').trim();
      if (!tx) {
        $('ndE').textContent = 'Matn yozing.';
        return;
      }
      t.disabled = true;
      tapi('stud.nudge', { gr: nx.gr, name: nx.name, k: nx.k, text: tx }).then(function (r) {
        t.disabled = false;
        if (r && r.ok) {
          closeAll();
          toast('Yuborildi ✓');
        } else $('ndE').textContent = NUDGE_ERR[r && r.err] || uiErr(r && r.err);
      });
      return;
    }
    if (d.vzpick != null) {
      [].forEach.call(t.parentNode.children, function (b) {
        b.setAttribute('aria-pressed', 'false');
      });
      t.setAttribute('aria-pressed', 'true');
      return;
    }
    if (d.vzmake != null) {
      var s = document.querySelector('#vzS [aria-pressed=true]');
      if (!s) return;
      t.disabled = true;
      var go = function (force) {
        return tapi('hw.make', { id: s.dataset.vzpick, force: force ? 1 : 0 });
      };
      go(0)
        .then(function (r) {
          if (r && r.dup)
            return uiAsk(
              'Bu seminar uchun vazifa allaqachon berilgan. Qayta berilsinmi? (eskisi yangisi bilan almashadi)',
              { ok: 'Qayta berish' },
            ).then(function (y) {
              return y ? go(1) : r;
            });
          return r;
        })
        .then(function (r) {
          t.disabled = false;
          if (!r || r.dup) return;
          toast(
            r.ok
              ? 'Vazifa ' + (r.n || 0) + ' talabaga berildi ✓'
              : r.skip
                ? 'Bu seminarda javob bergan talaba yo‘q'
                : uiErr(r.err),
          );
          vzLoad(g, 1);
        });
      return;
    }
    if (d.vzopen != null) {
      VZO[d.vzopen] = !VZO[d.vzopen];
      route();
      return;
    }
  },
  true,
);
/* ---------- 15.11 (12-poll, 9-savol): video savoli mavzu bankidan; egasiga natijalar (yengil.mjs web.vid.stats) ---------- */
var VBANK = null;
function vBank() {
  var box = $('vqb'),
    g = ((TPK[VREC.key] || {}).games || []).filter(function (x) {
      return x.type == 'quiz';
    })[0];
  if (!box || !g) return;
  (VBANK && VBANK.id == g.id
    ? Promise.resolve(VBANK)
    : fetch('/api?action=oyin&id=' + g.id)
        .then(function (r) {
          return r.json();
        })
        .then(function (r) {
          VBANK = {
            id: g.id,
            it: ((r && r.items) || []).filter(function (x) {
              return x && x.q && x.o;
            }),
          };
          return VBANK;
        })
  )
    .then(function (B) {
      if (!$('vqb')) return;
      $('vqb').insertAdjacentHTML(
        'beforeend',
        '<div class="vbl">' +
          B.it
            .slice(0, 60)
            .map(function (x, i) {
              return '<button type="button" data-vqb="' + i + '">' + esc(x.q) + '</button>';
            })
            .join('') +
          '</div>',
      );
    })
    .catch(function () {});
}
document.addEventListener('click', function (e) {
  var t = e.target.closest('[data-vqb],[data-vstat]');
  if (!t) return;
  e.stopPropagation();
  var d = t.dataset;
  if (d.vqb != null) {
    var x = VBANK.it[+d.vqb],
      o = [x.o[x.c]].concat(
        x.o.filter(function (_, j) {
          return j != x.c;
        }),
      );
    $('vqq').value = x.q;
    [0, 1, 2, 3].forEach(function (j) {
      $('vqo' + j).value = o[j] || '';
    });
    $('vqe2').value = x.e || '';
    [].forEach.call(t.parentNode.children, function (b) {
      b.setAttribute('aria-pressed', String(b === t));
    });
    return;
  }
  api({ a: 'web.vid.stats', token: SES, id: d.vstat }).then(function (r) {
    if (!r.ok) {
      toast(r.err == 'own' ? 'Natijalar faqat video egasiga ko‘rinadi.' : 'Yuklanmadi.');
      return;
    }
    var Q = r.qs,
      cell = function (v) {
        return v == null ? '<td class="vs-n">—</td>' : v ? '<td class="vs-ok">✓</td>' : '<td class="vs-no">✗</td>';
      };
    mdl(
      '<h3>Video natijalari</h3><p class="sub2">' +
        r.rows.length +
        ' talaba ko‘rgan · ' +
        Q.length +
        ' ta savol</p>' +
        (r.rows.length
          ? '<div class="vstat"><table><tr><th>Talaba</th><th>Ko‘rgan</th>' +
            Q.map(function (q) {
              return '<th title="' + esc(q.q) + '">' + vMs(q.at) + '</th>';
            }).join('') +
            '<th>Ball</th></tr>' +
            r.rows
              .map(function (x) {
                var ok = Q.filter(function (_, i) {
                  return x.a[i] == 1;
                }).length;
                return (
                  '<tr><td>' +
                  esc(x.n) +
                  '</td><td>' +
                  vMs(x.t) +
                  '</td>' +
                  Q.map(function (_, i) {
                    return cell(x.a[i]);
                  }).join('') +
                  '<td><b>' +
                  ok +
                  ' / ' +
                  Q.length +
                  '</b></td></tr>'
                );
              })
              .join('') +
            '</table></div>'
          : '<p class="sub2">Hali hech kim ko‘rmagan.</p>'),
    );
  });
});
