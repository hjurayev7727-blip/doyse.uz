// Premium sarlavhasi (v6g, dizayn/v6g/12): A'lobek, «A+ PREMIUM», imkoniyatlar ro'yxati (bepul bilan farqi).
import { Alobek } from "@/components/v6/alobek";
import { I } from "@/components/v6/ui";

export function PremiumHead({ premium, sub, features, me }: { premium: boolean; sub: string | null; features: [string, string, string][]; me?: { pct: number; days: number; gap: { label: string; gap: number } | null } | null }) {
  return (
    <>
      <div className="pm-top">
        <Alobek mood="wink" />
        <h1>
          <span className="kick2">A+ Premium</span><br />
          {premium ? "Premium faol" : "Cheksiz tayyorgarlik — imtihongacha"}
          {sub && <small>{sub}</small>}
        </h1>
      </div>
      {me && (
        <div className="me-line">
          <b>{me.pct}%</b>
          <p>Siz {me.days} kunda shu natijaga chiqdingiz.{me.gap ? ` ${me.gap.label} darajasigacha ${me.gap.gap} ball qoldi.` : " Endi uni saqlab qoling."}</p>
        </div>
      )}
      <div className="bens">
        {features.filter(([, free, pro]) => free !== pro).map(([f, , pro]) => (
          <div key={f} className="ben">
            <i><I id="check" className="" /></i>
            <span>{f}{pro !== "✓" && ` — ${pro}`}</span>
          </div>
        ))}
      </div>
    </>
  );
}
