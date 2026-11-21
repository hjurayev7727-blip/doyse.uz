/* ---------- 15.11.2026: TELEFONSIZ DARS (12-poll + 2-bosqich 12-poll; namuna DOYSE/TELEFONSIZ-NAMUNA-1511.html).
   Doskaning oʻzida ishlaydi — talabaga telefon, QR va internet kerak emas. Sahna — SUD ZALI: har jamoa oʻz minbarida (Doysecha),
   toʻgʻri javobda hakam bolgʻachasi uriladi va muhr bosiladi, ball — minbar ortidagi ustun koʻtariladi; yakunda hakam gʻolibni eʼlon qiladi.
   Savol turlari (ogʻzaki): Test · Ochiq javob (dalil kartochkalari + muhr) · Soʻrovnoma (tarozi/ustunlar) · Soʻz buluti (devordagi yozuvlar).
   Asboblar (shaharcha fonida): ism gʻildiragi, guruhlarga boʻlish, taymer va ball, davomat (jurnalga: web.dars.att).
   Roʻyxat — guruh xonasidan (STU14.room) yoki ustoz yozgan ismlar. Oʻyin natijasi saqlanmaydi (faqat doskada).
   Klasslar «tlf-» prefiksi bilan; «oʻyin» U+02BB bilan — build «mashq»ga almashtirmaydi. ---------- */
{
  const A = window.O3Art,
    I = (d, s = 22) => ic2(d, s);
  const LITE = matchMedia('(prefers-reduced-motion:reduce)').matches || (navigator.deviceMemory || 8) <= 2; // kuchsiz qurilmada harakat yengil (oyin3core LITE bilan bir xil)
  const TC = ['#F5B400', '#1F1F1F', '#3CC47C', '#FF6B6B', '#A19C93', '#FF9F45'],
    TN = ['Advokatlar', 'Prokurorlar', 'Sudyalar', 'Tergovchilar', 'Notariuslar', 'Ekspertlar'];
  const JUDGE = 'Sud raisi'; // ismdan Doysecha buyumi tanlanadi — shu ismda hakam qalpogʻi
  const IC = {
    play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    fs: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    snd: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 010 7"/>',
    mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9l5 6M21 9l-5 6"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/>',
    grp: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c0-3.5 2.7-6 6-6s6 2.5 6 6M15 14.5c3 0 6 1.8 6 5.5"/>',
    clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
  };
  const TYP = [
    ['test', 'Test'],
    ['ochiq', 'Ochiq javob'],
    ['sorov', 'Soʻrovnoma'],
    ['soz', 'Soʻz buluti'],
  ];
  const S = { c: '', nom: '', names: [], teams: null, sc: [], sc0: [], n: 3, mute: false, att: new Set() };
  const P = { t: 'test', q: 8, oral: 0, steal: 1, sec: 30, f: '', set: '', qt: '', opt: 'Ha\nYoʻq' };
  const W = { pool: [], rot: 0, last: '', norep: 1, busy: false },
    T = { left: 180, set: 180, run: false, end: false };
  let G = null,
    tk = 0,
    cur = null,
    ret = null,
    AC = null,
    FX = ''; // FX — keyingi chizishda bir marta oʻynaladigan effekt (ok | no)

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shuf = a => {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };
  const split = n => {
    const t = Array.from({ length: n }, () => []);
    shuf(S.names).forEach((x, i) => {
      t[i % n].push(x);
    });
    S.teams = t;
    S.n = n;
    S.sc = t.map(() => 0);
    S.sc0 = t.map(() => 0);
  };
  const need = () => {
    if (!S.teams) split(clamp(S.n, 2, Math.min(6, S.names.length)));
  };
  const maxN = () => Math.min(6, S.names.length);
  const manual = () => {
    try {
      return JSON.parse(sget('tlf_names') || '[]');
    } catch {
      return [];
    }
  };
  const rot = (s, k = 5) => {
    let n = 0;
    for (const c of String(s)) n = (n * 31 + c.charCodeAt(0)) % 997;
    return (n % (2 * k + 1)) - k;
  }; // matndan doimiy qiyalik — qayta chizishda sakramaydi
  function beep(f = 660, d = 0.14) {
    if (S.mute) return;
    try {
      AC = AC || new AudioContext();
      const o = AC.createOscillator(),
        g = AC.createGain();
      o.frequency.value = f;
      o.connect(g);
      g.connect(AC.destination);
      g.gain.setValueAtTime(0.15, AC.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + d);
      o.start();
      o.stop(AC.currentTime + d);
    } catch {
      /* ovozsiz ham ishlaydi */
    }
  }
  const knock = () => {
    beep(180, 0.09);
    setTimeout(() => beep(150, 0.12), 140);
  }; // bolgʻacha zarbi
  function setRoster(c, nom, names) {
    Object.assign(S, {
      c,
      nom,
      names: [...new Set(names.map(x => String(x || '').trim()).filter(Boolean))],
      teams: null,
      att: new Set(),
    });
    sset('tlf_c', c);
  }
  const load = id =>
    window.STU14.room(id).then(R => {
      if (!R?.rows) {
        toast('Guruh ochilmadi.');
        return false;
      }
      setRoster(
        id,
        R.nom || window.STU14.cls().find(c => c.id === id)?.nom || 'Guruh',
        R.rows.map(r => r.name),
      );
      return true;
    });

  /* ----- qobiq: sahna (sud zali yoki shaharcha) + yuqori qator ----- */
  const act = (a, v) => `data-tlf="${a}"${v == null ? '' : ` data-v="${esc(v)}"`}`;
  const B = (cls, attr, h) =>
    `<button class="stu-b ${cls
      .split(' ')
      .filter(Boolean)
      .map(x => `stu-${x}`)
      .join(' ')}" ${attr}>${h}</button>`;
  const seg = (k, v, opts) =>
    `<span class="tlf-seg">${opts.map(([x, l]) => `<button class="${String(x) === String(v) ? 'tlf-on' : ''}" ${act('set', `${k}|${x}`)}>${l}</button>`).join('')}</span>`;
  const stp = (a, v) =>
    `<span class="tlf-stp">${B('wh sm', `${act(a, -1)} aria-label="Kamaytirish"`, '−')}<b>${v}</b>${B('wh sm', `${act(a, 1)} aria-label="Koʻpaytirish"`, '+')}</span>`;
  const TH = [0, 175, 95, -45, 215, -15]; // Doysecha rangi jamoa rangiga moslanadi (asosiy rang — sariq)
  const per = (i, mood, s = 46) => A.per(TN[i], mood, s, !LITE).replace(/--hue:[^;]+;/, `--hue:${TH[i]}deg;`);
  const judge = (mood, s = 96) => A.per(JUDGE, mood, s, !LITE);
  // sud zali: yogʻoch panelli devor, baland derazalar va nur, bayroqchalar, parket; oʻyin ekranlari shu yerda
  const COURT = `<div class="tlf-wall"><i class="tlf-win"></i><i class="tlf-win tlf-r"></i><i class="tlf-beam"></i><i class="tlf-beam tlf-r"></i><span class="tlf-crest">${A.prop.scales()}</span></div><i class="tlf-pan"></i><i class="tlf-floor"></i>`;
  const box = () => {
    let e = document.getElementById('tlf');
    if (!e) {
      e = document.createElement('div');
      e.id = 'tlf';
      e.hidden = true;
      document.body.appendChild(e);
    }
    return e;
  };
  function show(title, body, fn, scene = 'town') {
    clearInterval(tk);
    cur = fn;
    const e = box();
    e.className = `tlf ${scene === 'court' ? 'tlf-court' : 'w-town'}${LITE ? ' tlf-lite' : ''}`;
    if (e.dataset.sc !== scene) {
      e.dataset.sc = scene;
      e.querySelector('.o3bg')?.remove();
      e.insertAdjacentHTML('afterbegin', `<div class="o3bg">${scene === 'court' ? COURT : A.town()}</div>`);
    } // fon faqat sahna almashganda chiziladi — bulut va nur animatsiyasi uzilmasin
    for (const x of [...e.children]) if (!x.classList.contains('o3bg')) x.remove();
    e.insertAdjacentHTML(
      'beforeend',
      `<div class="tlf-bar"><h2>${title}</h2><button class="tlf-ros" ${act('ros')}>${I(IC.grp, 18)}${esc(S.nom || 'Roʻyxat')} · ${S.names.length}</button><span class="tlf-sp"></span>${B('wh sm', `${act('mute')} aria-label="Ovoz"`, I(S.mute ? IC.mute : IC.snd))}${B('wh sm tlf-fs', `${act('fs')} aria-label="Toʻliq ekran"`, I(IC.fs))}${B('nv sm', `${act('x')} aria-label="Yopish"`, I(IC.x))}</div><div class="tlf-bd">${body}</div>`,
    );
    e.hidden = false;
    document.documentElement.classList.add('tlf-open');
    FX = '';
  }
  function close() {
    clearInterval(tk);
    G = null;
    T.run = false;
    cur = null;
    const e = box();
    e.hidden = true;
    e.innerHTML = '';
    delete e.dataset.sc;
    document.documentElement.classList.remove('tlf-open');
    if (document.fullscreenElement) document.exitFullscreen();
  }
  function open(t, cid) {
    ret = TOOLS[t];
    const id = cid || S.c || sget('tlf_c') || window.STU14.cls()[0]?.id || 'm';
    if (id === S.c && S.names.length > 1) return ret();
    if (id !== 'm') return load(id).then(ok => (ok && S.names.length > 1 ? ret() : rosR()));
    setRoster('m', 'Oʻz roʻyxatim', manual());
    return S.names.length > 1 ? ret() : rosR();
  }

  /* ----- roʻyxat: guruh yoki ustoz yozgan ismlar ----- */
  function rosR() {
    const C = window.STU14.cls();
    show(
      'Roʻyxat',
      `<div class="tlf-doc tlf-ctr"><span class="tlf-clip"></span>${S.names.length < 2 ? '<p class="tlf-mu">Kamida 2 ta ism kerak. Guruhni tanlang yoki ismlarni yozing.</p>' : ''}
    ${C.length ? `<div class="tlf-fld"><span>Guruh</span><span class="tlf-seg">${C.map(c => `<button class="${c.id === S.c ? 'tlf-on' : ''}" ${act('rosc', c.id)}>${esc(c.nom)}</button>`).join('')}</span></div>` : ''}
    <label class="tlf-lb">Oʻz roʻyxatim — har qatorda bitta ism<textarea id="tlf-ta" rows="8">${esc((S.c === 'm' ? S.names : manual()).join('\n'))}</textarea></label>
    <div class="tlf-fld">${B('', act('rosm'), 'Shu roʻyxat bilan')}${S.names.length > 1 ? B('wh', act('rosb'), 'Ortga') : ''}</div></div>`,
      rosR,
    );
  }

  /* ----- oʻyin sozlamalari: «ish varaqasi» ----- */
  const quizOf = set => (TPK[set]?.games || []).find(g => g.type === 'quiz')?.id || '';
  const inp = (k, ph, v) =>
    `<input class="tlf-in" data-tlfin="${k}" maxlength="140" placeholder="${ph}" value="${esc(v)}">`;
  function topics() {
    const F = fans7();
    P.f = P.f || TPK[P.set]?.fan || F[0]?.id || '';
    const L = TP.filter(t => t.fan === P.f && quizOf(t.k));
    return `<div class="tlf-fld"><span>Fan</span><span class="tlf-seg">${F.map(f => `<button class="${f.id === P.f ? 'tlf-on' : ''}" ${act('pf', f.id)}>${esc(f.n)}</button>`).join('')}</span></div>
    <div class="tlf-tl">${L.map(t => `<button class="${t.k === P.set ? 'tlf-on' : ''}" ${act('pset', t.k)}>${esc(t.title)}</button>`).join('') || '<p class="tlf-mu">Bu fanda savollar hali yoʻq.</p>'}</div>`;
  }
  function setupBody() {
    const t = P.t,
      team = t === 'test' || t === 'ochiq';
    const test =
      t !== 'test'
        ? ''
        : `<div class="tlf-fld"><span>Savol</span>${seg('oral', P.oral, [
            [0, 'Ekranda'],
            [1, 'Ustoz ogʻzaki soʻraydi'],
          ])}</div>${P.oral ? '' : topics()}
    <div class="tlf-fld"><span>Xato javobda</span>${seg('steal', P.steal, [
      [1, 'Keyingi jamoa oladi'],
      [0, 'Javob koʻrsatiladi'],
    ])}</div>`;
    const extra =
      t === 'sorov'
        ? `<label class="tlf-lb">Savol${inp('qt', 'Masalan: sud kimni haq deb topadi?', P.qt)}</label><label class="tlf-lb">Variantlar — har qatorda bittasi (2–6)<textarea data-tlfin="opt" rows="4">${esc(P.opt)}</textarea></label>`
        : t === 'soz'
          ? `<label class="tlf-lb">Savol${inp('qt', 'Masalan: «adolat» deganda nimani tushunasiz?', P.qt)}</label>`
          : '';
    return `<div class="tlf-doc tlf-ctr"><span class="tlf-clip"></span><h3 class="tlf-dh">Ish varaqasi</h3>
    <div class="tlf-fld"><span>Savol turi</span>${seg('t', t, TYP)}</div>${test}${extra}
    ${
      team
        ? `<div class="tlf-fld"><span>Jamoalar</span>${stp('pn', S.n)}</div><div class="tlf-fld"><span>${t === 'ochiq' ? 'Raundlar' : 'Savollar'}</span>${stp('pq', P.q)}</div>
      <div class="tlf-fld"><span>Vaqt</span>${seg('sec', P.sec, [
        [20, '20 s'],
        [30, '30 s'],
        [45, '45 s'],
        [0, 'Cheksiz'],
      ])}</div>
      <div class="tlf-chips">${S.teams.map((m, i) => `<span class="tlf-chip" style="--c:${TC[i]}">${per(i, 'salom', 26)}${TN[i]} · ${m.length}</span>`).join('')}</div>`
        : ''
    }
    <div>${B('lg', act('go'), `${I(IC.play)}Sud majlisini boshlash`)}</div></div>`;
  }
  function gSetup() {
    G = null;
    need();
    show(`Telefonsiz ${P.t === 'test' ? 'oʻyin' : TYP.find(x => x[0] === P.t)[1].toLowerCase()}`, setupBody(), gSetup);
  }
  function gStart() {
    if (P.t === 'sorov') {
      const o = P.opt
        .split('\n')
        .map(x => x.trim())
        .filter(Boolean)
        .slice(0, 6);
      if (o.length < 2) return toast('Kamida 2 ta variant yozing.');
      G = { t: 'sorov', o, v: o.map(() => 0) };
      return pR();
    }
    if (P.t === 'soz') {
      G = { t: 'soz', w: [] };
      return zR();
    }
    S.sc = S.teams.map(() => 0);
    S.sc0 = [...S.sc];
    const run = qs => {
      if (!qs.length) return toast('Bu mavzuda savollar topilmadi.');
      G = {
        t: P.t,
        i: 0,
        qs,
        turn: 0,
        stolen: false,
        done: false,
        res: '',
        off: [],
        pick: -1,
        who: '',
        left: P.sec,
        cards: [],
        best: -1,
      };
      gR();
      gTimer();
    };
    if (P.t === 'ochiq' || P.oral) return run(Array.from({ length: P.q }, () => ({ o: [], c: 1 })));
    if (!quizOf(P.set)) return toast('Avval mavzuni tanlang.');
    fetch(`/api?action=oyin&id=${quizOf(P.set)}`)
      .then(r => r.json())
      .then(
        r => run(shuf((r?.items || []).filter(x => x?.q && Array.isArray(x.o))).slice(0, P.q)),
        () => toast('Savollar yuklanmadi.'),
      );
  }
  function gTimer() {
    clearInterval(tk);
    G.left = P.sec;
    if (!P.sec) return;
    tk = setInterval(() => {
      if (!G || G.done) return;
      G.left--;
      const e = document.getElementById('tlf-tm');
      if (e) {
        e.textContent = G.left;
        e.classList.toggle('tlf-hot', G.left <= 5);
      }
      if (G.left <= 5 && G.left > 0) beep(440, 0.06);
      if (G.left <= 0) {
        if (G.t === 'ochiq') {
          clearInterval(tk);
          toast('Vaqt tugadi');
        } else gAns(-1);
      }
    }, 1000);
  }
  function gAns(i) {
    if (!G || G.done) return;
    const ok = i === G.qs[G.i].c;
    G.pick = i;
    G.who = '';
    S.sc0 = [...S.sc];
    if (ok) {
      S.sc[G.turn] += G.stolen ? 50 : 100;
      G.done = true;
      G.res = 'ok';
      FX = 'ok';
      knock();
      setTimeout(() => beep(880, 0.2), 260);
    } else if (P.steal && !G.stolen) {
      if (i >= 0) G.off.push(i);
      G.stolen = true;
      G.turn = (G.turn + 1) % S.n;
      FX = 'no';
      beep(220, 0.25);
      gTimer();
    } else {
      G.done = true;
      G.res = 'no';
      FX = 'no';
      beep(220, 0.25);
    }
    gR();
  }
  function gNext() {
    if (!G?.done) return;
    S.sc0 = [...S.sc];
    if (++G.i >= G.qs.length) return gEnd();
    Object.assign(G, {
      turn: G.i % S.n,
      stolen: false,
      done: false,
      res: '',
      off: [],
      pick: -1,
      who: '',
      cards: [],
      best: -1,
    });
    gR();
    gTimer();
  }

  /* ----- sud zali: savol varaqasi, hakam, minbarlar ----- */
  const stamp = (ok, txt) =>
    `<span class="tlf-mh ${ok ? 'tlf-mok' : 'tlf-mno'}">${txt || (ok ? 'QABUL' : 'RAD')}</span>`;
  function bench(fx) {
    const mood = fx === 'ok' ? 'golib' : fx === 'no' ? 'hechqisi' : 'oylayapti';
    return `<div class="tlf-bench${fx ? ` tlf-${fx}` : ''}"><span class="tlf-jud">${judge(mood, 104)}</span><span class="tlf-gav">${A.prop.gavel()}</span><div class="tlf-bt">${A.prop.scales('tlf-bsc')}<b>Sud</b></div></div>`;
  }
  function minbars(on) {
    const max = Math.max(100, ...S.sc);
    return `<div class="tlf-mbs">${S.teams
      .map((t, i) => {
        const up = S.sc[i] > S.sc0[i];
        return `<div class="tlf-mb${i === on ? ' tlf-on' : ''}${up ? ' tlf-up' : ''}" style="--c:${TC[i]}"><span class="tlf-pil"><i style="--h0:${(S.sc0[i] / max) * 100}%;--h:${(S.sc[i] / max) * 100}%"></i></span>
      ${up ? `<span class="tlf-plus">+${S.sc[i] - S.sc0[i]}</span>` : ''}<span class="tlf-who0">${per(i, up ? 'togri' : i === on ? 'oylayapti' : 'salom', 78)}</span>
      <div class="tlf-desk"><b>${TN[i]}</b><span class="tlf-s">${S.sc[i]}</span><small>${t.length} talaba</small></div></div>`;
      })
      .join('')}</div>`;
  }
  function testBody(q) {
    const L = 'ABCDEF',
      cls = i =>
        G.done ? (i === q.c ? 'tlf-ok' : i === G.pick ? 'tlf-no' : 'tlf-off') : G.off.includes(i) ? 'tlf-off' : '';
    if (P.oral)
      return `<div class="tlf-orl"><p class="tlf-qt">${G.done ? (G.res === 'ok' ? 'Toʻgʻri!' : 'Xato') : 'Ustoz savolni ogʻzaki soʻraydi'}</p>${G.done ? '' : `<div>${B('gr lg', act('ans', 1), `${I(IC.check)}Toʻgʻri`)}${B('lg tlf-rd', act('ans', 0), `${I(IC.x)}Xato`)}</div>`}</div>`;
    return `<p class="tlf-qt">${esc(q.q)}</p>${G.done && q.e ? `<p class="tlf-mu">${esc(q.e)}</p>` : ''}<div class="tlf-an${G.done ? ' tlf-lock' : ''}">${q.o.map((o, i) => `<button class="${cls(i)}" ${act('ans', i)}><i>${L[i] || i + 1}</i>${esc(o)}</button>`).join('')}</div>`;
  }
  // ochiq javob: jamoa javobi «dalil kartochkasi» boʻlib stolga tushadi; ustoz eng kuchlisiga muhr bosadi (+100)
  function openBody() {
    const all = G.cards.length >= S.n,
      best = G.best >= 0;
    const cards = G.cards
      .map(
        (c, k) =>
          `<button class="tlf-ev${k === G.best ? ' tlf-best' : ''}" style="--c:${TC[c.i]};--r:${rot(c.txt + k)}deg;--d:${k * 0.05}s" ${act('best', k)} ${best ? 'disabled' : ''}><span class="tlf-pin2"></span><small>${TN[c.i]}</small>${esc(c.txt)}${k === G.best ? stamp(1, 'ENG KUCHLI DALIL') : ''}</button>`,
      )
      .join('');
    return `<p class="tlf-qt tlf-ed" contenteditable="true" spellcheck="false" data-tlfin="qt" data-ph="Savolni shu yerga yozing yoki ogʻzaki bering">${esc(P.qt)}</p>
    ${best ? '' : all ? '<p class="tlf-mu">Hamma jamoa javob berdi — eng kuchli dalilga muhr bosing.</p>' : `<div class="tlf-fld tlf-say">${A.per(TN[G.turn], 'oylayapti', 40)}<input class="tlf-in" id="tlf-ans" maxlength="160" placeholder="${TN[G.turn]} javobi (qisqa)">${B('', act('put'), 'Stolga qoʻyish')}${B('wh sm', act('skip'), 'Oʻtkazish')}</div>`}
    <div class="tlf-table">${cards || '<span class="tlf-mu">Stol boʻsh — birinchi dalilni kutyapmiz</span>'}</div>`;
  }
  function gR() {
    const q = G.qs[G.i],
      fx = FX,
      done = G.t === 'ochiq' ? G.best >= 0 : G.done,
      on = done ? -1 : G.turn;
    const body = G.t === 'ochiq' ? openBody() : testBody(q);
    show(
      `${G.i + 1}-${G.t === 'ochiq' ? 'raund' : 'savol'} · ${done ? 'qaror chiqdi' : `${TN[G.turn]} soʻzlaydi`}`,
      `<div class="tlf-gm">
    <div class="tlf-doc tlf-qc${fx ? ` tlf-fx-${fx}` : ''}"><span class="tlf-clip"></span>
      <div class="tlf-top"><span class="tlf-chip">${G.i + 1} / ${G.qs.length}</span>${G.stolen && !G.done ? '<span class="tlf-chip tlf-warn">Imkoniyat oʻtdi · 50 ball</span>' : ''}${G.who ? `<span class="tlf-who">${esc(G.who)}</span>` : ''}${P.sec && !done ? `<span class="tlf-tm" id="tlf-tm">${G.left}</span>` : ''}</div>
      ${body}${G.t === 'test' && G.done ? stamp(G.res === 'ok') : G.t === 'test' && fx === 'no' ? stamp(0, 'RAD') : ''}
      <div class="tlf-nx">${done ? `<b>${G.t === 'ochiq' ? `${TN[G.cards[G.best].i]}: +100` : G.res === 'ok' ? `${TN[G.turn]}: +${G.stolen ? 50 : 100}` : 'Ball berilmadi'}</b><span class="tlf-sp"></span>${B('lg', act('next'), G.i + 1 < G.qs.length ? 'Keyingi savol' : 'Hukm eʼlon qilinsin')}` : B('wh sm', act('who'), `${I(IC.wheel, 18)}Kim javob beradi?`)}</div></div>
    ${bench(fx)}${minbars(on)}</div>`,
      gR,
      'court',
    );
    S.sc0 = [...S.sc];
  }
  function gEnd() {
    clearInterval(tk);
    const r = S.teams.map((_, i) => i).sort((a, b) => S.sc[b] - S.sc[a]),
      tie = S.sc[r[0]] === S.sc[r[1]];
    const col = k =>
      r[k] === undefined
        ? ''
        : `<div class="p${k}" style="--dl:${[1.4, 0.8, 0.3][k]}s">${per(r[k], k ? 'togri' : 'golib', k ? 92 : 128)}<b>${TN[r[k]]}</b><small>${S.sc[r[k]]} ball</small><div class="zjbx">${k ? '' : A.prop.scales()}<span>${k + 1}</span></div></div>`;
    const cf = LITE
      ? ''
      : Array.from(
          { length: 60 },
          (_, i) =>
            `<i class="zjcf" style="left:${(i * 37) % 100}%;background:${A.pal[i % 5]};animation-duration:${3 + (i % 7) * 0.45}s;animation-delay:${2 - (i % 9) * 0.22}s"></i>`,
        ).join('');
    G = null;
    knock();
    setTimeout(knock, 420);
    setTimeout(() => beep(990, 0.3), 900);
    show(
      'Sud qarori',
      `<div class="tlf-end"><div class="tlf-verd">${judge('golib', 110)}<div class="tlf-scroll"><small>Sud qarori</small><h2>${tie ? 'Durang! Ikki jamoa teng' : `Gʻolib — ${TN[r[0]]}`}</h2><span>${A.prop.gavel('tlf-vg')}</span></div></div>
    <div class="zjpod big">${col(1)}${col(0)}${col(2)}</div>
    <div class="tlf-chips">${r
      .slice(3)
      .map((i, k) => `<span class="tlf-chip">${k + 4}. ${TN[i]} · ${S.sc[i]}</span>`)
      .join(
        '',
      )}</div><div class="tlf-fld">${B('lg', act('open', 'game'), 'Yana oʻynash')}${B('wh lg', act('x'), 'Yopish')}</div><div class="tlf-cf">${cf}</div></div>`,
      null,
      'court',
    );
  }

  /* ----- soʻrovnoma: ikki variant — tarozi, koʻp variant — ustunlar ----- */
  function pR() {
    const V = G.v,
      max = Math.max(1, ...V),
      two = V.length === 2,
      tilt = clamp((V[1] - V[0]) * 4, -16, 16);
    show(
      'Soʻrovnoma',
      `<div class="tlf-gm tlf-gm1"><div class="tlf-doc tlf-qc"><span class="tlf-clip"></span><p class="tlf-qt">${esc(P.qt) || 'Qoʻl koʻtaring — ustoz sanaydi'}</p>
    ${two ? `<div class="tlf-scl"><i class="tlf-post"></i><i class="tlf-beam2" style="--t:${tilt}deg"></i>${[0, 1].map(i => `<span class="tlf-pan2" style="--c:${TC[i]};--x:${i ? 1 : -1};--dy:${(i ? 1 : -1) * Math.round(Math.sin((tilt * Math.PI) / 180) * 170)}px"><svg viewBox="0 0 110 56" aria-hidden="true"><path d="M55 3L10 54M55 3l45 51" stroke="#1D1C19" stroke-width="3" fill="none"/></svg><b>${V[i]}</b><small>${esc(G.o[i])}</small></span>`).join('')}</div>` : ''}
    <div class="tlf-polls">${G.o
      .map(
        (
          o,
          i,
        ) => `<div class="tlf-pl" style="--c:${TC[i]}"><span class="tlf-pil tlf-pbig"><i style="--h0:${(V[i] / max) * 100}%;--h:${(V[i] / max) * 100}%"></i></span><b class="tlf-pn">${V[i]}</b><p>${esc(o)}</p>
      <div>${B('wh sm', `${act('pv', `${i}|-1`)} aria-label="Ayirish"`, '−')}${B('sm', `${act('pv', `${i}|1`)} aria-label="Qoʻshish"`, '+')}</div></div>`,
      )
      .join('')}</div>
    <div class="tlf-nx"><span class="tlf-mu">Jami: ${V.reduce((a, b) => a + b, 0)} ovoz</span><span class="tlf-sp"></span>${B('wh', act('open', 'game'), 'Yangi savol')}</div></div>${bench('')}</div>`,
      pR,
      'court',
    );
  }
  /* ----- soʻz buluti: devordagi yozuvlar; takrorlangan soʻz kattalashadi ----- */
  function zR() {
    const W2 = G.w,
      max = Math.max(1, ...W2.map(x => x.n));
    show(
      'Soʻz buluti',
      `<div class="tlf-gm tlf-gm1"><div class="tlf-doc tlf-qc"><span class="tlf-clip"></span><p class="tlf-qt">${esc(P.qt) || 'Bir soʻz bilan ayting'}</p>
    <div class="tlf-fld tlf-say"><input class="tlf-in" id="tlf-w" maxlength="30" placeholder="Soʻzni yozing va Enter">${B('', act('word'), 'Devorga')}</div>
    <div class="tlf-cloud">${W2.map((w, k) => `<span class="${w.n === max && max > 1 ? 'tlf-top1' : ''}" style="--s:${0.9 + (w.n / max) * 1.6};--r:${rot(w.t, 7)}deg;--d:${k * 0.03}s">${esc(w.t)}${w.n > 1 ? `<sup>${w.n}</sup>` : ''}</span>`).join('') || '<span class="tlf-mu">Devor hali boʻsh</span>'}</div>
    <div class="tlf-nx"><span class="tlf-mu">${W2.length} ta soʻz</span><span class="tlf-sp"></span>${B('wh', act('wclr'), 'Tozalash')}${B('wh', act('open', 'game'), 'Yangi savol')}</div></div>${bench('')}</div>`,
      zR,
      'court',
    );
    setTimeout(() => document.getElementById('tlf-w')?.focus(), 0);
  }

  /* ----- ism gʻildiragi ----- */
  function wOpen() {
    Object.assign(W, { pool: [...S.names], last: '', rot: 0, busy: false });
    wR();
  }
  function wSvg() {
    const n = W.pool.length,
      a = (2 * Math.PI) / n,
      pt = (t, r) => [100 + r * Math.sin(t), 100 - r * Math.cos(t)];
    if (n === 1)
      return `<circle cx="100" cy="100" r="96" fill="${TC[0]}" stroke="#1D1C19" stroke-width="2"/><text x="100" y="60" text-anchor="middle" font-size="12" font-weight="800">${esc(W.pool[0])}</text>`;
    return W.pool
      .map((nm, i) => {
        const [x1, y1] = pt(i * a, 96),
          [x2, y2] = pt((i + 1) * a, 96),
          d = ((i + 0.5) * a * 180) / Math.PI;
        return `<path d="M100 100L${x1} ${y1}A96 96 0 0 1 ${x2} ${y2}Z" fill="${TC[i % 6]}" stroke="#1D1C19" stroke-width="1.5"/><text transform="rotate(${d - 90} 100 100)" x="188" y="103.5" text-anchor="end" font-size="${n > 24 ? 5 : n > 12 ? 8 : 11}" font-weight="800" fill="#1D1C19">${esc(String(nm).slice(0, 16))}</text>`;
      })
      .join('');
  }
  function wR() {
    show(
      'Ism gʻildiragi',
      `<div class="tlf-whl"><div class="tlf-wb"><span class="tlf-pin"></span><svg class="tlf-wl" id="tlf-wl" viewBox="0 0 200 200" style="transform:rotate(${W.rot}deg)">${wSvg()}<circle cx="100" cy="100" r="15" fill="#F5B400" stroke="#1D1C19" stroke-width="3"/></svg></div>
    <div class="tlf-wr"><div class="tlf-call"><span class="tlf-jud">${judge(W.last ? 'golib' : 'oylayapti', 86)}</span><div class="tlf-doc tlf-pick"><small>Hakam chaqiradi</small><b id="tlf-pick">${esc(W.last) || 'Kim javob beradi?'}</b></div></div>
      ${B('lg', act('spin'), `${I(IC.wheel)}Aylantirish`)}<div>${seg('norep', W.norep, [
        [1, 'Takrorlanmasin'],
        [0, 'Takrorlansin'],
      ])}</div><span class="tlf-chip">Gʻildirakda ${W.pool.length} ta ism</span></div></div>`,
      wR,
    );
  }
  function wSpin() {
    if (W.busy) return;
    if (!W.pool.length) {
      W.pool = [...S.names];
      W.rot = 0;
      wR();
    }
    const n = W.pool.length,
      i = Math.floor(Math.random() * n),
      el = document.getElementById('tlf-wl');
    W.rot = Math.ceil(W.rot / 360) * 360 + 1800 + 360 - ((i + 0.5) * 360) / n;
    W.busy = true;
    el.getBoundingClientRect();
    el.style.transform = `rotate(${W.rot}deg)`;
    const fin = () => {
      if (!W.busy || cur !== wR) return;
      W.busy = false;
      W.last = W.pool[i];
      knock();
      if (W.norep) {
        W.pool.splice(i, 1);
        W.rot = 0;
      }
      wR();
    };
    el.addEventListener('transitionend', fin, { once: true });
    setTimeout(fin, LITE ? 300 : 4300);
  } // reduced-motion'da transitionend kelmaydi

  /* ----- guruhlarga boʻlish: har jamoa — oʻz minbari ----- */
  function grR() {
    need();
    show(
      'Guruhlarga boʻlish',
      `<div class="tlf-fld tlf-tb"><span>Jamoalar soni</span>${stp('gn', S.n)}${B('wh', act('mix'), 'Qayta aralashtirish')}<span class="tlf-sp"></span>${B('', act('open', 'game'), `${I(IC.play)}Shu jamoalar bilan oʻyin`)}</div>
    <div class="tlf-cols">${S.teams.map((t, i) => `<div class="tlf-col" style="--c:${TC[i]};--d:${i * 0.08}s"><div class="tlf-h">${per(i, 'salom', 64)}<b>${TN[i]}</b></div><ol>${t.map(n => `<li>${esc(n)}</li>`).join('')}</ol></div>`).join('')}</div>`,
      grR,
    );
  }

  /* ----- taymer va ball: sud soati + minbarlar ----- */
  const mm = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  function tR() {
    need();
    const max = Math.max(5, ...S.sc);
    show(
      'Taymer va ball',
      `<div class="tlf-tmr"><div class="tlf-clk${T.end ? ' tlf-end' : ''}${T.run ? ' tlf-run' : ''}" style="--p:${T.left / T.set}"><span class="tlf-big" id="tlf-big">${mm(T.left)}</span></div><div>${seg(
        'tset',
        T.set,
        [
          [60, '1 daqiqa'],
          [180, '3 daqiqa'],
          [300, '5 daqiqa'],
          [600, '10 daqiqa'],
        ],
      )}</div>
    <div class="tlf-fld">${B('lg', act('trun'), T.run ? 'Pauza' : 'Boshlash')}${B('wh lg', act('trst'), 'Qayta')}</div>
    <div class="tlf-scs">${S.teams.map((_, i) => `<div class="tlf-sc" style="--c:${TC[i]}"><span class="tlf-pil"><i style="--h0:${(S.sc0[i] / max) * 100}%;--h:${(S.sc[i] / max) * 100}%"></i></span>${per(i, 'salom', 50)}<div class="tlf-desk"><b>${TN[i]}</b><span class="tlf-s">${S.sc[i]}</span></div><div>${B('wh sm', `${act('pt', `${i}|-1`)} aria-label="Ball ayirish"`, '−')}${B('sm', `${act('pt', `${i}|1`)} aria-label="Ball qoʻshish"`, '+')}</div></div>`).join('')}</div></div>`,
      tR,
    );
    S.sc0 = [...S.sc];
    if (T.run)
      tk = setInterval(() => {
        T.left--;
        const e = document.getElementById('tlf-big');
        if (e) {
          e.textContent = mm(T.left);
          e.parentNode.style.setProperty('--p', T.left / T.set);
        }
        if (T.left <= 0) {
          T.run = false;
          T.end = true;
          knock();
          setTimeout(knock, 400);
          setTimeout(() => beep(880, 0.3), 800);
          tR();
        }
      }, 1000);
  }

  /* ----- davomat: ish papkalari — talaba oʻz ismini bosadi, «KELDI» muhri; «Jurnalga yozish» — web.dars.att ----- */
  function dR() {
    show(
      `Davomat · ${S.att.size} / ${S.names.length}`,
      `<div class="tlf-fld tlf-tb"><b>Ismingizni bosing</b><span class="tlf-sp"></span>${B('wh', act('aall'), 'Hammasi keldi')}${B('', act('asave'), `${I(IC.check)}Jurnalga yozish`)}</div>
    <div class="tlf-att">${S.names.map((n, i) => `<button class="tlf-at${S.att.has(n) ? ' tlf-in' : ''}" style="--d:${Math.min(i, 30) * 0.02}s" ${act('at', i)}><span class="tlf-tab"></span>${A.per(n, S.att.has(n) ? 'togri' : 'salom', 44)}<b>${esc(n)}</b>${S.att.has(n) ? stamp(1, 'KELDI') : '<small>Belgilanmagan</small>'}</button>`).join('')}</div>`,
      dR,
    );
  }
  function attSave() {
    if (S.c === 'm') return toast('Bu roʻyxat guruhga bogʻlanmagan — jurnalga yozilmaydi.');
    api({ a: 'web.dars.att', token: SES, c: S.c, names: [...S.att] }).then(r => {
      if (!r.ok)
        return toast(
          ['role', 'auth', 'noust'].includes(r.err)
            ? 'Namuna rejimida saqlanmaydi.'
            : 'Saqlanmadi. Qayta urinib koʻring.',
        );
      window.STU14.reroom(S.c);
      toast(`Jurnalga yozildi: ${r.n} talaba keldi`);
    });
  }

  /* ----- amallar ----- */
  const TOOLS = { game: gSetup, wheel: wOpen, grp: grR, timer: tR, att: dR };
  function putCard() {
    const e = document.getElementById('tlf-ans'),
      t = e?.value.trim();
    if (!t) return toast('Javobni yozing.');
    G.cards.push({ i: G.turn, txt: t.slice(0, 160) });
    G.turn = (G.turn + 1) % S.n;
    FX = '';
    beep(520, 0.08);
    gR();
    setTimeout(() => document.getElementById('tlf-ans')?.focus(), 0);
  }
  function addWord() {
    const e = document.getElementById('tlf-w'),
      t = e?.value.trim().replace(/\s+/g, ' ').slice(0, 30);
    if (!t) return;
    const w = G.w.find(x => x.t.toLowerCase() === t.toLowerCase());
    if (w) w.n++;
    else G.w.push({ t, n: 1 });
    beep(600, 0.06);
    zR();
  }
  const ACT = {
    open: v => {
      const [t, c] = String(v).split('|');
      open(t, c);
    },
    x: close,
    fs: () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else box().requestFullscreen?.();
    },
    mute: () => {
      S.mute = !S.mute;
      cur?.();
    },
    ros: () => {
      if (G) return toast('Oʻyin paytida roʻyxat almashtirilmaydi.');
      ret = cur || ret;
      rosR();
    },
    rosb: () => (ret || close)(),
    rosc: v => load(v).then(ok => (ok && S.names.length > 1 ? (ret || rosR)() : rosR())),
    rosm: () => {
      const n = [
        ...new Set(
          document
            .getElementById('tlf-ta')
            .value.split('\n')
            .map(x => x.trim())
            .filter(Boolean),
        ),
      ].slice(0, 60);
      if (n.length < 2) return toast('Kamida 2 ta ism kerak.');
      sset('tlf_names', JSON.stringify(n));
      setRoster('m', 'Oʻz roʻyxatim', n);
      (ret || rosR)();
    },
    set: v => {
      const [k, x] = v.split('|'),
        n = +x;
      if (k === 'norep') {
        W.norep = n;
        if (!n) {
          W.pool = [...S.names];
          W.rot = 0;
        }
        return wR();
      }
      if (k === 'tset') {
        Object.assign(T, { set: n, left: n, run: false, end: false });
        return tR();
      }
      P[k] = k === 't' ? x : n;
      gSetup();
    },
    pn: v => {
      split(clamp(S.n + +v, 2, maxN()));
      gSetup();
    },
    pq: v => {
      P.q = clamp(P.q + +v, P.t === 'ochiq' ? 1 : 4, 20);
      gSetup();
    },
    pf: v => {
      P.f = v;
      P.set = '';
      gSetup();
    },
    pset: v => {
      P.set = v;
      gSetup();
    },
    gn: v => {
      split(clamp(S.n + +v, 2, maxN()));
      grR();
    },
    mix: () => {
      split(S.n);
      grR();
    },
    go: gStart,
    next: gNext,
    spin: wSpin,
    ans: v => gAns(+v),
    put: putCard,
    skip: () => {
      G.turn = (G.turn + 1) % S.n;
      gR();
    },
    best: v => {
      if (G.best >= 0 || !G.cards[+v]) return;
      S.sc0 = [...S.sc];
      G.best = +v;
      S.sc[G.cards[+v].i] += 100;
      G.done = true;
      clearInterval(tk);
      FX = 'ok';
      knock();
      setTimeout(() => beep(880, 0.2), 260);
      gR();
    },
    pv: v => {
      const [i, d] = v.split('|').map(Number);
      G.v[i] = Math.max(0, G.v[i] + d);
      if (d > 0) beep(560 + i * 60, 0.05);
      pR();
    },
    word: addWord,
    wclr: () => {
      G.w = [];
      zR();
    },
    who: () => {
      const t = S.teams[G.turn];
      G.who = t[Math.floor(Math.random() * t.length)];
      beep(700, 0.1);
      FX = '';
      gR();
    },
    trun: () => {
      if (T.left <= 0) T.left = T.set;
      T.end = false;
      T.run = !T.run;
      tR();
    },
    trst: () => {
      Object.assign(T, { left: T.set, run: false, end: false });
      tR();
    },
    pt: v => {
      const [i, d] = v.split('|').map(Number);
      S.sc[i] = Math.max(0, S.sc[i] + d);
      if (d > 0) beep(700, 0.05);
      tR();
    },
    at: v => {
      const n = S.names[+v];
      if (S.att.has(n)) S.att.delete(n);
      else {
        S.att.add(n);
        knock();
      }
      dR();
    },
    aall: () => {
      for (const n of S.names) S.att.add(n);
      dR();
    },
    asave: attSave,
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-tlf]');
    if (!el) return;
    const f = ACT[el.dataset.tlf];
    if (f) {
      e.preventDefault();
      f(el.dataset.v, el);
    }
  });
  // sozlama maydonlari: qayta chizishda yoʻqolmasin (P ga yoziladi); ochiq javobda savol varaqasi ham tahrirlanadi
  document.addEventListener('input', e => {
    const k = e.target.dataset?.tlfin;
    if (k) P[k] = e.target.isContentEditable ? e.target.textContent.trim().slice(0, 140) : e.target.value;
  });
  document.addEventListener('keydown', e => {
    if (!G || box().hidden) return;
    const el = e.target;
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable) {
      if (e.key === 'Enter' && !e.shiftKey) {
        if (el.id === 'tlf-ans') {
          e.preventDefault();
          putCard();
        } else if (el.id === 'tlf-w') {
          e.preventDefault();
          addWord();
        } else if (el.isContentEditable) {
          e.preventDefault();
          el.blur();
        }
      }
      return;
    }
    if (G.t !== 'test') return;
    const k = e.key.toLowerCase(),
      i = '1234'.includes(k) ? '1234'.indexOf(k) : 'abcd'.indexOf(k);
    if (G.done && (k === ' ' || k === 'enter')) {
      e.preventDefault();
      gNext();
    } else if (!G.done && !P.oral && k.length === 1 && i >= 0 && i < G.qs[G.i].o.length && !G.off.includes(i)) gAns(i);
  });
  window.addEventListener('hashchange', () => {
    if (!box().hidden) close();
  });

  /* ----- kirish nuqtalari (studiya.js): bosh sahifa kartalari va guruh xonasi tugmalari ----- */
  const CARD = [
    ['game', 'play', '#F5B400', 'Telefonsiz oʻyin', 'Sud zali: 2–6 jamoa, test, ochiq javob, soʻrovnoma'],
    ['wheel', 'wheel', '#A19C93', 'Ism gʻildiragi', 'Hakam kimni chaqiradi?'],
    ['grp', 'grp', '#1F1F1F', 'Guruhlarga boʻlish', 'Bir bosishda teng jamoalar'],
    ['timer', 'clock', '#FF9F45', 'Taymer va ball', 'Sud soati, jamoa bali'],
    ['att', 'check', '#3CC47C', 'Davomat', 'Talaba ismini oʻzi bosadi'],
  ];
  window.TLF = {
    tiles: () =>
      `<div class="tlf-tiles">${CARD.map(([t, ic, c, h, p]) => `<button class="stu-card stu-hv tlf-tl1" ${act('open', t)}><span class="tlf-i" style="--c:${c}">${I(IC[ic], 28)}</span><b>${h}</b><small>${p}</small></button>`).join('')}</div>`,
    tools: id =>
      CARD.filter(x => ['game', 'wheel', 'att'].includes(x[0]))
        .map(([t, , , h]) => B('sm wh', act('open', `${t}|${id}`), h))
        .join(''),
  };
}
