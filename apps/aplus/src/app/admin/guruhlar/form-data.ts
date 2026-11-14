import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { groupCourseSettings } from "@/lib/group-request";

/** Guruh formasi uchun: ustozlar, kurs rejalari, bot admin bo'lgan Telegram guruhlar, umumiy tariflar */
export async function groupFormData() {
  const admin = createSupabaseAdmin();
  const [{ data: teachers }, { data: plans }, { data: chats }, common] = await Promise.all([
    admin.from("profiles").select("id, full_name, role").in("role", ["teacher", "admin"]).order("full_name").returns<{ id: string; full_name: string; role: string }[]>(),
    admin.from("course_plans").select("id, title").order("id", { ascending: false }).returns<{ id: number; title: string }[]>(),
    admin.from("bot_chats").select("chat_id, title").in("status", ["administrator", "creator"]).order("updated_at", { ascending: false }).returns<{ chat_id: number; title: string | null }[]>(),
    groupCourseSettings(),
  ]);
  return {
    teachers: (teachers ?? []).map((t) => ({ id: t.id, name: t.full_name || "Ismsiz", role: t.role })),
    plans: plans ?? [],
    chats: chats ?? [],
    common: common.options,
  };
}
