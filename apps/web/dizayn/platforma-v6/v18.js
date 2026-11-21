/* ---------- v18 (338–352): «jon» — fan kartalari (belgi + to'q rang), Doysecha gap pufagi, ixcham o'quv yo'li.
   Ma'lumot: STATS.fans, TP/tpProg (mavjud funksiyalar). ---------- */
// to'q «qimmatbaho» ranglar — FANS dagi och ranglar oq matn bilan xira chiqardi (346)
const FC18 = {
  jh: '#B88700',
  dhn: '#111111',
  xoh: '#B88700',
  kh: '#B00017',
  fh: '#2B2B2B',
  mol: '#111111',
  mul: '#3A3A38',
  mh: '#B00017',
}; // 15.11: faqat palitra
// fan belgilari: tarozi, ustunli bino, globus, kitob, o'ram, tangalar, uy, portfel
const IC18 = {
  jh: '<path d="M12 3v18M7 21h10M4 7h16M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0z"/>',
  dhn: '<path d="M3 21h18M5 18h14M4 9h16L12 3zM6 9v9M10 9v9M14 9v9M18 9v9"/>',
  xoh: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
  kh: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/>',
  fh: '<path d="M7 4h11v13a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-1h11v1a3 3 0 0 0 3 3M7 4a3 3 0 0 0-3 3v1h3M10 8h5M10 12h5"/>',
  mol: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  mul: '<path d="M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-6h4v6"/>',
  mh: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
};
const fanColor = id => FC18[id] || (FANS[id] || [])[1] || '#B4231B';
const fanIcon = (id, s) =>
  `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC18[id] || IC18.kh}</svg>`;
// biome-ignore lint/correctness/noUnusedVariables: v19.js (doyse sahifasi) da ishlatiladi
function say18(text, mood) {
  return `<div class="say18">${XD(mood || 'salom', 72)}<p>${esc(text)}</p></div>`;
}
function fanTopics(id) {
  return TP.filter(t => t.fan === id);
}
function topicDone(t) {
  const p = tpProg(t);
  return p[1] && p[0] >= p[1];
}
function fanProg(id) {
  const L = fanTopics(id);
  return [L.filter(topicDone).length, L.length];
}
// 16.11 audit: fan progressining yagona formulasi — fan mavzularidagi bajarilgan mashqlar ulushi (MYRES). Bosh, Fanlar, Talaba, Profil shuni o'qiydi.
function fanPct(id) {
  let d = 0,
    n = 0;
  for (const t of fanTopics(id)) {
    const p = tpProg(t);
    d += p[0];
    n += p[1];
  }
  return n ? Math.round((d / n) * 100) : 0;
}
/* ---------- Doyselar: ixcham o'quv yo'li (vertikal) ---------- */
/* ---------- Dars (10.11, qaror 388–403): bitta bo‘lim, uch tab — Seminar · Fanlar · Mashqlar.
   #/dars — seminar (talaba: kod, guruhim, topshiriqlar; ustoz: vositalar), #/doyse — fanlar, #/kashf — mashqlar; #/seminar va #/sinf ham shu ramkada. ---------- */
let DCODE = '',
  DSTU = false; // kiritilgan seminar kodi; ustozning «Talaba ko‘zi bilan» rejimi (faqat brauzerda)
