// v11: talabani ushlab qolish — sinov tugashi xabarlari, 24 soatlik birinchi oy taklifi,
// botda karta orqali to'lov (tugma → yo'riqnoma → «To'lov qildim» → o'qituvchi tasdiqlaydi),
// Telegram Stars oynasini ochib to'lamaganlarga karta taklifi.
// Har soatlik cron (growHourly) chaqiradi; xabarlar faqat 08:00–22:00 (Toshkent) oralig'ida yuboriladi.
import { capTake } from './engage.mjs';
const marked = async (S, k) => !!(await S.db.prepare('SELECT 1 FROM kv WHERE k = ?').bind(k).first()); // v32: yuborilganmi — limitni behuda olmaslik uchun
import { now, dayTK, miniUrl } from './util.mjs';
import { t } from './i18n.mjs';
import { learner } from './tg.mjs';
import { enqueue } from './outbox.mjs';
import { akRejectNote } from './akkurs.mjs';
import { kbRejectNote } from './kitobsot.mjs';
import { vipRejectNote } from './ustpul.mjs';
import { tgApi } from './outbox.mjs';
import {
  planOf,
  premiumOf,
  priceFor,
  manualText,
  manualOrder,
  fmtSum,
  OFFER_PRICE,
  OFFER_MS,
  priceTag,
  offerOf,
  offerGive,
  salePrice,
  orderGet,
  orderPaid,
  orderCancel,
  planChoice,
  ttx,
  EARLY_BONUS,
  paymeOn,
  starsOn,
  onlineOrder,
  payUrls,
} from './premium.mjs';

const DAY = 864e5,
  HOUR = 3600e3;
const appUrl = env => miniUrl(env, '?prem=1');
const first = n =>
  String(n || '')
    .trim()
    .split(/\s+/)[1] ||
  String(n || '')
    .trim()
    .split(/\s+/)[0] ||
  '';
const msg = (chat, text, kb) => ({
  m: 'sendMessage',
  p: { chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true, ...(kb ? { reply_markup: kb } : {}) },
});
export const quietNow = (ts = now()) => {
  const h = new Date(ts + 5 * HOUR).getUTCHours();
  return h < 8 || h >= 22;
};

