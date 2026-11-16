// Ustoz rejimi: umumiy bloklar (sarlavha + guruh tanlash, bo'lim kartasi, katak)
import Link from "next/link";
import type { ReactNode } from "react";
import type { TeacherGroup } from "@/lib/dars-roles";
import type { TaskCell } from "@/lib/ustoz-panel";

export const TEAL = "#0f8f7e";

export function UstozHead({ title, g, groups, path, sub }: { title: string; g: TeacherGroup; groups: TeacherGroup[]; path: string; sub?: ReactNode }) {
  return (
    <div className="space-y-2">
      <div>
        <p className="text-[.75rem] font-bold tracking-[.14em] uppercase" style={{ color: TEAL }}>{title}</p>
        <h1 className="text-2xl">{g.name}</h1>
        {sub && <p className="text-sm text-mute">{sub}</p>}
      </div>
      {groups.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {groups.map((x) => (
            <Link key={x.id} href={`${path}?g=${x.id}`} className="shrink-0 rounded-full px-3 py-1.5 text-xs font-bold"
              style={x.id === g.id ? { background: TEAL, color: "#fff" } : { border: "1px solid var(--color-line)", color: "var(--color-mute)" }}>{x.name}</Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function Section({ icon, title, right, children }: { icon?: ReactNode; title: ReactNode; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="card space-y-3">
      <p className="flex items-center gap-2 font-bold">{icon && <span style={{ color: TEAL }}>{icon}</span>}<span className="flex-1">{title}</span>{right}</p>
      {children}
    </section>
  );
}

export function Cell({ t }: { t?: TaskCell }) {
  if (!t) return <span className="text-mute">–</span>;
  const cls = t.done ? (t.late ? "bg-gold-soft text-gold-text" : "bg-ok-soft text-ok") : t.answered ? "bg-gold-soft text-gold-text" : "bg-no-soft text-no";
  const label = t.done ? `${t.correct}/${t.total}` : t.answered ? `${t.answered}/${t.total || "…"}` : "—";
  return <span className={`inline-block min-w-11 rounded-md px-1.5 py-0.5 text-xs font-bold ${cls}`}>{label}</span>;
}

/** Ro'yxatlarda uzun (bezakli) ismlarni qisqartirish */
export const short = (n: string | null | undefined, max = 24) => { const a = Array.from(n ?? ""); return a.length > max ? `${a.slice(0, max - 1).join("")}…` : a.join(""); };