const isTeach = () => !guest && !!WHO?.creator;
function darsHead(tab) {
  const tb = (k, go, n) => `<button role="tab" data-go="${go}" aria-selected="${tab === k}">${n}</button>`;
  return (
    `<div class="dh8 top8"><div><h1>Dars</h1></div>${isTeach() && tab === 's' ? `<button class="ghost" data-dview>${DSTU ? 'Ustoz ko‘rinishiga qaytish' : 'Talaba ko‘zi bilan'}</button>` : ''}</div>` +
    `<div class="stabs" role="tablist">${tb('s', '#/dars', 'Seminar')}${tb('m', '#/fanlar', 'Fanlar')}${tb('o', '#/kashf', 'Mashqlar')}</div>`
  );
}
function oqishHead(tab) {
  const fans = (STATS.fans || []).filter(f => f.st === 'open'); // 14.11: «Tez kunda» fanlari faqat katalogda (#/fanlar) — bu yerda 29 ta yorliq bo'lib ketmasin
  if (!DF || OPENF.indexOf(DF) < 0) DF = OPENF[0] || '';
  return (
    darsHead(tab) +
    `<div class="fchip8">${fans
      .map(f => {
        const on = f.st === 'open';
        return `<button class="fc8${f.id === DF ? ' on' : ''}${on ? '' : ' soon'}" style="--c:${fanColor(f.id)}"${on ? ` data-df="${f.id}"` : ' disabled title="Tayyorlanmoqda"'}><i style="background:${fanColor(f.id)}"></i>${esc(f.n)}${on ? '' : ' · tez kunda'}</button>`;
      })
      .join('')}</div>`
  );
}
// bitta maydon: 6 raqam — jonli xona (ustoz.js data-ljoin bilan bir xil yo‘l), 5 belgi — seminar kodi
function darsJoin(v) {
  const c = String(v || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (/^\d{6}$/.test(c)) {
    location.hash = `#/live/${c}`;
    return;
  }
  if (c.length !== 5) {
    toast('Kod noto‘g‘ri. Doskadagi kodni qayta tekshiring.');
    return;
  }
  DCODE = c;
  if (location.hash === '#/dars') route();
  else location.hash = '#/dars';
}
const joinBox = () =>
  `<form class="jn18" data-djoin><input name="kod" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="Kod" aria-label="Seminar yoki jonli xona kodi" value="${esc(DCODE)}"><button class="pill">Kirish</button></form>`;
const MORE18 = `<div class="mr18"><a class="glass8" href="#/seminar"><b>Jonli seminar</b><small>Qanday o‘tadi, doska namunasi</small></a><a class="glass8" href="#/aplus/dars"><b>A+ Dars</b><small>Guruh darslari, materiallar va vazifalar</small></a><a class="glass8" href="#/daraja"><b>Daraja testi</b><small>5 savol — shaxsiy reja</small></a></div>`;
// kod maydoni ustozga ham ko‘rinadi — u ham boshqa ustoz darsiga qo‘shila oladi
function joinSec() {
  return (
    `<section class="cd gl"><h2>Darsga qo‘shilish</h2><p class="sub2">Ustoz doskada ko‘rsatgan kodni kiriting — seminar yoki jonli o‘yin, o‘zi aniqlanadi. Doskadagi QR kodni telefon kamerasi bilan skanerlash ham mumkin.</p>${joinBox()}` +
    (DCODE
      ? `<div class="acts2 dj18"><a class="pill" href="/r/${DCODE}">Saytda davom etish</a><a class="ghost" href="${semJoinUrl(DCODE)}">Telegramda ochish</a></div><p class="sub2">Saytda — Telegramsiz, faqat ism bilan. Telegramda — profilingiz va jamoangiz bilan.</p>`
      : '') +
    '</section>'
  );
}
function planSec() {
  const P = planGet(),
    L = (P?.k || []).map(k => TPK[k]).filter(Boolean);
  return L.length
    ? `<div class="hd9"><h2>Sizning rejangiz</h2></div><ol class="pl19">${L.map(t => `<li><a href="#/fanlar/${t.fan}/${t.k}"><b>${esc(t.title)}</b><span>${topicDone(t) ? '✓ yakunlangan' : 'Boshlash →'}</span></a></li>`).join('')}</ol>`
    : '';
}
function darsStudent() {
  const my = guest ? [] : (ME.my || []).filter(m => m.gr);
  let h = joinSec();
  if (my.length)
    h += `<div class="hd9"><h2>Guruhim</h2></div><div class="cd gl">${my.map(m => `<div class="ch fdr"><span class="n4" style="color:${fanColor(m.fan)}">${fanIcon(m.fan, 20)}</span><div><b>${esc(m.gr)}${m.sgr ? ` · ${esc(m.sgr)}` : ''}</b><small>${esc((FANS[m.fan] || [m.fan])[0])}</small></div></div>`).join('')}</div>`;
  return h + planSec() + gtBlock() + MORE18;
}
// ustoz vositalari — mavjud Sinflar sahifasining (ustoz.js, seminar.js) tegishli tabiga olib boradi
for (const k of ['seminar', 'sinf']) {
  const f = V[k];
  V[k] = a => darsHead('s') + f(a);
}
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-djoin]');
  if (!f) return;
  e.preventDefault();
  darsJoin(f.elements.kod.value);
});
document.addEventListener(
  'click',
  e => {
    const t = e.target.closest('[data-dtool]');
    if (t) {
      STAB = t.dataset.dtool;
      return;
    }
    if (e.target.closest('[data-dview]')) {
      DSTU = !DSTU;
      if (location.hash === '#/dars') route();
      else location.hash = '#/dars';
      return;
    }
    if (e.target.closest('[data-logout]')) {
      ME.my = [];
      DSTU = false;
      DCODE = '';
    }
    if (e.target.closest('[data-df]')) kf.typ = 'all';
  },
  true,
); // fan almashtirilsa tur filtri tozalanadi — aks holda V.kashf fanni qaytarib qo‘yardi
/* Mashqlar: mashq TURLARI katalogi (mavzular ro‘yxati — Fanlar tabida). Bank asosidagi turda foydalanuvchi mavzularni tanlaydi,
   savollar tanlangan mavzulardan aralash tushadi; so‘z talab qiladigan turlar (krossvord va b.) — konstruktorda o‘z mazmuni bilan. */
