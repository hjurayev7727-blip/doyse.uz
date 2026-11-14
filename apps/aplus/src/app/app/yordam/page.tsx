import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { SUPPORT_DAILY_LIMIT } from "@/lib/support";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { SupportChat, type ChatMsg } from "./support-chat";

export const metadata: Metadata = { title: "Yordam" };

const since = (days: number) => new Date(Date.now() - days * 86400_000).toISOString();

/** Yordam markazi: AI yordamchi (tariflar, to'lov, sinov, Dars, qoidalar) va operator. Operator javoblari ham shu yerda */
export default async function HelpPage() {
  const { userId } = await requireUser();
  const { data } = await createSupabaseAdmin().from("support_messages").select("id, role, body, handoff, created_at")
    .eq("user_id", userId).in("role", ["user", "ai", "operator"])
    .gte("created_at", since(14))
    .order("created_at", { ascending: false }).limit(30).returns<ChatMsg[]>();

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Yordam</h1>
        <p className="text-sm text-mute">Tariflar, to‘lov, sinov, Dars va ilova haqida so‘rang. Yordamchi — kuniga {SUPPORT_DAILY_LIMIT} ta savol; kerak bo‘lsa operator ulanadi.</p>
      </div>
      <SupportChat initial={(data ?? []).reverse()} />
    </div>
  );
}
