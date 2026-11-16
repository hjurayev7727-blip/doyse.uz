"use server";
// Ustoz paneli amallari (Dars tabi). Har biri: faqat shu guruh ustozi yoki «groups» huquqli admin.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { esc } from "@/lib/bot/api";
import { botApi, notifyUser } from "@/lib/bot/server";
import { can, requireUser } from "@/lib/auth";
import { uzDate } from "@/lib/dars";
import { appLink, finishQuiz, fullSync, startQuiz, type CourseGroup } from "@/lib/guruh";
import { sendCareReview, skipCareReview } from "@/lib/care";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type PanelState = { ok: boolean; message: string } | null;

async function ownGroup(form: FormData): Promise<CourseGroup | null> {
  const { userId, profile } = await requireUser();
  const id = z.coerce.number().int().positive().safeParse(form.get("group"));
  if (!id.success) return null;
  const { data: g } = await createSupabaseAdmin().from("groups").select("id, name, tg_chat_id, free_code, teacher_id").eq("id", id.data).maybeSingle<CourseGroup>();
  if (!g || (g.teacher_id !== userId && !can(profile, "groups"))) return null;
  return g;
}
const done = (message: string): PanelState => {
  revalidatePath("/ustoz", "layout");
  return { ok: true, message };
};
const fail = (message: string): PanelState => ({ ok: false, message });

/** Bugungi topshiriqni tugatmaganlarga botdan shaxsiy eslatma (soatiga 1 marta) */
export async function remindPending(_prev: PanelState, form: FormData): Promise<PanelState> {
  const g = await ownGroup(form);
  if (!g) return fail("Ruxsat yo‘q");
  const admin = createSupabaseAdmin();
  const hour = new Date().toISOString().slice(0, 13);
  const { error } = await admin.from("bot_notices").insert({ key: `tremind:${g.id}:${hour}` });
  if (error) return fail("Eslatma shu soatda yuborilgan — keyinroq qayta urinib ko‘ring.");
  const { data } = await admin.rpc("group_day_status", { p_group: g.id, p_day: uzDate() });
  const pending = ((data ?? []) as { user_id: string; total: number; done: number }[]).filter((r) => r.total > 0 && r.done < r.total);
  for (const r of pending) {
    await notifyUser(r.user_id, `⏰ <b>Ustozdan eslatma</b>\n\nBugungi topshiriqlar: ${r.done}/${r.total} bajarildi. Qolganini bugun tugating — to‘liq ball 🙂`, { text: "📚 Darsni ochish", path: "/app/dars" }, [], "group");
  }
  return done(pending.length ? `Eslatma ${pending.length} kishiga yuborildi.` : "Hamma bajargan — eslatma kerak emas.");
}

/** Jonli quizni hozir boshlash (bugungi savollar) */
export async function quizStartNow(_prev: PanelState, form: FormData): Promise<PanelState> {
  const g = await ownGroup(form);
  if (!g?.tg_chat_id) return fail("Guruh Telegramga bog‘lanmagan");
  const day = uzDate();
  const { data: q } = await createSupabaseAdmin().from("group_quizzes").select("id").eq("group_id", g.id).eq("day", day).limit(1).maybeSingle();
  if (q) return fail("Bugungi quiz allaqachon o‘tkazilgan yoki ketmoqda.");
  const id = await startQuiz(g, day);
  return id ? done("Quiz boshlandi — savollar 1 daqiqa ichida Telegram guruhda chiqadi.") : fail("Bugun uchun quiz savollari topilmadi.");
}

/** Ketayotgan quizni to'xtatish va natijani e'lon qilish */
export async function quizStopNow(_prev: PanelState, form: FormData): Promise<PanelState> {
  const g = await ownGroup(form);
  if (!g) return fail("Ruxsat yo‘q");
  const { data: q } = await createSupabaseAdmin().from("group_quizzes").select("id").eq("group_id", g.id).eq("status", "running").limit(1).maybeSingle<{ id: number }>();
  if (!q) return fail("Hozir quiz ketmayapti.");
  await finishQuiz(g, q.id);
  return done("Quiz yakunlandi, natija guruhga yuborildi.");
}

