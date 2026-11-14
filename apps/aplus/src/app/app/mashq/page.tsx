import { ChevronRight } from "lucide-react";
import { topicQuestionCounts } from "@/lib/cached";
import type { Metadata } from "next";
import { Notice } from "@/components/ui";
import { DAILY_TARGET } from "@/lib/plan";
import { PrepList } from "./prep-list";
import { TayView, type TayData } from "./tay-view";
import { requireUser } from "@/lib/auth";
import { startPractice } from "./actions";
import { LastChoice } from "./last-choice";
import { choiceAttr } from "@/lib/miniapp";

export const metadata: Metadata = { title: "Mashq" };

type Topic = { id: number; parent_id: number | null; slug: string; title: string; sort: number; document_id: number | null };
type Doc = { id: number; number: number; priority: "A" | "B" | "C" | null };

const ERRORS: Record<string, string> = {
  bosh: "Bu mavzu bo'yicha hozircha savol yo'q.",
  mavzu: "Mavzu topilmadi.",
  server: "Mashqni boshlab bo'lmadi. Qayta urinib ko'ring.",
  blits: "Bugungi bepul blits ishlatildi. Premium bilan — cheksiz.",
};

const PRIORITY_HINT: Record<string, string> = { A: "Imtihonda ko'p uchraydi", B: "O'rtacha uchraydi", C: "Kamroq uchraydi" };

