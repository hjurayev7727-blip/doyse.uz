// 17.12 (Sultan, do'kon 8 karta): poyga transportlari do'koni — Hamyonda «Transport» bo'limi va telefonda «Transportim».
// Narx va daraja serverdagi SHOP (v33.mjs, cos 'ul') bilan bir xil; xarid — shop.buy, taqish — shop.equip { ul }.
// Taqilgani hamma jonli poygada (doska va telefon) chiqadi; taqilmagan bo'lsa — o'yinning o'z transporti (bepul).
import '../styles/transport.css';
import { h, son } from '../core/dom.js';
import { tangaBelgi } from './qobiq.js';

export const TRANSPORT = [
  ['velosiped', 'Velosiped', 30, 'o'],
  ['kart', 'Kart', 30, 'o'],
  ['delfin', 'Delfin', 30, 'o'],
  ['qayiq', 'Qayiq', 60, 'n'],
  ['mototsikl', 'Mototsikl', 60, 'n'],
  ['ot', 'Ot', 60, 'n'],
  ['samolyot', 'Samolyot', 120, 'e'],
  ['vertolyot', 'Vertolyot', 120, 'e'],
  ['tank', 'Tank', 120, 'e'],
  ['lokomotiv', 'Lokomotiv', 250, 'a'],
  ['raketa', 'Raketa', 250, 'a'],
  ['ajdar', 'Ajdar', 250, 'a'],
].map(([k, n, p, r]) => ({ k, id: 'ul_' + k, n, p, r }));
const DARAJA = { o: 'Oddiy', n: 'Noyob', e: 'Epik', a: 'Afsonaviy' };
export const transportRasm = k => '/rasm/oyin/el/' + k + '.webp';

/** own — sotib olinganlar (id), ul — taqilgan id, amal(x, tur, e) — 'ol' | 'tanla' | 'yech' | 'kirish'. */
export function transportOyna({ own = [], ul = '', mehmon = false, amal }) {
  const ega = new Set(own);
  const tugma = (x, tur, matn, sinf = '.btn--sariq') => h('button.btn.tr-tugma' + sinf, { type: 'button', onclick: e => amal(x, tur, e) }, matn);
  const kart = x => {
    const bor = ega.has(x.id),
      taq = ul === x.id;
    return h(
      'article.tr-k',
      { class: 'tr-k--' + x.r + (taq ? ' tr-k--taq' : bor ? ' tr-k--bor' : '') },
      taq && h('span.tr-belgi', 'Poygada'),
      h('div.tr-rasm', h('img', { src: transportRasm(x.k), alt: x.n, loading: 'lazy', draggable: false })),
      h('div.tr-nom', h('b', x.n), h('span.tr-daraja', DARAJA[x.r])),
      bor
        ? taq
          ? tugma(x, 'yech', 'Yechish', '.btn--oq')
          : tugma(x, 'tanla', 'Tanlash')
        : mehmon
          ? tugma(x, 'kirish', h('span.tr-narx', tangaBelgi(16), son(x.p)))
          : tugma(x, 'ol', h('span.tr-narx', tangaBelgi(16), son(x.p))),
    );
  };
  return h(
    'div.tr',
    h('p.tr-izoh', ul ? 'Tanlangan transportingiz hamma jonli poygada chiqadi.' : 'Transport tanlanmagan — poygada o‘yinning o‘z transporti chiqadi.'),
    h('div.tr-panjara', TRANSPORT.map(kart)),
  );
}
