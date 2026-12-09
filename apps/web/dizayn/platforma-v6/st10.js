/* ---------- 11.11 tun (8-poll, Figma «Maket v2» tasdiqlangan): telefon = kompyuterning kichik varianti.
   Har bo'lim bir xil qolip: sarlavha → sariq «keyingi qadam» kartasi (matn + tugma bir qatorda) → ingichka qator → kartalar to'ri.
   Header bir qator (logo + 4 rol + avatar); seriya va coin faqat Profilda. Mantiq oldingi qatlamlarniki. ---------- */
const top10 = (h1, k, t, cta, row) =>
  `<header class="rh4 tp10"><h1>${h1}</h1><div class="hr10"><div><small>${k}</small><b>${t}</b></div>${cta}</div>${row ? `<div class="rw10">${row}</div>` : ''}</header>`;
const pg10 = (cls, top, body) => {
  setTimeout(fx2, 0);
  return `<div class="v2 v3 rp4 p10 ${cls}">${top}${body}${foot2()}</div>`;
};
const tb10 = (attr, i, n, lock) =>
  `<button class="t9 gs8${lock ? ' pl9' : ''}" ${attr}><span>${ic2(i, 20)}</span><b>${n}</b>${lock ? lock9() : ''}</button>`;
const c10 = (tag, attr, t, m, dim) =>
  `<${tag} class="c10 gs8${dim ? ' off' : ''}" ${attr}><b>${t}</b><small>${m}</small></${tag}>`;
const cg10 = L => `<div class="cg10">${L.join('')}</div>`;
const ld10 = h =>
  pg10(
    '',
    `<header class="rh4 tp10"><h1>${h}</h1></header>`,
    '<section class="sb4x"><p class="nt3">Yuklanmoqda…</p></section>',
  );

/* ----- TALABA: talaba.js («Dosye stoli», 14.11) ----- */

