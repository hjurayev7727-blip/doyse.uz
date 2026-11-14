// Faqat namuna: rejimli qobiq (sarlavha + almashtirgich + rang + pastki menyu). Soxta ma'lumot, prod'da yo'q.
import { BarChart3, BookOpen, ClipboardList, FileText, Home, LayoutGrid, ListChecks, MoreHorizontal, User, Users, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";

export type Mode = "talaba" | "ustoz" | "admin";
export const MODE = {
  talaba: { label: "Talaba", color: "#0b1f3a", soft: "#e8eef7", text: "#0b1f3a" },
  ustoz: { label: "Ustoz", color: "#0f8f7e", soft: "#e2f5f1", text: "#0b6b5f" },
  admin: { label: "Admin", color: "#c9a227", soft: "#f8efd2", text: "#8a6a10" },
} as const;

const TABS: Record<Mode, { label: string; icon: ReactNode }[]> = {
  talaba: [{ label: "Bosh", icon: <Home size={20} /> }, { label: "Tayyorlov", icon: <FileText size={20} /> }, { label: "A+", icon: <span className="font-black">A+</span> }, { label: "Dars", icon: <BookOpen size={20} /> }, { label: "Profil", icon: <User size={20} /> }],
  ustoz: [{ label: "Bugun", icon: <ListChecks size={20} /> }, { label: "Guruh", icon: <Users size={20} /> }, { label: "Natija", icon: <BarChart3 size={20} /> }, { label: "Vazifa", icon: <ClipboardList size={20} /> }, { label: "Profil", icon: <User size={20} /> }],
  admin: [{ label: "Bugun", icon: <LayoutGrid size={20} /> }, { label: "Pul", icon: <Wallet size={20} /> }, { label: "Odamlar", icon: <Users size={20} /> }, { label: "Kontent", icon: <FileText size={20} /> }, { label: "Yana", icon: <MoreHorizontal size={20} /> }],
};

export function Shell({ mode, tab, sub, children, roles = ["talaba", "ustoz", "admin"] }: { mode: Mode; tab: number; sub?: string; children: ReactNode; roles?: Mode[] }) {
  const m = MODE[mode];
  return (
    <div className="min-h-dvh bg-bg pb-24">
      <header className="sticky top-0 z-20 border-b border-line bg-card" style={{ borderTop: `4px solid ${m.color}` }}>
        <div className="flex items-center justify-between px-4 py-2.5">
          <Logo href="#" tone="dark" />
          <span className="rounded-full px-2.5 py-1 text-[11px] font-extrabold tracking-wider uppercase" style={{ background: m.soft, color: m.text }}>{m.label} rejimi</span>
        </div>
        {roles.length > 1 && (
          <div className="px-4 pb-2.5">
            <div className="grid rounded-[12px] bg-line/50 p-1 text-[13px] font-bold" style={{ gridTemplateColumns: `repeat(${roles.length}, 1fr)` }}>
              {roles.map((r) => (
                <span key={r} className="rounded-[9px] py-1.5 text-center" style={r === mode ? { background: MODE[r].color, color: "#fff" } : { color: "var(--color-mute)" }}>{MODE[r].label}</span>
              ))}
            </div>
            {sub && <p className="mt-1.5 text-center text-[11.5px] text-mute">{sub}</p>}
          </div>
        )}
      </header>
      <main className="mx-auto max-w-lg space-y-3 p-4">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/95 backdrop-blur">
        <ul className="mx-auto grid max-w-lg grid-cols-5 py-1.5">
          {TABS[mode].map((t, i) => (
            <li key={t.label} className="flex flex-col items-center gap-0.5 py-1 text-[11px] font-semibold" style={{ color: i === tab ? m.color : "var(--color-mute)" }}>
              {t.icon}<span>{t.label}</span>{i === tab && <span className="h-1 w-1 rounded-full" style={{ background: m.color }} />}
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

export function Card({ title, children, accent, right }: { title?: ReactNode; children: ReactNode; accent?: string; right?: ReactNode }) {
  return (
    <section className="card space-y-2.5" style={accent ? { borderColor: accent } : undefined}>
      {title && <p className="flex items-center justify-between gap-2 font-bold"><span>{title}</span>{right}</p>}
      {children}
    </section>
  );
}

export function Row({ left, sub, right, tone }: { left: ReactNode; sub?: ReactNode; right?: ReactNode; tone?: "ok" | "no" | "gold" | "mute" }) {
  const c = { ok: "text-ok", no: "text-no", gold: "text-gold-text", mute: "text-mute" }[tone ?? "mute"];
  return (
    <li className="flex items-center justify-between gap-3 py-2 text-sm">
      <span className="min-w-0"><b className="block truncate font-semibold">{left}</b>{sub && <small className="text-mute">{sub}</small>}</span>
      {right && <b className={`shrink-0 ${c}`}>{right}</b>}
    </li>
  );
}

export const Btn = ({ children, color }: { children: ReactNode; color: string }) => (
  <span className="flex-1 rounded-[12px] px-3 py-2.5 text-center text-sm font-bold text-white" style={{ background: color }}>{children}</span>
);