// v16: oylik (pc) + yillik (pcy; v34 — semestr o'rniga) tugmalari
// 09.10: Payme yoqilgan bo'lsa — birinchi (asosiy) tugma
// Umumiy aksiya paytida tugmadagi oylik narx — aksiya narxi (arzonroq shaxsiy taklif bo'lsa — o'sha)
const saleMin = (plan, p) => Math.min(p, salePrice(plan, plan?.price) || p);
const payKb = (env, L, p, plan) => ({
  inline_keyboard: [
    ...(plan && paymeOn(plan, env)
      ? [[{ text: GX(L, 'btnPayme', { p: fmtSum(saleMin(plan, p)) }), callback_data: 'pm' }]]
      : []),
    [{ text: t(L, 'btnPayCard', { p: fmtSum(saleMin(plan, p)) }), callback_data: 'pc' }],
    ...(plan?.yr_on
      ? [
          [
            {
              text: GX(L, 'btnSem', { p: fmtSum(salePrice(plan, plan.yr_price) || plan.yr_price), d: plan.yr_days }),
              callback_data: 'pcy',
            },
          ],
        ]
      : []),
    [{ text: t(L, 'btnPremApp'), web_app: { url: appUrl(env) } }],
  ],
});
// v16 matnlari (yillik tarif — v34, jamoa)
const GTX = {
  uz: {
    btnSem: '📅 Yillik — {p} so‘m / {d} kun',
    btnMon: '🗓 Oylik — {p} so‘m',
    semLine: '📅 <b>Yillik tarif</b>: {p} so‘m / {d} kun (oyiga ~{pm} so‘m).',
    crLine: '♻️ Semestr obunangizning qolgan {d} kuni ({c} so‘m) narxdan chegirildi — yillik bugundan 365 kun.',
    monLine: '🗓 Oylik tarif: {p} so‘m / {d} kun — «🗓 Oylik» tugmasi.',
    semHead: '📅 Tanlangan tarif: <b>Yillik ({d} kun)</b>.',
    share: '👥 Jamoadoshlarni taklif qilish',
    shareTx: 'Doyse Premium: jamoamizdan 4 kishi olsa — hammaga −25%! Qo‘shil:',
    btnPayme: '⚡ Payme orqali to‘lash — {p} so‘m',
    pmLine:
      '⚡ <b>Tavsiya etiladi: Payme</b> — Uzcard/Humo kartasi bilan, chek kutilmaydi, Premium darhol ochiladi. «⚡ Payme» tugmasini bosing.',
    cardAlt: '💳 Yoki kartaga o‘tkazma (chek bilan):',
    pmGo: '⚡ <b>Payme orqali to‘lov — {p} so‘m / {d} kun</b>\n\nTugmani bosing, Payme sahifasida kartangiz bilan to‘lang — Premium avtomatik ochiladi, botga xabar keladi. Havola 24 soat amal qiladi.',
    btnPaymeGo: '💳 Payme’da to‘lash',
    pmErr: 'Payme hozircha ishlamayapti — Telegram Stars bilan to‘lang: «⭐ Stars».',
    btnStars: '⭐ Telegram Stars — {s} ⭐',
    stGo: '⭐ <b>Telegram Stars orqali to‘lov — {s} ⭐ / {d} kun</b>\n\nTugmani bosing va Telegram ichida to‘lang — Premium avtomatik ochiladi.',
    btnStarsGo: '⭐ {s} Stars to‘lash',
    stErr: 'Stars hozircha ishlamayapti — Payme orqali to‘lang.',
  },
  ru: {
    btnSem: '📅 Год — {p} сум / {d} дн.',
    btnMon: '🗓 Месяц — {p} сум',
    semLine: '📅 <b>Тариф «Год»</b>: {p} сум / {d} дн. (~{pm} сум в месяц).',
    crLine: '♻️ Оставшиеся {d} дн. семестра ({c} сум) вычтены из цены — год считается с сегодняшнего дня.',
    monLine: '🗓 Месячный тариф: {p} сум / {d} дн. — кнопка «🗓 Месяц».',
    semHead: '📅 Выбран тариф: <b>Год ({d} дн.)</b>.',
    share: '👥 Пригласить команду',
    shareTx: 'Doyse Premium: если 4 человека из команды возьмут — всем −25%! Присоединяйся:',
    btnPayme: '⚡ Оплатить через Payme — {p} сум',
    pmLine:
      '⚡ <b>Рекомендуем: Payme</b> — картой Uzcard/Humo, без чека, Премиум открывается сразу. Нажмите «⚡ Payme».',
    cardAlt: '💳 Или перевод на карту (с чеком):',
    pmGo: '⚡ <b>Оплата через Payme — {p} сум / {d} дн.</b>\n\nНажмите кнопку и оплатите картой на странице Payme — Премиум откроется автоматически, бот пришлёт сообщение. Ссылка действует 24 часа.',
    btnPaymeGo: '💳 Оплатить в Payme',
    pmErr: 'Payme сейчас недоступен — оплатите через Telegram Stars: «⭐ Stars».',
    btnStars: '⭐ Telegram Stars — {s} ⭐',
    stGo: '⭐ <b>Оплата через Telegram Stars — {s} ⭐ / {d} дн.</b>\n\nНажмите кнопку и оплатите в Telegram — Премиум откроется автоматически.',
    btnStarsGo: '⭐ Оплатить {s} Stars',
    stErr: 'Stars сейчас недоступны — оплатите через Payme.',
  },
  en: {
    btnSem: '📅 Yearly — {p} UZS / {d} days',
    btnMon: '🗓 Monthly — {p} UZS',
    semLine: '📅 <b>Yearly plan</b>: {p} UZS / {d} days (~{pm} UZS a month).',
    crLine: '♻️ The remaining {d} days of your semester plan ({c} UZS) were deducted — the year starts today.',
    monLine: '🗓 Monthly plan: {p} UZS / {d} days — «🗓 Monthly» button.',
    semHead: '📅 Selected plan: <b>Yearly ({d} days)</b>.',
    share: '👥 Invite teammates',
    shareTx: 'Doyse Premium: if 4 of our team join, everyone gets −25%! Join:',
    btnPayme: '⚡ Pay with Payme — {p} UZS',
    pmLine:
      '⚡ <b>Recommended: Payme</b> — Uzcard/Humo card, no receipt needed, Premium opens instantly. Tap «⚡ Payme».',
    cardAlt: '💳 Or card transfer (with receipt):',
    pmGo: '⚡ <b>Payme payment — {p} UZS / {d} days</b>\n\nTap the button and pay with your card on the Payme page — Premium opens automatically and the bot will notify you. The link is valid for 24 hours.',
    btnPaymeGo: '💳 Pay in Payme',
    pmErr: 'Payme is unavailable right now — pay with Telegram Stars: «⭐ Stars».',
    btnStars: '⭐ Telegram Stars — {s} ⭐',
    stGo: '⭐ <b>Telegram Stars payment — {s} ⭐ / {d} days</b>\n\nTap the button and pay inside Telegram — Premium opens automatically.',
    btnStarsGo: '⭐ Pay {s} Stars',
    stErr: 'Stars are unavailable right now — pay with Payme.',
  },
};
const renewKb = (env, L) => ({ inline_keyboard: [[{ text: GX(L, 'btnRenew'), web_app: { url: appUrl(env) } }]] });
const RTX = {
  uz: {
    btnRenew: '⭐ Uzaytirish',
    pe_d: '⏳ {n}, Doyse Premium {d} da tugaydi.\n\nHozir uzaytirsangiz — <b>+{b} kun bonus</b>. Xatolar jildi, tahlil va barcha mashqlar uzilmay davom etadi.',
  },
  ru: {
    btnRenew: '⭐ Продлить',
    pe_d: '⏳ {n}, Doyse Премиум заканчивается {d}.\n\nПродлите сейчас — <b>+{b} дня в подарок</b>. Папка ошибок, анализ и все тренировки — без перерыва.',
  },
  en: {
    btnRenew: '⭐ Renew',
    pe_d: '⏳ {n}, your Doyse Premium ends on {d}.\n\nRenew now — <b>+{b} bonus days</b>. Mistakes folder, analysis and all practice continue without a break.',
  },
};
// 21.12 (Sultan, karta «Ha, 30 daqiqadan keyin 1 marta»): Payme to'lovini boshlab tashlab ketganlarga eslatma
RTX.uz.pyEsl =
  '{n}, to‘lovingiz yakunlanmay qoldi — {s} so‘m.\n\nDavom ettirish uchun pastdagi tugmani bosing. Muammo chiqqan bo‘lsa, shu yerga yozing — yordam beramiz.';
RTX.ru.pyEsl =
  '{n}, ваша оплата не завершена — {s} сум.\n\nНажмите кнопку ниже, чтобы продолжить. Если возникла проблема, напишите сюда — поможем.';
RTX.en.pyEsl =
  '{n}, your payment was not completed — {s} UZS.\n\nTap the button below to continue. If something went wrong, write here and we will help.';
RTX.uz.btnPyEsl = 'Payme orqali davom ettirish';
RTX.ru.btnPyEsl = 'Продолжить через Payme';
RTX.en.btnPyEsl = 'Continue with Payme';
for (const L of Object.keys(RTX)) Object.assign(GTX[L], RTX[L]);
const GX = (L, k, v = {}) =>
  ((GTX[L] || GTX.uz)[k] ?? GTX.uz[k]).replace(/\{(\w+)\}/g, (_, x) => (v[x] === undefined ? '' : String(v[x])));

