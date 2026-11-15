// Bosh (v6g, dizayn/v6g/01–03): faqat bugun — salom, «Bugungi qadam», seriya haftaligi, 3 ta kirish nuqtasi va bitta yangilik qatori.
// Liga jadvali, zaif mavzular va nishonlar o'z tablarida (A+, Tayyorlov, Profil).
import Link from "next/link";
import type { ReactNode } from "react";
import { Alobek } from "@/components/v6/alobek";
import { CrownBadge } from "@/components/v7/kristall";
import { Count } from "@/components/v6/motion";
import { I, Ill } from "@/components/v6/ui";
import type { PlanStep } from "@/lib/plan";
import { WEEK_LABELS } from "@/lib/week";
import { startMockExam, startVariant } from "./imtihon/actions";
import { startDaily, startDiagnostic, startReview, startSmart } from "./mashq/actions";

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
  /** v7c: Premium a'zo — oltin hero, toj; karta: bepulda Kristall PremiumHero (seriya o'rnida), Premiumda PremiumMini */
  premium: boolean;
  premiumCard?: ReactNode;
  /** kanalga a'zo bo'lmaganlarga bitta qator (Yangi: qatori o'rnida) */
  channel?: ReactNode;
  /** xato/ok xabarlari, chegirma, limit, vazifalar — kerak bo'lsa */
  top?: ReactNode;
  bottom?: ReactNode;
};

export function BoshView({ d }: { d: BoshData }) {
  return (
    <div className={`A sec-bosh${d.premium ? " prm" : ""}`} data-live>
      <div className="body enter">
        <div className="hdrow">
          <span className="chip day"><I id="cal" /><span><Count to={d.daysLeft} /></span> kun</span>
          <span className={`chip fire ${d.streak ? "" : "off"}`} aria-label={`${d.streak} kunlik seriya`}>
            <I id={d.streak ? "flame" : "flame-off"} /><span><Count to={d.streak} /></span>
          </span>
        </div>
        {d.top}
        {d.diag ? <Empty d={d} /> : <Today d={d} />}
        {d.bottom}
      </div>
    </div>
  );
}

function Today({ d }: { d: BoshData }) {
  const step = d.step;
  const action = step ? ACTIONS[step.key] ?? startSmart : startSmart;
  const pct = Math.min(100, Math.round((d.used / Math.max(1, d.target)) * 100));
  return (
    <>
      <div className="hero">
        <i className="girih" /><i className="sh s1" />
        <div className="greet">
          <span className="gb">{d.greeting}{d.firstName ? `, ${d.firstName}` : ""}!{d.premium && <CrownBadge />}<small>{d.leftToday > 0 ? `Bugun ${d.leftToday} ta savol qoldi` : "Bugungi maqsad bajarildi"}</small></span>
          <Alobek label="Doysecha" />
        </div>
        <h2 className="one">{d.allDone ? "Bugun reja bajarildi" : step?.title ?? "Aqlli mashq"}</h2>
        <div className="brow"><div className="bar"><i style={{ width: `${pct}%` }} /></div><span>{d.used}/{d.target}</span></div>
        <form action={action}>
          {step?.variant != null && <input type="hidden" name="variant" value={step.variant} />}
          <button className="btn gold">{d.allDone ? "Yana mashq" : "Bugungi qadam"} <I id="arrow" /></button>
        </form>
      </div>
      {d.premiumCard}
      {d.premium && <div className="card strk">
        <div>
          <Ill id="il-flame" className="fl" />
          <h5>{d.streak} kunlik seriya<small>{d.streak ? `Bugun mashq qilsangiz — ${d.week.includes("t") ? d.streak + 1 : d.streak} kun` : "Bugun boshlang — seriya 1 kundan"}</small></h5>
        </div>
        <div className="wk">
          {d.week.map((s, i) => (
            <span key={WEEK_LABELS[i]} className={s}><i>{s === "y" && <I id="flame" className="" />}</i>{WEEK_LABELS[i]}</span>
          ))}
        </div>
      </div>}
      <Gates d={d} />
      {d.channel ?? (d.news && (
        <Link className="oneline" href={d.news.href}><span className="dot" /><span><b>Yangi:</b> {d.news.text}</span><I id="chev" className="" /></Link>
      ))}
    </>
  );
}

function Gates({ d }: { d: BoshData }) {
  return (
    <div className="gates">
      <Link className="gate g-tay" href="/app/mashq"><Ill id="il-tay" /><b>Takrorlash</b><small>{d.gates.tay}</small></Link>
      <Link className="gate g-aplus" href="/app/aplus/liga"><Ill id="il-aplus" /><b>Liga</b><small>{d.gates.liga}</small></Link>
      <Link className="gate g-dars" href="/app/dars"><Ill id="il-dars" /><b>{d.gates.dars.title}</b><small>{d.gates.dars.sub}</small></Link>
    </div>
  );
}

function Empty({ d }: { d: BoshData }) {
  const started = d.diag?.answered != null;
  return (
    <div className="empty">
      <div className="say">
        <b>Salom! Men — Doysecha</b>
        {started
          ? `Diagnostika: ${d.diag!.answered} / ${d.diag!.total}. Javoblar saqlangan — qolgan joyidan davom etamiz.`
          : "Keling, birinchi testdan boshlaymiz. Shundan keyin qaysi mavzularni takrorlash kerakligini aniq ko‘rsataman."}
      </div>
      <Alobek mood="wink" className="mas" />
      <form action={startDiagnostic} className="w-full">
        <button className="btn gold">{started ? "Diagnostikani davom ettirish" : "Birinchi testni boshlash"}</button>
      </form>
      <p className="meta2">{d.diag!.total} savol · taxminan 7 daqiqa</p>
      <div className="locks">
        <div className="lock"><span className="lk"><I id="lock" /></span><span><b>Seriya va liga</b>Birinchi testdan so‘ng boshlanadi</span></div>
        <div className="lock"><span className="lk"><I id="lock" /></span><span><b>Takrorlash rejasi</b>20 ta javobdan keyin Tayyorlovda chiqadi</span></div>
      </div>
    </div>
  );
}
