/* ---------- Abituriyent (14.11, 5 tur poll): bitta sahifa — sahna va bugungi qadamlar → Yo'l → Imtihon zali → Guruh.
   Mashq Talabadagi zanjir paneli orqali (O3S.ext, oyin3core.js): savollar A+ dan (web.aplus game.set), natija A+ ga (game.done).
   Eski A+ sahifalari (#/aplus/…) o'z joyida — qadamlar va tugmalar o'shalarga olib boradi.
   Bundle'da: V, AP, ap, apWait5, ld10, pg10, route, toast, mdl, guest, XD, esc, darsJoin — umumiy doiradan. */
{
  const _ab = V.abituriyent,
    A = window.O3Art;
  const AB = { t: null, g: null, vm: null, ld: 0, did: new Set(), step: null, pos: null, th: null }; // did — shu seansda bajarilgan qadamlar (A+ rejasi yangilanguncha)
  const ls = (k, v) => {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
    } catch {
      /* xususiy oyna */
    }
    return null;
  };
  const I = p =>
    `<svg class="ab-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const IC = {
    flame: I('<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>'),
    crown: I('<path d="M3 18h18l1-11-5 4-5-7-5 7-5-4z"/>'),
    lock: I('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    play: I('<path d="M7 4l13 8-13 8z"/>'),
    arr: I('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    ok: I('<path d="M5 12l5 5 9-10"/>'),
    book: I('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 8h7"/>'),
    bolt: I('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
    loop: I('<path d="M4 4v6h6M20 20v-6h-6M20 10a8 8 0 0 0-14-4L4 10M4 14a8 8 0 0 0 14 4l2-4"/>'),
    exam: I('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>'),
    chart: I('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    cup: I('<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8"/>'),
    bank: I('<path d="M3 9l9-5 9 5M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>'),
    key: I('<circle cx="8" cy="14" r="4"/><path d="M11 11l9-9M16 6l3 3"/>'),
    ai: I(
      '<path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
    ),
    users: I(
      '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
    ),
    flag: I('<path d="M5 21V4M5 4h13l-3 4 3 4H5"/>'),
    star: I('<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z"/>'),
  };
  const COL = ['#D9D4CB', '#1E9E57', '#F28B9C', '#F97316', '#E5484D'];
  const aplusOnly = L => (L || []).filter(t => t.kind === 'modul'); // faqat A+ dasturi modullari; darslik mavzulari Abituriyentga ko'rinmaydi
  const pct = t => (t.answered ? Math.round((t.correct * 100) / t.answered) : 0);
  const sOf = p => (p >= 85 ? 3 : p >= 70 ? 2 : p >= 50 ? 1 : 0); // yulduz — A+ mavzu foizidan, alohida hisob yo'q
  const stars = n =>
    `<span class="ab-sr" aria-label="${n} yulduz">${[0, 1, 2].map(k => `<i class="${k < n ? 'on' : ''}">${IC.star}</i>`).join('')}</span>`;
  const goal = () => Number(ls('ab_goal')) || 60;
  // prognoz bali — A+ home.forecast (oxirgi 3 variant 70% + mashq 30%); eski A+ da yo'q bo'lsa — oxirgi variant bali
  const score = () =>
    AP.forecast ?? (AP.mocks || []).filter(m => m.finished_at && m.scaled_score != null).map(m => m.scaled_score)[0];

  function abLoad() {
    if (AB.ld) return;
    AB.ld = 1;
    Promise.all([ap('mashq.home'), ap('dars.home')]).then(([t, g]) => {
      AB.t = aplusOnly(t?.topics);
      AB.g = g || {};
      AB.ld = 0;
      if (!location.hash.indexOf('#/abituriyent')) route();
    });
  }
  // o'yin yoki qadamdan keyin: A+ holati jim yangilanadi (sahifa «Yuklanmoqda»ga qaytmaydi)
  function refresh() {
    const was = new Map((AB.t || []).map(t => [t.slug, pct(t)])),
      fc0 = score();
    AB.rf = Promise.all([ap('home'), ap('mashq.home')]).then(([h, t]) => {
      if (h?.ok) AP = h;
      if (t?.topics) AB.t = aplusOnly(t.topics);
      const crown = AB.t.find(x => (was.get(x.slug) ?? 100) < 70 && pct(x) >= 70),
        fc1 = score();
      if (!location.hash.indexOf('#/abituriyent')) route();
      if (crown || (fc0 != null && fc1 > fc0)) setTimeout(() => party(crown, fc0, fc1), 400);
    });
  }
  // tantana: mavzu toji va/yoki prognoz bali o'sishi (son sanab o'sadi)
  function party(crown, a, b) {
    const ov = document.createElement('div');
    ov.className = 'ab-ov ab-party';
    ov.innerHTML = `<div class="ab-ls ab-in">${conf()}${crown ? `<span class="ab-crw">${IC.crown}</span><small>Toj olindi</small><h3>${esc(crown.title)}</h3>` : XD('golib', 110)}${b != null && a != null && b > a ? `<p class="ab-up"><b data-n="${a}">${a}</b> → <b>${b}</b> ball</p>` : ''}<div class="ab-lr"><button class="ab-b" data-l="x">Davom</button></div></div>`;
    document.body.appendChild(ov);
    ov.onclick = e => {
      if (e.target === ov || e.target.closest('[data-l]')) ov.remove();
    };
    const n = ov.querySelector('[data-n]');
    if (n) count(n, a, b, 900);
  }
  const conf = () =>
    `<i class="ab-cf">${Array.from({ length: 22 }, (_, i) => `<u style="--x:${(i * 47) % 100}%;--d:${(i % 7) * 0.12}s;--c:${COL[i % 5]}"></u>`).join('')}</i>`;
  function count(el, a, b, ms) {
    const t0 = performance.now(),
      f = t => {
        const k = Math.min(1, (t - t0) / ms);
        el.textContent = Math.round(a + (b - a) * k);
        if (k < 1) requestAnimationFrame(f);
      };
    requestAnimationFrame(f);
  }

  /* ---------- bugungi qadamlar: guruh darsi + A+ rejasi (reja A+ serverida tuziladi) ---------- */
  const SIC = { diagnostic: 'exam', smart: 'book', daily: 'exam', variant: 'flag', review: 'loop', blitz: 'bolt' };
  function steps() {
    const out = [],
      st = AB.g?.student;
    if (st?.topic)
      out.push({
        k: 'dars',
        ic: 'users',
        t: st.topic,
        m: 'Dars',
        done: (st.steps || []).every(x => x.state === 'done'),
      });
    for (const s of AP.plan?.steps || [])
      out.push({ k: s.key, ic: SIC[s.key] || 'play', t: s.title, m: s.detail, done: !!s.done, variant: s.variant });
    return out.slice(0, 3).map(s => ({ ...s, id: s.k + ':' + s.t, done: s.done || AB.did.has(s.k + ':' + s.t) }));
  }
  // qadam → amal: jiddiy narsalar eski A+ oqimida (tasdiq oynasi bilan), mashqlar — zanjir panelida
  function act(s) {
    if (s.k === 'dars') return 'data-ab="go" data-h="#/aplus/dars"';
    if (s.k === 'diagnostic') return 'data-apgo="diag.start"';
    if (s.k === 'variant') return `data-apvar="${s.variant}"`;
    if (s.k === 'random_mock') return 'data-apgo="mock.random"';
    const t = s.k === 'smart' ? AB.t.find(x => x.title === s.t) : null;
    return `data-ab="set" data-slug="${esc(t?.slug || s.k)}" data-title="${esc(s.t)}" data-step="${esc(s.id)}"`;
  }

  /* ---------- sahifa bloklari ---------- */
  // sahna = bugungi reja: yo'lda 3 bekat va sandiq, Doysecha navbatdagi bekatda (bajarilsa keyingisiga yurib o'tadi)
  const eve = () => {
    const h = Number(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Tashkent', hour: '2-digit', hour12: false }));
    return h >= 18 || h < 6;
  };
  function hero(S, dn) {
    const nx = S.findIndex(s => !s.done),
      all = S.length > 0 && nx < 0,
      op = all && ls('ab_ch') === new Date().toDateString(),
      at = nx < 0 ? S.length : nx;
    const from = AB.pos ?? at;
    AB.pos = at;
    if (from !== at)
      setTimeout(() => {
        const d = document.querySelector('.ab-walk');
        if (!d) return;
        d.style.setProperty('--at', at);
        setTimeout(() => d.classList.add('arr'), 1250);
      }, 350);
    return `<section class="ab-hero w-town${eve() ? ' ab-eve' : ''}"><div class="o3bg">${A.town()}</div>
   <div class="ab-hk"><span class="ab-hd">Bugun</span><span class="ab-fl">${IC.flame}<b>${AP.streak || 0}</b></span></div>
   <div class="ab-way" style="--n:${S.length + 1}"><i class="ab-rd"></i><span class="ab-walk" style="--at:${from}">${XD(all ? 'golib' : 'salom', 78)}</span>
    ${S.map((s, k) => `<button class="ab-wn${s.done ? ' dn' : ''}${k === nx ? ' cur' : ''}" style="--c:${COL[k % 5]}" data-i="${k}" ${act(s)}><span class="ab-wd">${s.done ? IC.ok : IC[s.ic]}</span><b>${esc(s.t)}</b><small>${esc(s.m || '')}</small></button>`).join('')}
    <button class="ab-wn ab-ch${all ? ' rdy' : ''}${op ? ' op' : ''}" data-ab="chest"${all && !op ? '' : ' disabled'} aria-label="Sandiq: ${dn}/${S.length}"><span class="ab-cb"><i></i></span><span class="ab-lk">${S.map((s, k) => `<i class="${k < dn ? 'on' : ''}"></i>`).join('')}</span><b>Sandiq</b></button></div>
   ${nx >= 0 ? `<button class="ab-go" ${act(S[nx])}>${IC.play}Boshlash</button>` : ''}</section>`;
  }
  // mavzular — o'yin kartalari (Talaba katalogi kabi): modul tugmalari, rangli muqova, foiz, yulduz, toj
  const PALAB = [
    ['#F5B400', '#E8A200', '#111111'],
    ['#E0001B', '#9A0014', '#FFFFFF'],
    ['#2A2A28', '#111111', '#FFFFFF'],
    ['#FFC94D', '#FF3B30', '#111111'],
  ]; // 15.11 kech: faqat palitra
  function yol() {
    const G = [...new Set(AB.t.map(t => t.grp))],
      cur = AB.vm && G.includes(AB.vm) ? AB.vm : (AB.t.find(t => pct(t) < 70) || AB.t[0])?.grp,
      k = G.indexOf(cur);
    return `<section class="ab-sec"><div class="ab-sh"><h2>Mavzular</h2>${G.length > 1 ? `<div class="ab-tabs">${G.map(g => `<button data-ab="vm" data-g="${esc(g)}" aria-pressed="${g === cur}">${esc(g)}</button>`).join('')}</div>` : ''}</div>
   <div class="ab-cards">${AB.t
     .filter(t => t.grp === cur)
     .map((t, j) => {
       const p = pct(t),
         [ca, cb, ct] = PALAB[(k + j) % PALAB.length];
       return `<button class="ab-card" data-ab="set" data-slug="${esc(t.slug)}" data-title="${esc(t.title)}" style="--a:${ca};--b:${cb};--t:${ct}" aria-label="${esc(t.title)}, ${p}%"><span class="ab-cov"><i>${String(j + 1).padStart(2, '0')}</i>${p >= 70 ? `<em>${IC.crown}</em>` : ''}</span><span class="ab-cbd"><b>${esc(t.title)}</b><span class="ab-pb"><u style="width:${p}%"></u></span><span class="ab-cm">${stars(sOf(p))}<small>${p}%</small></span></span></button>`;
     })
     .join('')}</div></section>`;
  }
  // variantlar — biletlar qatori
  // «Tayyorlov bazasi»: o'yindan tashqari haqiqiy A+ tayyorgarligining hammasi bitta panelda — raqamlar va har bir mashq turi
  // sahna = BUGUN (bazadan tanlangan 3 qadam); baza = BUTUN ARSENAL va tayyorlik. Qadam bo'lgan tugma bazada «N-qadam» belgisi bilan yonadi va sahnaga olib chiqadi — ikkalasi bir-birini to'ldiradi, takrorlamaydi
  const SKEY = {
    daily: 'daily.start',
    blitz: 'blitz.start',
    smart: 'smart.start',
    review: 'review.start',
    diagnostic: 'diag.start',
    variant: 'var',
    random_mock: 'mock.random',
  };
  function baza(S) {
    const A0 = AB.t, // faqat A+ modullari (darslik mavzulari hisobga kirmaydi)
      an = A0.reduce((a, t) => a + (t.answered || 0), 0),
      ok = A0.reduce((a, t) => a + (t.correct || 0), 0);
    const V2 = AP.variants || [],
      done = (AP.mocks || []).filter(m => m.finished_at).length;
    const st = (n, l) => `<span class="ab-st2"><b>${n}</b><small>${l}</small></span>`;
    const today = k => {
      const i = S.findIndex(x => SKEY[x.k] === k);
      return i < 0 ? null : { i, done: S[i].done };
    };
    const tl = (attr, ic, l, m, hot, key) => {
      const t = key && today(key),
        a = t ? `data-ab="up" data-i="${t.i}"` : attr,
        tag = !t && /href/.test(attr) ? 'a' : 'button';
      return `<${tag} class="ab-tl${t ? ' td' + (t.done ? ' ok' : '') : hot ? ' hot' : ''}" ${a}><span class="ab-ti">${t?.done ? IC.ok : IC[ic]}</span><b>${l}</b>${t ? `<small>${t.done ? 'bugun bajarildi' : 'bugun · ' + (t.i + 1) + '-qadam'}</small>` : m ? `<small>${m}</small>` : ''}</${tag}>`;
    };
    // 20.11 (egasi polli): faqat Blits, Variantlar, Natija — Kunlik test, Aqlli mashq, Takrorlash «Bugun» rejasida bor
    const L = [
      tl('data-apgo="blitz.start"', 'bolt', 'Blits', 'tezkor', 0, 'blitz.start'),
      tl('data-ab="tab" data-i="2"', 'flag', 'Variantlar', `${done}/${V2.length} yechilgan`, 0, 'var'),
      tl('href="#/aplus/natijalar"', 'chart', 'Natija', 'zaif mavzular, tarix'),
    ];
    return `<section class="ab-sec"><div class="ab-sh"><h2>Tayyorlik</h2></div><div class="ab-bz">
   <div class="ab-sts2">${st(AP.days_left ?? '—', 'kun qoldi')}<button class="ab-st2 gl" data-ab="goal" aria-label="Maqsad ballni oʻzgartirish"><b>${score() ?? '—'} → ${goal()}</b><small>ball → maqsad</small></button>${st(an ? Math.round((ok * 100) / an) + '%' : '—', 'toʻgʻri')}</div>
   ${meter()}${weak()}
   <div class="ab-tls">${L.join('')}</div></div></section>`;
  }
  // prognoz → maqsad chizig'i (sahifa ochilganda to'lib boradi)
  function meter() {
    const sc = score(),
      g = goal();
    if (sc == null) return '';
    setTimeout(() => {
      const m = document.querySelector('.ab-mt i');
      if (m) m.style.width = Math.min(100, (sc / 75) * 100) + '%';
      const n = document.querySelector('.ab-mt b[data-n]');
      if (n) count(n, 0, sc, 900);
    }, 60);
    return `<div class="ab-mt" aria-label="Prognoz ${sc} ball, maqsad ${g}"><div class="ab-mh2"><span><b data-n>${sc}</b> / 75 ball</span><small>${sc >= g ? 'Maqsadga yetdingiz' : `maqsadgacha ${g - sc} ball`}</small></div><span class="ab-mb"><i></i><u style="left:${(g / 75) * 100}%"></u></span></div>`;
  }
  // eng zaif 2 joy (A+ skills): bitta tugma bilan shu mavzudan o'yin, bo'lmasa — Aqlli mashq
  function weak() {
    const W = (AP.skills || []).filter(s => s.answered >= 3 && s.correct / s.answered < 0.6).slice(0, 2);
    if (!W.length) return '';
    return `<div class="ab-wk"><h3>Zaif joyingiz</h3>${W.map(s => {
      const t = AB.t.find(x => x.title === s.title),
        p = Math.round((s.correct * 100) / s.answered);
      return `<div class="ab-wr"><span><b>${esc(s.title)}</b><small>${p}% · ${s.answered} javob</small></span><button class="ab-b" ${t ? `data-ab="set" data-slug="${esc(t.slug)}" data-title="${esc(t.title)}"` : 'data-apgo="smart.start"'}>${IC.play}Mashq</button></div>`;
    }).join('')}</div>`;
  }
  function zal() {
    return `<section class="ab-sec" id="ab-imt"><div class="ab-sh"><h2>Imtihon</h2></div><div class="ab-tkr">${(
      AP.variants || []
    )
      .map(v => {
        const lock = !v.is_free && !AP.premium;
        return `<button class="ab-tk${lock ? ' lk' : ''}" ${lock ? 'data-aplock' : `data-apvar="${v.number}"`} aria-label="${v.number}-variant${lock ? ', Premium' : ''}"><b>${v.number}-variant</b>${lock ? lock9() : IC.play}</button>`;
      })
      .join('')}
