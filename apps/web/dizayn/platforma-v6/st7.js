/* ---------- 10.11 kech (14-poll, 2-bosqich): ochiq platforma — Ustoz kabineti (Sinflarim, yangi sinf, havola/QR, a'zolar, profil),
   qo'shilish sahifasi #/s/<kod>, talaba profilida «Sinflarim». Server: src/sinf.mjs (web.ust.*, web.cls.*). ---------- */
let US7 = null,
  US7L = 0,
  MB7 = {},
  INF7 = {};
function us7Load(force, n = 0) {
  if ((US7L && !force) || guest || !SES) return;
  US7L = 1;
  api({ a: 'web.ust.me', token: SES }).then(r => {
    // aloqa uzilsa, ustozga «Sinf ochish» chiqib qolmasin: yana ikki marta so'raladi
    if (r.err === 'net' && n < 2) return setTimeout(us7Load, 1200, 1, n + 1);
    US7 = r.ok ? r : {};
    US7L = 0;
    if (/^#\/(ustoz|profil)/.test(location.hash)) route();
  });
}
const link7 = k => `${location.origin}/#/s/${k}`;
const fans7 = () => (STATS.fans || []).filter(f => f.st === 'open');
function vip7(k) {
  const v = VIPN3();
  mdl(
    `<h3>${k === 'cls' ? 'Bepul tarifda 2 ta sinf — chegaraga yetdingiz' : 'Bepul tarifda 60 ta talaba — chegaraga yetdingiz'}</h3><p class="sub2">Yangi ${k === 'cls' ? 'sinf ochish' : 'talaba qo‘shish'} uchun Ustozlar tarifi (VIP) kerak: sinf, talaba va AI cheksiz${v ? ` — ${NARX3(v, VIPW3())} 30 kunga` : ''}.</p><div class="acts2" style="margin-top:16px"><button class="ghost" data-x>Yopish</button><button class="pill" data-v7buy>VIP olish${v ? ` · ${fmt2(v)} so‘m` : ''}</button></div>`,
  );
}

/* ----- ustoz kabineti ----- */
function prof7(u) {
  return (
    `<details class="pf7"><summary>Ustoz sahifam</summary><form data-u7set>` +
    `<label class="yf3"><b>Ism</b><input data-u7="ism" maxlength="60" value="${esc(u.ism || '')}"></label><label class="yf3"><b>Ish joyi</b><input data-u7="ish" maxlength="120" value="${esc(u.ish || '')}"></label>` +
    `<label class="yf3"><b>Havolalar</b><small>Telegram kanal, Instagram</small><input data-u7="ijt1" type="url" value="${esc(u.ijt?.[0] || '')}"><input data-u7="ijt2" type="url" value="${esc(u.ijt?.[1] || '')}"></label>` +
    `<label class="ck7"><input type="checkbox" data-u7="ochiq"${u.ochiq ? ' checked' : ''}> Sahifam ustozlar katalogida ko‘rinsin</label><button class="bn3 bg3" type="submit">Saqlash</button></form></details>`
  );
}
/* 5-bosqich: ulush balansi (Premium olgan talabadan 20%), VIP sotib olish; 4-bosqich: ochiq sahifa havolasi */
function pul7(R) {
  const u = R.ust,
    P = R.pul || { bal: 0, n: 0 };
  return (
    `<div class="pl7"><div><b>Ulush balansi: ${fmt2(P.bal)} so‘m</b><small>${P.n ? `${P.n} ta Premium to‘lovidan 20%. Oyiga bir marta kartaga o‘tkaziladi.` : 'Sizning havolangiz yoki sinfingiz orqali Premium olgan talaba to‘lovidan 20%.'}</small>` +
    `${u.ochiq ? `<small>Sahifangiz: <a href="#/ustozlar/${esc(u.kod)}">doyse.uz/#/ustozlar/${esc(u.kod)}</a></small>` : ''}</div>` +
    `${R.vip ? `<span class="k3">VIP · ${new Date(u.vip_until).toLocaleDateString('uz')} gacha</span>` : `<button class="bn3 bg3 bs3" data-v7buy>VIP olish${VIPN3() ? ` · ${fmt2(VIPN3())} so‘m` : ''}</button>`}</div>`
  );
}
// 14.11: ustoz kabineti — studiya.js; bu yerga faqat tasdiqlangan ustoz ariza sahifasini ochganda kelinadi
function kab7() {
  setTimeout(() => {
    location.hash = '#/ustoz';
  }, 0);
  return '<div class="v3 kz3"><p class="nt3">Yuklanmoqda…</p></div>';
}
let mem7 = null; // sinf sahifasi — pastda, 3-bosqich (A'zolar · Vazifa · Jurnal · Seminar)
const _ust7 = V.ustoz;
V.ustoz = a => {
  if (guest) return _ust7(a);
  if (!US7) {
    us7Load();
    return '<div class="v3 kz3"><p class="nt3">Yuklanmoqda…</p></div>';
  }
  if (US7.ust) {
    if (a?.[1] === 'sinf' && a[2]) return mem7(a[2]);
    return kab7();
  }
  return _ust7(a);
};

/* ----- qo'shilish sahifasi #/s/<kod> ----- */
V.s = a => {
  const k = String(a?.[1] || '').toLowerCase();
  setTimeout(fx2, 0);
  if (!INF7[k]) {
    INF7[k] = { ld: 1 };
    api({ a: 'web.cls.info', kod: k }).then(r => {
      INF7[k] = r;
      route();
    });
  }
  const I = INF7[k];
  if (I.ld) return '<div class="v3 kz3"><p class="nt3">Yuklanmoqda…</p></div>';
  if (!I.ok)
    return page4(
      'Sinf',
      [],
      '<section class="sb4x"><p>Havola eskirgan yoki sinf yopilgan. Ustozingizdan yangi havola so‘rang.</p></section>',
    );
  return page4(
    'Sinfga qo‘shilish',
    [],
    `<section class="sb4x"><div class="jn7"><span class="k3">${esc(fans7().find(f => f.id === I.fan)?.n || '')}</span><h2>${esc(I.nom)}</h2><p>Ustoz: <b>${esc(I.ustoz)}</b> · ${I.n} talaba</p>` +
      `${guest ? '<button class="bn3 bp3" data-login>Telegram bilan kirib qo‘shilish</button>' : `<button class="bn3 bp3" data-c7j="${esc(k)}">Qo‘shilish</button>`}</div></section>`,
  );
};

/* ----- talaba profilida «Sinflarim» ----- */
let MY7 = null;

/* ----- bosishlar ----- */
const E7 = {
  nom: 'Nom kamida 3 harf.',
  fan: 'Fanni tanlang.',
  slow: 'Juda tez. Birozdan keyin.',
  full: 'Bu sinf to‘lgan. Ustozingizga ayting.',
  kod: 'Havola eskirgan.',
  own: 'Bu o‘z sinfingiz.',
  blok: 'Ustozlik to‘xtatilgan.',
  kut: 'Premium tugagan: ustozlik tasdiq kutmoqda. Premiumni yangilasangiz, darhol ochiladi.',
};
// 12.11 (11-qaror): sinfga qo'shilishda to'liq ism-familiya bir marta so'raladi (server: err 'fio' | 'name'); Profil «Ism-familiyani o'zgartirish» ham shu oyna
function fio7(
  cur,
  bad,
  send,
  title = 'Ism-familiyangiz',
  note = 'Ustoz jurnalida shu ism ko‘rinadi. Faqat bir marta so‘raladi.',
) {
  mdl(
    `<h3>${title}</h3><p class="sub2">${note}</p><form class="fm" data-fio7><label>Familiya va ism<input name="fio" required minlength="5" maxlength="60" autocomplete="name" placeholder="Karimov Aziz" value="${esc(cur || '')}"></label>${bad ? '<p class="sub2" role="alert">Familiya va ismni to‘liq yozing (kamida ikki so‘z).</p>' : ''}<div class="acts2"><button type="button" class="ghost" data-x>Bekor</button><button class="pill">Saqlash</button></div></form>`,
  );
  FIO7 = send;
  setTimeout(() => $('mdl')?.querySelector('[name=fio]')?.focus(), 0);
}
let FIO7 = null;
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-fio7]');
  if (!f || !FIO7) return;
  e.preventDefault();
  const v = f.querySelector('[name=fio]').value.trim();
  f.querySelector('.pill').disabled = true;
  $('mdl')?.classList.remove('on');
  FIO7(v);
});
const j7 = (kod, name) =>
  api({ a: 'web.cls.join', token: SES, kod, name }).then(r => {
    if (r.err === 'fio' || r.err === 'name') {
      fio7(name || r.name, r.err === 'name', v => j7(kod, v));
      return;
    }
    if (r.ok && name) ME.fio = 1;
    res7(r, x => {
      toast(x.have ? 'Siz allaqachon shu sinfdasiz' : 'Sinfga qo‘shildingiz');
      MY7 = null;
      location.hash = '#/profil';
    });
  });
