import type { ReactNode } from "react";

/** Sahifa sarlavhasi: oltin ustki yozuv + serif sarlavha + izoh */
export function PageHeader({ eyebrow, title, children, action }: { eyebrow?: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-1 text-[30px] font-bold leading-tight text-navy sm:text-[34px] dark:text-ink">{title}</h1>
        {children && <div className="mt-2 max-w-2xl text-[15px] leading-relaxed text-mute">{children}</div>}
      </div>
      {action}
    </header>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-xl font-bold text-navy dark:text-ink">{children}</h2>
      {action}
    </div>
  );
}

/** Kichik ko'rsatkich: yorliq + katta serif qiymat */
export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="card p-4!">
      <p className="text-[11px] font-semibold uppercase tracking-[.12em] text-mute">{label}</p>
      <p className="mt-1 font-display text-[28px] font-bold leading-none text-navy tabular-nums dark:text-ink">{value}</p>
      {hint && <p className="mt-1.5 text-xs text-mute">{hint}</p>}
    </div>
  );
}

/** Ogohlantirish / xabar qatori */
export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "ok"; children: ReactNode }) {
  const cls = tone === "error" ? "border-no/30 bg-no-soft text-no" : tone === "ok" ? "border-ok/30 bg-ok-soft text-ok" : "border-gold/40 bg-gold-soft text-ink";
  return <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm ${cls}`}>{children}</div>;
}

/** Daraja belgisi (A+, B, …) */
export function GradeBadge({ grade, size = "md" }: { grade: string | null; size?: "md" | "lg" }) {
  const big = size === "lg";
  return (
    <span className={`inline-grid place-items-center rounded-xl font-display font-bold ${big ? "h-14 w-16 text-2xl" : "h-10 w-12 text-lg"} ${grade ? "bg-accent text-gold-2" : "bg-bg text-mute"}`}>
      {grade ?? "—"}
    </span>
  );
}
