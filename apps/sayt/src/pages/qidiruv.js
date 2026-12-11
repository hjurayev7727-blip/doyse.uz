// Qidiruv (K23, P20): hamma narsa bitta joyda, turi bo'yicha guruhlangan natijalar.
import { h } from '../core/dom.js';
import { fanlar } from '../core/malumot.js';
import { apiGet } from '../core/api.js';
import { sarlavha, blok, qator, bosh } from '../ui/komponent.js';
import { BOLIMLAR } from '../ui/nav.js';
import { MEXANIKA, MASHQLAR, OMMABOP } from '../data/katalog.js';
import { bor } from '../core/router.js';

const norm = s => String(s || '').toLowerCase().replace(/[‘’ʻʼ`']/g, "'");

export default async function qidiruv({ query }) {
  const q = query?.get('q') || '';
  const [F, O] = await Promise.all([fanlar().catch(() => []), apiGet('oyinlar', {}, { ttl: 600_000 }).catch(() => null)]);
  const OL = [O?.list, O?.oyinlar, O].find(Array.isArray) || [];
  const natija = h('div');
  const kiritma = h('input.kiritma.kiritma--katta', { type: 'search', name: 'q', value: q, placeholder: 'Fan, mavzu, o‘yin, xizmat…', 'aria-label': 'Qidirish', autofocus: true });
  const chiz = v => {
    const n = norm(v).trim();
    if (n.length < 2) return natija.replaceChildren(bosh({ ikonka: 'qidiruv', nom: 'Nimani qidiramiz?', matn: 'Kamida 2 harf yozing.' }));
    const mos = s => norm(s).includes(n);
    const mavzular = [];
    for (const o of OL) if (mos(o.title) && mavzular.length < 12 && !mavzular.some(m => m.t === o.t && m.fan === o.fan)) mavzular.push(o);
    const G = [
      ["Bo'limlar", [...BOLIMLAR.filter(b => mos(b.nom + ' ' + b.toliq)).map(b => ({ url: b.url, nom: b.toliq, ikonka: b.ikon })), ...OMMABOP.filter(x => mos(x.nom))]],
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
  return {
    title: q ? q + ' — qidiruv' : 'Qidiruv',
    node: h('div.sahifa', sarlavha({ yol: [{ nom: 'Bosh', url: '/' }], nom: 'Qidiruv' }), h('form', { role: 'search', onsubmit: e => e.preventDefault() }, kiritma), natija),
  };
}