// Belgilash: kv 'gn_<tur>_<pk>' — bir marta yuborilganini eslab qolish
async function mark(S, k) {
  const r = await S.db.prepare('INSERT OR IGNORE INTO kv (k, v) VALUES (?, ?)').bind(k, String(now())).run();
  return r.meta.changes > 0;
}

const OLD_DAYS = 120,
  OLD_PER = 25;
export async function growHourly(S, force = false, camp = false) {
  const env = S.env || {};
  if (!env.BOT_TOKEN || !env.OUTBOX) return { skip: 'bot' };
  // v14: tungi soatlarda (22–08) avtomatik xabarlar yo'q; shtabdagi «Kampaniyani hozir yuborish» tugmasi — faqat kampaniya qismi
  if (!force && quietNow()) {
    if (!camp) return { skip: 'quiet' };
    const out = [],
      k = await campCard(S, env, now(), await planOf(S), out, true);
    enqueue(S, out);
    return { camp: k, quiet: 1 };
  }
  const n = now(),
    plan = await planOf(S),
    out = [],
    stat = { d1: 0, end: 0, stars: 0, ox: 0 };
  // ijtimoiy dalil: oxirgi 7 kunda to'lov qilganlar (3 tadan kam bo'lsa ko'rsatilmaydi)
  const paidK =
    (
      await S.db
        .prepare(
          "SELECT COUNT(DISTINCT pk) k FROM pay WHERE status = 'paid' AND method <> 'admin' AND amount > 0 AND COALESCE(gr, '') <> 'ak' AND ts > ?",
        )
        .bind(n - 7 * DAY)
        .first()
    )?.k || 0; // sovg'alar hisoblanmaydi
  const proof = L => (paidK >= 3 ? t(L, 'proof', { k: paidK }) : '');
  // 18.12 (sotuv tahlili): kanal bonusi (src 'chn', 3 kun Premium) ham sinov kabi — tugashidan oldin eslatma va 24 soatlik taklif oladi.
  // Ilgari faqat 'trial' olardi: ~180 kanal bonuschisi bepul Premium tugagach hech qanday taklif ko'rmasdi.
  const base =
    "FROM sub s JOIN tgu u ON u.pk = s.pk AND u.r = 's' AND u.st = 'ok' AND u.blocked = 0 WHERE ((s.src = 'trial' AND s.trial = 1) OR s.src = 'chn')";

  // 1) sinov ertaga tugaydi
  const { results: a } = await S.db
    .prepare(`SELECT s.pk, u.tg, u.lang, u.name, u.gr ${base} AND s.until > ?1 AND s.until <= ?2`)
    .bind(n, n + DAY)
    .all();
  const freeGr = async gr => (await premiumOf(S, gr, '')).free;
  for (const x of a) {
    if (await freeGr(x.gr)) continue;
    if ((await marked(S, 'gn_d1_' + x.pk)) || !(await capTake(S, x.tg, 'norm')) || !(await mark(S, 'gn_d1_' + x.pk)))
      continue; // v32: avval limit, keyin belgi
    out.push(
      msg(
        x.tg,
        t(x.lang, 'trial1d', { n: first(x.name), pt: priceTag(x.lang, plan.price, plan.was), d: plan.days }),
        payKb(env, x.lang, plan.price, plan),
      ),
    );
    stat.d1++;
  }
  // 2) sinov tugadi → 24 soatlik taklif
  const { results: b } = await S.db
    .prepare(`SELECT s.pk, u.tg, u.lang, u.name, u.gr ${base} AND s.until <= ?1 AND s.until > ?2`)
    .bind(n, n - 3 * DAY)
    .all();
  for (const x of b) {
    if (await freeGr(x.gr)) continue;
    if ((await marked(S, 'gn_end_' + x.pk)) || !(await capTake(S, x.tg, 'norm')) || !(await mark(S, 'gn_end_' + x.pk)))
      continue; // v32: avval limit, keyin belgi
    if (OFFER_PRICE < plan.price) await S.set('of_' + x.pk, { price: OFFER_PRICE, until: n + OFFER_MS, k: 'trial' });
    const p = Math.min(OFFER_PRICE, plan.price);
    out.push(
      msg(
        x.tg,
        t(x.lang, 'trialEnd', { n: first(x.name), p: fmtSum(p), f: fmtSum(plan.price), proof: proof(x.lang) }),
        payKb(env, x.lang, p, plan),
      ),
    );
    stat.end++;
  }
  // 2b) 19.12 (Sultan «tuzat hammasini»): bonusi 3 kundan ilgari tugagan, hech qachon taklif olmaganlarga — BIR MARTALIK 24 soatlik taklif.
  // Belgi gn_old_ (qayta yuborilmaydi), soatiga ko'pi bilan OLD_PER kishi (bot va Payme yuklamasi bir tekis bo'lsin).
  const { results: bo } = await S.db
    .prepare(
      `SELECT s.pk, u.tg, u.lang, u.name, u.gr, MAX(s.until) mu ${base} GROUP BY s.pk HAVING mu <= ?1 AND mu > ?2 ORDER BY mu DESC LIMIT 200`,
    )
    .bind(n - 3 * DAY, n - OLD_DAYS * DAY)
    .all();
  let oldK = 0;
  for (const x of bo) {
    if (oldK >= OLD_PER) break;
    if (await freeGr(x.gr)) continue;
    if ((await marked(S, 'gn_end_' + x.pk)) || (await marked(S, 'gn_old_' + x.pk))) continue;
    if ((await premiumOf(S, x.gr, x.pk)).on) continue;
    if (await S.db.prepare("SELECT 1 FROM pay WHERE pk = ? AND status = 'paid' AND amount > 0").bind(x.pk).first())
      continue;
    if (!(await capTake(S, x.tg, 'norm')) || !(await mark(S, 'gn_old_' + x.pk))) continue;
    if (OFFER_PRICE < plan.price) await S.set('of_' + x.pk, { price: OFFER_PRICE, until: n + OFFER_MS, k: 'old' });
    const p = Math.min(OFFER_PRICE, plan.price);
    out.push(
      msg(
        x.tg,
        t(x.lang, 'oldOffer', { n: first(x.name), p: fmtSum(p), f: fmtSum(plan.price), proof: proof(x.lang) }),
        payKb(env, x.lang, p, plan),
      ),
    );
    oldK++;
  }
  stat.old = oldK;
  // 2a) 9 900 taklifi 3 soat ichida tugaydi — bitta eslatma (Premium olmaganlarga)
  const { results: ox } = await S.db
    .prepare(`SELECT substr(k.k, 4) pk, k.v, u.tg, u.lang, u.name, u.gr FROM kv k JOIN tgu u ON u.pk = substr(k.k, 4) AND u.r = 's' AND u.st = 'ok' AND u.blocked = 0
    WHERE (k.k >= 'of_' AND k.k < 'of_\uffff')`)
    .all();
  for (const x of ox) {
    let o;
    try {
      o = JSON.parse(x.v);
    } catch {
      continue;
    }
    if (!o?.until || o.until <= n || o.until > n + 3 * HOUR || !(o.price < plan.price)) continue;
    if ((await premiumOf(S, x.gr, x.pk)).on) continue;
    if (
      await S.db
        .prepare("SELECT 1 FROM pay WHERE pk = ? AND status IN ('paid', 'pending') AND ts > ?")
        .bind(x.pk, n - 3 * DAY)
        .first()
    )
      continue;
    if (
      (await marked(S, 'gn_ox_' + o.until + '_' + x.pk)) ||
      !(await capTake(S, x.tg, 'norm')) ||
      !(await mark(S, 'gn_ox_' + o.until + '_' + x.pk))
    )
      continue; // v32: avval limit, keyin belgi
    const h = Math.max(1, Math.round((o.until - n) / HOUR));
    out.push(
      msg(
        x.tg,
        t(x.lang, 'offerEnd', { n: first(x.name), p: fmtSum(o.price), f: fmtSum(plan.price), h, proof: proof(x.lang) }),
        payKb(env, x.lang, o.price, plan),
      ),
    );
    stat.ox++;
  }
  // 2b) pullik Premium tugashi: 16.11 (egasi qarori 6) — 6 kunlik zanjir (3/1/0 kun, imtiyozning 3 kuni) o'rniga BITTA eslatma, tugashiga ≤ 24 soat qolganda;
  //     umumiy kunlik me'yorga kiradi (avval limit, keyin belgi)
  const { results: pe } = await S.db
    .prepare(`SELECT s.pk, s.until, u.tg, u.lang, u.name, u.gr FROM sub s JOIN tgu u ON u.pk = s.pk AND u.r = 's' AND u.st = 'ok' AND u.blocked = 0
    WHERE s.src <> 'trial' AND s.until > ?1 AND s.until <= ?2`)
    .bind(n, n + DAY)
    .all();
  stat.pe = 0;
  for (const x of pe) {
    const k = 'gn_pe_' + Math.floor(x.until / DAY) + '_d_' + x.pk;
    if ((await marked(S, k)) || (await premiumOf(S, x.gr, x.pk)).free) continue;
    if (await S.db.prepare("SELECT 1 FROM pay WHERE pk = ? AND status = 'pending'").bind(x.pk).first()) continue;
    if (!(await capTake(S, x.tg, 'norm')) || !(await mark(S, k))) continue;
    const d = new Date(x.until + 5 * HOUR).toISOString().slice(0, 10).split('-').reverse().join('.');
    out.push(msg(x.tg, GX(x.lang, 'pe_d', { n: first(x.name), d, b: EARLY_BONUS }), renewKb(env, x.lang)));
    stat.pe++;
  }
  // 3) Stars oynasini ochib, 1 soat ichida to'lamaganlar → karta taklifi (har 7 kunda ko'pi bilan bir marta)
  const { results: c } = await S.db
    .prepare(`SELECT p.pk, MAX(p.ts) ts, u.tg, u.lang, u.gr FROM pay p JOIN tgu u ON u.pk = p.pk AND u.blocked = 0
    WHERE p.method = 'stars' AND p.status = 'new' AND p.ts <= ?1 AND p.ts > ?2
      AND NOT EXISTS (SELECT 1 FROM pay q WHERE q.pk = p.pk AND (q.status = 'paid' OR q.status = 'pending') AND q.ts >= p.ts)
    GROUP BY p.pk`)
    .bind(n - HOUR, n - DAY)
    .all();
  for (const x of c) {
    if (
      (await premiumOf(S, x.gr, x.pk)).on &&
      !(await S.db.prepare("SELECT 1 FROM sub WHERE pk = ? AND src = 'trial'").bind(x.pk).first())
    )
      continue;
    const wk = Math.floor(n / (7 * DAY));
    if (
      (await marked(S, 'gn_st_' + wk + '_' + x.pk)) ||
      !(await capTake(S, x.tg, 'norm')) ||
      !(await mark(S, 'gn_st_' + wk + '_' + x.pk))
    )
      continue; // v32: avval limit, keyin belgi
    const pr = await priceFor(S, plan, x.pk);
    out.push(
      msg(
        x.tg,
        t(x.lang, 'starsNudge', {
          pt: priceTag(x.lang, pr.price, pr.k === 'm' && pr.price === plan.price ? plan.was : 0),
        }),
        payKb(env, x.lang, pr.price, plan),
      ),
    );
    stat.stars++;
  }
  // 3b) v30 (A+ dan): to'lovni boshlab 24 soatda tugatmaganlarga bir martalik −10% (24 soat); boshqa faol chegirma bo'lsa — yuborilmaydi
  const { results: c10 } = await S.db
    .prepare(`SELECT p.pk, MAX(p.ts) ts, u.tg, u.lang, u.gr, u.name FROM pay p JOIN tgu u ON u.pk = p.pk AND u.blocked = 0
    WHERE p.status = 'new' AND p.ts <= ?1 AND p.ts > ?2
      AND NOT EXISTS (SELECT 1 FROM pay q WHERE q.pk = p.pk AND (q.status = 'paid' OR q.status = 'pending') AND q.ts >= p.ts)
    GROUP BY p.pk`)
    .bind(n - DAY, n - DAY - 6 * HOUR)
    .all();
  stat.p10 = 0;
  for (const x of c10) {
    if (
      (await premiumOf(S, x.gr, x.pk)).on &&
      !(await S.db.prepare("SELECT 1 FROM sub WHERE pk = ? AND src = 'trial'").bind(x.pk).first())
    )
      continue;
    if (await offerOf(S, x.pk)) continue;
    if ((await marked(S, 'p10_' + x.pk)) || !(await capTake(S, x.tg, 'norm')) || !(await mark(S, 'p10_' + x.pk)))
      continue; // v32: avval limit, keyin belgi
    const o = await offerGive(S, x.pk, 10, DAY, 'pay10');
    if (!o) continue;
    out.push(
      msg(
        x.tg,
        t(x.lang, 'pay10', { n: first(x.name), p: fmtSum(o.price), f: fmtSum(plan.price) }),
        payKb(env, x.lang, o.price, plan),
      ),
    );
    stat.p10++;
  }
  // 4) bir martalik (o'qituvchi tasdiqlagan, 04.10.2026): Stars/Payme oynasini ochib to'lamaganlarga karta + 9 900 (48 soat)
  if (camp || (!force && dayTK(n) === CAMP_DAY)) stat.camp = await campCard(S, env, n, plan, out, camp);
  // 04.10 18:00 (o'qituvchi tasdiqlagan): bepul limitga urilganlarga 9 900 (24 soat) + 3 kun faolsizlarga «sog'indik»
  const hTK = new Date(n + 5 * HOUR).getUTCHours();
  if (camp === 2 || (!force && dayTK(n) === CAMP_DAY && hTK === 18))
    Object.assign(stat, await camp1018(S, env, n, plan, out, camp === 2));
  // 05.10 (o'qituvchi tasdiqlagan): «Premium» ni bosib, chek yubormaganlarga — yordam + 9 900 (24 soat)
  if (camp === 3 || (!force && dayTK(n) === '2026-10-05' && hTK >= 10 && hTK <= 21))
    stat.cpay = await campPay(S, env, n, plan, out, camp === 3);
  enqueue(S, out); // v32: limit har xabar oldidan olingan (belgi limitdan keyin)
  return stat;
}
const CAMP_DAY = '2026-10-04',
  CAMP_MS = 2 * DAY;
