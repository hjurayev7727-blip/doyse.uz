import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import type { ManualPaymentSettings } from "@/lib/payments";
import { paymeEnv } from "@/lib/payme";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { PaymentSettingsForm, PaymeSettingsForm } from "./forms";
import { setBillingMode, setExamDate, setPremiumKlub } from "./actions";
import { loadKlub } from "@/lib/premium-klub";
import { examDate } from "@/lib/exam-date";
import { ConfirmButton } from "../_ui/confirm";
import { billingTest } from "@/lib/billing";

export const metadata: Metadata = { title: "Sozlamalar" };

export default async function AdminSettings() {
  await requireRole("admin");
  const admin = createSupabaseAdmin();
  const [billingTestMode, exam, klub] = await Promise.all([billingTest(), examDate(), loadKlub()]);
  const [{ data: pay }, { data: payme }] = await Promise.all([
    admin.from("app_settings").select("value").eq("key", "manual_payment").maybeSingle<{ value: ManualPaymentSettings }>(),
    admin.from("app_settings").select("value").eq("key", "payme").maybeSingle<{ value: { enabled?: boolean } }>(),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Rekvizitlar va to‘lov</h1>

      <a href="/admin/tariflar" className="card flex items-center justify-between font-bold">Tariflar (Premium va Dars) <span className="text-mute">›</span></a>

      <form action={setExamDate} className="card flex flex-wrap items-end gap-3">
        <label className="flex-1">
          <b className="block">Imtihon sanasi</b>
          <small className="text-mute">Talabalar Bosh sahifasidagi «📅 N kun» shu sanadan hisoblanadi</small>
          <input type="date" name="date" required defaultValue={exam.toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" })} className="mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3.5 py-2.5 font-semibold outline-none focus:border-cyan" />
        </label>
        <button className="btn-gold px-4! py-2.5! text-sm!">Saqlash</button>
      </form>

      <form action={setPremiumKlub} className="card space-y-2">
        <b className="block">👑 Premium klub</b>
        <small className="text-mute">Faqat Premium a’zolar ko‘radi (Profil → Premium klub)</small>
        <textarea name="tip" rows={4} defaultValue={klub.tip} placeholder="Bu haftaning ustoz maslahati" className="mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3.5 py-2.5 font-semibold outline-none focus:border-cyan" />
        <div className="flex items-end gap-3">
          <label className="flex-1 text-sm font-semibold">Yopiq musobaqa ID (ixtiyoriy)
            <input name="contest_id" inputMode="numeric" defaultValue={klub.contestId ?? ""} className="mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3.5 py-2.5 font-semibold outline-none focus:border-cyan" />
          </label>
          <button className="btn-gold px-4! py-2.5! text-sm!">Saqlash</button>
        </div>
      </form>

      <form action={setBillingMode} className="card space-y-2">
        <input type="hidden" name="test" value={billingTestMode ? "0" : "1"} />
        <div className="flex items-center justify-between gap-3">
          <span>
            <b className="block">Dars to‘lov nazorati</b>
            <small className="text-mute">{billingTestMode ? "🧪 Test rejimi: eslatma va so‘rovlar faqat adminlarga, hech kim chiqarilmaydi" : "✅ Real rejim: o‘quvchi va ustozlarga boradi, ustoz chiqara oladi"}</small>
          </span>
          <ConfirmButton message={billingTestMode ? "Real rejim yoqilsinmi? Eslatmalar o‘quvchilarga, so‘rovlar ustozlarga boradi." : "Test rejimiga qaytarilsinmi?"} yes={billingTestMode ? "Real rejimni yoqish" : "Testga qaytarish"}
            className={billingTestMode ? "btn-gold shrink-0 px-3! py-2! text-sm!" : "btn-ghost shrink-0 px-3! py-2! text-sm!"}>{billingTestMode ? "Real rejimni yoqish" : "Testga qaytarish"}</ConfirmButton>
        </div>
        <p className="text-xs text-mute">Tartib: to‘lovdan 3 kun, 1 kun oldin va to‘lov kuni eslatma → 3 kun kechikish (har kuni ogohlantirish) → 4-kuni qizil va «Ustozga so‘rov» tugmasi. Chiqarishni faqat ustoz qiladi.</p>
      </form>

      <PaymeSettingsForm enabled={payme?.value?.enabled === true} configured={paymeEnv() !== null} />

      <PaymentSettingsForm value={pay?.value ?? { card: "", holder: "", note: "" }} />
    </div>
  );
}
