// v2 bosh sahifa: asosiy raqamlar (DOYSE / A+ bo'lingan), 14 kunlik tushum grafigi, «Javob kutmoqda» navbati joyida tugmalar bilan
import { chart, delta, fmt, kun, qisqaKun } from "@/lib/fmt.ts";
import { homeData, type Kpi } from "@/lib/home.ts";
import { Queue } from "./_c/Queue.tsx";

export default async function Home() {
  const { kpis, rev14, q, err } = await homeData();
  const c = chart(rev14.map((x) => x.s / 1000));
  const best = rev14.reduce((m, x) => (x.s > m.s ? x : m), rev14[0] ?? { d: "", s: 0 });
  return (
    <>
      <div><h1>Bugun, {kun(Date.now())}</h1><p className="sub">{q.items.length ? `${q.items.length} ta ish javobingizni kutyapti` : "Javob kutayotgan ish yo'q"}</p></div>
      {(err.doyse || err.aplus) && <p className="warn">{[err.doyse && `DOYSE: ${err.doyse}`, err.aplus && `A+: ${err.aplus}`].filter(Boolean).join(" · ")}</p>}
      <div className="kpis">{kpis.map((k) => <KpiCard key={k.l} k={k} />)}</div>
      <div className="two">
        <section className="card">
          <div className="hd"><h2>Javob kutmoqda</h2><span className={q.items.length ? "chip c-warn" : "chip c-ok"}>{q.items.length} ta</span></div>
          <Queue items={q.items} />
        </section>
        <section className="card">
          <div className="hd"><h2>Tushum, 14 kun</h2><div className="legend"><span><i style={{ background: "var(--accent)" }} />jami, ming so&apos;m</span></div></div>
          {rev14.length ? (
            <svg className="chart" viewBox="0 0 320 170" width="100%" role="img" aria-label="14 kunlik tushum grafigi">
              {c.ticks.map((t) => (
                <g key={t}><line x1={40} x2={312} y1={c.y(t)} y2={c.y(t)} stroke="var(--line)" /><text x={34} y={c.y(t) + 3} textAnchor="end">{fmt(t)}</text></g>
              ))}
              <polygon points={`40,${c.y(0)} ${c.pts} 312,${c.y(0)}`} fill="var(--accent)" opacity=".18" />
              <polyline points={c.pts} fill="none" stroke="var(--accent)" strokeWidth={2.5} strokeLinejoin="round" />
              <circle cx={c.x(rev14.length - 1)} cy={c.y(rev14.at(-1)!.s / 1000)} r={4} fill="var(--accent)" stroke="var(--card)" strokeWidth={2} />
              {[0, 7, rev14.length - 1].map((i) => rev14[i] && (
                <text key={i} x={c.x(i)} y={164} textAnchor={i === 0 ? "start" : i === rev14.length - 1 ? "end" : "middle"}>{qisqaKun(rev14[i].d)}</text>
              ))}
            </svg>
          ) : <p className="empty">Grafik uchun ma&apos;lumot yo&apos;q</p>}
          {best?.s > 0 && <p className="sub">Eng yuqori kun: {kun(best.d + "T12:00:00+05:00")}, {fmt(best.s / 1000)} ming so&apos;m.</p>}
        </section>
      </div>
    </>
  );
}

function KpiCard({ k }: { k: Kpi }) {
  const tot = (k.d ?? 0) + (k.a ?? 0), dl = k.y != null ? delta(tot, k.y) : null;
  return (
    <div className="card kpi">
      <span className="l">{k.l}</span>
      <span className="v">{k.d == null && k.a == null ? "—" : fmt(tot)}</span>
      {dl ? <span className={dl.up ? "d up" : "d down"}>{dl.t}</span> : <span className="d">{k.money ? "so'm" : " "}</span>}
      <div className="split">
        <span className="chip c-d">DOYSE {k.d == null ? "—" : fmt(k.d)}</span>
        <span className="chip c-a">A+ {k.a == null ? "—" : fmt(k.a)}</span>
      </div>
    </div>
  );
}
