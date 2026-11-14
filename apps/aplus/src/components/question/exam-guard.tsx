"use client";
import Script from "next/script";
import { useEffect } from "react";
import { leaveWarning, RULES } from "@/lib/anti-cheat";

type TgApp = { enableClosingConfirmation?(): void; disableClosingConfirmation?(): void; disableVerticalSwipes?(): void; enableVerticalSwipes?(): void };
const tg = () => (window as unknown as { Telegram?: { WebApp?: TgApp } }).Telegram?.WebApp;

/** Test boshlanishidan oldingi qoidalar */
export function ExamRules({ title, perQuestion, onAccept }: { title: string; perQuestion: boolean; onAccept: () => void }) {
  return (
    <div className="mx-auto max-w-lg">
      <div className="card border-no!">
        <p className="font-display text-xl font-bold">{title}</p>
        <p className="mt-1 text-sm font-bold uppercase tracking-wider text-no">Test qoidalari</p>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
          {RULES(perQuestion).map((r) => <li key={r}>{r}</li>)}
        </ol>
        <button type="button" className="btn-primary mt-5 w-full" onClick={onAccept}>Tushundim, boshlash</button>
      </div>
    </div>
  );
}

/** Ilovadan chiqqandan keyingi qattiq ogohlantirish */
export function LeaveWarning({ leaves, onClose }: { leaves: number; onClose: () => void }) {
  const w = leaveWarning(leaves);
  return (
    <div role="alertdialog" aria-modal="true" aria-labelledby="leave-t" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-2xl border-2 border-no bg-card p-6 shadow-2xl">
        <p id="leave-t" className="font-display text-xl font-bold text-no">{w.title}</p>
        <p className="mt-3 whitespace-pre-line text-sm font-semibold">{w.body}</p>
        <button type="button" className="btn-primary mt-5 w-full" onClick={onClose}>Tushundim</button>
      </div>
    </div>
  );
}

/** Savol ustidagi xira suv belgisi: ism va ID (skrinshot kimniki ekani bilinadi) */
export function Watermark({ text }: { text: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[1] overflow-hidden">
      <div className="absolute -inset-1/2 flex rotate-[-24deg] flex-wrap content-start gap-x-10 gap-y-12 opacity-[0.09]">
        {Array.from({ length: 60 }, (_, i) => (
          <span key={i} className="whitespace-nowrap text-sm font-bold text-ink">{text}</span>
        ))}
      </div>
    </div>
  );
}

/**
 * Ilovadan chiqishni kuzatadi (sahifa yashirinsa yoki oyna fokusini yo'qotsa).
 * Chiqqan zahoti savollar xiralashadi; qaytganda chiqish davomiyligi onReturn ga beriladi.
 */
export function useLeaveWatch(active: boolean, onReturn: (ms: number) => void) {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    let awayAt: number | null = null;
    const away = () => {
      root.classList.add("exam-away");
      if (awayAt == null) awayAt = Date.now();
    };
    const back = () => {
      if (document.hidden) return;
      root.classList.remove("exam-away");
      if (awayAt == null) return;
      const ms = Date.now() - awayAt;
      awayAt = null;
      onReturn(ms);
    };
    const vis = () => (document.hidden ? away() : back());
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("blur", away);
    window.addEventListener("focus", back);
    window.addEventListener("pagehide", away);
    // Telegram Mini App: yopishdan oldin tasdiq so'raladi, pastga surib yopish o'chiriladi
    const app = tg();
    app?.enableClosingConfirmation?.();
    app?.disableVerticalSwipes?.();
    return () => {
      document.removeEventListener("visibilitychange", vis);
      window.removeEventListener("blur", away);
      window.removeEventListener("focus", back);
      window.removeEventListener("pagehide", away);
      root.classList.remove("exam-away");
      tg()?.disableClosingConfirmation?.();
      tg()?.enableVerticalSwipes?.();
    };
  }, [active, onReturn]);
}

export function TelegramSdk() {
  return <Script src="https://telegram.org/js/telegram-web-app.js" strategy="afterInteractive" />;
}

/** Nusxalash, kesish, kontekst menyusi va sudrab olishni bloklaydi */
export const blockCopy = {
  onCopy: (e: React.SyntheticEvent) => e.preventDefault(),
  onCut: (e: React.SyntheticEvent) => e.preventDefault(),
  onContextMenu: (e: React.SyntheticEvent) => e.preventDefault(),
  onDragStart: (e: React.SyntheticEvent) => e.preventDefault(),
};
