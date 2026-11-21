/* ---------- O'yinlar v4 — E to'plam (15.11, 12-poll 2–4): yol — Ish yoʻli, dalil — Yashirin dalil, kodeks — Kodekslar minorasi ----------
   Imzo boshqa modullar bilan bir xil: window.O3Games[kalit](X, D, fin, n). Savol paneli — X.mini (ball va seriya X.hit orqali),
   taymerlar — faqat X.later / X.tick. Grafika — inline SVG + oyin4g_e.css (hamma klass g4e-). */
window.O3Games = Object.assign(
  window.O3Games || {},
  (() => {
    const INK = '#1D1C19';
    const svg = (vb, inner, c = '') => `<svg class="${c}" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
    const ol = w => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
    // sahna tepada, savol pastda (A to'plam qolipi bilan bir xil)
    const mount = (X, k, scene) => {
      X.stg.innerHTML = `<div class="g4e-sc g4e-${k}">${scene}<div class="g4e-say" hidden></div></div><div class="g4e-qa"></div>`;
      const $ = s => X.stg.querySelector(s),
        sayEl = $('.g4e-say');
      return {
        $,
        all: s => [...X.stg.querySelectorAll(s)],
        sc: $('.g4e-sc'),
        qa: $('.g4e-qa'),
        say: t => {
          sayEl.hidden = !t;
          sayEl.innerHTML = t || '';
        },
      };
    };

    /* ---------- Ish yoʻli: har to'g'ri javob — yo'l bo'lagi; bo'lakni burib ulaysiz; oxirida Doysecha ish papkasi bilan yuradi ---------- */
    const DIR = [
      [-1, 0],
      [0, 1],
      [1, 0],
      [0, -1],
    ]; // N E S W: [qator, ustun]
    const STN = ['Ariza', 'Tergov', 'Prokuratura', 'Sud', 'Hukm'];
    // ilon yo'l: n katak, qatorda W tagacha; har katakka kirish (inn) va chiqish (out) tomoni
    function snake(n, W) {
      const P = Array.from({ length: n }, (_, i) => {
        const r = Math.floor(i / W);
        return [r, r % 2 ? W - 1 - (i % W) : i % W];
      });
      const side = (a, b) => DIR.findIndex(([dr, dc]) => a[0] + dr === b[0] && a[1] + dc === b[1]);
      return P.map((p, i) => ({
        r: p[0],
        c: p[1],
        inn: i ? side(p, P[i - 1]) : 3,
        out: i < n - 1 ? side(p, P[i + 1]) : p[0] % 2 ? 3 : 1,
      }));
    }
    // bo'lak: I — 0 burilishda W–E ni ulaydi, L — E–S ni; burilish r — soat yo'nalishida 90°·r
    const ends = (shape, r) =>
      (shape === 'I' ? [1 + r, 3 + r] : [1 + r, 2 + r])
        .map(x => x % 4)
        .sort()
        .join();
    const ROAD = d =>
      `<path d="${d}" fill="none" stroke="${INK}" stroke-width="46"/><path d="${d}" fill="none" stroke="#E9D3A6" stroke-width="36"/><path d="${d}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="10 9"/>`;
    const PIECE = {
      I: svg('0 0 100 100', ROAD('M0 50H100'), 'g4e-pc'),
      L: svg('0 0 100 100', ROAD('M100 50A50 50 0 0 0 50 100'), 'g4e-pc'),
    };
    const BADGE = ['#E5484D', '#F97316', '#F28B9C', '#D9D4CB', '#1E9E57'];
    function yol(X, D, fin, n) {
      n = Math.max(3, n);
      const W = n <= 8 ? 4 : n <= 15 ? 5 : 6,
        R = Math.ceil(n / W),
        C = snake(n, W);
      const stn = new Map(
        STN.slice(0, Math.min(5, n)).map((s, k, a) => [Math.round((k * (n - 1)) / Math.max(1, a.length - 1)), k]),
      );
      for (const c of C) {
        c.shape = (c.inn + 2) % 4 === c.out ? 'I' : 'L';
        c.need = [c.inn, c.out].sort().join();
        c.st = '';
        c.rot = 0;
      }
      const cell = (c, i) =>
        `<button type="button" class="g4e-cell" data-i="${i}" style="grid-row:${c.r + 1};grid-column:${c.c + 1}" aria-label="${i + 1}-katak">` +
        `${stn.has(i) ? `<b class="g4e-stn" style="--b:${BADGE[stn.get(i)]}">${STN[stn.get(i)]}</b>` : ''}<span class="g4e-slot"></span></button>`;
      const S = mount(
        X,
        'yol',
        `<div class="g4e-grid" style="--W:${W};--R:${R}">${C.map(cell).join('')}<span class="g4e-walk" hidden>${X.per('salom', 46)}${window.O3Art.prop.folder('g4e-fold')}</span></div>`,
      );
      const btn = S.all('.g4e-cell');
      let cur = 0,
        ok = 0,
        cnt = 0,
        over = false;
      const paint = i => {
        const c = C[i],
          b = btn[i];
        b.className = `g4e-cell${c.st ? ` g4e-${c.st}` : ''}${i === cur && !c.st ? ' g4e-next' : ''}`;
        b.querySelector('.g4e-slot').innerHTML =
          c.st === 'gap' || !c.st
            ? ''
            : PIECE[c.shape].replace('class="g4e-pc"', `class="g4e-pc" style="rotate:${c.rot * 90}deg"`);
      };
      const paintAll = () =>
        C.forEach((_, i) => {
          paint(i);
        });
      function walk() {
        over = true;
        S.qa.innerHTML = '';
        let k = 0;
        while (k < n && C[k].st === 'ok') k++;
        const wk = S.$('.g4e-walk'),
          at = i => {
            wk.style.left = `${((C[i].c + 0.5) / W) * 100}%`;
            wk.style.top = `${((C[i].r + 0.5) / R) * 100}%`;
          };
        const st = [...stn.entries()].filter(([i]) => i < k).map(([, s]) => STN[s]),
          end = k >= n;
        if (!k) {
          S.say('Yoʻl qurilmadi — ish arizada qoldi');
          return X.later(() => fin(ok / Math.max(1, cnt), Math.max(1, cnt)), 1600);
        }
        wk.hidden = false;
        at(0);
        const step = i => {
          if (i >= k) {
            S.say(
              end
                ? 'Hukm chiqarildi! Ish yoʻli toʻliq'
                : `${st[st.length - 1] || 'Ariza'} bekatida toʻxtadi — yoʻlda boʻlak yetishmadi`,
            );
            S.sc.classList.toggle('g4e-won', end);
            return X.later(() => fin(ok / Math.max(1, cnt), Math.max(1, cnt)), 1700);
          }
          at(i);
          btn[i].classList.add('g4e-pass');
          X.later(() => step(i + 1), X.lite ? 120 : 330);
        };
        X.later(() => step(1), 300);
      }
      const ask = () => {
        if (over) return;
        if (cur >= n) return walk();
        paintAll();
        cnt++;
        X.mini(S.qa, D, g => {
          const c = C[cur];
          if (!g) {
            c.st = 'gap';
            cur++;
            paint(cur - 1);
            S.say('Boʻlak yoʻq — yoʻlda uzilish');
            X.later(() => {
              S.say('');
              ask();
            }, 900);
            return;
          }
          ok++;
          c.st = 'loose';
          do {
            c.rot = X.rnd(0, 3);
          } while (ends(c.shape, c.rot) === c.need);
          paint(cur);
          S.qa.innerHTML = '<div class="o3q sm g4e-tip">Boʻlakni bosib buring — yoʻlga ulansin</div>';
        });
      };
      for (const b of btn)
        b.onclick = () => {
          const i = +b.dataset.i,
            c = C[i];
          if (over || c.st !== 'loose') return;
          c.rot = (c.rot + 1) % 4;
          if (ends(c.shape, c.rot) === c.need) {
            c.st = 'ok';
            cur++;
            paint(i);
            b.classList.add('g4e-snap');
            X.later(ask, 450);
          } else paint(i);
        };
      ask();
    }

    /* ---------- Yashirin dalil: to'g'ri javob plitka ochadi; istalgan payt «Taxmin» — erta topsangiz qo'shimcha ball ---------- */
    const CRIMES = [
      'Oʻgʻrilik',
      'Firibgarlik',
      'Pora olish',
      'Qasddan badanga shikast yetkazish',
      'Bezorilik',
      'Tovlamachilik',
      'Soxta hujjat tayyorlash',
    ];
    const BOARD = `<rect width="300" height="200" fill="#C99A62"/><g fill="#B5874F">${Array.from({ length: 24 }, (_, i) => `<circle cx="${(i * 53) % 300}" cy="${(i * 37) % 200}" r="2.4"/>`).join('')}</g>`;
    const PIN = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="#E5484D" ${ol(3)}/>`;
    const CASES = [
      {
        a: 'Oʻgʻrilik',
        art:
          `${BOARD}<rect x="70" y="40" width="120" height="130" rx="10" fill="#A8A49B" ${ol(5)}/><rect x="84" y="54" width="92" height="102" rx="6" fill="#35332E" ${ol(4)}/>` +
          `<path d="M190 52l60 -14v140l-60 -8z" fill="#D1CECA" ${ol(5)}/><circle cx="232" cy="108" r="13" fill="#F5B400" ${ol(4)}/><path d="M226 102l12 12M238 102l-12 12" ${ol(3)}/>` +
          `<path d="M40 150l40 -18 10 22-40 18z" fill="#57C26A" ${ol(4)}/><path d="M48 160l34-15" ${ol(2)}/><path d="M28 182l38-12 6 16-38 12z" fill="#57C26A" ${ol(4)}/>${PIN(130, 26)}`,
      },
      {
        a: 'Firibgarlik',
        art:
          `${BOARD}<path d="M60 20h150l20 20v150H60z" fill="#FFF6DE" ${ol(5)}/><path d="M80 52h110M80 72h120M80 92h100M80 112h115" stroke="#A8A49B" stroke-width="6" stroke-linecap="round"/>` +
          `<path d="M88 150q12-22 22 0t22 0 22-6" fill="none" stroke="#D9D4CB" stroke-width="5" stroke-linecap="round"/><circle cx="200" cy="150" r="34" fill="rgba(255,255,255,.35)" ${ol(6)}/><path d="M224 174l40 26" ${ol(10)}/>` +
          `<path d="M192 140q8-10 16 0M196 160h8" stroke="#E5484D" stroke-width="5" stroke-linecap="round"/>${PIN(135, 20)}`,
      },
      {
        a: 'Pora olish',
        art:
          `${BOARD}<path d="M50 70h200v110H50z" fill="#F3E2BD" ${ol(5)}/><path d="M50 70l100 62 100-62" fill="none" ${ol(5)}/>` +
          `<rect x="90" y="30" width="120" height="58" rx="6" fill="#57C26A" ${ol(4)}/><circle cx="150" cy="59" r="15" fill="#3FAE57" ${ol(3)}/><rect x="104" y="20" width="120" height="58" rx="6" fill="#6FD27A" ${ol(4)} transform="rotate(8 164 49)"/>` +
          `<circle cx="214" cy="150" r="22" fill="#E5484D" ${ol(4)}/><path d="M204 150h20" stroke="#fff" stroke-width="5" stroke-linecap="round"/>${PIN(60, 64)}`,
      },
      {
        a: 'Qasddan badanga shikast yetkazish',
        art:
          `${BOARD}<rect x="40" y="30" width="220" height="140" rx="12" fill="#F2F0EC" ${ol(5)}/>` +
          `<path d="M70 140l110-70" stroke="#D1CECA" stroke-width="16" stroke-linecap="round"/><path d="M70 140l110-70" ${ol(4)}/><path d="M180 70l36-24" stroke="#8B5E34" stroke-width="18" stroke-linecap="round"/>` +
          `<g fill="#B4231B">${[
            [110, 150, 9],
            [134, 158, 6],
            [96, 120, 5],
            [214, 126, 8],
            [230, 140, 5],
          ]
            .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`)
            .join('')}</g>` +
          `<g fill="none" stroke="#6F6A61" stroke-width="3">${[8, 14, 20, 26].map(r => `<ellipse cx="226" cy="74" rx="${r}" ry="${r * 1.25}"/>`).join('')}</g>${PIN(150, 30)}`,
      },
    ];
    function dalil(X, D, fin, n) {
      n = Math.max(2, n);
      const T = n >= 10 ? 16 : 9,
        side = Math.sqrt(T),
        K = CASES[X.rnd(0, CASES.length - 1)];
      const opts = X.shuf([K.a, ...X.shuf(CRIMES.filter(c => c !== K.a)).slice(0, 3)]);
      const S = mount(
        X,
        'dalil',
        `<div class="g4e-ev">${svg('0 0 300 200', K.art, 'g4e-art')}<div class="g4e-tiles" style="--s:${side}">${Array.from({ length: T }, (_, i) => `<i class="g4e-tl" style="--i:${i}"><span>${i + 1}</span></i>`).join('')}</div></div>` +
          `<button type="button" class="o3b g4e-guess">Taxmin qilish</button><span class="g4e-hint">Ochiq: <b>0</b> / ${T}</span><div class="g4e-gs" hidden></div>`,
      );
      const tl = S.all('.g4e-tl'),
        shut = () => tl.filter(t => !t.classList.contains('on'));
      let cnt = 0,
        ok = 0,
        miss = 0,
        over = false;
      const open = t => {
        t.classList.add('on');
        S.$('.g4e-hint b').textContent = T - shut().length;
      };
      const end = won => {
        over = true;
        S.qa.innerHTML = '';
        S.$('.g4e-gs').hidden = true;
        S.$('.g4e-guess').hidden = true;
        const left = shut().length;
        for (const t of tl) open(t);
        if (won && left) X.bonus(left * 30);
        S.say(won ? `Topdingiz: ${K.a}${left ? ` · +${left * 30} ball` : ''}` : `Javob: ${K.a}`);
        S.sc.classList.toggle('g4e-won', won);
        const p = cnt ? ok / cnt : 1;
        X.later(() => fin(won ? Math.max(p, 0.7) : p, Math.max(1, cnt)), 1900);
      };
      const guess = final => {
        const gs = S.$('.g4e-gs');
        gs.hidden = false;
        gs.innerHTML = `<b>${final ? 'Savollar tugadi — holatni aniqlang' : 'Bu qanday holat?'}</b><div>${opts.map((o, j) => `<button type="button" class="o3op o3k${j}" data-g="${j}">${X.h(o)}</button>`).join('')}</div>${final ? '' : '<button type="button" class="g4e-x" data-g="x">Ortga</button>'}`;
        for (const b of gs.querySelectorAll('[data-g]'))
          b.onclick = () => {
            if (b.dataset.g === 'x') {
              gs.hidden = true;
              return;
            }
            if (opts[+b.dataset.g] === K.a) return end(true);
            b.disabled = true;
            b.classList.add('no');
            miss++;
            if (final || miss >= 2) return end(false);
            X.later(() => {
              gs.hidden = true;
              S.say('Bu emas — dalillarni koʻproq oching');
              X.later(() => S.say(''), 1200);
            }, 500);
          };
      };
      S.$('.g4e-guess').onclick = () => {
        if (!over) guess(false);
      };
      const ask = () => {
        if (over) return;
        if (cnt >= n || !shut().length) return guess(true);
        cnt++;
        X.mini(S.qa, D, g => {
          if (g) {
            ok++;
            const s = shut();
            open(s[X.rnd(0, s.length - 1)]);
          }
          ask();
        });
      };
      ask();
    }

    /* ---------- Kodekslar minorasi: to'g'ri javob — kitob ilgakda tebranadi, vaqtini topib tashlaysiz; qiyshiq tushsa minora qulaydi ---------- */
    const BOOK = [
      ['JK', '#B4231B'],
      ['FK', '#D9D4CB'],
      ['MK', '#F97316'],
      ['KH', '#807B6F'],
      ['OK', '#1E9E57'],
      ['SK', '#12A27A'],
    ];
    const bookEl = (k, off) =>
      `<i class="g4e-bk" style="--c:${BOOK[k % 6][1]};--o:${off}"><b>${BOOK[k % 6][0]}</b></i>`;
    const SCALE = () => window.O3Art.prop.scales('g4e-crown');
    function kodeks(X, D, fin, n) {
      const solo = X.solo(),
        tower = (who, cls) =>
          `<div class="g4e-tw ${cls}"><div class="g4e-stk"><span class="g4e-top">${SCALE()}</span></div><b class="g4e-nm">${who}</b><i class="g4e-base"></i></div>`;
      const S = mount(
        X,
        'kodeks',
        `<i class="g4e-crane"></i>${tower('Siz', 'g4e-me')}${solo ? tower('Raqib', 'g4e-rv') : ''}<div class="g4e-hang" hidden></div>`,
      );
      const me = { stk: S.$('.g4e-me .g4e-stk'), L: [] },
        rv = solo ? { stk: S.$('.g4e-rv .g4e-stk'), L: [] } : null;
      let cnt = 0,
        over = false,
        drop = null;
      const draw = T => {
        T.stk.querySelectorAll('.g4e-bk').forEach(b => {
          b.remove();
        });
        T.stk.insertAdjacentHTML('afterbegin', T.L.map((o, i) => bookEl(i, o)).join(''));
        T.stk.style.setProperty('--h', T.L.length);
        T.stk.querySelector('.g4e-top').style.setProperty('--o', T.L.at(-1) ?? 0);
      };
      const add = (T, off) => {
        T.L.push(off);
        draw(T);
        const b = T.stk.querySelector('.g4e-bk:last-of-type');
        b?.classList.add('g4e-in');
      };
      const end = () => {
        over = true;
        S.qa.innerHTML = '';
        S.$('.g4e-hang').hidden = true;
        S.say(
          rv
            ? me.L.length >= rv.L.length
              ? `Minorangiz baland: ${me.L.length} kodeks`
              : `Raqib yutdi: ${rv.L.length} : ${me.L.length}`
            : `Minora: ${me.L.length} kodeks`,
        );
        S.sc.classList.toggle('g4e-won', !rv || me.L.length >= rv.L.length);
        X.later(() => fin(me.L.length / Math.max(1, cnt), Math.max(1, cnt)), 1700);
      };
      const ask = () => {
        if (over) return;
        if (cnt >= n) return end();
        cnt++;
        if (rv && Math.random() < 0.55) add(rv, X.rnd(-25, 25) / 100); // raqib: taxminan har ikkinchi savolga bitta kitob
        X.mini(S.qa, D, g => {
          if (g) swing();
          else {
            S.say('Kitob yoʻq — keyingi savol');
            X.later(() => {
              S.say('');
              ask();
            }, 800);
          }
        });
      };
      function swing() {
        const hg = S.$('.g4e-hang'),
          k = me.L.length;
        hg.hidden = false;
        hg.innerHTML = bookEl(k, 0);
        const an = hg.animate?.(rv ? [{ left: '-3%' }, { left: '33%' }] : [{ left: '19%' }, { left: '55%' }], {
          duration: X.lite ? 1900 : 1250,
          direction: 'alternate',
          iterations: Infinity,
          easing: 'ease-in-out',
        });
        S.qa.innerHTML =
          '<button type="button" class="o3b o3lg g4e-drop">Tashlash</button><p class="o3mu o3w">Kitob minora ustiga kelganda bosing (Space)</p>';
        let done = false;
        drop = () => {
          if (done) return;
          done = true;
          drop = null;
          X.key(null);
          const top = me.stk.getBoundingClientRect(),
            hb = hg.querySelector('.g4e-bk').getBoundingClientRect(),
            bw = hb.width || 1;
          const off = (hb.left + hb.width / 2 - (top.left + top.width / 2)) / bw,
            prev = me.L[me.L.length - 1] ?? 0;
          an?.cancel();
          hg.hidden = true;
          if (Math.abs(off - prev) > 0.62) {
            S.say('Kitob tushib ketdi!');
            me.stk.classList.remove('g4e-wob');
            void me.stk.offsetWidth;
            me.stk.classList.add('g4e-wob');
          } else {
            add(me, off);
            const lean = me.L.reduce((a, o) => a + o, 0) / me.L.length;
            if (Math.abs(off) > 0.9 || Math.abs(lean) > 0.55) {
              me.L.splice(-2);
              X.later(() => draw(me), 380);
              S.say('Minora qiyshaydi — ikki kitob qulab tushdi');
              S.sc.classList.add('g4e-shake');
              X.later(() => S.sc.classList.remove('g4e-shake'), 500);
            } else S.say(Math.abs(off - prev) < 0.15 ? 'Aniq tushdi!' : '');
          }
          X.later(() => {
            S.say('');
            ask();
          }, 900);
        };
        S.$('.g4e-drop').onclick = () => drop?.();
        X.key(e => {
          if (e.code === 'Space') {
            e.preventDefault();
            drop?.();
          }
        });
        const my = drop;
        X.later(() => {
          if (drop === my) drop();
        }, 7000); // bosilmasa o'zi tushadi (keyingi kitobga ta'sir qilmasin)
      }
      ask();
    }

    return { yol, dalil, kodeks };
  })(),
);
