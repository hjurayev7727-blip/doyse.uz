import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { serverNow } from "@/lib/dates";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { AnnForm, type AnnValues } from "../form";

export const metadata: Metadata = { title: "Admin · E’lon" };

// ISO → datetime-local (Toshkent)
const local = (s: string | null) => (s ? new Date(Date.parse(s) + 5 * 3600_000).toISOString().slice(0, 16) : "");

export default async function TahrirElon({ searchParams }: PageProps<"/admin/elonlar/tahrir">) {
  await requireRole("admin");
  const sp = await searchParams;
  const id = z.coerce.number().int().positive().safeParse(sp.id);
  let v: AnnValues = { title: "", body: "", tag: "yangilik", button_text: "", action: "", color: "gold", carousel: false, audience: "all", starts_at: "", ends_at: "", status: "draft" };
  if (id.success) {
    const { data } = await createSupabaseAdmin().from("announcements")
      .select("id, title, body, tag, button_text, action, color, carousel, audience, starts_at, ends_at, status").eq("id", id.data)
      .maybeSingle<Omit<AnnValues, "button_text" | "action" | "ends_at"> & { id: number; button_text: string | null; action: string | null; ends_at: string | null }>();
    if (!data) notFound();
    v = { ...data, button_text: data.button_text ?? "", action: data.action ?? "", starts_at: Date.parse(data.starts_at) > serverNow() ? local(data.starts_at) : "", ends_at: local(data.ends_at) };
  }
  return (
    <div className="mx-auto max-w-lg">
      <Link href="/admin/elonlar" className="mb-3 inline-block text-sm font-bold text-mute">← E’lonlar</Link>
      <AnnForm v={v} error={typeof sp.xato === "string" ? sp.xato : null} />
    </div>
  );
}
