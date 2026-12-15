// Nazorat ishi (16.12.2026): /nazorat/:id — talaba (vazifa yoki ?kod= bilan dars bosqichi), /studiya/nazorat/:id — ustoz kuzatuvi.
// Savol va variantlar tartibi har talabada har xil va kalitsiz keladi (apps/api/src/nazorat.mjs); har javob darhol saqlanadi.
import './imtihon.css';
import './jonli.css';
import './natija.css';
import { h, mount, sana } from '../core/dom.js';
import { api } from '../core/api.js';
import { S, kirganmi } from '../core/sessiya.js';
import { bor } from '../core/router.js';
import { sarlavha, kirishKerak, bosh, tugma, xato } from '../ui/komponent.js';
import { testEkran } from './imtihon.js';

const toliqEmas = () => document.documentElement.classList.remove('toliq-ekran');

export default async function nazorat({ p, query }) {
  const kod = query?.get('kod') || '';
  const kimman = kod ? { id: p.id, pid: sessionStorage.getItem('dy_lv_' + kod) || '' } : { id: p.id, token: S.token };
  if (!kod && !kirganmi()) return toliqEmas(), { title: 'Nazorat ishi', node: h('div.sahifa', sarlavha({ nom: 'Nazorat ishi' }), kirishKerak('Nazorat ishi')) };
  const r = await api('web.nazorat.och', kimman);
  if (r.err) {
    if (kod) return bor('/jonli/' + kod, { almashtir: true }), { node: h('div') };
    toliqEmas();
    const yoq = { yopiq: ['Nazorat muddati tugagan', 'Natijalar ustozingizda.'], id: ['Nazorat topilmadi', 'Ustoz bergan vazifalar «Dars» bo‘limida.'] }[r.err];
    return { title: 'Nazorat ishi', node: h('div.sahifa', sarlavha({ nom: 'Nazorat ishi' }), yoq ? bosh({ ikonka: 'vazifa', nom: yoq[0], matn: yoq[1], amal: tugma('Vazifalarim', { href: '/dars' }) }) : xato(r.err)) };
  }
  const ildiz = h('div');
  const t = {
    id: p.id,
    title: r.title,
    natija: x => natijaEkran(x, kod),
  };
  if (r.tugadi) toliqEmas(), mount(ildiz, t.natija(r));
  else {
    const navbat = new Map(); // serverga yetmagan javoblar: tarmoq uzilsa yakunlashdan oldin qayta yuboriladi
    const yubor = async i => {
      const j = navbat.get(i);
      const x = await api('web.nazorat.javob', { ...kimman, i, j });
      if (x.err !== 'net' && x.err !== 'srv' && x.err !== 'slow' && navbat.get(i) === j) navbat.delete(i);
    };
    Object.assign(t, {
      savollar: r.qs.map(q => ({ tur: 'y1', ...q })),
      javob: r.a,
      vaqt: r.qoldi != null ? r.qoldi / 1000 : 0,
      saqla: (i, j) => (navbat.set(i, j), yubor(i)),
      yubor: async () => {
        for (const i of [...navbat.keys()]) await yubor(i);
        if (navbat.size) return { err: 'net' };
        return api('web.nazorat.yakun', kimman);
      },
    });
    mount(ildiz, testEkran(t, 'nazorat'));
    kuzat(ildiz, kimman);
  }
  if (kod) darsBilan(ildiz, kod, p.id, t);
  return { title: 'Nazorat: ' + r.title, node: ildiz };
}

/** Boshqa oynaga yoki ilovaga o'tish: chiqqanda va qaytganda serverga yoziladi. */
function kuzat(ildiz, kimman) {
  let ketdi = 0;
  const faol = () => ildiz.isConnected && ildiz.querySelector('.imt-savol');
  const tekshir = () => {
    if (!ildiz.isConnected) return tozala();
    const tashqarida = document.hidden || !document.hasFocus();
    if (tashqarida && !ketdi && faol()) {
      ketdi = Date.now();
      api('web.nazorat.chiq', kimman);
    } else if (!tashqarida && ketdi) {
      api('web.nazorat.chiq', { ...kimman, s: Math.max(1, Math.round((Date.now() - ketdi) / 1000)) });
      ketdi = 0;
    }
  };
  const tozala = () => {
    document.removeEventListener('visibilitychange', tekshir);
    removeEventListener('blur', tekshir);
    removeEventListener('focus', tekshir);
  };
  document.addEventListener('visibilitychange', tekshir);
  addEventListener('blur', tekshir);
  addEventListener('focus', tekshir);
}

