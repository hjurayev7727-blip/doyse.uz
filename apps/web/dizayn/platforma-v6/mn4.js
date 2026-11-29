/* ---------- 11.11 (mn4): Mini App → sayt. Doyse: uyga vazifa (hw.get/hw.ans), nazorat (nz.my), «SOYA» ish jildi (bank + /doyse.js dagi CASE);
   A+: Premium klub, savollar banki, xabarlar, yordam — faqat web.aplus ko'prigidagi amallar bilan. A'lobek — window.XA (Doysecha uchun XD kabi). ---------- */
window.XA = (m, s = 96) =>
  `<img class="xa4" src="/sayt/alobek/alobek${{ joy: '-joy', sad: '-sad' }[m] || ''}.svg" width="${s}" height="${s}" alt="A‘lobek" loading="lazy" decoding="async">`;

// kesh: kalit → null (yuklanmoqda) | javob; javob kelganda faqat shu bo'limlarda qayta chiziladi
const M4 = {},
  RT4 = /^#\/(vazifa|nazorat|soya|aplus-klub|savollar-bank|xabarlar|yordam)(\/|$)/;
const ld4 = (k, f) => {
  if (k in M4) return M4[k];
  M4[k] = null;
  f().then(r => {
    M4[k] = r?.ok ? r : { err: r?.err || 'x' };
    if (RT4.test(location.hash)) route();
  });
  return null;
};
const dy4 = (a, o) => ld4(`${a}:${STOK}`, () => api({ a, stok: STOK, lang: 'uz', ...o }));
const ax4 = x => ld4(`ap:${x}:${SES}`, () => ap(x));
const wait4 = '<p class="nt3">Yuklanmoqda…</p>';
const em4 = (pic, t, b = '') => `<div class="em4 gs8">${pic}<p>${t}</p>${b}</div>`;
const err4 = r =>
  em4(
    XD('oylayapti', 96, null, 1),
    `${r.err === 'net' ? 'Internet aloqasi yo‘q.' : r.err === 'off' ? 'Bo‘lim ulanmoqda.' : 'Ma’lumot yuklanmadi.'} Birozdan keyin qayta urinib ko‘ramiz.`,
    '<button class="bn3 bg3 bs3" data-m4re>Qayta yuklaymiz</button>',
  );
const tg4 = (u, t) => `<a class="bn3 bg3 bs3" href="${u}" target="_blank" rel="noopener">${t}</a>`;

// Doyse bo'limlari: mehmon — tushuntirish + kirish; fanga yozilmagan — fan tanlash
const dGate4 = (h, intro, body) =>
  page9(
    'mn4',
    'Talaba',
    h,
    guest
      ? `<div class="gi4 gs8">${XD('salom', 88, null, 1)}<p>${intro}</p></div>${needIn9}`
      : !STOK
        ? em4(XD('salom', 96, null, 1), 'Profil hali yuklanmadi. Sahifani yangilab ko‘ring.', bt3('#/fanlar', 'Fanlar'))
        : body(),
  );
// A+ bo'limlari: profil (home) — AP bo'lsa o'sha, bo'lmasa shu yerda yuklanadi
const aGate4 = (h, intro, body) => {
  const A = guest ? null : AP || ax4('home');
  if (A?.ok && !AP) AP = A;
  return page9(
    'mn4 ab4',
    'Abituriyent',
    h,
    guest
      ? `<div class="gi4 gs8">${XA('base', 88)}<p>${intro}</p></div>${needIn9}`
      : !A
        ? wait4
        : A.err
          ? err4(A)
          : body(A),
  );
};

