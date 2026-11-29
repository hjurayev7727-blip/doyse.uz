// v3 «Pul» bloki (Mini App'dagi kabi): oltin tushum kartasi — Bugun / Hafta / Oy, Doyse va A+ alohida, ustunli grafik; yonida shu davr to'lovlari.
import Link from "next/link";
import { fmt, oldin, qisqaKun, som } from "@/lib/fmt.ts";
import type { PRow } from "@/lib/home.ts";
import { DAVR, pulOf, type Bar, type Davr } from "@/lib/v3.ts";
import { Ic } from "./Ic.tsx";
import { SideChip } from "./Queue.tsx";

export const davrOf = (raw?: string): Davr => (raw && raw in DAVR ? (raw as Davr) : "bugun");
const USUL: Record<string, string> = { manual: "karta (chek)", payme: "Payme", click: "Click", stars: "Stars" };

export function Bars({ bars }: { bars: Bar[] }) {
  const top = Math.max(1, ...bars.map((b) => b.doyse + b.aplus)), few = bars.length <= 7;
  return (
    <div className="vbars" role="img" aria-label={`${bars.length} kunlik tushum ustunlari`}>
      {bars.map((b, i) => { const t = b.doyse + b.aplus; return (
        <div key={b.d} title={`${qisqaKun(b.d)}: Doyse ${fmt(b.doyse)}, A+ ${fmt(b.aplus)} so'm`}>
          {t ? <>{b.aplus > 0 && <i className="a" style={{ height: `${(b.aplus / top) * 100}%` }} />}{b.doyse > 0 && <i style={{ height: `${(b.doyse / top) * 100}%` }} />}</> : <i className="z" />}
          {(few || i % 5 === 4 || i === bars.length - 1) && <span>{qisqaKun(b.d)}</span>}
        </div>
      ); })}
    </div>
  );
}

export function PulCard({ rows, davr, base, q = "" }: { rows: PRow[]; davr: Davr; base: string; q?: string }) {
  const p = pulOf(rows, davr);
  return (
    <section className="card gold">
      <div className="hd">
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}><Ic n="coin" c="w" lg /><div><h2>Tushum · {DAVR[davr][0].toLowerCase()}</h2><div className="kpi"><span className="v">{som(p.doyse + p.aplus)}</span></div></div></div>
        <nav className="seg" aria-label="Davr">
          {(Object.keys(DAVR) as Davr[]).map((k) => <Link key={k} href={`${base}${k === "bugun" ? "" : `?d=${k}`}${q}`} aria-current={k === davr ? "page" : undefined} scroll={false}>{DAVR[k][0]}</Link>)}
        </nav>
      </div>
      <div className="kpi"><div className="pr">
        <div><b>{fmt(p.doyse)}</b><span>Doyse, so&apos;m</span></div>
        <div><b>{fmt(p.aplus)}</b><span>A+, so&apos;m</span></div>
      </div></div>
      <Bars bars={p.bars} />
      <p className="sub">{p.n ? `${p.n} ta to'lov. Ustunda oq — Doyse, qora — A+.` : "Bu davrda to'lov yo'q."}</p>
    </section>
  );
}

export function PayFeed({ rows, empty = "Hali to'lov yo'q." }: { rows: PRow[]; empty?: string }) {
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <div className="list">{rows.map((r) => (
      <div className="item" key={r.key}>
        <div className="t"><b>{r.tg ? <Link href={`/odam/${r.tg}`}>{r.who}</Link> : r.who}</b><span><SideChip side={r.side} /> {r.tarif} · {USUL[r.usul] ?? r.usul} · {oldin(r.ts)}</span></div>
        <span className="sum">+{fmt(r.sum)}</span>
      </div>
    ))}</div>
  );
}
