import "server-only";
import { notifyUser } from "@/lib/bot/server";
import { welcomeCare } from "@/lib/care";
import { groupGuideText } from "@/lib/group-text";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** Yangi a'zoga qo'llanma (guruhga qo'shilganda). Hech qachon xato tashlamaydi. */
export async function sendGuideToMember(groupId: number, userId: string): Promise<void> {
  try {
    const { data: g } = await createSupabaseAdmin().from("groups").select("name, grants_premium, personal_care").eq("id", groupId).maybeSingle<{ name: string; grants_premium: boolean; personal_care: boolean }>();
    if (g) await notifyUser(userId, groupGuideText(g.name, g.grants_premium), { text: "📚 Platformani ochish", path: "/app" }, [], "group");
    // SUPER: ustozdan shaxsiy reja, bilim darajasi testi va ochiq topshiriqlar
    if (g?.personal_care) await welcomeCare(groupId, userId);
  } catch (e) {
    console.error("group guide", (e as Error).message);
  }
}
