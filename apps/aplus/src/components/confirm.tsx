"use client";
// Tasdiq oynasi (window.confirm o'rniga — Telegram Android'da ishonchsiz, tugmalari «OK/Bekor»): aniq savol va fe'lli tugma.
// <dialog>.showModal — fokus ichida qoladi, Escape yopadi.
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";

export type Ask = { text: string; yes: string; danger?: boolean };

export function useConfirm() {
  const [q, setQ] = useState<(Ask & { run: () => void }) | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { if (q && !ref.current?.open) ref.current?.showModal(); }, [q]);
  const ask = useCallback((a: Ask, run: () => void) => setQ({ ...a, run }), []);
  /** Forma onSubmit: birinchi yuborishda so'raydi; tasdiqlansa — o'sha tugma bilan qayta yuboradi */
  const guard = useCallback((a: Ask) => (e: FormEvent<HTMLFormElement>) => {
    const f = e.currentTarget;
    if (f.dataset.ok === "1") { delete f.dataset.ok; return; }
    e.preventDefault();
    const sub = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    ask(a, () => { f.dataset.ok = "1"; f.requestSubmit(sub ?? undefined); });
  }, [ask]);
  const node = q ? (
    <dialog ref={ref} aria-labelledby={id} onClose={() => setQ(null)}
      className="lg-s m-auto w-[calc(100%-2rem)] max-w-sm rounded-[20px] bg-bg p-5 text-ink shadow-2xl backdrop:bg-black/50">
      <p id={id} className="text-base font-bold">{q.text}</p>
      <div className="mt-4 flex gap-2">
        <button type="button" className="btn-ghost lg-b flex-1" onClick={() => ref.current?.close()}>Bekor qilish</button>
        <button type="button" autoFocus className={`flex-1 ${q.danger ? "btn-ghost text-no!" : "btn-gold"}`}
          onClick={() => { const run = q.run; ref.current?.close(); run(); }}>{q.yes}</button>
      </div>
    </dialog>
  ) : null;
  return { ask, guard, node };
}

/** Xavfli amal tugmasi: tasdiqlanmasa forma yuborilmaydi */
export function ConfirmButton({ ask, className, children, name, value }: { ask: Ask; className?: string; children: ReactNode; name?: string; value?: string }) {
  const c = useConfirm();
  return (
    <>
      <button name={name} value={value} className={className} onClick={(e) => {
        const b = e.currentTarget;
        if (b.dataset.ok === "1") { delete b.dataset.ok; return; }
        e.preventDefault();
        c.ask(ask, () => { b.dataset.ok = "1"; b.click(); });
      }}>{children}</button>
      {c.node}
    </>
  );
}

/** Server formasi + tasdiq (server komponentlardan foydalanish uchun) */
export function ConfirmForm({ ask, action, className, children }: { ask: Ask; action: (f: FormData) => void | Promise<void>; className?: string; children: ReactNode }) {
  const c = useConfirm();
  return (
    <form action={action} onSubmit={c.guard(ask)} className={className}>
      {children}
      {c.node}
    </form>
  );
}
