/* DHN Arena — shtab «🏛 DHN» bo'limi (09.10): Sinf Blitsi (QR, blits.html), o'tgan Sinf Blitslari natijalari,
   guruh bo'yicha talabalarning DHN natijalari (mavzular, diagnostika, xatolar, haftalik Blits) va guruhning zaif mavzulari.
   shtab.html globallari: $, esc, adm, GROUPS. Server: src/dhn.mjs (dhn.cls.list, dhn.cls.res, dhn.report). */
const DV = { gr: null, sort: 'acc', dir: -1, data: null, cls: null, q: '' };
const dvMs = ms => (ms == null ? '—' : (ms / 1000).toFixed(1).replace('.', ',') + ' s');
const dvC = p => (p == null ? 'var(--dim)' : p >= 80 ? '#3ddc97' : p >= 55 ? '#e8b84b' : '#ff6b7a');
const DV_COLS = [
  ['name', 'Talaba', x => x.name],
  ['n', 'Yechgan', x => x.n],
  ['acc', 'Aniqlik', x => x.acc ?? -1],
  ['done', 'Mavzu ✓', x => x.done],
  ['level', 'Diagnostika', x => x.dpct ?? -1],
  ['mist', 'Xatolar', x => x.mist],
  ['bs', 'Blits (hafta)', x => (x.bs == null ? -1 : x.bs * 1e6 - (x.bms || 0))],
];

async function renderDhn(el) {
  el = el || $('dhn');
  DV.el = el;
  if (!DV.gr || !GROUPS.includes(DV.gr)) DV.gr = GROUPS[0];
  el.innerHTML =
    '<style>#dhn .dvHero{background:linear-gradient(135deg,#12A27A,#68635A)!important;border:0!important;color:#fff!important;box-shadow:0 5px 0 #59554D!important}#dhn .dvHero *{color:#fff}#dhn .dvHero .btn{background:#fff!important;color:#59554D!important;box-shadow:0 4px 0 rgba(0,0,0,.2)!important}</style>' +
    '<div class="glass card dvHero" style="display:flex;flex-wrap:wrap;gap:14px;align-items:center">' +
    '<div style="flex:1;min-width:240px"><div style="font-size:12px;letter-spacing:2px;font-weight:800;opacity:.85">DAVLAT VA HUQUQ NAZARIYASI</div><h2 style="margin:4px 0;color:#fff">🏛 DHN</h2>' +
    '<div style="font-size:13.5px;opacity:.9">450 savol · 15 mavzu · 150 kartochka. Talabalar DOYSE ilovasida «🏛 DHN» ni tanlaydi.</div></div>' +
    '<button class="btn" style="font-weight:900" data-act="dvGoSes()">▶ DHN jonli seminarini ochish</button></div>' +
    '<div class="glass card"><h3 style="margin-top:0">📚 O‘tilgan mavzular</h3><div class="dim" style="font-size:13px;margin-bottom:8px">Blits, Sinf Blitsi va Diagnostika faqat belgilangan mavzulardan savol beradi. Yangi mavzu o‘tganda belgilang.</div><div id="dvTp" class="dim">Yuklanmoqda…</div></div>' +
    '<div class="glass card"><h3 style="margin-top:0">⚡ Eski Sinf Blitslari (QR o‘yinlari)</h3><div class="dim" style="font-size:12.5px;margin-bottom:6px">Endi sinfda «▶ DHN jonli seminarini ochish» ishlatiladi — natijalar Arxiv, Jurnal va Faollikka o‘zi tushadi.</div><div id="dvCls" class="dim">Yuklanmoqda…</div></div>' +
    '<div class="glass card"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><h3 style="margin:0;flex:1">📊 Guruh natijalari</h3><div id="dvGr"></div></div><div id="dvRep" class="dim" style="margin-top:10px">Yuklanmoqda…</div></div>';
  dvGrPaint();
  dvClsLoad();
  dvRepLoad();
  dvTpLoad();
}
async function dvTpLoad() {
  let r;
  try {
    r = await adm({ a: 'dhn.topics.get' });
  } catch (e) {}
  if (!r || !r.ok) return;
  DV.tp = r.open;
  DV.tpAll = r.all;
  dvTpPaint();
}
function dvTpPaint() {
  const el = $('dvTp');
  if (!el) return;
  el.innerHTML = DV.tpAll
    .map(
      x =>
        '<span class="pill' +
        (DV.tp.includes(x.t) ? ' on' : '') +
        '" style="cursor:pointer;margin:0 6px 6px 0;display:inline-block" title="' +
        esc(x.n) +
        '" data-act="dvTpTog(\'' +
        x.t +
        '\')">' +
        +x.t.slice(1) +
        '. ' +
        esc(x.n) +
        '</span>',
    )
    .join('');
}
async function dvTpTog(t) {
  const i = DV.tp.indexOf(t);
  if (i >= 0) {
    if (DV.tp.length < 2) return;
    DV.tp.splice(i, 1);
  } else DV.tp.push(t);
  DV.tp.sort();
  dvTpPaint();
  try {
    await adm({ a: 'dhn.topics.set', ts: DV.tp });
  } catch (e) {}
}
function dvGrPaint() {
  $('dvGr').innerHTML = GROUPS.map(
    g =>
      '<span class="pill' +
      (g === DV.gr ? ' on' : '') +
      '" style="padding:6px 12px;font-size:13px;cursor:pointer" data-act="dvGrSet(\'' +
      esc(g) +
      '\')">' +
      esc(g) +
      '</span>',
  ).join(' ');
}

