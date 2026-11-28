"use client";
// Rejim almashtirgichi — faqat kompyuterdagi chap panelda; Mini App sarlavhasida yo'q (egasi qarori 28.11)
import Link from "next/link";

export type ModeKey = "talaba" | "ustoz" | "admin";
export const MODE_STYLE: Record<ModeKey, { label: string; color: string; soft: string; text: string; home: string }> = {
  talaba: { label: "Talaba", color: "#201f1c", soft: "#eeedec", text: "#201f1c", home: "/app?rejim=talaba" },
  ustoz: { label: "Ustoz", color: "#0f8f7e", soft: "#e2f5f1", text: "#0b6b5f", home: "/ustoz" },
  admin: { label: "Admin", color: "#c9a227", soft: "#f8efd2", text: "#8a6a10", home: "/admin" },
};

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

