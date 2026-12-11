// Kurslar (S9, P15, E13): katalog + kurs sahifasi. Kasb/ko'nikma filtrlari — taxmin (E13 javobsiz).
import '../styles/bolimlar.css';
import { h } from '../core/dom.js';
import { apiGet } from '../core/api.js';
import { sarlavha, blok, chiplar, bosh, tugma, xabarnoma } from '../ui/komponent.js';
import { xizmatSahifa } from '../ui/xizmat.js';

// NAMUNA: server kurslar ro'yxatini bermaguncha ko'rinish uchun. Haqiqiy ro'yxat API'dan (kurslar) keladi.
const ZAXIRA = [
  { id: 'sud-amaliyoti', nom: 'Sud amaliyoti asoslari', ustoz: 'Doyse Akademiya', kasb: 'advokat', kon: 'amaliyot', holat: 'tez' },
  { id: 'shartnoma', nom: 'Shartnoma tuzish san’ati', ustoz: 'Doyse Akademiya', kasb: 'yurist', kon: 'hujjat', holat: 'tez' },
  { id: 'notariat', nom: 'Notarial harakatlar', ustoz: 'Doyse Akademiya', kasb: 'notarius', kon: 'hujjat', holat: 'tez' },
  { id: 'nutq', nom: 'Sudda nutq va bahs', ustoz: 'Doyse Akademiya', kasb: 'advokat', kon: 'nutq', holat: 'tez' },
];
const KASB = [
  { id: 'hammasi', nom: 'Hammasi' },
  { id: 'advokat', nom: 'Advokat' },
  { id: 'yurist', nom: 'Korporativ yurist' },
  { id: 'notarius', nom: 'Notarius' },
];

async function royxat() {
  const r = await apiGet('kurslar', {}, { ttl: 300_000 }).catch(() => null);
  return Array.isArray(r?.kurslar) && r.kurslar.length ? r.kurslar : Object.assign([...ZAXIRA], { namuna: true });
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
    return {
      title: k.nom,
      node: xizmatSahifa({
        yol: [{ nom: 'Bosh', url: '/' }, { nom: 'Kurslar', url: '/kurslar' }],
        nom: k.nom,
        tavsif: k.tavsif || `${k.ustoz}. Yuristlar uchun kasbiy rivojlanish kursi.`,
        rasm: k.rasm,
        ikonka: 'kurslar',
        kirishShart: !tez,
        boshlash: tez ? () => xabarnoma("Kurs ochilganda Telegram orqali xabar beramiz") : '/oyna/kurs/' + k.id,
        bloklar: [{ nom: 'Holati', ichi: tez ? 'Tez kunda ochiladi. «Boshlash» bosilsa, ochilganda xabar beramiz.' : 'Ochiq' }],
      }),
    };
  }
  let kasb = 'hammasi';
  const tor = h('div.kurs-tor');
  const chiz = () => {
    const A = L.filter(k => kasb === 'hammasi' || k.kasb === kasb);
    tor.replaceChildren(...(A.length ? A.map(kursKarta) : [bosh({ ikonka: 'kurslar', nom: "Bu yo'nalishda hali kurs yo'q", matn: 'Boshqa kasbni tanlang.' })]));
  };
  chiz();
  return {
    title: 'Kurslar',
    desc: "Yuristlar uchun kasbiy rivojlanish kurslari: advokatlik, shartnoma, notariat, sud nutqi.",
    node: h(
      'div.sahifa',
      sarlavha({ yol: [{ nom: 'Bosh', url: '/' }], nom: 'Kurslar', izoh: "Kasbiy rivojlanish: amaliyotchi yuristlardan kurslar.", amal: tugma('Dars yaratish', { tur: 'oq', href: '/studiya?tur=dars', ikonka: 'studiya' }) }),
      L.namuna && h('p.kichik', 'Namuna ro‘yxat: haqiqiy kurslar serverdan ulanadi.'),
      chiplar(KASB, kasb, v => ((kasb = v), chiz()), { nom: 'Kasb' }),
      blok('Barcha kurslar', { id: 'k-all' }, tor),
      blok('Seminar va jonli darslar', { id: 'k-sem' }, h('div.karta.qator-amal', h('p', "Seminar va guruh darslari «Dars» bo'limida."), tugma("Dars bo'limiga", { href: '/dars', tur: 'oq' }))),
    ),
  };
}