/* --- o'tgan Sinf Blitslari --- */
async function dvClsLoad() {
  let r;
  try {
    r = await adm({ a: 'dhn.cls.list' });
  } catch (e) {}
  const el = $('dvCls');
  if (!el) return;
  if (!r || !r.ok)
    return (el.innerHTML =
      'Xatolik' +
      (r && r.err ? ' (' + esc(r.err) + ')' : '') +
      ' <span class="pill" data-act="dvClsLoad()">Qayta</span>');
  if (!r.list.length)
    return (el.innerHTML = 'Hali Sinf Blitsi o‘tkazilmagan. Yuqoridagi «⚡ Sinf Blitsi — QR ochish» tugmasini bosing.');
  el.innerHTML =
    '<table style="width:100%;border-collapse:collapse;font-size:14px"><tr class="dim" style="text-align:left"><th>Sana</th><th>Kod</th><th>Ustoz</th><th>Qo‘shildi</th><th>O‘yinlar</th><th>O‘rtacha</th><th></th></tr>' +
    r.list
      .map(x => {
        const d = new Date(x.ts);
        return (
          '<tr style="border-top:1px solid var(--line)"><td style="padding:8px 4px">' +
          d.toLocaleDateString('ru-RU') +
          ' ' +
          d.toTimeString().slice(0, 5) +
          '</td><td><b>' +
          esc(x.code) +
          '</b></td><td>' +
          esc(x.by) +
          '</td><td>' +
          x.j +
          '</td><td>' +
          (x.rounds || 1) +
          '</td><td><b>' +
          (x.avg == null ? '—' : String(x.avg).replace('.', ',')) +
          '</b></td>' +
          '<td style="text-align:right"><span class="pill" style="cursor:pointer" data-act="dvClsOpen(\'' +
          esc(x.code) +
          '\')">Natijalar</span></td></tr>'
        );
      })
      .join('') +
    '</table>';
}
async function dvClsOpen(code) {
  let r;
  try {
    r = await adm({ a: 'dhn.cls.res', code, all: 1 });
  } catch (e) {}
  if (!r || !r.ok) return alert('Xatolik: ' + (r && r.err));
  const names = {};
  (r.all || []).forEach(g => {
    g.st.forEach(x => {
      const k = x.nm + '|' + x.gr;
      names[k] = names[k] || { nm: x.nm, gr: x.gr, g: {} };
      names[k].g[g.g] = x;
    });
  });
  const tot = x => Object.values(x.g).reduce((s, y) => s + y.s, 0),
    L = Object.values(names).sort((a, b) => tot(b) - tot(a));
  DV.cls = { code, all: r.all, L };
  const h =
    '<h3 style="margin-top:0">⚡ Sinf Blitsi · ' +
    esc(code) +
    '</h3><div class="dim" style="margin-bottom:8px">Qo‘shildi: ' +
    r.joined +
    ' · o‘yinlar: ' +
    r.games +
    (r.open
      ? ' · <b style="color:#3ddc97">ochiq</b> — <a href="blits?k=' + esc(code) + '" target="_blank">jonli ekran</a>'
      : '') +
    '</div>' +
    '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:14.5px"><tr class="dim" style="text-align:left"><th>#</th><th>Talaba</th><th>Guruh</th>' +
    r.all.map(g => '<th>' + g.g + '-o‘yin</th>').join('') +
    '<th>Jami</th></tr>' +
    L.map(
      (x, i) =>
        '<tr style="border-top:1px solid var(--line)"><td style="padding:7px 4px">' +
        (['🥇', '🥈', '🥉'][i] || i + 1) +
        '</td><td><b>' +
        esc(x.nm) +
        '</b></td><td>' +
        esc(x.gr) +
        '</td>' +
        r.all
          .map(
            g =>
              '<td>' +
              (x.g[g.g]
                ? '<b style="color:' + dvC((x.g[g.g].s * 100) / g.n) + '">' + x.g[g.g].s + '</b>/' + g.n
                : '<span class="dim">—</span>') +
              '</td>',
          )
          .join('') +
        '<td><b>' +
        tot(x) +
        '</b></td></tr>',
    ).join('') +
    '</table></div>' +
    '<div style="margin-top:12px;display:flex;gap:8px"><button class="btn ghost" data-act="dvCsv(\'cls\')">⬇ Excel (CSV)</button><button class="btn" data-act="dvClose()">Yopish</button></div>';
  dvModal(h);
}
function dvModal(h) {
  let m = $('dvM');
  if (!m) {
    m = document.createElement('div');
    m.id = 'dvM';
    m.style.cssText =
      'position:fixed;inset:0;z-index:90;background:rgba(15,14,13,.6);display:flex;align-items:center;justify-content:center;padding:16px';
    m.onclick = e => {
      if (e.target === m) dvClose();
    };
    document.body.appendChild(m);
  }
  m.innerHTML =
    '<div class="glass card" style="max-width:720px;width:100%;max-height:86vh;overflow:auto;margin:0">' + h + '</div>';
  m.style.display = 'flex';
}
function dvClose() {
  const m = $('dvM');
  if (m) m.style.display = 'none';
}

