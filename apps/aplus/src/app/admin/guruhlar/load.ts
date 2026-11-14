import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import type { GroupForMenu } from "./menu-items";

type Raw = {
  id: number; name: string; teacher_id: string; seats: number | null; options: GroupForMenu["options"] | null; tg_chat_id: number | null; tg_title: string | null;
  grants_premium: boolean; accepts_requests: boolean; archived_at: string | null; invite_code: string; free_code: string; created_at: string; billing_day: number | null;
  profiles: { full_name: string; teacher_share: number | null } | null; group_courses: { plan_id: number; course_plans: { title: string } | null } | null; group_members: { count: number }[];
};
export type GroupFull = GroupForMenu & { tg_title: string | null; teacher_name: string; plan_title: string | null; archived_at: string | null };

const SELECT = "id, name, teacher_id, seats, options, tg_chat_id, tg_title, grants_premium, accepts_requests, archived_at, invite_code, free_code, created_at, billing_day, profiles!groups_teacher_id_fkey(full_name, teacher_share), group_courses(plan_id, course_plans(title)), group_members(count)";

function map(g: Raw, common: GroupForMenu["options"]): GroupFull {
  return {
    id: g.id, name: g.name, teacher_id: g.teacher_id, seats: g.seats, options: g.options?.length ? g.options : common, tg_chat_id: g.tg_chat_id, tg_title: g.tg_title,
    plan_id: g.group_courses?.plan_id ?? null, plan_title: g.group_courses?.course_plans?.title ?? null, share: g.profiles?.teacher_share ?? null,
    grants_premium: g.grants_premium, accepts_requests: g.accepts_requests, billing_day: g.billing_day, invite_code: g.invite_code, free_code: g.free_code,
    members: g.group_members[0]?.count ?? 0, archived: Boolean(g.archived_at), archived_at: g.archived_at, teacher_name: g.profiles?.full_name ?? "—",
  };
}

export async function loadGroups(opts: { archived: boolean; teacher?: string }, common: GroupForMenu["options"]): Promise<GroupFull[]> {
  let q = createSupabaseAdmin().from("groups").select(SELECT);
  q = opts.archived ? q.not("archived_at", "is", null) : q.is("archived_at", null);
  if (opts.teacher) q = q.eq("teacher_id", opts.teacher);
  const { data } = await q.order("created_at", { ascending: false }).returns<Raw[]>();
  return (data ?? []).map((g) => map(g, common));
}

export async function loadGroup(id: number, common: GroupForMenu["options"]): Promise<GroupFull | null> {
  const { data } = await createSupabaseAdmin().from("groups").select(SELECT).eq("id", id).maybeSingle<Raw>();
  return data ? map(data, common) : null;
}
