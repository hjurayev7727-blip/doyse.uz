"use client";
// «Kristall» Premium kartasi (v7c, DOYSE v33 premBosh dan ko'chirildi): aurora, kamalak qirra, yaltirash, uchqunlar (canvas ≤ 40), 3D egilish.
// Ekrandan tashqarida / yashirin oynada / html.lite da uchqun chizilmaydi. Uslublar: src/app/kristall.css
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { discountLabel } from "@/components/discount-countdown";

const SPC = [[124, 245, 208], [154, 223, 255], [240, 171, 252], [255, 227, 138], [201, 184, 255]];
const lite = () => document.documentElement.classList.contains("lite") || matchMedia("(prefers-reduced-motion: reduce)").matches;

function sprite(c: number[]) {
  const s = document.createElement("canvas");
  s.width = s.height = 32;
  const g = s.getContext("2d")!;
  const k = c.join();
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, `rgba(${k},1)`);
  r.addColorStop(0.22, `rgba(${k},.5)`);
  r.addColorStop(1, `rgba(${k},0)`);
  g.fillStyle = r;
  g.fillRect(0, 0, 32, 32);
  g.fillStyle = "rgba(255,255,255,.85)";
  g.fillRect(15.4, 5, 1.2, 22);
  g.fillRect(5, 15.4, 22, 1.2);
  return s;
}

function useKristall(root: React.RefObject<HTMLElement | null>, n: number) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const cv = el.querySelector<HTMLCanvasElement>(":scope > .ypcv");
    const em = el.querySelector<HTMLElement>(".yemb");
    let vis = true;
    let raf = 0;
    let tiltRaf = 0;
    // uchqunlar
    const g = cv?.getContext("2d") ?? null;
    const sprites = SPC.map(sprite);
    let w = 0, h = 0;
    const parts = Array.from({ length: Math.min(n, 40) }, (_, i) => ({
      x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.06, vy: (Math.random() - 0.5) * 0.06,
      s: 5 + Math.random() * 10, ph: Math.random() * 6.3, sp: 0.5 + Math.random() * 1.5, c: i % SPC.length,
    }));
    const size = () => {
      if (!cv || !g) return;
      const nw = cv.offsetWidth, nh = cv.offsetHeight, d = Math.min(devicePixelRatio || 1, 2);
      if (!nw || !nh) return;
      for (const p of parts) { p.x = w ? (p.x * nw) / w : p.x * nw; p.y = h ? (p.y * nh) / h : p.y * nh; }
      w = nw; h = nh;
      cv.width = Math.round(w * d); cv.height = Math.round(h * d);
      g.setTransform(d, 0, 0, d, 0, 0);
    };
    let k = 0;
    const loop = (t: number) => {
      raf = 0;
      if (!g || !vis || document.hidden || lite()) return;
      if (!w || ++k % 90 === 0) size();
      g.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10; if (p.y > h + 10) p.y = -10;
        g.globalAlpha = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 0.0015 * p.sp + p.ph));
        g.drawImage(sprites[p.c], p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
      }
      g.globalAlpha = 1;
      raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf && g && vis && !document.hidden && !lite()) raf = requestAnimationFrame(loop); };
    const io = new IntersectionObserver((es) => es.forEach((e) => { vis = e.isIntersecting; el.classList.toggle("ypoff", !vis); kick(); }));
    io.observe(el);
    document.addEventListener("visibilitychange", kick);
    // 3D egilish (barmoq / sichqoncha)
    let tx = 0, ty = 0, rx = 0, ry = 0;
    const step = () => {
      rx += (tx - rx) * 0.14; ry += (ty - ry) * 0.14;
      el.style.setProperty("--rx", `${rx.toFixed(2)}deg`); el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      el.style.setProperty("--gx", `${(50 + ry * 5).toFixed(1)}%`); el.style.setProperty("--gy", `${(20 - rx * 6).toFixed(1)}%`);
      em?.style.setProperty("--px", `${(ry * 0.5).toFixed(1)}px`); em?.style.setProperty("--py", `${(-rx * 0.5).toFixed(1)}px`);
      tiltRaf = Math.abs(tx - rx) + Math.abs(ty - ry) > 0.02 ? requestAnimationFrame(step) : 0;
    };
    const go = () => { if (!tiltRaf) tiltRaf = requestAnimationFrame(step); };
    const move = (e: PointerEvent) => {
      if (lite()) return;
      const r = el.getBoundingClientRect();
      ty = ((e.clientX - r.left) / r.width - 0.5) * 12; tx = -((e.clientY - r.top) / r.height - 0.5) * 9; go();
    };
    const reset = () => { tx = ty = 0; go(); };
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", reset);
    el.addEventListener("pointercancel", reset);
    el.addEventListener("pointerup", reset);
    kick();
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", kick);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", reset);
      el.removeEventListener("pointercancel", reset);
      el.removeEventListener("pointerup", reset);
      cancelAnimationFrame(raf); cancelAnimationFrame(tiltRaf);
    };
  }, [root, n]);
}

