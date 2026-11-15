import { ArrowRight, Crown, Hourglass, Sparkles, Stethoscope } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** Premium nishoni (Bosh tepasidagi kartada): oltin, muddati bilan */
export function PremiumBadge({ until }: { until: string | null }) {
  const d = until ? new Date(until).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long" }) : null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-grad px-2.5 py-1 text-[11.5px] font-extrabold tracking-wide text-navy shadow-[0_6px_16px_-8px_rgba(201,162,39,.9)]">
      <Crown size={13} strokeWidth={2.4} aria-hidden /> PREMIUM{d ? ` · ${d}gacha` : ""}
    </span>
  );
}

/** Yangi foydalanuvchi: bitta katta qadam — diagnostika (qolgan reja shundan keyin ochiladi) */
export function FirstStepCard({ action, answered = null, total = 12 }: { action: () => Promise<void>; answered?: number | null; total?: number }) {
  return (
    <form action={action}>
      <button className="bg-royal relative w-full overflow-hidden rounded-[22px] border border-gold/50 p-5 text-left text-white shadow-[0_18px_40px_-24px_rgba(23,22,20,.9)]">
        <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.14em] text-gold-2"><Stethoscope size={14} aria-hidden /> Birinchi qadam</p>
        <p className="mt-2 text-xl font-extrabold leading-snug">{answered != null ? `Diagnostika: ${answered} / ${total} — oxirigacha yeching` : "Darajangizni 7 daqiqada bilib oling"}</p>
        <p className="mt-1 text-sm text-slate-300">{answered != null ? "Javoblar saqlangan — qolgan joyidan davom etasiz. Tugagach zaif mavzularingiz va shaxsiy reja chiqadi." : "12 savol, 5 ta sohadan. Natijaga qarab imtihongacha shaxsiy reja tuziladi."}</p>
        {answered != null && <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-gold-grad" style={{ width: `${Math.round((answered / total) * 100)}%` }} /></div>}
        <span className="bg-foil mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 font-extrabold text-[#1a1405]">
          {answered != null ? "Davom ettirish" : "Diagnostikani boshlash"} <ArrowRight size={17} aria-hidden />
        </span>
      </button>
    </form>
  );
}

/** Bepul: kunlik limit 70% dan oshganda yoki tugaganda — Premium taklifi */
export function LimitCard({ used, target, price }: { used: number; target: number; price: string }) {
  const left = Math.max(0, target - used);
  return (
    <Link href="/app/premium" className="relative block overflow-hidden rounded-[20px] border border-gold/60 bg-gold-soft p-4 transition hover:shadow-md">
      <p className="flex items-center gap-2 text-sm font-extrabold text-navy dark:text-ink">
        <Sparkles size={16} className="text-gold-text" aria-hidden />
        {left === 0 ? "Bugungi bepul savollar tugadi" : `Bugungi bepul savollardan ${left} ta qoldi`}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/70 dark:bg-white/10">
        <div className="h-full rounded-full bg-gold-grad" style={{ width: `${Math.min(100, Math.round((used / target) * 100))}%` }} />
      </div>
      <p className="mt-2 text-sm text-mute">Premium bilan cheksiz mashq, barcha 10 variant va blits.</p>
      <p className="mt-2 inline-flex items-center gap-1 text-sm font-extrabold text-navy dark:text-gold-text">{price} dan · Premium <ArrowRight size={15} aria-hidden /></p>
    </Link>
  );
}

/** Premium tugashiga 3 kun yoki kamroq qolganda */
export function ExpiryCard({ daysLeft }: { daysLeft: number }) {
  return (
    <Link href="/app/premium" className="flex items-center gap-3 rounded-[18px] border border-amber/40 bg-amber-soft p-4 transition hover:shadow-md">
      <Hourglass size={22} className="shrink-0 text-amber" aria-hidden />
      <span className="flex-1">
        <b className="block text-[15px]">{daysLeft <= 0 ? "Premium bugun tugaydi" : `Premium ${daysLeft} kundan keyin tugaydi`}</b>
        <small className="text-mute">Uzaytiring — tayyorgarlik to‘xtab qolmasin</small>
      </span>
      <span className="text-sm font-extrabold text-navy dark:text-gold-text">Uzaytirish</span>
    </Link>
  );
}

/** Ma'lumoti bor kartalargina (bo'sh «—» yashiriladi) */
export function StatsIfAny({ children }: { children: ReactNode[] }) {
  const items = children.filter(Boolean);
  if (!items.length) return null;
  return <section className="grid gap-3 sm:grid-cols-3">{items}</section>;
}
