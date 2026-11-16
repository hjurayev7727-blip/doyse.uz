"use client";
import { Send, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const PARAM: [RegExp, string][] = [
  [/^\/app\/premium/, "premium"], [/^\/app\/dars/, "dars"], [/^\/app\/mashq/, "mashq"],
  [/^\/app\/musobaqa/, "musobaqa"], [/^\/app\/imtihon/, "imtihon"],
];

/**
 * «Mini App 1-o'rinda» (08.10): saytga brauzerdan kirganlarga — «Telegram'da ochish» banneri.
 * Sayt ishlayveradi; yopilsa 3 kun ko'rinmaydi. Telegram ichida (Mini App) ko'rsatilmaydi.
 */
export function OpenInTelegram({ bot }: { bot: string }) {
  const path = usePathname();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const w = window as unknown as { TelegramWebviewProxy?: unknown; Telegram?: { WebApp?: { initData?: string } } };
    let inTg = Boolean(w.TelegramWebviewProxy) || /Telegram/i.test(navigator.userAgent) || Boolean(w.Telegram?.WebApp?.initData);
    let hidden = false;
    try {
      inTg ||= sessionStorage.getItem("tg") === "1" || location.hash.includes("tgWebAppData");
      hidden = Number(localStorage.getItem("open-tg-hidden") ?? 0) > Date.now();
    } catch {}
    const t = window.setTimeout(() => setShow(!inTg && !hidden), 800);
    return () => window.clearTimeout(t);
  }, []);
  if (!show) return null;
  const param = PARAM.find(([re]) => re.test(path))?.[1] ?? "app";
  const href = `https://t.me/${bot.replace(/^@/, "")}?startapp=${param}`;
  return (
    <div data-no-translit className="sticky top-0 z-30 flex items-center gap-3 bg-navy px-4 py-2.5 text-white">
      <Send size={18} className="shrink-0 text-gold-text" aria-hidden />
      <span className="min-w-0 flex-1 text-[.8125rem] leading-tight"><b>Telegram’da qulayroq</b> — eslatmalar, kunlik test va to‘lov bir joyda</span>
      <a href={href} className="shrink-0 rounded-lg bg-gold-grad px-3 py-1.5 text-xs font-extrabold text-navy">Ochish</a>
      <button type="button" aria-label="Yopish" className="shrink-0 text-slate-300"
        onClick={() => { try { localStorage.setItem("open-tg-hidden", String(Date.now() + 3 * 86400_000)); } catch {} setShow(false); }}>
        <X size={16} aria-hidden />
      </button>
    </div>
  );
}
