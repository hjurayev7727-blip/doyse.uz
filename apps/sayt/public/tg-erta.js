// 18.12 (Sultan: «botni ochilishi qiyin, ko'p kuttiryapti»). Klassik skript, <head> da darhol ishlaydi:
// Telegram ichida bo'lsa telegram-web-app.js ni main.js bilan BIR VAQTDA yuklay boshlaydi (oldin main.js tugagach ketma-ket edi).
// ready() core/tg.js da — qobiq chizilgach chaqiriladi (Sultan karta: ko'rinish o'zgarmasin, faqat tezlashsin).
(function () {
  if (!/tgWebAppData|tgWebAppPlatform/.test(location.hash + location.search)) return;
  document.documentElement.setAttribute('data-tg', '1');
  var s = document.createElement('script');
  s.id = 'tg-sdk';
  s.src = 'https://telegram.org/js/telegram-web-app.js?59';
  document.head.appendChild(s);
})();
