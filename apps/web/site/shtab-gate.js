/* 17.11 CSP: shtab.html dagi inline skript shu faylga ko'chdi (script-src 'unsafe-inline'siz) */
/* Shtab yashirin: faqat tanishuv sahifasidagi logotip orqali kiriladi. To'g'ridan-to'g'ri manzil — bosh sahifaga. */
(function () {
  var ok = /tgWebAppData=/.test(location.hash); // v10: Telegram Mini App (shtab) — kirish tg.alogin bilan
  ok = ok || (/[?&]dk=/.test(location.search) && window.parent !== window); // 09.10: doska (doska.html ichida)
  try {
    ok = ok || !!sessionStorage.getItem('dyGate');
  } catch (e) {}
  if (!ok) {
    try {
      location.replace('/');
    } catch (e) {
      location.href = '/';
    }
  }
})();
