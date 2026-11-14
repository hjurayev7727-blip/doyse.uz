// Faqat ishlab chiqish uchun: Payme reklama videosi uchun Premium sahifasi (haqiqiy komponentlar, telefon qobig'i).
// ?holat=tolov — tarif tanlash va to'lov; ?holat=faol — Payme'dan qaytgandan keyin (Premium faol).
import { notFound } from "next/navigation";
import { BottomNav } from "@/components/app-nav";
import { MobileTop } from "@/components/v6/top";
import { PayForm } from "@/app/app/premium/pay-form";
import { PremiumHead } from "@/app/app/premium/head";
import { platformStats } from "@/lib/cached";
import { formatUzs } from "@/lib/payments";
import { FREE_DAILY_LIMIT } from "@/lib/practice";
import { AI_DAILY_LIMIT } from "@/lib/ai-server";

const FEATURES: [string, string, string][] = [
  ["Diagnostika testi va shaxsiy kunlik reja", "✓", "✓"],
  ["Aqlli mashq (moslashuvchan qiyinlik)", `kuniga ${FREE_DAILY_LIMIT} savol`, "cheksiz"],
  ["Sinov imtihoni — tayyor variantlar", "1-variant", "10 ta variant"],
  ["Tasodifiy sinov imtihoni", "—", "cheksiz"],
  ["Sinovdan keyin: to'g'ri javoblar, izohlar, mavzular tahlili", "faqat ball", "✓"],
  ["AI ustoz: savolni tushuntirish, yozma javobni qayta tekshirish", "—", `kuniga ${AI_DAILY_LIMIT} ta`],
];
// bazadagi ommaviy tariflar (plans, 10.10)
const PLANS = [
  { code: "sertifikat", title: "Sertifikatgacha (imtihon kunigacha)", months: 3, priceUzs: 99000 },
  { code: "oy1", title: "1 oy", months: 1, priceUzs: 49000 },
  { code: "oy3", title: "3 oy", months: 3, priceUzs: 129000 },
].map((p) => ({ ...p, price: formatUzs(p.priceUzs) }));

export default async function DevPromo({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const faol = (await searchParams).holat === "faol";
  const stats = await platformStats().catch(() => null);
  return (
    <div className="flex min-h-dvh flex-col">
      <MobileTop script="latin" action={async () => { "use server"; }} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-2 pb-28">
        <div className="A sec-aplus mx-auto max-w-2xl space-y-6">
          <PremiumHead premium={faol} sub={faol ? "Imtihon kunigacha · cheksiz mashq va sinovlar" : null} features={FEATURES} />
          {faol && <p role="status" className="rounded-xl bg-ok-soft px-4 py-3 text-sm font-semibold text-ok">To&apos;lov qabul qilindi — Premium faollashdi.</p>}
          {stats && (
            <div className="grid grid-cols-4 gap-2 text-center">
              {[[stats.users, "o‘quvchi"], [stats.answers, "javob"], [stats.questions, "savol"], [stats.variants, "sinov varianti"]].map(([n, l]) => (
                <div key={String(l)} className="rounded-[14px] border border-line bg-card px-1 py-2.5">
                  <b className="block text-[17px] tabular-nums">{Number(n) >= 1000 ? `${Math.floor(Number(n) / 1000)} ming+` : `${n}${Number(n) >= 100 ? "+" : ""}`}</b>
                  <small className="text-[11px] text-mute">{l}</small>
                </div>
              ))}
            </div>
          )}
          {!faol && (
            <section id="tolov" className="space-y-4">
              <h2 className="text-lg font-bold">Tarifni tanlang</h2>
              <PayForm payme card={null} manualPending={false} plans={PLANS} />
            </section>
          )}
        </div>
      </main>
      <BottomNav activePath="/app/premium" />
    </div>
  );
}
