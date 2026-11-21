/* ---------- 11.11 (Mini App → sayt, A guruh): mashq rejimlari — Aqlli mashq (ichida Xato kitobi va Zaif mavzular), Blits, Diagnostika, Kartochkalar, Fan imtihoni.
   12.11 poll «bir ish — bitta funksiya»: Blits, Diagnostika va Aqlli mashq hamma fanda shu yerda (arena fanlari — dhn.start); imtihon bitta — Fan imtihoni (sim.start, server).
   Amallar Mini App bilan bir xil (site/modes.js, center.js, v33.js); identifikatsiya — {stok:STOK}. Server: src/modes.mjs, learn.mjs, v33.mjs, center.mjs ---------- */

// kalit → [manzil, nom, qisqa tavsif, belgi, pullikmi]
const T1m = {
  s: ['mashq-aqlli', 'Aqlli mashq', 'Xato va zaif mavzularingizdan 10 savol yechamiz', I3.mq],
  b: ['mashq-blits', 'Blits', '10 savol, har biriga vaqt cheklangan', I3.bolt],
  d: ['mashq-diag', 'Diagnostika', 'Har mavzudan savol beramiz. Darajangiz va zaif mavzularni aniqlaymiz', I3.fan],
  x: ['mashq-xato', 'Xato kitobi', 'Adashgan savollarga 1, 3 va 7 kundan keyin qaytamiz', I3.ok],
  w: ['mashq-zaif', 'Zaif mavzular', 'Natijangiz eng past joylardan 10 savol yechamiz', I3.case],
  v: ['imtihon', 'Fan imtihoni', '50 savol · 60 daqiqa · baho va nishon', I3.tm],
  c: ['kartochka', 'Kartochkalar', 'Savol old tomonda, javob orqasida', I3.kurs, 1],
};
const D1m = {
  s: [
    'Xatolaringizdan boshlaymiz, keyin zaif mavzular va yangi savollar.',
    'Faqat Xato kitobini yoki faqat zaif mavzularni ham alohida yechish mumkin.',
    'Har javobdan keyin izoh va manbani ko‘ramiz.',
    'Bepul rejada kuniga 1 marta, Premiumda cheksiz.',
  ],
  b: [
    'Izohsiz ishlaymiz: javob berdingiz, darhol keyingi savol.',
    'Bepul rejada kuniga 1 marta, barcha fanlarga umumiy.',
  ],
  d: [
    'Taxminan 10 daqiqa vaqt ketadi.',
    'Oxirida darajangizni (A+…D) va mavzular kesimini ko‘ramiz.',
    'Birinchi diagnostika har doim bepul.',
  ],
  x: ['Mashqlarda adashgan savollaringiz shu yerga tushadi.', 'To‘g‘ri topsangiz, savol kitobdan chiqadi.'],
  w: ['Har javob mavzu statistikangizni yangilaydi.', 'Bepul va cheksiz.'],
};
const SQ1m = { b: 'blitz.start', d: 'diag.start', s: 'smart.start', w: 'weak.get', x: 'xk.due' };
const DH1m = { b: 'b', d: 'd', s: 's', w: 's' }; // arena fanlari (DHN, …) — o'z banki: shu rejimlarning dhn.start dagi kaliti
const pg1m = k => ('xw'.includes(k) ? 's' : k); // Xato kitobi va Zaif mavzular — Aqlli mashq sahifasida
let R1m = null,
  MH1m = null,
  MHL1m = 0,
  C1m = null,
  E1m = lsGet('dy_mn1e'); // R: mashq ijrochisi, MH: mode.home, C: kartochkalar, E: imtihon (qayta yuklashda tiklanadi)
if (E1m?.kind !== 'f') E1m = null; // eski variant/imtihon sessiyasi — endi bitta Fan imtihoni

const tn1m = t => esc(semMnom(t));
const mood1m = p => (p >= 80 ? 'golib' : p >= 50 ? 'togri' : 'hechqisi');
const sum1m = n => Number(n).toLocaleString('ru-RU');
const kOf1m = () => Object.keys(T1m).find(k => location.hash.split('/')[1] === T1m[k][0]);
const paint1m = () => {
  const e = $('mn1r');
  if (e) e.innerHTML = R1m ? run1m() : '';
};
// kartochka/imtihon — faqat tana qayta chiziladi (butun sahifa va reveal animatsiyasi har bosishda qaytmasin)
const rp1m = () => {
  const e = $('mn1b'),
    k = kOf1m();
  if (e && (k === 'c' || k === 'v')) e.innerHTML = k === 'c' ? cardsBody1m() : examBody1m();
  else route();
};
const others1m = k =>
  `<nav class="ch9" aria-label="Mashq rejimlari">${[...'sbdcv'].map(x => `<a href="#/${T1m[x][0]}"${x === k ? ' aria-current="page"' : ''}>${T1m[x][1].replace(' variantlari', '')}</a>`).join('')}</nav>`; // 8-poll 11.11: katta kartalar o'rniga bitta qator
