// Musobaqa natija kartochkasi va oraliq natija posti — sof matn yordamchilari (testlanadi).
import { esc } from "@/lib/bot/api";

/** Kartochkadagi ism: faqat harf, raqam va oddiy belgilar (bezakli Unicode shriftda chiqmaydi) */
export function cardName(full: string | null | undefined): string {
  const clean = (full ?? "").normalize("NFKC").replace(/[^\p{L}\p{N}\s.'’‘ʻʼ-]/gu, " ").replace(/\s+/g, " ").trim();
  const name = clean.length > 32 ? `${clean.slice(0, 31).trim()}…` : clean;
  return name.length >= 2 ? name : "Ishtirokchi";
}

export const rankLabel = (rank: number) => `${rank}-o‘rin`;

export type CardInfo = { attempt_id: string; title: string; rank: number; correct: number; total: number; participants: number };

/** Botdagi kartochka izohi (ishtirokchining o‘ziga) */
export function cardCaption(c: CardInfo): string {
  const head = c.rank <= 3 ? `🏆 <b>Tabriklaymiz — ${rankLabel(c.rank)}!</b>` : `🏁 <b>Natijangiz: ${rankLabel(c.rank)}</b>`;
  return [
    head,
    "",
    `«${esc(c.title)}» · ${c.participants} ishtirokchi orasida`,
    `🎯 ${c.correct} / ${c.total} to‘g‘ri javob`,
    "",
    "Kartochkani do‘stlaringizga yuboring — kim ko‘proq topadi? 👇",
  ].join("\n");
}

/** Do‘stlarga ulashiladigan kartochka izohi (inline) */
export function cardShareCaption(c: CardInfo): string {
  return `Men «${esc(c.title)}» huquq musobaqasida <b>${rankLabel(c.rank)}</b>ni oldim — ${c.correct} / ${c.total} 🏁\n\nSen ham kuchingni sinab ko‘r 👇`;
}

/** Kanal: musobaqa davomida oraliq natija (necha kishi tugatgani aytilmaydi) */
export function interimText(p: { title: string; participants: number; best: number; total: number; ends: string; prize: boolean }): string {
  return [
    `🔥 <b>${esc(p.title)} — qizg‘in pallada!</b>`,
    "",
    `👥 Musobaqani <b>${p.participants} kishi</b> boshladi`,
    p.best > 0 ? `🎯 Hozircha eng yuqori natija — <b>${p.total} tadan ${p.best} ta</b> to‘g‘ri javob` : "",
    "",
    `Yetakchilikni qo‘lga olish hali mumkin — musobaqa <b>${esc(p.ends)} gacha</b> davom etadi.`,
    p.prize ? "🥇 1-o‘ringa — 1 oylik Premium" : "",
    "",
    "Siz ham boshlang yoki do‘stingizni bellashuvga chorlang 👇",
  ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}