/** Bugungi kurs topshiriqlari muddatini hamma uchun +24 soat */
export async function extendToday(_prev: PanelState, form: FormData): Promise<PanelState> {
  const g = await ownGroup(form);
  if (!g) return fail("Ruxsat yo‘q");
  const admin = createSupabaseAdmin();
  const { data } = await admin.rpc("group_day_tasks", { p_group: g.id, p_day: uzDate() });
  if (!(data ?? []).length) return fail("Bugun kurs topshirig‘i yo‘q.");
  const { data: rows } = await admin.from("assignments").select("id, due_at, course_items!inner(day)").eq("group_id", g.id).gte("due_at", new Date(Date.now() - 2 * 86400_000).toISOString())
    .returns<{ id: number; due_at: string; course_items: { day: string } }[]>();
  const { data: gc } = await admin.from("group_courses").select("shift_days").eq("group_id", g.id).maybeSingle<{ shift_days: number }>();
  const today = uzDate();
  const todays = (rows ?? []).filter((r) => {
    const d = new Date(`${r.course_items.day}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + (gc?.shift_days ?? 0));
    return d.toISOString().slice(0, 10) === today;
  });
  for (const r of todays) await admin.from("assignments").update({ due_at: new Date(Date.parse(r.due_at) + 86400_000).toISOString() }).eq("id", r.id);
  return done(`Muddat ${todays.length} ta topshiriq uchun 24 soatga uzaytirildi.`);
}

/** Ilovadan Telegram guruhga e'lon (bot nomidan, «Darsni ochish» tugmasi bilan) */
export async function announce(_prev: PanelState, form: FormData): Promise<PanelState> {
  const g = await ownGroup(form);
  if (!g?.tg_chat_id) return fail("Guruh Telegramga bog‘lanmagan");
  const text = z.string().trim().min(2).max(1500).safeParse(form.get("text"));
  if (!text.success) return fail("E’lon matnini yozing (2–1500 belgi).");
  const api = botApi();
  if (!api) return fail("Bot sozlanmagan");
  try {
    await api.call("sendMessage", {
      chat_id: g.tg_chat_id, parse_mode: "HTML", link_preview_options: { is_disabled: true },
      text: `📣 <b>Ustozdan e’lon</b>\n\n${esc(text.data)}`,
      reply_markup: { inline_keyboard: [[{ text: "📚 Darsni ochish", url: appLink(g) }]] },
    });
  } catch {
    return fail("Telegramga yuborib bo‘lmadi.");
  }
  return done("E’lon Telegram guruhga yuborildi.");
}

/** Yozma javob: ustoz avtomatik bahoni tasdiqlaydi yoki o'zgartiradi */
export async function gradeOpen(_prev: PanelState, form: FormData): Promise<PanelState> {
  const g = await ownGroup(form);
  if (!g) return fail("Ruxsat yo‘q");
  const attemptId = z.uuid().safeParse(form.get("attempt"));
  const questionId = z.coerce.number().int().positive().safeParse(form.get("question"));
  const correct = form.get("correct") === "1";
  if (!attemptId.success || !questionId.success) return fail("Noto‘g‘ri so‘rov");
  const admin = createSupabaseAdmin();
  const { data: att } = await admin.from("attempts").select("user_id, assignments!inner(group_id)").eq("id", attemptId.data)
    .maybeSingle<{ user_id: string; assignments: { group_id: number } }>();
  if (!att || att.assignments.group_id !== g.id) return fail("Javob topilmadi");
  await admin.from("attempt_answers").update({ is_correct: correct, points: correct ? 1 : 0 }).eq("attempt_id", attemptId.data).eq("question_id", questionId.data);
  const { count } = await admin.from("attempt_answers").select("question_id", { count: "exact", head: true }).eq("attempt_id", attemptId.data).eq("is_correct", true);
  await admin.from("attempts").update({ correct_count: count ?? 0 }).eq("id", attemptId.data);
  return done(correct ? "Javob to‘g‘ri deb qabul qilindi." : "Javob xato deb belgilandi.");
}

/** Telegram ↔ ilova solishtirish va TG'da yo'qlarga shaxsiy havola */
export async function syncGroup(_prev: PanelState, form: FormData): Promise<PanelState> {
  const g = await ownGroup(form);
  if (!g?.tg_chat_id) return fail("Guruh Telegramga bog‘lanmagan");
  const r = await fullSync(g.id);
  return done(`Tekshirildi: ${r.checked} · ilovaga qo‘shildi: ${r.added} · havola yuborildi: ${r.invited}`);
}

/** SUPER: izoh/hisobot qoralamasini (tahrirlangan holda) o'quvchiga yuborish yoki o'tkazib yuborish */
export async function careReview(_prev: PanelState, form: FormData): Promise<PanelState> {
  const g = await ownGroup(form);
  if (!g) return fail("Ruxsat yo‘q");
  const id = z.coerce.number().int().positive().safeParse(form.get("id"));
  if (!id.success) return fail("Noto‘g‘ri so‘rov");
  if (form.get("op") === "skip") return (await skipCareReview(id.data, g.id)) ? done("O‘tkazib yuborildi.") : fail("Allaqachon hal qilingan");
  const text = String(form.get("text") ?? "").trim().slice(0, 3500);
  if (text.length < 2) return fail("Matn bo‘sh");
  return (await sendCareReview(id.data, g.id, text)) ? done("Yuborildi ✓") : fail("Allaqachon yuborilgan yoki topilmadi");
}

/** SUPER: barcha haftalik hisobot qoralamalarini o'zgartirmasdan yuborish */
export async function careSendAllWeekly(_prev: PanelState, form: FormData): Promise<PanelState> {
  const g = await ownGroup(form);
  if (!g) return fail("Ruxsat yo‘q");
  const { data } = await createSupabaseAdmin().from("care_reviews").select("id").eq("group_id", g.id).eq("kind", "hafta").eq("status", "draft");
  let n = 0;
  for (const r of data ?? []) if (await sendCareReview(Number(r.id), g.id, null)) n++;
  return done(`${n} ta hisobot yuborildi.`);
}

/** SUPER: ovozli xabarda javob berildi — savollar yopiladi */
export async function careQuestionsAnswered(_prev: PanelState, form: FormData): Promise<PanelState> {
  const g = await ownGroup(form);
  if (!g) return fail("Ruxsat yo‘q");
  // Faqat panelda ko'rsatilganlar (keyin kelganlari keyingi ro'yxatda qoladi)
  const ids = String(form.get("ids") ?? "").split(",").map(Number).filter((n) => Number.isSafeInteger(n) && n > 0);
  if (!ids.length) return fail("Savol yo‘q");
  const { data } = await createSupabaseAdmin().from("care_questions").update({ answered_at: new Date().toISOString() }).eq("group_id", g.id).in("id", ids).is("answered_at", null).select("id");
  return done(`${data?.length ?? 0} ta savol javob berildi deb belgilandi.`);
}
