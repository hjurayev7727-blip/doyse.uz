"use client";
// «Bugungi narx · tugashiga HH:MM:SS» (Toshkent 23:59:59 gacha) va DOYSE to'lov tugmasi: Telegram ichida — DOYSE Mini App, brauzerda — doyse.uz/#/narx
import { useEffect, useState } from "react";
import { DOYSE_PAY_TG, DOYSE_PAY_WEB, hms, qolganSoniya } from "@/lib/bugungi-narx";

export function NarxTaymer() {
  const [s, setS] = useState<number | null>(null);   // SSR da vaqt yo'q — gidratatsiya farqi bo'lmasin
  useEffect(() => {
    const tick = () => setS(qolganSoniya(Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <p className="nm-lenta">
      <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M9 2h6" /></svg>
      <span>Bugungi narx · tugashiga <b className="tabular-nums" role="timer" aria-live="off">{s == null ? "--:--:--" : hms(s)}</b></span>
    </p>
  );
}

type TgApp = { initData?: string; openTelegramLink?: (u: string) => void };
const tgApp = () => (window as unknown as { Telegram?: { WebApp?: TgApp } }).Telegram?.WebApp;

export function DoyseOlish({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <a
      href={DOYSE_PAY_WEB}
      target="_blank"
      rel="noreferrer"
      className={className}
      onClick={(e) => {
        const a = tgApp();
        if (a?.initData && a.openTelegramLink) { e.preventDefault(); a.openTelegramLink(DOYSE_PAY_TG); }
      }}
    >
      {children}
    </a>
  );
}
