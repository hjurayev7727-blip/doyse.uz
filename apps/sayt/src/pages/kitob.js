// Kitob o'qish oynasi (12.12.2026, Sultan: «yuklab olsa bo'lmaydi, saytni o'zida o'qisin»; «sahifalar rasm bo'lib, varaqlab»).
// PDF berilmaydi: har sahifa alohida rasm, imzoli havola bilan (API web.kitob.och → /api?action=kb). Ustida o'quvchi belgisi xira yoziladi.
// Yuklab olish tugmasi yo'q; o'ng tugma, sudrab olish va belgilash o'chirilgan.
import { h, mount } from '../core/dom.js';
import { api, xatoMatni } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { ikon } from '../ui/ikon.js';
import { bosh, kirishKerak } from '../ui/komponent.js';
import { KITOBLAR } from '../data/kitoblar.js';
import { elektronOlish, bosmaBuyurtma } from '../ui/kitobsot.js';
import './kitob.css';

const belgiFon = matn => {
  const t = matn.replace(/[<&>"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="220"><text x="20" y="130" transform="rotate(-24 180 110)" font-family="sans-serif" font-size="18" fill="rgba(120,100,40,0.13)">${t}</text></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

export default async function kitobSahifa({ p }) {
  const k = KITOBLAR.find(x => x.id === p.id);
  if (!k) return (await import('./topilmadi.js')).default();
  if (!kirganmi()) return { title: k.nom, node: h('div.sahifa', kirishKerak('Kitobni o‘qish')) };
  const r = await api('web.kitob.och', { token: S.token, stok: S.stok || undefined, id: k.id });
  if (!r.ok) return { title: k.nom, node: h('div.sahifa', bosh({ ikonka: 'fanlar', nom: 'Kitob ochilmadi', matn: xatoMatni(r.err) })) };

  const url = n => `/api?action=kb&id=${encodeURIComponent(k.id)}&p=${n}&m=${r.m}&e=${r.e}&s=${r.s}`;
  const belgi = [S.ism || 'Doyse', 'ID …' + (r.belgi || ''), 'doyse.uz'].join(' · ');
  const hozir = h('span.kb-hozir', '1');
  const sahifalar = h('div.kb-sahifalar', { style: { '--belgi': belgiFon(belgi) } });
  const kuz = new IntersectionObserver(
    L => {
      for (const x of L) {
        if (x.isIntersecting) {
          const img = x.target.querySelector('img');
          if (img && !img.src) img.src = url(+x.target.dataset.n);
          if (x.intersectionRatio > 0.3) hozir.textContent = x.target.dataset.n;
        }
      }
    },
    { rootMargin: '800px 0px', threshold: [0, 0.3] },
  );
  for (let n = 1; n <= r.m; n++) {
    const s = h(
      'figure.kb-sahifa',
      { 'data-n': n, 'aria-label': n + '-bet' },
      h('img', { alt: '', width: 1100, height: 1556, draggable: false, decoding: 'async' }),
      h('span.kb-qatlam', { 'aria-hidden': 'true' }),
    );
    kuz.observe(s);
    sahifalar.append(s);
  }
  const tolandi = new URLSearchParams(location.search).has('paid');
  if (r.m < r.n)
    sahifalar.append(
      h(
        'div.karta.kb-davomi',
        h('strong', 'Davomi yopiq'),
        h('p', `Siz ${r.m} betni o‘qidingiz. Qolgan ${r.n - r.m} bet to‘liq nusxani olganlar uchun ochiq.`),
        tolandi ? h('p.kichik', 'To‘lov tekshirilmoqda. Bir-ikki daqiqadan keyin sahifani yangilang.') : null,
        r.narx ? elektronOlish(k.id, r.narx) : null,
      ),
    );
  if (r.narx) sahifalar.append(h('div#sotib.kb-sotib', bosmaBuyurtma(k.id, r.narx)));
  if (new URLSearchParams(location.search).has('bosma'))
    sahifalar.prepend(h('div.karta.kb-davomi', h('strong', 'Bosma buyurtma qabul qilindi'), h('p', 'To‘lov tasdiqlangach buyurtma sizning manzilingizga yuboriladi. Telegramga ham xabar keladi.')));

  const otish = n => {
    const t = sahifalar.querySelector(`[data-n="${Math.min(Math.max(1, n), r.m)}"]`);
    t?.scrollIntoView({ block: 'start' });
  };
  const sahifaKirit = h('input.kiritma.kb-kirit', { type: 'number', min: 1, max: r.m, inputmode: 'numeric', 'aria-label': 'Sahifaga o‘tish', placeholder: 'Bet', onchange: e => otish(+e.target.value) });
  const node = h(
    'div.kb',
    { oncontextmenu: e => e.preventDefault(), ondragstart: e => e.preventDefault() },
    h(
      'header.kb-bosh',
      h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => (history.length > 1 ? history.back() : bor('/sertifikat#kitoblar')) }, ikon('yop')),
      h('div.kb-nom', h('strong', k.nom), h('span.kichik', hozir, ' / ', String(r.n), ' bet')),
      r.narx ? h('a.kb-sotib-tugma', { href: '#sotib', onclick: e => (e.preventDefault(), (sahifalar.querySelector('.kb-davomi .kbs-elektron') || sahifalar.querySelector('#sotib'))?.scrollIntoView({ block: 'center', behavior: 'smooth' })) }, 'Sotib olish') : null,
      sahifaKirit,
    ),
    sahifalar,
  );
  if (location.hash === '#sotib') setTimeout(() => (sahifalar.querySelector('.kb-davomi .kbs-elektron') || sahifalar.querySelector('#sotib'))?.scrollIntoView({ block: 'center' }), 300);
  return { title: k.nom, node, yopish: () => kuz.disconnect() };
}
