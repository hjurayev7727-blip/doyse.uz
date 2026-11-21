/* 17.11 CSP: shtab.html dagi inline skript shu faylga ko'chdi (script-src 'unsafe-inline'siz) */
/* v32 (QARORLAR-v32 #4): Shtab panelga birlashtirildi — /shtab → /panel (so'rov va hash saqlanadi).
   Qoladi: doska iframe (shtab?dk=XONA, doska.html) va paneldagi keng jadvallar (panel wide() → sessionStorage dyWide/dyTab: tch, act, learn, srv, liga, arch, lead). */
(function () {
  var w = 0;
  try {
    w = sessionStorage.getItem('dyWide') || sessionStorage.getItem('dyTab');
  } catch (e) {}
  if (!/[?&]dk=/.test(location.search) && !w) location.replace('panel' + location.search + location.hash);
})();
