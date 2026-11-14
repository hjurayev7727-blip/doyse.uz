import "server-only";
// Ustoz paneli (Dars tabi, docs/KURS-REJA-TG-DARS-v3.md «Rollar»): bugun kim nima qildi, TG ↔ ilova, yozma javoblar, qiyin savollar, qarzlar.
import { quizRanking, uzDate } from "@/lib/dars";
import type { TeacherGroup } from "@/lib/dars-roles";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type TaskCell = { kind: string; total: number; answered: number; correct: number; done: boolean; late: boolean };
export type StudentRow = { userId: string; name: string; tgId: number | null; tasks: TaskCell[]; quiz: { ok: number; n: number } | null; done: boolean; inTg: boolean };
export type OpenAnswer = { attemptId: string; questionId: number; name: string; stem: string; response: string; isCorrect: boolean };

const KIND_ORDER = ["quiz", "vazifa", "haftalik", "modul"];
const responseText = (r: unknown) => (typeof r === "string" ? r : r && typeof r === "object" && "text" in r ? String((r as { text: unknown }).text ?? "") : JSON.stringify(r ?? ""));

export async function loadTeacherPanel(g: TeacherGroup) {
  const admin = createSupabaseAdmin();
  const today = uzDate();
  const [{ data: dayRows }, { data: mem }, { data: tg }, { data: debts }, { data: hard }, { data: quiz }, { data: teacher }] = await Promise.all([
    admin.rpc("group_day_tasks", { p_group: g.id, p_day: today }),
    admin.from("group_members").select("user_id, profiles!inner(full_name, telegram_id)").eq("group_id", g.id)
      .returns<{ user_id: string; profiles: { full_name: string; telegram_id: number | null } }[]>(),
    g.tg_chat_id ? admin.from("tg_group_members").select("tg_user_id, name, username, status").eq("chat_id", g.tg_chat_id) : Promise.resolve({ data: [] }),
    admin.rpc("group_debts", { p_group: g.id }),
    admin.rpc("group_day_hard_questions", { p_group: g.id, p_day: today, p_limit: 5 }),
    admin.from("group_quizzes").select("id, status, total, next_idx").eq("group_id", g.id).eq("day", today).order("id", { ascending: false }).limit(1)
      .maybeSingle<{ id: number; status: string; total: number; next_idx: number }>(),
    admin.from("profiles").select("telegram_id").eq("id", g.teacher_id).maybeSingle<{ telegram_id: number | null }>(),
  ]);

  const tgRows = (tg ?? []) as { tg_user_id: number; name: string; username: string | null; status: string }[];
  const tgIn = new Set(tgRows.filter((t) => t.status === "member" || t.status === "admin").map((t) => Number(t.tg_user_id)));
  const ranking = quiz ? await quizRanking(quiz.id, teacher?.telegram_id ? [Number(teacher.telegram_id)] : []) : [];
  const byTg = new Map(ranking.map((r) => [r.tgId, r]));

  const tasksByUser = new Map<string, TaskCell[]>();
  for (const r of (dayRows ?? []) as { user_id: string; kind: string; total: number; answered: number; correct: number; finished_at: string | null; due_at: string }[]) {
    const cells = tasksByUser.get(r.user_id) ?? [];
    cells.push({ kind: r.kind, total: r.total, answered: r.answered, correct: r.correct, done: r.finished_at != null, late: r.finished_at != null && Date.parse(r.finished_at) > Date.parse(r.due_at) });
    tasksByUser.set(r.user_id, cells);
  }
  const students: StudentRow[] = (mem ?? []).map((m) => {
    const tgId = m.profiles.telegram_id ? Number(m.profiles.telegram_id) : null;
    const tasks = (tasksByUser.get(m.user_id) ?? []).sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind));
    const q = tgId ? byTg.get(tgId) : undefined;
    return { userId: m.user_id, name: m.profiles.full_name || "—", tgId, tasks, quiz: q ? { ok: q.ok, n: q.n } : null, done: tasks.length > 0 && tasks.every((t) => t.done), inTg: tgId != null && tgIn.has(tgId) };
  }).sort((a, b) => Number(b.done) - Number(a.done) || b.tasks.reduce((s, t) => s + t.answered, 0) - a.tasks.reduce((s, t) => s + t.answered, 0) || a.name.localeCompare(b.name));

  const memTg = new Set(students.map((s) => s.tgId).filter((x): x is number => x != null));
  const teacherTg = teacher?.telegram_id ? Number(teacher.telegram_id) : null;
  const onlyTg = tgRows.filter((t) => t.status === "member" && !memTg.has(Number(t.tg_user_id)) && Number(t.tg_user_id) !== teacherTg);
  const onlyApp = students.filter((s) => !s.inTg);

  // Qiyin savollar matni
  const hardRows = (hard ?? []) as { question_id: number; wrong: number; answered: number }[];
  const { data: hq } = hardRows.length ? await admin.from("questions").select("id, stem").in("id", hardRows.map((h) => h.question_id)) : { data: [] };
  const stems = new Map((hq ?? []).map((q) => [Number(q.id), String(q.stem)]));

  return {
    today,
    students,
    hasTasks: students.some((s) => s.tasks.length > 0),
    doneCount: students.filter((s) => s.done).length,
    quiz: quiz ? { ...quiz, people: ranking.length } : null,
    onlyTg: onlyTg.map((t) => ({ id: Number(t.tg_user_id), name: t.name, username: t.username })),
    onlyApp: onlyApp.map((s) => ({ userId: s.userId, name: s.name, noTg: s.tgId == null })),
    debts: (debts ?? []) as { user_id: string; full_name: string; title: string; due_at: string }[],
    hard: hardRows.map((h) => ({ ...h, stem: stems.get(Number(h.question_id)) ?? "" })),
    openAnswers: await loadOpenAnswers(g.id, today),
  };
}
export type TeacherPanelData = Awaited<ReturnType<typeof loadTeacherPanel>>;

