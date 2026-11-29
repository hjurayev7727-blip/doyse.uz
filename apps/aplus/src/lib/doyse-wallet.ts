// Doyse hamyoni (16.11, egasi: «tanga Doyse bilan umumiy»): A+ serveri → doyse.uz/api (apps/api/src/apbridge.mjs).
// Faqat server: sir — DOYSE_SSO_SECRET (Doyse tomonda APLUS_SSO_SECRET bilan bir xil), manzil — DOYSE_API_URL (standart: https://doyse.uz/api).
// Tarmoq yoki sir bo'lmasa — { err: "off" }: ilova ishlayveradi, faqat tanga qismi ko'rinmaydi.
import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type ShopItem = { id: string; ic: string; n: string; d: string; p: number; max: number; cos: boolean };
export type Wallet = { ok: 1; coin: number; fz: number; own: string[]; shop?: ShopItem[] };
export type WalletErr = { err: "off" | "net" | "auth" | "nopk" | "coins" | "dup" | "arg" | "item" | "owned" | "max" | "retry"; need?: number; have?: number };
export type WalletRes = Wallet | WalletErr;
export const isWallet = (r: WalletRes | null | undefined): r is Wallet => Boolean(r && "ok" in r);

/** Narxlar (tanga) — Doyse mini6.mjs JK bilan bir xil; sinov varianti — 200 */
export const COIN_PRICE = { joker50: 10, jokerMod: 15, variant: 200, duelWin: 10 } as const;
/** Bir kunda A+ dan ishlab olinadigan eng ko'p tanga (Premium cheksiz yechadi — iqtisod shishmasin). 16.11: egasi tasdig'i kutilmoqda */
export const COIN_DAY_MAX = 200;
/** A+ do'konida sotiladigan tovarlar: «hat» (qalpoq) va «bg» (guvohnoma foni) A+ da hali chizilmaydi — chizilguncha sotilmaydi */
export const SHOP_IDS = ["fz", "fr_oltin"] as const;
/** Doyse boti (profil yo'q — «nopk» bo'lsa shu bot ochiladi) */
export const DOYSE_BOT = "doyse_uz_bot";

// Balans keshi (bitta server nusxasida): muvaffaqiyatli — 30 s; Doyse profili yo'q («nopk») — 1 daqiqa (Profil sahifasida har safar so'ralmasin;
// Do'kon esa har doim yangisini so'raydi — botni ochgandan keyin darhol ishlasin).
const cache = new Map<number, { t: number; v: WalletRes }>();
const TTL = { ok: 30_000, nopk: 60_000 };

async function hmacHex(secret: string, msg: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function call(a: string, tg: number | null | undefined, extra: Record<string, unknown> = {}): Promise<WalletRes> {
  const sec = process.env.DOYSE_SSO_SECRET;
  if (!sec || sec.length < 32 || !tg) return { err: "off" };
  try {
    // imzo: x-ap-sig = hex(HMAC-SHA256(sir, ts + "." + tana)), ±5 daqiqa (apbridge.mjs) — sir tanada yuborilmaydi
    const body = JSON.stringify({ a, tg, ...extra });
    const ts = String(Date.now());
    const r = await fetch(process.env.DOYSE_API_URL || "https://doyse.uz/api", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-ap-ts": ts, "x-ap-sig": await hmacHex(sec, `${ts}.${body}`) },
      body,
      signal: AbortSignal.timeout(3500),
      cache: "no-store",
    });
    const j = (await r.json()) as WalletRes;
    if (a === "ap.w" && (isWallet(j) || j.err === "nopk")) cache.set(tg, { t: Date.now(), v: j });
    else if (a !== "ap.cap") cache.delete(tg);   // tanga o'zgardi — keyingi ko'rishda yangisi
    return j;
  } catch {
    return { err: "net" };
  }
}

