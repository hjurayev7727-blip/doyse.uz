"use server";
import { revalidatePath } from "next/cache";
import { topicQuestionCounts } from "@/lib/cached";
import { redirect } from "next/navigation";
import { z } from "zod";
import { can, requireRole, requireUser } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { notifyUser } from "@/lib/bot/server";
import { assignmentText, groupGuideText, topicTotals } from "@/lib/group-text";

// Barcha yozuvlar o'qituvchining o'z klienti orqali — RLS guruh egaligini tekshiradi.

export async function removeMember(form: FormData) {
  const { supabase } = await requireRole("teacher", "admin");
  const groupId = z.coerce.number().int().positive().parse(form.get("group"));
  const userId = z.uuid().parse(form.get("user"));
  await supabase.from("group_members").delete().eq("group_id", groupId).eq("user_id", userId);
  revalidatePath("/ustoz", "layout");
}

const AssignmentInput = z.object({
  group: z.coerce.number().int().positive(),
  title: z.string().trim().min(2, "Vazifa nomini yozing").max(100),
  topic: z.string().regex(/^[a-z0-9-]{1,80}$/, "Mavzuni tanlang"),
  count: z.coerce.number().int().min(5).max(50),
  due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
});

export async function createAssignment(form: FormData) {
  const { supabase } = await requireRole("teacher", "admin");
  const input = AssignmentInput.safeParse({
    group: form.get("group"),
    title: form.get("title"),
    topic: form.get("topic"),
    count: form.get("count"),
    due: form.get("due") ?? "",
  });
  const groupId = Number(form.get("group"));
  if (!input.success) redirect(`/ustoz/vazifa?g=${groupId}&xato=${encodeURIComponent(input.error.issues[0]?.message ?? "vazifa")}`);
  const { data: topic } = await supabase.from("topics").select("id, title").eq("slug", input.data.topic).maybeSingle<{ id: number; title: string }>();
  if (!topic) redirect(`/ustoz/vazifa?g=${groupId}&xato=mavzu`);
  // Mavzuda bor savollardan ko'p berib bo'lmaydi
  const [{ data: all }, { data: counts }] = await Promise.all([
    supabase.from("topics").select("id, parent_id").returns<{ id: number; parent_id: number | null }[]>(),
    topicQuestionCounts().then((data) => ({ data })),
  ]);
  const available = topicTotals(all ?? [], (counts ?? []) as { topic_id: number; total: number }[]).get(topic.id) ?? 0;
  if (input.data.count > available) {
    redirect(`/ustoz/vazifa?g=${groupId}&xato=${encodeURIComponent(`«${topic.title}» mavzusida ${available} ta savol bor — ${available} tadan ko'p berib bo'lmaydi.`)}`);
  }
  const { error } = await supabase.from("assignments").insert({
    group_id: input.data.group,
    title: input.data.title,
    mode: "assignment",
    topic_id: topic.id,
    question_count: input.data.count,
    // muddat — tanlangan kunning oxiri (Toshkent vaqti)
    due_at: input.data.due ? `${input.data.due}T23:59:59+05:00` : null,
  });
  if (error) redirect(`/ustoz/vazifa?g=${groupId}&xato=server`);
  // O'quvchilarga botda xabar
  const { data: members } = await supabase.from("group_members").select("user_id").eq("group_id", input.data.group).returns<{ user_id: string }[]>();
  const due = input.data.due ? new Date(`${input.data.due}T12:00:00+05:00`).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long" }) : null;
  const html = assignmentText({ title: input.data.title, topic: topic.title, count: input.data.count, due });
  for (const m of members ?? []) await notifyUser(m.user_id, html, { text: "📝 Vazifani boshlash", path: "/app" }, [], "group");
  revalidatePath("/ustoz", "layout");
}

