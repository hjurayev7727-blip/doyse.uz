/* ---------- O'yinlar v4 — B to'plam: mole (Ur-ur), plane (Samolyot), maze (Labirint), surv (Omon qolish) ----------
   Har o'yin o'z sahnasini chizadi (emoji yo'q — SVG + CSS); hisob, taymer va kuchaytirgichlar dvigatelda (oyin3core.js → GX).
   Uslublar: oyin4g_b.css — hamma klass g4b- bilan boshlanadi. X.hit har savolga bir marta chaqiriladi. */
window.O3Games = Object.assign(
  window.O3Games || {},
  (() => {
    const INK = '#1D1C19';
    const svg = (cls, vb, inner) => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
    const $ = (X, s) => X.stg.querySelector(s);
    const $$ = (X, s) => [...X.stg.querySelectorAll(s)];
    const replay = (el, cls) => {
      if (!el) return;
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
    }; // animatsiyani qayta boshlash uchun reflow kerak
    const arrow = deg =>
      svg(
        'g4b-ar',
        '0 0 24 24',
        `<path transform="rotate(${deg} 12 12)" d="M12 3l9 10h-6v8H9v-8H3z" fill="#fff" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`,
      );
    const shields = hp =>
      [0, 1, 2]
        .map(k =>
          svg(
            `g4b-sh${k < hp ? '' : ' g4b-lost'}`,
            '0 0 40 44',
            `<path d="M20 3l15 6v11c0 10-6 17-15 21C11 37 5 30 5 20V9z" fill="#F5B400" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M20 9v26" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>` +
              `<path class="g4b-crk" d="M23 5l-7 12 9 5-8 18" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
          ),
        )
        .join('');
    const lives = hp => `<div class="g4b-lives" role="img" aria-label="Qalqonlar: ${hp}">${shields(hp)}</div>`;
    const crack = (X, hp) => $$(X, '.g4b-sh')[hp]?.classList.add('g4b-lost', 'g4b-brk');
    const sparks = (X, host) => {
      if (X.lite || !host) return;
      host.insertAdjacentHTML(
        'beforeend',
        X.A.pal
          .concat(X.A.pal)
          .map((c, k) => `<i class="g4b-sp" style="--c:${c};--r:${k * 36}deg"></i>`)
          .join(''),
      );
      X.later(() => {
        for (const s of host.querySelectorAll('.g4b-sp')) s.remove();
      }, 700);
    };

    /* ---------- Ur-ur: sud bog'i, 9 ta in, javob taxtachasini ko'tarib chiqadigan ko'rsichqonlar ---------- */
    const MOLE = svg(
      'g4b-ml',
      '0 0 64 44',
      `<path d="M8 44V27a24 23 0 0 1 48 0v17z" fill="#8B5E34" stroke="${INK}" stroke-width="4"/><ellipse cx="32" cy="29" rx="10" ry="7" fill="#F3C9A5"/>` +
        `<circle cx="32" cy="24" r="4" fill="#E5484D" stroke="${INK}" stroke-width="2.5"/><g class="g4b-e1" fill="${INK}"><circle cx="20" cy="17" r="3.2"/><circle cx="44" cy="17" r="3.2"/></g>` +
        `<path class="g4b-e2" d="M16 13l8 8M24 13l-8 8M40 13l8 8M48 13l-8 8" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` +
        `<g fill="#F3C9A5" stroke="${INK}" stroke-width="2.5"><ellipse cx="13" cy="40" rx="7" ry="4"/><ellipse cx="51" cy="40" rx="7" ry="4"/></g>`,
    );
    const moleHtml = (X, q) =>
      `<div class="o3q sm">${X.h(q.q)}</div><div class="o3tmr"><i class="g4b-tb" style="width:100%"></i></div><div class="g4b-yard"><div class="g4b-board">` +
      Array.from(
        { length: 9 },
        () =>
          `<button class="g4b-hole"><span class="g4b-pop">${MOLE}<span class="g4b-card"></span></span><i class="g4b-mound"></i></button>`,
      ).join('') +
      `<span class="g4b-gavel">${X.A.prop.gavel()}</span></div></div>`;
    const molePop = (X, H, words, c) => {
      const free = H.filter(x => !x.classList.contains('g4b-up'));
      if (!free.length) return;
      const x = free[X.rnd(0, free.length - 1)],
        wi = Math.random() < 0.35 ? c : X.rnd(0, words.length - 1);
      x.dataset.g = wi === c ? '1' : '0';
      x.dataset.done = '';
      x.querySelector('.g4b-card').textContent = words[wi];
      x.classList.add('g4b-up');
      X.later(() => x.classList.remove('g4b-up', 'g4b-ok', 'g4b-bad'), 1400);
    };
    const moleSwing = (X, x) => {
      const g = $(X, '.g4b-gavel');
      if (!g) return;
      g.style.left = x.offsetLeft + x.offsetWidth / 2 + 'px';
      g.style.top = x.offsetTop + 'px';
      replay(g, 'g4b-hit');
    };
    function mole(X, D, fin, n) {
      const qs = X.take(D, 'q', n);
      let i = 0,
        ok = 0;
      const show = () => {
        const q = qs[i],
          words = q.o.concat(X.shuf(D.q.filter(x => x !== q).flatMap(x => x.o)).slice(0, 3)),
          tm = [];
        let left = 10,
          over = false;
        X.stg.innerHTML = moleHtml(X, q);
        const H = $$(X, '.g4b-hole');
        const bar = () => {
          const b = $(X, '.g4b-tb');
          if (b) b.style.width = Math.max(0, left) * 10 + '%';
        };
        const end = g => {
          if (over) return;
          over = true;
          tm.forEach(clearInterval);
          if (g) ok++;
          X.hit(g, q.q);
          X.later(() => {
            i++;
            if (i < qs.length) show();
            else fin(ok / qs.length, qs.length);
          }, 600);
        };
        const whack = x => {
          if (over || !x.classList.contains('g4b-up') || x.dataset.done) return;
          x.dataset.done = '1';
          moleSwing(X, x);
          if (x.dataset.g === '1') {
            x.classList.add('g4b-ok');
            sparks(X, x);
            return end(true);
          }
          x.classList.add('g4b-bad');
          left -= 2;
          bar();
          X.mascot('hayrat', 'Bu emas — 2 soniya ketdi'); // xato urish javob hisoblanmaydi: faqat vaqt oladi
          if (left <= 0) end(false);
        };
        for (const x of H) x.onclick = () => whack(x);
        tm.push(
          X.tick(() => molePop(X, H, words, q.c), 600),
          X.tick(() => {
            left--;
            bar();
            if (left <= 0) end(false);
          }, 1000),
        );
      };
      show();
    }

    /* ---------- Samolyot: 3 yo'lakli osmon, qog'oz samolyotdagi Doysecha, o'ngdan suzib keladigan javob bulutlari ---------- */
    const PLANE = svg(
      'g4b-pp',
      '0 0 120 64',
      `<path d="M6 38L114 10 72 58 58 44z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` +
        `<path d="M58 44L114 10 72 58z" fill="#DCDAD7" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M30 35l44-13" stroke="#F5B400" stroke-width="6" stroke-linecap="round"/>`,
    );
    const planeHtml = (X, q, opts, tip) =>
      `<div class="o3q sm">${X.h(q.q)}</div><div class="g4b-sky"><i class="g4b-sun"></i><i class="g4b-hill g4b-far"></i><i class="g4b-hill"></i>` +
      [0, 1, 2]
        .map(l => `<button class="g4b-lane" data-ln="${l}" style="--l:${l}" aria-label="${l + 1}-yo‘lak"></button>`)
        .join('') +
      opts.map((j, l) => `<div class="g4b-cloud" data-o3o="${j}" style="--l:${l}">${X.h(q.o[j])}</div>`).join('') +
      `<div class="g4b-pilot">${X.per('golib', 56, 1)}${PLANE}</div>${tip ? '<div class="g4b-tip">To‘g‘ri bulut yo‘lagiga o‘ting</div>' : ''}</div>` +
      `<div class="g4b-ctl"><button class="g4b-btn" data-dy="-1">${arrow(0)}Yuqoriga</button><button class="g4b-btn" data-dy="1">${arrow(180)}Pastga</button></div>`;
    function plane(X, D, fin, n) {
      const qs = X.take(D, 'q', n);
      let i = 0,
        ok = 0,
        lane = 1;
      const go = l => {
        lane = Math.max(0, Math.min(2, l));
        $(X, '.g4b-pilot')?.style.setProperty('--l', lane);
      };
      const show = () => {
        const q = qs[i],
          opts = X.shuf([q.c].concat(X.shuf(q.o.map((_, k) => k).filter(k => k !== q.c)).slice(0, 2)));
        X.stg.innerHTML = planeHtml(X, q, opts, !i);
        X.setQ(q);
        go(lane);
        const C = $$(X, '.g4b-cloud'),
          pilot = $(X, '.g4b-pilot');
        for (const b of $$(X, '[data-dy]')) b.onclick = () => go(lane + +b.dataset.dy);
        for (const b of $$(X, '.g4b-lane')) b.onclick = () => go(+b.dataset.ln);
        X.key(e => {
          const d = { ArrowUp: -1, ArrowDown: 1 }[e.key];
          if (d) {
            e.preventDefault();
            go(lane + d);
          }
        });
        const judge = () => {
          const j = opts[lane],
            g = j === q.c;
          if (X.again(q, j)) return fly(); // 2-imkon: bulutlar qaytadan uchib keladi
          if (g) {
            ok++;
            sparks(X, pilot);
          }
          X.hit(g, q.q);
          C[lane]?.classList.add(g ? 'g4b-ok' : 'g4b-bad');
          C[opts.indexOf(q.c)]?.classList.add('g4b-ok');
          pilot?.classList.add(g ? 'g4b-win' : 'g4b-lose');
          X.later(
            () => {
              i++;
              if (i < qs.length) show();
              else fin(ok / qs.length, qs.length);
            },
            g ? 700 : 1200,
          );
        };
        const fly = () => {
          for (const c of C) replay(c, 'g4b-go');
          X.later(judge, 5000);
        };
        fly();
      };
      show();
    }

    /* ---------- Labirint: tungi bog', butalar — devor, burchaklarda 4 javob darvozasi, fonarli qorovul quvadi ---------- */
    const WL = [6, 8, 16, 18],
      CR = [0, 4, 20, 24],
      ABCD = 'ABCD';
    const GUARD = svg(
      'g4b-gd',
      '0 0 40 40',
      `<path d="M8 39v-8a12 11 0 0 1 24 0v8z" fill="#D9D4CB" stroke="${INK}" stroke-width="3"/><circle cx="20" cy="16" r="8" fill="#FFD9B0" stroke="${INK}" stroke-width="3"/>` +
        `<path d="M10 13a10 9 0 0 1 20 0z" fill="${INK}"/><path d="M9 13h25" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="8" r="2" fill="#F5B400"/>` +
        `<circle cx="17" cy="17" r="1.6" fill="${INK}"/><circle cx="23" cy="17" r="1.6" fill="${INK}"/><path d="M33 23v4" stroke="${INK}" stroke-width="2.5"/><rect x="29" y="27" width="8" height="10" rx="3" fill="#F5B400" stroke="${INK}" stroke-width="2.5"/>`,
    );
    const near = c =>
      [c - 5, c + 5, c % 5 ? c - 1 : -1, c % 5 < 4 ? c + 1 : -1].filter(t => t >= 0 && t < 25 && !WL.includes(t));
    const dist = (a, b) => Math.abs((a % 5) - (b % 5)) + Math.abs(Math.floor(a / 5) - Math.floor(b / 5));
    const spot = (el, c) => {
      if (!el) return;
      el.style.setProperty('--x', c % 5);
      el.style.setProperty('--y', Math.floor(c / 5));
    };
    const gateOf = (X, k) => $(X, `.g4b-gate[data-o3o="${k}"]`);
    const canStep = (X, me, d) => {
      // 50/50 yopgan darvoza (off) ham devor
      const t = me + d;
      if ((d === -1 && me % 5 === 0) || (d === 1 && me % 5 === 4) || t < 0 || t > 24 || WL.includes(t)) return false;
      return !(CR.includes(t) && gateOf(X, CR.indexOf(t))?.classList.contains('off'));
    };
    const mazeCell = (X, c) => {
      const k = CR.indexOf(c);
      if (k >= 0) return `<div class="g4b-cell g4b-gate" data-o3o="${k}" style="--c:${X.A.pal[k]}">${ABCD[k]}</div>`;
      return `<div class="g4b-cell${WL.includes(c) ? ' g4b-hedge' : ''}"></div>`;
    };
    const PAD = [
      [-5, 0, 'Yuqoriga'],
      [-1, 270, 'Chapga'],
      [5, 180, 'Pastga'],
      [1, 90, 'O‘ngga'],
    ];
    const mazeHtml = (X, q, hp) =>
      `<div class="o3q sm">${X.h(q.q)}</div><div class="g4b-leg">${q.o.map((o, j) => `<span class="g4b-lg"><b class="g4b-lt" style="--c:${X.A.pal[j]}">${ABCD[j]}</b>${X.h(o)}</span>`).join('')}</div>` +
      `<div class="g4b-mzrow"><div class="g4b-mzcol">${lives(hp)}<div class="g4b-maze">${Array.from({ length: 25 }, (_, c) => mazeCell(X, c)).join('')}<span class="g4b-spr g4b-en">${GUARD}</span><span class="g4b-spr g4b-me">${X.per('salom', 34)}</span></div></div>` +
      `<div class="g4b-pad">${PAD.map(([d, r, t]) => `<button class="g4b-btn" data-mv="${d}" aria-label="${t}">${arrow(r)}</button>`).join('')}</div></div>`;
    function maze(X, D, fin, n) {
      const qs = X.take(D, 'q', n).filter(q => q.o.length === 4);
      let i = 0,
        ok = 0,
        hp = 3,
        me = 12,
        en = 2,
        busy = false;
      if (!qs.length) return fin(0, 1);
      const done = () => {
        busy = true;
        fin(ok / qs.length, qs.length);
      };
      const place = () => {
        spot($(X, '.g4b-me'), me);
        spot($(X, '.g4b-en'), en);
      };
      const home = () => {
        me = 12;
        en = 2;
        place();
      };
      const caught = () => {
        // ushlanish — javob emas: hit chaqirilmaydi, faqat qalqon sinadi
        hp--;
        crack(X, hp);
        X.mascot('hayrat', 'Qorovul ushladi!');
        if (hp <= 0) done();
        else home();
      };
      const answer = k => {
        const q = qs[i],
          g = k === q.c;
        if (X.again(q, k)) return home();
        busy = true;
        if (g) {
          ok++;
          sparks(X, $(X, '.g4b-me'));
        }
        X.hit(g, q.q);
        gateOf(X, q.c)?.classList.add('g4b-ok');
        if (!g) gateOf(X, k)?.classList.add('g4b-bad');
        X.later(() => {
          i++;
          if (i < qs.length) show();
          else done();
        }, 900);
      };
      const move = d => {
        if (busy || !canStep(X, me, d)) return;
        me += d;
        place();
        if (CR.includes(me)) answer(CR.indexOf(me));
        else if (me === en) caught();
      };
      const chase = () => {
        if (busy || !$(X, '.g4b-maze')) return;
        const o = near(en)
          .filter(c => !CR.includes(c) || c === me)
          .sort((a, b) => dist(a, me) - dist(b, me));
        if (o.length && Math.random() < 0.8) en = o[0];
        if (en === me) caught();
        else place();
      };
      const show = () => {
        busy = false;
        me = 12;
        en = 2;
        X.stg.innerHTML = mazeHtml(X, qs[i], hp);
        X.setQ(qs[i]);
        place();
        for (const b of $$(X, '[data-mv]')) b.onclick = () => move(+b.dataset.mv);
      };
      X.key(e => {
        const m = { ArrowUp: -5, ArrowDown: 5, ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (m && $(X, '.g4b-maze')) {
          e.preventDefault();
          move(m);
        }
      });
      X.tick(chase, 950);
      show();
    }

    /* ---------- Omon qolish: kichik orolcha, 3 qalqon; xato javobda qalqon sinadi, suv ko'tariladi, orol kichrayadi ---------- */
    const survHtml = (X, q, hp) =>
      `<div class="g4b-isle" style="--hp:${hp}">${lives(hp)}<i class="g4b-sunset"></i><i class="g4b-fin"></i>` +
      `<div class="g4b-rock"><span class="g4b-hero">${X.per('oylayapti', 96, 1)}</span></div><i class="g4b-sea"></i></div><div class="o3q">${X.h(q.q)}</div>${X.optsHtml(q)}`;
    function surv(X, D, fin, n) {
      const qs = X.take(D, 'q', n);
      let i = 0,
        ok = 0,
        hp = 3;
      const lose = () => {
        hp--;
        crack(X, hp);
        const s = $(X, '.g4b-isle');
        if (!s) return;
        s.style.setProperty('--hp', hp);
        replay(s, 'g4b-hurt');
        if (hp <= 0) s.classList.add('g4b-sunk');
      };
      const pick = (q, j) => {
        const g = j === q.c,
          hero = $(X, '.g4b-hero');
        if (X.again(q, j)) return;
        X.mark(X.stg, q, j);
        if (hero) hero.innerHTML = X.per(g ? 'togri' : 'hechqisi', 96, 1);
        if (g) {
          ok++;
          sparks(X, hero);
        } else lose();
        X.hit(g, q.q);
        X.later(() => {
          i++;
          if (hp > 0 && i < qs.length) show();
          else fin(ok / qs.length, qs.length);
        }, 900);
      };
      const show = () => {
        const q = qs[i];
        X.stg.innerHTML = survHtml(X, q, hp);
        for (const b of $$(X, '[data-o3o]')) b.onclick = () => pick(q, +b.dataset.o3o);
      };
      show();
    }
    return { mole, plane, maze, surv };
  })(),
);
