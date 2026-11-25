/* ---------- O'yinlar v3 dvigateli (13.11, OYIN-STANDART-1311; 12-poll 12-qaror: sayt va Mini App — bitta dvigatel) ----------
   To'plam katalogi (bir nechta mavzu — «+»), 20 mexanika (MECH3), zanjir (start3 → next3 → summary3), kuniga 3 bepul (web.play).
   13.11 24-poll (v4): cheklovsiz zanjir, har o'yinga savol soni, fan bankidan to'ldirish, har o'yin o'z dunyosi (oyin4art.js), jonli zanjir xonasi (live3; server: src/zanjir.mjs).
   Global holatga bog'lanmaydi — hammasi env orqali. Sayt: oyin3.js (bundle'da). Mini App: site/o3mini.js (build_site.py buni site/oyin3core.js ga yozadi).
   env: api(o) — auth bilan, authed(), needLogin(), login(), rerender(), openFans(), fan(), extra(), join(kod), premium(); ixtiyoriy: host({sets, chain, teams, gr}) — jonli xona ochish, groups(), leave().
   Qaytaradi: { page } — katalog HTML, live(holat, {code, pid}) — jonli zanjir o'yinchisi. Bosishlar document darajasida (data-o3*). */
window.Oyin3 = env => {
  const h = s =>
    String(s ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const $o = s => document.querySelector(s),
    $$o = s => [...document.querySelectorAll(s)];
  const shuf = a => {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const getJ = u =>
    fetch(u)
      .then(r => r.json())
      .catch(() => null);

  // 16.11 (egasi qarori 2a, 2d): fan emoji va kamalak ranglari olib tashlandi — faqat nom ishlatiladi; rang neytral
  const FAN3 = {
    jh: ['Jinoyat huquqi', '', '#3A3A38', '#1D1C19'],
    dhn: ['Davlat va huquq nazariyasi', '', '#3A3A38', '#1D1C19'],
    xoh: ['Xalqaro ommaviy huquq', '', '#3A3A38', '#1D1C19'],
    kh: ['Konstitutsiyaviy huquq', '', '#3A3A38', '#1D1C19'],
    fh: ['Fuqarolik huquqi', '', '#3A3A38', '#1D1C19'],
    mol: ['Moliya huquqi', '', '#3A3A38', '#1D1C19'],
    mul: ['Mulk huquqi', '', '#3A3A38', '#1D1C19'],
    mh: ['Mehnat huquqi', '', '#3A3A38', '#1D1C19'],
  };
  const A = window.O3Art,
    XDm = (m, s, l) => (window.XD ? XD(m, s, null, l) : '');
  const LITE =
    (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches) ||
    (navigator.deviceMemory || 8) <= 2; // 24-poll 11: kuchsiz qurilmada harakat yengillashadi
  // [kalit, ikonka, nom, qoida, kerakli ma'lumot, savol soni]  q — viktorina savollari, p — juftlar, t — tasnif, w — atamalar, o — ketma-ketlik
  const T3 = [
    ['quiz', 'Viktorina', 'Teleshou studiyasi: tez javob — ko‘proq ball', 'q', 6],
    ['juft', 'Juftlash', 'Tushunchani ta’rifi bilan juftlang', 'p', 4],
    ['xot', 'Xotira', 'Kartalarni ochib, juftini toping', 'p', 4],
    ['tas', 'Tasnif', 'Kartani to‘g‘ri guruhga joylang', 't', 6],
    ['ana', 'Anagramma', 'Aralash harflardan atama yig‘ing', 'w', 3],
    ['mill', 'Millioner', 'Narvon bo‘ylab yuqoriga, 50/50 yordam', 'q', 5],
    ['mole', 'Ur-ur', 'Teshikdan chiqqan to‘g‘ri javobni uring', 'q', 3],
    ['bal', 'Sharlar', 'Yukni to‘g‘ri vagonga tashlang', 'q', 4],
    ['plane', 'Samolyot', 'Yo‘lakni almashtirib, to‘g‘ri bulutga uring', 'q', 4],
    ['maze', 'Labirint', 'Quvg‘inchidan qochib, to‘g‘ri katakka yeting', 'q', 3],
    ['hang', 'So‘z top', 'Harflarni taxmin qiling, 6 ta jon', 'w', 2],
    ['ord', 'Tartibla', 'Voqealarni to‘g‘ri tartibga keltiring', 'o', 1],
    ['norma', 'Normani to‘ldir', 'So‘zni izohdagi bo‘sh joyga qoʻying', 'q', 2],
    ['gold', 'Oltin qidiruv', 'Javob → sandiq: oltin, ×2, o‘g‘irla', 'q', 5],
    ['race', 'Poyga', 'Har to‘g‘ri javob — mashinangiz oldinga', 'q', 8],
    ['byuro', 'Yuridik byuro', 'Mijozga to‘g‘ri javob bering, sabri tugamasin', 'q', 4],
    ['tower', 'Qal’a himoyasi', 'Javob = coin, qo‘riqchi qo‘yib tajovuzni to‘xtating', 'q', 8],
    ['fish', 'Baliq ovi', 'Javob = qarmoq; eng og‘ir baliqni tuting', 'q', 6],
    ['court', 'Sud zali', 'Ayblov va Himoya — tarozi kimga og‘adi', 'q', 6],
    ['surv', 'Omon qolish', '3 ta jon — xato javob bittasini oladi', 'q', 8],
    ['yol', 'Ish yoʻli', 'Har javob — yoʻl boʻlagi: arizadan hukmgacha ulang', 'q', 8],
    ['dalil', 'Yashirin dalil', 'Plitkalarni oching, holatni erta toping', 'q', 6],
    ['kodeks', 'Kodekslar minorasi', 'Javob — kitob: vaqtini topib tashlang, qulatmang', 'q', 8],
  ].map(t => [t[0], A.ic[t[0]], ...t.slice(1)]);
  const T3i = k => T3.find(t => t[0] === k);
  const PRE3 = {
    Avto: ['quiz', 'mole', 'gold'],
    Klassik: ['quiz', 'juft', 'mill'],
    Qiziqarli: ['race', 'bal', 'fish'],
    Tezkor: ['quiz', 'plane', 'juft'],
  };
  const SOZ = { jh: 1, dhn: 1 };
  // zanjir: [{ k — o'yin, n — savol soni }]; eski saqlangan ko'rinish (faqat kalitlar) ham o'qiladi
  const chN = a =>
    (a || [])
      .map(x => (typeof x === 'string' ? { k: x, n: T3i(x)?.[5] || 5 } : { k: x?.k, n: x?.n || 5 }))
      .filter(x => T3i(x.k));
  const O3 = {
    list: null,
    fan: env.fan?.() || 'jh',
    sel: new Set(),
    cur: [],
    ch: [],
    gr: '',
    tm: 0,
    jn: 0,
    left: null,
    prem: 0,
    run: null,
    tk: [],
    soz: {},
    lv: null,
    xy: null,
    xs: [],
  }; // xs — tashqi to'plamlar (Abituriyent: A+ savollari), ext() orqali kiradi

  /* ---------- katalog ---------- */
  function sets3() {
    // oyinlar ro'yxati → mavzu to'plamlari {id:'fan-t', fan, t, title, ty:Set, n}
    const M = {};
    for (const g of O3.list || []) {
      const id = g.fan + '-' + g.t;
      M[id] ||= { id, fan: g.fan, t: g.t, title: g.title, ty: new Set(), n: 0 };
      M[id].ty.add(g.type);
      if (g.type === 'quiz') M[id].n = g.n;
    }
    return Object.values(M).concat(O3.xs);
  }
  const PAL3 = [
    ['#F5B400', '#E8A200', '#111111'],
    ['#E0001B', '#9A0014', '#FFFFFF'],
    ['#2A2A28', '#111111', '#FFFFFF'],
    ['#FFC94D', '#FF3B30', '#111111'],
  ]; // 15.11 kech: faqat palitra — sariq, qizil, qora (kamalak tuslar o'rniga); [3] — matn
  function cov3(s, big) {
    // muqova: mavzu yoki fan rasmi, ustida katta raqam; rasm yo'q bo'lsa — palitra rangi
    const k = Number(String(s.t || '').replace(/\D/g, '')) || 1,
      [a, b, t] = PAL3[(k - 1) % PAL3.length];
    const im =
      (typeof COV < 'u' && COV[s.fan + '-' + s.t]) || (typeof MQF < 'u' && MQF[s.fan] && MQF[s.fan] + '?v=' + IMH); // 17.11: tayyor mavzu rasmi (sayt/oyin/m); 19.11: bo'lmasa — fan muqovasi
    return `<div class="o3cov${big ? ' big' : ''}${im ? ' img' : ''}" style="--a:${a};--b:${b};--t:${t}${im ? `;--im:url(${im})` : ''}"><span class="o3num">${String(k).padStart(2, '0')}</span><small>${h((FAN3[s.fan] || FAN3.jh)[0])}</small></div>`;
  }
  function card3(s) {
    const on = O3.sel.has(s.id);
    return (
      `<div class="o3card${on ? ' on' : ''}"><button class="o3ck" data-o3ck="${s.id}" aria-pressed="${on}" aria-label="Aralashtirishga qo‘shish">${on ? '✓' : '+'}</button>` +
      `<button class="o3cb" data-o3set="${s.id}">${cov3(s)}<span class="o3bd"><b>${h(s.title)}</b><small>${s.n || 10} savol · DOYSE</small></span></button></div>`
    );
  }
  function page3() {
    if (!O3.list) {
      getJ('/api?action=oyinlar&k=3').then(r => {
        O3.list = r?.list || [];
        env.rerender();
      });
      return '<div class="o3 o3load">Yuklanmoqda…</div>';
    }
    limLoad();
    const open = env.openFans(); // bo'sh — hamma fan
    const all = sets3().filter(s => !open.length || open.includes(s.fan)),
      fans = Object.keys(FAN3).filter(f => all.some(s => s.fan === f));
    if (!fans.includes(O3.fan)) O3.fan = fans[0] || 'jh';
    const mine = all.filter(s => s.fan === O3.fan),
      sel = all.filter(s => O3.sel.has(s.id)),
      selN = sel.reduce((a, s) => a + (s.n || 10), 0);
    const last = lastGet(),
      cont =
        last && all.find(s => s.id === last.ids[0])
          ? `<button class="o3cont" data-o3cont><span class="o3ci">▶</span><span><b>Davom ettir: ${h(last.title)}</b><small>${last.ch
              .map(k => T3i(k)?.[2])
              .filter(Boolean)
              .join(' → ')}</small></span><span class="o3b">Oʻynash</span></button>`
          : '';
    return (
      `<div class="o3">${cont}<div class="o3top"><span class="o3lim" id="o3lim"></span><button class="o3b wh o3pin" data-o3pin>PIN bilan kirish</button></div>` +
      `<div class="o3fans" role="tablist">${fans.map(f => `<button class="o3chip" role="tab" data-o3fan="${f}" aria-selected="${f === O3.fan}">${h(FAN3[f][0])}</button>`).join('')}</div>` +
      `<p class="o3hint">${O3.jn ? `<b>Jonli dars${O3.gr ? ` · ${h(O3.gr)}-guruh` : ''}:</b> mavzuni tanlang — ` : 'Mavzu kartasini bosing — '}yoki bir nechtasini aralashtirish uchun <b>+</b> ni bosing.</p><div class="o3cat">${mine.map(card3).join('')}</div>` +
      env.extra() +
      (sel.length
        ? `<div class="o3sel"><div><b>✓ ${sel.length} mavzu · ${selN} savol</b><small>${sel.map(s => h(s.title)).join(' + ')}</small></div><button class="o3b wh" data-o3selclr aria-label="Tozalash"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><button class="o3b" data-o3selgo>▶ Davom</button></div>`
        : '') +
      '</div>'
    );
  }
  function limLoad() {
    if (!env.authed()) {
      const n = guestUsed();
      setTimeout(() => limShow(Math.max(0, 3 - n), 0), 0);
      return;
    }
    env.api({ a: 'web.play.home' }).then(r => {
      if (r?.ok) {
        O3.prem = r.prem;
        O3.left = r.left;
        limShow(r.left, r.prem);
      }
    });
  }
  function limShow(left, prem) {
    const e = $o('#o3lim');
    if (e) e.textContent = prem ? '⭐ Premium — cheksiz' : `Bugun: ${left} / 3 bepul`;
  }
  const gKey = () => 'o3_' + new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10);
  function guestUsed() {
    try {
      return Number(localStorage.getItem(gKey())) || 0;
    } catch {
      return 0;
    }
  }
  function guestUse() {
    try {
      localStorage.setItem(gKey(), String(guestUsed() + 1));
    } catch {
      /* xususiy oyna */
    }
  }

  /* ---------- varaq (to'plam sahifasi, o'yin tanlash) ---------- */
  function sheet3(html, wide) {
    let ov = $o('#o3ov');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'o3ov';
      ov.className = 'o3ov';
      document.body.appendChild(ov);
      ov.addEventListener('click', e => {
        if (e.target === ov) close3();
      });
    }
    const y = ov.firstChild?.scrollTop || 0; // zanjir paneli har bosishda qayta chiziladi — o'ram joyida qolsin
    ov.innerHTML = `<div class="o3sh${wide ? ' wide' : ''}" role="dialog" aria-modal="true"><button class="o3x" data-o3close aria-label="Yopish">✕</button>${html}</div>`;
    ov.classList.add('on');
    if (y && ov.firstChild) ov.firstChild.scrollTop = y;
  }
  function close3() {
    const ov = $o('#o3ov');
    if (ov) ov.classList.remove('on');
  }
  function setPage3(ids) {
    // 24-poll 6: to'plam → darhol zanjir paneli (Yakka va Jonli shu yerda, oraliq oyna yo'q)
    O3.cur = sets3().filter(s => ids.includes(s.id));
    if (!O3.cur.length) return;
    if (!O3.ch.length) O3.ch = chN(PRE3.Avto);
    pick3();
  }
  const avail3 = t => {
    const need = t[4],
      ty = new Set(O3.cur.flatMap(s => [...s.ty])),
      fans = O3.cur.map(s => s.fan);
    return need === 'q'
      ? ty.has('quiz')
      : need === 'p'
        ? ty.has('xotira')
        : need === 't'
          ? ty.has('tasnif')
          : need === 'w'
            ? fans.some(f => SOZ[f]) || O3.cur.some(s => s.x?.w?.length)
            : fans.includes('xoh') || O3.cur.some(s => s.x?.o?.length);
  };
  const needOf = t => O3.ch.reduce((a, c) => a + (T3i(c.k)[4] === t ? c.n : 0), 0);
  function pick3() {
    O3.ch = chN(O3.ch).filter(c => avail3(T3i(c.k)));
    const one = O3.cur.length === 1,
      have = O3.cur.reduce((a, s) => a + (s.n || 10), 0),
      sum = O3.ch.reduce((a, c) => a + c.n, 0),
      fill = O3.cur[0].x ? 0 : Math.max(0, needOf('q') - have);
    const tiles = T3.filter(t => !O3.cur[0].x || avail3(t))
      .map((t, i) => {
        const n = O3.ch.findIndex(c => c.k === t[0]),
          ok = avail3(t);
        // 17.11 (egasi: «qolganlarini qil»): har o'yinga 3D Doysecha fon rasmi — sayt/oyin/<kalit>.webp
        return `<button class="o3tl${ok ? '' : ' off'}" style="--gc:${A.col[t[0]]};--i:${i};--im:url(/sayt/oyin/${t[0]}.webp?v=${typeof IMH < 'u' ? IMH : ''})" data-o3tl="${t[0]}" aria-pressed="${n >= 0}"${ok ? '' : ' disabled'}>${n >= 0 ? `<em>${n + 1}</em>` : ''}<span class="o3cv">${t[1]}</span><b>${t[2]}</b><small>${ok ? t[3] : 'Bu to‘plamda yo‘q'}</small></button>`;
      })
      .join('');
    const chips = O3.ch
      .map(
        (c, i) =>
          `<div class="o3cp" style="--gc:${A.col[c.k]}"><span>${T3i(c.k)[1]}</span><b>${T3i(c.k)[2]}</b><button data-o3n="${i},-1" aria-label="Kamaytirish">−</button><i>${c.n}</i><button data-o3n="${i},1" aria-label="Ko‘paytirish">+</button></div>`,
      )
      .join('');
    const can = O3.ch.length; // Abituriyent: dars birinchi kirishda o'zi ko'rsatiladi, mini-imtihon — yakun ekranidagi tugma (8-poll keyin: kalitlar olib tashlandi)
    const G = env.groups?.() || [],
      chip = (a, v, l, on) => `<button class="o3chip" ${a}="${h(v)}" aria-pressed="${on}">${l}</button>`;
    const jn =
      O3.jn && env.host
        ? `<div class="o3jn">${G.length ? '<small>Kim uchun</small>' + ['', ...G].map(g => chip('data-o3gr', g, g ? h(g) + '-guruh' : 'Kod bilan', String(g) === O3.gr)).join('') : ''}<small>Musobaqa</small>${[
            [0, 'Yakka'],
            [2, '2 jamoa'],
            [4, '4 jamoa'],
          ]
            .map(([k, l]) => chip('data-o3tm', k, l, k === O3.tm))
            .join('')}<button class="o3b" data-o3open>Doskani ochish</button></div>`
        : '';
    sheet3(
      `<div class="o3in"><h2>Qaysi oʻyinlar?</h2><p class="o3mu">${one ? h(O3.cur[0].title) : `Aralash: ${O3.cur.length} mavzu`}${O3.cur[0].x ? '' : ' · bosing — zanjirga qo‘shiladi va ketma-ket o‘ynaladi. Bitta zanjir = 1 bepul oʻyin.'}</p>` +
        `${
          O3.cur[0].x
            ? ''
            : `<div class="o3pre">${Object.keys(PRE3)
                .map(p => `<button class="o3chip" data-o3pre="${p}">${p}</button>`)
                .join(
                  '',
                )}<button class="o3chip" data-o3all>Hammasi</button><button class="o3chip" data-o3clr>Tozalash</button></div>`
        }<div class="o3tiles">${tiles}</div></div>` +
        `<div class="o3dock"><div class="o3chn">${chips || '<span class="o3mu">Oʻyin tanlang</span>'}</div><div class="o3da"><span>${O3.ch.length} oʻyin · ${sum} savol${fill ? ` · ${fill} tasi fan bankidan to‘ldiriladi` : ''}</span><button class="o3b wh o3lg" data-o3go${can ? '' : ' disabled'}>Yakka oʻynash</button>${env.host ? `<button class="o3b o3lg" data-o3jn${O3.ch.length ? '' : ' disabled'}>Sinf bilan jonli</button>` : ''}</div>${jn}</div>`,
      1,
    );
  }

  /* ---------- o'yin ekrani ---------- */
  let P3,
    stg,
    CURQ = null; // CURQ — kuchaytirgichlar (50/50, 2-imkon) qo'llanadigan joriy savol
  function playEl() {
    if (P3) return;
    P3 = document.createElement('div');
    P3.id = 'o3play';
    P3.className = 'o3play';
    P3.innerHTML = `<div class="o3bg" id="o3bg"></div><div class="o3pt"><button class="o3xx" data-o3exit aria-label="Chiqish">✕</button><span class="o3rk" id="o3rk" hidden></span><div class="o3dots" id="o3dots"></div><span class="o3cmb" id="o3cmb"><i></i><i></i><i></i><i></i><i></i></span><span class="o3qt" id="o3qt" hidden>${A.prop.folder()}<b>0</b></span><span class="o3sc" id="o3sc">0</span></div><div class="o3stg" id="o3stg"></div><div class="o3pu" id="o3pu" hidden></div><div class="o3mas" id="o3mas" hidden></div><i class="o3fx" id="o3fx"></i>`;
    document.body.appendChild(P3);
    stg = P3.querySelector('#o3stg');
    P3.addEventListener(
      'pointerdown',
      e => {
        O3.xy = [e.clientX, e.clientY];
      },
      true,
    );
  }
  // har o'yin o'z dunyosi va rangi (24-poll 9–10); k berilmasa — oraliq ekranlar foni
  function world(k) {
    P3.className = 'o3play on w-' + (k ? A.world[k] : 'town') + (LITE ? ' lite' : '');
    P3.style.setProperty('--a', k ? A.col[k] : '#F5B400');
    $o('#o3bg').innerHTML = k ? A.bg(k) : A.town();
    CURQ = null;
    puDraw();
  }
  function tick(f, ms) {
    const i = setInterval(f, ms * (window.YNG?.k || 1));
    O3.tk.push(i);
    return i;
  } // YNG.k — yengillik: qo'shimcha vaqt (yengil.js)
  function later(f, ms) {
    const i = setTimeout(f, ms);
    O3.tk.push(i);
    return i;
  }
  function stopAll() {
    for (const i of O3.tk) {
      clearInterval(i);
      clearTimeout(i);
    }
    O3.tk = [];
    document.onkeydown = null;
  }
  function mascot(mood, txt) {
    const m = $o('#o3mas');
    if (!m || !P3.classList.contains('on')) return;
    m.hidden = false;
    m.innerHTML = XDm(mood || 'salom', 72) + (txt ? `<span class="o3bub">${h(txt)}</span>` : '');
    clearTimeout(O3.mt);
    O3.mt = setTimeout(() => {
      m.hidden = true;
    }, 1900); // o'yin maydonini to'smasin: faqat voqea paytida chiqadi
  }
  const stars = p => (p >= 0.9 ? 3 : p >= 0.7 ? 2 : p >= 0.4 ? 1 : 0);
  const starRow = s => [0, 1, 2].map(n => `<span${n < s ? '' : ' class="e"'}>⭐</span>`).join('');
  function countUp(el, to) {
    // ball sanab chiqadi
    if (!el) return;
    if (LITE || !el.isConnected) {
      el.textContent = to;
      return;
    }
    const from = Number(el.textContent) || 0,
      t0 = Date.now();
    el.dataset.to = to;
    const step = () => {
      if (el.dataset.to !== String(to)) return;
      const k = Math.min(1, (Date.now() - t0) / 450);
      el.textContent = Math.round(from + (to - from) * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(step);
    };
    step();
  }
  function dots() {
    qtBump(0);
    const R = O3.run,
      d = $o('#o3dots');
    if (d)
      d.innerHTML = R.ch
        .map((c, j) => `<i class="${j < R.k ? 'dn' : j === R.k ? 'cur' : ''}">${T3i(c.k)[1]}</i>`)
        .join('');
    countUp($o('#o3sc'), R.sc);
  }
  // javob: ball (server bilan bir xil formula — src/zanjir.mjs zhit), seriya, effektlar
  function hit(ok, q) {
    const R = O3.run;
    if (!R) return;
    let d = 0;
    const wq = q?.q ? q : CURQ;
    if (!ok && wq?.q && !R.wr.includes(wq)) {
      R.wr.push(wq);
      qtBump(1);
    }
    if (R.x && wq?.id && !R.ans.some(a => a.q === wq.id)) R.ans.push({ q: wq.id, ok: !!ok, k: R.ch[R.k]?.k }); // tashqi to'plam: har javob manbaga (A+) yoziladi   // ba'zi o'yinlar savolni bermaydi — joriy savol (CURQ) olinadi
    if (ok) {
      R.ok++;
      R.st++;
      d = 100 + 10 * Math.min(R.st - 1, 5);
      if (R.x2) {
        d *= 2;
        R.x2 = 0;
      }
      R.sc += d;
      if (!R.live && R.st % 3 === 0) R.pu[['ff', 'x2', 'sc'][rnd(0, 2)]]++;
    } else {
      R.st = 0;
      R.x2 = 0;
    }
    if (R.live) liveHit(ok, q);
    juice(ok, d);
    puDraw();
    if (navigator.vibrate) navigator.vibrate(ok ? 20 : [30, 40, 30]);
    mascot(
      ok ? 'togri' : 'hechqisi',
      ok
        ? R.st % 3 === 0
          ? 'Seriya! Kuchaytirgich sovg‘a'
          : ['Zo‘r!', 'Barakalla!', 'To‘ppa-to‘g‘ri!'][R.ok % 3]
        : 'Hechqisi, keyingisi!',
    );
  }
  function juice(ok, d) {
    // chaqnash, silkinish, zarrachalar, ball uchib borib hisobga qo'shiladi
    const R = O3.run,
      f = $o('#o3fx'),
      sc = $o('#o3sc'),
      cm = $o('#o3cmb');
    if (cm?.children) {
      [...cm.children].forEach((x, k) => {
        x.classList.toggle('on', k < R.st);
      });
      cm.classList.toggle('hot', R.st >= 3);
    }
    if (LITE || !f?.animate) return countUp(sc, R.sc);
    f.className = 'o3fx';
    void f.offsetWidth;
    f.className = 'o3fx ' + (ok ? 'ok' : 'no');
    if (!ok) {
      stg.classList.remove('o3shake');
      void stg.offsetWidth;
      stg.classList.add('o3shake');
      return;
    }
    const [x, y] = O3.xy || [innerWidth / 2, innerHeight / 2];
    for (let i = 0; i < 16; i++) {
      const p = document.createElement('i');
      p.className = 'o3prt';
      p.style.cssText = `left:${x}px;top:${y}px;background:${['#35D07F', '#fff', '#FFE27A'][i % 3]};--dx:${Math.cos((i / 16) * 6.283) * rnd(50, 120)}px;--dy:${Math.sin((i / 16) * 6.283) * rnd(50, 120) - 30}px`;
      P3.appendChild(p);
      setTimeout(() => p.remove(), 750);
    }
    const t = sc.getBoundingClientRect(),
      b = document.createElement('b');
    b.className = 'o3fly';
    b.textContent = '+' + d;
    b.style.cssText = `left:${x - 20}px;top:${y - 20}px`;
    P3.appendChild(b);
    b.animate(
      [
        { transform: 'scale(.4)' },
        { transform: 'scale(1.4)', offset: 0.25 },
        { transform: `translate(${t.left - x + 20}px,${t.top - y + 10}px) scale(.5)`, opacity: 0.2 },
      ],
      { duration: 700, easing: 'ease-in' },
    ).onfinish = () => {
      b.remove();
      sc.classList.add('bump');
      countUp(sc, O3.run ? O3.run.sc : 0);
      setTimeout(() => sc.classList.remove('bump'), 260);
    };
  }
  /* ---------- kuchaytirgichlar (24-poll 23: hamma savol-javob o'yinida) ---------- */
  const PUN = { ff: '50/50', x2: 'Ikki karra', sc: '2-imkon' };
  function puDraw() {
    const e = $o('#o3pu'),
      R = O3.run;
    if (!e) return;
    e.hidden = !R || !CURQ;
    if (e.hidden) return;
    e.innerHTML = Object.keys(PUN)
      .map(
        k =>
          `<button data-o3pu="${k}" aria-pressed="${(k === 'x2' && R.x2) || (k === 'sc' && R.sc2) ? 'true' : 'false'}"${R.pu[k] > 0 ? '' : ' disabled'}>${PUN[k]} <b>${R.pu[k]}</b></button>`,
      )
      .join('');
  }
  function pu3(k) {
    const R = O3.run;
    if (!R || !CURQ || !(R.pu[k] > 0) || (k === 'x2' && R.x2) || (k === 'sc' && R.sc2)) return;
    R.pu[k]--;
    if (k === 'x2') R.x2 = 1;
    if (k === 'sc') R.sc2 = 1;
    if (k === 'ff')
      shuf($$o('[data-o3o]').filter(b => +b.dataset.o3o !== CURQ.c && !b.classList.contains('fade')))
        .slice(0, 2)
        .forEach(b => {
          b.disabled = true;
          b.classList.add('fade', 'off');
        });
    if (R.live) env.api({ a: 'live.pu', code: R.live.code, pid: R.live.pid, k });
    puDraw();
  }
  // 2-imkon yoqilgan bo'lsa, xato javob o'chadi va o'yinchi yana tanlaydi
  function again(q, j) {
    const R = O3.run;
    if (!R?.sc2 || j === q.c || j < 0) return false;
    R.sc2 = 0;
    const b = $o(`[data-o3o="${j}"]`);
    if (b) {
      b.disabled = true;
      b.classList.add('fade', 'off');
    }
    mascot('oylayapti', 'Ikkinchi imkon — yana urinib ko‘ring');
    puDraw();
    return true;
  }

  const fetch3 = {
    // ma'lumot turi → mavzu bo'yicha yuklash
    q: (s, D) =>
      s.ty.has('quiz') &&
      getJ(`/api?action=oyin&id=${s.id}-quiz`).then(r => {
        if (r?.items) D.q.push(...r.items);
      }),
    p: (s, D) =>
      s.ty.has('xotira') &&
      getJ(`/api?action=oyin&id=${s.id}-xotira`).then(r => {
        if (r?.pairs) D.p.push(...r.pairs);
      }),
    t: (s, D) =>
      s.ty.has('tasnif') &&
      getJ(`/api?action=oyin&id=${s.id}-tasnif`).then(r => {
        if (r?.items) D.t.push(r);
      }),
    w: (s, D) =>
      SOZ[s.fan] &&
      (O3.soz[s.fan]
        ? Promise.resolve(O3.soz[s.fan])
        : getJ(`/soz/${s.fan}.json`).then(r => {
            O3.soz[s.fan] = r || {};
            return O3.soz[s.fan];
          })
      ).then(m => {
        D.w.push(...(m[s.id] || []));
      }),
    o: (s, D) =>
      s.fan === 'xoh' &&
      env.api({ a: 'oyin3.ord', fan: s.fan, t: s.t }).then(r => {
        if (r?.sets) D.o.push(...r.sets);
      }),
  };
  async function load3() {
    // tanlangan mavzulardan zanjirga kerakli ma'lumot; savol yetmasa — shu fanning boshqa mavzularidan (fan banki) to'ldiriladi
    const need = new Set(O3.ch.map(c => T3i(c.k)[4])),
      D = { q: [], p: [], t: [], w: [], o: [], i: {} },
      jobs = [];
    for (const s of O3.cur)
      for (const n of need) {
        if (s.x) D[n].push(...(s.x[n] || []));
        else jobs.push(fetch3[n](s, D));
      }
    await Promise.all(jobs);
    const seen = new Set(),
      fresh = a => a.filter(x => !seen.has(x.q) && seen.add(x.q)); // bir xil savol ikki o'yinda takrorlanmasin
    D.q = shuf(fresh(D.q));
    D.p = shuf(D.p);
    D.w = shuf(D.w.filter(x => ok3word(x.w)));
    const nq = needOf('q'),
      bank =
        need.has('q') && D.q.length < nq && !O3.cur[0].x
          ? sets3().filter(s => s.fan === O3.cur[0].fan && s.ty.has('quiz') && !O3.cur.includes(s))
          : [];
    for (const s of bank) {
      if (D.q.length >= nq) break;
      const X = { q: [] };
      await fetch3.q(s, X);
      D.q.push(...shuf(fresh(X.q)));
    }
    return D;
  }
  // navbatdagi n ta element: o'yinlar bir-birining savolini takrorlamaydi (tugasa — boshidan)
  function take(D, k, n) {
    const a = D[k],
      out = [];
    for (let j = 0; a.length && j < n; j++) {
      const c = D.i[k] || 0;
      out.push(a[c % a.length]);
      D.i[k] = c + 1;
    }
    return out;
  }
  const ok3word = w => /^[a-zʻ‘’']{3,10}$/i.test(String(w || ''));

  function lastGet() {
    try {
      return JSON.parse(localStorage.getItem('o3_last') || 'null');
    } catch {
      return null;
    }
  }
  function lastSet() {
    try {
      localStorage.setItem(
        'o3_last',
        JSON.stringify({
          ids: O3.cur.map(s => s.id),
          ch: O3.ch,
          title: O3.cur.length > 1 ? O3.cur.length + ' mavzu aralash' : O3.cur[0].title,
        }),
      );
    } catch {
      /* xususiy oyna */
    }
  }
  const mkRun = live => ({
    ch: O3.ch.map(c => ({ ...c })),
    k: 0,
    res: [],
    ok: 0,
    all: 0,
    sc: 0,
    st: 0,
    pu: { ff: 1, x2: 1, sc: 1 },
    fan: O3.cur[0].fan,
    live,
    wr: [],
    ans: [],
    x: O3.cur[0].x ? O3.cur[0] : null,
  });
  const loading = () => {
    stg.innerHTML = '<div class="o3c o3pop" style="margin-top:20vh"><h2>Yuklanmoqda…</h2></div>';
  };
  function open3() {
    close3();
    playEl();
    stopAll();
    world();
    P3.classList.add('on');
    document.documentElement.classList.add('o3lock');
  }
  async function start3() {
    if (O3.cur[0]?.free) {
      // 24.11 APL-0010: sertifikat to'plamlari hammaga bepul — kunlik 3 ta chegara qo'llanmaydi
    } else if (env.authed()) {
      const r = await env.api({ a: 'web.play' });
      if (r && r.err === 'limit') return limitSheet();
      if (r?.ok) {
        O3.left = r.left;
        O3.prem = r.prem;
      }
    } else {
      if (guestUsed() >= 3) return limitSheet();
      guestUse();
    }
    const X = O3.cur[0].x ? O3.cur[0] : null;
    if (X?.opt?.les && X.on?.les) {
      close3();
      await X.on.les();
    }
    if (!X) lastSet();
    open3();
    loading();
    O3.run = mkRun();
    O3.run.D = await load3();
    const bx = X?.on?.bonus?.();
    if (bx) O3.run.pu.x2 += bx; // Abituriyent sandig'i: qo'shimcha «Ikki karra»
    next3();
  }
  function limitSheet() {
    sheet3(
      `<div class="o3in o3c">${XDm('oylayapti', 96)}<h2>Bugungi 3 ta bepul oʻyin tugadi</h2><p class="o3mu">Ertaga yana 3 ta. Premium bilan — cheksiz. Do‘stingiz xonasiga PIN bilan qo‘shilish bepul.</p><button class="o3b o3lg" data-o3prem>Premium olish</button></div>`,
    );
  }
  function next3() {
    const R = O3.run;
    if (!R) return;
    dots();
    const c = R.ch[R.k],
      t = T3i(c.k);
    world(t[0]);
    mascot('salom', 'Keyingisi: ' + t[2] + '!');
    stg.innerHTML = `<div class="o3c o3pop o3intro"><div class="o3mu o3w">Oʻyin ${R.k + 1} / ${R.ch.length} · ${c.n} savol</div><div class="o3big">${t[1]}</div><h1>${t[2]}</h1><p>${t[3]}</p><button class="o3b o3lg" data-o3now>Boshlash</button></div>`;
    later(() => play3(), 2200);
  }
  function play3() {
    stopAll();
    const R = O3.run;
    if (!R) return;
    const c = R.ch[R.k],
      D = R.D;
    const ext = window.O3Games?.[c.k],
      fn = ext ? (d, f, n) => ext(GX, d, f, n) : MECH3[c.k],
      enough = { q: D.q.length >= 3, p: D.p.length >= 3, t: D.t.length > 0, w: D.w.length > 0, o: D.o.length > 0 }[
        T3i(c.k)[4]
      ];
    if (!fn || !enough) {
      R.res.push(null);
      return R.live ? liveFin() : after3();
    }
    fn(D, (p, n) => done3(c.k, p, n), c.n);
  }
  function done3(k, p, n) {
    const R = O3.run;
    if (!R) return;
    stopAll();
    CURQ = null;
    puDraw();
    const pp = Math.max(0, Math.min(1, p || 0)),
      nn = Math.max(1, Math.min(30, n || 4)),
      ok = Math.round(pp * nn);
    R.res.push(pp);
    R.all += nn;
    if (R.live) return liveFin();
    if (R.x) R.x.on?.done?.(k, nn, ok, R.ans.splice(0));
    else if (env.authed()) env.api({ a: 'web.result', id: 'mix-' + k, fan: R.fan, n: nn, ok });
    after3();
  }
  function after3() {
    const R = O3.run;
    R.k++;
    if (R.k >= R.ch.length) return summary3();
    const last = R.res[R.res.length - 1],
      s = last == null ? null : stars(last);
    stg.innerHTML = `<div class="o3c o3pop o3intro">${s == null ? '<h2>Bu to‘plamda yetarli ma’lumot yo‘q — keyingisiga o‘tamiz</h2>' : `<div class="o3stars">${starRow(s)}</div><h2>${s >= 2 ? 'Ajoyib!' : 'Davom etamiz'}</h2>`}</div>`;
    mascot(s >= 2 ? 'golib' : 'togri');
    later(next3, 1300);
  }
  /* ---------- «Qayta tergov» (15.11, 12-poll 10): yakka o'yinda xato savollar papkaga tushadi va zanjir oxirida qaytadi; har savol ko'pi bilan 2 marta ---------- */
  function qtBump(fly) {
    const e = $o('#o3qt'),
      R = O3.run;
    if (!e) return;
    e.hidden = !R || R.live || !R.wr.length;
    e.querySelector('b').textContent = R?.wr.length || 0;
    if (fly && !e.hidden) {
      e.classList.remove('bump');
      void e.offsetWidth;
      e.classList.add('bump');
    }
  }
  function qt3() {
    const R = O3.run;
    R.qt = R.wr.filter(q => Array.isArray(q.o)).map(q => ({ q, n: 0, ok: 0 }));
    if (!R.qt.length) return summary3();
    world();
    dots();
    mascot('oylayapti', 'Ochiq ishlar bor');
    stg.innerHTML = `<div class="o3c o3pop o3intro o3qtin">${A.prop.folder('o3qtf')}<h1>Qayta tergov</h1><p>${R.qt.length} ta ish qayta koʻrib chiqiladi — toʻgʻri javob ishni yopadi</p><button class="o3b o3lg" data-o3qtgo>Boshlash</button></div>`;
    later(qtAsk, 2600);
  }
  function qtAsk() {
    stopAll();
    const R = O3.run;
    if (!R?.qt) return;
    const L = R.qt.filter(x => !x.ok && x.n < 2).sort((a, b) => a.n - b.n),
      it = L[0];
    if (!it) return summary3();
    const q = it.q,
      shut = R.qt.filter(x => x.ok).length;
    stg.innerHTML = `<div class="o3qtb">${A.prop.folder()}<span>Qayta tergov · ${shut} / ${R.qt.length} ish yopildi${it.n ? ' · oxirgi imkon' : ''}</span></div><div class="o3q">${h(q.q)}</div>${optsHtml(q)}`;
    stg.querySelectorAll('[data-o3o]').forEach(b => {
      b.onclick = () => {
        const j = +b.dataset.o3o;
        if (again(q, j)) return;
        mark(stg, q, j);
        const g = j === q.c;
        it.n++;
        CURQ = null;
        puDraw();
        if (g) {
          it.ok = 1;
          R.wr = R.wr.filter(x => x !== q);
          R.sc += 50;
          countUp($o('#o3sc'), R.sc);
        }
        stg.insertAdjacentHTML(
          'beforeend',
          `<div class="o3stamp ${g ? 'ok' : 'no'}">${g ? 'Ish yopildi' : it.n < 2 ? 'Ochiq qoldi' : 'Ish ochiq'}</div>`,
        );
        qtBump(0);
        mascot(g ? 'golib' : 'hechqisi', g ? '+50 ball' : 'Toʻgʻri javob belgilandi');
        later(qtAsk, g ? 1300 : 2200);
      };
    });
  }
  function summary3() {
    const R = O3.run;
    if (!R.live && !R.qt && R.wr.length) return qt3();
    const qd = R.qt?.length
      ? `<p class="o3mu o3w">Qayta tergov: ${R.qt.filter(x => x.ok).length} / ${R.qt.length} ish yopildi</p>`
      : '';
    const got = R.res.filter(x => x != null),
      avg = got.length ? got.reduce((a, b) => a + b, 0) / got.length : 0,
      s = stars(avg);
    world();
    dots();
    mascot(s >= 2 ? 'golib' : s ? 'togri' : 'hechqisi', s === 3 ? 'Mukammal!' : 'Yaxshi!');
    const X = R.x,
      wr = X
        ? R.wr
            .slice(0, 5)
            .map(
              (q, j) =>
                `<li><b>${h(q.q)}</b><span>${h(q.o?.[q.c] ?? '')}</span><button class="o3lk" data-o3ai="${j}">AI tushuntirsin</button></li>`,
            )
            .join('')
        : '';
    if (X) X.on?.end?.({ avg, ok: R.ok, all: R.all, wr: R.wr });
    const nx = X?.on?.next?.();
    stg.innerHTML =
      `<div class="o3c o3pop">${X ? `<div class="o3vst">${XDm('golib', 150)}${A.podium}</div>` : ''}<h1>Zanjir tugadi!</h1><div class="o3stars">${starRow(s)}</div>${qd}<ul class="o3res">${R.ch.map((c, j) => `<li><span class="o3ri">${T3i(c.k)[1]} ${T3i(c.k)[2]}</span><span>${R.res[j] == null ? '—' : '⭐'.repeat(stars(R.res[j])) || '·'}</span></li>`).join('')}</ul>` +
      `<div class="o3gain"><div>${R.sc}<small>ball</small></div><div>+${R.ok * 2}<small>XP</small></div><div>+${R.ok} 🪙<small>coin</small></div></div>${env.authed() ? '' : '<p class="o3mu o3w">Natija saqlanishi uchun kiring.</p>'}` +
      (wr ? `<ul class="o3wr">${wr}</ul>` : '') +
      `<div class="o3row"><button class="o3b wh" data-o3again>↻ Qayta</button>${X ? `${R.wr.length ? '<button class="o3b wh" data-o3wrp>Xatolarni oʻynash</button>' : ''}${X.opt?.ex ? '<button class="o3b wh" data-o3xe>Mini-imtihon</button>' : ''}${nx ? `<button class="o3b" data-o3nx>Keyingi: ${h(nx)}</button>` : '<button class="o3b" data-o3exit>Tayyor</button>'}` : '<button class="o3b" data-o3exit>Boshqa to‘plam</button>'}</div></div>`;
  }
  let XE = null;
  function exit3() {
    stopAll();
    const lv = O3.run?.live || O3.lv;
    if (!lv) XE = O3.run?.x || null;
    O3.run = null;
    O3.lv = null;
    CURQ = null;
    if (P3) {
      P3.classList.remove('on');
      $o('#o3mas').hidden = true;
    }
    document.documentElement.classList.remove('o3lock');
    if (lv) env.leave?.();
    else limLoad();
    XE?.on?.exit?.();
    XE = null;
  }

  /* ---------- jonli zanjir xonasi — o'yinchi (holat: live.state; qoidalar: src/zanjir.mjs) ---------- */
  const rankOf = s => {
    const i = (s.board || []).findIndex(r => r.n === s.me?.n && r.s === s.me?.s);
    return i < 0 ? (s.board || []).length : i + 1;
  };
  const accOf = m => (m && m.ok + m.no ? Math.round((m.ok * 100) / (m.ok + m.no)) : 0);
  // javoblar navbat bilan yuboriladi (bir o'yinchining ikki so'rovi bir-birini bosib ketmasin); ball faqat navbat bo'shaganda serverdan olinadi
  function liveHit(ok, q) {
    const L = O3.run.live,
      st = L.st;
    L.n++;
    L.q = L.q
      .then(() =>
        env.api({
          a: 'live.hit',
          code: L.code,
          pid: L.pid,
          st,
          ok: ok ? 1 : 0,
          q: ok ? '' : String(q || CURQ?.q || '').slice(0, 160),
        }),
      )
      .then(r => {
        L.n--;
        const R = O3.run;
        if (r?.ok && R?.live === L && !L.n) {
          R.sc = r.s;
          R.pu = r.pu;
          puDraw();
          countUp($o('#o3sc'), R.sc);
        }
      })
      .catch(() => {
        L.n--;
      });
  }
  function lvScreen(html, mood) {
    stopAll();
    world();
    const m = $o('#o3mas');
    if (m) m.hidden = true;
    stg.innerHTML = `<div class="o3c o3pop o3intro">${A.per(O3.lv?.n || 'Siz', mood || 'salom', 120, 1)}${html}</div>`;
  }
  function liveFin() {
    const L = O3.run.live;
    L.q = L.q.then(() => env.api({ a: 'live.fin', code: L.code, pid: L.pid, st: L.st })).catch(() => {});
    lvScreen('<h2>Tugatdingiz</h2><p>Boshqalar tugatmoqda — reyting hozir chiqadi.</p>', 'golib');
  }
  async function lvStage(s, L) {
    if (!O3.list) O3.list = (await getJ('/api?action=oyinlar&k=3'))?.list || [];
    for (const id of s.sets)
      if (/^ap-/.test(id) && !O3.xs.some(x => x.id === id)) {
        const x = await window.O3X?.(id);
        if (x) O3.xs.push(x);
      }
    O3.cur = sets3().filter(x => s.sets.includes(x.id));
    O3.ch = chN(s.chain);
    if (!O3.cur.length) return lvScreen('<h2>To‘plam topilmadi</h2>', 'hechqisi');
    if (O3.run?.live?.code !== L.code) {
      O3.run = mkRun({ code: L.code, pid: L.pid, q: Promise.resolve(), n: 0 });
      O3.run.D = await load3();
    }
    const R = O3.run;
    if (O3.lv?.key !== 'play:' + s.st) return; // yuklanguncha bosqich almashgan
    R.k = s.st;
    R.live.st = s.st;
    R.sc = s.me?.s || 0;
    R.st = s.me?.st || 0;
    R.pu = s.me?.pu || R.pu;
    if (s.me?.d) return lvScreen('<h2>Bu oʻyinni tugatgansiz</h2><p>Reyting hozir chiqadi.</p>', 'golib');
    next3();
  }
  const lvHead = (s, r) => `<div class="o3bigr">${r}-oʻrin</div><p>${s.me?.s || 0} ball · aniqlik ${accOf(s.me)}%</p>`;
  function lvGap(s, X, r) {
    // oraliq reyting: 1 daqiqa, keyingi o'yin o'zi ochiladi
    const nx = T3i(s.chain[s.st + 1]?.k);
    lvScreen(
      `${lvHead(s, r)}<h2>Keyingi: ${nx ? nx[2] : ''}</h2><p><b id="o3cd"></b> soniyadan keyin o‘zi ochiladi</p>`,
      r < 4 ? 'golib' : 'salom',
    );
    const cd = () => {
      const e = $o('#o3cd');
      if (e) e.textContent = Math.max(0, Math.ceil((X.end - Date.now()) / 1000));
    };
    cd();
    tick(cd, 500);
  }
  function live3(s, L) {
    // har so'rovda chaqiriladi; ekran faqat bosqich o'zgarganda almashadi (bitta kod — butun zanjir)
    playEl();
    if (O3.lv?.code !== L.code) O3.lv = { code: L.code, key: '' };
    const X = O3.lv,
      key = s.ph + ':' + s.st,
      r = rankOf(s),
      rk = $o('#o3rk');
    X.n = s.me?.n || X.n;
    if (rk && s.me) {
      rk.hidden = s.ph === 'lobby';
      rk.textContent = r + '-oʻrin';
    }
    if (s.ph === 'gap') X.end = Date.now() + s.left;
    if (X.key === key) return;
    X.key = key;
    if (s.ph === 'play') {
      open3();
      loading();
      return lvStage(s, L);
    }
    document.documentElement.classList.add('o3lock');
    countUp($o('#o3sc'), s.me?.s || 0);
    if (s.ph === 'lobby')
      return lvScreen(
        `<h2>Qo‘shildingiz</h2><p>Ustoz boshlashini kuting. Kod qayta so‘ralmaydi — hamma oʻyin shu yerda ochiladi.</p><p class="o3mu o3w">${(s.board || []).length} ishtirokchi · ${s.chain.length} oʻyin</p>`,
      );
    if (s.ph === 'gap') return lvGap(s, X, r);
    lvScreen(`${lvHead(s, r)}<button class="o3b o3lg" data-o3exit>Tayyor</button>`, r < 4 ? 'golib' : 'togri');
  }

  /* ---------- mexanikalar: fn(D, fin(p, n), n — savol soni); modullar shu imzoda, oldida X (GX) bilan ---------- */
  const optsHtml = q => {
    CURQ = q;
    puDraw();
    return `<div class="o3opts">${q.o.map((o, j) => `<button class="o3op o3k${j % 4}" data-o3o="${j}" style="--i:${j}"><i class="o3shp o3shp${j % 4}"></i>${h(o)}</button>`).join('')}</div>`;
  };
  function mark(el, q, j) {
    el.querySelectorAll('.o3op').forEach((x, n) => {
      x.disabled = true;
      x.classList.add(n === q.c ? 'ok' : n === j ? 'no' : 'fade');
    });
  }
  function mini(el, D, cb) {
    // Blooket o'yinlari uchun «yoqilg'i» — bitta savol
    const q = take(D, 'q', 1)[0];
    el.innerHTML = `<div class="o3q sm">${h(q.q)}</div>${optsHtml(q)}`;
    el.querySelectorAll('[data-o3o]').forEach(b => {
      b.onclick = () => {
        const j = +b.dataset.o3o,
          g = j === q.c;
        if (again(q, j)) return;
        mark(el, q, j);
        hit(g, q.q);
        later(() => cb(g), 650);
      };
    });
  }
  function gQuiz(D, fin, n) {
    const qs = take(D, 'q', n);
    let i = 0,
      ok = 0;
    const show = () => {
      const q = qs[i];
      let left = 15;
      stg.innerHTML = `<div class="o3q">${h(q.q)}</div><div class="o3tmr"><i id="o3tb" style="width:100%"></i></div><div class="o3vst">${XDm('oylayapti', 120, 1)}${A.podium}</div>${optsHtml(q)}`;
      const pickA = j => {
        if (again(q, j)) return;
        stopAll();
        mark(stg, q, j);
        const g = j === q.c;
        if (g) ok++;
        hit(g, q.q);
        later(() => {
          i++;
          i < qs.length ? show() : fin(ok / qs.length, qs.length);
        }, 900);
      };
      tick(() => {
        left--;
        const b = $o('#o3tb');
        if (b) b.style.width = (left / 15) * 100 + '%';
        if (left <= 0) pickA(-1);
      }, 1000);
      stg.querySelectorAll('[data-o3o]').forEach(b => {
        b.onclick = () => pickA(+b.dataset.o3o);
      });
    };
    show();
  }
  function gBal(D, fin, n) {
    // Sharlar: javoblar yozilgan vagonlar o'tadi — to'g'ri vagon Doysecha tagiga kelganda yuk tashlanadi (Space ham)
    const qs = take(D, 'q', n);
    let i = 0,
      ok = 0;
    const show = () => {
      const q = qs[i],
        ord = shuf(q.o.map((_, j) => j));
      let fall = false,
        over = false,
        left = 30;
      stg.innerHTML =
        `<div class="o3q sm">${h(q.q)}</div><div class="o3tmr"><i id="o3tb" style="width:100%"></i></div><div class="o3rail" id="o3rail"><i class="o3aim"></i><div class="o3drp" id="o3drp">${A.bunch(Math.min(5, O3.run.st + 1))}${XDm('oylayapti', 84, 1)}</div><i class="o3crt" id="o3crt"></i>${i ? '' : '<div class="o3hintx">To‘g‘ri vagon tagingizga kelganda bosing</div>'}` +
        `<div class="o3trn" id="o3trn">${A.loco}${ord.map((j, m) => `<div class="o3cart" data-o3o="${j}" style="--c:${A.pal[m % 5]}">${h(q.o[j])}</div>`).join('')}</div><button class="o3tap" id="o3tap" aria-label="Yukni tashlash"></button></div>`;
      CURQ = q;
      puDraw();
      const rail = $o('#o3rail'),
        crt = $o('#o3crt'),
        trn = $o('#o3trn'),
        W = rail.clientWidth || 360,
        tw = trn.offsetWidth || 800;
      const an = trn.animate?.([{ transform: `translateX(${W}px)` }, { transform: `translateX(${-tw}px)` }], {
        duration: ((W + tw) / (W > 700 ? 210 : 140)) * 1000,
        iterations: Infinity,
        iterationStart: 0.12,
      });
      const home = () => {
        const d = $o('#o3drp');
        for (const a of crt.getAnimations?.() || []) a.cancel();
        crt.style.top = d.offsetTop + d.offsetHeight - 6 + 'px';
        crt.style.opacity = 1;
        fall = false;
      };
      home();
      const end = (g, el) => {
        if (over) return;
        over = true;
        stopAll();
        an?.pause();
        if (g) ok++;
        el?.classList.add(g ? 'ok' : 'no');
        if (!g) $o(`.o3cart[data-o3o="${q.c}"]`)?.classList.add('ok');
        hit(g, q.q);
        later(
          () => {
            i++;
            i < qs.length ? show() : fin(ok / qs.length, qs.length);
          },
          g ? 1100 : 2400,
        );
      };
      const drop = () => {
        if (over || fall) return;
        fall = true;
        $o('.o3hintx')?.remove();
        const r0 = rail.getBoundingClientRect(),
          y1 = trn.getBoundingClientRect().top - r0.top - 20;
        crt.animate([{ top: crt.offsetTop + 'px' }, { top: y1 + 'px', transform: 'rotate(18deg)' }], {
          duration: 330,
          easing: 'cubic-bezier(.5,0,1,.6)',
          fill: 'forwards',
        }).onfinish = () => {
          const cx = r0.left + r0.width / 2,
            el = $$o('.o3cart[data-o3o]').find(e => {
              const r = e.getBoundingClientRect();
              return cx > r.left + 6 && cx < r.right - 6 && !e.classList.contains('off');
            });
          if (!el) {
            crt.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(40px) rotate(60deg)' }], {
              duration: 260,
              fill: 'forwards',
            }).onfinish = home;
            return mascot('oylayapti', 'Vagonga tushmadi — qayta tashlang');
          }
          const j = +el.dataset.o3o;
          if (again(q, j)) return home();
          crt.style.opacity = 0;
          end(j === q.c, el);
        };
      };
      $o('#o3tap').onclick = drop;
      document.onkeydown = e => {
        if (e.code === 'Space') {
          e.preventDefault();
          drop();
        }
      };
      tick(() => {
        left--;
        const b = $o('#o3tb');
        if (b) b.style.width = (left / 30) * 100 + '%';
        if (left <= 0) end(false);
      }, 1000);
    };
    show();
  }
  // Dvigatel ichida faqat Viktorina (Sud zali ham shu) va Sharlar; qolgan 17 o'yin — modullarda (oyin4g_*.js → window.O3Games)
  const MECH3 = { quiz: gQuiz, court: gQuiz, bal: gBal };

  // O'yin modullari (oyin4g_*.js → window.O3Games[kalit](X, D, fin, n)) shu to'plam orqali dvigatelga ulanadi: o'z sahnasini chizadi, hisob va taymerlar umumiy
  const graph = w =>
    String(w)
      .toUpperCase()
      .replace(/[ʻ’'`]/g, '‘')
      .match(/[OG]‘|[A-Z]/g) || []; // O‘ va G‘ — bitta harf
  const GX = {
    get stg() {
      return stg;
    },
    h,
    shuf,
    rnd,
    take,
    graph,
    hit,
    mini,
    optsHtml,
    mark,
    again,
    later,
    tick,
    mascot,
    XDm,
    A,
    lite: LITE,
    per: (m, z, l) => A.per(O3.lv?.n || 'Siz', m, z, l),
    solo: () => !O3.run?.live,
    streak: () => O3.run?.st || 0,
    key: f => {
      document.onkeydown = f;
    },
    setQ: q => {
      CURQ = q;
      puDraw();
    },
    bonus: d => {
      const R = O3.run;
      if (!R || R.live || !d) return;
      R.sc += d;
      countUp($o('#o3sc'), R.sc);
    },
  }; // qo'shimcha ball faqat yakkada (jonlida ball serverda)

  /* ---------- bosishlar ---------- */
  const ACT3 = {
    o3close: () => close3(),
    o3ck: v => {
      O3.sel.has(v) ? O3.sel.delete(v) : O3.sel.add(v);
      env.rerender();
    },
    o3set: v => setPage3([v]),
    o3fan: v => {
      O3.fan = v;
      env.rerender();
    },
    o3selclr: () => {
      O3.sel.clear();
      env.rerender();
    },
    o3selgo: () => setPage3([...O3.sel]),
    o3pre: v => {
      O3.ch = chN(PRE3[v]).filter(c => avail3(T3i(c.k)));
      pick3();
    },
    o3tl: v => {
      const n = O3.ch.findIndex(c => c.k === v);
      if (n >= 0) O3.ch.splice(n, 1);
      else O3.ch.push({ k: v, n: T3i(v)[5] });
      pick3();
    }, // 24-poll 1: cheklov yo'q
    o3n: v => {
      const [i, d] = v.split(',').map(Number),
        c = O3.ch[i];
      if (c) c.n = Math.max(1, Math.min(30, c.n + d));
      pick3();
    }, // 24-poll 17: har o'yinga alohida savol soni
    o3all: () => {
      for (const t of T3) if (avail3(t) && !O3.ch.some(c => c.k === t[0])) O3.ch.push({ k: t[0], n: t[5] });
      pick3();
    },
    o3clr: () => {
      O3.ch = [];
      pick3();
    },
    o3go: () => start3(),
    o3jn: () => {
      if (env.needLogin()) {
        close3();
        return env.login();
      }
      O3.jn = !O3.jn;
      pick3();
    },
    o3gr: v => {
      O3.gr = v;
      pick3();
    },
    o3tm: v => {
      O3.tm = +v;
      pick3();
    },
    o3open: () => {
      if (!O3.ch.length) return;
      close3();
      env.host({
        sets: O3.cur.map(s => s.id),
        chain: O3.ch.map(c => ({ ...c })),
        teams: O3.tm,
        gr: O3.gr,
        title: O3.cur[0].title,
      });
    },
    o3xe: () => {
      const X = O3.run?.x;
      XE = null;
      stopAll();
      O3.run = null;
      P3.classList.remove('on');
      $o('#o3mas').hidden = true;
      document.documentElement.classList.remove('o3lock');
      X?.on?.ex?.();
    },
    o3wrp: () => {
      const R = O3.run,
        X = R?.x;
      if (!X) return;
      const w = R.wr.concat(X.x.q.filter(q => !R.wr.includes(q))).slice(0, Math.max(3, R.wr.length)); // 3 tadan kam bo'lsa to'plamning boshqa savollari bilan to'ldiriladi
      XE = null;
      stopAll();
      O3.run = null;
      O3.cur = [{ ...X, x: { ...X.x, q: w }, opt: null }];
      O3.ch = [{ k: 'quiz', n: w.length }];
      start3();
    },
    o3nx: () => {
      const X = O3.run?.x;
      exit3();
      X?.on?.go?.();
    },
    o3ai: v => {
      const R = O3.run;
      R?.x?.on?.ai?.(R.wr[+v]);
    },
    o3pu: v => pu3(v),
    o3prem: () => {
      close3();
      env.premium();
    },
    o3now: () => play3(),
    o3qtgo: () => qtAsk(),
    o3again: () => {
      O3.ch = O3.run.ch.slice();
      exit3();
      start3();
    },
    o3exit: () => exit3(),
    o3cont: () => {
      const l = lastGet();
      if (!l) return;
      O3.cur = sets3().filter(s => l.ids.includes(s.id));
      O3.ch = chN(l.ch).filter(c => avail3(T3i(c.k)));
      if (O3.cur.length && O3.ch.length) start3();
    },
    o3pin: () =>
      sheet3(
        '<div class="o3in o3c"><h2>🔢 PIN bilan kirish</h2><p class="o3mu">Ustoz yoki do‘stingiz ekranidagi kod (jonli oʻyin — 6 raqam, seminar — 5 belgi).</p><input id="o3pinIn" class="o3pinin" maxlength="6" autocomplete="off" placeholder="••••••" aria-label="Kod"><div class="o3row"><button class="o3b o3lg nv" data-o3join>Kirish</button></div></div>',
      ),
    o3join: () => {
      const v = ($o('#o3pinIn')?.value || '').trim();
      if (v.length < 5) return $o('#o3pinIn')?.classList.add('o3shake');
      close3();
      env.join(v);
    },
  };

  const SEL3 = Object.keys(ACT3)
    .map(k => `[data-${k}]`)
    .join(',');
  document.addEventListener('click', e => {
    const b = e.target.closest(SEL3);
    if (!b) return;
    for (const k of Object.keys(ACT3)) if (k in b.dataset) return ACT3[k](b.dataset[k]);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') close3();
    if (e.key === 'Enter' && $o('#o3pinIn') && $o('#o3ov.on')) $o('[data-o3join]')?.click();
  });
  // jonli(gr): boshqa sahifadagi «Jonli o'yin» tugmasi — zanjir paneli Jonli qatori ochiq va guruh tanlangan holda chiqadi
  // tashqi to'plam: { id:'ap-…', fan, t, title, ty:Set, n, x:{q,p,t,w,o}, opt:{les,ex}, on:{les,ex,done,end,exit,ai} } → darhol zanjir paneli
  function ext3(set) {
    O3.xs = O3.xs.filter(x => x.id !== set.id).concat(set);
    O3.cur = [set];
    O3.ch = [];
    pick3();
  }
  return {
    ext: ext3,
    page: page3,
    live: live3,
    name: k => T3i(k)?.[2] || k,
    kinds: () => T3, // kinds — Ustoz studiyasi (studiya.js): [kalit, ikonka, nom, izoh, kerakli tur, savol soni]
    jonli: gr => {
      O3.gr = String(gr || '');
      O3.jn = 1;
      env.rerender();
    },
  };
};