</div></section>`;
  }
  // 20.11 (24-poll 22): kam ishlatiladiganlar — sahifa oxirida bitta ixcham qator
  const yana = () =>
    `<details class="ab-yana"><summary class="ab-b wh">Koʻproq</summary><div>${[
      ['data-apgo="diag.start"', 'Diagnostika'],
      ['data-apgo="mock.random"', 'Tasodifiy sinov'],
      ['href="#/aplus/musobaqa"', 'Musobaqa'],
      ['href="#/aplus/reyting"', 'Reyting va liga'],
      ['href="#/savollar-bank"', 'Savollar banki'],
      ['href="#/aplus-klub"', 'Premium klub'],
    ]
      .map(([a, n]) => `<${a[0] === 'h' ? 'a' : 'button'} class="ab-b wh" ${a}>${n}</${a[0] === 'h' ? 'a' : 'button'}>`)
      .join('')}</div></details>`;
  function guruh() {
    const g = AB.g || {},
      st = g.student,
      J = g.join?.groups || [];
    const body = st
      ? `<div class="ab-gc"><b>${esc(st.group?.name || 'Guruh')}</b><small>${esc(st.current_label || '')}</small><div><a class="ab-b" href="#/aplus/dars">Dars va vazifalar</a>${(g.teacher || []).length ? '<a class="ab-b wh" href="#/aplus/dars/ustoz">Ustoz</a>' : ''}</div></div>
     <form class="ab-gc" data-abjoin><b>Jonli xona</b><small>Ustoz bergan kod</small><div><input name="code" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="000000" aria-label="Xona kodi"><button class="ab-b">Kirish</button></div></form>`
      : J.map(
          x =>
            `<div class="ab-gc"><b>${esc(x.name)}</b><small>${esc(x.teacher_name || '')} · ${x.members || 0} kishi</small><div><a class="ab-b" href="#/aplus/dars">Qoʻshilish</a></div></div>`,
        ).join('') +
        ((g.teacher || []).length
          ? '<div class="ab-gc"><b>Ustoz</b><small>Guruhlaringiz</small><div><a class="ab-b" href="#/aplus/dars/ustoz">Ochish</a></div></div>'
          : '');
    return body
      ? `<section class="ab-sec"><div class="ab-sh"><h2>Guruh</h2></div><div class="ab-gr">${body}</div></section>`
      : '';
  }
  // keyingi bajarilmagan qadam (yakun ekranidagi «Keyingi: …» tugmasi uchun)
  const nextStep = () => steps().findIndex(s => !s.done);

  /* ---------- zanjir paneli uchun A+ to'plami ---------- */
  function mkSet(slug, title, r, own) {
    const topic = AB.t?.find(t => t.slug === slug),
      ty = new Set(['quiz']);
    if ((r.p || []).length >= 3) ty.add('xotira');
    if ((r.t || []).length) ty.add('tasnif');
    return {
      id: 'ap-' + slug,
      fan: 'ap',
      t: slug,
      title: title || topic?.title || 'A+ mavzu',
      ty,
      n: r.q.length,
      x: { q: r.q, p: r.p || [], t: r.t || [], w: [], o: r.o || [] },
      opt: own && topic ? { ...((r.lesson || []).length ? { les: !ls('ab_les_' + slug) } : {}), ex: true } : null, // Dars va Mini-imtihon — faqat mavzu to'plamida
      on: {
        les: () => lesson(slug, title || topic.title, r.lesson),
        ex: () => exam(slug),
        bonus: () => {
          const n = Number(ls('ab_pu')) || 0;
          if (n) ls('ab_pu', '0');
          return n;
        },
        done: (k, n, ok, ans) => {
          if (AB.step) AB.did.add(AB.step);
          if (r.attempt && ans?.length)
            ap('game.done', { attempt: r.attempt, answers: ans }).then(x => {
              if (x?.limit) toast('Bugungi bepul savollar tugadi — keyingi javoblar hisobga yozilmadi');
            });
        },
        exit: refresh,
        next: () => {
          const i = nextStep();
          return i >= 0 ? steps()[i].t : null;
        },
        go: () =>
          (AB.rf || Promise.resolve()).then(() =>
            setTimeout(() => document.querySelector(`.ab-wn[data-i="${nextStep()}"]`)?.click(), 300),
          ), // sahifa yangilangandan keyin — eski tugma DOM dan chiqib ketgan bo'ladi
        ai: q => {
          if (q)
            mdl(
              `<h3>${esc(q.q)}</h3><p class="sub2"><b>${esc(q.o?.[q.c] ?? '')}</b></p><p class="sub2">${esc(q.e || '')}</p><p class="sub2">${esc(q.s || '')}</p><div class="acts2"><button class="pill" data-x>Tushunarli</button></div>`,
            );
        },
      },
    };
  }
  async function openSet(slug, title) {
    const r = await ap('game.set', { slug });
    if (!r?.ok || (r.q || []).length < 3) return toast('Bu mavzuda oʻyin savollari hali yoʻq');
    O3S.ext(mkSet(slug, title, r, 1));
  }
  window.O3X = async id => {
    const slug = id.slice(3),
      r = await ap('game.set', { slug });
    return r?.ok ? mkSet(slug, r.title, r, 0) : null;
  }; // jonli xona o'yinchisi: ap-… to'plamni o'zi oladi
  // qisqa dars: zanjir boshidagi belgi yoqilgan bo'lsa o'yinlardan oldin ko'rsatiladi
  function lesson(slug, title, L) {
    return new Promise(done => {
      let n = 0;
      const ov = document.createElement('div');
      ov.className = 'ab-ov';
      document.body.appendChild(ov);
      const end = () => {
        ls('ab_les_' + slug, '1');
        ov.remove();
        done();
      };
      const draw = () => {
        const [t, b] = L[n],
          last = n === L.length - 1;
        ov.innerHTML = `<div class="ab-ls" role="dialog" aria-label="${esc(title)}"><button class="ab-x" data-l="x" aria-label="Yopish">✕</button><small>${esc(title)}</small><div class="ab-lp">${L.map((_, k) => `<i class="${k === n ? 'on' : ''}"></i>`).join('')}</div><h3>${esc(t)}</h3><p>${esc(b)}</p><div class="ab-lr">${n ? '<button class="ab-b wh" data-l="-1">Orqaga</button>' : ''}<button class="ab-b" data-l="1">${last ? 'Oʻyinga' : 'Keyingi'}</button></div></div>`;
      };
      ov.onclick = e => {
        const b = e.target.closest('[data-l]');
        if (!b) return;
        const v = b.dataset.l;
        if (v === 'x' || (v === '1' && n === L.length - 1)) return end();
        n += +v;
        draw();
      };
      draw();
    });
  }
  // mini-imtihon: eski A+ pleyerida (jiddiy format)
  function exam(slug) {
    ap('mashq.start', { slug }).then(r => {
      if (r?.id) location.hash = '#/aplus/a/' + r.id;
      else toast('Mini-imtihon ochilmadi');
    });
  }

  /* ---------- birinchi kirish: 3 ekranli tanishtiruv ---------- */
  function intro() {
    if (ls('ab_intro') || document.querySelector('.ab-ov')) return;
    ls('ab_intro', '1'); // 17.11 (egasi): tanishtiruv faqat bir marta — yopilmasa ham qayta chiqmaydi
    const SL = [
      ['salom', 'Bugun', 'Har kuni 3 qadam. Qaysi biridan boshlash — oʻzingiz tanlaysiz.'],
      ['oylayapti', 'Yoʻl', 'Bekatni bosing, oʻyinlarni tanlang. Foiz oʻssa — yulduz va toj.'],
      ['golib', 'Imtihon', 'Variantlar haqiqiy imtihon formatida. Tayyor boʻlganda yeching.'],
    ];
    let n = 0;
    const ov = document.createElement('div');
    ov.className = 'ab-ov';
    document.body.appendChild(ov);
    const draw = () => {
      const [m, t, b] = SL[n];
      ov.innerHTML = `<div class="ab-ls ab-in" role="dialog" aria-label="Tanishtiruv">${XD(m, 120)}<div class="ab-lp">${SL.map((_, k) => `<i class="${k === n ? 'on' : ''}"></i>`).join('')}</div><h3>${t}</h3><p>${b}</p><div class="ab-lr"><button class="ab-b" data-l="1">${n === 2 ? 'Boshladik' : 'Keyingi'}</button></div></div>`;
    };
    ov.onclick = e => {
      if (!e.target.closest('[data-l]')) return;
      if (n === 2) {
        ls('ab_intro', '1');
        return ov.remove();
      }
      n++;
      draw();
    };
    draw();
  }

  /* ---------- bosishlar ---------- */
  const ACT = {
    go: b => {
      location.hash = b.dataset.h;
    },
    set: b => {
      AB.step = b.dataset.step || null;
      openSet(b.dataset.slug, b.dataset.title);
    },
    vm: b => {
      AB.vm = b.dataset.g;
      route();
    },
    up: b => {
      scrollTo({ top: 0, behavior: 'smooth' });
      const n = document.querySelector(`.ab-wn[data-i="${b.dataset.i}"]`);
      if (n) {
        n.classList.add('ab-flash');
        setTimeout(() => n.classList.remove('ab-flash'), 1600);
      }
    },
    tab: b => {
      AB.tab = +b.dataset.i;
      route();
    },
    goal: () =>
      mdl(
        `<h3>Maqsad ball</h3><div class="ab-gl">${[50, 55, 60, 65, 70].map(v => `<button class="ab-b${v === goal() ? '' : ' wh'}" data-ab="goalv" data-v="${v}" data-x>${v}</button>`).join('')}</div>`,
      ),
    goalv: b => {
      ls('ab_goal', b.dataset.v);
      route();
    },
    chest: b => {
      ls('ab_ch', new Date().toDateString());
      ls('ab_pu', String((Number(ls('ab_pu')) || 0) + 1));
      b.classList.add('op');
      b.classList.remove('rdy');
      b.disabled = true;
      const ov = document.createElement('div');
      ov.className = 'ab-ov ab-party';
      ov.innerHTML = `<div class="ab-ls ab-in">${conf()}<span class="ab-bx"><span class="ab-cb"><i></i></span></span><small>Sandiq ochildi</small><h3>Ikki karra kuchaytirgichi</h3><p>Keyingi oʻyinda bitta javob ikki barobar ball beradi.</p><div class="ab-lr"><button class="ab-b" data-l="x">Olaman</button></div></div>`;
      document.body.appendChild(ov);
      ov.onclick = e => {
        if (e.target === ov || e.target.closest('[data-l]')) ov.remove();
      };
    },
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ab]');
    if (b && ACT[b.dataset.ab]) ACT[b.dataset.ab](b);
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-abjoin]');
    if (!f) return;
    e.preventDefault();
    const v = f.code.value.replace(/\D/g, '');
    if (v.length >= 4 && typeof darsJoin === 'function') darsJoin(v);
    else toast('Kodni kiriting');
  });

  // 8-poll: Abituriyent doim och temada (sahna va kartalar bilan bir butun); boshqa sahifaga o'tilganda sayt temasi qaytadi
  function light() {
    /* 15.11: sayt doim yorug' — alohida almashtirish kerak emas */
  }
  // 16.11 (egasi: «telefonda bir necha sekunddan keyin orqaga tashlaydi»): A+ ma'lumoti kelgach (apWait5, abLoad, refresh) sahifa qayta chiziladi,
  // route() esa har safar tepaga sakratadi — sekin internetda pastga o'tgan foydalanuvchi tepaga qaytib ketardi. Shu sahifaning o'zini qayta chizishda joy saqlanadi.
  const _rtAb = route;
  route = (...a) => {
    const y = scrollY,
      same =
        !location.hash.indexOf('#/abituriyent') && document.documentElement.dataset.r9 === location.hash.split('?')[0];
    _rtAb(...a);
    if (same && y) scrollTo(0, y);
  };
  addEventListener('hashchange', () => {
    if (location.hash.indexOf('#/abituriyent') && !document.querySelector('#o3play.on')) light(0);
  });

  /* ---------- mehmon (16.11, egasi: «oddiy bo'lib qolgan — jonlantir»): kirgan foydalanuvchining sahnasi namunaviy kun bilan.
   Doysecha bekatma-bekat yuradi, sandiq ochiladi, yana boshidan. Har bosish — kirish oynasi (data-login). Matnlar avvalgi mehmon sahifasidan. */
  const GS = [
    ['chart', 'Diagnos\u00adtika', '12 savol'],
    ['exam', 'Kunlik test', '10 savol'],
    ['bolt', 'Blits', 'tezkor'],
  ];
  let GT = 0;
  function gWalk() {
    clearInterval(GT);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let at = 0;
    GT = setInterval(() => {
      const d = document.querySelector('.ab-g .ab-walk');
      if (!d) return clearInterval(GT);
      const W = d.parentNode.querySelectorAll('.ab-wn'),
        ch = W[GS.length];
      if (at >= GS.length) {
        // sandiqdan keyin — jim qaytish, kun qaytadan
        at = 0;
        d.style.transition = 'none';
        W.forEach(w => {
          w.classList.remove('dn', 'cur', 'rdy', 'op');
        });
        d.style.setProperty('--at', 0);
        W[0].classList.add('cur');
        d.offsetWidth;
        d.style.transition = '';
        return;
      }
      W[at].classList.remove('cur');
      W[at].classList.add('dn');
      at++;
      d.style.setProperty('--at', at);
      d.classList.remove('arr');
      setTimeout(() => d.classList.add('arr'), 1250);
      if (at < GS.length) W[at].classList.add('cur');
      else {
        ch.classList.add('rdy');
        setTimeout(() => ch.classList.add('op'), 1300);
      }
    }, 2400);
  }
  function guestPage() {
    setTimeout(gWalk, 600);
    const L = 'data-login',
      lk = typeof lock9 === 'function' ? lock9() : '';
    const tl = (ic, l, m, paid) =>
      `<button class="ab-tl${paid ? ' ab-pd' : ''}" ${L}><span class="ab-ti">${IC[ic]}</span><b>${l}</b><small>${m}</small>${paid ? lk : ''}</button>`;
    const hero = `<section class="ab-hero ab-g w-town${eve() ? ' ab-eve' : ''}"><div class="o3bg">${A.town()}</div>
   <div class="ab-hk"><span class="ab-hd">A+ dasturi</span><span class="ab-fl">${IC.flag}<b>75</b> ball</span></div>
   <div class="ab-gt"><h1>Milliy sertifikatga tayyorlanamiz</h1><p>Rasmiy format, 75 ball. Har kuni 3 qadam — Doysecha yoʻlni koʻrsatadi.</p></div>
   <div class="ab-way" style="--n:${GS.length + 1}"><i class="ab-rd"></i><span class="ab-walk" style="--at:0">${XD('salom', 78)}</span>
    ${GS.map(([ic, t, m], k) => `<button class="ab-wn${k ? '' : ' cur'}" style="--c:${COL[k % 5]}" ${L}><span class="ab-wd">${IC[ic]}</span><b>${t}</b><small>${m}</small></button>`).join('')}
    <button class="ab-wn ab-ch" ${L} aria-label="Sandiq"><span class="ab-cb"><i></i></span><b>Sandiq</b></button></div>
   <div class="ab-gcta"><button class="ab-go" ${L}>${IC.play}Diagnostikadan boshlaymiz</button></div></section>`;
    const pc = (img, t, m, paid) =>
      `<button class="ab-pc" ${L}><span class="ab-pi"><img src="sayt/wow/${img}.webp" alt="" loading="lazy" width="320" height="180">${paid ? `<span class="ab-pl">${lk}</span>` : ''}</span><b>${t}</b><small>${m}</small></button>`;
    const baza = `<section class="ab-sec"><div class="ab-pcs">${pc('g-quiz', 'Kunlik test', 'har kuni bepul')}${pc('g-plane', 'Blits', 'tezkor savollar')}${pc('g-maze', 'Mavzular', 'qonun va darsliklar')}${pc('g-xot', 'Takrorlash', 'xato savollar')}${pc('g-mill', '10 ta variant', 'rasmiy format', 1)}${pc('g-bal', 'Natija', 'zaif mavzular')}</div></section>`;
    return pg10('abx abg', '', hero + baza);
  }

  V.abituriyent = a => {
    if (guest && window.O3Art) return guestPage();
    if (guest || !window.O3S) return _ab(a);
    if (!AP) {
      apWait5();
      return ld10('Abituriyent');
    }
    if (AP.err) return _ab(a);
    if (!AB.t) {
      abLoad();
      return ld10('Abituriyent');
    }
    const S = steps(),
      dn = S.filter(s => s.done).length;
    setTimeout(intro, 400);
    light(1);
    const gr = guruh(),
      TB = [['Reja', baza(S) + yana()], ['Mavzular', yol()], ['Imtihon', zal()], ...(gr ? [['Guruh', gr]] : [])],
      ti = Math.min(AB.tab | 0, TB.length - 1);
    return pg10(
      'abx',
      '',
      hero(S, dn) +
        `<div class="ab-tabs ab-top">${TB.map(([n], i) => `<button data-ab="tab" data-i="${i}" aria-pressed="${i === ti}">${n}</button>`).join('')}</div>` +
        TB[ti][1],
    );
  };
}
