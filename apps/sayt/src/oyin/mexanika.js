// 23 ta o'yin mexanikasi — yangi dvigatel (11.12.2026, X2/X6): sahifa v21-A, o'yin maydoni yorqin (Kahoot 4 rang, harakat).
// Qoida eski oyin3core/oyin4g_* bilan bir xil: fn(X, n) → X.fin(ulush 0..1, savollar soni). Ma'lumot X.take('q'|'p'|'t'|'w'|'o', n).
// X: el (sahna), later(fn, ms), tick(fn, ms), take, hit(ok), shakl(j) — Kahoot shakli. Barcha taymerlar X orqali (chiqishda tozalanadi).
import { h, mount } from '../core/dom.js';
import { shakl } from './shakl.js';
import { yolda } from './yolda.js';

const shuf = a => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
/** S32 (13.12): barmoq/sichqoncha bilan sudrash (pointer events). harakat(x, y, ustidagi) va qoydi(ustidagi) — elementFromPoint bo'yicha. */
function sudra(el, { boshla, harakat, qoydi }) {
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const x0 = e.clientX,
      y0 = e.clientY;
    let yurdi = false;
    el.setPointerCapture?.(e.pointerId);
    const ostida = ev => {
      el.style.visibility = 'hidden';
      const t = document.elementFromPoint(ev.clientX, ev.clientY);
      el.style.visibility = '';
      return t;
    };
    const mv = ev => {
      if (!yurdi && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      if (!yurdi) ((yurdi = true), boshla?.(), el.classList.add('o-sudra'));
      el.style.transform = 'translate(' + (ev.clientX - x0) + 'px,' + (ev.clientY - y0) + 'px)';
      harakat?.(ev.clientX, ev.clientY, ostida(ev));
    };
    const up = ev => {
      el.removeEventListener('pointermove', mv);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.classList.remove('o-sudra');
      el.style.transform = '';
      if (yurdi) qoydi?.(ostida(ev));
    };
    el.addEventListener('pointermove', mv);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  });
}
const NS = 'http://www.w3.org/2000/svg';
/** Savol + 4 rangli javob tugmasi + taymer chizig'i. pick(j, g) — bir marta. sek=0 — taymersiz. */
function savol(X, q, { sek = 20, pick, kichik = false, olib = [] } = {}) {
  let tamom = false;
  const tugmalar = q.o.map((o, j) =>
    h('button.o-jav', { type: 'button', class: 'o-k' + (j % 4), disabled: olib.includes(j), onclick: () => tanla(j) }, shakl(j), h('span', o)),
  );
  const chiziq = h('i');
  const node = h(
    'div.o-savol',
    { class: kichik ? 'o-savol--kichik' : '' },
    h('p.o-savol__matn', q.q),
    sek > 0 && h('div.o-taymer', chiziq),
    h('div.o-javoblar', tugmalar),
  );
  // 18.12 (Sultan): Viktorinada javob minbar ekranida — matn ekranga sig'guncha shrift kichrayadi (10 px gacha)
  const sigdir = () => {
    if (!node.closest('.oj-tel--podium')) return;
    for (const b of tugmalar) {
      const s = b.lastChild;
      if (!s.clientHeight) continue;
      s.style.fontSize = '';
      for (let f = 18; f >= 11 && (s.scrollHeight > s.clientHeight + 1 || s.scrollWidth > s.clientWidth + 1); f--) s.style.fontSize = f + 'px';
    }
  };
  requestAnimationFrame(sigdir);
  setTimeout(sigdir, 250);
  document.fonts?.ready.then(sigdir);
  let qoldi = sek;
  if (sek > 0)
    X.tick(() => {
      if (tamom) return;
      qoldi -= 0.25;
      chiziq.style.width = Math.max(0, (qoldi / sek) * 100) + '%';
      if (qoldi <= 0) tanla(-1);
    }, 250);
  function tanla(j) {
    if (tamom) return;
    tamom = true;
    const g = j === q.c;
    tugmalar.forEach((b, k) => {
      b.disabled = true;
      b.classList.add(k === q.c ? 'o-jav--togri' : k === j ? 'o-jav--xato' : 'o-jav--sokin');
    });
    X.hit(g, q);
    pick(j, g, qoldi / (sek || 1));
  }
  node.tanla = tanla;
  node.tugmalar = tugmalar;
  return node;
}