export default async function PracticeCatalog({ searchParams }: PageProps<"/app/mashq">) {
  const { supabase, profile, userId } = await requireUser();
  const sp = await searchParams;

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
  const dayStart = new Date(`${today}T00:00:00+05:00`).toISOString();
  const [{ data: topics }, { data: docs }, { data: counts }, { data: progress }, { data: skills }, { data: premium }, { data: due }, { data: usage }, { data: daily }, { count: blitzToday }] = await Promise.all([
    supabase.from("topics").select("id, parent_id, slug, title, sort, document_id").order("sort").returns<Topic[]>(),
    supabase.from("documents").select("id, number, priority").returns<Doc[]>(),
    topicQuestionCounts().then((data) => ({ data })),
    supabase.rpc("my_topic_progress"),
    supabase.rpc("my_skills"),
    supabase.rpc("is_premium"),
    supabase.rpc("my_review_due"),
    supabase.from("daily_usage").select("questions, day").eq("user_id", userId).eq("day", today).maybeSingle<{ questions: number }>(),
    supabase.from("attempts").select("finished_at, correct_count, question_ids").eq("user_id", userId).eq("mode", "daily").gte("started_at", dayStart)
      .order("started_at", { ascending: false }).limit(1).maybeSingle<{ finished_at: string | null; correct_count: number | null; question_ids: number[] }>(),
    supabase.from("attempts").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("label", "blitz").gte("started_at", dayStart),
  ]);
  const usedToday = usage?.questions ?? 0;
  const target = premium ? DAILY_TARGET.premium : DAILY_TARGET.free;
  const dailyResult = daily?.finished_at ? `${daily.correct_count ?? 0}/${daily.question_ids.length}` : null;
  const blitzLeft = premium ? null : (blitzToday ?? 0) > 0 ? 0 : 1;
  const skillRows = ((skills ?? []) as { unit: string; title: string; level: number; answered: number; correct: number }[]).filter((s) => s.answered > 0);
  const countRows = (counts ?? []) as { topic_id: number; total: number }[];
  const progressRows = (progress ?? []) as { topic_id: number; answered: number; correct: number }[];

  const all = topics ?? [];
  const docById = new Map((docs ?? []).map((d) => [d.id, d]));
  const total = new Map(countRows.map((c) => [c.topic_id, Number(c.total)]));
  const prog = new Map(progressRows.map((p) => [p.topic_id, { answered: Number(p.answered), correct: Number(p.correct) }]));
  const children = (id: number) => all.filter((t) => t.parent_id === id);
  // Ota mavzu uchun — o'zi va ichidagilar yig'indisi
  const sum = (t: Topic): { total: number; answered: number; correct: number } =>
    [t, ...children(t.id)].reduce(
      (acc, x) => {
        if (x.id !== t.id) {
          const s = sum(x);
          return { total: acc.total + s.total, answered: acc.answered + s.answered, correct: acc.correct + s.correct };
        }
        const p = prog.get(x.id);
        return { total: acc.total + (total.get(x.id) ?? 0), answered: acc.answered + (p?.answered ?? 0), correct: acc.correct + (p?.correct ?? 0) };
      },
      { total: 0, answered: 0, correct: 0 },
    );

  const roots = all.filter((t) => t.parent_id == null && sum(t).total > 0);
  const modules = roots.filter((t) => t.slug.startsWith("modul-"));
  const textbooks = roots.filter((t) => t.slug.startsWith("darslik-"));
  const error = ERRORS[String(sp.xato ?? "")];

  // v6g: zaif mavzular (eng past 3 ta) va joriy bo'lim yo'li — eng ko'p ishlangan, hali tugamagan bo'lim
  const weak = skillRows.filter((s) => s.answered >= 3).sort((a, b) => a.correct / a.answered - b.correct / b.answered).slice(0, 3)
    .map((s) => ({ title: s.title, pct: Math.round((s.correct / s.answered) * 100) }));
  const unitRoot = pickUnit([...modules, ...textbooks], children, total, sum);

  return (
    <div className="mx-auto max-w-lg">
      {error && <Notice tone="error">{error}</Notice>}
      <TayView d={{ reviewDue: Number(due ?? 0), weak, unit: unitRoot, premiumLock: !premium && (unitRoot?.index ?? 1) > 1 }}>
      <div className="mt-4 space-y-4">
        <LastChoice />
        <PrepList s={{ diagnosticDone: Boolean(profile.diagnostic_at), reviewDue: Number(due ?? 0), dailyResult, blitzLeft }} />
        <p className="text-center text-[15px] font-bold text-mute">Bugun {usedToday}/{target} savol{premium ? "" : " · Premium bilan cheksiz"}</p>
      </div>

      {!roots.length && <div className="card text-mute">Savollar bazasi hali yuklanmagan.</div>}

      {roots.length > 0 && (
        <details id="mavzular" className="group mt-6 scroll-mt-20" open={Boolean(sp.mavzular)}>
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-navy dark:text-gold-text">
            <ChevronRight size={16} className="transition-transform group-open:rotate-90" aria-hidden />
            Mavzuni o&apos;zim tanlayman
          </summary>
          <div className="mt-5 space-y-8">
            {modules.length > 0 && (
              <section className="space-y-3">
                <p className="eyebrow">Qonunchilik hujjatlari</p>
                {modules.map((m) => (
                  <Group key={m.id} topic={m} stats={sum(m)}>
                    {children(m.id)
                      .filter((d) => (total.get(d.id) ?? 0) > 0)
                      .map((d) => {
                        const doc = d.document_id ? docById.get(d.document_id) : undefined;
                        return <Row key={d.id} topic={d} stats={sum(d)} number={doc?.number} priority={doc?.priority ?? null} />;
                      })}
                  </Group>
                ))}
              </section>
            )}
            {textbooks.length > 0 && (
              <section className="space-y-3">
                <p className="eyebrow">Darsliklar</p>
                {textbooks.map((tb) => (
                  <Group key={tb.id} topic={tb} stats={sum(tb)}>
                    {children(tb.id).filter((c) => (total.get(c.id) ?? 0) > 0).map((c) => (
                      <Row key={c.id} topic={c} stats={sum(c)} />
                    ))}
                  </Group>
                ))}
              </section>
            )}
          </div>
        </details>
      )}
      </TayView>
    </div>
  );
}

function StartButton({ slug, title, label, primary }: { slug: string; title: string; label: string; primary?: boolean }) {
  return (
    <form action={startPractice} data-choice={choiceAttr({ k: "topic", slug, title })}>
      <input type="hidden" name="slug" value={slug} />
      <button className={primary ? "btn-primary px-4! py-2.5! text-sm!" : "btn-ghost px-3.5! py-2! text-sm!"}>{label}</button>
    </form>
  );
}

