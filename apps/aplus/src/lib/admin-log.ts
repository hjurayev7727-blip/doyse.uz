import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** Admin harakatlari jurnali (Faollik jurnali sahifasi). Hech qachon xato tashlamaydi. */
export async function logAdmin(actor: string | null, action: string, target?: string | number | null, detail: Record<string, unknown> = {}) {
  const { error } = await createSupabaseAdmin().from("admin_log").insert({ actor, action, target: target == null ? null : String(target), detail });
  if (error) console.error("admin_log", error.message);
}
