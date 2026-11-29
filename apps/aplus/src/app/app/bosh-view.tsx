// Bosh (v8, 16.11 tasdiqlangan prototip — docs/maket/aplus-prototip.html): salom + kun fakti, «Bugungi qadam» tosh yo'li,
// Premium, imtihongacha kalendar, juft seriya (tez kunda) va haftalik o'rin, 3 eshik, yangiliklar banneri.
import Link from "next/link";
import type { ReactNode } from "react";
import { Alobek } from "@/components/v6/alobek";
import { FactBox, NewsBanner, type NewsSlide } from "@/components/v8/client";
import type { PlanStep } from "@/lib/plan";
import type { CalDay } from "@/lib/v8";
import { startMockExam, startVariant } from "./imtihon/actions";
import { startDaily, startDiagnostic, startReview, startSmart } from "./mashq/actions";
import { Ico } from "@/components/ico";

const ACTIONS: Partial<Record<PlanStep["key"], (fd: FormData) => Promise<void>>> = {
  diagnostic: startDiagnostic, review: startReview, smart: startSmart, daily: startDaily, variant: startVariant, random_mock: startMockExam,
};

export type BoshData = {
  firstName: string;
  greeting: string;
  daysLeft: number;
  streak: number;
  week: ("y" | "t" | "")[];
  /** null — diagnostika hali yo'q (bo'sh holat) */
  step: PlanStep | null;
  allDone: boolean;
  used: number;
  target: number;
  leftToday: number;
  diag: { answered: number | null; total: number } | null;
  gates: { tay: string; liga: string; dars: { title: string; sub: string } };
  news: { text: string; href: string } | null;
  premium: boolean;
  /** v8: Premium muddati matni («12-martgacha»), bepulda — null */
  premiumUntil?: string | null;
  /** faqat effekt (PremiumMark, PremiumNudge — null chizadi): o'ramsiz */
  fx?: ReactNode;
  channel?: ReactNode;
  top?: ReactNode;
  bottom?: ReactNode;
  /** v8 */
  sun?: string;
  night?: boolean;
  dateText?: string;
  facts?: string[];
  cal?: { past: { d: number; st: CalDay }[]; today: number };
  examText?: string;
  rank?: { place: number | null; sub: string };
  slides?: NewsSlide[];
  /** v8 2-bosqich: juft seriya (birinchi juftlik) — null: do'st yo'q */
  pair?: { name: string; streak: number; todayMe: boolean; todayThem: boolean } | null;
};

export function BoshView({ d }: { d: BoshData }) {
  return (
    <div className="P" data-lg="off" data-live>
      {d.fx}
      {d.top && <div className="A">{d.top}</div>}
      <div className={`greet${d.night ? " tun" : ""}`}>
        <div className="row">
          <span className="sun" aria-hidden>{d.sun ?? "☀️"}</span>
          <div className="tx">
            <h3>{d.greeting}{d.firstName ? `, ${d.firstName}` : ""}!{d.premium && <span className="crown" aria-label="Premium">⭐</span>}</h3>
            {d.dateText && <span className="sm" style={{ color: "inherit", opacity: 0.75 }}>{d.dateText}</span>}
          </div>
        </div>
        <FactBox facts={d.facts ?? []} />
      </div>
      {d.diag ? <Empty d={d} /> : <Today d={d} />}
      {d.bottom && <div className="A">{d.bottom}</div>}
    </div>
  );
}

