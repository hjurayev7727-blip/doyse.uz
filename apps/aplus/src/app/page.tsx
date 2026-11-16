import { BarChart3, BookOpenText, Bot, CalendarCheck, RotateCcw, Scale, Sparkles, Timer } from "lucide-react";
import Link from "next/link";
import { LegalFooter } from "@/components/legal-page";
import { Logo } from "@/components/logo";
import { platformStats, publicPlans } from "@/lib/cached";
import { planAudience } from "@/lib/plan-audience";
import { daysUntil } from "@/lib/dates";
import { FREE_DAILY_LIMIT } from "@/lib/practice";
import { EXAM_DATE } from "@/lib/plan";

const FEATURES = [
  { icon: Timer, title: "Rasmiy darajadagi sinovlar", text: "10 ta tayyor variant: kazuslar, hisob-kitoblar, «qaysilari to'g'ri» — 45 topshiriq, 90 daqiqa, 75 ballik shkala." },
  { icon: Sparkles, title: "Aqlli mashq", text: "Tizim zaif mavzuni topadi va savol qiyinligini darajangizga moslaydi." },
  { icon: CalendarCheck, title: "Shaxsiy kunlik reja", text: "Diagnostika testidan so'ng imtihongacha har kuni nima qilish kerakligi tayyor turadi." },
  { icon: Scale, title: "Har javobga modda", text: "Nega to'g'ri, nega boshqalari xato — tegishli qonun moddasi bilan." },
  { icon: RotateCcw, title: "Xatolar ustida ishlash", text: "Xato qilgan savollaringiz 1 → 3 → 7 → 14 kun oralig'ida qayta beriladi." },
  { icon: Bot, title: "Telegram bot", text: "Kunlik test, eslatmalar va natijalar — to'g'ridan-to'g'ri Telegram'da." },
];

const GRADES = [
  { grade: "A+", min: "70+", note: "OTMga kirishda maksimal ball" },
  { grade: "A", min: "65", note: "OTMga kirishda maksimal ball" },
  { grade: "B+", min: "60", note: "Proporsional ball" },
  { grade: "B", min: "55", note: "Proporsional ball" },
  { grade: "C+", min: "50", note: "Proporsional ball" },
  { grade: "C", min: "46", note: "Proporsional ball" },
];

// raqamlar va narxlar soatiga bir yangilanadi (sahifa statik + qayta yig'ish)
export const revalidate = 3600;

const num = (n: number) => new Intl.NumberFormat("ru-RU").format(n).replace(/\s/g, " ");

