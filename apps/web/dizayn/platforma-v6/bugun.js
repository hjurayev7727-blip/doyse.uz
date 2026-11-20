/* 20.11 (egasi polli): kirgan foydalanuvchi Boshi — «Bugun» paneli: salom + seriya/coin, bugungi vazifa (davom etish), 4 yo'l (Sertifikat, Fanlar, Kurslar, Studiya).
   Mehmon Boshi (reklama, wow17.js) o'zgarmaydi. Ma'lumot: v33.home (Mini App bilan bir xil). */
(function () {
  let BG = null, BGL = 0;
  function load() {
    if (BGL || typeof STOK === 'undefined' || !STOK) return; BGL = 1;
    api({ a: 'v33.home', stok: STOK }).then(r => { if (r && r.ok) { BG = r; if (/^#?\/?$/.test(location.hash) && !guest) route(); } }).catch(() => {});
  }
  const sv = (d, s) => `<svg width="${s || 22}" height="${s || 22}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const WAYS = [
    ['abt', '#/abituriyent', 'Sertifikat', 'Milliy sertifikatga kunlik reja', '<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/>'],
    ['tal', '#/talaba', 'Fanlar', 'Fan imtihonlari uchun mashq', '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>'],
    ['eks', '#/ekspert', 'Kurslar', 'Amaliyot uchun kurslar', '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>'],
    ['ust', '#/ustoz', 'Studiya', 'Dars tuzing va o‘tkazing', '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>']];
  const my = () => { try { return typeof w18rol === 'function' ? ({ abituriyent: 'abt', talaba: 'tal', ekspert: 'eks', ustoz: 'ust' })[w18rol()] : ''; } catch { return ''; } };
  function home() {
    load();
    const H = BG || {}, dt = H.dt || {}, N = dt.n || 10, done = !!dt.done, n = done ? N : Math.min(N, dt.answered || 0), st = H.streak || {};
    const ser = (st.streak ?? st.cur ?? ME.streak) || 0, coin = H.coins ?? ME.coin ?? 0, nm = String(ME.name || '').trim().split(/\s+/)[0] || '';
    const hr = new Date().getHours(), hi = hr >= 5 && hr < 11 ? 'Xayrli tong' : hr < 17 ? 'Xayrli kun' : hr < 21 ? 'Xayrli kech' : 'Xayrli tun';
    const D = new Date(), WD = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'], MO = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
    const mine = my();
    return `<div class="bg" id="bg">
  <header class="bg-hi"><h1>${hi}${nm ? ', ' + esc(nm) : ''}</h1><span class="bg-dt">${WD[D.getDay()]}, ${D.getDate()}-${MO[D.getMonth()]}</span></header>
  <section class="bg-task" aria-label="Bugungi vazifa">
   <div class="bg-tt"><div><span class="bg-k">Bugungi vazifa</span><b class="bg-big">${done ? 'Bajarildi ✓' : N + ' ta savol'}</b><span class="bg-sm">${done ? 'Ertaga yangi vazifa' + (dt.right != null ? ' · ' + dt.right + ' / ' + N + ' to‘g‘ri' : '') : '≈ ' + Math.max(2, Math.round(N * 0.6)) + ' daqiqa · aralash mavzulardan'}</span></div>
    <div class="bg-tags"><span>${sv('<path d="M12 3c1 3 4 4 4 8a4 4 0 0 1-8 0c0-2 1-3 2-4-1 3 1 3 1 1 0-2-1-3 1-5z"/>', 16)} ${ser} kun</span><span>${sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5h4a1.8 1.8 0 0 1 0 3.5h-3a1.8 1.8 0 0 0 0 3.5h4"/>', 16)} ${typeof fmt === 'function' ? fmt(coin) : coin}</span></div></div>
   <div class="bg-dots" role="img" aria-label="Bugungi yo‘l: ${n} / ${N}">${Array.from({ length: N }, (_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</div>
   <a class="bg-go" href="#/kunlik">${done ? 'Natijani ko‘rish' : n ? '▶ Davom etish' : '▶ Boshlash'}</a>
  </section>
  <nav class="bg-ways" aria-label="Bo‘limlar">${WAYS.map(([k, h, t, d, p]) => `<a class="bg-way${k === mine ? ' me' : ''}" href="${h}"><span class="bg-wi">${sv(p, 26)}</span><b>${t}</b><small>${d}</small>${k === mine ? '<em>Sizniki</em>' : ''}</a>`).join('')}</nav>
 </div>`;
  }
  const orig = V.home;
  V.home = a => {
    if (guest) return orig(a);
    if (ME.ob?.nw) { ME.ob.nw = 0; setTimeout(() => { location.hash = '#/abituriyent'; }, 0); }   // kirish.js: A+ foydalanuvchisi birinchi kirishda — Sertifikat bo'limiga
    document.documentElement.classList.remove('w17on');
    return (typeof fioBar14 === 'function' ? fioBar14() : '') + home();
  };
})();
