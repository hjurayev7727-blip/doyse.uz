/* shoh.js — jonli savol-javob xonasi (13.11 4-poll): aniqlik chiziqli reyting, Doysecha shohsupasi, kuchaytirgichlar, yakuniy hisobot, xatolar mashqi.
   Server: src/shoh.mjs (qoidalar) + sayt3.mjs (live.pu, live.exit, live.state). Chizish joyi: ustoz.js liveTick va jonli.js lvEnd. Belgilar matn — sayt emojini ikonka bilan almashtiradi. */
const SHPU = {
  ff: ['½', '50/50', 'ikkita xato javob olib tashlanadi'],
  x2: ['×2', 'Ikki karra', 'shu savol bali ikki baravar'],
  sh: ['↺', 'Ikkinchi imkon', 'xato javobdan keyin yana bir urinish'],
};
const shPct = (a, b) => (b ? Math.round((a * 100) / b) : 0);
const shAcc = B => {
  let ok = 0,
    all = 0;
  B.forEach(r => {
    ok += r.ok || 0;
    all += (r.ok || 0) + (r.no || 0);
  });
  return shPct(ok, all);
};

// xost reytingi: har qatorda yashil (to'g'ri) va qizil (xato) ulush — savollar soniga nisbatan
// biome-ignore lint/correctness/noUnusedVariables: ustoz.js dagi liveTick chaqiradi (fayllar bitta skriptga yig'iladi)
function shBoard(s) {
  const B = s.board || [],
    fl = B.filter(r => r.f).length;
  if (!B.length) return '';
  return (
    `<div class="cd gl shb"><div class="shbh"><b>Jonli reyting</b><span>Guruh aniqligi ${shAcc(B)}%</span>${fl ? `<span class="shfl">${fl} ta ilovadan chiqish</span>` : ''}</div>` +
    B.slice(0, 15)
      .map(
        (r, i) =>
          `<div class="shr"><span class="n">${i + 1}</span>${av(r.n)}<b>${esc(r.n)}</b><em>${lvNum(r.s)}</em><span class="shbar" role="img" aria-label="${r.ok || 0} to‘g‘ri, ${r.no || 0} xato"><u class="g" style="width:${shPct(r.ok || 0, s.n)}%"></u><u class="r" style="width:${shPct(r.no || 0, s.n)}%"></u></span><span class="shf" title="${r.f ? `${r.f} marta ilovadan chiqdi` : ''}">${r.f ? '!' : ''}</span></div>`,
      )
      .join('') +
    '</div>'
  );
}

// shohsupa: 3 → 2 → 1 ketma-ket chiqadi (kechikish CSS da), g'olib ustida nur
function shPodium(B) {
  const X = (m, z) => (window.XD ? XD(m, z, null, 1) : '');
  return `<div class="shpd"><i class="shbm"></i>${[1, 0, 2]
    .filter(i => B[i])
    .map(
      i =>
        `<div class="p${i + 1}"><div class="who">${X(i ? 'togri' : 'golib', i ? 84 : 108)}<b>${esc(B[i].n)}</b><em>${lvNum(B[i].s)}</em></div><span>${i + 1}</span></div>`,
    )
    .join('')}</div>`;
}
const shFx = () =>
  setTimeout(() => {
    if (typeof confetti === 'function' && document.querySelector('.shpd')) confetti(70);
  }, 2300);

