/* ---------- 9 yangi o'yin turi (oyin12.js) ----------
   Pleyer kodidan OLDIN, lekin T / I / IMG ta'riflaridan KEYIN shu IIFE ichiga qo'shiladi.
   Faqat ta'riflaydi: T/I/IMG yozuvlari, PLAYERS, PCOUNT. Ma'lumot formatlari — har funksiya ustida. */
(function () {
  var D = {
    juft: ['Juftlash', '#F2786B', 'Chapdagi tushunchani o‘ngdagi mos javob bilan juftlang.', 'juft'],
    tf: ['To‘g‘ri / Noto‘g‘ri', '#B5B1A9', 'Fikr to‘g‘rimi yoki noto‘g‘ri? Har biriga 15 soniya.', 'quiz'],
    tartib: ['Ketma-ketlik', '#B2AEA7', 'Bosqichlarni to‘g‘ri tartibga keltiring va tekshiring.', 'xron'],
    bosh: ['Bo‘sh joy', '#FB923C', 'Gapdagi bo‘sh joyga mos so‘zni qo‘ying.', 'quiz'],
    gildirak: ['G‘ildirak', '#F472B6', 'G‘ildirakni aylantiring va tushgan savolga javob bering.', 'gildirak'],
    anagram: ['Anagramma', '#34D399', 'Aralash harflardan yashirin atamani yig‘ing.', 'xotira'],
    kross: ['Krossvord', '#A3E635', 'Topshiriqlar bo‘yicha krossvord kataklarini to‘ldiring.', 'krossvord'],
    soz: ['So‘z izlash', '#C3C0BA', 'Harflar jadvalidan yashirilgan atamalarni toping.', 'xotira'],
    guruh: ['Guruhlash', '#A39F96', 'Barcha kartalarni guruhlarga joylang, so‘ng tekshiring.', 'tasnif'],
    millioner: [
      'Huquq millioneri',
      '#FACC15',
      '15 bosqich, savollar qiyinlashib boradi. 3 yordam, 2 xavfsiz bosqich.',
      'millioner',
    ],
    norma: ['Normani to‘ldir', '#FB923C', 'Modda matnidagi bo‘sh joylarga aniq so‘zni qo‘ying.', 'quiz'],
    katak: [
      '12 katak',
      '#E9B44C',
      'Jamoalar navbat bilan karta ochadi: 5–25 ball, xavfli va almashtir kartalari.',
      'quiz',
    ],
    quti: ['Sirli quti', '#A19C93', 'Qutini oching — ichida mini-kazus. Oltin quti — 2 baravar ball.', 'quiz'],
    omad: ['Omad g‘ildiragi', '#F472B6', 'Talaba, mavzu yoki bobni tasodifiy tanlash.', 'gildirak'],
    bahs: ['So‘rovnoma → bahs', '#B5B1A9', 'Ovoz → natija → bahs → qayta ovoz. Fikr qanchaga o‘zgardi?', 'quiz'],
  };
  var sv = function (p) {
      return '<svg viewBox="0 0 24 24">' + p + '</svg>';
    },
    F = ' fill="currentColor"',
    K = ' fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
  var Ic = {
    tf: sv('<path d="M3 12.5 7 16.5 14 8"' + K + '/><path d="m15 9 6 6M21 9l-6 6"' + K + ' opacity=".6"/>'),
    tartib: sv(
      '<rect x="3" y="3" width="18" height="4.5" rx="2"' +
        F +
        '/><rect x="3" y="9.75" width="18" height="4.5" rx="2"' +
        F +
        ' opacity=".6"/><rect x="3" y="16.5" width="18" height="4.5" rx="2"' +
        F +
        ' opacity=".35"/>',
    ),
    bosh: sv('<path d="M3 8h5M16 8h5M3 15h18"' + K + '/><rect x="9.5" y="5" width="5" height="6" rx="1.5"' + F + '/>'),
    anagram: sv(
      '<rect x="2.5" y="7" width="5.5" height="7" rx="1.5"' +
        F +
        '/><rect x="9.25" y="10" width="5.5" height="7" rx="1.5"' +
        F +
        ' opacity=".6"/><rect x="16" y="5" width="5.5" height="7" rx="1.5"' +
        F +
        '/>',
    ),
    kross: I.krossvord || sv('<path d="M3 9h6V3h6v6h6v6h-6v6H9v-6H3z"' + K + '/>'),
    soz: sv('<path d="M4 4h16v16H4zM4 10h16M10 4v16"' + K + ' opacity=".6"/><path d="M5 19 19 5"' + K + '/>'),
    norma: sv(
      '<path d="M3 6h18M3 12h4M17 12h4M3 18h12"' +
        K +
        '/><rect x="8.5" y="9.5" width="7" height="5" rx="1.5"' +
        F +
        '/>',
    ),
    katak: sv(
      '<rect x="3" y="3" width="5" height="5" rx="1.2"' +
        F +
        '/><rect x="9.5" y="3" width="5" height="5" rx="1.2"' +
        F +
        ' opacity=".6"/><rect x="16" y="3" width="5" height="5" rx="1.2"' +
        F +
        '/><rect x="3" y="9.5" width="5" height="5" rx="1.2"' +
        F +
        ' opacity=".6"/><rect x="9.5" y="9.5" width="5" height="5" rx="1.2"' +
        F +
        '/><rect x="16" y="9.5" width="5" height="5" rx="1.2"' +
        F +
        ' opacity=".6"/><rect x="3" y="16" width="5" height="5" rx="1.2"' +
        F +
        '/><rect x="9.5" y="16" width="5" height="5" rx="1.2"' +
        F +
        ' opacity=".6"/><rect x="16" y="16" width="5" height="5" rx="1.2"' +
        F +
        '/>',
    ),
    quti: sv('<path d="M3 9h18v11H3zM3 9l2-5h14l2 5M12 9v11"' + K + '/>'),
    omad: sv(
      '<circle cx="12" cy="12" r="9"' + K + '/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8"' + K + ' opacity=".6"/>',
    ),
    bahs: sv('<path d="M4 5h10v7H8l-4 3zM10 14v2h6l4 3v-9h-4"' + K + '/>'),
    guruh: sv(
      '<rect x="3" y="3" width="8" height="18" rx="2"' +
        F +
        ' opacity=".6"/><rect x="13" y="3" width="8" height="8" rx="2"' +
        F +
        '/><rect x="13" y="13" width="8" height="8" rx="2"' +
        F +
        ' opacity=".35"/>',
    ),
  };
  for (var k in D) {
    T[k] = T[k] || [D[k][0], D[k][1]];
    T[k][2] = T[k][2] || D[k][2];
    IMG[k] = IMG[k] || IMG[D[k][3]] || IMG.quiz;
    if (!I[k]) I[k] = Ic[k];
  }
})();

var P12C = [
    '#E9B44C',
    '#2BD4B4',
    '#A19C93',
    '#B2AEA7',
    '#F472B6',
    '#FB923C',
    '#A3E635',
    '#C3C0BA',
    '#F2786B',
    '#FACC15',
    '#34D399',
    '#A39F96',
  ],
  P12K = ['#F2786B', '#868074', '#E9B44C', '#14A38B'],
  P12L = ['▲', '◆', '●', '■'];
