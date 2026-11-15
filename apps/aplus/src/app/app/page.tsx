import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DiscountCountdown } from "@/components/discount-countdown";
import { activeDiscount, applyDiscount } from "@/lib/discount";
import { PremiumHero, PremiumMini, PremiumMark } from "@/components/v7/kristall";
import { PremiumNudge } from "@/components/v7/premium-nudge";
import { CHANNEL_URL, needsChannelGate } from "@/lib/channel-gate";
import { ChannelLine } from "@/components/v7/channel";
import { examDate } from "@/lib/exam-date";
import { formatUzs } from "@/lib/payments";
import { requireUser } from "@/lib/auth";
import { daysUntil, effectiveStreak, serverNow } from "@/lib/dates";
import { buildTodayPlan } from "@/lib/plan";
import { availableModes, entryMode, MODE_HOME } from "@/lib/rejim";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { loadLeague, TIER_NAMES } from "@/lib/league";
import { loadNews } from "@/lib/news";
import { greeting, weekStrip } from "@/lib/week";
import { calendar, dailyFacts, dayPart } from "@/lib/v8";
import { friendsOf } from "@/lib/social";
import { isWallet, spendFreeze } from "@/lib/doyse-wallet";
import type { NewsSlide } from "@/components/v8/client";
import { BoshView } from "./bosh-view";
import { startAssignment } from "./mashq/actions";

export const metadata: Metadata = { title: "Bugun" };

type Skill = { unit: string; title: string; level: number; answered: number; correct: number };

