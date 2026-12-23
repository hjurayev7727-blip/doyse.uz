// 23.12.2026 (Sultan kartada «Ha, bugun 13:00 da»): «Bahorda huquqdan faqat bitta imtihon» posti —
// manba BaholashUz rasmiy munosabati (t.me/BaholashUz/12596). @huquq_juraev kanaliga bir marta (kv kb_bitta_2312), 13:00 Toshkent.
import { enqueue } from './outbox.mjs';
import { now } from './util.mjs';

const KANAL = '-1003824613070', // @huquq_juraev
  VAQT = Date.parse('2026-12-23T08:00:00Z'),
  TUGASH = Date.parse('2026-12-23T14:00:00Z'),
  BELGI = 'kb_bitta_2312';

export const BI_RASM = 'https://doyse.uz/rasm/kanal/bitta-imtihon-2312.jpg';
export const BI_MATN =
  "⚠️ <b>BAHORDA HUQUQDAN FAQAT BITTA IMTIHON</b>\n\nBilimni baholash agentligi rasman tushuntirdi:\n\n📌 Huquqshunoslik fanidan 2026/2027-o'quv yilida jami 2 ta imtihon — biri 19-dekabrda o'tdi, ikkinchisi 2027-yil bahorida.\n📌 Ro'yxatga olish limitsiz — ya'ni raqobat kuchayadi.\n📌 Aniq sana oldindan aytilmaydi, faqat sana oralig'i beriladi.\n\nXulosa oddiy: bahorgi imtihon — o'quv yilidagi oxirgi imkoniyat. «Keyingisida topshiraman» degan variant yo'q.\n\nMen 19-dekabrda o'zim imtihonga kirdim va ko'rdim: asosiy muammo — vaqt va kodekslar. Buni faqat muntazam, imtihon formatida mashq qilib yengish mumkin.\n\nDoyse'da tayyorlaning: haqiqiy format, 45 savol, 90 daqiqa, javoblar varaqasi bilan.\n👇";
export const BI_KB = {
  inline_keyboard: [[{ text: '🎓 Doyse imtihon', url: 'https://t.me/doyse_uz_bot?startapp=sertifikat__sinov' }]],
};

export async function kanalBitta(S, t = now()) {
  const env = S.env || {};
  if (!env.OUTBOX || !env.BOT_TOKEN || t >= TUGASH || t < VAQT - 35 * 60e3) return null;
  const r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(BELGI, String(t)).run();
  if (!(r.meta.changes > 0)) return 0;
  enqueue(S, [
    {
      m: 'sendPhoto',
      p: { chat_id: KANAL, photo: BI_RASM, caption: BI_MATN, parse_mode: 'HTML', reply_markup: BI_KB, _d: 1 },
      at: Math.max(VAQT, t + 5 * 60e3),
    },
  ]);
  return 1;
}
