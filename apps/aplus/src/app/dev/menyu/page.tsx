// Faqat ishlab chiqish uchun: yangi header va pastki menyu ko'rinishi (Supabase'siz).
import { Bell } from "lucide-react";
import { notFound } from "next/navigation";
import { BottomNav } from "@/components/app-nav";
import { Logo } from "@/components/logo";

export default function DevMenu() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-20 border-b border-line bg-card">
        <div className="flex items-center justify-between px-4 py-2.5">
          <Logo href="/dev/menyu" tone="dark" />
          <div className="flex items-center gap-2">
            <div className="flex overflow-hidden rounded-[9px] border border-line text-[11px] font-bold"><span className="bg-navy px-2 py-1 text-white">Lot</span><span className="px-2 py-1 text-mute">Кир</span></div>
            <span className="grid h-8 w-8 place-items-center rounded-[9px] border border-line"><Bell size={16} strokeWidth={1.8} aria-hidden /></span>
          </div>
        </div>
      </header>
      <main className="space-y-3 p-4">
        <h1 className="text-2xl">Salom, Nodira</h1>
        <div className="bg-royal rounded-[18px] border border-gold/60 p-5 text-white"><p className="text-[11px] font-semibold uppercase tracking-[.12em] text-gold-2">Hozir eng foydalisi</p><h2 className="mt-1 text-xl">Aqlli mashq: Mahalliy hokimiyat №34, №35</h2><button className="bg-foil mt-4 w-full rounded-xl py-3 font-bold text-[#1a1405]">Boshlash</button></div>
        <div className="card flex items-center gap-3"><span className="chip-icon">★</span><b>Takrorlash</b></div>
      </main>
      <BottomNav />
    </div>
  );
}