/* --- guruh natijalari --- */
async function dvRepLoad() {
  const el = $('dvRep');
  if (el) el.innerHTML = '<span class="dim">Yuklanmoqda…</span>';
  let r;
  try {
    r = await adm({ a: 'dhn.report', gr: DV.gr }, false, 30000);
  } catch (e) {}
  if (!r || !r.ok) {
    if (el)
      el.innerHTML =
        'Xatolik' +
        (r && r.err ? ' (' + esc(r.err) + ')' : '') +
        ' <span class="pill" data-act="dvRepLoad()">Qayta</span>';
    return;
  }
  DV.data = r;
  dvRepPaint();
}
function dvRepPaint() {
  const r = DV.data,
    el = $('dvRep');
  if (!el || !r) return;
  const q = DV.q.toLowerCase(),
    c = DV_COLS.find(x => x[0] === DV.sort) || DV_COLS[2];
  const rows = r.rows
    .filter(x => !q || x.name.toLowerCase().includes(q))
    .sort((a, b) => {
      const x = c[2](a),
        y = c[2](b);
      return (typeof x === 'string' ? x.localeCompare(y, 'uz') : x - y) * DV.dir;
    });
  const tp = r.topics.filter(t => t.q),
    weak = tp
      .filter(t => t.q >= 5)
      .sort((a, b) => a.acc - b.acc)
      .slice(0, 3);
  el.innerHTML =
    '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:12px">' +
    [
      ['Talabalar', r.rows.length],
      ['DHN da faol', r.active],
      [
        'O‘rtacha aniqlik',
        (() => {
          const a = r.rows.filter(x => x.acc != null);
          return a.length ? Math.round(a.reduce((s, x) => s + x.acc, 0) / a.length) + '%' : '—';
        })(),
      ],
      ['Diagnostika o‘tgan', r.rows.filter(x => x.level).length],
    ]
      .map(
        ([k, v]) =>
          '<div style="flex:1;min-width:130px;background:var(--glass2,rgba(255,255,255,.05));border-radius:12px;padding:10px 12px"><div style="font-size:22px;font-weight:900">' +
          v +
          '</div><div class="dim" style="font-size:12px">' +
          k +
          '</div></div>',
      )
      .join('') +
    '</div>' +
    (weak.length
      ? '<div style="margin-bottom:10px;font-size:13.5px">🎯 <b>Guruhning zaif mavzulari:</b> ' +
        weak.map(t => esc(t.n) + ' <b style="color:' + dvC(t.acc) + '">' + t.acc + '%</b>').join(' · ') +
        '</div>'
      : '') +
    '<details style="margin-bottom:12px"><summary style="cursor:pointer;font-weight:700">15 mavzu kesimi (guruh bo‘yicha)</summary><div style="margin-top:8px">' +
    r.topics
      .map(
        (t, i) =>
          '<div style="display:flex;align-items:center;gap:8px;font-size:13px;margin:4px 0"><span style="width:24px" class="dim">' +
          (i + 1) +
          '</span><span style="flex:1">' +
          esc(t.n) +
          '</span><span style="width:140px;height:8px;border-radius:8px;background:rgba(128,128,128,.2);overflow:hidden"><b style="display:block;height:8px;width:' +
          (t.acc || 0) +
          '%;background:' +
          dvC(t.acc) +
          '"></b></span><span style="width:90px;text-align:right" class="dim">' +
          (t.q ? t.acc + '% · ' + t.q : '—') +
          '</span></div>',
      )
      .join('') +
    '</div></details>' +
    '<div style="display:flex;gap:8px;margin-bottom:8px"><input placeholder="🔎 Ism bo‘yicha qidirish" value="' +
    esc(DV.q) +
    '" data-act-in="dvQ(this.value)" style="flex:1"><button class="btn ghost" data-act="dvCsv(\'rep\')">⬇ Excel (CSV)</button><button class="btn ghost" data-act="dvRepLoad()">↻</button></div>' +
    (rows.length
      ? '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:14px"><tr class="dim" style="text-align:left">' +
        DV_COLS.map(
          x =>
            '<th style="cursor:pointer;padding:6px 4px;white-space:nowrap" data-act="dvSort(\'' +
            x[0] +
            '\')">' +
            x[1] +
            (DV.sort === x[0] ? (DV.dir < 0 ? ' ▼' : ' ▲') : '') +
            '</th>',
        ).join('') +
        '</tr>' +
        rows
          .map(
            x =>
              '<tr style="border-top:1px solid var(--line)"><td style="padding:7px 4px"><b>' +
              esc(x.name) +
              '</b></td><td>' +
              (x.n || '<span class="dim">—</span>') +
              '</td><td><b style="color:' +
              dvC(x.acc) +
              '">' +
              (x.acc == null ? '—' : x.acc + '%') +
              '</b></td><td>' +
              x.done +
              '/15</td><td>' +
              (x.level
                ? '<b>' + esc(x.level) + '</b> <span class="dim">' + x.dpct + '%</span>'
                : '<span class="dim">—</span>') +
              '</td><td>' +
              (x.mist || '<span class="dim">0</span>') +
              '</td><td>' +
              (x.bs == null
                ? '<span class="dim">—</span>'
                : '<b>' + x.bs + '/10</b> <span class="dim">' + dvMs(x.bms) + '</span>') +
              '</td></tr>',
          )
          .join('') +
        '</table></div>'
      : '<div class="dim">Bu guruhda DOYSE botidan ro‘yxatdan o‘tgan talaba yo‘q.</div>');
}
function dvSort(k) {
  if (DV.sort === k) DV.dir *= -1;
  else {
    DV.sort = k;
    DV.dir = k === 'name' ? 1 : -1;
  }
  dvRepPaint();
}
function dvCsv(kind) {
  let rows, name;
  if (kind === 'cls') {
    const c = DV.cls;
    if (!c) return;
    const tot = x => Object.values(x.g).reduce((s, y) => s + y.s, 0);
    rows = [
      ['Talaba', 'Guruh'].concat(
        c.all.map(g => g.g + '-o‘yin (/' + g.n + ')'),
        ['Jami'],
      ),
    ].concat(
      c.L.map(x =>
        [x.nm, x.gr].concat(
          c.all.map(g => (x.g[g.g] ? x.g[g.g].s : '')),
          [tot(x)],
        ),
      ),
    );
    name = 'DHN_blits_' + c.code;
  } else {
    const r = DV.data;
    if (!r) return;
    rows = [
      [
        'Talaba',
        'Yechgan',
        'Aniqlik %',
        'Mavzu ✓ (/15)',
        'Diagnostika',
        'Diagnostika %',
        'Xatolar',
        'Blits (hafta)',
        'Blits vaqti (s)',
      ].concat(r.topics.map((t, i) => i + 1 + '. ' + t.n)),
    ].concat(
      r.rows.map(x =>
        [
          x.name,
          x.n,
          x.acc ?? '',
          x.done,
          x.level || '',
          x.dpct ?? '',
          x.mist,
          x.bs ?? '',
          x.bms == null ? '' : (x.bms / 1000).toFixed(1),
        ].concat(r.topics.map(t => x.tp[t.t] ?? '')),
      ),
    );
    name = 'DHN_' + r.gr;
  }
  const t = '﻿' + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(';')).join('\r\n'),
    a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' }));
  a.download = name + '_' + new Date().toISOString().slice(0, 10) + '.csv';
  a.click();
}

