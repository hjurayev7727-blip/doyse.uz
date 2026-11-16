"use client";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

const SLOW_MS = 10_000;
const RESUBMIT_MS = 3_000;   // bitta server-action forma qayta yuborilishi mumkin bo'lgan eng qisqa oraliq

/**
 * Sekin internetda "tugma ishlamayapti" degan taassurot bo'lmasin:
 * - forma yuborilganda tugma "Yuklanmoqda…" holatiga o'tadi va qayta bosish to'siladi (takror urinish yaratilmaydi);
 * - boshqa sahifaga havola bosilganda yuqorida yuklanish chizig'i chiqadi;
 * - 10 soniyadan oshsa — "Internet sekin" ogohlantirishi (kutish yoki qayta urinish).
 * Javob kelishi: sahifa manzili o'zgarsa yoki forma yuborilgandan keyin sahifa yangilansa (DOM o'zgarishi).
 */
export function PendingGuard() {
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const cur = useRef<{ form?: HTMLFormElement; btn?: HTMLElement; timer?: number; observer?: MutationObserver } | null>(null);

  const clear = useCallback(() => {
    const c = cur.current;
    cur.current = null;
    if (!c) return;
    window.clearTimeout(c.timer);
    c.observer?.disconnect();
    if (c.form) delete c.form.dataset.busy;
    c.btn?.removeAttribute("aria-busy");
    setBusy(false);
    setSlow(false);
  }, []);

  const start = useCallback((form?: HTMLFormElement, btn?: HTMLElement) => {
    clear();
    const c: NonNullable<typeof cur.current> = { form, btn };
    if (form) form.dataset.busy = "1";
    btn?.setAttribute("aria-busy", "true"); // CSS: aylanuvchi belgi (globals.css)
    c.timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    if (form) {
      // Javob kelib sahifa yangilansa — bo'shatamiz
      const t0 = performance.now();
      c.observer = new MutationObserver((muts) => {
        if (performance.now() - t0 < 250) return;
        // O'zimizning chiziq/ogohlantirish o'zgarishlari — javob emas
        const own = (n: Node) => (n instanceof Element ? n : n.parentElement)?.closest("[data-pending-guard]");
        if (muts.every((m) => own(m.target) || [...m.addedNodes, ...m.removedNodes].every((n) => n instanceof Element && n.matches("[data-pending-guard]")))) return;
        clear();
      });
      c.observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
    cur.current = c;
    setBusy(true);
  }, [clear]);

  // Sahifa almashdi — tugadi
  useEffect(() => clear(), [pathname, clear]);

  useEffect(() => {
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      // 09.10: sahifadagi taymer/animatsiya o'zgarishi «javob keldi» deb busy ni erta bo'shatardi — 1,2 s dagi ikkinchi tegish
      // yangi urinish yaratardi (7 kunda 473 marta). Endi bitta forma 3 soniya ichida qayta yuborilmaydi.
      const sent = Number(form.dataset.sentAt || 0);
      if (form.dataset.busy === "1" || (sent && Date.now() - sent < RESUBMIT_MS)) {
        // Takror yuborish — to'xtatamiz (React'gacha yetib bormaydi)
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      // React server action formasi: action="javascript:…"; oddiy GET forma — sahifaga o'tish
      const isAction = (form.getAttribute("action") ?? "").startsWith("javascript:");
      if (isAction) form.dataset.sentAt = String(Date.now());
      if (!isAction && form.method.toLowerCase() === "get") return start();
      start(form, (e.submitter as HTMLElement | null) ?? undefined);
    };
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      start();
    };
    document.addEventListener("submit", onSubmit, true);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("submit", onSubmit, true);
      document.removeEventListener("click", onClick, true);
    };
  }, [start]);

  return (
    <div data-pending-guard="">
      {busy && <div data-pending-guard="" aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] animate-pulse bg-gold" />}
      {slow && (
        <div data-pending-guard="" role="status" className="fixed inset-x-3 bottom-[88px] z-[60] mx-auto max-w-md rounded-2xl bg-[#111111] px-4 py-3 text-sm text-white shadow-lg lg:bottom-6">
          <p className="font-bold">Internet sekin ishlayapti</p>
          <p className="mt-0.5 text-slate-300">So‘rov yuborildi — biroz kuting. Uzoq cho‘zilsa, qayta urinib ko‘ring.</p>
          <div className="mt-2.5 flex gap-2">
            <button type="button" onClick={clear} className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold">Kutaman</button>
            <button type="button" onClick={() => location.reload()} className="rounded-lg bg-gold px-3 py-1.5 text-xs font-bold text-navy">Qayta urinish</button>
          </div>
        </div>
      )}
    </div>
  );
}
