/* ---------- 10.11 (24-poll, 13–14-savol): Ustoz uchun Metodikalar — metodlar kutubxonasi + dars ishlanmalari.
   Ma'lumot: /metodika.json (metodika_build.py — ochiq dars manbasidan). Chop etish — brauzer print (tarqatma). ---------- */
let MK = null,
  MKL = 0,
  MKF = '';
function mkLoad() {
  if (MK || MKL) return;
  MKL = 1;
  fetch('/metodika.json')
    .then(r => r.json())
    .then(x => {
      MK = x;
      if (/^#\/metodika/.test(location.hash)) route();
    })
    .catch(() => {
      MKL = 0;
    });
}
const MKT = {
  guruh: 'Guruh ishi',
  kazus: 'Kazus',
  rol: 'Rolli',
  ochilish: 'Ochilish',
  raqamli: 'Raqamli',
  harakat: 'Harakatli',
  baholash: 'Baholash',
  tayyorlov: 'Tayyorlov',
};
const mkM = id => MK?.metod.find(x => x.id === id),
  mkD = id => MK?.dars.find(x => x.id === id);
const chip3 = t => `<span class="ch3">${esc(t)}</span>`;
const prBtn = `<button class="bn3 bg3 bs3" data-mkp>${ic2(I3.doc, 15)}Chop etish</button>`;
function mkList() {
  mkLoad();
  if (!MK) return '<div class="v3 kz3"><p class="nt3">Yuklanmoqda…</p></div>';
  const L = MK.metod.filter(x => !MKF || x.tur === MKF),
    tur = [...new Set(MK.metod.map(x => x.tur))];
  return (
    `<div class="v3 kz3 mt3">${sh3('Ustoz uchun', 'Metodikalar', 'Interaktiv metodlar va tayyor dars ishlanmalari: maqsad, vaqt, bosqichlar va Doyse bilan bog‘lanish. Har birini chop etish mumkin.')}` +
    `<section class="ks3"><div class="kt3"><h2>Dars ishlanmalari</h2><small>Bosqichma-bosqich, 100 ballik baholash bilan</small></div><div class="kl3">${MK.dars.map(d => `<a class="kc3" href="#/metodika/d/${d.id}"><small>${esc(d.fan)} · ${esc(d.kurs)} · ${esc(d.vaqt)}</small><b>${esc(d.nom)}</b><p>${esc(d.mavzu)}. ${esc(d.maqsad.slice(0, 150))}…</p><span>${d.metod.map(id => esc(mkM(id)?.nom.replace(/ —.*/, '') || id)).join(' · ')}</span></a>`).join('')}</div></section>` +
    `<section class="ks3"><div class="kt3"><h2>Metodlar kutubxonasi</h2><small>${MK.metod.length} ta metod</small></div><div class="fch3">${['', ...tur].map(t => `<button data-mkf="${t}" aria-pressed="${MKF === t}">${t ? MKT[t] || t : 'Hammasi'}</button>`).join('')}</div>` +
    `<div class="mg3x">${L.map(x => `<a class="mc3" href="#/metodika/m/${x.id}"><small>${esc(MKT[x.tur] || x.tur)}</small><b>${esc(x.nom)}</b><p>${esc(x.qisqa)}</p><span>${ic2(I3.tm, 14)}${esc(x.vaqt)} · ${esc(x.guruh)}</span></a>`).join('')}</div></section></div>`
  );
}
function mkMethod(id) {
  mkLoad();
  if (!MK) return '<div class="v3 kz3"><p class="nt3">Yuklanmoqda…</p></div>';
  const x = mkM(id);
  if (!x) return '<div class="v3 kz3"><p>Metod topilmadi. <a href="#/metodika">Metodikalar</a></p></div>';
  return (
    `<div class="v3 kz3 mt3 pr3x"><nav class="bc3"><a href="#/metodika">Metodikalar</a><span>/</span><b>${esc(MKT[x.tur] || x.tur)}</b></nav>` +
    `<header class="kh3"><h1>${esc(x.nom)}</h1><p>${esc(x.qisqa)}</p><div class="kb3x">${chip3(`Vaqt: ${x.vaqt}`)}${chip3(x.guruh)}${prBtn}</div></header>` +
    `<section class="ks3"><div class="kt3"><h2>Maqsad</h2></div><p class="rd3">${esc(x.maqsad)}</p></section>` +
    `<section class="ks3"><div class="kt3"><h2>Tayyorlov</h2></div><p class="rd3">${esc(x.tayyorlov)}</p></section>` +
    `<section class="ks3"><div class="kt3"><h2>Bosqichlar</h2></div><ol class="kr3">${x.bosqich.map(s => `<li><p>${esc(s)}</p></li>`).join('')}</ol></section>` +
    `${x.maslahat.length ? `<section class="ks3"><div class="kt3"><h2>Maslahat</h2></div><ul class="ck3 mk3">${x.maslahat.map(s => `<li>${ic2(I3.ok, 15)}${esc(s)}</li>`).join('')}</ul></section>` : ''}` +
    `${x.doyse ? `<div class="dyx3 np3"><span>${ic2(I3.bolt, 18)}</span><p><b>Doyse bilan:</b> ${esc(x.doyse.t)}</p><a class="bn3 bp3 bs3" href="${x.doyse.u}">Ochish${ic2(I3.go, 14)}</a></div>` : ''}` +
    `<section class="ks3 np3"><div class="kt3"><h2>Qaysi ishlanmada qo‘llangan</h2></div><div class="wk3">${x.dars.map(d => `<a href="#/metodika/d/${d}">${esc(mkD(d)?.nom || d)}${ic2(I3.go, 15)}</a>`).join('')}</div></section></div>`
  );
}
function mkStage(b, i) {
  return (
    `<li class="bs3x"><div class="bt3x"><time>${esc(b.vaqt)}${b.daq ? ` · ${b.daq} daq` : ''}</time><b>${i}. ${esc(b.nom)}</b></div>` +
    `<div class="bg3x"><div><small>O‘qituvchi</small><ul>${b.oq.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>${b.tal?.length ? `<div><small>Talaba</small><ul>${b.tal.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}</div>` +
    `${b.usul ? `<p class="bm3"><span>Usul: ${esc(b.usul)}</span><span>Vosita: ${esc(b.vosita)}</span><span>Natija: ${esc(b.natija)}</span></p>` : ''}</li>`
  );
}
function mkSample(n) {
  if (!n) return '';
  if (n.kartalar)
    return `<section class="ks3"><div class="kt3"><h2>${esc(n.nom)}</h2><small>Tarqatma namunasi</small></div><div class="jg3">${n.kartalar.map(k => `<div><b>${esc(k.rol)}</b><small>JK ${esc(k.modda)}</small><p>${esc(k.tarif)}</p><ul>${k.belgilar.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>`).join('')}</div></section>`;
  return `<section class="ks3"><div class="kt3"><h2>${esc(n.nom)}</h2><small>Tarqatma namunasi</small></div><ol class="kr3">${n.faktlar.map(s => `<li><p>${esc(s)}</p></li>`).join('')}</ol><div class="jg3">${n.rollar.map(r => `<div><b>${esc(r.rol)}</b><p>${esc(r.vazifa)}</p><ul>${r.savol.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>`).join('')}</div></section>`;
}
function mkLesson(id) {
  mkLoad();
  if (!MK) return '<div class="v3 kz3"><p class="nt3">Yuklanmoqda…</p></div>';
  const d = mkD(id);
  if (!d) return '<div class="v3 kz3"><p>Ishlanma topilmadi. <a href="#/metodika">Metodikalar</a></p></div>';
  const P = [
    ['Fan', d.fan],
    ['Mavzu', d.mavzu],
    ['Kurs', d.kurs],
    ['Vaqt', d.vaqt],
    ['Shakl', d.shakl],
    ['Talabalar', d.talaba],
  ];
  return (
    `<div class="v3 kz3 mt3 pr3x"><nav class="bc3"><a href="#/metodika">Metodikalar</a><span>/</span><b>Dars ishlanmasi</b></nav>` +
    `<header class="kh3"><h1>${esc(d.nom)}</h1><p>${esc(d.mavzu)}</p><div class="kb3x">${prBtn}</div></header>` +
    `<table class="pp3">${P.map(([a, b]) => `<tr><th>${a}</th><td>${esc(b)}</td></tr>`).join('')}</table>` +
    `<section class="ks3"><div class="kt3"><h2>Maqsad</h2></div><p class="rd3">${esc(d.maqsad)}</p>${d.reja ? `<ol class="ol3">${d.reja.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}</section>` +
    `<section class="ks3"><div class="kt3"><h2>Metodlar</h2></div><div class="wk3">${d.metod.map(m => `<a href="#/metodika/m/${m}">${esc(mkM(m)?.nom || m)}</a>`).join('')}</div></section>` +
    `${d.vazifa ? `<section class="ks3"><div class="kt3"><h2>Vazifa va o‘quv natijasi</h2></div><table class="pp3 wd3"><tr><th>Pedagogik vazifa</th><th>Talaba…</th></tr>${d.vazifa.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table></section>` : ''}` +
    `<section class="ks3"><div class="kt3"><h2>Dars bosqichlari</h2></div><ol class="bl3">${d.bosqich.map((b, i) => mkStage(b, i)).join('')}</ol></section>` +
    `${d.ball ? `<section class="ks3"><div class="kt3"><h2>Baholash — 100 ball</h2></div><table class="pp3 wd3"><tr><th>Mezon</th><th>Ball</th><th>Izoh</th></tr>${d.ball.map(([a, b, c]) => `<tr><td>${esc(a)}</td><td><b>${b}</b></td><td>${esc(c)}</td></tr>`).join('')}</table></section>` : ''}` +
    `${mkSample(d.namuna)}` +
    `${d.material ? `<section class="ks3"><div class="kt3"><h2>Materiallar</h2><small>Javob kalitlari — ustoz paketida</small></div><ul class="ck3 mk3">${d.material.map(([a, b]) => `<li>${ic2(I3.doc, 15)}<span><b>${esc(a)}</b> — ${esc(b)}</span></li>`).join('')}</ul></section>` : ''}` +
    `<section class="ks3"><div class="kt3"><h2>Adabiyot</h2></div><ol class="ol3">${d.adabiyot.map(s => `<li>${esc(s)}</li>`).join('')}</ol></section></div>`
  );
}
V.metodika = a => (a?.[1] === 'm' ? mkMethod(a[2]) : a?.[1] === 'd' ? mkLesson(a[2]) : mkList());
document.addEventListener('click', e => {
  const f = e.target.closest('[data-mkf]');
  if (f) {
    MKF = f.dataset.mkf;
    route();
    return;
  }
  if (e.target.closest('[data-mkp]')) print();
});