function res7(r, ok) {
  if (r.ok) {
    ok?.(r);
    return;
  }
  if (r.err === 'lim') vip7(r.k);
  else toast(E7[r.err] || 'Xato. Qayta urinib ko‘ring.');
}
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-c7new],[data-u7set]');
  if (!f) return;
  e.preventDefault();
  if (f.hasAttribute('data-c7new')) {
    api({
      a: 'web.cls.new',
      token: SES,
      nom: f.querySelector('[data-c7n]').value,
      fan: f.querySelector('[data-c7f]').value,
      ochiq: 1,
    }).then(r =>
      res7(r, () => {
        toast('Sinf ochildi');
        us7Load(1);
      }),
    );
    return;
  }
  const v = k => f.querySelector(`[data-u7="${k}"]`);
  api({
    a: 'web.ust.set',
    token: SES,
    ism: v('ism').value,
    ish: v('ish').value,
    ijt: [v('ijt1').value, v('ijt2').value].filter(Boolean),
    ochiq: v('ochiq').checked,
  }).then(r =>
    res7(r, () => {
      toast('Saqlandi');
      us7Load(1);
    }),
  );
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-c7cp],[data-c7qr],[data-c7on],[data-c7k],[data-c7j],[data-c7l]');
  if (!t) return;
  const d = t.dataset;
  if (d.c7cp) {
    const u = link7(d.c7cp);
    (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(
      () => toast('Havola nusxalandi'),
      () => toast(u),
    );
    return;
  }
  if (d.c7qr) {
    mdl(
      `<h3>Sinf QR kodi</h3><p class="sub2">Talabalar telefon kamerasi bilan skanerlaydi.</p><div class="qr7" id="qr7"></div><p class="sub2" style="word-break:break-all">${esc(link7(d.c7qr))}</p><div class="acts2"><button class="pill" data-x>Yopish</button></div>`,
    );
    setTimeout(() => {
      const o = $('qr7');
      if (o && window.QRCode)
        new QRCode(o, { text: link7(d.c7qr), width: 220, height: 220, correctLevel: QRCode.CorrectLevel.M });
    }, 0);
    return;
  }
  if (d.c7on) {
    api({ a: 'web.cls.set', token: SES, id: d.c7on, on: +d.v }).then(r => res7(r, () => us7Load(1)));
    return;
  }
  if (d.c7k) {
    uiAsk('Talaba sinfdan chiqarilsinmi? Natijalari saqlanadi.', { ok: 'Chiqarish', danger: 1 }).then(y => {
      if (y)
        api({ a: 'web.cls.kick', token: SES, id: d.id, n: +d.c7k, ts: +d.ts }).then(r =>
          res7(r, () => {
            MB7[d.id] = null;
            us7Load(1);
          }),
        );
    });
    return;
  }
  if (d.c7j) {
    t.disabled = true;
    j7(d.c7j).then(() => {
      t.disabled = false;
    });
    return;
  }
  if (d.c7l) {
    uiAsk('Sinfdan chiqasizmi? Vazifalar sizga ko‘rinmay qoladi.', { ok: 'Chiqish', danger: 1 }).then(y => {
      if (y)
        api({ a: 'web.cls.leave', token: SES, id: d.c7l }).then(() => {
          MY7 = null;
          route();
        });
    });
  }
});
document.addEventListener('change', e => {
  const c = e.target.closest('[data-c7op]');
  if (c) api({ a: 'web.cls.set', token: SES, id: c.dataset.c7op, ochiq: c.checked }).then(r => res7(r));
});
document.addEventListener(
  'click',
  e => {
    if (e.target.closest('[data-logout]')) {
      US7 = null;
      MY7 = null;
      MB7 = {};
    }
  },
  true,
);

