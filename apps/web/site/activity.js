/* Doyse v15 — shtab «📊 Faollik»: kim faol, kim yo'q (arxiv + jurnal + mustaqil ish), jamoa ligasini 100 ballik shkalada tiklash.
   shtab.html globallari: $, esc, adm, GROUPS (+ leads.js dagi xlsx bo'lsa — Excel, aks holda CSV).
   Server: act.report, act.inactive, liga.rebuild (src/activity.mjs). */
const AV = {
  gr: null,
  from: '',
  to: '',
  q: '',
  st: '',
  ros: 1,
  sort: 'lp',
  dir: -1,
  data: null,
  open: null,
  busy: 0,
  reb: null,
  view: [],
};
const AV_ST = { faol: ['#3ddc97', 'faol'], sust: ['#e8b84b', 'sust'], nofaol: ['#ff6b7a', 'nofaol'] };
const AV_COLS = [
  ['name', 'Ism', x => x.name],
  ['team', 'Jamoa', x => x.team],
  ['status', 'Holat', x => ({ faol: 0, sust: 1, nofaol: 2 })[x.status]],
  ['att', 'Qatnashdi', x => (x.rate == null ? -1 : x.rate)],
  ['missed', 'Qoldirdi', x => x.missed],
  ['semAvg', 'Seminar o‘rt.', x => (x.semAvg == null ? -1 : x.semAvg)],
  ['semSum', 'Seminar Σ', x => x.semSum],
  ['mvp', 'Eng yaxshi ishtirokchi', x => x.mvp],
  ['lp', 'Shaxsiy liga', x => x.lp],
  ['actDays', 'Faol kun', x => x.actDays],
  ['n', 'Javob', x => x.n],
  ['ok', 'To‘g‘ri', x => x.ok],
  ['acc', 'Aniqlik', x => (x.acc == null ? -1 : x.acc)],
  ['xp', 'XP', x => x.xp],
  ['quizN', 'Bot quiz', x => x.quizN],
  ['contests', 'Musobaqa', x => x.contests],
  ['duels', 'Duel', x => x.duels],
  ['ex', 'Chiqish', x => x.ex],
  ['last', 'Oxirgi faollik', x => x.last || ''],
  ['why', 'Sabab', x => (x.why || []).join(', ')],
];

async function renderActivity(el) {
  el = el || $('act');
  AV.el = el;
  if (!AV.gr || !GROUPS.includes(AV.gr)) AV.gr = GROUPS[0];
  el.innerHTML = '<div class="glass card"><div class="dim">Yuklanmoqda…</div></div>';
  await avLoad();
}

async function avLoad() {
  AV.busy = 1;
  avPaint();
  let r;
  try {
    r = await adm({ a: 'act.report', gr: AV.gr, from: AV.from || undefined, to: AV.to || undefined }, false, 60000);
  } catch (e) {
    r = null;
  }
  AV.busy = 0;
  if (!r || !r.ok) {
    AV.data = null;
    AV.el.innerHTML =
      '<div class="glass card">Server bilan aloqa yo‘q yoki xatolik' +
      (r && r.err ? ' (' + esc(r.err) + ')' : '') +
      '. <button class="pill" data-act="avLoad()">Qayta urinish</button></div>';
    return;
  }
  AV.data = r;
  AV.reb = null;
  avPaint();
}

function avRows() {
  const d = AV.data;
  if (!d) return [];
  const q = AV.q.toLowerCase();
  const L = d.rows.filter(
    x =>
      (!AV.st || x.status === AV.st) &&
      (!AV.ros || !d.roster || x.inRoster) &&
      (!q || (x.name + ' ' + (x.variants || []).join(' ') + ' ' + x.team).toLowerCase().includes(q)),
  );
  const c = AV_COLS.find(c => c[0] === AV.sort) || AV_COLS[8];
  return L.slice().sort((a, b) => {
    const x = c[2](a),
      y = c[2](b);
    return (typeof x === 'string' ? x.localeCompare(y, 'uz') : x - y) * AV.dir || b.lp - a.lp;
  });
}

