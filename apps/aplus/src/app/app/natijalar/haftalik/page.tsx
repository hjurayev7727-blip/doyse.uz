import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { topicIcon, Ill } from "@/components/v6/ui";
import { PLAN_DAYS, type WeeklyData } from "@/lib/weekly-text";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "Haftalik tahlil" };

const fmt = (d: string) => new Date(`${d}T12:00:00+05:00`).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long" });

/** v7 (Profil → Natijalar): haftalik shaxsiy tahlil. Bepulda 1-zaif mavzu ochiq, qolgani xira — Premium */
export default async function Haftalik() {
  const { supabase, profile } = await requireUser();
  const [{ data: rep }, { data: premium }] = await Promise.all([
    supabase.from("weekly_reports").select("week_start, data").eq("user_id", profile.id).order("week_start", { ascending: false }).limit(1)
      .maybeSingle<{ week_start: string; data: WeeklyData }>(),
    supabase.rpc("is_premium"),
  ]);
  const d = rep?.data && "weak" in rep.data ? rep.data : null;
  if (!rep || !d) {
    return (
      <div className="A sec-prof" data-live>
        <div className="body enter">
          <div className="card wk-empty">
            <h5><Ico e="📊" /> Haftalik tahlil</h5>
            <p>Har yakshanba 20:00 da shu yerda paydo bo‘ladi: zaif mavzular, taxminiy ball va 7 kunlik reja. Buning uchun haftada kamida 20 ta savol yeching.</p>
            <Link href="/app/mashq" className="btn gold mt-3" style={{ height: 52, fontSize: 16 }}>Mashq qilish</Link>
          </div>
        </div>
      </div>
    );
  }
  const end = new Date(Date.parse(`${rep.week_start}T12:00:00+05:00`) + 6 * 86_400_000).toLocaleDateString("en-CA");
  const [first, ...restWeak] = d.weak;
  const Rest = (
    <>
      {restWeak.length > 0 && (
        <div className="card"><div className="topics">
          {restWeak.map((w) => (
            <div key={w.title} className="tp y"><Ill id={topicIcon(w.title)} className="ti" /><span>{w.title}</span><b>{w.pct}%</b><div className="bar"><i style={{ width: `${w.pct}%` }} /></div>{w.why && <p className="why">{w.why}</p>}</div>
          ))}
        </div></div>
      )}
      {d.strong.length > 0 && (
        <div className="card"><h5>Kuchli mavzular</h5><div className="topics">
          {d.strong.map((w) => (
            <div key={w.title} className="tp g"><Ill id={topicIcon(w.title)} className="ti" /><span>{w.title}</span><b>{w.pct}%</b><div className="bar"><i style={{ width: `${w.pct}%` }} /></div></div>
          ))}
        </div></div>
      )}
      {d.plan.length > 0 && (
        <div className="card"><h5>Keyingi hafta</h5>
          <div className="days7">{d.plan.map((p, i) => <span key={i}><b>{p.day || PLAN_DAYS[i]}</b>{p.topic}</span>)}</div>
        </div>
      )}
    </>
  );
  return (
    <div className="A sec-prof" data-live>
      <div className="body enter">
        <p className="wk-d">{fmt(rep.week_start)} – {fmt(end)}</p>
        <h1 className="wk-t">{d.headline}</h1>
        {d.score != null && (
          <div className="wk-hero"><div className="big">{d.score}</div><p>Taxminiy ball<span>{d.next ? `${d.next.label} gacha ${d.next.gap} ball qoldi` : "Eng yuqori daraja"}</span></p></div>
        )}
        {first && (
          <div className="card"><h5>Zaif mavzular</h5><div className="topics">
            <div className="tp r"><Ill id={topicIcon(first.title)} className="ti" /><span>{first.title}</span><b>{first.pct}%</b><div className="bar"><i style={{ width: `${first.pct}%` }} /></div></div>
          </div>{first.why && <p className="why">{first.why}</p>}</div>
        )}
        {premium ? Rest : (
          <div className="lockd">
            <div className="in" aria-hidden>{Rest}</div>
            <div className="ov">
              <b>Yana {Math.max(0, restWeak.length)} mavzu va 7 kunlik reja</b>
              <Link href="/app/premium?from=haftalik" className="btn gold" style={{ height: 52, fontSize: 16, width: "auto", padding: "0 22px" }}>Premium bilan ochish</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
