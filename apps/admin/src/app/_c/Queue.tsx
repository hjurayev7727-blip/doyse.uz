// «Javob kutmoqda» qatorlari: tur, loyiha (DOYSE sariq / A+ ko'k), kim, holat belgilari va joyida tugmalar
import Link from "next/link";
import type { QItem } from "@/lib/home.ts";
import { Acts } from "./Act.tsx";
import { Chek } from "./Chek.tsx";

export const SideChip = ({ side }: { side: "doyse" | "aplus" }) => <span className={side === "aplus" ? "chip c-a" : "chip c-d"}>{side === "aplus" ? "A+" : "DOYSE"}</span>;

export function Queue({ items, empty = "Hammasi javob berilgan." }: { items: QItem[]; empty?: string }) {
  if (!items.length) return <p className="empty">{empty}</p>;
  return (
    <div className="list">
      {items.map((x) => (
        <div className="item" key={x.key}>
          <span className={`chip ${x.c}`}>{x.k}</span>
          {x.chek && <Chek side={x.side} id={x.chek.id} n={x.chek.n} who={x.who ?? x.title} />}
          <div className="t">
            <b>{x.href ? <Link href={x.href}>{x.title}</Link> : x.title}</b>
            <span><SideChip side={x.side} /> {x.sub}</span>
            {x.flags && <div className="split">{x.flags.map((f) => <span key={f.t} className={`chip ${f.c}`}>{f.t}</span>)}</div>}
          </div>
          <Acts list={x.acts} />
        </div>
      ))}
    </div>
  );
}
