// DOYSE hamyoni (16.11, egasi: «tanga DOYSE bilan umumiy»): A+ serveri → doyse.uz/api (apps/api/src/apbridge.mjs).
// Faqat server: sir — DOYSE_SSO_SECRET (DOYSE tomonda APLUS_SSO_SECRET bilan bir xil), manzil — DOYSE_API_URL (standart: https://doyse.uz/api).
// Tarmoq yoki sir bo'lmasa — { err: "off" }: ilova ishlayveradi, faqat tanga qismi ko'rinmaydi.
import "server-only";

export type ShopItem = { id: string; ic: string; n: string; d: string; p: number; max: number; cos: boolean };
export type Wallet = { ok: 1; coin: number; fz: number; own: string[]; shop?: ShopItem[] };
export type WalletErr = { err: "off" | "net" | "auth" | "nopk" | "coins" | "dup" | "arg" | "item" | "owned" | "max" | "retry"; need?: number; have?: number };
export type WalletRes = Wallet | WalletErr;
export const isWallet = (r: WalletRes | null | undefined): r is Wallet => Boolean(r && "ok" in r);

/** Narxlar (tanga) — DOYSE mini6.mjs JK bilan bir xil; sinov varianti — 200 */
export const COIN_PRICE = { joker50: 10, jokerMod: 15, variant: 200, duelWin: 10 } as const;

const cache = new Map<number, { t: number; v: Wallet }>();

async function call(a: string, tg: number | null | undefined, extra: Record<string, unknown> = {}): Promise<WalletRes> {
  const sec = process.env.DOYSE_SSO_SECRET;
  if (!sec || sec.length < 32 || !tg) return { err: "off" };
  try {
    const r = await fetch(process.env.DOYSE_API_URL || "https://doyse.uz/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ a, sec, tg, ...extra }),
      signal: AbortSignal.timeout(3500),
      cache: "no-store",
    });
    const j = (await r.json()) as WalletRes;
    if (isWallet(j)) cache.set(tg, { t: Date.now(), v: j });
    return j;
  } catch {
    return { err: "net" };
  }
}

/** Balans (30 soniya keshlanadi — sarlavhadagi belgi har sahifada so'ralmasin) */
export async function walletOf(tg: number | null | undefined, fresh = false): Promise<WalletRes> {
  const c = tg ? cache.get(tg) : null;
  if (!fresh && c && Date.now() - c.t < 30_000 && c.v.shop) return c.v;
  return call("ap.w", tg);
}
/** Tanga berish — `key` bir martalik (masalan «att_<urinish>»), n ≤ 40 */
export const giveCoins = (tg: number | null | undefined, n: number, key: string) => (n > 0 ? call("ap.give", tg, { n: Math.min(40, Math.round(n)), key }) : Promise.resolve<WalletRes>({ err: "arg" }));
export const spendCoins = (tg: number | null | undefined, n: number) => call("ap.spend", tg, { n });
/** Seriya muzlatgichi: bitta ishlatadi (kalit — kunga bir marta) */
export const spendFreeze = (tg: number | null | undefined, key: string) => call("ap.fz", tg, { key });
export const buyItem = (tg: number | null | undefined, id: string) => call("ap.buy", tg, { id });

export const WALLET_ERR: Record<string, string> = {
  off: "Tanga hozircha ishlamayapti.",
  net: "DOYSE bilan aloqa yo‘q — birozdan keyin urinib ko‘ring.",
  nopk: "Tanga DOYSE profilingizda: @doyse_uz_bot ni bir marta oching.",
  coins: "Tanga yetmaydi.",
  owned: "Bu sizda allaqachon bor.",
  max: "Bundan ortiq olib bo‘lmaydi.",
  retry: "Qayta urinib ko‘ring.",
};