const FAC = (
  <svg className="fc" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
    <polygon points="0,0 46,0 18,44" fill="rgba(255,255,255,.05)" />
    <polygon points="46,0 100,0 100,26 64,38" fill="rgba(255,255,255,.035)" />
    <polygon points="18,44 64,38 100,26 100,70 40,100 0,100 0,62" fill="rgba(255,255,255,.02)" stroke="rgba(255,255,255,.07)" strokeWidth=".3" />
    <polygon points="64,38 100,70 40,100" fill="rgba(154,223,255,.035)" />
  </svg>
);

export function Crown({ className = "crw" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 24" aria-hidden>
      <defs>
        <linearGradient id="ypcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF4CC" /><stop offset=".55" stopColor="#F8C95A" /><stop offset="1" stopColor="#D9921A" /></linearGradient>
      </defs>
      <path d="M3 18.5 4.8 6l6.7 5.6L16 2l4.5 9.6L27.2 6 29 18.5z" fill="url(#ypcg)" stroke="#5A3A05" strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="3" y="18.5" width="26" height="4" rx="1.6" fill="url(#ypcg)" stroke="#5A3A05" strokeWidth="1.4" />
      <circle cx="16" cy="12.5" r="2" fill="#8B5CF6" /><circle cx="8" cy="14" r="1.2" fill="#22D3EE" /><circle cx="24" cy="14" r="1.2" fill="#2EE6A8" />
    </svg>
  );
}

/** Ism yonidagi toj nishoni (profil, reyting, liga, guruh ro'yxati) */
export function CrownBadge() {
  return (
    <span className="ycb" role="img" aria-label="Premium a’zo" title="Premium a’zo">
      <svg viewBox="0 0 32 24" aria-hidden><path d="M3 18.5 4.8 6l6.7 5.6L16 2l4.5 9.6L27.2 6 29 18.5zM3 19.5h26V23H3z" fill="#0A1033" /></svg>
    </span>
  );
}

export function Emblem({ size }: { size?: "s" | "big" }) {
  return (
    <div className={`yemb${size ? ` ${size}` : ""}`} aria-hidden>
      <i className="eg" /><i className="er" />
      <div className="ec"><b>A+</b></div>
      <Crown />
    </div>
  );
}

const ICONS: Record<string, ReactNode> = {
  inf: <path d="M12 12c-2-2.7-4-4-6-4a4 4 0 0 0 0 8c2 0 4-1.3 6-4zm0 0c2 2.7 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.3-6 4z" />,
  cap: <><path d="m2 9 10-5 10 5-10 5z" /><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5" /><path d="M22 9v6" /></>,
  target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /></>,
  star: <path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" />,
};
const Pic = ({ n }: { n: keyof typeof ICONS }) => (
  <svg className="ypi" viewBox="0 0 24 24" aria-hidden>
    <defs><linearGradient id="ypag" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22"><stop offset="0" stopColor="#7CF5D0" /><stop offset=".5" stopColor="#9ADFFF" /><stop offset="1" stopColor="#C9B8FF" /></linearGradient></defs>
    {ICONS[n]}
  </svg>
);

