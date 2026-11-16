// Ulashish kartochkalari — bitta manba: botning inline rejimi (answerInlineQuery, handleInlineShare) va
// Mini App'dagi «Ulashish» (savePreparedInlineMessage → WebApp.shareMessage) aynan shu natijalarni yuboradi.
// Sof funksiyalar (tests/ilmiy-port-miniapp.test.ts, tests/bot.test.ts).
import { esc } from "@/lib/bot/api";
import { cardShareCaption, rankLabel, type CardInfo } from "@/lib/contest-card";

/** Telegram InlineQueryResult (photo) */
export type InlineResult = Record<string, unknown>;

export type ShareCard = { id: string; title: string; caption: string; button: string; image: string };

/** Umumiy kartochkalar: rasm (sayt /share/*.jpg), qisqa matn va havolani yashirgan tugma */
export const SHARE_CARDS = [
  { id: "sinov", title: "🎁 Bepul sinov imtihoni", caption: "Huquqdan milliy sertifikatga tayyorlanyapsanmi? ⚖️\n\nShu yerda <b>bepul sinov imtihoni</b> bor — 45 topshiriq, natija 75 ballik shkalada. 3 kun Premium ham bepul 👇", button: "🎁 Bepul sinovni boshlash" },
  { id: "chempionat", title: "🏆 Huquq chempionati", caption: "Huquqdan chempionat bo‘ladi — 45 savol, ishtirok bepul, g‘olibga sovrin 🏆\n\nBirga qatnashamizmi? 👇", button: "🏆 Qatnashaman" },
  { id: "tavsiya", title: "📚 Men shu yerda tayyorlanyapman", caption: "Men shu bot bilan tayyorlanyapman: har kuni 10 ta savol, xato qilganlarim o‘zi qaytadi, har javobga qonun moddasi 📚\n\nSen ham sinab ko‘r 👇", button: "📚 Sinab ko‘rish" },
] as const;

/** «Do‘stga −30%» kartochkasi (referal): do‘st Premium’ga −30% oladi, ikkalangizga bonus kunlar */
export const REFERRAL_CARD = {
  id: "dost",
  title: "🎟 Do‘stga −30% sovg‘a",
  caption: "Senga DOYSE · A+ platformasida <b>Premium’ga −30% chegirma</b> sovg‘a qilaman 🎟\n\nHuquqdan milliy sertifikatga tayyorgarlik: bepul sinov imtihoni, har kuni savollar, har javobga qonun moddasi ⚖️\n\nSovg‘ani shu yerdan ol 👇",
  button: "🎁 Sovg‘ani olish",
} as const;

/** Rasmli natija (photo). URL faqat tugmada — ochiq uzun havola ishonch uyg‘otmaydi */
export function photoResult(o: { id: string; title: string; caption: string; button: string; photoUrl: string; link: string; width?: number; height?: number; description?: string }): InlineResult {
  return {
    type: "photo",
    id: o.id.slice(0, 64),
    photo_url: o.photoUrl,
    thumbnail_url: o.photoUrl,
    photo_width: o.width ?? 1280,
    photo_height: o.height ?? 720,
    title: o.title,
    ...(o.description ? { description: o.description } : {}),
    caption: o.caption,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [[{ text: o.button, url: o.link }]] },
  };
}

/** Umumiy kartochka (SHARE_CARDS) */
export function shareCardResult(c: (typeof SHARE_CARDS)[number], siteUrl: string, link: string): InlineResult {
  return photoResult({ id: c.id, title: c.title, caption: c.caption, button: c.button, photoUrl: `${siteUrl}/share/${c.id}.jpg`, link });
}

/** Musobaqa natijasi: shaxsiy PNG kartochka (/karta/<attempt>.png, 1080×1080) */
export function contestResult(card: CardInfo, siteUrl: string, link: string): InlineResult {
  return photoResult({
    id: `natija_${card.attempt_id.slice(0, 8)}`,
    title: `🏁 Natijam: ${rankLabel(card.rank)}`,
    caption: cardShareCaption(card),
    button: "🏁 Men ham qatnashaman",
    photoUrl: `${siteUrl}/karta/${card.attempt_id}.png`,
    link,
    width: 1080,
    height: 1080,
  });
}

/** Referal kartochkasi */
export function referralResult(siteUrl: string, link: string): InlineResult {
  return photoResult({ ...REFERRAL_CARD, photoUrl: `${siteUrl}/share/sinov.jpg`, link });
}

export type DiagInfo = { attempt_id: string; correct: number; total: number };

/** Diagnostika natijasi matni (ulashish) */
export function diagCaption(d: DiagInfo): string {
  const pct = d.total ? Math.round((d.correct / d.total) * 100) : 0;
  return `Huquqdan diagnostikada <b>${esc(d.correct)} / ${esc(d.total)}</b> (${pct}%) to‘g‘ri topdim 🎯\n\nSen ham darajangni bilib ol — 12 savol, 7 daqiqa, bepul 👇`;
}

export function diagResult(d: DiagInfo, siteUrl: string, link: string): InlineResult {
  return photoResult({
    id: `diag_${d.attempt_id.slice(0, 8)}`,
    title: `🎯 Diagnostika: ${d.correct}/${d.total}`,
    caption: diagCaption(d),
    button: "🎯 Darajamni bilish",
    photoUrl: `${siteUrl}/share/tavsiya.jpg`,
    link,
  });
}

/** 09.10: sinov imtihoni natijasi (75 ballik shkala) — do‘st taklifi havolasi bilan */
export type MockInfo = { attempt_id: string; scaled: number; max: number; grade: string | null };
export function mockCaption(m: MockInfo): string {
  return `Huquqdan sinov imtihonida <b>${esc(m.scaled)} / ${esc(m.max)}</b> ball${m.grade ? ` (<b>${esc(m.grade)}</b> daraja)` : ""} oldim 📝\n\nSen ham imtihon formatida sinab ko‘r — bepul, natija 75 ballik shkalada 👇`;
}
export function mockResult(m: MockInfo, siteUrl: string, link: string): InlineResult {
  return photoResult({
    id: `mock_${m.attempt_id.slice(0, 8)}`,
    title: `📝 Sinov imtihoni: ${m.scaled}/${m.max}`,
    caption: mockCaption(m),
    button: "📝 Men ham sinab ko‘raman",
    photoUrl: `${siteUrl}/share/tavsiya.jpg`,
    link,
  });
}

/** HTML teglarsiz matn (t.me/share yoki navigator.share zaxirasi uchun) */
export function plainText(html: string): string {
  return html.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s*👇\s*$/u, "").trim();
}
