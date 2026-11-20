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
  const FACTS = ['JK 4-m. 2-q.: hech kim sud hukmisiz jinoyatda aybli deb topilmaydi.','JK 8-m. 2-q.: hech kim aynan bitta jinoyat uchun ikki marta javobgarlikka tortilmaydi.','JK 5-m.: ijtimoiy mavqe va kelib chiqish qonun oldidagi tenglikka ta’sir qilmaydi.','JK 7-m. 1-q.: jazo jismoniy azob berish yoki qadr-qimmatni kamsitishni maqsad qilmaydi.'];
  let NR = null, NRL = 0, FI = 0;
  function loadNear() {
    if (NRL || typeof STOK === 'undefined' || !STOK) return; NRL = 1;
    api({ a: 'm6.near', stok: STOK, fan: '' }).then(r => { NR = r && r.ok ? r : { top3: [], near: [] }; if (/^#?\/?$/.test(location.hash) && !guest) route(); }).catch(() => { NR = { top3: [], near: [] }; });
  }
  const ini = s => String(s || '?').trim().charAt(0).toUpperCase();
  const MINI = 'https://mini.doyse.uz/';
  // 20.11 (12-poll): «Davom etish» (boshlangan mavzu) va «Tavsiya etilgan mavzular» (zaif natija, bo'lmasa yangi). Ma'lumot: talaba stoli bilan bir xil (TP, tpProg, myBest)
  const fn = id => esc((typeof FANS !== 'undefined' && FANS[id] || [id])[0]);
  function nextBlocks() {
    if (typeof TP === 'undefined' || typeof tpProg !== 'function') return '';
    const L = TP.filter(t => t.games && t.games.length).map(t => ({ t, d: tpProg(t) }));
    const go = L.find(x => x.d[0] > 0 && x.d[0] < x.d[1]);
    const best = t => { try { const b = t.games.map(g => typeof myBest === 'function' ? myBest(g)?.p : null).filter(p => p != null); return b.length ? Math.min(...b) : null; } catch { return null; } };
    const weak = L.filter(x => x !== go && x.d[0] > 0 && (best(x.t) ?? 100) < 70);
    const fresh = L.filter(x => x !== go && x.d[0] === 0);
    const rec = [...weak, ...fresh].slice(0, 3);
    const bar = d => `<span class="bm_bar"><i style="width:${Math.round(d[0] / d[1] * 100)}%"></i></span>`;
    const goH = go ? `<a class="bm_card bm_go" href="#/talaba/dosye/t${go.t.k}"><small>${fn(go.t.fan)}</small><b>${esc(go.t.title)}</b>${bar(go.d)}<span class="bm_in">${go.d[0]} / ${go.d[1]} bosqich · <u>Davom etish ›</u></span></a>` : '<p class="bm_empty">Hali boshlangan mavzu yo‘q — pastdagi tavsiyadan boshlang.</p>';
    const recH = rec.length ? rec.map(x => `<a class="bm_card bm_rc" href="#/talaba/dosye/t${x.t.k}"><small>${fn(x.t.fan)} · ${x.d[0] ? 'takrorlash' : 'yangi'}</small><b>${esc(x.t.title)}</b></a>`).join('') : '<p class="bm_empty">Tavsiyalar mashq qilganingizdan keyin chiqadi.</p>';
    return `<section class="bm_sec"><h2 class="bm_h">Davom etish</h2>${goH}</section><section class="bm_sec"><h2 class="bm_h">Tavsiya etilgan mavzular</h2><div class="bm_rl">${recH}</div></section>`;
  }
  function home() {
    load(); loadNear();
    const H = BG || {}, dt = H.dt || {}, N = dt.n || 10, done = !!dt.done, n = done ? N : Math.min(N, dt.answered || 0), st = H.streak || {}, P = H.pair, se = H.ser;
    const ser = (st.streak ?? st.cur ?? ME.streak) || 0, coin = H.coins ?? ME.coin ?? 0, nm = String(ME.name || '').trim().split(/\s+/)[0] || '';
    const hr = new Date().getHours(), tz = hr >= 5 && hr < 11 ? ['tong', 'Xayrli tong'] : hr < 17 ? ['kun', 'Xayrli kun'] : hr < 21 ? ['kech', 'Xayrli kech'] : ['tun', 'Xayrli tun'];
    const D = new Date(), WD = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'], MO = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
    const fire = sv('<path d="M12 3c1 3 4 4 4 8a4 4 0 0 1-8 0c0-2 1-3 2-4-1 3 1 3 1 1 0-2-1-3 1-5z"/>', 16);
    const path = Array.from({ length: N }, (_, k) => `<span class="m_stw"><i class="m_st${k < n ? ' m_on' : ''}"></i>${k === n && !done ? `<span class="m_walker">${XD('salom', 40)}</span>` : ''}</span>`).join('') +
      `<span class="m_stw"><span class="m_chest" aria-hidden="true">${done ? sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5h4a1.8 1.8 0 0 1 0 3.5h-3a1.8 1.8 0 0 0 0 3.5h4"/>', 24) : sv('<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-3-5 0 .6 1.6 3 1 5 0zM12 8c2-4 6-3 5 0-.6 1.6-3 1-5 0z"/>', 24)}</span>${done ? `<span class="m_walker">${XD('golib', 40)}</span>` : ''}</span>`;
    const up = NR && NR.place ? '' : '';
    const tot = se ? (se.total || se.avail || 5) : 0, dn = se ? Math.min(tot, se.ep && se.done ? se.ep : Math.max(0, (se.ep || 1) - 1)) : 0;
    return `<div class="bm" id="bg">
  <div class="m_greet m_im m_${tz[0]}" style="--im:url(sayt/mini/g-${tz[0]}.webp)"><div class="m_hi"><span class="m_e" aria-hidden="true">${sv(tz[0] === 'tun' ? '<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>' : '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', 22)}</span><div><b>${tz[1]}${nm ? ', ' + esc(nm) : ''}</b><span class="m_sm">${WD[D.getDay()]}, ${D.getDate()}-${MO[D.getMonth()]}</span></div></div>
   <div class="m_fact">${sv('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>', 18)}<span><b style="font-weight:800">Kun fakti.</b> ${esc(FACTS[FI % FACTS.length])}</span><button type="button" data-bmfact aria-label="Boshqa fakt">↻</button></div></div>
  <div class="m_hero"><div class="m_row" style="align-items:flex-start"><div class="m_tx"><div class="m_k">Bugungi vazifa</div><div class="m_big">${done ? 'Bajarildi ✓' : N + ' savol'}</div><div class="m_sm">${done ? 'Ertaga yangi yo‘l' + (dt.right != null ? ' · ' + dt.right + ' / ' + N + ' to‘g‘ri' : '') : '≈ ' + Math.max(2, Math.round(N * 0.6)) + ' daqiqa · aralash mavzulardan'}</div></div>${ser ? `<span class="m_pill">${fire} ${ser} kun</span>` : ''}</div>
   <div class="m_path" role="img" aria-label="Bugungi yo‘l: ${n} / ${N}">${path}</div>
   <div class="m_row m_sm" style="justify-content:space-between;font-weight:800"><span>${n} / ${N}</span><span>${done ? '✓' : '+10 🪙'}</span></div>
   <a class="m_btn${done ? ' m_wh' : ''}" href="#/kunlik" style="text-decoration:none;text-align:center">${done ? 'Natijani ko‘rish' : n ? '▶ Davom etish' : '▶ Boshlash'}</a></div>
  <div class="m_two"><a class="m_cd m_pt m_pim" href="${MINI}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><i class="m_pi" aria-hidden="true" style="--im:url(sayt/mini/g-juft.webp)"></i><span class="m_duo"><i>${esc(ini(nm))}</i><em aria-hidden="true">${fire}</em>${P ? `<i>${esc(ini(P.name))}</i>` : '<i class="m_q">?</i>'}</span><b style="font-size:.9375rem">Juft seriya${P ? ' · ' + (P.n || 0) + ' kun' : ''}</b><span class="m_sm">${P ? esc(P.name) + ' bilan ›' : 'Do‘st toping — seriya birga o‘sadi ›'}</span></a>
   <a class="m_cd m_pt m_pim" href="#/profil" style="text-decoration:none;color:inherit"><i class="m_pi m_md" aria-hidden="true" style="--im:url(sayt/mini/n-top3.webp)"></i><span class="m_sm">Haftalik o‘rin</span>${NR && NR.place ? `<b class="m_n">#${NR.place}</b>${NR.place > 50 && NR.toTop50 > 0 ? `<span class="m_sm">TOP-50 ga ${typeof fmt === 'function' ? fmt(NR.toTop50) : NR.toTop50} XP ›</span>` : '<span class="m_sm m_up">TOP-50 dasiz ›</span>'}` : `<b class="m_n">—</b><span class="m_sm">${NR ? 'Bu hafta mashq qiling — reytingga kirasiz ›' : 'Yuklanmoqda…'}</span>`}</a></div>
  ${se ? `<a class="m_ser" href="${MINI}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><span class="m_lay m_bg" data-d="10" aria-hidden="true"></span><span class="m_lamp" aria-hidden="true"></span><span class="m_dim3" aria-hidden="true"></span><span class="m_lay m_dz" data-d="26" aria-hidden="true"><img src="sayt/mini/dz-yozadi.webp" alt=""></span><span class="m_k">KUNLIK SERIAL${se.ep ? ' · ' + se.ep + '-QISM' : ''}</span><b class="m_t">${esc(se.t || 'Kunlik serial')}</b><span style="font-weight:700;font-size:.8438rem;max-width:70%">${se.done ? 'Bugungi qism ko‘rildi' : se.ready === 0 || se.ready === false ? 'Keyingi qism tez orada' : 'Yangi qism tayyor'}</span><span class="m_eps" aria-hidden="true">${Array.from({ length: Math.min(12, tot) }, (_, k) => `<i class="${k < dn ? 'm_on' : ''}"></i>`).join('')}</span><span class="m_go3">${se.done ? 'Ko‘rish' : '▶ Davom etish'}</span><span class="m_shine"></span></a>` : ''}
  <div class="bm_nx">${nextBlocks()}</div>
  <nav class="m_ways" aria-label="Bo‘limlar">${[['#/abituriyent', 'Sertifikat', 'Milliy sertifikatga kunlik reja', 'd-abituriyent'], ['#/talaba', 'Fanlar', 'Fan imtihonlari uchun mashq', 'd-talaba'], ['#/ekspert', 'Kurslar', 'Amaliyot uchun kurslar', 'd-ekspert'], ['#/ustoz', 'Studiya', 'Dars tuzing va o‘tkazing', 'd-ustoz']].map(([h, t, d, im]) => `<a class="m_way" href="${h}"><img src="sayt/wow/${im}.webp" alt="" width="120" height="120" loading="lazy"><b>${t}</b><small>${d}</small></a>`).join('')}</nav>
 </div>`;
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-bmfact]')) { FI++; if (/^#?\/?$/.test(location.hash) && !guest) route(); } });
  const orig = V.home;
  V.home = a => {
    if (guest) return orig(a);
    if (ME.ob?.nw) { ME.ob.nw = 0; setTimeout(() => { location.hash = '#/abituriyent'; }, 0); }   // kirish.js: A+ foydalanuvchisi birinchi kirishda — Sertifikat bo'limiga
    document.documentElement.classList.remove('w17on');
    return (typeof fioBar14 === 'function' ? fioBar14() : '') + home();
  };
})();
