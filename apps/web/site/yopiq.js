/* 21.11 (egasi, 4 poll): doyse.uz yopiq platforma — sessiyasiz mehmon faqat shu darvozani ko'radi.
   Yuklovchi (ldr.*.js, build_site.py) dy_web/tg_init yo'q bo'lsa ulaydi. «Kirish» tugmasi data-login —
   mehmon bundle'idagi mavjud kirish oynasini ochadi (v4.js delegatsiyasi). Kirgach sahifa qayta yuklanadi. */
(function () {
  'use strict';
  function tok() { try { return localStorage.getItem('dy_web') || sessionStorage.getItem('tg_init'); } catch (e) { return null; } }
  if (tok()) return;
  var css = '#yopiq{position:fixed;inset:0;z-index:2147483050;display:grid;place-items:center;padding:24px 16px;background:#0D0D0D;color:#F2F0EC;' +
    'font-family:-apple-system,BlinkMacSystemFont,InterT,system-ui,sans-serif;text-align:center}' +
    '#yopiq .yq{max-width:360px;display:grid;gap:14px;justify-items:center}' +
    '#yopiq svg{width:56px;height:56px}#yopiq h1{margin:6px 0 0;font-size:1.5rem;font-weight:700;letter-spacing:-.01em}' +
    '#yopiq p{margin:0;opacity:.72;line-height:1.5;font-size:.95rem}' +
    '#yopiq button{margin-top:8px;min-height:48px;padding:0 28px;border:0;border-radius:999px;background:#E3BE6B;color:#241A06;font:inherit;font-weight:700;font-size:1rem;cursor:pointer}' +
    '#yopiq button:focus-visible{outline:3px solid #F2F0EC;outline-offset:3px}' +
    'html.yq-on body>*:not(#yopiq):not(#mdl):not(.ov){visibility:hidden!important}html.yq-on,html.yq-on body{overflow:hidden!important}' +
    '#mdl{z-index:2147483100!important;visibility:visible!important}';
  function mount() {
    if (document.getElementById('yopiq')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'yopiq'; d.setAttribute('role', 'main');
    d.innerHTML = '<div class="yq"><svg viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="5" width="28" height="23" rx="5" fill="#E3BE6B"/>' +
      '<path d="M2 10a5 5 0 0 1 5-5h7l3 3h8a5 5 0 0 1 5 5" fill="#C99A3C"/><path d="M11 13h5.5a5 5 0 0 1 0 10H11z" fill="none" stroke="#241A06" stroke-width="2.4"/></svg>' +
      '<h1>Yopiq platforma</h1><p>Bu sahifa faqat mavjud foydalanuvchilar uchun. Akkauntingiz bo‘lsa, kiring.</p>' +
      '<button type="button" data-login>Kirish</button></div>';
    document.body.appendChild(d);
    document.documentElement.classList.add('yq-on');
    document.title = 'Doyse';
    var iv = setInterval(function () { if (tok()) { clearInterval(iv); location.reload(); } }, 800);
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
