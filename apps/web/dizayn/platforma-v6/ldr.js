/* sayt yuklovchisi (build_site.py → site/ldr.<hash>.js; CSP inline skriptni taqiqlaydi — alohida fayl).
   25.11 (DOY-0022): telefonda (Telegram'dan tashqari) mini.doyse.uz ga o'tadi — docs/TELEFON-YONALTIRISH.md. Test: test/ldr-telefon.mjs
   Qolgan holatda: sessiya (yoki Telegram tg_init) bo'lsa — to'liq bundle, aks holda mehmon bundle'i. */
(function () {
  try {
    var q = new URLSearchParams(location.search),
      sf = q.get('site'),
      h = location.hostname;
    if (sf === '1') localStorage.setItem('dy_site', '1');
    else if (sf === '0') localStorage.removeItem('dy_site');
    if (
      (h === 'doyse.uz' || h === 'www.doyse.uz') &&
      sf !== '1' &&
      localStorage.getItem('dy_site') !== '1' &&
      !/tgWebAppData=/.test(location.hash) &&
      !q.get('tgi') &&
      !sessionStorage.getItem('tg_init') &&
      !/bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit|whatsapp/i.test(navigator.userAgent) &&
      !/^#\/(ustoz|live\/)/.test(location.hash) && // jonli dars QR: zanjir bosqichlari faqat saytda (Mini App faqat oddiy savolni biladi)
      Math.min(screen.width, screen.height) < 768 &&
      matchMedia('(pointer:coarse)').matches
    ) {
      var b = (/^#\/([a-z0-9]+)/.exec(location.hash) || [])[1] || (q.get('go') || '').replace(/[^a-z0-9]/g, ''),
        r = b === 'milliy' ? 'sert' : b ? 'fan' : '',
        w = localStorage.getItem('dy_web') || '',
        o = (/^#wo=([a-z0-9]{32})$/.exec(location.hash) || [])[1]; // botdagi bir martalik kirish havolasi (DOY-0043)
      location.replace(
        'https://mini.doyse.uz/' +
          (r ? '?rejim=' + r : '') +
          (o ? '#wo=' + o : /^[a-z0-9]{32}$/.test(w) ? '#dyw=' + w : ''),
      );
      return;
    }
  } catch (e) {} // xato bo'lsa — sayt (xavfsiz tomon)
  var t = null;
  try {
    var p = new URLSearchParams(location.search),
      g = p.get('tgi');
    if (g) {
      sessionStorage.setItem('tg_init', g);
      p.delete('tgi');
      history.replaceState(null, '', location.pathname + (p + '' ? '?' + p : '') + location.hash);
    }
  } catch (e) {}
  try {
    var hh = location.hash,
      i = hh.indexOf('tgWebAppData=');
    if (i >= 0) {
      var v = hh.slice(i + 13).split('&')[0];
      sessionStorage.setItem('tg_init', decodeURIComponent(v));
      var go = (new URLSearchParams(location.search).get('go') || '').replace(/[^a-z0-9]/g, '');
      if (go) localStorage.setItem('dy_keyin', '#/' + go);
      else localStorage.removeItem('dy_keyin');
      history.replaceState(null, '', location.pathname + location.search + '#/' + (go || ''));
    }
  } catch (e) {}
  try {
    t = localStorage.getItem('dy_web') || sessionStorage.getItem('tg_init');
  } catch (e) {}
  if (
    !t &&
    /^#\/(fanlar|talaba|doyse|darslar|abituriyent|milliy|daraja|kurs|akademiya|ekspert|ustoz)(\/|\?|$)/.test(
      location.hash,
    )
  )
    t = 1;
  var s = document.createElement('script');
  s.src = '/' + (t ? '__TOLIQ__' : '__MEHMON__');
  document.head.appendChild(s);
})();
