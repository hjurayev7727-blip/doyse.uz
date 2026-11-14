import "server-only";
// v7 (25-poll): «Imtihongacha N kun» — admin umumiy sana qo'yadi (app_settings.exam_date = "YYYY-MM-DD"); bo'lmasa plan.ts dagi EXAM_DATE
import { EXAM_DATE } from "@/lib/plan";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export async function examDate(): Promise<Date> {
  const { data } = await createSupabaseAdmin().from("app_settings").select("value").eq("key", "exam_date").maybeSingle<{ value: string }>();
  const d = typeof data?.value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(data.value) ? new Date(`${data.value}T09:00:00+05:00`) : null;
  return d && !Number.isNaN(d.getTime()) ? d : EXAM_DATE;
}
