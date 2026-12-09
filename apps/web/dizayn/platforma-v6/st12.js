/* ---------- 13.11 (16-poll, Ustoz.ai g'oyalari): Bosh boyitiladi — hero (video + 1 jumla) o'zgarmaydi.
   Yangi bloklar: banner-karusel, muqovali fan kartalari, noutbukdagi seminar videosi, Telegram Mini App, 4 ta savol.
   Kirganga: menyuda coin, kuniga 1 marta «Kunlik mukofot» oynasi (server: web.kb.get / web.kb.olish — sayt sessiyasi bilan, fansiz ustoz/admin ham). ---------- */

/* Muqova: /sayt/muqova/<id>.jpg butun ko'rinadi (qirqilmaydi); rasm yo'q bo'lsa <img> o'chadi va ostidagi fan rangi + ikonka qoladi */
// Yo'q rasm o'rniga Pages index.html ni 30 kunga keshlab beradi — shuning uchun ?v= da rasmlar tarkibi hashi (IMH, build_site.py beradi); yangi muqova qo'shilsa o'zi o'zgaradi
// 16.11: WebP (yonida JPG — WebP'siz eski brauzerga); width/height — rasm yuklanganda sahifa sakramasin
const pic12 = (src, w, h) =>
  `<picture><source srcset="${src}.webp?v=${IMH}" type="image/webp"><img src="${src}.jpg?v=${IMH}" width="${w}" height="${h}" alt="" loading="lazy" decoding="async"></picture>`;
const cov12 = (id, c, ic) =>
  `<span class="cv12" style="--c:${c}">${ic ? `<i class="ci12">${ic}</i>` : ''}${pic12(`/sayt/muqova/${id}`, 1280, 716)}</span>`;
/* Banner: sahna rasmi (/sayt/muqova/b-<id>.jpg, 21:9) butun ko'rinadi; rasm yo'q bo'lsa — katta sarlavhali poster */
// rasm topilmasa o'chiriladi — ostidagi fan rangi/poster qoladi (CSP inline onerror'ni bloklaydi, shuning uchun bitta listener)
document.addEventListener(
  'error',
  e => {
    const t = e.target;
    if (t?.tagName === 'IMG' && (t.closest('.cv12') || t.classList.contains('ak2-im')))
      (t.closest('picture') || t).remove();
  },
  true,
);
const post12 = (id, c, w) =>
  `<span class="cv12 pp12" style="--c:${c}"><b class="pw12" aria-hidden="true">${w}</b>${pic12(`/sayt/muqova/b-${id}`, 1344, 576)}</span>`;

/* ----- 1. Banner-karusel: 4 slayd, strelkalar, 7 s da o'zi suriladi (harakat kamaytirilganda — yo'q) ----- */
// 16.11 (egasi qarori 2d): banner bezak ranglari neytral — sariq faqat asosiy tugma va progressda
function bnGo12(t, d) {
  const w = t.clientWidth,
    n = t.children.length,
    i = Math.round(t.scrollLeft / w),
    j = (i + d + n) % n;
  t.scrollTo({ left: j * w, behavior: RM8.matches ? 'auto' : 'smooth' });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-bn12]');
  if (!b) return;
  const t = b.closest('.bn12')?.querySelector('.bt12');
  if (t) bnGo12(t, +b.dataset.bn12);
});

