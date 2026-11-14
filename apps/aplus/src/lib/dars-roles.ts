import "server-only";
import { cache } from "react";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** Dars rollari (docs/KURS-REJA-TG-DARS-v3.md «Rollar»): talaba — a'zo bo'lgan guruhlar, ustoz — o'zi boshqaradigan guruhlar */
export type TeacherGroup = { id: number; name: string; tg_chat_id: number | null; free_code: string | null; teacher_id: string };

export async function studentGroupIds(userId: string): Promise<number[]> {
  const { data } = await createSupabaseAdmin().from("group_members").select("group_id").eq("user_id", userId);
  return (data ?? []).map((r) => r.group_id as number);
}

/** Bir so'rov ichida (layout + sahifa) bir marta */
export const teacherGroups = cache(async (userId: string): Promise<TeacherGroup[]> => {
  const { data } = await createSupabaseAdmin().from("groups").select("id, name, tg_chat_id, free_code, teacher_id").eq("teacher_id", userId).is("archived_at", null).order("id")
    .returns<TeacherGroup[]>();
  return data ?? [];
});

/** Material, quiz va o'tgan kunlarni ko'rish huquqi: a'zo yoki shu guruh ustozi */
export async function darsGroupIds(userId: string): Promise<number[]> {
  const [s, t] = await Promise.all([studentGroupIds(userId), teacherGroups(userId)]);
  return [...new Set([...s, ...t.map((g) => g.id)])];
}