/* ===== DHN — DOYSE jonli seminar dvigatelida (09.10 poll): «Sessiya» bo'limida DHN guruhi tanlansa — DHN mavzulari (bir nechtasi),
   ⚡ BLITS + 📂 VAZIYAT bosqichlari; dalil, SOYA, «SOYA kim?» ovozi, ish hikoyasi va liga yo'q. Natija arxiv/jurnal/faollikka o'zi tushadi.
   shtab.html funksiyalari bu fayldan KEYIN e'lon qilinadi — sahifa yuklangach bir marta o'raladi (dvSemInstall). ===== */
const isDhnSes = () =>
  !!(
    typeof SES !== 'undefined' &&
    SES &&
    /^[dxkfquw](0[1-9]|1[0-5]|mx)$/.test(String(SES.mid))
  ); /* 09.10 kech: barcha arena fanlari (DHN, XOH, KH, FH) */
const DV_AR = {
    d: ['🏛', 'DHN', 'dhn'],
    x: ['🌐', 'XOH', 'xoh'],
    k: ['🇺🇿', 'KH', 'kh'],
    f: ['📜', 'FH', 'fh'],
    q: ['💰', 'Moliya', 'mol'],
    u: ['🏠', 'Mulk', 'mul'],
    w: ['👷', 'Mehnat', 'mh'],
  },
  dvAr = () => DV_AR[String((SES && SES.mid) || 'd')[0]] || DV_AR.d,
  DV_TN = {};
