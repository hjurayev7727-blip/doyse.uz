// v2 ekran qurilmalari (server): ro'yxat kartasi (o'qish amali → jadval + qatordagi tugmalar), amal kartasi, kalit-qiymat kartasi, tablar.
// Har ekran vazifadan boshlanadi: odam ID/kod yozmaydi — qator qiymatlari tugmaga o'zi qo'yiladi.
import Link from "next/link";
import type { ReactNode } from "react";
import { aplus } from "@/lib/aplus.ts";
import { doyse } from "@/lib/doyse.ts";
import { safe } from "@/lib/home.ts";
import { Acts, type ActSpec } from "./Act.tsx";
import { SideChip } from "./Queue.tsx";
import { xato } from "@/lib/xato.ts";

export type R = Record<string, unknown>;
export type Col = { k: string; t: string; v?: (r: R) => ReactNode; num?: boolean };
type Side = "doyse" | "aplus";

export const read = (side: Side, a: string, p: R = {}) => safe(() => (side === "doyse" ? doyse(a, p) : aplus(a, p)));
export const rowsOf = (r: R, k = "list") => ((r[k] as R[] | undefined) ?? []);
const cell = (v: unknown): ReactNode => (v === null || v === undefined || v === "" ? "—" : typeof v === "boolean" ? (v ? "ha" : "yo'q") : typeof v === "object" ? JSON.stringify(v).slice(0, 80) : String(v));

export function Card({ title, side, extra, children, id }: { title: string; side?: Side; extra?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section className="card" id={id}>
      <div className="hd"><h2>{title}</h2><div className="acts">{extra}{side && <SideChip side={side} />}</div></div>
      {children}
    </section>
  );
}

// Jadval: rows tayyor bo'lsa — o'zi; bo'lmasa read() dan olib (pick bilan)
export async function ListCard({ title, side, a, p, pick, rows, cols, acts, top, empty = "Hozircha hech narsa yo'q.", limit = 100, note }: {
  title: string; side: Side; a?: string; p?: R; pick?: (r: R) => R[]; rows?: R[]; cols: Col[]; acts?: (r: R) => ActSpec[];
  top?: ActSpec[]; empty?: string; limit?: number; note?: ReactNode;
}) {
  let list = rows, err: string | undefined;
  if (!list && a) { const r = await read(side, a, p); err = r.err; list = err ? [] : pick ? pick(r) : rowsOf(r); }
  list ??= [];
  return (
    <Card title={title} side={side} extra={<>{list.length > 0 && <span className="chip">{list.length} ta</span>}{top && <Acts list={top} />}</>}>
      {note && <p className="sub" style={{ marginBottom: 10 }}>{note}</p>}
      {err ? <p className="warn">Ma&apos;lumot olinmadi: {xato(err)}</p> : !list.length ? <p className="empty">{empty}</p> : (
        <div className="tbl"><table>
          <thead><tr>{cols.map((c) => <th key={c.k} className={c.num ? "num" : undefined}>{c.t}</th>)}{acts && <th />}</tr></thead>
          <tbody>{list.slice(0, limit).map((r, i) => (
            <tr key={String(r.id ?? r.k ?? r.code ?? r.tg ?? i)}>
              {cols.map((c) => <td key={c.k} className={c.num ? "num" : undefined}>{c.v ? c.v(r) : cell(r[c.k])}</td>)}
              {acts && <td><Acts list={acts(r)} /></td>}
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {list.length > limit && <p className="sub">Birinchi {limit} tasi ko&apos;rsatildi ({list.length} dan).</p>}
    </Card>
  );
}

// Kalit-qiymat (sozlama, holat)
export function KvCard({ title, side, data, labels, err, extra }: { title: string; side: Side; data: R | null; labels: [string, string, ((v: unknown) => ReactNode)?][]; err?: string; extra?: ReactNode }) {
  return (
    <Card title={title} side={side} extra={extra}>
      {err ? <p className="warn">Ma&apos;lumot olinmadi: {xato(err)}</p> : !data ? <p className="empty">Ma&apos;lumot yo&apos;q.</p> : (
        <dl>{labels.map(([k, t, f]) => [<dt key={k + "t"}>{t}</dt>, <dd key={k}>{f ? f(data[k]) : cell(data[k])}</dd>])}</dl>
      )}
    </Card>
  );
}

// Faqat tugmalar (yaratish, yuborish): har biri — tasdiq oynasi + jurnal
export const ActCard = ({ title, side, text, acts }: { title: string; side: Side; text?: ReactNode; acts: ActSpec[] }) => (
  <Card title={title} side={side}>{text && <p className="sub" style={{ marginBottom: 12 }}>{text}</p>}<Acts list={acts} /></Card>
);

// Sahifa ichidagi tablar (?t=) — faqat ochiq tab ma'lumoti o'qiladi
export function Tabs({ base, cur, items }: { base: string; cur: string; items: [string, string][] }) {
  return (
    <nav className="tabs" aria-label="Bo'limlar">
      {items.map(([k, t], i) => <Link key={k} href={i === 0 ? base : `${base}?t=${k}`} aria-current={k === cur ? "page" : undefined}>{t}</Link>)}
    </nav>
  );
}
export const tab = (raw: string | undefined, items: [string, string][]) => (items.some(([k]) => k === raw) ? raw! : items[0]![0]);

export function Head({ t, sub, children }: { t: string; sub: string; children?: ReactNode }) {
  return <div className="top"><div><h1>{t}</h1><p className="sub">{sub}</p></div>{children}</div>;
}
