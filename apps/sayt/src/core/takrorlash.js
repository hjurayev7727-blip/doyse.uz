// P5 (16.12): «Bugun takrorlash» kartasi. Son v33.home javobida keladi (S.uy.xk) — alohida so'rov yo'q.
// due — fan savollari, sert — sertifikat banki; ikkalasi ham serverdagi 1-3-7-14 kunlik navbatdan (apps/api/src/takror.mjs).
import { h, mount } from './dom.js';
import { S, kirganmi, jimKuzat } from './sessiya.js';
import { qator } from '../ui/komponent.js';

/** Nechta savol va qaysi sahifa: ikkala bankda ham bo'lsa — ko'prog'i (qolgani keyingi safar chiqadi). */
export function takrorHolat(xk) {
  const fan = Math.max(0, Number(xk?.due) || 0),
    sert = Math.max(0, Number(xk?.sert) || 0);
  return { n: fan + sert, url: sert > fan ? '/mashq/aqlli?bank=sert' : '/mashq/aqlli' };
}

/** Bosh sahifa kartasi; mehmonga yoki navbat bo'sh bo'lsa — null. */
export function takrorlashKarta() {
  if (!kirganmi()) return null;
  const { n, url } = takrorHolat(S.uy?.xk);
  return n ? h('div.ruyxat', qator({ url, nom: `Bugun ${n} ta savol takrorlash vaqti keldi`, izoh: 'Xatolar ustida ishlash', ikonka: 'yangila' })) : null;
}

/** Kartani joyga qo'yadi. Sahifa avval saqlangan (kechagi) holatdan chiziladi, server soni keyin jim keladi — o'shanda bir marta qayta chiziladi. */
export function takrorlashUla(joy) {
  const chiz = () => {
    const k = takrorlashKarta();
    mount(joy, k);
    joy.hidden = !k;
  };
  chiz();
  const uz = jimKuzat(() => (uz(), chiz()));
}

/** Mashqdan keyin: xk.ans javobidagi qoldiq kartaga o'tadi (v33.home qayta so'ralmaydi). */
export function takrorlashYangila(r, sert = false) {
  if (!r?.ok || !Number.isInteger(r.due) || !S.uy) return;
  S.uy.xk = sert ? { ...S.uy.xk, sert: r.due } : { ...r, sert: S.uy.xk?.sert || 0 };
}
