/* ---------- 11.11 (16-poll): Talaba va Ustoz bo'limlari Studicata uslubida — monoxrom shisha + sariq, pill tablar,
   Talaba dashboard (#/talaba), fan sahifasi chap mundarija bilan (#/doyse/<mavzu>), Ustoz dashboard (#/ustoz) — Seminar boshlash oynasi,
   sinf kartalari statistika bilan, universitet guruhlari shu ro'yxatda; butun saytda kartalar pastdan ketma-ket suzib chiqadi.
   Mantiq oldingi qatlamlarniki (v18 darsStudent/typeCard/lessonPage, st7 sinf amallari, ustoz.js TK/STAB). ---------- */

/* ----- 1. TALABA: sarlavha va pill tablar (16-poll 8) ----- */
// 11.11 UX: 6 tab → 3 (Bugun · Fanlar · Mashq). Kazus — Mashq ichida, Video — Fanlar ichida, Seminar — Bugun ichida; eski havolalar ishlaydi.
const TT8 = [
  ['u', '#/talaba', 'Bugun'],
  ['f', '#/fanlar', 'Fanlar'],
  ['m', '#/talaba/mashq', 'Mashq'],
]; // 12.11: talaba sahifasining tablari (st10)
const talH8 = (cur, h) =>
  `<header class="rh4 th8"><span class="k3">Talaba</span><h1>${h}</h1><nav class="tl3 tb8" aria-label="Talaba bo‘limlari">${TT8.map(([k, u, n]) => `<a href="${u}"${k === cur ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav></header>`;
const wrap8 = (cls, head, body) => {
  setTimeout(fx2, 0);
  return `<div class="v2 v3 rp4 ${cls}">${head}${body}${foot2()}</div>`;
};
const noHead8 = h => h.replace(/^<div class="dh8 top8">[\s\S]*?<div class="stabs" role="tablist">[\s\S]*?<\/div>/, '');
const noSh8 = h => h.replace(/<div class="hd3 rv2">[\s\S]*?<\/div>/, '');
const pc8 = (a, b) => (b ? Math.round((a / b) * 100) : 0);
Object.assign(RLMAP4, { dars: 'tal', ustozlar: 'tal', s: 'tal', sc: 'tal', seminar: 'ust', live: 'ust' }); // tepadagi rol shishasi shu sahifalarda ham yonsin

// 16-poll 6: ustoz kodi — dashboard tepasida ingichka qator (v18 joinBox/darsJoin)
// 16-poll 7: gamifikatsiya yorqin, hozirgidek
function fanCard8(f) {
  const on = f.st === 'open',
    p = fanProg(f.id);
  return on
    ? `<a class="fk8 gs8" href="#/fanlar/${f.id}" data-df="${f.id}"><span class="fi8" style="--c:${fanColor(f.id)}">${fanIcon(f.id, 22)}</span><b>${esc(f.n)}</b><small>${fanPct(f.id)}% · ${p[0]} / ${p[1]} mavzu yakunlangan</small><span class="br8"><i style="width:${fanPct(f.id)}%"></i></span></a>`
    : `<div class="fk8 gs8 off"><span class="fi8" style="--c:${fanColor(f.id)}">${fanIcon(f.id, 22)}</span><b>${esc(f.n)}</b><small>Tayyorlanmoqda</small></div>`;
}

/* ----- 2. FAN SAHIFASI: chap mundarija + o'ngda mavzu (16-poll 2–3) ----- */
function fanPage8(k) {
  if (!DF || OPENF.indexOf(DF) < 0) DF = OPENF[0] || '';
  const L = fanTopics(DF),
    fp = fanProg(DF),
    fn = (STATS.fans || []).find(f => f.id === DF)?.n || 'Fanlar';
  const chips = `<div class="fcx8">${(STATS.fans || [])
    .filter(f => f.st === 'open')
    .map(
      f =>
        `<a class="fc8x${f.id === DF ? ' on' : ''}" href="#/fanlar/${f.id}" data-df="${f.id}"><i style="background:${fanColor(f.id)}"></i>${esc(f.n)}</a>`,
    )
    .join(
      '',
    )}<a class="fc8x" href="#/fanlar">Hamma fanlar</a><a class="fc8x" href="#/video">Video ma’ruzalar</a></div>`; // 14.11: «tez kunda» fanlari — katalogda (#/fanlar), bu yerda faqat ochiqlari
  if (!L.length)
    return wrap8(
      't8',
      talH8('f', esc(fn)),
      `<section class="sb4x">${chips}<div class="ld9">${XD('oylayapti', 96)}<p>Bu fan mavzulari tez orada.</p></div></section>`,
    );
  const curI = L.findIndex(t => !topicDone(t)),
    sel = TPK[k]?.fan === DF ? TPK[k] : L[Math.max(0, curI)];
  const toc = `<details class="toc8 gs8"${innerWidth > 860 ? ' open' : ''}><summary><b>Mundarija</b><small>${fp[0]} / ${fp[1]} yakunlangan</small></summary><ol>${L.map(
    (t, i) => {
      const p = tpProg(t),
        d = topicDone(t);
      return `<li><a href="#/fanlar/${DF}/${t.k}"${t === sel ? ' aria-current="true"' : ''}${d ? ' class="dn"' : ''}><i>${d ? '✓' : i + 1}</i><span><b>${esc(t.title)}</b><small>${d ? 'Yakunlangan' : p[0] ? `${pc8(p[0], p[1])}% bajarilgan` : `${t.games.length} ta mashq`}</small></span></a></li>`;
    },
  ).join('')}</ol></details>`;
  return wrap8(
    't8',
    talH8('f', esc(fn)),
    `<section class="sb4x">${chips}<div class="fp8">${toc}<article class="ls8 gs8">${lessonPage(sel.k)}</article></div></section>`,
  );
}
V.doyse = a => fanPage8(a?.[1]);
const _dl8x = V.darslar;
V.darslar = a => {
  if (a?.[1] === 'm' && a[2] && TPK[a[2]]) {
    DF = TPK[a[2]].fan;
    return fanPage8(a[2]);
  }
  return _dl8x(a);
};

/* ----- 3. Talabaning qolgan tablari: Mashqlar, Kazuslar, Video, Seminar — bir xil sarlavha ----- */
const _ksh8 = V.kashf;
V.kashf = a =>
  wrap8(
    't8',
    talH8('m', 'Mashq'),
    `<section class="sb4x">${noHead8(_ksh8(a))}${a?.[1] ? '' : `<h3 class="sl3">Kazuslar</h3>${noSh8(_kz8())}<h3 class="sl3">Imtihon</h3><div class="vs8"><a class="vt8 gs8" href="#/imtihon"><span>${ic2(I3.tm, 20)}</span><b>Fan imtihoni · 50 savol</b></a></div>`}</section>`,
  );
const _kz8 = V.kazus;
V.kazus = a =>
  a?.[1] ? _kz8(a) : wrap8('t8', talH8('m', 'Kazuslar'), `<section class="sb4x">${noSh8(_kz8(a))}</section>`);
const _vd8 = V.video;
V.video = a =>
  a?.[1] ? _vd8(a) : wrap8('t8', talH8('f', 'Video ma’ruzalar'), `<section class="sb4x">${noSh8(_vd8(a))}</section>`);
V.dars = () => wrap8('t8', talH8('u', 'Seminar'), `<section class="sb4x">${darsStudent()}</section>`); // ustoz vositalari — Ustoz dashboardda
// eski universitet guruhlari sahifalari (ustoz.js) — Ustoz ichida, «Dars» sarlavhasisiz
for (const k of ['sinf', 'seminar']) {
  const f = V[k];
  V[k] = a =>
    `<div class="v3 ub8"><nav class="bc3"><a href="#/ustoz">Ustoz</a><span>/</span><b>${k === 'sinf' ? 'Universitet guruhlari' : 'Seminar'}</b></nav></div>${noHead8(f(a))}`;
}

/* ----- 4. USTOZ DASHBOARD (16-poll 9–13) ----- */
let TKW8 = 0;
function tkWait8() {
  if (TK || TKW8 || !SES) return;
  TKW8 = 1;
  tkLoad();
  const t = setInterval(() => {
    if (TK) {
      clearInterval(t);
      TKW8 = 0;
      if (location.hash.startsWith('#/ustoz')) route();
    }
  }, 300);
  setTimeout(() => {
    clearInterval(t);
    TKW8 = 0;
  }, 15000);
}
const isUst8 = () => !guest && (!!US7?.ust || !!WHO?.creator || !!WHO?.staff);
// 12.11 28-poll: har universitet ustozi o'ziga biriktirilgan guruhlarni ko'radi (egasi — hammasini, fan arenalarisiz); ro'yxat serverdan (web.tok)
const grps8 = () => (WHO?.creator && TK && !TK.err && TK.groups) || [];
const fanOf8 = id => esc(fans7().find(f => f.id === id)?.n || id);
// 14.11: ustoz bosh sahifasi — studiya.js. Bu yerga faqat to'xtatilgan ustoz yoki studiya ochilmagan holat keladi
const ust8 = () =>
  page4(
    'Ustoz',
    [],
    `<section class="sb4x"><p>${US7?.ust && US7.ust.holat !== 'ok' ? 'Ustozlik vaqtincha to‘xtatilgan. Savol bo‘lsa, admin bilan bog‘laning.' : 'Studiya ochilmadi. Sahifani yangilab ko‘ring.'}</p></section>`,
  );
const _ust8 = V.ustoz;
// mehmon: beshta nomsiz karta o'rniga va'da, uch foyda va tugma
const ustM8 = () =>
  page4(
    'Ustoz',
    [],
    `<section class="sb4x um8"><span class="k3">Ustozlar uchun · bepul</span><h2>Seminarni 2 daqiqada boshlang</h2><p class="um8p">Savol doskaga chiqadi, talabalar telefonidan javob beradi, natija jurnalga o‘zi tushadi.</p>` +
      `<ul><li><b>Jonli seminar.</b> Doska, QR va pult. Proyektor yoki katta ekran yetarli.</li><li><b>Sinf va jurnal.</b> Vazifa berasiz, kim bajarganini ko‘rasiz.</li><li><b>O‘z mashqingiz.</b> Konstruktorda qo‘lda yoki AI yordamida tuzasiz.</li></ul>` +
      `<div class="um8a"><button class="bn3 bp3" data-login>Sinf ochish</button><a class="bn3 bg3" href="/#/ustoz">Batafsil</a></div><small>2 ta sinf va 60 talabagacha bepul. Kirish Telegram orqali; ustozlik arizasi tasdiqlangach sinf ochasiz.</small></section>`,
  );
V.ustoz = a => {
  if (guest && !a?.[1]) return ustM8();
  if (guest || a?.[1] === 'ariza' || (a?.[1] === 'sinf' && a[2])) return _ust8(a);
  if (!US7) {
    us7Load();
    return '<div class="v3 kz3"><p class="nt3">Yuklanmoqda…</p></div>';
  }
  if (!isUst8()) return _ust8(a);
  return ust8();
};

/* ----- 5. SEMINAR BOSHLASH oynasi: sinf → mashq → doska (16-poll 13) ----- */
let SM8 = {};
function sem8(pre) {
  if (pre != null) SM8 = { s: pre };
  const s = SM8.s || '',
    G = grps8(),
    C = (US7?.cls || []).filter(c => c.on);
  const cls = s.startsWith('c:') ? C.find(c => `c:${c.id}` === s) : null,
    fan = cls ? cls.fan : SM8.f,
    Q = fan ? games7(fan).filter(g => g.type === 'quiz') : [];
  const chip = (v, n, sel, attr = 'data-s8s') =>
    `<button class="ch8" ${attr}="${esc(v)}" aria-pressed="${sel}">${n}</button>`;
  mdl(
    `<h3>Darsni boshlash</h3><p class="sub2">Universitet guruhi — rejali seminar (jurnal, jamoalar). Sinf yoki ochiq xona — jonli o‘yin.</p><p class="sub2">1. Kim bilan?</p><div class="chs8">${C.map(c => chip(`c:${c.id}`, esc(c.nom), s === `c:${c.id}`)).join('')}${G.map(g => chip(`g:${g}`, `${esc(g)} · universitet`, false)).join('')}${chip('x', 'Sinfsiz — ochiq xona', s === 'x')}</div>` +
      (s === 'x'
        ? `<p class="sub2">2. Fan</p><div class="chs8">${fans7()
            .map(f => chip(f.id, esc(f.n), SM8.f === f.id, 'data-s8f'))
            .join('')}</div>`
        : '') +
      (fan
        ? `<p class="sub2">${s === 'x' ? 3 : 2}. Mashq (viktorina)</p><div class="chs8 ql8">${Q.map(g => chip(g.id, esc(g.title), SM8.g === g.id, 'data-s8q')).join('') || '<span class="nt3">Bu fanda viktorina yo‘q.</span>'}</div>`
        : '') +
      `<div class="acts2" style="margin-top:16px"><button class="ghost" data-x>Yopish</button><button class="pill" data-s8go${SM8.g ? '' : ' disabled'}>Doskani ochish</button></div>`,
  );
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-s8sem],[data-s8s],[data-s8f],[data-s8q],[data-s8go],[data-s8g],[data-s8on]');
  if (!t) return;
  const d = t.dataset;
  if (d.s8g != null) {
    STAB = d.t;
    SGR = d.s8g;
    location.hash = '#/sinf';
    return;
  }
  if (d.s8on != null) {
    t.disabled = true;
    api({ a: 'web.ust.on', token: SES }).then(r => {
      t.disabled = false;
      if (r.ok) {
        toast('Ochiq sinflar yoqildi');
        us7Load(1);
      } else toast('Yoqilmadi. Admin bilan bog‘laning.');
    });
    return;
  }
  const grp = v => {
    if (!String(v).startsWith('g:')) return false;
    closeAll();
    STAB = 'seminar';
    SGR = v.slice(2);
    location.hash = '#/sinf';
    return true;
  }; // universitet guruhi — mavjud seminar oqimi
  if (d.s8sem != null) {
    if (!grp(d.s8sem)) sem8(d.s8sem);
    return;
  }
  if (d.s8s != null) {
    if (!grp(d.s8s)) {
      SM8 = { s: d.s8s };
      sem8();
    }
    return;
  }
  if (d.s8f != null) {
    SM8 = { s: 'x', f: d.s8f };
    sem8();
    return;
  }
  if (d.s8q != null) {
    SM8.g = d.s8q;
    sem8();
    return;
  }
  t.disabled = true;
  const cls = SM8.s?.startsWith('c:') ? SM8.s.slice(2) : undefined;
  api({ a: 'web.live.new', token: SES, gid: SM8.g, ...(cls ? { cls } : {}) }).then(r => {
    t.disabled = false;
    if (!r.ok) {
      toast('Xona ochilmadi. Qayta urinib ko‘ring.');
      return;
    }
    closeAll();
    LV = { code: r.code, host: 1 };
    if (cls) JR7[cls] = null;
    location.hash = `#/live/${r.code}`;
  });
});
// menyudagi «Seminar ochish» — Ustoz dashboardidagi oyna
for (const g of MM3) if (g[0] === 'ust') for (const x of g[3]) if (x[0] === '#/dars') x[0] = '#/ustoz/seminar';

