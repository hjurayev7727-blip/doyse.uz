/* ---------- 17.11 (egasi 6-poll, docs/TAHLIL-SAHIFALAR-1711.md): kirgan foydalanuvchi uchun WOW tili (mehmon Boshi — wow17 bilan bir xil).
   Bosh: «Salom, Ism» + bugungi vazifa varaqasi, seriya·coin·liga, rol sahnasi, Kunning ishi (kazus).
   Fanlar, Sertifikat, Kurslar, Studiya, Profil, Reyting: tepada 3D Doysecha bilan sarlavha; eski 2D sahnalar, kubok fotosi yashiriladi.
   Profil — bitta sahifa (Shaffoflik va takroriy fanlar yo'q); Reyting — fan filtri gorizontal, jadval tepada; Kurslarda «Tez kunda» pastda. ---------- */
const w18i = n => `/sayt/wow/${n}.webp?v=${IMH}`;
const w18rol = () => ME.staff ? 'ustoz' : (ME.ob && ME.ob.b === 'abt') ? 'abituriyent' : (ME.ob && ME.ob.b === 'eks') ? 'ekspert' : 'talaba';
const w18nm = () => esc(String(ME.name || '').trim().split(/\s+/)[0] || '');
const W18H = {   // sahifa sarlavhasi: [sarlavha (em — sariq marker), Doysecha rasmi]
  talaba: () => ['Fanlar va <em>dosyelar</em>', 'd-talaba'],
  abituriyent: () => ['Milliy sertifikatga <em>kunlik reja</em>', 'd-abituriyent'],
  ekspert: () => ['Amaliyot uchun <em>kurslar</em>', 'd-ekspert'],
  ustoz: () => ['Darsingiz <em>sehrli</em> bo‘lsin', 'd-ustoz'],
  profil: () => [`${esc(ME.name || 'Profil')} <em>profili</em>`, 'd-' + w18rol()],
  reyting: () => ['Haftalik <em>reyting</em>', 'r17:n-top3'],
};
const w18hd = (h, img) => `<section class="w18h" data-w18><div class="w18t"><h1>${h}</h1></div><img class="w18dc" src="${img.startsWith('r17:') ? '/sayt/r17/' + img.slice(4) + '.webp?v=' + IMH : w18i(img)}" alt="" width="220" height="220" decoding="async"></section>`;

/* 17.11 kech (egasi: «Mini App'ni chiroyli qildik — stildan o'rgansak»): Bosh Mini App tilida — vaqtga mos salom sahnasi,
   sariq «Bugungi vazifa» kartasi (bekatlar yo'li, yuruvchi Doysecha, sandiq), Juft seriya + Haftalik o'rin, Kunning ishi.
   Ma'lumot — Mini App bilan bir xil v33.home (dt, seriya, juft). Takrorlar olib tashlandi (Dosye stoli kartasi, «Kunning ishi» ikki marta). */