/** Darsdagi nazorat: ustoz keyingi bosqichga o'tsa, ish topshiriladi va telefon dars xonasiga qaytadi. */
function darsBilan(ildiz, kod, id, t) {
  const soat = setInterval(async () => {
    if (!ildiz.isConnected) return clearInterval(soat);
    const r = await api('web.dosye.live', { code: kod, pid: sessionStorage.getItem('dy_lv_' + kod) || '' });
    if (r.err || r.naz === id || !ildiz.isConnected) return;
    clearInterval(soat);
    if (ildiz.querySelector('.imt-savol')) await t.tugat();
    setTimeout(() => ildiz.isConnected && bor('/jonli/' + kod, { almashtir: true }), 2500);
  }, 2500);
}

function natijaEkran(r, kod) {
  const foiz = r.n ? Math.round((r.togri / r.n) * 100) : 0;
  return h(
    'div.sahifa.imt-natija',
    sarlavha({ yol: kod ? [] : [{ nom: 'Dars', url: '/dars' }], nom: r.title }),
    h(
      'section.karta.imt-ball',
      h('div.imt-ball__halqa', { style: { '--f': foiz } }, h('strong', foiz + '%'), h('span', r.togri + ' / ' + r.n)),
      h('div.imt-ball__matn', h('h2.h2', 'Ishingiz topshirildi'), h('p', kod ? 'Doskaga qarang, dars davom etadi.' : 'Natija ustoz jurnaliga tushdi.'), kod ? null : h('div.imt-ball__amal', tugma('Vazifalarim', { href: '/dars' }))),
    ),
    r.tahlil ? h('section.karta.imt-tahlil-blok', h('h2.h3', 'Savollar tahlili'), h('ol.nt-qoida', r.tahlil.map(q => h('li', h('p', h('strong', q.q)), q.siz === q.j ? null : h('p', 'Sizning javobingiz: ' + (q.siz || '—')), h('p', 'To‘g‘ri javob: ' + q.j), q.e ? h('p.kichik', q.e) : null)))) : null,
  );
}

const daq = s => (s >= 60 ? Math.round(s / 60) + ' daqiqa' : s + ' soniya');
/** Ustoz: jonli jadval. Doskada ham (efir.js), sahifada ham shu; 3 soniyada yangilanadi. */
export function nazoratKuzatuv(id) {
  const el = h('div.nz-kuzatuv');
  const chiz = async () => {
    const r = await api('web.nazorat.holat', { token: S.token, id });
    if (r.err) return el.childElementCount ? null : mount(el, xato(r.err));
    const topshirdi = r.rows.filter(x => x.y).length;
    const Q = r.savol.map((q, i) => ({ ...q, i })).filter(q => q.x).sort((a, b) => b.x - a.x).slice(0, 5);
    mount(
      el,
      h('div.jl-kp', [[r.rows.length, 'boshladi'], [topshirdi, 'topshirdi'], [r.rows.filter(x => x.f).length, 'oynadan chiqdi']].map(([a, b]) => h('div.karta', h('strong', String(a)), h('span', b)))),
      r.rows.length
        ? h('section.karta.dn-jadval__o', h('table.jd', h('thead', h('tr', h('th', 'Ism'), h('th', 'Javob'), h('th', r.dars ? 'Holat' : 'Natija'), h('th', 'Oynadan chiqish'))), h('tbody', r.rows.map(x => h('tr', h('td', x.n), h('td', x.jav + ' / ' + r.n), h('td', !x.y ? '—' : r.dars ? h('strong', 'Topshirdi') : h('strong', Math.round((100 * x.ok) / r.n) + '%')), h('td', x.f ? h('span.belgi.belgi--xato', x.f + ' marta' + (x.fs ? ', ' + daq(x.fs) : '')) : '—'))))))
        : bosh({ ikonka: 'soat', nom: 'Hali hech kim boshlamadi', matn: 'Talaba ishni ochishi bilan shu yerda ko‘rinadi.' }),
      !r.dars && Q.length ? h('section.karta', h('h2.h3', 'Eng qiyin savollar'), h('ul.ug-top', Q.map(q => h('li', h('span', q.q), h('strong', q.x + '%'))))) : null,
    );
    return r;
  };
  const soat = setInterval(() => (el.isConnected ? document.hidden || chiz() : clearInterval(soat)), 3000);
  return { el, tayyor: chiz() };
}

export async function nazoratHolati({ p }) {
  const yol = [{ nom: 'Studiya', url: '/studiya' }, { nom: 'Natijalar', url: '/studiya/natija' }];
  if (!kirganmi()) return { title: 'Nazorat', node: h('div.sahifa', sarlavha({ yol, nom: 'Nazorat' }), kirishKerak('Nazorat natijalari')) };
  const { el, tayyor } = nazoratKuzatuv(p.id);
  const r = await tayyor;
  return { title: 'Nazorat', node: h('div.sahifa', sarlavha({ yol, nom: r?.title || 'Nazorat', izoh: r?.until ? 'Muddat: ' + sana(r.until) : '' }), el) };
}
