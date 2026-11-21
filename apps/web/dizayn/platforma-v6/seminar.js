/* seminar.js — doyse.uz: Creator «Seminar» oqimi (Mini App panel33.js dan ko'chirilgan, sayt dizaynida).
   Sinflar › Seminar: konstruktor (guruh/ma'ruza, mavzu, kim bilan, reja: Avto · shablonlar · Mening rejalarim) → #/pult/XONA:
   lobbi (kod + QR + kirganlar + so'rovlar) → pult (ses.cmd; WebSocket /api/ws role=t, uzilsa so'rov) → hisobot (ses.report).
   Qaror 145: katta ekran (doska) alohida qurilma — /doska; bu yerda faqat pult. Barcha nomlar sem/SEM bilan boshlanadi. */
var SEM_M = [
  'Jinoyat qonunchiligining vazifalari va prinsiplari',
  'Jinoyat qonunining vaqt va hudud bo‘yicha amal qilishi',
  'Jinoyat tushunchasi va tasnifi',
  'Jinoyat tarkibi: obyekt va obyektiv tomon',
  'Jinoyatning subyektiv tomoni',
  'Jinoyat subyekti',
  'Tamom bo‘lmagan jinoyat',
  'Jinoyatda ishtirokchilik',
  'Qilmishning jinoiyligini istisno qiluvchi holatlar',
  'Jinoyatlar ko‘pligi',
  'Jazo tushunchasi, maqsadi va turlari',
  'Jazo tayinlash',
  'Jinoiy javobgarlikdan ozod qilish',
  'Jazodan ozod qilish',
  'Sudlanganlik. Voyaga yetmaganlar javobgarligi',
];
var SEM_ARG = { DHN: 'dhn', XOH: 'xoh', KH: 'kh', FH: 'fh', MOL: 'mol', MUL: 'mul', MH: 'mh' };
var SEM_KN = {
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
  B: ['🌪️', 'Bo‘ron'],
};
var SEM_PH = {
  q: 'Savol',
  se: 'Bosqich yakuni',
  vote: '«SOYA kim?» ovozi',
  ve: 'Ovoz natijasi',
  end: 'Yakun',
  intro: 'Bosqich kirishi',
  lobby: 'Lobbi',
};
var SEMK = { g: '', lo: 0, lec: [], mids: [], st: [], src: '', so: 0, ag: '', ld: {}, busy: 0 };
var SEMP = {
  room: '',
  P: null,
  pend: [],
  studs: [],
  mode: '',
  iv: null,
  rt: null,
  at: 0,
  skew: 0,
  busy: 0,
  down: 0,
  dirty: 0,
  w: {},
  R: null,
  cb: null,
};
var SEMWS = { ws: null, auth: 0, room: '', retry: 0, t: null, ping: null };
function semFan(g) {
  return SEM_ARG[String(g)] || 'jh';
}
function semP2(n) {
  return (n < 10 ? '0' : '') + n;
}
function semTm(t) {
  var d = new Date(t);
  return semP2(d.getHours()) + ':' + semP2(d.getMinutes());
}
function semMnom(mid, ld) {
  mid = String(mid || '');
  if (/^m\d\d$/.test(mid)) return SEM_M[+mid.slice(1) - 1] || mid;
  if (/mx$/.test(mid)) return 'O‘tilgan mavzular';
  return (ld && ld.tn && ld.tn[mid]) || mid;
}
function semGrN(g) {
  return SEM_ARG[String(g)] ? String(g) : String(g) + ' guruhi';
}
function semKn(k) {
  return SEM_KN[k] || ['•', k || ''];
}
function semKd(k) {
  var ld = SEMK.ld[SEMK.g];
  return (ld && ld.kd[k]) || { k: k, ic: semKn(k)[0], n: semKn(k)[1], u: 'savol', min: 1, max: 20, def: 4, sec: 30 };
}
function semSec(s) {
  return s.n * (s.k == 'Q' ? Math.max(1, SEMK.mids.length) : 1) * ((semKd(s.k).sec || 30) + 8) + 40;
} // server bilan bir xil taxmin: element × (vaqt + 8 s) + 40 s
function semMin() {
  return Math.max(
    1,
    Math.round(
      SEMK.st.reduce(function (a, s) {
        return a + semSec(s);
      }, 0) / 60,
    ),
  );
}
function semJoinUrl(room) {
  return 'https://t.me/doyse_uz_bot?startapp=r_' + room;
}
function semAsk(msg, ok, fn, danger) {
  SEMP.cb = fn;
  mdl(
    '<h3>' +
      esc(msg) +
      '</h3><div class="acts2" style="margin-top:16px"><button class="ghost" data-x>Ortga</button><button class="pill' +
      (danger ? ' sem-dng' : '') +
      '" data-sem="ok">' +
      esc(ok) +
      '</button></div>',
  );
}

