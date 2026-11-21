/* ---------- 11.11: Mini App «Musobaqa va mukofotlar» saytda — Duel, Haftalik musobaqa + Moslashtirish, Nishonlar, Sertifikat, Taklif, Do'kon, Arena.
   Hamma amal Mini App API si orqali ({stok:STOK}). Jonli o'yinlar #mn3b ichida chiziladi; sahifa almashsa mn3G o'zgaradi va eski sikllar to'xtaydi. ---------- */
let mn3G = 0;
const mn3Q = (a, o = {}) => api({ a, stok: STOK, ...o });
const mn3B = () => document.getElementById('mn3b');
const mn3On = g => g === mn3G && !!mn3B();
const mn3Put = (h, id = 'mn3b') => {
  const b = document.getElementById(id);
  if (b) b.innerHTML = h;
};
const mn3W = '<div class="mn3w">Yuklanmoqda…</div>';
const mn3Ms = {
  auth: 'Avval tizimga kiramiz.',
  premium: 'Bu imkoniyat Premium bilan ochiladi.',
  limit: 'Bugungi bepul urinish ishlatildi.',
  slow: 'Biroz kutib, qayta urinamiz.',
  net: 'Internet aloqasi yo‘q.',
  fan: 'Bu bo‘lim boshqa fan uchun. Profilda fanni almashtirsangiz ochiladi.',
  none: 'Topilmadi.',
  closed: 'Vaqt tugagan.',
  busy: 'Bu duelga boshqa raqib qo‘shilib bo‘lgan.',
  old: 'Duel muddati o‘tgan.',
  cancel: 'Duel bekor qilingan.',
  coins: 'Tanga yetmaydi.',
  owned: 'Bu sizda bor.',
  max: 'Zaxira to‘la.',
  ko: '«Talaba ko‘zi» rejimida bajarilmaydi.',
  empty: 'Hozircha savol yo‘q.',
  topic: 'Bu mavzuda hali mashq yo‘q.',
  cls: 'Bunday kod topilmadi yoki o‘yin yopilgan.',
  state: 'Duel holati o‘zgardi.',
};
const mn3Msg = r => mn3Ms[r?.err] || `Xatolik (${esc(String(r?.err || 'noma’lum'))}).`;
const mn3Lock = t =>
  `<a class="mn3lk gs8" href="#/narx">${ic2(I3.key, 18)}<span><b>${t}</b><small>Premiumda cheklov yo‘q. Tariflarni ko‘ramiz</small></span></a>`;
const mn3Dt = t => new Date(t).toLocaleDateString('ru-RU');
const mn3N = n => Number(n || 0).toLocaleString('ru-RU');
const mn3Tm = s => {
  const v = Math.max(0, Math.ceil(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
};
const mn3Cd = s =>
  s > 86400 ? `${Math.floor(s / 86400)} kun ${mn3Tm((s % 86400) / 60)}` : s > 3600 ? `${mn3Tm(s / 60)} soat` : mn3Tm(s);
const mn3Card = (m, h, p, btn = '') =>
  `<div class="mn3c gs8">${XD(m, 96, null, 1)}<div><h3>${h}</h3>${p ? `<p>${p}</p>` : ''}${btn ? `<div class="mn3row">${btn}</div>` : ''}</div></div>`;
const mn3Ini = n =>
  esc(
    String(n || '?')
      .trim()
      .split(/\s+/)
      .map(x => x[0])
      .join('')
      .slice(0, 2)
      .toUpperCase(),
  );
const mn3Bar = p => `<span class="br8"><i style="width:${Math.max(0, Math.min(100, Math.round(p)))}%"></i></span>`;
const mn3Opts = (o, act, extra = '', sel = null) =>
  `<div class="mn3o">${o.map((x, k) => `<button data-m3="${act}" data-v="${k}"${extra}${sel === k ? ' class="sel"' : ''}><i>${'ABCD'[k] || k + 1}</i><span>${esc(x)}</span></button>`).join('')}</div>`;
const mn3Top = (L, val) =>
  L?.length
    ? `<ol class="mn3top">${L.map((x, i) => `<li${x.me ? ' class="me"' : ''}><span>${['🥇', '🥈', '🥉'][i] || i + 1}</span><b>${esc(x.name ?? x.nm ?? '')}</b><small>${esc(x.gr && x.gr !== 'MEHMON' ? x.gr : '')}</small><em>${val(x)}</em></li>`).join('')}</ol>`
    : '<p class="nt3">Hozircha natija yo‘q — birinchi bo‘lib qatnashing.</p><a class="bn3 bp3 bs3" href="#/mashq-aqlli">Mashqni boshlash</a>';
// soniya sanagich: ok() — sikl hali kerakmi; 0 ga yetganda done()
const mn3Tick = (ok, id, end, done, fmt = mn3Cd) => {
  const f = () => {
    if (!ok() || !document.getElementById(id)) return;
    const s = (end - Date.now()) / 1000;
    mn3Put(fmt(s), id);
    if (s <= 0) return done?.();
    setTimeout(f, 1000);
  };
  f();
};
// sahifa qobig'i: mehmon — tavsif + kirish; kirgan — #mn3b ga run(a, g) chizadi
const mn3V = (k, h, intro, feats, run) => a => {
  const g = ++mn3G,
    top = `<p class="mn3i">${intro}</p>`;
  if (guest) return page9('mn3', k, h, `${top}${grid9(feats).replace(/<a /g, '<a data-h ')}${needIn9}`); // 14.11: karta bosilsa — kirish oynasi (qoida.js)
  if (STOK) setTimeout(() => run(a || [], g), 0);
  return page9('mn3', k, h, `${top}<div id="mn3b">${mn3W}</div>`);
};

/* data-m3 tugmalari va data-m3f formalari — bitta tinglovchi */
const mn3A = {};
addEventListener('click', e => {
  const t = e.target.closest('[data-m3]');
  if (!t || t.disabled) return;
  const f = mn3A[t.dataset.m3];
  if (f) {
    e.preventDefault();
    f(t.dataset, t);
  }
});
addEventListener('submit', e => {
  const f = e.target.closest('[data-m3f]');
  if (!f) return;
  e.preventDefault();
  mn3A[f.dataset.m3f]?.({ v: f.querySelector('input')?.value || '' }, f);
});
mn3A.copy = d => {
  const ok = () => toast('Nusxa olindi');
  navigator.clipboard ? navigator.clipboard.writeText(d.v).then(ok, () => toast(d.v)) : toast(d.v);
};
const mn3Share = (u, t) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}`;

/* ================= 1. DUEL — 1 ga 1, 10 savol × 12 s, jonli hisob ================= */
let mn3DU = null;
const mn3DST = { wait: 'raqib kutilmoqda', run: 'davom etmoqda', end: 'yakunlangan', cancel: 'bekor qilingan' };
const mn3Duel = async (a, g) => {
  const id = String(a[1] || '').replace(/[^A-Za-z0-9]/g, '');
  if (id) return mn3DuelJoin(id, g);
  const r = await mn3Q('duel.mine');
  if (!mn3On(g)) return;
  mn3Put(mn3DuelMenu(r.list || []));
};
const mn3DuelMenu =
  L => `<div class="mn3hero gs8"><div class="mn3vs"><span>${mn3Ini(ME.name)}</span><b>VS</b><span>?</span></div><div><h2>Do‘stingizni duelga chaqiramiz</h2>
 <p>Ko‘proq to‘g‘ri javob bergan yutadi. Hisob teng bo‘lsa, tezroq yechgan g‘olib.</p>
 ${prem3() ? '<button class="bn3 bp3" data-m3="dnew">Duel yaratish</button>' : mn3Lock('Duel yaratish')}</div></div>
 <form class="mn3f gs8" data-m3f="djoin"><label for="mn3dj"><b>Taklif kodi bormi?</b><small>Chaqirilgan do‘st uchun duel bepul.</small></label><div><input id="mn3dj" maxlength="10" placeholder="D1234567" autocomplete="off"><button class="bn3 bg3">Duelga qo‘shilamiz</button></div></form>
 ${L.length ? `<h3 class="mn3h">So‘nggi duellar</h3><div class="mn3l">${L.map(x => `<div class="mn3r gs8"><span class="mn3av">${mn3Ini(x.vs)}</span><div><b>${esc(x.vs || 'Raqib kutilmoqda')}</b><small>${mn3Dt(x.ts)} · ${mn3DST[x.st] || esc(x.st)}</small></div>${x.st === 'wait' || x.st === 'run' ? `<a class="bn3 bs3 bg3" href="#/duel/${esc(x.id)}">Duelni ochamiz</a>` : ''}</div>`).join('')}</div>` : ''}
 <p class="nt3">G‘alabalar haftalik hisobga qo‘shiladi. <a href="#/reyting">Reytingga o‘tamiz</a>.</p>`;
const mn3DuelJoin = async (id, g) => {
  const r = await mn3Q('duel.join', { id });
  if (!mn3On(g)) return;
  if (!r.ok)
    return mn3Put(
      mn3Card(
        'hechqisi',
        'Duelga kirib bo‘lmadi',
        mn3Msg(r),
        '<a class="bn3 bp3" href="#/duel">Duellarga qaytamiz</a>',
      ),
    );
  mn3DU = { id };
  mn3DuelLoop(g);
};
mn3A.dnew = async () => {
  const g = mn3G,
    r = await mn3Q('duel.new');
  if (!r.ok) return toast(mn3Msg(r));
  mn3DU = { id: r.id, link: r.link };
  history.replaceState(null, '', `#/duel/${r.id}`);
  mn3DuelLoop(g);
}; // qayta yuklansa — shu duelga qaytadi
mn3A.djoin = d => {
  const id = d.v.trim().replace(/[^A-Za-z0-9]/g, '');
  if (id) location.hash = `#/duel/${id}`;
};
mn3A.dcan = async () => {
  const id = mn3DU?.id;
  mn3DU = null;
  if (id) await mn3Q('duel.cancel', { id });
  location.hash = '#/duel';
};
const mn3DuelLoop = async g => {
  if (!mn3On(g) || !mn3DU) return;
  const r = await mn3Q('duel.state', { id: mn3DU.id });
  if (!mn3On(g) || !mn3DU) return;
  if (!r.ok)
    return mn3Put(
      mn3Card('hechqisi', 'Duel topilmadi', mn3Msg(r), '<a class="bn3 bp3" href="#/duel">Duellarga qaytamiz</a>'),
    );
  const ms = mn3DuelPaint(r, g);
  if (ms) setTimeout(() => mn3DuelLoop(g), ms);
};
const mn3Side = (p, lbl, cl) =>
  `<div class="mn3sd ${cl}"><span class="mn3av">${mn3Ini(p?.name)}</span><div><small>${lbl}</small><b>${esc(p?.name || 'kutilmoqda…')}</b>${mn3Bar((p?.n || 0) * 10)}</div><em>${p?.s || 0}</em></div>`;
