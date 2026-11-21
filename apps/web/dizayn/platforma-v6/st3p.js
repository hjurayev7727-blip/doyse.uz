/* ---------- 10.11 (28-poll, 17–19-savol): amaliyot. Imtihon simulyatsiyasi (#/sim), Avtopilot (dashboard tepasida), yozma kazus (#/yozma/<id>).
   Savollar — DOYSE banki (/api?action=oyin), baho — server (web.kz.baho, AI). Brauzerda faqat qoralama va chala simulyatsiya saqlanadi. ---------- */
const lsGet = k => {
  try {
    return JSON.parse(localStorage.getItem(k) || 'null');
  } catch {
    return null;
  }
};
const lsSet = (k, v) => {
  try {
    v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* brauzer xotirasi yopiq */
  }
};
const shuf = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/* ---------- AVTOPILOT: dashboard tepasida «Bugungi mashqing» ---------- */
function autoPick() {
  const h = (lsGet('dy_simh') || [])[0],
    open = TP.filter(t => OPENF.indexOf(t.fan) >= 0);
  if (h) {
    const w = Object.entries(h.by)
      .map(([k, [o, n]]) => [k, o / n, o, n])
      .filter(x => x[1] < 0.6 && TPK[x[0]])
      .sort((a, b) => a[1] - b[1])[0];
    if (w) return [TPK[w[0]], `Oxirgi simulyatsiyada ${w[2]}/${w[3]} — eng zaif mavzu`];
  }
  const st = open
    .map(t => [t, tpProg(t)])
    .filter(([, p]) => p[0] && p[0] < p[1])
    .sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0];
  if (st) return [st[0], `Boshlangan, ${Math.round((st[1][0] / st[1][1]) * 100)}% bajarilgan`];
  const t = nextTopic();
  return t ? [t, 'Navbatdagi mavzu'] : null;
}