function avTog(i) {
  const n = AV.view[i];
  AV.open = AV.open === n ? null : n;
  avPaint();
}
function avSort(k) {
  if (AV.sort === k) AV.dir = -AV.dir;
  else {
    AV.sort = k;
    AV.dir = ['name', 'team', 'status', 'last', 'why'].includes(k) ? 1 : -1;
  }
  avPaint();
}
function avSet(k, v) {
  AV[k] = v;
  if (k === 'gr' || k === 'from' || k === 'to') return avLoad();
  avPaint();
}
const avBadge = s => {
  const c = AV_ST[s] || ['#999489', s];
  return (
    '<span style="display:inline-block;padding:2px 9px;border-radius:999px;font-weight:800;font-size:12px;color:#0f0e0d;background:' +
    c[0] +
    '">' +
    c[1] +
    '</span>'
  );
};
const avN = v => (v == null ? '—' : v);

function avPaint() {
  const el = AV.el;
  if (!el) return;
  const d = AV.data,
    rows = avRows();
  AV.view = [];
  const inp = 'padding:8px;border-radius:10px;background:var(--glass);color:inherit;border:1px solid var(--line)';
  let h =
    '<div class="glass card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h2 style="margin:0">📊 Faollik</h2>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
    GROUPS.map(
      g =>
        '<div class="pill' +
        (g === AV.gr ? ' on' : '') +
        "\" data-act=\"avSet('gr','" +
        esc(g) +
        '\')">' +
        esc(g) +
        '</div>',
    ).join('') +
    '</div></div>';
  h +=
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0">' +
    '<label class="dim" style="font-size:13px">dan <input type="date" value="' +
    esc(AV.from) +
    '" data-act-ch="avSet(\'from\',this.value)" style="' +
    inp +
    '"></label>' +
    '<label class="dim" style="font-size:13px">gacha <input type="date" value="' +
    esc(AV.to) +
    '" data-act-ch="avSet(\'to\',this.value)" style="' +
    inp +
    '"></label>' +
    '<input placeholder="Ism / jamoa qidirish" value="' +
    esc(AV.q) +
    '" data-act-in="avQ(this.value)" style="flex:1;min-width:160px;' +
    inp +
    '">' +
    '<select data-act-ch="avSet(\'st\',this.value)" style="' +
    inp +
    '">' +
    [
      ['', 'Barcha holatlar'],
      ['faol', '🟢 faol'],
      ['sust', '🟡 sust'],
      ['nofaol', '🔴 nofaol'],
    ]
      .map(([k, t]) => '<option value="' + k + '"' + (AV.st === k ? ' selected' : '') + '>' + t + '</option>')
      .join('') +
    '</select>' +
    (d && d.roster
      ? '<label style="font-size:13px;display:inline-flex;gap:6px;align-items:center"><input type="checkbox"' +
        (AV.ros ? ' checked' : '') +
        ' data-act-ch="avRos(this.checked)"> faqat ro‘yxat (' +
        d.roster +
        ')</label>'
      : '') +
    '<button class="pill" data-act="avLoad()"' +
    (AV.busy ? ' disabled' : '') +
    '>⟳ Yangilash</button>' +
    '<button class="pill" data-act="avExport()"' +
    (d ? '' : ' disabled') +
    '>⬇ Excel</button>' +
    '<button class="pill" data-act="avInactive()"' +
    (d ? '' : ' disabled') +
    ' title="Oxirgi 2 seminarda yo‘q yoki 7 kun faolliksiz — nusxa olish">📋 Faol emaslar</button></div>';
  if (!d) {
    el.innerHTML =
      h +
      '<div class="dim">' +
      (AV.busy ? 'Hisoblanmoqda… (arxiv, jurnal va mustaqil ish birlashtirilmoqda)' : '') +
      '</div></div>';
    return;
  }
  const c = d.counts || {};
  h +=
    '<div style="display:flex;gap:14px;flex-wrap:wrap;font-size:14px;margin-bottom:8px">' +
    '<span>Talabalar: <b>' +
    ((c.faol || 0) + (c.sust || 0) + (c.nofaol || 0)) +
    '</b></span><span>' +
    avBadge('faol') +
    ' <b>' +
    (c.faol || 0) +
    '</b></span><span>' +
    avBadge('sust') +
    ' <b>' +
    (c.sust || 0) +
    '</b></span><span>' +
    avBadge('nofaol') +
    ' <b>' +
    (c.nofaol || 0) +
    '</b></span>' +
    '<span class="dim">Seminarlar: ' +
    d.sessions.filter(s => s.counted).length +
    (d.last2 && d.last2.length ? ' · oxirgi 2: ' + d.last2.map(esc).join(', ') : '') +
    '</span>' +
    (AV.busy ? '<span class="dim">⟳ …</span>' : '') +
    '</div>';
  // seminarlar
  h +=
    '<details style="margin:6px 0"' +
    (AV.det ? ' open' : '') +
    ' data-act-tg="avDet(this)"><summary style="cursor:pointer;font-weight:800">🗂 Seminarlar (' +
    d.sessions.length +
    ') va jamoa ligasi</summary><div style="overflow:auto"><table style="width:100%;font-size:13px;border-collapse:collapse;margin-top:6px"><tr style="text-align:left"><th>Sana</th><th>Xonalar</th><th>Mavzu</th><th>Qatnashdi</th><th>Jamoalar (100 ballik)</th><th></th></tr>' +
    d.sessions
      .map(
        s =>
          '<tr style="border-top:1px solid var(--line)' +
          (s.counted ? '' : ';opacity:.5') +
          '"><td>' +
          esc(s.d) +
          '</td><td>' +
          s.rooms
            .map(
              r =>
                esc(r.room) +
                '<span class="dim" style="font-size:11px"> ' +
                ({ log: 'jurnal', arch: 'arxiv*', few: 'kam javob', join: 'faqat kirish' }[r.src] || r.src) +
                (r.live ? ' · jonli' : '') +
                (r.how === 'names' ? ' · ism bo‘yicha' : '') +
                '</span>',
            )
            .join('<br>') +
          '</td><td>' +
          esc(s.mnom || '') +
          '</td><td>' +
          s.n +
          '</td><td>' +
          Object.entries(s.teams || {})
            .sort((a, b) => b[1] - a[1])
            .map(([k, v]) => esc(k) + ' <b>' + v + '</b>')
            .join(' · ') +
          '</td><td class="dim" style="font-size:11px">' +
          (s.counted ? '' : 'hisobga olinmagan') +
          '</td></tr>',
      )
      .join('') +
    '</table></div>';
  const cur = (d.liga && d.liga.cur) || {},
    nw = (d.liga && d.liga.rebuilt) || {},
    tk = [...new Set([...Object.keys(cur), ...Object.keys(nw)])].sort((a, b) => (nw[b] || 0) - (nw[a] || 0));
  h +=
    '<div style="margin-top:8px"><b>Jamoa ligasi:</b> hozir → qayta hisoblangan<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    tk
      .map(
        k =>
          '<span class="tchip" style="margin:0">' + esc(k) + ': ' + avN(cur[k]) + ' → <b>' + avN(nw[k]) + '</b></span>',
      )
      .join('') +
    '</div>' +
    '<button class="pill" data-act="avRebuild(0,this)">🔁 Ligani tiklash…</button> <span class="dim" style="font-size:12px">avval farq ko‘rsatiladi, tasdiqdan keyin yoziladi (eski qiymat zaxiraga)</span>' +
    (AV.reb ? '<div style="margin-top:6px;font-size:13px">' + AV.reb + '</div>' : '') +
    '</div>' +
    '<div class="dim" style="font-size:12px;margin-top:8px">ℹ ' +
    Object.values(d.method || {})
      .map(esc)
      .join('<br>ℹ ') +
    '</div></details>';
  if (d.guests && d.guests.length)
    h +=
      '<div class="dim" style="font-size:12px">Boshqa guruhdan mehmonlar (hisobga olinmadi): ' +
      d.guests.map(g => esc(g.name) + ' (' + esc(g.gr) + ')').join(', ') +
      '</div>';
  // jadval
  const th = AV_COLS.map(
    c =>
      '<th data-act="avSort(\'' +
      c[0] +
      '\')" style="cursor:pointer;white-space:nowrap;padding:6px 6px">' +
      c[1] +
      (AV.sort === c[0] ? (AV.dir > 0 ? ' ▲' : ' ▼') : '') +
      '</th>',
  ).join('');
  h +=
    '<div style="overflow:auto;margin-top:10px;max-height:68vh"><table style="width:100%;font-size:13px;border-collapse:collapse"><tr style="text-align:left;position:sticky;top:0;background:#11110f;z-index:1"><th>#</th>' +
    th +
    '</tr>' +
    rows
      .map((x, i) => {
        const o = AV.open === x.name;
        AV.view[i] = x.name;
        const tr =
          '<tr style="border-top:1px solid var(--line);cursor:pointer;' +
          (x.status === 'nofaol'
            ? 'background:rgba(255,107,122,.08)'
            : x.status === 'sust'
              ? 'background:rgba(232,184,75,.06)'
              : '') +
          '" data-act="avTog(' +
          i +
          ')">' +
          '<td class="dim">' +
          (i + 1) +
          '</td><td style="white-space:nowrap">' +
          esc(x.name) +
          (x.tg ? ' <span title="Telegram bog‘langan">✈</span>' : '') +
          (!x.inRoster && d.roster ? ' <span class="dim" title="Ro‘yxatda yo‘q">∉</span>' : '') +
          (x.one ? ' <span title="Bitta so‘zli ism — ro‘yxatdagi talabaga birlashtirib bo‘lmadi">⚠</span>' : '') +
          (x.variants && x.variants.length
            ? ' <span class="dim" title="' + esc(x.variants.join(' · ')) + '">+' + x.variants.length + '</span>'
            : '') +
          '</td>' +
          '<td>' +
          esc(x.team || '') +
          '</td><td>' +
          avBadge(x.status) +
          '</td><td>' +
          x.att +
          '/' +
          x.total +
          (x.rate != null ? ' <span class="dim">(' + x.rate + '%)</span>' : '') +
          '</td><td>' +
          x.missed +
          '</td>' +
          '<td>' +
          avN(x.semAvg) +
          (x.est ? '<span class="dim" title="Arxivdan taxminiy">*</span>' : '') +
          '</td><td>' +
          x.semSum +
          '</td><td>' +
          (x.mvp || '') +
          '</td><td><b>' +
          x.lp +
          '</b></td>' +
          '<td>' +
          x.actDays +
          '</td><td>' +
          x.n +
          '</td><td>' +
          x.ok +
          '</td><td>' +
          (x.acc == null ? '—' : x.acc + '%') +
          '</td><td>' +
          x.xp +
          '</td><td>' +
          (x.quizN ? x.quizOk + '/' + x.quizN : '') +
          '</td><td>' +
          (x.contests || '') +
          '</td><td>' +
          (x.duels || '') +
          '</td>' +
          '<td>' +
          (x.ex ? '<span style="color:var(--bad)">' + x.ex + '</span>' : '') +
          '</td><td style="white-space:nowrap">' +
          esc(x.last || '—') +
          (x.idle != null ? ' <span class="dim">(' + x.idle + ' kun)</span>' : '') +
          '</td><td class="dim" style="font-size:12px">' +
          esc((x.why || []).join(', ')) +
          '</td></tr>';
        if (!o) return tr;
        const sem = d.sessions
          .filter(s => s.counted)
          .map(s => {
            const m = (x.sem || []).find(z => z.d === s.d);
            return (
              '<span class="tchip" style="margin:2px">' +
              esc(s.d.slice(5)) +
              ': ' +
              (m ? (m.score == null ? '✓' : '<b>' + m.score + '</b>') : '<span style="color:var(--bad)">✗</span>') +
              '</span>'
            );
          })
          .join('');
        return (
          tr +
          '<tr><td></td><td colspan="' +
          AV_COLS.length +
          '" style="padding:6px 0 10px"><div style="font-size:12px">' +
          sem +
          '</div>' +
          (x.variants && x.variants.length
            ? '<div class="dim" style="font-size:12px">Variantlar: ' + x.variants.map(esc).join(' · ') + '</div>'
            : '') +
          (x.alsoIn && x.alsoIn.length
            ? '<div class="dim" style="font-size:12px">Boshqa guruhda ham bor: ' +
              x.alsoIn.map(esc).join(', ') +
              '</div>'
            : '') +
          '</td></tr>'
        );
      })
      .join('') +
    '</table>' +
    (rows.length ? '' : '<div class="dim" style="padding:10px">Mos talaba yo‘q.</div>') +
    '</div></div>';
  el.innerHTML = h;
}