/* o‘, g‘ (harf + tutuq) — bitta katak/plitka */
function p12tok(w) {
  return (
    String(w)
      .replace(/\s+/g, '')
      .match(/[‘'ʻ`’]|[^‘'ʻ`’][‘'ʻ`’]?/g) || []
  ).map(p12up);
}
function p12up(t) {
  var a = t.charAt(0);
  if (/[‘'ʻ`’]/.test(a)) return '’';
  a = a.toUpperCase();
  return t.length > 1 ? a + (/[OG]/.test(a) ? '‘' : '’') : a;
}
function p12key(s) {
  return String(s)
    .toUpperCase()
    .replace(/[‘'ʻ`’]/g, '');
}
function p12b(c, t, f) {
  var b = el('button', c, t);
  b.type = 'button';
  if (f) b.onclick = f;
  return b;
}
function p12boom(n, k) {
  var r = n.getBoundingClientRect();
  confetti(k || 20, r.left + r.width / 2, r.top + r.height / 2);
}
function p12head(a, b) {
  pin.textContent = '';
  pin.appendChild(el('div', 'tq', a));
  pin.appendChild(el('div', 'th', b));
}
function p12qh(lbl, sec) {
  var h = el('div', 'qh'),
    tm = null;
  if (sec) {
    var C = 2 * Math.PI * 25;
    tm = el('div', 'tmr');
    tm.innerHTML =
      '<svg viewBox="0 0 58 58"><circle class="t1" cx="29" cy="29" r="25"/><circle class="t2" cx="29" cy="29" r="25" stroke-dasharray="' +
      C +
      '" stroke-dashoffset="0"/></svg><b>' +
      sec +
      '</b>';
    tm.C = C;
    h.appendChild(tm);
  }
  h.appendChild(el('span', 'qn', lbl));
  pin.appendChild(h);
  return tm;
}
function p12tick(tm, sec, cb) {
  var s = sec,
    c = tm.querySelector('.t2'),
    b = tm.querySelector('b');
  clearInterval(timer);
  timer = setInterval(function () {
    s--;
    b.textContent = s;
    c.style.strokeDashoffset = tm.C * (1 - s / sec);
    if (s <= 5) c.style.stroke = '#F0705E';
    if (s <= 0) {
      clearInterval(timer);
      cb();
    }
  }, 1000);
}
function p12ex(head, txt, label, fn) {
  var ex = el('div', 'ex'),
    d = el('div');
  d.appendChild(el('b', '', head));
  if (txt) d.appendChild(el('p', '', txt));
  ex.appendChild(d);
  var nb = p12b('pill', label, fn);
  ex.appendChild(nb);
  pin.appendChild(ex);
  setTimeout(function () {
    nb.focus({ preventScroll: true });
    ex.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  }, 60);
  return nb;
}
function p12enter(e) {
  if (e.key == 'Enter') {
    var nx = pin.querySelector('.ex .pill');
    if (nx) {
      e.preventDefault();
      nx.click();
      return true;
    }
  }
  return false;
}
function p12shake(n) {
  n.classList.remove('p12-sh');
  void n.offsetWidth;
  n.classList.add('p12-sh');
}
function p12opts(x, ans) {
  var os = el('div', 'opts');
  x.o.forEach(function (t, j) {
    var b = p12b('op', '', function () {
      ans(j);
    });
    b.style.setProperty('--k', P12K[j % 4]);
    b.appendChild(el('kbd', '', P12L[j % 4]));
    b.appendChild(document.createTextNode(t));
    os.appendChild(b);
  });
  pin.appendChild(os);
  return os;
}
function p12mark(os, c, j) {
  [].forEach.call(os.children, function (b, k) {
    b.disabled = true;
    b.classList.add(k == c ? 'ok' : k == j ? 'no' : 'dim');
  });
}

/* juft — G.pairs=[[chap,o‘ng],...] (3–12). ok = birinchi urinishda topilgan juftlar */
function p12juft() {
  clearInterval(timer);
  document.onkeydown = p12enter;
  var P = G.pairs,
    n = P.length,
    sel = null,
    done = 0,
    first = 0,
    bad = {};
  p12head('Mos juftlarni toping', G.title);
  var cols = el('div', 'p12-cols'),
    cl = el('div', 'p12-col'),
    cr = el('div', 'p12-col');
  cols.appendChild(cl);
  cols.appendChild(cr);
  pin.appendChild(cols);
  pin.appendChild(el('p', 'hint', 'Bir tomondan, so‘ng ikkinchi tomondan bosing'));
  function mk(x, col) {
    x.b = p12b('p12-it', x.t, function () {
      pick(x);
    });
    col.appendChild(x.b);
  }
  shuffle(
    P.map(function (p, k) {
      return { k: k, t: p[0], s: 0 };
    }),
  ).forEach(function (x) {
    mk(x, cl);
  });
  shuffle(
    P.map(function (p, k) {
      return { k: k, t: p[1], s: 1 };
    }),
  ).forEach(function (x) {
    mk(x, cr);
  });
  function pick(x) {
    if (x.b.disabled) return;
    if (!sel || sel.s == x.s) {
      if (sel) sel.b.classList.remove('on');
      sel = sel === x ? null : x;
      if (sel) {
        sel.b.classList.add('on');
        S.flip();
      }
      return;
    }
    var a = sel;
    sel = null;
    a.b.classList.remove('on');
    var L = x.s ? a : x,
      R = x.s ? x : a;
    if (L.k == R.k) {
      var c = P12C[done % P12C.length];
      [L, R].forEach(function (y) {
        y.b.disabled = true;
        y.b.classList.add('ok');
        y.b.style.setProperty('--mc', c);
      });
      done++;
      if (!bad[L.k]) first++;
      setScore(score + (bad[L.k] ? 50 : 100));
      S.ok();
      p12boom(R.b, 18);
      bar(done / n);
      if (done == n)
        setTimeout(function () {
          result(first, n);
        }, 700);
    } else {
      S.no();
      p12shake(L.b);
      p12shake(R.b);
      if (!bad[L.k]) {
        bad[L.k] = 1;
        miss.push({ q: L.t, a: P[L.k][1] });
      }
    }
  }
}

/* tf — G.items=[{t, c:1|0, e}] (1 = fikr to‘g‘ri) */
function p12tf() {
  var it = G.items,
    i = 0,
    ok = 0;
  function q() {
    clearInterval(timer);
    var x = it[i],
      done = false,
      t0 = Date.now();
    bar(i / it.length);
    pin.textContent = '';
    var tm = p12qh(i + 1 + ' / ' + it.length, 15);
    var card = el('div', 'p12-card', x.t);
    pin.appendChild(card);
    var bs = el('div', 'p12-tfb'),
      bn = p12b('p12-no', '✗ Noto‘g‘ri', function () {
        ans(0);
      }),
      by = p12b('p12-yes', '✓ To‘g‘ri', function () {
        ans(1);
      });
    bs.appendChild(bn);
    bs.appendChild(by);
    pin.appendChild(bs);
    pin.appendChild(el('p', 'hint', 'Kartani o‘ngga — to‘g‘ri, chapga — noto‘g‘ri suring · ← →'));
    var sx = 0,
      on = false,
      dx = 0;
    card.onpointerdown = function (e) {
      if (done) return;
      on = true;
      sx = e.clientX;
      dx = 0;
      card.classList.add('drag');
      card.setPointerCapture(e.pointerId);
    };
    card.onpointermove = function (e) {
      if (!on) return;
      dx = e.clientX - sx;
      card.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 20 + 'deg)';
      card.classList.toggle('r', dx > 40);
      card.classList.toggle('l', dx < -40);
    };
    card.onpointerup = card.onpointercancel = function () {
      if (!on) return;
      on = false;
      card.classList.remove('drag', 'r', 'l');
      if (Math.abs(dx) > 80) ans(dx > 0 ? 1 : 0);
      else card.style.transform = '';
    };
    p12tick(tm, 15, function () {
      ans(-1);
    });
    document.onkeydown = function (e) {
      if (!done && e.key == 'ArrowRight') ans(1);
      else if (!done && e.key == 'ArrowLeft') ans(0);
      else if (done) p12enter(e);
    };
    function ans(v) {
      if (done) return;
      done = true;
      clearInterval(timer);
      var good = v == x.c;
      bn.disabled = by.disabled = true;
      (x.c ? by : bn).classList.add('ok');
      if (v >= 0 && !good) (v ? by : bn).classList.add('bad');
      card.style.transform = '';
      card.classList.add(good ? 'ok' : 'no');
      if (good) {
        ok++;
        setScore(score + Math.round(100 + Math.max(0, 15 - (Date.now() - t0) / 1000) * 3));
        S.ok();
        p12boom(card, 24);
        var r = card.getBoundingClientRect();
        flyCoin(r.left + r.width / 2, r.top);
      } else {
        S.no();
        miss.push({ q: x.t, a: x.c ? 'To‘g‘ri' : 'Noto‘g‘ri', e: x.e });
      }
      p12ex(
        v < 0 ? 'Vaqt tugadi.' : good ? 'To‘g‘ri!' : 'Noto‘g‘ri.',
        (x.c ? 'Fikr to‘g‘ri. ' : 'Fikr noto‘g‘ri. ') + (x.e || ''),
        i + 1 < it.length ? 'Keyingi' : 'Natija',
        function () {
          i++;
          i < it.length ? q() : result(ok, it.length);
        },
      );
    }
  }
  q();
}

/* tartib — G.items=[{t},...] TO‘G‘RI tartibda (3–10). ok = to‘g‘ri o‘rindagilar */
function p12tartib() {
  clearInterval(timer);
  document.onkeydown = p12enter;
  var it = G.items,
    n = it.length,
    checked = false,
    ord = it.map(function (x, k) {
      return k;
    }),
    g = 0;
  do ord = shuffle(ord);
  while (
    n > 1 &&
    g++ < 20 &&
    ord.every(function (v, j) {
      return v == j;
    })
  );
  p12head('To‘g‘ri tartibga keltiring', G.title);
  var ol = el('ol', 'p12-ol');
  pin.appendChild(ol);
  pin.appendChild(el('p', 'hint', '⠿ dan ushlab suring yoki ↑ ↓ tugmalarini bosing'));
  ord.forEach(function (k) {
    var li = el('li', 'p12-row');
    li.k = k;
    var gr = el('span', 'p12-grip', '⠿');
    gr.setAttribute('aria-hidden', 'true');
    li.appendChild(gr);
    li.appendChild(el('b', 'p12-num'));
    li.appendChild(el('span', 'p12-tx', it[k].t));
    var up = p12b('p12-mv', '↑', function () {
        mv(li, -1, up);
      }),
      dn = p12b('p12-mv', '↓', function () {
        mv(li, 1, dn);
      });
    up.setAttribute('aria-label', 'Yuqoriga');
    dn.setAttribute('aria-label', 'Pastga');
    li.appendChild(up);
    li.appendChild(dn);
    ol.appendChild(li);
    drag(li, gr);
  });
  function num() {
    [].forEach.call(ol.children, function (li, j) {
      li.querySelector('.p12-num').textContent = j + 1;
    });
  }
  num();
  function mv(li, d, btn) {
    if (checked) return;
    var s = d < 0 ? li.previousSibling : li.nextSibling;
    if (!s) return;
    ol.insertBefore(li, d < 0 ? s : s.nextSibling);
    num();
    S.flip();
    btn.focus();
  }
  function drag(li, gr) {
    var on = false;
    gr.onpointerdown = function (e) {
      if (checked) return;
      e.preventDefault();
      on = true;
      li.classList.add('drag');
      gr.setPointerCapture(e.pointerId);
    };
    gr.onpointermove = function (e) {
      if (!on) return;
      var bef = null,
        rs = [].slice.call(ol.children);
      for (var j = 0; j < rs.length; j++) {
        if (rs[j] === li) continue;
        var r = rs[j].getBoundingClientRect();
        if (e.clientY < r.top + r.height / 2) {
          bef = rs[j];
          break;
        }
      }
      if (li.nextSibling !== bef) {
        ol.insertBefore(li, bef);
        num();
      }
    };
    gr.onpointerup = gr.onpointercancel = function () {
      if (on) {
        on = false;
        li.classList.remove('drag');
        S.flip();
      }
    };
  }
  var act = el('div', 'p12-act'),
    cb = p12b('pill', 'Tekshirish', function () {
      checked = true;
      act.remove();
      var ok = 0;
      [].forEach.call(ol.children, function (li, j) {
        var gd = li.k == j;
        li.classList.add(gd ? 'ok' : 'no');
        [].forEach.call(li.querySelectorAll('.p12-mv'), function (b) {
          b.disabled = true;
        });
        if (gd) ok++;
        else {
          li.querySelector('.p12-tx').appendChild(el('small', 'p12-cor', 'To‘g‘ri o‘rni: ' + (li.k + 1)));
          miss.push({ q: it[li.k].t, a: li.k + 1 + '-o‘rinda' });
        }
      });
      setScore(score + ok * 100);
      bar(1);
      if (ok == n) {
        S.ok();
        p12boom(ol, 40);
      } else S.no();
      p12ex(
        ok + ' / ' + n + ' band to‘g‘ri joyda',
        ok < n ? 'Qizil bandlar ostida to‘g‘ri o‘rni ko‘rsatilgan.' : 'Ketma-ketlik to‘liq to‘g‘ri.',
        'Natija',
        function () {
          result(ok, n);
        },
      );
    });
  act.appendChild(cb);
  pin.appendChild(act);
}

/* bosh — G.items=[{q:'... ___ ...', o:[to‘g‘ri, chalg‘ituvchi...], c:0, e}] */
function p12bosh() {
  var it = G.items,
    i = 0,
    ok = 0;
  function q() {
    clearInterval(timer);
    var x = it[i],
      done = false;
    bar(i / it.length);
    pin.textContent = '';
    p12qh(i + 1 + ' / ' + it.length);
    var qq = el('div', 'qq p12-bq'),
      pt = String(x.q).split(/_{2,}/),
      gap = el('span', 'p12-gap', '?');
    qq.appendChild(document.createTextNode(pt[0]));
    qq.appendChild(gap);
    if (pt.length > 1) qq.appendChild(document.createTextNode(pt.slice(1).join('___')));
    pin.appendChild(qq);
    var ch = el('div', 'p12-chips'),
      bs = [];
    shuffle(
      x.o.map(function (t, j) {
        return j;
      }),
    ).forEach(function (j, m) {
      var b = p12b('p12-chip', '', function () {
        ans(j, b);
      });
      b.j = j;
      b.appendChild(el('kbd', '', m + 1));
      b.appendChild(document.createTextNode(x.o[j]));
      ch.appendChild(b);
      bs.push(b);
    });
    pin.appendChild(ch);
    document.onkeydown = function (e) {
      var m = +e.key;
      if (!done && m >= 1 && m <= bs.length) bs[m - 1].click();
      else if (done) p12enter(e);
    };
    function ans(j, b) {
      if (done) return;
      done = true;
      var good = j == x.c;
      gap.textContent = x.o[j];
      gap.classList.add(good ? 'ok' : 'no');
      bs.forEach(function (y) {
        y.disabled = true;
        y.classList.add(y.j == x.c ? 'ok' : y === b ? 'no' : 'dim');
      });
      if (good) {
        ok++;
        setScore(score + 100);
        S.ok();
        p12boom(gap, 22);
      } else {
        S.no();
        miss.push({ q: x.q, a: x.o[x.c], e: x.e });
      }
      p12ex(
        good ? 'To‘g‘ri!' : 'Noto‘g‘ri. To‘g‘ri javob: «' + x.o[x.c] + '»',
        x.e,
        i + 1 < it.length ? 'Keyingi' : 'Natija',
        function () {
          i++;
          i < it.length ? q() : result(ok, it.length);
        },
      );
    }
  }
  q();
}

/* gildirak — G.items=[{q,o,c,e}] (viktorina formati) */
function p12gildirak() {
  clearInterval(timer);
  var it = G.items,
    n = it.length,
    used = [],
    ok = 0,
    rot = 0,
    busy = false,
    s = '';
  for (var k = 0; k < n; k++) {
    var a0 = (k / n) * 2 * Math.PI - Math.PI / 2,
      a1 = ((k + 1) / n) * 2 * Math.PI - Math.PI / 2,
      am = (a0 + a1) / 2,
      f = P12C[k % P12C.length];
    s +=
      (n == 1
        ? '<circle r="100" fill="' + f + '"/>'
        : '<path d="M0 0L' +
          (100 * Math.cos(a0)).toFixed(2) +
          ' ' +
          (100 * Math.sin(a0)).toFixed(2) +
          'A100 100 0 ' +
          (a1 - a0 > Math.PI ? 1 : 0) +
          ' 1 ' +
          (100 * Math.cos(a1)).toFixed(2) +
          ' ' +
          (100 * Math.sin(a1)).toFixed(2) +
          'Z" fill="' +
          f +
          '"/>') +
      '<text x="' +
      (68 * Math.cos(am)).toFixed(2) +
      '" y="' +
      (68 * Math.sin(am)).toFixed(2) +
      '">' +
      (k + 1) +
      '</text>';
  }
  var W = el('div', 'p12-wh');
  W.innerHTML =
    '<i class="p12-ptr"></i><svg class="p12-wsv" viewBox="-104 -104 208 208" aria-hidden="true"><circle r="103" class="p12-rim"/>' +
    s +
    '<circle r="15" class="p12-hub"/></svg>';
  var sg = W.querySelector('svg'),
    segs = sg.querySelectorAll('path,circle[fill]');
  function home() {
    clearInterval(timer);
    document.onkeydown = null;
    bar(used.length / n);
    p12head('G‘ildirakni aylantiring', used.length + ' / ' + n + ' savol');
    pin.appendChild(W);
    var b = p12b('pill', 'Aylantirish', spin);
    var a = el('div', 'p12-act');
    a.appendChild(b);
    pin.appendChild(a);
    setTimeout(function () {
      b.focus({ preventScroll: true });
    }, 60);
  }
  function spin() {
    if (busy) return;
    busy = true;
    var fr = [];
    for (var j = 0; j < n; j++) if (used.indexOf(j) < 0) fr.push(j);
    var k = fr[Math.floor(Math.random() * fr.length)],
      cur = ((rot % 360) + 360) % 360;
    rot += (still ? 0 : 360 * 5) + (((((-(k + 0.5) * 360) / n - cur) % 360) + 720) % 360);
    sg.style.transition = still ? 'none' : 'transform 3.4s cubic-bezier(.17,.67,.16,1)';
    sg.style.transform = 'rotate(' + rot + 'deg)';
    S.flip();
    setTimeout(
      function () {
        busy = false;
        used.push(k);
        segs[k].classList.add('used');
        ask(k);
      },
      still ? 250 : 3600,
    );
  }
  function ask(k) {
    var x = it[k],
      done = false;
    pin.textContent = '';
    p12qh(k + 1 + '-savol · ' + used.length + ' / ' + n);
    pin.appendChild(el('div', 'qq', x.q));
    var os = p12opts(x, ans);
    document.onkeydown = function (e) {
      var m = '1234'.indexOf(e.key);
      if (m < 0) m = 'abcd'.indexOf(e.key.toLowerCase());
      if (!done && m >= 0 && m < x.o.length) ans(m);
      else if (done) p12enter(e);
    };
    function ans(j) {
      if (done) return;
      done = true;
      var good = j == x.c;
      p12mark(os, x.c, j);
      if (good) {
        ok++;
        setScore(score + 100);
        S.ok();
        p12boom(os.children[j], 24);
      } else {
        S.no();
        miss.push({ q: x.q, a: x.o[x.c], e: x.e });
      }
      p12ex(good ? 'To‘g‘ri!' : 'Noto‘g‘ri.', x.e, used.length < n ? 'G‘ildirakka qaytish' : 'Natija', function () {
        used.length < n ? home() : result(ok, n);
      });
    }
  }
  home();
}

/* anagram — G.items=[{w:'so‘z', h:'izoh'}] */
function p12anagram() {
  var it = G.items,
    i = 0,
    ok = 0;
  function q() {
    clearInterval(timer);
    var x = it[i],
      Wd = p12tok(x.w),
      n = Wd.length,
      tries = 0,
      fin = false,
      ord = Wd.map(function (t, k) {
        return k;
      }),
      g = 0;
    bar(i / it.length);
    do ord = shuffle(ord);
    while (
      n > 1 &&
      g++ < 20 &&
      ord
        .map(function (k) {
          return Wd[k];
        })
        .join('') == Wd.join('')
    );
    pin.textContent = '';
    p12qh(i + 1 + ' / ' + it.length + ' · ' + n + ' harf');
    pin.appendChild(el('div', 'p12-hint', x.h));
    var sl = el('div', 'p12-slots'),
      tl = el('div', 'p12-tiles');
    var slots = Wd.map(function () {
      var s = p12b('p12-slot', '', function () {
        if (s.tile) back(s);
      });
      s.setAttribute('aria-label', 'Bo‘sh katak');
      sl.appendChild(s);
      return s;
    });
    var tiles = ord.map(function (k) {
      var b = p12b('p12-tile', Wd[k], function () {
        put(b);
      });
      b.tok = Wd[k];
      tl.appendChild(b);
      return b;
    });
    pin.appendChild(sl);
    pin.appendChild(tl);
    var act = el('div', 'p12-act'),
      sk = p12b('ghost', 'O‘tkazib yuborish', function () {
        end(false);
      });
    act.appendChild(sk);
    pin.appendChild(act);
    pin.appendChild(el('p', 'hint', 'Harfni bosing yoki klaviaturada yozing · ⌫ qaytaradi'));
    function put(b) {
      if (fin || b.disabled) return;
      var s = slots.filter(function (z) {
        return !z.tile;
      })[0];
      if (!s) return;
      s.tile = b;
      s.textContent = b.tok;
      s.setAttribute('aria-label', b.tok);
      s.classList.add('f');
      b.disabled = true;
      S.flip();
      if (
        slots.every(function (z) {
          return z.tile;
        })
      )
        chk();
    }
    function back(s) {
      if (fin) return;
      s.tile.disabled = false;
      s.tile = null;
      s.textContent = '';
      s.setAttribute('aria-label', 'Bo‘sh katak');
      s.classList.remove('f');
    }
    function chk() {
      if (
        slots
          .map(function (z) {
            return z.tile.tok;
          })
          .join('') == Wd.join('')
      )
        end(true);
      else {
        tries++;
        S.no();
        p12shake(sl);
      }
    }
    function end(good) {
      if (fin) return;
      fin = true;
      act.remove();
      tiles.forEach(function (b) {
        b.disabled = true;
      });
      if (good) {
        ok++;
        setScore(score + (tries ? 50 : 100));
        S.ok();
        sl.classList.add('ok');
        p12boom(sl, 30);
      } else {
        S.no();
        miss.push({ q: x.h, a: x.w });
        slots.forEach(function (z, k) {
          z.textContent = Wd[k];
          z.classList.add('rev');
        });
      }
      p12ex(good ? 'To‘g‘ri!' : 'Javob: ' + Wd.join(''), x.e, i + 1 < it.length ? 'Keyingi' : 'Natija', function () {
        i++;
        i < it.length ? q() : result(ok, it.length);
      });
    }
    document.onkeydown = function (e) {
      if (fin) {
        p12enter(e);
        return;
      }
      if (e.key == 'Backspace') {
        var f = slots.filter(function (z) {
          return z.tile;
        });
        if (f.length) {
          e.preventDefault();
          back(f[f.length - 1]);
        }
        return;
      }
      if (e.key.length != 1 || e.ctrlKey || e.metaKey) return;
      var kk = p12key(e.key);
      if (!kk) return;
      var fr = tiles.filter(function (b) {
        return !b.disabled && p12key(b.tok) == kk;
      });
      var b =
        fr.filter(function (y) {
          return y.tok.length == 1;
        })[0] || fr[0];
      if (b) {
        e.preventDefault();
        put(b);
      }
    };
  }
  q();
}

/* krossvord joylashuvi: so‘zlar umumiy harf bo‘yicha kesishadi; sig‘maganlari pastga alohida qo‘yiladi */
function p12layout(W) {
  var g = {},
    pl = [],
    b = { r0: 0, r1: 0, c0: 0, c1: 0 };
  function at(r, c) {
    return g[r + ',' + c];
  }
  function fits(w, r, c, d) {
    var dr = d,
      dc = 1 - d,
      n = w.length,
      x = 0;
    if (at(r - dr, c - dc) || at(r + dr * n, c + dc * n)) return -1;
    for (var j = 0; j < n; j++) {
      var rr = r + dr * j,
        cc = c + dc * j,
        v = at(rr, cc);
      if (v) {
        if (v.t !== w[j] || v['d' + d]) return -1;
        x++;
      } else if (at(rr + dc, cc + dr) || at(rr - dc, cc - dr)) return -1;
    }
    return x;
  }
  function area(w, r, c, d) {
    var r1 = r + d * (w.length - 1),
      c1 = c + (1 - d) * (w.length - 1);
    return (Math.max(b.r1, r1) - Math.min(b.r0, r) + 1) * (Math.max(b.c1, c1) - Math.min(b.c0, c) + 1);
  }
  W.forEach(function (o, idx) {
    var w = o.tk,
      best = null;
    if (idx)
      for (var key in g) {
        var v = g[key],
          p = key.split(','),
          r0 = +p[0],
          c0 = +p[1];
        for (var j = 0; j < w.length; j++)
          if (w[j] === v.t)
            for (var d = 0; d < 2; d++) {
              var r = r0 - d * j,
                c = c0 - (1 - d) * j,
                x = fits(w, r, c, d);
              if (x > 0) {
                var ar = area(w, r, c, d);
                if (!best || x > best.x || (x == best.x && ar < best.a)) best = { r: r, c: c, d: d, x: x, a: ar };
              }
            }
      }
    if (!best) best = idx ? { r: b.r1 + 2, c: b.c0, d: 0 } : { r: 0, c: 0, d: 0 };
    for (var q = 0; q < w.length; q++) {
      var kk = best.r + best.d * q + ',' + (best.c + (1 - best.d) * q);
      (g[kk] = g[kk] || { t: w[q] })['d' + best.d] = 1;
    }
    b.r0 = Math.min(b.r0, best.r);
    b.c0 = Math.min(b.c0, best.c);
    b.r1 = Math.max(b.r1, best.r + best.d * (w.length - 1));
    b.c1 = Math.max(b.c1, best.c + (1 - best.d) * (w.length - 1));
    pl.push({ k: o.k, r: best.r - 0, c: best.c, d: best.d, tk: w });
  });
  pl.forEach(function (p) {
    p.r -= b.r0;
    p.c -= b.c0;
  });
  return { pl: pl, R: b.r1 - b.r0 + 1, C: b.c1 - b.c0 + 1 };
}

/* kross — G.items=[{w:'so‘z', h:'topshiriq'}] (4–12) */
function p12kross() {
  clearInterval(timer);
  var it = G.items,
    L = p12layout(
      it
        .map(function (x, k) {
          return { k: k, tk: p12tok(x.w) };
        })
        .sort(function (a, b) {
          return b.tk.length - a.tk.length;
        }),
    ),
    cells = {},
    cur = null,
    checked = false,
    tot = 0;
  L.pl.sort(function (a, b) {
    return a.r - b.r || a.c - b.c;
  });
  var nm = {},
    nx = 1;
  L.pl.forEach(function (p) {
    var key = p.r + ',' + p.c;
    p.n = nm[key] = nm[key] || nx++;
  });
  p12head('Krossvordni to‘ldiring', G.title);
  var kw = el('div', 'p12-kw'),
    kg = el('div', 'p12-kg');
  kw.appendChild(kg);
  pin.appendChild(kw);
  var cs = Math.max(26, Math.min(40, Math.floor(((pin.clientWidth || 340) - 40 - (L.C - 1) * 3) / L.C)));
  kg.style.gridTemplateColumns = 'repeat(' + L.C + ',' + cs + 'px)';
  kg.style.setProperty('--cs', cs + 'px');
  L.pl.forEach(function (p, wi) {
    p.keys = [];
    p.tk.forEach(function (t, j) {
      var key = p.r + p.d * j + ',' + (p.c + (1 - p.d) * j);
      p.keys.push(key);
      var c = (cells[key] = cells[key] || { t: t, w: [] });
      c.w[p.d] = wi;
    });
  });
  for (var r = 0; r < L.R; r++)
    for (var c = 0; c < L.C; c++) {
      var key = r + ',' + c,
        o = cells[key],
        d = el('div', o ? 'p12-kc' : 'p12-ke');
      kg.appendChild(d);
      if (!o) continue;
      tot++;
      if (nm[key]) d.appendChild(el('small', '', nm[key]));
      var inp = el('input');
      inp.maxLength = 3;
      inp.autocomplete = 'off';
      inp.setAttribute('autocapitalize', 'characters');
      inp.spellcheck = false;
      inp.setAttribute('autocorrect', 'off');
      inp.key = key;
      o.i = inp;
      o.d = d;
      d.appendChild(inp);
      wire(inp, o);
    }
  var cl = el('div', 'p12-cl');
  [
    ['Gorizontal', 0],
    ['Vertikal', 1],
  ].forEach(function (z) {
    var ws = L.pl.filter(function (p) {
      return p.d == z[1];
    });
    if (!ws.length) return;
    var bx = el('div');
    bx.appendChild(el('h4', '', z[0]));
    var ul = el('ol');
    ws.forEach(function (p) {
      var li = el('li'),
        b = p12b('', '', function () {
          cur = p;
          cells[p.keys[0]].i.focus();
        });
      b.appendChild(el('b', '', p.n + '.'));
      b.appendChild(document.createTextNode(' ' + it[p.k].h + ' (' + p.tk.length + ')'));
      li.appendChild(b);
      p.li = li;
      ul.appendChild(li);
    });
    bx.appendChild(ul);
    cl.appendChild(bx);
  });
  pin.appendChild(cl);
  function hl() {
    [].forEach.call(kg.querySelectorAll('.on'), function (e) {
      e.classList.remove('on');
    });
    L.pl.forEach(function (p) {
      p.li.classList.toggle('on', p === cur);
    });
    if (cur)
      cur.keys.forEach(function (k) {
        cells[k].d.classList.add('on');
      });
  }
  function step(o, dl) {
    if (!cur) return;
    var j = cur.keys.indexOf(o.i.key) + dl,
      k = cur.keys[j];
    if (k) {
      cells[k].i.focus();
      if (dl > 0) cells[k].i.select();
    }
  }
  function wire(inp, o) {
    var tapped = false;
    inp.onfocus = function () {
      if (!cur || cur.keys.indexOf(inp.key) < 0) cur = L.pl[o.w[0] != null ? o.w[0] : o.w[1]];
      hl();
      setTimeout(function () {
        inp.select();
      }, 0);
    };
    inp.onpointerdown = function () {
      tapped = document.activeElement === inp;
    };
    inp.onclick = function () {
      if (tapped && o.w[0] != null && o.w[1] != null) {
        cur = L.pl[o.w[cur === L.pl[o.w[0]] ? 1 : 0]];
        hl();
      }
    };
    inp.oninput = function () {
      if (checked) return;
      var tk = p12tok(inp.value);
      if (!tk.length) {
        inp.value = '';
        fill();
        return;
      }
      var t = tk[tk.length - 1];
      if (t == '’' && tk.length == 1) {
        var j = cur ? cur.keys.indexOf(inp.key) - 1 : -1,
          pv = j >= 0 && cells[cur.keys[j]].i;
        inp.value = '';
        if (pv && pv.value) pv.value = p12up(pv.value.charAt(0) + '‘');
        return;
      }
      inp.value = t;
      fill();
      step(o, 1);
    };
    inp.onkeydown = function (e) {
      if (e.key == 'Backspace' && !inp.value) {
        e.preventDefault();
        step(o, -1);
        var j = cur.keys.indexOf(inp.key) - 1;
        if (j >= 0) cells[cur.keys[j]].i.value = '';
        fill();
      } else if (/^Arrow/.test(e.key)) {
        var p = inp.key.split(','),
          dr = { ArrowUp: -1, ArrowDown: 1 }[e.key] || 0,
          dc = { ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0,
          n = cells[+p[0] + dr + ',' + (+p[1] + dc)];
        if (n) {
          e.preventDefault();
          if (o.w[dr ? 1 : 0] != null) cur = L.pl[o.w[dr ? 1 : 0]];
          n.i.focus();
        }
      } else if (e.key == 'Enter') {
        e.preventDefault();
        var cb = pin.querySelector('.p12-act .pill');
        if (cb) cb.click();
      }
    };
  }
  function fill() {
    var f = 0;
    for (var k in cells) if (cells[k].i.value) f++;
    bar(f / tot);
  }
  document.onkeydown = function (e) {
    if (e.target.tagName != 'INPUT') p12enter(e);
  };
  var act = el('div', 'p12-act');
  act.appendChild(
    p12b('pill', 'Tekshirish', function () {
      checked = true;
      act.remove();
      cur = null;
      hl();
      var ok = 0;
      for (var k in cells) {
        var o = cells[k];
        o.i.readOnly = true;
        o.d.classList.add(p12key(o.i.value) == p12key(o.t) ? 'ok' : 'no');
      }
      L.pl.forEach(function (p) {
        if (
          p.keys.every(function (k) {
            return p12key(cells[k].i.value) == p12key(cells[k].t);
          })
        ) {
          ok++;
          p.li.classList.add('ok');
        } else {
          p.li.classList.add('no');
          miss.push({ q: it[p.k].h, a: it[p.k].w });
        }
      });
      setScore(score + ok * 100);
      bar(1);
      if (ok == L.pl.length) {
        S.ok();
        p12boom(kg, 40);
      } else S.no();
      p12ex(
        ok + ' / ' + L.pl.length + ' so‘z to‘g‘ri',
        ok < L.pl.length ? 'Qizil kataklar xato yoki bo‘sh.' : 'Krossvord to‘liq yechildi.',
        'Natija',
        function () {
          result(ok, L.pl.length);
        },
      );
    }),
  );
  pin.appendChild(act);
}

/* soz — G.items=[{w:'so‘z', h?:'izoh'}] (4–10, har biri ≤10 harf). Gorizontal, vertikal, diagonal */
function p12soz() {
  clearInterval(timer);
  var it = G.items,
    W = it.map(function (x) {
      return p12tok(x.w);
    }),
    N = Math.max(
      10,
      Math.max.apply(
        null,
        W.map(function (w) {
          return w.length;
        }),
      ) + 2,
    ),
    D = [
      [0, 1],
      [1, 0],
      [1, 1],
    ],
    AZ = 'A B D E F G H I J K L M N O P Q R S T U V X Y Z O‘ G‘ A I O U E'.split(' '),
    M,
    pos,
    found = 0,
    fd = {},
    n = it.length,
    t0 = Date.now();
  var ord = W.map(function (w, k) {
    return k;
  }).sort(function (a, b) {
    return W[b].length - W[a].length;
  });
  for (var at = 0; at < 40; at++) {
    if (at && at % 8 == 0) N++;
    M = [];
    for (var r = 0; r < N; r++) M.push([]);
    pos = [];
    var all = ord.every(function (k) {
      var w = W[k];
      for (var t = 0; t < 400; t++) {
        var d = D[Math.floor(Math.random() * 3)],
          r0 = Math.floor(Math.random() * (N - d[0] * (w.length - 1))),
          c0 = Math.floor(Math.random() * (N - d[1] * (w.length - 1))),
          okk = true;
        for (var j = 0; j < w.length && okk; j++) {
          var v = M[r0 + d[0] * j][c0 + d[1] * j];
          if (v && v !== w[j]) okk = false;
        }
        if (okk) {
          pos[k] = [];
          for (j = 0; j < w.length; j++) {
            M[r0 + d[0] * j][c0 + d[1] * j] = w[j];
            pos[k].push([r0 + d[0] * j, c0 + d[1] * j]);
          }
          return true;
        }
      }
      return false;
    });
    if (all) break;
  }
  pin.textContent = '';
  var st = el('div', 'mst'),
    tv = el('div', '', '0:00'),
    fv = el('div', '', 'Topildi: 0 / ' + n);
  st.appendChild(tv);
  st.appendChild(fv);
  pin.appendChild(st);
  var sg = el('div', 'p12-sg');
  sg.style.gridTemplateColumns = 'repeat(' + N + ',1fr)';
  sg.style.setProperty('--n', N);
  var E = [];
  for (r = 0; r < N; r++) {
    E.push([]);
    for (var c = 0; c < N; c++) {
      var ce = el('div', 'p12-sc', M[r][c] || AZ[Math.floor(Math.random() * AZ.length)]);
      ce.r = r;
      ce.c = c;
      E[r].push(ce);
      sg.appendChild(ce);
    }
  }
  pin.appendChild(sg);
  var wl = el('ul', 'p12-wl'),
    LI = it.map(function (x, k) {
      var li = el('li', '', W[k].join(''));
      if (x.h) li.title = x.h;
      wl.appendChild(li);
      return li;
    });
  pin.appendChild(wl);
  var act = el('div', 'p12-act');
  act.appendChild(p12b('ghost', 'Tugatish', fin));
  pin.appendChild(act);
  pin.appendChild(el('p', 'hint', 'Harflar ustidan suring yoki birinchi va oxirgi harfni bosing'));
  timer = setInterval(function () {
    var s = Math.round((Date.now() - t0) / 1000);
    tv.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }, 1000);
  document.onkeydown = null;
  function line(a, b) {
    var dr = b.r - a.r,
      dc = b.c - a.c;
    if (dr && dc && Math.abs(dr) != Math.abs(dc)) return null;
    var l = Math.max(Math.abs(dr), Math.abs(dc)),
      sr = dr ? dr / Math.abs(dr) : 0,
      sc = dc ? dc / Math.abs(dc) : 0,
      o = [];
    for (var j = 0; j <= l; j++) o.push(E[a.r + sr * j][a.c + sc * j]);
    return o;
  }
  function paint(p) {
    [].forEach.call(sg.querySelectorAll('.sel'), function (x) {
      x.classList.remove('sel');
    });
    if (p)
      p.forEach(function (x) {
        x.classList.add('sel');
      });
  }
  function test(p) {
    var s = p
        .map(function (x) {
          return x.textContent;
        })
        .join(''),
      rv = p
        .map(function (x) {
          return x.textContent;
        })
        .reverse()
        .join('');
    for (var k = 0; k < n; k++)
      if (!fd[k] && (W[k].join('') == s || W[k].join('') == rv)) {
        fd[k] = 1;
        found++;
        var col = P12C[k % P12C.length];
        p.forEach(function (x) {
          x.classList.add('f');
          x.style.setProperty('--fc', col);
        });
        LI[k].classList.add('f');
        LI[k].style.setProperty('--fc', col);
        setScore(score + 100);
        S.ok();
        p12boom(p[p.length - 1], 20);
        bar(found / n);
        fv.textContent = 'Topildi: ' + found + ' / ' + n;
        if (found == n) setTimeout(fin, 700);
        return true;
      }
    if (p.length > 1) S.no();
    return false;
  }
  var a = null,
    cur = null,
    tap = null,
    dn = false;
  function cell(e) {
    var t = document.elementFromPoint(e.clientX, e.clientY);
    return t && t.closest ? t.closest('.p12-sc') : null;
  }
  sg.onpointerdown = function (e) {
    var c = cell(e);
    if (!c) return;
    e.preventDefault();
    dn = true;
    a = c;
    cur = [c];
    paint(tap ? line(tap, c) || [c] : cur);
    try {
      sg.setPointerCapture(e.pointerId);
    } catch (x) {}
  };
  sg.onpointermove = function (e) {
    if (!dn) return;
    var c = cell(e);
    if (c && c !== a) {
      var p = line(a, c);
      if (p) {
        cur = p;
        paint(p);
      }
    }
  };
  sg.onpointerup = function () {
    if (!dn) return;
    dn = false;
    if (cur && cur.length > 1) {
      tap = null;
      test(cur);
      paint(null);
      return;
    }
    if (tap && tap !== a) {
      var p = line(tap, a);
      tap = null;
      if (p) test(p);
      paint(null);
    } else if (tap === a) {
      tap = null;
      paint(null);
    } else {
      tap = a;
      paint([a]);
    }
  };
  sg.onpointercancel = function () {
    dn = false;
    paint(null);
  };
  function fin() {
    if (fin.d) return;
    fin.d = 1;
    clearInterval(timer);
    it.forEach(function (x, k) {
      if (!fd[k]) miss.push({ q: x.h || 'Jadvaldagi so‘z', a: x.w });
    });
    result(found, n);
  }
}

/* guruh — G.cats=['A','B',...] (2–4), G.items=[{t, c:kategoriya indeksi, e?}] */
function p12guruh() {
  clearInterval(timer);
  document.onkeydown = p12enter;
  var cats = G.cats,
    BC = ['#E9B44C', '#2BD4B4', '#A19C93', '#B2AEA7'],
    sel = null,
    checked = false,
    n = G.items.length;
  p12head('Kartalarni guruhlarga joylang', G.title);
  var pool = el('div', 'p12-pool');
  pin.appendChild(pool);
  var gs = el('div', 'p12-gs');
  pin.appendChild(gs);
  var bx = cats.map(function (c, k) {
    var g = el('div', 'p12-g');
    g.style.setProperty('--bc', BC[k % 4]);
    var h = p12b('p12-gh', c, function () {
      to(k);
    });
    h.setAttribute('aria-label', c + ' guruhiga joylash');
    var z = el('div', 'p12-gz');
    g.appendChild(h);
    g.appendChild(z);
    g.z = z;
    g.onclick = function (e) {
      if (e.target === g || e.target === z) to(k);
    };
    gs.appendChild(g);
    return g;
  });
  pool.onclick = function (e) {
    if (e.target === pool) to(-1);
  };
  var cards = shuffle(G.items).map(function (x) {
    var b = p12b('p12-cd', x.t, function () {
      if (b.dr) {
        b.dr = false;
        return;
      }
      if (checked) return;
      if (sel) sel.classList.remove('on');
      sel = sel === b ? null : b;
      if (sel) {
        b.classList.add('on');
        S.flip();
      }
    });
    b.x = x;
    b.at = -1;
    drag(b);
    pool.appendChild(b);
    return b;
  });
  function to(k) {
    if (!sel || checked) return;
    var b = sel;
    sel = null;
    b.classList.remove('on');
    place(b, k);
  }
  function place(b, k) {
    b.at = k;
    (k < 0 ? pool : bx[k].z).appendChild(b);
    S.flip();
    bar(
      cards.filter(function (y) {
        return y.at >= 0;
      }).length / n,
    );
    pool.classList.toggle('e', !pool.children.length);
  }
  function hit(x, y) {
    for (var k = 0; k < bx.length; k++) {
      var r = bx[k].getBoundingClientRect();
      if (x > r.left && x < r.right && y > r.top && y < r.bottom) return k;
    }
    var p = pool.getBoundingClientRect();
    return x > p.left && x < p.right && y > p.top && y < p.bottom ? -1 : null;
  }
  function drag(b) {
    var sx,
      sy,
      on = false,
      mv = false;
    b.onpointerdown = function (e) {
      if (checked) return;
      on = true;
      mv = false;
      sx = e.clientX;
      sy = e.clientY;
    };
    b.onpointermove = function (e) {
      if (!on) return;
      var dx = e.clientX - sx,
        dy = e.clientY - sy;
      if (!mv && dx * dx + dy * dy > 64) {
        mv = true;
        b.classList.add('drag');
        try {
          b.setPointerCapture(e.pointerId);
        } catch (x) {}
      }
      if (mv) {
        b.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        var k = hit(e.clientX, e.clientY);
        bx.forEach(function (g, j) {
          g.classList.toggle('hot', j === k);
        });
      }
    };
    b.onpointerup = b.onpointercancel = function (e) {
      if (!on) return;
      on = false;
      if (!mv) return;
      b.dr = true;
      setTimeout(function () {
        b.dr = false;
      }, 0);
      b.classList.remove('drag');
      b.style.transform = '';
      bx.forEach(function (g) {
        g.classList.remove('hot');
      });
      var k = e.type == 'pointerup' ? hit(e.clientX, e.clientY) : null;
      if (k != null && k !== b.at) {
        if (sel) sel.classList.remove('on');
        sel = null;
        place(b, k);
      }
    };
  }
  var act = el('div', 'p12-act');
  act.appendChild(
    p12b('pill', 'Tekshirish', function () {
      checked = true;
      act.remove();
      if (sel) sel.classList.remove('on');
      var ok = 0;
      cards.forEach(function (b) {
        var gd = b.at === b.x.c;
        b.disabled = true;
        b.classList.add(gd ? 'ok' : 'no');
        if (gd) ok++;
        else {
          b.appendChild(el('small', '', ' → ' + cats[b.x.c]));
          miss.push({ q: b.x.t, a: cats[b.x.c], e: b.x.e });
        }
      });
      setScore(score + ok * 100);
      bar(1);
      if (ok == n) {
        S.ok();
        p12boom(gs, 40);
      } else S.no();
      p12ex(
        ok + ' / ' + n + ' karta to‘g‘ri joylandi',
        ok < n ? 'Qizil kartalarda to‘g‘ri guruh ko‘rsatilgan.' : 'Hammasi to‘g‘ri!',
        'Natija',
        function () {
          result(ok, n);
        },
      );
    }),
  );
  pin.appendChild(act);
  pin.appendChild(el('p', 'hint', 'Kartani bosib, so‘ng guruh nomini bosing — yoki sudrab olib boring'));
}

/* millioner — G.items=[{q,o,c,e,s}] (viktorina formati, oson → qiyin tartibda, 5–15 ta).
   Xato — oxirgi xavfsiz bosqichga tushadi; «Pulni olish» — yig‘ilgani saqlanadi. Ball: 100 × to‘g‘ri javob (boshqa turlar bilan teng). */
var P12M = [100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000];
function p12sum(v) {
  return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
function p12millioner() {
  clearInterval(timer);
  var it = G.items.slice(0, 15),
    n = it.length,
    i = 0,
    ok = 0,
    help = { h50: 1, mod: 1, zal: 1 },
    lad = it.map(function (_, k) {
      return P12M[Math.round(((k + 1) * 15) / n) - 1];
    }),
    safe = [Math.round(n / 3) - 1, Math.round((2 * n) / 3) - 1];
  function bank(k) {
    var b = 0;
    safe.forEach(function (x) {
      if (x <= k) b = lad[x];
    });
    return b;
  } // k-bosqichgacha (k ham) kafolatlangan summa
  function ladder() {
    var L = el('ol', 'p12-lad');
    lad.forEach(function (v, k) {
      var li = el('li', (k == i ? 'on ' : '') + (k < i ? 'done ' : '') + (safe.indexOf(k) >= 0 ? 'safe' : ''));
      li.appendChild(el('em', '', k + 1));
      li.appendChild(el('b', '', p12sum(v)));
      L.insertBefore(li, L.firstChild);
    });
    return L;
  }
  function end(prize, why) {
    document.onkeydown = null;
    result(ok, n, 'yutuq: ' + p12sum(prize) + (why ? ' · ' + why : ''));
  }
  function q() {
    clearInterval(timer);
    var x = it[i],
      done = false,
      os;
    bar(i / n);
    pin.textContent = '';
    var top = el('div', 'p12-mtop');
    top.appendChild(
      el('span', 'qn', i + 1 + '-savol · ' + p12sum(lad[i]) + (safe.indexOf(i) >= 0 ? ' · xavfsiz' : '')),
    );
    var hb = el('div', 'p12-help');
    [
      ['h50', '50:50'],
      ['mod', 'Modda'],
      ['zal', 'Zal'],
    ].forEach(function (h) {
      var b = p12b('p12-hl', h[1], function () {
        use(h[0], b);
      });
      b.disabled = !help[h[0]] || (h[0] == 'mod' && !x.s);
      b.title = h[0] == 'mod' && !x.s ? 'Bu savolda modda ko‘rsatilmagan' : '';
      hb.appendChild(b);
    });
    top.appendChild(hb);
    pin.appendChild(top);
    var wrap = el('div', 'p12-mw'),
      main = el('div', 'p12-mm');
    wrap.appendChild(main);
    wrap.appendChild(ladder());
    pin.appendChild(wrap);
    var tmp = pin;
    pin = main;
    pin.appendChild(el('div', 'qq', x.q));
    os = p12opts(x, ans);
    var info = el('div', 'p12-minfo');
    pin.appendChild(info);
    if (i > 0) {
      var a = el('div', 'p12-act');
      a.appendChild(
        p12b('ghost', 'Pulni olish: ' + p12sum(lad[i - 1]), function () {
          if (!done) {
            done = true;
            pin = tmp;
            end(lad[i - 1], 'to‘xtadingiz');
          }
        }),
      );
      pin.appendChild(a);
    }
    pin = tmp;
    document.onkeydown = function (e) {
      var m = '1234'.indexOf(e.key);
      if (m < 0) m = 'abcd'.indexOf(e.key.toLowerCase());
      if (!done && m >= 0 && m < x.o.length && !os.children[m].disabled) ans(m);
      else if (done) p12enter(e);
    };
    function use(k, b) {
      if (done || !help[k]) return;
      help[k] = 0;
      b.disabled = true;
      S.flip();
      if (k == 'h50') {
        var wr = shuffle(
          x.o
            .map(function (_, j) {
              return j;
            })
            .filter(function (j) {
              return j != x.c;
            }),
        ).slice(0, Math.max(0, x.o.length - 2));
        wr.forEach(function (j) {
          os.children[j].disabled = true;
          os.children[j].classList.add('dim');
        });
      } else if (k == 'mod') info.textContent = 'Yordam — javob shu moddada: ' + x.s + '.';
      else {
        var live = [].filter
            .call(os.children, function (c) {
              return !c.disabled;
            })
            .map(function (c) {
              return [].indexOf.call(os.children, c);
            }),
          w = live.map(function (j) {
            return j == x.c ? 2.2 + Math.random() * 1.8 : Math.random() * 1.4;
          }),
          t = w.reduce(function (a, b) {
            return a + b;
          }, 0);
        info.textContent =
          'Zal ovozi (zal ham adashishi mumkin): ' +
          live
            .map(function (j, m) {
              return P12L[j % 4] + ' ' + Math.round((w[m] / t) * 100) + '%';
            })
            .join(' · ');
      }
    }
    function ans(j) {
      if (done) return;
      done = true;
      var good = j == x.c,
        tmp2 = pin;
      p12mark(os, x.c, j);
      if (good) {
        ok++;
        setScore(score + 100);
        S.ok();
        p12boom(os.children[j], 24);
      } else {
        S.no();
        miss.push({ q: x.q, a: x.o[x.c], e: x.e });
      }
      pin = main;
      var last = good && i + 1 == n;
      p12ex(
        good
          ? last
            ? 'Millioner! ' + p12sum(lad[i])
            : 'To‘g‘ri! ' + p12sum(lad[i])
          : 'Noto‘g‘ri. To‘g‘ri javob: «' + x.o[x.c] + '»',
        x.e,
        good && !last ? 'Keyingi savol' : 'Natija',
        function () {
          pin = tmp2;
          if (!good) return end(bank(i - 1), 'xato');
          i++;
          if (i < n) q();
          else end(lad[n - 1]);
        },
      );
      pin = tmp2;
    }
  }
  q();
}

function p12esc(t) {
  return String(t).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}
function p12n(t) {
  return String(t)
    .toLowerCase()
    .replace(/[‘'ʻ`’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}
function p12keys(x, ans, done) {
  return function (e) {
    var m = '1234'.indexOf(e.key);
    if (m < 0) m = 'abcd'.indexOf(e.key.toLowerCase());
    if (!done() && m >= 0 && m < x.o.length) ans(m);
    else if (done()) p12enter(e);
  };
}

/* norma — G.items=[{q:'… [so‘z] … [so‘z] …', o:[chalg‘ituvchi so‘zlar], s, e}]: [ ] ichidagi so‘zlar bo‘sh joyga aylanadi (1–6 ta) */
function p12norma() {
  var it = G.items,
    i = 0,
    ok = 0,
    tot = 0;
  function q() {
    clearInterval(timer);
    var x = it[i],
      parts = String(x.q).split(/\[([^\]]+)\]/),
      gaps = [],
      sel = null,
      done = false;
    bar(i / it.length);
    pin.textContent = '';
    p12qh(i + 1 + ' / ' + it.length + (x.s ? ' · ' + x.s : ''));
    var tx = el('div', 'qq p12-nt');
    parts.forEach(function (p, k) {
      if (k % 2 == 0) {
        if (p) tx.appendChild(document.createTextNode(p));
        return;
      }
      var g = p12b('p12-gap', '?', function () {
        if (done) return;
        if (g.chip) back(g);
        else {
          sel = g;
          mark();
        }
      });
      g.ans = p.trim();
      gaps.push(g);
      tx.appendChild(g);
    });
    pin.appendChild(tx);
    var bank = el('div', 'p12-chips');
    shuffle(
      gaps
        .map(function (g) {
          return g.ans;
        })
        .concat((x.o || []).filter(Boolean)),
    ).forEach(function (w) {
      var c = p12b('p12-chip', w, function () {
        put(c);
      });
      bank.appendChild(c);
    });
    pin.appendChild(bank);
    var act = el('div', 'p12-act'),
      chk = p12b('pill', 'Tekshirish', check);
    act.appendChild(chk);
    pin.appendChild(act);
    function free() {
      return gaps.filter(function (g) {
        return !g.chip;
      });
    }
    function target() {
      return sel && !sel.chip ? sel : free()[0];
    }
    function mark() {
      var f = target();
      gaps.forEach(function (g) {
        g.classList.toggle('on', g === f);
      });
      chk.disabled = free().length > 0;
    }
    function put(c) {
      var g = target();
      if (done || c.disabled || !g) return;
      g.chip = c;
      g.textContent = c.textContent;
      g.classList.add('fill');
      c.disabled = true;
      sel = null;
      S.flip();
      mark();
    }
    function back(g) {
      g.chip.disabled = false;
      g.chip = null;
      g.textContent = '?';
      g.classList.remove('fill');
      sel = g;
      mark();
    }
    function check() {
      if (done) return;
      done = true;
      var good = 0;
      [].forEach.call(bank.children, function (b) {
        b.disabled = true;
      });
      gaps.forEach(function (g) {
        var y = p12n(g.textContent) == p12n(g.ans);
        g.disabled = true;
        g.classList.remove('on');
        g.classList.add(y ? 'ok' : 'no');
        if (y) good++;
        else {
          g.title = 'Siz: ' + g.textContent;
          g.textContent = g.ans;
        }
      });
      tot += gaps.length;
      ok += good;
      setScore(score + good * 100);
      if (good == gaps.length) {
        S.ok();
        p12boom(tx, 24);
      } else {
        S.no();
        miss.push({
          q: x.q.replace(/\[[^\]]+\]/g, '___'),
          a: gaps
            .map(function (g) {
              return g.ans;
            })
            .join(', '),
          e: x.e,
        });
      }
      act.remove();
      p12ex(
        good == gaps.length
          ? 'Hammasi to‘g‘ri!'
          : good + ' / ' + gaps.length + ' to‘g‘ri — qizil joylarda to‘g‘ri so‘z',
        x.e,
        i + 1 < it.length ? 'Keyingi' : 'Natija',
        function () {
          i++;
          i < it.length ? q() : result(ok, tot, 'bo‘sh joy');
        },
      );
    }
    mark();
    document.onkeydown = function (e) {
      if (done) p12enter(e);
    };
  }
  q();
}

/* katak — G.items=[{q,o,c,e}] (6–10) + 2 maxsus karta (Xavfli: −10, Almashtir: eng ko‘p balli jamoa bilan). 2–4 jamoa navbat bilan, bitta ekranda */
function p12katak() {
  clearInterval(timer);
  var it = G.items.slice(0, 10),
    TM = [],
    turn = 0,
    ok = 0,
    cards = shuffle(
      it
        .map(function (_, k) {
          return { k: k, v: [5, 10, 15, 20, 25][Math.floor(Math.random() * 5)] };
        })
        .concat([{ sp: 'x' }, { sp: 's' }]),
    ),
    left = cards.length;
  function setup() {
    p12head('Nechta jamoa?', G.title);
    var a = el('div', 'p12-act');
    [2, 3, 4].forEach(function (n) {
      a.appendChild(
        p12b('pill', n + ' jamoa', function () {
          for (var j = 0; j < n; j++) TM.push({ n: j + 1 + '-jamoa', p: 0 });
          board();
        }),
      );
    });
    pin.appendChild(a);
  }
  function sb() {
    var s = el('div', 'p12-teams');
    TM.forEach(function (t, j) {
      var d = el('div', 'p12-tm' + (j == turn ? ' on' : ''));
      d.style.setProperty('--k', P12K[j]);
      d.appendChild(el('span', '', t.n));
      d.appendChild(el('b', '', t.p));
      s.appendChild(d);
    });
    pin.appendChild(s);
  }
  function board() {
    clearInterval(timer);
    document.onkeydown = null;
    bar(1 - left / cards.length);
    pin.textContent = '';
    sb();
    pin.appendChild(el('p', 'hint', TM[turn].n + ' karta tanlaydi'));
    var g = el('div', 'p12-grid');
    cards.forEach(function (c, j) {
      var b = p12b('p12-kt' + (c.r ? ' open' : ''), c.r || String(j + 1), function () {
        pick(c);
      });
      b.disabled = !!c.r;
      b.style.setProperty('--c', P12C[j % P12C.length]);
      g.appendChild(b);
    });
    pin.appendChild(g);
  }
  function next() {
    turn = (turn + 1) % TM.length;
    left--;
    if (left) board();
    else fin();
  }
  function pick(c) {
    if (c.r) return;
    S.flip();
    var t = TM[turn];
    pin.textContent = '';
    sb();
    if (c.sp) {
      var msg;
      if (c.sp == 'x') {
        t.p = Math.max(0, t.p - 10);
        c.r = '✗';
        msg = 'Xavfli karta! ' + t.n + ': −10 ball.';
      } else {
        var o = TM.filter(function (y) {
            return y !== t;
          }).sort(function (a, b) {
            return b.p - a.p;
          })[0],
          tp = t.p;
        t.p = o.p;
        o.p = tp;
        c.r = '⇄';
        msg = 'Almashtir! ' + t.n + ' va ' + o.n + ' ballari almashdi.';
      }
      S.no();
      pin.appendChild(el('div', 'p12-card', msg));
      p12ex(msg, '', 'Doskaga', next);
      return;
    }
    var x = it[c.k],
      done = false;
    p12qh(t.n + ' · ' + c.v + ' ball');
    pin.appendChild(el('div', 'qq', x.q));
    var os = p12opts(x, ans);
    document.onkeydown = p12keys(x, ans, function () {
      return done;
    });
    function ans(j) {
      if (done) return;
      done = true;
      var good = j == x.c;
      p12mark(os, x.c, j);
      c.r = good ? '+' + c.v : '0';
      if (good) {
        ok++;
        t.p += c.v;
        setScore(score + 100);
        S.ok();
        p12boom(os.children[j], 20);
      } else {
        S.no();
        miss.push({ q: x.q, a: x.o[x.c], e: x.e });
      }
      p12ex(good ? t.n + ': +' + c.v + ' ball' : 'Noto‘g‘ri. To‘g‘ri javob: «' + x.o[x.c] + '»', x.e, 'Doskaga', next);
    }
  }
  function fin() {
    var w = TM.slice().sort(function (a, b) {
      return b.p - a.p;
    });
    result(
      ok,
      it.length,
      w[1] && w[1].p == w[0].p ? 'durang (' + w[0].p + ')' : 'g‘olib: ' + w[0].n + ' (' + w[0].p + ')',
    );
  }
  setup();
}

/* quti — G.items=[{q,o,c,e}] (6–12): yopiq qutilar, ichida mini-kazus; 2 tasi oltin (×2 ball) */
function p12quti() {
  clearInterval(timer);
  var it = G.items.slice(0, 12),
    n = it.length,
    opened = 0,
    ok = 0,
    box = shuffle(
      shuffle(
        it.map(function (_, k) {
          return k;
        }),
      ).map(function (k, j) {
        return { k: k, g: j < 2 };
      }),
    );
  function grid() {
    clearInterval(timer);
    document.onkeydown = null;
    bar(opened / n);
    p12head('Qutini tanlang', opened + ' / ' + n + ' ochildi · 2 ta oltin quti — ×2 ball');
    var g = el('div', 'p12-grid');
    box.forEach(function (b, j) {
      var e = p12b(
        'p12-box' + (b.r ? ' open ' + b.r + (b.g ? ' gold' : '') : ''),
        b.r ? (b.g ? '★' : b.r == 'ok' ? '✓' : '✗') : String(j + 1),
        function () {
          ask(b);
        },
      );
      e.disabled = !!b.r;
      g.appendChild(e);
    });
    pin.appendChild(g);
  }
  function ask(b) {
    if (b.r) return;
    var x = it[b.k],
      done = false,
      v = b.g ? 200 : 100;
    S.flip();
    pin.textContent = '';
    p12qh((b.g ? '★ Oltin quti · ' : 'Quti · ') + v + ' ball');
    pin.appendChild(el('div', 'qq', x.q));
    var os = p12opts(x, ans);
    document.onkeydown = p12keys(x, ans, function () {
      return done;
    });
    function ans(j) {
      if (done) return;
      done = true;
      opened++;
      var good = j == x.c;
      b.r = good ? 'ok' : 'no';
      p12mark(os, x.c, j);
      if (good) {
        ok++;
        setScore(score + v);
        S.ok();
        p12boom(os.children[j], b.g ? 40 : 20);
      } else {
        S.no();
        miss.push({ q: x.q, a: x.o[x.c], e: x.e });
      }
      p12ex(
        good ? (b.g ? 'Oltin! +' + v : 'To‘g‘ri! +' + v) : 'Noto‘g‘ri. To‘g‘ri javob: «' + x.o[x.c] + '»',
        x.e,
        opened < n ? 'Qutilarga' : 'Natija',
        function () {
          if (opened < n) grid();
          else result(ok, n);
        },
      );
    }
  }
  grid();
}

/* omad — G.items=[{t}] (2–30): ism, mavzu yoki bob; tasodifiy tanlov vositasi (ball yo‘q) */
function p12omad() {
  clearInterval(timer);
  var L = G.items.map(function (x) {
      return x.t;
    }),
    rm = true,
    rot = 0,
    busy = false,
    picked = 0,
    sg,
    W;
  function draw() {
    var n = L.length,
      s = '',
      fs = n > 16 ? 6 : n > 10 ? 7.5 : 9;
    rot = 0;
    for (var k = 0; k < n; k++) {
      var a0 = (k / n) * 2 * Math.PI - Math.PI / 2,
        a1 = ((k + 1) / n) * 2 * Math.PI - Math.PI / 2,
        am = (a0 + a1) / 2,
        t = L[k].length > 16 ? L[k].slice(0, 15) + '…' : L[k];
      s +=
        (n == 1
          ? '<circle r="100" fill="' + P12C[0] + '"/>'
          : '<path d="M0 0L' +
            (100 * Math.cos(a0)).toFixed(2) +
            ' ' +
            (100 * Math.sin(a0)).toFixed(2) +
            'A100 100 0 ' +
            (a1 - a0 > Math.PI ? 1 : 0) +
            ' 1 ' +
            (100 * Math.cos(a1)).toFixed(2) +
            ' ' +
            (100 * Math.sin(a1)).toFixed(2) +
            'Z" fill="' +
            P12C[k % P12C.length] +
            '"/>') +
        '<text transform="rotate(' +
        ((am * 180) / Math.PI + (Math.cos(am) < 0 ? 180 : 0)).toFixed(1) +
        ') translate(' +
        (Math.cos(am) < 0 ? -60 : 60) +
        ' 0)" style="font-size:' +
        fs +
        'px">' +
        p12esc(t) +
        '</text>';
    }
    W = el('div', 'p12-wh');
    W.innerHTML =
      '<i class="p12-ptr"></i><svg class="p12-wsv" viewBox="-104 -104 208 208" aria-hidden="true"><circle r="103" class="p12-rim"/>' +
      s +
      '<circle r="15" class="p12-hub"/></svg>';
    sg = W.querySelector('svg');
  }
  function home() {
    clearInterval(timer);
    document.onkeydown = null;
    p12head('Omad g‘ildiragi', L.length + ' ta variant');
    draw();
    pin.appendChild(W);
    var a = el('div', 'p12-act'),
      b = p12b('pill', 'Aylantirish', spin),
      t = p12b('ghost', '', function () {
        rm = !rm;
        lbl();
      });
    function lbl() {
      t.textContent = (rm ? '✓ ' : '') + 'Tushganini olib tashlash';
    }
    lbl();
    a.appendChild(b);
    a.appendChild(t);
    a.appendChild(
      p12b('ghost', 'Tugatish', function () {
        result(picked, Math.max(picked, 1), 'tanlandi');
      }),
    );
    pin.appendChild(a);
    setTimeout(function () {
      b.focus({ preventScroll: true });
    }, 60);
  }
  function spin() {
    if (busy) return;
    busy = true;
    var n = L.length,
      k = Math.floor(Math.random() * n);
    rot += (still ? 0 : 360 * 5) + (((((-(k + 0.5) * 360) / n - (((rot % 360) + 360) % 360)) % 360) + 720) % 360);
    sg.style.transition = still ? 'none' : 'transform 3.4s cubic-bezier(.17,.67,.16,1)';
    sg.style.transform = 'rotate(' + rot + 'deg)';
    S.flip();
    setTimeout(
      function () {
        busy = false;
        picked++;
        var v = L[k];
        p12head('Tanlandi', G.title);
        var c = el('div', 'p12-card p12-big', v);
        pin.appendChild(c);
        S.ok();
        p12boom(c, 30);
        if (rm) L.splice(k, 1);
        if (L.length) p12ex(v, '', 'Yana aylantirish', home);
        else
          p12ex('Ro‘yxat tugadi', '', 'Natija', function () {
            result(picked, picked, 'tanlandi');
          });
      },
      still ? 250 : 3600,
    );
  }
  home();
}

/* bahs — G.items=[{q:holat, o:[2–4 pozitsiya], c:huquqiy pozitsiya, e:izoh}]. Doskada qo‘l ko‘targanlar sanaladi: 1-ovoz → bahs → 2-ovoz → izoh */
function p12bahs() {
  var it = G.items,
    i = 0;
  function q() {
    var x = it[i],
      v1 = null;
    bar(i / it.length);
    vote(1);
    function vote(r) {
      clearInterval(timer);
      document.onkeydown = null;
      pin.textContent = '';
      p12qh(i + 1 + ' / ' + it.length + ' · ' + (r == 1 ? '1-ovoz' : '2-ovoz (bahsdan keyin)'));
      pin.appendChild(el('div', 'qq', x.q));
      var n = x.o.map(function () {
          return 0;
        }),
        os = el('div', 'p12-votes');
      x.o.forEach(function (t, j) {
        var row = el('div', 'p12-vr'),
          cnt = el('b', 'p12-vn', '0'),
          b = p12b('op', '', function () {
            n[j]++;
            cnt.textContent = n[j];
            S.flip();
          });
        b.style.setProperty('--k', P12K[j % 4]);
        b.appendChild(el('kbd', '', P12L[j % 4]));
        b.appendChild(document.createTextNode(t));
        row.appendChild(b);
        row.appendChild(cnt);
        row.appendChild(
          p12b('ghost p12-vm', '−', function () {
            if (n[j]) {
              n[j]--;
              cnt.textContent = n[j];
            }
          }),
        );
        os.appendChild(row);
      });
      pin.appendChild(os);
      pin.appendChild(el('p', 'hint', 'Variantni bosing — har bosish 1 ovoz (qo‘l ko‘targanlar soni)'));
      var a = el('div', 'p12-act');
      a.appendChild(
        p12b('pill', 'Natijani ochish', function () {
          show(r, n);
        }),
      );
      pin.appendChild(a);
    }
    function bars(n, pv) {
      var sum = function (v) {
          return (
            v.reduce(function (a, b) {
              return a + b;
            }, 0) || 1
          );
        },
        s = sum(n),
        w = el('div', 'p12-bars');
      x.o.forEach(function (t, j) {
        var p = Math.round((n[j] / s) * 100),
          r = el('div', 'p12-br'),
          bb = el('i');
        r.style.setProperty('--k', P12K[j % 4]);
        r.appendChild(el('span', '', P12L[j % 4] + ' ' + t));
        bb.style.width = p + '%';
        r.appendChild(bb);
        r.appendChild(el('b', '', (pv ? Math.round((pv[j] / sum(pv)) * 100) + '% → ' : '') + p + '%'));
        w.appendChild(r);
      });
      return w;
    }
    function show(r, n) {
      pin.textContent = '';
      p12qh(i + 1 + ' / ' + it.length + ' · ' + (r == 1 ? '1-ovoz natijasi' : 'fikr o‘zgarishi'));
      pin.appendChild(el('div', 'qq', x.q));
      pin.appendChild(bars(n, r == 2 ? v1 : null));
      if (r == 1) {
        v1 = n;
        p12ex(
          'Bahs',
          'Har pozitsiyadan 1–2 kishi fikrini asoslasin: qaysi modda, qaysi holat. So‘ng qayta ovoz beriladi.',
          'Qayta ovoz',
          function () {
            vote(2);
          },
        );
        return;
      }
      setScore(score + 100);
      p12ex(
        x.o[x.c] != null ? 'Huquqiy pozitsiya: «' + x.o[x.c] + '»' : 'Izoh',
        x.e,
        i + 1 < it.length ? 'Keyingi holat' : 'Natija',
        function () {
          i++;
          if (i < it.length) q();
          else result(it.length, it.length, 'holat muhokama qilindi');
        },
      );
    }
  }
  q();
}

var PLAYERS = {
  juft: p12juft,
  tf: p12tf,
  tartib: p12tartib,
  bosh: p12bosh,
  gildirak: p12gildirak,
  anagram: p12anagram,
  kross: p12kross,
  soz: p12soz,
  guruh: p12guruh,
  millioner: p12millioner,
  norma: p12norma,
  katak: p12katak,
  quti: p12quti,
  omad: p12omad,
  bahs: p12bahs,
};
function PCOUNT(g) {
  return (
    (g.items || g.pairs || []).length +
    ({
      xotira: ' juft',
      juft: ' juft',
      tasnif: ' karta',
      guruh: ' karta',
      tartib: ' band',
      omad: ' variant',
      norma: ' modda',
      katak: ' karta',
      quti: ' quti',
      bahs: ' holat',
      anagram: ' so‘z',
      kross: ' so‘z',
      soz: ' so‘z',
    }[g.type] || ' savol')
  );
}