async function camp1018(S, env, n, plan, out, test) {
  if (!test && !(await mark(S, 'camp_1018_' + CAMP_DAY))) return {};
  const { capTake } = await import('./engage.mjs');
  const d0 = Date.parse(dayTK(n) + 'T00:00:00Z') - 5 * HOUR,
    wk = Math.floor(n / (7 * DAY)),
    r = { lim: 0, miss: 0 };
  // A) bugun botda 3+ shaxsiy savol olgan, Premium yo'q, bepul guruh emas
  const { results: A } = await S.db
    .prepare(`SELECT u.tg, u.pk, u.lang, u.name, u.gr FROM tg_user u WHERE u.r = 's' AND u.st = 'ok' AND u.blocked = 0 AND u.pk IS NOT NULL
    AND (SELECT COUNT(*) FROM qpoll p WHERE p.tg = u.tg AND p.grp = 0 AND p.ts >= ?) >= 3`)
    .bind(d0)
    .all();
  for (const x of A) {
    const pr = await premiumOf(S, x.gr, x.pk);
    if (pr.on) continue;
    if (!(await mark(S, 'gn_lim_' + x.pk)) || !(await capTake(S, x.tg, 'imp'))) continue;
    const p = Math.min(OFFER_PRICE, plan.price);
    if (p < plan.price) await S.set('of_' + x.pk, { price: p, until: n + OFFER_MS, k: 'lim' });
    out.push(
      msg(
        x.tg,
        t(x.lang, 'campLim', { n: first(x.name), p: fmtSum(p), f: fmtSum(plan.price) }),
        payKb(env, x.lang, p, plan),
      ),
    );
    r.lim++;
  }
  // B) ro'yxatdan o'tgan, oxirgi 3 kunda faollik yo'q — «sog'indik»; shu hafta winBack «sog'indik» qayta yubormasin (wb3_ belgisi)
  const { results: B } = await S.db
    .prepare(`SELECT u.tg, u.pk, u.lang, u.name FROM tg_user u WHERE u.r = 's' AND u.st = 'ok' AND u.blocked = 0 AND u.pk IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM act a WHERE a.pk = u.pk AND a.day >= ?)`)
    .bind(dayTK(n - 3 * DAY))
    .all();
  for (const x of B) {
    if (!(await mark(S, 'gn_miss_' + CAMP_DAY + '_' + x.pk)) || !(await capTake(S, x.tg, 'imp'))) continue;
    await mark(S, 'wb3_' + wk + '_' + x.pk);
    out.push(
      msg(x.tg, t(x.lang, 'campMiss', { n: first(x.name) }), {
        inline_keyboard: [
          [{ text: t(x.lang, 'btnSolve'), callback_data: 'sm_mix' }],
          [{ text: t(x.lang, 'btnContest'), web_app: { url: miniUrl(env, '?hub=contest') } }],
        ],
      }),
    );
    r.miss++;
  }
  return r;
}
async function campPay(S, env, n, plan, out, test) {
  if (!test && !(await mark(S, 'camp_pay_2026-10-05'))) return 0;
  const { results } = await S.db
    .prepare(`SELECT tg, pk, lang, name, gr, tmp FROM tg_user WHERE r = 's' AND st = 'ok' AND blocked = 0 AND pk IS NOT NULL
    AND json_extract(tmp, '$.payAt') > ?`)
    .bind(n - 3 * DAY)
    .all();
  let k = 0;
  for (const x of results) {
    const at = Number(JSON.parse(x.tmp || '{}').payAt || 0);
    if ((await premiumOf(S, x.gr, x.pk)).on) continue;
    if (
      await S.db
        .prepare("SELECT 1 FROM pay WHERE pk = ? AND status IN ('paid', 'pending') AND ts >= ?")
        .bind(x.pk, at - HOUR)
        .first()
    )
      continue;
    if (!(await mark(S, 'gn_cp_' + x.pk))) continue;
    const cur = await S.get('of_' + x.pk),
      p = Math.min(OFFER_PRICE, plan.price);
    if (p < plan.price && !(cur && cur.until > n))
      await S.set('of_' + x.pk, { price: p, until: n + OFFER_MS, k: 'cpay' });
    const pr = cur && cur.until > n ? cur.price : p;
    out.push(
      msg(x.tg, t(x.lang, 'campPay', { n: first(x.name), p: fmtSum(pr) }), {
        inline_keyboard: [
          [{ text: t(x.lang, 'btnCardShow'), callback_data: 'pc' }],
          [{ text: t(x.lang, 'btnAsk'), callback_data: 'qa' }],
        ],
      }),
    );
    k++;
  }
  return k;
}
async function campCard(S, env, n, plan, out, test) {
  if (!test && !(await mark(S, 'camp_card_' + CAMP_DAY))) return 0;
  const { results } = await S.db
    .prepare(`SELECT p.pk, u.tg, u.lang, u.name, u.gr FROM pay p JOIN tgu u ON u.pk = p.pk AND u.r = 's' AND u.st = 'ok' AND u.blocked = 0
    WHERE p.method IN ('stars', 'payme') AND p.status = 'new' AND NOT EXISTS (SELECT 1 FROM pay q WHERE q.pk = p.pk AND q.status IN ('paid', 'pending')) GROUP BY p.pk`)
    .all();
  let k = 0;
  for (const x of results) {
    if ((await premiumOf(S, x.gr, x.pk)).on) continue;
    if (!(await mark(S, 'gn_cc_' + x.pk))) continue;
    const p = Math.min(OFFER_PRICE, plan.price);
    if (p < plan.price) await S.set('of_' + x.pk, { price: p, until: n + CAMP_MS, k: 'camp' });
    out.push(
      msg(
        x.tg,
        t(x.lang, 'campCard', { n: first(x.name), p: fmtSum(p), f: fmtSum(plan.price) }),
        payKb(env, x.lang, p, plan),
      ),
    );
    k++;
  }
  return k;
}

