import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { fmtWhen } from "@/lib/dates";
import { loadKlub } from "@/lib/premium-klub";
import { Emblem } from "@/components/v7/kristall";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "Premium klub" };

/** v7c: faqat Premium a'zolar — haftalik ustoz maslahati, yopiq musobaqa, haftalik tahlil */
export default async function PremiumKlub() {
  const { supabase } = await requireUser();
  const { data: premium } = await supabase.rpc("is_premium");
  if (!premium) redirect("/app/premium?from=klub");
  const klub = await loadKlub();
  const { data: contest } = klub.contestId
    ? await supabase.from("contests").select("id, title, starts_at").eq("id", klub.contestId).maybeSingle<{ id: number; title: string; starts_at: string }>()
    : { data: null };
  return (
    <div className="A sec-aplus" data-live>
      <div className="body enter">
        <div className="klub-h"><Emblem size="s" /><h1>Premium klub<small>Faqat Premium a’zolar uchun</small></h1></div>
        <div className="card klub-c">
          <h5><Ico e="👨‍🏫" /> Bu haftaning ustoz maslahati</h5>
          <p>{klub.tip || "Yangi maslahat yakshanba kuni chiqadi."}</p>
        </div>
        <div className="card klub-c">
          <h5><Ico e="🏆" /> Yopiq musobaqa</h5>
          {contest ? (
            <>
              <p><b>{contest.title}</b> · {fmtWhen(contest.starts_at)}</p>
              <Link href={`/app/musobaqa/${contest.id}`} className="btn gold mt-3" style={{ height: 52, fontSize: 16 }}>Qatnashaman</Link>
            </>
          ) : <p>Keyingi yopiq musobaqa e’lon qilinganda shu yerda chiqadi.</p>}
        </div>
        <Link href="/app/natijalar/haftalik" className="card klub-c block">
          <h5><Ico e="📊" /> Haftalik shaxsiy tahlil</h5>
          <p>Barcha zaif mavzular va 7 kunlik reja — har yakshanba 20:00.</p>
        </Link>
      </div>
    </div>
  );
}