/* ----- 2. Fanlar: muqovali kartalar (Ustoz.ai «Eng sara kurslar»): muqova, nom, mavzu va mashq soni, tugma ----- */
/* 16.11 audit: to'liq fan — kamida 10 mavzu; yupqa fan «Tez kunda to‘ldiriladi» belgisi bilan alohida. Karta butunlay bosiladi, sariq tugma yo'q — strelka */
const full12 = f => fanTopics(f.id).length >= 10;
function fanCard12(f) {
  const on = f.st === 'open',
    L = fanTopics(f.id),
    mq = L.reduce((a, t) => a + (t.games?.length || 0), 0),
    pc = fanPct(f.id),
    p = [pc],
    c = fanColor(f.id);
  return (
    `<a class="fk12 rv2${on ? '' : ' soon'}" ${on ? `href="#/fanlar/${f.id}" data-df="${f.id}"` : 'aria-disabled="true" tabindex="-1"'}><span class="fv12">${cov12(f.id, c, fanIcon(f.id, 36))}${on ? (full12(f) ? '' : '<em class="th12">To‘ldirilmoqda</em>') : '<em>Tayyorlanmoqda</em>'}</span>` +
    `<b>${esc(f.n)}</b><small>${on ? `${L.length} mavzu${mq ? ` · ${mq} mashq` : ''}` : 'Tayyorlanmoqda'}</small>${on && p[0] ? `<i class="pb2"><i style="width:${pc}%"></i></i>` : ''}` +
    `<span class="fb12">${on ? `${p[0] ? 'Davom etish' : 'Ochish'}${ic2(I3.go, 16)}` : 'Kutish'}</span></a>`
  );
}
// 14.11 (8-poll): katalog kurslar bo'yicha; banki yo'q fan — «Tez kunda» + «Ochilganda xabar bering» (fan.bell). Bosh sahifada — faqat ochiq fanlar
const bell12 = () => {
  try {
    return JSON.parse(localStorage.getItem('dy_bell') || '[]');
  } catch {
    return [];
  }
};
const fanSoon12 = f => {
  const w = bell12().includes(f.id);
  return `<button class="fk12 rv2 soon" data-bell12="${f.id}"${w ? ' disabled' : ''}><span class="fv12">${cov12(f.id, f.c?.[0] || '#888', fanIcon(f.id, 36))}<em>Tayyorlanmoqda</em></span><b>${esc(f.n)}</b><small>Tayyorlanmoqda</small><span class="fb12">${w ? 'Ochilganda xabar beramiz' : 'Ochilganda xabar bering'}</span></button>`;
};
const fanRow12 = F => `<div class="fg12">${F.map(f => (f.st === 'open' ? fanCard12(f) : fanSoon12(f))).join('')}</div>`;
const fanGrid12 = all => {
  const F = (STATS.fans || [])
    .slice()
    .sort(
      (a, b) =>
        (b.st === 'open') - (a.st === 'open') || (b.st === 'open' && full12(b)) - (a.st === 'open' && full12(a)),
    );
  if (!F.length) return '';
  if (!all) return fanRow12(F.filter(f => f.st === 'open'));
  return [1, 2, 3, 4]
    .map(k => {
      const L = F.filter(f => (f.kurs || 1) === k);
      return L.length ? `<h2 class="kh12">${k}-kurs</h2>${fanRow12(L)}` : '';
    })
    .join('');
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-bell12]');
  if (!b) return;
  if (guest || !SES) {
    login(true);
    return;
  }
  b.disabled = true;
  api({ a: 'fan.bell', init: 'ws:' + SES, fan: b.dataset.bell12 }).then(r => {
    if (!r.ok) {
      b.disabled = false;
      toast('Saqlab bo‘lmadi. Qayta urinib ko‘ring.');
      return;
    }
    try {
      localStorage.setItem('dy_bell', JSON.stringify([...new Set([...bell12(), b.dataset.bell12])]));
    } catch {
      /* yopiq */
    }
    b.querySelector('.fb12').textContent = 'Ochilganda xabar beramiz';
    toast('Fan ochilganda xabar beramiz');
  });
});
// Bosh: 6 ta to'liq fan + «Hammasi»; yupqalari — nomlari bilan alohida qator

/* ----- 3. Noutbuk ichida seminar videosi (lentasiz) ----- */

/* ----- 4. Telegram Mini App: telefon + QR + tugma ----- */

/* ----- 5. Ko'p beriladigan savollar (4 ta) ----- */

/* ----- Bosh tarkibi: 9 blok ----- */
// 16.11 audit: A+ lentasi hero ostida (CTA bilan raqobat qilmaydi); narxlar Fanlardan oldin

/* #/fanlar ro'yxati ham Bosh sahifadagi muqovali kartalar bilan (bitta uslub); #/fanlar/<fan> o'zgarmaydi */
const fanlar12 = V.fanlar;
V.fanlar = a => {
  if (a[1] && (STATS.fans || []).some(f => f.id === a[1])) {
    DF = a[1];
    return fanPage8(a[2]);
  } // 19.11 (12-poll 5): fan sahifasi ham shu manzilda — #/fanlar/<fan>/<mavzu>
  const g = a[1] ? '' : fanGrid12(1);
  if (!g) return fanlar12(a);
  setTimeout(fx2, 0);
  return `<div class="v2 v3 h12"><section class="sc3 fs12"><div class="hd12"><h1>Fanlar</h1></div><div class="fb12b">${post12('fanlar', '#8E8A82', 'Fanlar')}</div>${g}</section></div>`;
};

