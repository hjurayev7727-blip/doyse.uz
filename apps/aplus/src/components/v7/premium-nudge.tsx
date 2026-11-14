"use client";
// v7c (3-poll): Premium sahifasi o'zi ochiladi — limit tugaganda, yaxshi natijadan keyin, 3-ochilishda (bir marta), yakshanba 18–20 (musobaqa oldidan).
// Har biri kuniga ≤ 1 (localStorage), sessiyada ≤ 1 avto oyna (sessionStorage). Faqat bepul talabaga mount qilinadi.
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export type NudgeKind = "limit" | "good" | "open3" | "sunday";

const day = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
function get(store: Storage, k: string) { try { return store.getItem(k); } catch { return null; } }
function set(store: Storage, k: string, v: string) { try { store.setItem(k, v); } catch {} }

/** Tashkent vaqti bilan yakshanba 18:00–19:59 */
function sundayEvening(now = new Date()) {
  const t = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Tashkent" }));
  return t.getDay() === 0 && t.getHours() >= 18 && t.getHours() < 20;
}

export function shouldNudge(kind: NudgeKind, ls: Storage, ss: Storage, now = new Date()): boolean {
  if (get(ss, "pm:auto")) return false;
  if (kind === "open3") {
    if (get(ls, "pm:open3")) return false;
    const n = Number(get(ls, "pm:opens") ?? 0) + 1;
    set(ls, "pm:opens", String(n));
    if (n < 3) return false;
    set(ls, "pm:open3", "1");
  } else {
    if (kind === "sunday" && !sundayEvening(now)) return false;
    const k = `pm:${kind}`;
    if (get(ls, k) === day()) return false;
    set(ls, k, day());
  }
  set(ss, "pm:auto", "1");
  return true;
}

export function PremiumNudge({ kind, delay = 900 }: { kind: NudgeKind; delay?: number }) {
  const router = useRouter();
  useEffect(() => {
    // jonli quiz / ochiq oyna paytida ochilmaydi
    if (document.querySelector("[role=dialog]")) return;
    if (kind === "open3" && get(sessionStorage, "pm:opened")) return; // bir sessiyada bitta ochilish hisoblanadi
    if (kind === "open3") set(sessionStorage, "pm:opened", "1");
    if (!shouldNudge(kind, localStorage, sessionStorage)) return;
    const t = window.setTimeout(() => router.push(`/app/premium?from=${kind}`), delay);
    return () => window.clearTimeout(t);
  }, [kind, delay, router]);
  return null;
}
