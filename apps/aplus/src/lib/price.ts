// Narx yordamchilari — sof funksiyalar (bot, sahifalar va testlar ishlatadi).
// Kelishuv: asosiy narxlar 1 oy — 49 000, 3 oy — 129 000 (plans.list_price_uzs); price_uzs kichik bo'lsa — chegirma.

/** Chegirma foizi (asosiy narx bo'lsa va joriy narxdan katta bo'lsa), aks holda null */
export function discountPct(price: number, list: number | null | undefined): number | null {
  return list && list > price ? Math.round((100 * (list - price)) / list) : null;
}

/** "4-oktabr": chegirma tugash sanasi (Toshkent vaqti) */
export function saleUntilText(iso: string): string {
  const d = new Date(Date.parse(iso) + 5 * 3600_000);
  const months = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
  return `${d.getUTCDate()}-${months[d.getUTCMonth()]}`;
}
