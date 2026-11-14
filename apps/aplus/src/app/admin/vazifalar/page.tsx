import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { PageHead } from "../_ui/blocks";

export const metadata: Metadata = { title: "Admin · Guruh vazifalari" };

type Hw = { id: number; title: string; due_at: string };
type Ans = { homework_id: number; tg_user_id: number; name: string; username: string | null; body: string; late: boolean; created_at: string };
type Quiz = { id: number; title: string; total: number; status: string; started_at: string };
type QAns = { tg_user_id: number; name: string; username: string | null; is_correct: boolean; group_quiz_polls: { quiz_id: number } };

const fmt = (s: string) => new Date(s).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Telegram guruhidagi yozma vazifa javoblari (bot orqali) va jonli quiz natijalari */
export default async function GroupHomework() {
  await requireRole("admin");
  const admin = createSupabaseAdmin();
  const [{ data: hws }, { data: quizzes }] = await Promise.all([
    admin.from("group_homeworks").select("id, title, due_at").order("created_at", { ascending: false }).limit(10).returns<Hw[]>(),
    admin.from("group_quizzes").select("id, title, total, status, started_at").order("started_at", { ascending: false }).limit(5).returns<Quiz[]>(),
  ]);
  const hwIds = (hws ?? []).map((h) => h.id);
  const qIds = (quizzes ?? []).map((q) => q.id);
  const [{ data: answers }, { data: qa }] = await Promise.all([
    hwIds.length ? admin.from("homework_answers").select("homework_id, tg_user_id, name, username, body, late, created_at").in("homework_id", hwIds).order("created_at").returns<Ans[]>() : { data: [] as Ans[] },
    qIds.length ? admin.from("group_quiz_answers").select("tg_user_id, name, username, is_correct, group_quiz_polls!inner(quiz_id)").in("group_quiz_polls.quiz_id", qIds).limit(5000).returns<QAns[]>() : { data: [] as QAns[] },
  ]);

  return (
    <div className="space-y-4">
      <PageHead title="Guruh vazifalari" sub="Botga /vazifa orqali yuborilgan yozma javoblar va guruhdagi jonli quiz natijalari" />
      {(quizzes ?? []).map((q) => {
        const per = new Map<number, { name: string; ok: number; n: number }>();
        for (const a of qa ?? []) {
          if (a.group_quiz_polls.quiz_id !== q.id) continue;
          const p = per.get(a.tg_user_id) ?? { name: a.name || (a.username ? `@${a.username}` : String(a.tg_user_id)), ok: 0, n: 0 };
          p.n++;
          if (a.is_correct) p.ok++;
          per.set(a.tg_user_id, p);
        }
        const rows = [...per.values()].sort((a, b) => b.ok - a.ok || b.n - a.n);
        return (
          <section key={`q${q.id}`} className="card space-y-2">
            <h2 className="font-bold">🧠 {q.title} <small className="text-mute">· {fmt(q.started_at)} · {q.total} savol · {q.status === "running" ? "ketmoqda" : "yakunlangan"}</small></h2>
            {!rows.length && <p className="text-sm text-mute">Javob yo‘q.</p>}
            <ol className="divide-y divide-line text-sm">
              {rows.map((r, i) => (
                <li key={i} className="flex justify-between py-1.5"><span>{i + 1}. {r.name}</span><b>{r.ok}/{q.total}</b></li>
              ))}
            </ol>
          </section>
        );
      })}
      {(hws ?? []).map((h) => {
        const by = new Map<number, Ans[]>();
        for (const a of answers ?? []) if (a.homework_id === h.id) by.set(a.tg_user_id, [...(by.get(a.tg_user_id) ?? []), a]);
        return (
          <section key={`h${h.id}`} className="card space-y-3">
            <h2 className="font-bold">📝 {h.title} <small className="text-mute">· muddat {fmt(h.due_at)} · {by.size} kishi</small></h2>
            {!by.size && <p className="text-sm text-mute">Hali javob yo‘q.</p>}
            {[...by.values()].map((list) => (
              <details key={list[0].tg_user_id} className="rounded-xl border border-line p-3">
                <summary className="cursor-pointer text-sm font-bold">
                  {list[0].name || "—"} {list[0].username && <span className="font-normal text-mute">@{list[0].username}</span>}{" "}
                  <span className="font-normal text-mute">· {list.length} xabar · {fmt(list[list.length - 1].created_at)}</span>
                  {list.some((a) => a.late) && <span className="ml-1 text-no">· kechikkan</span>}
                </summary>
                <div className="mt-2 space-y-2">
                  {list.map((a, i) => <p key={i} className="whitespace-pre-wrap text-sm">{a.body}</p>)}
                </div>
              </details>
            ))}
          </section>
        );
      })}
    </div>
  );
}
