// Qidiruv (K23, P20): hamma narsa bitta joyda, turi bo'yicha guruhlangan natijalar.
import { h } from '../core/dom.js';
import { fanlar, sertUy } from '../core/malumot.js';
import { apiGet } from '../core/api.js';
import { sarlavha, blok, qator, bosh } from '../ui/komponent.js';
import { BOLIMLAR } from '../ui/nav.js';
import { MEXANIKA, MASHQLAR, OMMABOP } from '../data/katalog.js';
import { bor } from '../core/router.js';
import { ikon } from '../ui/ikon.js';
import { KATALOG } from '../data/hammasi.js';

// Z9 (aralash ko'rinish): bo'lim ranglari — plitka belgilari shu rangda
const RANG = { Sertifikat: '#C99400', Fanlar: '#2B6CB0', Dars: '#2F855A', Chat: '#D53F8C', "O'yinlar": '#6A3FB5', Kurslar: '#DD6B20', Studiya: '#319795', Shaxsiy: '#4A5568' };
const plitka = (nom, url, ik, rang) => h('a.plitka', { href: url, style: '--r:' + rang }, h('span.plitka__ik', ikon(ik, { o: 24 })), h('span.plitka__nom', nom));
const katalog = () => KATALOG.map(g => h('section.plitka-guruh', h('h2.h2', g.nom), h('div.plitka-tor', ...g.L.map(([n, u, i]) => plitka(n, u, i, RANG[g.nom] || '#C99400')))));

const norm = s => String(s || '').toLowerCase().replace(/[‘’ʻʼ`']/g, "'");

export default async function qidiruv({ query }) {
  const q = query?.get('q') || '';
  const [F, O, SU] = await Promise.all([fanlar().catch(() => []), apiGet('oyinlar', {}, { ttl: 600_000 }).catch(() => null), sertUy().catch(() => ({}))]);
  const QON = SU?.qonunlar || [];
  const OL = [O?.list, O?.oyinlar, O].find(Array.isArray) || [];
  const natija = h('div');
  const kiritma = h('input.kiritma', { type: 'search', name: 'q', value: q, placeholder: 'Fan, mavzu, o‘yin, bo‘lim…', 'aria-label': 'Qidirish', autofocus: matchMedia('(max-width: 1023px)').matches });
  const chiz = v => {
    const n = norm(v).trim();
    if (n.length < 2) return natija.replaceChildren(...katalog());
    const mos = s => norm(s).includes(n);
    const mavzular = [];
    for (const o of OL) if (mos(o.title) && mavzular.length < 12 && !mavzular.some(m => m.t === o.t && m.fan === o.fan)) mavzular.push(o);
    const G = [
      ['Imkoniyatlar', KATALOG.flatMap(g => g.L.filter(([nom]) => mos(nom + ' ' + g.nom)).map(([nom, url, ikonka]) => ({ url, nom, ikonka, izoh: g.nom })))],
      ["Bo'limlar", [...BOLIMLAR.filter(b => mos(b.nom + ' ' + b.toliq)).map(b => ({ url: b.url, nom: b.toliq, ikonka: b.ikon })), ...OMMABOP.filter(x => mos(x.nom))]],
      ['Qonunlar', QON.filter(x => mos(x.nom)).slice(0, 12).map(x => ({ url: '/sertifikat/qonun?id=' + encodeURIComponent(x.id), nom: x.nom, ikonka: 'tarozi', izoh: x.n + '-hujjat' }))],
      ['Fanlar', (F.fans || []).filter(f => mos(f.n)).slice(0, 10).map(f => ({ url: '/fanlar/' + f.id, nom: f.n, ikonka: 'fanlar', izoh: f.kurs ? f.kurs + '-kurs' : '' }))],
      ['Mavzular', mavzular.map(o => ({ url: `/fanlar/${o.fan}/mavzu/${o.t}`, nom: o.title, ikonka: 'maqola' }))],
      ["O'yinlar", [...MEXANIKA, ...MASHQLAR].filter(o => mos(o.nom + ' ' + o.tavsif)).map(o => ({ url: '/oyinlar/' + o.id, nom: o.nom, izoh: o.tavsif, ikonka: 'oyinlar' }))],
    ].filter(([, L]) => L.length);
    natija.replaceChildren(...(G.length ? G.map(([nom, L]) => blok(nom, {}, h('div.ruyxat', ...L.map(qator)))) : [bosh({ ikonka: 'qidiruv', nom: 'Hech narsa topilmadi', matn: "Boshqa so'z bilan urinib ko'ring." })]));
  };
  let t;
  kiritma.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      chiz(kiritma.value);
      bor('/qidiruv?q=' + encodeURIComponent(kiritma.value), { almashtir: true, jim: true });
    }, 200);
  });
  chiz(q);
  // P31/P32: kompyuterda yuqoridagi bitta maydon ishlaydi (sahifadagisi yashirin), yozganda jonli
  const hq = document.querySelector('.qidir input');
  if (hq && hq.value !== q) hq.value = q;
  const tinglov = e => {
    if (!natija.isConnected) return removeEventListener('dy-qidir', tinglov);
    kiritma.value = e.detail;
    chiz(e.detail);
    bor('/qidiruv?q=' + encodeURIComponent(e.detail), { almashtir: true, jim: true });
  };
  addEventListener('dy-qidir', tinglov);
  return {
    title: q ? q + ' — qidiruv' : 'Qidiruv',
    desc: "Doyse'ning barcha imkoniyatlari va qidiruv: sertifikat, fanlar, dars, chat, o'yinlar, kurslar, Studiya.",
    node: h('div.sahifa', sarlavha({ yol: [{ nom: 'Bosh', url: '/' }], nom: 'Qidiruv va hammasi' }), h('form.qid-sahifa-maydon', { role: 'search', onsubmit: e => e.preventDefault() }, kiritma), natija),
  };
}
