/* ---------- 10.11 kech (16-poll, 7–10): Abituriyent = A+ Mini App'ning hamma funksiyasi, bento-dashboard ko'rinishida.
   Hamma amal web.aplus orqali (DOYSE Worker → A+ /api/doyse → play.ts). Urinishlar — aplus.js pleyeri (#/aplus/a/<id>). ---------- */
function apx5(k, o) {
  if (APX[k] || APX[`_${k}`]) return APX[k];
  APX[`_${k}`] = 1;
  ap(k, o).then(r => {
    APX[k] = r?.ok ? r : { err: r?.err || 'x' };
    APX[`_${k}`] = 0;
    if (/^#\/(abituriyent|aplus)/.test(location.hash)) route();
  });
  return null;
}
const OY5 = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
const fmtD5 = d => {
  if (!d) return '';
  const x = new Date(d);
  return `${x.getDate()}-${OY5[x.getMonth()]}`;
}; // brauzerning «uz» lokali «M11» beradi

/* ---------- 8-poll (7): bento rad etildi — Studicata uslubi: sarlavha + bir so'zli tablar, ostida bo'lim (A+ asosiy sahifasi — aplus.js) ---------- */
// 11.11 (UX tahlili): 9 tab → 4. Imtihon/Takrorlash/Musobaqa — Mashq ichida, Reyting — Natija ichida, Premium — tab emas (kerak joyda tugma). Eski manzillar ishlaydi.
const TB5 = [
  ['#/abituriyent', 'Bugun'],
  ['#/aplus/mashq', 'Mashq'],
  ['#/aplus/natijalar', 'Natija'],
  ['#/aplus/dars', 'Dars'],
];
const PAR5 = { sim: 'mashq', takrorlash: 'mashq', musobaqa: 'mashq', reyting: 'natijalar' };
const head5 = cur =>
  `<header class="rh4"><span class="k3">Abituriyent</span><h1>${TB5.find(t => t[0] === cur)?.[1] || 'Premium'}</h1></header><nav class="tl3 ab5" aria-label="Abituriyent bo‘limlari">${TB5.map(([u, n]) => `<a href="${u}"${u === cur ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
function apWait5() {
  apLoad();
  const t = setInterval(() => {
    if (AP) {
      clearInterval(t);
      if (/^#\/(abituriyent|aplus)/.test(location.hash)) route();
    }
  }, 300);
  setTimeout(() => clearInterval(t), 15000);
}

/* ---------- ICHKI SAHIFALAR ---------- */
function mashq5() {
  const H = apx5('mashq.home');
  if (!H) return `<p class="nt3">Yuklanmoqda…</p>`;
  if (H.err) return '<p class="nt3">Mavzular yuklanmadi.</p>';
  return (
    `<div class="ct3"><button class="bn3 bp3" data-apgo="smart.start">${ic2(I3.bolt, 16)}Aqlli mashq</button>${H.review_due ? `<button class="bn3 bg3" data-apgo="review.start">Takrorlash · ${H.review_due}</button>` : ''}</div>` +
    KD5.map(([k, n]) => {
      const L = H.topics.filter(t => (t.kind || '') === k);
      return L.length
        ? `${H.topics.some(t => t.kind) ? `<h3 class="sl3">${n}</h3>` : ''}<div class="tp5">${L.map(tc5).join('')}</div>`
        : '';
    }).join('')
  );
}
const KD5 = [
  ['modul', 'Qonunchilik hujjatlari'],
  ['darslik', 'Darsliklar'],
  ['', 'Boshqa mavzular'],
];
const tc5 = t => {
  const p = t.answered ? Math.round((t.correct / t.answered) * 100) : 0;
  return `<button class="tc5" data-apmq="${esc(t.slug)}">${t.grp ? `<small>${esc(t.grp)}</small>` : ''}<b>${esc(t.title)}</b><i><i style="width:${p}%"></i></i><small>${t.answered ? `${p}%` : 'Yangi'}</small></button>`;
};
/* ---------- 8-poll 11.11: A+ Mini App'da bor, saytda yo'q edi — Bosh (streak, imtihongacha kun, bugungi reja, yangilik, diagnostika),
   javobdan keyin AI tushuntirish / qayta baholash / shikoyat, saytda Payme va promokod ---------- */
const PA5 = {
  diagnostic: 'diag.start',
  smart: 'smart.start',
  review: 'review.start',
  daily: 'daily.start',
  random_mock: 'mock.random',
};
function bosh5(nx) {
  const P = AP.plan && { steps: AP.plan.steps.filter(s => s !== nx) },
    ch = [
      AP.streak != null && `${AP.streak} kun ketma-ket`,
      AP.days_left != null && `Imtihongacha ${AP.days_left} kun`,
      AP.review_due > 0 && `Takrorlash: ${AP.review_due}`,
    ].filter(Boolean);
  return (
    (ch.length ? `<div class="ch5">${ch.map(x => `<span>${x}</span>`).join('')}</div>` : '') +
    (AP.diagnostic_done === false && nx === undefined
      ? `<div class="dg5"><div><b>Diagnostika testi</b><small>12 savol · ~7 daqiqa · shaxsiy reja shundan tuziladi</small></div><button class="bn3 bp3" data-apgo="diag.start">Boshlash</button></div>`
      : '') +
    (P?.steps?.length
      ? `<div class="rj5"><h2>${nx ? 'Keyin' : 'Bugungi reja'}</h2><ol>${P.steps.map(s => `<li${s.done ? ' class="dn"' : ''}><div><b>${esc(s.title)}</b><small>${esc(s.detail)}</small></div>${s.done ? ic2(I3.ok, 18) : `<button class="bn3 bg3 bs3" ${s.key === 'variant' ? `data-apvar="${s.variant}"` : `data-apgo="${PA5[s.key]}"`}>Boshlash</button>`}</li>`).join('')}</ol></div>`
      : '') +
    (AP.news
      ? `<div class="nw5"><span class="tg5">Yangilik</span><b>${esc(AP.news.title)}</b>${AP.news.body ? `<p>${esc(AP.news.body)}</p>` : ''}</div>`
      : '')
  );
}
function fbAct5(q, f) {
  const sv = ATS[q.id] || {};
  return `<div class="fa5"><button class="bn3 bg3 bs3" data-apai>AI tushuntirsin</button>${q.type === 'open' && !f.correct ? '<button class="bn3 bg3 bs3" data-aprg>AI qayta baholasin</button>' : ''}<button class="bn3 bg3 bs3" data-aprep>Savolda xato</button></div>${sv.ai ? `<p class="ai5">${esc(sv.ai)}</p>` : ''}`;
}
const PRM5 = {
  not_found: 'Bunday kod yo‘q',
  expired: 'Kod muddati tugagan',
  used_up: 'Kod limiti tugagan',
  already: 'Siz bu kodni ishlatgansiz',
  short: 'Kodni yozing',
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-apai],[data-aprg],[data-aprep],[data-aprs],[data-appay],[data-appromo]');
  if (!t || t.disabled) return;
  const d = t.dataset,
    q = AT?.list[ATI],
    id = AT?.attempt.id;
  const ai = (x, done) => {
    t.disabled = true;
    t.textContent = 'AI o‘ylayapti…';
    ap(x, { attempt: id, q: q.id, question: '' }).then(r => {
      if (r?.ok) done(r.value);
      else toast(r?.message || 'AI hozir javob bera olmadi');
      route();
    });
  };
  if (d.apai != null)
    return ai('ai.explain', v => {
      ATS[q.id].ai = v;
    });
  if (d.aprg != null)
    return ai('ai.regrade', v => {
      ATS[q.id].ai = v.comment;
      if (v.correct) {
        ATS[q.id].fb.correct = true;
        ATS[q.id].is_correct = true;
      }
    });
  if (d.aprep != null) {
    mdl(
      `<h3>Savolda xato</h3><p class="sub2">Nima noto‘g‘ri ekanini yozing — ekspert tekshiradi.</p><textarea id="aprm" class="in5" maxlength="1000" rows="4"></textarea><div class="acts2" style="margin-top:16px"><button class="ghost" data-x>Yopish</button><button class="pill" data-aprs="${q.id}">Yuborish</button></div>`,
    );
    return;
  }
  if (d.aprs) {
    const m = $('aprm')?.value.trim() || '';
    if (m.length < 3) {
      toast('Kamida 3 ta belgi yozing');
      return;
    }
    t.disabled = true;
    ap('report', { q: +d.aprs, message: m }).then(r => {
      closeAll();
      toast(r?.message || 'Yuborilmadi');
    });
    return;
  }
  if (d.appay) {
    t.disabled = true;
    ap('premium.payme', { plan: d.appay, back: 'https://doyse.uz/#/aplus/premium' }).then(r => {
      t.disabled = false;
      if (r?.url) location.href = r.url;
      else toast('Payme ochilmadi. Birozdan keyin urinib ko‘ring.');
    });
    return;
  }
  const c = $('appc')?.value.trim() || '';
  if (c.length < 3) {
    toast(PRM5.short);
    return;
  }
  t.disabled = true;
  ap('promo', { code: c }).then(r => {
    t.disabled = false;
    if (!r?.ok) {
      toast(PRM5[r?.reason] || 'Xatolik, qayta urinib ko‘ring');
      return;
    }
    toast(r.kind === 'discount' ? `−${r.pct}% chegirma faollashdi` : `+${r.days} kun Premium qo‘shildi`);
    APX = {};
    APL = false;
    apLoad(true);
    route();
  });
});
function takror5() {
  const H = apx5('mashq.home');
  if (!H) return '<p class="nt3">Yuklanmoqda…</p>';
  const n = H.review_due || 0;
  return `<div class="rv5"><em>${n}</em><p>${n ? 'savol takrorlash uchun kutmoqda' : 'Hozircha takrorlanadigan savol yo‘q'}</p>${n ? '<button class="bn3 bp3" data-apgo="review.start">Takrorlashni boshlash</button>' : '<a class="bn3 bg3" href="#/aplus/mashq">Mashqqa o‘tish</a>'}</div>`;
}
let RP5 = 'week';
function reyting5() {
  const L = apx5('league'),
    R = APX[`rating_${RP5}`] || (RP5 === 'week' ? apx5('rating') : null);
  if (RP5 === 'all' && !R && !APX._rall) {
    APX._rall = 1;
    ap('rating', { period: 'all' }).then(r => {
      APX.rating_all = r;
      APX._rall = 0;
      route();
    });
  }
  const lg = L?.league;
  let h = lg
    ? `<div class="lg5"><div><span class="tg5">Liga</span><h2>${esc(lg.tier || '')}</h2><p>${lg.rank ? `${lg.rank}-o‘rin` : ''}${lg.xp != null ? ` · ${lg.xp} XP` : ''}</p></div><ol>${(
        lg.rows || []
      )
        .slice(0, 8)
        .map(x => `<li${x.me ? ' class="me"' : ''}><span>${esc(x.name)}</span><b>${x.xp}</b></li>`)
        .join('')}</ol></div>`
    : '';
  h += `<div class="fch3">${[
    ['week', 'Bu hafta'],
    ['all', 'Umumiy'],
  ]
    .map(([k, n]) => `<button data-aprp="${k}" aria-pressed="${RP5 === k}">${n}</button>`)
    .join('')}</div>`;
  const list = (RP5 === 'week' ? APX.rating : APX.rating_all)?.list;
  return (
    h +
    (list
      ? `<ol class="rk5">${list.map(x => `<li${x.is_me ? ' class="me"' : ''}><i>${x.rank}</i><span>${esc(x.name)}${x.is_premium ? ' ⭐' : ''}<small>${esc(x.region || '')}</small></span><b>${x.score}</b></li>`).join('') || '<p class="nt3">Hali reyting yo‘q — birinchi sinovni yechib, ro‘yxatga kiring.</p><a class="bn3 bp3 bs3" href="#/abituriyent">Sinovni boshlash</a>'}</ol>`
      : '<p class="nt3">Yuklanmoqda…</p>')
  );
}
function musobaqa5() {
  const C = apx5('contests');
  if (!C) return '<p class="nt3">Yuklanmoqda…</p>';
  const now = new Date();
  return `<div class="cs5">${
    (C.list || [])
      .map(c => {
        const st = new Date(c.starts_at),
          en = new Date(c.ends_at),
          live = st <= now && en > now,
          lock = c.is_premium && !C.premium;
        return (
          `<div class="cc5${live ? ' live' : ''}"><span class="tg5">${live ? '● Jonli' : c.finalized ? 'Yakunlangan' : st > now ? 'Tez orada' : 'Tugadi'}</span><b>${esc(c.title)}</b><small>${fmtD5(c.starts_at)} — ${fmtD5(c.ends_at)}</small>` +
          `${c.my?.rank ? `<em>${c.my.rank}-o‘rin</em>` : ''}${live && !c.my ? (lock ? '<a class="bn3 bg3 bs3" href="#/aplus/premium">Premium</a>' : `<button class="bn3 bp3 bs3" data-apct="${c.id}">Qatnashish</button>`) : ''}${live && c.my?.attempt_id && !c.my.rank ? `<a class="bn3 bg3 bs3" href="#/aplus/a/${c.my.attempt_id}">Davom etish</a>` : ''}</div>`
        );
      })
      .join('') ||
    '<p class="nt3">Hozircha musobaqa yo‘q — yangisi e’lon qilinganda shu yerda chiqadi. Hozircha mashq qiling.</p><a class="bn3 bg3 bs3" href="#/abituriyent">Mashqni boshlash</a>'
  }</div>`;
}
const MD5 = {
  mock: 'Variant',
  practice: 'Mashq',
  review: 'Takrorlash',
  daily: 'Kunlik test',
  contest: 'Musobaqa',
  assignment: 'Vazifa',
};
function natija5() {
  const R = apx5('results');
  if (!R) return '<p class="nt3">Yuklanmoqda…</p>';
  const W = (R.weekly || []).slice().reverse();
  return (
    `${
      W.length
        ? `<div class="wk5">${W.map(w => {
            const d = w.data || {},
              p = d.answered ? Math.round(((d.correct || 0) / d.answered) * 100) : 0;
            return `<div><i style="height:${Math.max(6, p)}%"></i><b>${p}%</b><small>${fmtD5(w.week_start)}</small></div>`;
          }).join('')}</div>`
        : ''
    }` +
    (W.at(-1)?.data?.weak?.length
      ? `<div class="rj5"><h2>Bu hafta zaif mavzular</h2><ol>${W.at(-1)
          .data.weak.map(
            w =>
              `<li><div><b>${esc(w.title)}</b>${w.why ? `<small>${esc(w.why)}</small>` : ''}</div><em>${w.pct}%</em></li>`,
          )
          .join('')}</ol></div>`
      : '') +
    `<ol class="hs5">${(R.history || []).map(x => `<li><a href="#/aplus/a/${x.id}"><span>${MD5[x.mode] || 'Mashq'}${x.label === 'blitz' ? ' · Blits' : ''}</span><small>${fmtD5(x.finished_at)}</small><b>${x.mode === 'mock' && x.scaled_score != null ? `${Math.round(x.scaled_score)}/75` : `${x.correct_count ?? 0}${x.n ? `/${x.n}` : ''}`}</b></a></li>`).join('') || '<p class="nt3">Hali natija yo‘q — birinchi variantni yeching, natija shu yerda saqlanadi.</p><a class="bn3 bp3 bs3" href="#/abituriyent">Variantni boshlash</a>'}</ol>`
  );
}
function premium5() {
  const P = apx5('premium');
  if (!P) return '<p class="nt3">Yuklanmoqda…</p>';
  return (
    `${P.premium ? `<div class="dyx3"><span>${ic2(I3.ok, 18)}</span><p><b>Premium faol${P.until ? ` · ${fmtD5(P.until)} gacha` : ''}.</b> A+ va DOYSE fanlari birga ochiq.</p></div>` : ''}` +
    `<div class="pr3 pl5">${(P.plans || []).map((x, i) => `<div class="pc3${i === 1 ? ' hot' : ''}">${i === 1 ? '<em>Foydali</em>' : ''}<b>${esc(x.title)}</b><strong>${fmt2(x.price_uzs)} so‘m</strong>${x.list_price_uzs && x.list_price_uzs > x.price_uzs ? `<small><s>${fmt2(x.list_price_uzs)}</s></small>` : '<small>&nbsp;</small>'}<button class="bn3 ${i === 1 ? 'bp3' : 'bg3'}" data-appay="${esc(x.code)}">Payme orqali olish</button></div>`).join('')}</div>` +
    `<div class="pm5"><input id="appc" class="in5" placeholder="Promokod" maxlength="64" autocomplete="off"><button class="bn3 bg3" data-appromo>Qo‘llash</button></div><p class="nt3">To‘lov Payme orqali shu yerda; <a href="${MINI_PREM}">Telegram ilovasida</a> ham to‘lash mumkin. 1 ta Premium obuna A+ va barcha fanlarni ochadi.</p>`
  );
}

/* Bugun: bitta katta keyingi qadam; qolgan reja ostida */
/* Mashq: imtihon, mavzular, musobaqa — bitta sahifada */
function imt5() {
  if (!AP) return '<p class="nt3">Yuklanmoqda…</p>';
  if (AP.err) return '';
  return (
    `<h3 class="sl3">Imtihon</h3><div class="ct3"><button class="bn3 bg3" data-apgo="daily.start">Kunlik test</button><button class="bn3 bg3" data-apgo="blitz.start">Blits · 10 savol</button><button class="bn3 bg3" data-apgo="mock.random">Tasodifiy sinov</button></div>` +
    `<div class="tp5">${(AP.variants || [])
      .map(v => {
        const lock = !v.is_free && !AP.premium;
        return `<button class="tc5" ${lock ? 'data-aplock' : `data-apvar="${v.number}"`}><small>${lock ? 'Premium' : 'Rasmiy format · 75 ball'}</small><b>${v.number}-variant</b></button>`;
      })
      .join('')}</div>`
  );
}
const mashqAll5 = () => `${imt5()}<h3 class="sl3">Mavzular</h3>${mashq5()}<h3 class="sl3">Musobaqa</h3>${musobaqa5()}`;
const natijaAll5 = () => `${natija5()}<h3 class="sl3">Reyting</h3>${reyting5()}`;
const SUB5 = {
  mashq: mashqAll5,
  sim: mashqAll5,
  takrorlash: takror5,
  reyting: reyting5,
  musobaqa: musobaqa5,
  natijalar: natijaAll5,
  premium: premium5,
};
const wrap5 = (cur, body) => {
  setTimeout(fx2, 0);
  return `<div class="v2 v3 rp4">${head5(cur)}<section class="sb4x ap5">${body}</section>${foot2()}</div>`;
};
const _ap5 = V.aplus;
V.aplus = a => {
  const k = a?.[1];
  if (!k) return V.abituriyent(); // 14.11 (24-poll 6): mehmonga bo'sh karta o'rniga to'liq sahifa

  if (SUB5[k]) {
    if (!guest && !AP) apWait5();
    return wrap5(`#/aplus/${PAR5[k] || k}`, guest ? needIn9 : SUB5[k]());
  }
  if (k === 'dars') return wrap5('#/aplus/dars', _ap5(a));
  return _ap5(a);
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-apmq],[data-apct],[data-aprp]');
  if (!t || t.disabled) return;
  const d = t.dataset;
  if (d.aprp) {
    RP5 = d.aprp;
    route();
    return;
  }
  t.disabled = true;
  (d.apmq ? ap('mashq.start', { slug: d.apmq }) : ap('contest.start', { id: +d.apct })).then(r => {
    t.disabled = false;
    if (r?.ok && r.id) {
      AT = null;
      APX = {};
      location.hash = `#/aplus/a/${r.id}`;
      return;
    }
    toast(
      r?.reason === 'limit'
        ? 'Bugungi bepul limit tugadi'
        : r?.reason === 'premium'
          ? 'Premium bilan ochiladi'
          : r?.reason === 'no_questions'
            ? 'Bu mavzuda savol hali yo‘q'
            : 'Boshlab bo‘lmadi',
    );
  });
});
// yangi mashq/takrorlash boshlanganda bento ma'lumotlari yangilansin
document.addEventListener(
  'click',
  e => {
    if (e.target.closest('[data-apgo]')) APX = {};
  },
  true,
);

/* 16-poll (12): LCP — mehmon hero'si fanlar ro'yxatini kutmasdan darhol chiziladi; ma'lumot kelgach boot() to'liq sahifani chizadi */
