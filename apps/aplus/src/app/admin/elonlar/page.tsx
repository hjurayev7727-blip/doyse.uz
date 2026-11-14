import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { serverNow } from "@/lib/dates";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { AnnList, type AnnFilter, type AnnRow } from "./view";

export const metadata: Metadata = { title: "Admin · E’lonlar" };

const FILTERS: AnnFilter[] = ["all", "faol", "rejada", "qoralama"];

/** A+ tabidagi «Yangiliklar»: karusel va lenta e'lonlari */
export default async function Elonlar({ searchParams }: PageProps<"/admin/elonlar">) {
  await requireRole("admin");
  const sp = await searchParams;
  const filter = (FILTERS as string[]).includes(String(sp.holat)) ? (sp.holat as AnnFilter) : "all";
  const { data, error } = await createSupabaseAdmin().from("announcements")
    .select("id, title, tag, color, carousel, audience, status, starts_at, ends_at, views, clicks, updated_at")
    .order("starts_at", { ascending: false }).limit(100).returns<AnnRow[]>();
  const note = error ? "E’lonlar jadvali topilmadi — migratsiya 099 hali qo‘llanmagan." : typeof sp.xato === "string" ? sp.xato : null;
  return <AnnList rows={data ?? []} filter={filter} now={serverNow()} note={note} />;
}
