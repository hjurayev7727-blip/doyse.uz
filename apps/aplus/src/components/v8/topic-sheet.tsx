"use client";
// Mavzu oynasi (v8): faqat savol soni slayderi + jonli hisob (vaqt, Doysecha kayfiyati). Chegara tarifga qarab:
// Bepul 10 · Premium 20 · VIP cheklovsiz (VIP — narx Doyse ichiga ulangach). Server ham shu chegarani tekshiradi (startPractice).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Alobek } from "@/components/v6/alobek";
import { startPractice } from "@/app/app/mashq/actions";
import { Ico } from "@/components/ico";

export type SheetTopic = { slug: string; title: string; num: string; mod: string; total: number; pct: number | null };

export function TopicSheet({ t, limit, planText, children, onClose }: { t: SheetTopic; limit: number; planText: string; children?: ReactNode; onClose: () => void }) {
  const max = Math.max(5, t.total);
  const cap = Math.min(limit, max);
  const [n, setN] = useState(Math.min(10, cap));
  const [shake, setShake] = useState(false);
  const mood = n <= 10 ? "normal" : n <= 20 ? "joy" : n < 60 ? "wow" : "proud";
  const box = useRef<HTMLDivElement>(null);
  // dialog: Escape yopadi, fokus oyna ichida aylanadi, yopilganda oldingi joyga qaytadi
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = box.current;
    el?.querySelector<HTMLElement>("input, button")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
      if (e.key !== "Tab" || !el) return;
      const f = [...el.querySelectorAll<HTMLElement>("button, input, a[href]")].filter((x) => !x.hasAttribute("disabled"));
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); prev?.focus?.(); };
  }, [onClose]);
  const pos = (v: number) => `${Math.min(96, Math.max(4, ((v - 5) / Math.max(1, max - 5)) * 100))}%`;
  return (
    <div className="P-shade" data-lg="off" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} role="presentation">
      <div ref={box} className="P lg-s" role="dialog" aria-modal="true" aria-label={t.title}>
        <div className="grab" />
        <button type="button" onClick={onClose} aria-label="Yopish" style={{ position: "absolute", top: 12, right: 12, width: 44, height: 44, display: "grid", placeItems: "center", borderRadius: 22, background: "transparent", border: 0 }}><X size={20} aria-hidden /></button>
        <span className="sm">{t.num} · {t.mod}</span>
        <h3 className="sh3">{t.title}</h3>
        <div className="row" style={{ flexWrap: "wrap", gap: 6 }}>
          <span className="pill"><Ico e="📚" /> bazada {t.total} savol</span>
          <span className="pill">{t.pct ? `⭐ ${t.pct}% bajarildi` : "🆕 boshlanmagan"}</span>
        </div>
        <div className="live">
          <span className="n">{n}</span>
          <div className="tx"><b>savol</b><span className="sm">≈ {Math.max(1, Math.round(n * 0.6))} daqiqa</span></div>
          <Alobek mood={mood} className="dcs" />
        </div>
        <input className="rng" type="range" min={Math.min(5, cap)} max={max} step={1} value={n} aria-label="Savol soni" aria-valuetext={`${n} ta savol, tarifingizda eng ko‘pi ${cap}`}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (v > cap) { setN(cap); setShake(true); setTimeout(() => setShake(false), 400); } else setN(v);
          }} />
        <div className="scale">
          <span className={limit <= 10 ? "on" : ""} style={{ left: pos(10) }}>Bepul<br />10</span>
          {max > 20 && <span className={`${limit === 20 ? "on" : limit < 20 ? "lk2" : ""}${shake && limit < 20 ? " shake" : ""}`} style={{ left: pos(20) }}><Ico e="⭐" /> Premium<br />20</span>}
          <span className={`${limit >= max ? "on" : "lk2"}${shake && limit >= 20 ? " shake" : ""}`} style={{ left: pos(max) }}><Ico e="👑" /> VIP<br />cheklovsiz</span>
        </div>
        <p className="sm" style={{ margin: 0 }}>{planText}</p>
        <form action={startPractice}>
          <input type="hidden" name="slug" value={t.slug} />
          <input type="hidden" name="n" value={n} />
          <button className="pbtn yl"><Ico e="▶" /> Boshlash · {n} savol</button>
        </form>
        {children}
      </div>
    </div>
  );
}
