"use client";
// Faol shaxsiy chegirmaning jonli sanog'i (SS:DD:SS) — Bosh va Premium sahifalarida. 09.10 qarori.
// Muddat tugasa karta yashirinadi (sahifa yangilanganda server ham ko'rsatmaydi).
import { ArrowRight, TicketPercent } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const pad = (n: number) => String(n).padStart(2, "0");

/** Chegirma nomi: qayerdan kelgani (kod o'zi kichik yozuvda) */
export function discountLabel(code: string): string {
  const known: Record<string, string> = {
    SINOV30: "Sinov tugashi sovg‘asi", LIMIT20: "Faol o‘quvchi taklifi", DOST30: "Do‘st taklifi sovg‘asi", QAYT10: "Qaytganingiz uchun sovg‘a",
  };
  return known[code] ?? "Promo-kod chegirmasi";
}

/** Qolgan vaqt: soat (24 dan oshishi mumkin), daqiqa, soniya */
export function timeLeft(until: string, now: number) {
  const total = Math.max(0, Math.floor((Date.parse(until) - now) / 1000));
  return { total, h: Math.floor(total / 3600), m: Math.floor((total % 3600) / 60), s: total % 60 };
}

export function DiscountCountdown({ code, pct, scope, until, href, cta = "Chegirma bilan olish" }: {
  code: string; pct: number; scope: "all" | "premium" | "dars"; until: string; href: string; cta?: string;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const left = timeLeft(until, now);
  if (left.total <= 0) return null;
  const where = scope === "dars" ? "Dars (guruh) narxiga" : scope === "premium" ? "Premium narxiga" : "Premium va Dars narxiga";
  const cells: [number, string][] = [[left.h, "soat"], [left.m, "daqiqa"], [left.s, "soniya"]];
  return (
    <section className="bg-royal relative overflow-hidden rounded-[22px] border border-gold/50 p-5 text-white shadow-[0_18px_40px_-24px_rgba(23,22,20,.9)]">
      <p className="flex flex-wrap items-center gap-2 text-[.75rem] font-bold uppercase tracking-[.14em] text-gold-2">
        <TicketPercent size={14} aria-hidden /> {discountLabel(code)}
        <span data-no-translit className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[.75rem] tracking-wider text-white/80">{code}</span>
      </p>
      <p className="mt-2 text-xl font-extrabold leading-snug">−{pct}% — faqat siz uchun</p>
      <p className="mt-0.5 text-sm text-slate-300">{where} avtomatik qo‘llanadi. Muddat tugagach narx odatiy holiga qaytadi.</p>
      <div className="mt-4 flex items-end gap-1.5" role="timer" aria-live="off" aria-label={`${left.h} soat ${left.m} daqiqa qoldi`}>
        {cells.map(([v, label], i) => (
          <div key={label} className="flex items-end gap-1.5">
            {i > 0 && <span aria-hidden className="pb-4 text-lg font-bold text-white/40">:</span>}
            <span className="flex flex-col items-center">
              <span suppressHydrationWarning className="min-w-[2.8rem] rounded-xl bg-white/10 px-1.5 py-1.5 text-center font-display text-2xl font-bold leading-none tabular-nums ring-1 ring-gold/30">
                {pad(v)}
              </span>
              <span className="mt-1 text-[.75rem] font-semibold uppercase tracking-wide text-white/60">{label}</span>
            </span>
          </div>
        ))}
      </div>
      <Link href={href} className="bg-foil mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 font-extrabold text-[#1a1405]">
        {cta} <ArrowRight size={17} aria-hidden />
      </Link>
    </section>
  );
}
