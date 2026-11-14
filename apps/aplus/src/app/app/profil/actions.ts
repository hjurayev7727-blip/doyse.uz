"use server";
import { forgetChatScript } from "@/lib/bot/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { REGIONS } from "./regions";

const ProfileInput = z.object({
  full_name: z.string().trim().min(2, "Ism kamida 2 harf").max(80),
  goal: z.enum(["abituriyent", "oqituvchi", "boshqa"]).nullable(),
  region: z.enum(REGIONS).nullable(),
  script: z.enum(["latin", "cyrillic"]).optional(), // yozuv — tepadagi Lot/Кир tugmasida
});

export type SaveState = { ok: boolean; message: string } | null;

export async function saveProfile(_prev: SaveState, form: FormData): Promise<SaveState> {
  const { supabase, userId } = await requireUser();
  const parsed = ProfileInput.safeParse({
    full_name: form.get("full_name"),
    goal: form.get("goal") || null,
    region: form.get("region") || null,
    script: form.get("script") || undefined,
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Ma'lumot noto'g'ri" };

  // RLS + ustun GRANT'lari: foydalanuvchi faqat shu 4 ustunni va faqat o'z profilini o'zgartira oladi
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", userId);
  if (error) return { ok: false, message: "Saqlab bo'lmadi, qayta urinib ko'ring" };

  revalidatePath("/app", "layout");
  return { ok: true, message: "Saqlandi" };
}

export async function saveLeaderboardVisibility(form: FormData): Promise<void> {
  const { supabase, userId } = await requireUser();
  await supabase.from("profiles").update({ leaderboard_visible: form.get("visible") === "on" }).eq("id", userId);
  revalidatePath("/app/profil");
}

/** Headerdagi Lot/Кир almashtirgich */
export async function setScript(form: FormData): Promise<void> {
  const { supabase, userId } = await requireUser();
  const script = z.enum(["latin", "cyrillic"]).safeParse(form.get("script"));
  if (!script.success) return;
  const { data } = await supabase.from("profiles").update({ script: script.data }).eq("id", userId).select("telegram_id").maybeSingle<{ telegram_id: number | null }>();
  forgetChatScript(data?.telegram_id);
  revalidatePath("/app", "layout");
}
