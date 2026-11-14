"use server";
// Admin «E'lonlar» (migratsiya 099): yaratish/tahrir, holat, o'chirish. Faqat admin; yozuv — service role, jurnalga.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logAdmin } from "@/lib/admin-log";
import { requireRole } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";

const ACTION = /^(\/app[A-Za-z0-9/_?=&-]*|startapp=[A-Za-z0-9_-]{1,64}|tg:[A-Za-z0-9_]{5,32}(\?startapp=[A-Za-z0-9_-]{1,64})?)$/;
// datetime-local (Toshkent vaqti) → ISO
const local = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/).transform((v) => new Date(`${v}:00+05:00`).toISOString());

const Input = z.object({
  id: z.coerce.number().int().positive().optional(),
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().max(600),
  tag: z.enum(["yangilik", "musobaqa", "aksiya", "hamkor"]),
  button_text: z.string().trim().max(40).transform((v) => v || null),
  action: z.string().trim().transform((v) => v || null).refine((v) => v == null || ACTION.test(v), "Amal: /app/… yoki startapp=… yoki tg:bot?startapp=…"),
  color: z.enum(["gold", "blue", "green", "purple", "red", "navy"]),
  carousel: z.boolean(),
  audience: z.enum(["all", "premium", "free"]),
  starts_at: local.optional(),
  ends_at: local.optional(),
  status: z.enum(["draft", "active"]),
});

export async function saveAnnouncement(form: FormData) {
  const { userId } = await requireRole("admin");
  const opt = (k: string) => (form.get(k) ? String(form.get(k)) : undefined);
  const parsed = Input.safeParse({
    id: opt("id"), title: form.get("title"), body: form.get("body") ?? "", tag: form.get("tag"), button_text: form.get("button_text") ?? "",
    action: form.get("action") ?? "", color: form.get("color"), carousel: form.get("carousel") === "on", audience: form.get("audience"),
    starts_at: opt("starts_at"), ends_at: opt("ends_at"), status: form.get("status"),
  });
  if (!parsed.success) redirect(`/admin/elonlar/tahrir?${form.get("id") ? `id=${form.get("id")}&` : ""}xato=${encodeURIComponent(parsed.error.issues[0]?.message ?? "forma")}`);
  const { id, ...v } = parsed.data;
  // Tahrirda «Hozir» — boshlanish vaqti o'zgarmaydi (lentadagi tartib saqlanadi)
  const { starts_at, ...rest } = v;
  const row = { ...rest, ...(starts_at || !id ? { starts_at: starts_at ?? new Date().toISOString() } : {}), ends_at: v.ends_at ?? null, updated_at: new Date().toISOString() };
  if (row.ends_at && row.ends_at <= (starts_at ?? new Date().toISOString())) redirect(`/admin/elonlar/tahrir?${id ? `id=${id}&` : ""}xato=${encodeURIComponent("Tugash vaqti boshlanishdan keyin bo'lsin")}`);
  const admin = createSupabaseAdmin();
  const { data, error } = id
    ? await admin.from("announcements").update(row).eq("id", id).select("id").single<{ id: number }>()
    : await admin.from("announcements").insert({ ...row, created_by: userId }).select("id").single<{ id: number }>();
  if (error || !data) redirect(`/admin/elonlar?xato=${encodeURIComponent(error?.message ?? "saqlanmadi")}`);
  await logAdmin(userId, id ? "announcement.update" : "announcement.create", data.id, { title: row.title, status: row.status });
  revalidatePath("/admin/elonlar");
  revalidatePath("/app/aplus");
  redirect("/admin/elonlar?ok=1");
}

const Id = z.coerce.number().int().positive();

export async function setAnnouncementStatus(form: FormData) {
  const { userId } = await requireRole("admin");
  const id = Id.parse(form.get("id"));
  const status = z.enum(["draft", "active", "archived"]).parse(form.get("status"));
  await createSupabaseAdmin().from("announcements").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  await logAdmin(userId, "announcement.status", id, { status });
  revalidatePath("/admin/elonlar");
  revalidatePath("/app/aplus");
}

export async function deleteAnnouncement(form: FormData) {
  const { userId } = await requireRole("admin");
  const id = Id.parse(form.get("id"));
  await createSupabaseAdmin().from("announcements").delete().eq("id", id);
  await logAdmin(userId, "announcement.delete", id);
  revalidatePath("/admin/elonlar");
  revalidatePath("/app/aplus");
}
