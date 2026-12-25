// 25.12.2026 (Sultan: «Botlardan ham instagramda kuzatib boring va bonuslarga ega chiqing degan xabarlar yubor»):
// @doyse_uz_bot foydalanuvchilariga BIR MARTA. 25.12 22:18 Toshkent Sultan: «deploy qil, botdan ham hozir yubor» — deploydan
// keyin darhol (birinchi so'rov yoki cron), jim soat bo'lgani uchun ovozsiz (disable_notification). Matn — «har kuni»siz.
// Takror yo'q: kv belgisi (IX_BELGI). Hisobot — kv IX_BELGI + '_rep'.
import { enqueue } from './outbox.mjs';
import { now, miniUrl } from './util.mjs';
import { INSTAGRAM_URL } from './botmenyu.mjs';

export const IX = {
  dan: Date.parse('2026-12-25T17:00:00Z'),
  gacha: Date.parse('2026-12-26T06:00:00Z'), // shu oraliqdan keyin boshlanmaydi
};
export const IX_BELGI = 'bx_insta_2512';
export const IX_MATN =
  '📸 <b>Doyse endi Instagramda!</b>\n\n' +
  'Huquqdan qisqa videodarslar, imtihon sirlari va test tahlillari.\n\n' +
  'Kuzatib boring va <b>+3 kun Premium</b> bonusini bepul oling 🎁';
export const ixKb = env => ({
  inline_keyboard: [
    [{ text: '📸 Instagramda kuzatish', url: INSTAGRAM_URL }],
    [{ text: '🎁 Bonusni olish', web_app: { url: miniUrl(env, '/instagram') } }],
  ],
});

export async function botInsta(S, t = now()) {
  const env = S.env || {};
  if (env.APP_URL !== 'https://doyse.uz' || !env.OUTBOX || !env.BOT_TOKEN) return null;
  if (t >= IX.gacha || t < IX.dan) return null;
  const r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(IX_BELGI, String(t)).run();
  if (!(r.meta.changes > 0)) return 0;
  const { results } = await S.db.prepare('SELECT tg FROM tg_user WHERE blocked = 0').all();
  const kb = ixKb(env);
  const items = results.map(u => ({
    m: 'sendMessage',
    p: {
      chat_id: u.tg,
      text: IX_MATN,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      disable_notification: true,
      reply_markup: kb,
    },
  }));
  await navbatga(S, items);
  await S.set(IX_BELGI + '_rep', { t, all: results.length, navbat: items.length });
  return items.length;
}

// Outbox bitta /add so'rovida ko'pi bilan 2000 ta (OB_MAX) oladi — bo'lib, har bo'lak alohida so'rov bilan
async function navbatga(S, items, BO = 1000) {
  for (let i = 0; i < items.length; i += BO) await enqueue(S, items.slice(i, i + BO));
}

// 25.12 23:10 TK: birinchi yuborishda 5523 dan faqat 2000 tasi navbatga sig'di (OB_MAX). Qolganlari — tg o'sish tartibida
// 2000-chidan keyingilar: hozir bloklanmaganlar ichida 790-chidan keyingi tg (ko'p bloklangan sababli; chegarada ~10 kishi ikki marta oladi).
export const IX2 = { chegara: 9060985346, belgi: 'bx_insta_2512b', gacha: Date.parse('2026-12-26T06:00:00Z') };
export async function botInsta2(S, t = now()) {
  const env = S.env || {};
  if (env.APP_URL !== 'https://doyse.uz' || !env.OUTBOX || !env.BOT_TOKEN || t >= IX2.gacha) return null;
  const r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(IX2.belgi, String(t)).run();
  if (!(r.meta.changes > 0)) return 0;
  const { results } = await S.db
    .prepare('SELECT tg FROM tg_user WHERE blocked = 0 AND tg > ? ORDER BY tg')
    .bind(IX2.chegara)
    .all();
  const kb = ixKb(env);
  const items = results.map(u => ({
    m: 'sendMessage',
    p: {
      chat_id: u.tg,
      text: IX_MATN,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      disable_notification: true,
      reply_markup: kb,
    },
  }));
  await navbatga(S, items);
  await S.set(IX2.belgi + '_rep', { t, all: results.length, navbat: items.length });
  return items.length;
}
