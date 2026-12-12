"use client";
import Script from "next/script";
import { useEffect, useState } from "react";
import { DOYSE_MINI, doyseYoli } from "@/lib/doyse-ulash";

type TelegramWebApp = { initData: string; ready(): void; expand(): void };
declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

const TEXT: Record<string, string> = {
  outside: "Bu sahifa Telegram ichida ochiladi. Brauzerda kirish uchun:",
  signature: "Telegram ma'lumotini tasdiqlab bo'lmadi. Botni qayta ochib ko'ring.",
  server: "Serverda xatolik. Birozdan keyin urinib ko'ring.",
  slow: "Internet sekin — kirish cho'zilib ketdi.",
};

/** Telegram initData URL hash'ida ham keladi (#tgWebAppData=…) — SDK skripti sekin yuklansa ham kutmaymiz */
function hashInitData(): string {
  try {
    return new URLSearchParams(window.location.hash.slice(1)).get("tgWebAppData") ?? "";
  } catch {
    return "";
  }
}

/** doyse — 12.12: A+ bot yopilgan (DOYSE_ULASH=1): Doyse'da bor sahifa mini.doyse.uz da ochiladi (eski xabarlardagi tugmalar uchun) */
export function MiniAppLogin({ next, doyse = false }: { next: string; doyse?: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<"login" | "open">("login");
  const [target, setTarget] = useState(next);
  const [attempt, setAttempt] = useState(0);
  // Telegram skripti gidratatsiyadan keyin yuklanadi (u <html> ga style qo'shadi — oldinroq yuklansa mismatch)
  const [sdk, setSdk] = useState<"loading" | "ready" | "failed">("loading");

  // 14.10: telegram.org sekin/yopiq bo'lsa onReady kelmay «Kirilmoqda…» abadiy qotardi — 2,5 s dan keyin hash bilan davom
  useEffect(() => {
    const t = window.setTimeout(() => setSdk((s) => (s === "loading" ? "failed" : s)), 2500);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (sdk === "loading") return;
    let cancelled = false;
    const fail = (e: string) => !cancelled && setError(e);
    const ctrl = new AbortController();
    const abort = window.setTimeout(() => ctrl.abort(), 15_000);
    (async () => {
      const app = window.Telegram?.WebApp;
      const initData = app?.initData || hashInitData();
      if (!initData) return fail("outside");
      try {
        app?.ready();
        app?.expand();
      } catch {}
      try {
        const r = await fetch("/api/auth/telegram-webapp", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ initData, keyin: next }),
          signal: ctrl.signal,
        });
        const body = (await r.json().catch(() => ({}))) as { ok?: boolean; next?: string; error?: string };
        if (body.ok && body.next) {
          if (cancelled) return;
          setTarget(body.next);
          setStage("open");
          if (doyse && doyseYoli(body.next) != null) {
            const hash = `#tgWebAppData=${encodeURIComponent(initData)}&tgWebAppVersion=8.0&tgWebAppPlatform=unknown`;
            window.location.replace(`${DOYSE_MINI}/aplus?keyin=${encodeURIComponent(body.next)}${hash}`);
            return;
          }
          window.location.replace(body.next);
        } else fail(body.error === "signature" ? "signature" : "server");
      } catch (e) {
        fail((e as Error).name === "AbortError" ? "slow" : "server");
      } finally {
        window.clearTimeout(abort);
      }
    })();
    return () => {
      cancelled = true;
      ctrl.abort();
      window.clearTimeout(abort);
    };
  }, [next, sdk, attempt, doyse]);

  // Sahifa ochilishi ham 15 s dan oshsa — qayta urinish tugmasi
  useEffect(() => {
    if (stage !== "open") return;
    const t = window.setTimeout(() => setError("slow"), 15_000);
    return () => window.clearTimeout(t);
  }, [stage]);

  const script = (
    <Script
      src="https://telegram.org/js/telegram-web-app.js"
      strategy="afterInteractive"
      onReady={() => setSdk("ready")}
      onError={() => setSdk("failed")}
    />
  );

  if (!error) {
    return (
      <>
        {script}
        <p role="status" className="mt-5 flex items-center gap-2.5 font-bold text-slate-300">
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-500 border-t-gold" aria-hidden />
          {stage === "open" ? "Ochilmoqda…" : "Kirilmoqda…"}
        </p>
      </>
    );
  }
  return (
    <div className="mt-5 max-w-xs space-y-4">
      {script}
      <p className="text-slate-300">{TEXT[error]}</p>
      {error === "outside" ? (
        <a href={`/kirish?keyin=${encodeURIComponent(next)}`} className="btn-primary">
          Kirish sahifasi
        </a>
      ) : (
        <button
          type="button"
          className="btn-primary"
          onClick={() => (stage === "open" ? window.location.replace(target) : (setError(null), setAttempt((n) => n + 1)))}
        >
          Qayta urinish
        </button>
      )}
    </div>
  );
}