/* ----- ABITURIYENT: markaz; ichki sahifalar alohida ----- */
function abTop10() {
  const nx = (AP.plan?.steps || []).find(s => !s.done) || null,
    open = (AP.mocks || []).find(m => !m.finished_at && new Date(m.deadline_at) > new Date()),
    rest = (AP.plan?.steps || []).filter(s => !s.done && s !== nx);
  const cta = open
    ? `<a class="bn3 bp3" href="#/aplus/a/${open.id}">Davom etamiz</a>`
    : nx
      ? `<button class="bn3 bp3" ${nx.key === 'variant' ? `data-apvar="${nx.variant}"` : `data-apgo="${PA5[nx.key]}"`}>Boshlaymiz</button>`
      : '<button class="bn3 bp3" data-apgo="smart.start">Yana mashq</button>';
  return top10(
    AP.days_left != null ? `Sertifikatgacha ${AP.days_left} kun` : 'Milliy sertifikatga tayyorlanamiz',
    open
      ? 'Tugallanmagan sinov · vaqt ketmoqda'
      : nx
        ? `Keyingi qadam · ${esc(nx.detail || '')}`
        : 'Bugungi reja bajarildi',
    open ? 'Sinovni yakunlaymiz' : nx ? esc(nx.title) : 'Ertaga yangi reja',
    cta,
    `<b>Bugungi reja</b><span class="fl10">${rest.length ? rest.map(s => esc(s.title)).join(' · ') : AP.review_due ? `Takrorlash: ${AP.review_due}` : 'Hammasi bajarildi'}</span><button class="bn3 bp3 bs3" data-ab10>Ko‘ramiz</button>`,
  );
}
V.abituriyent = () => {
  if (guest)
    return pg10(
      'ab9',
      top10(
        'Milliy sertifikatga tayyorlanamiz',
        'A+ dasturi · rasmiy format, 75 ball',
        'Diagnostikadan boshlaymiz',
        '<button class="bn3 bp3" data-login>Kiramiz</button>',
      ),
      sec9(
        'imk',
        'Ichkarida',
        grid9([
          t9('#/abituriyent', I3.tm, '10 ta variant', '', 1),
          t9('#/abituriyent', I3.bolt, 'Blits'),
          t9('#/abituriyent', I3.tm, 'Kunlik test'),
          t9('#/abituriyent', I3.mq, 'Mavzu mashqlari'),
          t9('#/abituriyent', I3.ok, 'Takrorlash'),
          t9('#/abituriyent', I3.fan, 'Musobaqa'),
          t9('#/abituriyent', I3.sem, 'Guruh darslari', '', 1),
          t9('#/abituriyent', I3.doc, 'AI tushuntirish', '', 1),
        ]).replace(/<a /g, '<a data-h ') + needIn9,
      ),
    ); // 14.11: karta bosilsa — kirish oynasi (qoida.js)
  if (!AP) {
    apWait5();
    return ld10('Abituriyent');
  }
  if (AP.err) return wrap5('#/abituriyent', _ap5(['aplus']));
  const B = k => `data-apgo="${k}"`,
    H = u => `href="${u}"`;
  return pg10(
    'ab9',
    abTop10(),
    sec9(
      'mashq',
      'Mashq qilamiz',
      grid9([
        tb10(B('daily.start'), I3.tm, 'Kunlik test'),
        tb10(B('blitz.start'), I3.bolt, 'Blits'),
        tb10(B('mock.random'), I3.tm, 'Tasodifiy sinov'),
        tb10(B('smart.start'), I3.bolt, 'Aqlli mashq'),
        t9('#/aplus/mashq', I3.mq, 'Mavzular'),
        t9('#/aplus/takrorlash', I3.ok, AP.review_due ? `Takrorlash · ${AP.review_due}` : 'Takrorlash'),
        t9('#/aplus/musobaqa', I3.fan, 'Musobaqa'),
      ]),
    ) +
      sec9(
        'var',
        'Variantlar',
        grid9(
          (AP.variants || []).map(v => {
            const lock = !v.is_free && !AP.premium;
            return tb10(lock ? 'data-aplock' : `data-apvar="${v.number}"`, I3.doc, `${v.number}-variant`, lock);
          }),
        ),
      ) +
      sec9(
        'natija',
        'Natijangiz',
        grid9([t9('#/aplus/natijalar', I3.ok, 'Natijalar'), t9('#/aplus/reyting', I3.fan, 'Reyting')]),
      ) +
      sec9('dars', 'Guruhda o‘qiymiz', grid9([t9('#/aplus/dars', I3.sem, 'Guruh darslari', '', 1)])) +
      sec9(
        'yana',
        'Yana',
        grid9([
          t9('#/aplus-klub', I3.key, 'Premium klub', '', 1),
          t9('#/savollar-bank', I3.mq, 'Savollar banki'),
          t9('#/xabarlar', I3.doc, 'Xabarlar'),
          t9('#/yordam', I3.ok, 'Yordam'),
          t9('#/aplus/premium', I3.key, AP.premium ? 'Premium faol' : 'Premium'),
        ]),
      ),
  );
};

/* ----- USTOZ: bosh sahifa, sinf xonasi va dars — studiya.js (14.11, 24-poll). Bu qatlamda faqat mehmon sahifasi qoldi ----- */
const _us10 = V.ustoz;
const ustG10 = () =>
  pg10(
    'u8',
    top10(
      'Seminarni 2 daqiqada boshlaymiz',
      'Ustozlar uchun · bepul · 2 ta sinf va 60 talabagacha',
      'Savol doskada, javob telefonda, natija jurnalda',
      '<button class="bn3 bp3" data-login>Sinf ochamiz</button>',
    ),
    sec9(
      'imk',
      'Ichkarida',
      cg10([
        c10('div', '', 'Jonli seminar', 'Doska, QR va pult. Proyektor yetarli.'),
        c10('div', '', 'Sinf va jurnal', 'Vazifa berasiz, kim bajarganini ko‘rasiz.'),
        c10('div', '', 'O‘z mashqingiz', 'Konstruktorda qo‘lda yoki AI yordamida.'),
        c10('a', 'href="/#/ustoz"', 'Batafsil', 'Ustozlar uchun sahifa'),
      ]),
    ) +
      '<section class="sb4x"><p class="nt3">Kirish Telegram orqali. Ustozlik arizasi tasdiqlangach sinf ochasiz.</p></section>',
  );
