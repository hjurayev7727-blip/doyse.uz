// Faqat skrinshot uchun (docs/shots.mjs uni dist nusxasiga qo'shadi; prod dist ga KIRMAYDI).
// /api so'rovlarini sahifa ichida javob beradi — serversiz, prodga hech narsa ketmaydi. ?shot=home|test|result
(function () {
  const ME = { sid: 'demo00000000000', name: 'Saidova Gulnoza', gr: '103', team: 'BAYT', fan: 'JH', stok: 'demo', tg: 1 };
  try {
    localStorage.clear();
    const s = (k, v) => localStorage.setItem('dy_' + k, JSON.stringify(v));
    s('me', ME); s('owner', 'demo00000000000'); s('intro6', 1); s('ob33', 1); s('news20', 1); s('news21', 1); s('pinAsk', 1); s('chnSub', '1'); s('tgNudge', Date.now());
  } catch (e) {}
  window.__API = [];
  const R = { 'tg.auth': { ok: true, stok: 'demo', gr: '103', name: ME.name }, teams: { ok: true, teams: ['BAYT', 'LOGOS', 'SIGMA'] } };
  const real = window.fetch;
  window.fetch = async (u, o) => {
    if (!/\/api\b/.test(String(u))) return real(u, o);
    let a = ''; try { a = JSON.parse(o && o.body || '{}').a || ''; } catch (e) {}
    if (!a) a = new URL(String(u), 'https://mini.doyse.uz').searchParams.get('action') || '';
    window.__API.push(a);
    return new Response(JSON.stringify(R[a] || { ok: false, err: 'mock' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  // animatsiyasiz — yakuniy holat suratga tushsin
  document.addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important}</style>'));
})();
