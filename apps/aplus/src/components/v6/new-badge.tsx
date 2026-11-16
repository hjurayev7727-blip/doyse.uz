"use client";
// Yangi nishon e'loni (v6g, dizayn/v6g/15): to'liq ekran, nurlar, sakrab chiquvchi nishon, A'lobek. Har nishon — shu qurilmada bir marta.
import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeIcon } from "@/components/icons";
import { ShareButton } from "@/components/mini-app/share-button";
import { haptic } from "@/lib/haptic";
import { Alobek } from "./alobek";
import { I } from "./ui";

type Props = { id: string | null; code: string; title: string; description: string; earned: number; total: number; preview?: boolean };

export function NewBadge({ id, code, title, description, earned, total, preview = false }: Props) {
  const [open, setOpen] = useState(preview);
  useEffect(() => {
    if (!id || preview) return;
    const k = `aplus_badge:${id}`;
    try {
      if (localStorage.getItem(k)) return;
      localStorage.setItem(k, "1");
    } catch {
      return; // saqlab bo'lmasa — har safar chiqmasligi uchun umuman ko'rsatmaymiz
    }
    const t = window.setTimeout(() => { setOpen(true); haptic.success(); }, 300);
    return () => window.clearTimeout(t);
  }, [id, preview]);
  if (!open) return null;
  const pct = Math.round((earned / Math.max(1, total)) * 100);
  return (
    <div className="A sec-prof cele cele-o" role="dialog" aria-modal="true" aria-labelledby="nb-t" data-live>
      <div className="rays" aria-hidden />
      <button type="button" className="x" onClick={() => setOpen(false)}>Yopish</button>
      <div className="relative">
        <span className="bigbadge" style={{ display: "grid", placeItems: "center" }}>
          <svg viewBox="0 0 58 62" aria-hidden style={{ position: "absolute", inset: 0, width: "100%", height: "100%", ["--h1" as string]: "#FF8A3D", ["--h2" as string]: "#FFE0C7" }}><use href="#v6-hex" /></svg>
          <BadgeIcon code={code} size={84} className="relative text-white" />
        </span>
        <I id="spark" className="spark" style={{ left: "16%", top: 120, width: 26, height: 26 }} />
        <I id="spark" className="spark" style={{ right: "18%", top: 60, width: 20, height: 20, color: "#F5B400" }} />
      </div>
      <div className="cele-t">
        <span className="kick">Yangi nishon</span>
        <h1 id="nb-t">{title}</h1>
        <p>{description}</p>
      </div>
      <div className="cele-prog"><span>Nishonlar</span><div className="bar"><i style={{ width: `${pct}%` }} /></div><span>{earned} / {total}</span></div>
      <div className="foot">
        <Alobek mood="proud" className="mas peek" />
        <ShareButton kind="dost" label="Do‘stlarga ulashish" className="btn gold" />
        <Link href="/app/profil#nishonlar" className="btn ghost" onClick={() => setOpen(false)}>Profildagi nishonlar</Link>
      </div>
    </div>
  );
}
