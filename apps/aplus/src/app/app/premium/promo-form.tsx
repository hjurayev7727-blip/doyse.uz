"use client";
import { useActionState } from "react";
import { redeemPromo } from "./actions";

/** Promo-kod kiritish (ixcham) */
export function PromoForm({ initial = "" }: { initial?: string }) {
  const [state, action, pending] = useActionState(redeemPromo, null);
  return (
    <details open={Boolean(initial)} className="card p-0!">
      <summary className="cursor-pointer list-none px-5 py-3.5 text-sm font-bold">Promo-kodingiz bormi?</summary>
      <form action={action} className="space-y-2 border-t border-line px-5 py-4">
        <div className="flex gap-2">
          <input name="code" required defaultValue={initial} placeholder="KOD" className="min-w-0 flex-1 rounded-xl border-2 border-line bg-card px-3 py-2.5 font-mono font-bold uppercase tracking-wider outline-none focus:border-cyan" />
          <button className="btn-primary shrink-0 px-4! py-2! text-sm!" disabled={pending}>{pending ? "…" : "Faollashtirish"}</button>
        </div>
        {state && <p role="status" className={`rounded-xl px-3 py-2 text-sm font-semibold ${state.ok ? "bg-ok-soft text-ok" : "bg-no-soft text-no"}`}>{state.message}</p>}
      </form>
    </details>
  );
}
