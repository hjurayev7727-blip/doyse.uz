"use server";
// «Yangiliklar»: ko'rildi / bosildi (migratsiya 099). RLS — foydalanuvchi faqat o'ziga ko'rinadigan e'lonni belgilay oladi.
import { z } from "zod";
import { requireUser } from "@/lib/auth";

const Ids = z.array(z.number().int().positive()).max(50);

export async function markNewsSeen(ids: number[]) {
  const parsed = Ids.safeParse(ids);
  if (!parsed.success || !parsed.data.length) return;
  const { supabase } = await requireUser();
  await supabase.rpc("announcements_seen", { p_ids: parsed.data });
}

export async function markNewsClick(id: number) {
  const parsed = z.number().int().positive().safeParse(id);
  if (!parsed.success) return;
  const { supabase } = await requireUser();
  await supabase.rpc("announcement_click", { p_id: parsed.data });
}