export default async function Home() {
  const days = daysUntil(EXAM_DATE);
  // haqiqiy raqamlar va narxlar — bazadan (1 soat / 10 daqiqa kesh); baza javob bermasa — blok ko'rinmaydi
  const [stats, plans] = await Promise.all([platformStats().catch(() => null), publicPlans().catch(() => [])]);
  return (
    <main className="flex-1">
      <section className="bg-hero relative overflow-hidden text-white">
        <svg aria-hidden viewBox="0 0 120 110" className="absolute -right-10 top-24 h-[420px] w-[420px] opacity-[.07]" fill="none" stroke="#e2c15a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M60 14v78M34 92h52M24 30h72" /><circle cx="60" cy="12" r="4" />
          <path d="M30 30l-12 26h24zM90 30l-12 26h24zM18 56a12 6 0 0 0 24 0M78 56a12 6 0 0 0 24 0" />
        </svg>
        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Logo />
          <Link href="/kirish" className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10">Kirish</Link>
        </header>
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-8 lg:grid-cols-[1.1fr_1fr] lg:pt-14">
          <div>
            <p className="eyebrow text-gold-2!">Huquq · milliy sertifikat</p>
            <h1 className="mt-4 text-[2.625rem] font-bold leading-[1.08] sm:text-[3.5rem]">
              Imtihongacha <span className="text-gold-2">{days} kun</span>.
              <br />Tayyorgarlik — tizim bilan.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-300">
              Kurs to&apos;lovi imkoni bo&apos;lmasa ham, nazorat va yo&apos;nalish bilan mustaqil tayyorlaning: rasmiy darajadagi
              sinovlar, aqlli mashq, shaxsiy reja va har javobga qonun moddasi.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/kirish" className="btn-gold px-7!">Bepul boshlash</Link>
              <a href="#namuna" className="btn border border-white/25 text-white hover:bg-white/10">Namunaviy savol</a>
            </div>
            <p className="mt-4 text-sm text-white/85">Telegram orqali bir bosishda · parolsiz</p>
          </div>

          <div id="namuna" className="rounded-[22px] border border-white/10 bg-white p-6 text-ink shadow-[0_30px_80px_-30px_rgba(0,0,0,.6)] ">
            <div className="flex items-center justify-between text-xs text-mute">
              <span className="font-semibold uppercase tracking-[.12em]">6-topshiriq · 2,2 ball</span>
              <span className="font-mono font-semibold text-navy ">71:08</span>
            </div>
            <p className="mt-3 text-[.9688rem] leading-relaxed">
              Qonunchilik palatasiga yagona saylov okrugi bo&apos;yicha saylovda 10 000 000 saylovchi ishtirok etdi. Partiyalar olgan
              ovozlar: A — 4 000 000; B — 2 500 000; C — 2 000 000; D — 900 000; E — 600 000.{" "}
              <b className="font-semibold">C partiyasi nechta deputatlik o&apos;rni oladi?</b>
            </p>
            <p className="mt-3 border-t border-dashed border-line pt-2 text-xs text-mute">Saylov kodeksi, 96¹-modda · 01.09.2026 holatiga ko&apos;ra</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {["16", "15", "17", "14"].map((o, i) => (
                <span key={o} className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[.9375rem] ${i === 1 ? "border-navy ring-4 ring-navy/10" : "border-line"}`}>
                  <span className={`grid h-7 w-7 place-items-center rounded-lg text-[.8125rem] font-semibold ${i === 1 ? "bg-navy text-white" : "bg-bg text-navy"}`}>{"ABCD"[i]}</span>
                  {o}
                </span>
              ))}
            </div>
            <p className="mt-4 text-sm text-mute">Sinov variantlaridagi savollar shu darajada — rasmiy namunalar asosida.</p>
          </div>
        </div>
      </section>

      {stats && stats.users > 0 && (
        <section className="border-b border-line bg-card" aria-label="Platforma raqamlarda">
          <dl className="mx-auto grid max-w-6xl grid-cols-3 gap-4 px-5 py-8 text-center">
            {[[num(stats.users), "talaba"], [num(stats.questions), "savol"], [num(stats.answers), "javob berilgan"]].map(([v, l]) => (
              <div key={l}><dt className="sr-only">{l}</dt><dd><b className="block font-display text-2xl text-navy sm:text-3xl">{v}</b><span className="text-sm text-mute">{l}</span></dd></div>
            ))}
          </dl>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-5 py-20">
        <p className="eyebrow">Platformada</p>
        <h2 className="mt-2 text-3xl font-bold text-navy sm:text-4xl ">Mustaqil tayyorgarlik uchun kerakli hamma narsa</h2>
        <div className="mt-10 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="flex gap-4">
              <f.icon size={26} strokeWidth={1.6} className="mt-0.5 shrink-0 text-gold-text" aria-hidden />
              <div>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-[.9375rem] leading-relaxed text-mute">{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-card">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="eyebrow">Baholash</p>
            <h2 className="mt-2 text-3xl font-bold text-navy ">Sertifikat darajalari</h2>
            <p className="mt-3 text-[.9375rem] leading-relaxed text-mute">
              Natija 75 ballik shkalada hisoblanadi. Sinovlarimizda ham xuddi shu shkala va darajalar ishlatiladi — qayerda
              turganingizni har hafta bilasiz.
            </p>
            <div className="mt-6 flex items-center gap-3 text-sm text-mute">
              <BarChart3 size={20} className="text-gold-text" aria-hidden /> Har sinovdan keyin mavzular bo&apos;yicha tahlil
            </div>
            <div className="mt-2 flex items-center gap-3 text-sm text-mute">
              <BookOpenText size={20} className="text-gold-text" aria-hidden /> 52 ta qonunchilik hujjati va 8–11-sinf darsliklari
            </div>
          </div>
          <table className="w-full text-left text-[.9375rem]">
            <thead className="text-xs uppercase tracking-wider text-mute">
              <tr className="border-b border-line"><th className="py-3 font-semibold">Daraja</th><th className="py-3 font-semibold">Ball</th><th className="py-3 font-semibold">OTMga kirishda</th></tr>
            </thead>
            <tbody>
              {GRADES.map((g) => (
                <tr key={g.grade} className="border-b border-line last:border-0">
                  <td className="py-3 font-display text-lg font-bold text-navy ">{g.grade}</td>
                  <td className="py-3 tabular-nums">{g.min}</td>
                  <td className="py-3 text-mute">{g.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {plans.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pt-20" aria-labelledby="narx">
          <p className="eyebrow">Narxlar</p>
          <h2 id="narx" className="mt-2 text-3xl font-bold text-navy sm:text-4xl">Bepul boshlang, kerak bo‘lsa Premium</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card">
              <b className="text-lg">Bepul</b>
              <p className="mt-1 font-display text-2xl font-bold">0 so‘m</p>
              <p className="mt-2 text-sm text-mute">Kunlik test va kuniga {FREE_DAILY_LIMIT} ta mashq savoli</p>
            </div>
            {plans.map((p) => (
              <div key={p.code} className="card">
                <b className="text-lg">{p.title}</b>
                <p className="mt-1 font-display text-2xl font-bold">{num(p.price_uzs)} so‘m</p>
                <p className="mt-2 text-sm text-mute">{planAudience(p)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="bg-hero rounded-[26px] px-6 py-12 text-center text-white sm:px-12">
          <h2 className="text-3xl font-bold sm:text-4xl">{days} kun — tizimli tayyorgarlik uchun yetarli</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-300">Diagnostika testini yeching — shaxsiy rejangiz shu zahoti tayyor bo&apos;ladi.</p>
          <Link href="/kirish" className="btn-gold mt-7 px-8!">Bepul boshlash</Link>
        </div>
      </section>

      <LegalFooter />
    </main>
  );
}