const err1m = {
  fan: [
    'Bu rejim Jinoyat huquqi savollari bo‘yicha. Faningiz mashqlarini «Mashqlar» bo‘limida topamiz.',
    '#/kashf',
    'Mashqlarga o‘tamiz',
  ],
  auth: ['Profil hali yuklanmadi. Sahifani yangilab ko‘ring.', '#/fanlar', 'Fanlar'],
  net: ['Internet aloqasi yo‘q. Qayta urinib ko‘ramiz.'],
  premium: ['Bu bo‘lim Premium obunada ochiq.', '#/narx', 'Premium olish'],
  window: ['Sinov imtihoni nazoratdan 7 kun oldin ochiladi.'],
  nosess: ['Imtihon topilmadi yoki allaqachon yakunlangan.'],
  ko: ['«Talaba ko‘zi» rejimida bajarilmaydi.'],
};
const errBox1m = (e, k) => {
  const [m, u, l] = err1m[e] || [`Xatolik: ${esc(e)}`];
  return `<div class="lm1m gs8">${XD('oylayapti', 90, null, 1)}<p>${m}</p><div class="ct3">${u ? bt3(u, l) : ''}${k ? `<button class="bn3 bg3" data-m1s="${k}">Qayta urinamiz</button>` : ''}</div></div>`;
};

// mode.home — Premium holati, bugungi bepul urinishlar, diagnostika natijasi, variantlar balli
function mh1m() {
  if (guest || !STOK || MH1m || MHL1m) return;
  MHL1m = 1;
  api({ a: 'mode.home', stok: STOK }).then(r => {
    MHL1m = 0;
    if (!r?.ok) return;
    MH1m = r;
    if (kOf1m() && !R1m) rp1m();
  });
}
const prem1m = () => !!(MH1m?.prem || prem3());
function stat1m(k) {
  if (!MH1m) return '';
  const u = MH1m.used || {};
  k = pg1m(k);
  if (prem1m()) return `<p class="ch1m on">${ic2(I3.key, 14)}Premium: cheksiz</p>`;
  if (k === 'd' && !MH1m.diag) return '<p class="ch1m on">Birinchi diagnostika bepul</p>';
  if (u[k] || u[`h${k}`])
    return `<p class="ch1m no">${ic2(I3.key, 14)}Bugungi bepul urinish ishlatildi. Ertaga yoki Premium bilan davom etamiz</p>`;
  return '<p class="ch1m">Bugun 1 ta bepul urinish bor</p>';
}
function diagCard1m() {
  const g = MH1m?.diag;
  if (!g) return '';
  return `<div class="dg1m gs8"><span class="k3">Darajangiz</span><b>${esc(g.level)}</b><small>${g.pct}%</small>${g.weak?.length ? `<p>Zaif: ${g.weak.map(x => tn1m(x.t)).join(', ')}</p>` : ''}</div>`;
}

