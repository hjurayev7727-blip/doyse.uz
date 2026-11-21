/* ---------- 17.11 (egasi 6-poll, docs/TAHLIL-SAHIFALAR-1711.md): kirgan foydalanuvchi uchun WOW tili (mehmon Boshi — wow17 bilan bir xil).
   Bosh: «Salom, Ism» + bugungi vazifa varaqasi, seriya·coin·liga, rol sahnasi, Kunning ishi (kazus).
   Fanlar, Sertifikat, Kurslar, Studiya, Profil, Reyting: tepada 3D Doysecha bilan sarlavha; eski 2D sahnalar, kubok fotosi yashiriladi.
   Profil — bitta sahifa (Shaffoflik va takroriy fanlar yo'q); Reyting — fan filtri gorizontal, jadval tepada; Kurslarda «Tez kunda» pastda. ---------- */
const w18i = n => `/sayt/wow/${n}.webp?v=${IMH}`;
const w18rol = () =>
  ME.staff ? 'ustoz' : ME.ob && ME.ob.b === 'abt' ? 'abituriyent' : ME.ob && ME.ob.b === 'eks' ? 'ekspert' : 'talaba';
const W18H = {
  // sahifa sarlavhasi: [sarlavha (em — sariq marker), Doysecha rasmi]
  talaba: () => ['<em>Fanlar</em>', 'd-talaba'], // 20.11 (24-poll 12)
  abituriyent: () => ['Milliy sertifikatga <em>kunlik reja</em>', 'd-abituriyent'],
  ekspert: () => ['Amaliyot uchun <em>kurslar</em>', 'd-ekspert'],
  ustoz: () => ['Darsingiz <em>sehrli</em> bo‘lsin', 'd-ustoz'],
  profil: () => ['<em>Profil</em>', 'd-' + w18rol()], // 20.11: ism oq kartada — sarlavhada takrorlanmaydi
  reyting: () => ['<em>Profil</em>', 'd-' + w18rol()], // 20.11 (egasi polli): Reyting — Profil ichida tab
};
const w18hd = (h, img) =>
  `<section class="w18h" data-w18><div class="w18t"><h1>${h}</h1></div><img class="w18dc" src="${img.startsWith('r17:') ? '/sayt/r17/' + img.slice(4) + '.webp?v=' + IMH : w18i(img)}" alt="" width="220" height="220" decoding="async"></section>`;

/* 17.11 kech (egasi: «Mini App'ni chiroyli qildik — stildan o'rgansak»): Bosh Mini App tilida — vaqtga mos salom sahnasi,
   sariq «Bugungi vazifa» kartasi (bekatlar yo'li, yuruvchi Doysecha, sandiq), Juft seriya + Haftalik o'rin, Kunning ishi.
   Ma'lumot — Mini App bilan bir xil v33.home (dt, seriya, juft). Takrorlar olib tashlandi (Dosye stoli kartasi, «Kunning ishi» ikki marta). */

// 18.11 (10-poll, 2): kirgan foydalanuvchining alohida Boshi olib tashlandi — Bosh hamma uchun bitta (wow17.js)

/* boshqa sahifalar: sarlavha + tartib (sahifalar ma'lumot kelgach #vw ni qayta chizadi — MutationObserver) */
(() => {
  let pend = 0;
  function put() {
    pend = 0;
    const H = document.documentElement,
      vw = document.getElementById('vw');
    if (!vw) return;
    const k = location.hash.replace(/^#\/?/, '').split('/'),
      r = k[0];
    H.classList.toggle('w18on', !guest);
    H.dataset.w18 = !guest && W18H[r] && !k[1] ? r : '';
    if (r !== 'abituriyent')
      document.querySelectorAll('.ab-ov').forEach(x => {
        x.remove();
      }); // tanishtiruv boshqa sahifaga ergashmasin
    if (guest || !W18H[r] || k[1]) return;
    const root = vw.firstElementChild;
    if (!root) return;
    if (!vw.querySelector('[data-w18]')) {
      const [h, img] = W18H[r](),
        w = root.children.length > 2 && !root.matches('.stabs') ? root : vw;
      w.insertAdjacentHTML('afterbegin', w18hd(h, img));
    } // reytingda #vw ning o'zi — o'ramsiz
    if (r === 'profil' && !vw.querySelector('.stabs'))
      vw.querySelector('.w18h')?.insertAdjacentHTML(
        'afterend',
        '<div class="stabs" role="tablist"><button role="tab" data-go="#/profil" aria-selected="true">Men</button><button role="tab" data-go="#/reyting" aria-selected="false">Reyting</button></div>',
      ); // 20.11 (egasi polli): Reyting — Profil ichida tab
  }
  const soon = () => {
    if (!pend) {
      pend = 1;
      requestAnimationFrame(put);
    }
  };
  function boot() {
    const vw = document.getElementById('vw');
    if (!vw) return setTimeout(boot, 300);
    new MutationObserver(soon).observe(vw, { childList: true, subtree: true });
    soon();
  }
  addEventListener('hashchange', soon);
  boot();
})();
// 19.11 (12-poll 5): fanlar bitta manzilda — eski #/doyse, #/darslar, #/talaba/fanlar → #/fanlar/<fan>/<mavzu> (eng tashqi o'ram: ichkilar yangi manzilni ko'radi)
const _rtF19 = route;
route = (...a) => {
  const h = location.hash.replace(/^#\/?/, '').split('/');
  let n = '';
  if (h[0] === 'doyse' && TP.length) {
    const t = TPK[h[1]];
    n = t ? `#/fanlar/${t.fan}/${h[1]}` : DF || OPENF[0] ? `#/fanlar/${DF || OPENF[0]}` : '#/fanlar';
  } else if (h[0] === 'darslar' && TP.length && !(h[1] === 'm' && h[2] && !TPK[h[2]])) {
    const t = h[1] === 'm' && TPK[h[2]];
    n = t ? `#/fanlar/${t.fan}/${h[2]}` : '#/fanlar';
  } else if (h[0] === 'talaba' && h[1] === 'fanlar') n = '#/fanlar';
  if (n && n !== location.hash) history.replaceState(null, '', n);
  return _rtF19(...a);
};
