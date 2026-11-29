/* ---------- 11.11 (Mini App → sayt, B guruh): kunlik odat. «Bugun» markazi (#/bugun) Mini App Boshi kabi hammasini yig'adi;
   ichki sahifalar: #/kunlik (Bugungi vazifa, Kun testi, haftalik maqsad, ustoz vazifasi), #/detektiv (Kunning ishi, NurPay ishi),
   #/serial (Kunlik serial, juft seriya), #/lenta (haftalik reyting, Sud zali, yangiliklar). Mantiq va matnlar — site/v33.js, center.js, modes.js;
   har amal {stok:STOK} bilan (Mini App'dagi cId() o'rniga). Savol ekrani sahifa ichida (oyna emas). ---------- */

/* ----- holat va yuklash ----- */
const mn2S = { ld: {} }; // keshlar: h (v33.home), qvz, goal, det, np, news, top, ser, inv; ld — so'rov yuborilgan kalitlar
let mn2Q = null,
  mn2R = null; // joriy savollar to'plami va natija ekrani
const mn2Api = o => api({ ...o, stok: STOK });
const mn2Rt = () => location.hash.replace(/^#\/?/, '').split('/')[0];
function mn2Up() {
  const e = document.getElementById('mn2b');
  if (e && MN2V[mn2Rt()]) e.innerHTML = mn2Body();
}
function mn2Need(k, o, f = r => r) {
  if (mn2S.ld[k] || !STOK) return;
  mn2S.ld[k] = 1;
  mn2Api(o).then(r => {
    mn2S[k] = r?.ok ? f(r) : { err: r?.err || 'net' };
    mn2Up();
  });
}
function mn2Re(...K) {
  for (const k of K) {
    delete mn2S.ld[k];
    delete mn2S[k];
  }
}
const mn2Home = () => mn2Need('h', { a: 'v33.home' });
const mn2Prem = () => !!(mn2S.h?.prem || prem3());
const mn2Sk = '<div class="mn2sk" aria-busy="true"><i></i><i></i><span class="sr9">Yuklanmoqda</span></div>';
const mn2Err = t => `<p class="nt3">${t || 'Internet aloqasi yo‘q. Qayta urinib ko‘ramiz.'}</p>`;
const mn2Lock = (t, d) =>
  `<a class="mn2lk gs8" href="#/narx">${ic2(I3.key, 18)}<span><b>${t}</b><small>${d}</small></span><em>Premium</em></a>`;
const mn2Btn = (act, t, v = '', c = 'bp3') =>
  `<button type="button" class="bn3 ${c}" data-mn2="${act}"${v === '' ? '' : ` data-v="${esc(v)}"`}>${t}</button>`;
const mn2Card = (cls, body) => `<div class="mn2c gs8 ${cls || ''}">${body}</div>`;

/* ----- sahifa qobig'i: mehmon va ro'yxatdan o'tmaganlar ----- */
const MN2P = {
  bugun: ['Bugun', 'Har kungi odat'],
  kunlik: ['Bugun', 'Bugungi vazifa'],
  detektiv: ['Tergov', 'Kunning ishi'],
  serial: ['Tergov', 'Kunlik serial'],
  lenta: ['Doyse', 'Lenta'],
};
const MN2G = {
  bugun: [
    [I3.ok, 'Bugungi vazifa', '10 savol: yangi, takror va seminar mavzusi'],
    [I3.mq, 'Kun testi', 'Har kuni 5 savol, bepul'],
    [I3.case, 'Kunning ishi', 'Dalillarni ochamiz, aybdorni topamiz'],
    [I3.vid, 'Kunlik serial', 'Har kuni yangi qism, 3 savol'],
    [I3.fan, 'Haftalik reyting', 'Sud zali va yangiliklar'],
  ],
  kunlik: [
    [I3.ok, 'Bugungi vazifa', '10 savol, ≈ 6 daqiqa, +10 coin'],
    [I3.mq, 'Kun testi', 'Hammaga bir xil 5 savol'],
    [I3.tm, 'Haftalik maqsad', 'Haftada nechta savol yechishni belgilaymiz'],
  ],
  detektiv: [
    [I3.case, 'Kunning ishi', 'Gumonlanuvchilar, dalillar, ayblov'],
    [I3.doc, 'NurPay ishi', '15 bobli tergov, har bobda 1 mavzu'],
  ],
  serial: [
    [I3.vid, 'Kunlik serial', 'Har kuni 09:00 da yangi qism'],
    [I3.sem, 'Juft seriya', 'Do‘stingiz bilan har kuni birga yechamiz'],
  ],
  lenta: [
    [I3.fan, 'Haftalik reyting', 'Har dushanba yangilanadi'],
    [I3.bolt, 'Sud zali', 'Yakshanba, 20:00 · haftalik musobaqa'],
    [I3.doc, 'Yangiliklar', 'Natijalar va yangi mashqlar'],
  ],
};
function mn2Gate(k) {
  if (!guest && STOK) return '';
  if (guest)
    return (
      grid9(
        MN2G[k].map(
          ([i, n, p]) => `<div class="t9 gs8"><span>${ic2(i, 20)}</span><b>${n}</b><small>${p}</small></div>`,
        ),
      ) + needIn9
    );
  return `<div class="gi9 gs8"><p>Bu bo‘lim Doyse botida fanga yozilgandan keyin ochiladi.</p><a class="bn3 bp3" href="https://t.me/doyse_uz_bot">Botni ochamiz</a></div>`;
}
function mn2Page(k) {
  const [kk, h] = MN2P[k],
    g = mn2Gate(k);
  mn2Own();
  if (!g) mn2Home();
  const hh = k === 'bugun' && !g ? mn2Greet() : h;
  return page9(`mn2 mn2-${k}`, kk, hh, g || `<div id="mn2b">${mn2Body()}</div>`);
}
function mn2Greet() {
  const t = new Date(Date.now() + 5 * 36e5).getUTCHours(),
    nm = String(ME.name || '')
      .trim()
      .split(/\s+/);
  return `${t < 11 ? 'Xayrli tong' : t < 18 ? 'Xayrli kun' : 'Xayrli kech'}, ${esc(nm[1] || nm[0] || '')}`;
}
function mn2Body() {
  const k = mn2Rt();
  if (mn2R?.r === k) return mn2Res();
  if (mn2Q?.r === k) return mn2Quiz();
  return MN2V[k]();
}

/* ----- savol ekrani (Mini App quiz() ning sayt varianti): to'g'ri — yashil + izoh, xato — qizil + izoh + manba ----- */
// o: {title, qs:[{q,o,c,e,s,t,k}], start, prev, onAns(i,j), end()}
function mn2Go(o) {
  mn2R = null;
  mn2Q = { r: mn2Rt(), i: o.start || 0, res: o.prev ? o.prev.slice() : [], pick: null, ...o };
  mn2Up();
  document.getElementById('mn2b')?.scrollIntoView({ block: 'start' });
}
const mn2Dots = Q =>
  `<div class="mn2dt" aria-hidden="true">${Q.qs.map((_, k) => `<i class="${Q.res[k] === 1 ? 'ok' : Q.res[k] === 0 ? 'no' : k === Q.i ? 'on' : ''}"></i>`).join('')}</div>`;
function mn2Opt(q, k, p) {
  const st = p === null ? '' : k === q.c ? ' ok' : k === p ? ' no' : ' dim';
  return `<button type="button" class="mn2o${st}" data-mn2="o" data-v="${k}"${p === null ? '' : ' disabled'}><span>${q.k === 'tn' ? (k ? '✗' : '✓') : 'ABCD'[k]}</span>${esc(q.o[k])}</button>`;
}
function mn2Quiz() {
  const Q = mn2Q,
    q = Q.qs[Q.i],
    p = Q.pick,
    last = Q.i + 1 >= Q.qs.length;
  const fb =
    p === null
      ? ''
      : `<div class="mn2fb ${p === q.c ? 'ok' : 'no'}" role="status"><b>${p === q.c ? '✓ To‘g‘ri' : '✗ Noto‘g‘ri'}</b>${q.e ? ` — ${esc(q.e)}` : ''}${q.s ? `<small>${esc(q.s)}</small>` : ''}</div>${mn2Btn('n', last ? 'Natijani ko‘ramiz' : 'Davom etamiz')}`;
  return (
    `<section class="mn2qz gs8"><div class="mn2qh"><button type="button" class="mn2x" data-mn2="x" aria-label="Yopish">✕</button>${mn2Dots(Q)}<b>${Q.i + 1}/${Q.qs.length}</b></div>` +
    `<span class="mn2ch">${esc(Q.title)}</span><p class="mn2qq">${esc(q.q)}</p><div class="mn2os">${(q.o || []).map((_, k) => mn2Opt(q, k, p)).join('')}</div>${fb}</section>`
  );
}
function mn2Pick(v) {
  const Q = mn2Q;
  if (!Q || Q.pick !== null) return;
  const j = +v,
    q = Q.qs[Q.i];
  Q.pick = j;
  Q.res[Q.i] = j === q.c ? 1 : 0;
  Q.ans = Q.ans || [];
  Q.ans[Q.i] = j;
  Q.last = Q.onAns?.(Q.i, j);
  mn2Up();
}
function mn2Next() {
  const Q = mn2Q;
  if (!Q) return;
  Q.i++;
  Q.pick = null;
  if (Q.i < Q.qs.length) return mn2Up();
  Q.i = Q.qs.length - 1;
  return Q.end();
}
// natija: {chip, sub, coins, streak, cliff, then:[[href,t]]}
function mn2Fin(o) {
  const Q = mn2Q;
  if (!Q) return;
  const n = Q.res.filter(x => x === 1).length;
  mn2R = { r: Q.r, n, of: Q.qs.length, ...o };
  mn2Q = null;
  mn2Up();
}
function mn2Res() {
  const R = mn2R,
    pct = R.of ? R.n / R.of : 0,
    md = pct === 1 ? 'golib' : pct >= 0.6 ? 'togri' : 'hechqisi';
  const st = [
    ['coin', R.coins != null ? `+${R.coins || 0}` : `+${R.n}`],
    ['seriya', R.streak ?? (mn2S.h?.streak?.streak || 0)],
    ['to‘g‘ri', `${R.n}/${R.of}`],
  ];
  return (
    `<section class="mn2rs gs8"><span class="mn2ch">${esc(R.chip)}</span>${XD(md, 120, null, 1)}<h2>${pct === 1 ? 'Mukammal natija' : pct >= 0.6 ? 'Yaxshi ishladingiz' : 'Hechqisi, yana urinamiz'}</h2>${R.sub ? `<p class="nt3">${esc(R.sub)}</p>` : ''}` +
    `<dl class="mn2st">${st.map(([l, v]) => `<div><dt>${l}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` +
    `${R.cliff ? `<div class="mn2cl"><small>⏭ Davomi ertaga · 09:00</small><p>${esc(R.cliff)}</p></div>` : ''}<div class="mn2ac">${mn2Btn('rx', 'Bo‘limga qaytamiz')}<a class="bn3 bg3" href="#/bugun">«Bugun»ga o‘tamiz</a></div></section>`
  );
}

/* ----- BUGUN: markaz ----- */
const mn2Ring = (v, n) => {
  const p = n ? Math.min(1, v / n) : 0,
    C = 2 * Math.PI * 38;
  return `<div class="mn2rg" aria-label="${v} / ${n} bajarildi"><svg viewBox="0 0 92 92"><circle cx="46" cy="46" r="38"/><circle class="p" cx="46" cy="46" r="38" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}"/></svg><b>${v}<small>/${n}</small></b></div>`;
};
function mn2Qvz() {
  mn2Need('qvz', { a: 'qvz.my' }, r => r.list || []);
  const v = Array.isArray(mn2S.qvz) && mn2S.qvz.find(z => z.open);
  return v
    ? `<button type="button" class="mn2qv" data-mn2="qvz" data-v="${esc(v.id)}">📝 Ustoz vazifasi · ${v.ts.map(t => Number(t.slice(1))).join(', ')}-mavzu · ${mn2Due(v.until)} gacha${v.best != null ? ` · eng yaxshi ${v.best}/${v.total}` : ''} ›</button>`
    : '';
}
function mn2Dt() {
  const h = mn2S.h || {},
    dt = h.dt || { n: 10, answered: 0, done: 0, mix: {} },
    mx = dt.mix || {};
  const mix = [
    [mx.n, '🆕', 'yangi'],
    [mx.x, '🔁', 'takror'],
    [mx.s, '🎯', 'seminarga'],
  ]
    .filter(x => x[0])
    .map(([n, e, t]) => `<span>${e} ${n} ${t}</span>`)
    .join('');
  return (
    `<section class="mn2hero gs8"><div class="mn2hr"><div><span class="k3">Bugungi vazifa</span><h2>${dt.done ? 'Bajarildi ✓' : `${dt.n || 10} savol`}</h2>` +
    `<p>${dt.done ? `${dt.right} / ${dt.n} to‘g‘ri · ertaga yangisi` : '≈ 6 daqiqa · <b>+10 coin</b>'}</p></div>${mn2Ring(dt.answered || 0, dt.n || 10)}</div>` +
    `${mix ? `<div class="mn2mx">${mix}</div>` : ''}${mn2Qvz()}${dt.done ? '' : mn2Btn('dt', dt.answered ? '▶ Davom etamiz' : '▶ Boshlaymiz')}</section>`
  );
}
function mn2Streak() {
  const s = mn2S.h?.streak || {},
    wk = Math.min(7, s.streak || 0);
  return `<a class="mn2sm gs8" href="#/kunlik"><span class="mn2e">${emi('🔥')}</span><b>${s.streak || 0}</b><small>kunlik seriya</small><span class="mn2wk">${[0, 1, 2, 3, 4, 5, 6].map(i => `<i class="${i < wk ? 'on' : ''}"></i>`).join('')}</span>${s.fz ? `<small>❄️ ${s.fz} muzlatish zaxirada</small>` : ''}</a>`;
}
const mn2Place = () =>
  `<a class="mn2sm gs8" href="#/lenta"><span class="mn2e">${emi('🏆')}</span><b>${ME.place ? `#${ME.place}` : '—'}</b><small>haftalik o‘rin</small><span class="mn2lnk">To‘liq reyting ›</span></a>`;
function mn2GoalMini() {
  mn2Need('goal', { a: 'goal.get' }, r => r.goal || null);
  const g = mn2S.goal;
  return `<a class="mn2sm gs8" href="#/kunlik"><span class="mn2e">${emi('🎯')}</span><b>${g ? `${g.done}/${g.n}` : '—'}</b><small>haftalik maqsad</small>${g ? `<span class="br8"><i style="width:${Math.min(100, Math.round((g.done * 100) / g.n))}%"></i></span>` : '<span class="mn2lnk">Maqsad qo‘yamiz ›</span>'}</a>`;
}
function mn2SerTile() {
  const sr = mn2S.h?.ser;
  if (!sr) return '';
  return `<a class="mn2tl gs8 mn2sr" href="#/serial"><span class="mn2e">${emi(sr.e || '🕵️')}</span><span><small>📺 Kunlik serial</small><b>${esc(sr.n)} · ${sr.ep}-qism</b><small>«${esc(sr.t)}» · ${mn2SerSt(sr)}</small></span></a>`;
}
const mn2SerSt = sr =>
  sr.end
    ? 'serial tugadi, qayta ko‘rish mumkin'
    : sr.ready
      ? `3 savol · 4 daq${sr.miss ? ` · yana ${sr.miss} qism kutmoqda` : ''}`
      : 'yangi qism ertaga 09:00 da';
function mn2PairTile() {
  const p = mn2S.h?.pair;
  return p
    ? `<a class="mn2tl gs8" href="#/serial"><span class="mn2e">${emi('🤝')}</span><span><b>Juft seriya · ${p.n || 0} kun</b><small>Siz ${p.me ? '✓' : '⏳'} · ${esc(mn2First(p.name))} ${p.them ? '✓' : '⏳ kutilmoqda'}</small></span></a>`
    : `<a class="mn2tl gs8" href="#/serial"><span class="mn2e">${emi('🤝')}</span><span><b>Do‘st bilan juft seriya</b><small>Har kuni ikkalangiz vazifani bajarsangiz, seriya birga o‘sadi</small></span></a>`;
}
const mn2First = n =>
  String(n || '')
    .trim()
    .split(/\s+/)[1] ||
  n ||
  '';
function mn2Hub() {
  const h = mn2S.h;
  if (!h) return mn2Sk;
  if (h.err) return mn2Err();
  const T = [
    `<a class="mn2tl gs8" href="#/kunlik"><span class="mn2e">${emi('📝')}</span><span><b>Kun testi</b><small>Hammaga bir xil 5 savol · bepul</small></span></a>`,
    `<a class="mn2tl gs8" href="#/detektiv"><span class="mn2e">${emi('🕵️')}</span><span><b>Kunning ishi</b><small>Dalillarni ochamiz, aybdorni topamiz</small></span></a>`,
    mn2SerTile(),
    mn2PairTile(),
    mn2SudTile(),
  ];
  return `${mn2Dt()}<div class="mn2g3">${mn2Streak()}${mn2Place()}${mn2GoalMini()}</div><h2 class="mn2h">Odatlaringiz</h2><div class="mn2g2">${T.join('')}</div>`;
}

/* ----- KUNLIK: Bugungi vazifa, Kun testi, haftalik maqsad, ustoz vazifalari ----- */
const mn2Due = t => {
  const d = new Date(t),
    td = d.toDateString() === new Date().toDateString();
  return `${td ? 'bugun ' : `${d.toLocaleDateString('ru-RU').slice(0, 5)} `}${d.toTimeString().slice(0, 5)}`;
};
function mn2Goal() {
  mn2Need('goal', { a: 'goal.get' }, r => r.goal || null);
  const g = mn2S.goal;
  if (g === undefined) return mn2Sk;
  if (g?.err) return mn2Err();
  const cur = g ? g.n : 50;
  return mn2Card(
    'mn2gl',
    `<h3>🎯 Haftalik maqsad</h3><p class="nt3">Haftada nechta savol yechishni belgilaymiz. Hamma mashqlar hisoblanadi: kunlik ish, quiz, vazifa, imtihon. Payshanbagacha yarmiga yetmasangiz bot eslatadi, bajarsangiz tabriklaydi.</p>` +
      `${g ? `<p class="mn2gn"><b>Bu hafta: ${g.done} / ${g.n}</b><span class="br8"><i style="width:${Math.min(100, Math.round((g.done * 100) / g.n))}%"></i></span></p>` : ''}` +
      `<div class="mn2ch4">${[30, 50, 100, 150].map(n => `<button type="button" class="ch8" data-mn2="gn" data-v="${n}" aria-pressed="${n === cur}">${n}</button>`).join('')}</div>` +
      `<label class="mn2in"><span>Savollar soni</span><input id="mn2gn" inputmode="numeric" value="${cur}" aria-describedby="mn2ge"></label><p id="mn2ge" class="mn2er" role="alert"></p>` +
      `<div class="mn2ac">${mn2Btn('gs', 'Maqsadni saqlaymiz')}${g ? mn2Btn('g0', 'Maqsadni o‘chiramiz', '', 'bg3') : ''}</div>`,
  );
}
function mn2QvzList() {
  const L = mn2S.qvz;
  if (!Array.isArray(L) || !L.length) return '';
  return `<h2 class="mn2h">📝 Ustoz vazifalari</h2>${L.map(
    v =>
      `<button type="button" class="mn2tl gs8 mn2qi" data-mn2="qvz" data-v="${esc(v.id)}"><span class="mn2e">${emi('🎯')}</span><span><b>Quiz vazifasi · ${v.ts.map(t => Number(t.slice(1))).join(', ')}-mavzu</b>` +
      `<small>${v.total} savol · ${v.open ? `${mn2Due(v.until)} gacha` : 'muddat o‘tdi'} · ${v.best != null ? `eng yaxshi ${v.best}/${v.total} · ${v.tries} urinish` : 'hali yechilmagan'}${v.open ? '' : ' · endi faqat mashq'}</small></span></button>`,
  ).join('')}`;
}
function mn2Kunlik() {
  if (!mn2S.h) return mn2Sk;
  mn2Need('qvz', { a: 'qvz.my' }, r => r.list || []);
  const kt = mn2Card(
    'mn2kt',
    `<span class="mn2e">${emi('📝')}</span><div><h3>Kun testi</h3><p class="nt3">Hammaga bir xil 5 savol · javoblar izohi bilan · bepul</p></div>${mn2Btn('kun', 'Testni boshlaymiz')}`,
  );
  return `${mn2Dt()}${kt}${mn2QvzList()}${mn2Goal()}`;
}

async function mn2DtStart() {
  const r = await mn2Api({ a: 'dt.get' });
  if (!r?.ok) return toast(r?.err === 'slow' ? 'Biroz kuting…' : 'Internet aloqasi yo‘q. Qayta urinib ko‘ramiz');
  if (!r.qs?.length) return toast('Bugun uchun savol topilmadi');
  const a = r.a || [],
    start = a.indexOf(null);
  if (start < 0) return toast('✓ Bugungi vazifa bajarilgan. Ertaga yangisini yechamiz');
  let fin = null;
  mn2Go({
    title: 'Bugungi vazifa',
    qs: r.qs,
    start,
    prev: a.map((x, i) => (x === null ? null : x === r.qs[i].c ? 1 : 0)),
    onAns: (i, j) =>
      mn2Api({ a: 'dt.ans', i, j }).then(x => {
        if (x?.done) fin = x;
        return x;
      }),
    end: async () => {
      await mn2Q?.last;
      const res = fin?.res || {};
      mn2Re('h');
      mn2Home();
      mn2Fin({
        chip: '🎯 Bugungi vazifa',
        coins: res.coins,
        streak: res.streak,
        sub: res.pair
          ? 'Juft seriya: sherigingizga xabar yuborildi'
          : 'Xatolar «Xato kitobi»ga qo‘shildi. 1, 3 va 7 kundan keyin qaytamiz',
      });
    },
  });
}
async function mn2KunStart() {
  const r = await mn2Api({ a: 'kun.get' });
  if (!r?.ok) return toast('Internet aloqasi yo‘q. Qayta urinib ko‘ramiz');
  mn2Go({
    title: '📝 Kun testi',
    qs: r.qs,
    end: async () => {
      const ok = mn2Q.res.filter(x => x === 1).length;
      let sub = r.done ? 'Bugungi Kun testi avval hisoblangan' : '',
        st = null;
      if (!r.done) {
        const x = await mn2Api({ a: 'kun.done', ok });
        if (x?.ok && !x.dup) {
          sub = `Bugun: ${x.today}/10 savol · seriya ${x.streak} 🔥`;
          st = x.streak;
        }
      }
      mn2Re('h');
      mn2Home();
      mn2Fin({ chip: '📝 Kun testi', sub, streak: st ?? undefined });
    },
  });
}
async function mn2QvzStart(id) {
  const r = await mn2Api({ a: 'qvz.start', id });
  if (!r?.ok || !r.qs?.length) return toast(r?.err === 'slow' ? 'Biroz kuting…' : 'Vazifa ochilmadi');
  mn2Go({
    title: '📝 Quiz vazifasi',
    qs: r.qs,
    end: async () => {
      const ok = mn2Q.res.filter(x => x === 1).length,
        x = await mn2Api({ a: 'qvz.done', id, ok });
      mn2Re('qvz');
      const sub = x?.late
        ? 'Muddat o‘tgan. Natija jurnalga yozilmadi, bu urinish mashq bo‘ldi.'
        : x?.ok
          ? `${x.nb ? '🎉 Yangi eng yaxshi natijangiz ustoz jurnaliga yozildi.' : `Jurnalda eng yaxshi natija qoladi: ${x.best}/${mn2Q.qs.length}.`} Urinishlar: ${x.tries}`
          : '';
      mn2Fin({ chip: '📝 Quiz vazifasi', sub });
    },
  });
}
async function mn2GoalSet(n) {
  const e = document.getElementById('mn2ge'),
    r = await mn2Api({ a: 'goal.set', n });
  if (r?.err === 'range') {
    if (e) e.textContent = '10 dan 1000 gacha son kiriting.';
    return;
  }
  if (!r?.ok) return toast('Saqlanmadi. Qayta urinib ko‘ramiz');
  mn2S.goal = r.goal;
  toast(n ? 'Maqsad saqlandi' : 'Maqsad o‘chirildi');
  mn2Up();
}

/* ----- DETEKTIV: Kunning ishi (det.app) + NurPay ishi (np.*) ----- */
function mn2Det() {
  mn2Need('det', { a: 'det.app' }, r => ({ ...r, shown: r.done ? r.nc : 0, cl: r.clues || [] }));
  const k = mn2S.det;
  if (!k) return mn2Sk;
  if (k.err)
    return mn2Err(
      k.err === 'none'
        ? 'Hozircha ish yo‘q.'
        : k.err === 'premium'
          ? 'Arxivdagi ishlar Premiumda. Kunning ishi bepul.'
          : '',
    );
  const sus = k.suspects
    .map((x, i) => `<li><b>${i + 1}. ${esc(x.n)}</b><small>«${esc(x.alibi)}»</small></li>`)
    .join('');
  const cl = k.cl
    .slice(0, k.shown)
    .map((c, i) => `<li>🔍 <b>${i + 1}-dalil:</b> ${esc(c || '')}</li>`)
    .join('');
  return (
    `<section class="mn2dk gs8"><span class="k3">🕵️ Kunning ishi</span><h2>${esc(k.title)}</h2><p>${esc(k.intro)}</p><h3 class="mn2sub">Gumonlanuvchilar</h3><ol class="mn2su">${sus}</ol>` +
    `${cl ? `<ul class="mn2cu">${cl}</ul>` : ''}${k.done ? mn2Verdict(k) : mn2DetAct(k)}</section>`
  );
}
function mn2DetAct(k) {
  const b = k.shown < k.nc ? mn2Btn('clue', `🔍 ${k.shown + 1}-dalilni ochamiz`, '', 'bg3') : '';
  if (k.shown < 1) return `<div class="mn2ac">${b}</div>`;
  return `<div class="mn2ac">${b}</div><p class="nt3">Aybdorni aniqladingizmi? Faqat bir marta tanlaymiz.</p><div class="mn2ac">${k.suspects.map((x, i) => mn2Btn('acc', `👉 ${esc(x.n.split(' (')[0])}`, i, 'bg3')).join('')}</div>`;
}
function mn2Verdict(k) {
  const L = k.law,
    a = k.la;
  const law = L
    ? `<div class="mn2lw"><small>⚖️ Huquqiy savol</small><p><b>${esc(L.q)}</b></p><div class="mn2os">${L.o.map((o, i) => `<button type="button" class="mn2o${a == null ? '' : i === L.c ? ' ok' : i === a ? ' no' : ' dim'}" data-mn2="law" data-v="${i}"${a == null ? '' : ' disabled'}>${esc(o)}</button>`).join('')}</div>` +
      `${a == null ? '' : `<div class="mn2fb ${a === L.c ? 'ok' : 'no'}"><b>${a === L.c ? '✓ To‘g‘ri' : '✗ Noto‘g‘ri'}</b>${L.e ? ` — ${esc(L.e)}` : ''}</div>`}</div>`
    : '';
  return `<div class="mn2fb ${k.right ? 'ok' : 'no'}"><b>${k.right ? '✅ To‘g‘ri. Ish ochildi.' : `❌ Noto‘g‘ri. Aybdor: ${esc(k.suspects[k.answer]?.n || '')}`}</b><p>${esc(k.why || '')}</p></div>${law}`;
}
async function mn2Clue() {
  const k = mn2S.det;
  if (!k || k.shown >= k.nc) return;
  const r = await mn2Api({ a: 'det.app', id: k.id, op: 'clue', k: k.shown });
  if (!r?.ok) return toast('Internet aloqasi yo‘q. Qayta urinib ko‘ramiz');
  k.cl[r.k] = r.clue;
  k.shown = r.k + 1;
  mn2Up();
}
async function mn2Acc(i) {
  const k = mn2S.det;
  if (!k || k.done) return;
  const r = await mn2Api({ a: 'det.app', id: k.id, op: 'acc', i: +i });
  if (!r?.ok) return toast('Internet aloqasi yo‘q. Qayta urinib ko‘ramiz');
  Object.assign(k, r, { shown: r.nc, cl: r.clues || k.cl });
  toast(r.right ? '🎉 Ish ochildi' : 'Bu safar topilmadi, ertaga yana urinamiz');
  mn2Up();
}

function mn2Np() {
  if (mn2S.h && mn2S.h.fan !== 'jh') return '';
  mn2Need('np', { a: 'np.home' });
  const r = mn2S.np;
  if (!r) return mn2Sk;
  if (r.err) return '';
  let open = 1;
  const L = r.ch
    .map((c, i) => {
      const lock = !open;
      open = !!c.res;
      return `<button type="button" class="mn2tl gs8 mn2nb${lock ? ' off' : ''}" data-mn2="np" data-v="${esc(c.t)}"${lock ? ' disabled' : ''}><span class="mn2e">${emi(lock ? '🔒' : c.res ? '✅' : '📂')}</span><span><b>${i + 1}-bob. ${esc(c.nom)}</b><small>${c.n} savol${c.res ? ` · natija ${c.res.ok}/${c.res.n}` : ''}</small></span></button>`;
    })
    .join('');
  const ch = (r.chars || [])
    .map(c => `<li><b>${esc(c.kod)}</b> — ${esc(c.ism)}<small>${esc(c.rol)}</small></li>`)
    .join('');
  return (
    `<h2 class="mn2h">🕵️ ${esc(r.title || 'NurPay ishi')}</h2><p class="nt3">Siz tergovchi yordamchisisiz. Har bobda 1 mavzu: avval voqeani o‘qiymiz, keyin 8–10 savol.${mn2Prem() ? '' : ' Bepul rejada kuniga 1 bob.'}</p>` +
    `${ch ? `<details class="mn2dd gs8"><summary>👥 Qahramonlar</summary><ul>${ch}</ul></details>` : ''}${mn2S.npLim ? mn2Lock('Bugungi bepul bob ishlatildi', 'Premiumda boblar cheksiz, tergovni bugunoq tugatamiz') : ''}<div class="mn2g2">${L}</div>`
  );
}
function mn2NpIntro() {
  const c = mn2S.npc;
  return (
    `<section class="mn2dk gs8"><span class="k3">🕵️ NurPay ishi</span><h2>${esc(c.nom)}</h2>${c.recap ? `<p class="mn2rc"><b>Oldingi bobda:</b> ${esc(c.recap)}</p>` : ''}<p>${esc(c.intro)}</p>` +
    `<div class="mn2ac">${mn2Btn('npgo', 'Tergovni boshlaymiz →')}${mn2Btn('npx', 'Boblarga qaytamiz', '', 'bg3')}</div></section>`
  );
}
async function mn2NpStart(mid) {
  const r = await mn2Api({ a: 'np.start', mid });
  if (r?.err === 'limit') {
    mn2S.npLim = 1;
    return mn2Up();
  }
  if (r?.err === 'lock') return toast('Avval oldingi bobni yechamiz');
  if (!r?.ok) return toast(r?.err === 'slow' ? 'Biroz kuting…' : 'Internet aloqasi yo‘q. Qayta urinib ko‘ramiz');
  mn2S.npc = { ...r, mid };
  mn2Up();
  document.getElementById('mn2b')?.scrollIntoView({ block: 'start' });
}
function mn2NpGo() {
  const c = mn2S.npc;
  if (!c) return;
  mn2S.npc = null;
  mn2Go({
    title: `🕵️ ${c.nom}`,
    qs: c.qs,
    end: async () => {
      const ok = mn2Q.res.filter(x => x === 1).length,
        nx = await mn2Api({ a: 'np.done', mid: c.mid, ok });
      mn2Re('np');
      mn2Fin({
        chip: '🕵️ Bob yakunlandi',
        sub: nx?.ok ? `${nx.done} / ${nx.total} bob yechildi` : '',
        cliff: c.outro || '',
      });
    },
  });
}
function mn2Detektiv() {
  if (mn2S.npc) return mn2NpIntro();
  return `${mn2Det()}${mn2Np()}${mn2Prem() ? '' : mn2Lock('Arxivdagi ishlar', 'Oldingi haftalar ishlari Premiumda. Kunning ishi bepul.')}`;
}

/* ----- SERIAL: Kunlik serial (ser.*) + juft seriya (pair.*) ----- */
function mn2Eps(sr) {
  const N = Math.min(10, sr.total || 14),
    o = Math.floor((sr.ep - 1) / N) * N;
  return `<div class="mn2ep" aria-label="Qismlar">${Array.from(
    { length: Math.min(N, (sr.total || 14) - o) },
    (_, j) => {
      const i = o + j,
        ok = i < sr.avail;
      return `<button type="button" class="${i < sr.done ? 'on' : i === sr.ep - 1 && sr.ready ? 'cur' : ''}" data-mn2="ep" data-v="${i + 1}"${ok ? '' : ' disabled'} aria-label="${i + 1}-qism">${i + 1}</button>`;
    },
  ).join('')}</div>`;
}
function mn2SerCard() {
  const sr = mn2S.h?.ser;
  if (!sr) return mn2Card('', `<p class="nt3">Bu fan uchun kunlik serial hali yo‘q.</p>`);
  const e = mn2S.ser;
  const body = e?.ok
    ? `${(e.s || []).map(p => `<p>${esc(p)}</p>`).join('')}${e.done ? `<div class="mn2fb ok"><b>✓ Bu qism yechilgan · ${e.right}/${e.qs.length}</b><p>${esc(e.cliff || '')}</p></div>` : ''}` +
      `<div class="mn2ac">${mn2Btn('sergo', `${e.done ? 'Qayta yechamiz' : 'Tergovni boshlaymiz'} · ${e.qs.length} savol ▶`)}</div>`
    : `<p>«${esc(sr.t)}» · ${mn2SerSt(sr)}</p><div class="mn2ac">${sr.ready || sr.end ? mn2Btn('ep', `▶ ${sr.ep}-qismni ochamiz`, sr.ep) : ''}</div>`;
  return `<section class="mn2dk gs8 mn2sr"><span class="k3">📺 Kunlik serial</span><div class="mn2srh"><span class="mn2big">${esc(sr.e || '🕵️')}</span><h2>${esc(sr.n)} · ${e?.ok ? e.ep : sr.ep}-qism${e?.ok ? ` · «${esc(e.t)}»` : ''}</h2></div>${mn2Eps(sr)}${body}</section>`;
}
async function mn2Ep(ep) {
  const r = await mn2Api({ a: 'ser.get', ep: +ep || undefined });
  if (r?.err === 'locked') {
    const t = new Date((r.nextAt || 0) + 5 * 36e5);
    return toast(`Yangi qism ertaga ${String(t.getUTCHours()).padStart(2, '0')}:00 da ochiladi`);
  }
  if (!r?.ok) return toast('Internet aloqasi yo‘q. Qayta urinib ko‘ramiz');
  mn2S.ser = r;
  mn2Up();
}
function mn2SerGo() {
  const r = mn2S.ser;
  if (!r?.ok) return;
  mn2Go({
    title: `📺 ${r.info?.n || 'Kunlik serial'}`,
    qs: r.qs,
    end: async () => {
      const x = await mn2Api({ a: 'ser.done', ep: r.ep, ans: mn2Q.ans || [] });
      mn2Re('h', 'ser');
      mn2Home();
      mn2Fin({
        chip: `📺 ${r.info?.n || 'Serial'} · ${r.ep}-qism`,
        coins: x?.ok ? x.coins : null,
        cliff: x?.cliff || r.cliff,
        sub: x?.dup ? 'Bu qism avval yechilgan, natija hisoblanmadi' : 'Tergov davom etadi…',
      });
    },
  });
}
function mn2Pair() {
  const h = mn2S.h;
  if (!h) return '';
  const p = h.pair;
  if (p)
    return (
      `<section class="mn2dk gs8"><span class="k3">🔥 Juft seriya · ${p.n || 0} kun</span><div class="mn2duo"><span>${esc(mn2Ini(ME.name))}</span><i>🔥</i><span>${esc(mn2Ini(p.name))}</span></div>` +
      `<p>Siz va <b>${esc(p.name)}</b> har kuni Bugungi vazifani bajarsangiz, seriya o‘sadi. Biringiz bajarmasa, ikkalangizda uziladi (muzlatish himoya qiladi).</p>` +
      `<p class="mn2gn"><b>Bugun: siz ${p.me ? '✓' : '⏳'} · ${esc(p.name)} ${p.them ? '✓' : '⏳'}</b></p><div class="mn2ac">${mn2Btn('pl', 'Juftlikni bekor qilamiz', '', 'bg3')}</div></section>`
    );
  const iv = mn2S.inv;
  return (
    `<section class="mn2dk gs8"><span class="k3">🤝 Do‘st bilan juft seriya</span><p>Har kuni ikkalangiz vazifani bajarsangiz, seriya birga o‘sadi. Havolani do‘stingizga yuboramiz, u ochishi bilan juftlik boshlanadi.</p>` +
    `${iv ? `<p class="mn2cd"><small>Do‘st kodi</small><b>${esc(iv.code)}</b></p><div class="mn2ac">${mn2Btn('ps', '📤 Do‘stga yuboramiz')}</div>` : `<div class="mn2ac">${mn2Btn('pi', 'Havolani olamiz')}</div>`}` +
    `<form class="mn2pj" data-mn2f="pj"><label class="mn2in"><span>Do‘stingiz kod yubordimi? Shu yerga kiritamiz:</span><input name="c" autocomplete="off" maxlength="12" placeholder="masalan, k7m2x9pq"></label><button class="bn3 bg3">Juftlikka qo‘shilamiz</button></form></section>`
  );
}
const mn2Ini = n =>
  String(n || '?')
    .trim()
    .split(/\s+/)
    .map(w => w[0] || '')
    .slice(0, 2)
    .join('')
    .toUpperCase();
const MN2PE = {
  self: 'Bu o‘zingizning havolangiz. Uni do‘stingizga yuboramiz',
  paired: 'Siz allaqachon juftlikdasiz',
  taken: 'Do‘stingiz boshqa juftlikda',
  code: 'Havola eskirgan',
};
async function mn2PairInv() {
  const r = await mn2Api({ a: 'pair.invite' });
  if (!r?.ok) return toast(MN2PE[r?.err] || 'Internet aloqasi yo‘q');
  mn2S.inv = r;
  mn2Up();
}
async function mn2PairShare() {
  const r = mn2S.inv;
  if (!r) return;
  const txt = 'Keling, Doyse da juft seriya qilamiz. Har kuni 10 ta savol 🔥';
  try {
    if (navigator.share) return await navigator.share({ text: txt, url: r.url });
    await navigator.clipboard.writeText(`${txt}\n${r.url}`);
    toast('Havola nusxalandi');
  } catch {
    toast(r.url);
  }
}
async function mn2PairJoin(code) {
  const r = await mn2Api({
    a: 'pair.join',
    code: String(code || '')
      .trim()
      .toLowerCase(),
  });
  if (!r?.ok) return toast(MN2PE[r?.err] || 'Juftlik bo‘lmadi');
  toast(`🔥 ${r.with || 'Do‘stingiz'} bilan juft seriya boshlandi`);
  mn2Re('h');
  mn2Home();
}
function mn2PairLeave() {
  mdl(
    `<h3>Juft seriyani bekor qilamizmi?</h3><p class="sub2">Ikkalangizda ham tugaydi.</p><div class="acts2" style="margin-top:16px"><button class="ghost" data-x>Seriyada qolamiz</button><button class="bn3 bp3" data-mn2="pl2">Bekor qilamiz</button></div>`,
  );
}
async function mn2PairLeave2() {
  closeAll();
  await mn2Api({ a: 'pair.leave' });
  if (mn2S.h) mn2S.h.pair = null;
  mn2S.inv = null;
  mn2Up();
  mn2Re('h');
  mn2Home();
}
const mn2Serial = () => (mn2S.h ? `${mn2SerCard()}${mn2Pair()}` : mn2Sk);

/* ----- LENTA: haftalik reyting, Sud zali, yangiliklar ----- */
const MN2CT = {
  klassik: ['📝', 'Klassik', '20 ta test savoli'],
  tasnif: ['🗂', 'Tasnif marafoni', '20 ta holatni toifaga ajrating'],
  aralash: ['⚔️', 'Aralash duel', 'test + tasnif + juftlash'],
};
function mn2MonLeft() {
  const t = Date.now() + 5 * 36e5,
    d = new Date(t),
    back = (d.getUTCDay() + 6) % 7;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + (7 - back) * 864e5 - t;
}
const mn2Cd = ms => {
  const s = Math.max(0, (ms / 1000) | 0),
    p = n => String(n).padStart(2, '0');
  return `${(s / 86400) | 0} k ${p(((s % 86400) / 3600) | 0)}:${p(((s % 3600) / 60) | 0)}:${p(s % 60)}`;
};
const mn2Sud = () => mn2S.h?.sud || null;
const mn2SudLeft = () => {
  const s = mn2Sud();
  return s?.live || (s && Date.now() >= s.open) ? 'Hozir jonli' : s ? mn2Cd(s.open - Date.now()) : '';
};
function mn2SudTile() {
  const s = mn2Sud();
  if (!s) return '';
  return `<a class="mn2tl gs8 mn2sz" href="#/lenta"><span class="mn2e">${emi('⚖️')}</span><span><small>Sud zali · haftalik musobaqa</small><b>${s.live ? 'Hozir jonli' : 'Yakshanba, 20:00'}</b><small>⏳ <span data-mn2sz>${mn2SudLeft()}</span></small></span></a>`;
}
function mn2SudCard() {
  const s = mn2Sud();
  if (!s) return '';
  const f = MN2CT[s.fmt] || MN2CT.klassik;
  return (
    `<section class="mn2dk gs8 mn2sz"><span class="k3">⚖️ Sud zali · haftalik musobaqa</span><h2>${s.live ? 'Hozir jonli' : 'Yakshanba, 20:00'}</h2><p>Bu hafta: ${f[0]} «${f[1]}» — ${f[2]}. 16 daqiqa. Sovrin: TOP-10 ga coin.</p>` +
    `<div class="mn2ac"><span class="mn2pill">⏳ <b data-mn2sz>${mn2SudLeft()}</b></span><a class="bn3 ${s.live ? 'bp3' : 'bg3'}" href="https://t.me/doyse_uz_bot/app" target="_blank" rel="noopener">${s.live ? 'Qatnashamiz ▶' : 'Telegramda ochamiz'}</a></div></section>`
  );
}
function mn2Top() {
  const h = mn2S.h;
  mn2Need('top', { a: 'top' }, r => r.list || []);
  const L = mn2S.top;
  if (!Array.isArray(L)) return L?.err ? mn2Err() : mn2Sk;
  if (!L.length) return `<p class="nt3">Bu hafta hali natija yo‘q. Birinchi bo‘lib boshlaymiz.</p>`;
  const me = String(ME.name || '').trim();
  return (
    `<ol class="mn2tp gs8">${L.slice(0, 10)
      .map((x, i) => {
        const m = String(x.name).trim() === me;
        return `<li${m ? ' class="me"' : ''}><b>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</b><span>${esc(x.name)}${m ? ' · siz' : ''}${x.gr && x.gr !== 'MEHMON' ? `<small>${esc(x.gr)}</small>` : ''}</span><em>${fmt2(x.p)} ball</em></li>`;
      })
      .join('')}</ol>` +
    `<p class="nt3">Ball shu haftadagi to‘g‘ri javoblardan yig‘iladi. Dushanba 00:00 da yangilanadi. <a href="#/reyting">To‘liq reyting ›</a></p>`
  );
}
function mn2News() {
  const h = mn2S.h;
  if (!h) return '';
  mn2Need('news', { a: 'news.list', fan: h.fan || '', prem: h.prem ? 1 : 0 }, r => r.list || []);
  const L = mn2S.news;
  if (!Array.isArray(L)) return mn2Sk;
  if (!L.length)
    return mn2Card(
      '',
      `<b>Hozircha yangilik yo‘q</b><p class="nt3">Natijalar, yangi mashqlar va guruh ligasi xabarlari shu yerda chiqadi.</p>`,
    );
  return L.filter(n => !n.car)
    .map(n =>
      mn2Card(
        'mn2nw',
        `<span class="mn2e">${emi(n.ic)}</span><div>${n.tag ? `<span class="bdg8">${esc(n.tag)}</span>` : ''}<b>${esc(n.t)}</b>${n.d ? `<p class="nt3">${esc(n.d)}</p>` : ''}${n.ts ? `<small>${new Date(n.ts).toLocaleDateString('ru-RU')}</small>` : ''}</div>`,
      ),
    )
    .join('');
}
function mn2Lenta() {
  const h = mn2S.h;
  if (!h) return mn2Sk;
  if (h.err) return mn2Err();
  return (
    `<section class="mn2hero gs8"><div class="mn2hr"><div><span class="k3">Haftalik reyting</span><h2>${ME.place ? `#${ME.place}` : '—'}</h2><p>sizning o‘rningiz · tugashiga <b data-mn2cd>${mn2Cd(mn2MonLeft())}</b></p></div>${XD(ME.place && ME.place <= 10 ? 'golib' : 'salom', 96, null, 1)}</div></section>` +
    `${mn2Top()}${mn2SudCard()}<h2 class="mn2h">Yangiliklar</h2>${mn2News()}`
  );
}

/* ----- marshrutlar va bosishlar ----- */
const MN2V = { bugun: mn2Hub, kunlik: mn2Kunlik, detektiv: mn2Detektiv, serial: mn2Serial, lenta: mn2Lenta };
for (const k of Object.keys(MN2V)) V[k] = () => mn2Page(k);
const MN2A = {
  o: mn2Pick,
  n: mn2Next,
  x: () => {
    mn2Q = null;
    mn2Up();
  },
  rx: () => {
    mn2R = null;
    mn2Up();
  },
  dt: mn2DtStart,
  kun: mn2KunStart,
  qvz: mn2QvzStart,
  gn: v => {
    const i = document.getElementById('mn2gn');
    if (i) i.value = v;
    for (const b of document.querySelectorAll('[data-mn2="gn"]')) b.setAttribute('aria-pressed', b.dataset.v === v);
  },
  gs: () => mn2GoalSet(Math.round(+document.getElementById('mn2gn')?.value || 0)),
  g0: () => mn2GoalSet(0),
  clue: mn2Clue,
  acc: mn2Acc,
  law: v => {
    const k = mn2S.det;
    if (k?.law && k.la == null) {
      k.la = +v;
      mn2Up();
    }
  },
  np: mn2NpStart,
  npgo: mn2NpGo,
  npx: () => {
    mn2S.npc = null;
    mn2Up();
  },
  ep: mn2Ep,
  sergo: mn2SerGo,
  pi: mn2PairInv,
  ps: mn2PairShare,
  pl: mn2PairLeave,
  pl2: mn2PairLeave2,
};
let mn2Busy = 0; // ikki marta bosish — ikki so'rov emas
addEventListener(
  'click',
  e => {
    const t = e.target.closest('[data-mn2]');
    if (!t || !MN2A[t.dataset.mn2]) return;
    e.preventDefault();
    e.stopPropagation();
    if (mn2Busy) return;
    mn2Busy = 1;
    Promise.resolve(MN2A[t.dataset.mn2](t.dataset.v, t))
      .catch(() => toast('Internet aloqasi yo‘q. Qayta urinib ko‘ramiz'))
      .finally(() => {
        mn2Busy = 0;
      });
  },
  true,
);
addEventListener(
  'submit',
  e => {
    const f = e.target.closest('[data-mn2f="pj"]');
    if (!f) return;
    e.preventDefault();
    const c = f.elements.c.value;
    if (c.trim()) mn2PairJoin(c);
  },
  true,
);
// chiqish/kirish/profil almashsa — keshlar boshqa profilniki bo'lmasin (chizishda tekshiriladi)
let mn2Tok = null;
function mn2Own() {
  if (STOK === mn2Tok) return;
  mn2Tok = STOK;
  for (const k of Object.keys(mn2S)) delete mn2S[k];
  mn2S.ld = {};
  mn2Q = null;
  mn2R = null;
}
setInterval(() => {
  for (const e of document.querySelectorAll('[data-mn2cd]')) e.textContent = mn2Cd(mn2MonLeft());
  for (const e of document.querySelectorAll('[data-mn2sz]')) e.textContent = mn2SudLeft();
}, 1000);
