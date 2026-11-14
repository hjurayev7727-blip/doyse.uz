"use client";
import { useActionState } from "react";
import type { Profile } from "@/lib/auth";
import { saveProfile } from "./actions";
import { REGIONS } from "./regions";
import { SheetSelect } from "@/components/sheet-select";

const field = "mt-1.5 w-full rounded-xl border-2 border-line bg-card px-3.5 py-2.5 font-semibold outline-none focus:border-cyan";

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState(saveProfile, null);

  return (
    <form action={action} className="card space-y-4">
      <label className="block text-sm font-bold">
        Ism-familiya
        <input name="full_name" defaultValue={profile.full_name} required minLength={2} maxLength={80} className={field} />
      </label>

      <div className="text-sm font-bold">
        Maqsad
        <div className="mt-1.5">
          <SheetSelect name="goal" label="Maqsad" defaultValue={profile.goal ?? ""} options={[
            { value: "", label: "Tanlanmagan" },
            { value: "abituriyent", label: "Abituriyent — OTMga kirish" },
            { value: "oqituvchi", label: "O'qituvchi — malaka / ustama" },
            { value: "boshqa", label: "Boshqa" },
          ]} />
        </div>
      </div>

      <div className="text-sm font-bold">
        Hudud
        <div className="mt-1.5">
          <SheetSelect name="region" label="Hudud" defaultValue={profile.region ?? ""}
            options={[{ value: "", label: "Tanlanmagan" }, ...REGIONS.map((r) => ({ value: r, label: r }))]} />
        </div>
      </div>


      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-primary">
          {pending ? "Saqlanmoqda…" : "Saqlash"}
        </button>
        {state && (
          <p role="status" className={`text-sm font-semibold ${state.ok ? "text-ok" : "text-no"}`}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
