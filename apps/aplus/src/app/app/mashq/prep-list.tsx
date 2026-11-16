import { CalendarCheck, Check, ChevronRight, History, ListTree, Lock, RotateCcw, Shuffle, Sparkles, Stethoscope, Zap, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { startMockExam, startVariant } from "../imtihon/actions";
import { startBlitz, startDaily, startDiagnostic, startReview, startSmart } from "./actions";
import { choiceAttr, type PracticeMode } from "@/lib/miniapp";

export type PrepState = {
  diagnosticDone: boolean;
  reviewDue: number;
  dailyResult: string | null; // "7/10" — bugun bajarilgan bo'lsa
  blitzLeft: number | null; // bepulda bugun qolgan blits (null — cheksiz)
};
export type SinovState = { premium: boolean; variants: { number: number; free: boolean; solved: boolean }[] };

type Item = {
  icon: LucideIcon;
  title: string;
  detail: string;
  action?: () => Promise<void>;
  href?: string;
  locked?: boolean;
  badge?: string;
  done?: boolean;
  /** oxirgi tanlov sifatida eslab qolinadi (LastChoice) */
  mode?: PracticeMode;
};

/** Tayyorlov: «Mashq» ro'yxat-kartalari; Premium'ga yopiqlari qulf bilan */
export function PrepList({ s }: { s: PrepState }) {
  const mashq: Item[] = [
    s.diagnosticDone
      ? { icon: Stethoscope, title: "Diagnostika", detail: "Qayta o'lchash · 12 savol, 5 soha", action: startDiagnostic, mode: "diagnostic" }
      : { icon: Stethoscope, title: "Diagnostika", detail: "12 savol · ~7 daqiqa · shaxsiy reja shundan", action: startDiagnostic, badge: "Avval shu", mode: "diagnostic" },
    { icon: ListTree, title: "Mavzuni tanlash", detail: "Qonun hujjatlari va darsliklar bo'yicha", href: "/app/mashq?mavzular=1#mavzular" },
    { icon: RotateCcw, title: "Xatolar ustida ishlash", detail: s.reviewDue > 0 ? `${s.reviewDue} ta savol muddati keldi` : "Hozircha takrorlanadigan savol yo'q", action: startReview, mode: "review" },
    { icon: CalendarCheck, title: "Kunlik test", detail: s.dailyResult ? `Bugun bajarildi · ${s.dailyResult} to'g'ri` : "10 savol · hamma uchun bir xil", action: startDaily, done: Boolean(s.dailyResult), mode: "daily" },
    {
      icon: Zap, title: "Blits", badge: "Yangi",
      detail: s.blitzLeft === null ? "10 savol · har biriga 30 soniya · cheksiz" : s.blitzLeft > 0 ? "10 savol · 30 soniya · bugun 1 ta bepul" : "Bugungi bepul blits ishlatildi",
      action: startBlitz, locked: s.blitzLeft === 0, mode: "blitz",
    },
  ];

  return <ul className="space-y-2">{mashq.map((i) => <Card key={i.title} i={i} />)}</ul>;
}

/**
 * Aqlli mashq — A+ ning asosiy ustunligi, Tayyorlov tepasida alohida karta.
 * Ma'lumot tartibi: belgi → tahlil (zaif mavzu) → qoida (1 qator) → bugungi progress → tugma.
 */
export function SmartHero({ weak, used, target }: { weak: { title: string; pct: number } | null; used: number; target: number }) {
  const pct = Math.min(100, Math.round((used / Math.max(1, target)) * 100));
  return (
    <form action={startSmart} data-choice={choiceAttr({ k: "mode", mode: "smart", title: "Aqlli mashq" })}>
      <button className="bg-royal relative w-full overflow-hidden rounded-[22px] border border-gold/45 p-5 text-left text-white shadow-[0_18px_40px_-22px_rgba(23,22,20,.95)]">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-white/5 px-2.5 py-1 text-[.75rem] font-bold tracking-wide text-gold-2">
          <Sparkles size={13} aria-hidden /> A+ algoritmi
        </span>
        <span className="mt-3 block text-[1.375rem] font-extrabold leading-tight">Aqlli mashq</span>
        <span className="mt-2 block rounded-xl bg-white/[.06] px-3.5 py-2.5 text-[.8438rem]">
          {weak ? (
            <>
              <span className="text-slate-300">Tahlil: eng zaif mavzu</span>
              <span className="mt-0.5 flex items-baseline justify-between gap-3">
                <b className="truncate text-white">{weak.title}</b>
                <b className="shrink-0 text-gold-2 tabular-nums">{weak.pct}%</b>
              </span>
            </>
          ) : (
            <span className="text-slate-300">Birinchi mashqdan keyin algoritm zaif mavzularingizni topadi.</span>
          )}
        </span>
        <span className="mt-2.5 block text-[.7812rem] text-slate-300">3 ta to‘g‘ri — qiyinroq, xato — osonroq: qiyinlik sizga moslashadi.</span>
        <span className="mt-3 flex items-center gap-3 text-[.75rem] text-slate-300">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-gold-grad" style={{ width: `${pct}%` }} /></span>
          <span className="tabular-nums">Bugun {used}/{target}</span>
        </span>
        <span className="bg-foil mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 font-extrabold text-[#1a1405]">
          Boshlash · 10 savol <ChevronRight size={17} aria-hidden />
        </span>
      </button>
    </form>
  );
}

/** A+ bo'limi: milliy sertifikat formatidagi sinov — 10 variant to'ri, tasodifiy sinov, tarix */
export function SinovBlock({ s }: { s: SinovState }) {
  const sinov: Item[] = [
    { icon: Shuffle, title: "Tasodifiy to'liq sinov", detail: "45 topshiriq · 90 daqiqa · har safar yangi", action: startMockExam, locked: !s.premium },
    { icon: History, title: "Sinovlar tarixi", detail: "Ball, baho va xatolar tahlili", href: "/app/imtihon" },
  ];
  return (
    <section>
        <p className="eyebrow mb-2.5">Sinov · milliy sertifikat formatida</p>
        <div className="card p-4!">
          <p className="font-semibold">Sertifikat variantlari</p>
          <p className="text-sm text-mute">10 ta rasmiy formatdagi variant · 1-variant bepul</p>
          <ul className="mt-3 grid grid-cols-5 gap-2">
            {s.variants.map((v) => {
              const open = s.premium || v.free;
              const tile = `relative grid h-12 w-full place-items-center rounded-xl border text-[.9375rem] font-bold transition ${
                v.solved ? "border-ok/40 bg-ok-soft text-ok" : open ? "border-line bg-card text-ink hover:border-gold" : "border-line bg-bg text-mute"
              }`;
              const inner = (
                <>
                  {v.number}
                  {v.solved && <Check size={12} className="absolute top-1 right-1" aria-hidden />}
                  {!open && <Lock size={11} className="absolute top-1 right-1 text-gold-text" aria-hidden />}
                </>
              );
              return (
                <li key={v.number}>
                  {open ? (
                    <form action={startVariant}>
                      <input type="hidden" name="variant" value={v.number} />
                      <button className={tile} aria-label={`${v.number}-variant`}>{inner}</button>
                    </form>
                  ) : (
                    <Link href="/app/premium" className={tile} aria-label={`${v.number}-variant — Premium`}>{inner}</Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        <ul className="mt-2 space-y-2">{sinov.map((i) => <Card key={i.title} i={i} />)}</ul>
    </section>
  );
}

function Card({ i }: { i: Item }) {
  const body = (
    <>
      <span className={`chip-icon ${i.locked ? "opacity-60" : ""}`}><i.icon size={19} strokeWidth={1.7} aria-hidden /></span>
      <span className="min-w-0 flex-1 text-left">
        <span className="flex items-center gap-2">
          <b className={`text-[.9375rem] ${i.done ? "text-mute" : ""}`}>{i.title}</b>
          {i.badge && !i.locked && <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[.75rem] font-bold text-gold-text">{i.badge}</span>}
        </span>
        <small className="block text-[.8125rem] text-mute">{i.detail}</small>
      </span>
      {i.locked ? <Lock size={17} className="text-gold-text" aria-label="Premium" /> : i.done ? <Check size={18} className="text-ok" aria-hidden /> : <ChevronRight size={18} className="text-mute" aria-hidden />}
    </>
  );
  const cls = `card flex w-full items-center gap-3.5 p-3.5! transition hover:border-gold ${i.locked ? "bg-bg!" : ""}`;
  if (i.locked) return <li><Link href="/app/premium" className={cls}>{body}</Link></li>;
  if (i.href) return <li><Link href={i.href} className={cls}>{body}</Link></li>;
  return (
    <li>
      <form action={i.action} data-choice={i.mode ? choiceAttr({ k: "mode", mode: i.mode, title: i.title }) : undefined}>
        <button className={cls}>{body}</button>
      </form>
    </li>
  );
}
