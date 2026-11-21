/* ---------- 13.11 12-poll: Ekspert kurslar — Ustoz.ai uslubi. Oxirgi qatlam: #/akademiya, #/kurs, #/ekspert shu yerda chiziladi.
   Katalog (qidiruv + tablar, muqovali karta, kutish ro'yxati), kurs sahifasi (tarkib + progress, o'ngda baho/TOP 10), dars pleyeri (chapda mundarija).
   Matn va test — akademiya.js (akBody, akTest, akFinal), sotib olish — st3e.js (akBuyBlock, data-akb), statistika — GET /api?action=akst. ---------- */
let AK2S = null,
  AK2L = 0,
  AK2Q = '';
const ak2Col = () => ['#1C1B19', '#3D3A35']; // 13.11: hamma muqova bitta brend rangida (to'q + sariq urg'u); mazmunni illyustratsiya ko'rsatadi
const AK2OK = ic2('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 14);
const AK2LK = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>';
function ak2Stats() {
  if (AK2S || AK2L) return AK2S || {};
  AK2L = 1;
  fetch('/api?action=akst')
    .then(r => r.json())
    .catch(() => ({}))
    .then(x => {
      AK2S = x?.ok ? x : { w: {}, r: {}, top: {} };
      if (onR(/^#\/(akademiya|kurs|ekspert)/)) route();
    });
  return {};
}
const ak2Free = c => /Bepul/i.test(c?.turi || '') || c?.kod === 'kelajak-yuristi';
const ak2Wl = () => AKM?.wl || [];
const AK2ST =
  '<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" fill="currentColor"/>';
const ak2Stars = v =>
  '<span class="ak2-st" role="img" aria-label="' +
  v +
  ' / 5">' +
  [1, 2, 3, 4, 5].map(i => '<i' + (i <= Math.round(v) ? ' class="on"' : '') + '>' + ic2(AK2ST, 14) + '</i>').join('') +
  '</span>';
const ak2H = s => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
function ak2Cover(c, big) {
  const [a, b] = ak2Col(c.yonalish),
    h = ak2H(c.kod || ''),
    [nt, ill] = ak2Ill(c.kod);
  return (
    '<div class="ak2-cv' +
    (big ? ' big' : '') +
    '" style="--a:' +
    a +
    ';--b:' +
    b +
    ';--r:' +
    (h % 4) * 90 +
    'deg"><img class="ak2-im" src="/sayt/muqova/k-' +
    esc(c.kod || '') +
    '.jpg" alt="" loading="lazy"><span class="ak2-cvt">' +
    esc(c.turi || '') +
    '</span>' +
    ill +
    '<b class="ak2-cvn">' +
    esc(nt || c.nom || '') +
    '</b></div>'
  );
}
function ak2Proof(c, S) {
  const r = S.r?.[c.kod],
    w = S.w?.[c.kod] || 0;
  if (r) return '<span class="ak2-pf">' + ak2Stars(r.avg) + ' <b>' + r.avg + '</b> (' + r.n + ')</span>';
  if (!c.tayyor && w) return '<span class="ak2-pf">' + w + ' kishi kutmoqda</span>';
  return '';
}
function ak2Btn(c, P) {
  if (c.tayyor)
    return (
      '<a class="ak2-go" href="#/akademiya/' +
      c.kod +
      '">' +
      (Object.keys(P[c.kod] || {}).length ? 'Davom ettirish' : 'Kursni boshlash') +
      '</a>'
    );
  const on = ak2Wl().includes(c.kod);
  return (
    '<button class="ak2-go' +
    (on ? ' on' : '') +
    '" data-ak2w="' +
    c.kod +
    '" aria-pressed="' +
    on +
    '">' +
    (on ? AK2OK + ' Kutyapsiz' : 'Ochilganda xabar ber') +
    '</button>'
  );
}
function ak2Card(c, P, S, i) {
  const bd = c.tayyor
    ? ak2Free(c)
      ? '<em class="ak2-bd fr">Bepul</em>'
      : '<em class="ak2-bd">VIP</em>'
    : '<em class="ak2-bd off">Tayyorlanmoqda</em>';
  const n = (c.nom + ' ' + (c.nom_ru || '') + ' ' + c.yonalish).toLowerCase();
  return (
    '<article class="ak2-c" style="--i:' +
    (i % 12) +
    '" data-ak2n="' +
    esc(n) +
    '"' +
    (AK2Q && !n.includes(AK2Q) ? ' hidden' : '') +
    '>' +
    '<a href="#/akademiya/' +
    c.kod +
    '" class="ak2-cl" aria-label="' +
    esc(c.nom) +
    '">' +
    ak2Cover(c) +
    '</a>' +
    '<div class="ak2-cb"><div class="ak2-row">' +
    bd +
    ak2Proof(c, S) +
    '</div><a href="#/akademiya/' +
    c.kod +
    '" class="ak2-cn">' +
    esc(c.nom) +
    '</a>' +
    '<small>' +
    (c.modul ? c.modul + ' modul · ' : '') +
    esc(c.davomiylik || '') +
    '</small>' +
    ak2Btn(c, P) +
    '</div></article>'
  );
}
function ak2List() {
  const x = akGet();
  if (!x || x.err === 'net') return akWait(x);
  if (!x.ok || !x.kurslar?.length)
    return (
      '<div class="ld9">' +
      akXd('oylayapti', 96) +
      '<p><b>Kurslar ro‘yxati shu yerda ochiladi.</b> Hozircha fanlar bo‘yicha mashq qilamiz.</p><a class="pill" href="#/fanlar">Fanlarga o‘tamiz</a></div>'
    ); // 14.11 (5-poll): bo‘sh sahifa qolmaydi
  const S = ak2Stats(),
    P = akP();
  const L = x.kurslar
    .filter(c => c.kod !== 'maruzalar-obunasi')
    .map(c => (c.yonalish === 'Bepul va obuna' ? { ...c, yonalish: 'Bepul' } : c));
  // 20.11 (24-poll 23): «Hozir ochiq» banner va «Davom ettiramiz» olib tashlandi — boshlangan kurs gridda birinchi («Davom ettirish» tugmasi bilan)
  const st = c => (c.tayyor && Object.keys(P[c.kod] || {}).length ? 2 : c.tayyor ? 1 : 0),
    F = [...L].sort((a, z) => st(z) - st(a));
  const head =
    '<header class="ak2-hd"><h1>Barcha kurslar</h1><label class="ak2-q">' +
    ic2('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 18) +
    '<input type="search" data-ak2q placeholder="Qidirish" value="' +
    esc(AK2Q) +
    '" aria-label="Kurslarni qidirish"></label></header>';
  // 20.11 (egasi polli): ochiq kurslar — katta kartada; «tayyorlanmoqda» lar bitta «Tez orada» ostida ixcham ro'yxat, xabar tugmasi bitta
  const open = F.filter(c => c.tayyor),
    soon = F.filter(c => !c.tayyor),
    wl = ak2Wl(),
    all = soon.length && soon.every(c => wl.includes(c.kod));
  const row = c => {
    const n = (c.nom + ' ' + (c.nom_ru || '') + ' ' + c.yonalish).toLowerCase();
    return (
      '<li class="ak2-s" data-ak2n="' +
      esc(n) +
      '"' +
      (AK2Q && !n.includes(AK2Q) ? ' hidden' : '') +
      '><a href="#/akademiya/' +
      c.kod +
      '">' +
      esc(c.nom) +
      '</a><small>' +
      (wl.includes(c.kod) ? AK2OK + ' ' : '') +
      (c.modul ? c.modul + ' modul · ' : '') +
      esc(c.davomiylik || '') +
      '</small></li>'
    );
  };
  return (
    head +
    '<div class="ak2-grid' +
    (AK2Q ? ' q' : '') +
    '">' +
    open.map((c, i) => ak2Card(c, P, S, i)).join('') +
    '</div>' +
    (soon.length
      ? '<details class="ak2-soon" open><summary>Tez orada <b>' +
        soon.length +
        '</b></summary><ul class="ak2-sl">' +
        soon.map(row).join('') +
        '</ul><button class="ak2-go' +
        (all ? ' on' : '') +
        '" data-ak2all="1" aria-pressed="' +
        !!all +
        '">' +
        (all ? AK2OK + ' Kutyapsiz' : 'Yangi kurslar ochilganda xabar bering') +
        '</button></details>'
      : '') +
    '<p class="ak2-none" hidden>Bunday kurs topilmadi.</p>'
  );
}
const ak2Min = all => all.reduce((a, d) => a + (+d.daqiqa || 0), 0);
const ak2Hm = m => (m >= 60 ? Math.floor(m / 60) + ' soat ' : '') + (m % 60 ? (m % 60) + ' daqiqa' : '');
function ak2Lock(kod, c, m) {
  return !ak2Free(c) && !akOwn(kod) && Number(m.tartib) !== 1;
}
function ak2Mod(kod, c, m, P) {
  const lk = ak2Lock(kod, c, m);
  const ds = m.darslar
    ? m.darslar
        .map((d, i) => {
          const r = P[d.id];
          return (
            '<a class="ak2-dr' +
            (r ? ' ok' : '') +
            '" href="#/akademiya/' +
            kod +
            '/' +
            d.id +
            '"><span class="ak2-n">' +
            (r ? AK2OK : m.tartib + '.' + (i + 1)) +
            '</span><span>' +
            esc(d.nom) +
            '</span><small>' +
            (lk ? ic2(AK2LK, 14) : r ? r.ok + '/' + r.n : d.daqiqa ? d.daqiqa + ' daq' : '') +
            '</small></a>'
          );
        })
        .join('')
    : (m.reja || [])
        .map(
          (d, i) =>
            '<div class="ak2-dr off"><span class="ak2-n">' +
            m.tartib +
            '.' +
            (i + 1) +
            '</span><span>' +
            esc(d) +
            '</span></div>',
        )
        .join('');
  const n = m.darslar?.length || m.reja?.length || 0,
    done = (m.darslar || []).filter(d => P[d.id]).length;
  return (
    '<details class="ak2-m"' +
    (m.tartib === 1 ? ' open' : '') +
    '><summary><b>Modul ' +
    m.tartib +
    ': ' +
    esc(m.nom) +
    '</b><small>' +
    (m.darslar ? done + '/' : '') +
    n +
    ' dars' +
    (lk ? ' · ' + ic2(AK2LK, 13) : '') +
    '</small></summary><div class="ak2-drs">' +
    ds +
    '</div></details>'
  );
}
function ak2Rate(kod) {
  if (!akIn() || !AKG?.f?.[kod]) return '';
  let done = 0;
  try {
    done = JSON.parse(localStorage.getItem('ak2r') || '{}')[kod];
  } catch {
    /* xotira yopiq */
  }
  if (done) return '<div class="ak2-box"><b>Bahoingiz uchun rahmat!</b></div>';
  return (
    '<div class="ak2-box ak2-rf" data-ak2rk="' +
    kod +
    '"><b>Kurs sizga yoqdimi?</b><div class="ak2-rs">' +
    [1, 2, 3, 4, 5]
      .map(i => '<button data-ak2b="' + i + '" aria-label="' + i + ' yulduz">' + ic2(AK2ST, 28) + '</button>')
      .join('') +
    '</div><textarea data-ak2t rows="3" maxlength="500" placeholder="Fikringiz (ixtiyoriy)"></textarea><button class="ak2-go" data-ak2rs disabled>Yuborish</button></div>'
  );
}
function ak2Cta(kod, c, all, P, S) {
  if (!c.tayyor)
    return (
      '<p class="sub2">Kurs tayyorlanmoqda.' +
      (S.w?.[kod] ? ' ' + S.w[kod] + ' kishi kutmoqda.' : '') +
      '</p>' +
      ak2Btn(c, P)
    );
  const own = akOwn(kod),
    nx = all.find(d => !P[d.id]) || all[0],
    done = all.some(d => P[d.id]);
  const buy = ak2Free(c)
    ? '<p class="sub2">Bepul kurs — barcha darslar ochiq.</p>'
    : own
      ? '<p class="sub2">' + (own.vip ? 'VIP obuna bilan to‘liq ochiq.' : 'Kurs to‘liq ochiq.') + '</p>'
      : '<button class="ak2-go ak2-pr" data-ak2buy="' +
        kod +
        '">' +
        ic2(AK2LK, 16) +
        ' VIP bilan ochish</button><p class="sub2">1-modul bepul. Qolgan modullar, yakuniy test va sertifikat — VIP obunada.</p>';
  return (
    (nx
      ? '<a class="ak2-go" href="#/akademiya/' +
        kod +
        '/' +
        nx.id +
        '">' +
        (done ? 'Davom ettirish' : 'Boshlash') +
        '</a>'
      : '') +
    buy +
    (c.yakuniy_test || c.test_yopiq ? '<a class="ak2-lnk" href="#/akademiya/' + kod + '/test">Yakuniy test →</a>' : '')
  );
}
function ak2Side(kod, c, all, P, S) {
  const r = S.r?.[kod],
    top = S.top?.[kod] || [],
    own = akOwn(kod),
    free = ak2Free(c),
    cta = ak2Cta(kod, c, all, P, S);
  const rv = r
    ? '<div class="ak2-box"><div class="ak2-avg"><b>' +
      r.avg +
      '</b>' +
      ak2Stars(r.avg) +
      '<small>' +
      r.n +
      ' baho</small></div>' +
      r.last
        .map(v => '<div class="ak2-rv"><b>' + esc(v.name) + '</b> ' + ak2Stars(v.b) + '<p>' + esc(v.t) + '</p></div>')
        .join('') +
      '</div>'
    : '';
  const tp = top.length
    ? '<div class="ak2-box"><b>TOP 10</b><ol class="ak2-top">' +
      top.map(t => '<li><span>' + esc(t.name) + '</span><em>' + t.pct + '%</em></li>').join('') +
      '</ol></div>'
    : '';
  return (
    '<aside class="ak2-side"><div class="ak2-box ak2-cta">' +
    (c.tayyor
      ? free
        ? '<em class="ak2-bd fr">Bepul</em>'
        : own
          ? '<em class="ak2-bd fr">Ochiq</em>'
          : '<em class="ak2-bd">VIP</em>'
      : '<em class="ak2-bd off">Tayyorlanmoqda</em>') +
    cta +
    '</div>' +
    ak2Rate(kod) +
    rv +
    tp +
    '</aside>'
  );
}
function ak2Course(kod) {
  const x = akGet(kod);
  if (!x?.ok) return akBc([['…']]) + akWait(x);
  const L = AKD[akQ()]?.kurslar || [],
    meta = L.find(z => z.kod === kod) || {},
    c = { ...meta, ...x.kurs },
    P = akP()[kod] || {},
    all = akAll(c),
    S = ak2Stats();
  const done = all.filter(d => P[d.id]).length,
    pc = all.length ? Math.round((done / all.length) * 100) : 0,
    mn = ak2Min(all);
  const head =
    '<section class="ak2-ch">' +
    ak2Cover(c, 1) +
    '<div><span class="ak2-k">' +
    esc(c.yonalish || '') +
    ' · ' +
    esc(c.turi || '') +
    '</span><h1>' +
    esc(c.nom) +
    '</h1>' +
    (c.nom_ru ? '<p class="ak2-alt">' + esc(c.nom_ru) + (c.nom_en ? ' · ' + esc(c.nom_en) : '') + '</p>' : '') +
    '<p class="ak2-meta">Kurs tarkibi · ' +
    c.modullar.length +
    ' modul' +
    (all.length ? ' · ' + all.length + ' dars' : '') +
    (mn ? ' · ' + ak2Hm(mn) : ' · ' + esc(c.davomiylik || '')) +
    '</p>' +
    (all.length
      ? '<div class="ak2-pg"><span>Kursning borishi</span><b>' +
        pc +
        '%</b><span class="ak2-bar"><i style="width:' +
        pc +
        '%"></i></span></div>'
      : '') +
    '</div></section>';
  let body = c.modullar.map(m => ak2Mod(kod, c, m, P)).join('');
  if (c.kapston) body += '<div class="ak2-box"><b>Kapston loyiha</b>' + akPar(c.kapston) + '</div>';
  if (c.yakuniy_test && akIn()) body += akFinalRes(kod);
  body += akReqBlock(kod);
  return (
    akBc([[c.nom]]) +
    head +
    '<div class="ak2-cg"><div class="ak2-mods">' +
    body +
    '</div>' +
    ak2Side(kod, c, all, P, S) +
    '</div>'
  );
}
function ak2Toc(kod, c, id, P) {
  return (
    '<nav class="ak2-toc" aria-label="Mundarija">' +
    c.modullar
      .filter(m => m.darslar)
      .map(
        m =>
          '<div><b>Modul ' +
          m.tartib +
          '</b>' +
          m.darslar
            .map(
              (d, i) =>
                '<a href="#/akademiya/' +
                kod +
                '/' +
                d.id +
                '"' +
                (d.id === id ? ' aria-current="page"' : '') +
                '><span class="ak2-n">' +
                (P[d.id] ? AK2OK : ak2Lock(kod, c, m) ? ic2(AK2LK, 12) : m.tartib + '.' + (i + 1)) +
                '</span>' +
                esc(d.nom) +
                '</a>',
            )
            .join('') +
          '</div>',
      )
      .join('') +
    '</nav>'
  );
}
function ak2Lesson(kod, id) {
  const cx = akGet(kod);
  if (!cx?.ok) return akBc([['…']]) + akWait(cx);
  const c = cx.kurs,
    all = akAll(c),
    i = all.findIndex(z => z.id === id),
    P = akP()[kod] || {},
    nx = all[i + 1],
    pv = all[i - 1],
    x = akGet(kod, id);
  const lk = x?.err === 'lock' && !akOwn(kod),
    buy = '<button class="ak2-go ak2-pr" data-ak2buy="' + kod + '">' + ic2(AK2LK, 16) + ' VIP bilan ochish</button>';
  const nxt = lk
    ? buy
    : nx
      ? '<a class="ak2-go" href="#/akademiya/' + kod + '/' + nx.id + '">Keyingi dars →</a>'
      : c.yakuniy_test || c.test_yopiq
        ? '<a class="ak2-go" href="#/akademiya/' + kod + '/test">Yakuniy test →</a>'
        : '';
  const bar =
    '<div class="ak2-pb"><button class="ak2-tg" data-ak2toc aria-expanded="false">' +
    ic2('<path d="M4 6h16M4 12h16M4 18h10"/>', 18) +
    ' Mundarija</button><span>Dars ' +
    (i + 1) +
    ' / ' +
    all.length +
    '</span>' +
    nxt +
    '</div>';
  let main;
  if (lk)
    main =
      '<div class="ak2-box ak2-lk">' +
      ic2(AK2LK, 26) +
      '<b>Bu dars — to‘liq kursda</b><p class="sub2">1-modul bepul. Qolgan modullar, yakuniy test va sertifikat VIP obunada ochiladi.</p>' +
      buy +
      '</div>';
  else if (!x?.ok) main = akWait(x);
  else {
    const d = x.dars;
    main =
      '<div class="ak2-guard" style="--wm:' +
      ak2Wm() +
      '"><span class="ak2-k">Modul ' +
      d.modul +
      (d.daqiqa ? ' · ' + d.daqiqa + ' daqiqa' : '') +
      '</span><h1>' +
      esc(d.nom) +
      '</h1>' +
      akBody(kod, d) +
      '<div class="ak-nav">' +
      (pv ? '<a class="ghost" href="#/akademiya/' + kod + '/' + pv.id + '">← Oldingi</a>' : '<span></span>') +
      nxt +
      '</div></div>';
  }
  return (
    akBc([[c.nom, '#/akademiya/' + kod], ['Dars ' + (i + 1)]]) +
    bar +
    '<div class="ak2-pl">' +
    ak2Toc(kod, c, id, P) +
    '<div class="ak2-main">' +
    main +
    '</div></div>'
  );
}
// 13.11 8-poll: to'liq himoya — dars matnida ism + ID suv belgisi, tanlash/nusxa/chop yo'q (o'quvchi ekranni suratga olsa ham kimniki ekani ko'rinadi)
function ak2Wm() {
  const t = esc((AKM?.me?.n || 'doyse.uz') + (AKM?.me?.id ? ' · ID ' + AKM.me.id : ''));
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="160"><text x="150" y="86" text-anchor="middle" transform="rotate(-24 150 80)" font-family="sans-serif" font-size="15" font-weight="700" fill="rgba(128,128,128,.16)">' +
    t +
    '</text></svg>';
  return "url('data:image/svg+xml," + encodeURIComponent(svg).replace(/'/g, '%27') + "')";
}
const ak2InGuard = e => !!e.target.closest?.('.ak2-guard') && !e.target.closest('input,textarea');
for (const ev of ['copy', 'cut', 'contextmenu', 'selectstart', 'dragstart'])
  document.addEventListener(ev, e => {
    if (ak2InGuard(e)) e.preventDefault();
  });
document.addEventListener('keydown', e => {
  if (
    (e.ctrlKey || e.metaKey) &&
    /^[pscau]$/i.test(e.key) &&
    document.querySelector('.ak2-guard') &&
    !e.target.closest?.('input,textarea')
  )
    e.preventDefault();
});
V.akademiya = a => {
  akMe();
  const kod = a?.[1],
    ds = a?.[2];
  const body = !kod
    ? ak2List()
    : ds === 'test'
      ? akFinal(kod) + ak2Rate(kod)
      : ds
        ? ak2Lesson(kod, ds)
        : ak2Course(kod);
  return pg10('ak2', '', body);
};
V.kurs = a => V.akademiya(a);
V.ekspert = () => {
  akWait4();
  return V.akademiya([]);
};

document.addEventListener('input', e => {
  const t = e.target.closest('[data-ak2q]');
  if (!t) return;
  AK2Q = t.value.trim().toLowerCase();
  let n = 0;
  for (const c of document.querySelectorAll('.ak2-c, .ak2-s')) {
    const on = !AK2Q || c.dataset.ak2n.includes(AK2Q);
    c.hidden = !on;
    n += on;
  }
  document.querySelector('.ak2-grid')?.classList.toggle('q', !!AK2Q);
  document.querySelector('.ak2-soon')?.toggleAttribute('open', true || !!AK2Q);
  const z = document.querySelector('.ak2-none');
  if (z) z.hidden = n > 0;
});
document.addEventListener(
  'click',
  e => {
    const t = e.target.closest('[data-ak2w],[data-ak2all],[data-ak2buy],[data-ak2toc],[data-ak2b],[data-ak2rs]');
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    const d = t.dataset;
    if (d.ak2toc != null) {
      const o = document.querySelector('.ak2-pl')?.classList.toggle('toc');
      t.setAttribute('aria-expanded', !!o);
      return;
    }
    if (d.ak2b) {
      const f = t.closest('[data-ak2rk]');
      f.dataset.b = d.ak2b;
      for (const b of f.querySelectorAll('[data-ak2b]')) b.classList.toggle('on', +b.dataset.ak2b <= +d.ak2b);
      f.querySelector('[data-ak2rs]').disabled = false;
      return;
    }
    if (d.ak2rs != null) {
      const f = t.closest('[data-ak2rk]'),
        kod = f.dataset.ak2rk;
      t.disabled = true;
      api({ a: 'web.ak.rate', token: SES, kod, b: +f.dataset.b, t: f.querySelector('[data-ak2t]').value }).then(r => {
        if (!r.ok) {
          t.disabled = false;
          toast(r.err === 'final' ? 'Baho yakuniy testdan keyin beriladi.' : 'Yuborilmadi. Qayta urinib ko‘ring.');
          return;
        }
        try {
          const o = JSON.parse(localStorage.getItem('ak2r') || '{}');
          o[kod] = 1;
          localStorage.setItem('ak2r', JSON.stringify(o));
        } catch {
          /* xotira yopiq */
        }
        toast('Rahmat! Bahoingiz qabul qilindi.');
        route();
      });
      return;
    }
    if (guest || !SES) {
      login(true);
      return;
    }
    if (d.ak2buy) {
      const kod = d.ak2buy,
        c = AKD[akQ(kod)]?.kurs || (AKD[akQ()]?.kurslar || []).find(z => z.kod === kod);
      if (!AKM?.daraja) {
        akMe();
        toast('Yuklanmoqda… qayta bosing.');
        return;
      }
      mdl(
        '<h3>VIP bilan ochish</h3><p class="sub2">«' +
          esc(c?.nom || kod) +
          '» va boshqa barcha Ekspert kurslari VIP obunada to‘liq ochiq: hamma modul, yakuniy test va sertifikat.</p><a class="ak2-go ak2-pr" href="#/narx" data-v7buy>VIP olish' +
          (VIPN3() ? ' · ' + fmt2(VIPN3()) + ' so‘m / 30 kun' : '') +
          '</a>' +
          '<div class="ak2-vipm"><h4>Ustoz bilan</h4><p class="sub2">Amaliy topshiriqlarni ustoz tekshiruvi va shaxsiy sessiya — shu kurs uchun alohida.</p>' +
          akBuyBlock(kod, { ...c, tayyor: 1 }) +
          '</div>',
      );
      return;
    }
    if (d.ak2all != null) {
      const on = t.getAttribute('aria-pressed') !== 'true';
      t.disabled = true;
      api({ a: 'web.ak.wait', token: SES, all: 1, on: on ? 1 : 0 }).then(r => {
        t.disabled = false;
        if (!r.ok) return toast('Saqlanmadi. Qayta urinib ko‘ring.');
        if (AKM) AKM.wl = r.wl;
        toast(on ? 'Yangi kurs ochilganda Telegram’ga xabar yuboramiz.' : 'Kutish ro‘yxatidan olib tashlandi.');
        const y = scrollY;
        route();
        scrollTo(0, y);
      });
      return;
    }
    const kod = d.ak2w,
      on = t.getAttribute('aria-pressed') !== 'true';
    t.disabled = true;
    api({ a: 'web.ak.wait', token: SES, kod, on: on ? 1 : 0 }).then(r => {
      t.disabled = false;
      if (!r.ok) {
        toast(r.err === 'ochiq' ? 'Bu kurs allaqachon ochiq.' : 'Saqlanmadi. Qayta urinib ko‘ring.');
        return;
      }
      if (AKM) AKM.wl = r.wl;
      if (AK2S) {
        AK2S.w = AK2S.w || {};
        AK2S.w[kod] = Math.max(0, (AK2S.w[kod] || 0) + (on ? 1 : -1));
      }
      toast(on ? 'Kurs ochilganda Telegram’ga xabar yuboramiz.' : 'Kutish ro‘yxatidan olib tashlandi.');
      const y = scrollY;
      route();
      scrollTo(0, y);
    });
  },
  true,
);
