// Fanlar (M8): muqovali kartalar 1–4 kurs bo'yicha guruhlangan; tepada «Mening fanlarim». Karta: muqova, nom, mavzular soni, holat.
import '../styles/bolimlar.css';
import { h, mount, son } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { qator, xato, bosh, bolimBosh, sekSarlavha } from '../ui/komponent.js';
import { ikon } from '../ui/ikon.js';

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

export const fanMeta = f => [f.m ? son(f.m) + ' mavzu' : null, f.q ? son(f.q) + ' savol' : null].filter(Boolean).join(' · ');

export function fanQator(f) {
  const ochiq = f.st !== 'soon';
  return qator({
    url: '/fanlar/' + f.id,
    nom: f.n,
    rasm: muqova(f.id),
    // U18 (13.12): kurs guruh sarlavhasida bor — qatorda faqat «15 mavzu · 599 savol»
    izoh: fanMeta(f),
    belgi: ochiq ? null : 'Tez kunda',
  });
}

export default async function fanlarSahifa() {
  const r = await fanlar();
  if (r.err) return xato(r.err, () => location.reload());
  const F = r.fans;
  let soz = '';
  const mening = kirganmi() ? S.fanlarim.map(m => F.find(f => f.id === m.fan)).filter(Boolean) : [];
  const ochiqKurs = mening[0]?.kurs || 1;

  // my.gov tartibi: filtr chiplari yo'q — 1–4 kurs alohida guruh bo'lib ketma-ket, qidiruv tepada
  const ruyxat = h('div');
  const chiz = () => {
    const q = soz.toLowerCase();
    const L = F.filter(f => !q || f.n.toLowerCase().includes(q));
    if (!L.length) return mount(ruyxat, bosh({ ikonka: 'qidiruv', nom: 'Fan topilmadi', matn: "Boshqa so'z bilan qidirib ko'ring." }));
    // U20 (13.12): kurslar yig'iladigan guruh; o'z kursingiz (yoki qidiruvda hammasi) ochiq
    mount(
      ruyxat,
      ...[1, 2, 3, 4].map(k => {
        const G = L.filter(f => f.kurs === k).sort((a, b) => (a.st === 'soon' ? 1 : 0) - (b.st === 'soon' ? 1 : 0));
        if (!G.length) return null;
        return h(
          'details.fan-kurs',
          { open: q || k === ochiqKurs ? '' : undefined },
          h('summary', h('span.fan-kurs__nom', k + '-kurs'), h('span.kichik', G.length + ' ta fan'), ikon('ong', { o: 18, sinf: 'fan-kurs__belgi' })),
          h('div.ruyxat', ...G.map(f => fanQator(f))),
        );
      }),
    );
  };

  chiz();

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
      }),
      // P64 + P65 (12.12): bitta «Mening fanlarim» (o'qilganlar), hammasi ixcham my.gov qatorlari; fan tanlash shart emas
      mening.length > 0 && h('section', sekSarlavha('Mening fanlarim', { id: 'mening' }), h('div.ruyxat', ...mening.map(f => fanQator(f)))),
      ruyxat,
    ),
  };
}
