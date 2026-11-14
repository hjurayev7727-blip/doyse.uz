// v6g namuna sahifalari uchun ilova qobig'i: haqiqiy yuqori panel va tab-panel, ma'lumot sun'iy (prod bazaga tegmaydi).
import type { ReactNode } from "react";
import { BottomNav } from "@/components/app-nav";
import { MobileTop } from "@/components/v6/top";

export function DevShell({ tab, children, bare = false }: { tab?: string; children: ReactNode; bare?: boolean }) {
  return (
    <div className="min-h-dvh bg-bg">
      {!bare && <MobileTop script="latin" action={async () => { "use server"; }} />}
      <main className={`mx-auto w-full max-w-5xl px-4 ${bare ? "pt-3" : "pt-2"} ${tab ? "pb-28" : "pb-8"}`}>{children}</main>
      {tab && <BottomNav activePath={tab} />}
    </div>
  );
}
