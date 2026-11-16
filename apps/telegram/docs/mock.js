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
  const R = { 'tg.auth': { ok: true, stok: 'demo', gr: '103', name: ME.name }, teams: { ok: true, teams: ['BAYT', 'LOGOS', 'SIGMA'] },
    // 16.11: m6 (yangi interfeys) uchun minimal javoblar — Bosh/Mashq/DOYSE ekranlari to'ladi
    'v33.home': { ok: true, fan: 'jh', coins: 120, streak: { streak: 4, best: 7 }, dt: { n: 10, answered: 3 }, ser: { ep: 1, t: 'Tungi ariza', total: 8, ready: 1 }, sud: {} },
    'm6.topics': { ok: true, list: [['t1', 'Jinoyat qonuni'], ['t2', 'Jinoyat tushunchasi'], ['t3', 'Jinoyat tarkibi'], ['t4', 'Ishtirokchilik']].map(([id, name]) => ({ id, name, cnt: 30 })) },
    'nz.my': { ok: true, topics: [{ t: 't1', n: 10, acc: 0.8 }, { t: 't2', n: 6, acc: 0.5 }] } };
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
