// Tayyorlov (v8): ma'lumot — mavzular va progress, zaif mavzular, kunlik test/blits holati, sinov variantlari.
import type { Metadata } from "next";
import { topicQuestionCounts } from "@/lib/cached";
import { DAILY_TARGET } from "@/lib/plan";
import { practiceCap } from "@/lib/practice";
import { requireUser } from "@/lib/auth";
import { TayView } from "./tay-view";

export const metadata: Metadata = { title: "Mashq" };

type Topic = { id: number; parent_id: number | null; slug: string; title: string; sort: number; document_id: number | null };

const ERRORS: Record<string, string> = {
  bosh: "Bu mavzu bo'yicha hozircha savol yo'q.",
  mavzu: "Mavzu topilmadi.",
  server: "Mashqni boshlab bo'lmadi. Qayta urinib ko'ring.",
  blits: "Bugungi bepul blits ishlatildi. Premium bilan — cheksiz.",
};

// 16.11 (egasi 2d): bezak ranglari neytral — rang faqat holat uchun (to'g'ri yashil, xato qizil)
const COLORS = ["#1B1A17", "#4A4740", "#6A655B", "#8E887D", "#3F3C36", "#5A564E", "#2B2925", "#7A756B"];
const EMOJI = ["🇺🇿", "📜", "👪", "⚖️", "🏛️", "📘", "📗", "📙"];

export default async function PracticeCatalog({ searchParams }: PageProps<"/app/mashq">) {
  const { supabase, profile, userId } = await requireUser();
  const sp = await searchParams;

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
  const dayStart = new Date(`${today}T00:00:00+05:00`).toISOString();
  const [{ data: topics }, { data: counts }, { data: progress }, { data: skills }, { data: premium }, { data: due }, { data: usage }, { data: daily }, { count: blitzToday }, { data: variants }, { data: mocks }, { data: unlocks }] = await Promise.all([
    supabase.from("topics").select("id, parent_id, slug, title, sort, document_id").order("sort").returns<Topic[]>(),
    topicQuestionCounts().then((data) => ({ data })),
    supabase.rpc("my_topic_progress"),
    supabase.rpc("my_skills"),
    supabase.rpc("is_premium"),
    supabase.rpc("my_review_due"),
    supabase.from("daily_usage").select("questions, day").eq("user_id", userId).eq("day", today).maybeSingle<{ questions: number }>(),
    supabase.from("attempts").select("finished_at, correct_count, question_ids").eq("user_id", userId).eq("mode", "daily").gte("started_at", dayStart)
      .order("started_at", { ascending: false }).limit(1).maybeSingle<{ finished_at: string | null; correct_count: number | null; question_ids: number[] }>(),
    supabase.from("attempts").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("label", "blitz").gte("started_at", dayStart),
    supabase.from("mock_variants").select("number, is_free").order("number").returns<{ number: number; is_free: boolean }[]>(),
    supabase.from("attempts").select("grade, mock_variants(number)").eq("user_id", userId).eq("mode", "mock").not("finished_at", "is", null)
      .order("finished_at", { ascending: false }).limit(100).returns<{ grade: string | null; mock_variants: { number: number } | null }[]>(),
    supabase.from("variant_unlocks").select("number").eq("user_id", userId).returns<{ number: number }[]>(),
  ]);
  const unlocked = new Set((unlocks ?? []).map((u) => u.number));
  const isPrem = Boolean(premium);
  const total = new Map(((counts ?? []) as { topic_id: number; total: number }[]).map((c) => [c.topic_id, Number(c.total)]));
  const prog = new Map(((progress ?? []) as { topic_id: number; answered: number; correct: number }[]).map((p) => [p.topic_id, { answered: Number(p.answered), correct: Number(p.correct) }]));
  const all = topics ?? [];
  const children = (id: number) => all.filter((t) => t.parent_id === id);
  // Ota mavzu — o'zi va ichidagilar yig'indisi
  const sum = (t: Topic): { total: number; answered: number; correct: number } =>
    [t, ...children(t.id)].reduce((acc, x) => {
      if (x.id !== t.id) { const s = sum(x); return { total: acc.total + s.total, answered: acc.answered + s.answered, correct: acc.correct + s.correct }; }
      const p = prog.get(x.id);
      return { total: acc.total + (total.get(x.id) ?? 0), answered: acc.answered + (p?.answered ?? 0), correct: acc.correct + (p?.correct ?? 0) };
    }, { total: 0, answered: 0, correct: 0 });

  const roots = all.filter((t) => t.parent_id == null && sum(t).total > 0);
  const ordered = [...roots.filter((t) => t.slug.startsWith("modul-")), ...roots.filter((t) => t.slug.startsWith("darslik-"))];
  const modules = ordered.map((r, i) => ({
    title: r.title.replace(/^\d+-modul\.\s*/, ""),
    color: COLORS[i % COLORS.length],
    emoji: EMOJI[i % EMOJI.length],
    topics: children(r.id).filter((c) => (total.get(c.id) ?? 0) > 0).map((c) => ({ slug: c.slug, title: c.title, ...sum(c) })),
  })).filter((m) => m.topics.length > 0);

  const skillRows = ((skills ?? []) as { title: string; answered: number; correct: number }[]).filter((s) => s.answered >= 3);
  const weak = skillRows.sort((a, b) => a.correct / a.answered - b.correct / b.answered).slice(0, 3)
    .map((s) => ({ slug: null, title: s.title, pct: Math.round((s.correct / s.answered) * 100) }));
  const solved = new Set((mocks ?? []).map((m) => m.mock_variants?.number).filter((n): n is number => n != null));
  const usedToday = usage?.questions ?? 0;
  const cap = practiceCap(isPrem);

  return (
    <div className="mx-auto max-w-lg">
      <TayView d={{
        premium: isPrem,
        limit: cap,
        planText: isPrem ? `Premium: bir martada ${cap} tagacha savol.` : `Bepul: bir martada ${cap} tagacha, kuniga ${DAILY_TARGET.free} savol.`,
        today: usedToday,
        target: String(isPrem ? DAILY_TARGET.premium : DAILY_TARGET.free),
        modules,
        weak,
        reviewDue: Number(due ?? 0),
        diagnosticDone: Boolean(profile.diagnostic_at),
        grade: mocks?.[0]?.grade ?? null,
        dailyResult: daily?.finished_at ? `${daily.correct_count ?? 0}/${daily.question_ids.length}` : null,
        blitzLeft: isPrem ? null : (blitzToday ?? 0) > 0 ? 0 : 1,
        variants: (variants ?? []).map((v) => ({ number: v.number, solved: solved.has(v.number), locked: !isPrem && !v.is_free && !unlocked.has(v.number) })),
        dots: modules.flatMap((m) => m.topics.map((t) => (t.answered ? Math.round((t.correct / t.answered) * 100) : null))),
        notice: ERRORS[String(sp.xato ?? "")] ?? null,
      }} />
    </div>
  );
}
