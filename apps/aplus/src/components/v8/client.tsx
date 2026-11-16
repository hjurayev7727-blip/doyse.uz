"use client";
// v8 mijoz qismlari: kun fakti (↻), yangiliklar banneri (4 s), uslub tanlash.
import Link from "next/link";
import type React from "react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Ico } from "@/components/ico";

export function FactBox({ facts }: { facts: string[] }) {
  const [i, setI] = useState(0);
  if (!facts.length) return null;
  return (
    <div className="fact">💡<span><b>Kun fakti.</b> {facts[i % facts.length]}</span>
      {facts.length > 1 && <button type="button" onClick={() => setI(i + 1)} aria-label="Boshqa fakt">↻</button>}
    </div>
  );
}

export type NewsSlide = { emoji: string; title: string; sub: string; bg: string; href: string };

export function NewsBanner({ slides }: { slides: NewsSlide[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    // harakatni kamaytirish yoqilgan bo'lsa — avtomatik almashmaydi (WCAG 2.2.2)
    if (slides.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => x + 1), 4000);
    return () => clearInterval(t);
  }, [slides.length]);
  if (!slides.length) return null;
  const s = slides[i % slides.length];
  return (
    <Link className="news" href={s.href} style={{ background: s.bg }}>
      <span className="e" aria-hidden><Ico e={s.emoji} /></span>
      <span><b>{s.title}</b><span style={{ fontWeight: 700, fontSize: 13, opacity: 0.9 }}>{s.sub}</span></span>
      {slides.length > 1 && <span className="dots2" aria-hidden>{slides.map((x, k) => <i key={x.title + k} className={k === i % slides.length ? "on" : ""} />)}</span>}
    </Link>
  );
}

const STYLES = [["1", "O‘yinsimon", "qalin hoshiya, yirik tugmalar"], ["2", "Sokin premium", "hoshiyasiz, yumshoq soyalar"], ["3", "Avvalgiga yaqin", "gradiyentli kartalar"]] as const;

/** Uslub: localStorage «uslub» + html[data-s] (head-scripts.ts STYLE_SCRIPT birinchi chizilishda o'qiydi) */
const readStyle = () => document.documentElement.getAttribute("data-s") || "1";
const onStyle = (cb: () => void) => { window.addEventListener("v8-uslub", cb); return () => window.removeEventListener("v8-uslub", cb); };

export function StylePicker() {
  const s = useSyncExternalStore(onStyle, readStyle, () => "1");
  const pick = (v: string) => {
    document.documentElement.setAttribute("data-s", v);
    try { localStorage.setItem("uslub", v); } catch {}
    window.dispatchEvent(new Event("v8-uslub"));
  };
  return (
    <>
      {STYLES.map(([v, n, d]) => (
        <button key={v} type="button" className="plan2" aria-pressed={s === v} onClick={() => pick(v)}>
          <span className="ic y" aria-hidden><Ico e="🎨" /></span>
          <span className="tx"><b>{v} · {n}</b><span className="sm">{d}</span></span>
        </button>
      ))}
    </>
  );
}

/** Talaba guvohnomasi — bosilsa aylanadi (orqasida ma'lumotlar) */
export function IdCard({ premium, front, back }: { premium: boolean; front: React.ReactNode; back: React.ReactNode }) {
  const [fl, setFl] = useState(false);
  return (
    <div role="button" tabIndex={0} className={`idc${fl ? " fl" : ""}${premium ? " pr" : ""}`} aria-label="Guvohnomani aylantirish" aria-pressed={fl}
      onClick={() => setFl(!fl)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setFl(!fl); } }}>
      <div className="in"><div className="f">{front}</div><div className="bk">{back}</div></div>
    </div>
  );
}

const tgApp = () => (window as unknown as { Telegram?: { WebApp?: { openTelegramLink?: (u: string) => void } } }).Telegram?.WebApp;

/** Havolani Telegram orqali ulashish (Mini App ichida — openTelegramLink), bo'lmasa nusxalash */
export function ShareLink({ url, text, label, className = "pbtn yl" }: { url: string; text: string; label: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={className} onClick={async () => {
      const share = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
      const app = tgApp();
      if (app?.openTelegramLink) return app.openTelegramLink(share);
      try { await navigator.clipboard.writeText(url); setDone(true); } catch { window.open(share, "_blank"); }
    }}>{done ? "✅ Havola nusxalandi" : label}</button>
  );
}
