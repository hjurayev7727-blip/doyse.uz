// 13.12 (Sultan, 10 poll): bot sodda va qulay.
// /start — bitta xabarda 4 tugma: Doyse'ni ochish · Premium · Kitoblar · Yordam.
// «/» menyu — 5 buyruq: start, premium, kitob, natija, yordam.
// Yordam — avval tez javoblar (to'lov, kitob, Premium), keyin «Adminga yozish» (eski 'qa' oqimi).
// Sinov: avval faqat adminlarda (SAYT_ADMINS); hamma uchun — wrangler.toml BOT_SODDA = "1" (Sultan «prod» deganda).
import { isAdminTg } from './auth.mjs';
import { paymeSiteOrder, planOf, paymeOn } from './premium.mjs';
import { KITOB_NARX, kitobOlinganmi } from './kitobsot.mjs';
import { miniUrl, rnd, str } from './util.mjs';

export const soddaOn = (S, tg) => S.env?.BOT_SODDA === '1' || isAdminTg(S, tg);

const so = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' so‘m';

export const BUYRUQLAR = [
  ['start', 'Menyu'],
  ['premium', 'Premium olish'],
  ['kitob', 'Kitoblar (elektron nusxa)'],
  ['natija', 'Natijalarim'],
  ['yordam', 'Yordam va savollar'],
];

// 25.12 (Sultan): «hammasiga a'zo bo'lish» — /start menyusida kanal va Instagram, bonus mini app /instagram da
export const KANAL_URL = 'https://t.me/huquq_juraev';
export const INSTAGRAM_URL = 'https://doyse.uz/api/ig'; // 26.12: ichki brauzer o'rniga Instagram ilovasi (igsahifa.mjs)

export const soddaMatn =
  '👋 <b>Doyse</b> — yuristlar uchun ta’lim platformasi: sertifikat tayyorgarligi, 29 fan, kurslar va o‘yinlar.\n\n' +
  '📢 Kanalimizga a’zo bo‘ling va 📸 Instagramda kuzating — har biri uchun <b>+3 kun Premium</b> 🎁\n\nKerakli bo‘limni tanlang:';

export const soddaKb = env => ({
  inline_keyboard: [
    [{ text: '🚀 Doyse’ni ochish', web_app: { url: miniUrl(env) } }],
    [
      { text: '⭐ Premium', callback_data: 'pc' },
      { text: '📚 Kitoblar', callback_data: 'm_kb' },
    ],
    [{ text: '❓ Yordam', callback_data: 'm_yo' }],
    [
      { text: '📢 Kanal', url: KANAL_URL },
      { text: '📸 Instagram', url: INSTAGRAM_URL },
    ],
    [{ text: '🎁 Bonusni olish', web_app: { url: miniUrl(env, '/instagram') } }],
  ],
});

/** «/» menyusi — hamma uchun bir marta (kv belgisi), admin sinovida — faqat o'z chatiga. */
export async function buyruqlarQoy(S, tgApi, chat) {
  const env = S.env || {};
  const commands = BUYRUQLAR.map(([command, description]) => ({ command, description }));
  if (env.BOT_SODDA === '1') {
    if ((await S.get('bot_cmds')) === 2) return;
    const r = await tgApi(env, 'setMyCommands', { commands }).catch(() => null);
    if (r?.ok) await S.set('bot_cmds', 2);
    return;
  }
  if (chat) await tgApi(env, 'setMyCommands', { commands, scope: { type: 'chat', chat_id: chat } }).catch(() => {});
}

export async function kitobMsg(S, tg) {
  const L = [];
  const kb = [];
  for (const [id, k] of Object.entries(KITOB_NARX)) {
    const bor = await kitobOlinganmi(S, tg, id);
    L.push(
      '📘 <b>' +
        k.nom +
        '</b>\nElektron: ' +
        so(k.pdf) +
        (bor ? ' · ✅ sizda bor' : '') +
        ' · bosma: ' +
        so(k['oq-qora']) +
        'dan',
    );
    kb.push([
      { text: '📖 O‘qish', web_app: { url: miniUrl(S.env, '/kitob/' + id) } },
      bor
        ? { text: '✅ Sizda bor', web_app: { url: miniUrl(S.env, '/kitob/' + id) } }
        : { text: '💳 Elektron · ' + so(k.pdf), callback_data: 'kbo_' + id },
    ]);
  }
  return {
    text:
      '📚 <b>Kitoblar</b>\n\n' +
      L.join('\n\n') +
      '\n\nElektron nusxa to‘langach Doyse’da to‘liq ochiladi. Bosma nusxaga buyurtma — kitob sahifasida (O‘qish → Sotib olish).',
    kb: { inline_keyboard: kb },
  };
}

