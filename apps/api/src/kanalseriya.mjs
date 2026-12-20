// 20.12.2026 (Sultan «Doyse afzalliklari postini ham kanalga chiqar tugma bn»): «Doyse imkoniyatlari» 6 postlik seriya —
// @huquq_juraev kanaliga. Rasmlar Gemini'da chizilgan (public/rasm/kanal/seriya-*.jpg), matnlar tasdiqlangan.
// 1-post deploydan keyin (5 daqiqa), 2–6: 21–25.12 har kuni 19:00 Toshkent. Har post bitta kv belgisi (ks_2012_N) — bir marta.
// CRON_HALF (har soat :30) vaqti 35 daqiqa ichida kelgan postni navbatga aniq vaqti bilan qo'yadi. 26.12 dan keyin ishlamaydi.
import { enqueue } from './outbox.mjs';
import { now } from './util.mjs';

const KANAL = '-1003824613070', // @huquq_juraev
  TUGASH = Date.parse('2026-12-26T19:00:00Z'),
  OYNA = 35 * 60e3;

export const KS_POSTLAR = [
  {
    n: 1,
    at: 0,
    rasm: 'https://doyse.uz/rasm/kanal/seriya-1-imtihon.jpg',
    matn: "<b>Imtihon kuni hayajonlanmaslik uchun bugundan imtihon sharoitida tayyorlaning ⏱</b>\n\n📌 Nima bor: 40 ta rasmiy formatdagi variant. Har birida 45 savol va 90 daqiqa — xuddi imtihondagidek.\n📍 Qayerda: Doyse → Sertifikat → tepadagi «Imtihon formati».\n🎯 Kimga: milliy sertifikatga tayyorlanayotgan, bilimini real vaqtda sinamoqchi bo'lganlarga.\n\nTayyorgarlikning eng yaxshi sinovi — o'zingizni imtihon sharoitida tekshirish.\n\n<i>Doyse imkoniyatlari · 1/6</i>",
    tugma: '🎓 Imtihonni boshlash',
    yol: 'sertifikat__sinov',
  },
  {
    n: 2,
    at: Date.parse('2026-12-21T14:00:00Z'),
    rasm: 'https://doyse.uz/rasm/kanal/seriya-2-qonunlar.jpg',
    matn: "<b>Qonunni o'qish boshqa, moddasi bo'yicha savolga javob berish boshqa ⚖️</b>\n\n📚 Nima bor: milliy sertifikatdagi 40 ta qonun va kodeks bo'yicha alohida testlar va qonun o'yinlari.\n📍 Qayerda: Doyse → Sertifikat → Qonunlar.\n🎯 Kimga: qonunlarni bittalab mustahkamlamoqchi bo'lgan abituriyentlarga.\n\nHar bir qonunni alohida yoping — imtihonda bo'shliq qolmasin.\n\n<i>Doyse imkoniyatlari · 2/6</i>",
    tugma: '📖 40 qonunni ochish',
    yol: 'sertifikat__qonunlar',
  },
  {
    n: 3,
    at: Date.parse('2026-12-22T14:00:00Z'),
    rasm: 'https://doyse.uz/rasm/kanal/seriya-3-ai-ustoz.jpg',
    matn: '<b>Tushunmagan moddangiz bormi? Endi savol javobsiz qolmaydi 🤖</b>\n\n🧠 Nima bor: AI ustozga tushunmagan modda yoki savolni yozasiz — u tushuntiradi.\nBepul: kuniga 10 savol · Premium: 20 · VIP: 300.\n📍 Qayerda: Doyse → Sertifikat yoki Fanlar → AI ustoz.\n🎯 Kimga: mustaqil tayyorlanayotgan, «nega?» degan savoliga javob izlayotganlarga.\n\n<i>Doyse imkoniyatlari · 3/6</i>',
    tugma: '🤖 AI ustozga savol berish',
    yol: 'chat__ai',
  },
  {
    n: 4,
    at: Date.parse('2026-12-23T14:00:00Z'),
    rasm: 'https://doyse.uz/rasm/kanal/seriya-4-xatolar.jpg',
    matn: "<b>Xato qilish muammo emas. Bir xatoni qayta-qayta qilish — muammo 🎯</b>\n\n🔍 Nima bor: «Xatolar ustida ishlash» noto'g'ri javob bergan savollaringizni qayta beradi. «Diagnostika» qaysi qonunlarda zaif ekaningizni ko'rsatadi.\n📍 Qayerda: Doyse → Sertifikat → «Yana nimalar bor».\n🎯 Kimga: ko'p test ishlab ham natija o'smayotganlarga.\n\nNatija ko'p testdan emas, xatoni tahlil qilishdan keladi.\n\n<i>Doyse imkoniyatlari · 4/6</i>",
    tugma: '🔍 Zaif joyimni topish',
    yol: 'sertifikat__aqlli',
  },
  {
    n: 5,
    at: Date.parse('2026-12-24T14:00:00Z'),
    rasm: 'https://doyse.uz/rasm/kanal/seriya-5-oyin-duel.jpg',
    matn: "<b>Huquqni o'rganish zerikarli bo'lishi shart emas 🔥</b>\n\n🎮 Nima bor: savolli o'yinlar, Blits, do'st bilan Duel va har yakshanba chempionat — TOP-3 g'olibga coin.\n📍 Qayerda: Doyse → O'yinlar; chempionat — «Yakshanba chempionati».\n🎯 Kimga: raqobatni yoqtiradiganlarga va do'sti bilan bellashmoqchilarga.\n\n💎 Premium — oyiga 14 900 so'm (bitta yo'nalish), VIP — 49 990 so'm (hammasi cheksiz).\n\n<i>Doyse imkoniyatlari · 5/6</i>",
    tugma: '⚔️ Duelga kirish',
    yol: 'duel',
  },
  {
    n: 6,
    at: Date.parse('2026-12-25T14:00:00Z'),
    rasm: 'https://doyse.uz/rasm/kanal/seriya-6-fanlar.jpg',
    matn: "<b>Huquqshunoslik talabasimisiz? Doyse siz uchun ham ⚖️</b>\n\n📚 Nima bor: Jinoyat huquqi, Davlat va huquq nazariyasi, Fuqarolik, Ma'muriy va Konstitutsiyaviy huquq bo'yicha mavzular, testlar, kazuslar va o'yinlar.\n📍 Qayerda: Doyse → Fanlar.\n🎯 Kimga: seminar, oraliq va yakuniy nazoratga tayyorlanayotgan talabalarga.\n\n💎 Premium 14 900 so'm/oy · VIP 49 990 so'm/oy · yangi foydalanuvchiga 3 kun VIP bepul.\n— Sultan Jo'rayev\n\n<i>Doyse imkoniyatlari · 6/6</i>",
    tugma: '🚀 3 kun VIP bepul',
    yol: 'fanlar',
  },
];

export async function kanalSeriya(S, t = now()) {
  const env = S.env || {};
  if (!env.OUTBOX || !env.BOT_TOKEN || t >= TUGASH) return null;
  let n = 0;
  for (const p of KS_POSTLAR) {
    if (p.at - OYNA > t) continue;
    const r = await S.db
      .prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)')
      .bind('ks_2012_' + p.n, String(t))
      .run();
    if (!(r.meta.changes > 0)) continue;
    const kb = { inline_keyboard: [[{ text: p.tugma, url: 'https://t.me/doyse_uz_bot?startapp=' + p.yol }]] };
    enqueue(S, [
      {
        m: 'sendPhoto',
        p: { chat_id: KANAL, photo: p.rasm, caption: p.matn, parse_mode: 'HTML', reply_markup: kb, _d: 1 },
        at: Math.max(p.at, t + 5 * 60e3),
      },
    ]);
    n++;
  }
  return n;
}
