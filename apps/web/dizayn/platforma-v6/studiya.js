/* ---------- 14.11.2026: USTOZ PANELI (24 + 12 + 12-poll; v208 — egasi «V1 yaxshi edi»: birinchi studiya ko'rinishi qaytdi).
   #/ustoz: sahna (navbatdagi dars) → Darslarim → Natijalar → Guruhlar → Kutubxona; #/ustoz/dars/<id> — tasma muharriri; #/ustoz/xona/<g-104|c-id> — guruh xonasi.
   Dars guruhga BOG'LANMAGAN: xohlagancha dars, har birini istalgan kuni qayta o'tkazasiz; kim kod bilan kirsa — o'sha qatnashadi.
   Guruh belgisi — faqat yorliq (Natijalarda filtr). Har o'tkazish — alohida natija (web.dars.runs); vazifa — shu darsda qatnashganlarga.
   #/ustoz/efir/<id> — doska (dars paytidagi to'liq ekran). Server: src/dars.mjs. Dvigatellar eski: zanjir xonasi va nazorat xonasi
   (web.live.new), klassik seminar (sem8), guruh vazifasi (web.gt.new / web.cls.task.new), guruh xabari (bc.*), taklif (grp.link).
   Klasslar «stu-» prefiksi bilan (saytning .cnt/.nm/.wh kabi eski klasslari bilan to'qnashmasin); «oʻyin» U+02BB bilan — build «mashq»ga almashtirmaydi. ---------- */
{
  const A = window.O3Art,
    DAY = 864e5;
  const I = (d, s = 20) => ic2(d, s);
  const IC = {
    play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    zanjir: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
    kazus: '<path d="M12 3v18M5 21h14M4 7h16M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0z"/>',
    metod:
      '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c0-3.5 2.7-6 6-6s6 2.5 6 6M15 14.5c3 0 6 1.8 6 5.5"/>',
    sorov: '<path d="M4 5h16v11H9l-5 4z"/><path d="M9 9h6M9 12h3"/>',
    nazorat: '<path d="M9 4h6v3H9zM6 6h12v15H6z"/><path d="M9 12l2 2 4-4"/>',
    video: '<rect x="3" y="5" width="14" height="14" rx="2"/><path d="m17 10 4-2v8l-4-2"/>',
    notes: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
    uy: '<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>',
    sem: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    ai: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
    tpl: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 10h18M9 10v10"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    door: '<path d="M5 21V4h10v17M3 21h18M12 12h.01"/>',
    uyb: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
    csv: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  }; // 15.11: javob turlari ikonkalari taqdim.js dan (STU15.IC)
  const TUR = {
    zanjir: ['Oʻyin', 'savol'],
    sorov: ['Soʻrov', 'savol'],
    nazorat: ['Nazorat', 'savol'],
    kazus: ['Kazus', 'daq'],
    metod: ['Metodika', 'daq'],
    video: ['Video', 'daq'],
    notes: ['Notes', 'daq'],
    uy: ['Vazifa', 'savol'],
    sem: ['Seminar', ''],
    taqdim: ['Taqdimot', 'daq'],
    ochiq: ['Ochiq javob', 'daq'],
    ovoz: ['Soʻrovnoma', 'daq'],
    bulut: ['Soʻz buluti', 'daq'],
    belgi: ['Belgilash', 'daq'],
    jadval: ['Jadval', 'daq'],
  };
  const LIM = {
    zanjir: [1, 30],
    sorov: [1, 10],
    nazorat: [10, 10],
    kazus: [3, 40],
    metod: [3, 60],
    video: [1, 60],
    notes: [3, 40],
    uy: [1, 30],
    sem: [1, 1],
    taqdim: [3, 60],
    ochiq: [1, 20],
    ovoz: [1, 10],
    bulut: [1, 10],
    belgi: [1, 15],
    jadval: [1, 15],
  };
  const ANS = ['taqdim', 'ochiq', 'ovoz', 'bulut', 'belgi', 'jadval']; // taqdim.js tahrirlaydi va doskada chizadi
  const QA = ['zanjir', 'sorov']; // ketma-ket savol-javob bosqichlari — bitta zanjir xonasi
  const ERR = {
    busy: 'Bu guruhda seminar ochiq. Avval uni yakunlang.',
    role: 'Bu guruh sizga biriktirilmagan.',
    type: 'Bu mavzuda savollar yetarli emas.',
    slow: 'Juda koʻp urinish. Birozdan keyin.',
    max: 'Chegaraga yetdi.',
    month: 'Bu oygi AI limiti tugadi.',
    budget: 'AI byudjeti bu oy uchun tugadi.',
    limit: 'AI: biroz kuting.',
    off: 'AI hozircha oʻchiq.',
    goal: 'Maqsadni toʻliqroq yozing.',
    id: 'Topilmadi.',
    until: 'Muddat notoʻgʻri.',
    gid: 'Bu mavzuda vazifa uchun mashq topilmadi.',
    lim: 'Sinflar soni chegaraga yetdi.',
    nom: 'Sinf nomi kamida 3 harf.',
    noust: 'Ustoz maqomi kerak.',
    auth: 'Qayta kiring.',
    noadmin: 'Telegram akkauntingiz ulanmagan.',
  };
  let DR = null,
    DRL = 0,
    RUNS = null,
    RUL = 0,
    RM = {},
    SHELF = 0,
    STAB = 0,
    SHALL = 0,
    EF = null,
    SVT = 0,
    TKT = 0,
    QK = {},
    SELL = null,
    RVIEW = 'd',
    RTAG = '',
    VIDS = null,
    VIDL = 0,
    DRAWN = 0,
    MKB = 0,
    SQ = '',
    SF = '';

  const sg = (t, name, n, x) => ({ t, name, n, ...x });
  const TPL = {
    toliq: () => [
      sg('sorov', 'Isitish', 3),
      sg('zanjir', 'Viktorina', 10, { k: 'quiz' }),
      sg('zanjir', 'Sharlar', 8, { k: 'bal' }),
      sg('kazus', 'Kazus muhokamasi', 12),
      sg('zanjir', 'Sud zali', 8, { k: 'court' }),
      sg('sorov', 'Chiqish chiptasi', 3),
      sg('uy', 'Uyga vazifa', 10),
    ],
    maruza: () => [
      sg('notes', 'Qoidalar', 10),
      sg('video', 'Video', 15),
      sg('sorov', 'Tekshiruv', 3),
      sg('kazus', 'Kazus', 12),
      sg('sorov', 'Chiqish chiptasi', 3),
    ],
    nazorat: () => [sg('sorov', 'Isitish', 3), sg('nazorat', 'Nazorat testi', 10), sg('kazus', 'Kazus', 12)],
    klassik: () => [sg('sem', 'Klassik seminar', 1), sg('uy', 'Seminar vazifasi', 10)],
  };
  // 09.12 (12-poll): O'yinli dars o'yinlari mavzu bazasidan tuziladi (AI yo'q): avto — har safar boshqa; to'plam; ustoz 3/5/7 tanlaydi
  const PRE = {
    Avto: 0,
    Klassik: ['quiz', 'mill', 'court', 'byuro', 'dalil', 'kodeks', 'norma'],
    Qiziqarli: ['race', 'bal', 'fish', 'gold', 'tower', 'plane', 'mole'],
    Tezkor: ['quiz', 'mole', 'plane', 'race', 'surv', 'bal', 'gold'],
  };
  const shuf = a =>
    a
      .map(x => [Math.random(), x])
      .sort((p, q) => p[0] - q[0])
      .map(x => x[1]);
  const games = (set, n, pre = 'Avto') => {
    const ok = kinds()
        .filter(t => t[4] === 'q' && (!set || kindOk(set, t[0])))
        .map(t => t[0]),
      own = (PRE[pre] || []).filter(k => ok.includes(k)),
      // avto: birinchisi Viktorina (tanish boshlanish), qolgani aralash, takrorsiz
      L = own.length
        ? [...own, ...shuf(ok.filter(k => !own.includes(k)))]
        : ['quiz', ...shuf(ok.filter(k => k !== 'quiz'))];
    return L.slice(0, n).map(k => sg('zanjir', GN(k)?.[2] || k, k === 'quiz' ? 10 : 8, { k }));
  };
  const toliqN = (set, n, pre, G = games(set, n, pre)) => {
    return [
      sg('sorov', 'Isitish', 3),
      ...G.slice(0, 2),
      sg('kazus', 'Kazus muhokamasi', 12),
      ...G.slice(2),
      sg('sorov', 'Chiqish chiptasi', 3),
      sg('uy', 'Uyga vazifa', 10),
    ];
  };
  const minOf = s =>
    ['zanjir', 'sorov', 'nazorat'].includes(s.t) ? Math.ceil(s.n * 0.8) : s.t === 'uy' ? 0 : s.t === 'sem' ? 80 : s.n;
  const total = l => l.sg.reduce((a, s) => a + minOf(s), 0);
  const lesOf = id => DR?.les?.find(l => l.id === id);
  // tanlangan dars: obyekt (yangisi id siz ham tanlanadi), sahifa yangilansa — localStorage dagi id
  const cur = () => {
    if (SELL && DR?.les?.includes(SELL)) return SELL;
    SELL = DR?.les?.find(l => l.id === sget('stu_l')) || DR?.les?.[0] || null;
    return SELL;
  };
  const pick = l => {
    SELL = l;
    if (l?.id) sset('stu_l', l.id);
  };
  const clsAll = () => [
    ...grps8().map(g => ({ id: `g:${g}`, nom: `${g}-guruh`, tag: String(g), uni: 1, fan: '' })),
    ...(US7?.cls || [])
      .filter(c => c.on)
      .map(c => ({ id: `c:${c.id}`, nom: c.nom, tag: c.nom, fan: c.fan, kod: c.kod })),
  ];
  const clsOf = id => clsAll().find(c => c.id === id);
  const urlC = id => id.replace(':', '-'),
    idC = u => String(u || '').replace('-', ':');
  const kinds = () => window.O3S?.kinds?.() || [];
  const kindOk = (set, k) => {
    const t = kinds().find(x => x[0] === k),
      tp = TPK[set];
    if (!t) return false;
    if (!tp) return t[4] === 'q';
    const ty = new Set(tp.games.map(g => g.type));
    return t[4] === 'q'
      ? ty.has('quiz')
      : t[4] === 'p'
        ? ty.has('xotira')
        : t[4] === 't'
          ? ty.has('tasnif')
          : t[4] === 'w'
            ? ['jh', 'dhn'].includes(tp.fan)
            : tp.fan === 'xoh';
  };
  const fit = (set, L) =>
    L.map(s => (s.t === 'zanjir' && set && !kindOk(set, s.k) ? { ...s, k: 'quiz', name: 'Viktorina' } : s));
  const quizOf = set => (TPK[set]?.games || []).find(g => g.type === 'quiz')?.id || '';
  const redraw = () => {
    const y = scrollY,
      d = document.querySelector('.xn-d'),
      z = d?.scrollTop;
    route();
    scrollTo(0, y);
    const n = document.querySelector('.xn-d');
    if (d && n?.dataset.k === d.dataset.k) n.scrollTop = z;
  };
  const on = re => re.test(location.hash);
  const setN = set => TPK[set]?.title || '';
  const dt = ts => {
    const d = new Date(ts);
    return `${d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })} ${d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
  };

  function drLoad(n = 0) {
    if ((DRL && !n) || guest || !SES) return;
    DRL = 1;
    api({ a: 'web.dars.list', token: SES }).then(r => {
      if (r.err === 'net' && n < 2) return setTimeout(drLoad, 1200, n + 1);
      DR = r.ok ? r : { les: [], err: r.err };
      DRL = 0;
      if (on(/^#\/ustoz/)) route();
    });
  }
  function ruLoad() {
    if (RUL || RUNS) return;
    RUL = 1;
    api({ a: 'web.dars.runs', token: SES }).then(r => {
      RUNS = r.ok ? r.runs : [];
      RUL = 0;
      if (on(/^#\/ustoz\/?$/)) redraw();
    });
  }
  function rmLoad(c, force) {
    if (RM[c]?.ld) return;
    RM[c] = { ld: 1 };
    api({ a: 'web.dars.room', token: SES, c, ...(force ? { force: 1 } : {}) }).then(r => {
      RM[c] = r.ok ? r.room : { err: r.err || 'net' };
      RM[c].rows?.forEach((x, i) => {
        x.n ??= i + 1;
      }); /* 16.11: chiqarish — sinfdagi tartib raqami (server tg bermaydi) */
      if (on(/^#\/ustoz\/xona/)) redraw();
    });
  }
  function vidLoad() {
    if (VIDS || VIDL) return;
    VIDL = 1;
    fetch('/api?action=video')
      .then(r => r.json())
      .then(x => {
        VIDS = x.v || {};
        if (on(/^#\/ustoz/)) redraw();
      })
      .catch(() => {
        VIDS = {};
      });
  }
  // metodika.json va notes birinchi marta kechroq keladi (mkLoad/knLoad faqat o'z sahifasini qayta chizadi) — kelguncha 0,7 s da qayta chizamiz
  function wait(k, ready, re) {
    if (!ready() && !wait[k])
      wait[k] = setTimeout(() => {
        wait[k] = 0;
        if (on(re)) redraw();
      }, 700);
  }
  const mkWait = re => {
    mkLoad();
    wait('mk', () => MK, re);
  };
  const knWait = (set, re) => {
    knLoad(set);
    wait(`kn${set}`, () => KN3[set] && !KN3[set].l, re);
  };
  // saqlash: tahrirdan 0,5 s keyin; javobdan faqat id olinadi — kutish paytidagi tahrirlar yo'qolmasin
  const save = l =>
    api({ a: 'web.dars.save', token: SES, les: l }).then(r => {
      if (!r.ok) {
        toast(ERR[r.err] || 'Saqlanmadi.');
        return null;
      }
      if (!l.id) {
        l.id = r.les.id;
        if (SELL === l) sset('stu_l', l.id);
      }
      return l;
    });
  const touch = l => {
    clearTimeout(SVT);
    SVT = setTimeout(() => save(l), 500);
  };
  // yangi dars: mavzu → tayyor tasma (tpl — Kutubxonadagi ssenariy), keyin muharrir ochiladi
  // 09.12: bo'sh bosqich bo'lmasin — kazus matni Doyse kazusidan yoki mavzu savollaridan; videosi/qoidasi yo'q mavzuda o'sha bosqich tushib qoladi
  async function real(set, L) {
    const gid = quizOf(set),
      get = u =>
        fetch(u)
          .then(r => r.json())
          .catch(() => ({}));
    const [q, v] = await Promise.all([
      gid ? get(`/api?action=oyin&id=${encodeURIComponent(gid)}`) : {},
      VIDS || !L.some(s => s.t === 'video') ? { v: VIDS || {} } : get('/api?action=video'),
    ]);
    const kz = Object.entries(KZ3).find(([, k]) => `${k.fan}-${k.t}` === set),
      txt = yqKazus(q.items);
    return L.map(s =>
      s.t !== 'kazus' || s.ref || s.txt
        ? s
        : kz
          ? { ...s, ref: kz[0], name: kz[1].title.slice(0, 60) }
          : txt
            ? { ...s, txt }
            : null,
    ).filter(
      s =>
        s &&
        (s.t !== 'video' || s.yt || v.v?.[set]?.yt || VD3[set]) &&
        (s.t !== 'notes' || knRules(q.items || []).length),
    );
  }
  async function mk(set, tpl = 'toliq', n, pre, G) {
    if (MKB) return;
    MKB = 1;
    const sgs = await real(set, n ? toliqN(set, +n, pre, G) : fit(set, TPL[tpl]()));
    MKB = 0;
    const l = {
      nm: setN(set).slice(0, 80) || 'Dars',
      set,
      fanN: fans7().find(f => f.id === TPK[set]?.fan)?.n || '',
      tags: [],
      sg: sgs,
    };
    DR.les.unshift(l);
    pick(l);
    closeAll();
    return save(l).then(x => {
      if (x) location.hash = `#/ustoz/dars/${x.id}`;
      return x;
    });
  }

  /* ----- bo'laklar ----- */
  const pre = c =>
    String(c || '')
      .split(' ')
      .filter(Boolean)
      .map(x => `stu-${x}`)
      .join(' ');
  const B = (cls, attr, h) => `<button class="stu-b ${pre(cls)}" ${attr}>${h}</button>`;
  const act = (a, v) => `data-stu="${a}"${v == null ? '' : ` data-v="${esc(v)}"`}`;
  const chip = (h, c = '') => `<span class="stu-chip ${pre(c)}">${h}</span>`;
  const tab = (h, s, attr) => `<button class="stu-tab${s ? ' stu-on' : ''}" ${attr}>${h}</button>`;
  const M = h => mdl(`<div class="stum">${h}</div>`);
  const bar = v => `<span class="stu-bar"><i style="width:${v}%;background:${ring(v)}"></i></span>`;
  // o'yin dunyosi kichik nusxasi (O3Art.bg — o'yin ekrani va doska bilan bir xil sahna); still — animatsiya to'xtagan (galereyada hover'da yuradi)
  const wt = (k, still) =>
    `<div class="stu-wt w-${A.world[k]}${still ? ' stu-hush' : ''}" style="--a:${A.col[k]}"><div class="stu-wi"><div class="o3bg">${A.bg(k)}</div></div></div>`;
  const wtTown = () => `<div class="stu-wt w-town"><div class="stu-wi"><div class="o3bg">${A.town()}</div></div></div>`;
  const k0 = l => l?.sg.find(s => s.t === 'zanjir')?.k || '';
  const GN = k => kinds().find(t => t[0] === k);
  const heat = v =>
    v == null
      ? ['var(--stu-h0)', '']
      : v < 0
        ? ['var(--stu-h0)', '✓']
        : v < 50
          ? ['#F7B4B0', v]
          : v < 70
            ? ['#FFE08A', v]
            : v < 85
              ? ['#BFE8C9', v]
              : ['#5CC98A', v];
  const ring = a => (a == null ? '#B8B2A7' : a >= 70 ? '#1E9E57' : a >= 50 ? '#F5B400' : '#E5484D');
  const colD = c =>
    typeof c.d === 'number'
      ? new Date(c.d).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })
      : String(c.d || '')
          .slice(5)
          .split('-')
          .reverse()
          .join('.');

  /* ----- bo'laklar (V1 ko'rinishi) ----- */
  const way = (a, v, c, ic, h, p) =>
    `<button class="stu-card stu-hv stu-way" ${act(a, v)}><span class="stu-cv" style="--c:var(--stu-${c})">${I(IC[ic], 28)}</span><span><b>${h}</b><small>${p}</small></span></button>`;
  const mini = l =>
    `<div class="stu-mini">${l.sg.map(s => `<i style="--c:var(--stu-${s.t});flex:${Math.max(1, minOf(s))}"></i>`).join('')}</div>`;
  const tagsOf = l => (l.tags || []).map(t => chip(esc(t), 'sm uni')).join('');
  const lastRun = l => (RUNS || []).find(r => r.les === l.id); // RUNS — yangisi birinchi
  const back = `<a class="bk10" href="#/ustoz">${I(IC.back, 16)}Studiya</a>`;
  // 09.12 (9-poll): bosqichlar iOS ro'yxati kabi, pastga qarab
  function film(l) {
    const card = (s, i) =>
      `<li class="stu-sg" draggable="true" data-i="${i}"><span class="stu-no">${i + 1}</span><button class="stu-nm" ${act('sgedit', i)}><b>${esc(s.name)}</b><small>${TUR[s.t][0]}</small></button>${s.t === 'zanjir' ? `<button class="stu-swap" ${act('kswap', i)} aria-label="Boshqa oʻyin" title="Boshqa oʻyin">↻</button>` : ''}${
        s.t === 'sem' || s.t === 'nazorat'
          ? `<small class="stu-fx">${s.t === 'sem' ? '100 ball' : '10 savol'}</small>`
          : `<div class="stu-cnt"><button ${act('n', `${i}|-1`)} aria-label="Kamaytirish">−</button><b>${s.n}</b><button ${act('n', `${i}|1`)} aria-label="Koʻpaytirish">+</button><span>${TUR[s.t][1]}</span></div>`
      }<div class="stu-mv"><button ${act('mv', `${i}|-1`)} aria-label="Yuqoriga"${i ? '' : ' disabled'}>↑</button><button ${act('mv', `${i}|1`)} aria-label="Pastga"${i < l.sg.length - 1 ? '' : ' disabled'}>↓</button><button ${act('del', i)} aria-label="Olib tashlash">×</button></div></li>`;
    return `<ol class="stu-vl">${l.sg.map(card).join('')}</ol>${B('wh', act('addm'), `${I(IC.plus)}Bosqich qoʻshish`)}`;
  }

  /* ----- natijalar: o'tkazilgan darslar va talabalar ----- */
  function students(R) {
    const M2 = new Map();
    for (const run of R)
      for (const r of run.rows) {
        const k = r.tg ? `t${r.tg}` : `n${String(r.n).toLowerCase()}`,
          o = M2.get(k) || { n: r.n, tg: r.tg, L: [] };
        o.L.push({ id: run.id, nm: run.nm, ts: run.ts, b: r.b });
        M2.set(k, o);
      }
    return [...M2.values()]
      .map(o => ({ ...o, avg: Math.round(o.L.reduce((a, x) => a + x.b, 0) / o.L.length) }))
      .sort((a, c) => String(a.n).localeCompare(String(c.n), 'uz'));
  }
  function natList() {
    if (!RUNS) return '<p class="stu-mu">Yuklanmoqda…</p>';
    if (!RUNS.length) return '<p class="stu-mu">Hali oʻtkazilgan dars yoʻq.</p>';
    const tags = [...new Set(RUNS.flatMap(r => r.tags || []))],
      R = RTAG ? RUNS.filter(r => (r.tags || []).includes(RTAG)) : RUNS;
    const top = `<div class="stu-tabs">${tab('Darslar', RVIEW === 'd', act('rview', 'd'))}${tab('Talabalar', RVIEW === 't', act('rview', 't'))}${tags.length ? `<span class="stu-sep"></span>${tab('Hammasi', !RTAG, act('rtag', ''))}${tags.map(t => tab(esc(t), t === RTAG, act('rtag', t))).join('')}` : ''}</div>`;
    if (RVIEW === 't')
      return `${top}<div class="stu-runs">${students(R)
        .map(
          (x, i) =>
            `<button class="stu-run" ${act('stud', i)}><b>${esc(x.n)}${x.tg ? '' : ' <small>mehmon</small>'}</b><small>${x.L.length} dars</small>${bar(x.avg)}<strong>${x.avg}</strong></button>`,
        )
        .join('')}</div>`;
    return `${top}<div class="stu-runs">${R.map(r => `<button class="stu-run" ${act('run', r.id)}><small>${dt(r.ts)}</small><b>${esc(r.nm)}${(r.tags || []).map(t => ` ${chip(esc(t), 'sm')}`).join('')}</b><small>${r.n} kishi</small>${bar(r.acc)}<strong>${r.acc}%</strong></button>`).join('')}</div>`;
  }
  function mRun(id) {
    api({ a: 'web.dars.runs', token: SES, id }).then(x => {
      if (!x.ok) return toast(ERR[x.err] || 'Topilmadi.');
      const r = x.run;
      QK = { run: r };
      const acc = r.rows.filter(p => p.tg).length;
      M(
        `<h3>${esc(r.nm)}</h3><p class="stu-mu">${dt(r.ts)}${(r.tags || []).length ? ` · ${r.tags.map(esc).join(', ')}` : ''}</p><div class="stu-kp"><div><b>${r.acc}%</b>aniqlik</div><div><b>${r.n}</b>qatnashdi</div><div><b>${r.sg}</b>bosqich</div></div>` +
          `<ul class="stu-ul">${r.rows.map(p => `<li><span>${esc(p.n)}${p.tg ? '' : ' · mehmon'}</span><b>${p.b}</b></li>`).join('') || '<li>Hech kim qatnashmagan</li>'}</ul>` +
          (r.hard.length
            ? `<div class="stu-card stu-flat"><b>Eng qiyin savollar</b><ol>${r.hard.map(q => `<li>${esc(q)}</li>`).join('')}</ol></div>`
            : '') +
          (x.tasks.length
            ? `<div class="stu-card stu-flat"><b>Vazifalar</b><ul class="stu-ul">${x.tasks.map(t => `<li><span>${esc(t.title)} · ${dt(t.until)}</span><b>${t.done.length} / ${acc}</b></li>`).join('')}</ul></div>`
            : '') +
          `<div class="stu-tools">${acc ? B('', act('runhw', r.id), 'Vazifa berish') : ''}${B('wh', act('runcsv', r.id), `${I(IC.csv, 16)}CSV`)}${B('wh', act('rundel', r.id), I(IC.bin, 16))}</div>`,
      );
    });
  }
  const csvSave = (name, L) => {
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`,
      a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`﻿${L.map(r => r.map(q).join(';')).join('\n')}`], { type: 'text/csv' }));
    a.download = `${name}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  /* ----- kutubxona: bank sonlari, AI, o'yin dunyolari ----- */
  const SH = ['Oʻyinlar', 'Kazuslar', 'Metodikalar', 'Tayyor darslar'];
  // 18.11 (egasi: «bu yerda rasm bo'lishi kerak edi»): sayt/oyin/<id>.webp — 17.11 da chizilgan o'yin fonlari (oyin3core.js plitkalari bilan bir xil)
  const OYIM = new Set([
    'ana',
    'bal',
    'byuro',
    'court',
    'dalil',
    'fish',
    'gold',
    'hang',
    'juft',
    'kodeks',
    'maze',
    'mill',
    'mole',
    'norma',
    'ord',
    'plane',
    'quiz',
    'race',
    'surv',
    'tas',
    'tower',
    'xot',
    'yol',
  ]);
  function shelf() {
    const card = (c, ic, h, p, ft, im) =>
        `<div class="stu-card stu-lib"><div class="stu-cv${im ? ' stu-cvi' : ''}" style="--c:var(--stu-${c})${im ? `;--im:url(/sayt/r17/${im}.webp?v=${IMH})` : ''}">${im ? '' : I(IC[ic], 34)}</div><b>${h}</b><small>${p}</small><div class="stu-ft">${ft}</div></div>`,
      add = v => B('sm', act('addlib', v), `${I(IC.plus, 16)}Darsga qoʻshish`);
    if (SHELF === 0)
      return (
        `<div class="stu-gg">${(SHALL ? kinds() : kinds().slice(0, 6)).map(t => `<button class="stu-gt${OYIM.has(t[0]) ? ' stu-im' : ''}"${OYIM.has(t[0]) ? ` style="--im:url(/sayt/oyin/${t[0]}.webp?v=${IMH})"` : ''} ${act('addlib', `zanjir|${t[0]}|${t[2]}|${t[5] || 8}`)}>${wt(t[0], 1).replace('<div class="stu-wi">', `<span class="stu-gi" style="--c:${A.col[t[0]]}">${t[1]}</span><div class="stu-wi">`)}<span class="stu-gp"><b>${esc(t[2])}</b><small>${esc(t[3])}</small></span></button>`).join('')}</div><div class="stu-more">${B('wh', act('shall'), SHALL ? 'Kamroq koʻrsat' : `Hamma oʻyinlar (${kinds().length})`)}</div>` +
        `<p class="stu-mu">Oʻz mashqingiz: <a href="#/yarat">yaratish</a> · <a href="#/creator">mashqlarim</a></p>`
      );
    if (SHELF === 1) {
      const set = cur()?.set || '',
        K = Object.entries(KZ3).sort((a, c) => (`${c[1].fan}-${c[1].t}` === set) - (`${a[1].fan}-${a[1].t}` === set));
      return `<div class="stu-grid">${card('kazus', 'kazus', 'Oʻz kazusingiz', 'Matni doskada chiqadi', add('kazus||Kazus muhokamasi|12'))}${K.map(([id, k]) => card('kazus', 'kazus', esc(k.title), esc(k.mavzu || ''), add(`kazus|${id}|${k.title}|${k.min || 10}`), window.R17?.k[id] ? 'k-' + id : '')).join('')}</div>`;
    }
    if (SHELF === 2) {
      mkWait(/^#\/ustoz\/?$/);
      return `<div class="stu-grid">${(MK?.metod || []).map(m => card('metod', 'metod', esc(m.nom), esc(m.vaqt || ''), add(`metod|${m.id}|${m.nom}|15`) + `<a class="stu-b stu-sm stu-wh" href="#/metodika/m/${esc(m.id)}">Batafsil</a>`)).join('') || '<p class="stu-mu">Yuklanmoqda…</p>'}</div>`;
    }
    return `<div class="stu-grid">${[
      ['toliq', 'zanjir', 'Oʻyinli dars', '3, 5 yoki 7 oʻyin'],
      ['maruza', 'notes', 'Tushuntirish darsi', 'Notes, video, kazus'],
      ['nazorat', 'nazorat', 'Nazorat darsi', 'Isitish, nazorat, kazus'],
      ['klassik', 'kazus', 'Klassik seminar', 'Quiz · Duel · Verdikt'],
    ]
      .map(([k, c, h, p]) => card(c, 'tpl', h, p, B('sm', act('tplnew', k), `${I(IC.play, 16)}Shu ssenariy bilan`)))
      .join('')}</div>`;
  }

  /* ----- BOSH SAHIFA (namuna v2, 14.11): oqim → dars va doska → Darslarim → Kutubxona → Natijalar → Guruhlar ----- */
  function podium() {
    const r = RUNS?.find(x => x.rows.length);
    if (!r) return '';
    const T = r.rows.slice(0, 3),
      ord = [
        [1, 'q2'],
        [0, 'q1'],
        [2, 'q3'],
      ].filter(([i]) => T[i]);
    return `<div class="stu-card stu-pod">${wtTown()}<b class="stu-lbl">${esc(r.nm)} · shohsupa</b><div class="stu-p3">${ord.map(([i, c]) => `<div class="stu-${c}">${A.per(T[i].n, i ? 'togri' : 'golib', 68, !i)}<small>${esc(String(T[i].n).split(' ')[0])} · ${T[i].b}%</small><span>${i + 1}</span></div>`).join('')}</div></div>`;
  }
  // 09.12 (9–10-poll): chap menyu va ish maydoni; birinchi ekranda mavzu maydoni, oxirgi dars, fan va mavzular
  const MENU = [
    ['Dars', 'play'],
    ['Darslarim', 'notes'],
    ['Oʻyinlar', 'bolt'],
    ['Natijalar', 'nazorat'],
    ['Guruhlar', 'metod'],
  ];
  function darsTab(t, live) {
    const F = fans7(),
      f = SF || TPK[t?.set]?.fan || F[0]?.id,
      N = SQ
        ? yaqin3(
            SQ,
            TP.filter(x => F.some(y => y.id === x.fan)),
          )
        : [],
      row = (x, sub) =>
        `<button ${act('sset', x.k)}><span>${esc(x.title)}</span>${sub ? `<small>${esc(F.find(y => y.id === x.fan)?.n || '')}</small>` : ''}</button>`;
    return `<h1>Bugun nima oʻtamiz?</h1>
<div class="stu-ask"><input id="stu-q" maxlength="200" value="${esc(SQ)}" placeholder="Masalan: zaruriy mudofaa" aria-label="Dars mavzusi">${B('', act('izla'), 'Dars tuzish')}</div>
${SQ ? `<div class="stu-near" role="status"><b>${N.length ? 'Eng yaqin mavzular' : 'Bunday mavzu topilmadi. Pastdan tanlang'}</b><div class="stu-tl">${N.map(x => row(x, 1)).join('')}</div></div>` : ''}
${t ? `<div class="stu-card stu-last"><span><small>${live ? 'Davom etmoqda' : 'Oxirgi dars'}</small><b>${esc(t.nm)}</b></span>${t.id ? `<a class="stu-b stu-wh" href="#/ustoz/dars/${t.id}">Ochish</a>` : ''}${B('nv', act('air'), `${I(IC.play, 16)}${live ? 'Davom etish' : 'Boshlash'}`)}</div>` : ''}
<div class="stu-tabs">${F.map(x => tab(esc(x.n), x.id === f, act('sfan', x.id))).join('')}</div><div class="stu-tl stu-all">${TP.filter(
      x => x.fan === f,
    )
      .map(x => row(x))
      .join('')}</div>`;
  }
  // 09.12 (DOY-0043): auditoriya — hamma band katta doskada, chapda shisha menyu. k: shu band qayta chizilsa, doska siljigan joyida qoladi
  const auditoriya = (k, ich) =>
    `<div class="stu stu-app${DRAWN++ ? ' stu-still' : ''}">${xona(
      'auditoriya',
      '',
      `<div class="xn-d stu-main" data-k="${k}">${ich}</div>`,
      `<nav class="stu-nav" data-shisha="xira" aria-label="Studiya">${MENU.map(([h, ic], i) => `<button class="${i === STAB ? 'stu-on' : ''}"${i === STAB ? ' aria-current="page"' : ''} ${act('stab', i)}>${I(IC[ic], 20)}<span>${h}</span></button>`).join('')}</nav>`,
    )}</div>`;
  function home() {
    mkWait(/^#\/ustoz\/?$/);
    ruLoad();
    const L = DR.les,
      C = clsAll(),
      t = cur(),
      live = !!t?.id && DR.live?.id === t.id,
      lv = DR.live && lesOf(DR.live.id);
    const les = l => {
      const r = lastRun(l),
        k = k0(l);
      return (
        `<button class="stu-card stu-lc${l === t ? ' stu-cur' : ''}" ${act('pickl', DR.les.indexOf(l))}>${k ? wt(k, 1) : wtTown()}<span class="stu-lcb"><small>${r ? `Oxirgi: ${dt(r.ts)}` : 'Hali oʻtilmagan'}</small><b>${esc(l.nm)}</b><span class="stu-tags">${tagsOf(l)}</span>${mini(l)}` +
        (r
          ? `<small>${r.n} kishi · aniqlik ${r.acc}%</small>${bar(r.acc)}`
          : `<small>${l.sg.length} bosqich · ${total(l)} daqiqa</small>`) +
        '</span></button>'
      );
    };
    return auditoriya(
      STAB,
      `${lv && (STAB || lv !== t) ? `<div class="stu-onair">${chip('Davom etmoqda', 'live')}<b>${esc(lv.nm)}</b><a class="stu-b stu-sm" href="#/ustoz/efir/${lv.id}">Doskaga qaytish</a></div>` : ''}${[
        () => darsTab(t, live),
        () =>
          `<div class="stu-sh"><h1>Darslarim</h1>${B('', act('new'), `${I(IC.plus)}Yangi dars`)}</div>${L.length ? `<div class="stu-row">${L.map(les).join('')}</div>` : '<p class="stu-mu">Hali dars yoʻq. Mavzuni tanlang, dars tayyor boʻladi.</p>'}`,
        () =>
          `<div class="stu-sh"><h1>Oʻyinlar</h1>${B('', act('quick'), `${I(IC.bolt)}Tezkor oʻyin`)}</div><div class="stu-tabs">${[...SH, 'Telefonsiz dars'].map((x, i) => tab(x, i === SHELF, act('shelf', i))).join('')}</div>${SHELF === 4 ? window.TLF.tiles() : shelf()}`,
        () =>
          `<div class="stu-sh"><h1>Natijalar</h1></div><div class="stu-res"><div>${natList()}</div>${podium()}</div>`,
        () =>
          `<div class="stu-sh"><h1>Guruhlar</h1>${US7?.ust ? B('', act('newcls'), `${I(IC.plus)}Yangi sinf`) : ''}</div><div class="stu-grid">${C.map(c => `<a class="stu-card stu-cls stu-hv" href="#/ustoz/xona/${urlC(c.id)}"><span class="stu-heads">${[0, 1, 2, 3, 4].map(i => A.per(c.nom + i, 'salom', 44)).join('')}</span><b>${esc(c.nom)}</b><small>${c.uni ? 'Universitet guruhi' : fanOf8(c.fan)}</small></a>`).join('') || `<p class="stu-mu">Hali sinf yoʻq. Sinf oching, talabalar havola yoki QR bilan qoʻshiladi.</p>`}</div>`,
      ][STAB]()}`,
    );
  }

  /* ----- TASMA MUHARRIRI ----- */
  function editor(id) {
    const l = lesOf(id);
    if (!l) return `<div class="stu">${back}<p class="stu-mu">Dars topilmadi.</p></div>`;
    pick(l);
    const G = clsAll(),
      live = DR.live?.id === l.id;
    return auditoriya(
      id,
      `${back}<div class="stu-edh"><h1 contenteditable="true" spellcheck="false" data-stu-nm>${esc(l.nm)}</h1>${B('lg', act('air'), `${I(IC.play)}${live ? 'Davom etish' : 'Boshlash'}`)}</div>
<div class="stu-pick"><b>Mavzu</b>${tab(setN(l.set) ? esc(setN(l.set)) : 'Mavzuni tanlash', !!l.set, act('topic'))}</div>
${G.length ? `<div class="stu-pick"><b>Belgi</b>${G.map(c => tab(esc(c.tag), (l.tags || []).includes(c.tag), act('tag', c.tag))).join('')}</div>` : ''}${film(l)}
<div class="stu-sum">${chip(`${l.sg.length} bosqich`)}${chip(`${total(l)} daqiqa`)}<span class="stu-sp"></span>${B('wh sm', act('rm'), `${I(IC.bin, 16)}Oʻchirish`)}${B('wh sm', act('tpl'), `${I(IC.tpl, 16)}Dars turi`)}</div>
<div class="stu-ai"><input id="stu-aiq" maxlength="400" placeholder="Dars maqsadi" aria-label="Dars maqsadi">${B('wh', act('aigo'), `${I(IC.ai)}AI bilan boyitish`)}</div>`,
    );
  }

  /* ----- GURUH XONASI: partalar, jurnal, vositalar — darsdan mustaqil ----- */
  function room(u) {
    const id = idC(u),
      c = clsOf(id),
      R = RM[id],
      hd = x =>
        `<div class="stu stu-ed${DRAWN++ ? ' stu-still' : ''}">${back}<div class="stu-edh"><h1>${esc(c?.nom || 'Guruh')}</h1>${x || ''}</div>`;
    if (!c) return `<div class="stu">${back}<p class="stu-mu">Guruh topilmadi.</p></div>`;
    if (!R || R.ld) {
      rmLoad(id);
      return `${hd()}<p class="stu-mu">Yuklanmoqda…</p></div>`;
    }
    if (R.err) return `${hd()}<p class="stu-mu">${ERR[R.err] || 'Guruh ochilmadi.'}</p></div>`;
    const openJ = R.cols.map((x, j) => (x.t === 'v' && x.open ? j : -1)).filter(j => j >= 0),
      sc = R.rows.map(r => r.avg).filter(v => v != null),
      avg = sc.length ? Math.round(sc.reduce((a, b) => a + b, 0) / sc.length) : null,
      g = esc(id.slice(2));
    const tools = [
      window.TLF.tools(id),
      B('sm wh', act('tasks', id), 'Vazifalar'),
      ...(c.uni
        ? [
            B('sm wh', act('invite', id), 'Havola va QR'),
            B('sm wh', act('msg', id), 'Xabar'),
            `<button class="stu-b stu-sm stu-wh" data-s8g="${g}" data-t="topshiriq">Nazorat</button>`,
          ]
        : [
            `<button class="stu-b stu-sm stu-wh" data-c7cp="${esc(c.kod)}">Havola</button><button class="stu-b stu-sm stu-wh" data-c7qr="${esc(c.kod)}">QR</button><button class="stu-b stu-sm stu-wh" data-c7on="${g}" data-v="0">Sinfni yopish</button>`,
          ]),
    ].join('');
    return `${hd(`${chip(c.uni ? 'Universitet guruhi' : fanOf8(c.fan), c.uni ? 'uni' : '')}<span class="stu-sp"></span>${B('wh', act('hw', id), `${I(IC.uy)}Vazifa berish`)}${B('', act('quick', c.tag), `${I(IC.bolt)}Tezkor oʻyin`)}`)}
<div class="stu-room"><div class="stu-brd">${R.rows.length} talaba${avg == null ? '' : ` · oʻrtacha ${avg} ball`}<small>${R.cols.length} ta dars va vazifa · oxirgi 90 kun</small></div>
<div class="stu-desks">${
      R.rows
        .map((r, i) => {
          const nm = String(r.name || 'Talaba').split(' ');
          return `<button class="stu-desk" style="--i:${Math.min(i, 30)}" ${act('stu', `${id}|${i}`)}><span class="stu-av" style="--r:${ring(r.avg)}">${A.per(r.name, r.avg == null ? 'salom' : r.avg >= 70 ? 'togri' : r.avg >= 50 ? 'salom' : 'oylayapti', 64)}${openJ.some(j => r.c[j] == null) ? '<i class="stu-hw"></i>' : ''}</span><i class="stu-tb"></i><span>${esc(nm[0])}${nm[1] ? `<br>${esc(nm[1][0])}.` : ''}</span></button>`;
        })
        .join('') || '<p class="stu-mu">Hali talaba yoʻq — havolani yuboring.</p>'
    }</div></div>
<div class="stu-leg"><span><i style="background:#1E9E57"></i>70 va undan yuqori</span><span><i style="background:#F5B400"></i>50–69</span><span><i style="background:#E5484D"></i>50 dan past</span><span><i style="background:#D9D4CB"></i>ochiq vazifa topshirilmagan</span></div>
<div class="stu-tools">${tools}</div>
<section><div class="stu-sh"><h2>Jurnal</h2>${B('wh sm', act('reload', id), 'Yangilash')}${B('wh sm', act('csv', id), `${I(IC.csv, 16)}CSV`)}</div>
${
  R.cols.length
    ? `<div class="stu-hm"><table><tr><th class="stu-l">Talaba</th>${R.cols.map(x => `<th title="${esc(x.title)}">${x.t === 'v' ? 'Vazifa' : x.t === 'm' ? 'Maʼruza' : x.t === 'k' ? 'Davomat' : 'Dars'}<br>${colD(x)}</th>`).join('')}<th>Oʻrtacha</th></tr>${R.rows
        .map(
          (r, i) =>
            `<tr><td class="stu-l">${esc(r.name)}</td>${r.c
              .map((v, j) => {
                const h = heat(v);
                return `<td class="stu-c" style="background:${h[0]}" ${act('cell', `${id}|${i}|${j}`)}>${h[1]}</td>`;
              })
              .join('')}<td class="stu-c stu-av" style="background:${heat(r.avg)[0]}">${r.avg ?? ''}</td></tr>`,
        )
        .join('')}</table></div>`
    : '<p class="stu-mu">Jurnal hali boʻsh.</p>'
}</section></div>`;
  }

  /* ----- oynalar ----- */
  function mTopic(fan) {
    const l = QK.newL ? null : cur(),
      F = fans7(),
      f = fan || TPK[l?.set]?.fan || F[0]?.id,
      T = TP.filter(t => t.fan === f);
    M(
      `<h3>Mavzu</h3><div class="stu-tabs">${F.map(x => tab(esc(x.n), x.id === f, act('tfan', x.id))).join('')}</div><div class="stu-tl">${T.map(t => `<button class="${t.k === l?.set ? 'stu-on' : ''}" ${act('tset', t.k)}>${esc(t.title)}</button>`).join('') || '<p class="stu-mu">Bu fanda mavzular hali yoʻq.</p>'}</div>`,
    );
  }
  const D = {
    zanjir: () => sg('zanjir', 'Viktorina', 10, { k: 'quiz' }),
    sorov: () => sg('sorov', 'Chiqish chiptasi', 3),
    nazorat: () => sg('nazorat', 'Nazorat testi', 10),
    kazus: () => sg('kazus', 'Kazus muhokamasi', 12),
    metod: () => sg('metod', 'Metodika', 15),
    video: () => sg('video', 'Video', 15),
    notes: () => sg('notes', 'Qoidalar', 10),
    uy: () => sg('uy', 'Uyga vazifa', 10),
    sem: () => sg('sem', 'Klassik seminar', 1),
    taqdim: () => sg('taqdim', 'Taqdimot', 10, { sl: [] }),
    ochiq: () => sg('ochiq', 'Ochiq javob', 5, { q: '' }),
    ovoz: () => sg('ovoz', 'Soʻrovnoma', 3, { q: '', o: ['Ayblov', 'Himoya'] }),
    bulut: () => sg('bulut', 'Soʻz buluti', 3, { q: '' }),
    belgi: () => sg('belgi', 'Matndan belgilash', 5, { q: '', txt: '', ok: [] }),
    jadval: () => sg('jadval', 'Jadval', 5, { q: '', cats: ['Ha', 'Yoʻq'], it: [] }),
  };
  function mAdd() {
    M(
      `<h3>Bosqich</h3><div class="stu-kg">${[
        ['zanjir', 'Oʻyin', NTUR + ' tur'],
        ['sorov', 'Soʻrov', 'Isitish yoki chiqish chiptasi'],
        ['nazorat', 'Nazorat', '10 savol, baholanadi'],
        ['kazus', 'Kazus', 'Oʻzingizniki yoki Doyse'],
        ['metod', 'Metodika', 'Qadamlar va taymer'],
        ['video', 'Video', 'Mavzu videosi yoki YouTube'],
        ['notes', 'Notes', 'Mavzu qoidalari'],
        ['uy', 'Vazifa', 'Qatnashganlarga'],
        ['sem', 'Klassik seminar', '100 ballik baho'],
        ['taqdim', 'Taqdimot', 'Slaydlar, PDF, tekshiruv savoli'],
        ['ochiq', 'Ochiq javob', 'Dalil kartochkalari, muhr'],
        ['ovoz', 'Soʻrovnoma', 'Tarozi pallalari'],
        ['bulut', 'Soʻz buluti', 'Devordagi yozuvlar'],
        ['belgi', 'Matndan belgilash', 'Kazus yoki moddada gap tanlash'],
        ['jadval', 'Jadval', 'Bandlarni ustunlarga ajratish'],
      ]
        .map(
          ([t, h, p]) =>
            `<button class="stu-card stu-hv" ${act('addt', t)}><span class="stu-ki" style="color:var(--stu-${t})">${I(IC[t], 30)}</span><b>${h}</b><small>${p}</small></button>`,
        )
        .join('')}</div>`,
    );
  }
  function mStage(l, i) {
    const s = l.sg[i];
    if (s.t === 'sem' || s.t === 'nazorat') return;
    if (ANS.includes(s.t)) return window.TQ.edit(l, i);
    if (s.t === 'zanjir')
      return M(
        `<h3>Oʻyin</h3><div class="stu-kg">${kinds()
          .filter(t => !l.set || kindOk(l.set, t[0]))
          .map(
            t =>
              `<button class="stu-card stu-hv" ${act('kind', `${i}|${t[0]}`)}><span class="stu-ki">${t[1]}</span><b>${esc(t[2])}</b><small>${esc(t[3])}</small></button>`,
          )
          .join('')}</div>`,
      );
    if (s.t === 'metod') {
      mkLoad();
      return M(
        `<h3>Metodika</h3><div class="stu-kg">${(MK?.metod || []).map(m => `<button class="stu-card stu-hv" ${act('metod', `${i}|${m.id}`)}><b>${esc(m.nom)}</b><small>${esc(m.vaqt || '')}</small></button>`).join('') || '<p class="stu-mu">Yuklanmoqda…</p>'}</div>`,
      );
    }
    const nm = `<label>Nomi<input name="name" maxlength="60" value="${esc(s.name)}" required></label>`;
    if (s.t === 'kazus')
      return M(
        `<h3>Kazus</h3><div class="stu-kg">${Object.entries(KZ3)
          .map(
            ([id, k]) =>
              `<button class="stu-card stu-hv${s.ref === id ? ' stu-on' : ''}" ${act('kzref', `${i}|${id}`)}><b>${esc(k.title)}</b><small>${esc(k.mavzu || '')}</small></button>`,
          )
          .join(
            '',
          )}</div><form class="stu-f" data-stu-f="${i}">${nm}<label>Oʻz matningiz<textarea name="txt" maxlength="1500" rows="6">${esc(s.txt || '')}</textarea></label><button class="stu-b" type="submit">Saqlash</button></form>`,
      );
    if (s.t === 'video') {
      vidLoad();
      const v = VIDS?.[l.set]?.yt || (VD3[l.set] ? 'mavzu videosi' : '');
      return M(
        `<h3>Video</h3><form class="stu-f" data-stu-f="${i}">${nm}<label>YouTube havolasi${v ? ` <small class="stu-mu">(boʻsh qolsa — ${esc(v.length === 11 ? 'mavzu videosi' : v)})</small>` : ''}<input name="yt" value="${s.yt ? `https://youtu.be/${s.yt}` : ''}" placeholder="https://youtu.be/…"></label><button class="stu-b" type="submit">Saqlash</button></form>`,
      );
    }
    M(
      `<h3>${TUR[s.t][0]}</h3><form class="stu-f" data-stu-f="${i}">${nm}<button class="stu-b" type="submit">Saqlash</button></form>`,
    );
  }
  const mTpl = (a = 'tplset', h = 'Tayyor ssenariy', v = '') =>
    M(
      `<h3>${h}</h3>${way('oyn', `${a}|${v}`, 'zanjir', 'tpl', 'Oʻyinli dars', '3, 5 yoki 7 oʻyin — oʻzingiz tanlaysiz')}${way(a, `${v}maruza`, 'metod', 'notes', 'Tushuntirish darsi', 'Notes, video, kazus')}${way(a, `${v}nazorat`, 'sorov', 'nazorat', 'Nazorat darsi', 'Isitish, nazorat testi, kazus')}${way(a, `${v}klassik`, 'kazus', 'sem', 'Klassik seminar', '100 ballik baho')}`,
    );
  // 11-poll: dars turi har safar tanlanadi
  const mTur = set => mTpl('mkgo', esc(setN(set)), `${set}|`);
  // 09.12 (12-poll): o'yin soni va to'plam; ustoz keyin har o'yinni ↻ bilan almashtiradi yoki ro'yxatdan tanlaydi
  let OYN = 5,
    OYG = {}; // oynada ko'rsatilgan o'yinlar — bosilganda aynan shular tushadi
  const mOyn = v => {
    const set = v.split('|')[1] || cur()?.set || '';
    M(
      `<h3>Oʻyinli dars</h3><p class="stu-mu">Nechta oʻyin?</p><div class="stu-tabs stu-oyn">${[3, 5, 7].map(n => tab(`${n} ta`, OYN === n, act('oynn', `${n}|${v}`))).join('')}</div><div class="stu-kg">${Object.keys(
        PRE,
      )
        .map(k => {
          const G = (OYG[k] = games(set, OYN, k));
          return `<button class="stu-card stu-hv" ${act('oyngo', `${k}|${v}`)}><b>${k === 'Avto' ? 'Avto — har safar boshqa' : k}</b><small>${G.map(g => esc(g.name)).join(' · ')}</small></button>`;
        })
        .join(
          '',
        )}</div><p class="stu-mu">Darsda har oʻyin yonidagi ↻ uni boshqasiga almashtiradi, nomi bosilsa — 23 oʻyindan tanlaysiz.</p>`,
    );
  };
  // tezkor o'yin: bir bosqichli dars — mavzu va o'yin tanlanadi, doska va xona darhol ochiladi (natija Natijalarga tushadi)
  function mQuick(tag) {
    const F = fans7();
    QK = { quick: 1, tags: tag ? [tag] : [], f: QK.f || F[0]?.id, set: '', k: 'quiz' };
    drawQuick();
  }
  function drawQuick() {
    const F = fans7(),
      T = TP.filter(t => t.fan === QK.f),
      K = kinds().filter(t => !QK.set || kindOk(QK.set, t[0]));
    M(
      `<h3>Tezkor oʻyin</h3>${QK.tags.length ? `<p>${QK.tags.map(t => chip(esc(t), 'uni')).join('')}</p>` : ''}<div class="stu-tabs">${F.map(x => tab(esc(x.n), x.id === QK.f, act('qq', `f|${x.id}`))).join('')}</div><div class="stu-tl stu-sm">${T.map(t => `<button class="${t.k === QK.set ? 'stu-on' : ''}" ${act('qq', `set|${t.k}`)}>${esc(t.title)}</button>`).join('')}</div>` +
        `<div class="stu-pick"><b>Oʻyin</b>${K.slice(0, 12)
          .map(t => tab(esc(t[2]), t[0] === QK.k, act('qq', `k|${t[0]}`)))
          .join('')}</div>${B('lg', act('qgo'), `${I(IC.play)}Boshlash`)}`,
    );
  }
  const mNewCls = () => {
    QK = { f: fans7()[0]?.id };
    const off = (US7?.cls || []).filter(c => !c.on);
    M(
      `<h3>Yangi sinf</h3><form class="stu-f" data-stu-nc><label>Nomi<input name="nom" maxlength="60" minlength="3" required></label><div class="stu-pick">${fans7()
        .map((f, i) => tab(esc(f.n), !i, act('qk', `f|${f.id}`)))
        .join(
          '',
        )}</div><button class="stu-b" type="submit">Ochish</button></form>${off.length ? `<div class="stu-tools">${off.map(c => `<button class="stu-b stu-sm stu-wh" data-c7on="${c.id}" data-v="1" data-x>${esc(c.nom)} · qayta ochish</button>`).join('')}</div>` : ''}`,
    );
  };
  // vazifa: guruhga (c — 'g:104' | 'c:<id>') yoki dars qatnashchilariga (run — o'tkazish id)
  function mHw(to, set) {
    const run = to.startsWith('r:'),
      F = fans7(),
      s = set || (run ? '' : cur()?.set) || '',
      f = TPK[s]?.fan || clsOf(to)?.fan || F[0]?.id,
      T = TP.filter(t => t.fan === f),
      G = (TPK[s]?.games || []).filter(g => ['quiz', 'tasnif', 'xotira'].includes(g.type));
    QK = { to, gid: G[0]?.id || '', d: 3 };
    M(
      `<h3>Vazifa · ${run ? 'qatnashganlarga' : esc(clsOf(to)?.nom || '')}</h3><div class="stu-tabs">${F.map(x => tab(esc(x.n), x.id === f, act('hwfan', x.id))).join('')}</div><div class="stu-tl stu-sm">${T.map(t => `<button class="${t.k === s ? 'stu-on' : ''}" ${act('hwset', t.k)}>${esc(t.title)}</button>`).join('')}</div>` +
        `<div class="stu-pick">${G.map((g, i) => tab({ quiz: 'Viktorina', tasnif: 'Tasnif', xotira: 'Xotira' }[g.type], !i, act('qk', `gid|${g.id}`))).join('')}</div><div class="stu-pick">${[
          [1, 'Ertaga'],
          [3, '3 kun'],
          [7, 'Hafta'],
        ]
          .map(([d, n]) => tab(n, d === 3, act('qk', `d|${d}`)))
          .join('')}</div>${B('lg', act('hwgo'), 'Berish')}`,
    );
  }
  const hwSend = () => {
    const u = Date.now() + QK.d * DAY,
      t = QK.to;
    if (!QK.gid) {
      toast('Mavzuni tanlang.');
      return Promise.resolve(false);
    }
    const o = t.startsWith('r:')
      ? { a: 'web.dars.hw', run: t.slice(2) }
      : t.startsWith('g:')
        ? { a: 'web.gt.new', gr: t.slice(2) }
        : { a: 'web.cls.task.new', id: t.slice(2) };
    return api({ ...o, token: SES, gid: QK.gid, until: u }).then(r => {
      if (!r.ok) {
        toast(ERR[r.err] || 'Vazifa berilmadi.');
        return false;
      }
      closeAll();
      toast(r.n != null ? `Vazifa ${r.n} talabaga berildi` : 'Vazifa berildi');
      if (!t.startsWith('r:')) {
        delete RM[t];
        rmLoad(t, 1);
      }
      return true;
    });
  };
  // guruh vazifalari roʻyxati: ochiq sinf — jurnal ustunlaridan; universitet guruhi — web.gt.list
  function mTasks(c) {
    const row = (id, t, d) =>
        `<li><span>${esc(t)}${d ? ` · ${d}` : ''}</span>${B('sm wh', `${act('taskdel', `${c}|${id}`)} aria-label="Oʻchirish"`, I(IC.bin, 16))}</li>`,
      show = L => M(`<h3>Vazifalar</h3><ul class="stu-ul">${L.join('') || '<li>Hali vazifa yoʻq</li>'}</ul>`);
    if (c[0] !== 'g') return show((RM[c]?.cols || []).filter(x => x.t === 'v').map(x => row(x.id, x.title, colD(x))));
    api({ a: 'web.gt.list', token: SES, gr: c.slice(2) }).then(r =>
      show((r.list || []).map(t => row(t.id, t.title, colD({ d: t.until })))),
    );
  }
  function mInvite(c) {
    tapi('grp.link', { gr: c.slice(2) }).then(r => {
      if (!r.ok) return toast(ERR[r.err] || 'Havola olinmadi.');
      M(
        `<h3>${esc(clsOf(c)?.nom || '')}</h3><div class="stu-qr" id="stu-qr"></div><input class="stu-in1" readonly value="${esc(r.url)}">${B('', act('copy', r.url), 'Nusxalash')}`,
      );
      qrIn('stu-qr', r.url);
    });
  }
  const mMsg = c => {
    QK = { c };
    M(
      `<h3>Xabar · ${esc(clsOf(c)?.nom || '')}</h3><form class="stu-f" data-stu-msg><label>Matn<textarea name="text" maxlength="900" rows="5" required></textarea></label><div class="stu-tools"><button class="stu-b stu-wh" type="submit" name="k" value="bc.test">1. Menga sinov</button><button class="stu-b" type="submit" name="k" value="bc.send" disabled>2. Guruhga yuborish</button></div></form>`,
    );
  };

  /* ----- DOSKA (dars paytida): bosqichlar ketma-ket; o'yin va so'rovlar — zanjir xonasi, nazorat — savol-javob xonasi ----- */
  const grp = (l, i) => {
    let j = i;
    while (j < l.sg.length && QA.includes(l.sg[j].t)) j++;
    return j;
  };
  const liveSet = () =>
    api({
      a: 'web.dars.live',
      token: SES,
      id: EF.id,
      i: EF.i,
      j: EF.j || 0,
      code: EF.code || '',
      codes: EF.codes,
      v: EF.v,
      t0: EF.t0,
    }).then(r => {
      if (r.ok) DR.live = r.live;
      return r;
    });
  // xona: eski dvigatel; doska #/live/<kod>, yopilganda darsga qaytadi (STU_BACK: zanjir.js va ustoz.js)
  function openRoom(o) {
    return api({ a: 'web.live.new', token: SES, teams: 0, ...o }).then(r => {
      if (!r.ok) {
        toast(ERR[r.err] || 'Xona ochilmadi.');
        return null;
      }
      window.STU_BACK = `#/ustoz/efir/${EF.id}`;
      sset(`lh_${r.code}`, '1');
      LVG = {};
      LV = { code: r.code, host: 1 };
      EF.code = r.code;
      EF.codes = [...EF.codes, r.code];
      return liveSet().then(() => {
        location.hash = `#/live/${r.code}`;
      });
    });
  }
  function efStart(auto) {
    const l = cur();
    if (!l) return;
    if (!l.sg.length) return toast('Tasma boʻsh.');
    clearTimeout(SVT);
    save(l).then(x => {
      if (!x) return;
      const k = DR.live?.id === l.id ? DR.live : null;
      EF = {
        id: l.id,
        i: k?.i || 0,
        code: k?.code || '',
        codes: k?.codes || [],
        v: k?.v || [0, 0],
        t0: k?.t0 || Date.now(),
      };
      liveSet();
      location.hash = `#/ustoz/efir/${l.id}`;
      if (auto) ACT.efroom();
    });
  }
  function efGo(i) {
    const l = lesOf(EF.id);
    EF.i = Math.max(0, Math.min(l.sg.length - 1, i));
    EF.j = 0;
    EF.code = '';
    EF.v = [0, 0];
    EF.sv = null;
    EF.t0 = Date.now();
    EF.run = 0;
    EF.rv = 0;
    liveSet();
    route();
  }
  // xonadan qaytilganda: xona tugagan bo'lsa keyingi bosqich (xona natijasi yakunda serverda yig'iladi)
  function efCheck() {
    if (!EF?.code || EF.chk) return;
    EF.chk = 1;
    api({ a: 'live.state', code: EF.code, host: 1, token: SES }).then(r => {
      EF.chk = 0;
      if (!r.ok || r.ph !== 'end') return;
      const l = lesOf(EF.id),
        j = EF.code && QA.includes(l.sg[EF.i].t) ? grp(l, EF.i) : EF.i + 1;
      EF.code = '';
      if (j >= l.sg.length) efEnd();
      else efGo(j);
    });
  }
  function efEnd() {
    const l = lesOf(EF.id),
      codes = EF.codes;
    api({ a: 'web.dars.live', token: SES, id: EF.id, end: 1, codes }).then(r => {
      if (!r.ok) return toast(ERR[r.err] || 'Yakunlanmadi.');
      const run = r.run;
      const hw =
        l.sg.some(s => s.t === 'uy') && quizOf(l.set) && run.rows.some(p => p.tg)
          ? api({ a: 'web.dars.hw', token: SES, run: run.id, gid: quizOf(l.set), until: Date.now() + 3 * DAY })
          : Promise.resolve(null);
      hw.then(h => {
        if (h?.ok) run.hw = h.n;
        if (l.tez) {
          api({ a: 'web.dars.del', token: SES, id: l.id });
          DR.les = DR.les.filter(x => x !== l);
        }
        DR.live = null;
        RUNS = null;
        EF = null;
        window.STU_BACK = '';
        location.hash = '#/ustoz';
        setTimeout(() => mRep(run), 80);
      });
    });
  }
  function mRep(r) {
    M(
      `<h3>${esc(r.nm)}</h3><div class="stu-kp"><div><b>${r.acc}%</b>aniqlik</div><div><b>${r.n}</b>qatnashdi</div><div><b>${r.sg}</b>bosqich</div></div>${r.hard.length ? `<div class="stu-card stu-flat"><b>Eng qiyin savollar</b><ol>${r.hard.map(q => `<li>${esc(q)}</li>`).join('')}</ol></div>` : ''}${r.hw ? `<p>${chip(`Vazifa ${r.hw} talabaga berildi`, 'live')}</p>` : ''}<div class="stu-tools">${B('', act('run', r.id), 'Natijani ochish')}</div>`,
    );
  }
  const clock = (s, t0, run) => {
    const left = Math.max(0, s.n * 60 - (run ? Math.floor((Date.now() - t0) / 1000) : 0));
    return `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
  };
  // doska: har bosqich turi o'z ko'rinishi bilan (bitta katta funksiya o'rniga — murakkablik chegarasi)
  const efRoom = (h, p, a0) =>
    `<div class="stu-big"><h2>${h}</h2><p>${p}</p>${EF.code ? `<div class="stu-code">${EF.code}</div><a class="stu-b stu-lg" href="#/live/${EF.code}" ${act('back')}>Xonaga qaytish</a>` : B('lg', act(a0), `${I(IC.play)}Xonani ochish`)}</div>`;
  const efVote = () => {
    const sv = EF.sv || [0, 0],
      V = [EF.v[0] + sv[0], EF.v[1] + sv[1]];
    return `<div class="stu-vote"><div class="stu-side"><b>Ayblov</b><div><button ${act('vote', '0|-1')} aria-label="Kamaytirish">−</button><strong>${V[0]}</strong><button ${act('vote', '0|1')} aria-label="Qoʻshish">+</button></div></div><div class="stu-sc" style="--tilt:${Math.max(-14, Math.min(14, (V[1] - V[0]) * 3))}deg">${A.prop.scales()}</div><div class="stu-side"><b>Himoya</b><div><button ${act('vote', '1|-1')} aria-label="Kamaytirish">−</button><strong>${V[1]}</strong><button ${act('vote', '1|1')} aria-label="Qoʻshish">+</button></div></div></div>`;
  }; // talabalar telefondan bergan ovozlar (web.dosye.vote) + doskadagi qo'lda +/−
  // 09.12 (doska 12-poll): katta slayd — mavzu, yirik bosqich nomi, «nima qilamiz» bir qator, o'yin rasmi, savol soni
  const EB = {
    zanjir: (l, s) => {
      const G = l.sg.slice(EF.i, grp(l, EF.i)),
        im = s.t === 'zanjir' && OYIM.has(s.k);
      const ey = setN(l.set) && setN(l.set) !== l.nm ? setN(l.set) : '';
      return `<div class="stu-big stu-sl">${ey ? `<span class="stu-ey">${esc(ey)}</span>` : ''}<div class="stu-slb">${im ? `<span class="stu-slim" style="--im:url(/sayt/oyin/${s.k}.webp?v=${IMH})"></span>` : ''}<div><h2>${esc(s.name)}</h2><p>${esc(s.t === 'zanjir' ? GN(s.k)?.[3] || '' : 'Har kim oʻz telefonida javob beradi')}</p><p class="stu-mt">${s.n} savol · ${minOf(s)} daqiqa</p></div></div><div class="stu-slf">${G.length > 1 ? `<p class="stu-nx">Bitta xonada: ${G.map(x => esc(x.name)).join(' → ')}</p>` : '<span></span>'}${EF.code ? `<div class="stu-code">${EF.code}</div><a class="stu-b stu-lg" href="#/live/${EF.code}" ${act('back')}>Xonaga qaytish</a>` : B('lg', act('efroom'), `${I(IC.play)}Xonani ochish`)}</div></div>`;
    },
    nazorat: (l, s) => efRoom(esc(s.name), '10 savol · har kim oʻz telefonida', 'efnaz'),
    kazus: (l, s) => {
      const K = s.ref && KZ3[s.ref],
        snap = K ? K.snap.filter(x => EF.rv || !/^(Yechim|Qoida)/.test(x[0])) : null;
      return `<div class="stu-big stu-kz"><h2>${esc(K ? K.title : s.name)}</h2><div class="stu-txt">${snap ? snap.map(x => `<p><b>${esc(x[0])}.</b> ${esc(x[1])}</p>`).join('') : esc(s.txt || 'Kazus matni yozilmagan.').replace(/\n/g, '<br>')}</div>${K && !EF.rv ? B('wh sm', act('rv'), 'Yechimni koʻrsatish') : ''}${efVote()}</div>`;
    },
    metod: (l, s) => {
      mkWait(/^#\/ustoz\/efir/);
      const m = (MK?.metod || []).find(x => x.id === s.ref);
      return `<div class="stu-big stu-kz"><h2>${esc(m?.nom || s.name)}</h2>${m ? `<ol class="stu-steps">${(m.bosqich || []).map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}</div>`;
    },
    video: (l, s) => {
      vidLoad();
      const yt = s.yt || VIDS?.[l.set]?.yt,
        v = VD3[l.set];
      const media = yt
        ? `<div class="stu-vid"><iframe src="https://www.youtube-nocookie.com/embed/${esc(yt)}?rel=0" title="${esc(s.name)}" allow="fullscreen; picture-in-picture" allowfullscreen></iframe></div>`
        : v
          ? `<div class="stu-vid"><video src="${esc(v.src)}" poster="${esc(v.poster || '')}" controls playsinline></video></div>`
          : `<p>${VIDS ? 'Bu mavzuga video yoʻq.' : 'Yuklanmoqda…'}</p>`;
      return `<div class="stu-big"><h2>${esc(s.name)}</h2>${media}</div>`;
    },
    notes: (l, s) => {
      if (!l.set) return '<div class="stu-big"><p>Mavzu tanlanmagan.</p></div>';
      knWait(l.set, /^#\/ustoz\/efir/);
      const d = KN3[l.set];
      return `<div class="stu-big stu-kz"><h2>${esc(setN(l.set) || s.name)}</h2>${
        d && !d.l
          ? `<ol class="stu-steps">${knRules(d.it)
              .map(y => `<li>${esc(y.e)}${y.s ? ` <small>${esc(y.s)}</small>` : ''}</li>`)
              .join('')}</ol>`
          : '<p>Yuklanmoqda…</p>'
      }</div>`;
    },
    uy: (l, s) =>
      `<div class="stu-big"><h2>${esc(s.name)}</h2><p>Yakunlanganda shu darsda qatnashganlarga beriladi.</p>${B('lg gr', act('efend'), 'Yakunlash')}</div>`,
    sem: () =>
      `<div class="stu-big"><h2>Klassik seminar</h2><p>Quiz · Duel · Verdikt · 100 ball</p>${B('lg', 'data-s8sem=""', 'Seminarni ochish')}</div>`,
  };
  EB.sorov = EB.zanjir;
  function efir(id) {
    const l = lesOf(id);
    if (l && (!EF || EF.id !== id) && DR.live?.id === id) {
      const k = DR.live;
      EF = { id, i: k.i, j: k.j || 0, code: k.code, codes: k.codes || [], v: k.v, t0: k.t0 };
    } // sahifa yangilangan — o'sha bosqichdan
    if (!l || !EF || EF.id !== id) {
      setTimeout(() => {
        location.hash = '#/ustoz';
      }, 0);
      return '';
    }
    window.STU_BACK = '';
    efCheck();
    const s = l.sg[EF.i],
      last = EF.i >= l.sg.length - 1,
      timed = ['kazus', 'metod', 'notes'].includes(s.t);
    return `<div class="stu stu-ef"><header><div><small>${EF.i + 1} / ${l.sg.length}${(l.tags || []).length ? ` · ${l.tags.map(esc).join(', ')}` : ''}</small><h1>${esc(l.nm)}</h1></div><span class="stu-sp"></span>${timed ? `<span class="stu-clock" id="stu-clk">${clock(s, EF.t0, EF.run)}</span>${B('wh sm', act('timer'), EF.run ? 'Pauza' : 'Taymer')}` : ''}${B('wh sm', act('fs'), 'Toʻliq ekran')}${last ? '' : B('wh sm', act('efend'), 'Yakunlash')}<a class="stu-b stu-wh stu-sm" href="#/ustoz">Chiqish</a></header>
<nav class="stu-rail">${l.sg.map((x, i) => `<button class="${i === EF.i ? 'stu-on' : i < EF.i ? 'stu-done' : ''}" style="--c:var(--stu-${x.t})" ${act('efgo', i)}>${I(IC[x.t], 16)}<span>${esc(x.name)}</span></button>`).join('')}</nav>
<main>${(EB[s.t] || window.TQ.board)(l, s)}</main><footer>${B('wh', act('efgo', EF.i - 1), '‹ Oldingi')}<span class="stu-sp"></span>${last ? (s.t === 'uy' ? '' : B('lg gr', act('efend'), 'Yakunlash')) : B('lg', act('efgo', EF.i + 1), 'Keyingi ›')}</footer></div>`;
  }
  function efVotes(l) {
    const i = EF.i;
    api({ a: 'web.dars.votes', token: SES, id: l.id, i }).then(r => {
      if (!r.ok || !EF || EF.i !== i) return;
      const sv = r.v || [0, 0];
      if (String(sv) !== String(EF.sv || [0, 0])) {
        EF.sv = sv;
        route();
      }
    });
  }
  function tick() {
    if (!on(/^#\/ustoz\/efir/)) {
      clearInterval(TKT);
      TKT = 0;
      return;
    }
    const c = document.getElementById('stu-clk'),
      l = EF && lesOf(EF.id);
    if (c && l) c.textContent = clock(l.sg[EF.i], EF.t0, EF.run);
    if (!(++tick.n % 4)) efCheck();
    if (!(tick.n % 2) && l?.sg[EF.i]?.t === 'kazus') efVotes(l);
    if (!(tick.n % 2) && l) window.TQ.poll(l, EF);
  }
  tick.n = 0;

  /* ----- amallar ----- */
  let AIBUSY = 0;
  const ed = f => {
    const l = cur();
    if (!l) return;
    f(l);
    touch(l);
    redraw();
  };
  const ACT = {
    pickl: v => {
      pick(DR.les[+v]);
      redraw();
      scrollTo({ top: 0, behavior: 'smooth' });
    },
    new: () => {
      QK = { newL: 1 };
      mTopic();
    },
    topic: () => {
      QK = {};
      mTopic();
    },
    tfan: v => mTopic(v),
    tpl: () => mTpl(),
    quick: v => mQuick(v),
    tplnew: v => {
      QK = { newL: 1, tpl: v };
      mTopic();
    },
    tset: v => {
      if (QK.newL || !cur()) return QK.tpl === 'toliq' ? mOyn(`mkgo|${v}|`) : QK.tpl ? mk(v, QK.tpl) : mTur(v);
      closeAll();
      ed(x => {
        x.set = v;
        x.fanN = fans7().find(f => f.id === TPK[v]?.fan)?.n || '';
        x.nm = setN(v).slice(0, 80);
        x.sg = fit(v, x.sg).map(s => (s.t === 'kazus' ? sg('kazus', 'Kazus muhokamasi', s.n) : s)); // eski mavzu kazusi qolmasin
      });
      const l = cur();
      real(v, l.sg).then(L => {
        l.sg = L;
        touch(l);
        redraw();
      });
    },
    tag: v =>
      ed(l => {
        const T = l.tags || [];
        l.tags = T.includes(v) ? T.filter(x => x !== v) : [...T, v].slice(0, 6);
      }),
    rm: () => {
      const l = cur();
      if (!l) return;
      uiAsk('Dars oʻchirilsinmi? Natijalari saqlanadi.', { ok: 'Oʻchirish', danger: 1 }).then(y => {
        if (!y) return;
        clearTimeout(SVT);
        const drop = () => {
          DR.les = DR.les.filter(x => x !== l);
          SELL = null;
          if (on(/^#\/ustoz\/dars/)) location.hash = '#/ustoz';
          else redraw();
        };
        if (!l.id) return drop();
        api({ a: 'web.dars.del', token: SES, id: l.id }).then(r =>
          r && r.ok ? drop() : toast('Dars oʻchirilmadi — qayta urinib koʻring.'),
        );
      });
    },
    air: () => efStart(),
    addm: () => mAdd(),
    // 8-poll: AI faqat shu tugmada; o'chiq yoki xato bo'lsa dars tayyor bazadagi holicha qoladi
    aigo: () => {
      const l = cur(),
        goal = document.getElementById('stu-aiq')?.value.trim() || `${l?.nm || ''}: mavzuni mustahkamlash`;
      if (!l) return;
      if (goal.length < 10) return toast(ERR.goal);
      if (AIBUSY) return toast('AI ishlayapti, 10–30 soniya kuting…');
      AIBUSY = 1;
      toast('AI darsni boyitmoqda… 10–30 soniya');
      const fail = e => toast(`${ERR[e] || 'AI javob bermadi.'} Dars tayyor, oʻtkazavering.`);
      mkLoad();
      api({ a: 'web.dars.ai', token: SES, goal, title: setN(l.set) })
        .then(async r => {
          if (!r?.ok) return fail(r?.err);
          if (DR.ai) DR.ai.used = r.used;
          const key = s => (s.t === 'zanjir' ? s.k : s.t),
            bor = new Set(l.sg.map(key)),
            N = r.sg
              .map(s =>
                s.t === 'metod'
                  ? { ...s, ref: (MK?.metod || []).find(m => yqSoz(m.nom).some(w => yqSoz(s.name).includes(w)))?.id }
                  : s,
              )
              .filter(s => !bor.has(key(s)) && (s.t !== 'metod' || s.ref)),
            T = await real(l.set, fit(l.set, N));
          if (!T.length) return toast('AI yangi bosqich topmadi. Dars tayyor, oʻtkazavering.');
          const i = l.sg.findIndex(s => s.t === 'uy');
          l.sg.splice(i < 0 ? l.sg.length : i, 0, ...T);
          touch(l);
          if (on(/^#\/ustoz/)) redraw();
          toast(`AI ${T.length} ta bosqich qoʻshdi`);
        })
        .catch(() => fail())
        .finally(() => {
          AIBUSY = 0;
        });
    },
    izla: () => {
      SQ = document.getElementById('stu-q')?.value.trim() || '';
      if (SQ.length < 3) return toast('Mavzuni yozing.');
      redraw();
    },
    sfan: v => {
      SF = v;
      SQ = '';
      redraw();
    },
    // mavzu bosildi: dars turi tanlanadi
    sset: v => mTur(v),
    mkgo: v => mk(...v.split('|')),
    oyn: v => mOyn(v),
    oynn: v => {
      const [n, ...r] = v.split('|');
      OYN = +n;
      mOyn(r.join('|'));
    },
    oyngo: v => {
      const [pre, a, set] = v.split('|');
      closeAll();
      if (a === 'mkgo') return mk(set, 'toliq', OYN, pre, OYG[pre]);
      const l = cur();
      if (!l) return;
      real(l.set, toliqN(l.set, OYN, pre, OYG[pre])).then(L => {
        l.sg = L;
        touch(l);
        redraw();
      });
    },
    kswap: v => {
      const l = cur(),
        s = l?.sg[+v];
      if (!s) return;
      const have = l.sg.map(x => x.k),
        nx = games(l.set, 30).find(g => !have.includes(g.k));
      if (nx) ed(x => Object.assign(x.sg[+v], { k: nx.k, name: nx.name }));
    },
    addt: v => {
      const l = cur(),
        i = l.sg.length;
      closeAll();
      ed(x => x.sg.push(D[v]()));
      if (['zanjir', 'kazus', 'metod', 'video', ...ANS].includes(v)) mStage(l, i);
    },
    addlib: v => {
      const [t, k, name, n] = v.split('|'),
        l = cur();
      if (!l) return toast('Avval dars tuzing.');
      ed(x => {
        const i = x.sg.findIndex(y => y.t === 'uy');
        x.sg.splice(
          i < 0 ? x.sg.length : i,
          0,
          sg(t, name.slice(0, 60), +n, t === 'zanjir' ? { k } : k ? { ref: k } : {}),
        );
      });
      toast(`«${l.nm}» tasmasiga qoʻshildi`);
    },
    tplset: v => {
      if (!cur()) return;
      closeAll();
      const l = cur();
      real(l.set, fit(l.set, TPL[v]())).then(L => {
        l.sg = L;
        touch(l);
        redraw();
      });
    },
    sgedit: v => mStage(cur(), +v),
    kind: v => {
      const [i, k] = v.split('|'),
        t = kinds().find(x => x[0] === k);
      closeAll();
      ed(l => Object.assign(l.sg[+i], { k, name: t[2] }));
    },
    metod: v => {
      const [i, ref] = v.split('|'),
        m = MK.metod.find(x => x.id === ref);
      closeAll();
      ed(l => Object.assign(l.sg[+i], { ref, name: m.nom.slice(0, 60) }));
    },
    kzref: v => {
      const [i, ref] = v.split('|'),
        k = KZ3[ref];
      closeAll();
      ed(l => {
        Object.assign(l.sg[+i], { ref, name: k.title.slice(0, 60), n: k.min || l.sg[+i].n });
        delete l.sg[+i].txt;
      });
    },
    del: v => ed(l => l.sg.splice(+v, 1)),
    n: v => {
      const [i, d] = v.split('|').map(Number);
      ed(l => {
        const s = l.sg[i],
          L = LIM[s.t];
        s.n = Math.max(L[0], Math.min(L[1], s.n + d));
      });
    },
    mv: v => {
      const [i, d] = v.split('|').map(Number);
      ed(l => {
        const j = i + d;
        if (j >= 0 && j < l.sg.length) l.sg.splice(j, 0, l.sg.splice(i, 1)[0]);
      });
    },
    qq: v => {
      const [k, x] = v.split('|');
      QK[k] = x;
      if (k === 'f') QK.set = '';
      if (k === 'set' && !kindOk(x, QK.k)) QK.k = 'quiz';
      drawQuick();
    },
    qgo: () => {
      if (!QK.set) return toast('Avval mavzuni tanlang.');
      const t = kinds().find(x => x[0] === QK.k),
        l = {
          nm: `Tezkor oʻyin · ${setN(QK.set)}`.slice(0, 80),
          set: QK.set,
          fanN: '',
          tags: QK.tags,
          sg: [sg('zanjir', t?.[2] || 'Viktorina', 10, { k: QK.k })],
          tez: 1,
        };
      DR.les.unshift(l);
      pick(l);
      closeAll();
      efStart(1);
    },
    // natijalar
    rview: v => {
      RVIEW = v;
      redraw();
    },
    rtag: v => {
      RTAG = v;
      redraw();
    },
    run: v => mRun(v),
    runhw: v => mHw(`r:${v}`, QK.run?.set),
    stud: v => {
      const s = students(RTAG ? RUNS.filter(r => (r.tags || []).includes(RTAG)) : RUNS)[+v];
      M(
        `<h3>${esc(s.n)}</h3><p class="stu-mu">Oʻrtacha ${s.avg} · ${s.L.length} dars</p><ul class="stu-ul">${s.L.map(x => `<li><span>${esc(x.nm)} · ${dt(x.ts)}</span><b>${x.b}</b></li>`).join('')}</ul>`,
      );
    },
    runcsv: () => {
      const r = QK.run;
      csvSave(`${r.nm}-${new Date(r.ts).toISOString().slice(0, 10)}`, [
        ['Talaba', 'Ball', 'Toʻgʻri', 'Jami'],
        ...r.rows.map(p => [p.n + (p.tg ? '' : ' (mehmon)'), p.b, p.ok, p.tot]),
      ]);
    },
    rundel: v => {
      uiAsk('Bu natija oʻchirilsinmi? Qaytarib boʻlmaydi.', { ok: 'Oʻchirish', danger: 1 }).then(y => {
        if (y)
          api({ a: 'web.dars.run.del', token: SES, id: v }).then(() => {
            closeAll();
            RUNS = null;
            redraw();
          });
      });
    },
    // kutubxona va guruhlar
    shelf: v => {
      SHELF = +v;
      redraw();
    },
    stab: v => {
      STAB = +v;
      if (/^#\/ustoz\/?$/.test(location.hash)) redraw();
      else location.hash = '#/ustoz'; // dars ichidan menyu
    },
    shall: () => {
      SHALL = SHALL ? 0 : 1;
      redraw();
    },
    newcls: () => mNewCls(),
    reload: v => {
      delete RM[v];
      rmLoad(v, 1);
      route();
    },
    stu: v => {
      const [id, i] = v.split('|'),
        R = RM[id],
        r = R.rows[+i];
      M(
        `<div class="stu-st">${A.per(r.name, 'salom', 96)}<div><h3>${esc(r.name)}</h3><p class="stu-mu">${r.avg == null ? 'Natija yoʻq' : `Oʻrtacha ${r.avg}`}</p></div></div><div class="stu-bars">${r.c.map(x => `<i style="background:${x == null || x < 0 ? 'var(--stu-h0)' : ring(x)};height:${x == null ? 6 : x < 0 ? 30 : Math.max(8, x)}%"></i>`).join('')}</div>` +
          `<ul class="stu-ul">${R.cols
            .map(
              (c, j) =>
                `<li><span>${esc(c.title)} · ${colD(c)}</span><b>${r.c[j] == null ? '—' : r.c[j] < 0 ? '✓' : r.c[j]}</b></li>`,
            )
            .reverse()
            .slice(0, 12)
            .join('')}</ul>${r.n && id[0] === 'c' ? B('sm wh', act('kick', `${id}|${r.n}`), 'Sinfdan chiqarish') : ''}`,
      );
    },
    kick: v => {
      const [id, n] = v.split('|');
      uiAsk('Talaba sinfdan chiqarilsinmi? Natijalari saqlanadi.', { ok: 'Chiqarish', danger: 1 }).then(y => {
        if (y)
          api({ a: 'web.cls.kick', token: SES, id: id.slice(2), n: +n }).then(r => {
            if (!r.ok) return toast('Chiqarilmadi.');
            closeAll();
            delete RM[id];
            rmLoad(id, 1);
          });
      });
    },
    cell: v => {
      const [id, i, j] = v.split('|'),
        R = RM[id],
        x = R.rows[+i].c[+j];
      toast(
        `${R.rows[+i].name} · ${R.cols[+j].title}: ${x == null ? 'qatnashmagan' : x < 0 ? 'qatnashdi' : `${x} ball`}`,
      );
    },
    csv: v => {
      const R = RM[v];
      csvSave(`${R.nom}-jurnal`, [
        ['Talaba', ...R.cols.map(c => `${c.title} (${colD(c)})`), 'Oʻrtacha'],
        ...R.rows.map(r => [r.name, ...r.c.map(x => (x == null ? '' : x < 0 ? '+' : x)), r.avg ?? '']),
      ]);
    },
    hw: v => mHw(v),
    hwfan: v => mHw(QK.to, TP.find(t => t.fan === v)?.k),
    hwset: v => mHw(QK.to, v),
    hwgo: () => hwSend(),
    tasks: v => mTasks(v),
    invite: v => mInvite(v),
    msg: v => mMsg(v),
    taskdel: v => {
      const [c, id] = v.split('|');
      api(
        c[0] === 'g'
          ? { a: 'web.gt.del', token: SES, gr: c.slice(2), id }
          : { a: 'web.cls.task.del', token: SES, id: c.slice(2), tid: id },
      ).then(() => {
        closeAll();
        delete RM[c];
        rmLoad(c, 1);
        toast('Vazifa oʻchirildi');
      });
    },
    copy: v =>
      (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(
        () => toast('Nusxalandi'),
        () => toast(v),
      ),
    qk: (v, el) => {
      const [k, x] = v.split('|');
      QK[k] = k === 'd' ? +x : x;
      for (const b of el.parentNode.querySelectorAll('.stu-tab')) b.classList.toggle('stu-on', b === el);
    },
    // doska
    efgo: v => {
      if (+v >= 0) efGo(+v);
    },
    back: () => {
      window.STU_BACK = `#/ustoz/efir/${EF.id}`;
      LV = { code: EF.code, host: 1 };
    },
    efend: () => {
      const l = lesOf(EF.id);
      if (EF.i < l.sg.length - 1)
        return uiAsk('Dars hozir yakunlansinmi? Qolgan bosqichlar oʻtkazib yuboriladi.', { ok: 'Yakunlash' }).then(
          y => {
            if (y) efEnd();
          },
        );
      efEnd();
    },
    efroom: () => {
      const l = lesOf(EF.id),
        G = l.sg.slice(EF.i, grp(l, EF.i));
      if (!l.set) return toast('Darsda mavzu tanlanmagan.');
      openRoom({ sets: [l.set], chain: G.map(s => ({ k: s.t === 'sorov' ? 'quiz' : s.k, n: s.n })) });
    },
    efnaz: () => {
      const l = lesOf(EF.id),
        gid = quizOf(l.set);
      if (!gid) return toast(ERR.type);
      openRoom({ gid });
    },
    rv: () => {
      EF.rv = 1;
      route();
    },
    vote: v => {
      const [i, d] = v.split('|').map(Number);
      EF.v[i] = Math.max(0, EF.v[i] + d);
      liveSet();
      route();
    },
    timer: () => {
      EF.run = !EF.run;
      if (EF.run) EF.t0 = Date.now();
      route();
    },
    fs: () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.querySelector('.stu-ef')?.requestFullscreen?.();
    },
    acc: v => M(v === 'pul' ? pul7(US7) : prof7(US7.ust)), // Profil sahifasidagi «Ustoz ulushi» va «Ustoz sahifam» (st10.js pf10)
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-stu]');
    if (!el) return;
    const f = ACT[el.dataset.stu];
    if (!f) return;
    if (el.tagName !== 'A') e.preventDefault();
    if (guest && !['stab', 'shelf', 'shall', 'izla', 'sfan'].includes(el.dataset.stu)) {
      login(true);
      return;
    }
    f(el.dataset.v, el);
  });
  document.addEventListener('submit', e => {
    const f = e.target,
      F = f.dataset || {};
    if (F.stuF == null && F.stuNc == null && F.stuMsg == null) return;
    e.preventDefault();
    const d = new FormData(f, e.submitter);
    if (F.stuF != null) {
      closeAll();
      ed(l => {
        const s = l.sg[+F.stuF];
        s.name =
          String(d.get('name') || '')
            .trim()
            .slice(0, 60) || s.name;
        if (d.has('txt')) {
          s.txt = String(d.get('txt')).trim().slice(0, 1500);
          if (s.txt) delete s.ref;
        }
        if (d.has('yt')) {
          const u = String(d.get('yt')).trim(),
            m = u.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/) || u.match(/^([A-Za-z0-9_-]{11})$/);
          if (m) s.yt = m[1];
          else delete s.yt;
        }
      });
      return;
    }
    if (F.stuNc != null) {
      api({ a: 'web.cls.new', token: SES, nom: d.get('nom'), fan: QK.f, ochiq: 1 }).then(r => {
        if (r.err === 'lim') {
          closeAll();
          return vip7('cls');
        }
        if (!r.ok) return toast(ERR[r.err] || 'Sinf ochilmadi.');
        closeAll();
        us7Load(1);
      });
      return;
    }
    const k = d.get('k') || 'bc.test';
    tapi(k, { aud: 'gr', gr: QK.c.slice(2), text: String(d.get('text')).trim() }).then(r => {
      if (!r.ok) return toast(ERR[r.err] || 'Yuborilmadi.');
      if (k === 'bc.test') {
        f.querySelector('[value="bc.send"]').disabled = false;
        toast('Sinov xabari Telegramingizga bordi');
      } else {
        closeAll();
        toast('Guruhga yuborildi');
      }
    });
  });
  document.addEventListener('focusout', e => {
    const l = e.target.dataset?.stuNm != null && cur();
    if (!l) return;
    const nm = e.target.textContent.trim().slice(0, 80) || 'Dars';
    if (nm !== l.nm) {
      l.nm = nm;
      touch(l);
      redraw();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'stu-q') ACT.izla();
    if (e.key === 'Enter' && e.target.dataset?.stuNm != null) {
      e.preventDefault();
      e.target.blur();
    }
  });
  // tasmada sudrab almashtirish (kompyuter); telefonda — ‹ › tugmalari
  let from = null;
  document.addEventListener('dragstart', e => {
    const c = e.target.closest?.('.stu-sg');
    if (c) {
      from = +c.dataset.i;
      c.classList.add('stu-drag');
    }
  });
  document.addEventListener('dragover', e => {
    const c = e.target.closest?.('.stu-sg');
    if (c && from !== null) {
      e.preventDefault();
      for (const x of document.querySelectorAll('.stu-sg.stu-over')) x.classList.remove('stu-over');
      c.classList.add('stu-over');
    }
  });
  document.addEventListener('drop', e => {
    const c = e.target.closest?.('.stu-sg');
    if (c && from !== null) {
      e.preventDefault();
      const a = from;
      from = null;
      ed(l => l.sg.splice(+c.dataset.i, 0, l.sg.splice(a, 1)[0]));
    }
    from = null;
  });
  document.addEventListener('dragend', () => {
    from = null;
    for (const x of document.querySelectorAll('.stu-sg.stu-drag,.stu-sg.stu-over'))
      x.classList.remove('stu-drag', 'stu-over');
  });

  /* ----- yo'naltirish: mehmon, ariza va to'xtatilgan ustoz — eski qatlamlar; eski manzillar — bosh sahifaga (guruh manzili — Guruhlar paneliga) ----- */
  const _usS = V.ustoz;
  V.ustoz = a => {
    const k = a?.[1];
    // 20.11 (poll): mehmon Studiyani ko'radi (dars tuzish/AI/Boshlash bosilganda kirish — pastdagi [data-stu] qoidasi); serverga hech narsa yozilmaydi
    if (guest && !k) {
      DR ??= { les: [], g: 1 };
      RUNS ??= [];
      return home();
    }
    if (DR?.g) DR = RUNS = null; // kirgach mehmon namunasi o'rniga o'zining darslari yuklanadi
    // 11.12 (Sultan: «hammaga och»): ustoz bo'lmagan foydalanuvchi ham dars tuzadi (bepul limit); faqat bloklangan ustoz yopiq
    if (guest || k === 'ariza' || !US7 || (US7.ust?.holat === 'blok' && !WHO?.creator))
      return _usS(a);
    if (WHO?.creator || WHO?.staff) tkWait8();
    if (!DR) {
      drLoad();
      return '<div class="stu"><p class="stu-mu">Yuklanmoqda…</p></div>';
    }
    if (DR.err) return _usS(a);
    if (k === 'efir') {
      if (!TKT) TKT = setInterval(tick, 1000);
      return efir(a[2]);
    }
    if (k === 'dars' && a[2]) return editor(a[2]);
    if ((k === 'xona' || k === 'sinf') && a[2]) return room(k === 'sinf' ? `c-${a[2]}` : a[2]);
    if (k) setTimeout(() => history.replaceState(null, '', '#/ustoz'), 0);
    return home();
  };
  // tor ekranda sarlavhadagi rol tanlagich faqat faol rolni ko'rsatadi (studiya.css); faol rol bosilsa — qolganlari ochiladi
  document.addEventListener(
    'click',
    e => {
      const a = e.target.closest('header.tb .nv4 .rb4.cur4');
      if (!a || innerWidth > 520) return;
      const n = a.closest('.nv4');
      if (n.classList.contains('stu-open')) return;
      e.preventDefault();
      n.classList.add('stu-open');
    },
    true,
  );
  document.addEventListener(
    'click',
    e => {
      if (e.target.closest('[data-logout]')) {
        DR = null;
        RUNS = null;
        RM = {};
        EF = null;
        SELL = null;
      }
    },
    true,
  );
  // 15.11: taqdimot va javob turlari (taqdim.js) — studiya holatiga ko'prik; pult — javob bosqichi uchun telefonlar ulanadigan bo'sh xona (o'yin boshlanmaydi)
  window.STU15 = {
    IC,
    EF: () => EF,
    lesOf,
    cur,
    ed,
    M,
    liveSet,
    route: () => route(),
    // 11.12: yangi sayt Studiya generatori (?yarat=set|tpl|n|pre) — eski konstruktorda darsni shu tanlov bilan quradi
    tayyor: set => !!(SES && DR?.les && TPK[set] && kinds().length && on(/^#\/ustoz/)),
    yarat: (set, tpl, n, pre) => mk(set, TPL[tpl] ? tpl : 'toliq', n, pre),
    pult: l =>
      api({ a: 'web.live.new', token: SES, teams: 0, sets: [l.set], chain: [{ k: 'quiz', n: 1 }] }).then(r => {
        if (!r.ok) return toast(ERR[r.err] || 'Kod ochilmadi.');
        EF.code = r.code;
        EF.codes = [...EF.codes, r.code];
        liveSet();
        route();
      }),
  };
  // cls / room / reroom — telefonsiz dars (tlf.js): guruhlar, guruh ro'yxati, davomatdan keyin jurnalni yangilash
  window.STU14 = {
    cls: clsAll,
    room: id =>
      RM[id]?.rows
        ? Promise.resolve(RM[id])
        : api({ a: 'web.dars.room', token: SES, c: id }).then(r => (r.ok ? (RM[id] = r.room) : null)),
    reroom: id => {
      delete RM[id];
      if (on(/^#\/ustoz\/xona/)) rmLoad(id, 1);
    },
  };
}
