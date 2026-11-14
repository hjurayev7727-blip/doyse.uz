import type { Metadata } from "next";
import { requirePerm } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { FilterChips, PageHead } from "../_ui/blocks";
import { decideLeadAction, sendAllReengageAction } from "./actions";
import { LeadCard, type LeadRow } from "./lead-card";

export const metadata: Metadata = { title: "Admin · Lidlar" };

const F = { kut: "Kutmoqda", qaytarish: "🔁 Qaytarish", hot: "🔥 Issiq", hal: "Hal qilingan" } as const;

/** Lidlar: operatorga kelgan so'rovlar, AI xulosa va qoralama bilan. Yuborish — faqat inson tasdig'idan keyin */
export default async function Leads({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  await requirePerm("support");
  const raw = String((await searchParams).f ?? "");
  const f = (raw in F ? raw : "kut") as keyof typeof F;
  let q = createSupabaseAdmin().from("support_leads")
    .select("id, created_at, name, channel, question, summary, temp, reason, draft, cta, status, sent_text");
  q = f === "hal" ? q.neq("status", "pending") : q.eq("status", "pending");
  if (f === "hot") q = q.eq("temp", "hot");
  // «Kutmoqda» — faqat yordam so'rovlari; qaytarish qoralamalari alohida filtrda
  q = f === "qaytarish" ? q.in("kind", ["reengage3", "reengage7"]) : f === "kut" ? q.eq("kind", "support") : q;
  const { data } = await q.order("created_at", { ascending: false }).limit(100).returns<LeadRow[]>();
  const list = data ?? [];
  return (
    <div className="space-y-4">
      <PageHead title="Lidlar" sub="AI xulosa va javob qoralamasi. Foydalanuvchiga faqat siz tasdiqlagandan keyin ketadi." />
      <FilterChips active={f} items={Object.entries(F).map(([value, label]) => ({ value, label, href: `/admin/lidlar?f=${value}` }))} />
      {f === "qaytarish" && list.length > 0 && (
        <form action={sendAllReengageAction} className="card flex items-center justify-between gap-3">
          <span className="text-sm"><b>{list.length} ta qaytarish qoralamasi</b><br /><span className="text-mute">3 va 7 kun kirmaganlarga shaxsiy xabar. Ko‘rib chiqing, keraksizini rad eting.</span></span>
          <button className="btn-gold shrink-0 px-4! py-2.5! text-sm!">Hammasini yuborish</button>
        </form>
      )}
      {!list.length && <p className="card text-center text-sm text-mute">Hozircha lid yo‘q.</p>}
      <ul className="space-y-2.5">{list.map((l) => <li key={l.id}><LeadCard lead={l} action={decideLeadAction} /></li>)}</ul>
    </div>
  );
}
