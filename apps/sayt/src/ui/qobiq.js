// Ilova qobig'i (v21-A, my.gov.uz anatomiyasi + Doyse ranglari):
//  · kompyuter — chap tomonda to'q yumaloq panel: avatar, shaxsiy guruh (to'q quti), bo'limlar, pastda yordam; yuqorida logo + yumaloq amal tugmalari;
//  · telefon va mini app — yuqorida menyu/logo/qo'ng'iroq/avatar, pastda suzuvchi pill tablar (Bosh · Sertifikat · Fanlar · Dars · Chat).
// Bir marta chiziladi, sahifa almashganda faqat faol band va foydalanuvchi qismi yangilanadi.
import { h, mount, son, ism } from '../core/dom.js';
import { S, kirganmi, chiqish } from '../core/sessiya.js';
import { ikon } from './ikon.js';
import { PANEL, TABLAR, faolmi } from './nav.js';

let el = {};

export function qobiqYasash(ildiz) {
  const asosiy = h('main#main.asosiy', { tabindex: '-1' });
  const yuqori = h(
    'header.yuqori',
    h('a.ibtn.ibtn--shisha.yuqori__menyu', { href: '/hammasi', 'aria-label': "Barcha bo'limlar" }, ikon('menyu')),
    h('a.logo', { href: '/', 'aria-label': 'Doyse — bosh sahifa' }, logo(), h('span.logo__soz', 'doyse', h('span.logo__uz', '.uz'))),
    h('span.yuqori__bosh'),
    h(
      'nav.yuqori__ong',
      { 'aria-label': 'Tezkor amallar' },
      h('a.amal', { href: '/kod', 'aria-label': "Kod bilan kirish: seminar yoki jonli o'yin" }, h('span.amal__doira', ikon('qr', { o: 22 })), h('span.amal__matn', h('strong', 'Kod'), 'bilan kirish')),
      h('a.amal', { href: '/yordam', 'aria-label': 'AI ustoz' }, h('span.amal__doira', ikon('uchqun', { o: 22 })), h('span.amal__matn', h('strong', 'AI ustoz'), 'yordam')),
      (el.coin = h('a.amal.amal--coin', { href: '/profil', hidden: true })),
      h('a.ibtn.ibtn--shisha.yuqori__tel', { href: '/qidiruv', 'aria-label': 'Qidiruv' }, ikon('qidiruv')),
      (el.qongiroq = h('a.ibtn.ibtn--shisha.yuqori__tel', { href: '/bildirishnomalar', 'aria-label': 'Bildirishnomalar' }, ikon('qongiroq'))),
      (el.foyd = h('div.foyd')),
    ),
  );
  const panel = h(
    'nav.panel',
    { 'aria-label': 'Asosiy menyu' },
    (el.avatar = h('a.panel__avatar', { href: '/profil' })),
    ...PANEL.map(guruh),
  );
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
    { class: [g.quti && 'panel__guruh--quti', g.pastda && 'panel__guruh--past'].filter(Boolean).join(' '), role: 'group', 'aria-label': g.guruh || 'Boshqa' },
    ...g.bandlar.map(b =>
      h(
        'a.panel__band',
        { href: b.url, 'aria-label': b.nom, dataset: { url: b.url, ruxsat: b.ruxsat || '', kirish: b.kirish ? '1' : '' } },
        ikon(b.ikon, { o: 24 }),
        h('span.panel__nom', { 'aria-hidden': 'true' }, b.nom),
        b.ruxsat && h('span.panel__qulf', { 'aria-hidden': 'true' }, ikon('qulf', { o: 12 })),
      ),
    ),
  );
}

/** Sahifa almashganda: faol band, panel qulflari, bosh sahifa rejimi (telefonda shaffof yuqori panel rasm ustida). */
export function qobiqYangila(path) {
  document.body.classList.toggle('uy-sahifa', path === '/');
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
  if (!S.tayyor) {
    el.coin.hidden = true;
    mount(el.avatar, h('span.skelet.skelet--doira'));
    return mount(el.foyd, h('span.skelet.skelet--doira'));
  }
  if (!kirganmi()) {
    el.coin.hidden = true;
    el.avatar.href = '/kirish';
    el.avatar.setAttribute('aria-label', 'Kirish');
    mount(el.avatar, ikon('profil', { o: 26 }));
    return mount(el.foyd, h('a.btn.btn--sariq.yuqori__kirish', { href: '/kirish' }, 'Kirish'));
  }
  el.coin.hidden = false;
  el.coin.setAttribute('aria-label', son(S.tanga) + ' coin');
  mount(el.coin, h('span.amal__matn', h('strong', son(S.tanga)), 'coin'));
  el.avatar.href = '/profil';
  el.avatar.setAttribute('aria-label', 'Profilim: ' + S.ism);
  el.avatar.title = S.ism;
  mount(el.avatar, harflar(S.ism));
  mount(
    el.foyd,
    h('a.avatar.yuqori__tel', { href: '/profil', 'aria-label': 'Profilim: ' + S.ism, title: S.ism }, harflar(S.ism)),
    h('button.btn.btn--sariq.yuqori__chiqish', { type: 'button', onclick: async () => (await chiqish(), location.assign('/')) }, 'Chiqish'),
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
export function logo(o = 36) {
  return h(
    'svg',
    { class: 'logo__belgi', width: o, height: o, viewBox: '0 0 32 32', 'aria-hidden': 'true' },
    h('path', { __svg: 1, d: 'M3 9a3 3 0 0 1 3-3h7l3 3h10a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z', fill: '#E6B400' }),
    h('path', { __svg: 1, d: 'M3 13h26v11a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z', fill: '#FFC800' }),
  );
}

export { ism };
