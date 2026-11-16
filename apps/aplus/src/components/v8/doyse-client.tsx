"use client";
// DOYSE tabi (v8): hikoyalar (5 s da o'zi o'tadi, chap/o'ng — varaqlash) va musobaqa hisoblagichi.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Ico } from "@/components/ico";

export type Story = { emoji: string; label: string; title: string; body: string; color: string; href: string | null; tg: string | null; button: string | null };

const tg = () => (window as unknown as { Telegram?: { WebApp?: { openTelegramLink?: (u: string) => void } } }).Telegram?.WebApp;

export function Stories({ items }: { items: Story[] }) {
  const [open, setOpenRaw] = useState<number | null>(null);
  const [seen, setSeen] = useState<number[]>([]);
  const setOpen = (i: number | null) => {
    setOpenRaw(i);
    if (i != null) setSeen((s) => (s.includes(i) ? s : [...s, i]));
  };
  useEffect(() => {
    if (open == null) return;
    const t = window.setTimeout(() => {
      const n = open + 1 < items.length ? open + 1 : null;
      setOpenRaw(n);
      if (n != null) setSeen((s) => (s.includes(n) ? s : [...s, n]));
    }, 5000);
    return () => window.clearTimeout(t);
  }, [open, items.length]);
  if (!items.length) return null;
  const s = open != null ? items[open] : null;
  return (
    <>
      <div className="stories">
        {items.map((x, i) => (
          <button key={i} type="button" onClick={() => setOpen(i)} className={seen.includes(i) ? "seen" : ""} aria-label={x.title}>
            <span aria-hidden><Ico e={x.emoji} /></span>{x.label}
          </button>
        ))}
      </div>
      {s && open != null && (
        <div className="P-story" data-lg="off" role="dialog" aria-modal="true" aria-label={s.title} style={{ background: `radial-gradient(circle at 70% 20%, color-mix(in srgb, ${s.color} 60%, #fff), ${s.color} 60%)` }}>
          <div className="bars" aria-hidden>{items.map((_, i) => <i key={i} className={i < open ? "dn" : i === open ? "cu" : ""}><b key={`${open}-${i}`} /></i>)}</div>
          <div className="top"><span aria-hidden><Ico e={s.emoji} /></span><b>{s.label}</b><button type="button" onClick={() => setOpen(null)} aria-label="Yopish">✕</button></div>
          <div className="nav">
            <button type="button" aria-label="Oldingi" onClick={() => setOpen(Math.max(0, open - 1))} />
            <button type="button" aria-label="Keyingi" onClick={() => setOpen(open + 1 < items.length ? open + 1 : null)} />
          </div>
          <span className="big" aria-hidden><Ico e={s.emoji} /></span>
          <h3>{s.title}</h3>
          {s.body && <p>{s.body}</p>}
          {s.href ? <Link className="go" href={s.href}>{s.button ?? "Ko‘rish"}</Link>
            : s.tg ? <button type="button" className="go" onClick={() => { const a = tg(); if (a?.openTelegramLink) a.openTelegramLink(s.tg!); else window.location.href = s.tg!; }}>{s.button ?? "Ochish"}</button>
            : <button type="button" className="go" onClick={() => setOpen(null)}>Yopish</button>}
        </div>
      )}
    </>
  );
}

export function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const left = Math.max(0, Math.floor((Date.parse(to) - (now ?? Date.parse(to))) / 1000));
  const d = Math.floor(left / 86400), h = Math.floor((left % 86400) / 3600), m = Math.floor((left % 3600) / 60), s = left % 60;
  const cells = d > 0 ? [[d, "KUN"], [h, "SOAT"], [m, "DAQ"]] : [[h, "SOAT"], [m, "DAQ"], [s, "SON"]];
  if (now != null && left === 0) return null; // musobaqa boshlangan
  return (
    <div className="cd3" aria-label="Boshlanishiga qolgan vaqt">
      {cells.map(([v, l]) => <span key={l}><b className="gold">{now == null ? "··" : String(v).padStart(2, "0")}</b><small>{l}</small></span>)}
    </div>
  );
}
