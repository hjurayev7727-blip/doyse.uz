import "server-only";
import { redirect } from "next/navigation";
import { can, requireUser, type Profile } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { isStaff } from "./sections";

/** Admin paneliga kirish: xodim roli yoki kamida bitta qo'shimcha huquq */
export async function requireStaff() {
  const ctx = await requireUser();
  if (!isStaff(ctx.profile.role, ctx.profile.perms)) redirect(ctx.profile.role === "teacher" ? "/ustoz" : "/app");
  return ctx;
}

export type Counts = { payments: number; requests: number; reports: number };

/** Kutilayotgan ishlar soni — rolga qarab (ustoz: faqat o'z guruhlari so'rovlari) */
export async function adminCounts(profile: Pick<Profile, "role" | "perms">, userId: string): Promise<Counts> {
  const admin = createSupabaseAdmin();
  const head = { count: "exact" as const, head: true };
  const role = profile.role;
  const isAdmin = can(profile, "payments");
  const content = ["admin", "author", "reviewer"].includes(role);
  let groupIds: number[] | null = null;
  if (!isAdmin && role === "teacher") {
    const { data } = await admin.from("groups").select("id").eq("teacher_id", userId).returns<{ id: number }[]>();
    groupIds = (data ?? []).map((g) => g.id);
  }
  const [payments, requests, reports] = await Promise.all([
    isAdmin ? admin.from("payments").select("*", head).eq("status", "pending").is("group_request_id", null).then((r) => r.count ?? 0) : 0,
    isAdmin || (groupIds && groupIds.length)
      ? (groupIds ? admin.from("group_requests").select("*", head).eq("status", "pending").in("group_id", groupIds) : admin.from("group_requests").select("*", head).eq("status", "pending")).then((r) => r.count ?? 0)
      : 0,
    content ? admin.from("reports").select("*", head).eq("status", "open").then((r) => r.count ?? 0) : 0,
  ]);
  return { payments, requests, reports };
}
