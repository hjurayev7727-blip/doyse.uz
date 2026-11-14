"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { haptic } from "@/lib/haptic";

type Option = { value: string; label: string; disabled?: boolean };

/**
 * Native <select> o'rniga: Telegram Android WebView'da <select> ochilmaydi (10.10).
 * Tugma bosilganda pastdan varaq chiqadi; forma uchun yashirin input (name) bilan ishlaydi.
 * Tanlov native kabi: qiymat ro'yxatda bo'lmasa — birinchi faol variant; forma reset bo'lsa — defaultValue.
 * required: bo'sh qiymatda forma yuborilmaydi va tugma ostida xabar chiqadi.
 */
export function SheetSelect({ name, value, defaultValue = "", options, onChange, label, className = "", submitOnChange, required }: {
  name?: string; value?: string; defaultValue?: string; options: Option[]; onChange?: (v: string) => void;
  label: string; className?: string; submitOnChange?: boolean; required?: boolean;
}) {
  const [own, setOwn] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [bad, setBad] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const raw = value ?? own ?? defaultValue;
  const cur = options.some((o) => o.value === raw) ? raw : options.find((o) => !o.disabled)?.value ?? "";
  const shown = options.find((o) => o.value === cur)?.label ?? "";

  useEffect(() => {
    if (!open) return;
    // capture: Esc ota Sheet'ni emas, faqat shu ro'yxatni yopadi
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } };
    document.addEventListener("keydown", esc, true);
    return () => document.removeEventListener("keydown", esc, true);
  }, [open]);

  // React forma amalidan keyin reset qiladi; own=null bo'lsa eng yangi defaultValue olinadi
  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const reset = () => { setOwn(null); setBad(false); };
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, []);

  const pick = (v: string) => {
    haptic.select();
    setOwn(v);
    setBad(false);
    setOpen(false);
    onChange?.(v);
    if (input.current) input.current.value = v;
    if (submitOnChange) setTimeout(() => input.current?.form?.requestSubmit());
  };

  return (
    <>
      {name && <input ref={input} type="hidden" name={name} value={cur} readOnly />}
      <button ref={button} type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={label} onClick={() => { haptic.tap(); setOpen(true); }}
        className={`flex w-full min-w-0 items-center justify-between gap-2 rounded-xl border-2 border-line bg-card px-3.5 py-2.5 text-left font-semibold ${className}`}>
        <span className="truncate">{shown}</span>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className="shrink-0 text-mute"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {/* yashirin input tekshirilmaydi; bu nomsiz maydon brauzerga yuborishni to'xtatadi */}
      {required && (
        <input required tabIndex={-1} aria-hidden autoComplete="off" value={cur} onChange={() => {}} className="sr-only"
          onInvalid={(e) => { e.preventDefault(); setBad(true); button.current?.focus(); }} />
      )}
      {bad && <span role="alert" className="mt-1 block text-xs font-bold text-no">Ro‘yxatdan tanlang</span>}
      {/* portal: <label> ichida fon bosilsa label tugmani qayta ochib yubormasin */}
      {open && createPortal(
        <div className="fixed inset-0 z-[70] flex items-end bg-black/45" onClick={(e) => { e.stopPropagation(); setOpen(false); }}>
          <div role="listbox" aria-label={label} onClick={(e) => e.stopPropagation()}
            className="max-h-[75dvh] w-full overflow-y-auto overscroll-contain rounded-t-[22px] bg-card px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />
            <p className="mb-2 text-sm font-bold text-mute">{label}</p>
            {options.map((o) => {
              const on = !o.disabled && o.value === cur;
              return (
                <button key={o.value} type="button" role="option" aria-selected={on} disabled={o.disabled} onClick={() => pick(o.value)}
                  className={`mb-2 flex w-full items-center justify-between rounded-[14px] border-2 px-4 py-3 text-left text-[15px] font-semibold disabled:opacity-50 ${on ? "border-navy bg-cyan-soft dark:border-gold" : "border-line"}`}>
                  {o.label}
                  {on && <span aria-hidden className="text-navy dark:text-gold">✓</span>}
                </button>
              );
            })}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
