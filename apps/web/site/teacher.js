/* Doyse v16 — shtab «🧑‍🏫 O‘qituvchi»: 📅 Davomat jurnali (Excel), 🪪 Talaba kartasi, 📋 Kunlik hisobot (ko‘rish / botga yuborish).
   shtab.html globallari: $, esc, adm, GROUPS (+ leads.js dagi window.xlsx bo‘lsa — .xlsx, aks holda CSV).
   Server: att.journal, stud.find, stud.card, teacher.daily (src/teacher.mjs).
   Ulash: <div id="tch"></div> + renderTeacher($('tch')) (yoki alohida: renderAttendance(el), renderStudCard(el), renderTReport(el)). */
const TV = {
  tab: 'att',
  el: null,
  gr: null,
  from: '',
  to: '',
  jr: null,
  busy: 0,
  q: '',
  found: null,
  card: null,
  cardBusy: 0,
  rep: null,
  repDay: '',
};
const tvInp = 'padding:8px;border-radius:10px;background:var(--glass);color:inherit;border:1px solid var(--line)';
const tvN = v => (v == null ? '—' : v);
const tvD = d => (d ? d.slice(8, 10) + '.' + d.slice(5, 7) : '');
const tvT = t => {
  if (!t) return '';
  return new Date(t + 18e6).toISOString().slice(0, 16).replace('T', ' ');
};
const tvSum = n => String(n || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

async function renderTeacher(el, tab) {
  TV.el = el || TV.el || $('tch');
  if (tab) TV.tab = tab;
  if (!TV.gr || !GROUPS.includes(TV.gr)) TV.gr = GROUPS[0];
  tvPaint();
  if (TV.tab === 'att' && !TV.jr) tvJournal();
  if (TV.tab === 'rep' && !TV.rep) tvReport();
}
function renderAttendance(el) {
  return renderTeacher(el, 'att');
}
function renderStudCard(el) {
  return renderTeacher(el, 'card');
}
function renderTReport(el) {
  return renderTeacher(el, 'rep');
}
function tvTab(t) {
  TV.tab = t;
  renderTeacher(TV.el);
}

function tvPaint() {
  const el = TV.el;
  if (!el) return;
  const tabs = [
    ['att', '📅 Davomat jurnali'],
    ['card', '🪪 Talaba kartasi'],
    ['rep', '📋 Kunlik hisobot'],
  ];
  let h =
    '<div class="glass card"><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">' +
    tabs
      .map(
        ([k, t]) =>
          '<div class="pill' + (TV.tab === k ? ' on' : '') + '" data-act="tvTab(\'' + k + '\')">' + t + '</div>',
      )
      .join('') +
    '</div>';
  h += TV.tab === 'att' ? tvAttHTML() : TV.tab === 'card' ? tvCardHTML() : tvRepHTML();
  el.innerHTML = h + '</div>';
}

/* ---------- 📅 davomat jurnali ---------- */
function tvSet(k, v) {
  TV[k] = v;
  if (['gr', 'from', 'to'].includes(k)) {
    TV.jr = null;
    tvJournal();
  } else tvPaint();
}
async function tvJournal() {
  TV.busy = 1;
  tvPaint();
  let r;
  try {
    r = await adm({ a: 'att.journal', gr: TV.gr, from: TV.from || undefined, to: TV.to || undefined }, false, 60000);
  } catch (e) {
    r = null;
  }
  TV.busy = 0;
  TV.jr = r && r.ok ? r : { err: (r && r.err) || 'aloqa' };
  tvPaint();
}
function tvCell(c) {
  if (!c.p) return '<span style="color:var(--bad)">—</span>';
  return c.s == null ? '✓' : '<b>' + c.s + '</b>';
}
function tvAttHTML() {
  const d = TV.jr;
  let h =
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h2 style="margin:0">📅 Davomat jurnali</h2><div style="display:flex;gap:6px;flex-wrap:wrap">' +
    GROUPS.map(
      g =>
        '<div class="pill' +
        (g === TV.gr ? ' on' : '') +
        "\" data-act=\"tvSet('gr','" +
        esc(g) +
        '\')">' +
        esc(g) +
        '</div>',
    ).join('') +
    '</div></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0">' +
    '<label class="dim" style="font-size:13px">dan <input type="date" value="' +
    esc(TV.from) +
    '" data-act-ch="tvSet(\'from\',this.value)" style="' +
    tvInp +
    '"></label>' +
    '<label class="dim" style="font-size:13px">gacha <input type="date" value="' +
    esc(TV.to) +
    '" data-act-ch="tvSet(\'to\',this.value)" style="' +
    tvInp +
    '"></label>' +
    '<button class="pill" data-act="tvJournal()"' +
    (TV.busy ? ' disabled' : '') +
    '>⟳ Yangilash</button>' +
    '<button class="pill" data-act="tvAttXlsx()"' +
    (d && d.ok ? '' : ' disabled') +
    '>⬇ Excel</button></div>';
  if (TV.busy && !(d && d.ok)) return h + '<div class="dim">Hisoblanmoqda… (arxiv + jurnal)</div>';
  if (!d) return h;
  if (!d.ok)
    return (
      h + '<div>Xatolik: ' + esc(d.err) + ' <button class="pill" data-act="tvJournal()">Qayta urinish</button></div>'
    );
  h +=
    '<div class="dim" style="font-size:13px;margin-bottom:6px">Seminarlar: <b>' +
    d.dates.length +
    '</b> · talabalar: <b>' +
    d.rows.length +
    '</b>' +
    (d.roster ? ' (ro‘yxat tartibida)' : ' (ro‘yxat kiritilmagan — alifbo tartibida)') +
    ' · <b>raqam</b> — qatnashdi, seminar balli (100 ballik) · ✓ — qatnashdi (ball yo‘q) · <span style="color:var(--bad)">—</span> — kelmadi' +
    (TV.busy ? ' · ⟳ …' : '') +
    '</div>';
  if (!d.dates.length) return h + '<div class="dim">Bu oraliqda seminar yo‘q.</div>';
  const avg = i => {
    const L = d.rows.map(r => r.cells[i]).filter(c => c.p);
    return L.length + '/' + d.rows.length;
  };
  h +=
    '<div style="overflow:auto;max-height:68vh"><table style="border-collapse:collapse;font-size:13px;min-width:100%"><tr style="position:sticky;top:0;background:#11110f;z-index:2">' +
    '<th style="padding:6px">#</th><th style="text-align:left;padding:6px;position:sticky;left:0;background:#11110f">Ism</th><th style="text-align:left">Jamoa</th>' +
    d.dates
      .map(
        x =>
          '<th title="' +
          esc(x.mnom) +
          '" style="padding:6px;white-space:nowrap">' +
          tvD(x.d) +
          (x.live ? ' 🔴' : '') +
          '</th>',
      )
      .join('') +
    '<th style="padding:6px">Qatnashdi</th><th>%</th><th>O‘rt. ball</th><th title="Ilovadan chiqishlar">⚠</th></tr>' +
    d.rows
      .map(
        r =>
          '<tr style="border-top:1px solid var(--line)"><td class="dim" style="text-align:center">' +
          r.i +
          '</td>' +
          '<td style="white-space:nowrap;position:sticky;left:0;background:#11110f;padding:4px 8px;cursor:pointer" title="Talaba kartasi" data-n="' +
          esc(r.name) +
          '" data-act="tvCardN(this.dataset.n)">' +
          esc(r.name) +
          (r.tg ? ' <span title="Telegram">✈</span>' : '') +
          '</td>' +
          '<td class="dim">' +
          esc(r.team) +
          '</td>' +
          r.cells
            .map(
              c =>
                '<td style="text-align:center;padding:4px 6px' +
                (c.p ? '' : ';background:rgba(255,107,122,.06)') +
                '">' +
                tvCell(c) +
                '</td>',
            )
            .join('') +
          '<td style="text-align:center">' +
          r.att +
          '/' +
          r.total +
          '</td><td style="text-align:center">' +
          tvN(r.rate) +
          (r.rate != null ? '%' : '') +
          '</td><td style="text-align:center"><b>' +
          tvN(r.avg) +
          '</b></td><td style="text-align:center">' +
          (r.ex ? '<span style="color:var(--bad)">' + r.ex + '</span>' : '') +
          '</td></tr>',
      )
      .join('') +
    '<tr style="border-top:2px solid var(--line)"><td></td><td class="dim" style="position:sticky;left:0;background:#11110f;padding:4px 8px">Qatnashdi</td><td></td>' +
    d.dates.map((x, i) => '<td class="dim" style="text-align:center">' + avg(i) + '</td>').join('') +
    '<td colspan="4"></td></tr>' +
    '</table></div>';
  if (d.extra && d.extra.length)
    h +=
      '<div class="dim" style="font-size:12px;margin-top:8px">Ro‘yxatda yo‘q, lekin seminarga kirgan: ' +
      d.extra.map(x => esc(x.name) + ' (' + x.dates.map(tvD).join(', ') + ')').join('; ') +
      '</div>';
  if (d.guests && d.guests.length)
    h +=
      '<div class="dim" style="font-size:12px">Boshqa guruhdan mehmonlar: ' +
      d.guests.map(g => esc(g.name) + ' (' + esc(g.gr) + ')').join(', ') +
      '</div>';
  return h;
}
function tvDownload(rows, name) {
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
function tvAttXlsx() {
  const d = TV.jr;
  if (!d || !d.ok) return;
  const rows = [
    ['Doyse · davomat jurnali · ' + d.gr + (d.from || d.to ? ' · ' + (d.from || '…') + ' — ' + (d.to || '…') : '')],
    ['Raqam — qatnashdi (seminar balli, 100 ballik); ✓ — qatnashdi (ball yo‘q); — — kelmadi'],
    ['#', 'Ism', 'Jamoa'].concat(
      d.dates.map(x => x.d),
      ['Qatnashdi', 'Jami seminar', 'Qatnashish %', 'O‘rtacha ball', 'Chiqishlar'],
    ),
    ['', '', 'Mavzu'].concat(d.dates.map(x => x.mnom || '')),
  ].concat(
    d.rows.map(r =>
      [r.i, r.name, r.team].concat(
        r.cells.map(c => (c.p ? (c.s == null ? '✓' : c.s) : '—')),
        [r.att, r.total, r.rate == null ? '' : r.rate, r.avg == null ? '' : r.avg, r.ex || 0],
      ),
    ),
  );
  tvDownload(rows, 'DOYSE_davomat_' + d.gr + '_' + new Date().toISOString().slice(0, 10));
}

/* ---------- 🪪 talaba kartasi ---------- */
async function tvFind() {
  const q = TV.q.trim();
  if (q.length < 2) {
    TV.found = null;
    return tvPaint();
  }
  let r;
  try {
    r = await adm({ a: 'stud.find', q });
  } catch (e) {
    r = null;
  }
  TV.found = r && r.ok ? r.list : [];
  tvPaint();
}
function tvOpenCard(gr, name, pk) {
  TV.tab = 'card';
  TV.card = null;
  TV.cardBusy = 1;
  tvPaint();
  adm({ a: 'stud.card', gr, name, pk: pk || undefined }, false, 60000)
    .catch(() => null)
    .then(r => {
      TV.cardBusy = 0;
      TV.card = r && r.ok ? r : { err: (r && r.err) || 'aloqa' };
      tvPaint();
    });
}
function tvCardHTML() {
  let h =
    '<h2 style="margin:0 0 8px">🪪 Talaba kartasi</h2><div style="display:flex;gap:8px;flex-wrap:wrap">' +
    '<input id="tvq" placeholder="Familiya yoki ism (kamida 2 harf)" value="' +
    esc(TV.q) +
    '" data-act-in="tvQ(this.value)" data-act-enter="tvFind()" style="flex:1;min-width:200px;' +
    tvInp +
    '"></div>';
  if (TV.found) {
    h += TV.found.length
      ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">' +
        TV.found
          .map(
            (x, i) =>
              '<span class="pill" data-i="' +
              i +
              '" data-act="tvPick(this.dataset.i)">' +
              esc(x.name) +
              ' <span class="dim">· ' +
              esc(x.gr) +
              '</span></span>',
          )
          .join('') +
        '</div>'
      : '<div class="dim" style="margin:8px 0">Topilmadi.</div>';
  }
  if (TV.cardBusy) return h + '<div class="dim">Yuklanmoqda…</div>';
  const c = TV.card;
  if (!c) return h;
  if (!c.ok)
    return (
      h +
      '<div style="margin-top:8px">' +
      (c.err === 'none' ? 'Bu guruhda bunday talaba topilmadi.' : 'Xatolik: ' + esc(c.err)) +
      '</div>'
    );
  const P = c.profile,
    S = c.sum,
    box = (t, b) =>
      '<div style="margin-top:12px"><div style="font-weight:800;margin-bottom:4px">' + t + '</div>' + b + '</div>';
  const st = { faol: '🟢 faol', sust: '🟡 sust', nofaol: '🔴 nofaol' }[P.status] || P.status;
  const pr = P.premium || {};
  h +=
    '<div style="margin-top:12px;padding:12px;border:1px solid var(--line);border-radius:14px">' +
    '<div style="font-size:20px;font-weight:900">' +
    esc(c.name) +
    '</div>' +
    '<div style="display:flex;gap:14px;flex-wrap:wrap;font-size:14px;margin-top:6px"><span>Guruh: <b>' +
    esc(c.gr) +
    '</b></span><span>Jamoa: <b>' +
    esc(P.team || '—') +
    '</b></span><span>' +
    st +
    '</span>' +
    '<span>Ro‘yxatda: ' +
    (P.inRoster ? 'ha' : '<span style="color:var(--bad)">yo‘q</span>') +
    '</span>' +
    '<span>Telegram: ' +
    (P.tg.length
      ? P.tg.map(u => '✈ ' + esc(u.ph || String(u.tg)) + (u.b ? ' 🚫' : '')).join(', ')
      : '<span class="dim">bog‘lanmagan</span>') +
    '</span>' +
    '<span>Premium: ' +
    (pr.free
      ? 'bepul guruh'
      : pr.on
        ? '✅ ' + (pr.trial ? 'sinov' : 'faol') + ' · ' + tvT(pr.until).slice(0, 10) + ' gacha'
        : pr.until
          ? 'tugagan (' + tvT(pr.until).slice(0, 10) + ')'
          : 'yo‘q') +
    '</span>' +
    '<span>Oxirgi faollik: ' +
    esc(P.last || '—') +
    (P.idle != null ? ' (' + P.idle + ' kun)' : '') +
    '</span></div>' +
    (P.why && P.why.length
      ? '<div class="dim" style="font-size:12px;margin-top:4px">' + esc(P.why.join(', ')) + '</div>'
      : '') +
    (P.variants && P.variants.length
      ? '<div class="dim" style="font-size:12px">Ism variantlari: ' + P.variants.map(esc).join(' · ') + '</div>'
      : '') +
    '</div>';
  h +=
    '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">' +
    [
      ['Qatnashdi', S.att + '/' + S.total + (S.rate != null ? ' (' + S.rate + '%)' : '')],
      ['Seminar o‘rt.', tvN(S.semAvg)],
      ['Shaxsiy liga', S.lp],
      ['Eng yaxshi ishtirokchi', S.mvp || 0],
      ['Mashq', c.practice.ok + '/' + c.practice.n + ' · ' + c.practice.days + ' kun'],
      ['XP', c.practice.xp],
      ['Bot quiz', c.quiz.ok + '/' + c.quiz.n],
      ['Musobaqa', c.contests.length],
      ['Duel', c.duels || 0],
      ['Xatolar', (c.mistakes.practice || 0) + ' mashq · ' + (c.mistakes.quiz || 0) + ' quiz'],
      ['Chiqishlar', S.ex || 0],
    ]
      .map(
        ([k, v]) =>
          '<div style="padding:8px 12px;border:1px solid var(--line);border-radius:12px;min-width:90px"><div class="dim" style="font-size:11px">' +
          k +
          '</div><div style="font-weight:900">' +
          esc(String(v)) +
          '</div></div>',
      )
      .join('') +
    '</div>';
  h += box(
    '📚 Seminarlar (' + c.seminars.filter(s => s.p).length + '/' + c.seminars.filter(s => s.counted).length + ')',
    c.seminars.length
      ? '<div style="overflow:auto"><table style="font-size:13px;border-collapse:collapse;width:100%"><tr class="dim" style="text-align:left"><th>Sana</th><th>Mavzu</th><th>Qatnashdi</th><th>Ball</th><th>Jamoa</th><th>Chiqish</th></tr>' +
          c.seminars
            .slice()
            .reverse()
            .map(
              s =>
                '<tr style="border-top:1px solid var(--line)' +
                (s.counted ? '' : ';opacity:.5') +
                '"><td>' +
                esc(s.d) +
                '</td><td>' +
                esc(s.mnom || s.mid || '') +
                '</td><td>' +
                (s.p ? '✓' : '<span style="color:var(--bad)">—</span>') +
                '</td><td><b>' +
                tvN(s.score) +
                '</b>' +
                (s.est ? '<span class="dim">*</span>' : '') +
                '</td><td>' +
                esc(s.team || '') +
                '</td><td>' +
                (s.ex ? '<span style="color:var(--bad)">' + s.ex + '</span>' : '') +
                '</td></tr>',
            )
            .join('') +
          '</table></div>'
      : '<div class="dim">Seminar yo‘q.</div>',
  );
  h += box(
    '🎯 Mustaqil mashq (oxirgi kunlar)',
    c.practice.recent.length
      ? '<div style="display:flex;gap:4px;flex-wrap:wrap">' +
          c.practice.recent
            .map(a => '<span class="tchip" style="margin:0">' + tvD(a.day) + ': ' + a.ok + '/' + a.n + '</span>')
            .join('') +
          '</div>'
      : '<div class="dim">Faollik yo‘q.</div>',
  );
  if (c.contests.length)
    h += box(
      '🏆 Musobaqalar',
      c.contests
        .map(
          x =>
            '<span class="tchip">' +
            esc(x.d) +
            ': <b>' +
            x.score +
            '</b>' +
            (x.done ? '' : ' (tugatmagan)') +
            '</span>',
        )
        .join(''),
    );
  if (c.hw && c.hw.on)
    h += box(
      '📝 Uy vazifasi (' + c.hw.n + ')',
      c.hw.n
        ? c.hw.list.map(x => '<span class="tchip">' + esc(x.d || tvT(x.ts).slice(0, 10) || x.k) + ' ✓</span>').join('')
        : '<div class="dim">Bajarilmagan.</div>',
    );
  if (c.cheats.length)
    h += box(
      '⚠ Halollik',
      c.cheats
        .map(
          x => '<span class="tchip" style="color:var(--bad)">' + esc(x.src) + ' ' + esc(x.d) + ': ' + x.n + '×</span>',
        )
        .join(''),
    );
  h += box(
    '💳 To‘lovlar',
    P.pays.length
      ? '<table style="font-size:13px;border-collapse:collapse"><tr class="dim" style="text-align:left"><th>Sana</th><th>Usul</th><th>Summa</th><th>Kun</th><th>Holat</th></tr>' +
          P.pays
            .map(
              p =>
                '<tr style="border-top:1px solid var(--line)"><td>' +
                tvT(p.ts) +
                '</td><td>' +
                esc(p.method) +
                '</td><td>' +
                tvSum(p.amount) +
                '</td><td>' +
                p.days +
                '</td><td>' +
                esc(p.status) +
                '</td></tr>',
            )
            .join('') +
          '</table>'
      : '<div class="dim">To‘lov yo‘q.</div>',
  );
  return h;
}

/* ---------- 📋 kunlik hisobot ---------- */
async function tvReport(send) {
  if (send && !(await xConfirm('Hisobot hozir barcha o‘qituvchilarga botda yuborilsinmi?'))) return;
  TV.rep = { busy: 1 };
  tvPaint();
  let r;
  try {
    r = await adm({ a: 'teacher.daily', day: TV.repDay || undefined, send: send ? 1 : 0 }, false, 60000);
  } catch (e) {
    r = null;
  }
  if (send) {
    alert(r && r.ok ? 'Yuborildi: ' + (r.sent || 0) + ' xabar' : 'Yuborilmadi: ' + ((r && r.err) || 'aloqa'));
    return tvReport();
  }
  TV.rep = r && r.ok ? r : { err: (r && r.err) || 'aloqa' };
  tvPaint();
}
function tvRepHTML() {
  const R = TV.rep;
  const h =
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h2 style="margin:0">📋 Kunlik hisobot</h2><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
    '<input type="date" value="' +
    esc(TV.repDay) +
    '" data-act-ch="tvDay(this.value)" style="' +
    tvInp +
    '">' +
    '<button class="pill" data-act="tvReport()">⟳</button><button class="pill" data-act="tvReport(1)">📨 Botga yuborish</button></div></div>' +
    '<div class="dim" style="font-size:12px;margin:6px 0">Bot har kuni 21:00 da o‘qituvchilarga avtomatik yuboradi (kuniga bir marta).</div>';
  if (!R || R.busy) return h + '<div class="dim">Hisoblanmoqda…</div>';
  if (R.err) return h + '<div>Xatolik: ' + esc(R.err) + '</div>';
  return (
    h +
    R.msgs
      .map(
        m =>
          '<div style="white-space:pre-wrap;padding:12px;border:1px solid var(--line);border-radius:14px;margin-top:8px;font-size:14px;line-height:1.5">' +
          m.replace(/<(?!\/?(b|i|code)>)/g, '&lt;') +
          '</div>',
      )
      .join('')
  );
}
/* 17.11 CSP: data-act uchun nomli funksiyalar (act.js) */
function tvCardN(n) {
  tvOpenCard(TV.gr, n);
}
function tvQ(v) {
  TV.q = v;
  clearTimeout(window._tvq);
  window._tvq = setTimeout(tvFind, 300);
}
function tvPick(i) {
  const x = TV.found[i];
  tvOpenCard(x.gr, x.name, x.pk);
}
function tvDay(v) {
  TV.repDay = v;
  tvReport();
}