/* ---------- mashq ijrochisi: savol, variantlar, darhol javob + izoh + manba, progress, natija ---------- */
async function start1m(k) {
  if (guest) return;
  clearInterval(R1m?.tm);
  if (!STOK) {
    R1m = { k, err: 'auth' };
    return go1m(k);
  }
  R1m = { k, ld: 1 };
  go1m(k);
  let r = await api({ a: SQ1m[k], stok: STOK, ...(k === 'x' ? { n: 10 } : {}) });
  if (r.err === 'fan') r = { ...(await api({ a: 'dhn.start', m: DH1m[k], stok: STOK })), dhn: 1 };
  if (R1m?.k !== k) return;
  if (r.err === 'empty' || (!r.err && !r.qs?.length)) R1m = { k, empty: 1, total: r.total || 0 };
  else if (r.err) R1m = { k, err: r.err, offer: r.offer };
  else {
    R1m = { k, qs: r.qs, i: 0, ok: 0, res: [], sec: r.sec || r.qsec || 0, a: null, dhn: r.dhn };
    tick1m();
  }
  paint1m();
}
function go1m(k) {
  const h = `#/${T1m[pg1m(k)][0]}`;
  if (location.hash === h) route();
  else location.hash = h;
}
function tick1m() {
  const R = R1m;
  clearInterval(R.tm);
  if (!R.sec) return;
  R.left = R.sec;
  R.tm = setInterval(() => {
    if (R1m !== R) return clearInterval(R.tm);
    R.left--;
    const e = $('tm1m');
    if (e) {
      e.textContent = R.left;
      e.classList.toggle('lw', R.left <= 5);
    }
    if (R.left <= 0) ans1m(-1);
  }, 1000);
}
function ans1m(j) {
  const R = R1m,
    q = R?.qs?.[R.i];
  if (!q || R.a !== null) return;
  clearInterval(R.tm);
  R.a = j;
  const ok = j === q.c;
  if (ok) R.ok++;
  R.res.push({ id: q.id, ok: ok ? 1 : 0, a: j });
  if (!R.dhn && 'bsw'.includes(R.k)) api({ a: 'weak.ans', id: q.id, ok: ok ? 1 : 0, stok: STOK }); // Mini App kabi: mavzu statistikasi (diagnostika — diag.finish orqali)
  paint1m();
  if (R.k === 'b')
    setTimeout(
      () => {
        if (R1m === R && R.qs[R.i] === q) next1m();
      },
      ok ? 700 : 1600,
    );
} // blits — izohsiz, tez
function next1m() {
  const R = R1m;
  if (!R?.qs || R.a === null) return;
  R.i++;
  R.a = null;
  if (R.i >= R.qs.length) return end1m();
  tick1m();
  paint1m();
  $('mn1r')?.scrollIntoView({ block: 'start' });
}
// arena fani: bitta dhn.finish (haftalik Blits TOP-10, xatolar jildi, daraja); JH: faollik + Xato kitobi + diagnostika
function fin1m(R) {
  if (R.dhn)
    return Promise.all([null, api({ a: 'dhn.finish', ans: R.res.map(x => (x.a < 0 ? null : x.a)), stok: STOK })]);
  api({ a: 'act.add', n: R.res.length, ok: R.res.filter(x => x.ok).length, stok: STOK });
  return Promise.all([
    api({ a: 'xk.ans', res: R.res, stok: STOK }),
    R.k === 'd' ? api({ a: 'diag.finish', res: R.res, stok: STOK }) : null,
  ]);
}
async function end1m() {
  const R = R1m;
  R.fin = 1;
  R.ld = 1;
  paint1m();
  const [x, d] = await fin1m(R);
  R.xk = x?.ok ? x : null;
  R.dg = d?.ok && (!R.dhn || d.level) ? d : null;
  R.top = R.dhn && d?.place ? d : null;
  R.ld = 0;
  MH1m = null;
  if ((R.ok * 100) / R.qs.length >= 80 && typeof confetti === 'function') confetti(40);
  if (R1m === R) paint1m();
}

