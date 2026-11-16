"use client";
import { useState } from "react";
import { type Amal, FIELD, type FieldSpec, checkField } from "@/lib/sections.ts";
import { previewAmal, runAmal } from "../actions.ts";
import { Confirm, type Preview } from "./Confirm.tsx";
import { Pick } from "./Pick.tsx";
import { Result } from "./Result.tsx";

// Tugmadagi amal nomi: qisqa bo'lsa amalning o'z nomi, uzun bo'lsa umumiy fe'l
const okOf = (x: Amal) => (x.t.length <= 34 ? x.t : x.w ? "Tasdiqlash" : "Ko'rish");

export function AmalForm({ x, danger, confirm, over = {} }: { x: Amal; danger: { t: string; c: string } | null; confirm: boolean; over?: Record<string, FieldSpec> }) {
  const spec = (k: string): FieldSpec => over[k] ?? FIELD[k] ?? { label: k };
  const [form, setForm] = useState<Record<string, string>>(() => Object.fromEntries(x.p.map((k) => [k, ""])));
  const [res, setRes] = useState<Record<string, unknown> | null>(null);
  const [dlg, setDlg] = useState(false);
  const [pv, setPv] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<Record<string, string>>({});
  const set = (k: string, v: string) => { setForm({ ...form, [k]: v }); if (bad[k]) setBad({ ...bad, [k]: "" }); };
  // tasdiq oynasida yorliqlar bilan (kalit nomi emas), tanlovda — tanlangan matn
  const shown = Object.fromEntries(x.p.map((k) => { const f = spec(k); return [f.label, f.options?.find(([o]) => o === form[k])?.[1] ?? form[k] ?? ""]; }));

  async function run() {
    setBusy(true);
    try { setRes(await runAmal(x.side, x.a, form, pv ? { before: pv.before, after: pv.after, n: pv.n, sample: pv.sample } : undefined)); }
    finally { setBusy(false); setDlg(false); }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs = Object.fromEntries(x.p.map((k) => [k, checkField(k, form[k] ?? "") ?? ""]).filter(([, m]) => m));
    setBad(errs);
    if (Object.keys(errs).length) return;
    if (!confirm) return run();
    setPv(null); setDlg(true);
    setPv(await previewAmal(x.side, x.a, form));
  }
  return (
    <>
      <form className="af card" onSubmit={submit} noValidate>
        {x.p.map((k) => {
          const f = spec(k), id = `f-${k}`, err = bad[k];
          const common = { id, value: form[k], "aria-invalid": err ? true : undefined, "aria-describedby": err ? `${id}-e` : undefined };
          return (
            <div key={k} className="fld">
              {f.kind === "pick" ? <span className="lbl" id={`${id}-l`}>{f.label}</span> : <label htmlFor={id}>{f.label}</label>}
              {f.hint && <small>{f.hint}</small>}
              {f.kind === "pick" ? <Pick name={id} label={f.label} value={form[k] ?? ""} options={f.options!} onChange={(v) => set(k, v)} />
                : f.kind === "long" || f.kind === "json" || f.kind === "lines" ? <textarea {...common} rows={f.kind === "long" ? 6 : 4} spellCheck={f.kind === "long"} onChange={(e) => set(k, e.target.value)} />
                : <input {...common} type={f.kind === "date" ? "date" : f.kind === "datetime" ? "datetime-local" : "text"} inputMode={f.kind === "num" || k === "tg" ? "numeric" : undefined} onChange={(e) => set(k, e.target.value)} />}
              {err && <small className="no" id={`${id}-e`} role="alert">{err}</small>}
            </div>
          );
        })}
        {!x.p.length && <p className="sub">Hech narsa to&apos;ldirish shart emas.</p>}
        {x.p.length > 0 && <p className="sub">Bo&apos;sh qoldirilgan maydon yuborilmaydi.</p>}
        <div><button type="submit" className="p" disabled={busy}>{x.w ? "Davom etish" : "Ko'rish"}</button></div>
      </form>
      {dlg && <Confirm title={x.t} ok={okOf(x)} danger={danger} params={shown} preview={pv} busy={busy} onOk={run} onCancel={() => setDlg(false)} />}
      {res && <Result r={res} />}
    </>
  );
}
