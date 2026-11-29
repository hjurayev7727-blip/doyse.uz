/* ---------- 14.11.2026: TALABA «DOSYE STOLI» (24 + 20 + 20-poll; namuna Doyse/TALABA-DOSYE-NAMUNA-v3-1411.html tasdiqlangan).
   Stol: chapda karta (tizim tanlaydi: jonli dars → vazifa muddati → mavzu davomi → takror) + kod maydoni, o'ngda izometrik kabinet
   (unvonga qarab boyiydi). Ostida (20.11): Fanlar (4 + «Hamma fanlar»), Mashq maydoni, Dosyelarim.
   Dosye = ustoz darsi (o'tkazish, src/dosye.mjs) yoki fan mavzusi; ichi — ustoz tasmasi (o'qish rejimi), o'tilgan bosqichga muhr.
   Efir: talaba kod bilan jonli xonaga kiradi (#/live, eski pleyer); kazus/metodika bosqichida pleyer ustida o'z ekrani chiqadi.
   Klasslar «dsy-» prefiksi bilan; «oʻyin» U+02BB bilan — build «mashq»ga almashtirmaydi. Eski st8/st9/st10 talaba qatlami olib tashlandi. ---------- */
{
  const A = window.O3Art,
    DAY = 864e5,
    GAME = ['zanjir', 'nazorat', 'sorov', 'sem'];
  const svg = (p, s = 20) =>
    `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const IC = {
    play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3M21 14v7h-7"/>',
    tanish: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM9 8h6M9 12h4"/>',
    zanjir: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
    kazus: '<path d="M12 3v18M5 21h14M4 7h16M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0z"/>',
    metod:
      '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c0-3.5 2.7-6 6-6s6 2.5 6 6M15 14.5c3 0 6 1.8 6 5.5"/>',
    sorov: '<path d="M4 5h16v11H9l-5 4z"/><path d="M9 9h6M9 12h3"/>',
    nazorat: '<path d="M9 4h6v3H9zM6 6h12v15H6z"/><path d="M9 12l2 2 4-4"/>',
    uy: '<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z" fill="currentColor"/>',
    notes: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM9 8h6M9 12h4"/>',
    sem: '<path d="M4 4h16v12H4zM8 20h8M12 16v4"/>',
    fire: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
    xp: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M9 9h4.5a2 2 0 0 1 0 4H9v-6M9 13v4"/>',
    medal: '<circle cx="12" cy="14" r="6"/><path d="M8 3l4 5 4-5"/>',
    seal: '<circle cx="12" cy="10" r="6"/><path d="M8 15l-2 6 6-3 6 3-2-6M9.5 10l2 2 3.5-4"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
    rep: '<path d="M4 12a8 8 0 0 1 14-5l2-2v6h-6l2-2a5 5 0 1 0 1 6"/>',
    blits: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    brain:
      '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a3 3 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
    duel: '<path d="M5 3l7 7M19 3l-7 7M7 14l-3 3 3 3 3-3M17 14l3 3-3 3-3-3"/>',
    all: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    hand: '<path d="M8 12V5a1.5 1.5 0 0 1 3 0v6V3.5a1.5 1.5 0 0 1 3 0V11V5a1.5 1.5 0 0 1 3 0v9c0 4-2.5 7-6.5 7S5 18 4 15l-1-3a1.5 1.5 0 0 1 3-1z"/>',
  };
  const ic = (k, s) => svg(IC[k] || window.TQ?.IC[k] || IC.zanjir, s);
  const GN = { quiz: 'Viktorina', tasnif: 'Tasnif', xotira: 'Xotira' }; // 14.11: kartada xom «quiz» chiqardi — O'yinlar oynasidagi nomlar
  const T = {
    tanish: 'Tanishish',
    zanjir: 'Oʻyin',
    nazorat: 'Nazorat',
    sorov: 'Soʻrov',
    kazus: 'Kazus',
    metod: 'Metodika',
    video: 'Video',
    notes: 'Notes',
    uy: 'Uyga vazifa',
    sem: 'Seminar',
    taqdim: 'Taqdimot',
    ochiq: 'Ochiq javob',
    ovoz: 'Soʻrovnoma',
    bulut: 'Soʻz buluti',
    belgi: 'Belgilash',
    jadval: 'Jadval',
  };
  let DY = null,
    SEEN = null,
    XUL = {},
    EFT = 0,
    EFS = null;
  const rkI = () => Math.max(0, Math.min(3, RANKS.indexOf(rankOf(ME.xp || 0))));
  const fanN = id => esc((FANS[id] || [id])[0]);
  const tpOf = k => TPK[k];
  const tpSg = t => [
    { t: 'tanish', name: 'Notes', n: 3, done: !!MYRES[t.games[0]?.id] || tpProg(t)[0] > 0 },
    ...t.games.map(g => ({
      t: 'zanjir',
      name: GN[g.type] || g.type,
      gid: g.id,
      done: !!MYRES[g.id],
      sc: myBest(g)?.p,
    })),
  ];
  const tsk = x => (x.gid.startsWith('u-') ? `#/u/${x.gid.slice(2)}` : `#/o/${x.gid}`);
  const until = ms => {
    const d = Math.ceil((ms - Date.now()) / DAY);
    return d <= 0 ? 'bugun' : d === 1 ? 'ertaga' : `${d} kun`;
  };
  const lvc = () => {
    try {
      const x = JSON.parse(sessionStorage.getItem('dy_lvc') || 'null');
      return x && Date.now() - x.ts < 3 * 3600e3 ? x.code : '';
    } catch {
      return '';
    }
  };
  const seen = () => {
    if (!SEEN) SEEN = new Set(lsGet('dy_muhr') || []);
    return SEEN;
  };

  function dyLoad() {
    DY = { runs: [], live: null, wait: 1 };
    const code = lvc();
    Promise.all([
      SES ? api({ a: 'web.dosye.my', token: SES }).catch(() => ({})) : {},
      code ? api({ a: 'web.dosye.live', code }).catch(() => ({})) : {},
    ]).then(([m, l]) => {
      DY = { runs: m.runs || [], live: l?.ok && !l.off ? { ...l, code } : null, at: Date.now() };
      if (onR(/#\/talaba/)) route();
    });
  }

  /* ----- izometrik kabinet (namuna v3): xona unvonga qarab boyiydi ----- */
  const NV = 'stroke="#1D1C19" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  const pt = (x, y, z = 0) => [260 + (x - y) * 0.866, 210 + (x + y) * 0.5 - z];
  const pts = a =>
    a
      .map(p =>
        pt(...p)
          .map(v => v.toFixed(1))
          .join(','),
      )
      .join(' ');
  const pg = (a, f, o = '') => `<polygon points="${pts(a)}" fill="${f}" ${NV} ${o}/>`;
  const ln = (a, b, o = '') => {
    const p = pt(...a),
      q = pt(...b);
    return `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" ${NV} ${o}/>`;
  };
  const bx = (x, y, z, w, d, h, t, l, r) =>
    pg(
      [
        [x, y + d, z],
        [x + w, y + d, z],
        [x + w, y + d, z + h],
        [x, y + d, z + h],
      ],
      l,
    ) +
    pg(
      [
        [x + w, y, z],
        [x + w, y + d, z],
        [x + w, y + d, z + h],
        [x + w, y, z + h],
      ],
      r,
    ) +
    pg(
      [
        [x, y, z + h],
        [x + w, y, z + h],
        [x + w, y + d, z + h],
        [x, y + d, z + h],
      ],
      t,
    );
  const at = (x, y, z) => {
    const p = pt(x, y, z);
    return `left:${(p[0] / 5.2).toFixed(2)}%;top:${(p[1] / 5.2).toFixed(2)}%`;
  };
  const CUP = `<path d="M26 14h48v26a24 24 0 0 1-48 0z" fill="#F5B400" ${NV} stroke-width="8"/><path d="M26 22H10c0 16 8 24 18 24M74 22h16c0 16-8 24-18 24" fill="none" ${NV} stroke-width="8"/><path d="M50 64v16M32 100h36l-5-20H37z" fill="#C98F00" ${NV} stroke-width="8"/>`;
  function room(rk, live, ust) {
    const BC = ['#F5B400', '#B4231B', '#625D55', '#12A27A', '#F97316', '#1E9E57', '#D9D4CB', '#E5484D'],
      nb = [4, 6, 8, 8][rk];
    const books = [4, 62, 120]
      .map((z0, r) =>
        Array.from({ length: nb }, (_, k) => {
          const y = 24 + k * 14,
            h = 36 + ((k + r) % 3) * 6;
          return pg(
            [
              [33, y, z0],
              [33, y + 11, z0],
              [33, y + 11, z0 + h],
              [33, y, z0 + h],
            ],
            BC[(k + r * 3) % 8],
            'stroke-width="2"',
          );
        }).join(''),
      )
      .join('');
    const lamp = pt(232, 152, 138),
      sc = pt(150, 140, 82),
      cup = pt(268, 258, 62),
      kn = pt(260, 0, 72),
      ck = pt(170, 0, 158),
      dp = pt(100, 0, 132),
      pl = pt(274, 30, 30);
    const back = `<svg class="dsy-rs" viewBox="0 0 520 520" aria-hidden="true">${pg(
      [
        [0, 0],
        [300, 0],
        [300, 300],
        [0, 300],
      ],
      '#EBD3A0',
    )}${[60, 120, 180, 240].map(v => ln([v, 0], [v, 300], 'stroke="#D9BC80" stroke-width="2"')).join('')}
   ${pg(
     [
       [0, 0, 0],
       [0, 300, 0],
       [0, 300, 200],
       [0, 0, 200],
     ],
     '#FFF7E1',
   )}${pg(
     [
       [0, 0, 0],
       [300, 0, 0],
       [300, 0, 200],
       [0, 0, 200],
     ],
     '#FFEBBD',
   )}
   ${pg(
     [
       [0, 160, 78],
       [0, 262, 78],
       [0, 262, 168],
       [0, 160, 168],
     ],
     '#E7E5E3',
   )}${ln([0, 211, 78], [0, 211, 168])}${ln([0, 160, 123], [0, 262, 123])}
   ${pg(
     [
       [205, 0, 0],
       [272, 0, 0],
       [272, 0, 152],
       [205, 0, 152],
     ],
     live ? '#FFF1C9' : '#C98F00',
   )}${
     live
       ? ''
       : pg(
           [
             [214, 0, 12],
             [263, 0, 12],
             [263, 0, 140],
             [214, 0, 140],
           ],
           '#D9A441',
           'stroke-width="2"',
         ) + `<circle cx="${kn[0]}" cy="${kn[1]}" r="4" fill="#1D1C19"/>`
   }
   <circle cx="${ck[0]}" cy="${ck[1]}" r="15" fill="#fff" ${NV}/><path d="M${ck[0]} ${ck[1] - 8}v8l6 4" fill="none" ${NV} stroke-width="2.5"/>
   ${
     rk >= 1
       ? pg(
           [
             [68, 0, 104],
             [132, 0, 104],
             [132, 0, 162],
             [68, 0, 162],
           ],
           '#C98F00',
         ) +
         pg(
           [
             [75, 0, 111],
             [125, 0, 111],
             [125, 0, 155],
             [75, 0, 155],
           ],
           '#fff',
           'stroke-width="2"',
         ) +
         `<circle cx="${dp[0]}" cy="${dp[1] + 6}" r="6" fill="#B4231B"/>` +
         pg(
           [
             [70, 96],
             [278, 96],
             [278, 282],
             [70, 282],
           ],
           '#F5B400',
           'opacity=".9"',
         ) +
         pg(
           [
             [84, 110],
             [264, 110],
             [264, 268],
             [84, 268],
           ],
           'none',
           'stroke="#fff" stroke-width="3" stroke-dasharray="8 8"',
         )
       : ''
   }
   ${bx(3, 20, 0, 30, 124, 178, '#E7B95A', '#B9822B', '#FFF7E1')}${books}${ln([33, 20, 58], [33, 144, 58])}${ln([33, 20, 116], [33, 144, 116])}
   ${bx(262, 18, 0, 24, 24, 28, '#F09458', '#B95C28', '#E07A3F')}<g ${NV} fill="#3FA85A"><ellipse cx="${pl[0]}" cy="${pl[1] - 22}" rx="9" ry="22"/><ellipse cx="${pl[0] - 14}" cy="${pl[1] - 12}" rx="8" ry="18" transform="rotate(-32 ${pl[0] - 14} ${pl[1] - 12})"/><ellipse cx="${pl[0] + 14}" cy="${pl[1] - 12}" rx="8" ry="18" transform="rotate(32 ${pl[0] + 14} ${pl[1] - 12})"/></g>
   ${bx(168, 78, 0, 54, 36, 42, '#7A756A', '#504D46', '#625D55')}${bx(168, 72, 42, 54, 8, 66, '#7A756A', '#504D46', '#625D55')}</svg>`;
    const front = `<svg class="dsy-rs dsy-fr" viewBox="0 0 520 520" aria-hidden="true">${bx(110, 124, 0, 8, 84, 74, '#C98F00', '#9A6A1E', '#B9822B')}${bx(262, 124, 0, 8, 84, 74, '#C98F00', '#9A6A1E', '#B9822B')}${pg(
      [
        [118, 208, 22],
        [262, 208, 22],
        [262, 208, 74],
        [118, 208, 74],
      ],
      '#C98F00',
    )}
   ${bx(104, 118, 74, 172, 96, 9, '#F0C56B', '#B9822B', '#C98F00')}${bx(122, 160, 83, 52, 38, 5, '#F5B400', '#C98F00', '#D9A300')}${bx(127, 163, 88, 52, 38, 5, '#1D1C19', '#000', '#32302c')}${pg(
     [
       [136, 168, 93.5],
       [170, 168, 93.5],
       [170, 193, 93.5],
       [136, 193, 93.5],
     ],
     '#fff',
     'stroke-width="2"',
   )}
   ${pg(
     [
       [244, 134, 83],
       [262, 134, 83],
       [262, 152, 83],
       [244, 152, 83],
     ],
     '#1D1C19',
   )}${ln([253, 143, 84], [253, 143, 128])}${ln([253, 143, 128], [236, 150, 140])}
   <polygon class="dsy-glow" points="${lamp[0] - 14},${lamp[1] + 6} ${lamp[0] + 14},${lamp[1] + 6} ${lamp[0] + 44},${lamp[1] + 62} ${lamp[0] - 44},${lamp[1] + 62}" fill="#FFE08A" opacity=".7"/><path d="M${lamp[0] - 16} ${lamp[1] + 8}l8-18h16l8 18z" fill="#F5B400" ${NV}/>
   ${bx(222, 186, 83, 11, 11, 13, '#fff', '#D9D9D9', '#EEE')}${rk >= 1 ? bx(176, 182, 83, 28, 11, 9, '#A8703A', '#6E4416', '#8A5A1E') : ''}
   ${rk >= 2 ? `<g transform="translate(${sc[0]} ${sc[1]})" ${NV} fill="#F5B400"><path d="M0 0v-52M-26 -46h52" fill="none" stroke-width="4"/><circle cx="0" cy="-52" r="4"/><path d="M-26 -46l-9 20h18zM26 -46l-9 20h18z" fill="none" stroke-width="2"/><path d="M-37 -26h22a11 7 0 0 1-22 0zM15 -26h22a11 7 0 0 1-22 0z"/><path d="M-10 0h20l-3 -6h-14z"/></g>` : ''}
   ${rk >= 3 ? bx(250, 236, 0, 36, 48, 62, '#E7B95A', '#B9822B', '#D9A441') + `<g transform="translate(${cup[0] - 16} ${cup[1] - 38}) scale(.32)">${CUP}</g>` : ''}</svg>`;
    return `<div class="dsy-rm">${back}${live && ust ? `<div class="dsy-pp dsy-tc" style="${at(238, 6, -22)}"><b>${esc(ust)}</b>${A.per(ust, 'togri', 80, 1)}</div><svg class="dsy-bell" style="${at(196, 0, 176)}" viewBox="0 0 40 46"><path d="M8 32V20a12 12 0 0 1 24 0v12l4 5H4z" fill="#F5B400" ${NV}/><circle cx="20" cy="41" r="4" fill="#1D1C19"/></svg>` : ''}
   <div class="dsy-pp dsy-me" style="${at(196, 96, 72)}">${A.per(ME.name || 'Doysecha', live ? 'togri' : 'salom', 120, 1)}</div>${front}</div>`;
  }
  let IMP = 0;
  const imp = (txt, cls = '') => {
    const id = 'dsyim' + ++IMP;
    return `<svg class="dsy-imp ${cls}" viewBox="0 0 120 120" aria-label="${txt}"><defs><path id="${id}" d="M60 60m-41 0a41 41 0 1 1 82 0a41 41 0 1 1-82 0"/></defs><circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="60" cy="60" r="30" fill="none" stroke="currentColor" stroke-width="2.5"/><text font-size="12" font-weight="900" fill="currentColor"><textPath href="#${id}" textLength="250" lengthAdjust="spacing">${txt} · Doyse · ${txt} · Doyse ·</textPath></text><path d="M46 61l10 10 19-22" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  };
  const SEAL = `<svg class="dsy-tool" viewBox="0 0 100 110"><path d="M38 12h24v30l8 22H30l8-22z" fill="#B4231B" ${NV}/><rect x="20" y="64" width="60" height="16" rx="5" fill="#1D1C19" ${NV}/><rect x="12" y="86" width="76" height="14" rx="5" fill="#fff" ${NV}/></svg>`;

  /* ----- stol ----- */
  const runDone = r => !(r.tasks || []).some(t => t.open && t.best == null);
  function stage() {
    const L = DY.live;
    if (L)
      return {
        tab: 'Jonli dars',
        h: esc(L.nm),
        chips: `<span class="dsy-chip dsy-live">Efirda</span><span class="dsy-chip">${L.i + 1} / ${L.n} bosqich</span>`,
        cta: `<a class="dsy-b dsy-lg dsy-rd" href="#/live/${L.code}">${ic('play')} Darsga kirish</a>`,
        live: 1,
      };
    const T0 = DY.runs
      .flatMap(r => (r.tasks || []).filter(t => t.open && t.best == null).map(t => ({ ...t, r })))
      .sort((a, c) => a.until - c.until)[0];
    if (T0)
      return {
        tab: 'Uy vazifasi',
        h: esc(T0.r.nm),
        chips: `<span class="dsy-chip dsy-due">${ic('bell', 15)} ${until(T0.until)}</span>${T0.r.ust ? `<span class="dsy-chip">${esc(T0.r.ust)}</span>` : ''}`,
        cta: `<a class="dsy-b dsy-lg" href="${tsk(T0)}">${ic('play')} Vazifani bajarish</a><a class="dsy-b dsy-wh" href="#/talaba/dosye/r${T0.r.id}">Dosyeni koʻrish</a>`,
        ust: T0.r.ust,
      };
    const p = autoPick(),
      t = p?.[0] || nextTopic();
    const old = DY.runs.find(r => [3, 7, 21].some(d => Math.abs((Date.now() - r.ts) / DAY - d) < 0.5));
    if (old && (!t || tpProg(t)[0] === 0))
      return {
        tab: 'Takrorlash vaqti',
        h: esc(old.nm),
        chips: `<span class="dsy-chip">${ic('rep', 15)} ${Math.round((Date.now() - old.ts) / DAY)} kun oʻtdi</span>`,
        cta: `<a class="dsy-b dsy-lg dsy-gr" href="#/mashq-aqlli">${ic('rep')} Takrorlash</a><a class="dsy-b dsy-wh" href="#/talaba/dosye/r${old.id}">Dosyeni koʻrish</a>`,
      };
    if (!t)
      return {
        tab: 'Boshlaymiz',
        h: 'Birinchi mavzu',
        chips: '',
        cta: '<a class="dsy-b dsy-lg" href="#/fanlar">Fanlarni ochamiz</a>',
      };
    const d = tpProg(t);
    return {
      tab: d[0] ? 'Davom etish' : 'Boshlaymiz',
      h: esc(t.title),
      chips: `<span class="dsy-chip">${fanN(t.fan)}</span>${d[1] ? `<span class="dsy-chip dsy-ok">${Math.round((d[0] / d[1]) * 100)}%</span>` : ''}`,
      cta: `<a class="dsy-b dsy-lg" href="#/talaba/dosye/t${t.k}">${ic('play')} ${d[0] ? 'Davom etamiz' : 'Boshlaymiz'}</a>`,
    };
  }
  // 18.11: «Mashq maydoni» kartalariga mavjud 3D bannerlar (sayt/r17/b-*.webp)
  const PLIM = {
    '#/mashq-blits': 'b-mashq-blits',
    '#/mashq-aqlli': 'b-mashq-aqlli',
    '#/duel': 'b-duel',
    '#/imtihon': 'b-imtihon',
    '#/kunlik': 'b-vazifa',
    '#/kashf': 'b-kashf',
  };
  const mini = L =>
    `<div class="dsy-mini">${L.map(s => `<i class="${s.done ? 'dsy-d' : ''}" style="--c:var(--dsy-${s.t})"></i>`).join('')}</div>`;
  function folders(cl) {
    const R = DY.runs
      .filter(r => runDone(r) === cl)
      .map(r => ({
        h: `#/talaba/dosye/r${r.id}`,
        tab: r.tags?.[0] || 'Ustoz',
        dark: 1,
        fan: r.fanN || '',
        nm: r.nm,
        c: '#1D1C19',
        ic: 'sem',
        L: (r.sgL || []).map(s => ({ t: s.t, done: 1 })),
        foot: cl
          ? new Date(r.ts).toLocaleDateString('uz')
          : (r.tasks || []).find(t => t.open && t.best == null)
            ? `<span class="dsy-chip dsy-due">${ic('bell', 15)} vazifa</span>`
            : `<span class="dsy-chip">${r.b ?? '—'}</span>`,
      }));
    const topics = TP.filter(t => {
      const d = tpProg(t);
      return d[1] && (cl ? d[0] === d[1] : d[0] > 0 && d[0] < d[1]);
    })
      .slice(0, 12)
      .map(t => {
        const d = tpProg(t);
        return {
          h: `#/talaba/dosye/t${t.k}`,
          tab: 'Oʻzim',
          fan: fanN(t.fan),
          fid: t.fan,
          nm: esc(t.title),
          c: fanColor(t.fan),
          ic: 'tanish',
          L: tpSg(t),
          foot: `<span class="dsy-chip">${Math.round((d[0] / d[1]) * 100)}%</span>`,
        };
      });
    const L = [...R, ...topics];
    if (!L.length)
      return `<p class="dsy-mu">${cl ? 'Hali yopilgan dosye yoʻq.' : 'Ochiq dosye yoʻq — fanlardan mavzu tanlang.'}</p>`;
    return `<div class="dsy-row">${L.map(f => `<a class="dsy-card dsy-hv dsy-fol${cl ? ' dsy-cl' : ''}" href="${f.h}" data-tab="${esc(f.tab)}"${f.dark ? ' style="--c:#1D1C19;--tc:#fff"' : ''}><div class="dsy-cv${f.fid ? ' dsy-im' : ''}" style="--fc:${f.c}${f.fid ? `;--im:url(/sayt/muqova/${f.fid}.webp?v=${IMH})` : ''}">${ic(f.ic, 92)}<span>${esc(f.fan)}</span></div>${cl ? imp('YOPILDI', 'dsy-ink') : ''}<h3>${f.nm}</h3>${mini(f.L)}<div class="dsy-ft">${f.foot}<span class="dsy-b dsy-sm${cl ? ' dsy-wh' : ''}">Ochish</span></div></a>`).join('')}</div>`;
  }
  // 20.11 (24-poll 1–12): Sahna → 4 fan + «Hamma fanlar» → Mashq maydoni → Dosyelarim (bo'sh bo'lsa yashirin). Raqamlar, Natijalarim va «Yana» qatori — profilda/olib tashlandi
  function stol(anc) {
    if (!DY) dyLoad();
    const g = stage(),
      O = (STATS.fans || []).filter(f => f.st === 'open');
    const F = [...O].sort((x, y) => fanPct(y.id) - fanPct(x.id) || (x.kurs || 1) - (y.kurs || 1)).slice(0, 4),
      f = F.find(x => x.id === DY?.fan); // faollik bo'yicha, keyin 1-kurs
    const PL = [
      ['#F97316', 'blits', 'Blits', '#/mashq-blits'],
      ['#625D55', 'brain', 'Aqlli mashq', '#/mashq-aqlli'],
      ['#B4231B', 'duel', 'Duel', '#/duel'],
      ['#12A27A', 'nazorat', 'Fan imtihoni', '#/imtihon'],
      ['#F5B400', 'fire', 'Kun testi', '#/kunlik'],
      ['#1D1C19', 'all', 'Hamma oʻyinlar', '#/kashf'],
    ];
    const dos = DY?.wait
      ? ''
      : DY.runs.length || TP.some(t => tpProg(t)[0] > 0)
        ? `<section id="dsy-dosyelar"><div class="dsy-sh"><h2>Dosyelarim</h2><div class="dsy-tabs">${[
            ['', 'Ochiq'],
            ['cl', 'Yopilgan'],
          ]
            .map(
              x =>
                `<button class="dsy-tab${(DY.cl ? 'cl' : '') === x[0] ? ' dsy-on' : ''}" data-dsy="cl" data-v="${x[0]}">${x[1]}</button>`,
            )
            .join('')}</div></div>${folders(!!DY.cl)}</section>`
        : '';
    if (anc) setTimeout(() => document.getElementById('dsy-' + anc)?.scrollIntoView(), 60);
    return `<div class="dsy">
  <div class="dsy-w"><section id="dsy-sahna" class="dsy-sec0"><div class="dsy-stage">
    <div class="dsy-scr" data-tab="${g.tab}"><h1>${g.h}</h1><div class="dsy-meta">${g.chips}</div><div class="dsy-cta">${g.cta}</div>
     <form class="dsy-code" data-dsy="kod"><input name="kod" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="KOD" aria-label="Dars, seminar yoki sinf kodi"><button class="dsy-b dsy-nv">Kirish</button></form></div>
    ${room(rkI(), !!g.live, g.ust || '')}</div></section>
  <section id="dsy-fanlar"><div class="dsy-sh"><h2>Fanlar</h2></div><div class="dsy-grid dsy-g5">${F.map(x => {
    const pc = fanPct(x.id);
    return `<button class="dsy-card dsy-hv dsy-fan${f === x ? ' dsy-on' : ''}" data-dsy="fan" data-k="${x.id}"><div class="dsy-fcv" style="--c:${fanColor(x.id)}">${cov12(x.id, fanColor(x.id), fanIcon(x.id, 40))}</div><h3>${fanN(x.id)}</h3><div class="dsy-bar"><i style="width:${pc}%"></i></div><span class="dsy-mu">${fanTopics(x.id).length} mavzu · ${pc}%</span></button>`;
  }).join('')}
    <a class="dsy-card dsy-hv dsy-pl dsy-all" href="#/fanlar"><i style="--c:#1D1C19">${ic('all', 34)}</i><b>Hamma fanlar</b><span class="dsy-mu">${O.length} fan</span></a></div>
   ${
     f
       ? `<div class="dsy-card dsy-fpan">${fanTopics(f.id)
           .map((t, i) => {
             const d = tpProg(t);
             return `<a class="dsy-li" href="#/talaba/dosye/t${t.k}">${COV[t.fan + '-' + t.t] ? `<img class="dsy-tim" src="${COV[t.fan + '-' + t.t]}" alt="" width="64" height="40" loading="lazy" decoding="async">` : ''}<span class="dsy-num${d[1] && d[0] === d[1] ? ' dsy-d' : ''}">${i + 1}</span><b>${esc(t.title)}</b><span class="dsy-mu">${d[1] ? Math.round((d[0] / d[1]) * 100) : 0}%</span><span class="dsy-b dsy-sm${d[0] ? ' dsy-wh' : ''}">${d[0] ? 'Ochish' : 'Dosye ochish'}</span></a>`;
           })
           .join('')}</div>`
       : ''
   }</section>
  <section id="dsy-mashq"><div class="dsy-sh"><h2>Mashq maydoni</h2></div><div class="dsy-play">${PL.map(p => `<a class="dsy-card dsy-hv dsy-pl${PLIM[p[3]] ? ' dsy-im' : ''}" href="${p[3]}"${PLIM[p[3]] ? ` style="--im:url(/sayt/r17/${PLIM[p[3]]}.webp?v=${IMH})"` : ''}><i style="--c:${p[0]}">${ic(p[1], 34)}</i><b>${p[2]}</b></a>`).join('')}</div></section>
  ${dos}</div></div>`;
  }

  /* ----- dosye ichi: ustoz tasmasi (o'qish rejimi) ----- */
  function tpDos(id) {
    const t = tpOf(id.slice(1));
    if (!t) return null;
    const L = tpSg(t),
      d = tpProg(t),
      p = d[1] ? Math.round((d[0] / d[1]) * 100) : 0,
      act = (s, i) => (i === 0 ? `href="#/fanlar/${t.fan}/${t.k}"` : `data-play="${s.gid}"`),
      n = L.find(s => !s.done);
    return {
      L,
      p,
      act,
      H: { tab: `Oʻzim · ${fanN(t.fan)}`, nm: esc(t.title), chips: `<span class="dsy-chip">${fanN(t.fan)}</span>` },
      sub: n
        ? `<a class="dsy-b dsy-lg" ${act(n, L.indexOf(n))}>${ic('play')} ${p ? 'Davom etish' : 'Boshlash'}</a>`
        : `<a class="dsy-b dsy-lg dsy-gr" href="#/fanlar/${t.fan}/${t.k}">${ic('rep')} Takrorlash</a>`,
    };
  }
  function runDos(id) {
    const r = DY.runs.find(x => 'r' + x.id === id);
    if (!r) return null;
    const L = [
      ...(r.sgL || []).filter(s => s.t !== 'uy').map(s => ({ ...s, done: 1 })),
      ...(r.tasks || []).map(t => ({
        t: 'uy',
        name: t.title,
        done: t.best != null,
        sc: t.best != null && t.n ? Math.round((t.best / t.n) * 100) : null,
        href: tsk(t),
        due: t.open ? until(t.until) : '',
      })),
    ];
    const p = L.length ? Math.round((L.filter(s => s.done).length / L.length) * 100) : 100,
      n = L.find(s => !s.done && s.href);
    return {
      L,
      p,
      act: s => (s.href ? `href="${s.href}"` : ''),
      H: {
        tab: `${esc(r.tags?.[0] || 'Ustoz darsi')}${r.fanN ? ` · ${esc(r.fanN)}` : ''}`,
        nm: esc(r.nm),
        chips: `<span class="dsy-chip">${new Date(r.ts).toLocaleDateString('uz')}</span>${r.b != null ? `<span class="dsy-chip dsy-ok">${r.b} ball · ${r.place}-oʻrin</span>` : ''}`,
        ust: r.ust,
      },
      sub: n
        ? `<a class="dsy-b dsy-lg" href="${n.href}">${ic('play')} Vazifani bajarish</a>`
        : `<a class="dsy-b dsy-lg" href="#/talaba/xulosa/${r.id}">Dars xulosasi</a>`,
    };
  }
  function dosye(id) {
    if (!DY) dyLoad();
    if (id[0] !== 't' && (!DY || DY.wait)) return '<div class="dsy dsy-w"><p class="dsy-mu">Yuklanmoqda…</p></div>';
    const D = id[0] === 't' ? tpDos(id) : runDos(id);
    if (!D) return '<div class="dsy dsy-w"><p class="dsy-mu">Dosye topilmadi.</p></div>';
    const { L, p, act, H, sub } = D;
    const S = seen(),
      fresh = L.map((s, i) => s.done && !S.has(`${id}:${i}`)),
      now = L.findIndex(s => !s.done);
    if (fresh.some(Boolean)) {
      L.forEach((s, i) => {
        if (s.done) S.add(`${id}:${i}`);
      });
      lsSet('dy_muhr', [...S].slice(-600));
      if (fresh.filter(Boolean).length < L.length || p === 100) setTimeout(() => slam(p === 100), 300);
    }
    const card = (s, i) => {
      const a = act(s, i),
        tag = a ? 'a' : 'div';
      return `<${tag} class="dsy-fc${i === now ? ' dsy-now' : ''}${s.done ? ' dsy-dn' : ''}" style="--i:${i};--c:var(--dsy-${s.t})" ${a}><div class="dsy-hd">${ic(s.t, 17)} ${T[s.t] || ''}</div><div class="dsy-bd"><h3>${esc(s.name || '')}</h3>${s.sc != null ? `<span class="dsy-chip dsy-ok">${s.sc}%</span>` : s.due ? `<span class="dsy-chip dsy-due">${ic('bell', 15)} ${s.due}</span>` : ''}${i === now && a ? `<span class="dsy-b">${ic('play')} ${s.t === 'uy' ? 'Bajarish' : 'Boshlash'}</span>` : ''}</div>${s.done ? imp('BAJARILDI', fresh[i] ? 'dsy-hit' : '') : ''}</${tag}>`;
    };
    return `<div class="dsy dsy-w dsy-ed"><a class="dsy-back" href="#/talaba">${ic('back')} Stol</a>
   <div class="dsy-dh" data-tab="${H.tab}"><div><h1>${H.nm}</h1><div class="dsy-meta">${H.chips}</div><div class="dsy-cta">${sub}</div></div>${H.ust ? `<div class="dsy-ust">${A.per(H.ust, 'salom', 84, 1)}${esc(H.ust)}</div>` : '<span></span>'}<div class="dsy-ring" style="--p:${p}"><b>${p}%</b></div></div>
   <div class="dsy-film"><div class="dsy-track">${L.map(card).join('')}</div></div></div>`;
  }
  function slam(cl) {
    const o = document.createElement('div');
    o.className = 'dsy-stp';
    o.innerHTML = `<div class="dsy-pad">${SEAL}${imp(cl ? 'YOPILDI' : 'BAJARILDI', `dsy-hit${cl ? ' dsy-ink' : ''}`)}</div>${A.per('Doysecha', 'togri', 120, 1)}<button class="dsy-b dsy-lg">Davom</button>`;
    o.addEventListener('click', () => o.remove());
    document.body.append(o);
    setTimeout(() => o.remove(), 3200);
  }

  /* ----- dars xulosasi: shohsupa + o'z o'rni ----- */
  function xulosa(id) {
    if (!SES)
      return '<div class="dsy dsy-w dsy-ed"><div class="dsy-card"><h2>Rahmat, darsda qatnashdingiz!</h2><p class="dsy-mu">Natijangiz saqlanishi uchun keyingi darsga Telegram orqali kirib qatnashing.</p><button class="dsy-b" data-login>Kirish</button></div></div>';
    if (!id && DY && !DY.wait) id = DY.runs.find(r => Date.now() - r.ts < 3 * 3600e3)?.id; // faqat bugungi dars — eski natija yangi dars o'rniga chiqmasin
    if (!id) {
      if (!DY) dyLoad();
      return `<div class="dsy dsy-w dsy-ed"><p class="dsy-mu">${DY?.wait ? 'Yuklanmoqda…' : 'Bu dars natijasi hali yoʻq: ustoz darsni yakunlagach chiqadi. Javob bermagan boʻlsangiz, natija yozilmaydi.'}</p><a class="dsy-b" href="#/talaba">Stolga</a></div>`;
    }
    const R = XUL[id];
    if (!R) {
      api({ a: 'web.dosye.run', token: SES, id }).then(r => {
        XUL[id] = r.ok ? r.run : { err: 1 };
        if (onR(/#\/talaba\/xulosa/)) route();
      });
      return '<div class="dsy dsy-w dsy-ed"><p class="dsy-mu">Yuklanmoqda…</p></div>';
    }
    if (R.err)
      return '<div class="dsy dsy-w dsy-ed"><p class="dsy-mu">Natija topilmadi.</p><a class="dsy-b" href="#/talaba">Stolga</a></div>';
    const P = [
      [R.top[1], 2, 96, '#A8A49B'],
      [R.top[0], 1, 140, '#F5B400'],
      [R.top[2], 3, 70, '#C98F00'],
    ].filter(x => x[0]);
    return `<div class="dsy dsy-w dsy-ed"><a class="dsy-back" href="#/talaba">${ic('back')} Stol</a><h1 class="dsy-xh">${esc(R.nm)}</h1>
   <div class="dsy-shs">${P.map((x, k) => `<div class="dsy-pd" style="--i:${k}">${A.per(x[0].n, 'togri', x[1] === 1 ? 110 : 84, 1)}<span>${esc(x[0].n)} · ${x[0].b}</span><div class="dsy-bx" style="--c:${x[3]};--h:${x[2]}px">${x[1]}</div></div>`).join('')}</div>
   <div class="dsy-mine">${A.per(ME.name || 'Men', 'togri', 64, 1)}<b class="dsy-n">${R.place ? `${R.place}-oʻrin` : '—'}</b><span>${R.n} ishtirokchi</span><span class="dsy-sp"></span><b class="dsy-n">${R.b ?? '—'}</b></div>
   <div class="dsy-sum">${[
     [`${R.acc}%`, 'Sinf aniqligi'],
     [R.b ?? '—', 'Jurnalga'],
     [R.hard.length, 'Qiyin savol'],
   ]
     .map(x => `<div class="dsy-card"><b>${x[0]}</b><span>${x[1]}</span></div>`)
     .join('')}</div>
   <div class="dsy-cta dsy-ctr"><a class="dsy-b dsy-lg" href="#/mashq-aqlli">${ic('rep')} Xatolarim ustida ishlash</a><a class="dsy-b dsy-lg dsy-wh" href="#/talaba/dosye/r${id}">${ic('uy')} Uy vazifasi</a></div></div>`;
  }

  V.talaba = a => {
    if (!TP.length) return '<div class="dsy dsy-w"><p class="dsy-mu">Yuklanmoqda…</p></div>';
    const k = a?.[1];
    if (k === 'dosye') return dosye(String(a[2] || ''));
    if (k === 'xulosa') return xulosa(String(a[2] || '').replace(/[^a-z0-9]/g, ''));
    if (DY && !DY.wait && Date.now() - DY.at > 6e4) DY = null; // stolga qaytganda bir daqiqadan eski ma'lumot yangilanadi
    return stol(k === 'fanlar' || k === 'mashq' ? k : '');
  };

  /* ----- efir: talaba telefoni (jonli xona pleyeri ustida — kazus va metodika bosqichida o'z ekrani) ----- */
  const efBox = () =>
    document.getElementById('dsy-ef') ||
    Object.assign(document.body.appendChild(document.createElement('div')), { id: 'dsy-ef' });
  function efDraw(s, L) {
    const box = efBox(),
      g = s.sg,
      team = (parseInt(String(L.pid || '0').slice(-3), 36) || 0) % 2;
    if (!g || GAME.includes(g.t)) {
      box.hidden = true;
      return;
    }
    const tq = window.TQ?.T[g.t] ? window.TQ.phone(s, L) : undefined;
    if (tq === null && !box.hidden) return; // 15.11: javob turlari (taqdim.js); null — o'zgarmagan
    box.hidden = false;
    box.style.setProperty('--c', `var(--dsy-${g.t})`);
    const head = `<div class="dsy-phb">${ic(g.t, 17)} ${esc(g.name)}<b>${s.i + 1} / ${s.n}</b></div>`;
    let c;
    if (g.t === 'kazus') {
      const v = s.v || [0, 0],
        tilt = Math.max(-14, Math.min(14, (v[1] - v[0]) * 2));
      c = `<div class="dsy-sc" style="--tilt:${tilt}deg">${A.prop?.scales ? A.prop.scales() : ic('kazus', 120)}</div>${g.txt ? `<div class="dsy-txt">${esc(g.txt)}</div>` : ''}<h2>Qaysi tomon haq?</h2>
     ${
       s.voted || EFS?.voted
         ? `<div class="dsy-tal">${['Ayblov', 'Himoya'].map((o, k) => `<div><span>${o}</span><i><u style="--c:var(--dsy-${k ? 'metod' : 'kazus'});width:${Math.round((v[k] / Math.max(1, v[0] + v[1])) * 100)}%"></u></i><b>${v[k]}</b></div>`).join('')}</div><p class="dsy-mu">Ovozingiz doskaga tushdi. Asosni ogʻzaki aytishga tayyorlaning.</p>`
         : `<div class="dsy-vt">${['Ayblov', 'Himoya'].map((o, k) => `<button data-dsy="vote" data-v="${k}">${o}</button>`).join('')}</div>`
     }`;
    } else if (tq) c = tq;
    else if (g.t === 'metod')
      c = `<span class="dsy-tmr">${esc(g.name)}</span><div class="dsy-role"><span class="dsy-mu">Sizning rolingiz</span><b>${team ? 'Himoya' : 'Ayblov'}</b></div><div class="dsy-txt">Jamoangiz bilan 2 ta dalil tayyorlang. Soʻz navbati ustozda.</div><button class="dsy-b dsy-lg${EFS?.hand ? ' dsy-gr' : ''}" data-dsy="hand">${ic('hand')} ${EFS?.hand ? 'Navbatdasiz' : 'Soʻz olaman'}</button>`;
    else
      c = `<div class="dsy-wait">${A.per(ME.name || 'Doysecha', 'oylayapti', 120, 1)}<h2>Doskaga qarang</h2><p class="dsy-mu">${esc(T[g.t] || '')} — ustoz doskada koʻrsatadi.</p></div>`;
    box.innerHTML = `<div class="dsy-ph">${head}<div class="dsy-phc">${c}</div></div>`;
  }
  function efTick() {
    if (!onR(/#\/live\//)) {
      clearInterval(EFT);
      EFT = 0;
      const b = document.getElementById('dsy-ef');
      if (b) b.hidden = true;
      return;
    }
    const L = LV;
    if (!L?.code || L.host) return;
    api({ a: 'web.dosye.live', code: L.code, pid: L.pid || undefined })
      .then(s => {
        if (!s.ok) return;
        if (s.off) {
          efBox().hidden = true;
          if (EFS?.on) {
            EFS = null;
            DY = null;
            clearInterval(LVT);
            LV = null;
            document.getElementById('o3play')?.classList.remove('on');
            location.hash = '#/talaba/xulosa';
          }
          return;
        } // dars yakunlandi: pleyer yopiladi, stol ma'lumoti yangilanadi
        try {
          sessionStorage.setItem('dy_lvc', JSON.stringify({ code: L.code, ts: Date.now() }));
        } catch {}
        if (EFS?.i !== s.i) EFS = { on: 1, i: s.i };
        if (s.code && s.code !== L.code && GAME.includes(s.sg?.t)) {
          location.hash = `#/live/${s.code}`;
          return;
        }
        EFS.voted ||= s.voted;
        efDraw(s, L);
      })
      .catch(() => {});
  }
  const _lv = V.live;
  V.live = a => {
    const h = _lv(a);
    if (!EFT) {
      EFT = setInterval(efTick, 2000);
      setTimeout(efTick, 600);
    }
    return h;
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-dsy]');
    if (!el || el.tagName === 'FORM') return;
    const k = el.dataset.dsy;
    if (k === 'cl') {
      DY.cl = !!el.dataset.v;
      route();
    } else if (k === 'fan') {
      DY.fan = DY.fan === el.dataset.k ? null : el.dataset.k;
      route();
    } else if (k === 'vote') {
      const L = LV;
      el.disabled = true;
      api({ a: 'web.dosye.vote', code: L.code, pid: L.pid, v: +el.dataset.v }).then(r => {
        if (r.ok) {
          EFS.voted = 1;
          efTick();
        } else toast(r.err === 'pid' ? 'Avval xonaga kiring.' : 'Ovoz qabul qilinmadi.');
      });
    } else if (k === 'hand') {
      EFS.hand = 1;
      efTick();
    }
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('form[data-dsy="kod"]');
    if (!f) return;
    e.preventDefault();
    const v = f.kod.value.trim();
    if (/^\d{6}$/.test(v.replace(/\s/g, '')))
      try {
        sessionStorage.setItem('dy_lvc', JSON.stringify({ code: v.replace(/\s/g, ''), ts: Date.now() }));
      } catch {}
    darsJoin(v);
  });
}
