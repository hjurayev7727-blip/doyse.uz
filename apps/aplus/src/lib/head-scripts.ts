// <head> dagi inline skriptlar. «use client» faylida bo'lmasin: serverda matn emas, mijoz havolasi bo'lib qoladi (11.10 xatosi).

/** <head> dagi bir qatorli skript: birinchi chizilishdan oldin .lite */
export const LITE_SCRIPT =
  "(function(){try{var H=document.documentElement,u=navigator.userAgent,n=navigator,p=null;try{p=localStorage.getItem('lite')}catch(e){}" +
  // 11.10: kuchsiz telefon — Telegram LOW/AVERAGE yoki xotira ≤ 4 GB yoki ≤ 4 yadro; Profildagi kalit (localStorage lite=1/0) ustun
  "var w=/Telegram-Android\\/[^ ]+ \\([^)]*;\\s*(LOW|AVERAGE)\\)/.test(u)||(n.deviceMemory&&n.deviceMemory<=4)||(n.hardwareConcurrency&&n.hardwareConcurrency<=4)" +
  "||matchMedia('(prefers-reduced-motion: reduce)').matches||/[?&]lite\\b/.test(location.search);" +
  "if(p==='1'||(p!=='0'&&w))H.classList.add('lite')}catch(e){}})()";

/**
 * 11.10: React oqimi ($RS) bo'lakni topa olmasa butun sahifa qotardi (ba'zi Android Telegram'larda kuniga ~150 xato).
 * $RS ni o'raymiz: bo'lak yoki joyi hali yo'q bo'lsa 2 s davomida qayta uriniladi; topilmasa — xato otmay sanaladi
 * (window.__rsLost), ClientLog sahifani yumshoq yangilaydi.
 */
export const RS_GUARD =
  "(function(){var f;try{Object.defineProperty(window,'$RS',{configurable:true,get:function(){return f},set:function(g){f=function(a,b){var k=0;" +
  "(function t(){if(document.getElementById(a)&&document.getElementById(b)){try{g(a,b)}catch(e){}return}" +
  "if(++k<40)setTimeout(t,50);else window.__rsLost=(window.__rsLost||0)+1})()}}})}catch(e){}})()";

/** v8: tanlangan uslub (1 o'yinsimon · 2 sokin premium · 3 avvalgiga yaqin) — birinchi chizilishdan oldin html[data-s] */
export const STYLE_SCRIPT =
  "(function(){try{var s=localStorage.getItem('uslub');if(s==='1'||s==='2'||s==='3')document.documentElement.dataset.s=s}catch(e){}})()";

/** Telegram Android UA dagi qurilma sinfi LOW yoki AVERAGE bo'lsa (testlar uchun alohida) */
export const isLowClassUA = (ua: string) => /Telegram-Android\/[^ ]+ \([^)]*;\s*(LOW|AVERAGE)\)/.test(ua);
