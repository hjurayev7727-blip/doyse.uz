/* ---------- v19 (351–362): bosh sahifa — jonli ish hero‘da, fanlar, o‘yinlar, jonli raqamlar va skroll hikoya.
   Ma'lumot: caseHtml/CQ (v10), TP, STATS (mavjud). ---------- */
function nextTopic() {
  return TP.filter(t => OPENF.indexOf(t.fan) >= 0).find(t => !topicDone(t)) || TP[0];
}
function games19() {
  const ty = Object.keys(BK18).filter(mixOn);
  if (!ty.length) return '';
  return `<section class="s19"><h2 class="rv19">Mashqlar</h2><p class="sb19 rv19">Turini tanlang, keyin mavzularni belgilang.</p><div class="gt19">${ty.map(t => `<a class="rv19" href="#/kashf/${t}" style="--c:${T[t][1]}">${IMG[t] ? `<img src="${IMG[t]}" alt="" loading="lazy">` : ''}<b>${T[t][0]}</b><small>Mavzu tanlab boshlash</small></a>`).join('')}</div></section>`;
}
// hero ostida: kod maydoni (darsJoin — v18) va uch bo‘lim kartasi
/* jonli ish → Doysecha munosabati (v10 tinglovchisidan keyin ishlaydi, CQ.a allaqachon yozilgan) */
document.addEventListener(
  'click',
  e => {
    if (!e.target.closest('[data-cq]') || !CQ || (CQ.a == null && CQ.h == null)) return;
    const hn = CQ.a == null,
      ok = CQ.a === CQ.it.c,
      m = document.getElementById('ms19'),
      b = document.getElementById('bb19');
    if (m) m.innerHTML = XD(hn ? 'oylayapti' : ok ? 'togri' : 'hechqisi', 420, null, 1);
    if (b) {
      b.textContent = hn
        ? 'Shoshilmang — ishoraga qarang 👀'
        : ok
          ? 'Barakalla! To‘ppa-to‘g‘ri 🎉'
          : 'Hechqisi — asosini o‘qing 👇';
      b.style.animation = 'none';
      void b.offsetWidth;
      b.style.animation = '';
    }
  },
  true,
);
/* ---------- 364–366: daraja testi → shaxsiy reja; kirgan talabaga mahorat ---------- */
const planGet = () => {
  try {
    return JSON.parse(sget('dy_plan') || 'null');
  } catch {
    return null;
  }
};
let DR = null;
function drStart(fan) {
  DR = { fan, q: [], i: 0, ok: [], ld: 1 };
  const T = fanTopics(fan),
    n = Math.min(4, T.length),
    pick = Array.from({ length: n }, (_, j) => T[Math.floor((j * T.length) / n)]);
  Promise.all(
    pick.map(t => {
      const g = (t.games || []).find(x => x.type === 'quiz') || t.games?.[0];
      return g
        ? fetch(`/api?action=oyin&id=${encodeURIComponent(g.id)}`)
            .then(r => r.json())
            .then(x => {
              const L = (x.items || []).filter(i => i.o && i.o.length >= 2 && i.o.length <= 4);
              return L.length ? { t, it: L[Math.floor(Math.random() * L.length)] } : null;
            })
            .catch(() => null)
        : null;
    }),
  ).then(R => {
    if (!DR || DR.fan !== fan) return;
    DR.q = R.filter(Boolean);
    DR.ld = 0;
    route();
  });
}
function drFinish() {
  const bad = DR.q.filter((_, j) => !DR.ok[j]).map(x => x.t),
    rest = fanTopics(DR.fan).filter(t => !topicDone(t) && bad.indexOf(t) < 0),
    k = [...bad, ...rest].slice(0, 3).map(t => t.k);
  sset('dy_plan', JSON.stringify({ fan: DR.fan, k, s: DR.ok.filter(Boolean).length, n: DR.q.length }));
  resSave('daraja', DR.fan, DR.q.length, DR.ok.filter(Boolean).length);
}
V.daraja = () => {
  const F = (STATS.fans || []).filter(f => f.st === 'open'),
    Z = (STATS.fans || []).filter(f => f.st !== 'open'); // 14.11 (5-poll): banki yo'q fan — «Tez kunda» + xabar (st12 data-bell12)
  if (!DR)
    return `<div class="dr19"><span class="k19">Daraja testi</span><h1>Qaysi fandan tekshiramiz?</h1><p class="sb19">4 ta savol, har biri boshqa mavzudan. Natijaga qarab shaxsiy reja tuziladi.</p><div class="df19">${F.map(f => `<button class="dfb19" data-dr="${f.id}"><span class="ic19" style="background:${fanColor(f.id)}">${fanIcon(f.id, 22)}</span>${esc(f.n)}</button>`).join('')}${Z.map(
      f => {
        const w = bell12().includes(f.id);
        return `<button class="dfb19 sz19" data-bell12="${f.id}"${w ? ' disabled' : ''}><span class="ic19" style="background:#A6A198">${fanIcon(f.id, 22)}</span>${esc(f.n)}<small class="fb12">${w ? 'Ochilganda xabar beramiz' : 'Tayyorlanmoqda · ochilganda xabar bering'}</small></button>`;
      },
    ).join('')}</div></div>`;
  if (DR.ld) return `<div class="ld9">${XD('oylayapti', 110, null, 1)}<p>Savollar tayyorlanmoqda…</p></div>`;
  if (!DR.q.length) {
    DR = null;
    return `<div class="ld9">${XD('hechqisi', 110)}<p>Savollarni yuklab bo‘lmadi. Qayta urinib ko‘ring.</p><a class="pill" href="#/daraja">Qayta</a></div>`;
  }
  if (DR.i >= DR.q.length) {
    const P = planGet(),
      L = (P?.k || []).map(k => TP.find(t => t.k === k)).filter(Boolean),
      s = DR.ok.filter(Boolean).length;
    return `<div class="dr19">${XD(s >= 4 ? 'golib' : s >= 2 ? 'salom' : 'hechqisi', 150, null, 1)}<span class="k19">Natija: ${s} / ${DR.q.length}</span><h1>${s >= 4 ? 'Zo‘r daraja!' : s >= 2 ? 'Yaxshi boshlanish.' : 'Hammasi oldinda.'} Rejangiz tayyor.</h1><ol class="pl19">${L.map(t => `<li><a href="#/fanlar/${t.fan}/${t.k}"><b>${esc(t.title)}</b><span>Boshlash →</span></a></li>`).join('')}</ol><div class="rl19"><a class="pill" href="${L[0] ? `#/fanlar/${L[0].fan}/${L[0].k}` : '#/fanlar'}">Birinchi mavzuni boshlash</a><button class="ghost" data-drx>Boshqa fan</button></div>${guest ? '<div class="gi9 gs8"><p>Natija va reja saqlanishi uchun kiring — keyingi safar shu joydan davom etasiz.</p><button class="bn3 bp3" data-login>Telegram bilan kirish</button></div>' : ''}</div>`;
  }
  const { t, it } = DR.q[DR.i],
    a = DR.a;
  return `<div class="dr19"><div class="dp19"><i style="width:${(DR.i / DR.q.length) * 100}%"></i></div><span class="k19">${DR.i + 1} / ${DR.q.length} · ${esc(t.title)}</span><h2>${esc(it.q)}</h2><div class="do19">${it.o.map((o, j) => `<button data-dra="${j}"${a != null ? ' disabled' : ''} class="${a == null ? '' : j === it.c ? 'c' : j === a ? 'w' : ''}"><b>${'ABCD'[j]}</b>${esc(o)}</button>`).join('')}</div>${a != null ? `<p class="de19">${esc(it.e || '')}</p><button class="pill" data-drn>${DR.i + 1 < DR.q.length ? 'Keyingi savol' : 'Natijani ko‘rish'}</button>` : ''}</div>`;
};
document.addEventListener('click', e => {
  const f = e.target.closest('[data-dr]'),
    a = e.target.closest('[data-dra]');
  if (f) {
    drStart(f.dataset.dr);
    route();
    return;
  }
  if (a && DR && DR.a == null) {
    DR.a = +a.dataset.dra;
    DR.ok[DR.i] = DR.a === DR.q[DR.i].it.c;
    route();
    return;
  }
  if (e.target.closest('[data-drn]') && DR) {
    DR.i++;
    DR.a = null;
    if (DR.i >= DR.q.length) drFinish();
    route();
    return;
  }
  if (e.target.closest('[data-drx]')) {
    DR = null;
    route();
  }
});
/* ---------- 368–371: doyse sahifasi — bosqichlar, qisqa konspekt (bosilsa to‘liq), rangli mashq kartalari, keyingi doyse ---------- */
const PAST = ['t1', 't2', 't3', 't4'];
// biome-ignore lint/correctness/noUnusedVariables: real.js dagi lessonPage ni almashtiradi (oxirgi e'lon ishlaydi)
function lessonPage(k) {
  const t = TPK[k];
  if (!t) return '<p class="sub2">Doyse topilmadi.</p>';
  CUR = { fan: t.fan, t: t.t };
  const q = t.games.find(g => g.type === 'quiz');
  if (q)
    fetch(`/api?action=oyin&id=${q.id}`)
      .then(r => r.json())
      .then(x => {
        const u = document.getElementById('kons');
        if (u && x.items)
          u.innerHTML = x.items
            .filter(y => y.e && y.e.length > 40 && !/^(Bu|U|Ular|Ushbu|Shu)\s/.test(y.e))
            .sort((a, b) => (b.s ? 1 : 0) - (a.s ? 1 : 0))
            .slice(0, 7)
            .map(y => `<li>${esc(y.e)}${y.s ? `<cite>Manba: ${esc(y.s)}</cite>` : ''}</li>`)
            .join('');
      })
      .catch(() => {});
  const done = t.games.filter(g => MYRES[g.id]),
    pc = Math.round((done.length / Math.max(1, t.games.length)) * 100),
    L = TP.filter(x => x.fan === t.fan),
    ix = L.indexOf(t),
    nx = L[ix + 1],
    c = fanColor(t.fan),
    all = done.length === t.games.length && t.games.length;
  const st = (n, l, s, on) =>
    `<li class="${s}${on ? ' on' : ''}"><em>${s === 'ok' ? '✓' : n}</em><span>${l}</span></li>`;
  let h =
    `<div class="bc" style="margin-bottom:12px"><a href="#/fanlar">Doyselar</a> / ${esc(FANS[t.fan][0])}</div>` +
    `<section class="lp19" style="--c:${c}"><img src="${cov(t.fan, t.t)}" alt=""><div class="lpx19"><small>Doyse № ${String(ix + 1).padStart(2, '0')} · ${esc(FANS[t.fan][0])}</small><h1>${esc(t.title)}</h1>` +
    `<ol class="stp19">${st(1, 'Notes', 'ok')}${st(2, `Mashq · ${done.length}/${t.games.length}`, all ? 'ok' : '', !all)}${st(3, 'Natija', all ? 'ok' : '')}</ol><span class="lb19"><i style="width:${pc}%"></i></span></div>` +
    (t.games[0]
      ? `<button class="pill" data-play="${(t.games.find(g => !MYRES[g.id]) || t.games[0]).id}">${lu('play', 14)}${all ? 'Qayta mashq' : done.length ? 'Davom etish' : 'Mashqni boshlash'}</button>`
      : '') +
    '</section>';
  h += `<section class="kn19"><div class="kh19"><h2>Notes</h2>${say18('Avval o‘qing — 2 daqiqa, keyin mashq oson.', 'oylayapti')}</div><ul class="kons" id="kons"><li>Yuklanmoqda…</li></ul><button class="ghost kx19" data-kx>Hammasini ko‘rish</button></section>`;
  h += slides19(t);
  h += `<section class="mq19"><h2>Mashqlar <small>${t.games.length} ta</small></h2><div class="mg19">${t.games
    .map((g, i) => {
      const b = myBest(g);
      return `<button class="mk19 ${PAST[i % 4]}" data-play="${g.id}"><span class="ti">${I[g.type] || ''}</span><b>${esc(T[g.type][0])}</b><small>${g.n + NL[g.type]}</small>${b ? `<span class="rs19${b.p >= 80 ? ' ok' : ''}">${b.p}%</span>` : '<span class="rs19 no">Boshlash →</span>'}</button>`;
    })
    .join('')}</div></section>`;
  if (all)
    h += `<div class="dn19">${XD('golib', 90, null, 1)}<div><b>Doyse yakunlandi!</b><p>Barcha mashqlar bajarildi.${nx ? ' Keyingisiga o‘tamiz.' : ''}</p></div></div>`;
  if (nx)
    h += `<a class="nx19" href="#/fanlar/${nx.fan}/${nx.k}" style="--c:${c}"><small>Keyingi doyse</small><b>${esc(nx.title)}</b><span>→</span></a>`;
  return h;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-kx]');
  if (!b) return;
  b.previousElementSibling.classList.toggle('all');
  b.textContent = b.previousElementSibling.classList.contains('all') ? 'Yig‘ish' : 'Hammasini ko‘rish';
});
/* ---------- 372–375: profil — iliq sarlavha, rangli plitkalar, 12 haftalik faollik, mahorat; qolgani bosilganda ochiladi ---------- */
/* ---------- Profil = bitta bo‘lim, uch tab: Men · Reyting · Boshqaruv (faqat server tasdiqlagan admin). Tema — faqat shu yerda. ---------- */
function ptabs19(k) {
  if (!guest && !WHO && typeof whoLoad === 'function' && !V._wl8) {
    V._wl8 = 1;
    whoLoad();
  }
  const tb = (id, go, n) => `<button role="tab" data-go="${go}" aria-selected="${k === id}">${n}</button>`;
  return `<div class="stabs" role="tablist">${tb('profil', '#/profil', 'Men')}${tb('reyting', '#/reyting', 'Reyting')}${WHO?.admin ? tb('admin', '#/admin', 'Boshqaruv') : ''}</div>`;
}
for (const k of ['profil', 'reyting', 'admin']) {
  const f = V[k];
  V[k] = a => {
    if (k === 'admin' && !guest && WHO && !WHO.admin) return V.profil(a);
    return ptabs19(k) + f(a);
  };
}
/* ---------- 382–384: Slides — ma'ruza taqdimoti sayt ichida (PDF→webp, Telegram webview PDF ochmaydi) ---------- */
let SLX = null,
  SLI = 0;