/* ---------- 3-bosqich: sinf sahifasi — A'zolar · Vazifa · Jurnal · Seminar; talabada — vazifalar va sinf reytingi (#/sc/<id>) ---------- */
const JR7 = {},
  CV7 = {};
const tabs7 = (id, cur) =>
  `<nav class="tl3" aria-label="Sinf bo‘limlari">${[
    ['a', 'A’zolar'],
    ['v', 'Vazifalar'],
  ]
    .map(([k, n]) => `<a href="#/ustoz/sinf/${id}/${k}"${k === cur ? ' aria-current="page"' : ''}>${n}</a>`)
    .join('')}</nav>`;
const games7 = fan =>
  TP.filter(t => t.fan === fan).flatMap(t =>
    t.games.map(g => ({ id: g.id, type: g.type, title: `${t.title} · ${T[g.type]?.[0] || g.type}` })),
  );
const pick7 = (fan, live) =>
  `<select data-g7 aria-label="Mashq">${games7(fan)
    .filter(g => !live || g.type === 'quiz')
    .map(g => `<option value="${g.id}">${esc(g.title)}</option>`)
    .join('')}</select>`;
const pct7 = v =>
  v == null ? '<i class="nb7">—</i>' : `<i class="${v >= 70 ? 'ok7' : v >= 40 ? 'md7' : 'lo7'}">${v}</i>`;
