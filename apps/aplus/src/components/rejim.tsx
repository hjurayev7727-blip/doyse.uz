"use client";
// Rejim almashtirgichi (sarlavhada, faqat bir nechta roli borlarga) va oxirgi rejimni eslab qolish
import Link from "next/link";
import { useEffect } from "react";

export type ModeKey = "talaba" | "ustoz" | "admin";
export const MODE_STYLE: Record<ModeKey, { label: string; color: string; soft: string; text: string; home: string }> = {
  talaba: { label: "Talaba", color: "#201f1c", soft: "#eeedec", text: "#201f1c", home: "/app?rejim=talaba" },
  ustoz: { label: "Ustoz", color: "#0f8f7e", soft: "#e2f5f1", text: "#0b6b5f", home: "/ustoz" },
  admin: { label: "Admin", color: "#c9a227", soft: "#f8efd2", text: "#8a6a10", home: "/admin" },
};

/** Joriy rejimni cookie'ga yozadi (ilova keyingi safar shu rejimda ochiladi) */
export function ModeMark({ mode }: { mode: ModeKey }) {
  useEffect(() => {
    document.cookie = `rejim=${mode}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  }, [mode]);
  return null;
}

export function ModeSwitch({ mode, modes, dark = false }: { mode: ModeKey; modes: ModeKey[]; dark?: boolean }) {
  if (modes.length < 2) return null;
  return (
    <nav aria-label="Rejim" className={`grid rounded-[12px] p-1 text-[.8125rem] font-bold ${dark ? "bg-white/10" : "bg-line/50"}`} style={{ gridTemplateColumns: `repeat(${modes.length}, 1fr)` }}>
      {modes.map((m) => {
        const s = MODE_STYLE[m];
        const active = m === mode;
        return (
          <Link key={m} href={s.home} aria-current={active ? "page" : undefined} className={`rounded-[9px] py-1.5 text-center ${active ? "text-white" : dark ? "text-slate-300" : "text-mute"}`}
            style={active ? { background: s.color } : undefined}>{s.label}</Link>
        );
      })}
    </nav>
  );
}

/** Rejim belgisi: «USTOZ REJIMI» */
export function ModeBadge({ mode }: { mode: ModeKey }) {
  const s = MODE_STYLE[mode];
  return <span className="rounded-full px-2.5 py-1 text-[.75rem] font-extrabold tracking-wider uppercase" style={{ background: s.soft, color: s.text }}>{s.label} rejimi</span>;
}