const BK18 = {
  quiz: ['quiz', 20],
  gildirak: ['quiz', 12],
  millioner: ['quiz', 15],
  quti: ['quiz', 12],
  katak: ['quiz', 10],
  xotira: ['xotira', 8],
  juft: ['xotira', 10],
  tasnif: ['tasnif', 0],
  kross: ['soz', 10],
  soz: ['soz', 8],
  anagram: ['soz', 10],
}; // tur → [bank manbasi, nechta olinadi]
const SOZ = {}; // so‘z banki (krossvord, so‘z izlash, anagramma): /soz/<fan>.json — {"<mavzu kaliti>":[{w,h}]}
function sozLoad(fan) {
  if (SOZ[fan] || !fan) return;
  SOZ[fan] = {};
  fetch(`/soz/${fan}.json`)
    .then(r => (r.ok ? r.json() : {}))
    .then(x => {
      SOZ[fan] = x || {};
      if (/^#\/(kashf|$)/.test(location.hash) || location.hash === '') route();
    })
    .catch(() => {});
}
let MSEL = null; // tanlangan mavzular (t.k to‘plami); null — hammasi
const mixSrc = (t, src) => (src === 'soz' ? (SOZ[t.fan]?.[t.k]?.length ? t : null) : t.games.find(g => g.type === src));
const mixTopics = type => {
  if (BK18[type][0] === 'soz') sozLoad(DF);
  return fanTopics(DF).filter(t => mixSrc(t, BK18[type][0]));
};
const mixOn = type => !!BK18[type] && !!T[type] && mixTopics(type).length > 0;
const ART18 = ['quiz', 'tasnif', 'xotira', 'juft', 'gildirak', 'millioner']; // o‘z muqovasi bor turlar; qolganiga rangli belgi (bir xil rasm takrorlanmasin)
const tyArt = t =>
  ART18.indexOf(t) >= 0 && IMG[t] ? `<img src="${IMG[t]}" alt="" loading="lazy">` : `<i class="ti18">${I[t] || ''}</i>`;
function typeCard(t) {
  const bank = mixOn(t);
  return `<a class="ty18" href="${bank ? `#/kashf/${t}` : '#/yarat'}"${bank ? '' : ` data-hjnew="${t}"`} style="--a:${T[t][1]}">${tyArt(t)}<span><b>${T[t][0]}</b><small>${esc(T[t][2] || '')}</small></span><em>${bank ? 'Mavzu tanlash →' : 'Konstruktorda →'}</em></a>`;
}
function mixPage(type) {
  const A = fanTopics(DF),
    L = mixTopics(type),
    on = t => !MSEL || MSEL.has(t.k),
    n = L.filter(on).length;
  return (
    `<a class="bk18" href="#/kashf">‹ Mashq turlari</a><section class="mx18" style="--a:${T[type][1]}"><div class="mxh18">${tyArt(type)}<div><h2>${T[type][0]}</h2><p>${esc(T[type][2] || '')}</p></div></div>` +
    `<div class="mxs18"><b>Qaysi mavzulardan tushsin?</b><button class="ghost" data-mall>${n === L.length ? 'Hammasini olib tashlash' : 'Hammasini belgilash'}</button></div>` +
    `<div class="mxl18">${L.map(t => `<button data-mt="${t.k}" aria-pressed="${on(t)}"><em>${A.indexOf(t) + 1}</em><span>${esc(t.title)}</span></button>`).join('')}</div>` +
    `<div class="mxf18"><span>${n} ta mavzu tanlandi${type === 'tasnif' && n > 1 ? ' — bittasi tasodifiy olinadi' : ''}</span><button class="pill" data-mgo="${type}"${n ? '' : ' disabled'}>${lu('play', 14)}Boshlash</button></div></section>`
  );
}
async function mixStart(type) {
  const [src, n] = BK18[type],
    L = mixTopics(type).filter(t => !MSEL || MSEL.has(t.k));
  if (!L.length) return;
  const g0 = { id: `mix-${type}`, type, fan: DF, title: L.length === 1 ? L[0].title : `${L.length} mavzu aralash` };
  if (src === 'soz') {
    open({ ...g0, items: shuffle(L.flatMap(t => SOZ[DF][t.k])).slice(0, n) });
    return;
  }
  const pick = src === 'tasnif' ? [L[Math.floor(Math.random() * L.length)]] : L; // tasnif guruhlari har mavzuda boshqa — aralashtirib bo‘lmaydi
  const R = (
    await Promise.all(
      pick.map(t =>
        fetch(`/api?action=oyin&id=${encodeURIComponent(mixSrc(t, src).id)}`)
          .then(r => r.json())
          .catch(() => null),
      ),
    )
  ).filter(x => x?.ok);
  if (!R.length) {
    toast('Mashq yuklanmadi. Qayta urinib ko‘ring.');
    return;
  }
  const g = {
    id: `mix-${type}`,
    type,
    fan: DF,
    title: pick.length === 1 ? pick[0].title : `${L.length} mavzu aralash`,
  };
  if (src === 'xotira') g.pairs = shuffle(R.flatMap(x => x.pairs || [])).slice(0, n);
  else if (src === 'tasnif') {
    g.cats = R[0].cats;
    g.items = R[0].items;
  } else g.items = shuffle(R.flatMap(x => x.items || [])).slice(0, n);
  open(g);
}
const _ag18 = again;
again = () => {
  if (G && String(G.id).startsWith('mix-')) {
    mixStart(G.type);
    return;
  }
  _ag18();
}; // aralash mashq serverda yo‘q — qayta yig‘iladi
document.addEventListener('click', e => {
  const m = e.target.closest('[data-mt]'),
    g = e.target.closest('[data-mgo]');
  if (m) {
    const A = mixTopics(location.hash.split('/')[2] || 'quiz').map(t => t.k);
    if (!MSEL) MSEL = new Set(A);
    if (MSEL.has(m.dataset.mt)) MSEL.delete(m.dataset.mt);
    else MSEL.add(m.dataset.mt);
    route();
    return;
  }
  if (e.target.closest('[data-mall]')) {
    const A = mixTopics(location.hash.split('/')[2] || 'quiz');
    MSEL = A.every(t => !MSEL || MSEL.has(t.k)) ? new Set() : null;
    route();
    return;
  }
  if (g) {
    g.disabled = true;
    mixStart(g.dataset.mgo).finally(() => {
      g.disabled = false;
    });
    return;
  }
  if (e.target.closest('[data-df]')) MSEL = null;
});
V.kashf = a => {
  let h = oqishHead('o');
  const type = a?.[1];
  if (type && mixOn(type)) return h + mixPage(type);
  const B = Object.keys(BK18).filter(mixOn),
    K = UT.filter(t => T[t] && !mixOn(t)); // T da eski «tez kunda» turlari ham bor — konstruktor ro‘yxati UT dan
  h +=
    `<div class="mh18"><div><b>Mashq turini tanlang</b><small>Keyin mavzularni belgilaysiz — savollar o‘sha mavzulardan tushadi.</small></div><div class="ma18"><a class="ghost" href="#/creator">Mening mashqlarim</a><a class="pill" href="#/yarat">${lu('plus', 16)}Yaratish</a></div></div>` +
    (B.length
      ? `<div class="tg18">${B.map(typeCard).join('')}</div>`
      : `<div class="ld9">${XD('oylayapti', 96)}<p>Bu fan mashqlari tez orada.</p></div>`) +
    (K.length
      ? `<div class="dh8 sub"><h2>Konstruktor <span class="acc8">shablonlari</span></h2></div><p class="sub2 ks18">Bu turlar o‘z so‘z va savollaringiz bilan yig‘iladi.</p><div class="tg18 k">${K.map(typeCard).join('')}</div>`
      : '');
  if (HAM?.list?.length)
    h += `<div class="dh8 sub"><h2>Hamjamiyat <span class="acc8">ijodi</span></h2></div><div class="row">${HAM.list.slice(0, 8).map(ugk).join('')}</div>`;
  else hamLoad();
  return h;
};
