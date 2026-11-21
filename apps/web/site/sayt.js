/* doyse.uz sayt v2 (08.11.2026): skrol sahnalari, sarlavha ochilishi, qurilma qiyalanishi, jonli savol sinovi va /api?action=stats raqamlari.
   Har bo'lak o'z elementi sahifada bo'lsagina ishlaydi — bitta fayl 5 sahifaga. */
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches,
    $ = function (i) {
      return document.getElementById(i);
    };
  function cl(x) {
    return x < 0 ? 0 : x > 1 ? 1 : x;
  }
  function el(t, c, x) {
    var e = document.createElement(t);
    if (c) e.className = c;
    if (x != null) e.textContent = x;
    return e;
  }

  /* skrol: metall aks, hero va talaba telefonlari */
  var hero = $('hero'),
    hs = hero && hero.firstElementChild,
    tri = $('tri');
  function paint() {
    var d = document.documentElement;
    d.style.setProperty('--sy', (((scrollY / Math.max(1, d.scrollHeight - innerHeight)) * 6) % 1).toFixed(3));
    if (hs) {
      var r = hero.getBoundingClientRect();
      hs.style.setProperty('--p', cl(-r.top / (r.height - innerHeight)));
    }
    if (tri) {
      var t = tri.getBoundingClientRect();
      tri.style.setProperty('--t', cl((innerHeight * 0.92 - t.top) / (innerHeight * 0.55)));
    }
  }
  if (still) {
    if (hs) hs.style.setProperty('--p', 0);
  } else {
    var q = 0;
    addEventListener(
      'scroll',
      function () {
        if (!q)
          q = requestAnimationFrame(function () {
            q = 0;
            paint();
          });
      },
      { passive: true },
    );
    addEventListener('resize', paint);
    paint();
  }

  /* sarlavha so'zma-so'z ochiladi */
  if (!still && 'IntersectionObserver' in window) {
    var ho = new IntersectionObserver(
      function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            ho.unobserve(e.target);
          }
        });
      },
      { threshold: 0.2 },
    );
    [].forEach.call(document.querySelectorAll('h1,h2'), function (t) {
      var n = 0;
      (function walk(e) {
        [].slice.call(e.childNodes).forEach(function (c) {
          if (c.nodeType == 1) {
            walk(c);
            return;
          }
          if (c.nodeType != 3 || !c.textContent.trim()) return;
          var f = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (w) {
            if (!w.trim()) {
              f.appendChild(document.createTextNode(w));
              return;
            }
            var s = el('span', 'wd');
            s.style.setProperty('--i', n++);
            w.split('‘').forEach(function (p, i) {
              if (i) s.appendChild(el('span', 'q', '‘'));
              s.appendChild(document.createTextNode(p));
            });
            f.appendChild(s);
          });
          e.replaceChild(f, c);
        });
      })(t);
      ho.observe(t);
    });
  }

  /* qurilma qiyalanishi: sichqoncha yoki telefon qiyaligi */
  function tilt(x, y) {
    var s = document.documentElement.style;
    s.setProperty('--ry', (x * 5).toFixed(2) + 'deg');
    s.setProperty('--rx', (-y * 4).toFixed(2) + 'deg');
  }
  if (!still) {
    addEventListener(
      'pointermove',
      function (e) {
        if (e.pointerType == 'mouse') tilt((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
      },
      { passive: true },
    );
    addEventListener(
      'deviceorientation',
      function (e) {
        if (e.gamma != null) tilt(cl((e.gamma + 30) / 60) * 2 - 1, cl((e.beta - 20) / 60) * 2 - 1);
      },
      { passive: true },
    );
  }

  /* ustoz: faol qadam telefon ekranini almashtiradi */
  if ($('ups')) {
    var ups = [].slice.call($('ups').children),
      st = [].slice.call(document.querySelectorAll('.st'));
    var io = new IntersectionObserver(
      function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var i = +e.target.dataset.i;
          st.forEach(function (s, j) {
            s.classList.toggle('on', j == i);
          });
          ups.forEach(function (m, j) {
            m.classList.toggle('on', j == i);
          });
        });
      },
      { rootMargin: '-46% 0px -46% 0px' },
    );
    st.forEach(function (s) {
      io.observe(s);
    });
  }

  /* jonli sahna: fan banklaridan bittadan savol (to'g'ri javob o'rni almashtirilgan) */
  if ($('chips')) {
    var F = [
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
      {
        n: 'Moliya huquqi',
        k: '#10B981',
        q: 'O‘zbekiston byudjet tizimi necha darajadan iborat?',
        o: ['Uch darajadan', 'To‘rt darajadan', 'Ikki darajadan', 'Bir darajadan'],
        c: 2,
        e: 'Unitar davlatlarda byudjet tizimi ikki darajali bo‘ladi.',
        s: 'BK 34-m.',
      },
      {
        n: 'Mulk huquqi',
        k: '#84CC16',
        q: 'Mulk ijaraga berilganda ijarachiga mulkdorning qaysi vakolatlari o‘tadi?',
        o: [
          'Faqat tasarruf etish',
          'Egalik, foydalanish va tasarruf',
          'Foydalanish va tasarruf etish',
          'Egalik qilish va foydalanish',
        ],
        c: 3,
        e: 'Ijarada egalik va foydalanish ijarachiga o‘tadi.',
        s: 'FK 535-m.',
      },
      {
        n: 'Mehnat huquqi',
        k: '#F97316',
        q: 'Yakka tartibdagi mehnatga oid munosabatlarning subyektlari kimlar?',
        o: [
          'Xodim va kasaba uyushmasi',
          'Xodim va ish beruvchi',
          'Ish beruvchi va mehnat organi',
          'Xodim va mehnat inspeksiyasi',
        ],
        c: 1,
        e: 'Kodeksga ko‘ra xodim va ish beruvchi yakka tartibdagi munosabatlarning subyektlaridir.',
        s: 'MK 19-m.',
      },
    ];
    var cur = 0,
      sec = 20,
      run = null,
      picked = -1,
      done = false,
      sc = [0, 0, 0, 0],
      live = false;
    var chips = $('chips'),
      bo = $('bo'),
      po = $('po'),
      src = $('src'),
      board = $('board');
    F.forEach(function (f, i) {
      var b = el('button', 'chip', f.n);
      b.type = 'button';
      b.onclick = function () {
        load(i);
      };
      chips.appendChild(b);
    });
    var bars = function () {
      sc.forEach(function (v, i) {
        document.querySelector('[data-b="' + i + '"]').style.setProperty('--v', v / 100);
        document.querySelector('[data-n="' + i + '"]').textContent = Math.round(v);
      });
    };
    var load = function (i) {
      cur = i;
      var f = F[i];
      picked = -1;
      done = false;
      sec = 20;
      sc = [0, 0, 0, 0];
      [].forEach.call(chips.children, function (b, j) {
        b.setAttribute('aria-pressed', j == i);
      });
      board.style.setProperty('--a', f.k);
      $('bf').textContent = f.n;
      $('bq').textContent = f.q;
      $('pq').textContent = f.q;
      $('tm').textContent = $('pt').textContent = sec;
      bo.textContent = '';
      po.textContent = '';
      src.textContent = '';
      f.o.forEach(function (t, j) {
        bo.appendChild(el('div', '', t));
        var b = el('button', '', t);
        b.type = 'button';
        b.onclick = function () {
          pick(j);
        };
        po.appendChild(b);
      });
      bars();
      go();
    };
    var go = function () {
      clearInterval(run);
      run = null;
      if (live && !still && !done) run = setInterval(tick, 1000);
    };
    var tick = function () {
      sec--;
      $('tm').textContent = $('pt').textContent = sec;
      sc = sc.map(function (v, i) {
        return i == 0 ? v : Math.min(82, v + [0, 3.4, 2.8, 2.2][i] + Math.random() * 1.4);
      });
      bars();
      if (sec <= 0) show();
    };
    var pick = function (j) {
      if (done) return;
      picked = j;
      [].forEach.call(po.children, function (b, k) {
        b.className = k == j ? 'me' : '';
      });
      setTimeout(show, 700);
    };
    var show = function () {
      if (done) return;
      done = true;
      clearInterval(run);
      run = null;
      var f = F[cur],
        good = picked == f.c;
      [].forEach.call(bo.children, function (d, k) {
        d.className = k == f.c ? 'ok' : 'off';
      });
      [].forEach.call(po.children, function (b, k) {
        b.disabled = true;
        b.className = k == f.c ? 'ok' : k == picked ? 'no' : '';
      });
      sc[0] = good ? Math.min(100, Math.max.apply(0, sc) + 12) : Math.max(sc[0], 28);
      sc = sc.map(function (v, i) {
        return i ? Math.min(92, v + 8) : v;
      });
      bars();
      src.textContent = '';
      src.appendChild(
        el(
          'b',
          '',
          picked < 0
            ? 'Vaqt tugadi.'
            : good
              ? 'To‘g‘ri. Jamoangiz oldinga chiqdi.'
              : 'Noto‘g‘ri, lekin jamoa davom etadi.',
        ),
      );
      src.appendChild(document.createTextNode(' ' + f.e));
      src.appendChild(el('cite', '', 'Manba: ' + f.s));
      var n = el('button', 'nx', 'Keyingi fan');
      n.type = 'button';
      n.onclick = function () {
        load((cur + 1) % F.length);
      };
      src.appendChild(n);
    };
    load(0);
    new IntersectionObserver(
      function (e) {
        live = e[0].isIntersecting;
        go();
      },
      { threshold: 0.25 },
    ).observe(board);
  }

  /* jonli raqamlar, fanlar holati va narx — Worker (kuniga 1 marta yangilanadi). Javob kelmasa bloklar yashirin qoladi */
  var nums = document.querySelectorAll('[data-s]'),
    fl = $('fl'),
    narx = $('narx');
  if (nums.length || fl || narx) {
    var fmt = function (x) {
      return String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    };
    fetch('/api?action=stats')
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (d) {
        if (!d || !d.ok) return;
        [].forEach.call(nums, function (b) {
          var v = d.n && d.n[b.dataset.s];
          if (v > 0) {
            b.textContent = fmt(v);
            b.parentNode.hidden = false;
          }
        });
        [].forEach.call(document.querySelectorAll('.nums'), function (w) {
          if (w.querySelector('div:not([hidden])')) w.hidden = false;
        });
        if (fl && d.fans) {
          fl.textContent = '';
          d.fans.forEach(function (f) {
            var li = el('li'),
              i = el('i'),
              on = f.st == 'open';
            i.style.setProperty('--a', (f.c && f.c[0]) || '');
            li.appendChild(i);
            li.appendChild(el('b', '', f.n));
            li.appendChild(el('em', on ? 'on' : '', on ? 'Ochiq' : 'Tez kunda'));
            li.appendChild(
              el(
                'small',
                '',
                on && f.q
                  ? fmt(f.q) + ' savol' + (f.m ? ' · ' + f.m + ' mavzu' : '')
                  : on
                    ? 'Ilovada ochiq'
                    : 'Savollar banki tayyorlanmoqda',
              ),
            );
            fl.appendChild(li);
          });
        }
        if (narx && d.p && d.p.m) {
          narx.textContent =
            'Premium: oyiga ' +
            fmt(d.p.m) +
            ' so‘m' +
            (d.p.y ? ', yiliga ' + fmt(d.p.y) + ' so‘m' : '') +
            '.' +
            (d.p.trial ? ' Har kim bir marta ' + d.p.trial + ' kunlik bepul sinovdan foydalana oladi.' : '');
        }
      })
      .catch(function () {});
  }
})();
