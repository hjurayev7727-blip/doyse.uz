"use client";
// 15.11: Liquid Glass (packages/ui/glass.js) — brauzerda bir marta yuklanadi; skript document ga tayanadi, shuning uchun SSR da emas.
import { useEffect } from "react";

export function Glass() {
  useEffect(() => {
    import("../../../../../packages/ui/glass.js");
  }, []);
  return null;
}
