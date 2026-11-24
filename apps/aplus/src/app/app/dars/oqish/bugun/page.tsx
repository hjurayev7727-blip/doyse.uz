import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { uzDate } from "@/lib/dars";
import { darsGroupIds } from "@/lib/dars-roles";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** Guruh postidagi «O‘qish materiali» tugmasi (startapp=oqish): guruhning bugungi (yoki oxirgi) PDF materiali */
export default async function TodayReading() {
  const { userId } = await requireUser();
  const groups = await darsGroupIds(userId);
  if (!groups.length) redirect("/app/dars");
  const { data } = await createSupabaseAdmin().from("group_homeworks").select("id, materials")
    .in("group_id", groups).lte("day", uzDate()).order("day", { ascending: false }).limit(10)
    .returns<{ id: number; materials: unknown[] | null }[]>();
  const hw = (data ?? []).find((h) => h.materials?.length);
  redirect(hw ? `/app/dars/oqish/${hw.id}` : "/app/dars");
}