// Bot: «⭐ Premium» / «💳 Karta orqali to'lash» — narx, karta va «chekni shu yerga yuboring»
// v16: k — 'm' (oylik, 'pc' tugmasi) | 'y' (yillik, 'pcy'; eski 's'/'pcs' ham yillikka); berilmasa — oxirgi tanlov (3 kun) yoki oylik.
// Qaytaradi { text, kb, k }: kb — tarif tugmalari (oylik/yillik) + jamoadoshlarni taklif qilish havolasi.
export async function payCardMsg(S, u, k) {
  const L = u.lang || 'uz';
  if (!learner(u) || !u.pk) return { text: t(L, 'payNoReg') };
  const plan = await planOf(S),
    p = await premiumOf(S, u.gr, u.pk);
  if (p.free) return { text: t(L, 'premFree') };
  const env = S.env || {},
    pmOn = paymeOn(plan, env),
    cardOn = !!(plan.manual_on && plan.manual),
    stOn = starsOn(plan, env); // 12.10: faqat Payme + Stars; karta — rejada o'chirilgan
  if (!cardOn && !pmOn && !stOn) return { text: t(L, 'payOff') };
  const pend = await S.db
    .prepare("SELECT 1 FROM pay WHERE pk = ? AND method = 'manual' AND status = 'pending'")
    .bind(u.pk)
    .first();
  if (pend) return { text: t(L, 'payPend') };
  k = await planChoice(S, u.pk, k);
  const pr = await priceFor(S, plan, u.pk, k),
    pm = k === 'm' ? pr : await priceFor(S, plan, u.pk, 'm'),
    ps = plan.yr_on ? (k === 'y' ? pr : await priceFor(S, plan, u.pk, 'y')) : null;
  const m = cardOn
    ? manualText(plan.manual, plan, pr.price)
        .replace(/\s*So[‘'’`]ng shu yerda[\s\S]*$/, '')
        .trim()
    : '';
  const till = p.on ? '\n\n' + t(L, 'premTill', { d: new Date(p.until + 5 * HOUR).toISOString().slice(0, 10) }) : '';
  let extra = '';
  if (pr.teamOn)
    extra +=
      '\n\n' +
      ttx(L, 'lineOn', { t: pr.team.name, n: pr.team.n, pct: pr.team.pct, f: fmtSum(pr.full), p: fmtSum(pr.price) });
  else if (pr.team)
    extra +=
      '\n\n' + ttx(L, 'line', { t: pr.team.name, n: pr.team.n, need: pr.team.need, r: pr.team.left, pct: pr.team.pct });
  if (ps && pr.k === 'm') {
    // v34 (15.10 poll): «N so‘m tejaysiz» yo'q — faqat fakt
    const mo = Math.max(
      1,
      Math.round(ps.full && ps.creditDays ? (ps.days + ps.creditDays) / plan.days : ps.days / plan.days),
    );
    extra += '\n\n' + GX(L, 'semLine', { p: fmtSum(ps.price), d: ps.days, pm: fmtSum(Math.round(ps.price / mo)) });
  } else if (pr.k === 'y') extra += '\n\n' + GX(L, 'monLine', { p: fmtSum(pm.price), d: pm.days });
  if (ps?.credit) extra += '\n' + GX(L, 'crLine', { d: ps.creditDays, c: fmtSum(ps.credit) });
  const head = pr.k === 'y' ? GX(L, 'semHead', { d: pr.days }) + '\n' : '';
  // t() parametrlarni HTML-escape qiladi — Payme qatori (o'z <b> bilan) sarlavhadan keyin alohida qo'yiladi
  // 16.11: chizilgan odatiy narx — faqat oylik standart narxda (taklif/jamoa/aksiya narxining o'z muddati bor)
  const pc = t(L, 'payCard', {
      pt: priceTag(L, pr.price, pr.k === 'm' && pr.price === plan.price ? plan.was : 0),
      d: pr.days,
      m: pmOn && cardOn ? GX(L, 'cardAlt') + '\n' + m : m,
    }),
    cut = pc.indexOf('\n\n');
  const body = !pmOn
    ? pc
    : (cut < 0 ? pc : pc.slice(0, cut)) + '\n\n' + GX(L, 'pmLine') + (cardOn && cut >= 0 ? pc.slice(cut) : '');
  const text =
    head +
    body +
    till +
    extra +
    (cardOn ? '\n\n' + t(L, 'paySendReceipt') : '') +
    (pr.until ? '\n' + t(L, 'payOfferTill') : '');
  const bot = env.BOT_USERNAME || 'doyse_uz_bot';
  const rows = [];
  if (pmOn)
    rows.push([{ text: GX(L, 'btnPayme', { p: fmtSum(pr.price) }), callback_data: pr.k === 'y' ? 'pmy' : 'pm' }]);
  if (stOn) rows.push([{ text: GX(L, 'btnStars', { s: pr.stars }), callback_data: pr.k === 'y' ? 'psy' : 'ps' }]);
  rows.push([{ text: (pr.k === 'm' ? '✅ ' : '') + GX(L, 'btnMon', { p: fmtSum(pm.price) }), callback_data: 'pc' }]);
  if (ps)
    rows[rows.length - 1].push({
      text: (pr.k === 'y' ? '✅ ' : '') + GX(L, 'btnSem', { p: fmtSum(ps.price), d: ps.days }).replace(/ \/ .*$/, ''),
      callback_data: 'pcy',
    });
  if (pr.team && !pr.teamOn)
    rows.push([
      {
        text: GX(L, 'share'),
        url:
          'https://t.me/share/url?url=' +
          encodeURIComponent('https://t.me/' + bot + '?startapp=pay') +
          '&text=' +
          encodeURIComponent(GX(L, 'shareTx')),
      },
    ]); // Telegram share oynasi — URL bo'lishi shart
  return { text, kb: { inline_keyboard: rows }, k: pr.k };
}
// 09.10: bot «✅ Payme orqali to'lash» (pm — oylik, pmy — yillik) → Payme buyurtmasi ("D" + 9) va checkout havolasi tugmasi.
// Buyurtma faqat tugma bosilganda yaratiladi (har «Premium» ko'rishda emas — «Payme oynasini ochdi» statistikasi buzilmasin).
export async function payPaymeMsg(S, u, k) {
  const L = u.lang || 'uz';
  if (!learner(u) || !u.pk) return { text: t(L, 'payNoReg') };
  const plan = await planOf(S),
    env = S.env || {};
  if ((await premiumOf(S, u.gr, u.pk)).free) return { text: t(L, 'premFree') };
  if (!paymeOn(plan, env)) return { text: GX(L, 'pmErr') };
  k = await planChoice(S, u.pk, k);
  const r = await onlineOrder(S, { pk: u.pk, gr: u.gr, name: u.name }, 'payme', k);
  if (!r.ok) return { text: GX(L, 'pmErr') };
  const pr = await priceFor(S, plan, u.pk, k);
  return {
    text: GX(L, 'pmGo', { p: fmtSum(r.amount), d: pr.days }),
    kb: { inline_keyboard: [[{ text: GX(L, 'btnPaymeGo'), url: r.url }]] },
  }; // Payme to'lov sahifasi — tashqi sayt, URL shart
}
// 12.10: bot «⭐ Telegram Stars» (ps — oylik, psy — yillik) → Stars buyurtmasi va invoice havolasi tugmasi.
export async function payStarsMsg(S, u, k) {
  const L = u.lang || 'uz';
  if (!learner(u) || !u.pk) return { text: t(L, 'payNoReg') };
  const plan = await planOf(S),
    env = S.env || {};
  if ((await premiumOf(S, u.gr, u.pk)).free) return { text: t(L, 'premFree') };
  if (!starsOn(plan, env)) return { text: GX(L, 'stErr') };
  k = await planChoice(S, u.pk, k);
  const r = await onlineOrder(S, { pk: u.pk, gr: u.gr, name: u.name }, 'stars', k);
  if (!r.ok) return { text: GX(L, 'stErr') };
  const pr = await priceFor(S, plan, u.pk, k);
  return {
    text: GX(L, 'stGo', { s: pr.stars, d: pr.days }),
    kb: { inline_keyboard: [[{ text: GX(L, 'btnStarsGo', { s: pr.stars }), url: r.invoice }]] },
  }; // Telegram invoice havolasi — URL shart
}
// Talaba chek rasmini yubordi → buyurtma (pending) + o'qituvchilarga rasm va tugmalar
export async function payReceipt(S, u, fileId) {
  const L = u.lang || 'uz';
  const plan = await planOf(S);
  if (!plan.manual_on || !plan.manual) return t(L, 'payOff');
  const r = await manualOrder(S, { pk: u.pk, gr: u.gr, name: u.name }, 'chek', fileId);
  if (r.err) return t(L, 'payOff');
  return r.dup ? t(L, 'payMore') : t(L, 'payWait');
}
// O'qituvchi botda «Tasdiqlash» / «Rad etish» ni bosdi
export async function teacherDecide(S, env, q, ok, id) {
  const o = await orderGet(S, id),
    chat = q.message?.chat?.id,
    mid = q.message?.message_id;
  const done = async note => {
    try {
      await tgApi(env, 'editMessageReplyMarkup', {
        chat_id: chat,
        message_id: mid,
        reply_markup: { inline_keyboard: [] },
      });
    } catch {}
    return tgApi(env, 'sendMessage', { chat_id: chat, text: note, reply_to_message_id: mid });
  };
  if (!o) return done('⚠ Buyurtma topilmadi: ' + id);
  if (o.status !== 'pending') return done('ℹ Allaqachon ko‘rib chiqilgan: ' + o.name + ' — ' + o.status);
  try {
    const { logAdmin } = await import('./shtab21.mjs');
    S.later(
      logAdmin(
        S,
        { name: 'Bot: ' + (q.from?.first_name || q.from?.id || '') },
        ok ? 'pay.ok' : 'pay.no',
        { id, name: o.name, gr: o.gr },
        {},
      ),
    );
  } catch {} // v21: amallar jurnali
  if (ok) {
    const r = await orderPaid(S, o, 'bot');
    if (r.dup) return done('ℹ Allaqachon ko‘rib chiqilgan: ' + o.name + ' — ' + r.status);
    return done(
      '✅ Tasdiqlandi: ' +
        o.name +
        ' (' +
        o.gr +
        '), ' +
        (r.kurs !== undefined
          ? 'Akademiya: ' + (r.kurs || 'kurs')
          : 'Premium ' + new Date(r.until + 5 * HOUR).toISOString().slice(0, 10) + ' gacha') +
        '.',
    );
  }
  if (!(await orderCancel(S, o, 'rad etildi (bot)'))) return done('ℹ Allaqachon ko‘rib chiqilgan: ' + o.name);
  if (o.gr === 'ak') akRejectNote(S, o); // Akademiya: sayt foydalanuvchisi tgu da yo'q
  if (o.gr === 'kb' || o.gr === 'kbb') kbRejectNote(S, o);
  if (o.gr === 'vip') vipRejectNote(S, o);
  const u = await S.db.prepare('SELECT tg, lang FROM tgu WHERE pk = ? AND blocked = 0').bind(o.pk).first();
  if (u) enqueue(S, [msg(u.tg, t(u.lang, 'payRejected'))]);
  return done('❌ Rad etildi: ' + o.name + ' (' + o.gr + '). Talabaga xabar yuborildi.');
}

export const ADMIN_GROW = {
  // Qo'lda ishga tushirish (sinov/tekshiruv uchun): sinov xabarlari va Stars eslatmalari
  async 'grow.run'(S, b) {
    return { ok: 1, ...(await growHourly(S, !!b.force, b.camp === 2 || b.camp === 3 ? b.camp : !!b.camp)) };
  },
};

// 21.12 (Sultan, karta «Ha, 30 daqiqadan keyin 1 marta»): Payme to'lovini boshlab, yakunlamaganlarga bitta eslatma.
// Buyurtma 30 daqiqa – 24 soat oldin yaratilgan va hali 'new'; o'sha odam keyin boshqa to'lov qilmagan.
// Tunda (22–08) yuborilmaydi — tunda tashlab ketilgani ertalab (24 soat ichida bo'lsa) ketadi.
// Belgi: kv pe_<buyurtma> (shu buyurtmaga bir marta) va pe_<kun>_<tg> (bir kishiga kuniga bittadan ko'p emas).
// Tugma — o'sha buyurtmaning Payme sahifasi (buyurtma hali ochiq, narx o'zgarmaydi).
export const PAY_ESL_KECH = 30 * 60e3;
export async function payEslat(S) {
  const env = S.env || {};
  if (!env.BOT_TOKEN || !env.OUTBOX) return { skip: 'bot' };
  if (quietNow()) return { skip: 'quiet' };
  const n = now(),
    plan = await planOf(S),
    out = [];
  const { results } = await S.db
    .prepare(
      "SELECT p.id, p.pk, p.amount, p.ts, u.tg, u.lang, u.name FROM pay p JOIN tgu u ON u.pk = p.pk AND u.blocked = 0 WHERE p.status = 'new' AND p.method = 'payme' AND p.amount > 0 AND p.ts <= ?1 AND p.ts > ?2 ORDER BY p.ts DESC LIMIT 50",
    )
    .bind(n - PAY_ESL_KECH, n - DAY)
    .all();
  for (const x of results || []) {
    if (await marked(S, 'pe_' + x.id)) continue;
    const keyin = await S.db
      .prepare("SELECT 1 FROM pay WHERE pk = ? AND status = 'paid' AND ts >= ? LIMIT 1")
      .bind(x.pk, x.ts)
      .first();
    if (keyin) {
      await mark(S, 'pe_' + x.id);
      continue;
    }
    const url = payUrls(env, x, plan).payme; // Payme o'chirilgan bo'lsa — eslatma ham yo'q
    if (!url) continue;
    if (await marked(S, 'pe_' + dayTK(n) + '_' + x.tg)) continue;
    if (!(await capTake(S, x.tg, 'pay'))) continue; // o'zi boshlagan to'lov — umumiy 3 ta me'yoridan tashqari (xabarcap XFREE)
    if (!(await mark(S, 'pe_' + x.id))) continue;
    await mark(S, 'pe_' + dayTK(n) + '_' + x.tg);
    out.push(
      msg(x.tg, GX(x.lang, 'pyEsl', { n: first(x.name), s: fmtSum(x.amount) }), {
        inline_keyboard: [[{ text: GX(x.lang, 'btnPyEsl'), url }]],
      }),
    );
  }
  enqueue(S, out);
  return { sent: out.length };
}
