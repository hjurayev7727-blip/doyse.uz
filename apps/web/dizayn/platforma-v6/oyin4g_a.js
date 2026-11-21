/* ---------- O'yinlar v4 — A to'plam sahnalari: Poyga, Qal'a himoyasi, Baliq ovi, Oltin qidiruv ----------
   Qoida va hisob oyin3core.js dagi gRace/gTower/gFish/gGold bilan bir xil; bu yerda faqat sahna (inline SVG + oyin4g_a.css, hamma klass g4a-).
   Dvigatel window.O3Games[kalit](X, D, fin, n) ni chaqiradi; taymerlar faqat X.later / X.tick orqali. */
window.O3Games = Object.assign(
  window.O3Games || {},
  (() => {
    const INK = '#1D1C19',
      GOLD = '#F5B400',
      BOTS = ['Malika', 'Javohir', 'Dilnoza'],
      PLACE = [1, 0.75, 0.5, 0.3];
    const svg = (vb, inner, c) => `<svg class="${c}" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
    const ol = w => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
    const COIN = svg(
      '0 0 24 24',
      `<circle cx="12" cy="12" r="9.5" fill="${GOLD}" ${ol(3)}/><path d="M12 7.5v9" ${ol(3)}/>`,
      'g4a-ic',
    );
    const place = rows =>
      rows
        .slice()
        .sort((a, b) => b[1] - a[1])
        .findIndex(r => r[0] === 'Siz');
    const chip = (inner, c = '') => `<b class="g4a-chip ${c}">${inner}</b>`;
    // katta ekranda personaj sahnaga mos kattalashadi (X.per o'lchami px da beriladi)
    const size = (X, small, big) => (X.stg.clientWidth > 700 ? big : small);
    const pulse = (X, el, c) => {
      el.classList.add(c);
      X.later(() => el.classList.remove(c), 600);
    };
    // sahna tepada, savol pastda — to'rttala o'yin uchun bitta qolip; elementlar bir marta olinadi
    const mount = (X, k, scene) => {
      X.stg.innerHTML = `<div class="g4a-sc g4a-${k}">${scene}<div class="g4a-say"></div></div><div class="g4a-qa"></div>`;
      const $ = s => X.stg.querySelector(s),
        sayEl = $('.g4a-say');
      return {
        $,
        all: s => [...X.stg.querySelectorAll(s)],
        sc: $('.g4a-sc'),
        qa: $('.g4a-qa'),
        say: t => {
          sayEl.innerHTML = t;
        },
      };
    };

    /* ---------- Poyga ---------- */
    const CARS = ['#E5484D', '#D9D4CB', '#1E9E57', '#F28B9C'];
    const wheel = x =>
      `<g class="g4a-whl"><circle cx="${x}" cy="32" r="8.5" fill="${INK}"/><path d="M${x} 26v12M${x - 6} 32h12" stroke="${GOLD}" stroke-width="2.5"/></g>`;
    const car = c =>
      svg(
        '0 0 96 44',
        `<path d="M6 31v-9q0-6 8-7l12-2 8-9h26l12 9 14 3q6 2 6 8v7z" fill="${c}" ${ol(4)}/><path d="M39 9h9v8H32zM54 9h7l8 8H54z" fill="#E2E0DD" ${ol(2.5)}/><path d="M88 22h4" stroke="${GOLD}" stroke-width="5" stroke-linecap="round"/>${wheel(24)}${wheel(72)}`,
        'g4a-car',
      );
    const FLAG = svg(
      '0 0 24 24',
      `<path d="M5 22V3" ${ol(3)}/><path d="M5 4h15l-4 5 4 5H5z" fill="#fff" ${ol(3)}/><path d="M5 4h5v5H5zM10 9h6v5h-6z" fill="${INK}"/>`,
      'g4a-ic',
    );
    const lane = (name, i, driver) =>
      `<div class="g4a-lane${i ? '' : ' g4a-me'}"><b class="g4a-tag">${name}</b><div class="g4a-run" style="--p:0">${i ? '' : `<span class="g4a-drv">${driver}</span>`}${car(CARS[i])}</div></div>`;
    const raceScene = (C, driver) =>
      `<i class="g4a-sun"></i><i class="g4a-hills"></i><div class="g4a-road">${C.map((r, i) => lane(r[0], i, driver)).join('')}<i class="g4a-fin"></i></div>`;
    function race(X, D, fin, n) {
      const solo = X.solo(),
        C = [['Siz', 0]].concat(solo ? BOTS.map(b => [b, 0]) : []),
        stepF = 100 / Math.max(3, n * 0.75);
      let over = false,
        cnt = 0,
        okc = 0;
      const S = mount(X, 'race', raceScene(C, X.per('salom', size(X, 30, 52)))),
        runs = S.all('.g4a-run');
      const move = () => {
        runs.forEach((el, i) => {
          el.style.setProperty('--p', Math.min(C[i][1], 100));
        });
      };
      const done = () => C.some(c => c[1] >= 100);
      const end = () => {
        if (over) return;
        over = true;
        S.sc.classList.add('g4a-done');
        S.qa.innerHTML = '';
        S.say(`${FLAG} ${solo ? `${place(C) + 1}-o‘rin` : 'Marra!'}`);
        X.later(() => fin(solo ? PLACE[place(C)] : okc / Math.max(1, cnt), Math.max(1, cnt)), 1200);
      };
      X.tick(() => {
        if (over || !solo) return;
        for (const c of C.slice(1)) c[1] += (X.rnd(1, 4) * 8) / Math.max(8, n);
        move();
        if (done()) end();
      }, 1000);
      const ask = () => {
        if (over) return;
        if (cnt >= n) return end();
        cnt++;
        X.mini(S.qa, D, g => {
          if (g) {
            okc++;
            C[0][1] += stepF;
            pulse(X, runs[0], 'g4a-go');
          }
          move();
          if (done()) return end();
          ask();
        });
      };
      ask();
    }

    /* ---------- Qal'a himoyasi ---------- */
    const SLOTS = [1, 4, 7],
      COST = 30;
    const SHIELD = svg(
      '0 0 24 24',
      `<path d="M12 2l9 3v7c0 5-4 8.5-9 10-5-1.5-9-5-9-10V5z" fill="#E5484D" ${ol(3)}/><path d="M12 7v9M8 11h8" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`,
      'g4a-ic',
    );
    const PLUS = svg(
      '0 0 24 24',
      `<path d="M12 5v14M5 12h14" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
      'g4a-plus',
    );
    const THIEF = svg(
      '0 0 40 48',
      `<path d="M27 22q12-2 10 12-1 8-10 6z" fill="#B9773A" ${ol(3)}/><rect x="8" y="22" width="20" height="18" rx="6" fill="#fff" ${ol(3.5)}/><path d="M9 28h18M9 34h18" stroke="${INK}" stroke-width="3"/><path d="M13 40v5M23 40v5" ${ol(4)}/><circle cx="18" cy="13" r="10" fill="#FFD9B8" ${ol(3.5)}/><path d="M8 11h20v5H8z" fill="${INK}"/><circle cx="14" cy="13.5" r="1.6" fill="#fff"/><circle cx="22" cy="13.5" r="1.6" fill="#fff"/><path d="M9 7q9-9 18 0z" fill="#43403a" ${ol(3)}/>`,
      'g4a-thf',
    );
    const GUARD = svg(
      '0 0 40 48',
      `<rect x="10" y="22" width="20" height="18" rx="6" fill="#D9D4CB" ${ol(3.5)}/><path d="M15 40v5M25 40v5" ${ol(4)}/><circle cx="20" cy="14" r="9" fill="#FFD9B8" ${ol(3.5)}/><path d="M10 13a10 10 0 0 1 20 0z" fill="#A8A49B" ${ol(3.5)}/><path d="M20 3v-3" ${ol(3)}/><path d="M4 24l8-3 8 3v7q0 7-8 10-8-3-8-10z" fill="${GOLD}" ${ol(3)}/><path d="M34 12v30" ${ol(3)}/><path d="M34 4l4 9h-8z" fill="#A8A49B" ${ol(2.5)}/>`,
      'g4a-grd',
    );
    const CASTLE = svg(
      '0 0 90 120',
      `<path d="M24 120V52h-6V36h8v6h8v-6h8v6h8v-6h8v6h8v-6h8v16h-6v68z" fill="#D1CECA" ${ol(4)}/><path d="M4 120V30H0V12h8v6h8v-6h8v18h-4v90zM70 120V30h-4V12h8v6h8v-6h8v18h-4v90z" fill="#E9E8E5" ${ol(4)}/><path d="M36 120V96a9 9 0 0 1 18 0v24z" fill="#8B5E34" ${ol(4)}/><path d="M12 12V2l10 4z" fill="#E5484D" ${ol(2.5)}/><path d="M78 12V2l10 4z" fill="${GOLD}" ${ol(2.5)}/><path d="M9 44h6v10H9zM75 44h6v10h-6z" fill="${INK}"/>`,
      'g4a-castle',
    );
    const slot = s =>
      `<button type="button" class="g4a-slot" data-tw="${s}" style="--s:${s - 1}" aria-label="Qo‘riqchi qo‘yish">${PLUS}${GUARD}</button>`;
    const towerScene = () =>
      `<div class="g4a-hud">${chip(`${COIN}<span data-coin></span>`)}${chip(SHIELD.repeat(5), 'g4a-hp')}</div><i class="g4a-sun"></i>` +
      `<div class="g4a-path">${SLOTS.map(slot).join('')}<div class="g4a-en"></div></div>${CASTLE}<p class="g4a-tip">${PLUS} bosib qo‘riqchi qo‘ying (30 ${COIN}). Coin — savolga to‘g‘ri javobdan.</p>`;
    // bitta qadam: yangi o'g'ri, yurish, qal'aga yetgani jon oladi, qo'riqchilar yonidagisini uradi
    const towerStep = T => {
      if (T.spawned < 10 && Math.random() < 0.5) {
        T.EN.push({ x: 0, h: 2 });
        T.spawned++;
      }
      for (const e of T.EN) e.x++;
      const alive = T.EN.filter(e => e.x < 10);
      T.hp -= T.EN.length - alive.length;
      T.EN = alive;
      for (const s of SLOTS.filter(x => T.TW[x])) {
        const e = T.EN.find(x => Math.abs(x.x - s) <= 1);
        if (!e) continue;
        e.h--;
        if (e.h <= 0) {
          T.EN.splice(T.EN.indexOf(e), 1);
          T.coins += 5;
        }
      }
    };
    const thief = e => `<i class="g4a-thief${e.h < 2 ? ' g4a-hurt' : ''}" style="left:${(e.x - 1) * 10}%">${THIEF}</i>`;
    function tower(X, D, fin, n) {
      const T = { coins: 40, hp: 5, spawned: 0, EN: [], TW: {} };
      let over = false,
        asked = 0;
      const S = mount(X, 'tower', towerScene());
      const coinEl = S.$('[data-coin]'),
        enEl = S.$('.g4a-en'),
        castle = S.$('.g4a-castle'),
        hpEls = S.all('.g4a-hp .g4a-ic'),
        slots = S.all('[data-tw]');
      const draw = () => {
        coinEl.textContent = T.coins;
        hpEls.forEach((el, i) => {
          el.classList.toggle('g4a-off', i >= T.hp);
        });
        enEl.innerHTML = T.EN.map(thief).join('');
        for (const b of slots) {
          const s = +b.dataset.tw,
            on = !!T.TW[s];
          b.disabled = on;
          b.classList.toggle('g4a-on', on);
          b.classList.toggle('g4a-zap', on && T.EN.some(e => Math.abs(e.x - s) <= 1));
        }
      };
      const build = s => {
        if (T.coins < COST) return X.mascot('oylayapti', 'Coin kam — savolga javob bering!');
        T.coins -= COST;
        T.TW[s] = 1;
        draw();
      };
      for (const b of slots) b.onclick = () => build(+b.dataset.tw);
      const end = () => {
        if (over) return;
        over = true;
        S.qa.innerHTML = '';
        S.say(T.hp > 0 ? 'Qal’a saqlab qolindi!' : 'Qal’a qulab tushdi');
        X.later(() => fin(Math.max(0, T.hp) / 5, 5), 1200);
      };
      X.tick(() => {
        if (over) return;
        const hp = T.hp;
        towerStep(T);
        draw();
        if (T.hp < hp) pulse(X, castle, 'g4a-shake');
        if (T.hp <= 0 || (T.spawned >= 10 && !T.EN.length)) end();
      }, 900);
      const ask = () => {
        if (over) return;
        if (asked++ >= n) {
          S.qa.innerHTML = '<p class="o3c o3mu o3w">Savollar tugadi — qal’ani kuzating.</p>';
          return;
        }
        X.mini(S.qa, D, g => {
          if (g) {
            T.coins += 20;
            pulse(X, coinEl, 'g4a-go');
          }
          draw();
          ask();
        });
      };
      draw();
      ask();
    }

    /* ---------- Baliq ovi ---------- */
    // [tur, eng kam kg, eng ko'p kg, ehtimol %]; 4 — eski etik
    const POOL = [
      [0, 1, 4, 50],
      [1, 3, 6, 30],
      [2, 5, 9, 12],
      [3, 10, 15, 6],
      [4, 0, 0, 2],
    ];
    const FCOL = ['#F97316', '#FFD23F', '#F28B9C', '#8F897E'];
    const BOOT = svg(
      '0 0 50 40',
      `<path d="M12 4h14v15l16 6q5 2 5 9H12z" fill="#8B5E34" ${ol(4)}/><path d="M12 34h35M14 11h10" ${ol(3)}/>`,
      'g4a-f g4a-f4',
    );
    const fishSvg = k =>
      k === 4
        ? BOOT
        : svg(
            '0 0 60 36',
            `<path d="M4 6l15 12L4 30z" fill="${FCOL[k]}" ${ol(4)}/>${k === 3 ? `<path d="M26 8l9-7 5 8z" fill="${FCOL[k]}" ${ol(3.5)}/>` : ''}<ellipse cx="35" cy="19" rx="21" ry="12.5" fill="${FCOL[k]}" ${ol(4)}/><path d="M26 13q6 6 0 12" fill="none" ${ol(2.5)}/><circle cx="45" cy="15" r="3" fill="${INK}"/>`,
            `g4a-f g4a-f${k}`,
          );
    const WEIGHT = svg(
      '0 0 24 24',
      `<path d="M5 22l2-12h10l2 12z" fill="#A8A49B" ${ol(3)}/><circle cx="12" cy="6" r="3.5" fill="none" ${ol(3)}/>`,
      'g4a-ic',
    );
    const ROD = svg(
      '0 0 60 36',
      `<path d="M3 33L57 4" ${ol(4)}/><circle cx="14" cy="27" r="4.5" fill="${GOLD}" ${ol(2.5)}/>`,
      'g4a-rodsvg',
    );
    const pickFish = X => {
      let r = X.rnd(1, 100);
      for (const f of POOL) {
        r -= f[3];
        if (r <= 0) return f;
      }
      return POOL[0];
    };
    const swimmer = (k, i) =>
      `<i class="g4a-swim" style="--y:${10 + i * 14}%;--d:${10 + (i % 3) * 4}s;--dl:-${i * 2.7}s">${fishSvg(k)}</i>`;
    const fishScene = (X, bots) =>
      `<div class="g4a-hud">${chip('Qarmoq <span data-cast></span>')}${chip(`${WEIGHT}Jami: <span data-kg>0</span> kg`)}${bots.map(b => chip(`${b[0]}: ${b[1]} kg`, 'g4a-bot')).join('')}</div>` +
      `<i class="g4a-sun"></i><div class="g4a-water">${[0, 1, 2, 0, 3, 1].map(swimmer).join('')}<i class="g4a-boot">${BOOT}</i></div>` +
      `<div class="g4a-pier"><div class="g4a-ang">${X.per('oylayapti', size(X, 44, 72))}<div class="g4a-rod">${ROD}<div class="g4a-line"><span class="g4a-catch"></span></div></div></div></div>`;
    function fish(X, D, fin, n) {
      let cast = 0,
        kg = 0;
      const bots = X.solo()
        ? [
            ['Malika', Math.floor((X.rnd(14, 26) * n) / 6)],
            ['Javohir', Math.floor((X.rnd(12, 24) * n) / 6)],
          ]
        : [];
      const S = mount(X, 'fish', fishScene(X, bots)),
        castEl = S.$('[data-cast]'),
        kgEl = S.$('[data-kg]'),
        catchEl = S.$('.g4a-catch');
      const finish = () => {
        S.qa.innerHTML = '';
        S.say(`${kg} kg${bots.length ? ` · ${place([['Siz', kg]].concat(bots)) + 1}-o‘rin` : ''}`);
        X.later(() => fin(Math.min(1, kg / (4 * n)), n), 1300);
      };
      const reveal = () => {
        const f = pickFish(X),
          w = f[1] ? X.rnd(f[1], f[2]) : 0;
        kg += w;
        kgEl.textContent = kg;
        pulse(X, kgEl, 'g4a-go');
        catchEl.innerHTML = fishSvg(f[0]);
        S.sc.classList.add('g4a-reel');
        S.say(w ? `${w} kg!` : 'Eski etik');
        X.later(ask, 1000);
      };
      const answered = g => {
        if (!g) {
          S.say('Baliq qochdi');
          pulse(X, S.sc, 'g4a-flee');
          return X.later(ask, 900);
        }
        S.sc.classList.add('g4a-cast');
        S.say('Qarmoq tashlandi…');
        X.later(reveal, 900);
      };
      function ask() {
        if (cast >= n) return finish();
        cast++;
        castEl.textContent = `${cast} / ${n}`;
        S.sc.classList.remove('g4a-cast', 'g4a-reel');
        catchEl.innerHTML = '';
        S.say('');
        X.mini(S.qa, D, answered);
      }
      ask();
    }

    /* ---------- Oltin qidiruv ---------- */
    const BOX = ['+20', '+40', '+60', '×2', '−25%', '+40'],
      BOX_SOLO = ['O‘g‘irla 30%', 'Almashtir'];
    const CHEST = svg(
      '0 0 80 76',
      `<path class="g4a-burst" d="M40 34V4M40 34L16 10M40 34l24-24M40 34L2 28M40 34l38-6" fill="none" stroke="${GOLD}" stroke-width="5" stroke-linecap="round"/><rect x="6" y="36" width="68" height="34" rx="6" fill="#B9773A" ${ol(4)}/><path d="M22 38v30M58 38v30" stroke="${GOLD}" stroke-width="5"/><g class="g4a-lid"><path d="M6 40V30a16 16 0 0 1 16-16h36a16 16 0 0 1 16 16v10z" fill="#8B5E34" ${ol(4)}/><path d="M22 15v25M58 15v25" stroke="${GOLD}" stroke-width="5"/></g><rect x="33" y="32" width="14" height="16" rx="4" fill="${GOLD}" ${ol(3)}/>`,
      'g4a-chest',
    );
    const gems = () =>
      Array.from(
        { length: 7 },
        (_, i) =>
          `<i class="g4a-gem" style="left:${6 + i * 14}%;top:${34 + ((i * 37) % 40)}%;animation-delay:-${i * 0.4}s"></i>`,
      ).join('');
    const rivals = R =>
      R.map(
        r => `<div class="g4a-card${r[0] === 'Siz' ? ' g4a-me' : ''}">${r[0]}<span>${COIN}${r[1]}</span></div>`,
      ).join('');
    const goldScene = () =>
      `${gems()}<div class="g4a-riv"></div><b class="g4a-round"></b><div class="g4a-chests">${[0, 1, 2].map(k => `<button type="button" class="g4a-box" data-cb="${k}" style="--i:${k}" aria-label="Sandiq ${k + 1}" disabled>${CHEST}<b class="g4a-prize"></b></button>`).join('')}</div>`;
    // sandiq ichidagini qo'llaydi; o'g'irlash va almashtirish eng boy raqibga tegadi
    const loot = (o, R) => {
      const me = R[0],
        t = R.slice(1).sort((a, b) => b[1] - a[1])[0];
      if (o[0] === '+') me[1] += +o.slice(1);
      else if (o === '×2') me[1] *= 2;
      else if (o === '−25%') me[1] = Math.round(me[1] * 0.75);
      else if (o === 'Almashtir') {
        if (t[1] > me[1]) [t[1], me[1]] = [me[1], t[1]];
      } else {
        const s = Math.round(t[1] * 0.3);
        t[1] -= s;
        me[1] += s;
      }
      return BOX_SOLO.includes(o) ? `${o} — ${t[0]}` : o;
    };
    function gold(X, D, fin, n) {
      const solo = X.solo(),
        R = [['Siz', 0]].concat(solo ? BOTS.map(b => [b, 0]) : []),
        box = BOX.concat(solo ? BOX_SOLO : []);
      let round = 0,
        okc = 0;
      const S = mount(X, 'gold', goldScene()),
        riv = S.$('.g4a-riv'),
        roundEl = S.$('.g4a-round'),
        boxes = S.all('[data-cb]');
      const lock = v => {
        for (const b of boxes) b.disabled = v;
      };
      const finish = () => {
        S.qa.innerHTML = '';
        S.say(solo ? `${place(R) + 1}-o‘rin` : `${COIN} ${R[0][1]} oltin`);
        X.later(() => fin(solo ? PLACE[place(R)] : okc / n, n), 1200);
      };
      const open = b => {
        const o = box[X.rnd(0, box.length - 1)],
          label = loot(o, R);
        lock(true);
        b.classList.add('g4a-open');
        b.querySelector('.g4a-prize').textContent = o;
        riv.innerHTML = rivals(R);
        S.say(label);
        X.later(ask, 1200);
      };
      for (const b of boxes) b.onclick = () => open(b);
      const answered = g => {
        if (!g) {
          S.say('Sandiq yo‘q');
          return X.later(ask, 900);
        }
        okc++;
        lock(false);
        S.say('Sandiqni tanlang!');
      };
      function ask() {
        if (round >= n) return finish();
        round++;
        for (const r of R.slice(1)) r[1] += X.rnd(5, 45);
        for (const b of boxes) {
          b.classList.remove('g4a-open');
          b.querySelector('.g4a-prize').textContent = '';
        }
        lock(true);
        riv.innerHTML = rivals(R);
        roundEl.textContent = `Raund ${round} / ${n}`;
        S.say('');
        X.mini(S.qa, D, answered);
      }
      ask();
    }

    return { race, tower, fish, gold };
  })(),
);