/* ----- 1. Uyga vazifa: savol → javob → izoh va manba → keyingisi; hammasi yechilsa — shaxsiy ligaga ball ----- */
let HW4 = null;
function vazifa4() {
  if (!HW4) {
    const R = dy4('hw.get');
    if (!R) return wait4;
    if (R.err) return err4(R);
    if (!R.hw)
      return em4(
        XD('salom', 110, null, 1),
        'Hozircha vazifa yo‘q. Har seminardan keyin shu yerda 10 ta savol chiqadi: seminardagi xatolaringiz va mavzu savollari.',
        bt3('#/talaba', 'Fanlarga qaytamiz', 'g'),
      );
    HW4 = { ...R.hw, sel: [] };
    HW4.i = HW4.items.findIndex(x => x && x.a === undefined);
    if (HW4.i < 0) HW4.i = HW4.n;
  }
  const h = HW4,
    top = `<div class="hh4 gs8"><div><span class="k4">${esc(h.mnom || '')}</span><b>${h.done} / ${h.n}</b><small>${h.fin ? `Bajarildi · ligaga +${h.pts || 5} ball` : h.exp ? 'Muddat tugagan' : `${fmtD5(h.due)} gacha`}</small></div><i class="pb4"><i style="width:${Math.round((h.done * 100) / h.n)}%"></i></i></div>`;
  if (h.exp)
    return (
      top + em4(XD('hechqisi', 96, null, 1), 'Vazifa muddati tugagan. Keyingi seminardan keyin yangisini yechamiz.')
    );
  return top + (h.items[h.i] ? hwQ4(h.items[h.i]) : hwEnd4());
}
const opt4 = (q, k, o) => {
  const done = q.a !== undefined,
    cs = [].concat(q.c ?? []),
    as = [].concat(q.a ?? []),
    on = q.typ === 'multi' && HW4.sel.includes(k);
  const st = done ? (cs.includes(k) ? ' ok' : as.includes(k) ? ' no' : ' dm') : on ? ' on' : '';
  return `<button class="op4${st}" data-hwo="${k}"${done ? ' disabled' : ''}>${q.typ === 'multi' ? `<span class="cb4">${on || (done && as.includes(k)) ? '✓' : ''}</span>` : ''}<span>${esc(o)}</span></button>`;
};
function hwQ4(q) {
  const done = q.a !== undefined;
  const body =
    q.typ === 'num'
      ? `<div class="nm4"><input id="hw4n" inputmode="decimal" autocomplete="off" aria-label="Javob" placeholder="Son${q.u ? ` (${esc(q.u)})` : ''}"${done ? ` value="${esc(String(q.a))}" disabled` : ''}>${done ? '' : '<button class="bn3 bp3" data-hws>Javob beramiz</button>'}</div>`
      : `<div class="os4">${(q.o || []).map((o, k) => opt4(q, k, o)).join('')}</div>${q.typ === 'multi' && !done ? '<button class="bn3 bp3" data-hws>Javob beramiz</button>' : ''}`;
  return `<article class="qc4 gs8"><span class="k4">Savol ${HW4.i + 1} / ${HW4.n}</span><p class="qt4">${esc(q.q)}</p>${q.s ? `<cite>${esc(q.s)}</cite>` : ''}${body}${done ? fb4(q) : ''}</article>`;
}
const fb4 = q =>
  `<div class="fb4 ${q.ok ? 'ok' : 'no'}"><b>${q.ok ? 'To‘g‘ri' : 'Noto‘g‘ri'}</b>${q.typ === 'num' && !q.ok ? ` — to‘g‘ri javob: <b>${esc(String(q.c))}</b>` : ''}${q.e ? `<p>${esc(q.e)}</p>` : ''}</div><button class="bn3 bp3" data-hwn>${HW4.i + 1 < HW4.n ? 'Davom etamiz' : 'Natijani ko‘ramiz'}</button>`;