V.ustoz = a => (guest && !a?.[1] ? ustG10() : _us10(a));
document.addEventListener('click', e => {
  if (!e.target.closest('[data-ab10]')) return;
  const nx = (AP?.plan?.steps || []).find(s => !s.done) || null;
  mdl(`<div class="ap5 md10">${bosh5(nx) || '<p class="nt3">Bugungi reja bajarildi.</p>'}</div>`);
});

/* ----- EKSPERT ----- */

/* ----- PROFIL (20.11, 24-poll 13–20): bitta oq karta (ism, ID, tarif, chiplar, unvon chizig'i) → So'nggi natijalar (5) → Sozlamalar → bitta ro'yxat ----- */
let PFR = null; // ustoz darsi ballari (web.dosye.my) — talaba sahifasidagi «Natijalarim» shu yerga ko'chdi
const pfRuns = () => {
  if (PFR === null && SES) {
    PFR = [];
    api({ a: 'web.dosye.my', token: SES })
      .then(r => {
        PFR = (r.runs || []).filter(x => x.b != null);
        if (/^#\/profil/.test(location.hash)) route();
      })
      .catch(() => {});
  }
  return PFR || [];
};
const row10 = (tag, attr, n, m) =>
  `<${tag} class="pr20r" ${attr}><b>${n}</b>${m ? `<small>${m}</small>` : ''}<span aria-hidden="true">›</span></${tag}>`;
function pf10() {
  if (!WHO && !V._wl8) {
    V._wl8 = 1;
    whoLoad();
  }
  if (typeof apLoad === 'function' && !AP) apLoad();
  const r = rankOf(ME.xp || 0),
    i = RANKS.indexOf(r),
    nx = RANKS[i + 1],
    pc = nx ? Math.max(3, Math.round((((ME.xp || 0) - r[3]) / (nx[3] - r[3])) * 100)) : 100,
    role = WHO?.admin ? 'Admin' : ME.staff ? 'Ustoz' : 'Talaba';
  const N = [
    ...pfRuns().map(x => [`#/talaba/xulosa/${x.id}`, esc(x.nm), `${x.b} ball · ustoz darsi`]),
    ...Object.keys(MYRES)
      .map(id => [BY[id], MYRES[id]])
      .filter(x => x[0])
      .map(([g, m]) => [`#/o/${g.id}`, esc(g.title), `${m.ok} / ${m.n} · ${esc((FANS[g.fan] || [''])[0])}`]),
  ].slice(0, 5);
  const top = `<section class="sb4x pr20" data-lv="${esc(r[1])}"><span class="pr20a">${av(ME.name || 'D')}</span><div><h2>${esc(ME.name || 'Foydalanuvchi')}</h2><p class="pr20m">${role}${AP?.profile_no ? ` · ID ${hjno(AP.profile_no)}` : ''}</p>
  <div class="pr20c"><span>🔥 ${ME.streak || 0} kun</span><span>${fmt2(ME.xp || 0)} XP</span><span>${fmt2(ME.coin || 0)} coin</span>${ME.place ? `<span>${ME.place}-o‘rin</span>` : ''}</div>
  <div class="pr20u"><b>${esc(r[1])}${nx ? ` → ${esc(nx[1])}` : ''}</b><i><s style="width:${pc}%"></s></i><small>${nx ? `${fmt2(nx[3] - (ME.xp || 0))} XP qoldi` : 'eng yuqori unvon'}</small></div></div></section>`;
  return pg10(
    'pf10',
    top,
    (N.length
      ? sec9(
          'nat',
          'So‘nggi natijalar',
          `<div class="pr20l">${N.map(([u, n, m]) => row10('a', `href="${u}"`, n, m)).join('')}</div>`,
        )
      : '') +
      sec9('soz', 'Sozlamalar', '<div class="pr20l"><!--soz--></div>') +
      sec9(
        'hisob',
        'Hisob',
        `<div class="pr20l">${[
          row10('a', 'href="#/reyting"', 'Reyting', ME.place ? `${ME.place}-o‘rin` : ''),
          row10('a', 'href="#/nishonlar"', 'Nishonlar'),
          row10('a', 'href="#/dokon"', 'Do‘kon'),
          row10('a', 'href="#/sertifikat"', 'Guvohnoma'),
          row10('a', `href="${ME.premium ? MINI_PREM : '#/narx'}"`, ME.premium ? 'Premium faol' : 'Premium va narxlar'),
          ME.staff || US7?.ust ? row10('a', 'href="#/ustoz"', 'Ustoz studiyasi') : '',
          US7?.ust ? row10('button', 'data-stu="acc" data-v="pul"', 'Ustoz ulushi') : '',
          US7?.ust ? row10('button', 'data-stu="acc" data-v="prof"', 'Ustoz sahifam') : '',
          WHO?.admin ? row10('a', 'href="#/admin"', 'Admin panel ↗') : '',
          row10('a', 'href="https://t.me/doyse_uz_bot/app"', 'Telegram ilovasi'),
          tlfKor10() ? row10('a', 'href="/?site=0"', 'Telefon ko‘rinishi', 'Doyse ilovasi') : '',
          row10('button', 'data-logout', 'Chiqish'),
        ].join('')}</div>`,
      ) +
      `<p class="nt3 lg4"><a href="/maxfiylik">Maxfiylik siyosati</a> · <a href="/shartlar">Foydalanish shartlari</a> · <button class="lk3b" data-ck4>Cookie sozlamalari</button></p>`,
  );
}
V.profil = () => (guest ? loginNeed() : pf10());
// 25.11 (DOY-0022): telefonda «Kompyuter ko'rinishi» (dy_site=1) tanlangan bo'lsa — Mini App'ga qaytish; ?site=0 ni ldr.js o'qiydi. Telegram ichida (tg_init) emas — u yerda yo'naltirish yo'q
const tlfKor10 = () => {
  try {
    return (
      sget('dy_site') === '1' &&
      !sessionStorage.getItem('tg_init') &&
      Math.min(screen.width, screen.height) < 768 &&
      matchMedia('(pointer:coarse)').matches
    );
  } catch (e) {
    return false;
  }
};
// 12.11 (11-qaror): Mini App'dagi «Ismni tuzatish» bilan bir xil amal (me.rename, bir marta) — sayt sessiyasi 'ws:' orqali
const fio10 = name =>
  api({ a: 'me.rename', init: 'ws:' + SES, name }).then(r => {
    if (r.err === 'name') {
      fio7(name, 1, fio10, 'Ism-familiyani o‘zgartirish', 'Faqat bir marta o‘zgartiriladi. Keyin — admin orqali.');
      return;
    }
    if (r.err === 'once') {
      ME.fio = 1;
      rerender();
      toast('Ism avval tasdiqlangan. Yana o‘zgartirish — admin orqali.');
      return;
    }
    if (!r.ok) {
      toast('Xato. Qayta urinib ko‘ring.');
      return;
    }
    ME.fio = 1;
    ME.name = r.name || name;
    if (r.stok) {
      STOK = r.stok;
      sset('dy_stok', r.stok);
    }
    rerender();
    toast('Ism-familiya saqlandi');
  });

/* A+ ichki sahifalari: sarlavha o'z nomi bilan (st5 ularni ota-tab nomi bilan chiqarardi) */
const AT10 = {
  takrorlash: 'Takrorlash',
  reyting: 'Reyting',
  musobaqa: 'Musobaqa',
  natijalar: 'Natijalar',
  dars: 'Guruh darslari',
};
const _ap10 = V.aplus;
V.aplus = a => {
  const h = _ap10(a),
    t = AT10[a?.[1]];
  return t && !a[2] ? h.replace(/<h1>[^<]*<\/h1>/, `<h1>${t}</h1>`) : h;
};

/* Ichki sahifalar ham shu qolipda: 1120px ustun, bir xil sarlavha va yon bo'shliq. Bosh (landing) va to'liq ekranli doska/pleyerlarga tegilmaydi. */
const FS10 = /^#\/(seminar|live|pult|sc|o\/|aplus\/a\/)/;
function shell10() {
  const v = $('vw'),
    e = v?.firstElementChild,
    h = location.hash,
    off = /^#?\/?$/.test(h) || FS10.test(h);
  v?.classList.toggle('w10', !off);
  v?.classList.toggle('hm10', /^#?\/?$/.test(h));
  if (!e) return; // hm10: footer faqat Bosh sahifada
  if (e.classList.contains('rp4')) {
    e.classList.add('p10');
    e.querySelector(':scope>.rh4')?.classList.add('tp10');
  } else if (e.classList.contains('v3') || e.classList.contains('v2')) e.classList.add('g10');
}
/* Orqaga: tablar va kicker olib tashlangach ichki sahifada qaytish yo'li — o'z rol bo'limiga; rol noma'lum yoki chuqur sahifada brauzer tarixi bo'yicha */
const BK10 = {
  abt: ['#/abituriyent', 'Sertifikat'],
  tal: ['#/talaba', 'Fanlar'],
  ust: ['#/ustoz', 'Studiya'],
  eks: ['#/ekspert', 'Kurslar'],
};
function back10() {
  const v = $('vw'),
    e = v?.firstElementChild,
    S = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean),
    k = S[0];
  if (
    !e ||
    !k ||
    FS10.test(location.hash) ||
    e.querySelector('.bk10,.bc3,.stu-ef') || // doska: o'z «Chiqish»i bor, qo'shimcha qator to'rni surib yuboradi
    e.matches?.('.stu-ef') ||
    ((S.length === 1 || k === 'talaba') && /^(abituriyent|talaba|ustoz|ekspert|profil|reyting|akademiya|kurs)$/.test(k))
  )
    return; // talaba tablari — orqaga tugmasiz
  const r = BK10[RLMAP4[k]],
    up = S.length > 1 && V[k] && !/^(aplus|ustoz)$/.test(k) ? [`#/${k}`, 'Orqaga'] : S.length > 2 ? null : r;
  e.insertAdjacentHTML(
    'afterbegin',
    up
      ? `<a class="bk10" href="${up[0]}">${ic2(I3.go, 16)}${up[1]}</a>`
      : '<button class="bk10" data-bk10>' + ic2(I3.go, 16) + 'Orqaga</button>',
  );
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-bk10]')) history.length > 1 ? history.back() : (location.hash = '#/');
});
const _rtS10 = route;
route = (...a) => {
  _rtS10(...a);
  shell10();
  back10();
};

