/* DOYSE v16 — shtab «📚 O‘quv»: uyga vazifalar (kim bajardi / kim yo‘q), nazorat sanalari, quiz savollari muharriri.
   shtab.html globallari: $, esc, adm, GROUPS. Server: src/learn.mjs (hw.list, hw.make, nz.get, nz.set, qz.list, qz.check, qz.save, qz.del, qz.reset).
   Kirish nuqtasi: renderLearn(el). */
const LT = {
  el: null,
  sec: 'hw',
  gr: null,
  hw: null,
  nz: null,
  qz: { q: '', t: '', only: '', page: 0, data: null },
  ed: null,
};
const LT_TOP = Array.from({ length: 15 }, (_, i) => 'm' + String(i + 1).padStart(2, '0'));
const ltInp =
  'padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.04);color:inherit;font:inherit';
const ltD = ts => {
  const d = new Date(ts);
  return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0');
};

async function renderLearn(el) {
  LT.el = el || LT.el || $('learn');
  if (!LT.el) return;
  if (!LT.gr || !GROUPS.includes(LT.gr)) LT.gr = GROUPS[0];
  ltPaint();
  ltLoad();
}
function ltSec(s) {
  LT.sec = s;
  LT.ed = null;
  ltPaint();
  ltLoad();
}
function ltGr(g) {
  LT.gr = g;
  ltPaint();
  ltLoad();
}
async function ltLoad() {
  try {
    if (LT.sec === 'hw') {
      LT.hw = null;
      const r = await adm({ a: 'hw.list', gr: LT.gr, limit: 8 }, false, 30000);
      LT.hw = r && r.ok ? r : { err: (r && r.err) || 'srv' };
    } else if (LT.sec === 'nz') {
      LT.nz = null;
      const r = await adm({ a: 'nz.get', gr: LT.gr });
      LT.nz = r && r.ok ? r.items.slice() : [];
    } else if (LT.sec === 'qz') return ltQzLoad();
  } catch (e) {}
  ltPaint();
}
function ltPaint() {
  const el = LT.el;
  if (!el) return;
  const tabs = [
    ['hw', '📚 Uyga vazifa'],
    ['nz', '📅 Nazorat'],
    ['qz', '✏️ Savollar muharriri'],
  ]
    .map(
      ([k, t]) =>
        '<div class="pill' + (LT.sec === k ? ' on' : '') + '" data-act="ltSec(\'' + k + '\')">' + t + '</div>',
    )
    .join('');
  const grs =
    LT.sec === 'qz'
      ? ''
      : '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
        GROUPS.map(
          g =>
            '<div class="pill' +
            (g === LT.gr ? ' on' : '') +
            '" data-act="ltGr(\'' +
            esc(g) +
            '\')">' +
            esc(g) +
            '</div>',
        ).join('') +
        '</div>';
  let body = '';
  if (LT.sec === 'hw') body = ltHwHtml();
  else if (LT.sec === 'nz') body = ltNzHtml();
  else body = LT.ed ? ltEdHtml() : ltQzHtml();
  el.innerHTML =
    '<div class="glass card"><div style="display:flex;gap:6px;flex-wrap:wrap">' +
    tabs +
    '</div>' +
    grs +
    '</div>' +
    body;
  if (LT.sec === 'qz' && LT.ed) {
    ltEdCnt('edQ', 250);
    ltEdCnt('edE', 190);
    [0, 1, 2, 3].forEach(i => {
      ltEdCnt('edO' + i, 90);
    });
  }
}