/** Elektron kitob uchun Payme buyurtmasi (web.kitob.buy bilan bir xil: «B…», gr 'kb', note 'kb:<id>'). */
export async function kitobTolov(S, tg, name, id) {
  if (!Object.hasOwn(KITOB_NARX, id)) return { text: 'Kitob topilmadi.' };
  const open = { inline_keyboard: [[{ text: '📖 Kitobni ochish', web_app: { url: miniUrl(S.env, '/kitob/' + id) } }]] };
  if (await kitobOlinganmi(S, tg, id)) return { text: '✅ Bu kitob sizda bor.', kb: open };
  const plan = await planOf(S);
  if (!paymeOn(plan, S.env || {}))
    return { text: 'Onlayn to‘lov hozir ishlamayapti. ❓ Yordam orqali adminga yozing.' };
  const k = KITOB_NARX[id];
  const r = await paymeSiteOrder(
    S,
    { id: 'B' + rnd(9), pk: 'tg:' + tg, gr: 'kb', name: str(name, 80) || 'Bot', amount: k.pdf, note: 'kb:' + id },
    '/kitob/' + id + '?paid=',
  );
  if (!r.url) return { text: 'To‘lov havolasi ochilmadi, birozdan keyin qayta urinib ko‘ring.' };
  return {
    text:
      '💳 <b>' +
      k.nom +
      '</b> (elektron)\nSumma: <b>' +
      so(k.pdf) +
      '</b> · buyurtma №' +
      r.id +
      '\n\nTugmani bosing, Payme sahifasi ochiladi. To‘lov o‘tgach kitob o‘zi ochiladi va shu yerga xabar keladi.',
    kb: { inline_keyboard: [[{ text: '💳 Payme orqali to‘lash', url: r.url }]] },
  };
}

export const yordamMsg = () => ({
  text: '❓ <b>Yordam</b>\n\nKo‘p beriladigan savollar — tugmani bosing. Javob topilmasa, «Adminga yozish».',
  kb: {
    inline_keyboard: [
      [{ text: '💳 Qanday to‘layman?', callback_data: 'yq_pay' }],
      [{ text: '📚 Kitob qanday olinadi?', callback_data: 'yq_kb' }],
      [{ text: '⭐ Premium nima beradi?', callback_data: 'yq_prem' }],
      [{ text: '✍️ Adminga yozish', callback_data: 'qa' }],
    ],
  },
});

const JAVOB = {
  pay: '💳 <b>Qanday to‘layman?</b>\n\n1) «⭐ Premium» yoki «📚 Kitoblar» tugmasini bosing.\n2) «Payme orqali to‘lash» tugmasi chiqadi, bosing.\n3) Payme sahifasida karta raqami va SMS kodni kiriting (Uzcard, Humo, Visa).\n\nTo‘lov o‘tgach hammasi o‘zi ochiladi va botga xabar keladi. Kartaga o‘tkazma ham mumkin: Premium xabaridagi karta raqamiga o‘tkazib, chek rasmini shu botga yuboring.',
  kb: '📚 <b>Kitob qanday olinadi?</b>\n\n/kitob buyrug‘ini yuboring yoki «📚 Kitoblar» tugmasini bosing. Har kitob yonida «💳 Elektron» tugmasi bor: Payme orqali to‘lang, kitob Doyse’da to‘liq ochiladi. Fayl yuborilmaydi, kitob ilova va saytda o‘qiladi. Bosma nusxa — kitob sahifasida «Sotib olish» bo‘limida, yetkazib berish narx ichida.',
  prem: '⭐ <b>Premium nima beradi?</b>\n\nAI ustoz va AI generator, cheksiz sinov imtihonlari, barcha konspekt va variantlar, batafsil statistika. Narx va to‘lov — «⭐ Premium» tugmasida.',
};
export const yordamJavob = k => ({
  text: JAVOB[k] || JAVOB.pay,
  kb: {
    inline_keyboard: [
      [{ text: '⬅️ Boshqa savollar', callback_data: 'm_yo' }],
      [{ text: '✍️ Adminga yozish', callback_data: 'qa' }],
    ],
  },
});