function why1m(q, k) {
  if (q.why === 'x') return '<span class="ch1m no">Bu savolda avval adashgansiz</span>';
  if (q.why === 'w') return `<span class="ch1m">Zaif mavzu: ${tn1m(q.t)}</span>`;
  return k === 'x' ? '<span class="ch1m no">Xato kitobidan</span>' : '';
}
function opt1m(q, o, j, a) {
  const c = a === null ? '' : j === q.c ? ' ok' : j === a ? ' no' : ' dim';
  return `<button class="op1m${c}" data-m1a="${j}"${a === null ? '' : ' disabled'}><span>${'ABCDEF'[j]}</span>${esc(o)}</button>`;
}
function fb1m(q, R) {
  if (R.a === null || R.k === 'b') return '';
  const ok = R.a === q.c,
    last = R.i + 1 >= R.qs.length;
  return (
    `<div class="fb1m ${ok ? 'ok' : 'no'}" role="status"><b>${ok ? 'To‘g‘ri' : R.a < 0 ? 'Vaqt tugadi' : 'Noto‘g‘ri'}</b>${R.a !== q.c ? `<p>To‘g‘ri javob: <strong>${esc(q.o[q.c])}</strong></p>` : ''}${q.e ? `<p>${esc(q.e)}</p>` : ''}${q.s ? `<small>${esc(q.s)}</small>` : ''}</div>` +
    `<button class="bn3 bp3" data-m1n>${last ? 'Natijani ko‘ramiz' : 'Davom etamiz'}${ic2(I3.go, 16)}</button>`
  );
}
function run1m() {
  const R = R1m;
  if (R.ld)
    return `<div class="rn1m gs8 ld1m">${XD('oylayapti', 96, null, 1)}<p>${R.fin ? 'Natijani hisoblayapmiz…' : 'Savollarni tayyorlayapmiz…'}</p></div>`;
  if (R.err === 'limit') return limit1m(R.offer);
  if (R.err) return errBox1m(R.err, R.k);
  if (R.empty) return empty1m(R);
  if (R.fin) return res1m(R);
  const q = R.qs[R.i],
    n = R.qs.length;
  return (
    `<div class="rn1m gs8"><div class="hd1m"><span class="k3">${T1m[R.k][1]} · ${R.i + 1}/${n}</span>${R.sec ? `<b id="tm1m" class="tm1m">${R.left}</b>` : ''}</div>` +
    `<div class="pb1m" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${R.i}"><i style="width:${Math.round((R.i * 100) / n)}%"></i></div>` +
    `${why1m(q, R.k)}<h2 class="q1m">${esc(q.q)}</h2><div class="os1m">${q.o.map((o, j) => opt1m(q, o, j, R.a)).join('')}</div>${fb1m(q, R)}</div>`
  );
}
function limit1m(
  o,
  h = 'Bugungi bepul urinish tugadi',
  m = 'Bepul rejada har mashq rejimi kuniga 1 marta ochiladi. Premiumda cheklov yo‘q.',
) {
  return (
    `<div class="lm1m gs8">${XD('hechqisi', 96, null, 1)}<h3>${h}</h3><p>${m}</p>` +
    (o
      ? `<p class="of1m">Siz uchun −20%: ${sum1m(o.price)} so‘m · ${new Date(o.until).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} gacha</p>`
      : '') +
    `<div class="ct3">${bt3('#/narx', 'Premium olish')}<button class="bn3 bg3" data-m1home>Keyinroq davom etamiz</button></div></div>`
  );
}
function empty1m(R) {
  const m =
    R.k === 'x'
      ? `Bugun takrorlanadigan savol yo‘q. Kitobda <b>${R.total}</b> ta savol bor, ularga 1, 3 va 7 kundan keyin qaytamiz.`
      : R.k === 'w'
        ? 'Zaif mavzu topilmadi, barakalla. Kunlik ishni davom ettiramiz.'
        : 'Savollar topilmadi.';
  return `<div class="lm1m gs8">${XD(R.k === 'w' ? 'golib' : 'salom', 96, null, 1)}<p>${m}</p><div class="ct3">${bt3('#/mashq-aqlli', 'Aqlli mashqqa o‘tamiz')}</div></div>`;
}
function per1m(per) {
  return `<div class="lv1m">${Object.entries(per || {})
    .sort()
    .map(([t, x]) => {
      const p = Math.round((x[1] * 100) / x[0]);
      return `<div><span>${tn1m(t)}</span><i><i class="${p >= 75 ? 'ok' : p >= 50 ? 'md' : 'no'}" style="width:${p}%"></i></i><b>${x[1]}/${x[0]}</b></div>`;
    })
    .join('')}</div>`;
}
function rev1m(R) {
  const W = R.qs.map((q, i) => [q, R.res[i]]).filter(([, x]) => x && !x.ok);
  if (!W.length) return '';
  return `<details class="rv1m"><summary>Xatolar tahlili (${W.length})</summary>${W.map(([q], j) => `<div class="rv3 no"><b>${j + 1}</b><div><p>${esc(q.q)}</p><small>To‘g‘ri: <strong>${esc(q.o[q.c])}</strong></small>${q.e ? `<em>${esc(q.e)}</em>` : ''}</div></div>`).join('')}</details>`;
}
function res1m(R) {
  const n = R.qs.length,
    p = Math.round((R.ok * 100) / n),
    d = R.dg;
  const ex = d
    ? `<p class="lvl1m">Darajangiz: <b>${esc(d.level)}</b></p>${per1m(d.per)}${d.weak?.length ? `<p class="nt3">Endi «Aqlli mashq»da zaif mavzularingizdan boshlaymiz: ${d.weak.map(x => (x.n ? esc(x.n) : tn1m(x.t))).join(', ')}.</p>` : ''}`
    : R.xk && R.k === 'x'
      ? `<p class="nt3">Kitobda qoldi: ${R.xk.total} ta · bugun yana ${R.xk.due} ta</p>`
      : R.top
        ? `<p class="nt3">Haftalik Blits reytingida: <b>#${R.top.place}</b> / ${R.top.week}${R.top.best ? ' · yangi rekord' : ''}</p>`
        : '';
  return (
    `<div class="rs1m gs8">${XD(mood1m(p), 120, null, 1)}<span class="k3">${T1m[R.k][1]} yakunlandi</span><h2>${R.ok} / ${n} <small>${p}%</small></h2>${ex}${rev1m(R)}` +
    `<div class="ct3">${R.k === 'd' ? '<button class="bn3 bp3" data-m1s="s">Aqlli mashqni boshlaymiz</button>' : `<button class="bn3 bp3" data-m1s="${R.k}">Yana bir bor</button>`}<button class="bn3 bg3" data-m1home>Rejimlarga qaytamiz</button></div></div>`
  );
}

