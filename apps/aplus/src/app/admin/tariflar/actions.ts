"use server";
import { revalidatePath } from "next/cache";
import { logAdmin } from "@/lib/admin-log";
import { requireRole } from "@/lib/auth";
import { groupCourseSettings } from "@/lib/group-request";
import { createSupabaseAdmin } from "@/lib/supabase/server";

const done = () => { revalidatePath("/admin/tariflar"); revalidatePath("/app/premium"); revalidatePath("/app/dars"); };

/** Tartib: yuqoriga/pastga (qo'shni tarif bilan sort almashadi) */
export async function movePlan(form: FormData) {
  await requireRole("admin");
  const code = String(form.get("code"));
  const dir = form.get("dir") === "up" ? -1 : 1;
  const admin = createSupabaseAdmin();
  const { data } = await admin.from("plans").select("code, sort").order("sort").returns<{ code: string; sort: number }[]>();
  const list = data ?? [];
  const i = list.findIndex((p) => p.code === code);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  // Bir xil sort bo'lsa ham to'g'ri ishlashi uchun hammasini qayta raqamlaymiz
  [list[i], list[j]] = [list[j], list[i]];
  await Promise.all(list.map((p, k) => admin.from("plans").update({ sort: k + 1 }).eq("code", p.code)));
  done();
}

export async function togglePlan(form: FormData) {
  const { userId } = await requireRole("admin");
  const code = String(form.get("code"));
  const on = form.get("on") === "1";
  await createSupabaseAdmin().from("plans").update({ is_active: on }).eq("code", code);
  await logAdmin(userId, "plan_toggle", code, { on });
  done();
}

/** O'chirish: to'lovlarda ishlatilgan tarif — faqat yashiriladi */
export async function deletePlan(form: FormData) {
  const { userId } = await requireRole("admin");
  const code = String(form.get("code"));
  const admin = createSupabaseAdmin();
  const { count } = await admin.from("payments").select("*", { count: "exact", head: true }).eq("plan_code", code);
  if (count) await admin.from("plans").update({ is_active: false }).eq("code", code);
  else await admin.from("plans").delete().eq("code", code);
  await logAdmin(userId, count ? "plan_toggle" : "plan_delete", code, count ? { on: false } : {});
  done();
}

export type CourseState = { ok: boolean; message: string } | null;

/** Dars (guruh) umumiy tariflari: 1–3 qator (oy / imtihon / uch) */
export async function saveCourseOptions(_p: CourseState, form: FormData): Promise<CourseState> {
  const { userId } = await requireRole("admin");
  const codes = ["oy", "imtihon", "uch"];
  const options = codes.map((code, i) => ({
    code,
    title: String(form.get(`o${i}_title`) ?? "").trim().slice(0, 40),
    price_uzs: Number(String(form.get(`o${i}_price`) ?? "").replace(/\D/g, "")),
    months: Number(form.get(`o${i}_months`) ?? 0),
    ...(Number(String(form.get(`o${i}_list`) ?? "").replace(/\D/g, "")) ? { list_price_uzs: Number(String(form.get(`o${i}_list`)).replace(/\D/g, "")) } : {}),
  })).filter((o) => o.title && o.price_uzs >= 1000 && o.months >= 1 && o.months <= 12);
  if (!options.length) return { ok: false, message: "Kamida bitta tarif kerak (nom, narx, oy)" };
  const cur = await groupCourseSettings();
  const value = { ...cur, price_uzs: options[0].price_uzs, months: options[0].months, options };
  const { error } = await createSupabaseAdmin().from("app_settings").upsert({ key: "group_course", value, updated_by: userId }, { onConflict: "key" });
  if (error) return { ok: false, message: error.message };
  await logAdmin(userId, "course_prices", null, { name: options.map((o) => `${o.title} ${o.price_uzs}`).join(", ") });
  done();
  return { ok: true, message: "Saqlandi — o‘z tarifi bo‘lmagan guruhlarga qo‘llanadi" };
}
