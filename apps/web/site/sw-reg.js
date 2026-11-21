/* 17.11 CSP: shtab.html dagi inline skript shu faylga ko'chdi (script-src 'unsafe-inline'siz) */
/* DOYSE avtomatik yangilanish: SW har sahifada ro'yxatdan o'tadi, yangi versiya
   chiqsa sahifa bir marta o'zi yangilanadi — hech kim eski versiyada qotib qolmaydi. */
try {
  if ('serviceWorker' in navigator) {
    var _dyHad = !!navigator.serviceWorker.controller;
    var _dyRl = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!_dyHad || _dyRl) return;
      _dyRl = true;
      location.reload();
    });
    navigator.serviceWorker
      .register('sw.js?v=10')
      .then(function (reg) {
        try {
          reg.update();
        } catch (e) {}
      })
      .catch(function () {});
  }
} catch (e) {}