async function avRebuild(write, btn) {
  if (btn) btn.disabled = true;
  let r;
  try {
    r = await adm({ a: 'liga.rebuild', gr: AV.gr, dry: !write }, false, 60000);
  } catch (e) {
    r = null;
  }
  if (btn) btn.disabled = false;
  if (!r || !r.ok) {
    AV.reb = '<span style="color:var(--bad)">Xatolik' + (r && r.err ? ': ' + esc(r.err) : '') + '</span>';
    return avPaint();
  }
  const df = Object.entries(r.diff || {})
    .sort((a, b) => b[1].new - a[1].new)
    .map(([k, v]) => esc(k) + ': ' + v.old + ' → <b>' + v.new + '</b> (' + (v.delta >= 0 ? '+' : '') + v.delta + ')')
    .join('<br>');
  if (write) {
    AV.reb = '✅ Yozildi. Zaxira: ' + esc(r.backup || '') + '<br>' + df;
    avPaint();
    return avLoad();
  }
  AV.reb =
    '<div>' +
    df +
    '</div><div class="dim" style="font-size:12px">Seminarlar: ' +
    (r.sessions || []).map(s => esc(s.d) + ' (' + s.rooms.map(esc).join('+') + ')').join(', ') +
    '</div>';
  avPaint();
  const ok =
    typeof uiConfirm === 'function'
      ? await uiConfirm('Ligani tiklash — ' + AV.gr, df + '<br><br>Eski qiymat zaxiraga saqlanadi.', 'Yozish')
      : await xConfirm('Ligani yangi qiymatlar bilan yozasizmi?');
  if (ok) avRebuild(1);
}

