import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type MemberRow = {
  user_id: string; name: string; username: string | null; phone: string | null; joined_at: string; paid_until: string | null;
  last_day: string | null; done: number; avg: number | null;
};
export type GroupReport = { members: MemberRow[]; assignments7: number; active7: number; done7: number; avg: number | null; expiring: number };

const dayStr = (t: number) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });

/** Guruh jurnali: a'zolar, oxirgi faollik, vazifalar bajarilishi, o'rtacha natija, muddat */
export async function groupReport(groupId: number): Promise<GroupReport> {
  const admin = createSupabaseAdmin();
  const [{ data: mem }, { data: asg }] = await Promise.all([
    admin.from("group_members").select("user_id, joined_at, paid_until, profiles(full_name, telegram_username, phone)").eq("group_id", groupId)
      .returns<{ user_id: string; joined_at: string; paid_until: string | null; profiles: { full_name: string; telegram_username: string | null; phone: string | null } | null }[]>(),
    admin.from("assignments").select("id, created_at").eq("group_id", groupId).returns<{ id: number; created_at: string }[]>(),
  ]);
  const ids = (mem ?? []).map((m) => m.user_id);
  const asgIds = (asg ?? []).map((a) => a.id);
  const week = Date.now() - 7 * 86400_000;
  const [{ data: usage }, { data: tries }] = await Promise.all([
    ids.length ? admin.from("daily_usage").select("user_id, day").in("user_id", ids).gt("questions", 0).gte("day", dayStr(Date.now() - 60 * 86400_000)).returns<{ user_id: string; day: string }[]>() : { data: [] },
    ids.length && asgIds.length
      ? admin.from("attempts").select("user_id, assignment_id, correct_count, question_ids, finished_at").in("assignment_id", asgIds).not("finished_at", "is", null)
        .returns<{ user_id: string; assignment_id: number; correct_count: number | null; question_ids: number[]; finished_at: string }[]>()
      : { data: [] },
  ]);
  const last = new Map<string, string>();
  for (const u of usage ?? []) if ((last.get(u.user_id) ?? "") < u.day) last.set(u.user_id, u.day);
  const per = new Map<string, { done: Set<number>; pct: number[] }>();
  for (const t of tries ?? []) {
    const p = per.get(t.user_id) ?? { done: new Set(), pct: [] };
    p.done.add(t.assignment_id);
    if (t.question_ids?.length) p.pct.push((100 * (t.correct_count ?? 0)) / t.question_ids.length);
    per.set(t.user_id, p);
  }
  const members: MemberRow[] = (mem ?? []).map((m) => {
    const p = per.get(m.user_id);
    return {
      user_id: m.user_id, name: m.profiles?.full_name || "Ismsiz", username: m.profiles?.telegram_username ?? null, phone: m.profiles?.phone ?? null,
      joined_at: m.joined_at, paid_until: m.paid_until, last_day: last.get(m.user_id) ?? null,
      done: p?.done.size ?? 0, avg: p?.pct.length ? Math.round(p.pct.reduce((a, b) => a + b, 0) / p.pct.length) : null,
    };
  }).sort((a, b) => a.name.localeCompare(b.name));

  const recent = new Set((asg ?? []).filter((a) => Date.parse(a.created_at) >= week).map((a) => a.id));
  const done7 = (tries ?? []).filter((t) => recent.has(t.assignment_id)).length;
  const avgs = members.map((m) => m.avg).filter((x): x is number => x != null);
  return {
    members,
    assignments7: recent.size,
    active7: members.filter((m) => m.last_day && m.last_day >= dayStr(week)).length,
    done7,
    avg: avgs.length ? Math.round(avgs.reduce((a, b) => a + b, 0) / avgs.length) : null,
    expiring: members.filter((m) => m.paid_until && Date.parse(m.paid_until) - Date.now() < 3 * 86400_000).length,
  };
}