/* ---------- sahifalar: mehmon — tavsif + kirish; kirgan — holat + Boshlash yoki ijrochi ---------- */
function intro1m(k) {
  const [, , s] = T1m[k];
  return (
    `<section class="in1m gs8"><span class="dy1m">${XD('salom', 96, null, 1)}</span><div><p class="ld1m">${s}</p><ul>${D1m[k].map(x => `<li>${ic2(I3.ok, 16)}${x}</li>`).join('')}</ul>` +
    `${guest ? '' : stat1m(k)}${`<div class="ct3"><button class="bn3 bp3" data-m1s="${k}">Boshlaymiz${ic2(I3.go, 16)}</button>${k === 's' ? '<button class="bn3 bg3" data-m1s="x">Xato kitobi</button><button class="bn3 bg3" data-m1s="w">Zaif mavzular</button>' : ''}</div>`}</div></section>`
  );
}
function mode1m(k) {
  if (!guest) mh1m();
  const run = R1m && pg1m(R1m.k) === k;
  setTimeout(() => {
    if (run && R1m) paint1m();
  }, 0);
  const body = run ? '<div id="mn1r"></div>' : intro1m(k) + (k === 'd' || k === 's' ? diagCard1m() : '');
  return page9('mn1', 'Mashq', T1m[k][1], others1m(k) + body);
}
for (const k of 'sbd') V[T1m[k][0]] = () => mode1m(k);
// eski manzillar bitta funksiyaga olib boradi (havolalar va xatcho'plar buzilmasin)
// #/daraja — mehmonga 5 savolli tez test qoladi (kirishsiz); kirgan foydalanuvchi serverdagi Diagnostikaga o'tadi
{
  const _dr = V.daraja;
  V.daraja = a => {
    if (!guest) {
      location.replace('#/mashq-diag');
      return '';
    }
    return _dr(a);
  };
}
for (const [a, b] of [
  ['mashq-xato', 'mashq-aqlli'],
  ['mashq-zaif', 'mashq-aqlli'],
  ['mashq-imtihon', 'imtihon'],
  ['sim', 'imtihon'],
])
  V[a] = () => {
    location.replace(`#/${b}`);
    return '';
  };
RLMAP4.imtihon = 'tal';
addEventListener('hashchange', () => {
  if (R1m && kOf1m() !== pg1m(R1m.k)) {
    clearInterval(R1m.tm);
    R1m = null;
  }
  if (C1m?.err) C1m = null;
}); // boshqa sahifaga o'tilsa — mashq to'xtaydi

