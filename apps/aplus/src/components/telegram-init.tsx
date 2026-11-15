"use client";
import { useEffect } from "react";
import { announceReady } from "@/components/mini-app/webapp";
import { TelegramBackButton } from "@/components/mini-app/back-button";
import { chromeColors, isRealMiniApp, supports, type WebApp } from "@/lib/miniapp";

type TgApp = WebApp;
const markWritable = () => {
  try { if (sessionStorage.getItem("tg-write-ok") === "1") return; sessionStorage.setItem("tg-write-ok", "1"); } catch {}
  void fetch("/api/tg/yozish", { method: "POST" }).catch(() => {});
};

/**
 * Bot xabar yubora olishi uchun ruxsat: Mini App'ni /start'siz (startapp havolasi) ochganlarga eslatma va takliflar yetishi kerak.
 * Ruxsat allaqachon bo'lsa — serverda belgilanadi; bo'lmasa — bir marta Telegram'ning o'z oynasi bilan so'raladi.
 */
function ensureWriteAccess(app: TgApp) {
  const allowed = app.initDataUnsafe?.user?.allows_write_to_pm;
  if (allowed) return markWritable();
  try {
    if (localStorage.getItem("tg-write-asked") === "1") return;
    localStorage.setItem("tg-write-asked", "1");
  } catch {
    return;
  }
  window.setTimeout(() => app.requestWriteAccess?.((granted) => { if (granted) markWritable(); }), 2500);
}
const SDK = "https://telegram.org/js/telegram-web-app.js";

/** Telegram ichida ochilganmi: /tg dan kelgan sessiya, Telegram webview yoki Telegram Web iframe'i */
function inTelegram() {
  const w = window as unknown as { TelegramWebviewProxy?: unknown };
  try {
    if (location.hash.includes("tgWebAppData") || sessionStorage.getItem("tg") === "1") return true;
  } catch {}
  return Boolean(w.TelegramWebviewProxy) || /Telegram/i.test(navigator.userAgent);
}

const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name);

/**
 * Mavzu Telegram'ga ergashadi: <html data-theme> = colorScheme (Telegram'dan tashqarida — prefers-color-scheme),
 * sarlavha, fon va pastki panel ranglari A+ tokenlariga (--card / --bg) moslanadi.
 */
function syncTheme(app: TgApp) {
  const scheme = "light" as const;   // 15.11 (egasi): faqat yorug' tema (Telegram qorong'i bo'lsa ham)
  document.documentElement.dataset.theme = scheme;
  requestAnimationFrame(() => {
    const c = chromeColors(scheme, cssVar);
    try {
      if (supports(app, "6.9")) app.setHeaderColor?.(c.header); // ixtiyoriy hex rang — 6.9 dan
      if (supports(app, "6.1")) app.setBackgroundColor?.(c.bg);
      if (supports(app, "7.10")) app.setBottomBarColor?.(c.bottom);
    } catch {
      // eski mijoz — ranglarsiz davom etamiz
    }
  });
}

/**
 * Mini App: har bir sahifa yuklanganda Telegram SDK'si yuklanib, ready() chaqiriladi.
 * Aks holda Telegram (/tg dan keyingi yangi sahifada) ilovani "yuklanmoqda" deb hisoblab, bosishlarni to'sadi.
 * Skript gidratatsiyadan keyin qo'shiladi — u <html> ga style yozadi (oldinroq bo'lsa mismatch).
 * Shu yerda: mavzu sinxroni, ichki sahifalarda ona BackButton, SDK tayyor hodisasi.
 */
export function TelegramInit() {
  useEffect(() => {
    if (!inTelegram()) return;
    try {
      sessionStorage.setItem("tg", "1");
    } catch {}
    let app: TgApp | undefined;
    const onTheme = () => app && syncTheme(app);
    const done = () => {
      app = (window as unknown as { Telegram?: { WebApp?: TgApp } }).Telegram?.WebApp;
      app?.ready();
      app?.expand();
      if (app && isRealMiniApp(app)) {
        syncTheme(app);
        app.onEvent?.("themeChanged", onTheme);
        ensureWriteAccess(app);
      }
      announceReady();
    };
    if ((window as unknown as { Telegram?: { WebApp?: TgApp } }).Telegram?.WebApp) {
      done();
      return () => app?.offEvent?.("themeChanged", onTheme);
    }
    let s = document.querySelector<HTMLScriptElement>(`script[src="${SDK}"]`);
    if (!s) {
      s = document.createElement("script");
      s.src = SDK;
      s.async = true;
      document.head.appendChild(s);
    }
    s.addEventListener("load", done, { once: true });
    return () => {
      s?.removeEventListener("load", done);
      app?.offEvent?.("themeChanged", onTheme);
    };
  }, []);
  return <TelegramBackButton />;
}
