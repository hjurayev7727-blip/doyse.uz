"use client";
// Kichik sozlama va qoralamalar: Telegram CloudStorage (foydalanuvchining barcha qurilmalarida), Telegram'dan tashqarida — localStorage.
// Qiymatlar < 4096 belgi, kalitlar [A-Za-z0-9_-] (lib/miniapp.ts: cloudKey, encodeTextDraft).
import { supports, type CloudStorage } from "@/lib/miniapp";
import { getWebApp } from "./webapp";

const LOCAL_PREFIX = "aplus_cs:";

function cloud(): CloudStorage | null {
  const app = getWebApp();
  return app?.CloudStorage && supports(app, "6.9") ? app.CloudStorage : null;
}

function local<T>(fn: (s: Storage) => T, fallback: T): T {
  try {
    return fn(window.localStorage);
  } catch {
    return fallback;
  }
}

export async function cloudGet(key: string): Promise<string | null> {
  const cs = cloud();
  if (cs) {
    const v = await new Promise<string | null>((resolve) => {
      const timer = window.setTimeout(() => resolve(null), 3000);
      try {
        cs.getItem(key, (err, value) => {
          window.clearTimeout(timer);
          resolve(err ? null : value || null);
        });
      } catch {
        window.clearTimeout(timer);
        resolve(null);
      }
    });
    if (v) return v;
  }
  return local((s) => s.getItem(LOCAL_PREFIX + key), null);
}

/** Ikkala joyga ham yoziladi: bulut ishlamay qolsa ham shu qurilmada tiklanadi */
export function cloudSet(key: string, value: string) {
  local((s) => s.setItem(LOCAL_PREFIX + key, value), undefined);
  const cs = cloud();
  try {
    cs?.setItem(key, value);
  } catch {
    // jimgina
  }
}

export function cloudRemove(key: string) {
  local((s) => s.removeItem(LOCAL_PREFIX + key), undefined);
  const cs = cloud();
  try {
    cs?.removeItem(key);
  } catch {
    // jimgina
  }
}
