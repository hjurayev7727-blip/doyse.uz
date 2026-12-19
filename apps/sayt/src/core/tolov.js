// 13.12 (Sultan poll): to'lov sahifasiga o'tish — bitta joy.
// 19.12 (Sultan «tuzat hammasini», sotuv tahlili): mini ilovada Payme endi ILOVA ICHIDA ochiladi (shu oynada),
// bot chatiga chiqib ketish yo'q — ko'pchilik bot chatida to'lovni tashlab ketardi. To'lovdan keyin Payme
// shu domenga (mini.doyse.uz) qaytaradi: sessiya shu yerda saqlangan, qayta kirish kerak emas.
// Payme havolasi bo'lmasa (masalan Click) — eski yo'l: bot chatiga tugma, bo'lmasa tashqi havola.
import { api } from './api.js';
import { S } from './sessiya.js';
import { telegramdami, tashqiOch, ilovaniYop } from './tg.js';
import { xabarnoma } from '../ui/komponent.js';
import { PAYME, paymeShuYerga } from './payme.js';

export async function tolovgaOt(r) {
  if (!r?.url) return;
  if (!telegramdami()) return location.assign(r.url);
  if (PAYME.test(r.url)) return location.assign(paymeShuYerga(r.url));
  if (r.id) {
    const b = await api('pay.bot', { token: S.token, stok: S.stok || undefined, id: r.id }).catch(() => null);
    if (b?.ok) {
      xabarnoma('To‘lov havolasi botga yuborildi. Bot chatidagi «Payme orqali to‘lash» tugmasini bosing.', 'ok');
      return setTimeout(ilovaniYop, 1800);
    }
  }
  tashqiOch(r.url);
}
