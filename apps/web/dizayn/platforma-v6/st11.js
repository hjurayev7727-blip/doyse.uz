/* ---------- 11.11 kech (4-poll, Figma «Premium v3»): bento kataklar, «Tez kunda» bitta qator, progress chizig'i.
   Sahifalar st10 da chiziladi; bu qatlam chizilgan DOM ustida ishlaydi — mantiq va havolalar o'zgarmaydi. ---------- */
/* katta kartalar: [sahifa|katak nomi] → [rang, yangi nom, izoh] */
const BG11 = {
  't8|Bugun': ['cream', 'Bugungi reja', 'Kun testi, kunning ishi va serial 1 joyda.'],
  't8|Aqlli mashq': ['ink', '', 'Zaif mavzularingizdan boshlaymiz.'],
  't8|Kazuslar': ['', '', 'Haqiqiy ishlar, har javob tagida kodeks moddasi.'],
  't8|Duel': ['', '', 'Kursdoshingiz bilan bir xil savollarda bellashamiz.'],
  'ab9|Kunlik test': ['ink', '', 'Bugungi savollar tayyor.'],
  'u8|Seminar': ['ink', '', 'Doska, QR va jurnal 1 oynada.'],
  'u8|Konstruktor': ['', '', 'O‘z savollaringizdan mashq yig‘amiz.'],
};
/* c ustunni k ta katakka teng bo'ladi; qoldiq oxirgisiga */
const span11 = (row, c) =>
  row.forEach((t, i) => {
    const b = Math.floor(c / row.length),
      s = i === row.length - 1 ? c - b * (row.length - 1) : b;
    t.style.setProperty('--sp', s);
    if (s > 2) t.classList.add('md11');
  });
function nums11(g, T) {
  g.classList.add('nums11');
  for (const t of T) {
    const b = t.querySelector('b'),
      m = /^(\d+)-variant/.exec(b?.textContent || '');
    if (!m) continue;
    t.classList.add('nm11');
    b.textContent = m[1];
    b.insertAdjacentHTML('afterend', '<small>variant</small>');
  }
}
/* telefon: 3 ta bir qatorda; oxirgi qator to'lmasa kengayadi */
function tel11(sm) {
  const n = sm.length;
  if (n <= 4)
    sm.forEach((t, i) => {
      t.classList.add(n % 2 && i === n - 1 ? 'fl11' : 'hf11');
    });
  else if (n % 3 === 1) sm[n - 1].classList.add('fl11');
  else if (n % 3 === 2) for (const t of sm.slice(-2)) t.classList.add('hf11');
}
function bento11(g, pc) {
  const T = [...g.children].filter(e => e.classList.contains('t9'));
  if (!T.length || g.dataset.b11) return;
  g.dataset.b11 = 1;
  if (g.closest('#s9-var')) return nums11(g, T);
  const big = [],
    sm = [];
  for (const t of T) {
    const b = t.querySelector('b'),
      c = BG11[`${pc}|${b?.textContent}`];
    if (!c) {
      sm.push(t);
      continue;
    }
    t.classList.add('bg11');
    if (c[0]) t.classList.add(c[0]);
    if (c[1]) b.textContent = c[1];
    b.insertAdjacentHTML('afterend', `<small>${c[2]}</small><i class="ar11">${ic2(I3.go, 20)}</i>`);
    big.push(t);
  }
  for (const t of big.slice().reverse()) g.prepend(t);
  const n = sm.length,
    c = 12 - 4 * big.length;
  if (!big.length) {
    if (n < 6) {
      g.classList.add('row11');
      span11(sm, 12);
      for (const t of sm) t.classList.add('md11');
    }
  } else if (n && n < c) {
    const k = Math.ceil(n / 2);
    span11(sm.slice(0, k), c);
    if (n > k) span11(sm.slice(k), c);
    else sm[0].classList.add('tl11');
  }
  tel11(sm);
}
/* yopiq fanlar alohida xira karta emas — bitta qator (Ekspert kurslari kartada qoladi: yo'nalish filtri ular ustida ishlaydi) */
const more11 = off =>
  `<p class="cm11">${ic2(I3.key, 16)}<b>Yana ${off.length} ta fan tayyorlanmoqda</b><span>${off.map(e => esc(e.querySelector('b')?.textContent || '')).join(' · ')}</span></p>`;
function soon11(r) {
  for (const g of r.querySelectorAll('.fg8')) {
    const off = [...g.querySelectorAll(':scope>.fk8.off')];
    if (!off.length || !g.querySelector(':scope>.fk8:not(.off)')) continue;
    g.insertAdjacentHTML('afterend', more11(off));
    for (const e of off) e.remove();
  }
}
function bar11(r) {
  const s = r.querySelector('.hr10 small');
  if (!s || r.querySelector('.pb11')) return;
  const a = /(\d+)% bajarilgan/.exec(s.textContent),
    b = /(\d+) darsdan (\d+) tasi/.exec(s.textContent),
    p = a ? +a[1] : b ? Math.round((b[2] / b[1]) * 100) : 0;
  if (p) s.parentNode.insertAdjacentHTML('beforeend', `<i class="pb11" style="--p:${Math.min(p, 100)}%"></i>`);
}
function prem11() {
  const r = $('vw')?.firstElementChild;
  if (!r) return;
  const S = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean),
    pc = S.length === 1 || S[0] === 'talaba' ? { talaba: 't8', abituriyent: 'ab9', ustoz: 'u8' }[S[0]] || '' : '';
  if (r.classList.contains('p10')) for (const g of r.querySelectorAll('.g9')) bento11(g, pc);
  soon11(r);
  bar11(r);
}
const _rt11 = route;
route = (...a) => {
  _rt11(...a);
  prem11();
};
/* Bosh: sarlavha bitta serif jumla (katta «Doyse» yozuvi logoda bor) */
/* Bosh hero: to'liq kenglikdagi fon video (abituriyent → talaba → ustoz → yurist, 15 s), ustida bitta jumla va bitta tugma. Hero doim qorong'i — matn videoda o'qilsin */
/* Tejamkor rejim (Save-Data) yoki «harakatni kamaytirish»da video yuklanmaydi — faqat poster (1,7 MB tejaladi) */

