import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { groupCourseSettings } from "@/lib/group-request";
import { formatUzs, type Plan } from "@/lib/payments";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { PageHead } from "../_ui/blocks";
import { RowMenu, SheetButton } from "../_ui/menu";
import { PlanForm } from "../sozlamalar/forms";
import { deletePlan, movePlan, togglePlan } from "./actions";
import { CourseForm } from "./course-form";

export const metadata: Metadata = { title: "Admin · Tariflar" };

/** Tariflar: Premium (qo'shish, tahrir, tartib, yashirish, o'chirish) va Dars umumiy narxlari */
export default async function Tariffs() {
  await requireRole("admin");
  const admin = createSupabaseAdmin();
  const [{ data: plans }, course] = await Promise.all([
    admin.from("plans").select("code, title, months, price_uzs, sort, is_active, ends_on, list_price_uzs").order("sort").returns<Plan[]>(),
    groupCourseSettings(),
  ]);
  const list = plans ?? [];
  const blank: Plan = { code: "", title: "", months: 1, price_uzs: 49000, sort: 0, is_active: true, ends_on: null, list_price_uzs: null };

  return (
    <div className="space-y-5">
      <PageHead title="Tariflar" sub="Narx o‘zgarishi faqat yangi to‘lovlarga ta’sir qiladi"
        action={<SheetButton label="+ Yangi" title="Yangi Premium tarif" className="btn-gold shrink-0 px-3.5! py-2! text-sm!"><PlanForm plan={blank} isNew /></SheetButton>} />

      <section className="space-y-2">
        <h2 className="eyebrow">Premium</h2>
        <ul className="card divide-y divide-line p-0!">
          {list.map((p, i) => (
            <li key={p.code} className={`flex items-center gap-2 px-4 py-3 ${p.is_active ? "" : "opacity-60"}`}>
              <span className="min-w-0 flex-1">
                <b className="block text-[15px]">{p.title} <small className="font-mono text-mute">{p.code}</small></b>
                <small className="text-mute">
                  {formatUzs(p.price_uzs)}{p.list_price_uzs ? ` (asosiy ${formatUzs(p.list_price_uzs)})` : ""} · {p.ends_on ? `${new Date(p.ends_on).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent" })} gacha` : `${p.months} oy`}
                </small>
              </span>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${p.is_active ? "bg-ok-soft text-ok" : "bg-bg text-mute"}`}>{p.is_active ? "Sotuvda" : "Yashirin"}</span>
              <RowMenu label={`${p.title}: amallar`} items={[
                { label: "Tahrirlash", title: `${p.title} — tahrirlash`, sheet: <PlanForm plan={p} /> },
                ...(i > 0 ? [{ label: "Yuqoriga", action: movePlan, fields: { code: p.code, dir: "up" } }] : []),
                ...(i < list.length - 1 ? [{ label: "Pastga", action: movePlan, fields: { code: p.code, dir: "down" } }] : []),
                p.is_active ? { label: "Yashirish", action: togglePlan, fields: { code: p.code, on: "0" } } : { label: "Sotuvga qaytarish", action: togglePlan, fields: { code: p.code, on: "1" } },
                { label: "O‘chirish", action: deletePlan, fields: { code: p.code }, confirm: "Tarif o‘chiriladi (to‘lovlarda ishlatilgan bo‘lsa — yashiriladi). Rostdan ham?", danger: true },
              ]} />
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="eyebrow">Dars (guruh) — umumiy narxlar</h2>
        <div className="card"><CourseForm options={course.options} /></div>
      </section>
    </div>
  );
}
