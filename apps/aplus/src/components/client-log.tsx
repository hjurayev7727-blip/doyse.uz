"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

let sent = 0;
function send(kind: string, message?: string, extra?: Record<string, unknown>) {
  if (sent++ > 60) return;
  const body = JSON.stringify({ kind, url: location.pathname + location.search, message: message?.slice(0, 2000), extra });
  try {
    if (!navigator.sendBeacon?.("/api/klog", new Blob([body], { type: "application/json" }))) {
      fetch("/api/klog", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {});
    }
  } catch {}
}

/** Telegram ichida ekanmi (Mini App) — iframe yoki Telegram webview */
function inTelegram() {
  const w = window as unknown as { TelegramWebviewProxy?: unknown; Telegram?: unknown };
  return window.self !== window.top || Boolean(w.TelegramWebviewProxy) || /Telegram/i.test(navigator.userAgent) || sessionStorage.getItem("tg") === "1";
}

/** 10.10: Mini App holat beacon'lari (tg-hydrated/tg-down/tg-sdk) — sessiyaning ~10% ida; qaror sessiyaga bir marta. Xatolar — doim. */
function sampled() {
  try {
    let v = sessionStorage.getItem("klog");
    if (v == null) sessionStorage.setItem("klog", (v = Math.random() < 0.1 ? "1" : "0"));
    return v === "1";
  } catch {
    return false;
  }
}

/** Skelet: loading.tsx (role/aria-label) yoki Suspense fallback (data-skeleton) */
const SKELETON = '[role="status"][aria-label="Yuklanmoqda"], [data-skeleton]';
/** Oqim qotganmi: skelet hali turibdi; needPending — React yuborgan, lekin $RS joyiga qo'ymagan bo'lak (div[hidden] id="S:…") ham bor */
export function streamStuck(d: Pick<Document, "querySelector">, needPending: boolean) {
  return Boolean(d.querySelector(SKELETON)) && (!needPending || Boolean(d.querySelector('div[hidden][id^="S:"]')));
}
/** Shu sahifa uchun bir martalik qayta yuklash */
function recover() {
  const key = "rs:" + location.pathname;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, "1");
  send("rs-recover", location.pathname);
  location.reload();
}

/** Mijoz xatolarini va Mini App'dagi bosish/o'tish holatini serverga yozadi (diagnostika). */
export function ClientLog() {
  const router = useRouter();
  useEffect(() => {
    const onErr = (e: ErrorEvent) => {
      const stack = String(e.error?.stack ?? "");
      if (e.message === "Script error." && !e.filename) return;   // 09.10: boshqa domen skripti (Telegram SDK) — ma'lumotsiz shovqin
      send("error", `${e.message} @ ${e.filename}:${e.lineno}`, { stack: stack.slice(0, 1500) });
      // 09.10: React streaming ($RS) bo'lakni topa olmadi (ba'zi Telegram-Android mijozlari DOM ga aralashadi) — sahifa
      // «Yuklanmoqda» skeletida qotib qoladi. 1,5 s dan keyin skelet hali ko'rinsa — shu sahifa uchun bir marta qayta yuklaymiz.
      if (/parentNode/.test(e.message) && /\$RS/.test(stack)) setTimeout(() => streamStuck(document, false) && recover(), 1500);
    };
    // 10.10: xato chiqmasa ham — 5 s dan keyin skelet (sahifa yoki Suspense) turibdi va kelgan bo'lak joyiga qo'yilmagan bo'lsa
    // 11.10: RS_GUARD bo'lakni 2 s kutib topa olmasa (__rsLost) — avval yumshoq yangilash (RSC orqali, HTML oqimisiz),
    // 4 s dan keyin ham skelet tursa — bir martalik qayta yuklash
    let softTimer = 0;
    const stuckTimer = window.setTimeout(() => {
      const lost = (window as unknown as { __rsLost?: number }).__rsLost ?? 0;
      if (!lost && !streamStuck(document, true)) return;
      send("rs-soft", location.pathname, { lost });
      router.refresh();
      softTimer = window.setTimeout(() => streamStuck(document, false) && recover(), 4000);
    }, 3000);
    const onRej = (e: PromiseRejectionEvent) => send("rejection", String(e.reason?.stack ?? e.reason).slice(0, 2000));
    window.addEventListener("error", onErr);
    window.addEventListener("unhandledrejection", onRej);
    if (!inTelegram()) return () => { window.clearTimeout(stuckTimer); window.clearTimeout(softTimer); window.removeEventListener("error", onErr); window.removeEventListener("unhandledrejection", onRej); };

    sessionStorage.setItem("tg", "1");
    const sample = sampled();
    if (sample) send("tg-hydrated", undefined, {
      framed: window.self !== window.top,
      sw: Boolean(navigator.serviceWorker?.controller),
      w: window.innerWidth,
      h: window.innerHeight,
    });
    // Bosishdan keyin 4 soniyada sahifa o'zgarmasa — qayd qilamiz
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a,button,label,select,input") ?? (e.target as Element | null);
      if (!a) return;
      const before = location.pathname + location.search;
      const target = a.getAttribute("href") ?? a.textContent?.trim().slice(0, 40) ?? "";
      const prevented = e.defaultPrevented;
      // 09.10: faqat o'tish kutilgan (havola yoki forma tugmasi), lekin 4 s da sahifa o'zgarmagan bosishlar — izohdagidek.
      // Avval har bir bosish yozilardi (kuniga ~18 000 qator).
      const nav = a.matches("a[href]") || Boolean(a.closest("form") && a.matches("button:not([type=button])"));
      if (!nav) return;
      setTimeout(() => {
        const after = location.pathname + location.search;
        if (before !== after) return;
        send("tg-click", target, { before, after, moved: false, prevented, tag: a.tagName });
      }, 4000);
    };
    document.addEventListener("click", onClick, true);
    let downs = 0;
    const onDown = (e: Event) => {
      if (downs++ > 12) return;
      const p = e as PointerEvent;
      const t = e.target as Element | null;
      send("tg-down", e.type, { x: p.clientX, y: p.clientY, tag: t?.tagName, cls: String(t?.className ?? "").slice(0, 60) });
    };
    if (sample) {
      window.addEventListener("pointerdown", onDown, true);
      window.addEventListener("touchstart", onDown, true);
    }
    if (sample) setTimeout(() => {
      const tg = (window as unknown as { Telegram?: { WebApp?: { platform?: string; version?: string; isExpanded?: boolean } } }).Telegram?.WebApp;
      send("tg-sdk", tg ? "loaded" : "missing", { platform: tg?.platform, version: tg?.version, expanded: tg?.isExpanded, vis: document.visibilityState, focus: document.hasFocus() });
    }, 3000);
    return () => {
      window.clearTimeout(stuckTimer); window.clearTimeout(softTimer);
      window.removeEventListener("error", onErr);
      window.removeEventListener("unhandledrejection", onRej);
      document.removeEventListener("click", onClick, true);
    };
  }, [router]);
  return null;
}
