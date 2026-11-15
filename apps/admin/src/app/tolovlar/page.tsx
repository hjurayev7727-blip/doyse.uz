// v2 to'lovlar: holat tablari, chek rasmi, tekshiruv belgilari, joyida tasdiq/rad; pastda oy tushumi, tariflar, promo, ustozlar ulushi
import Link from "next/link";
import { fmt, kun, oldin, som } from "@/lib/fmt.ts";
import { HOLAT, payExtras, paysData, type Holat } from "@/lib/home.ts";
import { XAVF } from "@/lib/sections.ts";
import { Acts } from "../_c/Act.tsx";
import { Chek } from "../_c/Chek.tsx";
import { SideChip } from "../_c/Queue.tsx";

const TAB: [Holat, string][] = [["kutilmoqda", "Kutilmoqda"], ["tasdiqlangan", "Tasdiqlangan"], ["rad", "Rad etilgan"], ["qaytarilgan", "Qaytarilgan"]];
const ST: Record<string, [string, string]> = { paid: ["To'landi", "c-ok"], cancel: ["Rad etilgan", "c-bad"], rejected: ["Rad etilgan", "c-bad"], refund: ["Qaytarilgan", "c-info"], refunded: ["Qaytarilgan", "c-info"] };
const USUL: Record<string, string> = { manual: "Karta (chek)", payme: "Payme", click: "Click", stars: "Stars", admin: "Admin sovg'asi", gift: "Sovg'a" };

