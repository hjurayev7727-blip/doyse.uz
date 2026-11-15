"use client";
// v8 mijoz qismlari: kun fakti (↻), yangiliklar banneri (4 s), uslub tanlash.
import Link from "next/link";
import type React from "react";
import { useEffect, useState, useSyncExternalStore } from "react";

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
    if (slides.length < 2) return;
    const t = setInterval(() => setI((x) => x + 1), 4000);
    return () => clearInterval(t);
  }, [slides.length]);
  if (!slides.length) return null;
  const s = slides[i % slides.length];
  return (
    <Link className="news" href={s.href} style={{ background: s.bg }}>
      <span className="e" aria-hidden>{s.emoji}</span>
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
          <span className="ic y" aria-hidden>🎨</span>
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