function jrLoad7(id, f) {
  if (!JR7[id]) {
    JR7[id] = { ld: 1 };
    api({ a: 'web.cls.journal', token: SES, id }).then(r => {
      JR7[id] = r.ok ? r : { err: 1 };
      route();
    });
  }
  return JR7[id];
}
function vaz7(c) {
  const J = jrLoad7(c.id);
  if (J.ld) return '<p class="nt3">Yuklanmoqda…</p>';
  return (
    `<form class="nc7" data-v7new="${c.id}">${pick7(c.fan)}<select data-v7d aria-label="Muddat"><option value="1">1 kun</option><option value="3">3 kun</option><option value="7" selected>1 hafta</option><option value="14">2 hafta</option></select><button class="bn3 bp3" type="submit">Vazifa berish</button></form>` +
    `<ol class="mb7">${
      (J.tasks || [])
        .map((t, i) => {
          const done = (J.rows || []).filter(r => r.t[i] != null).length;
          return `<li><span>${esc(t.title)}<small>${t.until > Date.now() ? `Muddat: ${new Date(t.until).toLocaleDateString('uz')}` : 'Muddati tugagan'} · bajardi ${done}/${(J.rows || []).length}</small></span><span></span><button class="lk3b" data-v7del="${t.id}" data-id="${c.id}">O‘chirish</button></li>`;
        })
        .join('') || '<p class="nt3">Hali vazifa yo‘q.</p>'
    }</ol>`
  );
}
function jur7(c) {
  const J = jrLoad7(c.id);
  if (J.ld) return '<p class="nt3">Yuklanmoqda…</p>';
  const T = J.tasks || [],
    L = J.lives || [];
  if (!(J.rows || []).length) return '<p class="nt3">Sinfda hali talaba yo‘q.</p>';
  return (
    `<div class="jr7"><table><thead><tr><th>Talaba</th>${T.map((t, i) => `<th title="${esc(t.title)}">V${i + 1}</th>`).join('')}${L.map((l, i) => `<th title="${esc(l.title)}">S${i + 1}</th>`).join('')}<th>O‘rtacha</th></tr></thead><tbody>` +
    `${J.rows
      .slice()
      .sort((a, b) => b.avg - a.avg)
      .map(
        r =>
          `<tr><td>${esc(r.name)}</td>${r.t.map(pct7).join('')}${r.l.map(pct7).join('')}<td><b>${r.avg}</b></td></tr>`,
      )
      .join('')}</tbody></table></div><p class="nt3">V — vazifa, S — jonli seminar. Ball 100 dan.</p>`
  );
}
function sem7(c) {
  return `<p class="nt3">Mashqni tanlang: xona ochiladi, talabalar kod yoki QR bilan telefondan kiradi. Natija sinf jurnaliga yoziladi.</p><form class="nc7" data-s7new="${c.id}">${pick7(c.fan, 1)}<button class="bn3 bp3" type="submit">Jonli o‘yinni boshlash</button></form>`;
}
mem7 = (id, tab = 'a') => {
  const c = (US7?.cls || []).find(x => x.id === id);
  if (!c)
    return page4('Sinf', [], '<section class="sb4x"><p>Sinf topilmadi. <a href="#/ustoz">Ustoz</a></p></section>');
  let body = '';
  if (tab === 'v') body = vaz7(c);
  else if (tab === 'j') body = jur7(c);
  else if (tab === 's') body = sem7(c);
  else {
    if (!MB7[id]) {
      MB7[id] = { ld: 1 };
      api({ a: 'web.cls.members', token: SES, id }).then(r => {
        MB7[id] = r.ok ? r : { list: [] };
        route();
      });
    }
    const L = MB7[id].list;
    body = !L
      ? '<p class="nt3">Yuklanmoqda…</p>'
      : L.length
        ? `<ol class="mb7">${L.map(m => `<li><span>${esc(m.name || 'Talaba')}</span><small>${new Date(m.ts).toLocaleDateString('uz')}</small><button class="lk3b" data-c7k="${m.n}" data-ts="${m.ts}" data-id="${id}">Chiqarish</button></li>`).join('')}</ol>`
        : '<p class="nt3">Hali talaba yo‘q. Havolani yuboring.</p>';
  }
  return page4(
    esc(c.nom),
    [],
    `<section class="sb4x"><nav class="bc3"><a href="#/ustoz">Ustoz</a><span>/</span><b>${esc(c.nom)}</b></nav>${tabs7(id, tab)}${body}</section>`,
  );
};
const _ust7b = V.ustoz;
V.ustoz = a => (a?.[1] === 'sinf' && a[2] && US7?.ust ? mem7(a[2], a[3] || 'a') : _ust7b(a));

