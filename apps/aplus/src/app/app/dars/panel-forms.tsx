"use client";
// Ustoz paneli: bir bosishli amallar (natija xabari shu joyda)
import { useConfirm } from "@/components/confirm";
import { useActionState, type ReactNode } from "react";
import type { PanelState } from "./ustoz-actions";

type Action = (prev: PanelState, form: FormData) => Promise<PanelState>;

export function PanelButton({ action, group, children, className = "btn-ghost w-full py-2.5! text-sm", extra, confirm }: {
  action: Action; group: number; children: ReactNode; className?: string; extra?: Record<string, string>; confirm?: string;
}) {
  const [state, run, pending] = useActionState(action, null);
  const cf = useConfirm();
  return (
    <form action={run} onSubmit={confirm ? cf.guard({ text: confirm, yes: typeof children === "string" ? children : "Tasdiqlash" }) : undefined} className="space-y-1">
      {cf.node}
      <input type="hidden" name="group" value={group} />
      {extra && Object.entries(extra).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button disabled={pending} className={`${className} disabled:opacity-60`}>{pending ? "…" : children}</button>
      {state && <p role="status" className={`text-xs font-semibold ${state.ok ? "text-ok" : "text-no"}`}>{state.message}</p>}
    </form>
  );
}

export function AnnounceForm({ action, group }: { action: Action; group: number }) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form action={run} className="space-y-2">
      <input type="hidden" name="group" value={group} />
      <textarea name="text" required minLength={2} maxLength={1500} rows={3} placeholder="Masalan: Ertaga 21:00 quiz o‘rniga katta takrorlash bo‘ladi…"
        className="w-full rounded-xl border-2 border-line bg-card px-3.5 py-2.5 text-sm outline-none focus:border-cyan" />
      <button disabled={pending} className="btn-primary w-full py-2.5! text-sm disabled:opacity-60">{pending ? "Yuborilmoqda…" : "📣 Telegram guruhga yuborish"}</button>
      {state && <p role="status" className={`text-xs font-semibold ${state.ok ? "text-ok" : "text-no"}`}>{state.message}</p>}
    </form>
  );
}

/** SUPER: AI/avtomatik qoralama — ustoz tahrirlaydi va yuboradi (yoki o'tkazib yuboradi) */
export function CareReviewForm({ action, group, id, draft }: { action: Action; group: number; id: number; draft: string }) {
  const [state, run, pending] = useActionState(action, null);
  if (state?.ok) return <p role="status" className="text-xs font-semibold text-ok">{state.message}</p>;
  return (
    <form action={run} className="space-y-2">
      <input type="hidden" name="group" value={group} />
      <input type="hidden" name="id" value={id} />
      <textarea name="text" defaultValue={draft} required maxLength={3500} rows={Math.min(14, Math.max(5, draft.split("\n").length + 1))}
        className="w-full rounded-xl border-2 border-line bg-card px-3 py-2 text-sm leading-snug outline-none focus:border-cyan" />
      <div className="flex gap-2">
        <button name="op" value="send" disabled={pending} className="btn-primary flex-1 py-2! text-sm disabled:opacity-60">{pending ? "…" : "✅ Yuborish"}</button>
        <button name="op" value="skip" disabled={pending} className="btn-ghost lg-b py-2! text-sm disabled:opacity-60">O‘tkazish</button>
      </div>
      {state && <p role="status" className="text-xs font-semibold text-no">{state.message}</p>}
    </form>
  );
}