/* Sarlavha — egasi qarori (16.11): «Doyse.uz — yuristlar uchun ta’lim platformasi»; o'zgartirish faqat egasining aniq ko'rsatmasi bilan.
   Hammaga — sarlavha + haqiqiy raqamlar qatori; kirganga tugma «Davom etish». Video poster bilan, sahifa yuklangach ulanadi. */
const qSum11 = () => (STATS.fans || []).filter(f => f.st === 'open').reduce((a, f) => a + (f.q || 0), 0);
const heroT11 = () => 'Doyse.uz — yuristlar uchun ta’lim platformasi';
function heroMeta11() {
  const t = heroT11();
  document.title = t;
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', t);
}
// faqat serverdan kelgan haqiqiy son; nol yoki yo'q bo'lsa — qator yashirin
const nums11h = () => {
  const N = STATS.n || {},
    q = qSum11(),
    L = [
      [N.talaba, 'o‘quvchi'],
      [q, 'savol bazada'],
      [N.javob, 'javob berilgan'],
    ].filter(x => x[0] > 0);
  return L.length
    ? `<ul class="hs11 rv2" aria-label="Doyse raqamlarda">${L.map(([n, s]) => `<li><b>${fmt2(n)}</b><span>${s}</span></li>`).join('')}</ul>`
    : '';
};
// 16.11 kech (egasi: «mukammal saytni buzib qo'yibsan»): kirganga ham video hero (d94959b dagi rasmsiz «Davom etamiz» matnli hero bo'm-bo'sh ko'rinardi); kirgan — «Davom etish» tugmasi
const heroGo11 = () => {
  if (guest || !SES) return bt3('#/', 'Bepul boshlash', 'p', ' data-login');
  const t =
    TP.filter(x => OPENF.indexOf(x.fan) >= 0).find(x => {
      const p = tpProg(x);
      return p[0] && p[0] < p[1];
    }) || nextTopic();
  return bt3(t ? `#/talaba/dosye/t${t.k}` : '#/fanlar', t ? 'Davom etish' : 'Fanni tanlash');
};
// video sahifa to'liq yuklangach va brauzer bo'shaganda ulanadi — birinchi bo'yoq va poster kutmaydi
/* 16.11 audit (a11y): data-go/data-play bilan bosiladigan div/span — klaviatura va ekran o'quvchi uchun havola/tugma roli, Enter va Space.
   shortcut: div → a/button almashtirish 20+ shablonda yopilish tegini ham o'zgartirishni talab qiladi; shu qatlam rol va fokus beradi — 117 qatlam yig'ilganda shablonda a/button bo'lsin */
function a11yGo11(root) {
  for (const el of root.querySelectorAll('[data-go]:not(a,button),[data-play]:not(a,button)')) {
    if (!el.hasAttribute('role')) el.setAttribute('role', el.dataset.go ? 'link' : 'button');
    if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
  }
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const t = e.target;
  if (t.matches?.('[data-go]:not(a,button),[data-play]:not(a,button)')) {
    e.preventDefault();
    t.click();
  }
});
const _rt11b = route;
route = (...a) => {
  _rt11b(...a);
  const v = $('vw');
  if (v) {
    a11yGo11(v);
    window.LG?.scan(v);
  }
};
/* oyna ochiq bo'lsa orqa sahifa inert (fokus va ekran o'quvchi oynada qoladi); yopilganda fokus oldingi joyga — v6.js mdl o'zi qaytaradi */
function inert11() {
  const on = !!document.querySelector('#mdl.on,#uiask.on');
  for (const x of document.querySelectorAll('.ap,nav.bt,.bb14,.skip11')) x.inert = on;
}
const _mdl11 = mdl;
mdl = h => {
  const r = _mdl11(h);
  const o = $('mdl');
  if (o) {
    a11yGo11(o);
    window.LG?.scan(o);
    if (!o.dataset.in11) {
      o.dataset.in11 = 1;
      new MutationObserver(inert11).observe(o, { attributes: true, attributeFilter: ['class'] });
    }
  }
  inert11();
  return r;
};
const _uib11 = uiBox;
uiBox = h => {
  const o = _uib11(h);
  if (!o.dataset.in11) {
    o.dataset.in11 = 1;
    new MutationObserver(inert11).observe(o, { attributes: true, attributeFilter: ['class'] });
  }
  inert11();
  return o;
};
