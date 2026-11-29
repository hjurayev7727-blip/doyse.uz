// v2 jurnal: panel orqali qilingan har o'zgarish (kim, qachon, nima, oldin/keyin). Filtr: tomon, amal, sana; sahifalash — «oldingilari».
import Link from "next/link";
import { kun, soat } from "@/lib/fmt.ts";
import { doyse } from "@/lib/doyse.ts";
import { amal } from "@/lib/sections.ts";
import { SideChip } from "../_c/Queue.tsx";

type Rec = { k: string; t: number; side: string; who?: { email?: string; tg?: number }; a: string; p?: Record<string, unknown>; j?: { before?: unknown; after?: unknown; n?: number; sample?: string }; ok: number; err?: string };
const kv = (v: unknown) => (v === undefined ? "" : v && typeof v === "object" ? Object.entries(v).map(([k, x]) => `${k}: ${typeof x === "object" ? JSON.stringify(x) : x}`).join(", ") : String(v)).slice(0, 200);
const day = (t: number) => new Date(t + 5 * 3600e3).toISOString().slice(0, 10);

export default async function Jurnal({ searchParams }: { searchParams: Promise<{ side?: string; q?: string; d?: string; before?: string }> }) {
  const f = await searchParams;
  const r = await doyse("adm.journal", f.before ? { before: f.before } : {}).catch((e) => ({ err: String(e) }) as Record<string, unknown>);
  const all = ((r.list as Rec[] | undefined) ?? []);
  const q = (f.q ?? "").trim().toLowerCase();
  const list = all.filter((x) => (!f.side || x.side === f.side) && (!f.d || day(x.t) === f.d)
    && (!q || `${x.a} ${amal(x.side, x.a)?.t ?? ""} ${JSON.stringify(x.p ?? "")}`.toLowerCase().includes(q)));
  const last = all.at(-1);
  return (
    <>
      <div><h1>Jurnal</h1><p className="sub">Panel orqali bajarilgan har o&apos;zgartirish: kim, qachon, nima, oldin/keyin. Bir sahifada 100 tadan.</p></div>
      <form className="flt" action="/jurnal">
        <select name="side" defaultValue={f.side ?? ""} aria-label="Tomon"><option value="">Doyse va A+</option><option value="doyse">Doyse</option><option value="aplus">A+</option></select>
        <input name="q" defaultValue={f.q} placeholder="Amal yoki odam (ism, ID)" aria-label="Amal" />
        <input name="d" type="date" defaultValue={f.d} aria-label="Sana" />
        <button className="p" type="submit">Filtrlash</button>
        {(f.side || f.q || f.d || f.before) && <Link href="/jurnal">Tozalash</Link>}
      </form>
      <section className="card">
        {r.err ? <p className="warn">Jurnal o&apos;qilmadi: {String(r.err)}</p> : !list.length ? <p className="empty">Bu filtr bo&apos;yicha yozuv yo&apos;q.</p> : (
          <div className="list">{list.map((x) => {
            const tg = Number(x.p?.tg);
            return (
              <div className="item" key={x.k}>
                <span className={`chip ${x.ok ? "c-ok" : "c-bad"}`}>{x.ok ? "bajarildi" : "xato"}</span>
                <div className="t">
                  <b>{amal(x.side, x.a)?.t ?? x.a}</b>
                  <span><SideChip side={x.side === "aplus" ? "aplus" : "doyse"} /> {x.who?.email ?? "?"}{x.j?.n !== undefined && ` · ${x.j.n} kishiga`}{tg > 0 && <> · <Link href={`/odam/${tg}`}>odam kartasi</Link></>}</span>
                  {(x.j?.before !== undefined || x.j?.after !== undefined) && <span style={{ display: "block" }}>{x.j?.before !== undefined && `oldin: ${kv(x.j.before)} · `}keyin: {kv(x.j?.after)}</span>}
                  {!x.ok && x.err && <span className="no" style={{ display: "block" }}>{x.err}</span>}
                </div>
                <span className="sub">{kun(x.t)} {soat(x.t)}</span>
              </div>
            );
          })}</div>
        )}
      </section>
      {all.length >= 100 && last && <p><Link className="btn" href={`/jurnal?before=${encodeURIComponent(last.k)}${f.side ? `&side=${f.side}` : ""}`}>Oldingilari →</Link></p>}
    </>
  );
}
