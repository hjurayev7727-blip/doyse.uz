// Faqat ishlab chiqish uchun: to'lov formasi ko'rinishi (yuborish Supabase'siz ishlamaydi).
import { notFound } from "next/navigation";
import { PayForm } from "@/app/app/premium/pay-form";
import { formatUzs } from "@/lib/payments";

export default async function DevPremium({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  // ?payme=0 — Payme o'chiq ko'rinish (standart: yoqilgan, asosiy usul)
  const payme = (await searchParams).payme !== "0";
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 px-4 py-6">
      <p className="rounded-xl bg-amber-soft px-4 py-2 text-sm font-semibold">DEV · to&apos;lov formasi (yuborilmaydi)</p>
      <div className="card">
        <PayForm payme={payme} manualPending={false} card={{ number: "9860 0101 2085 7916", holder: "Sulton Jurayev" }} plans={[
          { code: "sertifikat", title: "Sertifikatgacha (imtihon kunigacha)", months: 3, priceUzs: 99000, price: formatUzs(99000) },
          { code: "oy1", title: "1 oy", months: 1, priceUzs: 29000, price: formatUzs(29000), oldPrice: formatUzs(49000), saleUntil: "4-oktabrgacha" },
          { code: "oy3", title: "3 oy", months: 3, priceUzs: 59000, price: formatUzs(59000), oldPrice: formatUzs(129000) },
        ]} />
      </div>
    </main>
  );
}