/* ----- 6. Kunlik mukofot: 7 kun, k-kun = k coin; kirganga Boshda kuniga 1 marta o'zi ochiladi, coin chipi bosilganda ham ----- */
const kbDay12 = () => new Date().toISOString().slice(0, 10);
const kbSeen12 = () => {
  try {
    return localStorage.getItem('kb12') === kbDay12();
  } catch {
    return false;
  }
};
const kbMark12 = () => {
  try {
    localStorage.setItem('kb12', kbDay12());
  } catch {}
};
const kbCell12 = (c, k, n, got) => {
  const st = k < n || (k === n && got) ? 'ok' : k === n ? 'now' : '';
  return `<div class="kc12 ${st}"><b>${st === 'ok' ? ic2(I3.ok, 14) : c}</b><small>${k}-kun</small></div>`;
};
function kbOpen12(r) {
  document.querySelector('.kb12')?.remove();
  const last = document.activeElement,
    can = r.n && !r.got,
    add = r.coins[r.n - 1] || 0;
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div class="kb12" role="dialog" aria-modal="true" aria-labelledby="kbh12"><div class="kw12 lg-s"><button class="kx12" data-kbx12 aria-label="Yopish">${ic2('<path d="M18 6 6 18M6 6l12 12"/>', 18)}</button>` +
      `<h2 id="kbh12">Kunlik mukofot</h2><p>Har kuni kiring: coin ko‘payib boradi.</p><div class="kg12">${r.coins.map((c, i) => kbCell12(c, i + 1, r.n, r.got)).join('')}</div>${can ? `<button class="bn3 bp3 kb-go" data-kb12>Olamiz: +${add} coin</button>` : `<button class="bn3 kb-go" data-kbx12>Bugungisi olingan ✓</button>`}</div></div>`,
  );
  const m = document.querySelector('.kb12');
  m._last = last;
  (m.querySelector('[data-kb12]') || m.querySelector('.kx12')).focus();
}
function kbClose12() {
  const m = document.querySelector('.kb12');
  if (!m) return;
  m.remove();
  m._last?.focus?.();
}
let kbBal12 = null,
  kbAsked12 = 0;
// fan profili yo'q (MEOK=false) akkauntda coin chipi top2 da chizilmaydi — balansni web.kb.get dan olib o'zimiz qo'yamiz
function coin12() {
  const t = $('tbr');
  if (MEOK || guest || kbBal12 === null || !t || t.querySelector('#coinTo')) return;
  t.insertAdjacentHTML(
    'afterbegin',
    `<span class="chp" id="coinTo">${ic('coin').replace('<svg', '<svg width="16" height="16"')}${fmt(kbBal12)}</span>`,
  );
}
function kbLoad12(force, auto) {
  if (guest || !SES) return;
  api({ a: 'web.kb.get', token: SES }).then(r => {
    if (!r?.ok) return;
    kbBal12 = r.bal;
    coin12();
    if (force || (auto && !r.got && !kbSeen12())) {
      kbMark12();
      kbOpen12(r);
    }
  });
}
// kirish so'rovi Boshdan keyin tugaydi — header har yangilanganda tekshiramiz; oyna faqat Boshda o'zi ochiladi, balans har sahifada bir marta so'raladi
const _top12 = top2;
top2 = (...a) => {
  _top12(...a);
  coin12();
  if (SES && !guest && !kbAsked12) {
    kbAsked12 = 1;
    kbLoad12(false, false); // 09.12 (16-poll): oyna o'zi chiqmaydi, Boshda qator bor (bugun.js)
  }
};
document.addEventListener('click', e => {
  if (e.target.closest('#coinTo')) {
    e.preventDefault();
    kbLoad12(true, false);
    return;
  }
  if (e.target.closest('[data-kbx12]') || e.target.classList?.contains('kb12')) {
    kbClose12();
    return;
  }
  const b = e.target.closest('[data-kb12]');
  if (!b) return;
  b.disabled = true;
  api({ a: 'web.kb.olish', token: SES }).then(r => {
    if (r?.ok) {
      if (MEOK) ME.coin = (ME.coin || 0) + r.add;
      kbBal12 = r.bal;
      top2();
      toast(`+${r.add} coin`);
      kbClose12();
      document.querySelector('.kmp-o [data-kb12]')?.remove();
      document.dispatchEvent(new Event('kb12ol')); // bugun.js: qayta chizilganda tugma qaytmasin
      return;
    }
    b.disabled = false;
    toast(r?.err === 'got' ? 'Bugungi mukofot olingan.' : 'Mukofot olinmadi. Birozdan keyin.');
  });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.querySelector('.kb12')) kbClose12();
});
