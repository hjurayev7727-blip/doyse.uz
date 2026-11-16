"use client";
// A+ «Yangiliklar» uchun mijoz qismlari: karusel (4 s, faqat ko'rinib turganda va lite emas), Telegram havolalari, o'qildi belgisi.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptic";
import type { WebApp } from "@/lib/miniapp";
import { markNewsClick, markNewsSeen } from "./actions";

const tg = () => (window as unknown as { Telegram?: { WebApp?: WebApp } }).Telegram?.WebApp;

/** Telegram Mini App havolasi: ilova ichida openTelegramLink, tashqarida — t.me (Telegram ochiladi), sayt emas */
export function TgLink({ url, id, className, children }: { url: string; id?: number; className?: string; children: ReactNode }) {
  return (
    <button type="button" className={className} onClick={() => {
      haptic.tap();
      if (id) void markNewsClick(id).catch(() => {});
      const app = tg();
      if (app?.openTelegramLink) app.openTelegramLink(url);
      else window.location.href = url;
    }}>
      {children}
    </button>
  );
}

/** Ilova ichidagi havola + bosishni hisoblash (e'lon tugmasi) */
export function TrackedLink({ href, id, className, children }: { href: string; id?: number; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={className} onClick={() => { if (id) void markNewsClick(id).catch(() => {}); }}>
      {children}
    </Link>
  );
}

export function Carousel({ children, count }: { children: ReactNode; count: number }) {
  const [i, setI] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (count < 2) return;
    const t = window.setInterval(() => {
      const H = document.documentElement;
      const off = box.current?.closest(".A")?.classList.contains("off");
      if (H.classList.contains("lite") || document.hidden || off) return;
      setI((x) => (x + 1) % count);
    }, 4000);
    return () => window.clearInterval(t);
  }, [count]);
  return (
    <>
      <div className="car" ref={box} aria-roledescription="karusel">
        <div className="car-track" style={{ transform: `translateX(${-100 * i}%)` }}>{children}</div>
      </div>
      {count > 1 && (
        <div className="dots" role="tablist" aria-label="E'lonlar">
          {Array.from({ length: count }, (_, k) => (
            <button key={k} type="button" role="tab" aria-selected={k === i} aria-label={`${k + 1}-e'lon`} onClick={() => setI(k)} className="p-0">
              <i className={k === i ? "on" : ""} style={{ display: "block" }} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/** Lenta ko'ringach (1,5 s) — o'qilmaganlar «ko'rildi»; nuqtalar keyingi ochilishda yo'qoladi */
export function SeenMarker({ ids }: { ids: number[] }) {
  const key = ids.join(",");
  useEffect(() => {
    if (!key) return;
    const t = window.setTimeout(() => void markNewsSeen(key.split(",").map(Number)).catch(() => {}), 1500);
    return () => window.clearTimeout(t);
  }, [key]);
  return null;
}

export function ReadAll({ ids }: { ids: number[] }) {
  const router = useRouter();
  if (!ids.length) return null;
  return (
    <button type="button" className="text-[.8125rem] font-extrabold" style={{ color: "var(--acc-text)" }}
      onClick={async () => { await markNewsSeen(ids).catch(() => {}); router.refresh(); }}>
      Hammasi o‘qildi
    </button>
  );
}
