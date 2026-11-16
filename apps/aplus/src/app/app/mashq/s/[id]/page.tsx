import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { aiEnabled } from "@/lib/ai-server";
import { requireUser } from "@/lib/auth";
import { isPracticeMode, localizeQuestion, QUESTION_COLUMNS, scriptOf } from "@/lib/practice";
import type { ClientQuestion } from "@/lib/questions";
import { PracticeRunner } from "./runner";
import { needsChannelGate } from "@/lib/channel-gate";

export const metadata: Metadata = { title: "Mashq" };
// "AI'dan so'rash" server action'i uchun
export const maxDuration = 60;

const MODE_TITLE: Record<string, string> = { review: "Takrorlash", daily: "Kunlik test", practice: "Mashq", assignment: "Vazifa" };

export default async function PracticeSession({ params }: PageProps<"/app/mashq/s/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase, profile } = await requireUser();

  // RLS: faqat o'z urinishi ko'rinadi
  const { data: attempt } = await supabase
    .from("attempts")
    .select("id, mode, label, topic_id, question_ids, finished_at, user_id")
    .eq("id", id)
    .eq("user_id", profile.id)
    .maybeSingle<{ id: string; mode: string; label: string | null; topic_id: number | null; question_ids: number[]; finished_at: string | null }>();
  if (!attempt) notFound();
  if (attempt.mode === "mock") redirect(`/app/imtihon/${id}`);
  if (!isPracticeMode(attempt.mode)) redirect("/app/musobaqa"); // musobaqa — faqat o'z sahifasida (javoblar tugagach)
  if (attempt.finished_at) redirect(`/app/mashq/s/${id}/natija`);

  const ids = attempt.question_ids.map(Number);
  const [{ data: rows }, { data: answered }, { data: topic }, { data: premium }] = await Promise.all([
    supabase.from("questions").select(QUESTION_COLUMNS).in("id", ids).returns<ClientQuestion[]>(),
    supabase.from("attempt_answers").select("question_id").eq("attempt_id", id).returns<{ question_id: number }[]>(),
    attempt.topic_id
      ? supabase.from("topics").select("title").eq("id", attempt.topic_id).maybeSingle<{ title: string }>()
      : Promise.resolve({ data: null }),
    supabase.rpc("is_premium"),
  ]);

  // v7: kanal darvozasi — mashq/takrorlash/kunlik (diagnostika va ustoz vazifasida yo'q)
  const channelGate = attempt.label !== "diagnostic" && attempt.mode !== "assignment"
    ? await needsChannelGate(profile.id, profile.telegram_id, Boolean(premium)).catch(() => false)
    : false;
  const byId = new Map((rows ?? []).map((q) => [Number(q.id), q]));
  const script = scriptOf(profile);
  const questions = ids.flatMap((qid) => {
    const q = byId.get(qid);
    return q ? [localizeQuestion({ ...q, id: Number(q.id) }, script)] : [];
  });
  if (!questions.length) notFound();

  return (
    <PracticeRunner
      attemptId={attempt.id}
      mode={attempt.mode}
      secondsPerQuestion={attempt.label === "blitz" && !attempt.finished_at ? 30 : undefined}
      topicTitle={attempt.label === "blitz" ? "Blits" : attempt.label === "diagnostic" ? "Diagnostika" : attempt.label === "smart" ? `Aqlli mashq${topic?.title ? ` · ${topic.title}` : ""}` : (topic?.title ?? MODE_TITLE[attempt.mode] ?? "Mashq")}
      questions={questions}
      answeredIds={(answered ?? []).map((a) => Number(a.question_id))}
      premium={Boolean(premium)}
      aiEnabled={aiEnabled()}
      channelGate={channelGate}
      noJokers={attempt.label === "duel"}
    />
  );
}
