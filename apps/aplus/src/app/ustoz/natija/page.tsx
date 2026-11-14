import { AlertTriangle, BarChart3, Brain, Target } from "lucide-react";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { dueLabel, quizRanking, uzDate, weekRating, weekStart } from "@/lib/dars";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { ustozContext, type UstozSP } from "../data";
import { Section, TEAL, UstozHead } from "../parts";

export const metadata: Metadata = { title: "Ustoz · Natija" };

type Status = { user_id: string; full_name: string; telegram_id: number | null; total: number; done: number; answered: number };
type Weak = { document_number: number; title: string; answered: number; correct: number; students: number };
const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const fmt = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1));
const cellCls = (s?: Status) => !s || !s.total ? "text-mute" : s.done >= s.total ? "bg-ok-soft text-ok" : s.answered ? "bg-gold-soft text-gold-text" : "bg-no-soft text-no";

/** Ustoz «Natija»: hafta jurnali, reyting, quiz davomati, qarzlar, zaif mavzular, Excel (docs/ROLLAR.md #7) */
export default async function UstozNatija({ searchParams }: { searchParams: UstozSP }) {
  const { g, groups } = await ustozContext(searchParams);
  const { supabase } = await requireUser();
  const admin = createSupabaseAdmin();
  const today = uzDate();
  const monday = weekStart(today);
  const days = Array.from({ length: 5 }, (_, i) => addDays(monday, i));
  const [memRes, debtsRes, rating, quizzesRes, weakRes, ...weekRes] = await Promise.all([
    admin.from("group_members").select("user_id, profiles!inner(telegram_id)").eq("group_id", g.id).returns<{ user_id: string; profiles: { telegram_id: number | null } }[]>(),
    admin.rpc("group_debts", { p_group: g.id }),
    weekRating(g.id, monday),
    g.tg_chat_id ? admin.from("group_quizzes").select("id, total").eq("chat_id", g.tg_chat_id).gte("started_at", `${monday}T00:00:00+05:00`).order("started_at") : Promise.resolve({ data: [] }),
    supabase.rpc("group_weak_topics", { p_group: g.id }),
    ...days.map((d) => admin.rpc("group_day_status", { p_group: g.id, p_day: d })),
  ]);
  const tgOf = new Map((memRes.data ?? []).map((m) => [m.user_id, Number(m.profiles.telegram_id ?? 0)]));
  const debts = (debtsRes.data ?? []) as { full_name: string; title: string; due_at: string }[];
  const week = weekRes.map((r) => new Map(((r.data ?? []) as Status[]).map((s) => [s.user_id, s])));
  const quizzes = (quizzesRes.data ?? []) as { id: number; total: number }[];
  const rankings = await Promise.all(quizzes.map((q) => quizRanking(q.id)));
  const attended = new Map<number, number>();
  rankings.forEach((rk, i) => rk.forEach((r) => { if (r.n >= quizzes[i].total / 2) attended.set(r.tgId, (attended.get(r.tgId) ?? 0) + 1); }));
  const weak = ((weakRes.data ?? []) as Weak[]).slice(0, 8);
  const pct = (w: Weak) => (w.answered ? Math.round((100 * w.correct) / w.answered) : 0);

  return (
    <div className="space-y-3">
      <UstozHead title="Natija" g={g} groups={groups} path="/ustoz/natija" sub="Shu hafta · Du–Ju" />

      <Section icon={<BarChart3 size={17} aria-hidden />} title="Hafta jurnali · reyting" right={<a href={`/admin/guruhlar/${g.id}/excel`} className="text-xs font-bold" style={{ color: TEAL }}>⬇ Excel</a>}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead><tr className="text-xs text-mute"><th className="py-1 text-left">#</th><th className="text-left">Ism</th>{["Du", "Se", "Ch", "Pa", "Ju"].map((d) => <th key={d}>{d}</th>)}<th>Quiz</th><th className="text-right">Ball</th></tr></thead>
            <tbody>
              {rating.map((r, i) => (
                <tr key={r.userId} className="border-t border-line">
                  <td className="py-1.5">{i + 1}</td><td className="max-w-32 truncate">{r.name}</td>
                  {week.map((w, j) => { const s = w.get(r.userId); return <td key={j} className="px-0.5 text-center"><span className={`inline-block min-w-9 rounded-md px-1 text-xs font-bold ${cellCls(s)}`}>{s?.total ? `${s.done}/${s.total}` : "–"}</span></td>; })}
                  <td className="text-center">{attended.get(tgOf.get(r.userId) ?? 0) ?? 0}/{quizzes.length}</td>
                  <td className="text-right font-bold">{fmt(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-mute">Katak: bajarilgan / jami topshiriq (yashil — hammasi, sariq — boshlagan, qizil — boshlamagan). Quiz — jonli quiz davomati. Ball — kurs topshiriqlari (kechikkan — kamaytirilgan) + jonli quiz.</p>
      </Section>

      <Section icon={<Brain size={17} aria-hidden />} title={`Jonli quiz · ${quizzes.length} ta bu hafta`}>
        {!quizzes.length ? <p className="text-sm text-mute">Bu hafta jonli quiz bo‘lmagan.</p> : (
          <p className="text-sm">O‘rtacha qatnashdi: <b>{Math.round(rankings.reduce((s, r, i) => s + r.filter((x) => x.n >= quizzes[i].total / 2).length, 0) / quizzes.length)}</b> kishi · eng faol: <b>{rating.map((r) => [r.name, attended.get(tgOf.get(r.userId) ?? 0) ?? 0] as const).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—"}</b></p>
        )}
      </Section>

      <Section icon={<AlertTriangle size={17} aria-hidden />} title={`Qarzlar · ${debts.length}`}>
        {!debts.length ? <p className="text-sm text-mute">Qarz yo‘q.</p> : (
          <ul className="divide-y divide-line text-sm">{debts.map((d, i) => <li key={i} className="py-1.5"><b>{d.full_name}</b> — {d.title} <span className="text-no">({dueLabel(d.due_at)})</span></li>)}</ul>
        )}
      </Section>

      <Section icon={<Target size={17} aria-hidden />} title="Zaif mavzular" right={<span className="text-xs text-mute">30 kun</span>}>
        {!weak.length ? <p className="text-sm text-mute">Hali yetarli ma’lumot yo‘q (hujjat bo‘yicha kamida 10 ta javob kerak).</p> : (
          <ul className="space-y-2.5">
            {weak.map((w) => (
              <li key={w.document_number}>
                <div className="flex justify-between gap-2 text-sm"><span className="truncate font-semibold">№{w.document_number} {w.title}</span><b className={pct(w) >= 70 ? "text-ok" : pct(w) >= 50 ? "text-gold-text" : "text-no"}>{pct(w)}%</b></div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-line"><div className={`h-full ${pct(w) >= 70 ? "bg-ok" : pct(w) >= 50 ? "bg-gold" : "bg-no"}`} style={{ width: `${pct(w)}%` }} /></div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