function Shell({ href, small, n, children }: { href: string; small?: boolean; n: number; children: ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useKristall(ref, n);
  return (
    <Link ref={ref} href={href} className={`yphero ypfx${small ? " sm" : ""}`}>
      <div className="ypa" aria-hidden><i className="bl b1" /><i className="bl b2" /><i className="bl b3" />{FAC}</div>
      <canvas className="ypcv" aria-hidden />
      <div className="ypscr" />
      <div className="yedge" aria-hidden><i /></div>
      <div className="ypglare" />
      <div className={`yphc${small ? " mini" : ""}`}>{children}</div>
    </Link>
  );
}

const pad = (x: number) => String(x).padStart(2, "0");
function Timer({ until }: { until: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const end = Date.parse(until);
    const tick = () => {
      const l = Math.max(0, end - Date.now());
      if (ref.current) ref.current.innerHTML = `<b>${pad(Math.floor(l / 36e5))}</b><i>:</i><b>${pad(Math.floor((l % 36e5) / 6e4))}</b><i>:</i><b>${pad(Math.floor((l % 6e4) / 1e3))}</b>`;
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [until]);
  return <span ref={ref} className="ytmr" role="timer" />;
}

export type KristallOffer = { code: string; pct: number; until: string; price: string; full: string };

/** Bepul talaba: Bosh sahifadagi katta karta. Taymer — faqat serverdagi haqiqiy taklif bo'lsa */
export function PremiumHero({ price, offer }: { price: string | null; offer: KristallOffer | null }) {
  return (
    <Shell href="/app/premium" n={28}>
      <div className="ypht">
        <Emblem />
        <div><h2>A+ Premium</h2><p>Imtihonga cheklovsiz tayyorlaning</p></div>
      </div>
      <div className="ypgb ypbens">
        <div className="ypben"><span className="ti"><Pic n="inf" /></span>Cheksiz mashq</div>
        <div className="ypben"><span className="ti"><Pic n="cap" /></span>10 ta sinov varianti</div>
        <div className="ypben"><span className="ti"><Pic n="target" /></span>Haftalik tahlil</div>
      </div>
      {(offer || price) && (
        <div className="ypgb yppbx">
          {offer ? (
            <>
              <div className="ypdeal"><span className="yoff">−{offer.pct}% · {discountLabel(offer.code)}</span><Timer until={offer.until} /></div>
              <div className="ypx"><b>{offer.price}</b><s>{offer.full}</s></div>
            </>
          ) : (
            <div className="ypx"><b>{price}dan</b></div>
          )}
        </div>
      )}
      <div className="ypacts">
        <span className="yppb">Premium olish</span>
      </div>
    </Shell>
  );
}

/** Premium a'zo: ixcham Kristall chiziq — maqom, oxirgi 7 kunda «Uzaytirish» */
export function PremiumMini({ title, sub, pct, renew }: { title: string; sub: string; pct: number | null; renew: boolean }) {
  return (
    <Shell href="/app/premium" small n={14}>
      <Emblem size="s" />
      <div className="tx">
        <b><Pic n="star" /><span>{title}</span></b>
        {pct != null && <div className="ypdays"><i style={{ width: `${pct}%` }} /></div>}
        <small>{sub}</small>
      </div>
      {renew && <span className="yppb s">Uzaytirish</span>}
    </Shell>
  );
}

/** html.yprm — tab ustidagi aurora chiziq (faqat Premium talaba) */
export function PremiumMark({ on }: { on: boolean }) {
  useEffect(() => {
    document.documentElement.classList.toggle("yprm", on);
    return () => document.documentElement.classList.remove("yprm");
  }, [on]);
  return null;
}
