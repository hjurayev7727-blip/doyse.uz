import { ClipboardList, Crown, FileCheck2, Lock, Users, Video, Zap } from "lucide-react";
import type { ComponentProps } from "react";
import { RequestForm } from "./request-form";

const BENEFITS = [
  { icon: Video, title: "Onlayn dars", text: "Har kuni ustoz bilan" },
  { icon: ClipboardList, title: "Kunlik vazifa", text: "Test + yozma, avtomatik" },
  { icon: Zap, title: "Jonli quiz", text: "Guruh bilan bellashuv" },
  { icon: FileCheck2, title: "Sertifikat testi", text: "Har juma, 90 daqiqa" },
  { icon: Users, title: "Yopiq guruh", text: "Telegram, shaxsiy havola" },
  { icon: Crown, title: "Premium", text: "Cheksiz mashq va sinov" },
];
const SCHEDULE: [string, string][] = [
  ["06:00", "Kunlik test va uy vazifasi ochiladi"],
  ["21:00–23:00", "Onlayn dars"],
  ["20:00", "Bajarilmaganlar eslatmasi"],
  ["Juma", "Haftalik/modul test — sertifikat formatida"],
];

/** Dars — guruhsiz foydalanuvchi uchun sotuv sahifasi: taklif → nima olasiz → jadval → tarif/to'lov/chek */
export function DarsOffer({ status, groupName, form }: {
  status: "open" | "pending" | "closed" | "rejected";
  groupName: string | null;
  form: ComponentProps<typeof RequestForm> | null;
}) {
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <section className="bg-royal overflow-hidden rounded-[22px] p-5 text-white shadow-[0_18px_40px_-22px_rgba(23,22,20,.95)]">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[.14em] text-gold-2"><Lock size={13} aria-hidden /> Guruh darsi · faqat ustoz biriktiradi</p>
        <h1 className="mt-2 text-[24px] font-extrabold leading-tight">Imtihongacha ustoz bilan — har kuni reja asosida</h1>
        <p className="mt-2 text-sm text-slate-300">To‘lov qiling, chekni yuklang — tasdiqlangach guruhga avtomatik qo‘shilasiz.</p>
      </section>

      <section>
        <p className="eyebrow mb-2">Nima olasiz</p>
        <ul className="grid grid-cols-2 gap-2">
          {BENEFITS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="card p-3.5!">
              <span className="chip-icon h-9! w-9!"><Icon size={17} strokeWidth={1.8} aria-hidden /></span>
              <b className="mt-2 block text-[14px] leading-tight">{title}</b>
              <small className="text-[12px] text-mute">{text}</small>
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-4!">
        <p className="eyebrow mb-2">Dars jadvali</p>
        <ol className="space-y-2">
          {SCHEDULE.map(([time, text]) => (
            <li key={time} className="flex gap-3 text-sm">
              <b className="w-[86px] shrink-0 tabular-nums text-navy dark:text-gold-text">{time}</b>
              <span className="text-ink">{text}</span>
            </li>
          ))}
        </ol>
      </section>

      {status === "pending" ? (
        <p role="status" className="card bg-amber-soft! text-sm font-semibold text-amber">
          «{groupName ?? "Guruh"}» ga so‘rovingiz va chekingiz ko‘rib chiqilmoqda. Tasdiqlangach botda xabar keladi.
        </p>
      ) : !form ? (
        <p className="card text-sm text-mute">Hozircha qabul yopiq. Savol bo‘lsa — @Sulton_Jurayev</p>
      ) : (
        <section className="card space-y-3">
          {status === "rejected" && <p className="rounded-xl bg-no-soft px-4 py-3 text-sm font-semibold text-no">Oldingi so‘rov tasdiqlanmadi. To‘lov chekini qayta yuklang.</p>}
          <RequestForm {...form} />
        </section>
      )}
    </div>
  );
}
