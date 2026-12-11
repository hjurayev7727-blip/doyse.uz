// O'yinlar katalogi (S6, F9, P12): qidiruv + Yakka/Sinf bilan chiplari, bir xil kartalar to'ri.
// /oyinlar/:id — o'yin yoki mashq xizmat sahifasi (H14).
import '../styles/bolimlar.css';
import { h } from '../core/dom.js';
import { sarlavha, blok, chiplar, bosh, tugma } from '../ui/komponent.js';
import { xizmatSahifa } from '../ui/xizmat.js';
import { MEXANIKA, MASHQLAR } from '../data/katalog.js';
import { ikon } from '../ui/ikon.js';

const TUR = { yakka: 'Yakka', sinf: 'Sinf bilan', ikkalasi: 'Yakka · Sinf', dost: "Do'st bilan" };

function oyinKarta(o) {
  return h(
    'a.oyin-karta',
    { href: '/oyinlar/' + o.id },
    h('span.oyin-karta__rasm', o.rasm ? h('img', { src: o.rasm, alt: '', loading: 'lazy', width: 320, height: 200 }) : ikon(o.ikonka || 'oyinlar', { o: 36 })),
    h('span.oyin-karta__matn', h('strong', o.nom), h('span.kichik', o.tavsif), h('span.belgi', TUR[o.tur] || '')),
  );
}

export default function oyinlar({ p = {}, query }) {
  if (p.id) return oyinXizmat(p.id);
  let filtr = query?.get('tur') || 'hammasi';
  let soz = query?.get('q') || '';
  const tor = h('div.oyin-tor');
  const mashqTor = h('div.oyin-tor');
  const mos = o => (filtr === 'hammasi' || o.tur === filtr || (o.tur === 'ikkalasi' && filtr !== 'dost')) && (!soz || (o.nom + ' ' + o.tavsif).toLowerCase().includes(soz.toLowerCase()));
  const chiz = () => {
    const A = MEXANIKA.filter(mos);
    const B = MASHQLAR.filter(mos);
    tor.replaceChildren(...(A.length ? A.map(oyinKarta) : [bosh({ ikonka: 'qidiruv', nom: "Hech narsa topilmadi", matn: "Boshqa so'z yoki filtrni sinab ko'ring." })]));
    mashqTor.replaceChildren(...B.map(oyinKarta));
    mashqTor.closest('section')?.toggleAttribute('hidden', !B.length);
  };
  const qidir = h('input.kiritma', { type: 'search', placeholder: "O'yin nomi…", value: soz, 'aria-label': "O'yinlarni qidirish", oninput: e => ((soz = e.target.value), chiz()) });
  const node = h(
    'div.sahifa',
    sarlavha({ yol: [{ nom: 'Bosh', url: '/' }], nom: "O'yinlar", izoh: "Fan mavzularini o'yin orqali mustahkamlang: yakka, do'st bilan yoki butun sinf bilan jonli.", amal: tugma("O'yin yaratish", { href: '/studiya', ikonka: 'studiya' }) }),
    h('div.fanlar__filtr', qidir, chiplar([{ id: 'hammasi', nom: 'Hammasi' }, { id: 'yakka', nom: 'Yakka' }, { id: 'sinf', nom: 'Sinf bilan' }, { id: 'dost', nom: "Do'st bilan" }], filtr, v => ((filtr = v), chiz()), { nom: "O'yin turi" })),
    blok('Mashqlar', { id: 'o-mashq', izoh: "Tez natija beradigan mashq turlari" }, mashqTor),
    blok("O'yin mexanikalari", { id: 'o-mex', izoh: "Istalgan fan yoki mavzu savollari bilan ishlaydi" }, tor),
    blok('Jonli o‘yinga kirish', { id: 'o-kod' }, h('div.karta.qator-amal', h('p', "Ustoz bergan 6 xonali kod bilan sinf o'yiniga qo'shiling."), tugma('Kod bilan kirish', { href: '/kod', ikonka: 'qr' }))),
  );
  chiz();
  return { title: "O'yinlar", desc: "Huquq fanlari bo'yicha 30 dan ortiq o'yin va mashq: yakka, do'st bilan va sinf bilan jonli.", node };
}

function oyinXizmat(id) {
  const o = [...MEXANIKA, ...MASHQLAR].find(x => x.id === id);
  if (!o) return import('./topilmadi.js').then(m => m.default());
  return {
    title: o.nom,
    desc: o.tavsif,
    node: xizmatSahifa({
      yol: [{ nom: 'Bosh', url: '/' }, { nom: "O'yinlar", url: '/oyinlar' }],
      nom: o.nom,
      tavsif: o.tavsif,
      rasm: o.rasm,
      ikonka: o.ikonka || 'oyinlar',
      vaqt: o.tur === 'sinf' ? '10–15 daqiqa' : '5 daqiqa',
      boshlash: '/oyna/oyin/' + id,
      bloklar: [
        { nom: 'Qanday o‘ynaladi', ichi: o.tavsif + '. Avval fan va mavzuni tanlaysiz, keyin savollar shu mexanikada beriladi.' },
        { nom: 'Kim uchun', ichi: o.tur === 'sinf' ? "Ustoz sinf bilan jonli o'tkazadi: o'quvchilar kod bilan qo'shiladi." : "Yakka o'zingiz yoki do'stingiz bilan." },
        { nom: 'Natija', ichi: "Ballar reyting, seriya va tangalaringizga qo'shiladi." },
      ],
    }),
  };
}