const mn3DuelBarIn = r =>
  mn3Side(r[r.me], 'Siz', 'me') + '<b class="mn3x">VS</b>' + mn3Side(r[r.me === 'a' ? 'b' : 'a'], 'Raqib', 'op');
const mn3DuelPaint = (r, g) => {
  const D = mn3DU;
  if (r.st === 'wait') {
    if (!D.ws) {
      D.ws = 1;
      mn3Put(mn3DuelWait());
    }
    return 1500;
  }
  if (r.st === 'cancel') {
    mn3DU = null;
    mn3Put(
      mn3Card('hechqisi', 'Duel bekor qilingan', '', '<a class="bn3 bp3" href="#/duel">Yangi duel boshlaymiz</a>'),
    );
    return 0;
  }
  if (r.st === 'end' || r.res) {
    mn3DU = null;
    mn3Put(mn3DuelEnd(r));
    return 0;
  }
  const el = (r.now - r.t0) / 1000;
  if (el < 0) {
    mn3Put(`<div class="mn3sb gs8">${mn3DuelBarIn(r)}</div><div class="mn3cd">${Math.ceil(-el)}</div>`);
    return 500;
  }
  const i = r[r.me]?.n || 0;
  if (i >= 10 || !r.qs) {
    D.shown = -1;
    mn3Put(`<div class="mn3sb gs8">${mn3DuelBarIn(r)}</div><p class="mn3wt">Raqib tugatishini kutamiz…</p>`);
    return 1000;
  }
  const left = Math.max(0, (i + 1) * (r.per || 12) - el);
  if (D.shown !== i) {
    D.shown = i;
    mn3Put(`<div id="mn3db" class="mn3sb gs8">${mn3DuelBarIn(r)}</div>${mn3DuelQ(r.qs[i], i, left)}`);
  } else {
    mn3Put(mn3DuelBarIn(r), 'mn3db');
    mn3Put(String(Math.ceil(left)), 'mn3dt');
  }
  if (left <= 0 && D.sent !== i) mn3DuelAns(i, -1);
  return 1000;
};
const mn3DuelQ = (q, i, left) =>
  `<div class="mn3q gs8"><div class="mn3qh"><span>${i + 1} / 10</span><b id="mn3dt" class="mn3tm">${Math.ceil(left)}</b></div><p class="mn3qt">${esc(q.q)}</p>${q.s ? `<small class="mn3src">${esc(q.s)}</small>` : ''}${mn3Opts(q.o, 'dans', ` data-i="${i}"`)}</div>`;
mn3A.dans = (d, t) => mn3DuelAns(+d.i, +d.v, t);
const mn3DuelAns = async (i, v, t) => {
  const D = mn3DU;
  if (!D || D.sent === i) return;
  D.sent = i;
  const box = mn3B()?.querySelector('.mn3o');
  box?.querySelectorAll('button').forEach(b => {
    b.disabled = true;
  });
  t?.classList.add('sel');
  const r = await mn3Q('duel.ans', { id: D.id, i, v });
  if (box && r.ok && !r.dup) {
    box.children[r.c]?.classList.add('ok');
    if (t && !r.right) t.classList.add('no');
  }
};
const mn3DuelWait = () => {
  const D = mn3DU,
    url = `${location.origin}/#/duel/${D.id}`;
  return `<div class="mn3hero gs8 mn3pulse">${XD('oylayapti', 110, null, 1)}<div><h2>Raqib kutilmoqda…</h2><p>Havola yoki kodni do‘stingizga yuboramiz. U kirgach, duel 5 soniyadan keyin boshlanadi.</p>
 <div class="mn3code"><small>Duel kodi</small><b>${esc(D.id)}</b></div>
 <div class="mn3row"><a class="bn3 bs3 bp3" target="_blank" rel="noopener" href="${mn3Share(D.link || url, '⚔️ Seni DOYSE duelga chaqiraman! 10 savol, 12 soniyadan.')}">Telegramda yuboramiz</a><button class="bn3 bs3 bg3" data-m3="copy" data-v="${esc(url)}">Havolani nusxalaymiz</button><button class="bn3 bs3 bg3" data-m3="dcan">Duelni bekor qilamiz</button></div></div></div>`;
};
const mn3DuelEnd = r => {
  const me = r.me,
    res = r.res || {},
    w = res.win,
    won = w === me;
  return `<div class="mn3end gs8">${XD(w ? (won ? 'golib' : 'hechqisi') : 'oylayapti', 120, null, 1)}<h2>${w ? (won ? 'G‘alaba, barakalla' : 'Bu safar raqib kuchliroq chiqdi') : 'Durang'}</h2><div class="mn3big">${res[me] ?? 0} : ${res[me === 'a' ? 'b' : 'a'] ?? 0}</div>
 <div class="mn3sb">${mn3DuelBarIn(r)}</div><div class="mn3row"><a class="bn3 bp3" href="#/duel">Yana bir duel</a><a class="bn3 bg3" href="#/reyting">Reytingni ko‘ramiz</a></div></div>`;
};

/* ================= 2. HAFTALIK MUSOBAQA (yakshanba 20:00) + Moslashtirish ================= */
let mn3CT = null,
  mn3MS = null;