/** Qo'llanmani guruhning barcha a'zolariga (qayta) yuborish */
export async function sendGroupGuide(form: FormData) {
  const { supabase } = await requireRole("teacher", "admin");
  const groupId = z.coerce.number().int().positive().parse(form.get("group"));
  const { data: g } = await supabase.from("groups").select("name, grants_premium").eq("id", groupId).maybeSingle<{ name: string; grants_premium: boolean }>();
  if (!g) redirect("/ustoz");
  const { data: members } = await supabase.from("group_members").select("user_id").eq("group_id", groupId).returns<{ user_id: string }[]>();
  for (const m of members ?? []) await notifyUser(m.user_id, groupGuideText(g.name, g.grants_premium), { text: "📚 Platformani ochish", path: "/app" }, [], "group");
  redirect(`/ustoz/guruh?g=${groupId}&yuborildi=${members?.length ?? 0}`);
}

export async function deleteAssignment(form: FormData) {
  const { supabase } = await requireRole("teacher", "admin");
  const id = z.coerce.number().int().positive().parse(form.get("id"));
  await supabase.from("assignments").delete().eq("id", id);
  revalidatePath("/ustoz", "layout");
}

export async function regenerateInvite(form: FormData) {
  const { supabase } = await requireRole("teacher", "admin");
  const groupId = z.coerce.number().int().positive().parse(form.get("group"));
  // regenerate_invite egalikni tekshiradi va kodni tasodifiy yaratadi
  await supabase.rpc("regenerate_invite", { p_group: groupId });
  revalidatePath("/ustoz", "layout");
}

export async function regenerateFreeCode(form: FormData) {
  const { supabase } = await requireRole("teacher", "admin");
  const groupId = z.coerce.number().int().positive().parse(form.get("group"));
  await supabase.rpc("regenerate_free_code", { p_group: groupId });
  revalidatePath("/ustoz", "layout");
}

export type MaterialState = { ok: boolean; message: string } | null;

/** Ustoz: kun materiali (PDF) yuklash — o'quvchilar Dars → O'qish'da ko'radi */
export async function uploadMaterial(_prev: MaterialState, form: FormData): Promise<MaterialState> {
  const { userId, profile } = await requireUser();
  const groupId = z.coerce.number().int().positive().safeParse(form.get("group"));
  const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).safeParse(form.get("day"));
  const title = z.string().trim().min(2).max(120).safeParse(form.get("title"));
  const file = form.get("file");
  if (!groupId.success || !day.success) return { ok: false, message: "Kunni tanlang" };
  if (!title.success) return { ok: false, message: "Material nomini yozing" };
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "PDF faylni tanlang" };
  if (file.type !== "application/pdf" || file.size > 4 * 1024 * 1024) return { ok: false, message: "Faqat PDF, 4 MB gacha (kattasini siqib yuklang)" };
  const admin = createSupabaseAdmin();
  const { data: g } = await admin.from("groups").select("id, teacher_id, tg_chat_id").eq("id", groupId.data).maybeSingle<{ id: number; teacher_id: string; tg_chat_id: number | null }>();
  if (!g || (g.teacher_id !== userId && !can(profile, "groups"))) return { ok: false, message: "Ruxsat yo‘q" };
  const safe = file.name.replace(/[^\w.-]+/g, "_").slice(-80);
  const path = `${day.data}/${g.id}-${Date.now()}-${safe}`;
  const { error: upErr } = await admin.storage.from("materials").upload(path, Buffer.from(await file.arrayBuffer()), { contentType: "application/pdf" });
  if (upErr) return { ok: false, message: "Yuklab bo‘lmadi, qayta urinib ko‘ring" };
  const { data: hw } = await admin.from("group_homeworks").select("id, materials").eq("group_id", g.id).eq("day", day.data).limit(1)
    .maybeSingle<{ id: number; materials: { title: string; path: string }[] }>();
  const item = { title: title.data, path };
  const { error } = hw
    ? await admin.from("group_homeworks").update({ materials: [...(hw.materials ?? []), item] }).eq("id", hw.id)
    : await admin.from("group_homeworks").insert({ group_id: g.id, chat_id: g.tg_chat_id ?? 0, day: day.data, title: `${day.data} — dars`, body: "", questions: [], due_at: `${day.data}T23:59:00+05:00`, materials: [item] });
  if (error) return { ok: false, message: "Saqlab bo‘lmadi" };
  revalidatePath("/ustoz", "layout");
  return { ok: true, message: "Yuklandi ✓ O‘quvchilar Dars → O‘qish’da ko‘radi" };
}