export default async function Today({ searchParams }: PageProps<"/app">) {
  const { supabase, profile, userId } = await requireUser();
  const sp = await searchParams;
  // Ilova ochilganda — oxirgi tanlangan rejim (ustoz/admin); almashtirgichdan «Talaba» bosilsa — ?rejim=talaba (docs/ROLLAR.md #13)
  if (sp.rejim !== "talaba") {
    const modes = await availableModes(profile);
    const mode = modes.length > 1 ? await entryMode(modes) : "talaba";
    if (mode !== "talaba") redirect(MODE_HOME[mode]);
  }
  if (!profile.onboarded_at) redirect("/app/xush");
  let diagAnswered: number | null = null;
  let diagTotal = 12;
  if (!profile.diagnostic_at) {
    const { data: open } = await supabase.from("attempts").select("id, question_ids").eq("user_id", userId).eq("label", "diagnostic").is("finished_at", null)
      .order("started_at", { ascending: false }).limit(1).maybeSingle<{ id: string; question_ids: number[] }>();
    if (open) {
      diagTotal = open.question_ids.length || 12;
      const { count } = await supabase.from("attempt_answers").select("*", { count: "exact", head: true }).eq("attempt_id", open.id);
      diagAnswered = count ?? 0;
    }
  } // yangi foydalanuvchi — avval tanishtiruv
  const [
    { data: premium }, { data: mocks }, { data: due }, { data: daily }, { data: usage }, { data: asg },
    league, news, { data: nextContest }, { data: usage21 }, { data: skills }, { data: variants }, { data: until }, { data: cheapest }, { data: members },
  ] = await Promise.all([
    supabase.rpc("is_premium"),
    supabase
      .from("attempts")
      .select("finished_at, scaled_score, grade, mock_variants(number)")
      .eq("user_id", userId)
      .eq("mode", "mock")
      .not("finished_at", "is", null)
      .order("finished_at", { ascending: false })
      .limit(50)
      .returns<{ finished_at: string; scaled_score: number; grade: string | null; mock_variants: { number: number } | null }[]>(),
    supabase.rpc("my_review_due"),
    supabase
      .from("attempts")
      .select("id, finished_at, correct_count, question_ids, started_at")
      .eq("user_id", userId)
      .eq("mode", "daily")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle<{ id: string; finished_at: string | null; correct_count: number | null; question_ids: number[]; started_at: string }>(),
    supabase.from("daily_usage").select("questions, day").eq("user_id", userId).order("day", { ascending: false }).limit(1)
      .maybeSingle<{ questions: number; day: string }>(),
    supabase.rpc("my_assignments"),
    // Haftalik liga (migratsiya 098; yo'q bo'lsa — haftalik reyting) va eng yangi e'lon (099; yo'q bo'lsa — bo'sh)
    loadLeague(supabase),
    loadNews(supabase, userId, 4),
    supabase.from("contests").select("id, title, starts_at, ends_at").gt("ends_at", new Date().toISOString()).order("starts_at").limit(1)
      .maybeSingle<{ id: number; title: string; starts_at: string; ends_at: string }>(),
    // v8: kalendar tasmasi — so'nggi 21 kun
    supabase.from("daily_usage").select("questions, day").eq("user_id", userId).order("day", { ascending: false }).limit(21)
      .returns<{ questions: number; day: string }[]>(),
    supabase.rpc("my_skills"),
    supabase.from("mock_variants").select("number, is_free").order("number").returns<{ number: number; is_free: boolean }[]>(),
    supabase.rpc("my_premium_until"),
    supabase.from("plans").select("price_uzs").eq("is_active", true).is("offer_until", null).order("price_uzs").limit(1).maybeSingle<{ price_uzs: number }>(),
    createSupabaseAdmin().from("group_members").select("group_id").eq("user_id", userId),
  ]);
  const [disc, gate, exam, friends] = await Promise.all([
    activeDiscount(userId).catch(() => null),
    needsChannelGate(userId, profile.telegram_id, Boolean(premium)).catch(() => false),
    examDate(),
    friendsOf(userId).catch(() => []),
  ]);
  const pf = friends.find((f) => f.pair) ?? null;

  const groupIds = (members ?? []).map((r) => r.group_id as number);
  const assignments = (asg ?? []) as {
    id: number; title: string; group_name: string; topic_title: string | null; question_count: number;
    due_at: string | null; attempt_id: string | null; finished: boolean; score: number | null;
  }[];
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
  const dailyToday = daily && new Date(daily.started_at).toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }) === today ? daily : null;
  const usedToday = usage?.day === today ? usage.questions : 0;
  const lastMock = mocks?.[0] ?? null;
  const solved = new Set((mocks ?? []).map((m) => m.mock_variants?.number).filter((n): n is number => n != null));
  const nextVariant = (variants ?? []).find((v) => !solved.has(v.number) && (premium || v.is_free))?.number ?? null;
  const skillRows = (skills ?? []) as Skill[];
  const weakest = skillRows.find((s) => s.answered >= 3 && s.correct / s.answered < 0.6) ?? null;

  const plan = buildTodayPlan({
    premium: Boolean(premium),
    diagnosticDone: Boolean(profile.diagnostic_at),
    reviewDue: Number(due ?? 0),
    usedToday,
    dailyDone: Boolean(dailyToday?.finished_at),
    weakestTitle: weakest?.title ?? null,
    lastMockAt: lastMock?.finished_at ?? null,
    nextVariant,
  });
  const daysLeft = daysUntil(exam);
  // v8: seriya muzlatgichi — kecha o'tkazilgan bo'lsa (oxirgi faol kun 2 kun oldin), DOYSE hamyonidagi muzlatgichdan bittasi ishlatiladi
  let lastActive = profile.last_active_on;
  if (profile.streak_days > 0 && lastActive && (Date.parse(today) - Date.parse(lastActive)) / 86_400_000 === 2) {
    const yest = new Date(Date.parse(today) - 86_400_000).toISOString().slice(0, 10);
    const r = await spendFreeze(profile.telegram_id, `fz_${userId.replace(/-/g, "").slice(0, 20)}_${yest}`).catch(() => null);
    if (r && isWallet(r)) {
      await createSupabaseAdmin().from("profiles").update({ last_active_on: yest }).eq("id", userId).eq("last_active_on", lastActive);
      lastActive = yest;
    }
  }
  const streak = effectiveStreak(profile.streak_days, lastActive);
  const firstName = profile.full_name.split(" ")[0] || "";
  const premiumUntil = (until as string | null) ?? null;
  const premiumDaysLeft = premiumUntil ? Math.floor((Date.parse(premiumUntil) - serverNow()) / 86_400_000) : null;
  const weakCount = skillRows.filter((s) => s.answered >= 3 && s.correct / s.answered < 0.6).length;
  const step = plan.steps.find((s) => !s.done) ?? null;
  const notices = [
    sp.xato === "kunlik" && { tone: "err", text: "Kunlik testni ochib bo'lmadi." },
    sp.xato === "diagnostika" && { tone: "err", text: "Diagnostikani ochib bo'lmadi. Qayta urinib ko'ring." },
    sp.xato === "vazifa_muddat" && { tone: "err", text: "Vazifa muddati o'tgan." },
    sp.xato === "vazifa" && { tone: "err", text: "Vazifani ochib bo'lmadi." },
    sp.guruh === "ok" && { tone: "ok", text: "Guruhga qo'shildingiz." },
  ].filter((n): n is { tone: string; text: string } => Boolean(n));
  const ligaText = league.kind === "league" ? `${league.myRank ?? "—"}-o‘rin · ${TIER_NAMES[league.tier]}`
    : league.kind === "waiting" ? `${TIER_NAMES[league.tier]} · javob bering`
    : league.myRank ? `${league.myRank}-o‘rin · hafta` : "Haftalik reyting";

  const NEWS_BG: Record<string, string> = { gold: "linear-gradient(120deg,#C98F00,#F5B400)", blue: "linear-gradient(120deg,#2477BD,#3D9BE9)", green: "linear-gradient(120deg,#1F8F4C,#2FB866)",
    purple: "linear-gradient(120deg,#6A45AE,#8A63D2)", red: "linear-gradient(120deg,#C22E24,#F0483C)", navy: "linear-gradient(120deg,#1F1D19,#3A3631)" };
  const NEWS_EMOJI: Record<string, string> = { yangilik: "📰", musobaqa: "🏟️", aksiya: "🎁", hamkor: "🤝" };
  const slides: NewsSlide[] = [
    ...(nextContest ? [{ emoji: "🏟️", title: nextContest.title, sub: new Date(nextContest.starts_at).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }), bg: NEWS_BG.red, href: `/app/musobaqa/${nextContest.id}` }] : []),
    ...news.map((n) => ({ emoji: NEWS_EMOJI[n.tag] ?? "📰", title: n.title, sub: n.body.slice(0, 70), bg: NEWS_BG[n.color] ?? NEWS_BG.blue, href: "/app/aplus" })),
  ].slice(0, 4);
  const part = dayPart();
  const rankPlace = league.kind === "league" ? league.myRank ?? null : league.kind === "waiting" ? null : league.myRank ?? null;

  return (
    <BoshView d={{
      sun: part.sun, night: part.night,
      dateText: new Date().toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", weekday: "long", day: "numeric", month: "long" }),
      facts: dailyFacts(),
      cal: calendar(usage21 ?? [], profile.diagnostic_at ? String(profile.diagnostic_at).slice(0, 10) : null),
      examText: exam.toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long" }),
      rank: { place: rankPlace, sub: ligaText },
      slides,
      pair: pf ? { name: pf.name, streak: pf.streak, todayMe: pf.todayMe, todayThem: pf.todayThem } : null,
      premiumUntil: premiumUntil ? new Date(premiumUntil).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long" }) : null,
      firstName, greeting: greeting(), daysLeft, streak, week: weekStrip(streak, lastActive),
      step: profile.diagnostic_at ? step : null, allDone: Boolean(profile.diagnostic_at) && !step,
      used: usedToday, target: plan.target, leftToday: Math.max(0, plan.target - usedToday),
      diag: profile.diagnostic_at ? null : { answered: diagAnswered, total: diagTotal },
      gates: {
        tay: weakCount ? `${weakCount} ta zaif mavzu` : Number(due ?? 0) > 0 ? `${Number(due)} ta savol takrorlash` : "Mavzular yo‘li",
        liga: ligaText,
        dars: groupIds.length ? { title: "Guruh darsi", sub: "bugungi vazifalar" } : { title: "Dars", sub: "ustoz bilan guruh" },
      },
      news: news[0] ? { text: news[0].title, href: "/app/aplus" } : nextContest ? { text: nextContest.title, href: `/app/musobaqa/${nextContest.id}` } : null,
      premium: Boolean(premium),
      premiumCard: premium ? (
        <PremiumMini
          title={premiumDaysLeft !== null && premiumDaysLeft <= 7 ? `${Math.max(0, premiumDaysLeft)} kun qoldi` : "Premium a’zo"}
          sub={premiumUntil ? `${new Date(premiumUntil).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long" })} gacha` : "Guruh orqali"}
          pct={premiumDaysLeft !== null ? Math.min(100, Math.round((Math.max(0, premiumDaysLeft) * 100) / 30)) : null}
          renew={premiumDaysLeft !== null && premiumDaysLeft <= 7}
        />
      ) : (
        <PremiumHero
          price={cheapest ? formatUzs(cheapest.price_uzs) : null}
          offer={disc && cheapest && applyDiscount(cheapest.price_uzs, disc, "premium") < cheapest.price_uzs
            ? { code: disc.code, pct: disc.pct, until: disc.until, price: formatUzs(applyDiscount(cheapest.price_uzs, disc, "premium")), full: formatUzs(cheapest.price_uzs) }
            : null}
        />
      ),
      channel: gate ? <ChannelLine href={CHANNEL_URL} /> : undefined,
      top: (
        <>
          <PremiumMark on={Boolean(premium)} />
          {!premium && profile.diagnostic_at && <><PremiumNudge kind="open3" /><PremiumNudge kind="sunday" /></>}
          {notices.map((n) => <p key={n.text} className={`notice ${n.tone}`} role={n.tone === "err" ? "alert" : "status"}>{n.text}</p>)}
          {/* Premium chegirmasi Kristall kartada; bu yerda faqat Dars chegirmasi */}
          {disc?.scope === "dars" && <Suspense fallback={null}><HomeDiscount userId={userId} /></Suspense>}
        </>
      ),
      bottom: assignments.length > 0 ? <div className="mt-2.5"><Assignments items={assignments} /></div> : undefined,
    }} />
  );
}

