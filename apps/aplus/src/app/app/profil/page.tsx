import type { Metadata } from "next";
import { TelegramLogin } from "@/components/telegram-login";
import { requireUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { saveLeaderboardVisibility } from "./actions";
import { ProfileForm } from "./profile-form";
import { NewBadge } from "@/components/v6/new-badge";
import { ProfilView } from "./view";
import { ShareButton } from "@/components/mini-app/share-button";
import { badgeCelebrationKey } from "@/lib/miniapp";
import { LiteToggle } from "./lite-toggle";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { profileCode, projectRows, type Projects } from "@/lib/loyihalar";
import { loadLeague } from "@/lib/league";
import { serverNow } from "@/lib/dates";
import { friendCode, friendsOf } from "@/lib/social";
import { isWallet, walletOf } from "@/lib/doyse-wallet";
import { startAppLink } from "@/lib/telegram";
import { FriendsCard, ShopCard } from "@/components/v8/social";
import { Loyihalar, ProfileId } from "./loyihalar";

export const metadata: Metadata = { title: "Profil" };

const GOAL_LABEL: Record<string, string> = { abituriyent: "Abituriyent", oqituvchi: "O'qituvchi", boshqa: "Boshqa" };

const TG_STATUS: Record<string, { ok: boolean; text: string }> = {
  ok: { ok: true, text: "Telegram hisobingiz bog'landi" },
  band: { ok: false, text: "Bu Telegram hisobi boshqa akkauntga bog'langan." },
  xato: { ok: false, text: "Bog'lab bo'lmadi, qayta urinib ko'ring." },
};

export default async function ProfilePage({ searchParams }: PageProps<"/app/profil">) {
  const { profile, supabase } = await requireUser();
  // Talaba rejimi — hamma uchun talaba profili (docs/ROLLAR.md #14); xodim ishlari — Ustoz/Admin rejimida
  const since = new Date(serverNow() - 84 * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
  const [{ data: premium }, { data: allBadges }, { data: mine }, { data: skills }, { data: until }, { data: mock }, { data: usage }, league] = await Promise.all([
    supabase.rpc("is_premium"),
    supabase.from("badges").select("code, title, description, icon").returns<{ code: string; title: string; description: string; icon: string }[]>(),
    supabase.from("user_badges").select("badge_code, earned_at").eq("user_id", profile.id).returns<{ badge_code: string; earned_at: string }[]>(),
    supabase.rpc("my_skills"),
    supabase.rpc("my_premium_until"),
    supabase.from("attempts").select("grade").eq("user_id", profile.id).eq("mode", "mock").not("finished_at", "is", null)
      .order("finished_at", { ascending: false }).limit(1).maybeSingle<{ grade: string | null }>(),
    // v8: faollik kalendari — so'nggi 12 hafta
    supabase.from("daily_usage").select("day, questions").eq("user_id", profile.id).gte("day", since).returns<{ day: string; questions: number }[]>(),
    loadLeague(supabase),
  ]);
  const [friends, code, wallet] = await Promise.all([
    friendsOf(profile.id).catch(() => []), friendCode(profile.id).catch(() => null), walletOf(profile.telegram_id).catch(() => null),
  ]);
  const coins = isWallet(wallet) ? wallet.coin : null;
  const perDay = new Map((usage ?? []).map((u) => [u.day, Number(u.questions)]));
  const today0 = Date.parse(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }));
  const heat = Array.from({ length: 84 }, (_, i) => perDay.get(new Date(today0 - (83 - i) * 86_400_000).toISOString().slice(0, 10)) ?? 0);
  // 25.10 Huquq oilasi: faol do'stlar (10+ javob) — bosqich sovg'alari 5 / 10
  const { count: active } = await createSupabaseAdmin().from("referral_rewards").select("id", { count: "exact", head: true })
    .eq("referrer", profile.id).eq("kind", "mock");
  // Yagona tizim: Profil ID + «Mening loyihalarim» (bazada person_projects bo'lmasa — kartochka chiqmaydi)
  const hub = process.env.YAGONA_ID === "1"
    ? (await createSupabaseAdmin().rpc("person_projects", { p_person: profile.id }).then((r) => r.data as Projects | null, () => null))
    : null;
  const act = active ?? 0, goal = act < 5 ? 5 : act < 10 ? 10 : 0;
  const sk = (skills ?? []) as { answered: number; correct: number }[];
  const answered = sk.reduce((a, x) => a + Number(x.answered), 0);
  const correctN = sk.reduce((a, x) => a + Number(x.correct), 0);
  const badgeKey = badgeCelebrationKey(mine ?? []);
  const fresh = badgeKey ? (allBadges ?? []).find((b) => `badge:${b.code}` === badgeKey) : null;
  const earned = new Set((mine ?? []).map((b) => b.badge_code));
  const sp = await searchParams;
  const status = TG_STATUS[String(sp.telegram ?? "")];
  const linking = sp.boglash === "1";
  const bot = env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME;

  return (
    <ProfilView social={<>
      {code && <FriendsCard friends={friends} inviteUrl={startAppLink(env().NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot", `f_${code}`)} />}
      <ShopCard coins={coins} />
    </>} hub={hub && <>
      {hub.profile_no != null && <ProfileId no={hub.profile_no} />}
      <Loyihalar rows={projectRows(hub, "aplus")} />
    </>} d={{
      name: profile.full_name, premium: Boolean(premium),
      frame: isWallet(wallet) && wallet.own.includes("fr_oltin"), heat, tier: league.kind === "fallback" ? 0 : league.tier, idText: hub?.profile_no != null ? profileCode(hub.profile_no) : null,
      premiumText: premium ? (until ? `${new Date(until as string).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long" })}gacha` : "guruh orqali") : "Bepul tarif",
      answered, accuracy: answered ? Math.round((correctN / answered) * 100) : null,
      bestStreak: Math.max(profile.streak_best ?? 0, profile.streak_days ?? 0),
      grade: mock?.grade ?? null, gradeNote: mock?.grade ? "kutilayotgan daraja · oxirgi sinov" : "sinov ishlang — daraja chiqadi",
      badges: (allBadges ?? []).map((b) => ({ code: b.code, title: b.title, description: b.description, earned: earned.has(b.code) })),
      settings: [
        { href: "/app/natijalar", icon: "redo", bg: "#FFEBD6", fg: "#C2530A", label: "Natijalar tarixi" },
        { href: "/app/reyting", icon: "trophy", bg: "#FFF4CC", fg: "#8F5A00", label: "Reyting" },
        { href: "/app/premium", icon: "star", bg: "#ECEBE9", fg: "#5B574F", label: "Tarif", value: premium ? "Premium" : "Bepul" },
        { href: profile.telegram_id ? "#telegram" : "/app/profil?boglash=1#telegram", icon: "send", bg: "#E2F6EC", fg: "#0A7549", label: "Telegram", value: profile.telegram_id ? "bog‘langan" : "bog‘lash" },
        { href: "/app/yordam", icon: "help", bg: "#EEF1F6", fg: "#656158", label: "Yordam" },
      ],
    }}>
    <div className="mt-6 space-y-6">
      {/* To'ldirilgan ma'lumot — ixcham karta; tahrirlash faqat bosilganda */}
      {profile.full_name && profile.goal && profile.region ? (
        <details id="tahrir" className="card group scroll-mt-20 p-0!">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4">
            <span className="min-w-0">
              <b className="block truncate text-[15px]">{profile.full_name}</b>
              <small className="text-mute">{GOAL_LABEL[profile.goal] ?? profile.goal} · {profile.region}</small>
            </span>
            <span className="shrink-0 text-sm font-bold text-navy group-open:hidden dark:text-gold-text">Tahrirlash</span>
          </summary>
          <div className="border-t border-line p-1"><ProfileForm profile={profile} /></div>
        </details>
      ) : (
        <ProfileForm profile={profile} />
      )}

      {/* Yangi nishon (7 kun ichida) — to'liq ekranli e'lon, bir marta (v6g/15) */}
      {fresh && <NewBadge id={badgeKey} code={fresh.code} title={fresh.title} description={fresh.description} earned={earned.size} total={allBadges?.length ?? 0} />}

      {/* Do‘stga −30%: Telegram kontaktlar oynasi va tayyor kartochka (inline rejimdagi bilan bir xil) */}
      <section className="card space-y-3 border-gold/60!">
        <div>
          <h2 className="font-bold">Do‘stga −30% sovg‘a qiling</h2>
          <p className="mt-1 text-sm text-mute">Do‘stingiz Premium’ga −30% chegirma oladi. U 10 ta savol yechsa — sizga +3 kun, Premium olsa — ikkalangizga +7 kun Premium.</p>
        </div>
        <div>
          <div className="flex justify-between text-sm font-semibold">
            <span>Faol do‘stlar: {act}{goal ? `/${goal}` : ""}</span>
            <span className="text-mute">{goal === 5 ? "📚 Elektron kitoblar" : goal === 10 ? "🎓 Sertifikat + kitob" : "🏅 Elchi"}</span>
          </div>
          {goal > 0 && (
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={act}>
              <div className="h-full rounded-full bg-gold" style={{ width: `${Math.round((100 * act) / goal)}%` }} />
            </div>
          )}
          {goal > 0 && <p className="mt-1 text-xs text-mute">Yana {goal - act} ta faol do‘st — sovg‘a sizniki. Faqat haqiqatan kerak bo‘lgan do‘stingizga ulashing 🤝</p>}
        </div>
        <ShareButton kind="dost" label="Do‘stni tanlash" className="btn-gold w-full" />
      </section>

      <form action={saveLeaderboardVisibility} className="card flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" name="visible" defaultChecked={profile.leaderboard_visible} className="accent-cyan-600" />
          Reytingda ko&apos;rinish (faqat ism va familiyaning bosh harfi)
        </label>
        <button className="btn-ghost px-3! py-2! text-sm!">Saqlash</button>
      </form>

      <LiteToggle />

      {status && (
        <p role="status" className={`rounded-xl px-4 py-3 text-sm font-semibold ${status.ok ? "bg-ok-soft text-ok" : "bg-no-soft text-no"}`}>{status.text}</p>
      )}
      {!profile.telegram_id && (
        <section id="telegram" className="card scroll-mt-20 space-y-2">
          <h2 className="font-bold">Telegram&apos;ni bog&apos;lang</h2>
          {linking && bot ? (
            <TelegramLogin bot={bot} authUrl={`${env().NEXT_PUBLIC_SITE_URL}/api/auth/telegram`} />
          ) : (
            <form action="/api/auth/telegram/boglash" method="post">
              <p className="mb-3 text-sm text-mute">Kunlik test, eslatmalar va natijalar botga keladi.</p>
              <button className="btn-ghost" disabled={!bot}>Telegram&apos;ni bog&apos;lash</button>
            </form>
          )}
        </section>
      )}
      {profile.telegram_id && !profile.bot_enabled && bot && (
        <a href={`https://t.me/${bot}?start=app`} target="_blank" rel="noreferrer" className="card block bg-amber-soft! text-sm">
          Eslatma va natijalar kelishi uchun botni oching va <b>Start</b> bosing → <b>@{bot}</b>
        </a>
      )}

      <form action="/auth/chiqish" method="post" className="text-center lg:hidden">
        <button className="text-sm text-mute hover:text-no">Hisobdan chiqish</button>
      </form>
    </div>
    </ProfilView>
  );
}
