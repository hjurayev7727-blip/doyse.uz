// Ilova qobig'i: yuqori panel (shisha), kompyuterda chap panel (H16), telefonda pastki tablar (K20). Bir marta chiziladi,
// sahifa almashganda faqat faol band va foydalanuvchi qismi yangilanadi.
import { h, mount, son, ism } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { ikon } from './ikon.js';
import { PANEL, TABLAR, faolmi } from './nav.js';

let el = {};

export function qobiqYasash(ildiz) {
  const asosiy = h('main#main.asosiy', { tabindex: '-1' });
  const yuqori = h(
    'header.yuqori',
    h('a.logo', { href: '/', 'aria-label': 'Doyse — bosh sahifa' }, logo(), h('span.logo__soz', 'Doyse')),
    h(
      'a.yuqori__qidiruv',
      { href: '/qidiruv', 'aria-label': 'Qidiruv' },
      ikon('qidiruv', { o: 18 }),
      h('span', "Fan, mavzu, o'yin yoki modda qidiring"),
    ),
    h(
      'nav.yuqori__ong',
      { 'aria-label': 'Tezkor amallar' },
      h('a.ibtn.yuqori__qid-tel', { href: '/qidiruv', 'aria-label': 'Qidiruv' }, ikon('qidiruv')),
      h('a.kod-tugma', { href: '/kod', 'aria-label': "Kod bilan kirish: seminar yoki jonli o'yin" }, ikon('qr', { o: 18 }), h('span', 'Kod')),
      (el.qongiroq = h('a.ibtn', { href: '/bildirishnomalar', 'aria-label': 'Bildirishnomalar' }, ikon('qongiroq'))),
      (el.foyd = h('div.foyd')),
    ),
  );
  const panel = h('nav.panel', { 'aria-label': 'Asosiy menyu' }, ...PANEL.map(guruh));
  const tablar = h(
    'nav.tablar',
    { 'aria-label': 'Bo‘limlar' },
    ...TABLAR.map(t => h('a.tab', { href: t.url, dataset: { url: t.url } }, ikon(t.ikon, { o: 22 }), h('span', t.nom))),
  );
  el = { ...el, asosiy, panel, tablar };
  mount(ildiz, yuqori, panel, h('div.sahna', asosiy), tablar);
  foydalanuvchi();
  return asosiy;
}

function guruh(g) {
  return h(
    'div.panel__guruh',
    { class: g.pastda ? 'panel__guruh--past' : '' },
    g.guruh && h('div.panel__sarlavha', g.guruh),
    ...g.bandlar.map(b =>
      h(
        'a.panel__band',
        { href: b.url, dataset: { url: b.url, ruxsat: b.ruxsat || '', kirish: b.kirish ? '1' : '' } },
        ikon(b.ikon, { o: 22 }),
        h('span.panel__nom', b.nom),
        b.ruxsat && h('span.panel__qulf', { 'aria-hidden': 'true' }, ikon('qulf', { o: 16 })),
      ),
    ),
  );
}

/** Sahifa almashganda: faol band, panel qulflari. */
export function qobiqYangila(path) {
  for (const a of el.panel.querySelectorAll('.panel__band')) {
    const faol = faolmi(a.dataset.url, path);
    a.classList.toggle('faol', faol);
    faol ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    const yopiq = a.dataset.ruxsat === 'ustoz' && !S.ustoz && S.rol !== 'admin';
    a.classList.toggle('qulfli', yopiq);
  }
  for (const a of el.tablar.querySelectorAll('.tab')) {
    const t = TABLAR.find(x => x.url === a.dataset.url);
    const faol = t.mos(path);
    a.classList.toggle('faol', faol);
    faol ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  }
  foydalanuvchi();
}

export function foydalanuvchi() {
  if (!el.foyd) return;
  if (!S.tayyor) return mount(el.foyd, h('span.skelet.skelet--doira'));
  if (!kirganmi()) return mount(el.foyd, h('a.btn.btn--sariq.btn--kichik', { href: '/kirish' }, 'Kirish'));
  mount(
    el.foyd,
    S.seriya > 0 && h('span.chip.chip--olov', { title: 'Ketma-ket kunlar' }, ikon('olov', { o: 16 }), son(S.seriya)),
    h('a.avatar', { href: '/profil', 'aria-label': 'Profilim: ' + S.ism, title: S.ism }, harflar(S.ism)),
  );
}

export const harflar = s =>
  String(s || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0] || '')
    .join('')
    .toUpperCase() || '?';

/** Brend belgisi: sariq papka (ichida harf yo'q — STANDART v4). */
export function logo(o = 30) {
  return h(
    'svg',
    { class: 'logo__belgi', width: o, height: o, viewBox: '0 0 32 32', 'aria-hidden': 'true' },
    h('path', { __svg: 1, d: 'M3 9a3 3 0 0 1 3-3h7l3 3h10a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z', fill: '#F5B400' }),
    h('path', { __svg: 1, d: 'M3 13h26v11a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z', fill: '#FFC933' }),
  );
}

export { ism };
