// Kurslar (S9, P15, E13): katalog + kurs sahifasi. Kasb/ko'nikma filtrlari — taxmin (E13 javobsiz).
import '../styles/bolimlar.css';
import { h } from '../core/dom.js';
import { apiGet } from '../core/api.js';
import { sarlavha, blok, chiplar, bosh, tugma, xabarnoma } from '../ui/komponent.js';
import { xizmatSahifa } from '../ui/xizmat.js';

// Manba: GET /api?action=ak → { kurslar: [{ kod, nom, turi, yonalish, tayyor, davomiylik, hidden }] } (eski Akademiya).
async function royxat() {
  const r = await apiGet('ak', {}, { ttl: 600_000 }).catch(() => null);
  const L = Array.isArray(r?.kurslar) ? r.kurslar : Object.values(r?.kurslar || {});
  return L.filter(k => k && !k.hidden).map(k => ({
    id: k.kod,
    nom: k.nom,
    ustoz: k.turi || 'Doyse Akademiya',
    yonalish: k.yonalish || 'Boshqa',
    holat: k.tayyor === false || k.tayyor === 0 ? 'tez' : '',
    davom: k.davomiylik,
    rasm: `/rasm/muqova/k-${k.kod}.webp`,
  }));
}

function kursKarta(k) {
  return h(
    'a.kurs-karta',
    { href: '/kurslar/' + k.id },
    h('span.kurs-karta__muqova', k.rasm ? h('img', { src: k.rasm, alt: '', loading: 'lazy' }) : null, h('span.kurs-karta__nom', k.nom), h('span.kichik', k.ustoz)),
    k.holat === 'tez' && h('span.belgi', 'Tez kunda'),
  );
}

export default async function kurslar({ p = {} }) {
  const L = await royxat();
  if (p.id) {
    const k = L.find(x => x.id === p.id);
    if (!k) return import('./topilmadi.js').then(m => m.default());
    const tez = k.holat === 'tez';
    if (!L.length) return { title: 'Kurslar', node: bosh({ ikonka: 'kurslar', nom: 'Kurslar yuklanmadi' }) };
    return {
      title: k.nom,
      node: xizmatSahifa({
        yol: [{ nom: 'Kurslar', url: '/kurslar' }],
        nom: k.nom,
        tavsif: k.tavsif || `${k.ustoz}. Yuristlar uchun kasbiy rivojlanish kursi.`,
        rasm: k.rasm,
        ikonka: 'kurslar',
        kirishShart: !tez,
        boshlash: tez ? () => xabarnoma('Kurs ochilganda Telegram orqali xabar beramiz') : '/oyna/kurs/' + k.id,
        vaqt: k.davom,
        bloklar: [{ nom: 'Holati', ichi: tez ? 'Tez kunda ochiladi. «Boshlash» bosilsa, ochilganda xabar beramiz.' : 'Ochiq' }],
      }),
    };
  }
  const KASB = [{ id: 'hammasi', nom: 'Hammasi' }, ...[...new Set(L.map(k => k.yonalish))].map(y => ({ id: y, nom: y }))];
  let kasb = 'hammasi';
  const tor = h('div.kurs-tor');
  const chiz = () => {
    const A = L.filter(k => kasb === 'hammasi' || k.yonalish === kasb);
    tor.replaceChildren(...(A.length ? A.map(kursKarta) : [bosh({ ikonka: 'kurslar', nom: "Bu yo'nalishda hali kurs yo'q", matn: 'Boshqa kasbni tanlang.' })]));
  };
  chiz();
  return {
    title: 'Kurslar',
    desc: "Yuristlar uchun kasbiy rivojlanish kurslari: advokatlik, shartnoma, notariat, sud nutqi.",
    node: h(
      'div.sahifa',
      sarlavha({ yol: [], nom: 'Kurslar', izoh: "Kasbiy rivojlanish: amaliyotchi yuristlardan kurslar.", amal: tugma('Dars yaratish', { tur: 'oq', href: '/studiya?tur=dars', ikonka: 'studiya' }) }),
      KASB.length > 2 && chiplar(KASB, kasb, v => ((kasb = v), chiz()), { nom: "Yo'nalish" }),
      blok('Barcha kurslar', { id: 'k-all' }, tor),
      blok('Seminar va jonli darslar', { id: 'k-sem' }, h('div.karta.qator-amal', h('p', "Seminar va guruh darslari «Dars» bo'limida."), tugma("Dars bo'limiga", { href: '/dars', tur: 'oq' }))),
    ),
  };
}
