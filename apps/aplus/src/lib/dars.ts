import "server-only";
import { daysUntil } from "@/lib/dates";
import { EXAM_DATE } from "@/lib/plan";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** Dars tabi v2 (docs/KURS-REJA.md «Dars tabi v2»): kun kartasi, qarzlar, hafta, reyting, jonli quiz */

export type CourseTask = {
  assignmentId: number;
  groupId: number;
  day: string;
  kind: "quiz" | "vazifa" | "haftalik" | "modul";
  title: string;
  questionCount: number;
  writtenCount: number;
  dueAt: string;
  total: number;
  answered: number;
  correct: number;
  finishedAt: string | null;
};
export type DayMaterial = { id: number; day: string; topic: string | null; materials: { title: string; path: string }[]; keyNumbers: KeyNumber[] };
export type KeyNumber = { doc?: number; n: string; l: string };
export type LiveQuiz = { id: number; title: string; status: string; startedAt: string; total: number; mine: number | null; answered: number; place: number | null; people: number };
export type DayState = "done" | "partial" | "late" | "today" | "future" | "test" | "empty";

const TZ = "Asia/Tashkent";
/** Toshkent sanasi YYYY-MM-DD */
export const uzDate = (d: Date = new Date()) => d.toLocaleDateString("en-CA", { timeZone: TZ });
const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** Shu haftaning dushanbasi (Toshkent) */
export const weekStart = (today: string) => addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));

const WEEKDAY = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
const MONTH = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
export const dayLabel = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${WEEKDAY[d.getUTCDay()]}, ${d.getUTCDate()}-${MONTH[d.getUTCMonth()]}`;
};
/** Server lokalidan qat'i nazar: "8-oktabr, 23:59" */
export const dueLabel = (iso: string) => {
  const d = new Date(new Date(iso).toLocaleString("en-US", { timeZone: TZ }));
  return `${d.getDate()}-${MONTH[d.getMonth()]}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

/** Kechikish koeffitsienti (SQL late_factor bilan bir xil): muddatdan keyin 24 soat — 80%, keyin — 50% */
export const lateFactor = (finishedAt: string | number, dueAt: string) => {
  const f = typeof finishedAt === "number" ? finishedAt : Date.parse(finishedAt);
  const due = Date.parse(dueAt);
  return f <= due ? 1 : f <= due + 86400_000 ? 0.8 : 0.5;
};
/** Qarz izohi: hozir topshirsa necha foiz yoziladi */
export const lateNote = (dueAt: string, now = Date.now()) => {
  const until80 = Date.parse(dueAt) + 86400_000;
  return now <= until80 ? `Muddat o‘tdi · ${dueLabel(new Date(until80).toISOString())} gacha — 80% ball, keyin 50%` : "Muddat o‘tgan · 50% ball yoziladi";
};

const isLate = (t: CourseTask, now = Date.now()) => (t.finishedAt ? Date.parse(t.finishedAt) : now) > Date.parse(t.dueAt);
export const taskDone = (t: CourseTask) => t.finishedAt != null;

export function dayState(tasks: CourseTask[], day: string, today: string): DayState {
  if (!tasks.length) return day > today ? "future" : "empty";
  if (tasks.some((t) => t.kind === "modul" || t.kind === "haftalik") && day >= today) return day === today ? "today" : "test";
  if (day > today) return "future";
  const done = tasks.filter(taskDone);
  if (done.length === tasks.length) return done.some((t) => isLate(t)) ? "partial" : "done";
  if (day === today) return "today";
  return tasks.some((t) => Date.parse(t.dueAt) < Date.now() && !taskDone(t)) ? "late" : "partial";
}

