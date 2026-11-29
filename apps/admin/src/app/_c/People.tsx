"use client";
// v3 Odamlar jadvali: qatorni bosish — o'ng yon panelda karta (sahifa almashmaydi); belgilash — bir nechta odamga bitta amal; eksport (CSV).
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Side } from "@/lib/sections.ts";
import { logExport } from "../actions.ts";
import { Act, type ActSpec } from "./Act.tsx";

export type PRowV = { id: string; side: Side; cells: string[]; href: string; many?: Record<string, string> };   // many — Doyse ommaviy amali uchun shu odamning maydonlari

export function People({ cols, rows, cur, bulk, nima }: { cols: string[]; rows: PRowV[]; cur?: string; bulk: ActSpec[]; nima: string }) {
  const router = useRouter();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const picked = rows.filter((r) => sel.has(r.id));
  const tog = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const all = rows.length > 0 && sel.size === rows.length;

  function csv() {
    const L = picked.length ? picked : rows, q = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const txt = "﻿" + [cols, ...L.map((r) => r.cells)].map((r) => r.map(q).join(";")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/csv;charset=utf-8" })); a.download = `odamlar-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(a.href);
    void logExport(L[0]?.side ?? "doyse", L.length, nima);
  }
  // belgilanganlar: A+ — bitta chaqiruv (ids), Doyse — har biriga alohida (many)
  const spec = (b: ActSpec): ActSpec => b.side === "aplus"
    ? { ...b, form: { ...b.form, ids: picked.map((r) => r.id).join("\n") }, after: { ...(b.after as object), kimga: `${picked.length} kishi` } }
    : { ...b, many: picked.map((r) => r.many ?? {}), after: { ...(b.after as object), kimga: `${picked.length} kishi` } };

  return (
    <>
      <div className="tbl"><table>
        <thead><tr>
          <th><input type="checkbox" checked={all} onChange={() => setSel(all ? new Set() : new Set(rows.map((r) => r.id)))} aria-label="Hammasini belgilash" /></th>
          {cols.map((c) => <th key={c}>{c}</th>)}
        </tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id} data-go className={r.id === cur ? "on" : undefined} onClick={() => router.push(r.href, { scroll: false })}>
            <td onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={sel.has(r.id)} onChange={() => tog(r.id)} aria-label={`${r.cells[0]} ni belgilash`} /></td>
            {r.cells.map((c, i) => <td key={i}>{i === 0 ? <b>{c}</b> : c || "—"}</td>)}
          </tr>
        ))}</tbody>
      </table></div>
      <div className="bulk" role="region" aria-label="Belgilanganlar bilan amallar">
        <b>{picked.length ? `${picked.length} kishi belgilandi` : `${rows.length} kishi`}</b>
        {picked.length > 0 && bulk.map((b) => <Act key={b.a + b.label + picked.length} s={spec(b)} />)}
        <button type="button" onClick={csv}>{picked.length ? "Belgilanganlarni eksport" : "Eksport (CSV)"}</button>
        {picked.length > 0 && <button type="button" className="ghost" onClick={() => setSel(new Set())}>Bekor</button>}
      </div>
    </>
  );
}
