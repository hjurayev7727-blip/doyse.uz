import { track } from "@/lib/analytics";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { PromoForm } from "./promo-form";
import { DiscountCountdown } from "@/components/discount-countdown";
import { platformStats } from "@/lib/cached";
import { RequestForm } from "../dars/request-form";
import { renewalForm } from "../dars/renewal";
import { activeDiscount, applyDiscount } from "@/lib/discount";
import Link from "next/link";
import { AI_DAILY_LIMIT } from "@/lib/ai-server";
import { requireUser } from "@/lib/auth";
import { formatUzs, type ManualPaymentSettings, type Plan } from "@/lib/payments";
import { discountPct, saleUntilText } from "@/lib/price";
import { paymeActive } from "@/lib/payme";
import { FREE_DAILY_LIMIT } from "@/lib/practice";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { PayForm } from "./pay-form";
import { PremiumHead } from "./head";
import { readiness, type SkillRow } from "@/lib/readiness";
import { serverNow } from "@/lib/dates";
import { PremiumWelcome } from "@/components/v7/premium-welcome";
import { paymentCelebrationKey } from "@/lib/miniapp";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "Premium" };

type PaymentRow = { id: number; amount_uzs: number; months: number; status: "pending" | "paid" | "rejected" | "refunded"; created_at: string; paid_at: string | null; reject_reason: string | null; provider: string };

const STATUS: Record<PaymentRow["status"], { text: string; cls: string }> = {
  pending: { text: "Tekshirilmoqda", cls: "bg-amber-soft text-amber" },
  paid: { text: "Tasdiqlandi", cls: "bg-ok-soft text-ok" },
  rejected: { text: "Rad etildi", cls: "bg-no-soft text-no" },
  refunded: { text: "Qaytarildi", cls: "bg-bg text-mute" },
};

const FEATURES: [string, string, string][] = [
  ["Diagnostika testi va shaxsiy kunlik reja", "✓", "✓"],
  ["Aqlli mashq (moslashuvchan qiyinlik)", `kuniga ${FREE_DAILY_LIMIT} savol`, "cheksiz"],
  ["Sinov imtihoni — tayyor variantlar", "1-variant", "10 ta variant"],
  ["Tasodifiy sinov imtihoni", "—", "cheksiz"],
  ["Sinovdan keyin: to'g'ri javoblar, izohlar, mavzular tahlili", "faqat ball", "✓"],
  ["Izoh + qonun moddasi (mashqda)", "✓", "✓"],
  ["Ustoz izohi: savolni tushuntirish, yozma javobni qayta tekshirish", "—", `kuniga ${AI_DAILY_LIMIT} ta`],
  ["Haftalik shaxsiy tahlil va 7 kunlik reja", "1 mavzu", "to‘liq"],
];

const SINOV_TEXT: Record<string, string> = {
  ok: "3 kunlik bepul Premium yoqildi! Barcha variantlar, javob va izohlar, cheksiz mashq — hozir ochiq.",
  used: "Bepul sinovdan avval foydalangansiz — u har bir hisobga bir marta beriladi.",
  premium: "Sizda allaqachon Premium bor — sinov kerak emas.",
  xato: "Sinovni yoqib bo'lmadi. Birozdan keyin qayta urinib ko'ring.",
};

const fmtDate = (s: string) => new Date(s).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long", year: "numeric" });

