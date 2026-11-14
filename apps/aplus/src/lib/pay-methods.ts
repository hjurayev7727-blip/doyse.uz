// To'lov usullari tartibi — sof funksiyalar (PayMethods komponenti va testlar ishlatadi).
// 09.10 qarori: Payme — ASOSIY usul (yoqilgan bo'lsa birinchi, ajratilgan, «Tavsiya etiladi»).
// Stars va qo'lda to'lov (karta + chek) — pastda, ikkinchi darajali.

export type PayMethodKey = "payme" | "stars" | "manual";

/** Ko'rinish tartibi va asosiy usul. Payme o'chiq bo'lsa — Stars asosiy, Payme oxirida «Tez orada». */
export function payMethodLayout(paymeEnabled: boolean): { primary: PayMethodKey; order: PayMethodKey[] } {
  return paymeEnabled
    ? { primary: "payme", order: ["payme", "stars", "manual"] }
    : { primary: "stars", order: ["stars", "manual", "payme"] };
}

export const PAYME_RECOMMENDED = "Tavsiya etiladi";
export const PAYME_HINT = "Uzcard yoki Humo karta — bir daqiqada, chek shart emas";
