// Fanlar (M8): muqovali kartalar 1–4 kurs bo'yicha guruhlangan; tepada «Mening fanlarim». Karta: muqova, nom, mavzular soni, holat.
import '../styles/bolimlar.css';
import { h, mount, son } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { blok, qator, xato, bosh, bolimBosh, sekSarlavha } from '../ui/komponent.js';

export const muqova = id => `/rasm/muqova/${id}.webp`;

/** M8: muqovali fan kartasi (butun karta — fan sahifasi). */
export function fanKarta(f, { mening = false } = {}) {
  const ochiq = f.st !== 'soon';
  return h(
    'a.fan-karta',
    { href: '/fanlar/' + f.id },
    h('span.fan-karta__rasm', { style: { '--r': f.c || 'var(--sariq)' } }, h('img', { src: muqova(f.id), alt: '', loading: 'lazy', decoding: 'async', width: 320, height: 200, onerror: e => e.target.remove() })),
    h(
      'span.fan-karta__matn',
      h('strong.fan-karta__nom', f.n),
      h('span.kichik', [f.kurs + '-kurs', f.m ? son(f.m) + ' ta mavzu' : null, f.q ? son(f.q) + ' ta savol' : null].filter(Boolean).join(' · ')),
      (mening || !ochiq) && h('span.fan-karta__belgilar', mening && h('span.belgi.belgi--sariq', 'Mening fanim'), !ochiq && h('span.belgi', 'Tez kunda')),
    ),
  );
}

export function fanQator(f) {
  const ochiq = f.st !== 'soon';
  return qator({
    url: '/fanlar/' + f.id,
    nom: f.n,
    rasm: muqova(f.id),
    izoh: [f.kurs + '-kurs', f.m ? son(f.m) + ' ta mavzu' : null, f.q ? son(f.q) + ' ta savol' : null].filter(Boolean).join(' · '),
    belgi: ochiq ? null : 'Tez kunda',
  });
}

export default async function fanlarSahifa() {
  const r = await fanlar();
  if (r.err) return xato(r.err, () => location.reload());
  const F = r.fans;
  let soz = '';

  // my.gov tartibi: filtr chiplari yo'q — 1–4 kurs alohida guruh bo'lib ketma-ket, qidiruv tepada
  const ruyxat = h('div');
  const chiz = () => {
    const q = soz.toLowerCase();
    const L = F.filter(f => !q || f.n.toLowerCase().includes(q));
    if (!L.length) return mount(ruyxat, bosh({ ikonka: 'qidiruv', nom: 'Fan topilmadi', matn: "Boshqa so'z bilan qidirib ko'ring." }));
    mount(
      ruyxat,
      ...[1, 2, 3, 4].map(k => {
        const G = L.filter(f => f.kurs === k).sort((a, b) => (a.st === 'soon' ? 1 : 0) - (b.st === 'soon' ? 1 : 0));
        return G.length ? h('section', { 'aria-labelledby': 'k' + k }, sekSarlavha(k + '-kurs · ' + G.length + ' ta fan', { id: 'k' + k }), h('div.fan-tor', ...G.map(f => fanKarta(f, { mening: meningId.has(f.id) })))) : null;
      }),
    );
  };

  const mening = kirganmi() ? S.fanlarim.map(m => F.find(f => f.id === m.fan)).filter(Boolean) : [];
  const meningId = new Set(mening.map(f => f.id));
  chiz();

  const tepa = [...mening, ...F.filter(f => !meningId.has(f.id) && f.st !== 'soon')].slice(0, 10).map(f => ({ nom: f.n, url: '/fanlar/' + f.id, rasm: muqova(f.id) }));
  return {
    title: 'Yuridik fanlar',
    desc: "29 ta yuridik fan 1–4 kurs bo'yicha: mavzular, mashqlar, testlar va o'yinlar.",
    node: h(
      'div.sahifa',
      bolimBosh({
        nom: 'Fanlar',
        izoh: `${F.length} ta yuridik fan, 1–4 kurs`,
        rasm: '/rasm/kampus/kutubxona.webp',
        qidiruv: 'Fan nomini yozing',
        izla: v => ((soz = v), chiz()),
        vidjet: mening.length ? { nom: 'Mening fanlarim', qiymat: mening.length + ' ta' } : { nom: 'Mavzular', qiymat: son(F.reduce((a, f) => a + (f.m || 0), 0)) },
        kartalar: tepa,
      }),
      mening.length > 0 && h('section', sekSarlavha('Mening fanlarim', { id: 'mening' }), h('div.fan-tor', ...mening.map(f => fanKarta(f)))),
      ruyxat,
    ),
  };
}