/* ---------- Kartochkalar (Premium; bepulda — 3 ta namuna) ---------- */
function cards1m() {
  if (C1m) return;
  C1m = { ld: 1 };
  api({ a: 'cards', stok: STOK }).then(r => {
    const L = (r.ok ? r.cards : r.sample) || [];
    C1m =
      r.err && r.err !== 'premium'
        ? { err: r.err }
        : { all: L, list: L, i: 0, fl: 0, demo: !r.ok, fan: r.fan, ts: [...new Set(L.map(c => c.t))].sort() };
    rp1m();
  });
}
function card1m() {
  const C = C1m,
    c = C.list[C.i];
  if (!c) return '';
  return (
    `<div class="cw1m"><small class="nt3">${tn1m(c.t)} · ${C.i + 1}/${C.list.length}${C.demo ? ' · namuna' : ''}</small>` +
    `<button class="cd1m${C.fl ? ' on' : ''}" data-m1f aria-label="Kartochkani aylantirish"><span class="fr1m">${esc(c.f)}</span><span class="bk1m">${esc(c.b)}<small>${c.a ? `JK ${esc(c.a)}-m.` : esc(c.s || '')}</small></span></button>` +
    `<div class="ct3"><button class="bn3 bg3" data-m1c="-1" aria-label="Oldingi">←</button><button class="bn3 bg3" data-m1c="1" aria-label="Keyingi">→</button></div></div>`
  );
}
function cardsBody1m() {
  if (guest) return intro1c() + needIn9;
  if (!STOK) return errBox1m('auth');
  cards1m();
  const C = C1m;
  if (C.ld) return `<div class="rn1m gs8 ld1m">${XD('oylayapti', 96, null, 1)}<p>Kartochkalarni ochyapmiz…</p></div>`;
  if (C.err) return errBox1m(C.err);
  const tp =
    C.ts.length > 1
      ? `<div class="tp1m">${C.ts.map(t => `<button class="ch1m${C.t === t ? ' on' : ''}" data-m1t="${esc(t)}">${tn1m(t)}</button>`).join('')}</div>`
      : '';
  return `${C.demo ? `<div class="gi9 gs8"><p>${ic2(I3.key, 14)} Hozir 3 ta namunani ko‘ryapsiz. Barcha kartochkalar Premium obunada ochiq.</p>${bt3('#/narx', 'Premium olish')}</div>` : ''}${tp}${card1m()}`;
}
const intro1c = () =>
  `<section class="in1m gs8"><span class="dy1m">${XD('salom', 96, null, 1)}</span><div><p class="ld1m">${T1m.c[2]}</p><ul><li>${ic2(I3.ok, 16)}Jinoyat kodeksi va darslikni qisqa savol-javob bilan takrorlaymiz.</li><li>${ic2(I3.ok, 16)}Bossangiz, orqasida javob va manba chiqadi.</li><li>${ic2(I3.key, 16)}Premium bo‘lim, bepul rejada 3 ta namuna.</li></ul></div></section>`;
V[T1m.c[0]] = () => page9('mn1', 'Mashq', 'Kartochkalar', others1m('c') + `<div id="mn1b">${cardsBody1m()}</div>`);