V.sc = a => {
  const id = String(a?.[1] || '');
  if (guest)
    return `<div class="v3 kz3"><h1>Sinfga taklif</h1><p class="nt3">Ustoz sizni sinfiga taklif qildi: vazifa, test va natijalar shu sinfda yuritiladi.</p><button class="bn3 bp3" data-login>Sinfga qo‘shilamiz</button></div>`;
  if (!CV7[id]) {
    CV7[id] = { ld: 1 };
    api({ a: 'web.cls.view', token: SES, id }).then(r => {
      CV7[id] = r;
      route();
    });
  }
  const C = CV7[id];
  if (C.ld) return '<div class="v3 kz3"><p class="nt3">Yuklanmoqda…</p></div>';
  if (!C.ok) return page4('Sinf', [], '<section class="sb4x"><p>Sinf topilmadi yoki siz a’zo emassiz.</p></section>');
  const go = g => (String(g).startsWith('u-') ? `#/u/${String(g).slice(2)}` : `#/o/${g}`);
  return page4(
    esc(C.nom),
    [],
    `<section class="sb4x"><p class="nt3">Ustoz: <b>${esc(C.ustoz)}</b></p><h2 class="h7">Vazifalar</h2><ol class="mb7">${C.tasks.map(t => `<li><span>${esc(t.title)}<small>${t.open ? `Muddat: ${new Date(t.until).toLocaleDateString('uz')}` : 'Muddati tugagan'}</small></span>${pct7(t.my)}${t.open ? `<a class="bn3 ${t.my == null ? 'bp3' : 'bg3'} bs3" href="${go(t.gid)}">${t.my == null ? 'Boshlash' : 'Qayta'}</a>` : '<span></span>'}</li>`).join('') || '<p class="nt3">Hozircha vazifa yo‘q.</p>'}</ol>` +
      `<h2 class="h7" style="margin-top:22px">Sinf reytingi</h2><ol class="rk5">${C.rating.map(r => `<li${r.me ? ' class="me"' : ''}><i>${r.o}</i><span>${esc(r.name)}</span><b>${r.ball}</b></li>`).join('')}</ol></section>`,
  );
};

