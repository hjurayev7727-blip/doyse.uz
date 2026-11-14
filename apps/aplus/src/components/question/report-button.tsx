"use client";
// "Xato topdingizmi?" — savoldagi xatoni xabar qilish (tasdiqlangan birinchi xabar uchun +3 kun Premium)
import { Flag } from "lucide-react";
import { useState, useTransition } from "react";
import { reportQuestion } from "@/app/app/mashq/actions";

export function ReportButton({ questionId }: { questionId: number }) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();

  if (status?.ok) return <p className="text-xs font-semibold text-ok">{status.message}</p>;
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-gold-soft px-3 py-1.5 text-xs font-bold text-ink hover:border-gold">
        <Flag size={13} aria-hidden />Xato topdingizmi? Xabar bering — +3 kun Premium
      </button>
    );
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => setStatus(await reportQuestion(questionId, msg)));
      }}
    >
      <textarea
        value={msg}
        onChange={(e) => setMsg(e.target.value)}
        rows={2}
        maxLength={1000}
        placeholder="Nima noto'g'ri? (masalan: javob eskirgan, modda o'zgargan, ikkita to'g'ri javob bor)"
        className="w-full rounded-xl border-2 border-line bg-card px-3 py-2 text-sm outline-none focus:border-cyan"
      />
      <p className="text-[11.5px] text-mute">Ekspert tasdiqlasa — bu savol bo&apos;yicha birinchi xabar bergan foydalanuvchiga +3 kun Premium.</p>
      <div className="flex items-center gap-2">
        <button disabled={pending || msg.trim().length < 3} className="btn-ghost px-3! py-2! text-sm!">Yuborish</button>
        {status && !status.ok && <span className="text-xs text-no">{status.message}</span>}
      </div>
    </form>
  );
}