type Assignment = { id: number; title: string; group_name: string; topic_title: string | null; question_count: number; due_at: string | null; attempt_id: string | null; finished: boolean; score: number | null };

/** Ustoz vazifalari — bugungi ish, shuning uchun Boshda qoladi (ixcham) */
function Assignments({ items }: { items: Assignment[] }) {
  return (
    <div className="card">
      <h5>Ustoz vazifalari<small>{items.length} ta</small></h5>
      {items.map((a) => (
        <div key={a.id} className="asg">
          <span className="min-w-0">
            <b className="truncate">{a.title}</b>
            <small>{a.group_name} · {a.question_count} savol{a.due_at && ` · ${new Date(a.due_at).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "short" })} gacha`}</small>
          </span>
          {a.finished ? (
            <Link href={`/app/mashq/s/${a.attempt_id}/natija`} className="ml-auto shrink-0 text-sm font-extrabold text-ok">{Math.round(Number(a.score))}%</Link>
          ) : !a.attempt_id && a.due_at && Date.parse(a.due_at) < serverNow() ? (
            <span className="ml-auto shrink-0 text-sm text-mute">muddati o&apos;tgan</span>
          ) : (
            <form action={startAssignment} className="ml-auto shrink-0">
              <input type="hidden" name="id" value={a.id} />
              <button className="go">{a.attempt_id ? "Davom" : "Boshlash"}</button>
            </form>
          )}
        </div>
      ))}
    </div>
  );
}

/** Faol shaxsiy chegirma — jonli sanoq kartasi */
async function HomeDiscount({ userId }: { userId: string }) {
  const d = await activeDiscount(userId).catch(() => null);
  return d && (
    <div className="mb-2.5">
      <DiscountCountdown code={d.code} pct={d.pct} scope={d.scope} until={d.until} href={d.scope === "dars" ? "/app/dars" : "/app/premium"}
        cta={d.scope === "dars" ? "Dars’ga chegirma bilan yozilish" : "Premium’ni chegirma bilan olish"} />
    </div>
  );
}
