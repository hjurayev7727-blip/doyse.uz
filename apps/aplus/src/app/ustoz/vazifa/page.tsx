import { CalendarDays, ClipboardList, FileText, HeartHandshake, Mic, PenLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { SheetSelect } from "@/components/sheet-select";
import { topicQuestionCounts } from "@/lib/cached";
import { dayLabel, uzDate, weekStart } from "@/lib/dars";
import { topicTotals } from "@/lib/group-text";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { loadTeacherPanel } from "@/lib/ustoz-panel";
import { CareReviewForm, PanelButton } from "../../app/dars/panel-forms";
import { careQuestionsAnswered, careReview, careSendAllWeekly, gradeOpen } from "../../app/dars/ustoz-actions";
import { createAssignment, deleteAssignment } from "../actions";
import { ustozContext, type UstozSP } from "../data";
import { Section, TEAL, UstozHead } from "../parts";
import { MaterialForm } from "./forms";

export const metadata: Metadata = { title: "Ustoz · Vazifa" };
type Topic = { slug: string; title: string; parent_id: number | null; id: number };
const KIND: Record<string, string> = { quiz: "Kunlik test", vazifa: "Uy vazifasi", haftalik: "Haftalik test", modul: "Modul testi" };
const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** Ustoz «Vazifa»: kurs rejasi, qo'shimcha topshiriq, materiallar, yozma javoblar (docs/ROLLAR.md #8) */
export default async function UstozVazifa({ searchParams }: { searchParams: UstozSP }) {
  const { g, groups, sp } = await ustozContext(searchParams);
  const { supabase } = await requireUser();
  const admin = createSupabaseAdmin();
  const today = uzDate();
  const from = weekStart(today);
  const to = addDays(from, 13);
  const [{ data: gc }, { data: custom }, { data: mats }, { data: topics }, counts, d] = await Promise.all([
    admin.from("group_courses").select("plan_id, shift_days").eq("group_id", g.id).maybeSingle<{ plan_id: number; shift_days: number }>(),
    admin.from("assignments").select("id, title, question_count, due_at, topics(title)").eq("group_id", g.id).is("course_item_id", null).order("created_at", { ascending: false }).limit(20)
      .returns<{ id: number; title: string; question_count: number; due_at: string | null; topics: { title: string } | null }[]>(),
    admin.from("group_homeworks").select("day, materials").eq("group_id", g.id).gte("day", from).lte("day", to).returns<{ day: string; materials: { title: string }[] }[]>(),
    supabase.from("topics").select("id, slug, title, parent_id").order("sort").returns<Topic[]>(),
    topicQuestionCounts(),
    loadTeacherPanel(g),
  ]);
  // SUPER (groups.personal_care): tasdiq kutayotgan qoralamalar va ovozli javob uchun savollar
  const { data: pc } = await admin.from("groups").select("personal_care").eq("id", g.id).maybeSingle<{ personal_care: boolean }>();
  const [{ data: reviews }, { data: questions }] = pc?.personal_care
    ? await Promise.all([
      admin.from("care_reviews").select("id, kind, title, draft, created_at, profiles!inner(full_name)").eq("group_id", g.id).eq("status", "draft").order("kind").order("created_at").limit(40)
        .returns<{ id: number; kind: string; title: string; draft: string; created_at: string; profiles: { full_name: string } }[]>(),
      admin.from("care_questions").select("id, name, body").eq("group_id", g.id).is("answered_at", null).order("created_at").limit(40).returns<{ id: number; name: string; body: string }[]>(),
    ])
    : [{ data: null }, { data: null }];
  const { data: items } = gc
    ? await admin.from("course_items").select("id, day, kind, title").eq("plan_id", gc.plan_id).gte("day", addDays(from, -gc.shift_days)).lte("day", addDays(to, -gc.shift_days)).order("day")
      .returns<{ id: number; day: string; kind: string; title: string }[]>()
    : { data: [] };
  const opened = new Set(((await admin.from("assignments").select("course_item_id").eq("group_id", g.id).not("course_item_id", "is", null)).data ?? []).map((a) => a.course_item_id as number));
  const byDay = new Map<string, { kind: string; title: string; open: boolean }[]>();
  for (const i of items ?? []) {
    const day = addDays(i.day, gc?.shift_days ?? 0);
    byDay.set(day, [...(byDay.get(day) ?? []), { kind: i.kind, title: i.title, open: opened.has(i.id) }]);
  }
  const matByDay = new Map((mats ?? []).map((m) => [m.day, m.materials?.length ?? 0]));
  const planDays = [...byDay.keys()].sort();
  const totals = topicTotals(topics ?? [], (counts ?? []) as { topic_id: number; total: number }[]);
  const modules = (topics ?? []).filter((t) => t.parent_id == null);
  const field = "mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3 py-2 text-sm font-semibold outline-none";

  return (
    <div className="space-y-3">
      <UstozHead title="Vazifa" g={g} groups={groups} path="/ustoz/vazifa" />
      {sp.xato && <p role="alert" className="rounded-xl bg-no-soft px-4 py-3 text-sm font-semibold text-no">{String(sp.xato)}</p>}

      {reviews && (
        <Section icon={<HeartHandshake size={17} aria-hidden />} title={`Shaxsiy tekshiruv · ${reviews.length}`} right={<span className="text-xs text-mute">tasdiqlasangiz — botda o‘quvchiga</span>}>
          {!reviews.length ? <p className="text-sm text-mute">Hozir tasdiq kutayotgan izoh yoki hisobot yo‘q. Yozma javoblar har 10 daqiqada, haftalik hisobotlar yakshanba 17:00 da tayyorlanadi.</p> : (
            <>
              {reviews.some((r) => r.kind === "hafta") && <PanelButton action={careSendAllWeekly} group={g.id} confirm="Barcha haftalik hisobotlar o‘zgartirmasdan yuborilsinmi?">📊 Hamma hisobotlarni yuborish</PanelButton>}
              <ul className="space-y-3">
                {reviews.map((r) => (
                  <li key={r.id} className="rounded-xl border border-line p-3">
                    <p className="text-xs text-mute">{r.kind === "hafta" ? "📊 Haftalik hisobot" : "✍️ Yozma javob"} · <b>{r.profiles.full_name}</b></p>
                    <p className="mb-2 text-sm font-bold">{r.title}</p>
                    <CareReviewForm action={careReview} group={g.id} id={r.id} draft={r.draft} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Section>
      )}
      {questions && (
        <Section icon={<Mic size={17} aria-hidden />} title={`Ovozli javob uchun savollar · ${questions.length}`} right={<span className="text-xs text-mute">juma postiga reply</span>}>
          {!questions.length ? <p className="text-sm text-mute">Savol yo‘q. Juma 19:00 da guruhga «Ustozga savol» posti chiqadi.</p> : (
            <>
              <ol className="list-decimal space-y-1.5 pl-5 text-sm">{questions.map((q) => <li key={q.id}><b>{q.name}:</b> {q.body}</li>)}</ol>
              <PanelButton action={careQuestionsAnswered} group={g.id} extra={{ ids: questions.map((q) => q.id).join(",") }}>✅ Ovozli xabarda javob berdim</PanelButton>
            </>
          )}
        </Section>
      )}

      <Section icon={<CalendarDays size={17} aria-hidden />} title="Kurs rejasi · 2 hafta" right={<span className="text-xs text-mute">06:00 da avtomatik ochiladi</span>}>
        {!planDays.length ? <p className="text-sm text-mute">Bu guruhga kurs rejasi ulanmagan.</p> : (
          <ul className="divide-y divide-line text-sm">
            {planDays.map((day) => (
              <li key={day} className="py-2">
                <div className="flex items-center justify-between gap-2">
                  <b className={day === today ? "" : "font-semibold"} style={day === today ? { color: TEAL } : undefined}>{dayLabel(day)}{day === today && " · bugun"}</b>
                  <small className={matByDay.get(day) ? "text-ok" : "text-mute"}>{matByDay.get(day) ? `📄 ${matByDay.get(day)} material` : "material yo‘q"}</small>
                </div>
                <small className="text-mute">{byDay.get(day)!.map((x) => `${x.open ? "✓" : "○"} ${KIND[x.kind] ?? x.kind}`).join(" · ")}</small>
                <small className="block truncate text-mute">{byDay.get(day)!.find((x) => x.kind === "quiz")?.title ?? byDay.get(day)![0].title}</small>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section icon={<FileText size={17} aria-hidden />} title="Materiallar (PDF)">
        <MaterialForm group={g.id} days={(planDays.length ? planDays.filter((x) => x >= today) : [today]).map((x) => ({ day: x, label: dayLabel(x) }))} />
      </Section>

      <Section icon={<ClipboardList size={17} aria-hidden />} title="Qo‘shimcha topshiriq">
        <form action={createAssignment} className="space-y-2">
          <input type="hidden" name="group" value={g.id} />
          <label className="block text-sm font-bold">Nomi<input name="title" required maxLength={100} placeholder="Masalan: Saylov kodeksi — takrorlash" className={field} /></label>
          <label className="block text-sm font-bold">Mavzu
            <SheetSelect name="topic" label="Mavzu" required className={`${field} py-2!`} options={[
              { value: "", label: "Tanlang…", disabled: true },
              ...modules.flatMap((m) => [
                { value: m.slug, label: `${m.title} — aralash · ${totals.get(m.id) ?? 0} savol` },
                ...(topics ?? []).filter((t) => t.parent_id === m.id).map((t) => ({ value: t.slug, label: `${m.title} · ${t.title} — ${totals.get(t.id) ?? 0} savol`, disabled: (totals.get(t.id) ?? 0) < 5 })),
              ]),
            ]} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-sm font-bold">Savollar<input name="count" type="number" min={5} max={50} defaultValue={15} className={field} /></label>
            <label className="block text-sm font-bold">Muddat<input name="due" type="date" className={field} /></label>
          </div>
          <button className="w-full rounded-[12px] py-2.5 text-sm font-bold text-white" style={{ background: TEAL }}>+ Topshiriq berish</button>
        </form>
        {(custom ?? []).length > 0 && (
          <ul className="divide-y divide-line text-sm">
            {custom!.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 py-2">
                <Link href={`/ustoz/vazifa/${a.id}`} className="min-w-0 flex-1"><b className="block truncate">{a.title}</b><small className="text-mute">{a.topics?.title ?? "kurs"} · {a.question_count} savol</small></Link>
                <form action={deleteAssignment}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="group" value={g.id} /><button className="text-xs font-bold text-mute hover:text-no">O‘chirish</button></form>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section icon={<PenLine size={17} aria-hidden />} title={`Yozma javoblar · bugun ${d.openAnswers.length}`} right={<span className="text-xs text-mute">avtomatik baholangan</span>}>
        {!d.openAnswers.length ? <p className="text-sm text-mute">Bugun yozma javob hali yo‘q.</p> : (
          <ul className="space-y-2">
            {d.openAnswers.slice(0, 20).map((a) => (
              <li key={`${a.attemptId}-${a.questionId}`} className="rounded-xl border border-line p-3 text-sm">
                <p className="text-xs text-mute">{a.name}</p>
                <p className="mt-0.5 leading-snug">{a.stem}</p>
                <p className={`mt-1.5 rounded-lg px-2 py-1 font-semibold ${a.isCorrect ? "bg-ok-soft text-ok" : "bg-no-soft text-no"}`}>{a.isCorrect ? "✓" : "✕"} {a.response || "—"}</p>
                <div className="mt-2">
                  {a.isCorrect
                    ? <PanelButton action={gradeOpen} group={g.id} extra={{ attempt: a.attemptId, question: String(a.questionId), correct: "0" }} className="text-xs font-bold text-no">Xato deb belgilash</PanelButton>
                    : <PanelButton action={gradeOpen} group={g.id} extra={{ attempt: a.attemptId, question: String(a.questionId), correct: "1" }} className="text-xs font-bold text-ok">✓ To‘g‘ri deb qabul qilish</PanelButton>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
