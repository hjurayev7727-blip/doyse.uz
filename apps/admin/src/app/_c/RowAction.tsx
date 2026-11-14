"use client";
// Jadval qatoridagi tugma: bitta amal, tasdiq oynasi (nima o'zgaradi) va jurnal bilan
import { useState } from "react";
import type { Side } from "@/lib/sections.ts";
import { runAmal } from "../actions.ts";
import { Confirm } from "./Confirm.tsx";

export function RowAction({ side, a, label, title, form, before, after, danger, reason }: {
  side: Side; a: string; label: string; title: string; form: Record<string, string>; before: unknown; after: unknown;
  danger: { t: string; c: string } | null; reason?: boolean;
}) {
  const [dlg, setDlg] = useState(false);
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState("");
  const [st, setSt] = useState<string | null>(null);
  async function run() {
    setBusy(true);
    const r = (await runAmal(side, a, reason ? { ...form, reason: why, note: why } : form, { before, after })) as { err?: string };
    setBusy(false); setDlg(false);
    setSt(r.err ? "Xato: " + r.err : "✓");
  }
  if (st === "✓") return <span className="ok">{label} ✓</span>;
  return (
    <>
      <button type="button" className={danger?.c === "x-ochir" ? "sm ghost" : "sm"} onClick={() => setDlg(true)}>{label}</button>
      {st && <span className="no"> {st}</span>}
      {dlg && (
        <Confirm title={title} danger={danger} params={{}} preview={{ before, after }} busy={busy} ready={!reason || why.trim().length >= 3} onOk={run} onCancel={() => setDlg(false)}>
          {reason && <label className="why">Sabab (talabaga yuboriladi)<input value={why} onChange={(e) => setWhy(e.target.value)} autoFocus /></label>}
        </Confirm>
      )}
    </>
  );
}
