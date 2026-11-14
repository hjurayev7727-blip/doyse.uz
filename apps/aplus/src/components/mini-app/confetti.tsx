"use client";
// Brend konfetti (v5: ko'k, moviy, oltin, oq): yengil canvas, kutubxonasiz, ~2.2 s.
// «Harakatni kamaytirish» sozlamasida otilmaydi. Har bir kalit shu qurilmada bir marta (localStorage).
import { useEffect } from "react";
import { haptic } from "@/lib/haptic";

const COLORS = ["#002C86", "#00EAFC", "#F6C163", "#FFD98A", "#FFFFFF", "#1d3f6e"];
const DURATION = 2200;

type P = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string };

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** Ekranga bir marta konfetti sepadi (ikki pastki burchakdan markazga) */
export function fireConfetti(count = 110) {
  if (typeof window === "undefined" || prefersReducedMotion()) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: `${W}px`, height: `${H}px`, pointerEvents: "none", zIndex: "70" });
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }
  ctx.scale(dpr, dpr);
  const parts: P[] = Array.from({ length: count }, (_, i) => {
    const left = i % 2 === 0;
    const angle = (left ? -60 : -120) * (Math.PI / 180) + (Math.random() - 0.5) * 0.7;
    const speed = 9 + Math.random() * 7;
    return {
      x: left ? W * 0.1 : W * 0.9,
      y: H * 0.72,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      w: 5 + Math.random() * 5,
      h: 8 + Math.random() * 6,
      c: COLORS[i % COLORS.length],
    };
  });
  const start = performance.now();
  const frame = (now: number) => {
    const t = now - start;
    ctx.clearRect(0, 0, W, H);
    const fade = t > DURATION - 500 ? Math.max(0, (DURATION - t) / 500) : 1;
    for (const p of parts) {
      p.vy += 0.32;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      // aylanayotgan lenta effekti: kenglik sinus bilan
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w * Math.abs(Math.cos(p.r * 2)), p.h);
      ctx.restore();
    }
    if (t < DURATION) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

/** Kalit bo'yicha bir marta (shu qurilmada) konfetti + haptik. Kalitlar: lib/miniapp.ts (*CelebrationKey) */
export function ConfettiOnce({ id }: { id: string | null }) {
  useEffect(() => {
    if (!id) return;
    const k = `aplus_confetti:${id}`;
    try {
      if (localStorage.getItem(k)) return;
    } catch {
      return; // saqlab bo'lmasa — har safar otmaslik uchun umuman otmaymiz
    }
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(k, "1");
      } catch {
        return;
      }
      haptic.success();
      fireConfetti();
    }, 250);
    return () => clearTimeout(timer);
  }, [id]);
  return null;
}
