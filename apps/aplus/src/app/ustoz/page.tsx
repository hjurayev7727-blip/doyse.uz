import { AlertTriangle, Bell, ClipboardList, Eye, Radio, RefreshCw } from "lucide-react";
import type { Metadata } from "next";
import { serverNow } from "@/lib/dates";
import Link from "next/link";
import { dayLabel } from "@/lib/dars";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { loadTeacherPanel, type StudentRow } from "@/lib/ustoz-panel";
import { PanelButton } from "../app/dars/panel-forms";
import { extendToday, quizStartNow, quizStopNow, remindPending, syncGroup } from "../app/dars/ustoz-actions";
import { ustozContext, type UstozSP } from "./data";
import { Cell, Section, short, TEAL, UstozHead } from "./parts";

export const metadata: Metadata = { title: "Ustoz · Bugun" };
const KIND_SHORT: Record<string, string> = { quiz: "Test", vazifa: "Vazifa", haftalik: "Haftalik", modul: "Modul" };

/** Ustoz «Bugun»: holat va harakatlar (docs/ROLLAR.md #5) */
export default async function UstozBugun({ searchParams }: { searchParams: UstozSP }) {
  const { g, groups } = await ustozContext(searchParams);
  const d = await loadTeacherPanel(g);
  const { data: expiring } = await createSupabaseAdmin().from("group_members").select("paid_until, profiles(full_name)").eq("group_id", g.id)
    .not("paid_until", "is", null).lte("paid_until", new Date(serverNow() + 3 * 86400_000).toISOString())
    .returns<{ paid_until: string; profiles: { full_name: string } | null }[]>();
  const kinds = [...new Set(d.students.flatMap((s) => s.tasks.map((t) => t.kind)))];
  const total = d.students.length;
  const running = d.quiz?.status === "running";
  const notStarted = d.students.filter((s) => d.hasTasks && !s.done && s.tasks.every((t) => !t.answered));
  const debtors = [...new Set(d.debts.map((x) => x.full_name))];

  return (
    <div className="space-y-3">
      <UstozHead title={dayLabel(d.today)} g={g} groups={groups} path="/ustoz" sub={`${total} o‘quvchi`} />

      <section className="rounded-[22px] p-5 text-white" style={{ background: `linear-gradient(160deg, ${TEAL}, #0b5d52)` }}>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-white/15 py-2"><b className="block text-xl">{d.hasTasks ? `${d.doneCount}/${total}` : "—"}</b><small className="opacity-80">bugun bajardi</small></div>
          <div className="rounded-xl bg-white/15 py-2"><b className="block text-xl">{debtors.length}</b><small className="opacity-80">qarzdor</small></div>
          <div className="rounded-xl bg-white/15 py-2"><b className="block text-xl">{d.quiz ? d.quiz.people : "21:00"}</b><small className="opacity-80">{running ? "quizda hozir" : d.quiz ? "jonli quizda" : "jonli quiz"}</small></div>
        </div>
      </section>

      {(notStarted.length > 0 || debtors.length > 0 || (expiring ?? []).length > 0) && (
        <Section icon={<AlertTriangle size={17} aria-hidden />} title="Harakat kerak">
          <ul className="divide-y divide-line text-sm">
            {notStarted.length > 0 && <li className="py-2"><b>{notStarted.length} kishi bugun boshlamagan</b><small className="block text-mute [overflow-wrap:anywhere]">{notStarted.map((s) => short(s.name)).join(", ")}</small></li>}
            {debtors.length > 0 && <li className="py-2"><b>Qarzdorlar · {debtors.length}</b><small className="block text-mute [overflow-wrap:anywhere]">{debtors.map((n) => short(n)).join(", ")}</small> <Link href={`/ustoz/natija?g=${g.id}`} className="text-xs font-bold" style={{ color: TEAL }}>Ko‘rish ›</Link></li>}
            {(expiring ?? []).length > 0 && <li className="py-2"><b>To‘lov muddati 3 kundan kam · {expiring!.length}</b><small className="block text-mute [overflow-wrap:anywhere]">{expiring!.map((e) => short(e.profiles?.full_name)).filter(Boolean).join(", ")}</small> <Link href={`/ustoz/guruh?g=${g.id}`} className="text-xs font-bold" style={{ color: TEAL }}>Ko‘rish ›</Link></li>}
          </ul>
        </Section>
      )}

      <Section icon={<Radio size={17} aria-hidden />} title="Amallar">
        <div className="grid grid-cols-2 gap-2">
          <PanelButton action={remindPending} group={g.id}><Bell size={15} className="mr-1 inline" aria-hidden />Eslatma</PanelButton>
          {running
            ? <PanelButton action={quizStopNow} group={g.id} confirm="Quizni hozir yakunlab, natijani e’lon qilaymi?">⏹ Quizni yakunlash</PanelButton>
            : <PanelButton action={quizStartNow} group={g.id} confirm="Jonli quizni hozir Telegram guruhda boshlaymi?">🧠 Quizni hozir boshlash</PanelButton>}
          <PanelButton action={extendToday} group={g.id} confirm="Bugungi topshiriqlar muddatini hamma uchun 24 soatga uzaytiraymi?">⏰ +24 soat</PanelButton>
          <PanelButton action={syncGroup} group={g.id}><RefreshCw size={14} className="mr-1 inline" aria-hidden />TG ↔ ilova</PanelButton>
        </div>
        <p className="text-xs text-mute">Eslatma — bugun tugatmaganlarga botdan shaxsan. Quiz odatda 21:00 da o‘zi boshlanadi. «+24 soat» — bugungi muddat hamma uchun.</p>
      </Section>

      <Section icon={<ClipboardList size={17} aria-hidden />} title="Bugun kim nima qildi">
        {!d.hasTasks ? <p className="text-sm text-mute">Bugun kurs topshirig‘i yo‘q.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-mute"><th className="py-1">Ism</th>{kinds.map((k) => <th key={k} className="text-center">{KIND_SHORT[k] ?? k}</th>)}<th className="text-center">Quiz</th></tr></thead>
              <tbody>
                {d.students.map((s: StudentRow) => (
                  <tr key={s.userId} className="border-t border-line">
                    <td className="max-w-36 truncate py-1.5 pr-2">{s.done && "✓ "}{s.name}{!s.inTg && <span className="ml-1 text-[.75rem] font-bold text-gold-text">TG yo‘q</span>}</td>
                    {kinds.map((k) => <td key={k} className="text-center"><Cell t={s.tasks.find((t) => t.kind === k)} /></td>)}
                    <td className="text-center text-xs font-bold">{s.quiz ? `${s.quiz.ok}/${d.quiz?.total ?? ""}` : <span className="text-mute">–</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-mute">Yashil — bajardi, sariq — boshlagan yoki kechikkan, qizil — boshlamagan. Talabalar bir-birining bu holatini ko‘rmaydi.</p>
      </Section>

      {d.hard.length > 0 && (
        <Section icon={<AlertTriangle size={17} aria-hidden />} title="Bugun eng ko‘p xato qilingan savollar">
          <ol className="space-y-2 text-sm">
            {d.hard.map((h, i) => <li key={h.question_id} className="flex gap-2"><b style={{ color: TEAL }}>{i + 1}.</b><span className="flex-1 leading-snug">{h.stem}</span><b className="shrink-0 text-no">{h.wrong}/{h.answered}</b></li>)}
          </ol>
        </Section>
      )}

      <Link href={`/app/dars?ko=talaba&g=${g.id}&rejim=talaba`} className="flex items-center justify-center gap-2 rounded-[12px] border-2 border-dashed px-3 py-2.5 text-sm font-bold" style={{ borderColor: TEAL, color: "#0b6b5f" }}>
        <Eye size={16} aria-hidden /> Talaba ko‘zi bilan ko‘rish
      </Link>
    </div>
  );
}
