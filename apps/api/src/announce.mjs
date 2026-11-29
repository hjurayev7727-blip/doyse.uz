// 06.10 (o'qituvchi tasdiqlagan): yangi interfeys haqida bir martalik xabar — botdagi barcha faol talabalarga (Premium va oddiy).
// Bir marta (kv 'ann_v20' atomik belgi), kunlik 2 xabar chegarasi (capTake) saqlanadi, bloklaganlarga yuborilmaydi.
import { capTake } from './engage.mjs';
import { enqueue } from './outbox.mjs';
import { now, miniUrl } from './util.mjs';

const TX = {
  uz: {
    t: '🆕 <b>Doyse yangilandi!</b>\n\nIlovaning yangi, qulay va rang-barang interfeysi tayyor:\n\n• 🏠 <b>Bosh sahifa</b> — kunlik maqsad, seriya va «Davom ettirish» bir qarashda\n• 🕵️ <b>Kunning ishi</b> — har kuni yangi detektiv ish, endi to‘g‘ridan-to‘g‘ri ilova ichida\n• ⚔️ <b>Jonli seminar</b> — har bosqich boshida ochilish va 3-2-1, jamoangiz o‘rni, shaxsiy bosqich bali\n• ⚡ <b>Prestij va unvon</b> — seminardagi har to‘g‘ri javob, «Eng yaxshi ishtirokchi» va g‘olib jamoa uchun ball; natijalar endi yo‘qolmaydi\n• 📊 <b>Profil</b> — barcha seminarlaringiz tarixi va o‘rningiz\n\nSinab ko‘ring 👇',
    b: '🚀 Ilovani ochish',
  },
  ru: {
    t: '🆕 <b>Doyse обновился!</b>\n\nГотов новый, удобный и яркий интерфейс приложения:\n\n• 🏠 <b>Главная</b> — цель дня, серия и «Продолжить» с одного взгляда\n• 🕵️ <b>Дело дня</b> — каждый день новое детективное дело, теперь прямо в приложении\n• ⚔️ <b>Живой семинар</b> — заставка и 3-2-1 перед каждым этапом, место вашей команды, личный балл этапа\n• ⚡ <b>Престиж и звание</b> — баллы за каждый верный ответ, «Лучшего участника» и победу команды; результаты больше не теряются\n• 📊 <b>Профиль</b> — история всех ваших семинаров и ваше место\n\nПопробуйте 👇',
    b: '🚀 Открыть приложение',
  },
  en: {
    t: '🆕 <b>Doyse has been updated!</b>\n\nThe app has a new, convenient and colourful interface:\n\n• 🏠 <b>Home</b> — daily goal, streak and «Continue» at a glance\n• 🕵️ <b>Case of the day</b> — a new detective case every day, now right inside the app\n• ⚔️ <b>Live seminar</b> — an intro and 3-2-1 before each stage, your team’s place, your personal stage score\n• ⚡ <b>Prestige and rank</b> — points for every correct answer, «Best participant» and the winning team; results are never lost now\n• 📊 <b>Profile</b> — the history of all your seminars and your place\n\nGive it a try 👇',
    b: '🚀 Open the app',
  },
};

export async function announceV20(S, env) {
  if (env.APP_URL !== 'https://doyse.uz' || !env.BOT_TOKEN) return;
  const mark = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind('ann_v20', String(now())).run();
  if (!mark.meta.changes) return;
  const { results } = await S.db
    .prepare("SELECT tg, lang FROM tg_user WHERE r = 's' AND st = 'ok' AND blocked = 0")
    .all();
  const url = miniUrl(env);
  const items = [];
  let cap = 0;
  for (const u of results) {
    if (!(await capTake(S, u.tg, 'norm'))) {
      cap++;
      continue;
    }
    const x = TX[u.lang] || TX.uz;
    items.push({
      m: 'sendMessage',
      p: {
        chat_id: u.tg,
        text: x.t,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        reply_markup: { inline_keyboard: [[{ text: x.b, web_app: { url } }]] },
      },
    });
  }
  if (items.length) await enqueue(S, items);
  await S.set('ann_v20_rep', { t: now(), all: results.length, sent: items.length, cap });
}