const mn3CF = {
  klassik: ['📝', 'Klassik', '20 ta test savoli, har biri 1 ball.'],
  tasnif: ['🗂', 'Tasnif marafoni', '20 ta holatni to‘g‘ri toifaga ajratamiz, har biri 1 ball.'],
  aralash: ['⚔️', 'Aralash duel', '10 ta test + 6 ta tasnif + 2 ta juftlash (har to‘g‘ri juft 0,5 ball) = 20 ball.'],
};
const mn3PC = ['#f1c65a', '#bebbb4', '#afaba3', '#5af19b']; // juftlash ranglari
const mn3MT = [
  'Jinoyat qonunchiligining vazifalari va prinsiplari',
  'Jinoyat qonunining vaqt va hudud bo‘yicha amal qilishi',
  'Jinoyat tushunchasi va tasnifi',
  'Jinoyat tarkibi: obyekt va obyektiv tomon',
  'Jinoyatning subyektiv tomoni',
  'Jinoyat subyekti',
  'Tamom bo‘lmagan jinoyat',
  'Jinoyatda ishtirokchilik',
  'Qilmishning jinoiyligini istisno qiluvchi holatlar',
  'Jinoyatlar ko‘pligi',
  'Jazo tushunchasi, maqsadi va turlari',
  'Jazo tayinlash',
  'Jinoiy javobgarlikdan ozod qilish',
  'Jazodan ozod qilish',
  'Sudlanganlik. Voyaga yetmaganlar javobgarligi',
]; // site/data.js m01–m15
const mn3Fmt = (f, l) => {
  const x = mn3CF[f] || mn3CF.klassik;
  return `<div class="mn3fm gs8"><span>${x[0]}</span><div><small>${l}</small><b>${x[1]}</b><p>${x[2]}</p></div></div>`;
};
const mn3Contest = async (a, g) => {
  const r = await mn3Q('contest.get');
  if (!mn3On(g)) return;
  if (!r.ok) return mn3Put(mn3Card('hechqisi', 'Musobaqa ochilmadi', mn3Msg(r)));
  if (r.st === 'open' && r.qs && !r.my?.done) return mn3CtStart(r, g); // ochilishi bilan shaxsiy 16 daqiqa boshlanadi (server) — darhol savollarga
  mn3Put(mn3CtHome(r) + mn3MosSec());
  if (r.st === 'soon')
    mn3Tick(
      () => mn3On(g),
      'mn3cd',
      r.open - r.now + Date.now(),
      () => mn3Contest(a, g),
    );
};
const mn3CtHome = r => {
  const done = r.st === 'closed' || r.my?.done,
    lbl = { open: 'Jonli', soon: 'Yaqinda', closed: 'Yakunlangan' }[r.st] || '';
  const act = r.my?.done
    ? `<div class="mn3big">${r.my.score} / ${r.n || 20}</div><p class="nt3">Natijangiz qabul qilingan. G‘oliblar 21:00 da e’lon qilinadi.</p>`
    : r.st === 'soon'
      ? '<div class="mn3cdw"><small>Boshlanishiga</small><b id="mn3cd"></b></div>'
      : '<p class="nt3">Bu haftaning musobaqasi yakunlangan. Keyingisida yakshanba 20:00 da uchrashamiz.</p>';
  return (
    `<div class="mn3hero gs8">${XD(r.st === 'soon' ? 'salom' : 'golib', 104, null, 1)}<div><span class="k3">${lbl}</span><h2>Yakshanba, 20:00</h2><p>${r.min || 16} daqiqa · 20 ball. TOP-10 ga coin sovrin beriladi, har fanda alohida.</p>${act}</div></div>` +
    mn3Fmt(done ? r.nfmt : r.fmt, done ? 'Navbatdagi musobaqa formati' : 'Bugungi format') +
    (r.top
      ? `<h3 class="mn3h">${r.st === 'closed' ? 'Natijalar' : 'Hozircha TOP-10'}</h3>${mn3Top(r.top, x => x.score)}`
      : '')
  );
};
const mn3CtStart = (r, g) => {
  const sk = `dy_ct_${r.cid}`,
    lim = Math.min(r.close || r.now, (r.t0 || r.now) + (r.min || 16) * 6e4);
  let sv = null;
  try {
    sv = JSON.parse(localStorage.getItem(sk) || 'null');
  } catch {
    /* xotira yopiq — boshidan */
  }
  const C = {
    qs: r.qs,
    ans: sv?.length === r.qs.length ? sv : Array(r.qs.length).fill(null),
    i: 0,
    sel: null,
    end: Date.now() + lim - r.now,
    sk,
  };
  mn3CT = C;
  if (Date.now() >= C.end) return mn3CtSend();
  mn3CtQ();
  mn3Tick(() => mn3On(g) && mn3CT === C && !C.done, 'mn3ct', C.end, mn3CtSend);
};
const mn3CtSave = () => {
  try {
    localStorage.setItem(mn3CT.sk, JSON.stringify(mn3CT.ans));
  } catch {
    /* oyna yopilsa ham javoblar qoladi; xotira yo'q bo'lsa — faqat shu sessiya */
  }
};
const mn3Jf = (q, a) => {
  const p = Array.isArray(a) ? a : [null, null, null, null],
    S = mn3CT.sel,
    bd = j => `<i style="background:${mn3PC[j]}">${j + 1}</i>`;
  return `<small class="mn3src">${esc(q.ttl || '')} — avval chapdan, keyin o‘ngdan bosing.</small><div class="mn3jf"><div>${q.L.map((t, j) => `<button data-m3="cjl" data-v="${j}"${S === j ? ' class="sel"' : ''}${p[j] != null ? ` style="border-color:${mn3PC[j]}"` : ''}>${p[j] != null || S === j ? bd(j) : ''}<span>${esc(t)}</span></button>`).join('')}</div>
 <div>${q.R.map((t, k) => {
   const j = p.indexOf(k);
   return `<button data-m3="cjr" data-v="${k}"${j >= 0 ? ` style="border-color:${mn3PC[j]}"` : ''}>${j >= 0 ? bd(j) : ''}<span>${esc(t)}</span></button>`;
 }).join('')}</div></div>`;
};
const mn3CtQ = () => {
  const C = mn3CT,
    q = C.qs[C.i],
    N = C.qs.length,
    k = q.k || 'mc',
    a = C.ans[C.i],
    n = C.ans.filter(x => x != null).length;
  const body =
    k === 'jf'
      ? mn3Jf(q, a)
      : k === 'ts'
        ? `<small class="mn3src">${esc(q.ttl || '')}</small><p class="mn3qt mn3ts">${esc(q.q)}</p>${mn3Opts(q.o, 'cpick', '', a)}`
        : `<p class="mn3qt">${esc(q.q)}</p>${mn3Opts(q.o, 'cpick', '', a)}`;
  mn3Put(`<div class="mn3q gs8"><div class="mn3qh"><span>${C.i + 1} / ${N}${k === 'ts' ? ' · Tasnif' : k === 'jf' ? ' · Juftlash' : ''}</span><b id="mn3ct" class="mn3tm">${mn3Cd((C.end - Date.now()) / 1000)}</b></div>${mn3Bar(((C.i + 1) * 100) / N)}
 ${q.s ? `<small class="mn3src">${esc(q.s)}</small>` : ''}${body}
 <div class="mn3dots">${C.ans.map((x, j) => `<button data-m3="cjump" data-v="${j}" class="${x != null ? 'on' : ''}${j === C.i ? ' cur' : ''}" aria-label="${j + 1}-savol"></button>`).join('')}</div>
 <div class="mn3row"><button class="bn3 bs3 bg3" data-m3="cnav" data-v="-1"${C.i ? '' : ' disabled'}>Oldingi</button><button class="bn3 bs3 bg3" data-m3="cnav" data-v="1"${C.i < N - 1 ? '' : ' disabled'}>Keyingi</button><button class="bn3 bs3 bp3" data-m3="cask">Yuboramiz · ${n}/${N}</button></div></div>`);
};
mn3A.cpick = d => {
  const C = mn3CT;
  if (!C || C.done) return;
  C.ans[C.i] = +d.v;
  mn3CtSave();
  if (C.i < C.qs.length - 1) C.i++;
  mn3CtQ();
};
mn3A.cnav = d => {
  const C = mn3CT;
  C.sel = null;
  C.i = Math.max(0, Math.min(C.qs.length - 1, C.i + Number(d.v)));
  mn3CtQ();
};
mn3A.cjump = d => {
  mn3CT.sel = null;
  mn3CT.i = +d.v;
  mn3CtQ();
};
mn3A.cjl = d => {
  const C = mn3CT,
    j = +d.v;
  C.sel = C.sel === j ? null : j;
  mn3CtQ();
};
// o'ngdagi band javob boshqa chapga berilsa — eskisidan olinadi
mn3A.cjr = d => {
  const C = mn3CT,
    k = +d.v,
    a = Array.isArray(C.ans[C.i]) ? C.ans[C.i].slice() : [null, null, null, null];
  if (C.sel == null) {
    const j = a.indexOf(k);
    if (j < 0) return;
    C.sel = j;
    return mn3CtQ();
  }
  for (let j = 0; j < a.length; j++) if (a[j] === k) a[j] = null;
  a[C.sel] = k;
  C.sel = null;
  C.ans[C.i] = a;
  mn3CtSave();
  mn3CtQ();
};
mn3A.cask = () => {
  const C = mn3CT,
    n = C.ans.filter(x => x != null).length;
  mdl(
    `<div class="mn3 mn3m"><h3>Javoblarni yuboramizmi?</h3><p>${n} / ${C.qs.length} ta savolga javob berdingiz. Qayta yuborib bo‘lmaydi.</p><div class="mn3row"><button class="bn3 bp3" data-m3="csend" data-x>Ha, yuboramiz</button><button class="bn3 bg3" data-x>Davom etamiz</button></div></div>`,
  );
};
const mn3CtSend = async () => {
  const C = mn3CT;
  if (!C || C.done || C.busy) return;
  C.busy = 1;
  mn3Put(mn3W);
  const r = await mn3Q('contest.submit', { ans: C.ans });
  C.busy = 0;
  if (r.err === 'net')
    return mn3Put(
      mn3Card(
        'hechqisi',
        'Aloqa yo‘q',
        'Javoblaringiz saqlangan. Qayta yuboramiz.',
        '<button class="bn3 bp3" data-m3="csend">Qayta yuboramiz</button>',
      ),
    );
  C.done = 1;
  try {
    localStorage.removeItem(C.sk);
  } catch {
    /* xotira yopiq */
  }
  mn3Put(
    r.ok
      ? mn3Card(
          'golib',
          'Javoblar qabul qilindi',
          `<span class="mn3big">${r.score} / ${r.n || 20}</span><br>G‘oliblar 21:00 da e’lon qilinadi.`,
          '<a class="bn3 bp3" href="#/reyting">Reytingni ko‘ramiz</a>',
        )
      : mn3Card('hechqisi', 'Yuborilmadi', mn3Msg(r)),
  );
};
mn3A.csend = mn3CtSend;
// Moslashtirish (mos.get): atama ↔ ta'rif, har to'plam 4 juft — Jinoyat huquqi mavzulari
const mn3MosSec =
  () => `<section class="mn3s"><h3 class="mn3h">🧩 Moslashtirish mashqi</h3><p class="nt3">Musobaqaga shu yerda tayyorlanamiz: avval atamani, keyin ta’rifini bosing. Jinoyat huquqi, 15 mavzu.</p>
 <div class="mn3chips">${mn3MT.map((t, i) => `<button class="gs8" data-m3="mos" data-v="m${String(i + 1).padStart(2, '0')}"><b>${i + 1}</b><span>${t}</span></button>`).join('')}</div><div id="mn3m"></div></section>`;
