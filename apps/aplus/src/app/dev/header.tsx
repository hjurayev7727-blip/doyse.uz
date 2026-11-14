// Namuna sahifalar uchun mobil sarlavha (haqiqiy /app sarlavhasi bilan bir xil ko'rinish)
import { Bell } from "lucide-react";
import { Logo } from "@/components/logo";

export function DevHeader({ cyr = false }: { cyr?: boolean }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-card">
      <div className="flex items-center justify-between px-4 py-2.5">
        <Logo href="#" tone="dark" />
        <div className="flex items-center gap-2">
          <div data-no-translit className="flex overflow-hidden rounded-[9px] border border-line text-[11px] font-bold"><span className={`px-2 py-1 ${cyr ? "text-mute" : "bg-navy text-white"}`}>Lot</span><span className={`px-2 py-1 ${cyr ? "bg-navy text-white" : "text-mute"}`}>Кир</span></div>
          <span className="grid h-8 w-8 place-items-center rounded-[9px] border border-line"><Bell size={16} strokeWidth={1.8} aria-hidden /></span>
        </div>
      </div>
    </header>
  );
}