/* ---------- Fan imtihoni: server simulyatori (sim.start/sim.finish — Mini App bilan bitta). 50 savol, 60 daqiqa; bepul haftasiga 1, Premium cheksiz ---------- */
const save1m = () => lsSet('dy_mn1e', E1m?.qs && !E1m.r ? E1m : null);
async function exStart1m() {
  if (
    E1m &&
    !E1m.r &&
    !E1m.err &&
    !(await uiAsk('Boshlangan imtihon bekor bo‘ladi. Yangi imtihon boshlansinmi?', {
      ok: 'Yangisini boshlash',
      danger: 1,
    }))
  )
    return;
  E1m = { ld: 1 };
  rp1m();
  const r = await api({ a: 'sim.start', stok: STOK });
  E1m = r.err
    ? { err: r.err }
    : { kind: 'f', qs: r.qs, ans: r.qs.map(() => null), i: 0, end: Date.now() + r.min * 60e3 };
  save1m();
  rp1m();
}
function exTick1m() {
  clearInterval(exTick1m.t);
  exTick1m.t = setInterval(() => {
    const E = E1m;
    if (!E?.qs || E.r || E.busy) return clearInterval(exTick1m.t);
    const left = (E.end - Date.now()) / 1000,
      e = $('et1m');
    if (e) e.textContent = mmss(Math.max(0, left));
    if (left <= 0) exFin1m();
  }, 1000);
}
async function exFin1m() {
  const E = E1m;
  if (!E?.qs || E.r || E.busy) return;
  E.busy = 1;
  clearInterval(exTick1m.t);
  const r = await api({ a: 'sim.finish', ans: E.ans, stok: STOK });
  E.busy = 0;
  if (!r.ok) {
    if (r.err === 'net') return toast('Internet aloqasi yo‘q. Qayta urinib ko‘ramiz');
    E1m = { err: r.err };
    save1m();
    return rp1m();
  }
  E.r = r;
  MH1m = null;
  save1m();
  if (r.grade >= 4 && typeof confetti === 'function') confetti(50);
  rp1m();
}
function exQ1m() {
  const E = E1m,
    q = E.qs[E.i],
    a = E.ans[E.i],
    done = E.ans.filter(x => x !== null).length;
  exTick1m();
  return (
    `<div class="rn1m gs8"><div class="hd1m"><span class="k3">${E.i + 1}/${E.qs.length} · javob: ${done}</span><b id="et1m" class="tm1m">${mmss(Math.max(0, (E.end - Date.now()) / 1000))}</b></div>` +
    `<div class="pb1m"><i style="width:${Math.round((done * 100) / E.qs.length)}%"></i></div><h2 class="q1m">${esc(q.q)}</h2>${q.s ? `<p class="nt3">${esc(q.s)}</p>` : ''}` +
    `<div class="os1m">${q.o.map((o, j) => `<button class="op1m${a === j ? ' sel' : ''}" data-m1e="${j}" aria-pressed="${a === j}"><span>${'ABCD'[j]}</span>${esc(o)}</button>`).join('')}</div>` +
    `<div class="eg1m">${E.qs.map((_, j) => `<button data-m1g="${j}" class="${j === E.i ? 'cu' : E.ans[j] !== null ? 'dn' : ''}" aria-label="${j + 1}-savol">${j + 1}</button>`).join('')}</div>` +
    `<div class="ct3"><button class="bn3 bg3" data-m1g="${Math.max(0, E.i - 1)}">←</button><button class="bn3 bg3" data-m1g="${Math.min(E.qs.length - 1, E.i + 1)}">→</button><button class="bn3 bp3" data-m1end>Imtihonni yakunlaymiz</button></div></div>`
  );
}
function exRes1m() {
  const E = E1m,
    r = E.r,
    qs = E.qs || [];
  const rev = (r.rev || [])
    .map((v, i) => {
      const q = qs[i] || v,
        ok = v.a === v.c && !v.x;
      return `<div class="rv3 ${ok ? 'ok' : 'no'}"><b>${i + 1}</b><div><p>${esc(q.q)}</p><small>${v.a == null ? 'Javob berilmagan' : `Sizning javobingiz: ${esc(q.o?.[v.a])}`}${ok ? '' : ` · To‘g‘ri: <strong>${esc(q.o?.[v.c])}</strong>`}</small>${v.e ? `<em>${esc(v.e)}</em>` : ''}</div></div>`;
    })
    .join('');
  return (
    `<div class="rs1m gs8">${XD(mood1m(r.pct), 120, null, 1)}<span class="k3">Fan imtihoni · baho «${r.grade}»</span><h2>${r.right} / ${r.n} <small>${r.pct}%</small></h2>` +
    `${r.late ? '<p class="ch1m no">Vaqt tugaganidan keyin yuborildi</p>' : ''}${r.grade === 5 ? `<p class="ch1m on">${ic2(I3.ok, 14)}«Imtihonda a’lo» nishoni sizda</p>` : ''}${r.cert ? `<p class="nt3">Sertifikat ID: <a href="#/sertifikat/${esc(r.cert)}"><b>${esc(r.cert)}</b></a></p>` : ''}<h3 class="sl3">Mavzular bo‘yicha</h3>${per1m(r.per)}` +
    `<details class="rv1m"><summary>Savollar tahlili</summary>${rev}</details><div class="ct3"><button class="bn3 bp3" data-m1x>Imtihon sahifasiga qaytamiz</button></div></div>`
  );
}
function exHome1m() {
  return sec9(
    'ex',
    'Faningiz bo‘yicha imtihon',
    `<p class="nt3">Faningiz savollaridan 50 ta, 60 daqiqa. Javoblar oxirida ochiladi: baho (5/4/3/2), mavzular tahlili va har savolga izoh. «5» bahoga «Imtihonda a’lo» nishoni, «4» va «5» ga sertifikat beriladi.</p>` +
      `<p class="ch1m${prem1m() ? ' on' : ''}">${prem1m() ? 'Premium: cheksiz' : 'Bepul rejada haftasiga 1 marta, Premiumda cheksiz'}</p><div class="ct3"><button class="bn3 bp3" data-m1q>Imtihonni boshlaymiz</button></div>`,
  );
}
function examBody1m() {
  if (guest)
    return `<section class="in1m gs8"><span class="dy1m">${XD('salom', 96, null, 1)}</span><div><p class="ld1m">${T1m.v[2]}</p><ul><li>${ic2(I3.ok, 16)}Taymer bilan, haqiqiy imtihondagidek ishlaymiz.</li><li>${ic2(I3.ok, 16)}Oxirida baho, mavzular tahlili va izohlarni ko‘ramiz.</li><li>${ic2(I3.key, 16)}Bepul rejada haftasiga 1 marta, Premiumda cheksiz.</li></ul></div></section>${needIn9}`;
  if (!STOK) return errBox1m('auth');
  mh1m();
  const E = E1m;
  if (E?.ld) return `<div class="rn1m gs8 ld1m">${XD('oylayapti', 96, null, 1)}<p>Imtihonni tayyorlayapmiz…</p></div>`;
  if (E?.err === 'limit')
    return limit1m(
      null,
      'Bu haftaning bepul imtihoni ishlatildi',
      'Bepul rejada Fan imtihoni haftasiga 1 marta ochiladi. Premiumda cheklov yo‘q.',
    );
  if (E?.err) return errBox1m(E.err) + exHome1m();
  if (E?.r) return exRes1m();
  if (E?.qs && Date.now() < E.end) return exQ1m();
  if (E?.qs) {
    setTimeout(exFin1m, 0);
    return `<div class="rn1m gs8 ld1m">${XD('oylayapti', 96, null, 1)}<p>Vaqt tugadi. Natijani hisoblayapmiz…</p></div>`;
  }
  return exHome1m();
}
V[T1m.v[0]] = () => page9('mn1', 'Mashq', 'Fan imtihoni', others1m('v') + `<div id="mn1b">${examBody1m()}</div>`);