document.addEventListener('submit', e => {
  const v = e.target.closest('[data-v7new]'),
    s = e.target.closest('[data-s7new]');
  if (!v && !s) return;
  e.preventDefault();
  const f = v || s,
    gid = f.querySelector('[data-g7]')?.value;
  if (!gid) {
    toast('Bu fanda mashq yo‘q');
    return;
  }
  if (v) {
    api({
      a: 'web.cls.task.new',
      token: SES,
      id: v.dataset.v7new,
      gid,
      until: Date.now() + +f.querySelector('[data-v7d]').value * 864e5,
    }).then(r =>
      res7(r, () => {
        toast('Vazifa berildi');
        JR7[v.dataset.v7new] = null;
        route();
      }),
    );
    return;
  }
  api({ a: 'web.live.new', token: SES, gid, cls: s.dataset.s7new }).then(r => {
    if (r.ok) {
      LV = { code: r.code, host: 1 };
      JR7[s.dataset.s7new] = null;
      location.hash = `#/live/${r.code}`;
    } else toast(r.err === 'type' ? 'Jonli seminar uchun viktorina turidagi mashqni tanlang.' : 'Xona ochilmadi.');
  });
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-v7del]');
  if (!t) return;
  uiAsk('Vazifa o‘chirilsinmi? Talabalar uni ko‘rmay qoladi.', { ok: 'O‘chirish', danger: 1 }).then(y => {
    if (y)
      api({ a: 'web.cls.task.del', token: SES, id: t.dataset.id, tid: t.dataset.v7del }).then(() => {
        JR7[t.dataset.id] = null;
        route();
      });
  });
});

/* ---------- 4-bosqich: ustozlar katalogi #/ustozlar va ustoz sahifasi #/ustozlar/<kod> (kirishsiz) ---------- */
let UL7 = null;
const UP7 = {};
const fanN7 = id => esc(fans7().find(f => f.id === id)?.n || id);
const ucard7 = u =>
  `<a class="cl7 uc7" href="#/ustozlar/${esc(u.kod)}"><b>${esc(u.ism)}</b><small>${esc(u.ish || '')}</small><small>${u.cls.length} sinf · ${u.cls.reduce((a, c) => a + c.n, 0)} talaba · ${[...new Set(u.cls.map(c => fanN7(c.fan)))].join(', ')}</small></a>`;
V.ustozlar = a => {
  const kod = String(a?.[1] || '').toLowerCase();
  setTimeout(fx2, 0);
  if (!kod) {
    if (!UL7) {
      UL7 = { ld: 1 };
      api({ a: 'web.ust.list' }).then(r => {
        UL7 = r.ok ? r : { list: [] };
        route();
      });
    }
    return page4(
      'Ustozlar',
      [],
      `<section class="sb4x"><p class="nt3">Ochiq sinflar: ustozni tanlang, sinfga havola bilan qo‘shiling — vazifalar va reyting ustoz bilan.</p>` +
        `${UL7.ld ? '<p class="nt3">Yuklanmoqda…</p>' : (UL7.list || []).length ? `<div class="cl7s">${UL7.list.map(ucard7).join('')}</div>` : '<p class="nt3">Hozircha ochiq sinf yo‘q. Ustozmisiz? <a href="#/ustoz">Sinf oching</a>.</p>'}</section>`,
    );
  }
  if (!UP7[kod]) {
    UP7[kod] = { ld: 1 };
    api({ a: 'web.ust.page', kod }).then(r => {
      UP7[kod] = r;
      route();
    });
  }
  const U = UP7[kod];
  if (U.ld) return '<div class="v3 kz3"><p class="nt3">Yuklanmoqda…</p></div>';
  if (!U.ok)
    return page4(
      'Ustoz',
      [],
      '<section class="sb4x"><p>Sahifa topilmadi yoki yopiq. <a href="#/ustozlar">Ustozlar</a></p></section>',
    );
  return page4(
    esc(U.ism),
    [],
    `<section class="sb4x"><nav class="bc3"><a href="#/ustozlar">Ustozlar</a><span>/</span><b>${esc(U.ism)}</b></nav>${U.ish ? `<p class="nt3">${esc(U.ish)}</p>` : ''}` +
      `${U.ijt.length ? `<p class="ij7">${U.ijt.map(x => `<a href="${esc(x)}" target="_blank" rel="noopener">${esc(x.replace(/^https:\/\/(www\.)?/, ''))}</a>`).join('')}</p>` : ''}` +
      `<h2 class="h7">Ochiq sinflar</h2><ol class="mb7">${U.cls.map(c => `<li><span>${esc(c.nom)}<small>${fanN7(c.fan)} · ${c.n} talaba</small></span><span></span><a class="bn3 bp3 bs3" href="#/s/${esc(c.kod)}">Qo‘shilish</a></li>`).join('') || '<p class="nt3">Hozircha ochiq sinf yo‘q.</p>'}</ol></section>`,
  );
};

