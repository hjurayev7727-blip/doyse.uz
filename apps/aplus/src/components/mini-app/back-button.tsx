"use client";
// Telegram BackButton: ichki sahifalarda (tab ildizlarida emas) chap yuqoridagi ona "orqaga" tugmasi.
// Tarix bo'sh bo'lsa (Mini App to'g'ridan-to'g'ri ichki sahifada ochilgan) yoki natija sahifasi bo'lsa — ota bo'limga.
// Himoyalangan test (sinov/musobaqa) davomida yashiriladi: useSuppressBack(true).
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { haptic } from "@/lib/haptic";
import { backTarget, isNestedPath } from "@/lib/miniapp";
import { useTelegramWebApp } from "./main-button";

// ── BackButton'ni vaqtincha o'chirish (test davomida chiqib ketmaslik uchun) ──
let suppressed = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
const readSuppressed = () => suppressed > 0;
const serverSuppressed = () => false;

export function useSuppressBack(active: boolean) {
  useEffect(() => {
    if (!active) return;
    suppressed++;
    emit();
    return () => {
      suppressed--;
      emit();
    };
  }, [active]);
}

export function TelegramBackButton() {
  const app = useTelegramWebApp();
  const path = usePathname();
  const router = useRouter();
  const hidden = useSyncExternalStore(subscribe, readSuppressed, serverSuppressed);
  useEffect(() => {
    const bb = app?.BackButton;
    if (!bb) return;
    if (hidden || !isNestedPath(path)) {
      bb.hide();
      return;
    }
    const onBack = () => {
      haptic.tap();
      const t = backTarget(path, window.history.length);
      if (t.kind === "history") router.back();
      else router.push(t.href);
    };
    bb.onClick(onBack);
    bb.show();
    return () => {
      bb.offClick(onBack);
      bb.hide();
    };
  }, [app, path, router, hidden]);
  return null;
}
