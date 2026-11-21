/* ---------- O'yinlar v4 · «yurist stoli» to'plami (C): juft, xot, tas, ana ----------
   Har o'yin o'z sahnasini X.stg ichiga chizadi; hisob (X.hit), taymerlar (X.later) va yakun (fin) dvigatelda — oyin3core.js.
   Qoidalar va fin formulalari oyin3core.js dagi gJuft/gXot/gTas/gAna bilan bir xil. Uslublar: oyin4g_c.css (hamma klass g4c- bilan). */
{
  const ME = 72;
  const EASE = 'cubic-bezier(.34,1.56,.64,1)';
  const SHAKE = [0, -9, 9, -5, 0].map(x => ({ transform: `translateX(${x}px)` }));
  const BOUNCE = ['none', 'scale(1.08,.9)', 'translateY(-12px) scale(.96,1.06)', 'none'].map(transform => ({
    transform,
  }));
  const svg = (cls, vb, d) => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${d}</svg>`;
  const UNDO = svg('g4c-ui', '0 0 24 24', '<path d="M4 5v6h6M4.6 15a8 8 0 1 0 1.6-8.2L4 11"/>');
  const one = (X, s) => X.stg.querySelector(s);
  const all = (X, s) => [...X.stg.querySelectorAll(s)];
  const calm = X => X.lite || window.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
  // WAAPI: klass almashtirilsa kirish animatsiyasi qayta boshlanib ketadi
  const fx = (X, el, frames, ms, easing = EASE) => {
    if (!calm(X) && el?.animate) el.animate(frames, { duration: ms, easing });
  };
  const share = res => res.filter(Boolean).length / res.length;

  const head = (X, prop, title, extra = '') =>
    `<div class="g4c-hd"><span class="g4c-pr">${X.A.prop[prop]('g4c-pi')}</span>` +
    `<div class="g4c-tt"><b>${X.h(title)}</b>${extra}</div><span class="g4c-me" data-g4c-me>${X.per('oylayapti', ME)}</span></div>`;

  const react = (X, ok) => {
    const m = one(X, '[data-g4c-me]');
    if (!m) return;
    const k = String(Number(m.dataset.k || 0) + 1);
    m.dataset.k = k;
    m.innerHTML = X.per(ok ? 'togri' : 'hechqisi', ME);
    X.later(() => {
      if (m.dataset.k === k) m.innerHTML = X.per('oylayapti', ME);
    }, 1000);
  };

  const dots = (n, res) =>
    Array.from(
      { length: n },
      (_, j) =>
        `<i class="g4c-d${j < res.length ? (res[j] ? ' g4c-ok' : ' g4c-no') : j === res.length ? ' g4c-cur' : ''}"></i>`,
    ).join('');

  const tally = n =>
    Array.from({ length: Math.ceil(n / 5) }, (_, g) => {
      const k = Math.min(5, n - g * 5);
      return svg(
        'g4c-tm',
        '0 0 30 24',
        [4, 10, 16, 22]
          .slice(0, k)
          .map(x => `<path d="M${x} 3v18"/>`)
          .join('') + (k === 5 ? '<path d="M1 19L28 5"/>' : ''),
      );
    }).join('');

  /* ---------- Juftlash: kartalar ip bilan bog'lanadi, muhr bosiladi ---------- */
  const juftHtml = (X, ps, R) =>
    `<div class="g4c-sc">${head(X, 'stamp', 'Tushunchani ta’rifi bilan juftlang')}<div class="g4c-jf" data-g4c-jf>` +
    `<svg class="g4c-str" data-g4c-str aria-hidden="true"></svg>${ps
      .map(
        (p, i) =>
          `<button class="g4c-jc g4c-jl" style="--i:${i}" data-l="${i}">${X.h(p[0])}</button>` +
          `<button class="g4c-jc g4c-jr" style="--i:${i}" data-r="${R[i]}">${X.h(ps[R[i]][1])}</button>`,
      )
      .join('')}</div></div>`;

  const tie = (X, L, B, c) => {
    const o = one(X, '[data-g4c-jf]').getBoundingClientRect(),
      a = L.getBoundingClientRect(),
      b = B.getBoundingClientRect();
    const x1 = a.right - o.left,
      y1 = a.top + a.height / 2 - o.top,
      x2 = b.left - o.left,
      y2 = b.top + b.height / 2 - o.top,
      mx = (x1 + x2) / 2;
    one(X, '[data-g4c-str]').insertAdjacentHTML(
      'beforeend',
      `<path class="g4c-ln" pathLength="1" stroke="${c}" d="M${x1} ${y1}C${mx} ${y1 + 14} ${mx} ${y2 + 14} ${x2} ${y2}"/>` +
        `<circle class="g4c-pin" cx="${x1}" cy="${y1}" r="6" fill="${c}"/><circle class="g4c-pin" cx="${x2}" cy="${y2}" r="6" fill="${c}"/>`,
    );
  };

  const juft = (X, D, fin, n) => {
    const ps = X.take(D, 'p', Math.min(n, 6)),
      R = X.shuf(ps.map((_, i) => i)),
      cols = [...X.A.pal, '#12A27A'];
    let sel = null,
      got = 0,
      miss = 0;
    X.stg.innerHTML = juftHtml(X, ps, R);
    const pick = b => {
      for (const x of all(X, '[data-l]')) x.classList.remove('g4c-sel');
      sel = b ? Number(b.dataset.l) : null;
      b?.classList.add('g4c-sel');
    };
    const match = (L, b) => {
      const c = cols[got % cols.length];
      for (const x of [L, b]) {
        x.classList.add('g4c-done');
        x.style.setProperty('--c', c);
        x.disabled = true;
      }
      b.insertAdjacentHTML('beforeend', `<i class="g4c-stp">${X.A.prop.stamp('g4c-pi')}</i>`);
      tie(X, L, b, c);
      got++;
      X.hit(true);
      react(X, true);
      if (got === ps.length) X.later(() => fin(ps.length / (ps.length + miss), ps.length), 700);
    };
    const wrong = b => {
      miss++;
      X.hit(false);
      react(X, false);
      fx(X, b, SHAKE, 350, 'ease-out');
    };
    for (const b of all(X, '[data-l]')) b.onclick = () => pick(b);
    for (const b of all(X, '[data-r]'))
      b.onclick = () => {
        if (sel === null) return;
        if (Number(b.dataset.r) === sel) match(one(X, `[data-l="${sel}"]`), b);
        else wrong(b);
        pick(null);
      };
  };

  /* ---------- Xotira: ish papkalari 3D aylanadi, urinishlar tayoqcha bilan sanaladi ---------- */
  const xotHtml = (X, cards) =>
    `<div class="g4c-sc">${head(X, 'folder', 'Juftlarni toping', '<span class="g4c-tly">Urinishlar: <span class="g4c-tlm" data-g4c-tly></span></span>')}` +
    `<div class="g4c-xg">${cards
      .map(
        (_, j) =>
          `<button class="g4c-xc" style="--i:${j}" data-m="${j}" aria-label="Papka ${j + 1}"><span class="g4c-xi">` +
          `<span class="g4c-xb"><b class="g4c-xn">${j + 1}</b></span><span class="g4c-xf" data-f></span></span></button>`,
      )
      .join('')}</div></div>`;

  const xot = (X, D, fin, n) => {
    const ps = X.take(D, 'p', Math.min(n, 6)),
      cards = X.shuf(
        ps.flatMap((p, i) => [
          [p[0], i],
          [p[1], i],
        ]),
      );
    let open = [],
      got = 0,
      tries = 0,
      lock = false;
    X.stg.innerHTML = xotHtml(X, cards);
    const C = all(X, '[data-m]'),
      F = all(X, '[data-f]'),
      tly = one(X, '[data-g4c-tly]');
    const free = () => {
      open = [];
      lock = false;
    };
    const pair = (a, c) => {
      for (const j of [a, c]) C[j].classList.add('g4c-got');
      got++;
      X.hit(true);
      react(X, true);
      free();
      if (got === ps.length) X.later(() => fin(Math.min(1, (ps.length / tries) * 1.5), ps.length), 700);
    };
    const miss = (a, c) => {
      X.hit(false);
      react(X, false);
      X.later(() => {
        for (const j of [a, c]) C[j].classList.remove('g4c-open');
        free();
      }, 900);
    };
    for (const b of C)
      b.onclick = () => {
        const j = Number(b.dataset.m);
        if (lock || b.classList.contains('g4c-open')) return;
        b.classList.add('g4c-open');
        F[j].textContent = cards[j][0];
        open.push(j);
        if (open.length < 2) return;
        tries++;
        lock = true;
        tly.innerHTML = tally(tries);
        const [a, c] = open;
        if (cards[a][1] === cards[c][1]) pair(a, c);
        else miss(a, c);
      };
  };

  /* ---------- Tasnif: hujjat lentadan tushadi, arxiv qutisiga uchadi ---------- */
  const tasHtml = (X, set) =>
    `<div class="g4c-sc">${head(X, 'book', set.title || 'Tasnif', '<span class="g4c-dots" data-g4c-dots></span>')}` +
    `<div class="g4c-belt" data-g4c-belt></div><div class="g4c-bxs" style="--n:${Math.min(3, set.cats.length)}">${set.cats
      .map(
        (c, j) =>
          `<button class="g4c-bx" style="--c:${X.A.pal[j % X.A.pal.length]};--i:${j}" data-bin="${j}"><i class="g4c-slot"></i><span class="g4c-lbl">${X.h(c)}</span></button>`,
      )
      .join('')}</div></div>`;

  const flyTo = (card, box) => {
    const a = card.getBoundingClientRect(),
      t = box.getBoundingClientRect();
    card.style.animation = 'none';
    card.classList.add('g4c-fly');
    card.style.transform = `translate(${t.left + t.width / 2 - a.left - a.width / 2}px,${t.top + t.height * 0.3 - a.top - a.height / 2}px) scale(.25)`;
  };

  const tas = (X, D, fin, n) => {
    const set = D.t[0],
      cs = X.shuf(set.items).slice(0, n),
      res = [];
    let busy = false,
      card = null;
    X.stg.innerHTML = tasHtml(X, set);
    const belt = one(X, '[data-g4c-belt]'),
      bins = all(X, '[data-bin]'),
      dz = one(X, '[data-g4c-dots]');
    const show = () => {
      for (const b of bins) b.classList.remove('g4c-okk', 'g4c-bad', 'g4c-hint');
      dz.innerHTML = dots(cs.length, res);
      belt.innerHTML = `<div class="g4c-tc" data-g4c-tc draggable="true">${X.h(cs[res.length].t)}</div>`;
      card = belt.querySelector('[data-g4c-tc]');
      busy = false;
    };
    const land = (b, g, right) => {
      b.classList.add(g ? 'g4c-okk' : 'g4c-bad');
      fx(X, b, g ? BOUNCE : SHAKE, g ? 550 : 350);
      if (g) {
        card.classList.add('g4c-gone');
        return;
      }
      card.style.transform = '';
      card.classList.add('g4c-grey');
      right?.classList.add('g4c-hint');
    };
    const go = v => {
      if (busy) return; // uchish paytidagi ikkinchi bosish ikki marta hisoblanmasin
      busy = true;
      const c = cs[res.length],
        g = v === c.c;
      res.push(g);
      X.hit(g);
      react(X, g);
      if (!calm(X)) flyTo(card, bins[v]);
      X.later(() => land(bins[v], g, bins[c.c]), calm(X) ? 0 : 380);
      X.later(() => (res.length < cs.length ? show() : fin(share(res), cs.length)), calm(X) ? 700 : 1150);
    };
    for (const b of bins) {
      b.onclick = () => go(Number(b.dataset.bin));
      b.ondragover = e => e.preventDefault();
      b.ondrop = e => {
        e.preventDefault();
        go(Number(b.dataset.bin));
      };
    }
    show();
  };

  /* ---------- Anagramma: yog'och harf toshlari tokchadan javob kataklariga sakraydi ---------- */
  const anaHtml = (X, hint, w, ls, pick, st) =>
    `<div class="g4c-note"><i class="g4c-tape"></i>${X.h(hint)}</div>` +
    `<div class="g4c-slots${st ? ` g4c-${st}` : ''}">${w.map((_, j) => `<span class="g4c-sl">${pick[j] === undefined ? '' : `<b class="g4c-tl" style="--i:${j}" data-s="${j}">${ls[pick[j]]}</b>`}</span>`).join('')}</div>` +
    `<p class="g4c-fix">${st === 'bad' ? `To‘g‘ri javob: <b>${w.join('')}</b>` : ''}</p>` +
    `<div class="g4c-rack">${ls.map((l, j) => `<button class="g4c-tl" data-lt="${j}"${st || pick.includes(j) ? ' disabled' : ''}>${l}</button>`).join('')}</div>` +
    `<button class="g4c-clr" data-g4c-clr${st ? ' disabled' : ''}>${UNDO}Tozalash</button>`;

  const hop = (X, el, from) => {
    if (!el || !from) return;
    const to = el.getBoundingClientRect(),
      dx = from.left - to.left,
      dy = from.top - to.top;
    fx(
      X,
      el,
      [
        { transform: `translate(${dx}px,${dy}px)` },
        { transform: `translate(${dx / 2}px,${dy / 2 - 28}px) scale(1.15)` },
        { transform: 'none' },
      ],
      300,
      'ease-out',
    );
  };

  const ana = (X, D, fin, n) => {
    const ws = X.take(D, 'w', n),
      res = [];
    X.stg.innerHTML = `<div class="g4c-sc">${head(X, 'scales', 'Harflardan atamani tuzing', '<span class="g4c-dots" data-g4c-dots></span>')}<div class="g4c-ab" data-g4c-ab></div></div>`;
    const box = one(X, '[data-g4c-ab]'),
      dz = one(X, '[data-g4c-dots]');
    const round = () => {
      const item = ws[res.length],
        w = X.graph(item.w),
        ls = X.shuf(w),
        pick = [];
      const draw = (st, from) => {
        box.innerHTML = anaHtml(X, item.h, w, ls, pick, st);
        hop(X, box.querySelector(`[data-s="${pick.length - 1}"]`), from);
        for (const b of box.querySelectorAll('[data-lt]')) b.onclick = () => tap(b);
        box.querySelector('[data-g4c-clr]').onclick = () => {
          pick.length = 0;
          draw();
        };
      };
      const check = from => {
        const g = pick.map(j => ls[j]).join('') === w.join('');
        res.push(g);
        X.hit(g);
        react(X, g);
        draw(g ? 'okk' : 'bad', from);
        dz.innerHTML = dots(ws.length, res);
        X.later(() => (res.length < ws.length ? round() : fin(share(res), ws.length)), g ? 1100 : 1700);
      };
      const tap = b => {
        const from = b.getBoundingClientRect();
        pick.push(Number(b.dataset.lt));
        if (pick.length < w.length) draw('', from);
        else check(from);
      };
      dz.innerHTML = dots(ws.length, res);
      draw();
    };
    round();
  };

  window.O3Games = Object.assign(window.O3Games || {}, { juft, xot, tas, ana });
}
