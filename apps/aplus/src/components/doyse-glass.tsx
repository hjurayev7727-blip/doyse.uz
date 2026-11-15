"use client";
// 15.11 (egasi, iOS 27 — docs/IOS27-TIZIM.md): DOYSE ekotizimi bilan bitta shisha tizimi (packages/ui/glass.js).
// Skript document ga tayanadi — faqat brauzerda, bir marta. Yorug' tema, shisha faqat navigatsiyada, ramkasiz.
import { useEffect } from "react";

export function DoyseGlass() {
  useEffect(() => {
    import("../../../../packages/ui/glass.js");
  }, []);
  return null;
}