const SHDOT = ['<i class="d r" aria-label="xato">×</i>', '<i class="d g" aria-label="to‘g‘ri">✓</i>'];
function shRep(s) {
  const R = s.rep;
  if (!R?.rows.length)
    return '<div class="cd gl"><p class="sub2">Xonaga hech kim qo‘shilmadi — hisobot yo‘q.</p></div>';
  const fl = R.rows.filter(r => r.f),
    ok = R.rows.reduce((a, r) => a + r.a.filter(x => x === 1).length, 0);
  return (
    `<div class="cd gl shrep"><h2>Yakuniy hisobot</h2><div class="shgz"><div><small>Guruh aniqligi</small><b>${shPct(ok, R.rows.length * R.n)}%</b></div><div><small>Ishtirokchi</small><b>${R.rows.length}</b></div><div><small>Ilovadan chiqqanlar</small><b>${fl.length}</b><small>${fl.map(r => `${esc(r.n)} (${r.f})`).join(', ')}</small></div></div>` +
    `<div class="shtw"><table><thead><tr><th>Talaba</th>${R.rows[0].a.map((_, i) => `<th>${i + 1}</th>`).join('')}<th>To‘g‘ri</th><th>Ball</th></tr></thead><tbody>${R.rows.map(r => `<tr><td>${esc(r.n)}${r.f ? ' <span class="shf">!</span>' : ''}</td>${r.a.map(x => `<td>${x == null ? '<i class="d n">–</i>' : SHDOT[x]}</td>`).join('')}<td>${r.a.filter(x => x === 1).length} / ${R.n}</td><td>${lvNum(r.s)}</td></tr>`).join('')}</tbody></table></div>` +
    `<h3>Eng qiyin savollar</h3>${R.hard.map(h => `<div class="shhq"><span>${h.i + 1}. ${esc(h.q)}</span><span class="shbar"><u class="g" style="width:${h.p}%"></u><u class="r" style="width:${100 - h.p}%"></u></span><b>${h.p}%</b></div>`).join('')}<p class="sub2">Har talaba o‘z xatolarini yakun ekranida ko‘radi va shu savollarni qayta mashq qiladi.</p></div>`
  );
}
// biome-ignore lint/correctness/noUnusedVariables: ustoz.js dagi liveTick chaqiradi
function shEnd(s) {
  shFx();
  return `<div class="cd gl shend"><h2>Shohsupa</h2>${(s.board || []).length ? shPodium(s.board) : ''}</div>${shRep(s)}`;
}

/* ---------- o'yinchi ---------- */
// biome-ignore lint/correctness/noUnusedVariables: ustoz.js dagi liveTick chaqiradi
const shCut = (s, j) => !!s.me?.u?.cut?.includes(j);
// biome-ignore lint/correctness/noUnusedVariables: ustoz.js dagi liveTick chaqiradi
function shPuBar(s) {
  const m = s.me || {},
    P = m.pu;
  if (!P || !s.q?.o) return '';
  return `<div class="shst" aria-label="Ketma-ket to‘g‘ri javob: ${m.st || 0} / 3">Seriya ${[0, 1, 2].map(i => `<s class="${i < (m.st || 0) ? 'on' : ''}"></s>`).join('')}<small>uchta ketma-ket to‘g‘ri javob — sovg‘a</small></div><div class="shpus">${Object.keys(
    SHPU,
  )
    .map(k => {
      const n = P[k] || 0,
        a = k === 'sh' ? m.u?.sh : m.u?.[k] || (k === 'ff' && m.u?.cut?.length > 1);
      return `<button class="shpu${a ? ' act' : n ? '' : ' buy'}" data-shpu="${k}"${a ? ' disabled' : ''} aria-label="${SHPU[k][1]}: ${SHPU[k][2]}${n ? `, ${n} ta bor` : `, ${m.narx} coin`}"><b>${SHPU[k][0]}</b>${SHPU[k][1]}${a ? '<small>yoqilgan</small>' : n ? `<em>${n}</em>` : `<small>${m.narx} coin</small>`}</button>`;
    })
    .join('')}</div>`;
}
// biome-ignore lint/correctness/noUnusedVariables: ustoz.js dagi liveTick chaqiradi
const shGift = s => (s.me?.gift ? ` Sovg‘a: ${SHPU[s.me.gift][1]}.` : '');
function shPu(t) {
  const k = t.dataset.shpu;
  t.disabled = true;
  api({ a: 'live.pu', code: LV.code, pid: LV.pid, k }).then(r => {
    if (r.bought) toast(`${SHPU[k][1]} olindi. Yoqish uchun yana bosing.`);
    else if (r.err === 'coins')
      toast(lvKnown() ? `Coin yetarli emas — ${r.need} coin kerak.` : 'Coin bilan olish uchun saytga kiring.');
    else if (r.err) toast('Bu savolda ishlamaydi.');
    lvRedraw();
  });
}

