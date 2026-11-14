import { dueLabel, lateFactor, lateNote, taskDone, type CourseTask, type DarsData } from "@/lib/dars";
import type { StepView } from "./ui";

const KIND_TITLE: Record<CourseTask["kind"], (t: CourseTask) => string> = {
  quiz: (t) => `Kunlik test · ${t.total || t.questionCount} savol`,
  vazifa: (t) => (t.writtenCount ? `Uy vazifasi · ${t.questionCount} test + ${t.writtenCount} yozma` : `Uy vazifasi · ${t.questionCount} test`),
  haftalik: () => "★ Haftalik test · sertifikat formati",
  modul: () => "★ Modul yakuniy testi · sertifikat formati",
};
const ORDER: CourseTask["kind"][] = ["quiz", "vazifa", "haftalik", "modul"];

export function taskTitle(t: CourseTask) {
  return KIND_TITLE[t.kind]?.(t) ?? t.title;
}

/** Kurs topshirig'i qadami: holat, izoh va natija */
export function taskStep(t: CourseTask, n: number, now = Date.now()): StepView {
  const overdue = Date.parse(t.dueAt) < now;
  const base = { key: `a${t.assignmentId}`, n, title: taskTitle(t), assignmentId: t.assignmentId };
  if (taskDone(t)) {
    const late = Date.parse(t.finishedAt!) > Date.parse(t.dueAt);
    return { ...base, state: "done", sub: late ? `Bajarildi · kechikkan, ball ${lateFactor(t.finishedAt!, t.dueAt) * 100}%` : "Bajarildi", score: t.total ? `${t.correct}/${t.total}` : undefined };
  }
  if (overdue) return { ...base, state: "late", sub: `${t.answered ? `${t.answered}/${t.total} · ` : ""}${lateNote(t.dueAt, now)}`, chip: "Topshirish" };
  if (t.answered > 0) return { ...base, state: "partial", sub: `${t.answered}/${t.total} javob · ${dueLabel(t.dueAt)} gacha`, chip: "Davom" };
  return { ...base, state: "todo", sub: `${dueLabel(t.dueAt)} gacha` };
}

/** Kun kartasining qadamlari: o'qish → kurs topshiriqlari → jonli quiz */
export function buildSteps(d: DarsData): StepView[] {
  const steps: StepView[] = [];
  const m = d.currentMaterial;
  if (m && m.materials.length) {
    const read = d.readIds.has(m.id);
    steps.push({ key: "read", n: 1, title: "O‘qish", sub: "PDF material", state: read ? "done" : "todo", href: `/app/dars/oqish/${m.id}` });
  }
  for (const t of [...d.currentTasks].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))) steps.push(taskStep(t, steps.length + 1));
  if (d.hasLiveQuiz && d.currentTasks.length && (d.liveQuiz || d.current === d.today)) {
    const q = d.liveQuiz;
    const n = steps.length + 1;
    if (!q) steps.push({ key: "live", n, title: "Jonli quiz · 21:00", sub: "Telegram guruhda · natija shu yerda chiqadi", state: "live" });
    else if (q.status === "running") steps.push({ key: "live", n, title: "Jonli quiz ketmoqda", sub: "Telegram guruhga o‘ting", state: "live" });
    else steps.push({ key: "live", n, title: "Jonli quiz · natija", sub: q.mine === null ? `Qatnashmadingiz · ${q.people} kishi` : `${q.place}-o‘rin · ${q.people} kishi`, state: q.mine === null ? "late" : "done", score: q.mine === null ? undefined : `${q.mine}/${q.total}`, href: `/app/dars/quiz/${q.id}` });
  }
  return steps;
}