/** Savol zanjiri: har savolda sahna(i, holat) yangilanadi. qadam(g, ulush) → davom etadimi. */
/** qadam `false` qaytarsa o'yin shu yerda tugaydi (Millioner, jonlar) — hisob yurituvchi qadam hech narsa qaytarmasin. */
function zanjir(X, n, { sahna, sek = 20, qadam, yakun, kechikish = 1000, kichik = false }) {
  const qs = X.take('q', n);
  let i = 0;
  let ok = 0;
  const korsat = () => {
    const q = qs[i];
    const s = sahna?.(i, qs.length);
    mount(
      X.el,
      s,
      savol(X, q, {
        sek,
        kichik,
        pick: (j, g, tez) => {
          if (g) ok++;
          const davom = qadam ? qadam(g, tez, i) : true;
          X.later(() => {
            i++;
            if (davom === false || i >= qs.length) (yakun ? yakun(ok, qs.length) : X.fin(ok / qs.length, qs.length));
            else korsat();
          }, kechikish);
        },
      }),
    );
  };
  korsat();
}

const bar = (nom, qiymat, maks, sinf = '') => h('div.o-bar', { class: sinf }, h('span', nom), h('div.o-bar__iz', h('i', { style: { width: Math.max(0, Math.min(100, (qiymat / maks) * 100)) + '%' } })), h('strong', String(Math.round(qiymat))));
const chip = (...ichi) => h('span.o-chip', ...ichi);
const SEKIN = 45; // harakatli o'yinlar: savolni bemalol o'qib ulgurish uchun (soniya)
const BOTLAR = ['Malika', 'Javohir', 'Dilnoza'];

let gl;
/** WebGL bor-yo'qligi (bir marta tekshiriladi). */
function webgl() {
  if (gl !== undefined) return gl;
  try {
    const c = document.createElement('canvas');
    gl = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    gl = false;
  }
  return gl;
}
// Labirint (oddiy): har to'g'ri javob — bir qadam oldinga, xato — quvg'inchi yaqinlashadi
function labirint2d(X, n) {
  let siz = 0;
  let quv = -2;
  const N = n;
  zanjir(X, n, {
    sahna: () => h('div.o-sahna.o-labirint', Array.from({ length: N + 1 }, (_, k) => h('i.o-katak', { class: [k === siz && 'siz', k === quv && 'quv', k === N && 'chiqish'].filter(Boolean).join(' ') }))),
    qadam: g => {
      if (g) siz++;
      else quv++;
      quv++;
      return quv < siz;
    },
    yakun: ok => X.fin(ok / N, N),
  });
}
// Qal'a himoyasi (oddiy): to'g'ri javob — coin; har 2 coin — qo'riqchi; xato — devor shikastlanadi
function qala2d(X, n) {
  let coin = 0;
  let qoriqchi = 0;
  let devor = 100;
  zanjir(X, n, {
    sahna: () => h('div.o-sahna', bar('Devor', devor, 100, devor < 40 ? 'xavf' : ''), h('div.o-sahna--qator.o-ichki', chip('Coin: ', coin), chip("Qo'riqchi: ", qoriqchi))),
    qadam: g => {
      if (g) {
        coin++;
        if (coin % 2 === 0) qoriqchi++;
      }
      devor -= Math.max(0, rnd(10, 25) - qoriqchi * 6) + (g ? 0 : 10);
      return devor > 0;
    },
    yakun: ok => X.fin(ok / n, n),
  });
}