/* Narxlar: rol bo'yicha 4 karta emas, monetizatsiya bo'yicha 3 daraja — Bepul (hammasi cheklangan), Premium (erkin), VIP (cheklovsiz) */
// 16.11 audit: har tarifda «kim uchun» satri; VIP — ustozlar tarifi; narx serverdan kelmasa sotib olish tugmasi ko'rinmaydi
// 16.11 «Bugungi narx» (9-poll): tarif — obyekt {r,n,p,w,per,kim,s,L,u,b,at,can,hot}; p — narx (so‘m, 0 = bepul, null = hali yo‘q), w — chizilgan odatiy narx
const TR10 = () => {
  const v = VIPN3(),
    m = STATS.p?.m || 0;
  return [
    {
      r: 'bepul',
      n: 'Bepul',
      p: 0,
      w: 0,
      per: 'doimo',
      kim: 'Sinab ko‘rmoqchi bo‘lgan har kim uchun',
      s: 'Asosiy bo‘limlar kunlik chegara bilan',
      L: [
        'Aqlli mashq, Blits va Diagnostika — kuniga 1 martadan',
        'Fan imtihoni — haftasiga 1 marta',
        'Telegram botda kuniga 3 ta test savoli',
        'A+: 1-variant, kunlik test, kuniga 10 ta mashq savoli va 1 ta Blits',
        'Kazusning qisqasi, videoning boshi',
        'Jonli seminar va reyting',
        'Ustozga: 2 ta sinf, 60 talaba, AI oyiga 20',
      ],
      u: '#/',
      b: 'Bepul boshlash',
      at: ' data-login',
      can: 1,
    },
    {
      r: 'premium',
      n: 'Premium',
      p: m || null,
      w: PREMW3(),
      per: 'oyiga',
      kim: 'Har kuni tayyorlanayotgan abituriyent va talaba uchun',
      s: PREMY3() || 'Erkin foydalanish',
      L: [
        'A+ va barcha fanlar 1 obunada',
        'A+ ning hamma variantlari, cheksiz mashq va Fan imtihoni',
        'To‘liq video va kartochkalar',
        'AI tushuntirish va yozma kazus bahosi',
        'Duel va Premium klub',
      ],
      u: '#/narx',
      b: 'Premium olish',
      at: ' data-pmpr',
      can: !!m,
    },
    {
      r: 'vip',
      n: 'VIP',
      p: v || null,
      w: VIPW3(),
      per: '30 kunga',
      kim: 'Hech qanday cheklovsiz ishlamoqchi bo‘lgan o‘quvchi va ustoz uchun',
      s: 'Cheklovsiz · Premium ham ichida',
      L: [
        'Premiumdagi hamma imkoniyat — o‘zingiz uchun',
        'Sinflar va talabalar soni cheksiz (bepulda 2 sinf, 60 talaba)',
        'AI bilan mashq yaratish cheksiz (bepulda oyiga 20)',
        'Jonli seminar, doska, pult va jurnal',
        'Talabalar natijasi va uyga vazifalar',
      ],
      u: '#/narx',
      b: 'VIP olish',
      at: ' data-v7buy',
      can: !!v,
      hot: 1,
    },
  ];
};
/* «Sud muhri va hujjat»: har tarif — bir xil hujjat varag'i; chegirmali kartada qiyshiq ikki halqali «BUGUNGI NARX» muhri (bezak, aria-hidden) */
const muhr16 = id =>
  `<svg class="mh16" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><defs><path id="mh16${id}" d="M22,60a38,38 0 1,1 76,0a38,38 0 1,1 -76,0"/></defs>` +
  `<circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="60" cy="60" r="51" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="60" cy="60" r="30" fill="none" stroke="currentColor" stroke-width="1.5"/>` +
  `<text font-size="10.5" font-weight="800" fill="currentColor"><textPath href="#mh16${id}" textLength="232" lengthAdjust="spacing">BUGUNGI NARX · BUGUNGI NARX ·</textPath></text>` +
  `<path d="M60 39l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill="currentColor"/><text x="60" y="71" text-anchor="middle" font-size="11" font-weight="800" letter-spacing="1.5" fill="currentColor">Doyse</text></svg>`;
