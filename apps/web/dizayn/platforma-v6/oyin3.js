/* ---------- O'yinlar v3 — sayt adapteri (#/kashf). Dvigatel: oyin3core.js (Mini App bilan umumiy).
   Bundle'da: V, api, SES, ME, WHO, guest, STATS, wrap8, talH8, LV, LVT, LVG, sset, toast, darsJoin — umumiy doiradan. */
{
  const O3S = window.Oyin3({
    api: o => api({ ...o, token: SES }),
    authed: () => !!SES,
    needLogin: () => guest || !SES,
    login: () => {
      if (typeof login === 'function') login(1);
    },
    rerender: () => {
      if (!location.hash.indexOf('#/kashf')) route();
    },
    openFans: () => (STATS.fans || []).filter(f => f.st === 'open').map(f => f.id), // faqat ochiq fanlar (real.js stats)
    extra: () =>
      `<div class="o3more"><a class="o3b wh" href="#/creator">✨ Ustoz va creator toʻplamlari</a>${WHO?.creator || WHO?.staff || ME?.teacher ? '<a class="o3b nv" href="#/ustoz">Sinf bilan dars</a>' : ''}</div>`,
    // 24-poll 6: zanjir panelidan to'g'ridan-to'g'ri — bitta xona butun zanjirga (src/zanjir.mjs), darhol doska (zanjir.js)
    host: o =>
      api({
        a: 'web.live.new',
        token: SES,
        sets: o.sets,
        chain: o.chain,
        teams: o.teams,
        title: o.title,
        ...(o.gr ? { gr: o.gr } : {}),
      }).then(r => {
        if (!r.ok)
          return toast(
            r.err === 'busy'
              ? 'Bu guruhda seminar ochiq. Avval seminarni yakunlang.'
              : r.err === 'role'
                ? 'Bu guruh sizga biriktirilmagan.'
                : 'Xona ochilmadi.',
          );
        sset('lh_' + r.code, '1');
        LVG = {};
        LV = { code: r.code, host: 1 };
        location.hash = `#/live/${r.code}`;
      }),
    groups: () => WHO?.groups || [],
    leave: () => {
      clearInterval(LVT);
      LV = null;
      location.hash = '#/kashf';
    },
    join: v => darsJoin(v),
    premium: () => {
      location.hash = '#/narx';
    },
  });
  window.O3S = O3S; // zanjir.js (doska) o'yin nomlari va o'yinchi ekranini shu orqali oladi
  const _k3 = V.kashf;
  V.kashf = a => (a?.[1] ? _k3(a) : wrap8('t8', talH8('m', 'Mashq'), `<section class="sb4x">${O3S.page()}</section>`));
}
