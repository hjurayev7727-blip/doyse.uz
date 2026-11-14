import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { loadLeague, untilReset } from "@/lib/league";
import { LigaView } from "./view";

export const metadata: Metadata = { title: "Haftalik liga" };

export default async function LigaPage() {
  const { supabase } = await requireUser();
  return <LigaView l={await loadLeague(supabase)} reset={untilReset()} />;
}
