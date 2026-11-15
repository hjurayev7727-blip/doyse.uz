// v3 «Bugun» (Mini App darajasi): oltin tushum kartasi va ko'rsatkichlar (DOYSE / A+ alohida), «Diqqat talab» ogohlantirishlari,
// «Javob kutmoqda» navbati joyida tugmalar bilan, so'nggi to'lovlar lentasi, jonli seminarlarga kirish so'rovlari, 14 kunlik tushum.
import Link from "next/link";
import { chart, delta, fmt, grName, kun, qisqaKun } from "@/lib/fmt.ts";
import { homeData, type Kpi } from "@/lib/home.ts";
import { XAVF } from "@/lib/sections.ts";
import { todayData } from "@/lib/v3.ts";
import { Acts } from "./_c/Act.tsx";
import { Ic } from "./_c/Ic.tsx";
import { PayFeed } from "./_c/Pul.tsx";
import { Queue } from "./_c/Queue.tsx";

const IC: [string, "" | "k" | "r" | "w"][] = [["coin", "w"], ["user", ""], ["star", "k"], ["bolt", "r"]];

export default async function Home() {
  const [{ kpis, rev14, q, err }, td] = await Promise.all([homeData(), todayData()]);
  const best = rev14.reduce((m, x) => (x.s > m.s ? x : m), rev14[0] ?? { d: "", s: 0 });
  const pend = td.live.flatMap((l) => (l.pend ?? []).map((p) => ({ ...p, room: l.room, gr: l.gr })));
  return (
    <>
      <div><h1>Bugun, {kun(Date.now())}</h1><p className="sub">{q.items.length ? `${q.items.length} ta ish javobingizni kutyapti` : "Javob kutayotgan ish yo'q"}</p></div>
      {(err.doyse || err.aplus) && <p className="warn">{[err.doyse && `DOYSE: ${err.doyse}`, err.aplus && `A+: ${err.aplus}`].filter(Boolean).join(" · ")}</p>}
      <div className="kpis">{kpis.map((k, i) => <KpiCard key={k.l} k={k} gold={i === 0} ic={IC[i]!} />)}</div>

      <div className="split2">
        <section className="card">
          <div className="hd"><h2>Javob kutmoqda</h2><span className={q.items.length ? "chip c-warn" : "chip c-ok"}>{q.items.length} ta</span></div>
          <Queue items={q.items} />
        </section>
        <div style={{ display: "grid", gap: "var(--gap)", alignContent: "start" }}>
          <section className="card">
            <div className="hd"><h2>Diqqat talab</h2><span className={td.alerts.length ? "chip c-warn" : "chip c-ok"}>{td.alerts.length} ta</span></div>
            {td.err && <p className="warn">DOYSE: {td.err}</p>}
            {!td.alerts.length ? <p className="empty">Hammasi joyida.</p> : (
              <div className="alerts">{td.alerts.map((a) => (
                <Link key={a.k} href={a.href} className={`al ${a.c}`}><Ic n={a.ic} c={a.c === "bad" ? "r" : a.c === "warn" ? "" : "w"} />{a.t}{a.sub && <span>{a.sub}</span>}</Link>
              ))}</div>
            )}
          </section>
          {pend.length > 0 && (
            <section className="card">
              <div className="hd"><h2>Seminarga kirish so&apos;rovlari</h2><Link href="/seminar" className="sub">pult</Link></div>
              <div className="list">{pend.map((p) => (
                <div className="item" key={p.room + p.sid}>
                  <div className="t"><b>{p.name}</b><span>{grName(p.gr)}{p.team ? ` · ${p.team}` : ""} · ro&apos;yxatda yo&apos;q</span></div>
                  <Acts list={[
                    { side: "doyse", a: "ses.approve", label: "Bugungi seminarga", kind: "p", title: `${p.name}: faqat bugungi seminarga kiritish`, form: { room: p.room, sid: p.sid, add: "0" }, danger: XAVF.xabar, after: { natija: "seminarga kiradi, guruhga qo'shilmaydi" } },
                    { side: "doyse", a: "ses.approve", label: "Guruhga", title: `${p.name}: ${grName(p.gr)} ga qo'shish`, form: { room: p.room, sid: p.sid, add: "1" }, danger: XAVF.xabar, after: { natija: "seminarga kiradi va guruh a'zosi bo'ladi" } },
                    { side: "doyse", a: "ses.reject", label: "Rad", kind: "d", title: `${p.name}: kirish so'rovini rad etish`, form: { room: p.room, sid: p.sid }, danger: XAVF.xabar, after: { natija: "rad etiladi" } },
                  ]} />
                </div>
              ))}</div>
            </section>
          )}
          <section className="card">
            <div className="hd"><h2>So&apos;nggi to&apos;lovlar</h2><Link href="/tolovlar?holat=tasdiqlangan" className="sub">hammasi</Link></div>
            <PayFeed rows={td.pays} />
          </section>
        </div>
      </div>

      <section className="card">
        <div className="hd"><h2>Tushum, 14 kun</h2><div className="legend"><span><i style={{ background: "var(--accent)" }} />jami, ming so&apos;m</span></div></div>
        {rev14.length ? (
          <svg className="chart" viewBox="0 0 320 110" width="100%" role="img" aria-label="14 kunlik tushum grafigi" style={{ maxHeight: 260 }}>
            {(() => { const cc = chart(rev14.map((x) => x.s / 1000), 320, 110, 30, 6, 8, 18); return (<>
              {cc.ticks.map((t) => (<g key={t}><line x1={30} x2={314} y1={cc.y(t)} y2={cc.y(t)} stroke="var(--line)" /><text x={26} y={cc.y(t) + 3} textAnchor="end">{fmt(t)}</text></g>))}
              <polygon points={`30,${cc.y(0)} ${cc.pts} 314,${cc.y(0)}`} fill="var(--accent)" opacity=".22" />
              <polyline points={cc.pts} fill="none" stroke="var(--accent)" strokeWidth={2.2} strokeLinejoin="round" />
              <circle cx={cc.x(rev14.length - 1)} cy={cc.y(rev14.at(-1)!.s / 1000)} r={3.2} fill="var(--fg)" stroke="#fff" strokeWidth={1.5} />
              {[0, 7, rev14.length - 1].map((i) => rev14[i] && (<text key={i} x={cc.x(i)} y={106} textAnchor={i === 0 ? "start" : i === rev14.length - 1 ? "end" : "middle"}>{qisqaKun(rev14[i].d)}</text>))}
            </>); })()}
          </svg>
        ) : <p className="empty">Grafik uchun ma&apos;lumot yo&apos;q</p>}
        {best?.s > 0 && <p className="sub">Eng yuqori kun: {kun(best.d + "T12:00:00+05:00")}, {fmt(best.s / 1000)} ming so&apos;m.</p>}
      </section>
    </>
  );
}

function KpiCard({ k, gold, ic }: { k: Kpi; gold: boolean; ic: [string, "" | "k" | "r" | "w"] }) {
  const tot = (k.d ?? 0) + (k.a ?? 0), dl = k.y != null ? delta(tot, k.y) : null;
  return (
    <div className={gold ? "card kpi gold" : "card kpi"}>
      <div className="hd"><span className="l">{k.l}</span><Ic n={ic[0]} c={ic[1]} /></div>
      <span className="v">{k.d == null && k.a == null ? "—" : fmt(tot)}</span>
      {dl ? <span className={dl.up ? "d up" : "d down"}>{dl.t}</span> : <span className="d">{k.money ? "so'm" : " "}</span>}
      <div className="pr">
        <div><b>{k.d == null ? "—" : fmt(k.d)}</b><span>DOYSE</span></div>
        <div><b>{k.a == null ? "—" : fmt(k.a)}</b><span>A+</span></div>
      </div>
    </div>
  );
}
