import "server-only";
// Cron/bot qadamidagi xatoni qayd qiladi (ops_failures) — tick'dagi ops tekshiruvi adminga yetkazadi. Hech qachon xato tashlamaydi.
import { createSupabaseAdmin } from "@/lib/supabase/server";

export async function recordFailure(job: string, e: unknown): Promise<void> {
  const msg = e instanceof Error ? e.message : String(e);
  console.error(job, msg);
  try {
    await createSupabaseAdmin().from("ops_failures").insert({ job: job.slice(0, 80), error: msg.slice(0, 1000) });
  } catch {
    // baza ham ishlamasa — faqat log
  }
}

/** `.catch(failed("morning"))` — qadam xatosini qayd qilib, davom etish */
export const failed = (job: string) => (e: unknown) => recordFailure(job, e);