function hwEnd4() {
  const h = HW4,
    ok = h.items.filter(x => x?.ok).length;
  return em4(
    XD(ok === h.n ? 'golib' : 'togri', 120, null, 1),
    `<b class="sc4">${ok} / ${h.n}</b>${h.fin ? `Vazifa bajarildi, shaxsiy ligaga +${h.pts || 5} ball.` : 'Javoblar saqlandi.'} Xato qilgan savollaringizga mashqda qaytamiz.`,
    bt3('#/talaba', 'Fanlarga qaytamiz', 'g'),
  );
}
async function hwSend4(v) {
  const h = HW4,
    i = h.i,
    q = h.items[i];
  if (!q || q.a !== undefined || h.busy) return;
  h.busy = 1;
  const r = await api({ a: 'hw.ans', stok: STOK, id: h.id, i, v, lang: 'uz' });
  h.busy = 0;
  if (r.err === 'expired') {
    h.exp = 1;
    route();
    return;
  }
  if (!r.ok) {
    toast(r.err === 'net' ? 'Internet aloqasi yo‘q. Qayta urinib ko‘ramiz' : 'Javob saqlanmadi');
    return;
  }
  if (r.dup) {
    HW4 = null;
    delete M4[`hw.get:${STOK}`];
    route();
    return;
  } // boshqa qurilmada (Mini App) yechilgan — qayta yuklaymiz
  Object.assign(q, { a: v, ok: r.right, c: r.c, e: r.e, s: r.s || q.s });
  h.done = r.done;
  h.sel = [];
  if (r.fin) h.fin = 1;
  if (r.right) S.ok();
  else S.no();
  route();
}
function hwClick4(d) {
  const h = HW4,
    q = h?.items[h.i];
  if (d.hwn != null) {
    h.i++;
    while (h.i < h.n && !h.items[h.i]) h.i++;
    route();
    scrollTo(0, 0);
    return;
  }
  if (!q) return;
  if (d.hwo != null) {
    const k = +d.hwo;
    if (q.typ !== 'multi') {
      hwSend4(k);
      return;
    }
    const j = h.sel.indexOf(k);
    if (j < 0) h.sel.push(k);
    else h.sel.splice(j, 1);
    route();
    return;
  }
  if (q.typ === 'num') {
    const v = $('hw4n')?.value.trim();
    if (v) hwSend4(v);
    return;
  }
  if (h.sel.length) hwSend4(h.sel.slice().sort((a, b) => a - b));
}

/* ----- 2. Nazorat: ortga sanoq, kunlik sinov imtihoni (ko'chirishdan himoya — Mini App'da), zaif mavzular rejasi ----- */
const nzCd4 = R =>
  R.items.length
    ? `<div class="cd4">${R.items.map(x => `<div class="gs8"><div><b>${esc(x.name)}</b><small>${fmtD5(x.date)}</small></div><em>${x.days ? `${x.days}<small>kun</small>` : 'Bugun'}</em></div>`).join('')}</div>`
    : em4(XD('salom', 96, null, 1), 'Ustoz hali nazorat sanasini belgilamagan.');
const nzMk4 = R => {
  if (!R.win) return R.items.length ? '<p class="nt3">Sinov imtihoni nazoratdan 7 kun oldin ochiladi.</p>' : '';
  return (
    `<div class="mk4 gs8"><div><b>Kunlik sinov imtihoni</b><small>${R.n} savol · ${R.min} daqiqa · ochilgan mavzulardan, zaif mavzularga urg‘u bilan. Kuniga 1 ta.${R.last ? ` Oxirgi natija: ${R.last.pct}% (baho ${esc(String(R.last.grade))}).` : ''}</small></div>` +
    `${tg4('https://t.me/doyse_uz_bot?startapp=nz', R.mock === 2 ? 'Natijani ko‘ramiz' : R.mock === 1 ? 'Davom etamiz' : 'Sinovni boshlaymiz')}<p class="nt3">Sinov ko‘chirishdan himoyalangan, shuning uchun Doyse ilovasida yechamiz.</p></div>`
  );
};
const wk4 = x =>
  `<li><div><b>${esc(x.name)}</b><small>${x.n < 5 ? 'kam mashq qilingan' : `aniqlik ${x.acc}%`}${x.todo ? ` · bugun ${x.todo} ta savol` : ''}</small></div>${x.acc != null && x.n >= 5 ? `<i class="pb4${x.acc < 50 ? ' lo' : ''}"><i style="width:${x.acc}%"></i></i>` : ''}</li>`;
