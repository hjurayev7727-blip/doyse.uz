"use client";
// Mavzu oynasi (v8): faqat savol soni slayderi + jonli hisob (vaqt, Doysecha kayfiyati). Chegara tarifga qarab:
// Bepul 10 · Premium 20 · VIP cheklovsiz (VIP — narx DOYSE ichiga ulangach). Server ham shu chegarani tekshiradi (startPractice).
import { useState, type ReactNode } from "react";
import { Alobek } from "@/components/v6/alobek";
import { startPractice } from "@/app/app/mashq/actions";

export type SheetTopic = { slug: string; title: string; num: string; mod: string; total: number; pct: number | null };

export function TopicSheet({ t, limit, planText, children, onClose }: { t: SheetTopic; limit: number; planText: string; children?: ReactNode; onClose: () => void }) {
  const max = Math.max(5, t.total);
  const cap = Math.min(limit, max);
  const [n, setN] = useState(Math.min(10, cap));
  const [shake, setShake] = useState(false);
  const mood = n <= 10 ? "normal" : n <= 20 ? "joy" : n < 60 ? "wow" : "proud";
  const pos = (v: number) => `${Math.min(96, Math.max(4, ((v - 5) / Math.max(1, max - 5)) * 100))}%`;
  return (
    <div className="P-shade" data-lg="off" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} role="presentation">
      <div className="P" data-lg="off" role="dialog" aria-modal="true" aria-label={t.title}>
        <div className="grab" />
        <span className="sm">{t.num} · {t.mod}</span>
        <h3 className="sh3">{t.title}</h3>
        <div className="row" style={{ flexWrap: "wrap", gap: 6 }}>
          <span className="pill">📚 bazada {t.total} savol</span>
          <span className="pill">{t.pct ? `⭐ ${t.pct}% bajarildi` : "🆕 boshlanmagan"}</span>
        </div>
        <div className="live">
          <span className="n">{n}</span>
          <div className="tx"><b>savol</b><span className="sm">≈ {Math.max(1, Math.round(n * 0.6))} daqiqa</span></div>
          <Alobek mood={mood} className="dcs" />
        </div>
        <input className="rng" type="range" min={Math.min(5, cap)} max={max} step={1} value={n} aria-label="Savol soni"
          onChange={(e) => {
            const v = Number(e.target.value);
            if (v > cap) { setN(cap); setShake(true); setTimeout(() => setShake(false), 400); } else setN(v);
          }} />
        <div className="scale">
          <span className={limit <= 10 ? "on" : ""} style={{ left: pos(10) }}>Bepul<br />10</span>
          {max > 20 && <span className={`${limit === 20 ? "on" : limit < 20 ? "lk2" : ""}${shake && limit < 20 ? " shake" : ""}`} style={{ left: pos(20) }}>⭐ Premium<br />20</span>}
          <span className={`${limit >= max ? "on" : "lk2"}${shake && limit >= 20 ? " shake" : ""}`} style={{ left: pos(max) }}>👑 VIP<br />cheklovsiz</span>
        </div>
        <p className="sm" style={{ margin: 0 }}>{planText}</p>
        <form action={startPractice}>
          <input type="hidden" name="slug" value={t.slug} />
          <input type="hidden" name="n" value={n} />
          <button className="pbtn yl">▶ Boshlash · {n} savol</button>
        </form>
        {children}
      </div>
    </div>
  );
}
