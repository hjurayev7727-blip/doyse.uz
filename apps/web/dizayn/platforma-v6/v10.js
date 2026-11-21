/* ---------- v10 (282–290, 363): jonli ish — bankdan haqiqiy savol, ro'yxatsiz javob; birinchi xatoda ishora. Bosh sahifa hero'sida (v19). ---------- */
var CQ = null,
  CQL = 0;
function cqLoad() {
  if (CQL) return;
  CQL = 1;
  var G = D.filter(function (g) {
    return g.type == 'quiz' && OPENF.indexOf(g.fan) >= 0;
  });
  if (!G.length) {
    CQL = 0;
    return;
  }
  var g = G[Math.floor(Math.random() * G.length)];
  fetch('/api?action=oyin&id=' + encodeURIComponent(g.id))
    .then(function (r) {
      return r.json();
    })
    .then(function (x) {
      var L = (x.items || []).filter(function (i) {
        return i.o && i.o.length >= 2 && i.o.length <= 4 && i.q.length <= 190;
      });
      if (!L.length) {
        CQL = 0;
        return;
      }
      L.sort(function (a, b) {
        return b.q.length - a.q.length;
      });
      var it = L[Math.floor(Math.random() * Math.min(3, L.length))];
      CQ = { g: g, it: it, a: null, no: 100 + Math.floor(Math.random() * 900) };
      if (/^(#\/?)?$/.test(location.hash)) route();
    })
    .catch(function () {
      CQL = 0;
    });
}
/* 363: Doysecha ustoz — birinchi xatoda javob emas, ishora: tushuntirishdagi modda havolasi yoki savolni qayta o'qishga undov */
function hint10(e) {
  var m = /((?:JK|FK|MK|MJtK|JPK|FPK|Konstitutsiya)[^.:;]{0,24}?\d+[^.:;]{0,18})/.exec(e || '');
  return m ? 'Ishora: ' + m[1].trim() + ' ga qarang.' : 'Ishora: savol aynan nimani so‘rayapti — kalit so‘zni toping.';
}
function caseHtml() {
  if (!CQ) {
    cqLoad();
    return '<div class="case10 ld"><span class="clip10"></span><small class="no10">ISH № ···</small><p>Ish ochilmoqda…</p></div>';
  }
  var it = CQ.it,
    a = CQ.a,
    ok = a != null && a === it.c,
    t = TPK[CQ.g.fan + '-' + CQ.g.t],
    fn = (STATS.fans || []).filter(function (f) {
      return f.id == CQ.g.fan;
    })[0];
  var h =
    '<div class="case10' +
    (a != null ? (ok ? ' ok' : ' no') : '') +
    '"><span class="clip10"></span><small class="no10">ISH № ' +
    CQ.no +
    ' · ' +
    esc(fn ? fn.n : 'Huquq') +
    '</small>' +
    '<p class="q10">' +
    esc(it.q) +
    '</p><div class="op10">' +
    it.o
      .map(function (o, i) {
        var cl = a == null ? '' : i === it.c ? ' c' : i === a ? ' w' : ' d';
        if (a == null && i === CQ.h) cl = ' w';
        return (
          '<button data-cq="' +
          i +
          '" class="' +
          cl +
          '"' +
          (a != null || i === CQ.h ? ' disabled' : '') +
          '><b>' +
          'ABCD'[i] +
          '</b>' +
          esc(o) +
          '</button>'
        );
      })
      .join('') +
    '</div>';
  if (a == null && CQ.h != null)
    h +=
      '<div class="hn10">' +
      XD('oylayapti', 56) +
      '<p><b>Yana bir urinib ko‘ring.</b> ' +
      esc(hint10(it.e)) +
      '</p></div>';
  if (a != null)
    h +=
      '<div class="st10">' +
      (ok ? 'TO‘G‘RI' : 'XATO') +
      '</div><div class="ex10">' +
      XD(ok ? 'togri' : 'hechqisi', 64) +
      '<p>' +
      esc(it.e || '') +
      '</p></div>' +
      '<div class="ac10">' +
      (t ? '<a class="pill" href="#/fanlar/' + t.fan + '/' + t.k + '">To‘liq doyseni ochish →</a>' : '') +
      '<button class="ghost" data-cqnext>Yana 1 ta ish</button></div>';
  return h + '</div>';
}
document.addEventListener(
  'click',
  function (e) {
    var b = e.target.closest('[data-cq]');
    if (b && CQ && CQ.a == null) {
      e.stopPropagation();
      var pk = +b.dataset.cq;
      if (pk !== CQ.it.c && CQ.h == null) {
        CQ.h = pk;
        try {
          navigator.vibrate && navigator.vibrate([10, 40, 10]);
        } catch (z) {}
        var c0 = document.querySelector('.case10');
        if (c0) c0.outerHTML = caseHtml();
        return;
      }
      CQ.a = pk;
      try {
        navigator.vibrate && navigator.vibrate(CQ.a === CQ.it.c ? 18 : [10, 40, 10]);
      } catch (z) {}
      var c = document.querySelector('.case10');
      if (c) c.outerHTML = caseHtml();
      if (CQ.a === CQ.it.c && typeof confetti == 'function') {
        var r = b.getBoundingClientRect();
        confetti(26, r.left + r.width / 2, r.top + r.height / 2);
      }
      return;
    }
    if (e.target.closest('[data-cqnext]')) {
      e.stopPropagation();
      CQ = null;
      CQL = 0;
      cqLoad();
      var c = document.querySelector('.case10');
      if (c) c.outerHTML = caseHtml();
    }
  },
  true,
);