function nazorat4() {
  const R = dy4('nz.my');
  if (!R) return wait4;
  if (R.err) return err4(R);
  return (
    sec9('nz', 'Nazorat sanalari', nzCd4(R) + nzMk4(R)) +
    sec9(
      'reja',
      'Zaif mavzular rejasi',
      R.plan.length
        ? `<ol class="wk4">${R.plan.map(wk4).join('')}</ol>${bt3('#/kashf', 'Mashqqa o‘tamiz')}`
        : em4(XD('golib', 96, null, 1), 'Zaif mavzu topilmadi, barakalla. Kunlik mashqni davom ettiramiz.'),
    ) +
    (R.topics.length ? sec9('mav', 'Barcha mavzular', `<ol class="wk4">${R.topics.map(wk4).join('')}</ol>`) : '')
  );
}

/* ----- 3. «SOYA» ish jildi: ishtirokchilar, gumondorlar, guruh ochgan dalillar (Mini App «Doyse jildi» bilan bir manba) ----- */
let EV4 = {};
const case4 = () =>
  ld4('case', () =>
    fetch('/doyse.js')
      .then(r => r.text())
      .then(t => ({ ok: 1, ...JSON.parse(t.match(/const CASE=(\{.*\});/)[1]) }))
      .catch(() => ({ err: 'x' })),
  );
const px4 = (p, gm) =>
  `<div class="gs8${gm ? ' gm4' : ''}"><span class="av4">${esc(p.q)}</span><div><b>${esc(p.ism)}</b><small>${esc(p.rol)}</small><p>${esc(p.izoh)}</p>${gm ? '<em>Gumon ostida</em>' : ''}</div></div>`;