/** Bugungi kurs topshiriqlaridagi yozma (open) javoblar — avtomatik baho, ustoz tasdiqlaydi yoki o'zgartiradi */
async function loadOpenAnswers(groupId: number, day: string): Promise<OpenAnswer[]> {
  const admin = createSupabaseAdmin();
  const [{ data: asg }, { data: gc }] = await Promise.all([
    admin.from("assignments").select("id, course_items!inner(day)").eq("group_id", groupId).returns<{ id: number; course_items: { day: string } }[]>(),
    admin.from("group_courses").select("shift_days").eq("group_id", groupId).maybeSingle<{ shift_days: number }>(),
  ]);
  const shift = gc?.shift_days ?? 0;
  const ids = (asg ?? []).filter((a) => {
    const d = new Date(`${a.course_items.day}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + shift);
    return d.toISOString().slice(0, 10) === day;
  }).map((a) => a.id);
  if (!ids.length) return [];
  const [{ data: atts }, { data: mem }] = await Promise.all([
    admin.from("attempts").select("id, user_id").in("assignment_id", ids),
    admin.from("group_members").select("user_id, profiles!inner(full_name)").eq("group_id", groupId).returns<{ user_id: string; profiles: { full_name: string } }[]>(),
  ]);
  const names = new Map((mem ?? []).map((m) => [m.user_id, m.profiles.full_name]));
  const memberAtts = (atts ?? []).filter((a) => names.has(a.user_id as string));
  if (!memberAtts.length) return [];
  const { data: ans } = await admin.from("attempt_answers").select("attempt_id, question_id, response, is_correct, questions!inner(type, stem)")
    .in("attempt_id", memberAtts.map((a) => a.id)).eq("questions.type", "open").order("answered_at", { ascending: false }).limit(60)
    .returns<{ attempt_id: string; question_id: number; response: unknown; is_correct: boolean; questions: { type: string; stem: string } }[]>();
  const owner = new Map(memberAtts.map((a) => [a.id as string, a.user_id as string]));
  // Avval xato deb baholanganlar — ustoz ko'rib chiqishi kerak
  return (ans ?? []).map((a) => ({ attemptId: a.attempt_id, questionId: Number(a.question_id), name: names.get(owner.get(a.attempt_id) ?? "") ?? "—", stem: a.questions.stem, response: responseText(a.response).slice(0, 400), isCorrect: a.is_correct }))
    .sort((a, b) => Number(a.isCorrect) - Number(b.isCorrect));
}
