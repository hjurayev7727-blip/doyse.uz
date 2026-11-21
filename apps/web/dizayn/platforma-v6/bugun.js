/* 20.11 (egasi polli): kirgan foydalanuvchi Boshi — «Yo'l xaritasi» (21.11): salom + seriya/coin, bugungi qadam, 4 bekatli yo'l (Sertifikat, Fanlar, Kurslar, Studiya).
   Mehmon Boshi (reklama, wow17.js) o'zgarmaydi. Ma'lumot: v33.home (Mini App bilan bir xil). */
(function () {
  let BG = null,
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
  }
  const sv = (d, s) =>
    `<svg width="${s || 22}" height="${s || 22}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  /* 21.11 (egasi 12-poll): Bosh — «Yo'l xaritasi». Bitta yo'l, 4 bekat (abituriyentdan ustozgacha), har bekat — bo'lim eshigi; qizil belgi — foydalanuvchi turgan bekat */
  const WAYS = [
    ['abt', '#/abituriyent', 'Sertifikat', 'Milliy sertifikatga tayyorlanish', 'abituriyent'],
    ['tal', '#/talaba', 'Fanlar', 'Fan imtihonlariga mashq', 'talaba'],
    ['eks', '#/ekspert', 'Kurslar', 'Amaliyot uchun kurslar', 'ekspert'],
    ['ust', '#/ustoz', 'Studiya', 'Dars tuzish va o‘tkazish', 'ustoz'],
  ];
  const ROAD = 'M-20 330 C60 330 90 330 150 330 S350 170 450 170 S650 330 750 330 S950 170 1050 170 S1180 170 1220 170';
  // 21.11 (egasi 4-poll): AI ustoz qatori salomdan keyin (HSRCH17, wow17.js); menyudagi «AI ustoz» tabi olib tashlandi (st4.js)
  // 21.11 (egasi 4-poll, DOY-0015): rol tanlanmagan (ME.ob null) — «Siz shu yerdasiz» belgisi yo'q (avval standart 'talaba' → Fanlar edi)
  const my = () => {
    if (!ME.staff && !ME.ob) return '';
    try {
      return typeof w18rol === 'function'
        ? { abituriyent: 'abt', talaba: 'tal', ekspert: 'eks', ustoz: 'ust' }[w18rol()]
        : '';
    } catch {
      return '';
    }
  };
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
    const mine = my();
    // 21.11 (egasi 4-poll, DOY-0015): yangi foydalanuvchi — hali hech narsa qilmagan, hamyonda faqat xush kelibsiz coini (server COIN.welcome = 50, v33.mjs)
    const fresh = !!BG && !ser && !n && !done && coin === 50;
    return `<div class="yx${fresh ? ' yx-new' : ''}" id="bg">
  <header class="yx-hi"><h1>${fresh ? 'Xush kelibsiz' : hi}${nm ? ', ' + esc(nm) : ''}</h1>
   <div class="yx-tags"><span>${sv('<path d="M12 3c1 3 4 4 4 8a4 4 0 0 1-8 0c0-2 1-3 2-4-1 3 1 3 1 1 0-2-1-3 1-5z"/>', 18)} ${fresh ? '1-kun' : ser + ' kun'}</span><span${fresh ? ' class="yx-gift" title="Xush kelibsiz sovg‘asi"' : ''}>${sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5h4a1.8 1.8 0 0 1 0 3.5h-3a1.8 1.8 0 0 0 0 3.5h4"/>', 18)} ${fresh ? '+' : ''}${typeof fmt === 'function' ? fmt(coin) : coin}${fresh ? ' sovg‘a' : ''}</span></div></header>
  ${typeof HSRCH17 === 'function' ? '<style>' + HSCSS17('.yx') + '</style>' + HSRCH17() : ''}
  <a class="yx-task${done ? ' ok' : ''}" href="#/kunlik"><span class="yx-flag" aria-hidden="true"></span>
   <span class="yx-tx"><b>${done ? 'Bugungi qadam bosildi' : (fresh ? 'Birinchi qadam: ' : 'Bugungi qadam: ') + N + ' ta savol'}</b><small>${done ? 'Ertaga yo‘l davom etadi' + (dt.right != null ? ', ' + dt.right + ' / ' + N + ' to‘g‘ri' : '') : 'Taxminan ' + Math.max(2, Math.round(N * 0.6)) + ' daqiqa'}</small></span>
   <span class="yx-steps" role="img" aria-label="${n} / ${N}">${Array.from({ length: N }, (_, k) => `<i class="${k < n ? 'on' : ''}" style="--k:${k}"></i>`).join('')}</span>
   <span class="yx-go">${done ? 'Natijani ko‘rish' : n ? 'Davom etish' : 'Boshlash'}</span></a>
  <nav class="yx-map" aria-label="Bo‘limlar yo‘li">
   <svg class="yx-road" viewBox="0 0 1200 460" preserveAspectRatio="none" aria-hidden="true"><path class="yx-r1" pathLength="1" d="${ROAD}"/><path class="yx-r2" d="${ROAD}"/></svg>
   ${WAYS.map(([k, h, t, d, im], i) => `<a class="yx-st${k === mine ? ' me' : ''}" style="--i:${i}" href="${h}">${k === mine ? '<em>Siz shu yerdasiz</em>' : ''}<img src="sayt/wow/d-${im}.webp" alt="" width="150" height="150" loading="lazy"><span><b>${t}</b><small>${d}</small></span></a>`).join('')}
  </nav>
 </div>`;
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
    return (typeof fioBar14 === 'function' ? fioBar14() : '') + home();
  };
})();