function Today({ d }: { d: BoshData }) {
  const step = d.step;
  const action = step ? ACTIONS[step.key] ?? startSmart : startSmart;
  const stones = Math.min(10, Math.round((d.used / Math.max(1, d.target)) * 10));
  return (
    <>
      <div className="hero">
        <div className="t">
          <div>
            <div className="k">Bugungi qadam</div>
            <div className="big">{d.allDone ? "Bugun reja bajarildi" : step?.title ?? "Aqlli mashq"}</div>
            <div className="sm" style={{ color: "#1B1A17" }}>{d.leftToday > 0 ? `Bugun ${d.leftToday} ta savol qoldi` : "Bugungi maqsad bajarildi"}</div>
          </div>
          <span className="pill" style={{ color: "#1B1A17" }}><Ico e="🔥" /> {d.streak} kun</span>
        </div>
        <div className="path" aria-label={`${d.used} / ${d.target} savol`}>
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className="stw">
              <i className={`st${i < stones ? " on" : ""}`} />
              {i === Math.min(9, stones) && <span className="me"><Alobek calm /></span>}
            </span>
          ))}
          <span className="stw chest" aria-hidden><Ico e="🎁" /></span>
        </div>
        <div className="row" style={{ justifyContent: "space-between" }}><b style={{ fontSize: 13 }}>{d.used} / {d.target}</b><span className="sm" style={{ color: "#1B1A17" }}>savol</span></div>
        <form action={action}>
          {step?.variant != null && <input type="hidden" name="variant" value={step.variant} />}
          <button className="pbtn"><Ico e="▶" /> {d.allDone ? "Yana mashq" : "Bugungi qadam"}</button>
        </form>
      </div>
      {d.premium ? (
        <div className="prm">
          <div className="row"><span style={{ fontSize: 24 }} aria-hidden><Ico e="⭐" /></span>
            <div className="tx"><b className="gold" style={{ fontSize: 19 }}>Premium a’zo</b><span className="sm" style={{ color: "#C9C1B0" }}>{d.premiumUntil ? `${d.premiumUntil} gacha` : "Guruh orqali"}</span></div>
          </div>
          <div className="gl" />
        </div>
      ) : (
        <Link className="cd row" href="/app/premium"><span className="ic y" aria-hidden><Ico e="👑" /></span><span className="tx"><b>Premium bilan ko‘proq</b><span className="sm">Bugun {d.target} savol · bitta Doyse obunasi</span></span><span className="chev">›</span></Link>
      )}
      {d.cal && (
        <div className="cd" style={{ padding: "9px 10px 6px" }}>
          <div className="row" style={{ justifyContent: "space-between" }}><b className="fd" style={{ fontSize: 16 }}><Ico e="📅" /> Imtihongacha {d.daysLeft} kun</b>{d.examText && <span className="sm">{d.examText}</span>}</div>
          <div className="cal" aria-label="So‘nggi kunlar va imtihongacha">
            {d.cal.past.map((c, i) => <i key={i} className={c.st}>{c.st === "dn" ? "✓" : c.st === "ms" ? "✕" : c.d}</i>)}
            <i className="td">{d.cal.today}</i>
            {Array.from({ length: Math.max(0, Math.min(14, d.daysLeft - 1)) }, (_, i) => <i key={`f${i}`} />)}
            {d.daysLeft - 1 > 14 && <i className="gap" aria-hidden>…</i>}
            <i className="ex" title="Imtihon">🎓</i>
          </div>
          <div className="sm" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}><span>🟩 bajarildi</span><span>🟥 o‘tkazildi</span></div>
        </div>
      )}
      <div className="plates">
        {d.pair ? (
          <Link className="plate" href="/app/profil#dostlar"><span className="sm"><Ico e="🤝" /> Juft seriya</span><span className="big2">🔥{d.pair.streak}</span>
            <span className="sm">{d.pair.name} · siz {d.pair.todayMe ? "✅" : "⏳"} · u {d.pair.todayThem ? "✅" : "⏳"}</span></Link>
        ) : (
          <Link className="plate" href="/app/profil#dostlar"><b className="fd" style={{ fontSize: 16 }}><Ico e="🤝" /> Juft seriya</b><span className="sm">do‘st qo‘shing — seriyani birga o‘stiring ›</span></Link>
        )}
        <Link className="plate" href="/app/aplus/liga"><span className="sm">Haftalik o‘rin</span><span className="big2">{d.rank?.place ? `#${d.rank.place}` : "—"}</span><span className="sm">{d.rank?.sub ?? d.gates.liga} ›</span></Link>
      </div>
      <div className="three">
        <Link className="gate g1" href="/app/mashq"><span className="e" aria-hidden><Ico e="🗺️" /></span><b>Takrorlash</b><small>{d.gates.tay}</small></Link>
        <Link className="gate g2" href="/app/aplus/liga"><span className="e" aria-hidden><Ico e="🏆" /></span><b>Liga</b><small>{d.gates.liga}</small></Link>
        <Link className="gate g3" href="/app/dars"><span className="e" aria-hidden><Ico e="👩‍🏫" /></span><b>{d.gates.dars.title}</b><small>{d.gates.dars.sub}</small></Link>
      </div>
      {d.channel ? <div className="A">{d.channel}</div> : <NewsBanner slides={d.slides ?? (d.news ? [{ emoji: "📰", title: d.news.text, sub: "Yangilik", bg: "linear-gradient(120deg,#2B2925,#4A4740)", href: d.news.href }] : [])} />}
    </>
  );
}

function Empty({ d }: { d: BoshData }) {
  const started = d.diag?.answered != null;
  return (
    <>
      <div className="say">
        <b>Salom! Men — Doysecha</b>
        {started
          ? `Diagnostika: ${d.diag!.answered} / ${d.diag!.total}. Javoblar saqlangan — qolgan joyidan davom etamiz.`
          : "Keling, birinchi testdan boshlaymiz. Shundan keyin qaysi mavzularni takrorlash kerakligini aniq ko‘rsataman."}
      </div>
      <Alobek mood="wink" className="dcs big" />
      <form action={startDiagnostic}><button className="pbtn yl">{started ? "Diagnostikani davom ettirish" : "Birinchi testni boshlash"}</button></form>
      <p className="sm" style={{ textAlign: "center", margin: 0 }}>{d.diag!.total} savol · taxminan 7 daqiqa</p>
      <div className="lk"><span aria-hidden><Ico e="🔒" /></span><span><b>Seriya va liga</b>Birinchi testdan so‘ng boshlanadi</span></div>
      <div className="lk"><span aria-hidden><Ico e="🔒" /></span><span><b>Takrorlash rejasi</b>20 ta javobdan keyin Tayyorlovda chiqadi</span></div>
    </>
  );
}
