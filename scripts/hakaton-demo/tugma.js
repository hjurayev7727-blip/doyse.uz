/* LexHackathon lokal demo: Telegram bot o'rniga kirishni tasdiqlash. Faqat localhost; prod build'ga kirmaydi (hakaton-demo.sh nusxalaydi).
   21.11 (egasi 8-poll): panel ko'rinmaydi — kirish oynasi ochiqligida T tugmasi talaba, U tugmasi ustoz bo'lib tasdiqlaydi. */
(function () {
  if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  var ROL = { t: [881400100, 'Gulnoza'], u: [9103, 'Namuna Ustoz'] };
  document.addEventListener('keydown', function (e) {
    var u = ROL[String(e.key).toLowerCase()], code = (localStorage.getItem('dy_wl') || '').split('|')[0];
    if (!u || !code || !document.querySelector('#mdl.on .md.lgn') || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    fetch('/api/tg', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': 'loctest' },
      body: JSON.stringify({ update_id: Date.now(), callback_query: { id: 'q' + u[0], from: { id: u[0], first_name: u[1], is_bot: false }, data: 'wl:' + code + ':ok', message: { message_id: 1, chat: { id: u[0], type: 'private' } } } }) });
  });
})();
