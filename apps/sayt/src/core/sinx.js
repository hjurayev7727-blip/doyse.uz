// 17.12 (Sultan: «sayt va mini app bir xil bo'lsin, maskot ikki xil»): doyse.uz va mini.doyse.uz — ikki alohida manzil,
// brauzer localStorage'ni alohida saqlaydi. Kichik sozlamalar hisobga yoziladi (web.pref) va web.fans bilan qaytadi.
import { api } from './api.js';

const SINX = /^dy_(pet|pet_tk|pet_ism|pet_ob|pet_st|pet_kitob|yozuv|ovoz_yoq|maqsad|rek_.+)$/;
const TS = 'dy_pref_ts';
let navbat = {};
let taymer = 0;
let token = '';
let ichki = false;

const ls = globalThis.localStorage;
const brauzer = typeof Storage !== 'undefined' && ls instanceof Storage; // node testlarida yo'q
const asl = brauzer ? { set: Storage.prototype.setItem, del: Storage.prototype.removeItem } : { set() {}, del() {} };

function yubor() {
  if (!token || !Object.keys(navbat).length) return;
  const v = navbat;
  navbat = {};
  api('web.pref', { token, v })
    .then(r => r.ts && asl.set.call(ls, TS, String(r.ts)))
    .catch(() => Object.assign(navbat, v, navbat));
}
function rejala(k, v) {
  if (ichki || !SINX.test(k)) return;
  navbat[k] = v;
  clearTimeout(taymer);
  taymer = setTimeout(yubor, 1500);
}

// localStorage'ga yozilgan har bir mos kalit avtomatik hisobga ketadi (sahifalar o'zgartirilmaydi)
if (brauzer) Storage.prototype.setItem = function (k, v) {
  asl.set.call(this, k, v);
  if (this === ls) rejala(String(k), String(v));
};
if (brauzer) Storage.prototype.removeItem = function (k) {
  asl.del.call(this, k);
  if (this === ls) rejala(String(k), null);
};
if (brauzer) addEventListener('pagehide', yubor);

/** web.fans javobidan keyin: serverdagi sozlamalar yangiroq bo'lsa — qo'llaydi, aks holda bu qurilmadagilarni yuboradi. */
export function sinxBoshla(tok, pref) {
  token = tok || '';
  if (!token || !brauzer) return;
  const mahalliy = Number(ls.getItem(TS) || 0);
  if (pref?.v && pref.ts > mahalliy) {
    ichki = true;
    try {
      for (const [k, v] of Object.entries(pref.v)) if (SINX.test(k) && ls.getItem(k) !== v) asl.set.call(ls, k, v);
      asl.set.call(ls, TS, String(pref.ts));
    } finally {
      ichki = false;
    }
    dispatchEvent(new CustomEvent('dy:pref', { detail: pref.v }));
    return;
  }
  if (!pref) {
    // birinchi marta: bu qurilmadagi sozlamalar hisobga ko'chadi
    for (let i = 0; i < ls.length; i++) {
      const k = ls.key(i);
      if (SINX.test(k)) navbat[k] = ls.getItem(k);
    }
    yubor();
  }
}
