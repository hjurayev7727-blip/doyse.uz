"use server";
import { revalidatePath } from "next/cache";
import { logAdmin } from "@/lib/admin-log";
import { requireRole } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type TextsState = { ok: boolean; message: string } | null;

/** Bot matnlari: bo'sh maydon — standart matn */
export async function saveBotTexts(_prev: TextsState, form: FormData): Promise<TextsState> {
  const { userId } = await requireRole("admin");
  const value: Record<string, string> = {};
  for (const k of ["welcome", "morning", "evening"]) {
    const v = String(form.get(k) ?? "").trim().slice(0, 1500);
    if (v) value[k] = v;
  }
  const { error } = await createSupabaseAdmin().from("app_settings").upsert({ key: "bot_texts", value, updated_by: userId }, { onConflict: "key" });
  if (error) return { ok: false, message: error.message };
  await logAdmin(userId, "bot_texts", null, { name: Object.keys(value).join(",") || "standart" });
  revalidatePath("/admin/bot-matnlar");
  return { ok: true, message: "Saqlandi — keyingi xabarlardan boshlab ishlaydi" };
}
