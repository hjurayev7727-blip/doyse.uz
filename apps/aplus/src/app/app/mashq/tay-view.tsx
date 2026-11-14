// Tayyorlov (v6g, dizayn/v6g/05): «Bugun shu 3 mavzuni takrorlang» (Boshdan ko'chdi), bo'lim banneri va mavzular yo'li.
// Pastda — mashq turlari va «Mavzuni o'zim tanlayman» (children).
import Link from "next/link";
import type { ReactNode } from "react";
import { Alobek } from "@/components/v6/alobek";
import { Count } from "@/components/v6/motion";
import { I, Ill, topicIcon } from "@/components/v6/ui";
import { choiceAttr } from "@/lib/miniapp";
import { startPractice, startSmart } from "./actions";

export type PathNode = { title: string; slug: string; state: "done" | "cur" | "lock" };
export type TayData = {
  reviewDue: number;
  weak: { title: string; pct: number }[];
  unit: { title: string; index: number; done: number; total: number; nodes: PathNode[] } | null;
  /** v7c: bepulda 1-bo'lim ochiq, keyingilari — Premium */
  premiumLock?: boolean;
};

// Yo'l tugunlari: zigzag (konteyner kengligiga nisbatan %)
const XS = [47, 64, 36, 58, 70, 50];
const ROW = 74;

export function TayView({ d, children }: { d: TayData; children?: ReactNode }) {
  const u = d.unit;
  return (
    <div className="A sec-tay" data-live>
      <div className="body enter">
        <div className="sh2">
          <Ill id="il-tay" />
          <h3>Tayyorlov<small>{u ? `${u.title} · ${u.index}-bo‘lim` : "Mavzular va takrorlash"}</small></h3>
          <Link href="/app/takrorlash" className="chip acc">Xatolar <span className="num">{d.reviewDue}</span></Link>
        </div>
        {d.weak.length > 0 && (
          <div className="card">
            <div className="wkh"><h5>Bugun shu {d.weak.length} mavzuni takrorlang</h5></div>
            <form action={startSmart} data-choice={choiceAttr({ k: "mode", mode: "smart", title: "Aqlli mashq" })}>
              <div className="tiles tight">
                {d.weak.map((w, i) => (
                  <button key={w.title} className={`tile t${i + 1} text-left`} aria-label={`${w.title} — ${w.pct}% to'g'ri, takrorlash`}>
                    <Ill id={topicIcon(w.title)} className="tic" />
                    <b><Count to={w.pct} />%</b><p>{w.title}</p>
                  </button>
                ))}
              </div>
            </form>
          </div>
        )}
        {u && (
          <>
            <div className="unit g">
              <i className="girih" />
              <Ill id={topicIcon(u.title)} className="ti" />
              <h3><small>{u.index}-bo‘lim · {u.total} mavzudan {u.done} tasi</small>{u.title}</h3>
              <Link href="/app/mashq?mavzular=1#mavzular" className="ub" aria-label="Barcha mavzular"><I id="book" /></Link>
            </div>
            {d.premiumLock ? (
              <Link href="/app/premium?from=modul" className="plock">
                <span>🔒</span>
                <b>{u.index}-bo‘lim Premium bilan ochiladi<small>1-bo‘lim bepul · keyingi bo‘limlar va mavzular yo‘li — Premium</small></b>
              </Link>
            ) : <Path nodes={u.nodes} />}
          </>
        )}
        {children}
      </div>
    </div>
  );
}

function Path({ nodes }: { nodes: PathNode[] }) {
  const h = nodes.length * ROW + 30;
  const cur = nodes.findIndex((n) => n.state === "cur");
  return (
    <div className="path" style={{ height: h, position: "relative", marginTop: cur === 0 ? 52 : 8 }}>
      <svg className="trail" viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" aria-hidden>
        <polyline points={nodes.map((_, i) => `${XS[i % XS.length]},${i * ROW + 30}`).join(" ")} fill="none" style={{ stroke: "var(--line-2)" }}
          strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 16" vectorEffect="non-scaling-stroke" />
      </svg>
      {nodes.map((n, i) => {
        const x = XS[i % XS.length];
        const left = x < 50;
        const top = i * ROW;
        return (
          <div key={n.slug}>
            {n.state === "cur" ? (
              <div className="ntip" style={{ left: `${x}%`, top: top - 50 }}><b>{n.title}</b><small>Boshlash</small></div>
            ) : (
              <span className="nlab" style={left ? { left: `calc(${x}% + 42px)`, top: top + 30 } : { right: `calc(${100 - x}% + 42px)`, top: top + 30 }}>{n.title}</span>
            )}
            {n.state === "lock" ? (
              <div className="node lock" style={{ left: `${x}%`, top }} aria-label={`${n.title} — keyinroq`}><I id="lock" className="" /></div>
            ) : (
              <form action={startPractice} data-choice={choiceAttr({ k: "topic", slug: n.slug, title: n.title })}>
                <input type="hidden" name="slug" value={n.slug} />
                <button className={`node ${n.state}`} style={{ left: `${x}%`, top }} aria-label={`${n.title} — ${n.state === "done" ? "takrorlash" : "boshlash"}`}
                  aria-current={n.state === "cur" ? "step" : undefined}>
                  <I id={n.state === "done" ? "check" : "star"} className="" />
                </button>
              </form>
            )}
          </div>
        );
      })}
      {cur >= 0 && (
        <span style={{ position: "absolute", top: cur * ROW + 8, ...(XS[cur % XS.length] >= 50 ? { left: "2%" } : { right: "2%" }) }}>
          <Alobek mood="wow" noBreathe className="pal" />
        </span>
      )}
    </div>
  );
}
