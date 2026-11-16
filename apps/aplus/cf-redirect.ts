// 16.11 (egasi qarori): A+ manzili — huquq.doyse.uz. Eski workers.dev hostiga brauzer bilan kirganlar 301 bilan yangi manzilga o'tadi.
// /api/* (Telegram webhook, DOYSE uzatgan Payme, DOYSE ko'prigi, cron) va /auth/* (boshlangan Google kirishi) eski hostda ham ishlaydi.
// Faqat aynan prod host: aplus-preview, Service Binding (https://aplus/...) va boshqa hostlarga tegilmaydi.
export const OLD_HOST = "aplus.hjurayev7727.workers.dev";
export const NEW_ORIGIN = "https://huquq.doyse.uz";

export function oldHostRedirect(req: Request): Response | null {
  if (req.method !== "GET" && req.method !== "HEAD") return null;
  const u = new URL(req.url);
  if (u.hostname !== OLD_HOST) return null;
  if (/^\/(api|auth)(\/|$)/.test(u.pathname)) return null;
  return Response.redirect(NEW_ORIGIN + u.pathname + u.search, 301);
}