export async function loadDars(userId: string, telegramId: number | null, groupIds: number[]) {
  const admin = createSupabaseAdmin();
  const today = uzDate();
  const monday = weekStart(today);
  const from = addDays(monday, -14);
  const to = addDays(monday, 6);

  const [{ data: prog }, { data: mats }, { data: reads }, { data: groups }, { data: courseAsg }] = await Promise.all([
    admin.rpc("dars_progress", { p_user: userId, p_from: from, p_to: to }),
    admin.from("group_homeworks").select("id, day, topic, materials, key_numbers").in("group_id", groupIds).gte("day", from).lte("day", to).order("day"),
    admin.from("dars_reads").select("homework_id").eq("user_id", userId),
    admin.from("groups").select("id, tg_chat_id, profiles!groups_teacher_id_fkey(telegram_id)").in("id", groupIds),
    admin.from("assignments").select("id").in("group_id", groupIds).not("course_item_id", "is", null).limit(1000),
  ]);
  const tasks: CourseTask[] = ((prog ?? []) as Record<string, unknown>[]).filter((r) => groupIds.includes(Number(r.group_id))).map((r) => ({
    assignmentId: Number(r.assignment_id),
    groupId: Number(r.group_id),
    day: String(r.day),
    kind: r.kind as CourseTask["kind"],
    title: String(r.title),
    questionCount: Number(r.question_count ?? 0),
    writtenCount: Number(r.written_count ?? 0),
    dueAt: String(r.due_at),
    total: Number(r.total ?? 0),
    answered: Number(r.answered ?? 0),
    correct: Number(r.correct ?? 0),
    finishedAt: (r.finished_at as string | null) ?? null,
  }));
  const materials: DayMaterial[] = ((mats ?? []) as { id: number; day: string; topic: string | null; materials: { title: string; path: string }[]; key_numbers: KeyNumber[] }[])
    .map((m) => ({ id: m.id, day: m.day, topic: m.topic, materials: m.materials ?? [], keyNumbers: m.key_numbers ?? [] }));
  const readIds = new Set((reads ?? []).map((r) => r.homework_id as number));
  const gs = (groups ?? []) as unknown as { tg_chat_id: number | null; profiles: { telegram_id: number | null } | null }[];
  const chatIds = gs.map((g) => g.tg_chat_id).filter((x): x is number => x != null);
  const teacherTg = gs.map((g) => g.profiles?.telegram_id).filter((x): x is number => x != null);

  // Bugungi yoki eng yaqin o'tgan dars kuni (dam olish kunlari — oxirgi dars)
  const days = [...new Set([...tasks.map((t) => t.day), ...materials.map((m) => m.day)])].sort();
  const current = days.includes(today) ? today : [...days].reverse().find((d) => d < today) ?? null;
  const next = days.find((d) => d > today) ?? null;

  const byDay = (d: string) => tasks.filter((t) => t.day === d);
  const week = Array.from({ length: 5 }, (_, i) => {
    const d = addDays(monday, i);
    return { day: d, label: ["Du", "Se", "Ch", "Pa", "Ju"][i], state: dayState(byDay(d), d, today) };
  });
  const debts = tasks.filter((t) => !taskDone(t) && Date.parse(t.dueAt) < Date.now()).sort((a, b) => b.day.localeCompare(a.day));

  const liveToday = chatIds.length ? await loadLiveQuiz(chatIds, telegramId, current ?? today, teacherTg) : null;

  return {
    today,
    monday,
    current,
    next,
    currentTasks: current ? byDay(current) : [],
    currentMaterial: current ? materials.find((m) => m.day === current) ?? null : null,
    readIds,
    week,
    debts,
    liveQuiz: liveToday,
    hasLiveQuiz: chatIds.length > 0,
    /** Kurs rejasidan kelgan topshiriqlar (ustozning alohida topshiriqlaridan ajratish uchun) */
    courseIds: new Set((courseAsg ?? []).map((a) => a.id as number)),
    pastDays: days.filter((d) => d < (current ?? today)).reverse().map((d) => ({ day: d, tasks: byDay(d), material: materials.find((m) => m.day === d) ?? null })),
  };
}
export type DarsData = Awaited<ReturnType<typeof loadDars>>;

