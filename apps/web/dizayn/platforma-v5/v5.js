/* DOYSE platforma v5 (qarorlar 87–105): v4 ustiga qatlam. v4 dagi hamma narsa saqlanadi; bu yerda faqat birlashtirilgan/yangilangan qismlar.
   STATS — prod /api?action=stats (build vaqtida olingan haqiqiy umumiy raqamlar). Shaxsiy raqamlar — namuna. */
var NM = '<span class="nm">namuna</span>';
/* karta: kam ma'lumot (nom, fan, natija); statistika ustiga borganda (95-qaror) */
gk = function (g, opt) {
  opt = opt || {};
  var s = st(g),
    b = guest ? null : myBest(g);
  return (
    '<div class="gk" data-go="#/o/' +
    g.id +
    '" style="--a:' +
    T[g.type][1] +
    ';--c:' +
    FANS[g.fan][1] +
    '"><div class="cv"><img src="' +
    cov(g.fan, g.t, g.type) +
    '" alt="" loading="lazy"><span class="cvt"><i>' +
    I[g.type] +
    '</i>' +
    T[g.type][0] +
    '</span>' +
    (b ? stars(b.s) : '') +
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
    '<div class="mr">' +
    (b
      ? 'Mening natijam <em>' + b.p + '%</em>'
      : opt.note
        ? '<span style="color:var(--no)">' + opt.note + '</span>'
        : T[g.type][0] + ' · ' + g.n + NL[g.type]) +
    '</div>' +
    '<div class="au"><i>D</i>DOYSE · ' +
    g.n +
    NL[g.type] +
    '</div></div></div>'
  );
};
/* bosh sahifa: kinematik hero + bento (93-qaror) */
/* o'yin sahifasi: kinematik tur renderi fonda (94-qaror) */

