// Yagona chiziqli ikonkalar to'plami (D1): 24×24, 1.8 qalinlik, rang — currentColor. Emoji interfeysda ishlatilmaydi.
import { h } from '../core/dom.js';

const P = {
  chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  hammasi: 'M4.5 3h4a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 8.5 10h-4A1.5 1.5 0 0 1 3 8.5v-4A1.5 1.5 0 0 1 4.5 3ZM15.5 3h4A1.5 1.5 0 0 1 21 4.5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 14 8.5v-4A1.5 1.5 0 0 1 15.5 3ZM4.5 14h4a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 8.5 21h-4A1.5 1.5 0 0 1 3 19.5v-4A1.5 1.5 0 0 1 4.5 14ZM15.5 14h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-4a1.5 1.5 0 0 1 1.5-1.5Z',
  uchqun: 'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
  yangila: 'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5',
  pauza: 'M8 5v14M16 5v14',
  otkaz: 'M5 5l9 7-9 7zM18 5v14',
  yuborish: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
  xato: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  video: 'M4 6h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm14 4 4-2.5v9L18 14',
  plus: 'M12 5v14M5 12h14',
  bosh: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  // 12.12 Sultan: Sertifikat ikonkasi — «A+» belgisi
  sertifikat: 'M2 20 7.5 4.5 13 20M4.2 14.5h6.6M19 8.5v7M15.5 12h7',
  fanlar: 'M4 19.5V5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2Zm0 0A2 2 0 0 0 6 22h13v-4M8 7h7M8 11h5',
  dars: 'M3 5h18v11H3zM8 21l4-5 4 5M7 9h6M7 12h4',
  yana: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  oyinlar:
    'M6 9h4M8 7v4M15 10h.01M18 8h.01M7.5 4h9A5.5 5.5 0 0 1 22 9.5v1A5.5 5.5 0 0 1 16.5 16H15l-3 3-3-3H7.5A5.5 5.5 0 0 1 2 10.5v-1A5.5 5.5 0 0 1 7.5 4Z',
  kurslar: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm-2-14 6 4-6 4z',
  studiya: 'M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8',
  profil: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm-8 9a8 8 0 0 1 16 0',
  qidiruv: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 5 5',
  qongiroq: 'M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 21h4',
  sozlama:
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.3l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2.2-1.3L14.4 3h-4l-.4 2.4a7.6 7.6 0 0 0-2.2 1.3l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.6l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2.2 1.3l.4 2.4h4l.4-2.4a7.6 7.6 0 0 0 2.2-1.3l2.4 1 2-3.4-2-1.6c.1-.4.1-.9.1-1.3Z',
  yordam: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm-2.5-12.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01',
  hamyon: 'M3 7a2 2 0 0 1 2-2h13v4M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2Zm13 7h.01',
  vazifa: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  qulf: 'M6 11h12v10H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  ong: 'M9 6l6 6-6 6',
  chap: 'M15 6l-6 6 6 6',
  yulduz: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 18h2v2M18 18h2v2',
  yop: 'M6 6l12 12M18 6 6 18',
  qalam: 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4',
  chiqish: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3',
  telegram: 'M21 4 3 11l6 2 2 6 3-4 5 4zM9 13l9-6',
  olov: 'M12 22c4 0 7-2.7 7-7 0-3.5-2.5-6-4-8-.4 2-1.5 3-3 3 0-3-1-5.5-3-8-.5 4-5 6.5-5 12 0 4.3 3 8 8 8Z',
  tanga: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13.5v9M14.5 9.5c0-.8-1.1-1.5-2.5-1.5s-2.5.7-2.5 1.7c0 2.3 5 1.3 5 3.6 0 1-1.1 1.7-2.5 1.7s-2.5-.7-2.5-1.5',
  soat: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-15v5l3 2',
  odamlar: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 10a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M18 14a6 6 0 0 1 4 6',
  kubok: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3',
  qosh: 'M12 5v14M5 12h14',
  strelka: 'M5 12h14M13 6l6 6-6 6',
  menyu: 'M4 7h16M4 12h16M4 17h16',
  maqola: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7',
  tarozi: 'M12 3v18M7 21h10M5 7h14M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z',
  naushnik: 'M4 15v-3a8 8 0 0 1 16 0v3M4 15a2 2 0 0 1 2-2h1v6H6a2 2 0 0 1-2-2zm16 0a2 2 0 0 0-2-2h-1v6h1a2 2 0 0 0 2-2zM17 19c0 1.5-2 2.5-5 2.5',
  ai: 'M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z',
  ustoz: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6',
  tasdiq: 'M5 12l5 5L20 7',
  oyna: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  kalendar: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4',
  grafik: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  tun: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z',
  // 15.12: fan va qolip belgilari
  bolga: 'M14 4l6 6M11 7l6 6M12.5 5.5l-4 4 6 6 4-4M11.5 12.5 4 20M13 21h8',
  ustunlar: 'M3 9l9-5 9 5zM5 9v9M10 9v9M14 9v9M19 9v9M3 21h18M4 18h16',
  globus: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  kitob: 'M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2ZM12 6v14',
  portfel: 'M3 8h18v12H3zM9 8V5h6v3M3 13h18M12 12v2',
  monitor: 'M3 4h18v12H3zM9 20h6M12 16v4',
  barg: 'M5 19C4 9 11 4 20 4c0 9-5 16-15 15ZM5 19c3-5 6-8 10-10',
  yurak: 'M12 20S4 15 4 9a4.2 4.2 0 0 1 8-2 4.2 4.2 0 0 1 8 2c0 6-8 11-8 11Z',
  qalqon: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
  ulash: 'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
};

export function ikon(nom, { o = 20, sinf = '' } = {}) {
  const d = P[nom] || P.yana;
  return h(
    'svg',
    {
      class: 'ikon ' + sinf,
      width: o,
      height: o,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.8,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    h('path', { __svg: 1, d }),
  );
}

export const IKONLAR = Object.keys(P);
