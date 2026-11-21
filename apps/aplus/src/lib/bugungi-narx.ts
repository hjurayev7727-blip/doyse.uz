// «Bugungi narx» (egasi 16.11, 9-poll): A+ to'lov sahifasi va landing DOYSE tariflarini ko'rsatadi — Premium va VIP.
// A+ ning o'z `plans` tariflari ko'rinishdan yashirilgan (jadval va eski to'lov kodi turibdi). Sof modul: server ham, mijoz ham ishlatadi.

/** DOYSE ommaviy statistikasidagi narxlar (`/api?action=stats` → p): m — Premium oylik, mw — uning odatiy narxi, v — VIP (30 kun), vw — VIP odatiy */
export type DoyseNarx = { m: number; mw: number; v: number; vw: number };

// shortcut: DOYSE javob bermasa — 16.11 qaroridagi narxlar; admin narxni o'zgartirsa va DOYSE uzoq yiqilsa eski raqam ko'rinadi — kerak bo'lsa A+ sozlamasiga ko'chiriladi
export const NARX_ZAXIRA: DoyseNarx = { m: 19990, mw: 100000, v: 49990, vw: 300000 };

export const DOYSE_BOT = "doyse_uz_bot";
/** Telegram ichida: DOYSE Mini App to'lov oynasi (m6.js m6route: «prem» → paySheet; VIP uchun alohida param yo'q — oynada VIP sukut bo'yicha tanlangan) */
export const DOYSE_PAY_TG = `https://t.me/${DOYSE_BOT}?startapp=prem`;
/** Brauzerda: doyse.uz narxlar sahifasi */
// 21.11 (egasi, 4 poll): doyse.uz yopiq — veb havola o'rniga ham DOYSE bot Mini App
export const DOYSE_PAY_WEB = DOYSE_PAY_TG;

const int = (x: unknown) => (Number.isFinite(Number(x)) && Number(x) > 0 ? Math.round(Number(x)) : 0);

/** stats javobidan narxlar; Premium yoki VIP narxi kelmasa — butunlay zaxira (bir karta DOYSE dan, biri zaxiradan aralashmasin) */
export function parseNarx(j: unknown): DoyseNarx {
  const p = (j as { p?: Record<string, unknown> } | null)?.p;
  const r = { m: int(p?.m), mw: int(p?.mw), v: int(p?.v), vw: int(p?.vw) };
  return r.m && r.v ? r : NARX_ZAXIRA;
}

/** Chegirma foizi: round((1 − narx/odatiy)·100); odatiy yo'q yoki narxdan katta emas — 0 (chizilgan narx ko'rsatilmaydi) */
export const chegirma = (narx: number, odatiy: number) => (odatiy > narx && narx > 0 ? Math.round((1 - narx / odatiy) * 100) : 0);

/** 100000 → «100 000» (oddiy bo'shliq — bot matnlari va testlar bilan bir xil) */
export const som = (n: number) => new Intl.NumberFormat("ru-RU").format(n).replace(/\s/g, " ");

const TASHKENT = 5 * 3600_000;   // UTC+5, yozgi vaqt yo'q
/** Toshkent vaqti bilan bugungi 23:59:59 gacha qolgan soniya (0…86399); yarim tunda yana 86399 dan boshlanadi */
export function qolganSoniya(nowMs: number): number {
  const kun = (((nowMs + TASHKENT) % 86_400_000) + 86_400_000) % 86_400_000;
  return 86_399 - Math.floor(kun / 1000);
}
/** 3725 → «01:02:05» */
export const hms = (s: number) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((x) => String(x).padStart(2, "0")).join(":");

/** Bot xabari uchun narx qatorlari (HTML) — «odatiy narx» so'zi bilan, bugun 23:59 gacha */
export function narxQatorlar(p: DoyseNarx): string {
  const q = (nom: string, narx: number, odatiy: number) =>
    `💎 ${nom} — <b>${som(narx)} so‘m</b>${chegirma(narx, odatiy) ? ` (odatiy narx <s>${som(odatiy)}</s>, −${chegirma(narx, odatiy)}%)` : ""}`;
  return `${q("Premium (oylik)", p.m, p.mw)}\n${q("VIP (30 kun)", p.v, p.vw)}\nBugungi narx — bugun 23:59 gacha.`;
}