/** Jonli quiz: o'sha kuni boshlangan oxirgi quiz, shaxsiy natija va o'rin */
export async function loadLiveQuiz(chatIds: number[], telegramId: number | null, day: string, excludeTg: number[] = []): Promise<LiveQuiz | null> {
  const admin = createSupabaseAdmin();
  const { data: q } = await admin.from("group_quizzes").select("id, title, status, started_at, total").in("chat_id", chatIds)
    .gte("started_at", `${day}T00:00:00+05:00`).lte("started_at", `${day}T23:59:59+05:00`).order("started_at", { ascending: false }).limit(1)
    .maybeSingle<{ id: number; title: string; status: string; started_at: string; total: number }>();
  if (!q) return null;
  const ranking = await quizRanking(q.id, excludeTg);
  const idx = telegramId ? ranking.findIndex((r) => r.tgId === telegramId) : -1;
  return { id: q.id, title: q.title, status: q.status, startedAt: q.started_at, total: q.total, mine: idx >= 0 ? ranking[idx].ok : null, answered: idx >= 0 ? ranking[idx].n : 0, place: idx >= 0 ? idx + 1 : null, people: ranking.length };
}

/** Quiz reytingi; excludeTg — ustoz(lar) Telegram ID'lari (ustoz qatnashsa ham hisobga kirmaydi) */
export async function quizRanking(quizId: number, excludeTg: number[] = []) {
  const skip = new Set(excludeTg.map(Number));
  // SQL'da yig'ilgan (migratsiya 097); qo'llanmagan bo'lsa — pastdagi eski yo'l
  const { data: agg, error } = await createSupabaseAdmin().rpc("quiz_ranking", { p_quiz: quizId });
  if (!error) {
    return ((agg ?? []) as { tg_user_id: number; name: string; ok: number; n: number }[])
      .map((r) => ({ tgId: Number(r.tg_user_id), name: r.name, ok: r.ok, n: r.n }))
      .filter((r) => !skip.has(r.tgId));
  }
  const { data } = await createSupabaseAdmin().from("group_quiz_answers").select("tg_user_id, name, username, is_correct, group_quiz_polls!inner(quiz_id)")
    .eq("group_quiz_polls.quiz_id", quizId).limit(10000).returns<{ tg_user_id: number; name: string; username: string | null; is_correct: boolean }[]>();
  const per = new Map<number, { tgId: number; name: string; ok: number; n: number }>();
  for (const r of data ?? []) {
    if (skip.has(Number(r.tg_user_id))) continue;
    const p = per.get(r.tg_user_id) ?? { tgId: r.tg_user_id, name: r.name || (r.username ? `@${r.username}` : "—"), ok: 0, n: 0 };
    p.n++;
    if (r.is_correct) p.ok++;
    per.set(r.tg_user_id, p);
  }
  return [...per.values()].sort((a, b) => b.ok - a.ok || b.n - a.n);
}

/** Guruhning haftalik reytingi (ball kamayish tartibida) */
export async function weekRating(groupId: number, monday: string) {
  const { data } = await createSupabaseAdmin().rpc("group_week_points", { p_group: groupId, p_from: monday });
  return ((data ?? []) as { user_id: string; full_name: string; course_pts: number; quiz_pts: number; total: number }[])
    .map((r) => ({ userId: r.user_id, name: r.full_name || "—", course: Number(r.course_pts), quiz: Number(r.quiz_pts), total: Number(r.total) }))
    .sort((a, b) => b.total - a.total);
}

/** Material PDF'lari uchun 1 soatlik havolalar */
export async function signMaterials(paths: string[]) {
  if (!paths.length) return [] as string[];
  const { data } = await createSupabaseAdmin().storage.from("materials").createSignedUrls(paths, 3600);
  return paths.map((_, i) => data?.[i]?.signedUrl ?? "");
}

export const daysToExam = () => daysUntil(EXAM_DATE);
