import "server-only";
import { notifyUser } from "@/lib/bot/server";
import { courseMorningText, coursePendingText } from "@/lib/course-text";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** 06:00: bugungi kurs topshiriqlarini ochadi va guruh a'zolariga xabar beradi. Hech qachon xato tashlamaydi. */
export async function openCourseDay(): Promise<{ opened: number; notified: number }> {
  let notified = 0;
  try {
    const admin = createSupabaseAdmin();
    const { data, error } = await admin.rpc("open_course_items");
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as { group_id: number; assignment_id: number; kind: string; title: string }[];
    const byGroup = new Map<number, { kind: string; title: string }[]>();
    for (const r of rows) byGroup.set(r.group_id, [...(byGroup.get(r.group_id) ?? []), { kind: r.kind, title: r.title }]);
    for (const [groupId, items] of byGroup) {
      const { data: members } = await admin.from("group_members").select("user_id").eq("group_id", groupId).returns<{ user_id: string }[]>();
      for (const m of members ?? []) {
        await notifyUser(m.user_id, courseMorningText(items), { text: "📚 Boshlash", path: "/app" }, [], "group");
        notified++;
      }
    }
    return { opened: rows.length, notified };
  } catch (e) {
    console.error("openCourseDay", (e as Error).message);
    return { opened: 0, notified };
  }
}

/** 20:00: kurs topshirig'ini tugatmaganlarga bitta eslatma. Hech qachon xato tashlamaydi. */
export async function remindCoursePending(): Promise<number> {
  let n = 0;
  try {
    const { data } = await createSupabaseAdmin().rpc("course_pending");
    for (const r of (data ?? []) as { user_id: string; titles: string[] }[]) {
      await notifyUser(r.user_id, coursePendingText(r.titles), { text: "📚 Davom etish", path: "/app" }, [], "group");
      n++;
    }
  } catch (e) {
    console.error("remindCoursePending", (e as Error).message);
  }
  return n;
}

