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

export default async function kitobSahifa({ p, query }) {
  const k = KITOBLAR.find(x => x.id === p.id);
  if (!k) return (await import('./topilmadi.js')).default();
  if (!kirganmi()) return { title: k.nom, node: h('div.sahifa', kirishKerak('Kitobni o‘qish')) };
  // P47 (12.12): ?q=N — qonun varag'idagi «O'qish»: shu hujjat sahifalari (Premium)
  const qn = Number(query?.get('q')) || undefined;
  const r = await api('web.kitob.och', { token: S.token, stok: S.stok || undefined, id: k.id, qonun: qn });
  if (r.err === 'premium')
    return { title: k.nom, node: h('div.sahifa', bosh({ ikonka: 'qulf', nom: 'Premium uchun', matn: 'Qonun matnini Qonunchilik to‘plamida o‘qish — Premium obunachilar uchun.', amal: h('a.btn.btn--sariq', { href: '/tariflar' }, 'Premium olish') })) };
  if (!r.ok) return { title: k.nom, node: h('div.sahifa', bosh({ ikonka: 'fanlar', nom: 'Kitob ochilmadi', matn: xatoMatni(r.err) })) };

  const A = r.a || 1;
  const url = n => `/api?action=kb&id=${encodeURIComponent(k.id)}&p=${n}&m=${r.m}${A > 1 ? '&a=' + A : ''}&e=${r.e}&s=${r.s}`;
  const belgi = [S.ism || 'Doyse', 'ID …' + (r.belgi || ''), 'doyse.uz'].join(' · ');
  const hozir = h('span.kb-hozir', String(r.a || 1));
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
  for (let n = A; n <= r.m; n++) {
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
  if (r.m < r.n && A === 1)
    sahifalar.append(
      h(
        'div.karta.kb-davomi',
        h('strong', 'Davomi yopiq'),
        h('p', `Siz ${r.m} betni o‘qidingiz. Qolgan ${r.n - r.m} bet to‘liq nusxani olganlar uchun ochiq.`),
        tolandi ? h('p.kichik', 'To‘lov tekshirilmoqda. Bir-ikki daqiqadan keyin sahifani yangilang.') : null,
        r.narx ? elektronOlish(k.id, r.narx) : null,
      ),
    );
  // 13.12: «Sotib olish» har doim elektron nusxaga olib borsin (avval 1-betdan o'qimaganlarda bosma formaga tushardi)
  const davomiBor = r.m < r.n && A === 1;
  if (r.narx) sahifalar.append(h('div#sotib.kb-sotib', r.m < r.n && !davomiBor ? elektronOlish(k.id, r.narx) : null, bosmaBuyurtma(k.id, r.narx)));
  if (new URLSearchParams(location.search).has('bosma'))
    sahifalar.prepend(h('div.karta.kb-davomi', h('strong', 'Bosma buyurtma qabul qilindi'), h('p', 'To‘lov tasdiqlangach buyurtma sizning manzilingizga yuboriladi. Telegramga ham xabar keladi.')));

  const otish = n => {
    const t = sahifalar.querySelector(`[data-n="${Math.min(Math.max(A, n), r.m)}"]`);
    t?.scrollIntoView({ block: 'start' });
  };
  // P63 (12.12): bet strelkalari, kattalashtirish, mundarija
  const joriy = () => +hozir.textContent || A;
  let zoom = Number(localStorage.getItem('kb_zoom')) || 1;
  const zoomQoy = z => {
    zoom = Math.min(2, Math.max(0.6, Math.round(z * 10) / 10));
    sahifalar.style.setProperty('--kb-z', zoom);
    try {
      localStorage.setItem('kb_zoom', zoom);
    } catch {}
  };
  zoomQoy(zoom);
  const mundarijaOch = async () => {
    const { sertUy } = await import('../core/malumot.js');
    const Q = (await sertUy().catch(() => ({}))).qonunlar || [];
    const nomi = n => Q.find(q => +q.n === n)?.nom || n + '-hujjat';
    const d = h(
      'dialog.kb-toc',
      h('div.kb-toc__bosh', h('strong', 'Mundarija'), h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => d.close() }, ikon('yop'))),
      h(
        'ol.kb-toc__r',
        r.toc.filter(t => t.p >= A && t.p <= r.m).map(t => h('li', h('button', { type: 'button', onclick: () => (d.close(), otish(t.p)) }, h('span', nomi(t.n)), h('small', t.p + '-bet')))),
      ),
    );
    d.addEventListener('close', () => d.remove());
    document.body.append(d);
    d.showModal();
  };
  const boshqaruv = h(
    'div.kb-boshqaruv',
    h('button.ibtn', { type: 'button', 'aria-label': 'Oldingi bet', onclick: () => otish(joriy() - 1) }, ikon('chap')),
    h('button.ibtn', { type: 'button', 'aria-label': 'Keyingi bet', onclick: () => otish(joriy() + 1) }, ikon('ong')),
    h('button.ibtn.kb-z', { type: 'button', 'aria-label': 'Kichiklashtirish', onclick: () => zoomQoy(zoom - 0.2) }, '−'),
    h('button.ibtn.kb-z', { type: 'button', 'aria-label': 'Kattalashtirish', onclick: () => zoomQoy(zoom + 0.2) }, '+'),
    r.toc?.length ? h('button.ibtn', { type: 'button', 'aria-label': 'Mundarija', onclick: mundarijaOch }, ikon('menyu')) : null,
  );
  addEventListener('keydown', function kl(e) {
    if (!node.isConnected) return removeEventListener('keydown', kl);
    if (e.target.closest?.('input, textarea')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') (e.preventDefault(), otish(joriy() + 1));
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') (e.preventDefault(), otish(joriy() - 1));
  });
  const sahifaKirit = h('input.kiritma.kb-kirit', { type: 'number', min: 1, max: r.m, inputmode: 'numeric', 'aria-label': 'Sahifaga o‘tish', placeholder: 'Bet', onchange: e => otish(+e.target.value) });
  const node = h(
    'div.kb',
    { oncontextmenu: e => e.preventDefault(), ondragstart: e => e.preventDefault() },
    h(
      'header.kb-bosh',
      h('button.ibtn', { type: 'button', 'aria-label': 'Yopish', onclick: () => (history.length > 1 ? history.back() : bor('/')) }, ikon('yop')),
      h('div.kb-nom', h('strong', k.nom), h('span.kichik', hozir, ' / ', String(r.n), ' bet')),
      r.narx ? h('a.kb-sotib-tugma', { href: '#sotib', onclick: e => (e.preventDefault(), (sahifalar.querySelector('.kbs-elektron') || sahifalar.querySelector('#sotib'))?.scrollIntoView({ block: 'center', behavior: 'smooth' })) }, 'Sotib olish') : null,
      sahifaKirit,
      boshqaruv,
    ),
    sahifalar,
  );
  if (location.hash === '#sotib') setTimeout(() => (sahifalar.querySelector('.kbs-elektron') || sahifalar.querySelector('#sotib'))?.scrollIntoView({ block: 'center' }), 300);
  return { title: k.nom, node, yopish: () => kuz.disconnect() };
}