const evRow4 = e => {
  const d = EV4[e.id];
  return d
    ? `<button class="gs8" data-ev4="${e.id}"><span class="k4">${esc(d.n)} · ${esc(d.tur)}</span><b>${esc(d.sarlavha)}</b></button>`
    : `<div class="lc4">${ic2(I3.lock, 16)}<span>${esc(e.n)} · yopiq dalil</span></div>`;
};
function mis4(C) {
  const L = Object.entries(C.m)
    .filter(([, m]) => m.ev.some(e => EV4[e.id]))
    .reverse();
  if (!L.length) return em4(XD('salom', 96, null, 1), 'Hali birorta dalil ochilmagan. Birinchisini seminarda ochamiz.');
  return L.map(
    ([id, m], i) =>
      `<details class="ms4 gs8"${i ? '' : ' open'}><summary><span class="k4">Doyse ${id.slice(1)} · ${m.ev.filter(e => EV4[e.id]).length} / ${m.ev.length} dalil</span><b>${esc(m.vazifa)}</b></summary>` +
      `${m.oldin?.length ? `<ul class="ol4">${m.oldin.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<div class="el4">${m.ev.map(evRow4).join('')}</div></details>`,
  ).join('');
}
function soya4() {
  const gr = (ME.my || []).find(m => m.fan === 'jh')?.gr;
  if (!gr)
    return em4(
      XD('oylayapti', 110, null, 1),
      'Bu Jinoyat huquqi seminarlarining tergov jildi. Seminar guruhiga qo‘shilsangiz, guruhingiz ochgan dalillar shu yerda chiqadi.',
      bt3('#/fanlar', 'Fanlar'),
    );
  const C = case4(),
    B = ld4(`bank:${gr}:${STOK}`, () => api({ a: 'bank', gr, lang: 'uz', izl: 1, stok: STOK }));
  if (!C || !B) return wait4;
  if (C.err || B.err) return err4(C.err ? C : B);
  EV4 = Object.fromEntries((B.ev || []).map(d => [d.id, d]));
  const gm = new Set(C.gumon);
  return (
    `<div class="ds4 gs8"><span class="st4">Maxfiy</span><span class="k4">Tergov jildi</span><h2>${esc(C.nom)}</h2><p>${esc(C.qisqa)}</p></div>` +
    sec9('shx', 'Ishtirokchilar', `<div class="px4">${C.shaxslar.map(p => px4(p, gm.has(p.id))).join('')}</div>`) +
    sec9('dal', 'Dalillar', mis4(C))
  );
}
const evOpen4 = id => {
  const d = EV4[id];
  if (!d) return;
  mdl(
    `<div class="mn4"><article class="dc4"><header><span>${esc(d.n)} · ${esc(d.tur)}</span><span>${esc(d.sana)}</span></header><span class="st4">${/konvert/i.test(d.tur) ? 'Muhrlangan' : 'Maxfiy'}</span>` +
      `<h3>${esc(d.sarlavha)}</h3><div class="dm4">${esc(d.matn)}</div></article><div class="acts2"><button class="bn3 bg3" data-x>Yopamiz</button></div></div>`,
  );
};

/* ----- 4. A+ Premium klub: yopiq musobaqa (contests), haftalik tahlil (results); ustoz maslahati — ko'prikda yo'q, A+ ilovasiga havola ----- */
const cardMn4 = (i, h, p, b = '') =>
  `<div class="kc4 gs8"><span>${ic2(i, 20)}</span><div><b>${h}</b><p>${p}</p>${b}</div></div>`;
function klub4(A) {
  if (!A.premium)
    return `<div class="pv4 gs8">${XA('base', 104)}<div><span class="lk9">${ic2(I3.key, 13)}Premium</span><h2>Faqat Premium a’zolar uchun</h2><ul><li>Har hafta ustoz maslahati</li><li>Yopiq musobaqalar</li><li>Haftalik shaxsiy tahlil va 7 kunlik reja</li></ul><a class="bn3 bp3" href="#/aplus/premium">Premium olish</a></div></div>`;
  const C = ax4('contests'),
    R = ax4('results'),
    now = new Date(),
    ct = C?.list?.find(c => c.is_premium && !c.finalized && new Date(c.ends_at) > now),
    wk = R?.weekly?.[0]?.data;
  const pct = wk?.answered ? Math.round(((wk.correct || 0) * 100) / wk.answered) : 0;
  return (
    `<div class="kl4">${XA('joy', 96)}<p>Siz klub a’zosisiz. Quyidagi imkoniyatlar faqat a’zolarga ochiq.</p></div><div class="kg4">` +
    cardMn4(
      I3.sem,
      'Bu haftaning ustoz maslahati',
      'Yangi maslahat har yakshanba A+ ilovasidagi klubda chiqadi.',
      tg4('https://t.me/aplushuquq_bot?startapp=doyse_sayt', 'A+ ilovasida o‘qiymiz'),
    ) +
    cardMn4(
      I3.fan,
      'Yopiq musobaqa',
      !C
        ? 'Yuklanmoqda'
        : ct
          ? `<b>${esc(ct.title)}</b> · ${fmtD5(ct.starts_at)}`
          : 'Keyingisi e’lon qilinganda shu yerda chiqadi.',
      ct ? '<a class="bn3 bp3 bs3" href="#/aplus/musobaqa">Qatnashamiz</a>' : '',
    ) +
    cardMn4(
      I3.doc,
      'Haftalik shaxsiy tahlil',
      wk
        ? `Bu hafta ${pct}% to‘g‘ri · ${wk.weak?.length || 0} ta zaif mavzu.`
        : 'Barcha zaif mavzular va 7 kunlik reja har yakshanba 20:00 da chiqadi.',
      '<a class="bn3 bg3 bs3" href="#/aplus/natijalar">Tahlilni ochamiz</a>',
    ) +
    '</div>'
  );
}

/* ----- 5. Savollar banki: mavzular bo'yicha (mashq.home) — qidiruv, savol soni, natijangiz; bosilsa o'sha mavzudan mashq (st5 data-apmq) ----- */
let QB4 = '';
const qbRow4 = t => {
  const k = `${t.title} ${t.grp || ''}`.toLowerCase(),
    p = t.answered ? Math.round((t.correct * 100) / t.answered) : 0;
  return `<li data-k="${esc(k)}"${QB4 && !k.includes(QB4) ? ' hidden' : ''}><button class="gs8" data-apmq="${esc(t.slug)}"><div>${t.grp ? `<small>${esc(t.grp)}</small>` : ''}<b>${esc(t.title)}</b><small>${t.n} savol · ${t.answered ? `${t.answered} ta yechilgan, ${p}%` : 'hali yechilmagan'}</small></div><span class="bn3 bg3 bs3">Mashq qilamiz</span></button></li>`;
};
function bank4() {
  const H = ax4('mashq.home');
  if (!H) return wait4;
  if (H.err) return err4(H);
  const tot = H.topics.reduce((s, t) => s + (t.n || 0), 0);
  return (
    `<div class="sb4 gs8">${XA('base', 64)}<div><b>${tot}</b><small>savol · ${H.topics.length} mavzu</small></div><input id="qb4" type="search" placeholder="Mavzu yoki hujjat nomi" value="${esc(QB4)}" aria-label="Mavzu qidirish"></div>` +
    (KD5.map(([k, n]) => {
      const T = H.topics.filter(t => (t.kind || '') === k);
      return T.length ? sec9(`qb${k || 'x'}`, n, `<ul class="qb4">${T.map(qbRow4).join('')}</ul>`) : '';
    }).join('') || em4(XA('sad', 96), 'Hozircha savollar yo‘q.'))
  );
}
addEventListener('input', e => {
  if (e.target.id !== 'qb4') return;
  QB4 = e.target.value.trim().toLowerCase();
  for (const li of document.querySelectorAll('.qb4 li')) li.hidden = !!QB4 && !li.dataset.k.includes(QB4);
}); // qayta chizmaymiz — fokus yo'qolmasin

/* ----- 6. Xabarlar: muddatlar, natija, Premium, yangilik — A+ (home, dars.home) va Doyse (learn.home) bitta ro'yxatda ----- */
function inboxItems4(A, D, L) {
  const it = [],
    add = (i, t, s, u) => it.push({ i, t, s, u });
  if (L?.hw && !L.hw.fin && !L.hw.exp)
    add(
      I3.doc,
      `Uyga vazifa · ${L.hw.done}/${L.hw.n}`,
      `${esc(L.hw.mnom || '')} · ${fmtD5(L.hw.due)} gacha`,
      '#/vazifa',
    );
  if (L?.nz?.next)
    add(
      I3.tm,
      esc(L.nz.next.name),
      L.nz.next.days ? `Nazoratgacha ${L.nz.next.days} kun` : 'Nazorat bugun',
      '#/nazorat',
    );
  for (const d of D?.student?.debts || []) add(I3.tm, esc(d.title), esc(d.sub || ''), '#/aplus/dars');
  if (A.review_due > 0)
    add(I3.ok, `Takrorlash: ${A.review_due} savol`, 'Xato qilingan savollar qaytdi', '#/aplus/takrorlash');
  const m = (A.mocks || []).find(x => x.finished_at);
  if (m)
    add(
      I3.tm,
      `Sinov natijasi: ${esc(m.grade || '—')} · ${Math.round(m.scaled_score || 0)}/75`,
      fmtD5(m.finished_at),
      `#/aplus/a/${m.id}`,
    );
  if (A.premium && A.premium_until) add(I3.ap, 'Premium faol', `${fmtD5(A.premium_until)} gacha`, '#/aplus/premium');
  if (A.news) add(I3.kurs, esc(A.news.title), esc(A.news.body || ''), '#/abituriyent');
  return it;
}
function inbox4(A) {
  const D = ax4('dars.home'),
    L = STOK ? dy4('learn.home') : {},
    it = inboxItems4(A, D, L),
    busy = !D || !L;
  return (
    (it.length
      ? `<ul class="ib4">${it.map(x => `<li><a class="gs8" href="${x.u}"><span>${ic2(x.i, 18)}</span><div><b>${x.t}</b><small>${x.s}</small></div>${ic2(I3.go, 16)}</a></li>`).join('')}</ul>`
      : busy
        ? ''
        : em4(XA('joy', 110), 'Hozircha yangi xabar yo‘q. Hammasi joyida.')) + (busy ? wait4 : '')
  );
}

/* ----- 7. Yordam: savol-javob (A+ yordamchisining bilim bazasidan) va operator. AI suhbat — ko'prikda yo'q ----- */
const FAQ4 = [
  [
    'Bepul nima bor?',
    'A+ da: har kuni kunlik test (10 savol, hamma uchun bir xil), kuniga 10 ta mashq savoli va 1 ta Blits. Doyse fanlarida: Aqlli mashq, Blits va Diagnostika kuniga 1 martadan (Blits barcha fanlarga umumiy, birinchi diagnostika doim bepul), Fan imtihoni haftasiga 1 marta, Telegram botda kuniga 3 ta test savoli.',
  ],
  [
    'Premium nimani ochadi?',
    'Milliy sertifikat formatidagi 10 ta sinov varianti (javob va izohlar bilan), cheksiz mashq, xatolar ustida ishlash, har xatoga ustoz izohi, haftalik shaxsiy tahlil va 7 kunlik reja, Premium klub. Bitta Premium — A+ va Doyse fanlari birga.',
  ],
  [
    'Qanday to‘layman?',
    'Eng tezi — Payme: Premium sahifasida «Payme orqali to‘lash», Uzcard yoki Humo karta bilan 1 daqiqada. Chek shart emas, Premium darhol yoqiladi.',
  ],
  [
    'Promokod va chegirmalar',
    'Promokodni Premium sahifasida kiriting. Do‘st taklifi va boshqa chegirmalarning aniq foizi va muddatini ilova ko‘rsatadi.',
  ],
  [
    '3 kunlik bepul Premium',
    'Yangi foydalanuvchiga bir marta beriladi: A+ botidagi «3 kunlik Premium’ni yoqish» tugmasi yoki /start orqali.',
  ],
  [
    'Sinov imtihoni qanday o‘tadi?',
    'Milliy sertifikat formatida, vaqt bilan: 55 savol, 1 soat 30 daqiqa, ball 75 dan. Taymer to‘xtamaydi — chiqib ketsangiz ham vaqt ketaveradi.',
  ],
  [
    'Musobaqa qoidalari',
    'Haftalik musobaqalarda har savolga 2 daqiqa beriladi. Reyting va g‘oliblar e’lon qilinadi; shubhali g‘olibning sovrini admin qaroridan keyin beriladi.',
  ],
  [
    'Dars (guruh) nima?',
    'Ustoz bilan guruhda o‘qish: Dars bo‘limida guruh va tarif tanlanadi, ustoz tasdiqlagach guruhga qo‘shilasiz. Uy vazifasi muddati — 23:59, dushanbadan payshanbagacha 21:00 da guruhda jonli quiz.',
  ],
  [
    'Savolda xato ko‘rdim',
    'Javobdan keyin chiqadigan «Savolda xato» tugmasini bosing va nima noto‘g‘ri ekanini yozing — ekspert tekshiradi.',
  ],
  ['Pulni qaytarish va to‘lov muammolari', 'Bularni faqat operator ko‘rib chiqadi — pastdagi tugma orqali yozing.'],
];
const yordam4 = () =>
  `<div class="kl4">${XA('base', 96)}<p>Tariflar, to‘lov, sinov, Dars va platforma bo‘yicha javoblarni shu yerga yig‘dik. Topilmasa, operatorga yozing.</p></div>` +
  sec9(
    'faq',
    'Ko‘p so‘raladigan savollar',
    `<div class="fq4">${FAQ4.map(([q, a]) => `<details class="gs8"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`,
  ) +
  sec9(
    'op',
    'Operator',
    `<div class="op4c gs8"><p>Hisob, to‘lov yoki texnik muammo bo‘lsa, botga yozing. Operator o‘sha yerda javob beradi.</p><div class="ct3">${tg4('https://t.me/aplushuquq_bot', 'A+ boti')}${tg4('https://t.me/doyse_uz_bot', 'Doyse boti')}</div></div>`,
  );

/* ----- yo'nalishlar ----- */
// 12.11 28-poll: bitta «Vazifa» ro'yxati — ustoz topshirig'i (guruh va sinf), darslik quizi, nazorat va seminar vazifasi; har biri tur belgisi bilan
function vazifaAll4() {
  const row = (go, tag, t, sub, r) =>
    `<a class="ch fdr vz4" href="${go}"><span class="k4">${tag}</span><div><b>${t}</b><small>${sub}</small></div><span><b>${r}</b></span></a>`;
  const gt = (GTMY || []).filter(x => x.open),
    Q = STOK ? dy4('qvz.my') : null,
    N = STOK ? dy4('nz.my') : null;
  const L = [
    ...gt.map(x =>
      row(
        x.gid.startsWith('u-') ? `#/u/${x.gid.slice(2)}` : `#/o/${x.gid}`,
        x.cls ? 'Sinf' : 'Topshiriq',
        esc(x.title),
        `${esc(x.by)} · ${dd(x.until)} gacha`,
        x.best == null ? 'Yangi' : `${x.best}/${x.n}`,
      ),
    ),
    ...(Q?.list || [])
      .filter(v => v.open)
      .map(v =>
        row(
          '#/kunlik',
          'Quiz',
          `${v.ts.map(t => Number(t.slice(1))).join(', ')}-mavzu`,
          `${v.total} savol · ${dd(v.until)} gacha`,
          v.best != null ? `${v.best}/${v.total}` : 'Yangi',
        ),
      ),
    ...(N?.next
      ? [row('#/nazorat', 'Nazorat', esc(N.next.name), N.next.days ? `${N.next.days} kun qoldi` : 'Bugun', '')]
      : []),
  ];
  return (
    sec9(
      'vz',
      'Ustozdan',
      L.length ? `<div class="cd gl">${L.join('')}</div>` : '<p class="nt3">Ustozingiz bergan ochiq vazifa yo‘q.</p>',
    ) + (STOK ? sec9('hw', 'Seminar vazifasi', vazifa4()) : '')
  );
}
V.vazifa = () =>
  page9(
    'mn4',
    'Talaba',
    'Vazifa',
    guest
      ? `<div class="gi4 gs8">${XD('salom', 88, null, 1)}<p>Ustoz bergan topshiriqlar, darslik quizi, nazorat va seminardan keyingi 10 savol — hammasi shu yerda.</p></div>${needIn9}`
      : vazifaAll4(),
  );
