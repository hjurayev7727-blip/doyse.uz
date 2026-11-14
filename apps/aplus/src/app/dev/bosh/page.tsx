// Faqat ishlab chiqish uchun: Bosh sahifa uch holatda — yangi, doimiy (bepul) va Premium foydalanuvchi.
// Haqiqiy /app sahifasidagi reja (buildTodayPlan) va komponentlar ishlatiladi; ma'lumot sun'iy.
import { ArrowRight, Bell, CheckCircle2, Flame } from "lucide-react";
import { notFound } from "next/navigation";
import { BottomNav } from "@/components/app-nav";
import { Logo } from "@/components/logo";
import { ExpiryCard, FirstStepCard, LimitCard, PremiumBadge, StatsIfAny } from "@/components/home-extras";
import { GradeBadge, SectionTitle, Stat } from "@/components/ui";
import { daysUntil } from "@/lib/dates";
import { buildTodayPlan, EXAM_DATE, type PlanStep } from "@/lib/plan";

const DAY = 86_400_000;
const PERSONAS = {
  yangi: {
    name: "Aziza", premium: false, streak: 0, prep: 1, mock: null, weakest: null, rank: null,
    plan: { premium: false, diagnosticDone: false, reviewDue: 0, usedToday: 0, dailyDone: false, weakestTitle: null, lastMockAt: null, nextVariant: 1 },
  },
  doimiy: {
    name: "Jasur", premium: false, streak: 6, prep: 18, mock: { grade: "B", score: 52 }, weakest: { title: "Mahalliy hokimiyat", pct: 41 }, rank: { rank: 14, score: 186 },
    plan: { premium: false, diagnosticDone: true, reviewDue: 12, usedToday: 14, dailyDone: true, weakestTitle: "Mahalliy hokimiyat", lastMockAt: new Date(Date.now() - 4 * DAY).toISOString(), nextVariant: 2 },
  },
  premium: {
    name: "Madina", premium: true, streak: 21, prep: 35, mock: { grade: "A", score: 61 }, weakest: { title: "Sud hokimiyati", pct: 55 }, rank: { rank: 3, score: 412 },
    plan: { premium: true, diagnosticDone: true, reviewDue: 8, usedToday: 25, dailyDone: false, weakestTitle: "Sud hokimiyati", lastMockAt: new Date(Date.now() - 8 * DAY).toISOString(), nextVariant: 5 },
  },
} as const;

export default async function DevBosh({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const sp = await searchParams;
  const key = (typeof sp.holat === "string" && sp.holat in PERSONAS ? sp.holat : "yangi") as keyof typeof PERSONAS;
  const p = PERSONAS[key];
  const plan = buildTodayPlan(p.plan);
  const daysLeft = daysUntil(EXAM_DATE);
  const examDay = EXAM_DATE.toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long" });

  return (
    <div className="min-h-dvh bg-bg pb-24">
      <header className="sticky top-0 z-20 border-b border-line bg-card">
        <div className="flex items-center justify-between px-4 py-2.5">
          <Logo href={`/dev/bosh?holat=${key}`} tone="dark" />
          <div className="flex items-center gap-2">
            <div className="flex overflow-hidden rounded-[9px] border border-line text-[11px] font-bold"><span className="bg-navy px-2 py-1 text-white">Lot</span><span className="px-2 py-1 text-mute">Кир</span></div>
            <span className="grid h-8 w-8 place-items-center rounded-[9px] border border-line"><Bell size={16} strokeWidth={1.8} aria-hidden /></span>
          </div>
        </div>
      </header>
      <main className="space-y-8 p-4">
        <section className="bg-hero relative overflow-hidden rounded-[24px] px-6 py-7 text-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="eyebrow text-gold-2!">{p.name}, imtihongacha</p>
            {p.premium && <PremiumBadge until="2026-10-09T12:00:00Z" />}
          </div>
          <p className="mt-2 font-display text-6xl font-bold leading-none">
            {daysLeft} <span className="font-sans text-lg font-normal text-slate-300">kun · {examDay}</span>
          </p>
          <div className="mt-5 h-1.5 max-w-md overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-gold-grad" style={{ width: `${p.prep}%` }} /></div>
          <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-300">
            <span>Bugun: {p.plan.usedToday} / {plan.target} savol</span>
            <span className="inline-flex items-center gap-1"><Flame size={15} className="text-gold-2" aria-hidden /> {p.streak} kun ketma-ket</span>
            {!p.premium && <span className="text-gold-2">Bepul tarif · Premium</span>}
          </p>
        </section>

        {p.premium && <ExpiryCard daysLeft={2} />}
        {!p.plan.diagnosticDone ? (
          <FirstStepCard action={async () => { "use server"; }} />
        ) : (
          <section>
            <SectionTitle>Bugungi reja</SectionTitle>
            <ol className="space-y-2.5">
              {plan.steps.map((s, i) => <Row key={s.key} step={s} n={i + 1} daily={s.key === "daily" && p.plan.dailyDone ? "bugun: 7/10 to'g'ri" : null} />)}
            </ol>
          </section>
        )}
        {!p.premium && p.plan.diagnosticDone && p.plan.usedToday >= plan.target * 0.7 && <LimitCard used={p.plan.usedToday} target={plan.target} price="49 000 so'm" />}

        <StatsIfAny>
          {[
            p.mock && <Stat key="d" label="Taxminiy daraja" value={<span className="inline-flex items-center gap-3"><GradeBadge grade={p.mock.grade} />{p.mock.score}</span>} hint="oxirgi sinov · 75 ballik" />,
            p.weakest && <Stat key="z" label="Zaif mavzu" value={<span className="text-xl">{p.weakest.title}</span>} hint={`${p.weakest.pct}% to'g'ri`} />,
            p.rank && <Stat key="r" label="Haftalik reyting" value={`#${p.rank.rank}`} hint={`${p.rank.score} ball`} />,
          ]}
        </StatsIfAny>
      </main>
      <BottomNav activePath="/app" />
    </div>
  );
}

function Row({ step, n, daily }: { step: PlanStep; n: number; daily: string | null }) {
  return (
    <li className="card flex w-full items-center gap-4 p-4!">
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-semibold ${step.done ? "bg-ok text-white" : "border-[1.5px] border-gold text-gold-text"}`}>
        {step.done ? <CheckCircle2 size={18} aria-hidden /> : n}
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className={`block font-semibold ${step.done ? "text-mute line-through decoration-1" : "text-ink"}`}>{step.title}</span>
        <span className="block text-sm text-mute">{daily ?? step.detail}</span>
      </span>
      {!step.done && <span className="inline-flex items-center gap-1 text-sm font-semibold text-navy dark:text-gold-text">Boshlash <ArrowRight size={16} aria-hidden /></span>}
    </li>
  );
}
