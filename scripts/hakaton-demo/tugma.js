/* LexHackathon lokal demo: Telegram bot o'rniga kirishni tasdiqlaydigan sinov tugmalari. Faqat localhost; prod build'ga kirmaydi (hakaton-demo.sh nusxalaydi). */
(function () {
  if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  var ROL = { Talaba: [881400100, 'Gulnoza'], Ustoz: [9103, 'Namuna Ustoz'] };
  var box = document.createElement('div');
  box.hidden = true;
  box.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:99999;display:flex;gap:8px;align-items:center;padding:10px 12px;background:#111;color:#fff;border-radius:14px;font:600 14px system-ui';
  box.innerHTML = '<span>Sinov: botda tasdiqlash</span>' + Object.keys(ROL).map(function (r) {
    return '<button type="button" data-rol="' + r + '" style="font:inherit;padding:8px 12px;border:0;border-radius:10px;background:#F5B400;color:#111;cursor:pointer">' + r + '</button>';
  }).join('');
  box.onclick = function (e) {
    var b = e.target.closest('[data-rol]'), code = (localStorage.getItem('dy_wl') || '').split('|')[0];
    if (!b || !code) return;
    var u = ROL[b.dataset.rol];
    fetch('/api/tg', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': 'loctest' },
      body: JSON.stringify({ update_id: Date.now(), callback_query: { id: 'q' + u[0], from: { id: u[0], first_name: u[1], is_bot: false }, data: 'wl:' + code + ':ok', message: { message_id: 1, chat: { id: u[0], type: 'private' } } } }) });
  };
  document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(box); });
  setInterval(function () { box.hidden = !document.querySelector('#mdl.on .md.lgn'); }, 300);
})();
