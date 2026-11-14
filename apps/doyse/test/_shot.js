// Yakuniy namuna (14.10): lokal ilovani kerakli holatga keltiradi (faqat test/_devsrv.mjs ?shot=… bilan ulanadi; prodga chiqmaydi).
(function () {
  const EARLY = /early/.test(document.currentScript && document.currentScript.src || '');
  const P = new URLSearchParams(location.search), S = P.get('shot') || '', W = ms => new Promise(r => setTimeout(r, ms));
  if (P.get('kost')) try { sessionStorage.setItem('dyKo', P.get('kost')); } catch (e) {}   // admin demo talaba (ko.start natijasi _shots.mjs dan)
  if (P.get('gr')) try { localStorage.setItem('dyT_pnGr', JSON.stringify(P.get('gr'))); } catch (e) {}
  const tok = P.get('tok'); if (tok) try { localStorage.setItem('dyT_tok', JSON.stringify({ t: tok, exp: Date.now() + 864e5 })); localStorage.setItem('dyT_pnView', JSON.stringify(P.get('v') || 't')); } catch (e) {}
  const DK = () => { if (P.get('dark')) { document.documentElement.classList.add('dk'); document.documentElement.setAttribute('data-theme', 'dark'); } };
  DK();
  document.head.insertAdjacentHTML('beforeend', '<style>/* headless Chrome Premium tab-barni chizmaydi */#navIn{isolation:isolate;transform:translateZ(0)}#navIn .ytab{z-index:3!important}.ygate .ygp{isolation:isolate;transform:translateZ(0)}#yGateB{position:relative;z-index:3}</style>');
  document.head.insertAdjacentHTML('beforeend', '<style>*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:0s!important;transition-delay:0s!important}</style>');   // surat — yakuniy holat
  if (P.get('nochn') === null) try { localStorage.setItem('dy_chnSub', '1'); } catch (e) {}
  try { localStorage.setItem('dy_intro6', '1'); localStorage.setItem('dy_ob33', '1'); } catch (e) {}
  const until = async (f, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (f()) return 1; } catch (e) {} await W(150); } return 0; };
  const click = sel => { const e = document.querySelector(sel); if (e) e.click(); return !!e; };
  const A = {
    // talaba
    home: async () => { go('home'); },
    mashq: async () => { go('mashq'); },
    mashq2: async () => { go('mashq'); await W(600); document.querySelector('.ymx')?.scrollIntoView({ block: 'start' }); },
    doy: async () => { go('doy'); },
    cls: async () => { go('cls'); },
    stat: async () => { go('stat'); },
    serial: async () => { go('home'); await W(500); ySer(); },
    serq: async () => { go('home'); await W(500); await ySer(); await W(500); ySerGo(); await W(500); const o = document.querySelector('#yL .yopt'); o && o.click(); },
    boron: async () => { go('mashq'); await W(400); await g31Play('boron'); },
    juft: async () => { go('mashq'); await W(400); await g31Play('juft'); await W(500); const l = [...document.querySelectorAll('#yL .pjl')], r = [...document.querySelectorAll('#yL .pjr')]; if (l[0] && r[0]) { l[0].click(); r[1].click(); } },
    tasnif: async () => { go('mashq'); await W(400); await g31Play('tasnif'); await W(500); const o = document.querySelector('#yL .tcats .yopt'); o && o.click(); },
    topic: async () => { go('mashq'); await W(400); openSheet(P.get('m') || 'm05'); },
    dtest: async () => { go('mashq'); await W(400); modeStart('t', 'm05'); },
    kun: async () => { go('mashq'); await W(400); await dailyOpen(); },
    gate: async () => { try { localStorage.setItem('dy_chnSub', '0'); } catch (e) {} const f = window.fetch; window.fetch = (u, o) => (o && String(o.body || '').includes('"chn.sub"')) ? Promise.resolve(new Response('{"ok":1,"sub":0}')) : f(u, o); go('mashq'); await W(400); await dailyOpen(); await W(500); const o = document.querySelector('#yL .yopt'); o && o.click(); await W(300); yGate(() => 0); },   // 3-savoldan keyin chiqadigan kanal oynasi
    prem: async () => { go('mashq'); await W(400); await g31Play('boron'); },
    // panel
    pbugun: async () => { go('bugun'); },
    pkons: async () => { go('sem'); await W(1500); ksrc('kons'); await W(300); document.getElementById('kplan')?.scrollIntoView({ block: 'start' }); },
    pavto: async () => { go('sem'); await W(1500); document.getElementById('kplan')?.scrollIntoView({ block: 'start' }); },
    ppult: async () => { semOpenRoom(P.get('room')); },
    pvaz: async () => { go('vazifa'); },
    pgr: async () => { go('guruh'); },
    pjur: async () => { go('jurnal'); },
    pmenu: async () => { if (VIEW === 'a') { ODG = P.get('gr') || '103'; go('odam'); await W(2500); await studMenu(0); return; }
      go('guruh'); await W(2500); teamSheet(-1); await W(800); document.querySelector('[onclick^="memSheet("]')?.click(); await W(800); document.querySelector('[onclick^="studCardOpen("]')?.click(); },
    // doska
    // doska: QR satri bilan ustoz (test tokeni) ulaydi → ko'rish kaliti → jonli xona
    doska: async () => { pairMode(false); PR = null; await until(() => PR && PR.q); await fetch(API, { method: 'POST', body: JSON.stringify({ a: 'dk.pair', tok, scan: PR.q }), headers: { 'Content-Type': 'text/plain' } }); await until(() => VIEW, 10000); enterRoom(P.get('room')); await W(3000); }
  };
  if (EARLY) return;   // <head> dagi nusxa — faqat token/sozlamalar (panel yuklanishidan oldin)
  addEventListener('load', async () => {
    await until(() => typeof enterRoom === 'function' || document.querySelector('#navIn .ytab, #tabs .tab, .tabs button'), 10000);
    await W(1200);
    if (P.get('dark')) { window.themeSet = () => 0; DK(); }
    try { await (A[S] || (() => 0))(); } catch (e) { console.error('shot', e); }
    await W(1600);
    window.requestAnimationFrame = () => 0;   // sanash sikli yakuniy qiymatni qayta yozmasin
    document.querySelectorAll('.ycnt,[data-n]').forEach(e => { if (e.dataset.n != null && /^-?\d+(\.\d+)?$/.test(e.dataset.n)) e.textContent = String(Math.round(+e.dataset.n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (e.dataset.s || ''); });   // sanash animatsiyasi — yakuniy qiymat
    document.title = 'SHOT_READY';
  });
})();
