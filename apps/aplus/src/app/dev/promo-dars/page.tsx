// Faqat ishlab chiqish uchun: Payme reklama videosi uchun Dars sotuv sahifasi (haqiqiy komponentlar, bazadagi guruh narxlari 10.10).
import { notFound } from "next/navigation";
import { BottomNav } from "@/components/app-nav";
import { MobileTop } from "@/components/v6/top";
import { DarsOffer } from "@/app/app/dars/offer";

const STD = [
  { code: "oy", title: "1 oy", months: 1, price_uzs: 149000, list_price_uzs: 350000 },
  { code: "imtihon", title: "Sertifikatgacha (23-dekabrgacha)", months: 3, price_uzs: 299000, list_price_uzs: 900000 },
];
const SUPER = [
  { code: "oy", title: "1 oy · ustoz shaxsiy e’tibori", months: 1, price_uzs: 199000, list_price_uzs: 500000 },
  { code: "imtihon", title: "Imtihongacha (23-dekabrgacha) · ustoz shaxsiy e’tibori", months: 3, price_uzs: 399000, list_price_uzs: 1200000 },
];

export default function DevPromoDars() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <MobileTop script="latin" action={async () => { "use server"; }} />
      <main className="flex-1 px-4 pt-2 pb-28">
        <DarsOffer status="open" groupName={null} form={{
          options: STD, optionsByGroup: { 3: STD, 5: STD, 4: SUPER },
          groups: [{ id: 3, name: "FAQAT A+ MAGIC GROUP", teacher_name: "Sulton Juraev" }, { id: 5, name: "FAQAT A+ LEADER GROUP", teacher_name: "Sulton Juraev" }, { id: 4, name: "FAQAT A+ SUPER GROUP", teacher_name: "Sulton Juraev" }],
          card: null, payme: true, defaultGroup: 3, defaultName: "",
        }} />
      </main>
      <BottomNav activePath="/app/dars" />
    </div>
  );
}
