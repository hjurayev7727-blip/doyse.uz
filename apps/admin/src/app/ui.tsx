import type { Side } from "@doyse/api";

export const fmt = (n: number) => new Intl.NumberFormat("uz-UZ").format(n).replace(/,/g, " ");
export const som = (n: number) => `${fmt(Math.round(n))} so'm`;
export const day = (s: string | null) => (s ? s.slice(0, 10) : "—");

export function Stat({ k, v, sub }: { k: string; v: string | number; sub?: string }) {
  return (
    <div className="card">
      <div className="k">{k}</div>
      <div className="v">{typeof v === "number" ? fmt(v) : v}{sub && <small>{sub}</small>}</div>
    </div>
  );
}

export function SideBlock<T>({ title, tag, s, children }: { title: string; tag: "doyse" | "aplus"; s: Side<T>; children: (d: T) => React.ReactNode }) {
  return (
    <section>
      <h2><span className={tag === "aplus" ? "tag ap" : "tag"}>{tag === "aplus" ? "A+" : "DOYSE"}</span> {title}</h2>
      {s.ok ? children(s.data) : <div className="err">Ma&apos;lumot olinmadi: {s.error}</div>}
    </section>
  );
}
