// Fanlar (J11, F6, E14): 29 ta fan 1–4 kurs bo'yicha; tepada «Mening fanlarim». Qator: muqova, mavzular soni, holat.
import { h, mount, son } from '../core/dom.js';
import { S, kirganmi } from '../core/sessiya.js';
import { fanlar } from '../core/malumot.js';
import { sarlavha, blok, qator, chiplar, xato, bosh } from '../ui/komponent.js';

export const muqova = id => `/rasm/muqova/${id}.webp`;

export function fanQator(f) {
  const ochiq = f.st === 'open';
  return qator({
    url: '/fanlar/' + f.id,
    nom: f.n,
    rasm: muqova(f.id),
    izoh: [f.kurs + '-kurs', f.m ? son(f.m) + ' ta mavzu' : null, f.q ? son(f.q) + ' ta savol' : null].filter(Boolean).join(' · '),
    belgi: ochiq ? null : 'Tez kunda',
  });
}

export default async function fanlarSahifa({ query }) {
  const r = await fanlar();
  if (r.err) return xato(r.err, () => location.reload());
  const F = r.fans;
  let kurs = query.get('kurs') || 'hammasi';
  let soz = '';

  const ruyxat = h('div');
  const chiz = () => {
    const q = soz.toLowerCase();
    const L = F.filter(f => (kurs === 'hammasi' || String(f.kurs) === kurs) && (!q || f.n.toLowerCase().includes(q)));
    if (!L.length) return mount(ruyxat, bosh({ ikonka: 'qidiruv', nom: 'Fan topilmadi', matn: "Boshqa so'z bilan qidirib ko'ring." }));
    const guruh = kurs === 'hammasi' ? [1, 2, 3, 4] : [Number(kurs)];
    mount(
      ruyxat,
      ...guruh.map(k => {
        const G = L.filter(f => f.kurs === k).sort((a, b) => (a.st === 'open' ? 0 : 1) - (b.st === 'open' ? 0 : 1));
        return G.length ? blok(k + '-kurs', { id: 'k' + k, izoh: G.length + ' ta fan' }, h('div.ruyxat', ...G.map(fanQator))) : null;
      }),
    );
  };

  const mening = kirganmi() ? S.fanlarim.map(m => F.find(f => f.id === m.fan)).filter(Boolean) : [];
  const kursSoni = k => F.filter(f => String(f.kurs) === k).length;

  const filtr = h(
    'div.fanlar__filtr',
    chiplar(
      [{ id: 'hammasi', nom: 'Hammasi', soni: F.length }, ...['1', '2', '3', '4'].map(k => ({ id: k, nom: k + '-kurs', soni: kursSoni(k) }))],
      kurs,
      v => {
        kurs = v;
        const u = new URL(location.href);
        v === 'hammasi' ? u.searchParams.delete('kurs') : u.searchParams.set('kurs', v);
        history.replaceState(history.state, '', u);
        chiz();
      },
      { nom: 'Kurs' },
    ),
    h(
      'label.fanlar__qid',
      h('span.yashir', 'Fan nomi bo‘yicha qidirish'),
      h('input.kiritma', {
        type: 'search',
        placeholder: 'Fan nomi…',
        oninput: e => {
          soz = e.target.value.trim();
          chiz();
        },
      }),
    ),
  );
  chiz();

  return {
    title: 'Yuridik fanlar',
    desc: "29 ta yuridik fan 1–4 kurs bo'yicha: mavzular, mashqlar, testlar va o'yinlar.",
    node: h(
      'div.sahifa',
      sarlavha({ yol: [{ nom: 'Fanlar' }], nom: 'Yuridik fanlar', izoh: `${F.length} ta fan, 1–4 kurs. Har fanda mavzular, mashqlar, o'yinlar, konspekt va dosye.` }),
      mening.length > 0 && blok('Mening fanlarim', { id: 'mening' }, h('div.ruyxat', ...mening.map(fanQator))),
      filtr,
      ruyxat,
    ),
  };
}
