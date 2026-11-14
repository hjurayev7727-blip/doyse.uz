"use server";
import { track } from "@/lib/analytics";
import { requireUser } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { startDiagnostic } from "../mashq/actions";

/** Tanishtiruv tugadi — belgilab, diagnostikani boshlaymiz */
export async function finishOnboarding() {
  const { userId } = await requireUser();
  await createSupabaseAdmin().from("profiles").update({ onboarded_at: new Date().toISOString() }).eq("id", userId).is("onboarded_at", null);
  track(userId, "onboarding.completed");
  await startDiagnostic();
}