/* ---------- konstruktor ma'lumotlari ---------- */
function semLoad(g) {
  if (SEMK.ld[g]) return;
  var fan = semFan(g),
    ld = (SEMK.ld[g] = {
      ok: 0,
      fan: fan,
      kd: {},
      tpl: [],
      max: 5,
      zLast: fan == 'jh' ? 1 : 0,
      plans: [],
      last: null,
      live: [],
      arch: [],
      topics: [],
      open: [],
      tn: {},
      dk: [],
    });
  Promise.all([
    tapi('ses.tpl', { gr: g }),
    tapi('ses.plans', {}),
    tapi('pn.today', {}),
    tapi('arch.list', { slim: 1 }),
    fan != 'jh' ? tapi('dhn.topics.get', { fan: fan }) : Promise.resolve(null),
    tapi('dk.list', {}),
  ]).then(function (r) {
    var t = r[0] || {},
      p = r[1] || {},
      tp = r[4] || {};
    (t.kinds || []).forEach(function (x) {
      ld.kd[x.k] = x;
    });
    ld.tpl = t.tpl || [];
    ld.max = t.max || 5;
    if (t.zLast != null) ld.zLast = t.zLast;
    ld.plans = p.list || [];
    ld.last = (p.last && p.last[fan]) || null;
    ld.live = (r[2] && r[2].live) || [];
    ld.arch = ((r[3] && r[3].list) || []).filter(function (x) {
      return x.gr == g || (x.lec || []).indexOf(g) >= 0;
    });
    ld.dk = (r[5] && r[5].list) || [];
    (tp.all || []).forEach(function (x) {
      ld.tn[x.t] = x.n;
    });
    ld.topics = (tp.all || []).map(function (x) {
      return x.t;
    });
    ld.open = tp.open || [];
    ld.ok = 1;
    if (SEMK.g == g) semInit(g, 1);
    if (onR(/#\/sinf/) && STAB == 'seminar') route();
  });
}
function semInit(g, force) {
  if (SEMK.g == g && !force) return;
  var ld = SEMK.ld[g];
  SEMK.g = g;
  SEMK.lo = 0;
  SEMK.lec = [];
  if (!ld || !ld.ok) {
    SEMK.mids = [];
    SEMK.st = [];
    return;
  }
  if (ld.fan == 'jh') {
    var done = ld.arch.map(function (x) {
        return x.mid || x.m;
      }),
      i = 0;
    while (i < 14 && done.indexOf('m' + semP2(i + 1)) >= 0) i++;
    SEMK.mids = ['m' + semP2(i + 1)];
  } else SEMK.mids = ld.open.length ? ld.open.slice(-1) : ld.topics.slice(0, 1);
  if (ld.last && ld.last.plan && ld.last.plan.length) {
    semUse(ld.last.plan, 'last');
  } else semAuto();
}
function semUse(plan, src) {
  SEMK.st = (plan || [])
    .filter(function (x) {
      var ld = SEMK.ld[SEMK.g];
      return !ld || !Object.keys(ld.kd).length || ld.kd[x.k];
    })
    .map(function (x) {
      var o = { k: x.k, n: x.n };
      if (x.sec) o.sec = x.sec;
      return o;
    });
  SEMK.src = src;
}
function semAuto() {
  var ld = SEMK.ld[SEMK.g] || { kd: {} },
    all = Object.keys(ld.kd),
    g = all
      .filter(function (k) {
        return k != 'Q' && k != 'z';
      })
      .sort(function () {
        return Math.random() - 0.5;
      })
      .slice(0, 2 + (Math.random() < 0.5 ? 1 : 0)),
    st = [];
  if (ld.kd.Q) st.push('Q');
  st = st.concat(g);
  if (ld.kd.z && ld.zLast) st.push('z');
  SEMK.st = st.map(function (k) {
    return { k: k, n: semKd(k).def || 4 };
  });
  SEMK.src = 'avto';
} // Avto: Quiz + 2–3 tasodifiy band (+ Verdikt), har safar boshqacha

/* ---------- Sinflar › Seminar ---------- */
var _semSinf = V.sinf;
V.sinf = function (a) {
  var h = _semSinf(a);
  if (STAB != 'seminar' || !TK || TK.err || guest) return h;
  var i = h.indexOf('class="stabs"');
  if (i < 0) return h;
  var j = h.indexOf('</div>', i);
  if (j < 0) return h;
  var g = SGR || TK.groups[0];
  return (
    h.slice(0, j + 6) +
    '<div class="cd gl" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:14px"><div style="flex:1;min-width:220px"><b>Jonli o‘yin</b><p class="sub2">Oltin ovi, Poyga, Sud zali, Omon qolish — mavzuni tanlaysiz, savollar bankdan. ' +
    esc(g) +
    '-guruh talabalari kodsiz kiradi, natija jurnalga yoziladi.</p></div><button class="pill" data-lvgo="' +
    esc(g) +
    '">Jonli o‘yin ochish</button></div>' +
    semKons(g)
  );
};
function semKons(g) {
  semLoad(g);
  var ld = SEMK.ld[g];
  if (!ld || !ld.ok) return '<div class="cd gl"><p class="sub2">Seminar konstruktori yuklanmoqda…</p></div>';
  if (SEMK.g != g) semInit(g);
  var fan = ld.fan,
    h = '',
    live = ld.live.filter(function (x) {
      return x.gr == g || (x.lec || []).indexOf(g) >= 0;
    });
  h += live
    .map(function (x) {
      return (
        '<a class="cd gl sem-live" href="#/pult/' +
        esc(x.room) +
        '"><span class="live-dot"></span><div><b>Jonli seminar · ' +
        esc(x.lec ? x.lec.join(' · ') + ' · ma’ruza' : semGrN(x.gr)) +
        '</b><small>Xona ' +
        esc(x.room) +
        (x.pend && x.pend.length ? ' · ' + x.pend.length + ' ta kirish so‘rovi' : '') +
        '</small></div><span class="pill">Pultni ochish</span></a>'
      );
    })
    .join('');
  // guruh / ma'ruza
  var fg = TK.groups.filter(function (x) {
    return semFan(x) == fan;
  });
  h +=
    '<div class="cd gl sem-cd"><div class="sem-lb">' +
    (SEMK.lo ? 'Ma’ruza · guruhlarni belgilang (kamida 2 ta)' : 'Guruh: <b>' + esc(semGrN(g)) + '</b>') +
    '</div>' +
    (fg.length > 1
      ? '<div class="mdt sem-mdt">' +
        (SEMK.lo
          ? fg
              .map(function (x) {
                return (
                  '<button data-sem="lecg" data-v="' +
                  esc(x) +
                  '" aria-pressed="' +
                  (SEMK.lec.indexOf(x) >= 0) +
                  '">' +
                  esc(x) +
                  '</button>'
                );
              })
              .join('')
          : '') +
        '<button data-sem="lec" aria-pressed="' +
        !!SEMK.lo +
        '">🎓 Ma’ruza (bir nechta guruh)</button></div>'
      : '') +
    '<div class="sem-lb">Mavzu · bir nechtasi mumkin</div><div class="mdt sem-mdt sem-mv">' +
    (fan == 'jh'
      ? SEM_M.map(function (n, i) {
          var m = 'm' + semP2(i + 1);
          return (
            '<button data-sem="mid" data-v="' +
            m +
            '" aria-pressed="' +
            (SEMK.mids.indexOf(m) >= 0) +
            '"><b>' +
            (i + 1) +
            '.</b> ' +
            esc(n) +
            '</button>'
          );
        }).join('')
      : ld.topics
          .map(function (m) {
            return (
              '<button data-sem="mid" data-v="' +
              esc(m) +
              '" aria-pressed="' +
              (SEMK.mids.indexOf(m) >= 0) +
              '"><b>' +
              Number(m.slice(1)) +
              '.</b> ' +
              esc(ld.tn[m] || m) +
              '</button>'
            );
          })
          .join('') || '<p class="sub2">Bu fanda mavzular hali ochilmagan.</p>') +
    '</div></div>';
  // kim bilan
  var so = SEMK.so;
  h +=
    '<div class="cd gl sem-cd"><div class="sem-lb">Kim bilan o‘ynaymiz?</div><div class="mdt sem-mdt">' +
    [
      [1, '👤 Har kim o‘zi'],
      [0, SEMK.lo ? '👥 Guruhlar' : '👥 Jamoalar'],
    ]
      .concat(SEMK.lo ? [] : [[2, '🎓 Akademik guruhlar']])
      .map(function (x) {
        return '<button data-sem="so" data-v="' + x[0] + '" aria-pressed="' + (so == x[0]) + '">' + x[1] + '</button>';
      })
      .join('') +
    '</div>' +
    '<p class="sub2">' +
    (so == 1
      ? SEMK.lo
        ? 'Har talaba alohida: TOP-10 va guruhlar o‘rtachasi. Davomat har guruh jurnaliga, ballar ma’ruza hisobotiga yoziladi.'
        : 'Shaxsiy ball va TOP-10. Shaxsiy liga va jurnalga yoziladi, jamoa ligasi o‘zgarmaydi.'
      : so == 2
        ? 'Akademik guruhlar bir-biriga qarshi: talaba kirishda guruhini tanlaydi. Jamoa ligasiga yozilmaydi.'
        : SEMK.lo
          ? 'Guruhlar bir-biriga qarshi: guruh balli — a’zolar o‘rtachasi.'
          : 'Guruh jamoalari bellashadi, jamoa ligasiga yoziladi.') +
    '</p>' +
    (!SEMK.lo && so
      ? '<label class="sem-ag"><span>🎓 Akademik guruhlar' +
        (so == 2 ? '' : ' (ixtiyoriy)') +
        '</span><input id="semag" data-semag value="' +
        esc(SEMK.ag) +
        '" placeholder="101, 102, 103" maxlength="120"></label>'
      : '') +
    '</div>';
  // reja
  var rows = SEMK.st,
    ac = function (id) {
      return SEMK.src == id;
    };
  h +=
    '<div class="hd sem-hd"><div><h2>Seminar rejasi</h2><span class="sub2">' +
    rows.length +
    ' bosqich · ≈ ' +
    semMin() +
    ' daqiqa</span></div></div>' +
    '<div class="cd gl sem-cd"><div class="sem-lb">Reja manbasi</div><div class="mdt sem-mdt"><button data-sem="auto" aria-pressed="' +
    ac('avto') +
    '">✨ Avto' +
    (ac('avto') ? ' ↻' : '') +
    '</button>' +
    (ld.last ? '<button data-sem="last" aria-pressed="' + ac('last') + '">🕘 Oxirgi reja</button>' : '') +
    ld.tpl
      .map(function (t, i) {
        return (
          '<button data-sem="tpl" data-v="' +
          i +
          '" aria-pressed="' +
          ac('t' + i) +
          '">' +
          esc(t.n) +
          ' <small class="sem-mu">' +
          (t.min || '') +
          ' daq</small></button>'
        );
      })
      .join('') +
    '</div>' +
    (ld.plans.length
      ? '<div class="sem-lb">Mening rejalarim</div><div class="mdt sem-mdt">' +
        ld.plans
          .filter(function (p) {
            return p.fan == fan;
          })
          .map(function (p) {
            return (
              '<span class="sem-pl"><button data-sem="my" data-v="' +
              esc(p.id) +
              '" aria-pressed="' +
              ac('p' + p.id) +
              '">' +
              esc(p.n) +
              ' <small class="sem-mu">' +
              (p.min || '') +
              ' daq</small></button><button class="sem-x" data-sem="mydel" data-v="' +
              esc(p.id) +
              '" aria-label="Rejani o‘chirish">×</button></span>'
            );
          })
          .join('') +
        '</div>'
      : '') +
    '<div class="sem-tl" aria-hidden="true">' +
    rows
      .map(function (s, i) {
        return (
          '<i style="flex-grow:' +
          semSec(s) +
          ';background:' +
          ['#E3BE6B', '#2BD4B4', '#B2AEA7', '#A19C93', '#F2786B'][i % 5] +
          '"></i>'
        );
      })
      .join('') +
    '</div>' +
    '<div class="sem-sts">' +
    rows
      .map(function (s, i) {
        var d = semKd(s.k);
        return (
          '<div class="sem-st"><span class="sem-ic">' +
          emi(d.ic) +
          '</span><div class="sem-stb"><b>' +
          esc(d.n) +
          '</b><small>' +
          esc(d.u || '') +
          ' · ≈ ' +
          Math.max(1, Math.round(semSec(s) / 60)) +
          ' daq</small></div>' +
          '<div class="sem-step"><button data-sem="dn" data-v="' +
          i +
          '" aria-label="Kamaytirish">−</button><b>' +
          s.n +
          '</b><button data-sem="upn" data-v="' +
          i +
          '" aria-label="Ko‘paytirish">+</button></div>' +
          '<div class="sem-mvb"><button data-sem="mvu" data-v="' +
          i +
          '" aria-label="Yuqoriga"' +
          (i ? '' : ' disabled') +
          '>↑</button><button data-sem="mvd" data-v="' +
          i +
          '" aria-label="Pastga"' +
          (i < rows.length - 1 ? '' : ' disabled') +
          '>↓</button><button data-sem="rm" data-v="' +
          i +
          '" aria-label="Olib tashlash">✕</button></div></div>'
        );
      })
      .join('') +
    '</div>' +
    (rows.length < ld.max
      ? '<div class="sem-lb">Band qo‘shish</div><div class="mdt sem-mdt">' +
        Object.keys(ld.kd)
          .filter(function (k) {
            return !rows.some(function (s) {
              return s.k == k;
            });
          })
          .map(function (k) {
            var d = ld.kd[k];
            return '<button data-sem="add" data-v="' + k + '">' + emi(d.ic, 16) + ' ' + esc(d.n) + '</button>';
          })
          .join('') +
        '</div>'
      : '<p class="sub2">Ko‘pi bilan ' + ld.max + ' bosqich.</p>') +
    '<div class="acts2" style="margin-top:14px"><button class="ghost" data-sem="save">Rejani saqlash</button><button class="pill" data-sem="open"' +
    (SEMK.busy ? ' disabled' : '') +
    '>' +
    (SEMK.busy ? 'Ochilmoqda…' : 'Lobbini ochish ▶') +
    '</button></div></div>';
  // doska
  var D = ld.dk[0];
  h +=
    '<div class="cd gl sem-cd sem-dk"><div><b>📺 ' +
    (D ? esc(D.nm || D.name || 'Doska') + ' ulangan' : 'Doska ulanmagan') +
    '</b><p class="sub2">' +
    (D
      ? 'Seminar ochilsa doskada o‘zi chiqadi.'
      : 'Sinfdagi kompyuterda doyse.uz/doska ni oching va ekrandagi kodni kiriting.') +
    '</p></div><div class="acts2"><a class="ghost" href="/doska" target="_blank" rel="noopener">Doskani ochish</a><button class="ghost" data-sem="dkpair">Doskani ulash</button></div></div>';
  // o'tgan seminarlar
  h +=
    '<div class="hd sem-hd"><div><h2>O‘tgan seminarlar</h2><span class="sub2">Hisobot 36 soat ichida to‘liq ochiladi</span></div></div><div class="cd gl"><div class="tl">' +
    (ld.arch
      .slice(0, 12)
      .map(function (x, i) {
        return (
          '<' +
          (x.room ? 'a href="#/pult/' + esc(x.room) + '/rep"' : 'div') +
          ' class="tr sem-tr"><span class="n">' +
          (i + 1) +
          '</span><span class="sem-ic">🎓</span><div><b>' +
          esc(x.mnom || semMnom(x.mid || x.m, ld)) +
          '</b><small>' +
          esc(x.d ? String(x.d).split('-').reverse().join('.') : x.ts ? dd(x.ts) : '') +
          (x.lec ? ' · ma’ruza' : '') +
          (x.room ? ' · xona ' + esc(x.room) : '') +
          '</small></div><em>' +
          (x.room ? 'Hisobot ›' : '') +
          '</em></' +
          (x.room ? 'a' : 'div') +
          '>'
        );
      })
      .join('') || '<p class="sub2">Hali seminar o‘tkazilmagan.</p>') +
    '</div></div>';
  return h;
}
function semBody() {
  var g = SEMK.g,
    ld = SEMK.ld[g],
    jh = ld.fan == 'jh',
    o = {
      gr: g,
      drv: 1,
      plan: SEMK.st.map(function (s) {
        var x = { k: s.k, n: s.n };
        if (s.sec) x.sec = s.sec;
        if (jh && SEMK.mids.length > 1) x.ts = SEMK.mids.slice();
        return x;
      }),
    };
  if (jh) o.mid = SEMK.mids[SEMK.mids.length - 1];
  else {
    o.mid = SEMK.mids.length == 1 ? SEMK.mids[0] : SEMK.mids[0][0] + 'mx';
    o.ts = SEMK.mids.slice();
  }
  if (SEMK.lo) o.lec = SEMK.lec.slice();
  var ag = SEMK.lo
    ? []
    : SEMK.ag
        .split(/[,;\n]+/)
        .map(function (x) {
          return x.trim().slice(0, 12);
        })
        .filter(Boolean)
        .slice(0, 12);
  if (SEMK.so == 1) o.solo = 1;
  if (SEMK.so && ag.length) o.ag = ag;
  if (SEMK.so == 2 && !SEMK.lo && ag.length < 2) o.err = 'ag';
  return o;
}
function semOpen() {
  var g = SEMK.g;
  if (!g) return toast('Guruh yo‘q');
  if (SEMK.lo && SEMK.lec.length < 2) return toast('Ma’ruza uchun kamida 2 ta guruhni belgilang');
  if (!SEMK.mids.length) return toast('Mavzuni tanlang');
  if (!SEMK.st.length) return toast('Rejaga kamida 1 ta bosqich qo‘shing');
  var o = semBody();
  if (o.err) return toast('Kamida 2 ta akademik guruh kiriting');
  SEMK.busy = 1;
  route();
  tapi('ses.open', o).then(function (r) {
    SEMK.busy = 0;
    if (!r || !r.room) {
      route();
      return toast(
        'Ochib bo‘lmadi: ' +
          ({
            list: 'mavzuda savol yetarli emas',
            bad: 'mavzu tanlanmagan',
            ag: 'kamida 2 ta akademik guruh kerak',
            lec: 'ma’ruza uchun kamida 2 guruh',
            role: 'bu guruhga ruxsat yo‘q',
            net: 'aloqa yo‘q',
          }[r && r.err] ||
            (r && r.err) ||
            'aloqa'),
      );
    }
    delete SEMK.ld[g];
    location.hash = '#/pult/' + r.room;
  });
}
function semSavePlan() {
  var ld = SEMK.ld[SEMK.g];
  mdl(
    '<h3>Rejani saqlash</h3><p class="sub2">«Mening rejalarim» ro‘yxatiga qo‘shiladi (ko‘pi bilan 20 ta).</p><input id="semplN" maxlength="40" placeholder="Masalan: Duel bilan tezkor" style="width:100%;margin:12px 0"><div class="acts2"><button class="ghost" data-x>Bekor</button><button class="pill" data-sem="savego">Saqlash</button></div>',
  );
  SEMP.cb = function () {
    var n = ($('semplN') || {}).value || '';
    if (!n.trim()) return (toast('Nom yozing'), false);
    tapi('ses.plan.save', { name: n.trim(), fan: ld.fan, plan: SEMK.st }).then(function (r) {
      if (r && r.ok) {
        ld.plans.push(r.plan);
        SEMK.src = 'p' + r.plan.id;
        closeAll();
        toast('Reja saqlandi ✓');
        route();
      } else
        toast(
          r && r.err == 'full'
            ? '20 ta reja to‘lgan — birini o‘chiring'
            : r && r.err == 'plan'
              ? 'Rejada bosqich yetarli emas'
              : 'Saqlanmadi',
        );
    });
  };
}
function semDkPair() {
  mdl(
    '<h3>Doskani ulash</h3><p class="sub2">Doska ekranidagi 4 raqamli kodni yoki QR havolasini kiriting.</p><input id="semdkC" placeholder="1234" style="width:100%;margin:12px 0"><div class="acts2"><button class="ghost" data-x>Bekor</button><button class="pill" data-sem="dkgo">Ulash</button></div>',
  );
  SEMP.cb = function () {
    var t = (($('semdkC') || {}).value || '').trim();
    if (!t) return false;
    tapi('dk.pair', /^\d{4}$/.test(t) ? { code: t } : { scan: t }).then(function (r) {
      if (r && r.ok) {
        closeAll();
        toast('📺 ' + (r.name || 'Doska') + ' ulandi ✓');
        delete SEMK.ld[SEMK.g];
        route();
      } else toast('Kod noto‘g‘ri yoki eskirgan');
    });
    return false;
  };
}

/* ---------- #/pult/XONA: lobbi → pult → hisobot ---------- */
V.pult = function (a) {
  if (guest) return loginNeed();
  var room = String(a[1] || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6),
    rep = a[2] == 'rep';
  if (!TK) {
    tkLoad();
    var iv = setInterval(function () {
      if (TK) {
        clearInterval(iv);
        if (onR(/#\/pult/)) route();
      }
    }, 300);
    return '<div class="cd gl"><p class="sub2">Yuklanmoqda…</p></div>';
  }
  if (TK.err) return '<div class="cd gl"><p class="sub2">Pult faqat ustozlar uchun.</p></div>';
  var same = SEMP.room == room && (rep ? SEMP.mode == 'rep' : SEMP.mode != 'rep') && (SEMP.P || SEMP.R);
  setTimeout(function () {
    if (same) semDraw();
    else semStart(room, rep);
  }, 0);
  return (
    '<div class="hd sem-hd"><div><h2>Seminar pulti</h2><span class="sub2">Xona ' +
    esc(room) +
    '</span></div><a class="ghost" href="#/sinf">‹ Sinflar</a></div><div id="semv" class="sem"><div class="cd gl"><p class="sub2">Yuklanmoqda…</p></div></div>'
  );
};
function semStart(room, rep) {
  semStop();
  SEMP.room = room;
  SEMP.P = null;
  SEMP.R = null;
  SEMP.w = {};
  SEMP.pend = [];
  SEMP.studs = [];
  if (rep) {
    SEMP.mode = 'rep';
    return semRep();
  }
  SEMP.mode = '';
  semRefresh(1).then(function () {
    if (SEMP.room != room || SEMP.mode == 'rep') return;
    semWsStart(room);
    SEMP.iv = setInterval(function () {
      if (!$('semv')) return semStop();
      semTick();
      if (!SEMWS.auth && !document.hidden && Date.now() - SEMP.at > (SEMP.mode == 'lobby' ? 4000 : 3000)) semRefresh();
    }, 1000);
  });
}
function semStop() {
  clearTimeout(SEMP.rt);
  clearInterval(SEMP.iv);
  SEMP.iv = null;
  semWsStop();
}
function semRefresh(now) {
  clearTimeout(SEMP.rt);
  if (!now) {
    SEMP.rt = setTimeout(function () {
      semRefresh(1);
    }, 300);
    return Promise.resolve();
  }
  var room = SEMP.room;
  if (!room) return Promise.resolve();
  SEMP.at = Date.now();
  return Promise.all([tapi('ses.pult', { room: room }), tapi('dk.state', { room: room })]).then(function (r) {
    if (room != SEMP.room) return;
    var P = r[0],
      d = r[1];
    SEMP.at = Date.now();
    if (!P || !P.ok) {
      if (P && (P.err == 'room' || P.err == 'role')) {
        semStop();
        SEMP.mode = 'x';
        semPut(
          '<div class="cd gl" style="padding:28px"><h2 style="font-size:22px">' +
            (P.err == 'role' ? 'Bu xona sizning guruhingizniki emas' : 'Seminar topilmadi yoki yopilgan') +
            '</h2><p class="sub2" style="margin:8px 0 14px">Yangi seminarni Sinflar › Seminar bo‘limida oching.</p><a class="pill" href="#/sinf">Sinflarga qaytish</a></div>',
        );
      }
      return;
    }
    var was = SEMP.P && SEMP.P.st.ph;
    SEMP.P = P;
    SEMP.pend = (d && d.pend) || SEMP.pend;
    SEMP.skew = P.st.sv ? P.st.sv - Date.now() : SEMP.skew;
    if (P.st.ended) {
      semStop();
      SEMP.mode = 'rep';
      return semRep();
    }
    SEMP.mode = P.st.ph == 'lobby' ? 'lobby' : 'pult';
    if (was !== P.st.ph && P.st.ph == 'q') SEMP.w = {};
    if (SEMP.mode == 'lobby')
      return tapi('ses.data', { room: room }).then(function (x) {
        if (room != SEMP.room) return;
        if (x && x.ok) SEMP.studs = x.students || [];
        semDraw();
      });
    semDraw();
  });
}
function semPut(h) {
  var v = $('semv');
  if (!v) {
    semStop();
    return 0;
  }
  v.innerHTML = h;
  return 1;
}
function semDraw() {
  if (SEMP.down) {
    SEMP.dirty = 1;
    return;
  }
  SEMP.dirty = 0;
  if (SEMP.mode == 'rep') return semRepDraw();
  if (!SEMP.P) return;
  if (SEMP.mode == 'lobby') {
    var q = $('semqr'),
      keep = q && q.firstChild ? q : null;
    if (!semPut(semLobbyHtml())) return;
    var nq = $('semqr');
    if (keep && nq) nq.parentNode.replaceChild(keep, nq);
    else qrIn('semqr', semJoinUrl(SEMP.room));
    return;
  }
  if (semPut(semPultHtml())) semTick();
}
function semPendHtml() {
  var P = SEMP.P;
  if (!SEMP.pend.length) return '';
  return (
    '<div class="cd gl sem-cd"><div class="sem-lb">Kirish so‘rovlari · ' +
    SEMP.pend.length +
    ' (jurnalda yo‘q)</div><div class="tl">' +
    SEMP.pend
      .map(function (p) {
        return (
          '<div class="tr sem-pr">' +
          av(p.name) +
          '<div><b>' +
          esc(p.name) +
          '</b><small>' +
          esc(semGrN(P.gr)) +
          (p.team ? ' · ' + esc(p.team) : '') +
          '</small></div><div class="acts3"><button class="ghost" data-sem="pok" data-v="' +
          esc(p.sid) +
          '">Bugungi seminarga</button><button class="ghost" data-sem="padd" data-v="' +
          esc(p.sid) +
          '">Guruhga</button><button class="ghost" data-sem="pno" data-v="' +
          esc(p.sid) +
          '" aria-label="Rad etish">✕</button></div></div>'
        );
      })
      .join('') +
    '</div></div>'
  );
}
function semHead(P, sub) {
  return (
    '<div class="cd gl sem-top"><div><b>' +
    esc(P.lec ? P.lec.join(' · ') + ' · ma’ruza' : semGrN(P.gr)) +
    '</b><small>' +
    esc(P.mnom || semMnom(P.mid)) +
    (sub ? ' · ' + sub : '') +
    '</small></div>' +
    (P.st.pz
      ? '<span class="sem-chip g">⏸ Pauza</span>'
      : P.st.lk
        ? '<span class="sem-chip">🔒 Qulf</span>'
        : '<span class="sem-chip ok"><span class="live-dot"></span>Jonli</span>') +
    '</div>'
  );
}
function semLobbyHtml() {
  var P = SEMP.P,
    room = SEMP.room,
    S = SEMP.studs,
    T = {},
    solo = S.every(function (s) {
      return !s.team || s.team == s.name;
    }); // «har kim o'zi»: jamoa = ism — guruhlamay
  S.forEach(function (s) {
    var k = solo ? 'Talabalar' : s.team;
    (T[k] = T[k] || []).push(s.name);
  });
  var ns = P.st.ns || 0;
  return (
    semHead(P, ns ? ns + ' bosqich' : '') +
    '<div class="sem-lob"><div class="cd gl sem-qrc"><div class="qrb sem-qr" id="semqr"></div><div class="sem-code"><small>Xona kodi</small><b>' +
    esc(room) +
    '</b><span class="sub2">Talabalar Telegram’dagi DOYSE ilovasida QR ni skanerlaydi yoki kodni kiritadi. Ro‘yxatdagilar o‘zi kiradi.</span><div class="acts2"><a class="ghost" href="/doska" target="_blank" rel="noopener">📺 Doskani ochish</a><button class="ghost" data-copy="' +
    esc(semJoinUrl(room)) +
    '">Havolani nusxalash</button></div><span class="sub2 sem-mu">' +
    (P.bd
      ? '● Doska ulangan — QR doskada ham ko‘rinadi'
      : 'Doska ulanmagan — savollar talabalar telefonida to‘liq chiqadi') +
    '</span></div></div>' +
    '<div class="cd gl"><div class="sem-lb">Kirganlar · <b>' +
    S.length +
    '</b></div>' +
    (S.length
      ? Object.keys(T)
          .sort()
          .map(function (t) {
            return (
              '<div class="sem-tm"><small>' +
              esc(t) +
              ' · ' +
              T[t].length +
              '</small><div class="sem-nm">' +
              T[t]
                .map(function (n) {
                  return '<span>' + av(n) + esc(n) + '</span>';
                })
                .join('') +
              '</div></div>'
            );
          })
          .join('')
      : '<p class="sub2">Hali hech kim kirmadi — QR ni ko‘rsating.</p>') +
    '</div></div>' +
    semPendHtml() +
    '<div class="acts2 sem-go"><button class="pill" data-sem="next">▶ Seminarni boshlash</button><button class="ghost" data-sem="end">✕ Seminarni bekor qilish</button></div>'
  );
}
function semLeft() {
  var s = SEMP.P && SEMP.P.st;
  if (!s || s.ph != 'q') return null;
  if (s.pz) return s.left || 0;
  return Math.max(0, (s.dl || 0) - (Date.now() + SEMP.skew));
}
function semTick() {
  var e = $('semleft');
  if (!e) return;
  var l = semLeft();
  e.textContent = l == null ? '—' : '⏱ ' + Math.floor(l / 60000) + ':' + semP2(Math.ceil(l / 1000) % 60);
}
function semQHtml(P) {
  var q = P.q,
    D = P.dist || {},
    tot = 0,
    k;
  for (k in D) tot += D[k];
  tot = tot || 1;
  var lv = ['', 'oson', 'o‘rta', 'qiyin'][q.d] || '',
    h =
      '<div class="sem-q"><small>' +
      esc(q.ttl || 'Savol') +
      (lv ? ' · ' + lv : '') +
      '</small><p>' +
      esc(String(q.t || '')) +
      '</p>';
  if (Array.isArray(q.o) && q.o.length)
    h += q.o
      .map(function (o, j) {
        var n = D[String(j)] || 0,
          p = Math.round((n * 100) / tot),
          ok = j === q.c;
        return (
          '<div class="sem-op' +
          (ok ? ' ok' : '') +
          '"><div><span class="sem-k">' +
          'ABCDEF'[j] +
          '</span><span>' +
          esc(String(o)) +
          '</span><b>' +
          p +
          '%</b></div><i><i style="width:' +
          p +
          '%"></i></i></div>'
        );
      })
      .join('');
  if (q.iz || q.sx)
    h +=
      '<details class="sem-iz"><summary>💡 Izoh va manba</summary><p>' +
      esc(q.iz || '') +
      '</p>' +
      (q.sx ? '<p class="sem-sx">(Manba: ' + esc(String(q.sx).replace(/^\(Manba:\s*|\)$/g, '')) + ')</p>' : '') +
      '</details>';
  var A = P.al || [];
  if (A.length) {
    var avg =
      A.reduce(function (a, x) {
        return a + x.ms;
      }, 0) / A.length;
    h +=
      '<div class="sem-lb" style="margin-top:12px">⏱ Javob berganlar · o‘rtacha ' +
      (avg / 1000).toFixed(1).replace('.', ',') +
      ' s</div><div class="sem-al">' +
      A.map(function (x) {
        return (
          '<div><span>' +
          (x.ok ? '✅' : '❌') +
          '</span><span>' +
          esc(x.n) +
          '</span><b>' +
          (x.ms / 1000).toFixed(1).replace('.', ',') +
          ' s</b></div>'
        );
      }).join('') +
      '</div>';
  }
  return h + '</div>';
}
function semDuel(d) {
  var real = d.p.filter(function (x) {
      return x[1] !== '~';
    }),
    sh = d.p.length - real.length,
    W = d.wn || {},
    L = Object.keys(W)
      .sort(function (a, b) {
        return W[b] - W[a];
      })
      .slice(0, 6),
    nm = d.ph == 'sw' ? 'Swiss · raund ' + (d.k + 1) + '/' + d.ns : d.ph == 'sf' ? 'Yarim final' : 'Final';
  return (
    '<div class="cd gl sem-cd"><div class="sem-lb">⚔️ Duel · ' +
    nm +
    '</div>' +
    (d.ph == 'sw'
      ? '<p class="sub2">' +
        real.length +
        ' juftlik' +
        (sh ? ' + ' + sh + ' soyaga qarshi' : '') +
        '</p><div class="tl">' +
        L.map(function (t, i) {
          return (
            '<div class="tr"><span class="n">' +
            (i + 1) +
            '</span>' +
            av(t) +
            '<div><b>' +
            esc(t) +
            '</b></div><em>' +
            W[t] +
            ' g‘alaba</em></div>'
          );
        }).join('') +
        '</div>'
      : '<div class="tl">' +
        real
          .map(function (x) {
            return '<div class="tr sem-tr2"><div><b>' + esc(x[0]) + ' ⚔ ' + esc(x[1]) + '</b></div></div>';
          })
          .join('') +
        '</div><p class="sub2">Qolganlar tomosha qiladi.</p>') +
    '</div>'
  );
}
function semPultHtml() {
  var P = SEMP.P,
    s = P.st,
    q = P.q,
    c = P.cnt || {},
    kn = semKn(s.kind),
    end = s.ended,
    pct = c.ans ? Math.round((c.ok * 100) / c.ans) : 0,
    main = s.ph == 'q' ? (s.reveal ? 'Keyingi ▶' : 'Javobni ochish ▶') : s.ph == 'se' ? 'Keyingi bosqich ▶' : 'Davom ▶',
    h = semHead(P, (s.si || 0) + 1 + '/' + (s.ns || 1) + ' bosqich · ' + kn[0] + ' ' + kn[1]);
  h += '<div class="sem-pg"><div class="sem-pm">';
  h +=
    '<div class="cd gl sem-cd"><div class="sem-ph"><b>' +
    (s.ph == 'q' ? s.idx + 1 + '-savol / ' + s.qn : esc(SEM_PH[s.ph] || s.ph)) +
    '</b>' +
    (s.ph == 'q' ? '<span class="sem-chip g" id="semleft">⏱</span>' : '') +
    '</div>';
  if (s.ph == 'q')
    h +=
      '<div class="sem-ans"><div class="sem-bar"><i id="semring" style="width:' +
      (c.act ? Math.round((c.ans / c.act) * 100) : 0) +
      '%"></i></div><div class="sem-anst"><b><span id="semans">' +
      (c.ans || 0) +
      '</span> / <span id="semof">' +
      (c.act || 0) +
      '</span></b> javob berdi · to‘g‘ri <b style="color:var(--ok)">' +
      pct +
      '%</b>' +
      (P.out.length ? ' · <span style="color:var(--no)">' + P.out.length + ' chiqdi</span>' : '') +
      (s.reveal ? ' · 👁 ochiq' : '') +
      '</div></div>' +
      (q ? semQHtml(P) : '');
  else if (s.ph == 'se')
    h +=
      '<p class="sub2">' +
      esc(kn[1]) +
      ' bosqichi yakunlandi. Natija va TOP-5 doskada. Keyingi bosqichni o‘zingiz boshlaysiz.</p>';
  else if (s.ph == 'vote' || s.ph == 've') h += '<p class="sub2">Talabalar telefonida ovoz berishmoqda.</p>';
  h += '</div>';
  if (s.ph == 'q' && P.duel) h += semDuel(P.duel);
  if (s.ph == 'q' && !s.reveal && q)
    h +=
      '<div class="mdt sem-mdt"><button data-sem="c" data-v="swap">🔄 Boshqa savol</button><button data-sem="c" data-v="skip">⏭ O‘tkazish</button><button data-sem="bad">⚠ Xato/bahsli</button></div>';
  if (s.ph == 'q')
    h +=
      '<div class="mdt sem-mdt"><span class="sub2" style="align-self:center">Keyingilar:</span>' +
      [
        [1, '⬆ Qiyinroq'],
        [-1, '⬇ Osonroq'],
        [0, 'Aralash'],
      ]
        .map(function (x) {
          return (
            '<button data-sem="lv" data-v="' +
            x[0] +
            '" aria-pressed="' +
            ((P.lv || 0) == x[0]) +
            '">' +
            x[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>';
  if (s.ph == 'q') {
    var M = P.miss || [];
    h +=
      '<div class="cd gl sem-cd"><div class="sem-lb">Javob bermaganlar · ' +
      M.length +
      '</div><div class="sem-nm sem-nmb">' +
      (M.map(function (m, i) {
        var w = SEMP.w[m.n];
        return (
          '<button data-sem="watch" data-v="m' +
          i +
          '" class="' +
          (w ? 'on' : '') +
          '">' +
          av(m.n) +
          esc(m.n) +
          (w ? ' 👀' : '') +
          '</button>'
        );
      }).join('') || '<span class="sub2">Hamma javob berdi ✓</span>') +
      '</div><p class="sub2 sem-mu">Ismni bosing — talabaga ovozsiz «👀 Ustoz kuzatyapti» boradi.</p></div>';
  }
  if (P.out.length)
    h +=
      '<div class="cd gl sem-cd"><div class="sem-lb">Ilovadan chiqqanlar · ' +
      P.out.length +
      '</div><div class="tl">' +
      P.out
        .slice(0, 12)
        .map(function (o, i) {
          return (
            '<div class="tr sem-pr">' +
            av(o.n) +
            '<div><b>' +
            esc(o.n) +
            '</b><small>' +
            ago(o.lt) +
            (o.lock ? ' · javob yopildi' : '') +
            (o.t ? ' · ' + esc(o.t) : '') +
            ' · ' +
            o.ex +
            ' marta</small></div><div class="acts3"><button class="ghost" data-sem="watch" data-v="o' +
            i +
            '" aria-label="Kuzatyapti">👀</button></div></div>'
          );
        })
        .join('') +
      '</div></div>';
  h += semPendHtml() + '</div><div class="sem-pc">';
  if (!end) {
    h +=
      '<div class="cd gl sem-cd sem-ctl"><button class="pill sem-main" data-sem="next">' +
      main +
      '</button><div class="sem-big">' +
      '<button class="ghost' +
      (s.pz ? ' on' : '') +
      '" data-sem="c" data-v="' +
      (s.pz ? 'resume' : 'pause') +
      '"' +
      (s.ph != 'q' ? ' disabled' : '') +
      '><b>' +
      (s.pz ? '▶' : '⏸') +
      '</b>' +
      (s.pz ? 'Davom' : 'Pauza') +
      '</button>' +
      '<button class="ghost" data-sem="reveal"' +
      (s.ph != 'q' || s.reveal ? ' disabled' : '') +
      '><b>' +
      ic2(I3.eye, 18) +
      '</b>Javobni ochish</button>' +
      '<button class="ghost' +
      (s.rk ? ' on' : '') +
      '" data-sem="c" data-v="rank"><b>' +
      ic2(I3.cup, 18) +
      '</b>Reyting</button>' +
      '<button class="ghost" data-sem="c" data-v="prev"' +
      (s.ph == 'q' && s.idx > 0 ? '' : ' disabled') +
      '><b>◀</b>Oldingi</button></div>' +
      '<div class="mdt sem-mdt"><button data-sem="c" data-v="t15">+15 s</button><button data-sem="c" data-v="lock" aria-pressed="' +
      !!s.lk +
      '">' +
      ic2(I3.lock, 16) +
      (s.lk ? ' Ekranlarni ochish' : ' Ekranlarni qulflash') +
      '</button><button data-sem="c" data-v="qr" aria-pressed="' +
      !!s.qr +
      '">Katta QR</button></div></div>' +
      '<div class="cd gl sem-cd"><div class="sem-lb">' +
      ic2(I3.vid, 16) +
      ' Doska ' +
      (P.bd ? '<b style="color:var(--ok)">ulangan</b>' : 'ulanmagan') +
      ' · ovoz</div>' +
      [
        ['snd', 'Effektlar', 'To‘g‘ri javob, taymer, g‘alaba', s.snd],
        ['mus', 'Fon musiqasi', 'Savol paytida past ovozda', s.mus],
        ['aa', 'Avtomatik o‘tish', 'Javob ochilgach 6 s dan keyin keyingi savol', s.aa],
      ]
        .map(function (x) {
          return (
            '<div class="sem-tg"><div><b>' +
            x[1] +
            '</b><small>' +
            x[2] +
            '</small></div><button role="switch" aria-checked="' +
            !!x[3] +
            '" aria-label="' +
            esc(x[1]) +
            '" data-sem="tg" data-v="' +
            x[0] +
            '" data-on="' +
            (x[3] ? 1 : 0) +
            '"><i></i></button></div>'
          );
        })
        .join('') +
      '<a class="ghost sem-dka" href="/doska" target="_blank" rel="noopener">Doskani ochish</a></div>' +
      '<button class="ghost sem-end" data-sem="end">Seminarni yakunlash</button>';
  }
  return h + '</div></div>';
}
function semCmd(c, v) {
  if (SEMP.busy) return;
  SEMP.busy = 1;
  var s = (SEMP.P && SEMP.P.st) || {},
    o = { room: SEMP.room, c: c };
  if (c == 'next' || c == 'reveal') o.at = s.at;
  if (v != null) o.v = v;
  return tapi('ses.cmd', o).then(function (r) {
    SEMP.busy = 0;
    if (!r || r.err == 'net') {
      toast('Yuborilmadi — internetni tekshiring');
      return;
    }
    if (r.err == 'stale' && r.st) {
      SEMP.P.st = r.st;
      toast('Holat yangilandi — yana bir bor bosing');
      return semRefresh(1);
    }
    if (r.err) return toast(r.err == 'none' ? 'Shu mavzu va qiyinlikda boshqa savol qolmadi' : uiErr(r.err));
    var T = {
      skip: '⏭ O‘tkazildi — ballga ta’sir qilmaydi',
      bad: '⚠ Belgilandi: seminardan chiqdi, admin navbatida',
      swap: '🔄 Boshqa savol',
      lv: v > 0 ? '⬆ Keyingi savollar qiyinroq' : v < 0 ? '⬇ Keyingi savollar osonroq' : 'Aralash tartib',
    }[c];
    if (T) toast(T);
    if (r.end || (r.st && r.st.ended)) {
      semStop();
      if (c == 'end' && SEMP.mode == 'lobby' && !r.id) {
        toast('Seminar bekor qilindi');
        location.hash = '#/sinf';
        return;
      }
      SEMP.mode = 'rep';
      return semRep();
    }
    if (r.st) {
      SEMP.P.st = r.st;
      SEMP.skew = r.st.sv ? r.st.sv - Date.now() : SEMP.skew;
    }
    if (c == 'next' && r.st && r.st.ph == 'q') SEMP.w = {};
    semRefresh(1);
  });
}
function semPend(sid, ok, add) {
  tapi(ok ? 'ses.approve' : 'ses.reject', { room: SEMP.room, sid: sid, add: add ? 1 : 0 }).then(function (r) {
    toast(
      r && r.ok
        ? ok
          ? add
            ? 'Guruhga qo‘shildi ✓'
            : 'Bugungi seminarga qo‘shildi ✓'
          : 'Rad etildi'
        : uiErr(r && r.err),
    );
    semRefresh(1);
  });
}
function semWatch(v, b) {
  var P = SEMP.P,
    x = v[0] == 'm' ? (P.miss || [])[+v.slice(1)] : (P.out || [])[+v.slice(1)];
  if (!x) return;
  tapi('ses.watch', { room: SEMP.room, sids: x.sids }).then(function (r) {
    if (r && r.ok) {
      SEMP.w[x.n] = 1;
      if (b && v[0] == 'm') {
        b.classList.add('on');
        if (!/👀/.test(b.textContent)) b.appendChild(document.createTextNode(' 👀'));
      }
      toast(r.n ? '👀 yuborildi' : 'Talaba hozir ilovada emas');
    } else toast(uiErr(r && r.err));
  });
}

/* ---------- WebSocket (role=t): {t:'chg'} — o'zgarish, {t:'ba'} — javob berganlar soni; uzilsa 1/3/8/15 s, yo'q bo'lsa — so'rov ---------- */
function semWsStop() {
  SEMWS.room = '';
  clearTimeout(SEMWS.t);
  clearInterval(SEMWS.ping);
  var w = SEMWS.ws;
  SEMWS.ws = null;
  SEMWS.auth = 0;
  if (w) {
    try {
      w.onclose = null;
      w.close();
    } catch (e) {}
  }
}
function semWsStart(room) {
  semWsStop();
  if (!('WebSocket' in window)) return;
  SEMWS.room = room;
  SEMWS.retry = 0;
  semWsConnect();
}
function semWsConnect() {
  var room = SEMWS.room,
    ws;
  if (!room || SEMWS.ws) return;
  try {
    ws = new WebSocket(
      (location.protocol == 'https:' ? 'wss://' : 'ws://') +
        location.host +
        '/api/ws?role=t&room=' +
        encodeURIComponent(room),
    );
  } catch (e) {
    return;
  }
  SEMWS.ws = ws;
  ws.onopen = function () {
    SEMWS.retry = 0;
    clearInterval(SEMWS.ping);
    SEMWS.ping = setInterval(function () {
      try {
        ws.send('ping');
      } catch (e) {}
    }, 25000);
    try {
      ws.send(JSON.stringify({ id: 1, a: 'auth', tok: TK.tok }));
    } catch (e) {}
  };
  ws.onmessage = function (e) {
    if (e.data === 'pong') return;
    var m;
    try {
      m = JSON.parse(e.data);
    } catch (x) {
      return;
    }
    if (m.id === 1) {
      SEMWS.auth = m.r && m.r.ok ? 1 : 0;
      if (SEMWS.auth) semRefresh();
      return;
    }
    if (m.t === 'ba' && SEMP.P && SEMP.mode == 'pult') {
      var c = SEMP.P.cnt;
      c.ans = m.n;
      c.act = m.of;
      var a = $('semans'),
        o = $('semof'),
        rg = $('semring');
      if (a) a.textContent = m.n;
      if (o) o.textContent = m.of;
      if (rg) rg.style.width = (m.of ? Math.round((m.n / m.of) * 100) : 0) + '%';
      clearTimeout(SEMP.rt);
      SEMP.rt = setTimeout(function () {
        semRefresh(1);
      }, 1500);
      return;
    }
    if (m.t === 'chg') semRefresh();
  };
  ws.onclose = function () {
    clearInterval(SEMWS.ping);
    if (SEMWS.ws !== ws) return;
    SEMWS.ws = null;
    SEMWS.auth = 0;
    if (SEMWS.room !== room) return;
    SEMWS.t = setTimeout(semWsConnect, [1000, 3000, 8000, 15000][Math.min(SEMWS.retry++, 3)]);
    semRefresh();
  };
  ws.onerror = function () {};
}

/* ---------- hisobot ---------- */
// seminar tugadi — Sinflar tablari (jurnal, vazifa, o'tgan seminarlar) keshdan emas, qayta yuklansin
function semFresh() {
  var P = SEMP.P;
  if (!P) return;
  [P.gr].concat(P.lec || []).forEach(function (g) {
    delete SDATA[g];
    delete GM[g];
    delete VZ[g];
    delete SEMK.ld[g];
  });
}
function semRep() {
  var room = SEMP.room;
  semFresh();
  semPut('<div class="cd gl"><p class="sub2">Hisobot tayyorlanmoqda…</p></div>');
  tapi('ses.report', { room: room }).then(function (r) {
    if (room != SEMP.room) return;
    SEMP.R = r || { err: 'net' };
    semRepDraw();
  });
}
function semRepDraw() {
  var r = SEMP.R;
  if (!r) return;
  if (!r.ok)
    return semPut(
      '<div class="cd gl" style="padding:28px"><h2 style="font-size:22px">Hisobot ochilmadi</h2><p class="sub2" style="margin:8px 0 14px">' +
        (r.err == 'room' ? 'Batafsil hisobot 36 soat saqlanadi. Natijalar «Jurnal» bo‘limida.' : esc(uiErr(r.err))) +
        '</p><a class="pill" href="#/sinf">Sinflarga qaytish</a></div>',
    );
  var T = r.teams || [],
    tmax = Math.max.apply(
      null,
      [1].concat(
        T.map(function (x) {
          return x.p || 0;
        }),
      ),
    ),
    M = ['🥇', '🥈', '🥉'],
    hard = r.hard,
    i = 0;
  SEMP.rows = [];
  var row = function (x, k) {
    var j = SEMP.rows.push({ gr: r.gr, name: x.n, k: k, pct: x.pct, topic: r.mnom || semMnom(r.mid) }) - 1;
    return (
      '<div class="tr sem-pr">' +
      av(x.n) +
      '<div><b>' +
      esc(x.n) +
      '</b><small>' +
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
      '</small></div><div class="acts3"><button class="ghost" data-sem="nudge" data-v="' +
      j +
      '">' +
      (k == 'p' ? '👏 Maqtash' : '🔔 Eslatish') +
      '</button></div></div>'
    );
  };
  var h =
    '<div class="cd gl sem-top"><div><b>Dars hisoboti · ' +
    esc(r.lec ? r.lec.join(' · ') : semGrN(r.gr)) +
    '</b><small>' +
    esc(r.mnom || semMnom(r.mid)) +
    ' · ' +
    esc(
      String(r.d || '')
        .split('-')
        .reverse()
        .slice(0, 2)
        .join('.'),
    ) +
    (r.t0 ? ' · ' + semTm(r.t0) + '–' + semTm(r.t1 || Date.now()) : '') +
    ' · xona ' +
    esc(r.room || SEMP.room) +
    '</small></div><span class="sem-chip">🏁 Yakunlangan</span></div>' +
    '<div class="kpis">' +
    [
      [((r.att && r.att.x) || 0) + '/' + ((r.att && r.att.y) || 0), 'davomat'],
      [(r.avg || 0) + '%', 'o‘rtacha natija'],
      [r.min || 0, 'daqiqa'],
      [(r.stars || []).length, 'yulduz'],
    ]
      .map(function (x) {
        return '<div class="cd gl"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>';
      })
      .join('') +
    '</div><div class="sem-pg"><div class="sem-pm">';
  if (hard && hard.t)
    h +=
      '<div class="cd gl sem-cd"><div class="sem-lb">Eng qiyin savol</div><p>' +
      esc(String(hard.t).slice(0, 240)) +
      '</p><div class="sem-bar sem-bad"><i style="width:' +
      (hard.ok || 0) +
      '%"></i></div><p class="sub2">' +
      (hard.ok || 0) +
      '% to‘g‘ri · ' +
      (hard.n || 0) +
      ' kishi javob berdi · keyingi darsda 5 daqiqa takror tavsiya etiladi</p></div>';
  if ((r.stars || []).length)
    h +=
      '<div class="cd gl sem-cd"><div class="sem-lb">Yulduzlar ⭐</div><div class="tl">' +
      r.stars
        .slice(0, 6)
        .map(function (x) {
          return row(x, 'p');
        })
        .join('') +
      '</div></div>';
  if ((r.behind || []).length)
    h +=
      '<div class="cd gl sem-cd"><div class="sem-lb">Ortda qolayotganlar</div><div class="tl">' +
      r.behind
        .slice(0, 10)
        .map(function (x) {
          return row(x, 'r');
        })
        .join('') +
      '</div></div>';
  h += '</div><div class="sem-pc">';
  if (T.length > 1)
    h +=
      '<div class="cd gl sem-cd"><div class="sem-lb">Jamoalar</div>' +
      T.map(function (x, i) {
        return (
          '<div class="sem-trw"><span>' +
          (M[i] || i + 1) +
          '</span><b>' +
          esc(x.n) +
          '</b><div class="sem-bar"><i style="width:' +
          Math.round(((x.p || 0) / tmax) * 100) +
          '%"></i></div><em>' +
          Math.round(x.p || 0) +
          '</em></div>'
        );
      }).join('') +
      '</div>';
  if (r.att && (r.att.absent || []).length)
    h +=
      '<div class="cd gl sem-cd"><div class="sem-lb">Kelmaganlar · ' +
      r.att.absent.length +
      '</div><p class="sub2">' +
      r.att.absent.map(esc).join(', ') +
      '</p></div>';
  h += '<div class="acts2"><a class="pill" href="#/sinf">Yangi seminar</a></div></div></div>';
  semPut(h);
}
var SEM_NE = {
  quiet: 'Tunda (22:00–08:00) eslatma yuborilmaydi — ertalab qayta urinib ko‘ring',
  often: 'Bu talabaga 6 soat ichida xabar yuborilgan',
  limit: 'Bugungi 40 ta xabar limiti tugadi',
  cap: 'Talabaning bugungi bot xabarlari limiti to‘lgan',
  nf: 'Talaba botda topilmadi',
  bot: 'Bot ulanmagan',
};
function semNudge(j) {
  var x = SEMP.rows[j],
    p = x.k == 'p';
  if (!x) return;
  mdl(
    '<h3>' +
      (p ? '👏 Maqtash' : '🔔 Eslatish') +
      ' · ' +
      esc(x.name) +
      '</h3><p class="sub2">Shaxsiy xabar bot orqali boradi. Matnni tahrirlashingiz mumkin.</p><textarea id="semndT" rows="6" maxlength="700" style="width:100%;margin:12px 0" placeholder="Matn tayyorlanmoqda…"></textarea><div class="acts2"><button class="ghost" data-x>Bekor</button><button class="pill" id="semndB" data-sem="ndgo">Yuborish</button></div>',
  );
  var o = { gr: x.gr, name: x.name, k: x.k, dry: 1 };
  if (x.pct != null) o.pct = x.pct;
  if (x.topic) o.topic = x.topic;
  tapi('stud.nudge', o).then(function (r) {
    var t = $('semndT');
    if (!t) return;
    if (r && r.ok) t.value = r.text;
    else {
      t.placeholder = SEM_NE[r && r.err] || 'Matnni o‘zingiz yozing';
      if (r && r.err == 'often') $('semndB').disabled = true;
    }
  });
  SEMP.cb = function () {
    var t = (($('semndT') || {}).value || '').trim();
    if (!t) return (toast('Matn yozing'), false);
    $('semndB').disabled = true;
    tapi('stud.nudge', { gr: x.gr, name: x.name, k: x.k, text: t }).then(function (r) {
      if (r && r.ok) {
        closeAll();
        toast('Yuborildi ✓');
      } else {
        var b = $('semndB');
        if (b) b.disabled = false;
        toast(SEM_NE[r && r.err] || uiErr(r && r.err));
      }
    });
    return false;
  };
}

/* ---------- bosishlar (bitta tinglovchi) ---------- */
document.addEventListener(
  'pointerdown',
  function (e) {
    if (e.target.closest && e.target.closest('#semv button')) SEMP.down = 1;
  },
  true,
);
['pointerup', 'pointercancel'].forEach(function (t) {
  document.addEventListener(
    t,
    function () {
      if (!SEMP.down) return;
      SEMP.down = 0;
      if (SEMP.dirty) setTimeout(semDraw, 0);
    },
    true,
  );
});
document.addEventListener(
  'input',
  function (e) {
    if (e.target && e.target.id == 'semag') SEMK.ag = e.target.value;
  },
  true,
);
document.addEventListener(
  'click',
  function (e) {
    var t = e.target.closest && e.target.closest('[data-sem]');
    if (!t || t.disabled) return;
    e.stopPropagation();
    e.preventDefault();
    var c = t.dataset.sem,
      v = t.dataset.v != null ? t.dataset.v : '',
      i = +v,
      st = SEMK.st,
      ld = SEMK.ld[SEMK.g];
    if (c == 'ok' || c == 'savego' || c == 'dkgo' || c == 'ndgo') {
      var f = SEMP.cb;
      if (f && f() !== false && c == 'ok') closeAll();
      return;
    }
    if (c == 'lec') {
      SEMK.lo = SEMK.lo ? 0 : 1;
      SEMK.lec = SEMK.lo ? [SEMK.g] : [];
      route();
      return;
    }
    if (c == 'lecg') {
      var k = SEMK.lec.indexOf(v);
      if (k >= 0) SEMK.lec.splice(k, 1);
      else SEMK.lec.push(v);
      route();
      return;
    }
    if (c == 'mid') {
      var m = SEMK.mids.indexOf(v);
      if (m >= 0) {
        if (SEMK.mids.length > 1) SEMK.mids.splice(m, 1);
      } else SEMK.mids.push(v);
      SEMK.mids.sort();
      route();
      return;
    }
    if (c == 'so') {
      SEMK.so = i;
      route();
      return;
    }
    if (c == 'auto') {
      semAuto();
      route();
      return;
    }
    if (c == 'last' && ld && ld.last) {
      semUse(ld.last.plan, 'last');
      route();
      return;
    }
    if (c == 'tpl' && ld) {
      semUse(ld.tpl[i].plan, 't' + i);
      route();
      return;
    }
    if (c == 'my' && ld) {
      var p = ld.plans.filter(function (x) {
        return x.id == v;
      })[0];
      if (p) {
        semUse(p.plan, 'p' + v);
        route();
      }
      return;
    }
    if (c == 'mydel') {
      semAsk(
        '«' +
          ((
            ld.plans.filter(function (x) {
              return x.id == v;
            })[0] || {}
          ).n || '') +
          '» rejasi o‘chirilsinmi?',
        'O‘chirish',
        function () {
          tapi('ses.plan.del', { id: v }).then(function (r) {
            if (r && r.ok) {
              ld.plans = ld.plans.filter(function (x) {
                return x.id != v;
              });
              toast('O‘chirildi');
              route();
            } else toast('O‘chirilmadi');
          });
        },
        1,
      );
      return;
    }
    if (c == 'dn' || c == 'upn') {
      var s = st[i],
        d = semKd(s.k),
        stp = s.k == 'D' ? 3 : 1;
      s.n = Math.min(d.max || 30, Math.max(d.min || 1, s.n + (c == 'dn' ? -stp : stp)));
      SEMK.src = '';
      route();
      return;
    }
    if (c == 'mvu' || c == 'mvd') {
      var j = c == 'mvu' ? i - 1 : i + 1;
      if (j < 0 || j >= st.length) return;
      var x = st[i];
      st[i] = st[j];
      st[j] = x;
      SEMK.src = '';
      route();
      return;
    }
    if (c == 'rm') {
      st.splice(i, 1);
      SEMK.src = '';
      route();
      return;
    }
    if (c == 'add') {
      if (ld && st.length >= ld.max) return toast('Ko‘pi bilan ' + ld.max + ' bosqich');
      var zi = st
          .map(function (x) {
            return x.k;
          })
          .indexOf('z'),
        ns = { k: v, n: semKd(v).def || 4 };
      if (zi >= 0 && v != 'z') st.splice(zi, 0, ns);
      else st.push(ns);
      SEMK.src = '';
      route();
      return;
    }
    if (c == 'save') {
      if (!st.length) return toast('Reja bo‘sh');
      semSavePlan();
      return;
    }
    if (c == 'open') {
      semOpen();
      return;
    }
    if (c == 'dkpair') {
      semDkPair();
      return;
    }
    if (c == 'next') {
      semCmd('next');
      return;
    }
    if (c == 'reveal') {
      semCmd('reveal');
      return;
    }
    if (c == 'c') {
      semCmd(v);
      return;
    }
    if (c == 'lv') {
      semCmd('lv', i);
      return;
    }
    if (c == 'tg') {
      semCmd(v, t.dataset.on == '1' ? 0 : 1);
      return;
    }
    if (c == 'bad') {
      semAsk(
        'Savol «Xato/bahsli» deb belgilansinmi? Seminardan chiqadi (ballga ta’sir qilmaydi), bankda yashiriladi va admin navbatiga tushadi.',
        'Belgilash',
        function () {
          semCmd('bad');
        },
        1,
      );
      return;
    }
    if (c == 'end') {
      var lob = SEMP.mode == 'lobby';
      semAsk(
        lob ? 'Seminar bekor qilinsinmi?' : 'Seminar hozir yakunlansinmi? Natijalar arxivga yoziladi.',
        lob ? 'Bekor qilish' : 'Yakunlash',
        function () {
          SEMP.busy = 0;
          semCmd('end');
        },
        1,
      );
      return;
    }
    if (c == 'pok' || c == 'padd' || c == 'pno') {
      semPend(v, c != 'pno', c == 'padd');
      return;
    }
    if (c == 'watch') {
      semWatch(v, t);
      return;
    }
    if (c == 'nudge') {
      semNudge(i);
      return;
    }
  },
  true,
);
