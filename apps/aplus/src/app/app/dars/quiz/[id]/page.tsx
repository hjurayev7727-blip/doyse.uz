import { Check, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { quizRanking } from "@/lib/dars";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { darsGroupIds } from "@/lib/dars-roles";
import { RankCard } from "../../v2/ui";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "Jonli quiz" };

type Poll = { poll_id: string; idx: number; correct: number; question: string | null; options: string[] | null; explanation: string | null };

/** Telegram guruhidagi jonli quiz: natija, top-10, savollarni ko'rib chiqish */
export default async function LiveQuiz({ params }: { params: Promise<{ id: string }> }) {
  const id = z.coerce.number().int().positive().safeParse((await params).id);
  if (!id.success) notFound();
  const { userId, profile } = await requireUser();
  const admin = createSupabaseAdmin();
  const { data: q } = await admin.from("group_quizzes").select("id, chat_id, title, status, total, started_at").eq("id", id.data)
    .maybeSingle<{ id: number; chat_id: number; title: string; status: string; total: number; started_at: string }>();
  if (!q) notFound();
  const groupIds = await darsGroupIds(userId);
  const { data: g } = await admin.from("groups").select("id").eq("tg_chat_id", q.chat_id).in("id", groupIds.length ? groupIds : [0]).limit(1);
  if (!g?.length) notFound();

  const tg = profile.telegram_id ?? null;
  const [ranking, { data: polls }] = await Promise.all([
    quizRanking(q.id),
    admin.from("group_quiz_polls").select("poll_id, idx, correct, question, options, explanation").eq("quiz_id", q.id).order("idx").returns<Poll[]>(),
  ]);
  const { data: myAns } = tg && polls?.length
    ? await admin.from("group_quiz_answers").select("poll_id, option, is_correct").eq("tg_user_id", tg).in("poll_id", polls.map((p) => p.poll_id))
    : { data: [] };
  const ans = new Map((myAns ?? []).map((a) => [a.poll_id as string, a as { option: number; is_correct: boolean }]));
  const idx = tg ? ranking.findIndex((r) => r.tgId === tg) : -1;
  const me = idx >= 0 ? ranking[idx] : null;
  const wrong = (polls ?? []).filter((p) => !ans.get(p.poll_id)?.is_correct);

  return (
    <div className="mx-auto max-w-lg space-y-3">
      <Link href="/app/dars" className="text-sm text-mute"><Ico e="←" /> Dars</Link>
      <h1 className="text-2xl">Jonli quiz</h1>
      <section className="rounded-[22px] bg-royal p-5 text-white">
        <p className="eyebrow">Telegram guruhda · {q.total} savol</p>
        {me ? (
          <div className="mt-2 flex items-end gap-4">
            <b className="text-5xl font-black text-gold-text">{me.ok}<small className="text-xl text-white/70">/{q.total}</small></b>
            <span className="pb-1 text-sm"><b className="block text-lg">{idx + 1}-o‘rin</b>{ranking.length} kishi ichida · {Math.round((100 * me.ok) / q.total)}%</span>
          </div>
        ) : (
          <p className="mt-2 text-lg font-bold">{q.status === "running" ? "Quiz ketmoqda — Telegram guruhga o‘ting" : "Siz bu quizda qatnashmadingiz"}</p>
        )}
        <p className="mt-2 text-xs text-white/70">
          {me ? (me.n >= q.total / 2 ? `✓ Davomat hisoblandi (${me.n}/${q.total} javob)` : `Davomat hisoblanmadi: ${me.n}/${q.total} javob (kamida yarmi kerak)`) : !tg ? "Telegram hisobingiz ilovaga bog‘lanmagan — natija ko‘rinmaydi" : `${ranking.length} kishi qatnashdi`}
        </p>
      </section>
      <RankCard title="Guruh top-10" rows={ranking.slice(0, 10).map((r) => ({ name: r.name, pts: String(r.ok), me: r.tgId === tg }))} />
      {(polls ?? []).some((p) => p.question) && (
        <section className="card space-y-3">
          <p className="font-bold">{me ? `Xatolar ustida ishlash · ${wrong.length} ta` : "Savollar va javoblar"}</p>
          <p className="text-xs text-mute">Bu ko‘rib chiqish reytingga kirmaydi. Javobni ko‘rish uchun savolni bosing.</p>
          {(me ? wrong : polls ?? []).filter((p) => p.question).map((p) => {
            const a = ans.get(p.poll_id);
            return (
              <details key={p.poll_id} className="rounded-xl border border-line p-3">
                <summary className="cursor-pointer text-[.9062rem] leading-snug"><b>{p.idx}.</b> {p.question}</summary>
                <ul className="mt-2 space-y-1 text-sm">
                  {(p.options ?? []).map((o, i) => (
                    <li key={i} className={`flex gap-2 rounded-lg px-2 py-1 ${i === p.correct ? "bg-ok-soft font-semibold text-ok" : a?.option === i ? "bg-no-soft text-no" : ""}`}>
                      {i === p.correct ? <Check size={16} className="mt-0.5 shrink-0" aria-hidden /> : a?.option === i ? <X size={16} className="mt-0.5 shrink-0" aria-hidden /> : <span className="w-4 shrink-0" />}
                      {o}
                    </li>
                  ))}
                </ul>
                {p.explanation && <p className="mt-2 text-sm text-mute">{p.explanation}</p>}
              </details>
            );
          })}
        </section>
      )}
    </div>
  );
}
