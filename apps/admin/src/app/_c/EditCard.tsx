"use client";
// Matn va sozlama tahriri (8-poll, 3-qaror): faqat o'zgargan maydonlar, tasdiq oynasida oldin/keyin, keyin jurnal.
import { useState } from "react";
import type { Side } from "@/lib/sections.ts";
import { runAmal } from "../actions.ts";
import { Confirm } from "./Confirm.tsx";
import { xato } from "@/lib/xato.ts";

export type Field = { k: string; label: string; value: string; long?: boolean; hint?: string };

export function EditCard({ side, a, title, fields, wrap, extra, danger }: {
  side: Side; a: string; title: string; fields: Field[]; wrap?: string; extra?: Record<string, string>; danger?: { t: string; c: string } | null;
}) {
  const init = Object.fromEntries(fields.map((f) => [f.k, f.value]));
  const [saved, setSaved] = useState(init);
  const [v, setV] = useState(init);
  const [dlg, setDlg] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const changed = fields.filter((f) => v[f.k] !== saved[f.k]);
  const before = Object.fromEntries(changed.map((f) => [f.label, saved[f.k]]));
  const after = Object.fromEntries(changed.map((f) => [f.label, v[f.k]]));
  const form = wrap ? { ...extra, [wrap]: JSON.stringify(Object.fromEntries(changed.map((f) => [f.k, v[f.k]]))) } : { ...extra, ...v };

  async function run() {
    setBusy(true);
    const r = (await runAmal(side, a, form, { before, after })) as { err?: string };
    setBusy(false); setDlg(false);
    if (r.err) setMsg("Xato: " + xato(r.err));
    else { setSaved(v); setMsg("Saqlandi ✓"); }
  }
  return (
    <div className="card ec">
      <h3>{title}</h3>
      <form onSubmit={(e) => { e.preventDefault(); setMsg(null); setDlg(true); }}>
        {fields.map((f) => (
          <label key={f.k}>
            <span>{f.label}{f.hint && <small> — {f.hint}</small>}</span>
            {f.long
              ? <textarea rows={4} value={v[f.k]} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} />
              : <input value={v[f.k]} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} />}
          </label>
        ))}
        <div className="ec-b">
          <button type="submit" disabled={!changed.length || busy}>Saqlash{changed.length ? ` (${changed.length})` : ""}</button>
          {changed.length > 0 && <button type="button" className="ghost" onClick={() => setV(saved)}>Qaytarish</button>}
          {msg && <span className={msg.startsWith("Xato") ? "no" : "ok"}>{msg}</span>}
        </div>
      </form>
      {dlg && <Confirm title={`${title}: o'zgarishlar saqlansinmi`} ok="Saqlash" danger={danger ?? null} params={{}} preview={{ before, after }} busy={busy} onOk={run} onCancel={() => setDlg(false)} />}
    </div>
  );
}
