/* O'yinlar v3 — Mini App adapteri (13.11, 12-poll 12-qaror: sayt va Mini App — bitta dvigatel, bitta mantiq).
   Dvigatel: oyin3core.js (manba dizayn/platforma-v6/oyin3core.js, build_site.py yozadi). Joyi: Mashq tabi, v33.js yMashq → #o3m.
   Auth — stok (whoAuth); kunlik 3 bepul zanjir sayt bilan bitta hisobda (zp_<kun>_<tg>), natija web.result → XP/coin.
   Jonli: web.live.new (stok, zanjir) → sayt pleyeri /#/live/<kod> xost sifatida (lh_<kod>; Telegram initData bilan sayt sessiyasi).
   PIN: 6 raqam — jonli xona (sayt pleyeri, stok bilan), 5 belgi — seminar (joinRoom). Global: ME, api, joinRoom, toast, yPrem. */
(() => {
  let O = null;
  const stok = () => (typeof ME !== 'undefined' && ME && ME.stok) || '';
  const call = o => api(Object.assign(o, { stok: stok() }), 12000, 0, true); // faqat stok: cId() dagi gr web.live.new da guruh xonasi deb o'qilardi
  const say = t => {
    if (typeof toast === 'function') toast(t);
  };
  function host(o) {
    // 24-poll: bitta xona butun zanjirga — sayt pleyerida xost (doska)
    call({ a: 'web.live.new', sets: o.sets, chain: o.chain, teams: o.teams })
      .then(r => {
        if (!r?.ok) return say('Xona ochilmadi. Qayta urinib ko‘ring.');
        try {
          localStorage.setItem('lh_' + r.code, '1');
          const ini = window.Telegram?.WebApp?.initData;
          if (ini) sessionStorage.setItem('tg_init', ini);
        } catch {
          /* xususiy rejim: xost belgisi yo'q */
        }
        location.href = '/#/live/' + r.code;
      })
      .catch(() => say('Internet bilan muammo.'));
  }
  function join(v) {
    const c = String(v || '').replace(/\s/g, '');
    if (/^\d{6}$/.test(c)) {
      location.href = '/#/live/' + c;
      return;
    }
    if (typeof joinRoom === 'function') joinRoom(c);
  }
  function core() {
    if (!O && window.Oyin3)
      O = window.Oyin3({
        api: call,
        authed: () => !!stok(),
        needLogin: () => !stok(),
        login: () => {},
        rerender: paint,
        openFans: () => [],
        fan: () => String((typeof ME !== 'undefined' && ME && ME.fan) || 'jh').toLowerCase(),
        extra: () => '',
        host,
        join,
        premium: () => {
          if (typeof yPrem === 'function') yPrem({ why: 'oyin3' });
        },
      });
    return O;
  }
  function paint() {
    const el = document.getElementById('o3m'),
      c = core();
    if (el && c) el.innerHTML = c.page();
  }
  window.o3miniPaint = paint;
})();
