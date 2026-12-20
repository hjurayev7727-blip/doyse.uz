// 20.12.2026 (Sultan «chiqar doyse imtihon konopkasi bn»): imtihondan keyingi motivatsiya posti — @huquq_juraev kanaliga
// bir marta (kv belgisi kp_bahor_2012). Rasm Gemini'da chizilgan (public/rasm/kanal/bahorga-2012.jpg), matn tasdiqlangan.
// Rasm deploy bilan birga chiqadi — post 5 daqiqadan keyin yuboriladi (rasm manzili tayyor bo'lsin). 21.12 dan keyin ishlamaydi.
import { enqueue } from './outbox.mjs';
import { now } from './util.mjs';

const KANAL = '-1003824613070', // @huquq_juraev (v33 CHN)
  TUGASH = Date.parse('2026-12-21T19:00:00Z'),
  BELGI = 'kp_bahor_2012';

export const KP_RASM = 'https://doyse.uz/rasm/kanal/bahorga-2012.jpg';
export const KP_MATN =
  '<b>Bu safar imtihon zaliga ustoz sifatida emas, topshiruvchi sifatida kirdim.</b>\n\n' +
  '19-dekabr imtihonini o‘z ko‘zim bilan ko‘rdim. Xulosam bitta: bilim yetadi, vaqt yetmaydi. ⏱ 45 savol, 90 daqiqa.\n\n' +
  'Natijangizdan xafa bo‘ldingizmi? To‘xtamang. Bahorgi imtihon mart–aprelda kutilmoqda, hali vaqt bor 🌱\n\n' +
  'Endi kitob o‘qishning o‘zi kam. Vaqt bilan ishlash va imtihon formatiga ko‘nikish kerak.\n\n' +
  'Shuning uchun Doyse’da 40 ta rasmiy formatdagi variantni tayyorladik: xuddi imtihondagidek, vaqt bilan.\n\n' +
  '🎁 3 kun VIP bepul, keyin Premium oyiga 14 900 so‘m.\n\n' +
  '<b>Men sizga ishonaman. Bahorga tayyorgarlikni bugun boshlang 👇</b>';
export const KP_KB = {
  inline_keyboard: [
    [{ text: '🎓 Doyse imtihon — boshlash', url: 'https://t.me/doyse_uz_bot?startapp=sertifikat__sinov' }],
  ],
};

export async function kanalBahor(S, t = now()) {
  const env = S.env || {};
  if (!env.OUTBOX || !env.BOT_TOKEN || t >= TUGASH) return null;
  const yangi =
    (await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(BELGI, String(t)).run()).meta.changes > 0;
  if (!yangi) return 0;
  await enqueue(S, [
    {
      m: 'sendPhoto',
      p: { chat_id: KANAL, photo: KP_RASM, caption: KP_MATN, parse_mode: 'HTML', reply_markup: KP_KB, _d: 1 },
      at: t + 5 * 60e3,
    },
  ]);
  return 1;
}