let H18 = null, H18L = 0;
function w18load() {
  if (H18L || typeof STOK === 'undefined' || !STOK) return; H18L = 1;
  api({ a: 'v33.home', stok: STOK }).then(r => { if (r && r.ok) { H18 = r; if (/^#?\/?$/.test(location.hash) && !guest) route(); } }).catch(() => {});
}
const w18s = n => `/sayt/w18/${n}.webp?v=${IMH}`;
function w18kz() {
  const L = typeof KZ3 !== 'undefined' ? Object.entries(KZ3) : []; if (!L.length) return '';
  const d = new Date(), [k, K] = L[(d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % L.length];   // kunga bitta, hamma uchun bir xil
  const im = window.R17?.k[k] ? ` style="--im:${R17.im('k-' + k)}"` : '';
  return `<a class="m18 m18kz" href="#/kazus/${k}"><i class="w18kzi"${im}></i><div><span class="m18k">Kunning ishi · ${esc(K.fanN || '')}</span><b>${esc(K.title)}</b><span class="m18sm">${esc(K.mavzu || '')}${K.min ? ' · ≈ ' + K.min + ' daqiqa' : ''} ›</span></div></a>`;
}
function w18home() {
  w18load();
  const H = H18 || {}, dt = H.dt || {}, N = dt.n || 10, done = !!dt.done, n = done ? N : Math.min(N, dt.answered || 0), st = H.streak || {}, P = H.pair;
  const hr = new Date().getHours(), tz = hr >= 5 && hr < 11 ? ['tong', 'Xayrli tong'] : hr < 17 ? ['kun', 'Xayrli kun'] : hr < 21 ? ['kech', 'Xayrli kech'] : ['tun', 'Xayrli tun'], nm = w18nm();
  const D = new Date(), WD = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'], MO = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  const ser = (st.streak ?? st.cur ?? ME.streak) || 0, place = ME.place || 0;
  return `<div class="m18home">
 <section class="m18greet ${tz[0]}" style="--im:url(${w18s('g-' + tz[0])})"><div><b>${tz[1]}${nm ? ', ' + nm : ''}</b><span>${WD[D.getDay()]}, ${D.getDate()}-${MO[D.getMonth()]}</span>
  <div class="m18tags"><span>${ic('fire')} ${ser} kun</span><span>${ic('coin')} ${fmt(H.coins ?? ME.coin ?? 0)}</span><span>${ic('star')} ${rankOf(ME.xp || 0)[1]}</span></div></div></section>
 <section class="m18hero"><div class="m18row"><div><span class="m18k">Bugungi vazifa</span><b class="m18big">${done ? 'Bajarildi ✓' : N + ' savol'}</b><span class="m18sm">${done ? 'Ertaga yangi yo‘l' + (dt.right != null ? ' · ' + dt.right + ' / ' + N + ' to‘g‘ri' : '') : '≈ ' + Math.max(2, Math.round(N * 0.6)) + ' daqiqa · aralash mavzulardan'}</span></div>${ser ? `<span class="m18pill">${ic('fire')} ${ser} kun</span>` : ''}</div>
  <div class="m18path" role="img" aria-label="Bugungi yo‘l: ${n} / ${N}">${Array.from({ length: N }, (_, k) => `<span class="m18stw"><i class="m18st${k < n ? ' on' : ''}"></i>${k === n && !done ? `<img class="m18walk" src="${w18i('d-talaba')}" alt="">` : ''}</span>`).join('')}<span class="m18stw m18chest">${ic('coin')}</span></div>
  <div class="m18row m18sm"><span>${n} / ${N}</span><span>${done ? '✓' : '+10 coin'}</span></div>
  <a class="m18btn" href="#/kunlik">${done ? 'Natijani ko‘rish' : n ? '▶ Davom etish' : '▶ Boshlash'}</a></section>
 <div class="m18two">
  <a class="m18 m18pt" href="#/duel"><i class="m18pi" style="--im:url(${w18s('g-juft')})"></i><span class="m18k">Juft seriya</span><b>${P ? (P.n || 0) + ' kun' : 'Do‘st bilan'}</b><span class="m18sm">${P ? esc(P.name) + ' bilan ›' : 'Do‘st toping — seriya birga o‘sadi ›'}</span></a>
  <a class="m18 m18pt" href="#/reyting"><i class="m18pi m18md" style="--im:url(/sayt/r17/n-top3.webp?v=${IMH})"></i><span class="m18k">Haftalik o‘rin</span><b class="m18n">${place ? '#' + place : '—'}</b><span class="m18sm">${place ? 'To‘liq reyting ›' : 'Bu hafta mashq qiling — reytingga kirasiz ›'}</span></a>
 </div>
 ${w18kz()}
</div>`;
}

const _home18 = V.home;
V.home = a => {
  document.documentElement.classList.toggle('w18on', !guest);
  if (guest) return _home18(a);
  document.documentElement.classList.remove('w17on');
  return w18home();
};

/* boshqa sahifalar: sarlavha + tartib (sahifalar ma'lumot kelgach #vw ni qayta chizadi — MutationObserver) */
(function () {
  let pend = 0;
  function put() {
    pend = 0;
    const H = document.documentElement, vw = document.getElementById('vw'); if (!vw) return;
    const k = location.hash.replace(/^#\/?/, '').split('/'), r = k[0];
    H.classList.toggle('w18on', !guest);
    H.dataset.w18 = !guest && W18H[r] && !k[1] ? r : '';
    if (r !== 'abituriyent') document.querySelectorAll('.ab-ov').forEach(x => x.remove());   // tanishtiruv boshqa sahifaga ergashmasin
    if (guest || !W18H[r] || k[1]) return;
    const root = vw.firstElementChild; if (!root) return;
    if (!vw.querySelector('[data-w18]')) { const [h, img] = W18H[r](), w = root.children.length > 2 && !root.matches('.stabs') ? root : vw; w.insertAdjacentHTML('afterbegin', w18hd(h, img)); }   // reytingda #vw ning o'zi — o'ramsiz
    if (r === 'profil') {   // bitta sahifa: Google ulash va Qulay o'qish asosiy qism ichiga, futerdan oldin
      const ft = root.querySelector('footer'); if (ft) ['#gglk3', '.yng-card'].forEach(s => { const e = vw.querySelector(':scope > ' + s); if (e) root.insertBefore(e, ft); });
    }
    if (r === 'ekspert') {   // «Tez kunda» kurslar oxirida
      const g = vw.querySelector('.ak2-grid'); if (g && !g.dataset.w18) { g.dataset.w18 = 1; [...g.children].filter(c => /Ochilganda xabar ber|Tez kunda/.test(c.textContent)).forEach(c => { c.classList.add('w18soon'); g.appendChild(c); }); }
    }
  }
  const soon = () => { if (!pend) { pend = 1; requestAnimationFrame(put); } };
  function boot() { const vw = document.getElementById('vw'); if (!vw) return setTimeout(boot, 300); new MutationObserver(soon).observe(vw, { childList: true, subtree: true }); soon(); }
  addEventListener('hashchange', soon); boot();
})();
