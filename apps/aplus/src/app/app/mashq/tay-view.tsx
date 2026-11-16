// Tayyorlov (v8, 16.11 tasdiqlangan prototip): progress halqasi, zaif mavzular, modullar xarita-yo'li (→ slayderli oyna),
// butun fan bo'yicha mashqlar, sinov variantlari, O'yinlar (Duel — tez kunda, Blits).
import Link from "next/link";
import { Gauge } from "@/app/app/profil/view";
import { startMockExam, startVariant } from "../imtihon/actions";
import { startBlitz, startDaily, startDiagnostic, startReview, startSmart } from "./actions";
import { TayMap, type MapModule } from "@/components/v8/tay-map";
import { Ico } from "@/components/ico";

export type TayData = {
  premium: boolean;
  limit: number;
  planText: string;
  today: number;
  target: string;
  modules: MapModule[];
  weak: { slug: string | null; title: string; pct: number }[];
  reviewDue: number;
  diagnosticDone: boolean;
  /** oxirgi sinov varianti bo'yicha taxminiy daraja (C … A+) */
  grade?: string | null;
  dailyResult: string | null;
  blitzLeft: number | null;
  /** sinov variantlari: tugagan, ochiq yoki Premium */
  variants: { number: number; solved: boolean; locked: boolean }[];
  /** zaif/kuchli nuqtalar — mavzular bo'yicha (0..100, null — boshlanmagan) */
  dots: (number | null)[];
  notice?: string | null;
};

export function TayView({ d }: { d: TayData }) {
  const open = d.variants.filter((v) => !v.locked).length;
  return (
    <div className="P" data-lg="off" data-live>
      {d.notice && <p className="notice err" role="alert">{d.notice}</p>}
      {!d.diagnosticDone && <div className="lk"><span aria-hidden><Ico e="🔒" /></span><span><b>Takrorlash rejasi</b>Diagnostikadan keyin shu yerda bugungi 3 mavzu chiqadi</span></div>}
      <TayMap modules={d.modules} weak={d.diagnosticDone ? d.weak : []} limit={d.limit} planText={d.planText} today={d.today} target={d.target} />

      <div className="h2">Butun fan bo‘yicha</div>
      <form action={startSmart}>
        <button className="cd" style={{ width: "100%", textAlign: "left" }}>
          <span className="row"><span className="ic y" aria-hidden><Ico e="🎯" /></span><span className="tx"><b>Aqlli mashq</b><span className="sm">{d.reviewDue ? `${d.reviewDue} ta savol takrorlashni kutyapti` : "zaif mavzular va xatolardan"}</span></span><span className="pill">{d.reviewDue}</span></span>
          {d.dots.length > 0 && <>
            <span className="dotsw" aria-hidden>{d.dots.map((p, i) => <i key={i} style={{ background: p == null ? "var(--p-chip)" : p < 40 ? "var(--p-red)" : p < 70 ? "var(--p-brand)" : "var(--p-grn)" }} />)}</span>
            <span className="sm" style={{ display: "block", marginTop: 4 }}>🔴 zaif · 🟡 o‘rtacha · 🟢 kuchli · ⬜ boshlanmagan</span>
          </>}
        </button>
      </form>
      <form action={startDiagnostic}>
        <button className="cd row v8-diag">
          <span className="gm" aria-hidden><Gauge g={d.grade ?? null} /></span>
          <span className="tx"><b>Diagnostika</b><span className="sm">{d.grade ? `Oxirgi: ${d.grade} · ` : ""}{d.diagnosticDone ? "qayta topshirish" : "boshlanmagan · 12 savol"}</span>
            <span className="pill" style={{ marginTop: 6, display: "inline-flex" }}><Ico e="▶" /> Boshlash</span></span>
        </button>
      </form>
      <div className="two">
        <form action={startDaily}><button className="cd mini"><span className="ic o" aria-hidden><Ico e="📅" /></span><b>Kunlik test</b><span className="sm">{d.dailyResult ? `bugun ${d.dailyResult}` : "bugun ochiq"}</span></button></form>
        <form action={startReview}><button className="cd mini"><span className="ic r" aria-hidden><Ico e="❌" /></span><b>Xatolar ustida</b><span className="sm">{d.reviewDue} ta savol</span></button></form>
      </div>

      <div className="h2">Sinov · milliy sertifikat formatida {d.variants.length > 0 && <small>{open}/{d.variants.length} ochiq</small>}</div>
      <div className="cd">
        {!d.variants.length && <div className="sm">Sinov variantlari tez orada qo‘shiladi.</div>}
        {d.variants.length > 0 && <div className="vg">
          {d.variants.map((v) => v.locked ? (
            <Link key={v.number} className="lo" href={`/app/dokon?variant=${v.number}`} aria-label={`${v.number}-variant — tanga yoki Premium`}>{v.number}</Link>
          ) : (
            <form key={v.number} action={startVariant}>
              <input type="hidden" name="variant" value={v.number} />
              <button className={v.solved ? "dn" : ""} aria-label={`${v.number}-variant`}>{v.number}</button>
            </form>
          ))}
        </div>}
        <div className="two" style={{ marginTop: 10 }}>
          {d.premium ? <form action={startMockExam}><button className="pbtn wh lg-b sm2"><Ico e="🎲" /> Tasodifiy</button></form> : <Link className="pbtn wh lg-b sm2" href="/app/premium?from=mock"><Ico e="🎲" /> Tasodifiy</Link>}
          <Link className="pbtn wh lg-b sm2" href="/app/natijalar"><Ico e="🗂" /> Tarix</Link>
        </div>
      </div>

      <div className="h2">O‘yinlar</div>
      <div className="two">
        <Link className="poster p-duel" href="/app/duel"><span className="e" aria-hidden><Ico e="⚔️" /></span><small>ARENA</small><b>Duel</b><small>do‘st bilan 10 savol · g‘olibga 🪙10</small></Link>
        <form action={startBlitz} style={{ display: "grid" }}><button className="poster p-blits"><span className="e" aria-hidden><Ico e="⚡" /></span><small>ARENA</small><b>Blits</b><small>{d.blitzLeft === null ? "cheksiz" : d.blitzLeft > 0 ? "bugun 1 ta bepul" : "bugungi ishlatildi"}</small></button></form>
      </div>
    </div>
  );
}