/* ---------- uyga vazifa ---------- */
function ltHwHtml() {
  const d = LT.hw;
  if (!d) return '<div class="glass card dim">Yuklanmoqda…</div>';
  if (d.err)
    return (
      '<div class="glass card">Xatolik: ' +
      esc(d.err) +
      ' <button class="pill" data-act="ltLoad()">Qayta</button></div>'
    );
  const head =
    '<div class="glass card"><h2 style="margin:0 0 4px">📚 Uyga vazifa — ' +
    esc(d.gr) +
    '</h2><div class="dim" style="font-size:13px;line-height:1.5">Har seminar yakunlangach har talabaga avtomatik 10 savol: seminardagi o‘z xatolari (≤ 6) + mavzu bo‘yicha quiz savollari. Muddat — 7 kun yoki keyingi seminar. Bajarganga shaxsiy ligada +5 ball. Botdagi talabalarga xabar boradi.</div></div>';
  if (!d.list.length)
    return (
      head +
      '<div class="glass card dim">Bu guruhda hali vazifa berilmagan. Seminar yakunlangach paydo bo‘ladi (yoki Arxiv → seminar id bilan «hw.make»).</div>'
    );
  return (
    head +
    d.list
      .map((h, i) => {
        const pct = h.n ? Math.round((h.nd * 100) / h.n) : 0;
        return (
          '<div class="glass card"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px"><div><b>' +
          esc(h.mnom || h.mid) +
          '</b><div class="dim" style="font-size:12.5px">Seminar: ' +
          esc(h.d || '') +
          ' · muddat: ' +
          ltD(h.due) +
          (h.open ? ' · ochiq' : ' · yopilgan') +
          '</div></div><div style="font-size:20px;font-weight:900">' +
          h.nd +
          ' / ' +
          h.n +
          ' <span class="dim" style="font-size:13px">(' +
          pct +
          '%)</span></div></div>' +
          '<details' +
          (i === 0 ? ' open' : '') +
          ' style="margin-top:8px"><summary style="cursor:pointer;font-weight:800">Ro‘yxat — ✅ bajardi ' +
          h.nd +
          ' · ⬜ bajarmadi ' +
          (h.n - h.nd) +
          '</summary><table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:6px"><tr class="dim" style="text-align:left"><th>Talaba</th><th>Holat</th><th>To‘g‘ri</th><th>Seminar xatolari</th><th>Bot</th></tr>' +
          h.rows
            .map(
              r =>
                '<tr style="border-top:1px solid rgba(255,255,255,.07)"><td style="padding:5px 4px">' +
                esc(r.name) +
                '</td><td>' +
                (r.done
                  ? '<span style="color:var(--ok,#3ddc97);font-weight:800">✅ bajardi</span> <span class="dim">' +
                    ltD(r.ts) +
                    '</span>'
                  : r.k
                    ? '⏳ ' + r.k + '/' + r.n
                    : '<span style="color:#ff6b7a;font-weight:800">⬜ boshlamagan</span>') +
                '</td><td>' +
                (r.ok == null ? '—' : r.ok + '/' + r.n) +
                '</td><td>' +
                (r.w || 0) +
                '</td><td>' +
                (r.tg ? '✓' : '<span class="dim" title="Botda ro‘yxatdan o‘tmagan — xabar bormaydi">—</span>') +
                '</td></tr>',
            )
            .join('') +
          '</table></details></div>'
        );
      })
      .join('')
  );
}

/* ---------- nazorat sanalari ---------- */
function ltNzHtml() {
  const L = LT.nz;
  if (!L) return '<div class="glass card dim">Yuklanmoqda…</div>';
  return (
    '<div class="glass card"><h2 style="margin:0 0 4px">📅 Nazorat sanalari — ' +
    esc(LT.gr) +
    '</h2><div class="dim" style="font-size:13px;line-height:1.5">Talabalar Mini App’da ortga sanoqni ko‘radi. Oxirgi 7 kunda — kunlik sinov imtihoni (20 savol, 25 daqiqa) va zaif mavzular rejasi. Bot 7, 3 va 1 kun qolganda 09:00 da eslatadi.</div>' +
    L.map(
      (x, i) =>
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><input id="nzN' +
        i +
        '" value="' +
        esc(x.name) +
        '" placeholder="Nomi (masalan Oraliq nazorat)" maxlength="60" style="' +
        ltInp +
        ';flex:2;min-width:180px"><input id="nzD' +
        i +
        '" type="date" value="' +
        esc(x.date) +
        '" style="' +
        ltInp +
        '"><button class="pill" data-act="ltNzDel(' +
        i +
        ')">✕</button></div>',
    ).join('') +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn ghost" data-act="ltNzAdd()">+ Sana qo‘shish</button><button class="btn" data-act="ltNzSave()">Saqlash</button></div><div id="nzMsg" class="dim" style="margin-top:6px"></div></div>'
  );
}
function ltNzRead() {
  return LT.nz.map((x, i) => ({ name: ($('nzN' + i) || {}).value || '', date: ($('nzD' + i) || {}).value || '' }));
}
function ltNzAdd() {
  LT.nz = ltNzRead();
  LT.nz.push({ name: LT.nz.length ? 'Yakuniy nazorat' : 'Oraliq nazorat', date: '' });
  ltPaint();
}
function ltNzDel(i) {
  LT.nz = ltNzRead();
  LT.nz.splice(i, 1);
  ltPaint();
}
async function ltNzSave() {
  const items = ltNzRead().filter(x => x.name.trim() || x.date);
  if (items.some(x => !x.name.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(x.date))) {
    $('nzMsg').textContent = 'Har qatorda nom va sana bo‘lsin.';
    return;
  }
  let r;
  try {
    r = await adm({ a: 'nz.set', gr: LT.gr, items });
  } catch (e) {
    return;
  }
  if (r && r.ok) {
    LT.nz = r.items.slice();
    ltPaint();
    $('nzMsg').textContent = '✓ Saqlandi';
  } else $('nzMsg').textContent = 'Xatolik: ' + esc((r && r.err) || '');
}

