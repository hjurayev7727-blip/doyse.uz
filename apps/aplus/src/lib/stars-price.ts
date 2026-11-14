/** Telegram Stars narxi: so'mdan ~20% arzonroq (≈250 so'm = 1⭐), 10 ga yaxlitlanadi. 300 000 → 1 200⭐, 29 000 → 120⭐ */
export function starsFor(priceUzs: number): number {
  return Math.max(10, Math.round(priceUzs / 250 / 10) * 10);
}
