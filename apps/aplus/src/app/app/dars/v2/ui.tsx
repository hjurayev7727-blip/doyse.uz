// Dars tabi v2 — ko'rinish bloklari (docs/KURS-REJA.md «Dars tabi v2»). Server komponentlari, holat yo'q.
import { AlertTriangle, BookOpen, Check, ChevronRight, KeyRound, Radio, Trophy } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { startAssignment } from "@/app/app/mashq/actions";
import type { DayState, KeyNumber } from "@/lib/dars";
import { Ico } from "@/components/ico";

export type StepState = "done" | "partial" | "todo" | "live" | "late";
export type StepView = { key: string; n: number; title: string; sub: string; state: StepState; score?: string; chip?: string; href?: string; assignmentId?: number };

const dot: Record<StepState, string> = {
  done: "bg-ok text-white",
  partial: "bg-gold text-navy",
  todo: "border-2 border-line text-mute",
  live: "bg-cyan text-navy",
  late: "bg-no text-white",
};

function StepRow({ s }: { s: StepView }) {
  const inner = (
    <>
      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${dot[s.state]}`}>
        {s.state === "done" ? <Check size={16} strokeWidth={3} aria-hidden /> : s.state === "live" ? <Radio size={15} aria-hidden /> : s.n}
      </span>
      <span className="min-w-0 flex-1 text-left">
        <b className="block text-[.9062rem] leading-snug">{s.title}</b>
        <small className={s.state === "late" ? "font-semibold text-no" : "text-mute"}>{s.sub}</small>
      </span>
      {s.score && <b className="shrink-0 text-sm text-ok">{s.score}</b>}
      {s.chip && <span className="shrink-0 rounded-full bg-gold-soft px-3 py-1.5 text-xs font-bold text-gold-text">{s.chip}</span>}
      {!s.chip && !s.score && (s.href || s.assignmentId) && <ChevronRight size={18} className="shrink-0 text-mute" aria-hidden />}
    </>
  );
  const cls = "flex w-full items-center gap-3 px-4 py-3.5";
  if (s.assignmentId) {
    return (
      <form action={startAssignment}>
        <input type="hidden" name="id" value={s.assignmentId} />
        <button className={`${cls} active:bg-line/40`}>{inner}</button>
      </form>
    );
  }
  if (s.href) return <Link href={s.href} className={`${cls} active:bg-line/40`}>{inner}</Link>;
  return <div className={cls}>{inner}</div>;
}

/** Kun kartasi: mavzu, progress va qadamlar */
export function DayCard({ eyebrow, when, topic, steps }: { eyebrow: string; when: string; topic: string; steps: StepView[] }) {
  const done = steps.filter((s) => s.state === "done").length;
  return (
    <section className="overflow-hidden rounded-[22px] border border-gold/50 bg-card shadow-[0_18px_40px_-28px_rgba(32,31,28,.6)]">
      <div className="bg-hero px-5 pt-4 pb-5 text-white">
        <div className="flex items-center justify-between gap-2">
          <span className="eyebrow"><Ico e="★" /> {eyebrow}</span>
          <span className="text-xs text-white/70">{when}</span>
        </div>
        <h2 className="mt-2 text-[1.1875rem] leading-snug font-extrabold text-white">{topic}</h2>
        {steps.length > 0 && (
          <div className="mt-3 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-gold-grad" style={{ width: `${(done / steps.length) * 100}%` }} />
            </div>
            <b className="text-sm text-gold-text">{done}/{steps.length}</b>
          </div>
        )}
      </div>
      {steps.length > 0 ? (
        <ol className="divide-y divide-line">{steps.map((s) => <li key={s.key}><StepRow s={s} /></li>)}</ol>
      ) : (
        <p className="px-5 py-4 text-sm text-mute">Topshiriqlar 06:00 da ochiladi.</p>
      )}
    </section>
  );
}

/** Kalit raqamlar bloki */
export function KeyNumbers({ title, items }: { title: string; items: KeyNumber[] }) {
  if (!items.length) return null;
  return (
    <section className="card space-y-3">
      <p className="flex items-center gap-2 font-bold"><KeyRound size={17} className="text-gold-text" aria-hidden /> {title}</p>
      <div className="grid grid-cols-3 gap-2">
        {items.map((k, i) => (
          <div key={i} className="rounded-xl bg-gold-soft/60 px-2 py-2.5 text-center">
            <b className="block text-[1.0625rem] leading-tight text-navy ">{k.n}</b>
            <small className="mt-1 block text-[.75rem] leading-tight text-mute">{k.doc ? `№${k.doc} · ` : ""}{k.l}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

const weekCls: Record<DayState, string> = { done: "bg-ok text-white", partial: "bg-gold text-navy", late: "bg-no text-white", today: "ring-2 ring-gold bg-card text-ink", future: "bg-line/60 text-mute", test: "bg-navy text-gold-text", empty: "bg-line/40 text-mute" };
const weekSym: Record<DayState, string> = { done: "✓", partial: "½", late: "!", today: "•", future: "", test: "★", empty: "–" };

/** Hafta chizig'i */
export function WeekStrip({ title, sub, days, href }: { title: string; sub?: string; days: { label: string; state: DayState }[]; href?: string }) {
  const body = (
    <>
      <p className="flex items-center justify-between gap-2 font-bold"><span>{title}</span>{sub && <small className="font-semibold text-mute">{sub}</small>}</p>
      <div className="grid grid-cols-5 gap-2">
        {days.map((x) => (
          <div key={x.label} className="text-center">
            <span className={`mx-auto grid h-10 w-10 place-items-center rounded-xl text-sm font-extrabold ${weekCls[x.state]}`}>{weekSym[x.state]}</span>
            <small className="mt-1 block text-xs text-mute">{x.label}</small>
          </div>
        ))}
      </div>
    </>
  );
  return href ? <Link href={href} className="card block space-y-3">{body}</Link> : <section className="card space-y-3">{body}</section>;
}

/** Qarzlar: muddati o'tgan, tugatilmagan kurs topshiriqlari */
export function DebtCard({ items }: { items: { assignmentId: number; title: string; sub: string }[] }) {
  if (!items.length) return null;
  return (
    <section className="card space-y-2 border-no/40!">
      <p className="flex items-center gap-2 font-bold text-no"><AlertTriangle size={17} aria-hidden /> Qarzlar ({items.length})</p>
      {items.map((i) => (
        <form key={i.assignmentId} action={startAssignment}>
          <input type="hidden" name="id" value={i.assignmentId} />
          <button className="flex w-full items-center gap-3 rounded-xl bg-no-soft px-3 py-2.5 text-left">
            <span className="min-w-0 flex-1 text-sm"><b className="block">{i.title}</b><small className="text-no">{i.sub}</small></span>
            <span className="shrink-0 text-xs font-bold text-no">Topshirish</span>
          </button>
        </form>
      ))}
    </section>
  );
}

export function RankCard({ title, rows, me, note, href }: { title: string; rows: { name: string; pts: string; me?: boolean }[]; me?: string; note?: ReactNode; href?: string }) {
  return (
    <section className="card space-y-2">
      <p className="flex items-center gap-2 font-bold"><Trophy size={17} className="text-gold-text" aria-hidden /> <span className="flex-1">{title}</span>{href && <Link href={href} className="text-xs font-bold text-gold-text">Hammasi ›</Link>}</p>
      {me && <p className="rounded-xl bg-gold-soft px-3 py-2 text-sm font-semibold text-navy ">{me}</p>}
      {rows.length === 0 && <p className="text-sm text-mute">Hali natija yo‘q.</p>}
      <ol className="divide-y divide-line text-sm">
        {rows.map((r, i) => (
          <li key={`${r.name}-${i}`} className={`flex items-center gap-2 py-2 ${r.me ? "font-bold text-navy " : ""}`}>
            <span className="w-6 text-center">{["🥇", "🥈", "🥉"][i] ?? i + 1}</span>
            <span className="min-w-0 flex-1 truncate">{r.name}{r.me && r.name !== "Siz" && " (siz)"}</span>
            <b>{r.pts}</b>
          </li>
        ))}
      </ol>
      {note}
    </section>
  );
}

export function LinkRow({ icon, title, sub, href }: { icon: ReactNode; title: string; sub: string; href: string }) {
  return (
    <Link href={href} className="card flex items-center gap-3 py-3.5!">
      <span className="chip-icon">{icon}</span>
      <span className="min-w-0 flex-1"><b className="block text-[.9062rem]">{title}</b><small className="text-mute">{sub}</small></span>
      <ChevronRight size={18} className="text-mute" aria-hidden />
    </Link>
  );
}

/** Bosh tabdagi qisqa karta */
export function HomeTeaser({ topic, sub }: { topic: string; sub: string }) {
  return (
    <Link href="/app/dars" className="card flex items-center gap-3 border-gold/60! py-3.5!">
      <span className="chip-icon"><BookOpen size={19} strokeWidth={1.7} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <b className="block truncate text-[.9062rem]">{topic}</b>
        <small className="text-mute">{sub}</small>
      </span>
      <span className="shrink-0 rounded-full bg-gold-grad px-3 py-1.5 text-xs font-bold text-navy">Davom etish</span>
    </Link>
  );
}
