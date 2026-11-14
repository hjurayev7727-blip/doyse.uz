import "server-only";
// v7c: «Premium klub» — haftalik ustoz maslahati va yopiq musobaqa (app_settings.premium_klub, admin sozlamalarda tahrirlanadi)
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type Klub = { tip: string; contestId: number | null; updatedAt: string | null };

export async function loadKlub(): Promise<Klub> {
  const { data } = await createSupabaseAdmin().from("app_settings").select("value, updated_at").eq("key", "premium_klub")
    .maybeSingle<{ value: { tip?: string; contest_id?: number | null }; updated_at: string | null }>();
  return { tip: data?.value?.tip?.trim() ?? "", contestId: data?.value?.contest_id ?? null, updatedAt: data?.updated_at ?? null };
}
