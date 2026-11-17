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
  reyting: () => ['Haftalik <em>reyting</em>', 'd-talaba'],
};
const w18hd = (h, img) => `<section class="w18h" data-w18><div class="w18t"><h1>${h}</h1></div><img class="w18dc" src="${w18i(img)}" alt="" width="220" height="220" decoding="async"></section>`;

function w18scene(rol) {
  if (rol === 'talaba') {   // talaba.js o'z blokida (DY/stage tashqariga chiqmaydi) — dosye stoliga yo'l
    const n = Object.keys(typeof MYRES !== 'undefined' ? MYRES : {}).length;
    return `<section class="w18sh w18sc"><span class="w18tab">Talaba</span><header>ISH PAPKASI</header><h2>Dosye stoli</h2><p>${n ? n + ' ta mashq natijangiz saqlangan. Oxirgi mavzudan davom eting.' : 'Fan va mavzu tanlang — birinchi dosyeni oching.'}</p><div class="w18cta"><a class="w18b" href="#/talaba">Davom etish</a><a class="w18b w18bw" href="#/fanlar">Fanlar ›</a></div></section>`;
  }
  const S = {
    abituriyent: ['JAVOBLAR VARAQASI', 'Milliy sertifikat — kunlik reja', 'Har kuni 3 qadam: savollar, xatolar ustida ishlash va kunlik test.', '#/abituriyent', 'Rejani ochish'],
    ustoz: ['DOSKA', 'Studiya', 'Mavzu tanlang — tayyor dars, doskada QR va jurnal.', '#/ustoz', 'Studiyani ochish'],
    ekspert: ['KURSLAR DASTASI', 'Ekspert kurslari', 'Amaliyotchi yurist uchun qisqa kurslar.', '#/ekspert', 'Kurslarni ko‘rish'],
  }[rol];
  return `<section class="w18sh w18sc"><span class="w18tab">${S[0] === 'DOSKA' ? 'Ustoz' : rol === 'ekspert' ? 'Ekspert' : 'Abituriyent'}</span><header>${S[0]}</header><h2>${S[1]}</h2><p>${S[2]}</p><div class="w18cta"><a class="w18b" href="${S[3]}">${S[4]}</a></div></section>`;
}
function w18kz() {
  const L = typeof KZ3 !== 'undefined' ? Object.entries(KZ3) : []; if (!L.length) return '';
  const d = new Date(), [k, K] = L[(d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % L.length];   // kunga bitta, hamma uchun bir xil
  const im = window.R17?.k[k] ? ` style="--im:${R17.im('k-' + k)}"` : '';
  return `<a class="w18sh w18kz" href="#/kazus/${k}"><i class="w18kzi"${im}></i><div><header>KUNNING ISHI · ${esc(K.fanN || '')}</header><h2>${esc(K.title)}</h2><p>${esc(K.mavzu || '')}${K.min ? ' · ≈ ' + K.min + ' daqiqa' : ''}</p><span class="w18b w18bw">Ishni ochish ›</span></div></a>`;
}
function w18home() {
  const rol = w18rol(), nm = w18nm();
  return `<div class="w18 w18home">
 <section class="w18h"><div class="w18t"><h1>Salom${nm ? ', ' + nm : ''}! <em>Bugun ham bir qadam</em></h1>
  <div class="w18tags"><span>${ic('fire')} ${ME.streak || 0} kun seriya</span><span>${ic('coin')} ${fmt(ME.coin || 0)} coin</span><span>${ic('star')} ${rankOf(ME.xp || 0)[1]} liga</span></div></div>
  <img class="w18dc" src="${w18i('d-' + rol)}" alt="" width="260" height="260" decoding="async"></section>
 <section class="w18sh w18task"><span class="w18clip" aria-hidden="true"></span><header>BUGUNGI VAZIFA</header><h2>Kun testi va Kunning ishi</h2><p>Har kuni yangi savollar — aralash mavzulardan.</p><a class="w18b" href="#/kunlik">${ic('play')} Boshlash</a></section>
 <div class="w18two">${w18scene(rol)}${w18kz()}</div>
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