export default async function Tolovlar({ searchParams }: { searchParams: Promise<{ holat?: string }> }) {
  const raw = (await searchParams).holat ?? "kutilmoqda", h: Holat = raw in HOLAT ? (raw as Holat) : "kutilmoqda";
  const [d, x] = await Promise.all([paysData(h), payExtras()]);
  return (
    <>
      <div className="top">
        <div><h1>To&apos;lovlar</h1><p className="sub">Karta orqali to&apos;langan cheklar shu yerda tekshiriladi. Payme va Click o&apos;zi tasdiqlanadi.</p></div>
        <nav className="tabs" aria-label="Holat">
          {TAB.map(([k, t]) => <Link key={k} href={k === "kutilmoqda" ? "/tolovlar" : `/tolovlar?holat=${k}`} aria-current={k === h ? "page" : undefined}>{t}{k === "kutilmoqda" && h === k ? ` · ${d.items.length}` : ""}</Link>)}
        </nav>
      </div>
      {(d.err.doyse || d.err.aplus) && <p className="warn">{[d.err.doyse && `DOYSE: ${d.err.doyse}`, d.err.aplus && `A+: ${d.err.aplus}`].filter(Boolean).join(" · ")}</p>}

      <section className="card">
        {h === "kutilmoqda" ? (
          !d.items.length ? <p className="empty">Tekshiriladigan chek yo&apos;q.</p> : (
            <div className="tbl"><table>
              <thead><tr><th>Chek</th><th>Kim</th><th>Loyiha</th><th className="num">Summa</th><th>Yuborilgan</th><th>Tekshiruv</th><th></th></tr></thead>
              <tbody>{d.items.map((p) => (
                <tr key={p.key}>
                  <td>{p.chek ? <Chek side={p.side} id={p.chek.id} n={p.chek.n} who={p.who ?? ""} /> : <span className="chip">{p.side === "aplus" ? "Payme" : "—"}</span>}</td>
                  <td><b>{p.href ? <Link href={p.href}>{p.who}</Link> : p.who}</b><div className="sub">{p.sub.split(" · ").slice(0, -1).join(" · ")}</div></td>
                  <td><SideChip side={p.side} /></td>
                  <td className="num"><b>{p.sum}</b></td>
                  <td>{oldin(p.ts)}</td>
                  <td><div className="split">{p.flags?.map((f) => <span key={f.t} className={`chip ${f.c}`}>{f.t}</span>)}</div></td>
                  <td><Acts list={p.acts} /></td>
                </tr>
              ))}</tbody>
            </table></div>
          )
        ) : !d.rows.length ? <p className="empty">Bu holatda to&apos;lov yo&apos;q.</p> : (
          <div className="tbl"><table>
            <thead><tr><th>Sana</th><th>Kim</th><th>Loyiha</th><th>Tarif</th><th>Usul</th><th className="num">Summa</th><th>Holat</th><th /></tr></thead>
            <tbody>{d.rows.slice(0, 200).map((r) => (
              <tr key={r.key}><td>{kun(r.ts)}</td><td>{r.tg ? <Link href={`/odam/${r.tg}`}>{r.who}</Link> : r.who}</td><td><SideChip side={r.side} /></td>
                <td>{r.tarif}</td><td>{USUL[r.usul] ?? r.usul}</td><td className="num">{fmt(r.sum)}</td><td><span className={`chip ${ST[r.st]?.[1] ?? ""}`}>{ST[r.st]?.[0] ?? r.st}</span></td>
                <td>{r.side === "aplus" && r.st === "paid" && <Acts list={[{ side: "aplus", a: "refundPayment", label: "Qaytarish", kind: "d", title: `${r.who}: to'lovni qaytarish`, form: { id: r.key.slice(1) }, danger: XAVF.pul,
                  fields: [{ k: "reason", label: "Sabab" }], before: { holat: "to'langan", summa: som(r.sum) }, after: { holat: "qaytarilgan", natija: "Premium/a'zolik bekor qilinadi", sabab: "{reason}" } }]} />}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </section>

      <div className="kpis">
        <div className="card kpi"><span className="l">Shu oy tushum</span><span className="v">{fmt((x.month.d ?? 0) + (x.month.a ?? 0))}</span><span className="d">{x.month.dn + x.month.an} ta to&apos;lov</span>
          <div className="split"><span className="chip c-d">DOYSE {x.month.d == null ? "—" : fmt(x.month.d)}</span><span className="chip c-a">A+ {x.month.a == null ? "—" : fmt(x.month.a)}</span></div></div>
        <div className="card kpi"><span className="l">Kutilayotgan cheklar</span><span className="v">{h === "kutilmoqda" ? d.items.length : "—"}</span><span className="d">ikki loyihada</span></div>
        <div className="card kpi"><span className="l">Ustozlar ulushi (DOYSE)</span><span className="v">{fmt(x.ustoz.d.reduce((s, u) => s + u.bal, 0))}</span><span className={x.ustoz.d.length ? "d down" : "d"}>{x.ustoz.d.length ? `${x.ustoz.d.length} ustozga to'lanmagan` : "to'lanmagan yo'q"}</span></div>
        <div className="card kpi"><span className="l">A+ guruh to&apos;lovlari ({x.ustoz.aMonth || "shu oy"})</span><span className="v">{fmt(x.ustoz.aGroupSum)}</span><span className="d">ustoz ulushi shundan hisoblanadi</span></div>
      </div>

      <div className="cols">
        <section className="card">
          <div className="hd"><h2>Tariflar</h2><Link className="btn" href="/matnlar">DOYSE tarifini tahrirlash</Link></div>
          <dl>
            {x.dplan && <><dt><span className="chip c-d">DOYSE</span> Oylik</dt><dd>{som(Number(x.dplan.price) || 0)} · {String(x.dplan.days)} kun</dd>
              {Number(x.dplan.yr_on) ? <><dt><span className="chip c-d">DOYSE</span> Yillik</dt><dd>{som(Number(x.dplan.yr_price) || 0)} · {String(x.dplan.yr_days)} kun</dd></> : null}
              {Number(x.dplan.sale_pct) ? <><dt>Chegirma</dt><dd>{String(x.dplan.sale_pct)}%</dd></> : null}</>}
          </dl>
          {x.aplans.length > 0 && (
            <div className="list" style={{ marginTop: 12 }}>{x.aplans.map((p) => (
              <div className="item" key={String(p.code)}>
                <div className="t"><b>{String(p.title)}</b><span><span className="chip c-a">A+</span> {som(Number(p.price_uzs) || 0)} · {String(p.months)} oy{p.is_active ? "" : " · o'chiq"}</span></div>
                <Acts list={[{ side: "aplus", a: "togglePlan", label: p.is_active ? "O'chirish" : "Yoqish", kind: p.is_active ? "d" : "", title: `Tarif «${p.title}»: ${p.is_active ? "o'chirish" : "yoqish"}`,
                  form: { code: String(p.code), on: p.is_active ? "0" : "1" }, danger: XAVF.ochir, before: { holat: p.is_active ? "yoqilgan" : "o'chiq" }, after: { holat: p.is_active ? "o'chiq" : "yoqilgan" } }]} />
              </div>
            ))}</div>
          )}
        </section>
        <section className="card">
          <div className="hd"><h2>Promo-kodlar</h2><span className="chip c-a">A+</span></div>
          {!x.promo.length ? <p className="empty">Promo-kod yo&apos;q.</p> : (
            <div className="list">{x.promo.slice(0, 30).map((p) => (
              <div className="item" key={String(p.code)}>
                <div className="t"><b>{String(p.code)}</b><span>{p.kind === "discount" ? `${String(p.pct)}% chegirma` : `${String(p.days)} kun bepul`} · {String(p.used ?? 0)}{p.max_uses ? `/${String(p.max_uses)}` : ""} marta{p.expires_at ? ` · ${kun(String(p.expires_at))}gacha` : ""}{p.active ? "" : " · o'chiq"}</span></div>
                <Acts list={[{ side: "aplus", a: "togglePromo", label: p.active ? "O'chirish" : "Yoqish", kind: p.active ? "d" : "", title: `Promo ${p.code}: ${p.active ? "o'chirish" : "yoqish"}`,
                  form: { code: String(p.code), on: p.active ? "0" : "1" }, danger: XAVF.ochir, before: { holat: p.active ? "faol" : "o'chiq" }, after: { holat: p.active ? "o'chiq" : "faol" } }]} />
              </div>
            ))}</div>
          )}
          <p className="sub" style={{ marginTop: 10 }}>Yangi promo: <Link href="/amal/aplus/createPromo">yaratish</Link></p>
        </section>
      </div>

      {x.ustoz.d.length > 0 && (
        <section className="card">
          <div className="hd"><h2>Ustozlarga to&apos;lanadigan ulush</h2><span className="chip c-d">DOYSE</span></div>
          <div className="list">{x.ustoz.d.map((u) => (
            <div className="item" key={u.tg}>
              <div className="t"><b><Link href={`/odam/${u.tg}`}>{u.ism}</Link></b><span>to&apos;lanmagan: {som(u.bal)}</span></div>
              <Acts list={[{ side: "doyse", a: "ust.pul.pay", label: "To'landi", kind: "p", title: `${u.ism}: ulush kartaga o'tkazildi`, form: { tg: String(u.tg) }, danger: XAVF.pul,
                before: { balans: som(u.bal) }, after: { balans: "0 so'm", holat: "to'landi deb yopiladi" } }]} />
            </div>
          ))}</div>
        </section>
      )}
    </>
  );
}