export const MEX = {
  // Viktorina: tez javob — ko'proq ball (1000 gacha)
  quiz(X, n) {
    let ball = 0;
    zanjir(X, n, {
      sahna: (i, N) => h('div.o-sahna.o-sahna--qator', chip('Savol ', i + 1, ' / ', N), chip('Ball: ', ball)),
      qadam: (g, tez) => {
        if (g) ball += Math.round(500 + 500 * tez);
      },
    });
  },
  // Millioner: narvon, 50/50 bir marta, xato — o'yin tugaydi (yetgan pog'ona saqlanadi)
  mill(X, n) {
    const qs = X.take('q', n);
    const NARVON = [500, 1000, 5000, 25000, 100000, 500000, 1000000].slice(-qs.length);
    let i = 0;
    let yarim = true;
    const korsat = (olib = []) => {
      const q = qs[i];
      const s = savol(X, q, {
        sek: 30,
        olib,
        pick: (j, g) => X.later(() => (g ? (++i >= qs.length ? X.fin(1, qs.length) : korsat()) : X.fin(i / qs.length, qs.length)), g ? 900 : 1800),
      });
      mount(
        X.el,
        h(
          'div.o-sahna.o-mill',
          h('ol.o-narvon', NARVON.map((s2, k) => h('li', { class: k === i ? 'faol' : k < i ? 'otdi' : '' }, s2.toLocaleString('ru-RU'))).reverse()),
          h(
            'button.o-yordam',
            {
              type: 'button',
              disabled: !yarim,
              onclick: () => {
                yarim = false;
                const xato = shuf(q.o.map((_, k) => k).filter(k => k !== q.c)).slice(0, 2);
                xato.forEach(k => {
                  s.tugmalar[k].disabled = true;
                  s.tugmalar[k].classList.add('o-jav--sokin');
                });
              },
            },
            '50 / 50',
          ),
        ),
        s,
      );
    };
    korsat();
  },
  // Ur-ur: javoblar teshiklardan navbat bilan chiqadi — to'g'risi chiqqanda uring
  mole(X, n) {
    const qs = X.take('q', n);
    let i = 0;
    let ok = 0;
    const korsat = () => {
      const q = qs[i];
      let tamom = false;
      const teshik = Array.from({ length: 6 }, (_, k) => h('button.o-teshik', { type: 'button', 'aria-label': 'Teshik ' + (k + 1) }));
      mount(X.el, h('div.o-sahna.o-sahna--qator', chip('Savol ', i + 1, ' / ', qs.length), chip("To'g'ri: ", ok)), h('p.o-savol__matn', q.q), h('div.o-teshiklar', teshik));
      let navbat = shuf(q.o.map((_, k) => k));
      let qadam = 0;
      const chiq = () => {
        if (tamom) return;
        teshik.forEach(t => (t.textContent = '', t.classList.remove('chiqdi'), (t.onclick = null)));
        const j = navbat[qadam++ % navbat.length];
        if (qadam % navbat.length === 0) navbat = shuf(navbat);
        const t = teshik[rnd(0, 5)];
        // 18.12 (Sultan): matn ko'rsichqon ko'targan qog'oz ichida qolsin — sig'guncha shrift kichrayadi
        const yoz = h('span.o-teshik__yoz', q.o[j]);
        t.replaceChildren(yoz);
        requestAnimationFrame(() => {
          for (let f = 15; f > 8 && (yoz.scrollHeight > yoz.clientHeight + 1 || yoz.scrollWidth > yoz.clientWidth + 1); f--) yoz.style.fontSize = f + 'px';
        });
        t.classList.add('chiqdi', 'o-k' + (j % 4));
        t.onclick = () => {
          if (tamom) return;
          tamom = true;
          const g = j === q.c;
          if (g) ok++;
          t.classList.add(g ? 'o-jav--togri' : 'o-jav--xato');
          X.hit(g);
          X.later(() => (++i >= qs.length ? X.fin(ok / qs.length, qs.length) : korsat()), 900);
        };
        X.later(() => t.classList.remove('o-k0', 'o-k1', 'o-k2', 'o-k3'), 1500);
      };
      chiq();
      X.tick(chiq, 1600);
      X.later(() => {
        if (!tamom) {
          tamom = true;
          X.hit(false);
          X.later(() => (++i >= qs.length ? X.fin(ok / qs.length, qs.length) : korsat()), 600);
        }
      }, 20000);
    };
    korsat();
  },
  // Sharlar (15.12): poyezd savol vaqti davomida sekin yuradi, tunnelga vaqt tugaganda kiradi; yuk — javob rangidagi vagonga
  bal(X, n) {
    let ok = 0;
    zanjir(X, n, {
      sek: SEKIN,
      sahna: (i, N) => [h('div.o-sahna.o-sahna--qator', chip('Savol ', i + 1, ' / ', N), chip("To'g'ri: ", ok)), yolda('bal', SEKIN * 1000)],
      qadam: g => void (g && ok++),
    });
  },
  // Samolyot: bulutga savol vaqti tugaganda yetadi
  plane(X, n) {
    let ok = 0;
    zanjir(X, n, {
      sek: SEKIN,
      sahna: (i, N) => [h('div.o-sahna.o-sahna--qator', chip('Bulut ', i + 1, ' / ', N), chip('Tegdi: ', ok)), yolda('plane', SEKIN * 1000)],
      qadam: g => void (g && ok++),
    });
  },
  // 21.12 (Sultan): Labirint 3D — WebGL bo'lsa sharqona madrasa yo'laklari, bo'lmasa (eski telefon) oddiy katakli labirint
  maze(X, n) {
    // jonli sinfda (telefonlar) — oddiy labirint; 3D faqat O'yinlar bo'limida
    if (!webgl() || X.el.closest('.jl')) return labirint2d(X, n);
    mount(X.el, h('div.o-yuklash', h('div.imt-kutish__aylana'), h('p', 'Labirint qurilmoqda…')));
    import('./labirint3d.js')
      .then(m => X.el.isConnected && m.labirint3d(X, n, { savol }))
      .catch(() => X.el.isConnected && labirint2d(X, n));
  },
  // Normani to'ldir: savol ichidagi bo'sh joy (____) — tanlangan so'z qo'yiladi
  norma(X, n) {
    zanjir(X, n, { sahna: (i, N) => h('div.o-sahna.o-sahna--qator', chip('Norma ', i + 1, ' / ', N), chip('Bo‘sh joyni to‘ldiring')) });
  },
  // Oltin qidiruv: to'g'ri javob — 3 sandiqdan birini ochasiz (oltin, ×2, o'g'irlash)
  gold(X, n) {
    const qs = X.take('q', n);
    let i = 0;
    let ok = 0;
    let oltin = 0;
    const bot = BOTLAR.map(nom => ({ nom, o: rnd(0, 30) }));
    const hisob = () => h('div.o-sahna.o-reyting', [{ nom: 'Siz', o: oltin, siz: 1 }, ...bot].sort((a, b) => b.o - a.o).map(x => bar(x.nom, x.o, Math.max(100, oltin, ...bot.map(b => b.o)), x.siz ? 'siz' : '')));
    const korsat = () => {
      mount(
        X.el,
        hisob(),
        savol(X, qs[i], {
          pick: (j, g) => {
            if (g) ok++;
            bot.forEach(b => (b.o += rnd(0, 25)));
            if (!g) return X.later(keyingi, 1400);
            X.later(() => sandiq(), 900);
          },
        }),
      );
    };
    const sandiq = () => {
      const tur = shuf(['oltin', 'x2', 'ogirla']);
      const sandiqlar = tur.map((t, k) =>
        h(
          'button.o-sandiq',
          {
            type: 'button',
            onclick: () => {
              sandiqlar.forEach(s => (s.disabled = true));
              let matn;
              if (t === 'oltin') {
                const q = rnd(10, 40);
                oltin += q;
                matn = '+' + q + ' oltin';
              } else if (t === 'x2') {
                oltin *= 2;
                matn = 'Oltin ×2';
              } else {
                const b = bot.sort((a, c) => c.o - a.o)[0];
                const q = Math.round(b.o * 0.25);
                b.o -= q;
                oltin += q;
                matn = b.nom + 'dan ' + q + ' oltin';
              }
              sandiqlar[k].classList.add('ochildi');
              sandiqlar[k].textContent = matn;
              X.later(keyingi, 1300);
            },
          },
          'Sandiq ' + (k + 1),
        ),
      );
      mount(X.el, hisob(), h('h2.o-sarlavha', 'Sandiqni tanlang'), h('div.o-sandiqlar', sandiqlar));
    };
    const keyingi = () => (++i >= qs.length ? X.fin(ok / qs.length, qs.length) : korsat());
    korsat();
  },
  // Poyga: to'g'ri javob — mashinangiz oldinga; botlar ham yuradi
  race(X, n) {
    const yol = n;
    let siz = 0;
    const bot = BOTLAR.map(nom => ({ nom, o: 0 }));
    zanjir(X, n, {
      sek: 15,
      sahna: () => h('div.o-sahna.o-poyga', [{ nom: 'Siz', o: siz, siz: 1 }, ...bot].map((x, k) => h('div.o-yolak', { class: x.siz ? 'siz' : '' }, h('span', x.nom), h('div.o-yolak__iz', h('i.o-mashina', { class: 'o-k' + k, style: { left: `calc(${Math.min(100, (x.o / yol) * 100)}% - ${Math.min(100, (x.o / yol) * 100) * 0.36}px)` } }))))),
      qadam: (g, tez) => {
        if (g) siz += 1 + (tez > 0.6 ? 0.3 : 0);
        bot.forEach(b => (b.o += Math.random() < 0.7 ? 1 : 0.4));
      },
    });
  },
  // Yuridik byuro: mijoz sabri — har savolga vaqt kamayib boradi, 3 mijoz ketsa tugaydi
  byuro(X, n) {
    let ketdi = 0;
    let mamnun = 0;
    zanjir(X, n, {
      sek: 18,
      sahna: (i, N) => h('div.o-sahna.o-sahna--qator', chip('Mijoz ', i + 1, ' / ', N), chip('Mamnun: ', mamnun), chip('Ketdi: ', ketdi, ' / 3')),
      qadam: g => {
        if (g) mamnun++;
        else ketdi++;
        return ketdi < 3;
      },
      yakun: (ok, N) => X.fin(ok / n, Math.max(N, n)),
    });
  },
  // Qal'a himoyasi 3D (21.12): O'yinlar bo'limida realistik 3D qal'a — jonli sinfda (telefonlar) va WebGL yo'q bo'lsa oddiy versiya
  tower(X, n) {
    if (!webgl() || X.el.closest('.jl')) return qala2d(X, n);
    mount(X.el, h('div.o-yuklash', h('div.imt-kutish__aylana'), h('p', 'Qal’a qurilmoqda…')));
    import('./qala3d.js')
      .then(m => X.el.isConnected && m.qala3d(X, n, { savol }))
      .catch(() => X.el.isConnected && qala2d(X, n));
  },
  // Baliq ovi: to'g'ri javob — qarmoq; tez javob — og'irroq baliq
  fish(X, n) {
    const tutilgan = [];
    zanjir(X, n, {
      sek: SEKIN,
      sahna: () => [h('div.o-sahna.o-sahna--qator.o-dengiz', chip('Tutilgan: ', tutilgan.length), chip("Eng og'iri: ", tutilgan.length ? Math.max(...tutilgan).toFixed(1) + ' kg' : '—')), yolda('fish', SEKIN * 1000)],
      qadam: (g, tez) => void (g && tutilgan.push(1 + tez * 9 + Math.random() * 2)),
    });
  },
  // Sud zali: to'g'ri — Himoya foydasiga, xato — Ayblov; tarozi og'adi
  court(X, n) {
    let t = 0;
    zanjir(X, n, {
      sahna: () => h('div.o-sahna.o-tarozi', h('span', 'Ayblov'), h('div.o-tarozi__ush', h('i', { style: { transform: `rotate(${Math.max(-25, Math.min(25, t * 6))}deg)` } })), h('span', 'Himoya')),
      qadam: g => (t += g ? 1 : -1),
    });
  },
  // Omon qolish: 3 jon
  surv(X, n) {
    let jon = 3;
    zanjir(X, n, {
      sahna: (i, N) => h('div.o-sahna.o-sahna--qator', chip('Jon: ', h('span.o-jonlar', Array.from({ length: 3 }, (_, k) => h('i', { class: k < jon ? 'bor' : '' })))), chip('Savol ', i + 1, ' / ', N)),
      qadam: g => {
        if (!g) jon--;
        return jon > 0;
      },
      yakun: ok => X.fin(ok / n, n),
    });
  },
  // Ish yo'li: arizadan hukmgacha — har to'g'ri javob bir bosqichni ulaydi
  yol(X, n) {
    const B = ['Ariza', 'Tergov', 'Ayblov', 'Sud', 'Dalillar', 'Munozara', 'Hukm', 'Apellyatsiya'];
    let ulandi = 0;
    zanjir(X, n, {
      sahna: () => h('div.o-sahna.o-ishyol', B.slice(0, n).map((b, k) => h('span', { class: k < ulandi ? 'ulandi' : '' }, b))),
      qadam: g => void (g && ulandi++),
    });
  },
  // Yashirin dalil: rasm plitkalar ostida — har savolda bitta plitka ochiladi; erta topish — ko'p ball
  dalil(X, n) {
    let ochiq = 0;
    zanjir(X, n, {
      sahna: () => h('div.o-sahna.o-plitkalar', Array.from({ length: 9 }, (_, k) => h('i', { class: k < ochiq ? 'ochiq' : '' }))),
      qadam: g => (ochiq += g ? 2 : 1),
    });
  },
  // Kodekslar minorasi: to'g'ri javob — kitob qo'shiladi, sekin javob — minora og'adi
  kodeks(X, n) {
    let kitob = 0;
    let ogish = 0;
    zanjir(X, n, {
      sahna: () => h('div.o-sahna.o-minora', h('div.o-minora__ust', { style: { transform: `rotate(${ogish}deg)` } }, Array.from({ length: kitob }, (_, k) => h('i', { class: 'o-k' + (k % 4) })))),
      qadam: (g, tez) => {
        if (g) kitob++;
        ogish += g ? (tez < 0.4 ? 4 : 0) : 7;
        return Math.abs(ogish) < 20;
      },
      yakun: ok => X.fin(ok / n, n),
    });
  },
  // Juftlash (S32): chapdagi atamani o'ngdagi ta'rifga chiziq bilan ulang — sudrab yoki ikkalasini bosib
  juft(X, n) {
    const P = X.take('p', n);
    const chap = shuf(P.map((_, k) => k));
    const ong = shuf(P.map((_, k) => k));
    let tanlangan = null;
    let ok = 0;
    let urinish = 0;
    const svg = document.createElementNS(NS, 'svg');
    svg.classList.add('o-juft__chiziq');
    const jonli = document.createElementNS(NS, 'line');
    jonli.classList.add('o-juft__jonli');
    svg.append(jonli);
    const maydon = h('div.o-juft');
    const markaz = (b, chapmi) => {
      const r = b.getBoundingClientRect(),
        m = maydon.getBoundingClientRect();
      return [chapmi ? r.right - m.left : r.left - m.left, r.top - m.top + r.height / 2];
    };
    const chiz = (a, b, cls) => {
      const [x1, y1] = markaz(a, true),
        [x2, y2] = markaz(b, false);
      const l = document.createElementNS(NS, 'line');
      for (const [k, v] of Object.entries({ x1, y1, x2, y2 })) l.setAttribute(k, v);
      l.classList.add(cls);
      svg.append(l);
      return l;
    };
    const ula = (kc, bc, ko, bo) => {
      urinish++;
      if (kc === ko) {
        ok++;
        bo.disabled = bc.disabled = true;
        bo.classList.add('o-jav--togri');
        bc.classList.add('o-jav--togri');
        chiz(bc, bo, 'o-juft__togri');
        X.hit(true);
        if (ok === P.length) X.later(() => X.fin(P.length / Math.max(urinish, P.length), P.length), 900);
      } else {
        const l = chiz(bc, bo, 'o-juft__xato');
        bo.classList.add('o-jav--xato');
        X.hit(false);
        X.later(() => (bo.classList.remove('o-jav--xato'), l.remove()), 600);
      }
      bc.classList.remove('tanlangan');
      tanlangan = null;
    };
    const tugmaO = ong.map(k => h('button.o-karta.o-karta--tarif', { type: 'button', dataset: { k }, onclick: e => tanlangan && ula(tanlangan.k, tanlangan.b, k, e.currentTarget) }, P[k][1]));
    const tugmaC = chap.map(k => {
      const b = h('button.o-karta', { type: 'button', onclick: () => tanla(k, b) }, P[k][0]);
      sudra(b, {
        boshla: () => tanla(k, b),
        harakat: (x, y) => {
          const [x1, y1] = markaz(b, true),
            m = maydon.getBoundingClientRect();
          for (const [a, v] of Object.entries({ x1, y1, x2: x - m.left, y2: y - m.top })) jonli.setAttribute(a, v);
          jonli.style.display = '';
        },
        qoydi: t => {
          jonli.style.display = 'none';
          const o = t?.closest?.('.o-karta--tarif');
          if (o && !o.disabled) ula(k, b, Number(o.dataset.k), o);
        },
      });
      return b;
    });
    jonli.style.display = 'none';
    const tanla = (k, b) => {
      if (b.disabled) return;
      tanlangan?.b.classList.remove('tanlangan');
      tanlangan = { k, b };
      b.classList.add('tanlangan');
    };
    mount(maydon, h('div', tugmaC), h('div', tugmaO), svg);
    mount(X.el, h('h2.o-sarlavha', 'Atamadan ta’rifga chiziq torting'), maydon);
  },
  // Xotira: kartalarni ochib juftini toping
  xot(X, n) {
    const P = X.take('p', n);
    const kartalar = shuf(P.flatMap((p, k) => [{ k, t: p[0] }, { k, t: p[1] }]));
    let ochiq = [];
    let topildi = 0;
    let urinish = 0;
    const tugmalar = kartalar.map((c, m) =>
      h(
        'button.o-xot',
        {
          type: 'button',
          onclick: () => {
            const b = tugmalar[m];
            if (ochiq.length === 2 || b.classList.contains('ochiq')) return;
            b.classList.add('ochiq');
            b.textContent = c.t;
            ochiq.push(m);
            if (ochiq.length === 2) {
              urinish++;
              const [a, d] = ochiq;
              if (kartalar[a].k === kartalar[d].k) {
                topildi++;
                tugmalar[a].classList.add('o-jav--togri');
                tugmalar[d].classList.add('o-jav--togri');
                tugmalar[a].disabled = tugmalar[d].disabled = true;
                ochiq = [];
                X.hit(true);
                if (topildi === P.length) X.later(() => X.fin(Math.min(1, (P.length * 1.5) / urinish), P.length), 700);
              } else
                X.later(() => {
                  for (const x of [a, d]) {
                    tugmalar[x].classList.remove('ochiq');
                    tugmalar[x].textContent = '';
                  }
                  ochiq = [];
                }, 900);
            }
          },
        },
        '',
      ),
    );
    mount(X.el, h('h2.o-sarlavha', 'Juftini toping'), h('div.o-xotira', tugmalar));
  },
  // Tasnif: kartani to'g'ri guruhga
  tas(X, n) {
    const T = X.take('t', 1)[0];
    const items = T.items.slice(0, n);
    let i = 0;
    let ok = 0;
    const korsat = () => {
      const it = items[i];
      const tug = T.cats.map((c, k) =>
        h(
          'button.o-jav',
          {
            type: 'button',
            class: 'o-k' + (k % 4),
            onclick: () => {
              tug.forEach(b => (b.disabled = true));
              const g = k === it.c;
              if (g) ok++;
              tug[k].classList.add(g ? 'o-jav--togri' : 'o-jav--xato');
              if (!g) tug[it.c]?.classList.add('o-jav--togri');
              X.hit(g);
              X.later(() => (++i >= items.length ? X.fin(ok / items.length, items.length) : korsat()), g ? 800 : 1600);
            },
          },
          shakl(k),
          h('span', c),
        ),
      );
      // S32 (13.12): kartani savatga sudrab tashlang (savatni bosish ham ishlaydi)
      const karta = h('div.o-tas-karta.o-tas-karta--sudra', it.t);
      sudra(karta, {
        harakat: (x, y, t) => tug.forEach(b => b.classList.toggle('o-savat--ustida', b.contains(t))),
        qoydi: t => {
          tug.forEach(b => b.classList.remove('o-savat--ustida'));
          const b = t?.closest?.('.o-jav');
          if (b && tug.includes(b) && !b.disabled) b.click();
        },
      });
      mount(X.el, h('div.o-sahna.o-sahna--qator', chip(T.title || 'Tasnif'), chip(i + 1, ' / ', items.length)), karta, h('p.o-sudra-izoh', 'Kartani to‘g‘ri savatga sudrang'), h('div.o-javoblar.o-savatlar', tug));
    };
    korsat();
  },
  // Anagramma: aralash harflardan atama
  ana(X, n) {
    const W = X.take('w', n);
    let i = 0;
    let ok = 0;
    const korsat = () => {
      const w = String(W[i].w).toLowerCase();
      let harf = shuf([...w]);
      while (harf.join('') === w && w.length > 2) harf = shuf(harf);
      const yigil = [];
      const javob = h('div.o-ana__javob');
      const tug = harf.map((c, k) =>
        h(
          'button.o-harf',
          {
            type: 'button',
            onclick: () => {
              tug[k].disabled = true;
              yigil.push(k);
              javob.append(h('span', c));
              if (yigil.length === w.length) {
                const g = yigil.map(x => harf[x]).join('') === w;
                if (g) ok++;
                javob.classList.add(g ? 'o-jav--togri' : 'o-jav--xato');
                if (!g) javob.after(h('p.o-izoh', "To'g'ri: ", h('strong', w)));
                X.hit(g);
                X.later(() => (++i >= W.length ? X.fin(ok / W.length, W.length) : korsat()), g ? 900 : 1800);
              }
            },
          },
          c,
        ),
      );
      mount(
        X.el,
        h('div.o-sahna.o-sahna--qator', chip(i + 1, ' / ', W.length), h('button.o-chip.o-chip--btn', { type: 'button', onclick: korsat }, 'Qaytadan')),
        h('p.o-savol__matn', W[i].h),
        javob,
        h('div.o-harflar', tug),
      );
    };
    korsat();
  },
  // So'z top: 6 ta jon
  hang(X, n) {
    const W = X.take('w', n);
    let i = 0;
    let ok = 0;
    const ALIF = [..."abdefghijklmnopqrstuvxyzʻ"];
    const korsat = () => {
      const w = String(W[i].w).toLowerCase().replace(/[‘’']/g, 'ʻ');
      const topildi = new Set();
      let jon = 6;
      const soz = h('div.o-soz');
      const jonlar = h('span.o-jonlar');
      const chiz = () => {
        mount(soz, [...w].map(c => h('span', topildi.has(c) ? c : '')));
        mount(jonlar, Array.from({ length: 6 }, (_, k) => h('i', { class: k < jon ? 'bor' : '' })));
      };
      const tug = ALIF.map(c =>
        h(
          'button.o-harf',
          {
            type: 'button',
            onclick: e => {
              e.currentTarget.disabled = true;
              if (w.includes(c)) topildi.add(c);
              else jon--;
              chiz();
              const butun = [...w].every(x => topildi.has(x));
              if (butun || jon <= 0) {
                tug.forEach(b => (b.disabled = true));
                if (butun) ok++;
                else mount(soz, [...w].map(x => h('span', x)));
                X.hit(butun);
                X.later(() => (++i >= W.length ? X.fin(ok / W.length, W.length) : korsat()), butun ? 900 : 1800);
              }
            },
          },
          c,
        ),
      );
      chiz();
      mount(X.el, h('div.o-sahna.o-sahna--qator', chip(i + 1, ' / ', W.length), chip('Jon: ', jonlar)), h('p.o-savol__matn', W[i].h), soz, h('div.o-harflar.o-harflar--alifbo', tug));
    };
    korsat();
  },
  // Tartibla: voqealarni to'g'ri tartibga (yuqoriga/pastga)
  ord(X) {
    const O = X.take('o', 1)[0];
    let tartib = shuf(O.items.map((_, k) => k));
    const royxat = h('ol.o-tartib');
    const chiz = () =>
      mount(
        royxat,
        tartib.map((k, m) =>
          h(
            'li',
            { dataset: { m } },
            h('span.o-tartib__tutqich', { 'aria-hidden': 'true' }, '⋮⋮'),
            h('span', O.items[k]),
            h('button.o-chip.o-chip--btn', { type: 'button', 'aria-label': 'Yuqoriga', disabled: m === 0, onclick: () => ((tartib = tartib.slice()), ([tartib[m - 1], tartib[m]] = [tartib[m], tartib[m - 1]]), chiz()) }, '↑'),
            h('button.o-chip.o-chip--btn', { type: 'button', 'aria-label': 'Pastga', disabled: m === tartib.length - 1, onclick: () => ((tartib = tartib.slice()), ([tartib[m + 1], tartib[m]] = [tartib[m], tartib[m + 1]]), chiz()) }, '↓'),
          ),
        ),
      );
    chiz();
    // S32 (13.12): qatorni sudrab joyini almashtiring (↑↓ tugmalari ham qoladi)
    const ulash = () =>
      [...royxat.children].forEach(li =>
        sudra(li, {
          harakat: (x, y, t) => [...royxat.children].forEach(b => b.classList.toggle('o-tartib--ustida', b !== li && b.contains(t))),
          qoydi: t => {
            const nish = t?.closest?.('.o-tartib li');
            [...royxat.children].forEach(b => b.classList.remove('o-tartib--ustida'));
            if (!nish || nish === li) return;
            const a = Number(li.dataset.m),
              b = Number(nish.dataset.m);
            tartib = tartib.slice();
            const [x] = tartib.splice(a, 1);
            tartib.splice(b, 0, x);
            chiz();
            ulash();
          },
        }),
      );
    ulash();
    royxat.addEventListener('click', e => e.target.closest('.o-chip--btn') && queueMicrotask(ulash));
    mount(
      X.el,
      h('h2.o-sarlavha', O.title || "Voqealarni to'g'ri tartibga keltiring"),
      royxat,
      h(
        'button.o-katta',
        {
          type: 'button',
          onclick: e => {
            e.currentTarget.disabled = true;
            const ok = tartib.filter((k, m) => k === m).length;
            [...royxat.children].forEach((li, m) => li.classList.add(tartib[m] === m ? 'o-jav--togri' : 'o-jav--xato'));
            X.hit(ok === tartib.length);
            X.later(() => X.fin(ok / tartib.length, tartib.length), 1600);
          },
        },
        'Tekshirish',
      ),
    );
  },
};

/** Mexanika qaysi ma'lumotni talab qiladi va standart savol soni (eski T3 bilan bir xil). */
export const TALAB = {
  quiz: ['q', 6], juft: ['p', 4], xot: ['p', 4], tas: ['t', 6], ana: ['w', 3], mill: ['q', 5], mole: ['q', 3], bal: ['q', 4], plane: ['q', 4], maze: ['q', 3],
  hang: ['w', 2], ord: ['o', 1], norma: ['q', 2], gold: ['q', 5], race: ['q', 8], byuro: ['q', 4], tower: ['q', 8], fish: ['q', 6], court: ['q', 6], surv: ['q', 8],
  yol: ['q', 8], dalil: ['q', 6], kodeks: ['q', 8],
};
export const TAYYOR = { Avto: ['quiz', 'race', 'mill'], Klassik: ['quiz', 'mill', 'court'], Qiziqarli: ['race', 'bal', 'fish'], Tezkor: ['quiz', 'plane', 'tower'] };
