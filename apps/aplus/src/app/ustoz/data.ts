import "server-only";
// Ustoz rejimi: joriy guruh (?g= yoki birinchi Telegram guruhli), huquq — guruh ustozi yoki admin (docs/ROLLAR.md)
import { redirect } from "next/navigation";
import { z } from "zod";
import { can, requireUser } from "@/lib/auth";
import { teacherGroups, type TeacherGroup } from "@/lib/dars-roles";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type UstozSP = Promise<Record<string, string | string[] | undefined>>;

export async function ustozContext(searchParams: UstozSP) {
  const ctx = await requireUser();
  const sp = await searchParams;
  const taught = await teacherGroups(ctx.userId);
  const isAdmin = can(ctx.profile, "groups");
  const pick = z.coerce.number().int().positive().safeParse(Array.isArray(sp.g) ? sp.g[0] : sp.g);
  let g: TeacherGroup | null = taught.find((x) => pick.success && x.id === pick.data) ?? null;
  // Admin istalgan guruhning Ustoz ko'rinishini ochadi (admin «Guruhlar» → guruh)
  if (!g && isAdmin && pick.success) {
    const { data } = await createSupabaseAdmin().from("groups").select("id, name, tg_chat_id, free_code, teacher_id").eq("id", pick.data).maybeSingle<TeacherGroup>();
    g = data;
  }
  g ??= taught.find((x) => x.tg_chat_id) ?? taught[0] ?? null;
  if (!g) redirect(isAdmin ? "/admin/guruhlar" : "/app?rejim=talaba");
  const groups = taught.some((x) => x.id === g!.id) ? taught : [g, ...taught];
  return { ...ctx, sp, g, groups, isAdmin };
}
