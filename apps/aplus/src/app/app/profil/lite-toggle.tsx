"use client";
import { useSyncExternalStore } from "react";

const watch = (cb: () => void) => {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => o.disconnect();
};

/** Yengil rejim: kuchsiz telefonda avtomatik yoqiladi (LITE_SCRIPT), talaba o'zi ham boshqaradi (localStorage lite=1/0) */
export function LiteToggle() {
  const on = useSyncExternalStore(watch, () => document.documentElement.classList.contains("lite"), () => null);
  if (on == null) return null;
  const change = (v: boolean) => {
    document.documentElement.classList.toggle("lite", v);
    try { localStorage.setItem("lite", v ? "1" : "0"); } catch {}
  };
  return (
    <label className="card flex items-center justify-between gap-3">
      <span className="text-sm font-semibold">
        Yengil rejim
        <span className="block text-xs font-medium text-mute">Animatsiya va effektlarsiz — oddiy telefonda tezroq ishlaydi</span>
      </span>
      <input type="checkbox" checked={on} onChange={(e) => change(e.target.checked)} className="h-5 w-5 accent-cyan-600" />
    </label>
  );
}
