// 13.12 (Sultan poll): to'lov sahifasiga o'tish — bitta joy.
// Telegram mini ilovasida Payme tashqi brauzerda ochilmaydi: bot chatiga «Payme orqali to'lash» tugmali xabar keladi, ilova yopiladi.
// Oddiy brauzerda — to'g'ridan to'g'ri Payme sahifasi. Bot xabari yuborilmasa — eski yo'l (tashqi havola).
import { api } from './api.js';
import { S } from './sessiya.js';
import { telegramdami, tashqiOch, ilovaniYop } from './tg.js';
import { xabarnoma } from '../ui/komponent.js';

export async function tolovgaOt(r) {
  if (!r?.url) return;
  if (!telegramdami()) return location.assign(r.url);
  if (r.id) {
    const b = await api('pay.bot', { token: S.token, stok: S.stok || undefined, id: r.id }).catch(() => null);
    if (b?.ok) {
      xabarnoma('To‘lov havolasi botga yuborildi. Bot chatidagi «Payme orqali to‘lash» tugmasini bosing.', 'ok');
      return setTimeout(ilovaniYop, 1800);
    }
  }
  tashqiOch(r.url);
}
