// 12.12.2026 (Sultan, «A+ botini Doyse'ga ulash»): @aplushuquq_bot tugmalari endi Doyse ilovasini (mini.doyse.uz) ochadi.
// Yoqish — Worker o'zgaruvchisi DOYSE_ULASH=1 (o'chirish — 0 yoki yo'q; kodni qaytarmasdan orqaga).
// Doyse'da bor joylar → mini.doyse.uz/aplus?keyin=<A+ yo'li> (Doyse o'zi tanishuv ekrani va mos sahifani ochadi, apps/sayt/src/pages/aplus.js).
// Doyse'da hali yo'qlari (Premium, kitob do'koni, Elchi, duel/do'st taklifi, guruhga qo'shilish, kunlik/sinov, admin) — eskicha huquq.doyse.uz/tg (B6).
// XARITA apps/sayt/src/pages/aplus.js dagi bilan bir xil bo'lishi shart (tests/doyse-ulash.test.ts tekshiradi).

export const DOYSE_MINI = "https://mini.doyse.uz";
export const DOYSE_WEB = "https://doyse.uz";

export const DOYSE_XARITA: Record<string, string> = {
  "/app": "",
  "/app/aplus": "",
  "/app/dars": "/dars",
  "/app/dars?tolov=1": "/dars/yozilish",
  "/app/dars/oqish/bugun": "/dars/material",
  "/app/mashq": "/sertifikat",
  "/app/imtihon": "/sertifikat/sinov",
  "/app/musobaqa": "/musobaqa",
  "/app/natijalar": "/kabinet/natijalar",
  "/app/natijalar/haftalik": "/kabinet/natijalar",
  "/app/reyting": "/kabinet/natijalar?t=reyting",
  "/app/profil": "/kabinet",
  "/app/yordam": "/yordam",
  "/app/premium": "/tariflar",
};

/** A+ yo'li → Doyse yo'li. "" — o'z joyi (guruh a'zosi → Dars, aks holda Sertifikat); null — Doyse'da hali yo'q. */
export function doyseYoli(apYol: string): string | null {
  if (apYol in DOYSE_XARITA) return DOYSE_XARITA[apYol];
  const yol = apYol.split("?")[0];
  if (/^\/app\/musobaqa\/[\w-]+$/.test(yol)) return "/musobaqa";
  return yol in DOYSE_XARITA ? DOYSE_XARITA[yol] : null;
}

/** Hammaga yoqilganmi (DOYSE_ULASH=1). Cronlar, xabar tugmalari va huquq.doyse.uz yo'naltirishi faqat shunda o'zgaradi. */
export const ulashYoqilgan = (v: string | undefined = process.env.DOYSE_ULASH) => v === "1";
/** Shu odam uchun bot yopiqmi: DOYSE_ULASH=1 yoki sinov ro'yxati (DOYSE_ULASH=1912830573,…) — B10: avval faqat Sultan hisobida */
export function ulashTg(tg: number, v: string | undefined = process.env.DOYSE_ULASH): boolean {
  if (v === "1") return true;
  return (v ?? "").split(",").map((x) => x.trim()).filter(Boolean).includes(String(tg));
}

/** Bot tugmasi uchun Doyse manzili; null — eski A+ da qoladi */
export function doyseMiniUrl(apYol: string, yoqilgan = ulashYoqilgan()): string | null {
  if (!yoqilgan || doyseYoli(apYol) == null) return null;
  return apYol === "/app" ? `${DOYSE_MINI}/aplus` : `${DOYSE_MINI}/aplus?keyin=${encodeURIComponent(apYol)}`;
}

// B2: huquq.doyse.uz ning ochiq sahifalari (brauzer, GET) 301 bilan doyse.uz ga. /api, /auth, /tg, /kirish, /admin, /ustoz va
// Doyse'da hali yo'q /app sahifalari tegilmaydi — bot, Payme, Doyse ko'prigi va B6 sahifalari ishlashda qoladi.
const OCHIQ: Record<string, string> = { "/": "/sertifikat", "/maxfiylik": "/maxfiylik", "/shartlar": "/shartlar", "/offline": "/" };

export function huquqRedirect(req: Request, yoqilgan: boolean): Response | null {
  if (!yoqilgan || (req.method !== "GET" && req.method !== "HEAD")) return null;
  const u = new URL(req.url);
  if (u.hostname !== "huquq.doyse.uz") return null;
  const p = u.pathname.replace(/\/+$/, "") || "/";
  if (p in OCHIQ) return Response.redirect(DOYSE_WEB + OCHIQ[p], 301);
  if (p === "/app" || p.startsWith("/app/")) {
    const d = doyseYoli(p + u.search);
    if (d != null) return Response.redirect(DOYSE_WEB + (d || "/sertifikat"), 301);
  }
  return null;
}

// A+ bot yopildi (17:24, Sultan): shaxsiy chatda har qanday xabarga — shu javob. Xodimlar (admin/ustoz) va to'lov tizimi xabarlari eskicha.
export const DOYSE_BOT = "doyse_uz_bot";
export const DOYSE_BOT_START = `https://t.me/${DOYSE_BOT}?start=aplus`;
export const YOPIQ_MATN =
  "🎓 <b>A+ Huquq endi Doyse’da!</b>\n\n" +
  "Bu bot endi ishlamaydi. Natijalaringiz, Premium, coin va A+ guruhingiz Doyse’ga o‘tdi — hech narsa yo‘qolmadi.\n\n" +
  "👇 <b>Doyse botini oching va START bosing</b>: eslatmalar, kunlik vazifa va to‘lovlar endi o‘sha yerda.";
export const yopiqKb = () => [
  [{ text: "🚀 Doyse botini ochish", url: DOYSE_BOT_START }],
  [{ text: "📱 Ilovani hozir ochish", web_app: { url: `${DOYSE_MINI}/aplus` } }],
];
