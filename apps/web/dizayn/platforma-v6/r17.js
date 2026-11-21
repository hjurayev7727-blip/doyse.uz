/* 17.11 (egasi 8-poll, docs: memory doyse-sahifa-rasmlar-8poll-1711): rasmsiz sahifalar tepasiga 3D banner — sayt/r17/b-<sahifa>.webp.
   Sahifalar ma'lumot kelgach #vw ni qayta chizadi, shuning uchun banner har chizishdan keyin qayta qo'yiladi (MutationObserver). */
(function () {
  var B = {
    duel: 1, // 17.11: abituriyent, reyting, profil — w18.js sarlavhasi (3D Doysecha)
    kazus: 1,
    musobaqa: 1,
    nishonlar: 1,
    dokon: 1,
    imtihon: 1,
    'mashq-aqlli': 1,
    'mashq-blits': 1,
    'mashq-diag': 1,
    // 17.11 2-to'lqin: egasi «qayta ishlanadigan yoki rasm qo'yadigan sahifa qolmadimi»
    kashf: 1,
    sertifikat: 1,
    vazifa: 1,
    konspekt: 1,
    creator: 1,
    seminar: 1,
    dars: 1,
    sinf: 1,
    xabarlar: 1,
    taklif: 1,
    arena: 1,
    yordam: 1,
    ustozlar: 1,
    yarat: 1,
    kartochka: 1,
    nazorat: 1,
    soya: 1,
    'aplus-klub': 1,
    'savollar-bank': 1,
    daraja: 1,
  }; // 19.11 (12-poll 10): Gemini'da chizildi   // 17.11 kech: ChatGPT'da qayta chizildi — maskot faqat Doysecha, odamlar o'zbek yuzli, rasmiy kiyimda
  var q = function () {
    return typeof IMH < 'u' ? IMH : '';
  };
  function put() {
    var vw = document.getElementById('vw');
    if (!vw) return;
    var h = location.hash.replace(/^#\/?/, '').split('/'),
      k = h[0],
      old = vw.querySelector('.pgb17');
    if (!B[k] || h[1]) {
      if (old) old.remove();
      return;
    } // kazus/<id> kabi ichki sahifalarda banner yo'q
    if (old && old.dataset.k === k) return;
    if (old) old.remove();
    var t = vw.querySelector('h1,h2');
    if (!t) return;
    // sarlavha tor yoki flex qator ichida bo'lsa (masalan, Reyting: .hd > div > h2) — sahifa kengligidagi blokkacha ko'tarilib, undan oldin qo'yamiz
    var W = vw.getBoundingClientRect().width * 0.8,
      at = t;
    while (
      at.parentElement &&
      at.parentElement !== vw &&
      (at.parentElement.getBoundingClientRect().width < W ||
        /flex|grid/.test(getComputedStyle(at.parentElement).display))
    )
      at = at.parentElement;
    var d = document.createElement('div');
    d.className = 'pgb17';
    d.dataset.k = k;
    d.setAttribute('aria-hidden', 'true');
    d.style.setProperty('--im', 'url(sayt/r17/b-' + k + '.webp?v=' + q() + ')');
    at.parentElement.insertBefore(d, at);
  }
  var pend = 0;
  function soon() {
    if (!pend) {
      pend = 1;
      requestAnimationFrame(function () {
        pend = 0;
        put();
      });
    }
  }
  function boot() {
    var vw = document.getElementById('vw');
    if (!vw) return setTimeout(boot, 300);
    new MutationObserver(soon).observe(vw, { childList: true, subtree: true });
    soon();
  }
  addEventListener('hashchange', soon);
  boot();
})();
window.R17 = {
  n: { first: 1, q100: 1, q500: 1, day10: 1, streak7: 1, streak30: 1, exam: 1, top3: 1, detective: 1, duel: 1, ref: 1 },
  d: { bg: 1, hn: 1, h5: 1, hat: 1, fz: 1, fr_oltin: 1, th_tungi: 1 },
  k: { zm: 1, ns: 1, kl: 1, dm: 1, ks: 1, sp: 1, it: 1, ik: 1, vd: 1 },
  im: function (p) {
    return 'url(sayt/r17/' + p + '.webp?v=' + (typeof IMH < 'u' ? IMH : '') + ')';
  },
}; // nishon (n-), do'kon (d-), kazus (k-) rasmlari
