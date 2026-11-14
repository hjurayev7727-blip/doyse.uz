import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { GradeBadge, PageHeader, SectionTitle, Stat } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { effectiveStreak } from "@/lib/dates";
import { BadgeIcon } from "@/components/icons";

export const metadata: Metadata = { title: "Natijalar" };

type Mock = { id: string; finished_at: string; scaled_score: number; grade: string | null; mock_variants: { number: number } | null };
type Skill = { unit: string; title: string; level: number; answered: number; correct: number };
type Badge = { earned_at: string; badges: { code: string; title: string; description: string } | null };

const GRADE_LINES = [
  { min: 70, label: "A+" },
  { min: 60, label: "B+" },
  { min: 46, label: "C" },
];

export default async function Results() {
  const { supabase, profile, userId } = await requireUser();
  const [{ data: mocks }, { data: skills }, { data: badges }, { data: due }, { count: answered }] = await Promise.all([
    supabase
      .from("attempts")
      .select("id, finished_at, scaled_score, grade, mock_variants(number)")
      .eq("user_id", userId)
      .eq("mode", "mock")
      .not("finished_at", "is", null)
      .order("finished_at", { ascending: true })
      .limit(40)
      .returns<Mock[]>(),
    supabase.rpc("my_skills"),
    supabase.from("user_badges").select("earned_at, badges(code, title, description)").eq("user_id", userId).order("earned_at", { ascending: false }).returns<Badge[]>(),
    supabase.rpc("my_review_due"),
    supabase.from("attempt_answers").select("attempt_id, attempts!inner(user_id)", { count: "exact", head: true }).eq("attempts.user_id", userId),
  ]);

  const history = mocks ?? [];
  const skillRows = ((skills ?? []) as Skill[]).filter((s) => s.answered > 0);
  const best = history.reduce<Mock | null>((b, m) => (!b || Number(m.scaled_score) > Number(b.scaled_score) ? m : b), null);
  const last = history.at(-1) ?? null;
  const fmt = (s: string) => new Date(s).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "short" });

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Natijalar" title="Tayyorgarlik holati">
        Sinovlar dinamikasi, mavzular bo&apos;yicha darajangiz va yutuqlaringiz.
      </PageHeader>

      <Link href="/app/natijalar/haftalik" className="card flex items-center justify-between gap-3 font-bold">
        <span><span className="block text-lg">📊 Haftalik tahlil</span><span className="text-[15px] font-semibold text-mute">Zaif mavzular, taxminiy ball va 7 kunlik reja</span></span>
        <ArrowRight size={20} aria-hidden />
      </Link>

      <section className="grid gap-3 sm:grid-cols-4">
        <Stat label="Oxirgi sinov" value={last ? <span className="inline-flex items-center gap-3"><GradeBadge grade={last.grade} />{Number(last.scaled_score)}</span> : "—"} hint="75 ballik shkala" />
        <Stat label="Eng yaxshi" value={best ? Number(best.scaled_score) : "—"} hint={best ? `${best.grade ?? "daraja yo'q"} · ${fmt(best.finished_at)}` : "hali sinov yo'q"} />
        <Stat label="Javoblar" value={answered ?? 0} hint={`takrorlashda: ${Number(due ?? 0)}`} />
        <Stat label="Ketma-ket" value={`${effectiveStreak(profile.streak_days, profile.last_active_on)} kun`} hint={`eng uzuni: ${profile.streak_best}`} />
      </section>

      <section className="card">
        <SectionTitle action={<Link href="/app/imtihon" className="text-sm font-semibold text-navy dark:text-gold-text">Sinovlar →</Link>}>Sinov natijalari</SectionTitle>
        {history.length === 0 ? (
          <p className="text-sm text-mute">Birinchi sinovni yeching — natijalar shu yerda chiziladi.</p>
        ) : (
          <div className="relative mt-2 h-48">
            {GRADE_LINES.map((g) => (
              <div key={g.label} className="absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: `${(g.min / 75) * 100}%` }}>
                <span className="absolute -top-2.5 right-0 bg-card pl-1 text-[11px] font-semibold text-mute">{g.label} · {g.min}</span>
              </div>
            ))}
            <ol className="absolute inset-0 flex items-end gap-1.5 pr-14">
              {history.map((m) => (
                <li key={m.id} className="flex h-full flex-1 flex-col justify-end">
                  <Link href={`/app/imtihon/${m.id}/natija`} title={`${m.mock_variants ? `${m.mock_variants.number}-variant` : "Tasodifiy"} · ${Number(m.scaled_score)} · ${fmt(m.finished_at)}`}
                    className={`block rounded-t-md transition hover:brightness-110 ${Number(m.scaled_score) >= 60 ? "bg-navy dark:bg-gold" : Number(m.scaled_score) >= 46 ? "bg-gold" : "bg-no/70"}`}
                    style={{ height: `${Math.max(3, (Number(m.scaled_score) / 75) * 100)}%` }} />
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      <section>
        <SectionTitle action={<Link href="/app/mashq" className="text-sm font-semibold text-navy dark:text-gold-text">Aqlli mashq →</Link>}>Mavzular bo&apos;yicha</SectionTitle>
        {skillRows.length === 0 ? (
          <p className="card text-sm text-mute">Diagnostika yoki aqlli mashqdan keyin darajalaringiz ko&apos;rinadi.</p>
        ) : (
          <ul className="card divide-y divide-line p-0!">
            {skillRows.map((s) => {
              const acc = Math.round((s.correct / s.answered) * 100);
              return (
                <li key={s.unit} className="flex items-center gap-4 px-5 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{s.title}</span>
                    <span className="mt-1 block h-1.5 max-w-xs overflow-hidden rounded-full bg-line">
                      <span className={`block h-full rounded-full ${acc >= 70 ? "bg-navy dark:bg-gold" : acc >= 50 ? "bg-gold" : "bg-no"}`} style={{ width: `${acc}%` }} />
                    </span>
                  </span>
                  <span className="w-24 text-right text-sm tabular-nums text-mute">{acc}% · {s.answered}</span>
                  <span className="flex gap-1" aria-label={`Daraja ${s.level} / 3`}>
                    {[1, 2, 3].map((l) => <span key={l} className={`h-2 w-5 rounded-full ${l <= s.level ? "bg-gold" : "bg-line"}`} />)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <SectionTitle>Yutuqlar</SectionTitle>
        {(badges ?? []).length === 0 ? (
          <p className="card text-sm text-mute">Birinchi testni yakunlang — birinchi yutuq sizniki.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {badges!.filter((b) => b.badges).map((b) => (
              <li key={b.badges!.code} className="card flex items-start gap-3 p-4!">
                <BadgeIcon code={b.badges!.code} className="mt-0.5 shrink-0 text-gold-text" />
                <span>
                  <span className="block font-semibold">{b.badges!.title}</span>
                  <span className="text-sm text-mute">{b.badges!.description}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/app/reyting" className="card flex items-center justify-between hover:border-gold">
          <span><span className="eyebrow">Reyting</span><span className="block font-display text-lg font-bold text-navy dark:text-ink">Haftalik va oylik reyting</span></span>
          <ArrowRight size={18} className="text-mute" aria-hidden />
        </Link>
        <Link href="/app/takrorlash" className="card flex items-center justify-between hover:border-gold">
          <span><span className="eyebrow">Xatolar</span><span className="block font-display text-lg font-bold text-navy dark:text-ink">Takrorlash navbati</span></span>
          <ArrowRight size={18} className="text-mute" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