const card16 = (x, i) => {
  const o = OFF3(x.p, x.w);
  return (
    `<article class="nk16 rv2${x.hot ? ' hot' : ''}" data-pr="${x.r}">${x.hot ? '<p class="rb16">Tavsiya etamiz</p>' : ''}` +
    `<header><small>Tarif № ${i + 1}</small><h3>${x.n}</h3></header>` +
    `<div class="pz16${o ? ' on' : ''}"><p class="ow16p">${o ? `<s>${fmt2(x.w)} so‘m</s> <small>odatiy narx</small>` : '&nbsp;'}</p>` +
    `<p class="nw16">${x.p == null ? '<b class="tx16">Narx tez orada</b>' : `<b>${fmt2(x.p)}</b> so‘m <small>${x.per}</small>`}</p>` +
    `<p class="of16p">${o ? `<span class="of16">−${o}%</span>` : '&nbsp;'}</p>${o ? muhr16(x.r) : ''}</div>` +
    `<p class="kim10">${x.kim}</p><small class="sb16">${x.s}</small><ul>${x.L.map(z => `<li>${ic2(I3.ok, 15)}${z}</li>`).join('')}</ul>${x.can ? bt3(x.u, x.b, x.hot ? 'p' : 'g', x.at) : ''}</article>`
  );
};
// taymer — sof hisob (test: apps/api/test/narx16.unit.mjs): Toshkent (UTC+5, yozgi vaqt yo'q) bo'yicha shu kungi 23:59:59 gacha qolgan soniya; yarim tunda 86399 dan qayta
function vaqt16(ms) {
  const D = 864e5,
    t = (((ms + 18e6) % D) + D) % D;
  return 86399 - Math.floor(t / 1e3);
}
function hms16(s) {
  return [(s / 3600) | 0, ((s / 60) % 60) | 0, s % 60].map(x => String(x).padStart(2, '0')).join(':');
}
function lbl16(s) {
  const h = (s / 3600) | 0,
    m = ((s / 60) % 60) | 0;
  return `Bugungi narx tugashiga ${h ? h + ' soat ' : ''}${m} daqiqa qoldi`;
}
price3 = () => {
  const T = TR10(),
    d = T.some(x => OFF3(x.p, x.w)),
    s = vaqt16(Date.now());
  return (
    `<section class="sc3 nx16" id="narx3">${sh3('Narxlar', 'Bepul, Premium, VIP', 'Bepulda asosiy bo‘limlar kunlik chegara bilan ochiq; cheksiz mashq, duel, kartochka va AI Premiumda. VIP — Premium va ustoz uchun cheklovsiz.')}` +
    (d
      ? `<p class="tm16" role="timer" aria-label="${lbl16(s)}" data-tm16><b>Bugungi narx</b><span aria-hidden="true">·</span>tugashiga <time>${hms16(s)}</time></p>`
      : '') +
    `<div class="pr16">${T.map(card16).join('')}</div>` +
    (d
      ? '<p class="lg16">Odatiy narx — kurs va material qiymati asosida belgilangan. Bugungi narx Toshkent vaqti bilan 23:59 gacha amal qiladi.</p>'
      : '') +
    `<div class="acts2" style="justify-content:center;margin:14px 0 4px"><button class="bn3 bg3" data-trial10>3 kun bepul sinab ko‘rish</button></div>` +
    `<p class="nt3">Ekspert kurslari alohida sotiladi. To‘lov Payme orqali yoki Telegram ilovasida; pul avtomatik yechilmaydi.</p></section>`
  );
};
// har soniya yangilanadi; sahifadan chiqilganda (route) to'xtaydi. aria-label — faqat daqiqa o'zgarganda (ekran o'quvchi har soniya o'qimasin)
let tm16 = 0;
function tick16() {
  const el = document.querySelector('[data-tm16]');
  if (!el) {
    clearInterval(tm16);
    tm16 = 0;
    return;
  }
  const s = vaqt16(Date.now()),
    l = lbl16(s);
  el.querySelector('time').textContent = hms16(s);
  if (el.getAttribute('aria-label') !== l) el.setAttribute('aria-label', l);
}
const _rt16 = route;
route = (...a) => {
  _rt16(...a);
  clearInterval(tm16);
  tm16 = document.querySelector('[data-tm16]') ? setInterval(tick16, 1e3) : 0;
};
// 12.11 28-poll: saytda Payme — Premium (pay.new), VIP (web.vip.buy) va kurs (web.ak.buy); Payme o'chiq bo'lsa — eski yo'l (Mini App / qo'lda)
const PMERR = {
  method: 'Payme hozircha yoqilmagan — Telegram ilovasida to‘lash mumkin.',
  slow: 'Juda ko‘p urinish. Bir daqiqadan keyin qayta urinib ko‘ring.',
  owned: 'Bu daraja allaqachon ochiq.',
  kurs: 'Bu kurs hozir sotuvda emas.',
  noust: 'Akkaunt bloklangan. Admin bilan bog‘laning.',
  auth: 'Kirish muddati tugagan — qayta kiring.',
  srv: 'Serverda xato. Birozdan keyin qayta urinib ko‘ring.',
  undefined: 'Tarmoq xatosi — internetni tekshiring.',
};
// 16.11 audit: Telegram'ga ogohlantirishsiz chiqarilmaydi — avval oyna; Telegram'siz (Google) hisobga «Telegramni ulash»
function tgPay10() {
  mdl(
    `<h3>To‘lov Telegramda davom etadi</h3><p class="sub2">Premium Doyse ilovasida (Telegram) rasmiylashtiriladi. To‘lovdan keyin Premium shu saytda ham ochiladi — hisob bitta.</p>${STOK ? '' : '<p class="sub2">Hisobingiz hali Telegram’ga ulanmagan. Avval ulang — natija va Premium bitta profilda bo‘ladi.</p>'}` +
      `<div class="acts2" style="margin-top:14px"><button class="ghost" data-x>Bekor</button>${STOK ? '' : '<button class="ghost" data-gl3="1">Telegramni ulash</button>'}<a class="pill" href="${MINI_PREM}" target="_blank" rel="noopener" data-x>Telegramda davom etish</a></div>`,
  );
}
function payGo(req, t, alt) {
  if (t) t.disabled = true;
  api(req).then(r => {
    if (t) t.disabled = false;
    if (r.url) {
      location.href = r.url;
      return;
    }
    if (alt && r.err === 'method') {
      alt();
      return;
    }
    toast(PMERR[r.err] || 'To‘lov ochilmadi. Qayta urinib ko‘ring.');
  });
}
document.addEventListener(
  'click',
  e => {
    const t = e.target.closest('[data-pmpr],[data-pmvip],[data-pmak]');
    if (!t) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (guest || !SES) {
      login(true);
      return;
    }
    const d = t.dataset;
    if (d.pmpr != null) {
      if (!STOK) {
        tgPay10();
        return;
      }
      payGo({ a: 'pay.new', stok: STOK, method: 'payme', site: 1 }, t, tgPay10);
      return;
    }
    if (d.pmvip != null) {
      payGo({ a: 'web.vip.buy', token: SES, method: 'payme' }, t);
      return;
    }
    const [kod, daraja] = d.pmak.split(':');
    payGo({ a: 'web.ak.buy', token: SES, kod, daraja, method: 'payme' }, t);
  },
  true,
);
// 12.11 28-poll: sinov avtomatik emas — tugma bilan, saytda ham (Mini App'dagi sub.trial; akkauntga bir marta)
document.addEventListener('click', e => {
  const t = e.target.closest('[data-trial10]');
  if (!t) return;
  if (guest || !SES) {
    login(true);
    return;
  }
  if (!STOK) {
    toast('Profil hali yuklanmadi. Birozdan keyin urinib ko‘ring.');
    return;
  }
  t.disabled = true;
  api({ a: 'sub.trial', stok: STOK }).then(r => {
    t.disabled = false;
    if (r.err === 'tgonly') {
      mdl(
        '<h3>Sinov Telegram hisobi bilan ochiladi</h3><p class="sub2">Hisobingizni Telegram’ga ulang — sinov va natijalar bitta profilda bo‘ladi.</p><div class="acts2" style="margin-top:14px"><button class="ghost" data-x>Bekor</button><button class="pill" data-gl3="1">Telegramni ulash</button></div>',
      );
      return;
    }
    toast(
      r.ok
        ? 'Premium 3 kunga ochildi.'
        : {
            used: 'Sinov avval ishlatilgan.',
            active: 'Sizda Premium faol.',
            slow: 'Biroz kuting va qayta urinib ko‘ring.',
          }[r.err] || 'Sinov yoqilmadi. Qayta urinib ko‘ring.',
    );
    if (r.ok) boot(1);
  });
});
