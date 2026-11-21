/* DOYSE shtab v21 (08.10 poll #20): 📣 Xabar (o'zimga sinov → N kishiga, takrorsiz), 📜 Amallar jurnali, 🛠 Shikoyatlar, telefonda pastki menyu.
   Server: src/shtab21.mjs (bc.*, al.list, qr.*). Faqat admin (seminarchi ustozga ko'rinmaydi). */
const S21 = { h: '', n: 0 };
const s21d = t => {
  const d = new Date(t);
  return (
    String(d.getDate()).padStart(2, '0') +
    '.' +
    String(d.getMonth() + 1).padStart(2, '0') +
    ' ' +
    String(d.getHours()).padStart(2, '0') +
    ':' +
    String(d.getMinutes()).padStart(2, '0')
  );
};
const s21e = s =>
  String(s == null ? '' : s).replace(
    /[<>&"']/g,
    c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[c],
  );

/* ---------- 📣 Ommaviy xabar ---------- */
function renderXab(el) {
  el.innerHTML =
    '<div class="glass card"><h2 style="margin:0 0 6px">📣 Ommaviy xabar</h2><div class="dim" style="font-size:13px;margin-bottom:12px">Avval «O‘zimga sinov» — xabar sizning botingizga keladi. Shundan keyingina «Yuborish» ochiladi. Bir xil matn qayta yuborilsa — faqat hali olmaganlarga boradi.</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px"><select id="bcAud" data-act-ch="bcCount()" style="font:inherit;padding:8px 10px;border-radius:10px"><option value="all">Barcha talabalar</option><option value="gr">Guruh…</option><option value="prem">Premium</option><option value="free">Premiumsiz</option><option value="inc">Ro‘yxatni tugatmaganlar</option></select>' +
    '<select id="bcGr" class="hide" data-act-ch="bcCount()" style="font:inherit;padding:8px 10px;border-radius:10px">' +
    GROUPS.map(g => '<option>' + s21e(g) + '</option>').join('') +
    '</select><span id="bcN" class="dim" style="align-self:center;font-size:13px"></span></div>' +
    '<textarea id="bcTx" rows="7" maxlength="3500" placeholder="Xabar matni…" style="width:100%;box-sizing:border-box;font:inherit;font-size:15px;line-height:1.5;padding:10px 12px;border-radius:12px;border:1px solid var(--line)" data-act-in="bcDirty()"></textarea>' +
    '<label style="display:flex;gap:8px;align-items:center;margin:8px 0;font-size:13.5px"><input type="checkbox" id="bcBtn" checked data-act-ch="bcDirty()"> «📲 DOYSE ni ochish» tugmasi (Mini App)</label>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" data-act="bcTest()">🧪 O‘zimga sinov</button><button class="btn" id="bcSend" disabled data-act="bcSend()">Yuborish</button></div>' +
    '<div id="bcMsg" style="font-size:13px;margin-top:10px;min-height:18px"></div></div><div class="glass card" id="bcHist"><div class="dim">Yuklanmoqda…</div></div>';
  bcCount();
  bcHist();
}
function bcBody() {
  const aud = $('bcAud').value;
  $('bcGr').classList.toggle('hide', aud !== 'gr');
  return {
    aud,
    gr: aud === 'gr' ? $('bcGr').value : '',
    text: $('bcTx').value.trim(),
    btn: $('bcBtn').checked ? '📲 DOYSE ni ochish' : '',
  };
}
function bcDirty() {
  S21.h = '';
  const b = $('bcSend');
  b.disabled = true;
  b.textContent = 'Yuborish';
}
async function bcCount() {
  const o = bcBody();
  bcDirty();
  $('bcN').textContent = '…';
  try {
    const r = await adm(Object.assign({ a: 'bc.count' }, o));
    if (r.ok) {
      S21.n = r.n;
      $('bcN').textContent = r.n + ' kishi' + (r.off ? ' (' + r.off + ' tasi takliflarni o‘chirgan)' : '');
    }
  } catch (e) {
    $('bcN').textContent = '';
  }
}
async function bcTest() {
  const o = bcBody();
  if (!o.text) return ($('bcMsg').textContent = 'Matn yozing.');
  $('bcMsg').textContent = 'Yuborilmoqda…';
  try {
    const r = await adm(Object.assign({ a: 'bc.test' }, o), true);
    if (!r.ok)
      return ($('bcMsg').textContent = 'Xato: ' + (r.err === 'noadmin' ? 'botga ulangan admin akkaunt yo‘q' : r.err));
    S21.h = r.h;
    const b = $('bcSend');
    b.disabled = false;
    b.textContent = S21.n + ' kishiga yuborish';
    $('bcMsg').innerHTML =
      '<span style="color:var(--ok)">✓ Sinov botingizga yuborildi. Ko‘rib chiqing, keyin «Yuborish».</span>';
  } catch (e) {
    $('bcMsg').textContent = 'Internet xatosi.';
  }
}
async function bcSend() {
  const o = bcBody();
  if (!S21.h) return;
  if (!(await xConfirm(S21.n + ' kishiga yuborilsinmi? (Avval olganlarga qayta bormaydi)'))) return;
  $('bcSend').disabled = true;
  $('bcMsg').textContent = 'Yuborilmoqda…';
  try {
    const r = await adm(Object.assign({ a: 'bc.send' }, o), true);
    if (!r.ok) {
      $('bcSend').disabled = false;
      return ($('bcMsg').textContent = 'Xato: ' + (r.err === 'notest' ? 'avval «O‘zimga sinov»' : r.err));
    }
    $('bcMsg').innerHTML =
      '<span style="color:var(--ok)">✓ ' +
      r.n +
      ' kishiga navbatga qo‘yildi' +
      (r.already ? ' · ' + r.already + ' kishi avval olgan' : '') +
      (r.skipped ? ' · ' + r.skipped + ' kishi takliflarni o‘chirgan' : '') +
      '</span>';
    bcDirty();
    bcHist();
  } catch (e) {
    $('bcSend').disabled = false;
    $('bcMsg').textContent = 'Internet xatosi.';
  }
}
async function bcHist() {
  const el = $('bcHist');
  if (!el) return;
  try {
    const r = await adm({ a: 'bc.list' });
    if (!r.ok) return;
    el.innerHTML =
      '<h3 style="margin:0 0 8px">Yuborilganlar</h3>' +
      (r.list.length
        ? r.list
            .map(
              x =>
                '<div style="border-top:1px solid var(--line);padding:8px 0;font-size:13px"><div class="dim">' +
                s21d(x.last || x.ts) +
                ' · ' +
                s21e(x.aud) +
                (x.gr ? ' ' + s21e(x.gr) : '') +
                ' · <b style="color:var(--ok)">' +
                x.sent +
                ' ta</b>' +
                (x.skipped ? ' · ' + x.skipped + ' o‘tkazildi' : '') +
                '</div><div style="white-space:pre-line;margin-top:4px">' +
                s21e(x.text) +
                '</div></div>',
            )
            .join('')
        : '<div class="dim">Hali yo‘q.</div>');
  } catch (e) {}
}

/* ---------- 📜 Amallar jurnali ---------- */
const AL_N = {
  'pay.approve': 'To‘lov tasdiqlandi (shtab)',
  'sub.grant': 'Premium kun berildi',
  'ses.approve': 'Kirish so‘rovi tasdiqlandi',
  'ses.reject': 'Kirish so‘rovi rad etildi',
  'ses.kick': 'Talaba chiqarildi',
  'tg.post': 'Guruh chatiga post',
  'qr.set': 'Shikoyat holati',
  'stud.merge': 'Talabalar birlashtirildi',
  'liga.set': 'Liga tahriri',
  'roster.apply': 'Ro‘yxat qo‘llandi',
  'tch.del': 'Ustoz o‘chirildi',
  'hw.make': 'Uyga vazifa',
  'nz.set': 'Nazorat sanasi',
  'plan.free': 'Guruh bepul/pullik',
  'groups.set': 'Guruhlar ro‘yxati',
  'pay.ok': 'To‘lov tasdiqlandi',
  'pay.no': 'To‘lov rad etildi',
  'ses.open': 'Lobbi ochildi',
  'ses.end': 'Seminar yakunlandi',
  'open.set': 'Mavzular ochildi',
  'teams.set': 'Jamoalar',
  'roster.set': 'Ro‘yxat',
  'liga.add': 'Liga tuzatish',
  'plan.set': 'Tarif',
  'sub.add': 'Premium kun qo‘shildi',
  'arch.del': 'Arxivdan o‘chirildi',
  'bc.send': 'Ommaviy xabar',
  'bc.test': 'Xabar sinovi',
  'qz.save': 'Savol tahriri',
  'qz.del': 'Savol o‘chirildi',
  'tch.save': 'Ustoz',
};
async function renderAmal(el, before) {
  if (!before)
    el.innerHTML =
      '<div class="glass card"><h2 style="margin:0 0 6px">📜 Amallar jurnali</h2><div class="dim" style="font-size:13px">Kim, qachon, nima qildi: to‘lov tasdig‘i, Premium, ro‘yxat, liga, savollar, xabarlar (shtab va bot).</div><div id="alL" style="margin-top:10px"><div class="dim">Yuklanmoqda…</div></div></div>';
  try {
    const r = await adm({ a: 'al.list', before: before || '' });
    if (!r.ok) return;
    const L = $('alL');
    if (!before) L.innerHTML = '';
    L.insertAdjacentHTML(
      'beforeend',
      r.list
        .map(
          x =>
            '<div style="display:flex;gap:10px;border-top:1px solid var(--line);padding:7px 0;font-size:13px"><span class="dim" style="white-space:nowrap">' +
            s21d(x.t) +
            '</span><span style="flex:1"><b>' +
            s21e(x.who) +
            '</b> · ' +
            s21e(AL_N[x.a] || x.a) +
            (x.ok ? '' : ' <span style="color:var(--bad)">(xato)</span>') +
            '<span class="dim"> ' +
            s21e(
              Object.entries(x.d || {})
                .map(([k, v]) => k + ': ' + v)
                .join(' · '),
            ) +
            '</span></span></div>',
        )
        .join('') || (before ? '' : '<div class="dim">Hali yozuv yo‘q.</div>'),
    );
    const old = $('alMore');
    if (old) old.remove();
    if (r.list.length >= 150)
      L.insertAdjacentHTML(
        'afterend',
        '<button class="btn ghost mt" id="alMore" data-act="amalMore(\'' +
          r.list[r.list.length - 1].k +
          '\')">Yana</button>',
      );
  } catch (e) {}
}

/* ---------- 🛠 Shikoyatlar ---------- */
let QR_ALL = 0;
async function renderShk(el) {
  el.innerHTML =
    '<div class="glass card"><div style="display:flex;align-items:center;gap:10px"><h2 style="margin:0;flex:1">🛠 Savol shikoyatlari</h2><label style="font-size:13px"><input type="checkbox" ' +
    (QR_ALL ? 'checked' : '') +
    ' data-act-ch="qrAll(this.checked)"> hal qilinganlar ham</label></div><div id="qrL" style="margin-top:10px"><div class="dim">Yuklanmoqda…</div></div></div>';
  try {
    const r = await adm({ a: 'qr.list', all: QR_ALL });
    if (!r.ok) return;
    s21Badge(r.open);
    $('qrL').innerHTML = r.list.length
      ? r.list
          .map(
            x =>
              '<div style="border-top:1px solid var(--line);padding:10px 0;font-size:13.5px' +
              (x.st === 'done' ? ';opacity:.55' : '') +
              '"><div class="dim" style="font-size:12px">' +
              s21d(x.t) +
              ' · ' +
              s21e(x.name) +
              ' (' +
              s21e(x.gr) +
              ')' +
              (x.mode ? ' · ' + s21e(x.mode) : '') +
              (x.id ? ' · <code>' + s21e(x.id) + '</code>' : '') +
              '</div>' +
              (x.q ? '<div style="margin:4px 0;font-style:italic">' + s21e(x.q) + '</div>' : '') +
              '<div><b>' +
              s21e(x.txt || '—') +
              '</b></div>' +
              '<div style="display:flex;gap:8px;margin-top:6px">' +
              (x.st === 'done'
                ? '<button class="btn ghost" style="padding:6px 12px" data-act="qrSet(\'' +
                  x.k +
                  "','new')\">Qayta ochish</button>"
                : '<button class="btn" style="padding:6px 12px" data-act="qrSet(\'' +
                  x.k +
                  "','done')\">✓ Hal qilindi</button>") +
              '<button class="btn ghost" style="padding:6px 12px" data-act="qrDel(\'' +
              x.k +
              '\')">O‘chirish</button></div></div>',
          )
          .join('')
      : '<div class="dim">Ochiq shikoyat yo‘q 🎉</div>';
  } catch (e) {}
}
async function qrSet(k, st) {
  try {
    await adm({ a: 'qr.set', k, st });
  } catch (e) {}
  renderShk($('shk'));
}
function s21Badge(n) {
  const t = document.querySelector('.tab[data-t="shk"]');
  if (t) t.textContent = '🛠 Shikoyatlar' + (n ? ' (' + n + ')' : '');
  const m = document.querySelector('#mBar [data-t="more"] i');
  if (m) m.textContent = n ? n : '';
}

/* ---------- telefonda pastki menyu: Sessiya · Guruhlar · Jurnal · Xabar · Yana ---------- */
(function () {
  const st = document.createElement('style');
  st.textContent =
    '#mBar{display:none}@media (max-width:760px){#hdr .tab{display:none!important}#mBar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:50;background:rgba(255,255,255,.9);box-shadow:0 -4px 18px rgba(29,27,25,.08);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-top:1px solid var(--line);padding:6px 4px calc(6px + env(safe-area-inset-bottom))}' +
    '#mBar div{flex:1;text-align:center;font-size:10.5px;font-weight:800;color:var(--dim);padding:4px 0;cursor:pointer;position:relative}#mBar div b{display:block;font-size:20px;line-height:1.2;filter:grayscale(1);opacity:.7}#mBar div.on{color:var(--gold)}#mBar div.on b{filter:none;opacity:1}' +
    '#mBar i{position:absolute;top:0;left:55%;font-style:normal;background:var(--bad);color:#fff;border-radius:99px;font-size:10px;padding:0 5px}#mBar i:empty{display:none}body{padding-bottom:78px}body.roleT #mBar [data-t="xab"]{display:none}}';
  document.head.appendChild(st);
})();
function mBarInit() {
  if ($('mBar')) return;
  const b = document.createElement('div');
  b.id = 'mBar';
  const it = [
    ['ses', '🎓', 'Sessiya'],
    ['gr', '👥', 'Guruhlar'],
    ['tch', '🗂', 'Jurnal'],
    ['xab', '📣', 'Xabar'],
    ['more', '☰', 'Yana'],
  ];
  b.innerHTML = it
    .map(
      x =>
        '<div data-t="' +
        x[0] +
        '" data-act="' +
        (x[0] === 'more' ? 'mMore()' : "tab('" + x[0] + "')") +
        '"><b>' +
        x[1] +
        '</b>' +
        x[2] +
        (x[0] === 'more' ? '<i></i>' : '') +
        '</div>',
    )
    .join('');
  document.body.appendChild(b);
}
function mBarOn(t) {
  document
    .querySelectorAll('#mBar div')
    .forEach(d =>
      d.classList.toggle(
        'on',
        d.dataset.t === t || (d.dataset.t === 'more' && !['ses', 'gr', 'tch', 'xab'].includes(t)),
      ),
    );
}
function mMore() {
  const all = [...document.querySelectorAll('#hdr .tab')],
    rt = document.body.classList.contains('roleT');
  const L = all.filter(
    x =>
      !['ses', 'gr', 'tch', 'xab'].includes(x.dataset.t) &&
      !(rt && (['lead', 'srv', 'xab', 'amal', 'shk'].includes(x.dataset.t) || /Parol/.test(x.title || ''))),
  );
  let w = $('mMoreW');
  if (!w) {
    w = document.createElement('div');
    w.id = 'mMoreW';
    w.style.cssText =
      'position:fixed;inset:0;z-index:130;background:rgba(26,25,22,.45);display:flex;align-items:flex-end';
    w.onclick = e => {
      if (e.target === w) w.remove();
    };
    document.body.appendChild(w);
  }
  w.innerHTML =
    '<div style="background:#fff;color:#1f1e1b;width:100%;border-radius:22px 22px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));max-height:80vh;overflow:auto"><div style="width:40px;height:4px;border-radius:4px;background:#dedcd9;margin:0 auto 12px"></div>' +
    L.map(x => {
      const lbl = x.textContent.trim(),
        ttl = x.title || '';
      return (
        '<div data-i="' +
        all.indexOf(x) +
        '" style="display:flex;align-items:center;gap:10px;padding:13px 6px;border-bottom:1px solid #eef0f6;cursor:pointer;font-weight:800;font-size:15px">' +
        s21e(lbl.length < 3 ? lbl + ' ' + ttl : lbl) +
        '</div>'
      );
    }).join('') +
    '</div>';
  w.querySelectorAll('[data-act-in]').forEach(
    d =>
      (d.onclick = () => {
        w.remove();
        all[Number(d.dataset.i)].click();
      }),
  );
}
/* 17.11 CSP: data-act uchun nomli funksiyalar (act.js) */
function amalMore(k) {
  renderAmal($('amal'), k);
}
function qrAll(on) {
  QR_ALL = on ? 1 : 0;
  renderShk($('shk'));
}
function qrDel(k) {
  xConfirm('O‘chirilsinmi?', { ok: 'O‘chirish', danger: 1 }).then(y => {
    if (y) qrSet(k, 'del');
  });
}