const DV_ST = { a: ['BLITS', '⚡'], b: ['VAZIYAT', '📂'] };
let DV_SEL = null,
  DV_ALL = [];
const DV_NM = {
  d01: 'Davlat va huquq nazariyasiga kirish',
  d02: 'Davlat va huquqning kelib chiqishi',
  d03: 'Davlat tushunchasi, belgilari, mohiyati va tiplari',
  d04: 'Davlatning funksiyalari',
  d05: 'Davlatning shakllari',
  d06: 'Davlat mexanizmi (apparati)',
  d07: 'Jamiyatning siyosiy tizimi va davlat',
  d08: 'Ijtimoiy munosabatlar va huquq',
  d09: 'Huquq tushunchasi, belgilari va mohiyati',
  d10: 'Huquq prinsiplari va funksiyalari',
  d11: 'Huquqiy ong va huquqiy madaniyat',
  d12: 'Huquq normalari',
  d13: 'Huquqning shakllari (manbalari)',
  d14: 'Huquq ijodkorligi',
  d15: 'Huquqiy munosabatlar',
}; // doska rejimida (dhn.topics.get yopiq) ham nomlar
function dvGoSes() {
  if (typeof SES !== 'undefined' && SES) {
    tab('ses');
    return;
  }
  selGr = 'DHN';
  tab('ses');
  try {
    initSetup();
  } catch (e) {}
}
async function dvTopicsLoad() {
  if (DV_ALL.length) return;
  try {
    const r = await adm({ a: 'dhn.topics.get' });
    if (r && r.ok) {
      DV_ALL = r.all;
      if (!DV_SEL) DV_SEL = r.open.slice();
    }
  } catch (e) {}
}
function dvSelPaint() {
  const m = $('selM');
  if (!m) return;
  m.innerHTML =
    '<div class="dim" style="width:100%;font-size:13px;margin-bottom:6px">🏛 DHN mavzulari — bir nechtasini tanlang (savollar shulardan aralash): ⚡ Blits 10 savol + 📂 Vaziyat 3 kazus</div>' +
    (DV_ALL.length
      ? DV_ALL.map(
          x =>
            '<div class="pill' +
            ((DV_SEL || []).includes(x.t) ? ' on' : '') +
            '" data-act="dvSelTog(\'' +
            x.t +
            '\')">' +
            +x.t.slice(1) +
            ' · ' +
            esc(x.n) +
            '</div>',
        ).join('')
      : '<span class="dim">Yuklanmoqda…</span>');
  const w = $('openWarn');
  if (w) w.style.display = 'none';
}
function dvSelTog(t) {
  DV_SEL = DV_SEL || [];
  const i = DV_SEL.indexOf(t);
  if (i >= 0) {
    if (DV_SEL.length < 2) return;
    DV_SEL.splice(i, 1);
  } else DV_SEL.push(t);
  DV_SEL.sort();
  dvSelPaint();
}
async function dvBuildSession(btn) {
  if (btn && btn.disabled) return;
  await dvTopicsLoad();
  const ts = (DV_SEL || []).slice();
  if (!ts.length) return alert('Kamida bitta mavzu tanlang');
  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ Ochilmoqda…';
  }
  let r;
  try {
    r = await adm({ a: 'ses.open', gr: 'DHN', mid: ts.length === 1 ? ts[0] : 'dmx', ts, na: 10, nb: 3 });
  } catch (e) {
    if (e.message !== 'auth') alert('Server bilan aloqa xatosi');
    return;
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Lobbini ochish ▶';
    }
  }
  if (!r || !r.room) return alert('Seminarni ochib bo‘lmadi: ' + ((r && r.err) || ''));
  try {
    adm({ a: 'dhn.topics.set', ts }).catch(() => {});
  } catch (e) {}
  SES = {
    room: r.room,
    gr: 'DHN',
    mid: r.mid,
    fan: 'dhn',
    tp: r.tp,
    ph: 'lobby',
    si: 0,
    idx: -1,
    stages: r.stages,
    plan: null,
    revealed: false,
    students: [],
    answers: [],
    added: false,
    kicked: [],
    paused: false,
    locked: false,
    res: {},
    void: [],
    adj: {},
  };
  $('setup').classList.add('hide');
  openLobby();
}
function dvSemInstall() {
  if (dvSemInstall.d) return;
  dvSemInstall.d = 1;
  const W = (n, f) => {
    const o = window[n];
    if (typeof o === 'function')
      window[n] = function () {
        return f.call(this, o, arguments);
      };
  };
  W('stMeta', (o, a) => (isDhnSes() && DV_ST[a[1]] ? DV_ST[a[1]] : o.apply(this, a)));
  W('markDone', (o, a) => {
    const hw = $('semHow');
    if (hw) {
      if (!hw.dataset.jh) hw.dataset.jh = hw.innerHTML;
      hw.innerHTML =
        selGr === 'DHN'
          ? '1 — Lobbi: QR ekranda. Talaba Telegram orqali kiradi (birinchi marta — faqat familiya-ism), ismlar ekranda chiqadi.<br>2 — <b>⚡ BLITS ▶</b>: 10 savol (To‘g‘ri/Noto‘g‘ri va 4 variant) avtomatik o‘tadi — hamma javob bersa yoki vaqt tugasa ochiladi, izoh va manba bilan.<br>3 — <b>📂 VAZIYAT</b>: 3 ta kazus.<br>4 — Yakunda g‘olib va TOP-5. Natija <b>Arxiv, Jurnal (davomat), Faollik</b> va har talabaning DHN statistikasi / xatolar jildiga o‘zi yoziladi; talabalarga Telegram’da shaxsiy natija.'
          : hw.dataset.jh;
    }
    if (selGr === 'DHN') {
      dvTopicsLoad().then(dvSelPaint);
      dvSelPaint();
      return;
    }
    if ($('selM') && !$('selM').querySelector('[data-mid]')) {
      const m = $('selM');
      m.innerHTML = '';
      MISSIONS.forEach(x => {
        const b = document.createElement('div');
        b.className = 'pill' + (x.id === selM ? ' on' : '');
        b.dataset.mid = x.id;
        b.textContent = x.n + ' · ' + x.nom;
        b.onclick = () => {
          selM = x.id;
          m.querySelectorAll('.pill').forEach(p => {
            p.classList.remove('on');
          });
          b.classList.add('on');
          openWarn();
        };
        m.appendChild(b);
      });
    }
    return o.apply(this, a);
  });
  W('openWarn', (o, a) => (selGr === 'DHN' ? void 0 : o.apply(this, a)));
  W('buildSession', (o, a) =>
    selGr === 'DHN' ? dvBuildSession(window.event && window.event.target) : o.apply(this, a),
  );
  W('openLobby', (o, a) => {
    if (!isDhnSes()) return o.apply(this, a);
    $('lobby').classList.remove('hide');
    const AR = dvAr(),
      nm = t => {
        const x = DV_ALL.find(y => y.t === t);
        return x ? x.n : DV_NM[t] || DV_TN[t] || '';
      },
      names = (SES.tp || []).map(t => +t.slice(1) + '. ' + nm(t));
    $('lobTtl').textContent =
      AR[0] +
      ' ' +
      AR[1] +
      ' · ' +
      (names.length === 1 ? names[0] : (SES.tp || []).map(t => +t.slice(1)).join(', ') + '-mavzular') +
      ' · ' +
      (DV_AR[String(SES.mid)[0]] ? SES.gr + '-1' : SES.gr);
    if (AR[2] !== 'dhn' && (SES.tp || []).some(t => !DV_TN[t]))
      adm({ a: 'dhn.topics.get', fan: AR[2] })
        .then(r => {
          if (r && r.ok) {
            (r.all || []).forEach(x => {
              DV_TN[x.t] = x.n;
            });
            if (SES && SES.ph === 'lobby') {
              const N = (SES.tp || []).map(t => +t.slice(1) + '. ' + (DV_TN[t] || ''));
              if (N.length === 1) $('lobTtl').textContent = AR[0] + ' ' + AR[1] + ' · ' + N[0] + ' · ' + SES.gr + '-1';
              const rc = document.querySelector('#lobIntro .recap');
              if (rc) rc.innerHTML = N.map(n => '<div>' + esc(n) + '</div>').join('');
            }
          }
        })
        .catch(() => {});
    $('lobIntro').innerHTML =
      '<div class="dim" style="font-size:12px;letter-spacing:2px;margin:6px 0">BUGUNGI MAVZULAR</div><div class="recap">' +
      names.map(n => '<div>' + esc(n) + '</div>').join('') +
      '</div>' +
      '<div class="dim" style="font-size:12px;letter-spacing:2px;margin:14px 0 6px">REJA</div><div style="font-size:19px;font-weight:700;line-height:1.5">⚡ Blits — ' +
      (SES.stages.a || []).length +
      ' savol (To‘g‘ri/Noto‘g‘ri va 4 variant)' +
      ((SES.stages.b || []).length ? '<br>📂 Vaziyat — ' + SES.stages.b.length + ' kazus' : '') +
      '</div>';
    try {
      document.querySelectorAll('#lobby button').forEach(b => {
        if (/Tergov taxtasi/.test(b.textContent)) b.style.display = 'none';
      });
    } catch (e) {}
    $('roomBig').textContent = SES.room;
    $('roomSide').textContent = SES.room;
    const pl = $('lobPlan');
    if (pl) pl.innerHTML = '';
    const lb = $('lobStart');
    if (lb) lb.textContent = '⚡ Blitsni boshlash ▶';
    const url = 'https://t.me/doyse_uz_bot?startapp=r_' + SES.room;
    SES.url = url; // DHN: QR → Telegram ilovasi (brauzer emas)
    $('qr').innerHTML = '';
    try {
      if (window.QRCode) new QRCode($('qr'), { text: url, width: 210, height: 210 });
    } catch (e) {}
    $('qr').style.cursor = 'zoom-in';
    $('qr').onclick = showQrBig;
    $('urlHint').textContent = 'Telegram → DOYSE → seminar';
    pushState();
    pollStart();
    svSes();
    renderLiveBox();
  });
  W('seNext', (o, a) => {
    if (!isDhnSes()) return o.apply(this, a);
    let n = SES.si + 1;
    while (n < STAGES.length && !(SES.stages[STAGES[n]] || []).length) n++;
    if (n < STAGES.length) {
      SES.si = n;
      startStage();
    } else endSession();
  });
  W('renderStageEnd', (o, a) => {
    o.apply(this, a);
    if (!isDhnSes()) return;
    const s = curStage(),
      r = SES.res[s] || {};
    let n = SES.si + 1;
    while (n < STAGES.length && !(SES.stages[STAGES[n]] || []).length) n++;
    $('seDoc').innerHTML =
      (r.wait
        ? '<div class="lockbox"><div class="dim">⏳ Natija hisoblanmoqda…</div></div>'
        : '<div class="lockbox"><div style="font-size:54px">' +
          KM(s)[1] +
          '</div><div style="font-size:26px;font-weight:900">' +
          esc(KM(s)[0]) +
          ' yakunlandi</div><div style="font-size:40px;font-weight:900;color:var(--gold);margin-top:8px">' +
          (r.pct || 0) +
          '%</div><div class="dim">guruhning to‘g‘ri javoblari</div></div>') +
      (r.mvp
        ? '<div class="mvpBox">⭐ <b>Eng yaxshi ishtirokchi:</b> ' +
          esc(r.mvp.n) +
          ' <span class="dim">· ' +
          r.mvp.pts +
          ' ball</span></div>'
        : '');
    try {
      document.querySelectorAll('#stageWrap button,#finalWrap button,#lobby button').forEach(b => {
        if (/Tergov taxtasi|Poyga|ligaga/i.test(b.textContent)) b.style.display = 'none';
      });
    } catch (e) {}
    $('seNext').textContent =
      n < STAGES.length
        ? 'Keyingi bosqich: ' + KM(STAGES[n])[1] + ' ' + KM(STAGES[n])[0] + ' ▶'
        : 'Seminarni yakunlash ▶';
  });
  W('endRender', (o, a) => {
    o.apply(this, a);
    if (!isDhnSes()) return;
    const st = teamScores().students.sort((x, y) => y.pts - x.pts);
    $('winBox').innerHTML = st.length
      ? '<div style="font-size:64px">🏆</div><div style="font-size:30px;font-weight:900;color:var(--gold)">' +
        esc(st[0].name) +
        '</div><div class="dim">seminar g‘olibi · ' +
        st[0].pts +
        ' ball</div>'
      : '';
    $('finTeams').innerHTML =
      '<h3>🏅 TOP-5</h3>' +
      st
        .slice(0, 5)
        .map(
          (x, i) =>
            '<div class="tchip" style="padding:12px"><span style="width:30px;font-weight:900">' +
            (['🥇', '🥈', '🥉'][i] || i + 1) +
            '</span><span style="flex:1;text-align:left;font-weight:900">' +
            esc(x.name) +
            '</span><b>' +
            x.pts +
            '</b></div>',
        )
        .join('');
    const lb = $('toLigaBtn');
    if (lb) lb.style.display = 'none';
    try {
      document.querySelectorAll('#finalWrap button').forEach(b => {
        if (/Tergov taxtasi|Poyga|Ligaga/.test(b.textContent)) b.style.display = 'none';
      });
    } catch (e) {}
  });
  // proyektor: faqat DHN bosqichlari, «Dalil ochilishi» o'rniga guruh %, «Jamoalar poygasi» o'rniga TOP-5 talaba
  W('renderQuestion', (o, a) => {
    const x = o.apply(this, a);
    if (isDhnSes()) {
      const L = STAGES.filter(s => (SES.stages[s] || []).length);
      $('stBar').innerHTML = L.map(s => {
        const i = STAGES.indexOf(s);
        return (
          '<span class="' +
          (i < SES.si ? 'done' : i === SES.si ? 'on' : '') +
          '">' +
          KM(s)[1] +
          ' ' +
          KM(s)[0] +
          '</span>'
        );
      }).join('');
    }
    return x;
  });
  W('teamGauge', (o, a) => {
    if (!isDhnSes()) return o.apply(this, a);
    const el = $(a[0]);
    if (!el) return;
    const sc = teamScores(),
      st = sc.students || [],
      k = st.reduce((s, x) => s + (x.ok || 0), 0),
      n = st.reduce((s, x) => s + (x.a || x.n || 0), 0);
    el.innerHTML =
      '<div class="dim" style="font-size:11px;letter-spacing:2px">GURUH NATIJASI</div><div style="font:900 34px var(--hf,inherit);color:var(--gold)">' +
      (((SES.res || {})[curStage()] || {}).pct || 0) +
      '%</div><div class="dim" style="font-size:12px">' +
      st.length +
      ' talaba</div>';
  });
  W('renderTeamSide', (o, a) => {
    if (!isDhnSes()) return o.apply(this, a);
    const el = $(a[0]);
    if (!el) return;
    const st = (teamScores().students || []).slice().sort((x, y) => y.pts - x.pts);
    try {
      const c = el.closest('.glass') || el.parentElement;
      [...c.querySelectorAll('*')].forEach(e => {
        if (e.children.length === 0 && /JAMOALAR POYGASI/.test(e.textContent)) e.textContent = '🏅 REYTING';
        if (e.children.length === 0 && /SOYA maslahati|Har bosqich 20 ball/.test(e.textContent))
          e.style.display = 'none';
      });
    } catch (e) {}
    el.innerHTML =
      '<div class="dim" style="font-size:11px;letter-spacing:2px;margin-bottom:6px">TOP-5</div>' +
      (st.length
        ? st
            .slice(0, 5)
            .map(
              (x, i) =>
                '<div class="tchip" style="margin:4px 0;padding:8px 10px"><span style="width:26px;font-weight:900">' +
                (['🥇', '🥈', '🥉'][i] || i + 1) +
                '</span><span style="flex:1;text-align:left;font-weight:800">' +
                esc(x.name) +
                '</span><b>' +
                x.pts +
                '</b></div>',
            )
            .join('')
        : '<div class="dim">Hali javob yo‘q</div>');
  });
  W('endSession', (o, a) => {
    if (!isDhnSes()) return o.apply(this, a);
    const G = GR[SES.gr],
      op = G ? G.open.slice() : [];
    o.apply(this, a);
    if (G) G.open = op;
  }); // DHN: guruhga «ochiq missiya» yozilmaydi
}
window.addEventListener('load', () => {
  try {
    dvSemInstall();
  } catch (e) {
    console.error(e);
  }
});
/* 17.11 CSP: data-act uchun nomli funksiyalar (act.js) */
function dvGrSet(g) {
  DV.gr = g;
  dvGrPaint();
  dvRepLoad();
}
function dvQ(v) {
  DV.q = v;
  dvRepPaint();
  const i = document.querySelector('#dvRep input');
  i.focus();
  i.setSelectionRange(i.value.length, i.value.length);
}
