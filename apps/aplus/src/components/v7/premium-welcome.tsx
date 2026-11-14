"use client";
// v7c: to'lovdan keyin tabrik ekrani — «Endi siz Premium a'zosiz», ochilgan imkoniyatlar, konfetti. Har to'lov kaliti uchun bir marta (localStorage).
import Link from "next/link";
import { useEffect, useState } from "react";
import { fireConfetti } from "@/components/mini-app/confetti";
import { haptic } from "@/lib/haptic";
import { Emblem } from "./kristall";

export function PremiumWelcome({ id, name, until }: { id: string | null; name: string; until: string | null }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!id) return;
    const k = `pmw:${id}`;
    try { if (localStorage.getItem(k)) return; localStorage.setItem(k, "1"); } catch {}
    const t = window.setTimeout(() => { setOpen(true); haptic.success(); fireConfetti(140); }, 250);
    return () => window.clearTimeout(t);
  }, [id]);
  if (!open) return null;
  return (
    <div className="pmw" role="dialog" aria-modal="true" aria-labelledby="pmw-t">
      <div className="pmw-in">
        <Emblem size="big" />
        <span className="pmw-k">Premium faollashdi</span>
        <h2 id="pmw-t">Endi siz Premium a’zosiz{name ? `, ${name}` : ""}!</h2>
        {until && <p>{until} gacha hammasi ochiq.</p>}
        <ul>
          <li>Cheksiz mashq</li>
          <li>10 ta sinov varianti</li>
          <li>Haftalik shaxsiy tahlil va reja</li>
          <li>Premium klub</li>
        </ul>
        <Link href="/app" className="btn gold" onClick={() => setOpen(false)}>Boshlash</Link>
        <Link href="/app/premium/klub" className="pmw-sec" onClick={() => setOpen(false)}>Premium klubni ko‘rish</Link>
      </div>
    </div>
  );
}
