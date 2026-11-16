import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { ModeBadge, ModeMark, ModeSwitch } from "@/components/rejim";
import { can, requireUser } from "@/lib/auth";
import { availableModes } from "@/lib/rejim";
import { UstozBottomNav, UstozSideNav } from "./nav";

/** Ustoz rejimi (docs/ROLLAR.md): yashil-firuza rang, 5 tab; guruh ustozi yoki admin */
export default async function UstozLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireUser();
  const modes = await availableModes(profile);
  if (!modes.includes("ustoz") && !can(profile, "groups")) redirect("/app?rejim=talaba");
  const shown = modes.includes("ustoz") ? modes : [...modes.slice(0, 1), "ustoz" as const, ...modes.slice(1)];
  return (
    <div className="flex flex-1 bg-bg">
      <ModeMark mode="ustoz" />
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col px-4 py-5 lg:flex" style={{ background: "linear-gradient(160deg, #0b3d38, #201f1c)" }}>
        <div className="px-2 pb-5"><Logo href="/ustoz" /></div>
        <div className="mb-5"><ModeSwitch mode="ustoz" modes={shown} dark /></div>
        <Suspense><UstozSideNav /></Suspense>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="lg-s sticky top-0 z-20 border-b border-line bg-card lg:hidden" style={{ borderTop: "4px solid #0f8f7e" }}>
          <div className="flex items-center justify-between px-4 py-2.5">
            <Logo href="/ustoz" tone="dark" />
            <ModeBadge mode="ustoz" />
          </div>
          {shown.length > 1 && <div className="px-4 pb-2.5"><ModeSwitch mode="ustoz" modes={shown} /></div>}
        </header>
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-5 pb-28 lg:px-8 lg:pt-8 lg:pb-12">{children}</main>
        <Suspense><UstozBottomNav /></Suspense>
      </div>
    </div>
  );
}
