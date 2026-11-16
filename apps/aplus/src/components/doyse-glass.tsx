"use client";
// 15.11 (egasi, iOS 27 — docs/IOS27-TIZIM.md): DOYSE ekotizimi bilan bitta shisha tizimi (packages/ui/glass.js).
// 16.11: glass.js endi DOM ni o'zi skanerlamaydi — shisha faqat .lg-s (sarlavha, tab-bar, oyna) va .lg-b (ikkinchi darajali tugma).
// Mijoz navigatsiyasida yangi sahifa chizilgach LG.scan() — yangi .lg-s/.lg-b ga linza.
import { usePathname } from "next/navigation";
import { useEffect } from "react";

declare global { interface Window { LG?: { scan: (root?: Element) => void } } }

export function DoyseGlass() {
  const path = usePathname();
  useEffect(() => {
    void import("../../../../packages/ui/glass.js").then(() => requestAnimationFrame(() => window.LG?.scan()));
  }, [path]);
  return null;
}