mn3A.mos = async d => {
  mn3Put(mn3W, 'mn3m');
  document.getElementById('mn3m')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const r = await mn3Q('mos.get', { mid: d.v });
  if (!r.ok)
    return mn3Put(
      r.err === 'limit' ? mn3Lock('Bugungi bepul moslashtirish ishlatildi') : `<p class="nt3">${mn3Msg(r)}</p>`,
      'mn3m',
    );
  mn3MS = { mid: d.v, sets: r.sets, i: 0, ok: 0, n: 0 };
  mn3MosShow();
};
const mn3MosShow = () => {
  const M = mn3MS,
    s = M.sets[M.i];
  if (!s)
    return mn3Put(
      mn3Card(
        M.ok * 5 >= M.n * 4 ? 'golib' : 'oylayapti',
        'Moslashtirish yakunlandi',
        `<span class="mn3big">${M.ok} / ${M.n}</span>`,
        `<button class="bn3 bp3" data-m3="mos" data-v="${M.mid}">Yana bir bor</button>`,
      ),
      'mn3m',
    );
  M.sel = -1;
  M.done = {};
  mn3Put(
    `<div class="mn3q gs8"><div class="mn3qh"><span>To‘plam ${M.i + 1} / ${M.sets.length}</span><b>${M.ok} ✓</b></div><div class="mn3jf mn3mos"><div>${s.l.map((x, i) => `<button data-m3="msl" data-v="${i}"><span>${esc(x)}</span></button>`).join('')}</div>
 <div>${s.o.map((x, j) => `<button data-m3="msr" data-v="${j}"><span>${esc(x)}</span></button>`).join('')}</div></div><div id="mn3mx"></div></div>`,
    'mn3m',
  );
};
const mn3MB = (s, i) => document.querySelector(`#mn3m [data-m3="${s}"][data-v="${i}"]`);
mn3A.msl = d => {
  const M = mn3MS,
    i = +d.v;
  if (M.done[i] != null) return;
  M.sel = i;
  for (const b of document.querySelectorAll('#mn3m [data-m3="msl"]')) b.classList.toggle('sel', +b.dataset.v === i);
};
mn3A.msr = d => {
  const M = mn3MS,
    s = M.sets[M.i],
    i = M.sel,
    j = +d.v;
  if (i < 0 || Object.values(M.done).includes(j)) return;
  const ok = s.c[i] === j;
  M.n++;
  if (ok) M.ok++;
  M.done[i] = j;
  M.sel = -1;
  for (const b of [mn3MB('msl', i), mn3MB('msr', j)]) {
    b.disabled = true;
    b.classList.remove('sel');
    b.classList.add(ok ? 'ok' : 'no');
  }
  if (Object.keys(M.done).length === s.l.length)
    mn3Put(
      `<p class="mn3ex">${esc(s.iz)}</p><button class="bn3 bp3" data-m3="mnx">${M.i + 1 < M.sets.length ? 'Keyingi to‘plam' : 'Natijani ko‘ramiz'}</button>`,
      'mn3mx',
    );
};
mn3A.mnx = () => {
  mn3MS.i++;
  mn3MosShow();
};

