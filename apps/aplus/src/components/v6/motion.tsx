"use client";
// v6g harakat qoidalari (dizayn/v6g/TOKENS.md, «unumdorlik qoidalari»):
// - html.lite: reduced-motion, Telegram Android LOW sinfi yoki ?lite — hamma animatsiya o'chadi (skript <head> da);
// - .A.off: ekrandan tashqaridagi blokda cheksiz animatsiyalar to'xtaydi; html.hid — ilova fonda;
// - bosish to'lqini (0,6 s) va raqam sanog'i (1,2 s, rAF) — faqat lite bo'lmaganda.
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const lite = () => document.documentElement.classList.contains("lite");
const RIPPLE = ".opt,.btn,.tab a,.set,.plan,.stp,.node,.gate,.hub a,.news,.ann";

export function LiveMotion() {
  const path = usePathname();

  // fon rejimi + bosish to'lqini — bir marta
  useEffect(() => {
    const H = document.documentElement;
    const vis = () => H.classList.toggle("hid", document.hidden);
    const down = (e: PointerEvent) => {
      const t = (e.target as Element | null)?.closest<HTMLElement>(RIPPLE);
      if (!t || lite() || !t.closest(".A")) return;
      let c = t.querySelector<HTMLElement>(":scope>.ripc");
      if (!c) {
        c = document.createElement("span");
        c.className = "ripc";
        t.appendChild(c);
      }
      const r = t.getBoundingClientRect();
      const d = Math.max(r.width, r.height) * 2.2;
      const s = document.createElement("span");
      s.className = "rip";
      s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
      c.appendChild(s);
      window.setTimeout(() => s.remove(), 650);
    };
    document.addEventListener("visibilitychange", vis);
    document.addEventListener("pointerdown", down, { passive: true });
    return () => {
      document.removeEventListener("visibilitychange", vis);
      document.removeEventListener("pointerdown", down);
    };
  }, []);

  // ekrandan tashqaridagi .A bloklar — .off (har sahifa o'tishida qayta kuzatiladi)
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("off", !e.isIntersecting)), { rootMargin: "50px" });
    document.querySelectorAll(".A[data-live]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [path]);

  return null;
}

const fmt = (v: number) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** Raqam 0 dan qiymatgacha 1,2 s sanaladi (ease-out cubic); lite / SSR — darhol yakuniy qiymat */
export function Count({ to, delay = 250 }: { to: number; delay?: number }) {
  const [v, setV] = useState(to);
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current || lite() || to <= 0) return;
    ran.current = true;
    let raf = 0;
    const t0 = performance.now() + delay;
    const f = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 1200));
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [to, delay]);
  return <>{fmt(v)}</>;
}
