// Telegram Mini App SDK (telegram-web-app.js) bilan ishlash: "Mini App ichidamizmi?" va tayyorlik hodisasi.
// SDK'ni TelegramInit yuklaydi; yuklangach TG_READY_EVENT tarqatiladi (BackButton shundan keyin ishlaydi).
import { isRealMiniApp, type WebApp } from "@/lib/miniapp";

export const TG_READY_EVENT = "aplus:tg-ready";

function rawWebApp(): WebApp | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { Telegram?: { WebApp?: WebApp } }).Telegram?.WebApp;
}

/** Haqiqiy Mini App ichida — SDK obyekti, aks holda undefined (oddiy brauzer, Telegram'ning ichki brauzeri) */
export function getWebApp(): WebApp | undefined {
  const app = rawWebApp();
  return isRealMiniApp(app) ? app : undefined;
}

/** useSyncExternalStore uchun: SDK tayyor bo'lganda qayta o'qiladi */
export function subscribeWebApp(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(TG_READY_EVENT, cb);
  return () => window.removeEventListener(TG_READY_EVENT, cb);
}

export function announceReady() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(TG_READY_EVENT));
}