/* ================= 3. NISHONLAR ================= */
const mn3BH = {
  first: ['Birinchi savolga javob bering', '#/kashf'],
  q100: ['100 ta savolga javob bering', '#/kashf'],
  q500: ['500 ta savolga javob bering', '#/kashf'],
  day10: ['Kunlik mashqni bajaring', '#/talaba'],
  streak7: ['7 kun ketma-ket mashq qiling', '#/talaba'],
  streak30: ['30 kun ketma-ket mashq qiling', '#/talaba'],
  exam: ['Fan imtihonidan «a’lo» oling', '#/imtihon'],
  top3: ['Haftalik musobaqada TOP-3 ga kiring', '#/musobaqa'],
  detective: ['«Kunning ishi»ni oching', '#/kazus'],
  duel: ['Duelda g‘olib bo‘ling', '#/duel'],
  ref: ['Do‘stingizni taklif qiling', '#/taklif'],
};
const mn3Badge = (k, v, ts) => {
  const m = /^(\S+)\s(.+)$/.exec(v) || ['', '🏅', v],
    h = mn3BH[k] || ['', '#/talaba'],
    tag = ts ? 'div' : 'a';
  return `<${tag} class="mn3bd gs8${ts ? ' on' : ''}"${ts ? '' : ` href="${h[1]}"`}><span${window.R17?.n[k] ? ` class="im17" style="--im:${R17.im('n-' + k)}"` : ''}>${m[1]}</span><b>${esc(m[2])}</b><small>${ts ? `Olingan: ${mn3Dt(ts)}` : esc(h[0])}</small></${tag}>`;
};
const mn3Badges = async (a, g) => {
  const r = await mn3Q('me.stats');
  if (!mn3On(g)) return;
  if (!r.ok) return mn3Put(mn3Card('hechqisi', 'Nishonlar yuklanmadi', mn3Msg(r)));
  const got = Object.fromEntries((r.badges || []).map(x => [x.b, x.ts])),
    all = Object.entries(r.allBadges || {}),
    n = all.filter(([k]) => got[k]).length;
  mn3Put(`<div class="mn3hero gs8">${XD(n ? 'golib' : 'salom', 100, null, 1)}<div><span class="k3">${esc(r.rank?.name || '')}</span><h2>${n} / ${all.length} nishon</h2>${mn3Bar((n * 100) / Math.max(1, all.length))}
 <p>${mn3N(r.score)} XP${r.place ? ` · haftada #${r.place}` : ''}${r.rank?.next ? ` · keyingi unvon: ${esc(r.rank.next.name)}` : ''}</p></div></div>
 <div class="mn3bg">${all
   .sort(([x], [y]) => (got[y] ? 1 : 0) - (got[x] ? 1 : 0))
   .map(([k, v]) => mn3Badge(k, v, got[k]))
   .join('')}</div><p class="nt3">Olinmagan nishonni bossangiz, uni olish mumkin bo‘lgan bo‘limga o‘tamiz.</p>`);
};

/* ================= 4. SERTIFIKAT (12.11, qaror 26): Akademiya kurs sertifikatlarim (web.ak.prog) + raqam bo'yicha ochiq tekshirish
   (ak.cert — kurs; cert.get — imtihon/musobaqa). Kurs sertifikati — chop etiladigan varaq, «PDF saqlash» = window.print ================= */
const mn3CK = { exam: 'Imtihon', contest: 'Haftalik musobaqa' };
const mn3NoCert = () =>
  `<div class="mn3hero gs8">${XD('oylayapti', 104, null, 1)}<div><h2>Hali guvohnoma yo‘q</h2><p>Kursning barcha darslarini o‘ting va yakuniy testdan kamida 70% oling — sertifikat shu yerda paydo bo‘ladi.</p><a class="bn3 bp3" href="#/kurs">Kurslarga o‘tamiz</a></div></div>`; // mehmon ham shu holatni ko'radi (14.11 3-poll)
V.sertifikat = a => {
  const g = ++mn3G,
    id = String(a?.[1] || '').replace(/[^A-Za-z0-9]/g, '');
  setTimeout(() => {
    if (id) mn3CertCheck(id);
    if (!guest && SES) mn3CertMine(g);
  }, 0);
  return page9(
    'mn3',
    'Mukofot',
    'Guvohnoma',
    `<p class="mn3i">Akademiya kursini tugatib, yakuniy testdan 70% va undan yuqori ball olsangiz, sertifikat beriladi. Unda ism-familiya, kurs, daraja, sana va ball yoziladi; haqiqiyligi raqam orqali tasdiqlanadi.</p>
 <div id="mn3cv"></div><div id="mn3b">${guest ? mn3NoCert() : mn3W}</div><section class="mn3s"><h3 class="mn3h">Raqam bo‘yicha tekshiramiz</h3>
 <form class="mn3f gs8" data-m3f="cchk"><label for="mn3ci"><b>Guvohnoma raqami</b><small>Kurs, imtihon yoki musobaqa sertifikatidagi kod</small></label><div><input id="mn3ci" value="${esc(id)}" maxlength="16" autocomplete="off"><button class="bn3 bg3">Tekshiramiz</button></div></form></section>`,
  );
};
const mn3Url = id => `${location.origin}/#/sertifikat/${id}`;
// kurs sertifikati varag'i (chop etishda faqat shu ko'rinadi — mn3.css @media print)
const mn3AkCert = (
  id,
  r,
) => `<article class="mn3pc gs8"><span class="k3">✓ Haqiqiy sertifikat</span><small>DOYSE Akademiya</small><h2>Sertifikat</h2><p>Ushbu sertifikat</p><h3>${esc(r.name || '')}</h3>
 <p>«${esc(r.kurs || '')}» kursini muvaffaqiyatli tugatgani uchun berildi.</p><div class="mn3st"><div><b>${esc(r.daraja || '')}</b><small>daraja</small></div><div><b>${r.pct}%</b><small>yakuniy test</small></div><div><b>${mn3Dt(r.ts)}</b><small>sana</small></div></div>
 <p class="mn3pv">Raqami: <b>${esc(id)}</b> · Tekshirish: ${esc(mn3Url(id))}</p></article><div class="mn3row mn3np"><button class="bn3 bp3" data-m3="cprint">PDF saqlash</button><button class="bn3 bg3" data-m3="copy" data-v="${esc(mn3Url(id))}">Havolani nusxalaymiz</button></div>`;
const mn3CertCheck = async id => {
  mn3Put(mn3W, 'mn3cv');
  const k = await api({ a: 'ak.cert', id });
  if (k.ok) return mn3Put(mn3AkCert(id, k), 'mn3cv');
  const r = await api({ a: 'cert.get', id });
  mn3Put(
    r.ok
      ? `<div class="mn3cert gs8"><span class="k3">✓ Haqiqiy sertifikat · ${esc(id)}</span><h3>${esc(r.name || '')}</h3><p>${mn3CK[r.kind] || 'DOYSE'}${r.gr ? ` · ${esc(r.gr)}` : ''}</p>
 <div class="mn3st">${r.pct != null ? `<div><b>${r.pct}%</b><small>natija</small></div>` : ''}${r.grade ? `<div><b>${r.grade}</b><small>baho</small></div>` : ''}<div><b>${mn3Dt(r.ts)}</b><small>sana</small></div></div></div>`
      : `<p class="nt3">${r.err === 'none' ? 'Bunday raqamli sertifikat topilmadi.' : mn3Msg(r)}</p>`,
    'mn3cv',
  );
};
mn3A.cchk = d => {
  const id = d.v.replace(/[^A-Za-z0-9]/g, '');
  if (id) location.hash = `#/sertifikat/${id}`;
};
mn3A.cprint = () => print();
const mn3CertMine = async g => {
  const r = await api({ a: 'web.ak.prog', token: SES });
  if (!mn3On(g)) return;
  if (!r.ok) return mn3Put(mn3Card('hechqisi', 'Yuklanmadi', mn3Msg(r)));
  const L = Object.values(r.c || {}).sort((a, z) => z.ts - a.ts);
  mn3Put(
    L.length
      ? `<h3 class="mn3h">Mening sertifikatlarim</h3><div class="mn3bg">${L.map(c => `<a class="mn3bd gs8 on" href="#/sertifikat/${esc(c.id)}"><span>📜</span><b>${esc(c.kurs)}</b><small>${c.pct}% · ${mn3Dt(c.ts)}</small></a>`).join('')}</div>`
      : mn3NoCert(),
  );
};

/* ================= 5. DO'STNI TAKLIF QILISH (ref.contest) ================= */
const mn3Ref = async (a, g) => {
  const r = await mn3Q('ref.contest');
  if (!mn3On(g)) return;
  if (!r.ok) return mn3Put(mn3Card('hechqisi', 'Yuklanmadi', mn3Msg(r)));
  const L = r.link,
    me = r.me || {};
  mn3Put(`<div class="mn3hero gs8">${XD('salom', 104, null, 1)}<div><h2>Havolangizni yuboramiz</h2><p>Do‘stingiz havolangiz orqali kirib, mashqni boshlasa, ikkalangizga +3 kun Premium beriladi. Do‘stingiz 7 kunlik −30% chegirma ham oladi.</p>
 ${
   L
     ? `<div class="mn3code"><small>Sizning havolangiz</small><b class="mn3url">${esc(L)}</b></div><div class="mn3row"><a class="bn3 bp3" target="_blank" rel="noopener" href="${mn3Share(L, 'DOYSE — huquqni o‘ynab o‘rganamiz. Qo‘shil!')}">Telegramda yuboramiz</a><button class="bn3 bg3" data-m3="copy" data-v="${esc(L)}">Havolani nusxalaymiz</button></div>`
     : '<p class="nt3">Taklif havolasi Telegram akkauntiga bog‘lanadi. Avval @doyse_uz_bot da ro‘yxatdan o‘tamiz.</p>'
 }</div></div>
 <div class="mn3st">${[
   ['Taklif qilingan', me.invited || 0],
   ['Faol bo‘lgan', me.done || 0],
   ['Oydagi o‘rningiz', me.rank ? `#${me.rank}` : '—'],
 ]
   .map(([l, v]) => `<div class="gs8"><b>${v}</b><small>${l}</small></div>`)
   .join('')}</div>
 <p class="nt3">5 ta faol do‘st uchun elektron kitoblar, 10 ta uchun sertifikat va bosma kitob beriladi.</p>
 <h3 class="mn3h">Oy musobaqasi · ${esc(r.mon || '')}</h3><p class="nt3">Eng ko‘p faol do‘st olib kelgan talabaga ${r.prize || 30} kun Premium. Yakun: ${mn3Dt(r.ends)}.</p>${mn3Top(r.top, x => x.k)}`);
};

/* ================= 6. DO'KON (coinlar: shop.buy, shop.equip) ================= */
let mn3H = null;
const mn3Shop = async (a, g) => {
  const r = await mn3Q('v33.home');
  if (!mn3On(g)) return;
  if (!r.ok) return mn3Put(mn3Card('hechqisi', 'Do‘kon yuklanmadi', mn3Msg(r)));
  mn3H = r;
  mn3ShopPaint();
};
const mn3Item = (it, h, own) => {
  const has = own.has(it.id),
    cos = it.id.slice(0, 2),
    cnt = h.inv?.[it.id],
    can = h.coins >= it.p;
  let act;
  if (has && (cos === 'fr' || cos === 'th')) {
    const on = h[cos] === it.id;
    act = `<button class="bn3 bs3 ${on ? 'bg3' : 'bp3'}" data-m3="equip" data-f="${cos}" data-v="${on ? '' : it.id}">${on ? 'Yechamiz' : 'Taqamiz'}</button>`;
  } else if (it.id === 'prem7' && h.premAt > Date.now())
    act = `<small class="mn3nx">Yana ${mn3Dt(h.premAt)} dan</small>`;
  else
    act = `<button class="bn3 bs3 ${can ? 'bp3' : 'bg3'}" data-m3="buy" data-v="${it.id}"${can ? '' : ' disabled'}>${emi('🪙', 16)} ${mn3N(it.p)}</button>`;
  return `<div class="mn3it gs8${has ? ' own' : ''}"><span class="mn3ic${window.R17?.d[it.id] ? ` im17" style="--im:${R17.im('d-' + it.id)}` : ''}">${it.ic}</span><b>${esc(it.n)}</b><small>${esc(it.d)}${cnt != null ? ` · zaxirada ${cnt}` : ''}</small>${act}</div>`;
};
const mn3ShopPaint = () => {
  const h = mn3H,
    own = new Set(h.own || []);
  mn3Put(`<div class="mn3wal gs8"><span>🪙</span><div><small>Hisobingiz</small><b>${mn3N(h.coins)} coin</b></div><p>Coinlar to‘g‘ri javoblar va musobaqa sovrinlaridan yig‘iladi.</p></div>
 <div class="mn3shop">${(h.shop || []).map(it => mn3Item(it, h, own)).join('')}</div><p class="nt3">Ramka va mavzu Telegram ilovasidagi profilingizda ko‘rinadi.</p>`);
};
mn3A.buy = d => {
  const it = mn3H?.shop?.find(x => x.id === d.v);
  if (!it) return;
  mdl(
    `<div class="mn3 mn3m"><span class="mn3ic${window.R17?.d[it.id] ? ` im17" style="--im:${R17.im('d-' + it.id)}` : ''}">${it.ic}</span><h3>${esc(it.n)}</h3><p>${mn3N(it.p)} coin yechiladi. Qoladi: ${mn3N(mn3H.coins - it.p)}.</p><div class="mn3row"><button class="bn3 bp3" data-m3="buyok" data-v="${it.id}" data-x>Sotib olamiz</button><button class="bn3 bg3" data-x>Bekor qilamiz</button></div></div>`,
  );
};
mn3A.buyok = async d => {
  const r = await mn3Q('shop.buy', { id: d.v });
  if (!r.ok)
    return toast(
      r.err === 'coins'
        ? `Yana ${mn3N(r.need - r.have)} coin kerak.`
        : r.err === 'month'
          ? `Keyingi xarid: ${mn3Dt(r.next)}`
          : mn3Msg(r),
    );
  Object.assign(
    mn3H,
    { coins: r.coins },
    r.inv ? { inv: r.inv } : {},
    r.own ? { own: r.own } : {},
    r.premAt ? { premAt: r.premAt } : {},
  );
  toast(r.until ? `Premium ${mn3Dt(r.until)} gacha uzaytirildi` : 'Xarid qilindi');
  mn3ShopPaint();
};
mn3A.equip = async d => {
  const r = await mn3Q('shop.equip', { [d.f]: d.v });
  if (!r.ok) return toast(mn3Msg(r));
  Object.assign(mn3H, { fr: r.fr, th: r.th });
  toast(d.v ? 'Taqildi' : 'Yechildi');
  mn3ShopPaint();
};

/* ================= 7. ARENA — haftalik Blits TOP-10, mavzular, kartochkalar, Sinf Blitsi. Blits, Diagnostika, Aqlli mashq va imtihon — umumiy sahifalarda (mn1) ================= */
let mn3AH = null,
  mn3AR = null,
  mn3CL = null;
const mn3BackB = '<button class="bn3 bg3" data-m3="ahome">Arenaga qaytamiz</button>';
const mn3Arena = async (a, g) => {
  const r = await mn3Q('dhn.home');
  if (!mn3On(g)) return;
  if (!r.ok) return mn3Put(mn3Card('hechqisi', 'Arena ochilmadi', mn3Msg(r)));
  mn3AH = r;
  mn3ArHome();
};
mn3A.ahome = () => {
  mn3CL = null;
  mn3AR = null;
  mn3Put(mn3W);
  mn3Arena([], ++mn3G);
};
const mn3Fr = m => mn3AH.prem || !mn3AH.used?.[m] || (m === 'd' && !mn3AH.diag); // birinchi diagnostika — bepul
const mn3FrT = m =>
  mn3AH.prem
    ? ''
    : mn3Fr(m)
      ? '<small class="mn3fr">bugun bepul</small>'
      : '<small class="mn3fr no">bepul urinish ishlatildi</small>';
const mn3ArHome = () => {
  const h = mn3AH;
  mn3Put(`<div class="mn3hero gs8 mn3bl">${XD('hayrat', 104, null, 1)}<div><span class="k3">${esc(h.fn || '')} · Blits</span><h2>10 savol · 20 soniyadan</h2><p>Tez va aniq javob beramiz. Haftaning eng yaxshi natijasi TOP-10 ga yoziladi.</p>
 ${h.me ? `<p class="mn3me">Sizning o‘rningiz: <b>#${h.me.place}</b> · ${h.me.s} to‘g‘ri · ${mn3Tm(h.me.ms / 1000)}</p>` : ''}${mn3Fr('b') ? '<a class="bn3 bp3" href="#/mashq-blits">⚡ Blitsni boshlaymiz</a>' : mn3Lock('Bugungi bepul Blits ishlatildi')}${mn3FrT('b')}</div></div>
 <form class="mn3f gs8" data-m3f="cls"><label for="mn3cl"><b>Sinf Blitsi</b><small>Ustoz proyektorda ko‘rsatgan kodni kiritamiz</small></label><div><input id="mn3cl" maxlength="6" placeholder="KOD" autocomplete="off"><button class="bn3 bg3">O‘yinga qo‘shilamiz</button></div></form>
 <h3 class="mn3h">Haftalik TOP-10</h3>${mn3Top(h.top, x => `${x.s} · ${mn3Tm(x.ms / 1000)}`)}<p class="nt3"><a href="#/reyting">Umumiy reyting →</a></p>
 <h3 class="mn3h">Rejimlar</h3><div class="mn3shop">${mn3ArModes(h)}</div>
 <h3 class="mn3h">Mavzular</h3><div class="mn3l">${(h.topics || []).map(mn3ArTopic).join('')}</div>`);
};
// 12.11: rejimlar bitta joyda — har fan uchun umumiy sahifalar
const mn3ArModes = h =>
  [
    [
      '#/mashq-diag',
      '🩺',
      'Diagnostika',
      'Har mavzudan savol berib, zaif joylarni topamiz',
      h.diag ? `oxirgi: ${h.diag.level} · ${h.diag.pct}%` : '',
    ],
    ['#/mashq-aqlli', '🧠', 'Aqlli mashq', 'Zaif mavzular va xatolarni aralash yechamiz', `jildda ${h.mist} ta savol`],
    ['#/imtihon', '📋', 'Fan imtihoni', '50 savol · 60 daqiqa · baho va nishon', ''],
  ]
    .map(
      ([u, ic, n, d, x]) =>
        `<div class="mn3it gs8"><span class="mn3ic">${emi(ic)}</span><b>${n}</b><small>${d}${x ? ` · ${esc(x)}` : ''}</small><a class="bn3 bs3 bg3" href="${u}">Ochish</a></div>`,
    )
    .join('');
const mn3ArTopic = t => {
  const p = mn3AH.prog?.[t.t],
    pc = p?.[0] ? Math.round((p[1] * 100) / p[0]) : 0;
  return `<div class="mn3r gs8 mn3tp"><div><b>${esc(t.n)}</b><small>${t.q} savol · ${t.k} kartochka${p ? ` · ${pc}% to‘g‘ri` : ''}</small>${mn3Bar(pc)}</div>
 <div class="mn3row">${mn3Fr('t') && t.q ? `<button class="bn3 bs3 bp3" data-m3="ast" data-m="t" data-t="${esc(t.t)}">Mashq qilamiz</button>` : ''}${t.k ? `<button class="bn3 bs3 bg3" data-m3="acard" data-t="${esc(t.t)}">Kartochkalarni ochamiz</button>` : ''}</div></div>`;
};
mn3A.ast = async d => {
  const g = mn3G,
    o = { m: d.m };
  if (d.t) o.t = d.t;
  mn3Put(mn3W);
  mn3B()?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  const r = await mn3Q('dhn.start', o);
  if (!mn3On(g)) return;
  if (!r.ok)
    return mn3Put(
      r.err === 'limit'
        ? mn3Lock('Bugungi bepul urinish ishlatildi') + mn3BackB
        : mn3Card('hechqisi', 'Boshlanmadi', mn3Msg(r), mn3BackB),
    );
  const R = { m: r.m, qs: r.qs, i: 0, ans: [], qsec: r.qsec, end: r.tmin ? Date.now() + r.tmin * 6e4 : 0 };
  mn3AR = R;
  mn3ArQ(g);
  if (R.end)
    mn3Tick(
      () => mn3On(g) && mn3AR === R && !R.fin,
      'mn3at',
      R.end,
      () => mn3ArFin(g),
    );
};
const mn3ArQ = g => {
  const R = mn3AR,
    q = R.qs[R.i],
    N = R.qs.length,
    i = R.i;
  R.lock = 0;
  mn3Put(`<div class="mn3q gs8"><div class="mn3qh"><span>${i + 1} / ${N}</span><b id="mn3at" class="mn3tm">${R.qsec || (R.end ? mn3Tm((R.end - Date.now()) / 1000) : '')}</b></div>
 <span class="br8">${R.qsec ? `<i class="mn3drain" style="animation-duration:${R.qsec}s"></i>` : `<i style="width:${Math.round((i * 100) / N)}%"></i>`}</span><p class="mn3qt">${esc(q.q)}</p>${mn3Opts(q.o, 'aans')}<div id="mn3ax"></div></div>`);
  if (R.qsec)
    mn3Tick(
      () => mn3On(g) && mn3AR === R && R.i === i && !R.lock,
      'mn3at',
      Date.now() + R.qsec * 1000,
      () => mn3ArAns(-1),
      s => String(Math.max(0, Math.ceil(s))),
    );
};
mn3A.aans = (d, t) => mn3ArAns(+d.v, t);
const mn3ArAns = (v, t) => {
  const R = mn3AR;
  if (!R || R.lock) return;
  R.lock = 1;
  const q = R.qs[R.i],
    ok = v === q.c,
    g = mn3G,
    last = R.i >= R.qs.length - 1;
  R.ans[R.i] = v < 0 ? null : v;
  const nx = () => {
    if (mn3AR !== R || !mn3On(g)) return;
    if (last) return mn3ArFin(g);
    R.i++;
    mn3ArQ(g);
  };
  const box = mn3B()?.querySelector('.mn3o');
  box?.querySelectorAll('button').forEach(b => {
    b.disabled = true;
  });
  box?.children[q.c]?.classList.add('ok');
  if (t && !ok) t.classList.add('no');
  if (R.m === 'b') return setTimeout(nx, ok ? 500 : 1100);
  R.nx = nx;
  mn3Put(
    `<div class="mn3ex ${ok ? 'ok' : 'no'}"><b>${ok ? 'To‘g‘ri' : v < 0 ? 'Javob berilmadi' : 'Noto‘g‘ri'}</b>${q.e ? `<p>${esc(q.e)}</p>` : ''}${q.s ? `<small>${esc(q.s)}</small>` : ''}</div><button class="bn3 bp3" data-m3="anx">${last ? 'Natijani ko‘ramiz' : 'Davom etamiz'}</button>`,
    'mn3ax',
  );
};
mn3A.anx = () => mn3AR?.nx?.();
const mn3ArFin = async g => {
  const R = mn3AR;
  if (!R || R.fin) return;
  R.fin = 1;
  mn3Put(mn3W);
  const r = await mn3Q('dhn.finish', { ans: R.qs.map((_, i) => R.ans[i] ?? null) });
  if (!mn3On(g)) return;
  if (!r.ok) return mn3Put(mn3Card('hechqisi', 'Natija saqlanmadi', mn3Msg(r), mn3BackB));
  mn3Put(`<div class="mn3end gs8">${XD(r.pct >= 70 ? 'golib' : r.pct >= 40 ? 'oylayapti' : 'hechqisi', 120, null, 1)}<h2>${r.right} / ${r.n}</h2><div class="mn3big">${r.pct}%</div>
 ${r.m === 'b' && r.place ? `<p class="mn3me">${mn3Tm(r.ms / 1000)} · haftada <b>#${r.place}</b> / ${r.week}${r.best ? ' · yangi rekord' : ''}</p>` : ''}
 ${r.level ? `<p>Daraja: <b>${esc(r.level)}</b>${r.weak?.length ? ` · zaif mavzular: ${r.weak.map(x => esc(x.n)).join(', ')}` : ''}</p>` : ''}
 <p class="nt3">Xatolar jildida: ${r.mist} ta savol</p><div class="mn3row">${mn3BackB}</div></div>`);
};
// JK kartochkalari: bosganda aylanadi
mn3A.acard = async d => {
  const g = mn3G;
  mn3Put(mn3W);
  const r = await mn3Q('dhn.cards', { t: d.t });
  if (!mn3On(g)) return;
  if (!r.ok || !r.cards?.length)
    return mn3Put(
      mn3Card('hechqisi', 'Kartochkalar ochilmadi', r.ok ? 'Bu mavzuda kartochka yo‘q.' : mn3Msg(r), mn3BackB),
    );
  mn3AR = { cards: r.cards, i: 0, n: r.n };
  mn3CardShow();
  mn3B()?.scrollIntoView({ block: 'start', behavior: 'smooth' });
};
const mn3CardShow = () => {
  const R = mn3AR,
    c = R.cards[R.i];
  mn3Put(`<div class="mn3q gs8"><div class="mn3qh"><span>${esc(R.n)}</span><b>${R.i + 1} / ${R.cards.length}</b></div><button class="mn3fl" data-m3="aflip" aria-label="Kartochkani aylantirish"><span class="f">${esc(c.f)}<small>Bossangiz, javob chiqadi</small></span><span class="b">${esc(c.b)}${c.s ? `<small>${esc(c.s)}</small>` : ''}</span></button>
 <div class="mn3row"><button class="bn3 bs3 bg3" data-m3="acn" data-v="-1"${R.i ? '' : ' disabled'}>Oldingi</button><button class="bn3 bs3 bp3" data-m3="acn" data-v="1"${R.i < R.cards.length - 1 ? '' : ' disabled'}>Keyingi</button>${mn3BackB}</div></div>`);
};
mn3A.aflip = (d, t) => t.classList.toggle('on');
mn3A.acn = d => {
  mn3AR.i += Number(d.v);
  mn3CardShow();
};
// Sinf Blitsi (Kahoot): talaba telefoni — dhn.cls.st har 1–1,5 s, javob dhn.cls.ans
mn3A.cls = d => {
  const code = d.v.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!code) return;
  mn3AR = null;
  mn3CL = { code };
  mn3Put(mn3W);
  mn3ClsLoop(mn3G);
};
const mn3ClsLoop = async g => {
  const C = mn3CL;
  if (!mn3On(g) || !C) return;
  const r = await mn3Q('dhn.cls.st', { code: C.code });
  if (!mn3On(g) || mn3CL !== C) return;
  if (!r.ok) {
    mn3CL = null;
    return mn3Put(mn3Card('hechqisi', 'Sinf Blitsiga kirib bo‘lmadi', mn3Msg(r), mn3BackB));
  }
  const ms = mn3ClsPaint(r);
  if (ms) setTimeout(() => mn3ClsLoop(g), ms);
};
const mn3ClsPaint = r => {
  const C = mn3CL,
    key = `${r.g}:${r.ph}:${r.qi}:${r.a ?? ''}`,
    head = `<div class="mn3qh"><span>Sinf Blitsi · ${esc(C.code)}</span><b id="mn3clt" class="mn3tm"></b></div>`;
  if (r.ph === 'q') {
    const left = Math.max(0, Math.ceil((r.qts + r.qsec * 1000 - r.now) / 1000));
    if (C.key !== key) {
      C.key = key;
      mn3Put(
        `<div class="mn3q gs8">${head}<small class="mn3src">${r.qi + 1} / ${r.n}</small><p class="mn3qt">${esc(r.q.q)}</p>${r.a == null ? mn3Opts(r.q.o, 'clans', ` data-i="${r.qi}"`) : '<p class="mn3wt">Javob qabul qilindi. Natijani kutamiz…</p>'}</div>`,
      );
    }
    mn3Put(String(left), 'mn3clt');
    return 1000;
  }
  if (C.key !== key) {
    C.key = key;
    mn3Put(mn3ClsView(r, head));
  }
  return r.ph === 'closed' ? 0 : r.ph === 'end' ? 3000 : 1500;
}; // yakunda ham kuzatiladi: ustoz shu kod bilan yangi o'yin boshlashi mumkin
const mn3ClsView = (r, head) => {
  const w = {
    lobby: ['salom', 'Kutish zali', `${esc(r.nm || '')}, ustoz ${esc(r.by || '')} o‘yinni boshlashini kutamiz.`],
    pre: ['hayrat', 'Tayyorlanamiz', 'Savol hozir chiqadi…'],
    pause: ['oylayapti', 'Pauza', 'Ustoz o‘yinni to‘xtatdi.'],
    closed: ['hechqisi', 'O‘yin yopildi', 'Ustoz Sinf Blitsini yakunladi.', mn3BackB],
  }[r.ph];
  if (w) return mn3Card(w[0], w[1], w[2], w[3]);
  if (r.ph === 'r') {
    const ok = r.a === r.q.c;
    return `<div class="mn3q gs8">${head}<p class="mn3qt">${esc(r.q.q)}</p><div class="mn3o">${r.q.o.map((o, k) => `<button disabled class="${k === r.q.c ? 'ok' : k === r.a ? 'no' : ''}"><i>${'ABCD'[k] || k + 1}</i><span>${esc(o)}</span></button>`).join('')}</div>
  <div class="mn3ex ${ok ? 'ok' : 'no'}"><b>${r.a == null ? 'Javob berilmadi' : ok ? 'To‘g‘ri' : 'Noto‘g‘ri'}</b>${r.q.e ? `<p>${esc(r.q.e)}</p>` : ''}</div>${r.pl ? `<p class="mn3me">O‘rningiz: <b>#${r.pl}</b> / ${r.of}</p>` : ''}</div>`;
  }
  return `<div class="mn3end gs8">${XD(r.pl && r.pl <= 3 ? 'golib' : 'salom', 110, null, 1)}<h2>${r.s ?? 0} / ${r.n}</h2>${r.pl ? `<p class="mn3me">Yakuniy o‘rin: <b>#${r.pl}</b> / ${r.of}</p>` : ''}<p class="nt3">Ustoz yangi o‘yin boshlasa, shu yerda davom etamiz.</p><div class="mn3row">${mn3BackB}</div></div>`;
};
mn3A.clans = async (d, t) => {
  const C = mn3CL;
  if (!C) return;
  for (const b of t.parentNode.children) b.disabled = true;
  t.classList.add('sel');
  const r = await mn3Q('dhn.cls.ans', { code: C.code, qi: +d.i, j: +d.v });
  if (!r.ok) toast(r.err === 'late' ? 'Vaqt tugadi' : mn3Msg(r));
};

/* ================= marshrutlar ================= */
V.duel = mn3V(
  'Musobaqa',
  'Duel',
  '1 ga 1 jonli bellashamiz: bir xil 10 savol, har biriga 12 soniya, hisob real vaqtda.',
  [
    t9('#/duel', I3.bolt, '10 savol × 12 soniya', 'Ikkalangizga bir xil savollar'),
    t9('#/duel', I3.fan, 'Jonli hisob', 'Raqib nechta topganini ko‘rasiz'),
    t9('#/duel', I3.key, 'Duel yaratish', 'Chaqirilgan do‘st uchun bepul', 1),
  ],
  mn3Duel,
);
V.musobaqa = mn3V(
  'Musobaqa',
  'Haftalik musobaqa',
  'Har yakshanba 20:00 da yig‘ilamiz: 16 daqiqa, 20 ball. Format har hafta almashadi: klassik test, tasnif marafoni yoki aralash duel.',
  [
    t9('#/musobaqa', I3.tm, '16 daqiqa · 20 ball', 'Yakshanba 20:00'),
    t9('#/musobaqa', I3.fan, 'TOP-10 sovrin', 'Har fanda alohida'),
    t9('#/musobaqa', I3.mq, 'Moslashtirish', 'Atama ↔ ta’rif mashqi'),
  ],
  mn3Contest,
);
V.nishonlar = mn3V(
  'Mukofot',
  'Nishonlar',
  'Mashq, seriya, imtihon, duel va musobaqadagi har yutug‘ingizni shu yerda belgilaymiz.',
  [
    t9('#/nishonlar', I3.ok, '11 ta nishon', 'Birinchi javobdan 30 kunlik seriyagacha'),
    t9('#/nishonlar', I3.fan, 'Unvonlar', 'XP bilan o‘sadi'),
  ],
  mn3Badges,
);
V.taklif = mn3V(
  'Mukofot',
  'Do‘stni taklif qilish',
  'Do‘stingiz mashqni boshlasa, ikkalangizga Premium kunlari beriladi.',
  [
    t9('#/taklif', I3.key, '+3 kun Premium', 'Sizga va do‘stingizga'),
    t9('#/taklif', I3.fan, 'Oy musobaqasi', 'G‘olibga 30 kun Premium'),
  ],
  mn3Ref,
);
V.dokon = mn3V(
  'Mukofot',
  'Do‘kon',
  'To‘g‘ri javoblardan yig‘ilgan coinlarni yordamchi va bezakka almashtiramiz.',
  [
    t9('#/dokon', I3.bolt, 'Maslahat va 50/50', 'Seminarda yordam'),
    t9('#/dokon', I3.ok, 'Seriyani muzlatish', '1 kunlik himoya'),
    t9('#/dokon', I3.doc, 'Ramka va mavzu', 'Profil bezaklari'),
  ],
  mn3Shop,
);
V.arena = mn3V(
  'Musobaqa',
  'Arena',
  'Haftalik Blits reytingi, mavzular mashqi, kartochkalar va Sinf Blitsi shu yerda, faningiz bo‘yicha.',
  [
    t9('#/arena', I3.fan, 'Haftalik TOP-10', 'Blitsdagi eng yaxshi natija'),
    t9('#/arena', I3.mq, 'Mavzular', 'Mashq va kartochkalar'),
    t9('#/arena', I3.sem, 'Sinf Blitsi', 'Ustoz kodi bilan'),
  ],
  mn3Arena,
);
