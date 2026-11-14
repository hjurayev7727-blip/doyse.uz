"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logAdmin } from "@/lib/admin-log";
import { requirePerm } from "@/lib/auth";
import { botApi } from "@/lib/bot/server";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { decideLead } from "@/lib/support-server";

const Form = z.object({ id: z.coerce.number().int().positive(), do: z.enum(["send", "reject"]), text: z.string().trim().max(3500).optional() });

/** Inson tasdig'i: qoralama (yoki tahrirlangan matn) faqat shu amaldan keyin foydalanuvchiga ketadi */
export async function decideLeadAction(form: FormData) {
  const { userId, profile } = await requirePerm("support");
  const f = Form.parse({ id: form.get("id"), do: form.get("do"), text: form.get("text") ?? undefined });
  const api = botApi();
  if (!api) throw new Error("Bot sozlanmagan");
  const { data: lead } = await createSupabaseAdmin().from("support_leads").select("draft").eq("id", f.id).maybeSingle<{ draft: string }>();
  // Matn qoralamadan farq qilsa — «edited», aks holda «sent»
  const text = f.do === "send" && f.text && f.text !== lead?.draft ? f.text : undefined;
  const r = await decideLead(api, f.id, { id: userId, full_name: profile.full_name }, f.do, text);
  if (!r.ok) throw new Error(r.msg);
  await logAdmin(userId, f.do === "send" ? "lead_send" : "lead_reject", f.id, text ? { edited: true } : {});
  revalidatePath("/admin/lidlar");
}

/** Qaytarish qoralamalari: barcha kutayotganlarni bir bosishda yuborish (operator ro'yxatni ko'rib chiqqandan keyin) */
export async function sendAllReengageAction() {
  const { userId, profile } = await requirePerm("support");
  const api = botApi();
  if (!api) throw new Error("Bot sozlanmagan");
  const { data } = await createSupabaseAdmin().from("support_leads").select("id").in("kind", ["reengage3", "reengage7"]).eq("status", "pending")
    .order("created_at").limit(100).returns<{ id: number }[]>();
  let sent = 0;
  for (const l of data ?? []) {
    const r = await decideLead(api, l.id, { id: userId, full_name: profile.full_name }, "send");
    if (r.ok) sent++;
  }
  await logAdmin(userId, "lead_send_all", null, { name: `qaytarish: ${sent}` });
  revalidatePath("/admin/lidlar");
}
