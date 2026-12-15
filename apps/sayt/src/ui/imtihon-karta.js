// Imtihon formatidagi 3 ta kirish — Bosh sahifa va Sertifikat sahifasida bitta ko'rinish (15.12).
import '../pages/bosh.css';
import { h } from '../core/dom.js';
import { ikon } from './ikon.js';

export const IMTIHON = [
  { nom: 'To‘liq sinov imtihoni', izoh: '45 savol, 90 daqiqa', url: '/sertifikat/sinov', rasm: '/rasm/muqova/b-aplus.webp', ikon: 'sertifikat', rang: '#C99400' },
  { nom: '40 qonun bo‘yicha', izoh: 'Har bir qonunga alohida test', url: '/sertifikat/qonunlar', rasm: '/rasm/muqova/kh.webp', ikon: 'tarozi', rang: '#C99400' },
  { nom: 'Mavzu bo‘yicha', izoh: '8–11-sinf darsliklari', url: '/sertifikat/darsliklar', rasm: '/rasm/kampus/kutubxona.webp', ikon: 'maqola', rang: '#C99400' },
];
/** H6: rasm + nom + bir qator; butun karta bosiladi. Rang faqat belgida (P4). */
export const bkKarta = b =>
  h(
    'a.bk',
    { href: b.url, style: { '--rg': b.rang } },
    h('img.bk__rasm', { src: b.rasm, alt: '', loading: 'lazy', decoding: 'async', width: 320, height: 180 }),
    h('span.bk__bel', ikon(b.ikon, { o: 20 })),
    h('span.bk__mt', h('strong', b.nom), h('span', b.izoh)),
  );
export const imtihonKartalar = () => h('div.bk-tor.bk-tor--3', ...IMTIHON.map(bkKarta));
