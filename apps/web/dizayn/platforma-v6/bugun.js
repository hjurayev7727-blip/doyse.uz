/* 20.11 (egasi polli): kirgan foydalanuvchi Boshi. 09.12 (DOY-0043): «Davom etish» birinchi, coin qatori, AI ustozga savol, 4 bo'lim ixcham qatorda.
   Mehmon Boshi (reklama, wow17.js) o'zgarmaydi. Ma'lumot: v33.home (Mini App bilan bir xil). */
(() => {
  let BG = null,
    KB = null,
    BGL = 0;
  function load() {
    if (BGL || typeof STOK === 'undefined' || !STOK) return;
    BGL = 1;
    api({ a: 'v33.home', stok: STOK })
      .then(r => {
        if (r && r.ok) {
          BG = r;
          if (/^#?\/?$/.test(location.hash) && !guest) route();
        }
      })
      .catch(() => {});
    api({ a: 'web.kb.get', token: SES }).then(r => {
      KB = r?.ok ? r : null;
      if (KB && /^#?\/?$/.test(location.hash) && !guest) route();
    });
  }
  document.addEventListener('kb12ol', () => {
    if (KB) KB.got = 1;
  });
  function home() {
    load();
    const H = BG || {},
      dt = H.dt || {},
      N = dt.n || 10,
      done = !!dt.done,
      n = done ? N : Math.min(N, dt.answered || 0),
      st = H.streak || {};
    const ser = (st.streak ?? st.cur ?? ME.streak) || 0,
      coin = H.coins ?? ME.coin ?? 0,
      nm =
        String(ME.name || '')
          .trim()
          .split(/\s+/)[0] || '';
    const hr = new Date().getHours(),
      hi = hr >= 5 && hr < 11 ? 'Xayrli tong' : hr < 17 ? 'Xayrli kun' : hr < 21 ? 'Xayrli kech' : 'Xayrli tun';
    // 21.11 (egasi 4-poll, DOY-0015): yangi foydalanuvchi — hali hech narsa qilmagan, hamyonda faqat xush kelibsiz coini (server COIN.welcome = 50, v33.mjs)
    const fresh = !!BG && !ser && !n && !done && coin === 50;
    return kampus({
      h: `${fresh ? 'Xush kelibsiz' : hi}${nm ? ', ' + esc(nm) : ''}`,
      p: done
        ? dt.right != null
          ? `Bugun ${dt.right} / ${N} to‘g‘ri`
          : 'Bugungi savollar bajarildi'
        : ser
          ? `${ser} kun ketma-ket`
          : '',
      b: `<a href="#/kunlik">${done ? 'Natijani ko‘rish' : n ? `Davom etish: ${n} / ${N}` : `Bugun ${N} ta savol`}</a>`,
      x: KB && !KB.got && KB.n ? `<button data-kb12>+${KB.coins[KB.n - 1] || 0} coin</button>` : '',
    });
  }
  const orig = V.home;
  V.home = a => {
    if (guest) return orig(a);
    if (ME.ob?.nw) {
      ME.ob.nw = 0;
      setTimeout(() => {
        location.hash = '#/abituriyent';
      }, 0);
    } // kirish.js: A+ foydalanuvchisi birinchi kirishda — Sertifikat bo'limiga
    // 21.11 (egasi 4-poll, DOY-0015): tanishuv to'ldirilmagan (null; undefined — hali yuklanmagan) — «Siz kimsiz?» bir marta o'zi ochiladi; «Keyinroq» bosilsa qaytmaydi
    else if (ME.ob === null && !ME.staff && !sget('dy_obauto')) {
      sset('dy_obauto', 1);
      setTimeout(() => {
        location.hash = '#/boshlash';
      }, 0);
    }
    document.documentElement.classList.remove('w17on');
    return home() + (typeof fioBar14 === 'function' ? fioBar14() : '');
  };
})();