function slLoad() {
  if (SLX) return;
  SLX = {};
  fetch('/slides/index.json')
    .then(r => r.json())
    .then(x => {
      SLX = x;
      if (/^#\/(darslar\/m|fanlar\/[a-z]+)\//.test(location.hash)) route();
    })
    .catch(() => {});
}
function slSrc(k, i) {
  return `/slides/${k}/${String(i).padStart(2, '0')}.webp`;
}
function slides19(t) {
  slLoad();
  const k = `${t.fan}-${t.t}`,
    n = SLX?.[k];
  if (!n) return '';
  SLI = 1;
  return (
    `<section class="sl19" data-sk="${k}" data-sn="${n}"><div class="kh19"><h2>Slides <small>${n} ta slayd</small></h2></div>` +
    `<div class="sv19"><img src="${slSrc(k, 1)}" alt="Slayd 1" id="slimg"><button class="sb19p" data-sl="-1" aria-label="Oldingi">‹</button><button class="sb19n" data-sl="1" aria-label="Keyingi">›</button><button class="sf19" data-slf aria-label="To‘liq ekran">⛶</button></div>` +
    `<div class="sc19x"><span id="slno">1 / ${n}</span><input type="range" min="1" max="${n}" value="1" id="slr" aria-label="Slayd"></div></section>`
  );
}
function slGo(d, abs) {
  const s = document.querySelector('.sl19');
  if (!s) return;
  const n = +s.dataset.sn,
    k = s.dataset.sk;
  SLI = Math.min(n, Math.max(1, abs || SLI + d));
  document.getElementById('slimg').src = slSrc(k, SLI);
  document.getElementById('slno').textContent = `${SLI} / ${n}`;
  document.getElementById('slr').value = SLI;
  if (SLI < n) new Image().src = slSrc(k, SLI + 1);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sl]');
  if (b) {
    slGo(+b.dataset.sl);
    return;
  }
  if (e.target.closest('[data-slf]')) {
    const v = document.querySelector('.sv19');
    v.classList.toggle('fs');
    if (v.classList.contains('fs')) v.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen();
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'slr') slGo(0, +e.target.value);
});
addEventListener('keydown', e => {
  if (!document.querySelector('.sl19') || /input|textarea/i.test(e.target.tagName)) return;
  if (e.key === 'ArrowRight') slGo(1);
  if (e.key === 'ArrowLeft') slGo(-1);
});
let SX = 0;
addEventListener(
  'touchstart',
  e => {
    if (e.target.closest('.sv19')) SX = e.touches[0].clientX;
  },
  { passive: true },
);
addEventListener(
  'touchend',
  e => {
    if (!e.target.closest('.sv19') || !SX) return;
    const dx = e.changedTouches[0].clientX - SX;
    if (Math.abs(dx) > 40) slGo(dx < 0 ? 1 : -1);
    SX = 0;
  },
  { passive: true },
);
/* ---------- 385–386: skroll hikoya (papka ochilib, uch varaq chiqadi) va sanaluvchi raqamlar ---------- */
function story19Tick() {
  const st = document.getElementById('sy19');
  if (!st) return;
  const r = st.getBoundingClientRect(),
    p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))),
    f = document.getElementById('fd19');
  f.style.setProperty('--o', Math.min(1, p * 4));
  f.querySelectorAll('.pp19').forEach((x, i) => {
    const j = x.classList.contains('q1') ? 0 : x.classList.contains('q2') ? 1 : 2;
    x.style.setProperty('--k', Math.min(1, Math.max(0, (p - 0.12 - j * 0.26) / 0.22)));
  });
  const a = Math.min(2, Math.floor(Math.max(0, p - 0.08) / 0.3));
  for (const d of st.querySelectorAll('.sq19 div')) d.classList.toggle('on', +d.dataset.i === a);
}
addEventListener('scroll', story19Tick, { passive: true });
function count19(el) {
  const n = +el.dataset.n19,
    t0 = performance.now(),
    f = t => {
      const k = Math.min(1, (t - t0) / 1200);
      el.textContent = Math.round(n * (1 - (1 - k) ** 3)).toLocaleString('uz');
      if (k < 1) requestAnimationFrame(f);
    };
  requestAnimationFrame(f);
}
const CO19 = new IntersectionObserver(
  es => {
    for (const x of es)
      if (x.isIntersecting) {
        count19(x.target);
        CO19.unobserve(x.target);
      }
  },
  { threshold: 0.5 },
);
new MutationObserver(() => {
  for (const b of document.querySelectorAll('[data-n19]:not([data-c19])')) {
    b.dataset.c19 = 1;
    CO19.observe(b);
  }
  story19Tick();
}).observe(document.body, { childList: true, subtree: true });
/* ---------- 387: yagona tizim saytda — Profil ID (nusxalash) + «Mening loyihalarim» (Doyse, A+ Huquq, Ilmiy agent) ---------- */
// huquqiy hujjatlar havolasi — Mini App'da footer yo'q, Profil oxiri yagona doimiy joy

/* ---------- 20.11 (24-poll 13): avatar — bir bosishda Profil (menyu yo'q); Narxlar, Admin panel va Chiqish profil ro'yxatida ---------- */
const _top19 = top2;
top2 = () => {
  _top19();
  const a = $('tbr')?.querySelector('a[href="#/profil"]');
  if (a) a.outerHTML = `<a class="acc19b" href="#/profil" aria-label="Profil">${av(ME.name || 'D')}</a>`;
};
