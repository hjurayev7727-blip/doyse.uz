// Faqat ishlab chiqish uchun: Dars sotuv sahifasi namunasi
import { notFound } from "next/navigation";
import { BottomNav } from "@/components/app-nav";
import { DarsOffer } from "@/app/app/dars/offer";
import { DevHeader } from "../header";

export default function DevDars() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="min-h-dvh bg-bg pb-28">
      <DevHeader />
      <main className="p-4">
        <DarsOffer status="open" groupName={null} form={{
          options: [
            { code: "oy", title: "1 oy (8-noyabrgacha)", price_uzs: 149000, list_price_uzs: 350000 },
            { code: "imtihon", title: "Imtihongacha (23-dekabrgacha)", price_uzs: 299000, list_price_uzs: 900000 },
          ],
          groups: [{ id: 1, name: "Faqat A+", teacher_name: "Sulton Juraev" }],
          card: { number: "9860 0101 2085 7916", holder: "Sulton Jurayev" },
          defaultGroup: null,
          defaultName: "Aziza Karimova",
        }} />
      </main>
      <BottomNav activePath="/app/dars" />
    </div>
  );
}
