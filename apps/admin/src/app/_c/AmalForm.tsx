"use client";
import { useState } from "react";
import type { Amal } from "@/lib/sections.ts";
import { previewAmal, runAmal } from "../actions.ts";
import { Confirm, type Preview } from "./Confirm.tsx";
import { Result } from "./Result.tsx";

const LONG = new Set(["text", "list", "plan", "html", "json", "data", "body", "ids", "message", "options"]);

export function AmalForm({ x, labels, danger, confirm }: { x: Amal; labels: Record<string, string>; danger: { t: string; c: string } | null; confirm: boolean }) {
  const [form, setForm] = useState<Record<string, string>>(() => Object.fromEntries(x.p.map((k) => [k, ""])));
  const [res, setRes] = useState<Record<string, unknown> | null>(null);
  const [dlg, setDlg] = useState(false);
  const [pv, setPv] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try { setRes(await runAmal(x.side, x.a, form, pv ? { before: pv.before, after: pv.after, n: pv.n, sample: pv.sample } : undefined)); }
    finally { setBusy(false); setDlg(false); }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!confirm) return run();
    setPv(null); setDlg(true);
    setPv(await previewAmal(x.side, x.a, form));
  }
  return (
    <>
      <form className="af card" onSubmit={submit}>
        {x.p.map((k) => (
          <label key={k}>
            <span>{labels[k] ?? k} <code>{k}</code></span>
            {LONG.has(k)
              ? <textarea rows={k === "text" ? 6 : 4} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
              : <input value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />}
          </label>
        ))}
        {!x.p.length && <p className="sub">Parametr kerak emas.</p>}
        <div><button type="submit" disabled={busy}>{x.w ? "Bajarish…" : "Ko'rish"}</button></div>
      </form>
      {dlg && <Confirm title={x.t} danger={danger} params={form} preview={pv} busy={busy} onOk={run} onCancel={() => setDlg(false)} />}
      {res && <Result r={res} />}
    </>
  );
}
