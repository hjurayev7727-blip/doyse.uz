"use client";
import { useMemo, useState } from "react";
import { xato } from "@/lib/xato.ts";

const scalar = (v: unknown) => v === null || typeof v !== "object";
const show = (v: unknown) => (v === null || v === undefined ? "—" : typeof v === "object" ? JSON.stringify(v) : String(v));

// Har qanday javob: ro'yxatlar — jadval (qidiruv bilan), oddiy maydonlar — ro'yxat, qolgani — JSON
export function Result({ r }: { r: Record<string, unknown> }) {
  if (r.err) return <div className="err" role="alert">Xato: {xato(r.err)}</div>;
  const entries = Object.entries(r).filter(([k]) => k !== "ok");
  const flat = entries.filter(([, v]) => scalar(v));
  const tables = entries.filter(([, v]) => Array.isArray(v) && v.length && v.every((x) => x && typeof x === "object"));
  const rest = entries.filter(([k, v]) => !scalar(v) && !tables.some(([t]) => t === k));
  return (
    <div className="res">
      {flat.length > 0 && <dl>{flat.map(([k, v]) => [<dt key={k + "t"}>{k}</dt>, <dd key={k}>{show(v)}</dd>])}</dl>}
      {tables.map(([k, v]) => <Table key={k} title={k} rows={v as Record<string, unknown>[]} />)}
      {rest.length > 0 && <pre className="json">{JSON.stringify(Object.fromEntries(rest), null, 2)}</pre>}
      {!entries.length && <p className="sub">Bajarildi.</p>}
    </div>
  );
}

export function Table({ title, rows }: { title?: string; rows: Record<string, unknown>[] }) {
  const [q, setQ] = useState("");
  const cols = useMemo(() => [...new Set(rows.slice(0, 50).flatMap((r) => Object.keys(r)))].slice(0, 12), [rows]);
  const shown = q ? rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q.toLowerCase())) : rows;
  return (
    <div className="card tbl">
      <div className="tbl-h">
        {title && <b>{title}</b>}
        <span className="sub">{shown.length} / {rows.length}</span>
        <input type="search" placeholder="Filtr…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Jadvalni filtrlash" />
      </div>
      <div className="scroll">
        <table>
          <thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {shown.slice(0, 500).map((r, i) => (
              <tr key={i}>{cols.map((c) => <td key={c}>{show(r[c]).slice(0, 160)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
