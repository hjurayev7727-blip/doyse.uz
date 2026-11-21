/* O'yinlar v4 — D to'plami (sud zali / yuridik idora sahnalari): hang — So‘z top, ord — Tartibla, norma — Normani to‘ldir,
   byuro — Yuridik byuro, mill — Millioner. Qoidalar va ball formulalari oyin3core.js dagi gHang/gOrd/gNorma/gByuro/gMill bilan bir xil;
   faqat sahna qayta chizilgan. Uslublar: oyin4g_d.css (hamma sinf g4d- bilan boshlanadi). */
window.O3Games = Object.assign(
  window.O3Games || {},
  (() => {
    const all = (X, s) => [...X.stg.querySelectorAll(s)];
    const one = (X, s) => X.stg.querySelector(s);
    const click = (X, s, fn) => {
      for (const b of all(X, s)) b.onclick = () => fn(b);
    };
    const me = (X, mood) => `<span class="g4d-me">${X.per(mood, 96, 1)}</span>`;
    const setMe = (X, mood) => {
      const m = one(X, '.g4d-me');
      if (m) m.innerHTML = X.per(mood, 96, 1);
    };
    const svg = (cls, vb, inner) => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
    const INK = 'stroke="#1D1C19" stroke-linecap="round" stroke-linejoin="round"';

    /* ---------- hang: So‘z top — tarozi har xatoda og'adi, 6 qalqon ---------- */
    const AB = 'A B D E F G H I J K L M N O P Q R S T U V X Y Z O‘ G‘'.split(' ');
    const SHIELD = svg('g4d-shd', '0 0 24 28', '<path d="M12 2l10 4v8c0 6-4 10-10 12C6 24 2 20 2 14V6z"/>');
    const pan = (x, fill) =>
      `<g class="g4d-pan" style="transform-origin:${x}px 30px"><path d="M${x} 30l-22 50h44z" fill="none" ${INK} stroke-width="4"/><path d="M${x - 26} 80h52a26 20 0 0 1-52 0z" fill="${fill}" ${INK} stroke-width="6"/></g>`;
    const SCALE = svg(
      'g4d-scale',
      '0 0 200 150',
      `<path d="M100 30v104M64 138h72" ${INK} stroke-width="10"/><g class="g4d-beam"><path d="M30 30h140" ${INK} stroke-width="10"/>${pan(30, '#E5484D')}${pan(170, '#1E9E57')}</g><circle cx="100" cy="30" r="11" fill="#F5B400" ${INK} stroke-width="6"/>`,
    );
    const hangHtml = (X, w, hint) =>
      `<div class="o3q sm">${X.h(hint)}</div>` +
      `<div class="g4d-scene g4d-hsc" style="--t:0">${SCALE}<div class="g4d-shds">${SHIELD.repeat(6)}</div>${me(X, 'oylayapti')}</div>` +
      `<div class="g4d-word">${w.map((_, k) => `<span class="g4d-tile" style="--i:${k}"></span>`).join('')}</div>` +
      `<div class="g4d-kb">${AB.map(c => `<button class="g4d-key" data-k="${c}">${c}</button>`).join('')}</div>`;
    function hangPaint(X, w, got, miss, lost) {
      all(X, '.g4d-tile').forEach((t, k) => {
        const open = got.has(w[k]);
        t.textContent = open || lost ? w[k] : '';
        t.classList.toggle('on', open);
        t.classList.toggle('miss', lost && !open);
      });
      all(X, '.g4d-shd').forEach((s, k) => {
        s.classList.toggle('lost', k >= 6 - miss);
      });
      one(X, '.g4d-hsc')?.style.setProperty('--t', miss);
    }
    const hangMood = (won, lost, g) => {
      if (won) return 'golib';
      if (lost) return 'hayrat';
      return g ? 'togri' : 'hechqisi';
    };
    function hangPress(X, R, b) {
      // bitta harf: true — so'z topildi, false — imkon tugadi, null — davom
      const c = b.dataset.k,
        g = R.w.includes(c);
      b.disabled = true;
      b.classList.add(g ? 'ok' : 'no');
      (g ? R.got : R.miss).add(c);
      if (!g) X.hit(false);
      const won = R.w.every(x => R.got.has(x)),
        lost = R.miss.size >= 6;
      hangPaint(X, R.w, R.got, R.miss.size, lost);
      setMe(X, hangMood(won, lost, g));
      if (!won && !lost) return null;
      for (const k of all(X, '[data-k]')) k.disabled = true;
      return won;
    }
    function hang(X, D, fin, n) {
      const ws = X.take(D, 'w', n);
      let i = 0,
        ok = 0;
      const next = () => {
        i++;
        if (i < ws.length) round();
        else fin(ok / ws.length, ws.length);
      };
      const round = () => {
        const R = { w: X.graph(ws[i].w), got: new Set(), miss: new Set() };
        X.stg.innerHTML = hangHtml(X, R.w, ws[i].h);
        click(X, '[data-k]', b => {
          const end = hangPress(X, R, b);
          if (end === null) return;
          if (end) ok++;
          X.later(next, 1200);
        });
      };
      round();
    }

    /* ---------- ord: Tartibla — vaqt chizig'i, kartalar chiziqqa joylashadi ---------- */
    const chev = up => svg('g4d-chev', '0 0 24 24', `<path d="${up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}"/>`);
    const ordMoves = (k, len) =>
      `<button class="g4d-mv" data-u="${k}"${k ? '' : ' disabled'} aria-label="Yuqoriga">${chev(true)}</button>` +
      `<button class="g4d-mv" data-d="${k}"${k < len - 1 ? '' : ' disabled'} aria-label="Pastga">${chev(false)}</button>`;
    const ordRow = (X, s, x, k, len, chk) =>
      `<li class="g4d-ev${chk ? (x === s.items[k] ? ' ok' : ' no') : ''}" draggable="${chk ? 'false' : 'true'}" data-k="${k}" style="--i:${k}">` +
      `<i class="g4d-dot">${k + 1}</i><div class="g4d-card"><span class="g4d-ctx">${X.h(x)}</span>${chk ? `<b class="g4d-yr">${s.years[s.items.indexOf(x)]}</b>` : ordMoves(k, len)}</div></li>`;
    const ordHtml = (X, s, cur, chk, first) =>
      `<div class="o3q sm">${X.h(s.title)}</div>` +
      `<ol class="g4d-tl${first ? ' g4d-in' : ''}">${cur.map((x, k) => ordRow(X, s, x, k, cur.length, chk)).join('')}</ol>` +
      `<div class="g4d-foot">${me(X, chk ? 'hayrat' : 'oylayapti')}<button class="o3b o3lg" data-g4d-chk${chk ? ' disabled' : ''}>Tekshirish</button>${X.A.prop.gavel('g4d-deco')}</div>`;
    function ordDrag(X, sw) {
      let from = null;
      for (const li of all(X, '.g4d-ev')) {
        li.ondragstart = () => {
          from = +li.dataset.k;
        };
        li.ondragover = e => e.preventDefault();
        li.ondrop = e => {
          e.preventDefault();
          if (from !== null) sw(from, +li.dataset.k);
        };
      }
    }
    function ord(X, D, fin) {
      // bitta ketma-ketlik (savol soni qo'llanmaydi)
      const s = D.o[0],
        cur = X.shuf(s.items);
      const sw = (a, b) => {
        [cur[a], cur[b]] = [cur[b], cur[a]];
        draw(false, false);
      };
      const check = () => {
        const r = cur.filter((x, k) => x === s.items[k]).length / cur.length;
        X.hit(r === 1);
        draw(true, false);
        setMe(X, r === 1 ? 'golib' : 'hechqisi');
        X.later(() => fin(r, cur.length), 1800);
      };
      const draw = (chk, first) => {
        X.stg.innerHTML = ordHtml(X, s, cur, chk, first);
        if (chk) return;
        click(X, '[data-u]', b => sw(+b.dataset.u, +b.dataset.u - 1));
        click(X, '[data-d]', b => sw(+b.dataset.d, +b.dataset.d + 1));
        click(X, '[data-g4d-chk]', check);
        ordDrag(X, sw);
      };
      draw(false, true);
    }

    /* ---------- norma: Normani to‘ldir — hujjat varag'i, yopishqoq yorliqlar, muhr ---------- */
    function normaCut(X, D, txt) {
      // matndan 3 ta kalit so'z bo'sh joyga, 2 ta chalg'ituvchi so'z
      const words = [...new Set(txt.match(/[A-Za-zʻ‘’'О-я]{6,}/g) || [])],
        ans = X.shuf(words).slice(0, 3);
      if (ans.length < 2) return null;
      const other = X.shuf(
        D.q.flatMap(x => String(x.e || '').match(/[A-Za-zʻ‘’']{6,}/g) || []).filter(w => !ans.includes(w)),
      ).slice(0, 2);
      const parts = [];
      let rest = txt;
      for (const a of ans) {
        const k = rest.indexOf(a);
        if (k < 0) continue;
        parts.push(rest.slice(0, k), a);
        rest = rest.slice(k + a.length);
      }
      parts.push(rest);
      const gaps = parts.filter((_, k) => k % 2 === 1);
      return { parts, gaps, bank: X.shuf(gaps.concat(other)), fill: gaps.map(() => null), sel: null };
    }
    const normaGap = (X, S, k, chk) =>
      `<button class="g4d-gap${S.fill[k] ? ' full' : ''}${chk ? (S.fill[k] === S.gaps[k] ? ' ok' : ' no') : ''}" data-gp="${k}" aria-label="Bo‘sh joy ${k + 1}">${X.h(S.fill[k] || '')}</button>`;
    const normaSeal = (X, good) =>
      `<div class="g4d-seal ${good ? 'ok' : 'no'}">${X.A.prop.stamp('g4d-tool')}<b class="g4d-ink">${good ? 'To‘g‘ri' : 'Xato'}</b></div>`;
    const normaChip = (X, S, w, k, chk) =>
      `<button class="g4d-chip${S.sel === w ? ' sel' : ''}" data-wd="${k}" style="--i:${k};--c:${X.A.pal[k % 5]}"${S.fill.includes(w) || chk ? ' disabled' : ''}>${X.h(w)}</button>`;
    function normaHtml(X, q, S, chk) {
      const good = S.fill.every((w, k) => w === S.gaps[k]);
      return (
        `<div class="o3q sm">${X.h(q.q)}</div>` +
        `<div class="g4d-paper"><div class="g4d-phead"><b class="g4d-ptitle">Norma</b>${X.A.prop.scales('g4d-deco')}</div>` +
        `<p class="g4d-ptext">${S.parts.map((p, k) => (k % 2 ? normaGap(X, S, (k - 1) / 2, chk) : X.h(p))).join('')}</p>${chk ? normaSeal(X, good) : ''}</div>` +
        `<div class="g4d-tabs">${S.bank.map((w, k) => normaChip(X, S, w, k, chk)).join('')}</div>` +
        `<div class="g4d-foot">${me(X, chk ? (good ? 'golib' : 'hechqisi') : 'oylayapti')}<button class="o3b o3lg" data-g4d-chk${S.fill.includes(null) || chk ? ' disabled' : ''}>Tekshirish</button></div>`
      );
    }
    function norma1(X, D, q, fin) {
      const S = normaCut(X, D, String(q.e || q.q));
      if (!S) {
        fin(0, 1);
        return;
      }
      const check = () => {
        const r = S.fill.filter((w, k) => w === S.gaps[k]).length / S.gaps.length;
        X.hit(r === 1);
        draw(true);
        X.later(() => fin(r, S.gaps.length), 1500);
      };
      const draw = chk => {
        X.stg.innerHTML = normaHtml(X, q, S, chk);
        if (chk) return;
        click(X, '[data-wd]', b => {
          S.sel = S.bank[+b.dataset.wd];
          draw(false);
        });
        click(X, '[data-gp]', b => {
          S.fill[+b.dataset.gp] = S.sel || null;
          S.sel = null;
          draw(false);
        });
        click(X, '[data-g4d-chk]', check);
      };
      draw(false);
    }
    function norma(X, D, fin, n) {
      // n ta matn ketma-ket
      const long = D.q.filter(x => (x.e || '').length > 70),
        qs = (long.length ? long : D.q).slice(0, n);
      let i = 0,
        sum = 0,
        cnt = 0;
      const go = () =>
        norma1(X, D, qs[i], (r, g) => {
          sum += r * g;
          cnt += g;
          i++;
          if (i < qs.length) go();
          else fin(sum / Math.max(1, cnt), cnt);
        });
      go();
    }

    /* ---------- byuro: Yuridik byuro — peshtaxta, mijoz, qum soat, javonda papkalar ---------- */
    const CLIENTS = ['Anvar aka', 'Dilnoza', 'Rustam', 'Malika opa', 'Sardor', 'Nigora', 'Bobur', 'Zarina'];
    const GLASS = svg(
      'g4d-hg',
      '0 0 40 60',
      `<path d="M9 5c0 14 8 17 11 25-3 8-11 11-11 25h22c0-14-8-17-11-25 3-8 11-11 11-25z" fill="#fff" ${INK} stroke-width="4"/><path class="g4d-sa" d="M13 9h14c-1 8-4 12-7 19-3-7-6-11-7-19z"/><path class="g4d-sb" d="M13 52c1-7 4-10 7-16 3 6 6 9 7 16z"/><path d="M6 5h28M6 55h28" ${INK} stroke-width="5"/>`,
    );
    const byuroDots = (res, len) =>
      Array.from(
        { length: len },
        (_, k) => `<i class="g4d-st${res[k] === true ? ' ok' : res[k] === false ? ' no' : ''}"></i>`,
      ).join('');
    const byuroFold = (X, o, j) =>
      `<button class="g4d-fold" data-o3o="${j}" style="--i:${j};--c:${X.A.pal[(j + 1) % 5]}"><i class="g4d-ftab"></i><span class="g4d-flbl">${X.h(o)}</span></button>`;
    const byuroHtml = (X, q, i, len, served, res) =>
      `<div class="g4d-top"><b class="g4d-cnt">Mijoz ${i + 1} / ${len} · xizmat: ${served}</b><span class="g4d-sts">${byuroDots(res, len)}</span></div>` +
      `<div class="g4d-scene g4d-desk"><div class="g4d-cl">${X.A.per(CLIENTS[i % CLIENTS.length], 'oylayapti', 96, 1)}<b class="g4d-cn">${CLIENTS[i % CLIENTS.length]}</b></div>` +
      `<div class="g4d-say">«${X.h(q.q)}»</div><div class="g4d-staff">${GLASS}${me(X, 'salom')}</div></div>` +
      `<div class="g4d-shelf">${q.o.map((o, j) => byuroFold(X, o, j)).join('')}</div>`;
    function byuro(X, D, fin, n) {
      const qs = X.take(D, 'q', n),
        res = [];
      let i = 0,
        served = 0,
        pat = 14,
        lock = false;
      const nextC = () => {
        i++;
        if (i < qs.length) show();
        else fin(served / qs.length, qs.length);
      };
      const pick = (b, q) => {
        const j = +b.dataset.o3o;
        if (lock || X.again(q, j)) return;
        const g = j === q.c;
        X.hit(g);
        setMe(X, g ? 'togri' : 'hechqisi');
        if (!g) {
          b.classList.add('no');
          b.disabled = true;
          pat -= 4;
          return;
        }
        lock = true;
        served++;
        res[i] = true;
        b.classList.add('ok');
        one(X, '.g4d-cl')?.classList.add('glad');
        X.later(nextC, 700);
      };
      const leave = () => {
        lock = true;
        res[i] = false;
        X.hit(false);
        X.mascot('hechqisi', 'Mijoz ketib qoldi!');
        one(X, '.g4d-cl')?.classList.add('gone');
        X.later(nextC, 700);
      };
      const show = () => {
        const q = qs[i];
        pat = 14;
        lock = false;
        X.stg.innerHTML = byuroHtml(X, q, i, qs.length, served, res);
        X.setQ(q);
        click(X, '[data-o3o]', b => pick(b, q));
      };
      X.tick(() => {
        const hg = one(X, '.g4d-hg');
        if (lock || !hg) return;
        pat -= 0.5;
        hg.style.setProperty('--p', Math.max(0, pat / 14));
        hg.classList.toggle('low', pat < 5);
        if (pat <= 0) leave();
      }, 500);
      show();
    }

    /* ---------- mill: Millioner — yon tomonda zina, tanga ustunlari, 50/50 ---------- */
    const LAD = [100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000];
    const money = v => String(v).replace(/\B(?=(\d{3})+$)/g, ' ');
    const coins = k => `<i class="g4d-coins">${'<i class="g4d-coin"></i>'.repeat(k)}</i>`;
    const millStep = (L, j, i) =>
      `<li class="g4d-step${j === i ? ' cur' : j < i ? ' done' : ''}${j === 2 ? ' safe' : ''}"><span class="g4d-sn">${j + 1}</span>${coins(1 + Math.floor((j * 3) / L.length))}<b class="g4d-sm">${L[j]}</b>${j === 2 ? SHIELD : ''}</li>`;
    const millHtml = (X, q, L, i, used) =>
      `<div class="g4d-mill"><ol class="g4d-lad">${L.map((_, j) => millStep(L, j, i)).join('')}</ol><div class="g4d-mmain">` +
      `<div class="g4d-prize">${me(X, 'oylayapti')}<div class="g4d-bank">${coins(2 + Math.floor((i * 4) / L.length))}<b class="g4d-sum">${L[i]}</b><small class="g4d-qn">Savol ${i + 1} / ${L.length}</small></div>` +
      `<button class="g4d-ff" data-g4d-ff${used ? ' disabled' : ''} aria-label="50 / 50 — ikkita xato javobni olib tashlash">50<i class="g4d-ffl"></i>50</button></div>` +
      `<div class="o3q">${X.h(q.q)}</div>${X.optsHtml(q)}</div></div>`;
    function mill(X, D, fin, n) {
      const qs = X.take(D, 'q', n),
        L = qs.map((_, j) => money(LAD[Math.max(0, Math.round(((j + 1) * 15) / qs.length) - 1)]));
      let i = 0,
        used = false;
      const fifty = (b, q) => {
        used = true;
        b.disabled = true;
        for (const k of X.shuf(q.o.map((_, j) => j).filter(j => j !== q.c)).slice(0, 2)) {
          const o = all(X, '.o3op')[k];
          o.disabled = true;
          o.classList.add('fade');
        }
      };
      const pick = (b, q) => {
        const j = +b.dataset.o3o,
          g = j === q.c;
        if (X.again(q, j)) return;
        X.mark(X.stg, q, j);
        X.hit(g, q.q);
        setMe(X, !g ? 'hechqisi' : i === qs.length - 1 ? 'golib' : 'togri');
        X.later(() => {
          if (g && i < qs.length - 1) {
            i++;
            show();
          } else fin(g ? 1 : i >= 2 ? 0.5 : i / qs.length, qs.length);
        }, 1000);
      };
      const show = () => {
        const q = qs[i];
        X.stg.innerHTML = millHtml(X, q, L, i, used);
        one(X, '.g4d-step.cur')?.scrollIntoView?.({ block: 'nearest', inline: 'center' }); // 30 pog'onada ham joriy qadam ko'rinib tursin
        click(X, '[data-g4d-ff]', b => fifty(b, q));
        click(X, '[data-o3o]', b => pick(b, q));
      };
      show();
    }

    return { hang, ord, norma, byuro, mill };
  })(),
);