/* ---------- 5-bosqich: VIP sotib olish (qo'lda to'lov, admin ✅), Admin panel — ustozlar va to'lanadigan ulushlar ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-v7buy]');
  if (!b) return;
  e.preventDefault();
  if (guest || !SES) {
    login(true);
    return;
  }
  if (US7?.manual == null) {
    api({ a: 'web.ust.me', token: SES }).then(r => {
      US7 = r.ok ? r : { manual: '' };
      b.click();
    });
    return;
  } // narxlar sahifasidan: rekvizit hali yuklanmagan
  const man = US7.manual || '',
    v = VIPN3();
  // 16.11 audit: asosiy yo'l — Payme (darhol ochiladi); qo'lda o'tkazma — «boshqa usul» ichida
  mdl(
    `<h3>Ustozlar tarifi (VIP) · 30 kun</h3><p class="sub2">${v ? `Bugungi narx: ${NARX3(v, VIPW3())}. ` : ''}Premiumdagi hamma imkoniyat; sinf, talaba va AI cheksiz. Payme orqali to‘lasangiz VIP darhol ochiladi.</p>` +
      `<div class="acts2" style="margin-top:14px"><button class="ghost" data-x>Yopish</button><button class="pill" data-pmvip>Payme orqali to‘lash</button></div>` +
      (man
        ? `<details class="alt7" style="margin-top:14px"><summary>Boshqa usul: karta orqali o‘tkazma</summary><p class="sub2">Rekvizitga o‘tkazing, so‘ng «To‘lov qildim» ni bosing — admin tasdiqlagach VIP ochiladi va Telegram’ga xabar keladi.</p><pre class="mn3">${esc(man)}</pre>` +
          `<label class="yf3"><b>Izoh</b><small>Karta oxirgi 4 raqami yoki to‘lov vaqti</small><input data-v7n maxlength="150"></label><div class="acts2" style="margin-top:10px"><button class="ghost" data-v7ok>To‘lov qildim</button></div></details>`
        : ''),
  );
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-v7ok]');
  if (!b) return;
  b.disabled = true;
  api({ a: 'web.vip.buy', token: SES, note: document.querySelector('[data-v7n]')?.value || '' }).then(r => {
    const M = {
      method: 'To‘lov hozircha qabul qilinmayapti.',
      slow: 'Juda ko‘p urinish. Birozdan keyin.',
      noust: 'Ustoz akkauntingiz bloklangan. Admin bilan bog‘laning.',
    };
    mdl(
      r.ok
        ? `<h3>To‘lov tekshirilmoqda</h3><p class="sub2">${r.dup ? 'So‘rovingiz avvalroq yuborilgan. ' : ''}Admin to‘lovni tekshirib tasdiqlaydi — VIP ochilgach Telegram’ga xabar keladi.</p><div class="acts2"><button class="pill" data-x>Yaxshi</button></div>`
        : `<h3>Yuborilmadi</h3><p class="sub2">${M[r.err] || PMERR[r.err] || 'So‘rov yuborilmadi. Qayta urinib ko‘ring.'}</p><div class="acts2"><button class="pill" data-x>Yopish</button></div>`,
    );
  });
});
