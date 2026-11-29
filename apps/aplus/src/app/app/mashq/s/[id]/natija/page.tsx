import type { Metadata } from "next";
import Link from "next/link";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { ReviewList, type ReviewAnswer } from "@/components/question/review-list";
import { requireUser } from "@/lib/auth";
import { isPracticeMode, scriptOf } from "@/lib/practice";
import { RefNudge } from "@/components/mini-app/ref-nudge";
import { fmtDuration, NatijaView } from "./view";

export const metadata: Metadata = { title: "Natija" };

const MODE_TITLE: Record<string, string> = { review: "Takrorlash", daily: "Kunlik test", practice: "Mashq", assignment: "Vazifa" };

import { ChannelCard } from "@/components/v7/channel";
import { PremiumNudge } from "@/components/v7/premium-nudge";
import { channelStatus } from "@/lib/channel-gate";
import { Ico } from "@/components/ico";

export default async function PracticeResult({ params, searchParams }: PageProps<"/app/mashq/s/[id]/natija">) {
  const sp = await searchParams;
  const trialStarted = sp.sinov === "1";   // 09.10: diagnostikadan keyin avto-sinov boshlandi
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase, profile } = await requireUser();

  // Egalik RLS orqali tekshiriladi; javoblar faqat yakunlangan urinish uchun ochiladi
  const { data: attempt } = await supabase
    .from("attempts")
    .select("id, mode, label, topic_id, question_ids, started_at, finished_at, correct_count, raw_score")
    .eq("id", id)
    .eq("user_id", profile.id)
    .maybeSingle<{ id: string; mode: string; label: string | null; topic_id: number | null; question_ids: number[]; started_at: string | null; finished_at: string | null; correct_count: number; raw_score: number }>();
  if (!attempt) notFound();
  if (attempt.mode === "mock") redirect(`/app/imtihon/${id}/natija`);
  if (!isPracticeMode(attempt.mode)) redirect("/app/musobaqa"); // musobaqa — faqat o'z sahifasida (javoblar tugagach)
  if (!attempt.finished_at) redirect(`/app/mashq/s/${id}`);

  const ids = attempt.question_ids.map(Number);
  const [{ data: answers }, { data: topic }, { data: premium }, { data: qtopics }] = await Promise.all([
    supabase.from("attempt_answers").select("question_id, response, is_correct").eq("attempt_id", id).returns<ReviewAnswer[]>(),
    attempt.topic_id
      ? supabase.from("topics").select("slug, title").eq("id", attempt.topic_id).maybeSingle<{ slug: string; title: string }>()
      : Promise.resolve({ data: null }),
    supabase.rpc("is_premium"),
    // v6g «Mavzular bo'yicha»: savol → mavzu
    supabase.from("questions").select("id, topic_id").in("id", ids).returns<{ id: number; topic_id: number | null }[]>(),
  ]);
  const topicIds = [...new Set((qtopics ?? []).map((q) => q.topic_id).filter((t): t is number => t != null))];
  const { data: tnames } = topicIds.length
    ? await supabase.from("topics").select("id, title").in("id", topicIds).returns<{ id: number; title: string }[]>()
    : { data: [] as { id: number; title: string }[] };

  // v8: duel urinishi — duel sahifasiga havola
  const duelId = attempt.label === "duel"
    ? (await createSupabaseAdmin().from("duels").select("id").or(`c_attempt.eq.${id},o_attempt.eq.${id}`).maybeSingle<{ id: string }>()).data?.id ?? null
    : null;
  const ch = premium ? null : await channelStatus(profile.id, profile.telegram_id).catch(() => null);
  const total = ids.length;
  const correct = attempt.correct_count ?? 0;
  const pct = Math.round(Number(attempt.raw_score ?? 0));

  const name = new Map((tnames ?? []).map((t) => [Number(t.id), t.title]));
  const okById = new Map((answers ?? []).map((x) => [Number(x.question_id), Boolean(x.is_correct)]));
  const byTopic = new Map<string, { ok: number; n: number }>();
  for (const q of qtopics ?? []) {
    const t = (q.topic_id != null && name.get(Number(q.topic_id))) || "Boshqa";
    const cur = byTopic.get(t) ?? { ok: 0, n: 0 };
    byTopic.set(t, { ok: cur.ok + (okById.get(Number(q.id)) ? 1 : 0), n: cur.n + 1 });
  }
  const topics = [...byTopic.entries()].map(([title, v]) => ({ title, ...v })).sort((x, y) => y.n - x.n).slice(0, 5);

  return (
    <NatijaView d={{
      firstName: profile.full_name.split(" ")[0] || "", title: topic?.title ?? MODE_TITLE[attempt.mode] ?? "Mashq",
      pct, correct, total, duration: fmtDuration(attempt.started_at, attempt.finished_at), topics, topicSlug: topic?.slug ?? null, mode: attempt.mode,
      lenta: ids.map((q) => (okById.has(q) ? okById.get(q)! : null)),
      coins: Math.min(correct, Math.max(0, Number(sp.tanga) || 0)),
    }}>
    <div className="mt-6 space-y-5">
      {trialStarted && attempt.label === "diagnostic" && (
        <section className="rounded-[20px] border border-gold/60 bg-gold-soft p-4">
          <p className="font-extrabold text-navy "><Ico e="🎁" /> Sizga 3 kun Premium ochildi</p>
          <p className="mt-1 text-sm text-mute">Zaif mavzularingiz aniqlandi. 3 kun davomida cheksiz aqlli mashq, barcha 10 variant va blits — bepul.</p>
          <Link href="/app/mashq" className="btn-gold mt-3 w-full">Aqlli mashqni boshlash</Link>
        </section>
      )}

      {!premium && pct >= 70 && <PremiumNudge kind="good" delay={2500} />}
      {ch && !ch.member && <ChannelCard member={false} sub="Kazus va testlar · +3 kun Premium" />}
      {attempt.label === "diagnostic" && <RefNudge kind="diag" refId={attempt.id} label="Natijamni do‘stlarga yuborish" />}

      {!premium && (attempt.mode === "daily" || attempt.label === "diagnostic") && (
        <Link href="/app/premium" className="block rounded-[20px] border border-gold/60 bg-gold-soft p-4 transition hover:shadow-md">
          <p className="font-extrabold text-navy ">{attempt.label === "diagnostic"
            ? `Diagnostika: ${total - correct} ta xato — imtihongacha shaxsiy reja Premium’da`
            : correct < total ? `${total - correct} ta xato — zaif mavzularni Premium bilan yoping` : "Zo‘r natija — Premium bilan cheksiz davom eting"}</p>
          <p className="mt-1 text-sm text-mute">Cheksiz aqlli mashq, barcha 10 variant va blits.</p>
          <p className="mt-2 text-sm font-extrabold text-navy ">Doyse Premium →</p>
        </Link>
      )}

      {duelId && <Link href={`/app/duel/${duelId}`} className="btn-gold w-full"><Ico e="⚔️" /> Duel natijasi</Link>}
      <h2 className="text-lg font-bold tracking-tight">Savollar tahlili</h2>
      <ReviewList ids={ids} answers={answers ?? []} script={scriptOf(profile)} />
    </div>
    </NatijaView>
  );
}
