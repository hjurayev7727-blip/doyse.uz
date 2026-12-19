// 19.12 (Sultan, 15 karta #11 «ism yonida belgi» + «tarifdagilar rang bilan farqlansin»): ism yonida tarif belgisi.
// Premium — oltin (#FFC800), VIP — to'q ko'k (#0F172A) + sariq yozuv. Bepul — belgi yo'q. Avatar halqasi ham shu rangda.
import '../styles/tarif-belgi.css';
import { h } from '../core/dom.js';
import { S } from '../core/sessiya.js';
import { ikon } from './ikon.js';

export const tarifKod = () => (S.vip ? 'vip' : S.premium ? 'premium' : '');

export function tarifBelgi(kod = tarifKod()) {
  if (!kod) return null;
  return h('span.tarif-belgi.tarif-belgi--' + kod, { title: kod === 'vip' ? 'VIP' : 'Premium' }, ikon('yulduz', { o: 12 }), kod === 'vip' ? 'VIP' : 'Premium');
}