async function avInactive() {
  let r;
  try {
    r = await adm({ a: 'act.inactive', gr: AV.gr });
  } catch (e) {
    r = null;
  }
  if (!r || !r.ok) return alert('Xatolik');
  const txt =
    'Faol emas talabalar — ' +
    AV.gr +
    ' (' +
    r.list.length +
    ')\n' +
    r.list
      .map((x, i) => i + 1 + '. ' + x.name + (x.team ? ' (' + x.team + ')' : '') + ' — ' + x.why.join(', '))
      .join('\n');
  try {
    await navigator.clipboard.writeText(txt);
    alert('Nusxa olindi: ' + r.list.length + ' ta talaba');
  } catch (e) {
    xPrompt('Nusxa oling:', txt, { ok: 'Yopish' });
  }
}

function avExport() {
  const d = AV.data;
  if (!d) return;
  const ses = d.sessions.filter(s => s.counted);
  const head = [
    'Ism',
    'Jamoa',
    'Ro‘yxatda',
    'Holat',
    'Sabab',
    'Qatnashdi',
    'Jami seminar',
    'Qatnashish %',
    'Qoldirdi',
    'Seminar o‘rtacha (100)',
    'Seminar Σ',
    'Eng yaxshi ishtirokchi',
    'Shaxsiy liga',
    'Faol kunlar',
    'Javoblar',
    'To‘g‘ri',
    'Aniqlik %',
    'XP (mashq)',
    'Bot quiz javob',
    'Bot quiz to‘g‘ri',
    'Musobaqa',
    'Duel',
    'Chiqishlar',
    'Oxirgi faollik',
    'Faolliksiz kun',
    'Ism variantlari',
  ].concat(ses.map(s => s.d));
  const rows = [head].concat(
    avRows().map(x =>
      [
        x.name,
        x.team,
        x.inRoster ? 'ha' : '',
        x.status,
        (x.why || []).join(', '),
        x.att,
        x.total,
        x.rate == null ? '' : x.rate,
        x.missed,
        x.semAvg == null ? '' : x.semAvg,
        x.semSum,
        x.mvp,
        x.lp,
        x.actDays,
        x.n,
        x.ok,
        x.acc == null ? '' : x.acc,
        x.xp,
        x.quizN,
        x.quizOk,
        x.contests,
        x.duels,
        x.ex,
        x.last,
        x.idle == null ? '' : x.idle,
        (x.variants || []).join(' · '),
      ].concat(
        ses.map(s => {
          const m = (x.sem || []).find(z => z.d === s.d);
          return m ? (m.score == null ? '✓' : m.score) : '✗';
        }),
      ),
    ),
  );
  const name = 'DOYSE_faollik_' + AV.gr + '_' + new Date().toISOString().slice(0, 10);
  let blob, ext;
  if (typeof window.xlsx === 'function') {
    blob = window.xlsx(rows);
    ext = '.xlsx';
  } else {
    blob = new Blob(
      [
        '﻿' +
          rows
            .map(r =>
              r
                .map(v => {
                  const s = String(v ?? '');
                  return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
                })
                .join(';'),
            )
            .join('\r\n'),
      ],
      { type: 'text/csv;charset=utf-8' },
    );
    ext = '.csv';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name + ext;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 2000);
}
/* 17.11 CSP: data-act uchun nomli funksiyalar (act.js) */
function avQ(v) {
  AV.q = v;
  clearTimeout(window._avq);
  window._avq = setTimeout(avPaint, 250);
}
function avRos(on) {
  avSet('ros', on ? 1 : 0);
}
function avDet(el) {
  AV.det = el.open;
}