/* ---------- savollar muharriri (QZ) ---------- */
async function ltQzLoad() {
  const f = LT.qz;
  let r;
  try {
    r = await adm(
      { a: 'qz.list', q: f.q, t: f.t, only: f.only, page: f.page, per: 30, del: f.only === 'del' ? 1 : 0 },
      false,
      20000,
    );
  } catch (e) {
    r = null;
  }
  f.data = r && r.ok ? r : { err: (r && r.err) || 'srv' };
  ltPaint();
}
function ltQzSet(k, v) {
  LT.qz[k] = v;
  if (k !== 'page') LT.qz.page = 0;
  clearTimeout(ltQzSet.t);
  ltQzSet.t = setTimeout(ltQzLoad, k === 'q' ? 350 : 0);
}
const LT_ST = { new: ['#3ddc97', 'yangi'], edit: ['#e8b84b', 'tahrirlangan'], del: ['#ff6b7a', 'yashirilgan'] };
function ltQzHtml() {
  const f = LT.qz,
    d = f.data;
  let h =
    '<div class="glass card"><h2 style="margin:0 0 4px">✏️ Quiz savollari muharriri</h2><div class="dim" style="font-size:13px;line-height:1.5">Bot quizlari, kunlik ish, uyga vazifa va sinov imtihoni banki. Tahrir asl savol ustiga yoziladi (istalgan payt «asliga qaytarish»). Qoidalar: quiz/QOIDALAR.md, MANBA.md — to‘g‘ri javob 1-variant, 4 variant ≈ teng uzunlikda, izoh «JK N-m. K-q.: …», manba «58:2».</div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><input placeholder="Qidirish (matn, variant, id)" value="' +
    esc(f.q) +
    '" data-act-in="ltQzSet(\'q\',this.value)" style="' +
    ltInp +
    ';flex:1;min-width:200px">' +
    '<select data-act-ch="ltQzSet(\'t\',this.value)" style="' +
    ltInp +
    '"><option value="">Barcha mavzular</option>' +
    LT_TOP.map(
      t =>
        '<option value="' +
        t +
        '"' +
        (f.t === t ? ' selected' : '') +
        '>' +
        t +
        (d && d.byT ? ' (' + (d.byT[t] || 0) + ')' : '') +
        '</option>',
    ).join('') +
    '</select>' +
    '<select data-act-ch="ltQzSet(\'only\',this.value)" style="' +
    ltInp +
    '"><option value="">Hammasi</option>' +
    Object.entries(LT_ST)
      .map(([k, v]) => '<option value="' + k + '"' + (f.only === k ? ' selected' : '') + '>' + v[1] + '</option>')
      .join('') +
    '</select>' +
    '<button class="btn" data-act="ltEd(null)">+ Yangi savol</button></div></div>';
  if (!d) return h + '<div class="glass card dim">Yuklanmoqda…</div>';
  if (d.err) return h + '<div class="glass card">Xatolik: ' + esc(d.err) + '</div>';
  h +=
    '<div class="dim" style="margin:4px 2px">Topildi: <b>' +
    d.total +
    '</b> · tahrirlangan: ' +
    d.nEd +
    ' · yangi: ' +
    d.nNew +
    '</div>';
  h += d.items
    .map(x => {
      const st = LT_ST[x.st];
      return (
        '<div class="glass card" style="padding:10px 12px"><div style="display:flex;justify-content:space-between;gap:8px"><div style="font-size:12px" class="dim">' +
        esc(x.id) +
        ' · ' +
        esc(x.t) +
        ' · qiyinlik ' +
        (x.l || 2) +
        (x.s ? ' · 📚 ' + esc(x.s) : '') +
        (st ? ' · <span style="color:' + st[0] + ';font-weight:800">' + st[1] + '</span>' : '') +
        '</div><div style="display:flex;gap:4px">' +
        (x.st === 'del'
          ? '<button class="pill" data-act="ltQzReset(\'' + esc(x.id) + '\')">Tiklash</button>'
          : '<button class="pill" data-act="ltEdId(\'' +
            esc(x.id) +
            '\')">Tahrirlash</button>' +
            (x.st === 'edit'
              ? '<button class="pill" data-act="ltQzReset(\'' + esc(x.id) + '\')">Asliga</button>'
              : '') +
            '<button class="pill" data-act="ltQzDel(\'' +
            esc(x.id) +
            '\')">✕</button>') +
        '</div></div>' +
        '<div style="font-weight:700;margin:4px 0">' +
        esc(x.q) +
        '</div><div style="font-size:13px">' +
        x.o
          .map(
            (o, i) =>
              '<div style="' +
              (i === 0 ? 'color:var(--ok,#3ddc97);font-weight:700' : '') +
              '">' +
              (i === 0 ? '✓ ' : '· ') +
              esc(o) +
              '</div>',
          )
          .join('') +
        '</div><div class="dim" style="font-size:12.5px;margin-top:4px">' +
        esc(x.e) +
        '</div></div>'
      );
    })
    .join('');
  const pages = Math.ceil(d.total / d.per);
  if (pages > 1)
    h +=
      '<div style="display:flex;gap:6px;justify-content:center;margin:8px 0"><button class="pill" ' +
      (f.page ? '' : 'disabled') +
      " data-act=\"ltQzSet('page'," +
      (f.page - 1) +
      ')">←</button><span class="dim">' +
      (f.page + 1) +
      ' / ' +
      pages +
      '</span><button class="pill" ' +
      (f.page + 1 < pages ? '' : 'disabled') +
      " data-act=\"ltQzSet('page'," +
      (f.page + 1) +
      ')">→</button></div>';
  return h;
}
function ltEdId(id) {
  const x = ((LT.qz.data && LT.qz.data.items) || []).find(q => q.id === id);
  if (x) ltEd(x);
}
function ltEd(x) {
  LT.ed = x
    ? { id: x.id, t: x.t, q: x.q, o: x.o.slice(0, 4), e: x.e, s: x.s || '', l: x.l || 2 }
    : { id: '', t: LT.qz.t || 'm01', q: '', o: ['', '', '', ''], e: '', s: '', l: 2 };
  LT.ed.errs = [];
  ltPaint();
}
function ltEdRead() {
  const e = LT.ed;
  e.t = $('edT').value;
  e.l = +$('edL').value;
  e.q = $('edQ').value;
  e.o = [0, 1, 2, 3].map(i => $('edO' + i).value);
  e.e = $('edE').value;
  e.s = $('edS').value;
  return e;
}
function ltEdHtml() {
  const e = LT.ed,
    cnt = (id, max) => '<span class="dim" style="font-size:11.5px" id="' + id + 'C"></span>';
  const ta = (id, v, max, rows, ph) =>
    '<textarea id="' +
    id +
    '" maxlength="' +
    (max + 40) +
    '" rows="' +
    rows +
    '" placeholder="' +
    ph +
    '" data-act-in="ltEdCnt(\'' +
    id +
    "'," +
    max +
    ')" style="' +
    ltInp +
    ';width:100%;box-sizing:border-box;resize:vertical">' +
    esc(v) +
    '</textarea>' +
    cnt(id);
  return (
    '<div class="glass card"><h2 style="margin:0 0 8px">' +
    (e.id ? 'Tahrirlash · ' + esc(e.id) : 'Yangi savol') +
    '</h2>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px"><label>Mavzu <select id="edT" style="' +
    ltInp +
    '">' +
    LT_TOP.map(t => '<option' + (t === e.t ? ' selected' : '') + '>' + t + '</option>').join('') +
    '</select></label><label>Qiyinlik <select id="edL" style="' +
    ltInp +
    '">' +
    [1, 2, 3]
      .map(
        l =>
          '<option value="' +
          l +
          '"' +
          (l === e.l ? ' selected' : '') +
          '>' +
          ['', 'oson', 'o‘rta', 'qiyin'][l] +
          '</option>',
      )
      .join('') +
    '</select></label></div>' +
    '<div style="font-weight:800;margin:6px 0 2px">Savol (≤ 250) — faqat faktlar, huquqiy asos yozilmaydi</div>' +
    ta('edQ', e.q, 250, 3, 'A. 17 yoshda … Qaysi …?') +
    [0, 1, 2, 3]
      .map(
        i =>
          '<div style="font-weight:800;margin:6px 0 2px;' +
          (i === 0 ? 'color:var(--ok,#3ddc97)' : '') +
          '">' +
          (i === 0 ? '✓ To‘g‘ri javob' : i + 1 + '-variant (noto‘g‘ri)') +
          ' (≤ 90)</div><input id="edO' +
          i +
          '" value="' +
          esc(e.o[i] || '') +
          '" maxlength="130" data-act-in="ltEdCnt(\'edO' +
          i +
          '\',90)" style="' +
          ltInp +
          ';width:100%;box-sizing:border-box">' +
          cnt('edO' + i),
      )
      .join('') +
    '<div style="font-weight:800;margin:6px 0 2px">Izoh (≤ 190): «JK N-m. K-q.: qoidaning mazmuni»</div>' +
    ta('edE', e.e, 190, 3, 'JK 17-m. 1-q.: …') +
    '<div style="font-weight:800;margin:6px 0 2px">Manba — savol tagida «📚 Manba: JK …» (javobni ochsa — bo‘sh qoldiring)</div><input id="edS" value="' +
    esc(e.s) +
    '" placeholder="58:2 · 17 · 25:3;58:2" style="' +
    ltInp +
    '">' +
    (e.errs && e.errs.length
      ? '<div style="margin-top:10px;color:#ff6b7a;font-size:13px;line-height:1.5">' +
        e.errs.map(x => '• ' + esc(x)).join('<br>') +
        '</div>'
      : '') +
    (e.okMsg ? '<div style="margin-top:10px;color:var(--ok,#3ddc97)">' + esc(e.okMsg) + '</div>' : '') +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn ghost" data-act="ltEdCheck()">Tekshirish</button><button class="btn" data-act="ltEdSave()">Saqlash</button><button class="btn ghost" data-act="ltEdClose()">Bekor qilish</button></div></div>'
  );
}
function ltEdCnt(id, max) {
  const v = $(id),
    c = $(id + 'C');
  if (v && c) {
    const n = v.value.trim().length;
    c.textContent = n + ' / ' + max;
    c.style.color = n > max ? '#ff6b7a' : '';
  }
}
async function ltEdCheck() {
  const e = ltEdRead();
  let r;
  try {
    r = await adm({ a: 'qz.check', ...e });
  } catch (x) {
    return;
  }
  e.errs = r.errs || [];
  e.okMsg = r.ok ? '✓ Format to‘g‘ri' : '';
  ltPaint();
}
async function ltEdSave() {
  const e = ltEdRead();
  let r;
  try {
    r = await adm({ a: 'qz.save', ...e });
  } catch (x) {
    return;
  }
  if (r && r.ok) {
    LT.ed = null;
    await ltQzLoad();
    return;
  }
  e.errs = (r && r.errs) || [(r && r.err) || 'xatolik'];
  e.okMsg = '';
  ltPaint();
}
async function ltQzDel(id) {
  if (!(await xConfirm('Savol ' + id + ' bankdan olib tashlansinmi? (asl savol — yashiriladi, keyin tiklash mumkin)')))
    return;
  try {
    await adm({ a: 'qz.del', id });
  } catch (e) {}
  ltQzLoad();
}
async function ltQzReset(id) {
  try {
    await adm({ a: 'qz.reset', id });
  } catch (e) {}
  ltQzLoad();
}
/* 17.11 CSP: data-act uchun nomli funksiya (act.js) */
function ltEdClose() {
  LT.ed = null;
  ltPaint();
}
