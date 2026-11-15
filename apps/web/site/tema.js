// 15.11 (egasi): faqat qora tema — yorug' tema qo'yilmaydi (eski dy_theme e'tiborsiz). Fayl <head> da qoladi: quyidagi Telegram yo'naltirishi shu yerda.

// 12.11 (egasi): telefonda ham saytning o'zi — /talaba ga yo'naltirish yo'q.
// Telegram ichida ochilsa: initData (SDK yoki URL hash tgWebAppData) → tg_init; ustoz.js uni web.login.init bilan sayt sessiyasiga aylantiradi.
(() => {
  try {
    const h = location.hash, i = h.indexOf('tgWebAppData=');
    const ini = window.Telegram?.WebApp?.initData || (i < 0 ? '' : new URLSearchParams(h.slice(i)).get('tgWebAppData') || '');
    if (ini) sessionStorage.setItem('tg_init', ini);
    if (i >= 0) history.replaceState(null, '', location.pathname + location.search + h.slice(0, i).replace(/[#?&]+$/, ''));   // router Telegram parametrlarini sahifa deb o'qimasin
  } catch { /* xotira yopiq — oddiy kirish */ }
})();
