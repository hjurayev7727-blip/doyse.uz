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

  const NV = 'stroke="#1D1C19" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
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
      tab: fanN(t.fan),
      h: esc(t.title),
      chips: `<span class="dsy-chip">${fanN(t.fan)}</span>${d[1] ? `<span class="dsy-chip dsy-ok">${Math.round((d[0] / d[1]) * 100)}%</span>` : ''}`,
      cta: `<a class="dsy-b dsy-lg" href="#/talaba/dosye/t${t.k}">${ic('play')} ${d[0] ? 'Davom etamiz' : 'Boshlaymiz'}</a>`,
    };
  }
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
  // 09.12 (DOY-0043): kutubxona javoni — har fan bitta kitob (suratdagi 8 muqova), pastda davom etish va kod; ostida Mashq maydoni va Dosyelarim
  function stol(anc) {
    if (!DY) dyLoad();
    const g = stage(),
      O = (STATS.fans || []).filter(f => f.st === 'open');
    const F = [...O].sort((x, y) => fanPct(y.id) - fanPct(x.id) || (x.kurs || 1) - (y.kurs || 1)).slice(0, 7); // faollik bo'yicha, keyin 1-kurs
    const PL = [
      ['mashq-blits', 'Blits'],
      ['mashq-aqlli', 'Aqlli mashq'],
      ['duel', 'Duel'],
      ['imtihon', 'Fan imtihoni'],
      ['kunlik', 'Kun testi', 'vazifa'],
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
    if (anc)
      setTimeout(
        () => document.getElementById(anc === 'fanlar' ? 'xn' : 'dsy-' + anc)?.scrollIntoView({ behavior: 'instant' }),
        60,
      );
    const kitob = (h, n, m, i) =>
      `<a class="xn-k" href="${h}" style="--x:${[20.9, 36.1, 51.3, 66.4][i % 4]};--y:${i < 4 ? 19.4 : 53.3};--h:${i < 4 ? 29.7 : 31.2}"><b>${n}</b><span>${m}</span></a>`;
    return `<div class="dsy">${xona(
      'kutubxona',
      'Fanlar',
      F.map((x, i) => {
        const pc = fanPct(x.id);
        return kitob(`#/fanlar/${x.id}`, fanN(x.id), `${fanTopics(x.id).length} mavzu${pc ? ` · ${pc}%` : ''}`, i);
      }).join('') + kitob('#/fanlar', 'Hamma fanlar', `${O.length} fan`, 7),
      `<div class="xn-bar" data-shisha="xira"><span><small>${g.tab}</small><b>${g.h}</b></span>${g.cta}<form class="dsy-code" data-dsy="kod"><input name="kod" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="KOD" aria-label="Dars, seminar yoki sinf kodi"><button class="dsy-b dsy-nv">Kirish</button></form></div>`,
    )}
  <div class="dsy-w xn-p">
  <section id="dsy-mashq"><div class="dsy-sh"><h2>Mashq maydoni</h2><a class="dsy-tab" href="#/kashf">Hamma oʻyinlar</a></div><div class="kmp-b">${PL.map(([h, n, i]) => `<a href="#/${h}"><img src="/sayt/r17/b-${i || h}.webp?v=${IMH}" alt="" loading="lazy"><span><b>${n}</b></span></a>`).join('')}</div></section>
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