V.nazorat = () =>
  dGate4(
    'Nazoratga tayyorlov',
    'Sanagacha qolgan kunlar, kunlik sinov imtihoni va zaif mavzular rejasi shu yerda.',
    nazorat4,
  );
V.soya = () =>
  dGate4(
    '«SOYA» ish jildi',
    'Jinoyat huquqi seminarlarining tergov jildi: ishtirokchilar, gumondorlar va guruhingiz ochgan dalillar.',
    soya4,
  );
V['aplus-klub'] = () =>
  aGate4(
    'Premium klub',
    'Har hafta ustoz maslahati, yopiq musobaqalar va haftalik shaxsiy tahlil. Faqat Premium a’zolarga ochiq.',
    klub4,
  );
V['savollar-bank'] = () =>
  aGate4(
    'Savollar banki',
    'Qonunchilik hujjatlari va darsliklarni mavzuma-mavzu yechamiz, natijangiz yonida ko‘rinadi.',
    bank4,
  );
V.xabarlar = () =>
  aGate4('Xabarlar', 'Vazifa muddatlari, sinov natijalari, Premium va yangiliklarni 1 ro‘yxatda ko‘ramiz.', inbox4);
V.yordam = () => page9('mn4 ab4', 'Abituriyent', 'Yordam', yordam4());

document.addEventListener('click', e => {
  const t = e.target.closest('[data-hwo],[data-hws],[data-hwn],[data-m4re],[data-ev4]');
  if (!t || t.disabled) return;
  const d = t.dataset;
  if (d.m4re != null) {
    for (const k in M4) if (M4[k]?.err) delete M4[k];
    route();
    return;
  }
  if (d.ev4) {
    evOpen4(d.ev4);
    return;
  }
  hwClick4(d);
});
