import "server-only";
// Operator va ogohlantirish xabarlari qayerga boradi: TELEGRAM_ADMIN_CHAT_ID bo'lsa — o'sha chat,
// aks holda xodimlarning shaxsiy chatlari (admin + kerakli huquqi borlar).
import { adminChatId } from "@/lib/env";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** Xabar yuboriladigan chatlar. perm — admin'dan tashqari kimlar qabul qiladi (masalan, "support") */
export async function staffChats(perm?: string): Promise<number[]> {
  const chat = adminChatId();
  if (chat) return [chat];
  let q = createSupabaseAdmin().from("profiles").select("telegram_id").not("telegram_id", "is", null).is("blocked_at", null);
  q = perm ? q.or(`role.eq.admin,perms.cs.{${perm}}`) : q.eq("role", "admin");
  const { data } = await q.limit(20).returns<{ telegram_id: number }[]>();
  return [...new Set((data ?? []).map((r) => Number(r.telegram_id)))];
}

/** Shu Telegram hisobi operator sifatida javob bera oladimi: admin yoki «support» huquqi (bloklanmagan) */
export async function operatorProfile(telegramId: number): Promise<{ id: string; full_name: string } | null> {
  const { data } = await createSupabaseAdmin().from("profiles").select("id, full_name, role, perms, blocked_at").eq("telegram_id", telegramId)
    .maybeSingle<{ id: string; full_name: string; role: string; perms: string[] | null; blocked_at: string | null }>();
  if (!data || data.blocked_at) return null;
  return data.role === "admin" || (data.perms ?? []).includes("support") ? { id: data.id, full_name: data.full_name } : null;
}