export default async function PremiumPage({ searchParams }: PageProps<"/app/premium">) {
  const { supabase, userId, profile } = await requireUser();
  const [disc, stats] = await Promise.all([activeDiscount(userId), platformStats()]);
  // Premium beradigan Dars guruhi a'zosi: Premium tariflari emas — faqat Dars narxi va to'lovi
  const { data: gm } = await supabase.from("group_members").select("group_id, paid_until, groups(name, grants_premium)").eq("user_id", userId)
    .returns<{ group_id: number; paid_until: string | null; groups: { name: string; grants_premium: boolean } | null }[]>();
  const viaGroup = (gm ?? []).find((g) => g.groups?.grants_premium) ?? null;
  const dueIn = viaGroup?.paid_until ? Math.round((Date.parse(new Date(viaGroup.paid_until).toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" })) - Date.parse(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }))) / 86400_000) : null;
  const darsPay = viaGroup && dueIn != null && dueIn <= 3 ? await renewalForm(userId, viaGroup.group_id, viaGroup.groups?.name ?? "Guruh") : null;
  const sp = await searchParams;
  // Paywall manbai — qaysi bo'limdan kelgani (referer: /app/mashq/... → "mashq"); Payme'dan qaytish ko'rish emas
  if (!sp.payme) {
    const from = (await headers()).get("referer")?.match(/\/app\/([a-z-]+)/)?.[1];
    track(userId, "paywall.viewed", { source: typeof sp.sinov === "string" ? "trial_link" : from ?? "direct", has_offer: Boolean(disc) });
  }
  const paymeParam = sp.payme;
  const sinov = typeof sp.sinov === "string" ? sp.sinov : null;
  const paymeCode = typeof paymeParam === "string" ? paymeParam : null;
  await createSupabaseAdmin().rpc("end_expired_sales"); // chegirma muddati o'tgan bo'lsa — asosiy narxga qaytadi
  const [{ data: until }, { data: plans }, { data: settings }, { data: payments }, { data: premium }, { data: skills }, { data: me }] = await Promise.all([
    supabase.rpc("my_premium_until"),
    supabase.from("plans").select("code, title, months, price_uzs, sort, list_price_uzs, sale_until").order("sort").returns<Plan[]>(),
    supabase.from("app_settings").select("value").eq("key", "manual_payment").maybeSingle<{ value: ManualPaymentSettings }>(),
    supabase
      .from("payments")
      .select("id, amount_uzs, months, status, created_at, paid_at, reject_reason, provider")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10)
      .returns<PaymentRow[]>(),
    supabase.rpc("is_premium"),
    supabase.rpc("my_skills"),
    supabase.from("profiles").select("created_at").eq("id", userId).maybeSingle<{ created_at: string }>(),
  ]);
  // v7b: shaxsiy natija qatori (kamida 20 javob bo'lsa)
  const r = readiness((skills ?? []) as SkillRow[]);
  const meLine = !premium && r && me ? { pct: r.pct, days: Math.max(1, Math.ceil((serverNow() - Date.parse(me.created_at)) / 86_400_000)), gap: r.next } : null;

  // Payme'dan qaytganda: shu foydalanuvchining buyurtma holati (payme_orders mijozga yopiq — admin klient, user_id bilan)
  const paymeOrder =
    paymeCode && /^A[A-Z0-9]{9}$/.test(paymeCode)
      ? (await createSupabaseAdmin().from("payme_orders").select("status").eq("code", paymeCode).eq("user_id", userId).maybeSingle<{ status: string }>()).data
      : null;
  // Payme: sozlangan va admin yoqqan bo'lsa (kassa Payme'da faollashguncha yashirin)
  const payme = await paymeActive();

  const pay = settings?.value;
  const pending = (payments ?? []).some((p) => p.status === "pending");
  const canPayManually = Boolean(pay?.card?.trim()) && (plans ?? []).length > 0;

  return (
    <div className="A sec-aplus mx-auto max-w-2xl space-y-6" data-live>
      {/* To'lov tasdiqlandi (Payme qaytishi yoki 3 kun ichidagi to'lov) — bir marta konfetti */}
      <PremiumWelcome
        id={premium ? (paymentCelebrationKey(payments ?? []) ?? (paymeOrder?.status === "paid" && paymeCode ? `payme:${paymeCode}` : null)) : null}
        name={(profile.full_name || "").split(" ")[0]}
        until={until ? fmtDate(until as string) : null}
      />
      <PremiumHead premium={Boolean(premium)} sub={premium ? `${until ? `${fmtDate(until as string)} gacha` : "Guruh (kurs) orqali"} · cheksiz mashq va sinovlar` : null} features={FEATURES} me={meLine} />

      {sinov && (
        <p role="status" className={`rounded-xl px-4 py-3 text-sm font-semibold ${sinov === "ok" ? "bg-ok-soft text-ok" : "bg-amber-soft text-amber"}`}>
          {SINOV_TEXT[sinov] ?? SINOV_TEXT.xato}
        </p>
      )}
      {sinov === "ok" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Link href="/app/imtihon" className="btn-gold">Sinov variantini boshlash →</Link>
          <Link href="/app/mashq" className="btn-ghost lg-b">Diagnostika va aqlli mashq</Link>
        </div>
      )}
      {paymeCode === "xato" && (
        <p className="rounded-xl bg-no-soft px-4 py-3 text-sm font-semibold text-no">Payme to&apos;lovini boshlab bo&apos;lmadi. Qayta urinib ko&apos;ring.</p>
      )}
      {paymeOrder?.status === "paid" && (
        <p className="rounded-xl bg-ok-soft px-4 py-3 text-sm font-semibold text-ok">To&apos;lov qabul qilindi — Premium faollashdi.</p>
      )}
      {paymeOrder && paymeOrder.status !== "paid" && (
        <p className="rounded-xl bg-amber-soft px-4 py-3 text-sm">
          To&apos;lov hali tasdiqlanmadi. Agar to&apos;lagan bo&apos;lsangiz, bir necha daqiqadan keyin sahifani yangilang.
        </p>
      )}

      {!viaGroup && disc && applyDiscount(100000, disc, "premium") < 100000 && (
        <DiscountCountdown code={disc.code} pct={disc.pct} scope={disc.scope} until={disc.until} href="#tolov" cta="Tarifni tanlash — narxlar kamaytirildi" />
      )}
      {/* Ishonch: faqat bazadagi haqiqiy raqamlar */}
      <div className="grid grid-cols-4 gap-2 text-center">
        {[
          [stats.users, "o‘quvchi"],
          [stats.answers, "javob"],
          [stats.questions, "savol"],
          [stats.variants, "sinov varianti"],
        ].map(([n, l]) => (
          <div key={String(l)} className="rounded-[14px] border border-line bg-card px-1 py-2.5">
            <b className="block text-[1.0625rem] tabular-nums">{Number(n) >= 1000 ? `${Math.floor(Number(n) / 1000)} ming+` : `${n}${Number(n) >= 100 ? "+" : ""}`}</b>
            <small className="text-[.9375rem] text-mute">{l}</small>
          </div>
        ))}
      </div>

      {viaGroup && (
        <section className="card space-y-3 border-gold/60!">
          <p className="rounded-xl bg-ok-soft px-4 py-3 text-sm font-semibold text-ok">
            <Ico e="💎" /> Premium «{viaGroup.groups?.name}» Dars guruhi orqali faol. Alohida Premium olish shart emas.
          </p>
          {darsPay ? (
            <>
              <h2 className={`text-lg font-bold ${dueIn! < 0 ? "text-no" : ""}`}>{dueIn! < 0 ? `Kurs to‘lovi ${-dueIn!} kun kechikdi` : dueIn === 0 ? "Bugun kurs to‘lovi kuni" : `Kurs to‘lovi ${dueIn} kundan keyin`}</h2>
              <RequestForm {...darsPay} />
            </>
          ) : viaGroup.paid_until ? (
            <p className="text-sm text-mute">Keyingi kurs to‘lovi: <b>{new Date(viaGroup.paid_until).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long" })}</b>. To‘lov 3 kun qolganda shu yerda va Dars bo‘limida chiqadi.</p>
          ) : null}
        </section>
      )}
      {!viaGroup && (plans ?? []).length > 0 && (
        <section id="tolov" className="scroll-mt-20 space-y-4">
          <h2 className="text-lg font-bold">{premium ? "Muddatni uzaytirish" : "Tarifni tanlang"}</h2>
          <PayForm
            payme={payme}
            card={canPayManually ? { number: pay!.card, holder: pay!.holder, note: pay!.note } : null}
            manualPending={pending}
            plans={(plans ?? []).map((p) => ({
              code: p.code, title: p.title, months: p.months, priceUzs: applyDiscount(p.price_uzs, disc, "premium"), price: formatUzs(applyDiscount(p.price_uzs, disc, "premium")),
              oldPrice: applyDiscount(p.price_uzs, disc, "premium") < p.price_uzs ? formatUzs(p.price_uzs) : discountPct(p.price_uzs, p.list_price_uzs) ? formatUzs(p.list_price_uzs!) : null,
              saleUntil: discountPct(p.price_uzs, p.list_price_uzs) && p.sale_until ? `${saleUntilText(p.sale_until)}gacha` : null,
            }))}
          />
        </section>
      )}

      <PromoForm initial={typeof sp.kod === "string" ? sp.kod.slice(0, 32) : ""} />

      {(payments ?? []).length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">To&apos;lovlarim</h2>
          <ul className="card divide-y divide-line p-0!">
            {payments!.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                <span className="text-sm">
                  {fmtDate(p.created_at)} · {p.months} oy · <b>{formatUzs(p.amount_uzs)}</b>
                  {p.reject_reason && <span className="block text-xs text-no">Sabab: {p.reject_reason}</span>}
                </span>
                <span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${STATUS[p.status].cls}`}>{STATUS[p.status].text}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
