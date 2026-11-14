"use client";
// Mini App yordamchilari. Telegram MainButton ishlatilmaydi: 06.11 ba'zi mijozlarda chiqmay, talabalar javob bera olmadi.
import { useEffect, useSyncExternalStore } from "react";
import { getWebApp, subscribeWebApp } from "./webapp";

const noApp = () => undefined;

/** Joriy Mini App obyekti (SDK yuklangach yangilanadi); Telegram'dan tashqarida — undefined */
export function useTelegramWebApp() {
  return useSyncExternalStore(subscribeWebApp, getWebApp, noApp);
}

/** Vazifa/sinov ishlanayotganda pastki menyu yashiriladi: savolga joy qoladi (boshqa sahifalarda menyu turadi) */
export function useHideTabs(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const root = document.documentElement;
    root.dataset.tgFocus = "1";
    return () => {
      delete root.dataset.tgFocus;
    };
  }, [on]);
}