/* ---------- bosishlar va klaviatura (1–4 — javob, Enter — keyingisi) ---------- */
const H1m = {
  m1a: d => ans1m(+d.m1a),
  m1n: () => next1m(),
  m1s: d => start1m(d.m1s),
  m1home: () => {
    clearInterval(R1m?.tm);
    R1m = null;
    if (E1m && !E1m.qs) E1m = null;
    route();
  },
  m1f: () => {
    C1m.fl = !C1m.fl;
    rp1m();
  },
  m1c: d => {
    const C = C1m;
    C.i = (C.i + +d.m1c + C.list.length) % C.list.length;
    C.fl = 0;
    rp1m();
  },
  m1t: d => {
    const C = C1m;
    C.t = C.t === d.m1t ? '' : d.m1t;
    C.list = C.t ? C.all.filter(c => c.t === C.t) : C.all;
    C.i = 0;
    C.fl = 0;
    rp1m();
  },
  m1q: () => exStart1m(),
  m1e: d => {
    const E = E1m;
    if (!E?.qs || E.r) return;
    E.ans[E.i] = +d.m1e;
    if (E.i < E.qs.length - 1) E.i++;
    save1m();
    rp1m();
  },
  m1g: d => {
    if (!E1m?.qs) return;
    E1m.i = +d.m1g;
    save1m();
    rp1m();
  },
  m1end: () => {
    const left = E1m.ans.filter(x => x === null).length;
    uiAsk(left ? `${left} ta savolga javob berilmagan. Imtihon yakunlansinmi?` : 'Imtihon yakunlansinmi?', {
      ok: 'Yakunlash',
    }).then(y => {
      if (y) exFin1m();
    });
  },
  m1x: () => {
    E1m = null;
    save1m();
    rp1m();
  },
};
document.addEventListener('click', e => {
  const t = e.target.closest(
    '.mn1 [data-m1a],.mn1 [data-m1n],.mn1 [data-m1s],.mn1 [data-m1home],.mn1 [data-m1f],.mn1 [data-m1c],.mn1 [data-m1t],.mn1 [data-m1q],.mn1 [data-m1e],.mn1 [data-m1g],.mn1 [data-m1end],.mn1 [data-m1x]',
  );
  if (!t || t.disabled) return;
  const k = Object.keys(H1m).find(x => x in t.dataset);
  if (k) H1m[k](t.dataset);
});
document.addEventListener('keydown', e => {
  const R = R1m;
  if (!R?.qs || R.fin || !$('mn1r') || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const j = '1234'.indexOf(e.key);
  if (j >= 0 && R.a === null && j < R.qs[R.i].o.length) ans1m(j);
  else if (e.key === 'Enter' && R.a !== null && R.k !== 'b') {
    e.preventDefault();
    next1m();
  }
});
