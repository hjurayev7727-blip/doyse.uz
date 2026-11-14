// Telegram Mini App ichida yengil tebranish (HapticFeedback). Telegram'dan tashqarida — hech narsa qilmaydi.
import { isRealMiniApp, type Haptic, type WebApp } from "@/lib/miniapp";

function hf(): Haptic | undefined {
  if (typeof window === "undefined") return undefined;
  const app = (window as unknown as { Telegram?: { WebApp?: WebApp } }).Telegram?.WebApp;
  // SDK oddiy brauzerda ham yuklanishi mumkin — faqat haqiqiy Mini App'da
  return isRealMiniApp(app) ? app?.HapticFeedback : undefined;
}

function safe(fn: (h: Haptic) => void) {
  return () => {
    try {
      const h = hf();
      if (h) fn(h);
    } catch {
      // eski mijoz — jimgina
    }
  };
}

export const haptic = {
  /** Tugma bosilishi */
  tap: safe((h) => h.impactOccurred("light")),
  /** Tab almashinuvi */
  select: safe((h) => h.selectionChanged()),
  /** To'g'ri javob, test yakuni, to'lov */
  success: safe((h) => h.notificationOccurred("success")),
  /** Xato javob */
  error: safe((h) => h.notificationOccurred("error")),
  warning: safe((h) => h.notificationOccurred("warning")),
  /** Asosiy tugma (v6g) */
  medium: safe((h) => h.impactOccurred("medium")),
  /** Kombo 5/10/15 (v6g) */
  heavy: safe((h) => h.impactOccurred("heavy")),
};
