// 15.11 kech (egasi, v3): faqat YORUG' tema (iOS 26 shisha) — chizilishdan oldin qo'yiladi; eski dy_theme e'tiborsiz.
document.documentElement.dataset.theme = 'light';

// 12.11 (egasi): telefonda ham saytning o'zi — /talaba ga yo'naltirish yo'q.
// Telegram ichida ochilsa: initData (SDK yoki URL hash tgWebAppData) → tg_init; ustoz.js uni web.login.init bilan sayt sessiyasiga aylantiradi.
(() => {
  try {
    const h = location.hash,
      i = h.indexOf('tgWebAppData=');
    const ini =
      window.Telegram?.WebApp?.initData || (i < 0 ? '' : new URLSearchParams(h.slice(i)).get('tgWebAppData') || '');
    if (ini) sessionStorage.setItem('tg_init', ini);
    if (i >= 0)
      history.replaceState(null, '', location.pathname + location.search + h.slice(0, i).replace(/[#?&]+$/, '')); // router Telegram parametrlarini sahifa deb o'qimasin
  } catch {
    /* xotira yopiq — oddiy kirish */
  }
})();