// yakun: o'rin, ball, o'z xatolari va ularni qayta mashq qilish (mashq — shu qurilmada, serverga yozilmaydi)
let SHD = null;
// biome-ignore lint/correctness/noUnusedVariables: ustoz.js dagi liveTick chaqiradi
function shBye(s) {
  const B = s.board || [],
    me = s.me || {},
    rk = B.findIndex(r => r.s === me.s) + 1,
    M = s.mine || [],
    X = window.XD ? XD(rk && rk <= 3 ? 'golib' : 'salom', 110, null, 1) : '';
  SHD = { L: M, i: 0, ok: 0 };
  return (
    `<div class="cd gl lvwait shbye">${X}<h2>${rk ? `${rk}-o‘rin` : 'O‘yin tugadi'}</h2><b>${lvNum(me.s || 0)} ball</b><p class="sub2">${s.n - M.length} / ${s.n} to‘g‘ri javob</p></div>` +
    (M.length
      ? `<div class="cd gl shmis"><h3>Xatolarim</h3>${M.map(x => `<div><b>${esc(x.q)}</b><span>${esc(x.w || x.o[x.c])}</span>${x.e ? `<small>${esc(x.e)}</small>` : ''}</div>`).join('')}<button class="pill" data-shgo>Xatolarimni mashq qilish</button></div>`
      : '<div class="cd gl"><p class="sub2">Bitta ham xato yo‘q.</p></div>')
  );
}
const shKey = w =>
  String(w || '')
    .replace(/\s+/g, '')
    .toUpperCase()
    .replace(/[ʻʼ’‘`´]/g, "'");
function shDrill(pick) {
  const D = SHD,
    w = $('lvw');
  if (!D || !w) return;
  const x = D.L[D.i];
  if (!x) {
    w.innerHTML = `<div class="cd gl lvwait"><h2>Mashq tugadi</h2><b>${D.ok} / ${D.L.length}</b><p class="sub2">to‘g‘ri javob</p><button class="pill" data-shgo>Yana bir marta</button></div>`;
    return;
  }
  const hd = `<small>Xatolar mashqi · ${D.i + 1} / ${D.L.length}</small><h2>${esc(x.q)}</h2>`;
  if (pick == null) {
    w.innerHTML = `<div class="cd gl lvq">${hd}${x.o ? `<div class="lvo">${x.o.map((o, j) => `<button style="--k:${KC4[j % 4]}" data-shd="${j}">${KL4[j % 4]} ${esc(o)}</button>`).join('')}</div>` : `<div class="lvin"><input id="shw" maxlength="24" autocomplete="off" autocapitalize="characters" placeholder="${x.w.length} harf"><button class="pill" data-shd="w">Tekshirish</button></div>`}</div>`;
    return;
  }
  const ok = x.o ? +pick === x.c : shKey($('shw')?.value) === x.w;
  if (ok) D.ok++;
  D.i++;
  w.innerHTML = `<div class="cd gl lvq">${hd}<p class="${ok ? 'shok' : 'lvno'}">${ok ? 'To‘g‘ri.' : 'Noto‘g‘ri.'} To‘g‘ri javob: <b>${esc(x.w || x.o[x.c])}</b></p>${x.e ? `<p class="sub2">${esc(x.e)}</p>` : ''}<button class="pill" data-shnx style="margin-top:12px">${D.i < D.L.length ? 'Keyingi savol' : 'Natija'}</button></div>`;
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-shpu],[data-shgo],[data-shd],[data-shnx]');
  if (!t || t.disabled) return;
  const d = t.dataset;
  if (d.shpu) return shPu(t);
  if (d.shgo != null) {
    SHD.i = 0;
    SHD.ok = 0;
    return shDrill();
  }
  if (d.shd != null) return shDrill(d.shd);
  shDrill();
});
// savol ochiq paytida ilovadan chiqish — server belgilaydi (bosqichni u biladi)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && LV?.pid && !LV.host && onR(/#\/live\//)) api({ a: 'live.exit', code: LV.code, pid: LV.pid });
});
