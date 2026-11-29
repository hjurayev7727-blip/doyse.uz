// Natija (v8, 16.11 prototip): baholash varaqasi — «O‘TDI / YANA MASHQ» muhri, Doysecha, ball; savollar lentasi;
// mavzular bo'yicha; keyingi qadam. Pastda (children) — Premium/kanal takliflari va savollar tahlili.
import Link from "next/link";
import type { ReactNode } from "react";
import { Alobek } from "@/components/v6/alobek";
import { ShareLink } from "@/components/v8/client";
import { startPractice, startReview, startSmart } from "../../../actions";
import { Ico } from "@/components/ico";

export type NatijaData = {
  firstName: string;
  title: string;
  pct: number;
  correct: number;
  total: number;
  duration: string | null;
  topics: { title: string; ok: number; n: number }[];
  /** «Yana N ta savol» uchun mavzu */
  topicSlug: string | null;
  mode: string;
  /** v8: savollar lentasi — har savol natijasi (null — javobsiz) */
  lenta?: (boolean | null)[];
  /** v8: shu urinish uchun Doyse hamyoniga berilgan tanga (Telegram bog'langan bo'lsa) */
  coins?: number;
};

export function NatijaView({ d, children }: { d: NatijaData; children?: ReactNode }) {
  const wrong = d.total - d.correct;
  const pass = d.pct >= 60;
  const msg = d.pct >= 80 ? "Zo‘r natija! Shu tempda A+ yaqin." : d.pct >= 50 ? "Yaxshi! Xatolarni Aqlli mashqqa qo‘shdim." : "Hechqisi yo‘q — xatolar ustida ishlaymiz.";
  return (
    <div className="mx-auto max-w-2xl">
      <div className="P" data-lg="off" data-live>
        <div className="verd">
          <span className="k">Baholash varaqasi · {d.title}</span>
          <span className={`stamp ${pass ? "ok" : "no"}`}>{pass ? "O‘TDI" : "YANA MASHQ"}</span>
          <div className="row" style={{ alignItems: "flex-end" }}>
            <Alobek mood={d.pct >= 80 ? "proud" : d.pct >= 50 ? "joy" : "sad"} className="dcs" />
            <div className="tx"><div className="sc">{d.correct}/{d.total}</div><b>{d.pct}% to‘g‘ri{d.duration ? ` · ${d.duration}` : ""}</b></div>
          </div>
          <span style={{ fontWeight: 700, fontSize: 14 }}>{d.firstName ? `${d.firstName}, ` : ""}{msg}</span>
        </div>
        {d.coins ? (
          <>
            <div className="v8-cfly" aria-hidden><span>🪙</span><span>🪙</span><span>🪙</span></div>
            <div className="v8-chips"><span><Ico e="🪙" /> +{d.coins} tanga</span><span><Ico e="🎯" /> {d.pct}%</span></div>
          </>
        ) : null}
        {d.lenta && d.lenta.length > 0 && (
          <>
            <div className="h2" style={{ marginTop: 0 }}>Savollar lentasi <small>bosing — izoh</small></div>
            <div className="lenta">{d.lenta.map((v, i) => <a key={i} href={`#q${i + 1}`} className={v == null ? "nn" : v ? "ok" : "no"} aria-label={`${i + 1}-savol: ${v == null ? "javobsiz" : v ? "to‘g‘ri" : "xato"}`}>{i + 1}{v == null ? "" : v ? "✓" : "✗"}</a>)}</div>
          </>
        )}
        {wrong > 0 ? (
          <form action={startReview}><button className="pbtn yl">Yana mashq · xatolar →</button></form>
        ) : d.topicSlug ? (
          <form action={startPractice}><input type="hidden" name="slug" value={d.topicSlug} /><input type="hidden" name="n" value={d.total} /><button className="pbtn yl">Yana {d.total} ta savol →</button></form>
        ) : (
          <form action={startSmart}><button className="pbtn yl">Aqlli mashq →</button></form>
        )}
        {d.mode === "daily" && <p className="sm" style={{ textAlign: "center", margin: 0 }}>Keyingi kunlik test ertaga ochiladi.</p>}
        <div className="two">
          <ShareLink className="pbtn wh lg-b sm2" url={`https://t.me/${process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "aplushuquq_bot"}?startapp`} text={`Doyse · A+: ${d.title} — ${d.correct}/${d.total} (${d.pct}%). Sen ham sinab ko‘r!`} label="📤 Ulashish" />
          <Link href="/app" className="pbtn wh lg-b sm2">Bosh sahifa</Link>
        </div>
        {d.topics.length > 0 && (
          <div className="cd">
            <b className="fd" style={{ fontSize: 16 }}>Mavzular bo‘yicha</b>
            {d.topics.map((t) => {
              const p = Math.round((t.ok / Math.max(1, t.n)) * 100);
              return (
                <div key={t.title} style={{ marginTop: 8 }}>
                  <div className="row" style={{ justifyContent: "space-between" }}><span className="sm" style={{ color: "var(--p-ink)" }}>{t.title}</span><b style={{ fontSize: 13 }}>{t.ok}/{t.n}</b></div>
                  <div className="pbar" style={{ marginTop: 4 }}><i style={{ width: `${p}%`, background: p >= 85 ? "var(--p-grn)" : p >= 60 ? "var(--p-brand)" : "var(--p-red)" }} /></div>
                </div>
              );
            })}
          </div>
        )}
        {wrong > 0 && <div className="lk"><span aria-hidden><Ico e="🔁" /></span><span><b>Keyingi qadam</b>{wrong} ta xato savol «Xatolar ustida»ga qo‘shildi</span></div>}
      </div>
      {children}
    </div>
  );
}

/** «6 daq 12 son» */
export function fmtDuration(startIso: string | null, endIso: string | null): string | null {
  if (!startIso || !endIso) return null;
  const s = Math.max(0, Math.round((Date.parse(endIso) - Date.parse(startIso)) / 1000));
  if (!Number.isFinite(s) || s > 6 * 3600) return null;
  return s >= 60 ? `${Math.floor(s / 60)} daq ${s % 60} son` : `${s} son`;
}