/* ---------- YOZMA KAZUS: masala → qoida → qo'llash → xulosa, 30 daqiqa, AI baho + namuna; VIP — ustoz ---------- */
const YP = [
  ['masala', 'Masala', 'Qanday huquqiy savol hal qilinishi kerak?'],
  ['qoida', 'Qoida', 'Qaysi modda va qism qo‘llanadi? Uning shartlari.'],
  ['qollash', 'Qo‘llash', 'Qoidani faktlarga qo‘llang: har zarbani alohida.'],
  ['xulosa', 'Xulosa', 'Yakuniy malaka va javobgarlik.'],
];
const YZ = {};
const yDraft = k => lsGet(`dy_yz_${k}`) || { a: {}, t0: 0 };
function yLeft(d) {
  return d.t0 ? Math.max(0, 1800 - Math.round((Date.now() - d.t0) / 1000)) : 1800;
}
function yRes(k) {
  const r = YZ[k];
  if (!r) return '';
  if (r.ld) return '<p class="nt3">Baholanmoqda…</p>';
  const E = {
    prem: 'AI baho — Premium va ustozlar uchun. Pastda namuna yechim bilan o‘zingiz solishtiring.',
    off: 'AI baho hozir o‘chiq. Namuna yechim bilan solishtiring.',
    limit: 'Kunlik limit: 5 ta baho. Ertaga yana urinib ko‘ring.',
    short: 'Javob juda qisqa — har qismga kamida bir-ikki gap yozing.',
    budget: 'Bu oy AI byudjeti tugadi. Namuna bilan solishtiring.',
    auth: 'Baho olish uchun kiring.',
  };
  if (r.err)
    return `<div class="ye3">${XD('oylayapti', 56)}<p>${esc(E[r.err] || 'Baholab bo‘lmadi. Keyinroq urinib ko‘ring.')}</p>${r.err === 'auth' ? '<button class="bn3 bp3 bs3" data-login>Kirish</button>' : ''}</div>`;
  return (
    `<section class="yr3"><div class="sc3r"><span class="dy3r">${XD(r.jami >= 70 ? 'golib' : 'togri', 90, null, 1)}</span><div><span class="k3">AI baho</span><h1>${r.jami}<small>/100</small></h1><p>${esc(r.umumiy)}</p></div></div>` +
    `${r.parts.map(p => `<div class="yp3"><div class="tb3"><b>${YP.find(x => x[0] === p.k)?.[1]}</b><i><i style="width:${p.ball * 4}%"></i></i><b>${p.ball}/25</b></div><p>${esc(p.izoh)}</p></div>`).join('')}</section>`
  );
}
function yozma3(k) {
  const K = KZ3[k];
  if (!K) return `<div class="v3 kz3"><p>Kazus topilmadi. <a href="#/kazus">Kazuslarga qaytish</a></p></div>`;
  const d = yDraft(k),
    l = yLeft(d),
    sent = !!YZ[k] && !YZ[k].ld;
  return (
    `<div class="v3 kz3 yz3" data-yz3="${k}"><nav class="bc3"><a href="#/kazus/${k}">${esc(K.title)}</a><span>/</span><b>Yozma javob</b></nav>` +
    `<header class="kh3"><h1>Yozma kazus</h1><p>Masala → qoida → qo‘llash → xulosa · 30 daqiqa · AI baho va namuna yechim</p></header>` +
    `<section class="cc3 fb3"><div class="kt3"><h2>Kazus</h2><b class="yt3${l < 300 ? ' lw' : ''}" id="yzt">${d.t0 ? mmss(l) : '30:00'}</b></div><p class="rd3">${esc(K.sec[0].t)} J.E. ning harakatlarini huquqiy baholang.</p></section>` +
    `${YP.map(([f, n, h]) => `<label class="yf3"><b>${n}</b><small>${h}</small><textarea data-yzf="${f}" rows="${f === 'qollash' ? 7 : 4}" ${l || !d.t0 ? '' : 'readonly'}>${esc(d.a[f] || '')}</textarea></label>`).join('')}` +
    `<div class="ct3"><button class="bn3 bp3" data-yzs${YZ[k]?.ld ? ' disabled' : ''}>Baholash${ic2(I3.go, 16)}</button><button class="bn3 bg3" data-yzn>Namuna yechimni ko‘rish</button></div>` +
    `${yRes(k)}` +
    `${
      sent || YZ[`${k}:n`]
        ? `<section class="ks3"><div class="kt3"><h2>Namuna yechim</h2></div>${K.sec
            .slice(1)
            .map(s => `<h3 class="sl3">${s.h}</h3><p class="rd3">${esc(s.t)}</p>`)
            .join('')}</section>`
        : ''
    }</div>`
  );
}
V.yozma = a => yozma3(a?.[1] || '');
let YZT = 0;
function yTick() {
  const w = document.querySelector('[data-yz3]'),
    t = document.getElementById('yzt');
  if (!w || !t) {
    clearInterval(YZT);
    return;
  }
  const d = yDraft(w.dataset.yz3),
    l = yLeft(d);
  t.textContent = mmss(l);
  t.classList.toggle('lw', l < 300);
  if (!l) {
    clearInterval(YZT);
    for (const x of w.querySelectorAll('textarea')) x.readOnly = true;
  }
}
document.addEventListener('input', e => {
  const f = e.target.dataset?.yzf;
  if (!f) return;
  const k = e.target.closest('[data-yz3]').dataset.yz3,
    d = yDraft(k);
  if (!d.t0) {
    d.t0 = Date.now();
    clearInterval(YZT);
    YZT = setInterval(yTick, 1000);
  }
  d.a[f] = e.target.value;
  lsSet(`dy_yz_${k}`, d);
});
document.addEventListener('click', e => {
  const w = e.target.closest('[data-yz3]');
  if (!w) return;
  const k = w.dataset.yz3;
  if (e.target.closest('[data-yzn]')) {
    YZ[`${k}:n`] = 1;
    route();
    return;
  }
  if (!e.target.closest('[data-yzs]')) return;
  if (guest || !SES) {
    YZ[k] = { err: 'auth' };
    route();
    return;
  }
  YZ[k] = { ld: 1 };
  route();
  api({ a: 'web.kz.baho', token: SES, kz: k, jv: yDraft(k).a }).then(r => {
    YZ[k] = r.ok ? r : { err: r.err || 'ai' };
    clearInterval(YZT);
    route();
  });
});
addEventListener('hashchange', () => {
  if (/^#\/yozma\//.test(location.hash)) {
    const k = location.hash.split('/')[2],
      d = yDraft(k);
    clearInterval(YZT);
    if (d.t0) YZT = setInterval(yTick, 1000);
  } else clearInterval(YZT);
});
