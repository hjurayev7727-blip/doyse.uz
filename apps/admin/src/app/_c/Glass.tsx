"use client";
// Liquid Glass (packages/ui/glass.js) — brauzerda bir marta yuklanadi; skript document ga tayanadi, shuning uchun SSR da emas.
// 16.11 (2b): avtomatik skaner yo'q — shisha faqat .lg-s (yon menyu, qidiruv, oynalar, yon panel) va .lg-b da; sahifa almashganda yangi qism LG.scan bilan.
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

declare global { interface Window { LG?: { scan: (root?: Element) => void } } }

export function Glass() {
  const path = usePathname(), q = useSearchParams().toString();
  useEffect(() => { import("../../../../../packages/ui/glass.js"); }, []);
  useEffect(() => { window.LG?.scan(document.body); }, [path, q]);
  return null;
}
