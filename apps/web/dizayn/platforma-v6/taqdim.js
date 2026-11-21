/* ---------- 15.11.2026: INTERAKTIV TAQDIMOT VA YANGI JAVOB TURLARI (12-poll, 2-bosqich).
   Dars ssenariysining yangi bosqichlari: taqdim (slaydlar: matn/rasm, tekshiruv savoli, PDF), ochiq, ovoz (soʻrovnoma), bulut (soʻz buluti),
   belgi (matndan belgilash), jadval (tasniflash). Doska — sud zali: ochiq javob = dalil kartochkasi + muhr, soʻrovnoma = tarozi,
   soʻz buluti = devordagi yozuvlar, belgilash = matnda issiqlik, jadval = toʻgʻri/xato kataklar. Chizish faqat doskada (telefonga uzatilmaydi).
   Talaba efirga jonli xona kodi bilan kiradi (talaba.js efDraw → TQ.phone). Server: src/taqdim.mjs, bosqich tozalash: dars.mjs cleanAnsSg.
   Studiya holati STU15 koʻprigi orqali (studiya.js). Klasslar «tq-» prefiksi bilan. ---------- */
{
  const A = window.O3Art,
    I = (d, s = 20) => ic2(d, s),
    U = () => window.STU15;
  const IC = {
    taqdim: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8M7 8h6M7 11h10"/>',
    ochiq: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    ovoz: '<path d="M12 3v18M5 21h14M4 7h16M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0z"/>',
    bulut: '<path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/>',
    belgi: '<path d="M4 6h16M4 10h10M4 14h16M4 18h8"/><path d="M15 9l5 5-3 3-5-5z"/>',
    jadval: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M12 4v16"/>',
    pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
    up: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
    ai: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  };
  const T = {
    taqdim: 'Taqdimot',
    ochiq: 'Ochiq javob',
    ovoz: 'Soʻrovnoma',
    bulut: 'Soʻz buluti',
    belgi: 'Matndan belgilash',
    jadval: 'Jadval',
  };
  const COL = ['#B4231B', '#625D55', '#1E9E57', '#F97316', '#12A27A', '#F28B9C'];
  const sents = t =>
    String(t || '')
      .split(/(?<=[.!?;])\s+/)
      .map(x => x.trim())
      .filter(Boolean)
      .slice(0, 30); // server bilan bir xil (dars.mjs sents)
  const S = { d: {}, rv: {}, ink: {}, pen: 0, busy: {} }; // d — yig'ma, rv — javob ochilgan, ink — chizilganlar (bosqich/slayd bo'yicha, faqat shu brauzerda)
  const key = (EF, l) => `${l.id}_${EF.i}_${l.sg[EF.i]?.t === 'taqdim' ? EF.j || 0 : 0}`;
  const act = (a, v) => `data-tq="${a}"${v == null ? '' : ` data-v="${esc(v)}"`}`;
  const B = (cls, attr, h) =>
    `<button class="stu-b ${cls
      .split(' ')
      .filter(Boolean)
      .map(x => `stu-${x}`)
      .join(' ')}" ${attr}>${h}</button>`;
  const pct = (v, N) => (N ? Math.round((v / N) * 100) : 0);
  const file = f => `/api/tq/${f}`;

  /* ----- doska ----- */
  function pult(EF) {
    // talabalar shu kod bilan ulanadi: oxirgi xona kodi yoki yangi «pult» xonasi
    const c = EF.code || EF.codes?.[EF.codes.length - 1];
    return c
      ? `<span class="tq-code" title="doyse.uz → Kod">Kod <b>${c}</b></span>`
      : B('sm', act('pult'), 'Telefonlarni ulash');
  }
  const hd = (s, x, EF) =>
    `<div class="tq-hd"><span class="tq-ic" style="--c:var(--stu-${s.t})">${I(IC[s.t], 22)}</span><div><small>${T[s.t]}</small><h2>${esc(s.q || s.name)}</h2></div><span class="tq-sp"></span>${x ? `<span class="tq-n">${x.N} javob</span>` : ''}${pult(EF)}</div>`;
  const rvBtn = k => B('wh sm', act('rv', k), S.rv[k] ? 'Javobni yopish' : 'Javobni ochish');
  const BOARD = {
    ochiq: (s, x) =>
      `<div class="tq-desk">${(x?.L || []).map((c, i) => `<button class="tq-card${c.st ? ' tq-st' : ''}" style="--r:${((i * 37) % 9) - 4}deg;--i:${i}" ${act('muhr', c.p)}><span>${esc(c.t)}</span><small>${c.st ? esc(c.n) : 'Dalil № ' + (i + 1)}</small>${c.st ? `<i class="tq-seal">${A.prop.stamp()}<b>DALIL</b></i>` : ''}</button>`).join('') || `<p class="tq-mu">${A.per('Doysecha', 'oylayapti', 90, 1)}Dalillar kutilmoqda — talabalar telefonda yozadi</p>`}</div><p class="tq-mu">Eng kuchli dalilni bosing — muhr bosiladi va muallif ismi ochiladi.</p>`,
    ovoz: (s, x) => {
      const c = x?.c || s.o.map(() => 0),
        N = x?.N || 0;
      const sc =
        s.o.length === 2
          ? `<div class="stu-sc tq-scl" style="--tilt:${Math.max(-16, Math.min(16, (c[1] - c[0]) * 3))}deg">${A.prop.scales()}</div>`
          : '';
      return `${sc}<div class="tq-pans">${s.o.map((o, i) => `<div class="tq-pan" style="--c:${COL[i % 6]};--h:${Math.max(4, pct(c[i], N))}%"><i></i><b>${pct(c[i], N)}%</b><span>${esc(o)}</span><small>${c[i]} ovoz</small></div>`).join('')}</div>`;
    },
    bulut: (s, x) => {
      const W = x?.w || [],
        m = W[0]?.[1] || 1;
      return `<div class="tq-wall">${W.map(([w, c], i) => `<span style="--s:${(1 + (c / m) * 2.4).toFixed(2)};--r:${((i * 53) % 11) - 5}deg;--c:${COL[i % 6]}">${esc(w)}</span>`).join('') || '<p class="tq-mu">Devor hali toza — soʻzlar kutilmoqda</p>'}</div>`;
    },
    belgi: (s, x, k) => {
      const c = x?.c || [],
        N = x?.N || 0,
        ok = new Set(s.ok || []);
      return `<div class="tq-txt">${sents(s.txt)
        .map(
          (g, i) =>
            `<span class="${S.rv[k] ? (ok.has(i) ? 'tq-ok' : '') : ''}" style="--h:${pct(c[i] || 0, N) / 100}">${esc(g)}<sup>${pct(c[i] || 0, N)}%</sup></span> `,
        )
        .join('')}</div>${rvBtn(k)}`;
    },
    jadval: (s, x, k) => {
      const c = x?.c || [],
        N = x?.N || 0;
      return `<table class="tq-tb"><tr><th></th>${s.cats.map(t => `<th>${esc(t)}</th>`).join('')}</tr>${s.it
        .map(
          (y, i) =>
            `<tr><td>${esc(y.x)}</td>${s.cats
              .map((_, j) => {
                const v = pct(c[i]?.[j] || 0, N),
                  good = j === y.c;
                return `<td class="${S.rv[k] ? (good ? 'tq-ok' : v >= 30 ? 'tq-no' : '') : ''}" style="--h:${v / 100}">${v}%</td>`;
              })
              .join('')}</tr>`,
        )
        .join('')}</table>${rvBtn(k)}`;
    },
  };
  function slide(l, s, EF, k) {
    const j = Math.min(EF.j || 0, Math.max(0, s.sl.length - 1)),
      g = s.sl[j],
      x = S.d[k];
    if (!g) return '<p class="tq-mu">Slaydlar yoʻq — tasmada «Taqdimot» bosqichini tahrirlang.</p>';
    let body;
    if (g.k === 'q') {
      const c = x?.c || g.o.map(() => 0),
        N = x?.N || 0;
      body = `<h2 class="tq-qq">${esc(g.q)}</h2><div class="tq-pans tq-row">${g.o.map((o, i) => `<div class="tq-pan${S.rv[k] && i === g.c ? ' tq-win' : ''}" style="--c:${COL[i % 6]};--h:${Math.max(4, pct(c[i], N))}%"><i></i><b>${pct(c[i], N)}%</b><span>${esc(o)}</span></div>`).join('')}</div><div class="tq-tools"><span class="tq-n">${N} javob</span>${rvBtn(k)}</div>`;
    } else if (g.k === 'p')
      body = `<iframe class="tq-pdf" src="${file(g.f)}#toolbar=0&view=FitH" title="${esc(g.h || 'PDF')}"></iframe>`;
    else
      body = `<div class="tq-tsl">${g.h ? `<h2>${esc(g.h)}</h2>` : ''}${g.img ? `<img src="${file(g.img)}" alt="">` : ''}${g.txt ? `<p>${esc(g.txt).replace(/\n/g, '<br>')}</p>` : ''}</div>`;
    const ink = g.k === 'q' ? '' : `<canvas class="tq-ink${S.pen ? ' tq-on' : ''}" data-k="${k}"></canvas>`;
    return `<div class="tq-sl tq-k${g.k}">${body}${ink}</div>
   <div class="tq-nav">${B('wh', act('sl', -1), '‹')}<span>${j + 1} / ${s.sl.length}</span>${B('wh', act('sl', 1), '›')}<span class="tq-sp"></span>${
     g.k === 'q'
       ? ''
       : `${[
           ['#1D1C19', 1],
           ['#B4231B', 2],
           ['#F5B400', 3],
         ]
           .map(
             ([c, n]) =>
               `<button class="tq-dot${S.pen === n ? ' tq-on' : ''}" style="--c:${c}" ${act('pen', n)} aria-label="Qalam"></button>`,
           )
           .join(
             '',
           )}${B('wh sm', act('pen', 0), S.pen ? 'Qalamni yopish' : `${I(IC.pen, 16)}Chizish`)}${B('wh sm', act('wipe', k), 'Tozalash')}`
   }</div>`;
  }
  function board(l, s) {
    const EF = U().EF(),
      k = key(EF, l),
      x = S.d[k];
    if (s.t === 'taqdim') {
      setTimeout(inkInit, 0);
      return `<div class="stu-big tq-z tq-zt">${hd(s, null, EF)}${slide(l, s, EF, k)}</div>`;
    }
    return `<div class="stu-big tq-z">${hd(s, x, EF)}${BOARD[s.t](s, x, k)}</div>`;
  }
  // har 2 s: javob turi yoki savol slaydi bo'lsa — yig'ma; o'zgarsa qayta chiziladi
  function poll(l, EF) {
    const s = l.sg[EF.i];
    if (!s || !T[s.t] || (s.t === 'taqdim' && s.sl[EF.j || 0]?.k !== 'q')) return;
    const k = key(EF, l);
    if (S.busy[k]) return;
    S.busy[k] = 1;
    api({ a: 'web.dars.ans', token: SES, id: l.id, i: EF.i, j: s.t === 'taqdim' ? EF.j || 0 : 0 }).then(r => {
      S.busy[k] = 0;
      if (!r.ok) return;
      const { ok, ...x } = r;
      if (JSON.stringify(x) !== JSON.stringify(S.d[k])) {
        S.d[k] = x;
        U().route();
      }
    });
  }

  /* ----- chizish: faqat doskada, nuqtalar 0–1 oralig'ida (o'lcham o'zgarsa ham joyida qoladi) ----- */
  function inkInit() {
    for (const c of document.querySelectorAll('canvas.tq-ink')) {
      const r = c.getBoundingClientRect();
      c.width = r.width;
      c.height = r.height;
      inkDraw(c);
    }
  }
  function inkDraw(c) {
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.lineCap = g.lineJoin = 'round';
    for (const [col, P] of S.ink[c.dataset.k] || []) {
      g.strokeStyle = col;
      g.lineWidth = Math.max(3, c.width / 260);
      g.beginPath();
      P.forEach(([x, y], i) => {
        i ? g.lineTo(x * c.width, y * c.height) : g.moveTo(x * c.width, y * c.height);
      });
      g.stroke();
    }
  }
  let line = null;
  const at = (c, e) => {
    const r = c.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  document.addEventListener('pointerdown', e => {
    const c = e.target.closest?.('canvas.tq-ink.tq-on');
    if (!c) return;
    e.preventDefault();
    c.setPointerCapture(e.pointerId);
    line = [['', '#1D1C19', '#B4231B', '#F5B400'][S.pen], [at(c, e)]];
    (S.ink[c.dataset.k] ||= []).push(line);
  });
  document.addEventListener('pointermove', e => {
    const c = e.target.closest?.('canvas.tq-ink.tq-on');
    if (!c || !line) return;
    line[1].push(at(c, e));
    inkDraw(c);
  });
  document.addEventListener('pointerup', () => {
    line = null;
  });
  addEventListener('resize', () => {
    if (document.querySelector('canvas.tq-ink')) inkInit();
  });

  /* ----- tasma muharriri: bosqich oynalari ----- */
  const nm = s => `<label>Nomi<input name="name" maxlength="60" value="${esc(s.name)}" required></label>`;
  const qf = (s, ph) =>
    `<label>Savol<input name="q" maxlength="300" value="${esc(s.q || '')}" placeholder="${ph}"></label>`;
  const lines = v =>
    String(v || '')
      .split('\n')
      .map(x => x.trim())
      .filter(Boolean);
  function edit(l, i) {
    const s = l.sg[i],
      f = h =>
        U().M(
          `<h3>${T[s.t]}</h3><form class="stu-f tq-f" data-tqf="${i}">${h}<button class="stu-b" type="submit">Saqlash</button></form>`,
        );
    if (s.t === 'taqdim') return slEdit(l, i);
    if (s.t === 'ochiq') return f(nm(s) + qf(s, 'Masalan: Sudlanuvchining harakatida qasd bormi? Asoslang.'));
    if (s.t === 'bulut') return f(nm(s) + qf(s, 'Masalan: «Adolat» soʻzini bir soʻz bilan izohlang'));
    if (s.t === 'ovoz')
      return f(
        nm(s) +
          qf(s, 'Masalan: Sud kimni haq deb topadi?') +
          `<label>Variantlar (har qatorda bittasi, 2–6 ta)<textarea name="o" rows="4">${esc(s.o.join('\n'))}</textarea></label>`,
      );
    if (s.t === 'belgi')
      return f(
        nm(s) +
          qf(s, 'Masalan: Ayblovni tasdiqlovchi gaplarni belgilang') +
          `<label>Matn (kazus yoki modda)<textarea name="txt" rows="6" maxlength="1200">${esc(s.txt)}</textarea></label>${
            sents(s.txt).length
              ? `<fieldset class="tq-ok"><legend>Toʻgʻri gaplar</legend>${sents(s.txt)
                  .map(
                    (g, j) =>
                      `<label><input type="checkbox" name="ok" value="${j}"${(s.ok || []).includes(j) ? ' checked' : ''}> ${esc(g)}</label>`,
                  )
                  .join('')}</fieldset>`
              : '<p class="stu-mu">Matnni saqlang — keyin toʻgʻri gaplarni belgilaysiz.</p>'
          }`,
      );
    if (s.t === 'jadval')
      return f(
        nm(s) +
          qf(s, 'Masalan: Aybning shaklini aniqlang') +
          `<label>Ustunlar (har qatorda bittasi, 2–4 ta)<textarea name="cats" rows="3">${esc(s.cats.join('\n'))}</textarea></label><label>Bandlar: «matn | ustun raqami» (12 tagacha)<textarea name="it" rows="6" placeholder="Oqibatini koʻzlagan | 1">${esc(s.it.map(y => `${y.x} | ${y.c + 1}`).join('\n'))}</textarea></label>`,
      );
  }
  const FORM = {
    ochiq: () => ({}),
    bulut: () => ({}),
    ovoz: d => ({ o: lines(d.get('o')).slice(0, 6) }),
    belgi: d => ({
      txt: String(d.get('txt') || '')
        .trim()
        .slice(0, 1200),
      ok: d.getAll('ok').map(Number),
    }),
    jadval: d => {
      const cats = lines(d.get('cats')).slice(0, 4);
      return {
        cats,
        it: lines(d.get('it'))
          .slice(0, 12)
          .map(x => {
            const m = x.match(/^(.*?)\s*\|\s*(\d+)\s*$/);
            return { x: (m ? m[1] : x).slice(0, 80), c: Math.max(0, Math.min(cats.length - 1, (m ? +m[2] : 1) - 1)) };
          }),
      };
    },
  };
  function slEdit(l, i, keep) {
    const s = l.sg[i],
      L = keep || s.sl,
      row = (g, j) => {
        const h =
          g.k === 'q'
            ? `<input name="q_${j}" maxlength="300" value="${esc(g.q)}" placeholder="Tekshiruv savoli"><textarea name="o_${j}" rows="3" placeholder="Variantlar, har qatorda bittasi">${esc((g.o || []).join('\n'))}</textarea><label class="tq-c">Toʻgʻri javob raqami<input name="c_${j}" type="number" min="1" max="4" value="${(g.c || 0) + 1}"></label>`
            : g.k === 'p'
              ? `<input name="h_${j}" maxlength="80" value="${esc(g.h || '')}" placeholder="PDF nomi"><input type="hidden" name="f_${j}" value="${esc(g.f)}"><small>PDF · doskada brauzer ichida ochiladi</small>`
              : `<input name="h_${j}" maxlength="120" value="${esc(g.h || '')}" placeholder="Sarlavha"><textarea name="txt_${j}" rows="3" maxlength="900" placeholder="Matn">${esc(g.txt || '')}</textarea>${g.img ? `<img src="${file(g.img)}" alt=""><input type="hidden" name="img_${j}" value="${esc(g.img)}">` : ''}`;
        return `<div class="tq-sr" data-k="${g.k}"><b>${j + 1}</b><div>${h}</div><span>${B('wh sm', act('smv', `${j}|-1`) + ' type="button" aria-label="Yuqoriga"', '↑')}${B('wh sm', act('sdel', j) + ' type="button" aria-label="Oʻchirish"', '×')}</span></div>`;
      };
    U().M(`<h3>Taqdimot</h3><form class="stu-f tq-f tq-sf" data-tqf="${i}" data-sl="1">${nm(s)}<div class="tq-sls">${L.map(row).join('') || '<p class="stu-mu">Slayd yoʻq. Mavzudan avtomatik tuzing yoki qoʻshing.</p>'}</div>
   <div class="stu-tools">${B('wh sm', act('sadd', 't') + ' type="button"', '+ Matn')}${B('wh sm', act('sadd', 'q') + ' type="button"', '+ Savol')}${B('wh sm', act('sup', 'img') + ' type="button"', `${I(IC.up, 16)}Rasm`)}${B('wh sm', act('sup', 'pdf') + ' type="button"', `${I(IC.up, 16)}PDF`)}${B('nv sm', act('sauto') + ' type="button"', `${I(IC.ai, 16)}Mavzudan avtomatik`)}</div>
   <input type="file" hidden data-tqup accept="application/pdf,image/png,image/jpeg,image/webp"><button class="stu-b" type="submit">Saqlash</button></form>`);
  }
  function slRead(f) {
    // forma → slaydlar (saqlanmagan tahrirlar yo'qolmasin: qo'shish/surishdan oldin ham o'qiladi)
    const d = new FormData(f);
    return [...f.querySelectorAll('.tq-sr')].map((r, j) => {
      const k = r.dataset.k;
      if (k === 'q') {
        const o = lines(d.get(`o_${j}`)).slice(0, 4);
        return {
          k,
          q: String(d.get(`q_${j}`) || '').trim(),
          o,
          c: Math.max(0, Math.min(o.length - 1, (+d.get(`c_${j}`) || 1) - 1)),
        };
      }
      if (k === 'p') return { k, f: String(d.get(`f_${j}`)), h: String(d.get(`h_${j}`) || '').trim() };
      return {
        k: 't',
        h: String(d.get(`h_${j}`) || '').trim(),
        txt: String(d.get(`txt_${j}`) || '').trim(),
        ...(d.get(`img_${j}`) ? { img: String(d.get(`img_${j}`)) } : {}),
      };
    });
  }
  // mavzudan: sarlavha → qoidalar (Notes) → har 3 qoidadan keyin bankdan tekshiruv savoli → shu mavzu kazusi
  async function auto(set) {
    if (!set) return [];
    knLoad(set);
    for (let n = 0; n < 25 && (!KN3[set] || KN3[set].l); n++) await new Promise(r => setTimeout(r, 200));
    const R = KN3[set]?.it ? knRules(KN3[set].it) : [],
      gid = (TPK[set]?.games || []).find(g => g.type === 'quiz')?.id;
    const Q = gid
      ? (
          (
            await fetch(`/api?action=oyin&id=${gid}`)
              .then(r => r.json())
              .catch(() => null)
          )?.items || []
        ).filter(x => x?.q && x.o?.length >= 2)
      : [];
    const L = [
      { k: 't', h: TPK[set]?.title || 'Mavzu', txt: 'Bugungi dars rejasi: qoidalar, tekshiruv savollari va kazus.' },
    ];
    R.forEach((y, n) => {
      L.push({ k: 't', h: `Qoida ${n + 1}`, txt: `${y.e}${y.s ? `\n— ${y.s}` : ''}` });
      const q = Q[Math.floor(n / 3)];
      if (n % 3 === 2 && q) L.push({ k: 'q', q: q.q, o: q.o.slice(0, 4), c: Math.min(q.c, 3) });
    });
    const kz = Object.values(KZ3).find(k => `${k.fan}-${k.t}` === set);
    if (kz)
      L.push({
        k: 't',
        h: kz.title,
        txt: kz.snap
          .filter(x => !/^(Yechim|Qoida)/.test(x[0]))
          .map(x => `${x[0]}: ${x[1]}`)
          .join('\n')
          .slice(0, 900),
      });
    return L.slice(0, 30);
  }
  function upload(fileObj, kind) {
    const lim = kind === 'pdf' ? 20 << 20 : 3 << 20;
    if (fileObj.size > lim) return Promise.resolve(toast(`Fayl juda katta: ${kind === 'pdf' ? '20' : '3'} MB gacha.`));
    toast('Yuklanmoqda…');
    return fetch('/api/tq/up', { method: 'POST', headers: { 'X-Token': SES || '' }, body: fileObj })
      .then(r => r.json())
      .catch(() => ({ err: 'net' }))
      .then(r =>
        r.ok
          ? r.f
          : toast(
              {
                type: 'Faqat PDF yoki rasm (PNG, JPG, WEBP).',
                size: 'Fayl juda katta.',
                slow: 'Juda koʻp yuklash. Birozdan keyin.',
                noust: 'Ustoz maqomi kerak.',
              }[r.err] || 'Yuklanmadi.',
            ),
      );
  }

  /* ----- talaba telefoni (efirda) ----- */
  const P = { k: '', ans: -1, sel: {} };
  function phone(s, L) {
    const g = s.sg,
      k = `${s.i}_${s.j || 0}`,
      box = document.querySelector('#dsy-ef .tq-ph');
    if (box && P.k === k && P.ans === s.ans) return null; // o'zgarmagan — qayta chizilmaydi (yozilayotgan matn va tanlov yo'qolmasin)
    if (P.k !== k) P.sel = {};
    P.k = k;
    P.ans = s.ans;
    const done = h =>
      `<div class="tq-done">${A.prop.stamp()}<h2>${h}</h2><p class="dsy-mu">Doskaga qarang — ustoz natijani koʻrsatadi.</p></div>`;
    const q = x => (x ? `<h2>${esc(x)}</h2>` : '');
    const send = t => `<button class="dsy-b dsy-lg" data-tqp="send">${t}</button>`;
    let c;
    if (g.t === 'taqdim') {
      const sl = g.sl?.[s.j || 0];
      c = !sl
        ? '<p class="dsy-mu">Doskaga qarang</p>'
        : sl.k === 'q'
          ? s.ans
            ? done('Javobingiz qabul qilindi')
            : `${q(sl.q)}<div class="tq-opts">${sl.o.map((o, i) => `<button data-tqp="x" data-v="${i}" style="--c:${COL[i % 6]}">${esc(o)}</button>`).join('')}</div>`
          : `<div class="tq-mini">${sl.h ? `<b>${esc(sl.h)}</b>` : ''}${sl.img ? `<img src="${file(sl.img)}" alt="">` : ''}${sl.txt ? `<p>${esc(sl.txt)}</p>` : ''}${sl.k === 'p' ? '<p>PDF — doskada</p>' : ''}</div><p class="dsy-mu">Slayd ${(s.j || 0) + 1} / ${g.sl.length} · doskaga qarang</p>`;
    } else if (s.ans && !['ochiq', 'bulut'].includes(g.t)) c = done('Javobingiz doskaga tushdi');
    else if (g.t === 'ovoz')
      c = `${q(g.q)}<div class="tq-opts">${g.o.map((o, i) => `<button data-tqp="x" data-v="${i}" style="--c:${COL[i % 6]}">${esc(o)}</button>`).join('')}</div>`;
    else if (g.t === 'ochiq')
      c = `${q(g.q)}${s.ans ? '<p class="tq-got">Dalilingiz stolda. Qayta yozsangiz — almashtiriladi.</p>' : ''}<textarea class="tq-in" maxlength="300" rows="5" placeholder="Fikringiz va asosingiz"></textarea>${send('Dalilni topshirish')}`;
    else if (g.t === 'bulut')
      c = `${q(g.q)}${s.ans ? '<p class="tq-got">Soʻzingiz devorda. Yana yozsangiz — almashtiriladi.</p>' : ''}<input class="tq-in" maxlength="90" placeholder="1–3 soʻz, vergul bilan">${send('Devorga yozish')}`;
    else if (g.t === 'belgi')
      c = `${q(g.q)}<div class="tq-txt tq-pick">${sents(g.txt)
        .map((x, i) => `<span data-tqp="t" data-v="${i}">${esc(x)}</span> `)
        .join('')}</div>${send('Belgilaganlarni yuborish')}`;
    else if (g.t === 'jadval')
      c = `${q(g.q)}<div class="tq-rows">${(g.it || []).map((x, i) => `<div><b>${esc(x)}</b><span>${g.cats.map((t, j) => `<button data-tqp="c" data-v="${i}|${j}">${esc(t)}</button>`).join('')}</span></div>`).join('')}</div>${send('Jadvalni topshirish')}`;
    return `<div class="tq-ph">${c}</div>`;
  }
  function post(x, el) {
    const L = LV;
    if (!L?.code) return;
    if (el) el.disabled = true;
    api({ a: 'web.dosye.ans', code: L.code, pid: L.pid, x }).then(r => {
      if (el) el.disabled = false;
      if (!r.ok)
        return toast(
          {
            pid: 'Avval xonaga kiring.',
            stage: 'Bosqich almashdi.',
            arg: 'Javobni toʻldiring.',
            slow: 'Juda tez. Birozdan keyin.',
          }[r.err] || 'Qabul qilinmadi.',
        );
      P.ans = -1;
      const b = document.querySelector('#dsy-ef .tq-ph');
      if (b) b.outerHTML = '<div class="tq-ph"><div class="tq-done"><h2>Yuborildi</h2></div></div>';
    });
  }
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-tqp]');
    if (!el) return;
    const k = el.dataset.tqp,
      v = el.dataset.v,
      ph = el.closest('.tq-ph');
    if (k === 'x') post(+v, el);
    else if (k === 't') {
      el.classList.toggle('tq-on');
    } else if (k === 'c') {
      const [i] = v.split('|');
      for (const b of el.parentNode.children) b.classList.toggle('tq-on', b === el);
      P.sel[i] = +v.split('|')[1];
    } else if (k === 'send') {
      if (!ph) return;
      const ta = ph.querySelector('.tq-in'),
        pk = [...ph.querySelectorAll('.tq-pick .tq-on')].map(x => +x.dataset.v),
        rows = ph.querySelectorAll('.tq-rows > div');
      if (rows.length) {
        const x = [...rows].map((_, i) => P.sel[i]);
        if (x.some(y => y == null)) return toast('Hamma bandni belgilang.');
        return post(x, el);
      }
      if (ph.querySelector('.tq-pick')) return pk.length ? post(pk, el) : toast('Kamida bitta gapni belgilang.');
      const val = ta?.value.trim() || '';
      if (!val) return toast('Javob yozing.');
      post(
        ta.tagName === 'INPUT'
          ? val
              .split(/[,،]/)
              .map(w => w.trim())
              .filter(Boolean)
          : val,
        el,
      );
    }
  });

  /* ----- doska amallari va muharrir formasi ----- */
  const ACT = {
    pult: () => {
      const l = U().lesOf(U().EF().id);
      if (!l?.set) return toast('Darsda mavzu tanlanmagan.');
      U().pult(l);
    },
    rv: v => {
      S.rv[v] = !S.rv[v];
      U().route();
    },
    muhr: v => {
      const EF = U().EF();
      api({ a: 'web.dars.muhr', token: SES, id: EF.id, i: EF.i, pid: v }).then(r => {
        if (r.ok) {
          delete S.d[key(EF, U().lesOf(EF.id))];
          poll(U().lesOf(EF.id), EF);
        }
      });
    },
    sl: v => {
      const EF = U().EF(),
        l = U().lesOf(EF.id),
        n = l.sg[EF.i].sl.length;
      EF.j = Math.max(0, Math.min(n - 1, (EF.j || 0) + +v));
      U().liveSet();
      U().route();
    },
    pen: v => {
      S.pen = +v;
      U().route();
    },
    wipe: v => {
      delete S.ink[v];
      inkInit();
    },
    sadd: (v, el) => {
      const f = el.closest('form'),
        l = U().cur(),
        L = slRead(f);
      L.push(v === 'q' ? { k: 'q', q: '', o: ['', ''], c: 0 } : { k: 't', h: '', txt: '' });
      slEdit(l, +f.dataset.tqf, L);
    },
    sdel: (v, el) => {
      const f = el.closest('form'),
        L = slRead(f);
      L.splice(+v, 1);
      slEdit(U().cur(), +f.dataset.tqf, L);
    },
    smv: (v, el) => {
      const f = el.closest('form'),
        L = slRead(f),
        [j, d] = v.split('|').map(Number),
        t = j + d;
      if (t >= 0 && t < L.length) L.splice(t, 0, L.splice(j, 1)[0]);
      slEdit(U().cur(), +f.dataset.tqf, L);
    },
    sup: (v, el) => {
      const inp = el.closest('form').querySelector('[data-tqup]');
      inp.dataset.kind = v;
      inp.accept = v === 'pdf' ? 'application/pdf' : 'image/png,image/jpeg,image/webp';
      inp.click();
    },
    sauto: (v, el) => {
      const f = el.closest('form'),
        l = U().cur(),
        i = +f.dataset.tqf;
      if (!l.set) return toast('Avval darsga mavzu tanlang.');
      toast('Slaydlar tuzilmoqda…');
      auto(l.set).then(A2 =>
        A2.length > 1 ? slEdit(l, i, [...slRead(f), ...A2].slice(0, 30)) : toast('Bu mavzuda qoidalar topilmadi.'),
      );
    },
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-tq]');
    if (!el) return;
    const f = ACT[el.dataset.tq];
    if (!f) return;
    e.preventDefault();
    f(el.dataset.v, el);
  });
  document.addEventListener('change', e => {
    const inp = e.target.closest?.('[data-tqup]');
    if (!inp?.files?.[0]) return;
    const f = inp.closest('form'),
      kind = inp.dataset.kind;
    upload(inp.files[0], kind).then(key2 => {
      inp.value = '';
      if (!key2) return;
      const L = slRead(f);
      L.push(kind === 'pdf' ? { k: 'p', f: key2, h: '' } : { k: 't', h: '', txt: '', img: key2 });
      slEdit(U().cur(), +f.dataset.tqf, L);
    });
  });
  document.addEventListener(
    'submit',
    e => {
      const f = e.target.closest?.('form[data-tqf]');
      if (!f) return;
      e.preventDefault();
      e.stopPropagation();
      const i = +f.dataset.tqf,
        d = new FormData(f);
      const t = U().cur().sg[i].t,
        re = t === 'belgi' && String(d.get('txt') || '').trim() !== U().cur().sg[i].txt;
      closeAll();
      U().ed(l => {
        const s = l.sg[i];
        s.name =
          String(d.get('name') || '')
            .trim()
            .slice(0, 60) || s.name;
        if (d.has('q')) s.q = String(d.get('q')).trim().slice(0, 300);
        if (f.dataset.sl)
          s.sl = slRead(f).filter(g => (g.k === 'q' ? g.q && g.o.length >= 2 : g.k === 'p' || g.h || g.txt || g.img));
        else Object.assign(s, FORM[t](d));
        if (re) s.ok = [];
      });
      if (re) setTimeout(() => edit(U().cur(), i), 50);
    },
    true,
  ); // belgilash matni o'zgarsa — to'g'ri gaplar qayta so'raladi

  Object.assign(U().IC, IC); // studiya tasmasi va doska relsida ikonka
  window.TQ = { T, IC, board, poll, edit, phone };
}