/* ---------- dars sahifasi (101-qaror): video + bo'limlar + video ichida savol + konspekt (bankdagi izoh va manbalar) + o'yinlar ---------- */
/* ---------- A+ Sertifikat (100-qaror): hamma funksiya saytda; og'ir qismlar uchun Telegram tugmasi ---------- */
var AV = null;
function tfmt(s) {
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
setInterval(function () {
  var e = $('avt');
  if (e && AV) {
    AV.t = Math.max(0, AV.t - 1);
    e.textContent = tfmt(AV.t);
  }
}, 1000);
function playRandom(lbl) {
  var L = D.filter(function (g) {
      return g.type == 'quiz';
    }),
    g = L[Math.floor(Math.random() * L.length)];
  CUR = { fan: g.fan, t: g.t };
  toast(lbl);
  open({ id: g.id, n: g.n, type: g.type, fan: g.fan, title: g.title });
}
/* ---------- Seminar (102-qaror): kod, jonli doska sinovi (premium saytdan), ustoz xona ochishi, jadval ---------- */
var JF = [
  {
    n: 'Jinoyat huquqi',
    k: '#E9A31B',
    q: 'Ehtiyotsizlikdan sodir etilgan jinoyat eng ko‘pi bilan qaysi toifaga kirishi mumkin?',
    o: ['Og‘ir', 'Uncha og‘ir bo‘lmagan', 'Ijtimoiy xavfi katta bo‘lmagan', 'O‘ta og‘ir'],
    c: 1,
    e: 'Og‘ir va o‘ta og‘ir toifalar faqat qasddan sodir etilgan jinoyatlarga tegishli.',
    s: 'JK 15-m.',
  },
  {
    n: 'Davlat va huquq nazariyasi',
    k: '#868074',
    q: 'Kriminalistika va sud tibbiyoti yuridik fanlarning qaysi guruhiga kiradi?',
    o: ['Tarixiy-nazariy fanlar', 'Sohaviy fanlar', 'Amaliy fanlar', 'Xalqaro huquqiy fanlar'],
    c: 2,
    e: 'Kriminalistika, sud buxgalteriyasi, sud tibbiyoti va sud psixiatriyasi amaliy yuridik fanlar guruhiga kiradi.',
    s: 'X.T. Odilqoriyev, Davlat va huquq nazariyasi, 2018. I bob.',
  },
  {
    n: 'Konstitutsiyaviy huquq',
    k: '#F28B9C',
    q: 'Shaxs sud qarorisiz ko‘pi bilan qancha muddat ushlab turilishi mumkin?',
    o: ['24 soat', '48 soat', '72 soat', '96 soat'],
    c: 1,
    e: 'Shaxs sud qarorisiz 48 soatdan ortiq ushlab turilishi mumkin emas.',
    s: 'Konstitutsiya 27-m. 3-q.',
  },
  {
    n: 'Fuqarolik huquqi',
    k: '#D9D4CB',
    q: 'Fuqaroning huquq layoqati qaysi paytdan vujudga keladi?',
    o: [
      'O‘n to‘rt yoshga to‘lgan paytdan',
      'Shaxsiy guvohnoma olgan paytdan',
      'O‘n olti yoshga to‘lgan paytdan',
      'Tug‘ilgan paytdan e’tiboran',
    ],
    c: 3,
    e: 'Huquq layoqati tug‘ilgan paytdan vujudga keladi va vafot etish bilan tugaydi.',
    s: 'FK 17-m. 2-q.',
  },
  {
    n: 'Xalqaro ommaviy huquq',
    k: '#F5C451',
    q: 'Qaysi biri xalqaro huquqning yordamchi manbalari qatoriga kiradi?',
    o: [
      'Xalqaro shartnoma',
      'Xalqaro sud va arbitraj qarorlari',
      'Xalqaro odat',
      'Ayrim xalqaro tashkilotlar qarorlari',
    ],
    c: 1,
    e: 'Sud qarorlari huquq normalarini aniqlashda yordamchi vosita hisoblanadi.',
    s: 'Xalqaro Sud Statuti 38-m. 1-b. «d» b.',
  },
];
var JK = ['#F2786B', '#868074', '#E9B44C', '#14A38B'],
  JS = ['▲', '◆', '●', '■'];
var jd = { on: false, cur: 0, sec: 20, run: null, picked: -1, done: false, sc: [0, 0, 0, 0] };
var smode = 'kod';
V.seminar = function () {
  clearInterval(jd.run);
  if (smode == 'doska')
    return (
      '<div class="hd"><h2>Jonli seminar</h2><button class="ghost" data-smode="kod">← Chiqish</button></div><section class="jd"><div class="jdch">' +
      JF.map(function (f, i) {
        return '<button data-jf="' + i + '" aria-pressed="' + (jd.cur == i) + '">' + f.n + '</button>';
      }).join('') +
      '</div><div class="jds"><div class="jdb" id="jdb"><div class="jdi"><div class="jdl"><div class="jdh"><b></b><span id="jdn"></span> · 301-guruh' +
      NM +
      '</div><div class="jdq" id="jdq"></div><div class="jdo" id="jdo"></div></div><div class="jdside"><div class="jdt"><span id="jdtm">20</span><small>soniya</small></div>' +
      ['Sizning jamoa', 'QALQON', 'LOGOS', 'SIGMA']
        .map(function (n, i) {
          return (
            '<div class="jtm' +
            (i ? '' : ' jme') +
            '"><span>' +
            n +
            ' <b data-jn="' +
            i +
            '">0</b></span><i><u data-jb="' +
            i +
            '"></u></i></div>'
          );
        })
        .join('') +
      '</div></div></div><div class="jph"><div class="ps"><div class="jpi"><small><span>Javob bering</span><span id="jpt">20</span></small><p id="jpq"></p><div id="jpo" style="display:grid;gap:2.4cqw"></div></div></div></div></div><div class="jdsrc" id="jds"></div></section>'
    );
  if (smode == 'xona') {
    var code = 'K7Q2X';
    setTimeout(function () {
      var q = $('rqr');
      if (q && window.QRCode)
        new QRCode(q, {
          text: 'https://t.me/doyse_uz_bot?start=r_' + code,
          width: 216,
          height: 216,
          correctLevel: QRCode.CorrectLevel.M,
        });
      var p = $('ppl'),
        i = 0;
      var t = setInterval(function () {
        if (!$('ppl') || i >= NAMES.length) {
          clearInterval(t);
          return;
        }
        p.insertAdjacentHTML('beforeend', '<span>' + esc(NAMES[i++].split(' ')[0]) + '</span>');
        $('pcnt').textContent = i;
      }, 700);
    }, 50);
    return (
      '<div class="hd"><h2>Xona ochildi</h2><button class="ghost" data-smode="kod">← Orqaga</button></div><section class="room"><div><span class="tag">Jinoyat tarkibi: obyekt · Viktorina</span><h2 class="cap" style="font-size:clamp(34px,3.4vw,48px);margin-top:8px">Kodni kiriting</h2><div class="code">' +
      code
        .split('')
        .map(function (c) {
          return '<span>' + c + '</span>';
        })
        .join('') +
      '</div><p style="color:#B7C9C1">doyse.uz → Seminar yoki Telegram ilovasida kod kiritiladi. Qo‘shilganlar: <b id="pcnt" style="color:#F5E7C6">0</b>' +
      NM +
      '</p><div class="ppl" id="ppl"></div><div class="acts2" style="margin-top:16px"><button class="pill" data-smode="doska">Boshlash</button></div></div><div class="qr5" id="rqr"></div></section>'
    );
  }
  return (
    '<div class="joinb"><div><h2>Seminarga kirish</h2><p>Ustoz doskada ko‘rsatgan 5 belgili kodni kiriting yoki QR ni telefon kamerasi bilan skanerlang.</p></div><div class="codein" id="codein">' +
    [0, 1, 2, 3, 4]
      .map(function () {
        return '<input maxlength="1" aria-label="kod belgisi">';
      })
      .join('') +
    '</div></div>' +
    '<div class="hd"><h2>Ustoz uchun</h2></div><div class="cls"><div class="cs2 gl"><span class="tag">Jonli seminar</span><b style="margin-top:6px">Doskada o‘yin</b><p class="sub2" style="margin:6px 0 12px">O‘yinni tanlang — ekranda doska, katta QR va kod; talabalar telefondan jamoa bo‘lib javob beradi.</p><button class="pill sm" data-smode="xona">Seminar ochish</button></div><div class="cs2 gl"><span class="tag" style="--c:#999389">Sinab ko‘rish</span><b style="margin-top:6px">Jonli doska namunasi</b><p class="sub2" style="margin:6px 0 12px">Doska va talaba telefoni yonma-yon: javob bering, jamoalar poygasini ko‘ring.</p><button class="ghost" data-smode="doska">Ochish</button></div><div class="cs2 gl"><span class="tag" style="--c:#F5B83D">Masofaviy</span><b style="margin-top:6px">Ro‘yxatsiz kirish</b><p class="sub2" style="margin:6px 0 12px">Talaba qisqa havola orqali faqat ismi bilan kiradi.</p><a class="ghost" href="/panel">Ustoz paneli</a></div></div>' +
    '<div class="hd"><h2>Bugungi seminarlar' +
    NM +
    '</h2></div><div class="tps">' +
    [
      ['301-guruh', 'Jinoyat tarkibi: obyekt', '10:30', 'jh-m04', 'Tugadi', 'ok'],
      ['302-guruh', 'Jinoyatda ishtirokchilik', '13:00', 'jh-m08', 'Hozir', 'wt'],
      ['Konstitutsiya to‘garagi', 'Xalq hokimiyatchiligi', '16:00', 'kh-k04', 'Kutilmoqda', 'wt'],
    ]
      .map(function (x) {
        var t = TPK[x[3]];
        return (
          '<div class="tp2" style="grid-template-columns:96px 1fr auto"><img src="' +
          cov(t.fan, t.t) +
          '" alt="" style="width:96px;aspect-ratio:16/9;object-fit:cover;border-radius:12px"><div><b>' +
          x[0] +
          ' · ' +
          x[2] +
          '</b><small class="sub2">' +
          esc(x[1]) +
          '</small></div><span class="bdg ' +
          x[5] +
          '">' +
          x[4] +
          '</span></div>'
        );
      })
      .join('') +
    '</div>'
  );
};
function jdLoad(i) {
  jd.cur = i;
  var f = JF[i];
  jd.picked = -1;
  jd.done = false;
  jd.sec = 20;
  jd.sc = [0, 0, 0, 0];
  var b = $('jdb');
  if (!b) return;
  b.style.setProperty('--a', f.k);
  $('jdn').textContent = f.n;
  $('jdq').textContent = f.q;
  $('jpq').textContent = f.q;
  $('jdtm').textContent = $('jpt').textContent = 20;
  $('jds').textContent = '';
  [].forEach.call(document.querySelectorAll('[data-jf]'), function (x) {
    x.setAttribute('aria-pressed', +x.dataset.jf == i);
  });
  $('jdo').innerHTML = f.o
    .map(function (o, j) {
      return '<div style="--k:' + JK[j] + '">' + JS[j] + ' ' + esc(o) + '</div>';
    })
    .join('');
  $('jpo').innerHTML = f.o
    .map(function (o, j) {
      return '<button data-jp="' + j + '" style="--k:' + JK[j] + '">' + JS[j] + ' ' + esc(o) + '</button>';
    })
    .join('');
  jdBars();
  clearInterval(jd.run);
  jd.run = setInterval(function () {
    if (!$('jdb')) {
      clearInterval(jd.run);
      return;
    }
    jd.sec--;
    $('jdtm').textContent = $('jpt').textContent = jd.sec;
    jd.sc = jd.sc.map(function (v, k) {
      return k == 0 ? v : Math.min(82, v + [0, 3.4, 2.8, 2.2][k] + Math.random() * 1.4);
    });
    jdBars();
    if (jd.sec <= 0) jdShow();
  }, 1000);
}
function jdBars() {
  jd.sc.forEach(function (v, i) {
    var u = document.querySelector('[data-jb="' + i + '"]'),
      n = document.querySelector('[data-jn="' + i + '"]');
    if (u) u.style.setProperty('--v', v / 100);
    if (n) n.textContent = Math.round(v);
  });
}
function jdShow() {
  if (jd.done) return;
  jd.done = true;
  clearInterval(jd.run);
  var f = JF[jd.cur],
    good = jd.picked == f.c;
  [].forEach.call($('jdo').children, function (d, k) {
    d.className = k == f.c ? 'ok' : 'off';
  });
  [].forEach.call($('jpo').children, function (b, k) {
    b.disabled = true;
    b.className = k == f.c ? 'ok' : k == jd.picked ? 'no' : '';
  });
  jd.sc[0] = good ? Math.min(100, Math.max.apply(0, jd.sc) + 12) : Math.max(jd.sc[0], 28);
  jdBars();
  if (good) {
    S.ok();
    var r = $('jpo').children[f.c].getBoundingClientRect();
    flyCoin(r.left + r.width / 2, r.top, '+12 XP');
  } else if (jd.picked >= 0) S.no();
  $('jds').innerHTML =
    '<b>' +
    (jd.picked < 0
      ? 'Vaqt tugadi.'
      : good
        ? 'To‘g‘ri. Jamoangiz oldinga chiqdi.'
        : 'Noto‘g‘ri, lekin jamoa davom etadi.') +
    '</b> ' +
    esc(f.e) +
    '<cite>📚 Manba: ' +
    esc(f.s) +
    '</cite><button class="ghost" style="margin-top:10px;min-height:38px" data-jf="' +
    ((jd.cur + 1) % JF.length) +
    '">Keyingi savol →</button>';
}
/* ---------- effektlar (104-qaror): sarlavha ochilishi, metall aks, qiyalanish, sanash, tanga ---------- */
function flyCoin(x, y, txt) {
  var c = $('coinTo') || document.querySelector('.tbr .chp:nth-child(3)') || document.querySelector('.tbr');
  var e = el('div', 'coin', txt || '🪙 +10');
  e.style.left = x + 'px';
  e.style.top = y + 'px';
  document.body.appendChild(e);
  var r = c.getBoundingClientRect();
  requestAnimationFrame(function () {
    e.style.transform =
      'translate(' + (r.left + r.width / 2 - x) + 'px,' + (r.top + r.height / 2 - y) + 'px) scale(.6)';
    e.style.opacity = '.2';
  });
  setTimeout(function () {
    e.remove();
    if (!guest && !txt) {
      ME.coin += 10;
      var s = document.querySelector('.tbr .chp:nth-child(3)');
      if (s) s.lastChild.textContent = fmt(ME.coin);
    }
  }, 950);
}
function fx() {
  var still2 = still || document.documentElement.classList.contains('lite');
  [].forEach.call(document.querySelectorAll('.cnt'), function (b) {
    var to = +b.dataset.to,
      t0 = performance.now();
    if (still2 || !to) {
      b.textContent = fmt(to);
      return;
    }
    (function f(t) {
      var k = Math.min(1, (t - t0) / 1100);
      b.textContent = fmt(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  });
  if (still2) return;
  var ho = new IntersectionObserver(
    function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          ho.unobserve(e.target);
        }
      });
    },
    { threshold: 0.15 },
  );
  [].forEach.call(document.querySelectorAll('#vw .cap,#vw>.hd:first-child h2'), function (t) {
    if (t.dataset.sp) return;
    t.dataset.sp = 1;
    var n = 0;
    (function walk(e) {
      [].slice.call(e.childNodes).forEach(function (c) {
        if (c.nodeType == 1) {
          walk(c);
          return;
        }
        if (c.nodeType != 3 || !c.textContent.trim()) return;
        var fr = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w.trim()) {
            fr.appendChild(document.createTextNode(w));
            return;
          }
          var s = el('span', 'wd', w);
          s.style.setProperty('--i', n++);
          fr.appendChild(s);
        });
        e.replaceChild(fr, c);
      });
    })(t);
    if (t.getBoundingClientRect().top < innerHeight) t.classList.add('in');
    else ho.observe(t);
  });
}
new MutationObserver(function () {
  fx();
  if ($('jdb') && !jd.on) {
    jd.on = true;
    jdLoad(jd.cur);
  }
  if (!$('jdb')) jd.on = false;
}).observe($('vw'), { childList: true });
addEventListener(
  'scroll',
  function () {
    var d = document.documentElement;
    d.style.setProperty('--sy', (((scrollY / Math.max(1, d.scrollHeight - innerHeight)) * 4) % 1).toFixed(3));
    var h = document.querySelector('.h5');
    if (h) h.style.setProperty('--hp', Math.min(1, scrollY / 500).toFixed(3));
  },
  { passive: true },
);
document.addEventListener(
  'pointermove',
  function (e) {
    if (e.pointerType != 'mouse') return;
    var g = e.target.closest && e.target.closest('.gk');
    document.querySelectorAll('.gk[style*="--rx"]').forEach(function (x) {
      if (x != g) {
        x.style.removeProperty('--rx');
        x.style.removeProperty('--ry');
      }
    });
    if (!g || document.documentElement.classList.contains('lite')) return;
    var r = g.getBoundingClientRect(),
      px = (e.clientX - r.left) / r.width,
      py = (e.clientY - r.top) / r.height;
    g.style.setProperty('--ry', ((px - 0.5) * 8).toFixed(2) + 'deg');
    g.style.setProperty('--rx', ((0.5 - py) * 6).toFixed(2) + 'deg');
    g.style.setProperty('--mx', 120 - px * 140 + '%');
  },
  { passive: true },
);
document.addEventListener('input', function (e) {
  if (!e.target.closest('#codein')) return;
  var I2 = [].slice.call(document.querySelectorAll('#codein input')),
    i = I2.indexOf(e.target);
  e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (e.target.value && I2[i + 1]) I2[i + 1].focus();
  if (
    I2.every(function (x) {
      return x.value;
    })
  ) {
    toast('Seminar topildi: 301-guruh (namuna)');
    smode = 'doska';
    route();
  }
});
document.addEventListener(
  'click',
  function (e) {
    var t = e.target.closest(
      '[data-smode],[data-jf],[data-jp],[data-aa],[data-anav],[data-afin],[data-ablits],[data-akun]',
    );
    if (!t) return;
    var d = t.dataset;
    e.stopPropagation();
    if (d.smode) {
      smode = d.smode;
      route();
      scrollTo(0, 0);
      return;
    }
    if (d.jf != null) {
      jdLoad(+d.jf);
      return;
    }
    if (d.jp != null) {
      if (jd.done) return;
      jd.picked = +d.jp;
      [].forEach.call($('jpo').children, function (b, k) {
        b.style.outline = k == jd.picked ? '3px solid #fff' : '';
      });
      setTimeout(jdShow, 600);
      return;
    }
    if (d.aa != null) {
      AV.a[AV.i] = +d.aa;
      route();
      return;
    }
    if (d.anav != null) {
      var n = +d.anav;
      if (n >= 0 && n < 90) {
        AV.i = n;
        route();
      }
      return;
    }
    if (d.afin != null) {
      location.hash = '#/aplus/natija';
      return;
    }
    if (d.ablits != null) {
      playRandom('A+ Blits: 60 soniyada iloji boricha ko‘p savol');
      return;
    }
    if (d.akun != null) {
      playRandom('A+ kunlik test: 10 savol');
      return;
    }
  },
  true,
);
rerender();