/* ----- 6. BUTUN SAYT: kartalar pastdan ketma-ket suzib chiqadi (16-poll 4, 15). Bir sahifada ko'rilgan karta qayta animatsiya qilinmaydi ----- */
const RM8 = matchMedia('(prefers-reduced-motion: reduce)'),
  SEEN8 = new Set();
let IO8 = null,
  H8 = '',
  RI8 = 0;
const SEL8 =
  '.gs8,.cd,.glass8,.tl4,.cd4,.cl7,.ty18,.pr18,.pc3,.kc3,.tq6r,.fh19,.ap3,.mb7>li,.row>*,.mr18>*,.pr4r,.ks3,.sc3>*,.ak-k,.kl3>*,.ld9';
// bitta doimiy kuzatuvchi: route() ketma-ket chaqirilsa ham kutayotgan karta kuzatuvdan tushib qolmaydi (aks holda opacity:0 da qotadi)
function io8() {
  if (!IO8)
    IO8 = new IntersectionObserver(
      es => {
        for (const x of es)
          if (x.isIntersecting) {
            const e = x.target,
              dl = (RI8++ % 8) * 60;
            e.style.setProperty('--d8', `${dl}ms`);
            e.classList.add('in');
            IO8.unobserve(e);
            setTimeout(() => {
              e.classList.remove('rv8', 'in');
              e.style.removeProperty('--d8');
            }, dl + 700);
          }
      },
      { threshold: 0 },
    ); // tugagach sinf olinadi — kartalarning o'z hover harakati qaytadi
  return IO8;
}
function rv8() {
  const vw = $('vw');
  if (!vw || RM8.matches || !('IntersectionObserver' in window)) return;
  if (location.hash !== H8) {
    H8 = location.hash;
    SEEN8.clear();
  }
  RI8 = 0;
  const O = io8();
  for (const e of vw.querySelectorAll('.rv8:not(.in)')) O.observe(e);
  for (const e of vw.querySelectorAll(SEL8)) {
    if (e.classList.contains('rv2') || e.classList.contains('rv8') || e.parentElement?.closest('.rv8,.rv2')) continue;
    const k = `${e.className}|${(e.textContent || '').trim().slice(0, 60)}`;
    if (SEEN8.has(k)) continue;
    SEEN8.add(k);
    e.classList.add('rv8');
    O.observe(e);
  }
}
/* ----- 7. Klaviatura: bosiladigan div/span larga Tab va Enter/Space ----- */
function kb8() {
  for (const e of document.querySelectorAll('#vw [data-go]:not(a):not(button):not([tabindex])')) {
    e.tabIndex = 0;
    e.setAttribute('role', 'link');
  }
}
addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[data-go][role=link]')) {
    e.preventDefault();
    e.target.click();
  }
});
// yo'nalish almashganda fokus kontentga o'tadi (klaviatura va ekran o'quvchi yangi sahifani boshidan o'qiydi)
let HF8 = location.hash;
function fk8() {
  if (location.hash === HF8) return;
  HF8 = location.hash;
  const v = $('vw');
  if (!v || document.activeElement?.matches?.('input,textarea,select')) return;
  v.tabIndex = -1;
  v.focus({ preventScroll: true });
}
const _rt8x = route;
route = (...a) => {
  _rt8x(...a);
  kb8();
  fk8();
  requestAnimationFrame(rv8);
};
// service worker bosh sahifadan ham ro'yxatdan o'tadi (ilgari faqat /talaba ochganlarda ishlardi)
try {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js?v=10').catch(() => {});
} catch {
  /* yopiq */
}
