// 18.12.2026 (Sultan: «Lenta nomiga mos bo'lsin, joyida aylanib tursin, kreativ: yangilik va kanalga a'zo bo'lish»).
// Bitta qator: chapda jonli nuqta + «Lenta», o'rtada kanal postlari pastdan yuqoriga almashadi (4 s, surish mumkin,
// barmoq tegsa to'xtaydi), o'ngda doim sariq «A'zo bo'l». Atrofida brend ranglaridagi ramka sekin aylanadi.
// Faqat brend ranglari: #FFC800, #D6283A, #0F172A, oq. Maskot yo'q, matn kam.
import { h } from '../core/dom.js';
import { apiGet } from '../core/api.js';
import { ikon } from './ikon.js';
import './lenta.css';

const QADAM_MS = 4000;
const vaqt = ts => {
  const d = Math.max(0, Date.now() - (ts || 0)) / 60e3;
  return d < 60 ? Math.max(1, Math.round(d)) + ' daq' : d < 1440 ? Math.round(d / 60) + ' soat' : Math.round(d / 1440) + ' kun';
};

/** Aylanuvchi Lenta: ustoz kanalining yangiliklari + a'zo bo'lish. Post bo'lmasa blok o'zi olib tashlanadi. */
export function lentaAylana({ ichkiUrl = '/chat?k=lenta' } = {}) {
  const oyna = h('div.lnt__oyna', { 'aria-live': 'off' }, h('span.lnt__q.lnt__q--skelet.skelet', { 'aria-hidden': 'true' }));
  const azo = h('a.lnt__azo', { href: 'https://t.me/huquq_juraev', target: '_blank', rel: 'noopener', 'aria-label': 'Telegram kanalga a‘zo bo‘lish' }, ikon('telegram', { o: 16 }), h('span', 'A‘zo bo‘l'));
  const nuqtalar = h('span.lnt__nuqtalar', { 'aria-hidden': 'true' });
  const blok = h(
    'section.lnt',
    { 'aria-label': 'Lenta: ustoz kanalidan yangiliklar' },
    h(
      'div.lnt__ichi',
      h('a.lnt__bosh', { href: ichkiUrl }, h('span.lnt__jonli', { 'aria-hidden': 'true' }), h('b', 'Lenta')),
      oyna,
      azo,
    ),
    nuqtalar,
  );

  apiGet('kanal', {}, { ttl: 900_000 })
    .then(r => {
      const L = (r?.list || []).filter(p => p && String(p.matn || '').trim()).slice(0, 5);
      if (!L.length) return blok.remove();
      if (r.kanal) azo.href = 'https://t.me/' + r.kanal;
      const qatorlar = L.map((p, i) =>
        h(
          'a.lnt__q',
          { href: p.duel ? '/duel/' + encodeURIComponent(p.duel) : p.url, ...(p.duel ? {} : { target: '_blank', rel: 'noopener' }), class: i ? '' : 'faol', 'aria-hidden': i ? 'true' : 'false', tabindex: i ? '-1' : '0' },
          h('span.lnt__matn', String(p.matn).split('\n')[0]),
          h('small', p.duel ? 'Duel' : vaqt(p.ts)),
        ),
      );
      oyna.replaceChildren(...qatorlar);
      nuqtalar.replaceChildren(...L.map((_, i) => h('i', { class: i ? '' : 'faol' })));
      if (L.length > 1) aylantir(blok, oyna, qatorlar, nuqtalar);
    })
    .catch(() => blok.remove());
  return blok;
}

function aylantir(blok, oyna, Q, nuqtalar) {
  let i = 0;
  let toxta = false;
  const kamHarakat = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kor = (j, yon = 1) => {
    const eski = Q[i];
    i = (j + Q.length) % Q.length;
    const yangi = Q[i];
    if (eski === yangi) return;
    eski.classList.remove('faol', 'kirish-past', 'kirish-yuqori');
    eski.classList.add(yon > 0 ? 'chiqish-yuqori' : 'chiqish-past');
    yangi.classList.remove('chiqish-yuqori', 'chiqish-past');
    yangi.classList.add('faol', yon > 0 ? 'kirish-past' : 'kirish-yuqori');
    Q.forEach((q, k) => {
      q.setAttribute('aria-hidden', k === i ? 'false' : 'true');
      q.tabIndex = k === i ? 0 : -1;
    });
    [...nuqtalar.children].forEach((n, k) => n.classList.toggle('faol', k === i));
  };
  const t = setInterval(() => {
    if (!blok.isConnected) return clearInterval(t);
    if (toxta || kamHarakat || document.hidden) return;
    kor(i + 1);
  }, QADAM_MS);

  // barmoq yoki sichqoncha ustida — to'xtaydi; surish — oldinga/orqaga
  let x0 = null;
  let y0 = null;
  oyna.addEventListener('pointerenter', () => (toxta = true));
  oyna.addEventListener('pointerleave', () => (toxta = false));
  oyna.addEventListener('touchstart', e => ((toxta = true), (x0 = e.touches[0].clientX), (y0 = e.touches[0].clientY)), { passive: true });
  oyna.addEventListener(
    'touchend',
    e => {
      const dx = e.changedTouches[0].clientX - x0;
      const dy = e.changedTouches[0].clientY - y0;
      const d = Math.abs(dx) > Math.abs(dy) ? -dx : -dy;
      if (Math.abs(d) > 24) {
        e.preventDefault?.();
        kor(i + Math.sign(d), Math.sign(d));
        oyna.dataset.surildi = '1';
        setTimeout(() => delete oyna.dataset.surildi, 350);
      }
      setTimeout(() => (toxta = false), 2500);
    },
    { passive: true },
  );
  // surishdan keyingi tasodifiy bosish havolani ochmasin
  oyna.addEventListener('click', e => oyna.dataset.surildi && e.preventDefault(), true);
}
