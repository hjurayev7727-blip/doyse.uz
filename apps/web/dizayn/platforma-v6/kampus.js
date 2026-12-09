/* 09.12.2026 (DOY-0043, 3-to'plam): Bosh — «Jonli kampus». To'liq ekran sahna, har bino bitta bo'lim, 3D Doysecha.
   Mehmon (wow17.js) ham, kirgan (bugun.js) ham shu sahnani chizadi; farqi faqat Doysecha yonidagi oynada.
   Suratlar asli: dizayn/kampus/bosh.jpg, bosh-tik.jpg (ChatGPT, 09.12). Haqiqiy shisha: site/lib/shisha/doyse.js, WebGL2 bo'lmasa kampus.css. */
// yorliq joyi sahna foizida: yotiq [x, y], tik [x, y]
const KMP = [
  ['abituriyent', 'Sertifikat', [13, 20], [17, 21]],
  ['talaba', 'Fanlar', [36, 22], [39, 21.6]],
  ['ekspert', 'Kurslar', [56.7, 21], [62.8, 21.3]],
  ['ustoz', 'Studiya', [86, 19], [88, 23]],
  ['duel', 'Duel', [25.6, 43], [29.4, 39.5]],
  ['reyting', 'Reyting', [55.7, 44], [69, 40]],
];
// kun savoli: har kuni bittasi. [savol, variantlar, to'g'ri variant tartibi]
const KMP_Q = [
  [
    'O‘zbekiston Konstitutsiyasi qachon qabul qilingan?',
    ['1991-yil 31-avgust', '1992-yil 8-dekabr', '1994-yil 22-sentabr'],
    1,
  ],
  ['Zaruriy mudofaa Jinoyat kodeksining qaysi moddasida?', ['37-modda', '38-modda', '97-modda'], 0],
  [
    'Yangi tahrirdagi Konstitutsiya qachon kuchga kirgan?',
    ['2022-yil 1-sentabr', '2023-yil 30-aprel', '2023-yil 1-may'],
    2,
  ],
  ['Qasddan odam o‘ldirish Jinoyat kodeksining qaysi moddasida?', ['87-modda', '97-modda', '107-modda'], 1],
  ['Oxirgi zarurat Jinoyat kodeksining qaysi moddasida?', ['36-modda', '37-modda', '38-modda'], 2],
];
const kmpQ = () => KMP_Q[Math.floor(Date.now() / 864e5) % KMP_Q.length];
// sahna ostidagi katta suratlar: [havola, surat, kichik yozuv, sarlavha]
const KMP_B = [
  ['kazus/zm', 'r17/k-zm', 'Kazus', 'Ombordagi tungi tajovuz'],
  ['kashf', 'r17/b-mashq-blits', 'Mashq', 'Mavzuni o‘yinda mustahkamlang'],
  // «/» kerak: build_site.py yo'l oldidagi «/» bo'lsa «konspekt»ni Notes ga almashtirmaydi
  ['/konspekt', 'r17/b-konspekt', 'Notes', 'Har mavzuning qoidasi va manbasi'],
  ['akademiya/ai-yurist', 'muqova/k-ai-yurist', 'Kurs', 'Yurist uchun sun’iy intellekt'],
  ['kazus', 'r17/b-kazus', 'Kazuslar', 'Boshqa ishlarni ko‘rish'],
];
const kmpCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Doysecha oynasi: { h: sarlavha, p: kichik matn, b: tugma HTML, x: qo'shimcha HTML }
const kampus = o => {
  setTimeout(kmpOn, 0);
  const s = '/sayt/',
    v = `?v=${IMH}`,
    q = kmpQ();
  return `<section class="kmp"><div class="kmp-st"><picture><source media="(orientation: portrait)" srcset="${s}kampus/bosh-tik.webp${v}"><img src="${s}kampus/bosh.webp${v}" alt="" fetchpriority="high"></picture>
  ${KMP.map(([k, t, [x, y], [a, b]]) => `<a class="kmp-l" data-shisha href="#/${k}" style="--x:${x}%;--y:${y}%;--a:${a}%;--b:${b}%">${t}</a>`).join('')}</div>
  <div class="kmp-q" data-shisha="xira"><small>Kun savoli</small><b>${q[0]}</b>${q[1].map((t, i) => `<button data-kmpq="${i}">${t}</button>`).join('')}</div>
  <div class="kmp-m"><button class="kmp-d" data-kmpai aria-label="Doysecha bilan suhbat"><img src="${s}kampus/doysecha.webp${v}" alt=""><canvas></canvas></button>
  <div class="kmp-o" data-shisha="xira"><h1>${o.h}</h1>${o.p ? `<p>${o.p}</p>` : ''}<div>${o.b}${o.x || ''}</div></div></div></section>
  <nav class="kmp-b" aria-label="Davom etish">${KMP_B.map(([h, i, k, t]) => `<a href="#/${h.replace(/^\//, '')}"><img src="${s}${i}.webp${v}" alt="" loading="lazy"><span><small>${k}</small><b>${t}</b></span></a>`).join('')}</nav>`;
};
// 09.12: bo'lim xonasi — shu sahnaning ichki ko'rinishi. ich: suratdagi narsalar ustidagi bandlar, ust: surat ustidagi shisha oynalar
const xona = (k, h, ich, ust = '') => {
  setTimeout(kmpOn, 0);
  return `<section class="kmp xn xn-${k}" id="xn" data-w18>${h ? `<h1 class="xn-h">${h}</h1>` : ''}<div class="kmp-st"><img src="/sayt/kampus/${k}.webp?v=${IMH}" alt="" fetchpriority="high">${ich}</div>${ust}</section>`;
};
let kmpD = null, // jonli Doysecha (lib/doysecha3d.js)
  kmpC = null;
function kmpOn() {
  const st = document.querySelector('.kmp-st');
  document.documentElement.classList.toggle('kmpon', !!st);
  document.querySelector('header.tb')?.classList.toggle('lg-s', !st); // glass.css tasmasi sahnada kerak emas
  if (!st) return;
  const nav = document.querySelector('header.tb .nav8');
  if (nav) nav.dataset.shisha = '';
  import('/lib/shisha/doyse.js?v=3').then(m => m.uygot(1200)).catch(() => {}); // yuklanmasa oddiy shisha qoladi
  // Bosh bir necha marta qayta chiziladi: tuval bitta, yangi joyiga ko'chiriladi
  const joy = document.querySelector('.kmp-d canvas');
  if (kmpC) joy?.replaceWith(kmpC);
  else if (joy) {
    kmpC = joy;
    import('/lib/doysecha3d.js?v=2').then(async m => {
      kmpD = await m.doysecha(kmpC, { jim: kmpCalm() });
      if (kmpD) kmpC.classList.add('bor'); // shundan oldin va WebGL2 siz — ostidagi surat
    });
  }
}
addEventListener('hashchange', () => setTimeout(kmpOn, 0));
document.addEventListener('click', e => {
  if (e.target.closest?.('[data-kmpai]')) {
    kmpD?.sakra?.();
    return window.dyAI.open();
  }
  const b = e.target.closest?.('[data-kmpq]');
  if (b) {
    const q = kmpQ();
    for (const x of b.parentNode.querySelectorAll('button')) {
      x.disabled = true;
      if (+x.dataset.kmpq === q[2]) x.classList.add('ok');
    }
    if (+b.dataset.kmpq === q[2]) kmpD?.sakra?.();
    else b.classList.add('no');
    return;
  }
  const a = e.target.closest?.('.kmp-l');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || kmpCalm()) return;
  e.preventDefault();
  const st = a.closest('.kmp-st');
  if (st.classList.contains('kir')) return;
  st.style.transformOrigin = `${a.offsetLeft}px ${a.offsetTop + a.offsetHeight}px`;
  st.classList.add('kir');
  setTimeout(() => {
    location.hash = a.hash;
  }, 700);
});