/** Balans va do'kon (faqat Profil va Do'kon sahifalarida so'raladi — Doyse bazasi o'qishini tejash) */
export async function walletOf(tg: number | null | undefined, fresh = false): Promise<WalletRes> {
  const c = tg ? cache.get(tg) : null;
  if (c && !fresh && Date.now() - c.t < (isWallet(c.v) ? TTL.ok : TTL.nopk)) return c.v;
  return call("ap.w", tg);
}
/** Tanga berish — `key` bir martalik (masalan «att_<urinish>»), n ≤ 40 */
export const giveCoins = (tg: number | null | undefined, n: number, key: string) => (n > 0 ? call("ap.give", tg, { n: Math.min(40, Math.round(n)), key }) : Promise.resolve<WalletRes>({ err: "arg" }));
/**
 * Tanga ishlab olish: kunlik chegara (COIN_DAY_MAX, coin_quota — migratsiya 115) ichida beradi.
 * Qaytaradi: haqiqatan berilgan (yoki shu kalit bilan avval berilgan) tanga; 0 — berilmadi (profil yo'q, ko'prik yiqilgan, chegara).
 */
export async function earnCoins(userId: string, tg: number | null | undefined, n: number, key: string): Promise<number> {
  if (!tg || n <= 0) return 0;
  const db = createSupabaseAdmin();
  const { data, error } = await db.rpc("coin_quota", { p_user: userId, p_n: Math.min(40, Math.round(n)), p_max: COIN_DAY_MAX });
  const take = error ? Math.min(40, Math.round(n)) : Number(data ?? 0);   // 115 qo'llanmagan bo'lsa — chegarasiz (eski xulq)
  if (take <= 0) return 0;
  const r = await giveCoins(tg, take, key);
  const given = isWallet(r) || r.err === "dup";
  if ((!given || ("err" in r && r.err === "dup")) && !error) await db.rpc("coin_quota", { p_user: userId, p_n: -take, p_max: COIN_DAY_MAX });
  return given ? take : 0;
}
/**
 * Tanga yechish. `key` — shu xarid uchun bir xil (masalan «var_<foydalanuvchi>_<raqam>»): javob kelmasa bir marta qayta so'raladi,
 * Doyse o'sha kalitni ikkinchi marta yechmaydi ({ dup: 1 } — muvaffaqiyat).
 */
export async function spendCoins(tg: number | null | undefined, n: number, key: string): Promise<WalletRes> {
  const r = await call("ap.spend", tg, { n, key });
  return "err" in r && r.err === "net" ? call("ap.spend", tg, { n, key }) : r;
}
/** Seriya muzlatgichi: bitta ishlatadi (kalit — kunga bir marta) */
export const spendFreeze = (tg: number | null | undefined, key: string) => call("ap.fz", tg, { key });
/** Do'kon xaridi; `key` — shu xarid uchun bir xil (ikki bosishda ikki marta yechilmaydi) */
export const buyItem = (tg: number | null | undefined, id: string, key: string) => call("ap.buy", tg, { id, key });
/**
 * Bot xabari kunlik chegarasi (ikki bot birga — 3 ta/kun; apps/api xabarcap.mjs, ko'prik «ap.cap»).
 * null — ko'prik javob bermadi (A+ o'z hisobiga o'tadi).
 */
export async function capAllow(tg: number, kind: string): Promise<boolean | null> {
  const r = (await call("ap.cap", tg, { kind })) as WalletRes & { allow?: boolean };
  return typeof r.allow === "boolean" ? r.allow : null;
}

export const WALLET_ERR: Record<string, string> = {
  off: "Tanga hozircha ishlamayapti.",
  net: "Doyse bilan aloqa yo‘q — birozdan keyin urinib ko‘ring.",
  nopk: "Tanga Doyse profilingizda: @doyse_uz_bot ni bir marta oching.",
  coins: "Tanga yetmaydi.",
  owned: "Bu sizda allaqachon bor.",
  max: "Bundan ortiq olib bo‘lmaydi.",
  retry: "Qayta urinib ko‘ring.",
};
