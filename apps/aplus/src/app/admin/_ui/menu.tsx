"use client";
import { useConfirm } from "@/components/confirm";
import { MoreHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** Pastdan chiqadigan oyna (telefonda sheet, kompyuterda markazda). Ichida server formasi bo'lishi mumkin. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 backdrop-blur-[2px] sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="max-h-[88dvh] w-full overflow-y-auto rounded-t-[24px] bg-bg p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl sm:max-w-lg sm:rounded-[24px]">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line sm:hidden" aria-hidden />
        <div className="mb-3 flex items-center justify-between gap-2">
          <b className="text-[1.0625rem]">{title}</b>
          <button type="button" onClick={onClose} aria-label="Yopish" className="grid h-8 w-8 place-items-center rounded-full bg-card"><X size={16} aria-hidden /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Tugma + sheet (masalan «+ Yangi», «Tahrirlash») */
export function SheetButton({ label, title, className, children }: { label: ReactNode; title: string; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>{label}</button>
      <Sheet open={open} onClose={() => setOpen(false)} title={title}>
        {children}
      </Sheet>
    </>
  );
}

export type MenuItem =
  | { label: string; href: string; external?: boolean }
  | { label: string; sheet: ReactNode; title?: string }
  | { label: string; action: (f: FormData) => void | Promise<void>; fields: Record<string, string | number>; confirm?: string; danger?: boolean }
  | { label: string; copy: string };

/** Kartadagi «…» menyu: havola, sheet (tahrir), server amali (tasdiq bilan), nusxalash */
export function RowMenu({ items, label = "Amallar" }: { items: MenuItem[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState<{ title: string; body: ReactNode } | null>(null);
  const [copied, setCopied] = useState(false);
  const cf = useConfirm();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);
  const row = "flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm font-semibold hover:bg-bg";

  return (
    <div ref={box} className="relative shrink-0">
      {cf.node}
      <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(!open); }} aria-label={label} aria-expanded={open}
        className="grid h-9 w-9 place-items-center rounded-xl text-mute hover:bg-bg"><MoreHorizontal size={19} aria-hidden /></button>
      {open && (
        <div className="absolute right-0 z-30 mt-1 w-56 rounded-xl border border-line bg-card p-1 shadow-xl" onClick={(e) => e.stopPropagation()}>
          {items.map((it) => {
            if ("href" in it) return <Link key={it.label} href={it.href} target={it.external ? "_blank" : undefined} className={row} onClick={() => setOpen(false)}>{it.label}</Link>;
            if ("sheet" in it) return <button key={it.label} type="button" className={row} onClick={() => { setOpen(false); setSheet({ title: it.title ?? it.label, body: it.sheet }); }}>{it.label}</button>;
            if ("copy" in it) return (
              <button key={it.label} type="button" className={row} onClick={() => { void navigator.clipboard?.writeText(it.copy); setCopied(true); setTimeout(() => { setCopied(false); setOpen(false); }, 900); }}>
                {copied ? "Nusxalandi ✓" : it.label}
              </button>
            );
            return (
              <form key={it.label} action={it.action} onSubmit={(e) => { if (it.confirm) cf.guard({ text: it.confirm, yes: it.label, danger: it.danger })(e); if (!e.defaultPrevented) setOpen(false); }}>
                {Object.entries(it.fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
                <button className={`${row} ${it.danger ? "text-no" : ""}`}>{it.label}</button>
              </form>
            );
          })}
        </div>
      )}
      <Sheet open={sheet != null} onClose={() => setSheet(null)} title={sheet?.title ?? ""}>
        {sheet?.body}
      </Sheet>
    </div>
  );
}
