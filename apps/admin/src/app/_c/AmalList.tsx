"use client";
import Link from "next/link";
import { useState } from "react";

export type Row = { href: string; t: string; a: string; g: string; side: "doyse" | "aplus"; w: number; xv: { t: string; c: string } | null };

export function AmalList({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const [f, setF] = useState<"" | "r" | "w" | "x">("");
  const shown = rows.filter((r) => (!q || `${r.t} ${r.a} ${r.g}`.toLowerCase().includes(q.toLowerCase()))
    && (!f || (f === "r" ? !r.w : f === "w" ? r.w : r.xv && r.xv.c !== "x-yoz")));
  const groups = [...new Set(shown.map((r) => r.g))];
  return (
    <>
      <div className="flt">
        <input type="search" placeholder="Amal qidirish…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Amal qidirish" />
        {([["", "Hammasi"], ["r", "Ko'rish"], ["w", "O'zgartirish"], ["x", "Xavfli"]] as const).map(([k, t]) => (
          <button key={k} type="button" className={f === k ? "pill on" : "pill"} aria-pressed={f === k} onClick={() => setF(k)}>{t}</button>
        ))}
      </div>
      {groups.map((g) => (
        <section key={g}>
          <h2>{g}</h2>
          <div className="card list">
            {shown.filter((r) => r.g === g).map((r) => (
              <Link key={r.href} href={r.href} className="li">
                <span className={r.side === "aplus" ? "tag ap" : "tag"}>{r.side === "aplus" ? "A+" : "DOYSE"}</span>
                <span className="li-t">{r.t}</span>
                <code>{r.a}</code>
                {r.xv && <span className={`xv ${r.xv.c}`}>{r.xv.t}</span>}
                {!r.w && <span className="xv">ko&apos;rish</span>}
              </Link>
            ))}
          </div>
        </section>
      ))}
      {!shown.length && <p className="sub">Hech narsa topilmadi.</p>}
    </>
  );
}