function Meter({ stats }: { stats: { total: number; answered: number; correct: number } }) {
  const acc = stats.answered ? Math.round((stats.correct / stats.answered) * 100) : null;
  const covered = Math.min(100, Math.round((stats.answered / Math.max(stats.total, 1)) * 100));
  return (
    <div className="mt-1.5 flex items-center gap-2 text-xs text-mute">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full bg-gold" style={{ width: `${covered}%` }} />
      </div>
      <span>
        {stats.total} savol
        {acc != null && (
          <> · <b className={acc >= 70 ? "text-ok" : acc >= 50 ? "text-amber" : "text-no"}>{acc}%</b> to&apos;g&apos;ri</>
        )}
      </span>
    </div>
  );
}

function Group({ topic, stats, children }: { topic: Topic; stats: { total: number; answered: number; correct: number }; children: React.ReactNode }) {
  return (
    <details className="group/g card p-0!" data-topic={topic.slug}>
      <summary className="flex cursor-pointer list-none items-center gap-3 p-5">
        <ChevronRight size={18} className="shrink-0 text-mute transition-transform group-open/g:rotate-90" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{topic.title}</p>
          <Meter stats={stats} />
        </div>
        <StartButton slug={topic.slug} title={topic.title} label="Aralash" primary />
      </summary>
      <ul className="divide-y divide-line border-t border-line">{children}</ul>
    </details>
  );
}

function Row({ topic, stats, number, priority }: {
  topic: Topic; stats: { total: number; answered: number; correct: number }; number?: number; priority?: "A" | "B" | "C" | null;
}) {
  return (
    <li className="flex items-center gap-3 px-5 py-3.5" data-topic={topic.slug}>
      {number != null && <span className="w-8 shrink-0 text-sm font-semibold text-mute tabular-nums">№{number}</span>}
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug">
          {topic.title}
          {priority === "A" && <span className="ml-2 align-middle text-[11px] font-medium text-gold-text">{PRIORITY_HINT.A.toLowerCase()}</span>}
        </p>
        <Meter stats={stats} />
      </div>
      <StartButton slug={topic.slug} title={topic.title} label="Boshlash" />
    </li>
  );
}

type Stats = { total: number; answered: number; correct: number };
/** Joriy bo'lim: ishlangan, lekin tugamagan eng faol bo'lim (bo'lmasa — birinchisi); mavzu «bajarildi» — 60% savol (≤ 20) ishlangan va 70% to'g'ri */
function pickUnit(roots: Topic[], children: (id: number) => Topic[], total: Map<number, number>, sum: (t: Topic) => Stats): TayData["unit"] {
  const done = (s: Stats) => s.total > 0 && s.answered >= Math.min(20, s.total * 0.6) && s.correct / Math.max(1, s.answered) >= 0.7;
  const scored = roots.map((r, i) => {
    const kids = children(r.id).filter((c) => (total.get(c.id) ?? 0) > 0);
    const st = kids.map((k) => done(sum(k)));
    return { r, i, kids, st, activity: sum(r).answered, finished: kids.length > 0 && st.every(Boolean) };
  }).filter((x) => x.kids.length > 0);
  const pick = scored.filter((x) => !x.finished).sort((a, b) => b.activity - a.activity || a.i - b.i)[0] ?? scored[0];
  if (!pick) return null;
  const firstOpen = pick.st.findIndex((x) => !x);
  const nodes = pick.kids.slice(0, 6).map((k, i) => ({
    title: k.title, slug: k.slug,
    state: (pick.st[i] ? "done" : i === firstOpen ? "cur" : "lock") as "done" | "cur" | "lock",
  }));
  return { title: pick.r.title, index: pick.i + 1, done: pick.st.filter(Boolean).length, total: pick.kids.length, nodes };
}
