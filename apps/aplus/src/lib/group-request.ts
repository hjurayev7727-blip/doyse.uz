import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { esc } from "@/lib/bot/api";
import { botApi, notifyUser } from "@/lib/bot/server";
import { sendGuideToMember } from "@/lib/group-server";
import { FAKE_BLOCKED_TEXT, RECEIPT_BUCKET, formatUzs } from "@/lib/payments";
import { personalCourseInvite } from "@/lib/course-tg";
import { checkReceipt } from "@/lib/receipt";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type GroupOption = { code: string; title: string; price_uzs: number; months: number; list_price_uzs?: number; until?: string };
export type GroupCourse = { price_uzs: number; months: number; options: GroupOption[] };
export const DEFAULT_GROUP_COURSE: GroupCourse = { price_uzs: 300000, months: 1, options: [{ code: "oy", title: "1 oy", price_uzs: 300000, months: 1 }] };

export async function groupCourseSettings(): Promise<GroupCourse> {
  const { data } = await createSupabaseAdmin().from("app_settings").select("value").eq("key", "group_course").maybeSingle<{ value: Partial<GroupCourse> }>();
  return { ...DEFAULT_GROUP_COURSE, ...(data?.value ?? {}) };
}

/** Guruh tariflari: guruhning o'zi belgilagan bo'lsa — o'shalar, aks holda umumiy sozlama */
export async function groupOptions(groupId: number): Promise<GroupOption[]> {
  const [{ data: g }, common] = await Promise.all([
    createSupabaseAdmin().from("groups").select("options").eq("id", groupId).maybeSingle<{ options: GroupOption[] | null }>(),
    groupCourseSettings(),
  ]);
  return g?.options?.length ? g.options : common.options;
}

/** Telefon: faqat raqamlar va boshidagi +; 9–15 raqam */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, "");
  const n = digits.replace(/\D/g, "");
  if (n.length < 9 || n.length > 15) return null;
  return n.length === 9 ? `+998${n}` : `+${n}`;
}

export type GroupRequestResult = { ok: true } | { ok: false; message: string };

/** Chekni tekshirib yuklaydi va so'rov + "kutilmoqda" to'lovni yaratadi; admin va ustozga xabar beradi. */
export async function submitGroupRequest(userId: string, groupId: number, fullName: string, phone: string, file: unknown, option = "oy"): Promise<GroupRequestResult> {
  const receipt = await checkReceipt(file);
  if (!receipt.ok) return { ok: false, message: receipt.message };

  const admin = createSupabaseAdmin();
  const path = `${userId}/${randomUUID()}.${receipt.kind.ext}`;
  const { error: upErr } = await admin.storage.from(RECEIPT_BUCKET).upload(path, receipt.bytes, { contentType: receipt.kind.mime, upsert: false });
  if (upErr) {
    console.error("group receipt upload", upErr.message);
    return { ok: false, message: "Chekni yuklab bo'lmadi. Qayta urinib ko'ring." };
  }
  const sha256 = createHash("sha256").update(receipt.bytes).digest("hex");
  const { data, error } = await admin.rpc("create_group_request", {
    p_user: userId, p_group: groupId, p_name: fullName, p_phone: phone, p_receipt: path, p_sha256: sha256,
    ...(option !== "oy" ? { p_option: option } : {}), // oylik — standart (eski funksiya bilan ham mos)
  });
  const r = data as { ok: boolean; reason?: string; payment_id?: number; teacher_id?: string } | null;
  if (error || !r?.ok) {
    await admin.storage.from(RECEIPT_BUCKET).remove([path]);
    const msg: Record<string, string> = {
      pending: "Oldingi to'lovingiz hali ko'rib chiqilmoqda. Tasdiqlangach xabar beramiz.",
      member: "Siz bu guruhga allaqachon a'zosiz.",
      own: "Bu sizning guruhingiz.",
      group: "Guruh topilmadi yoki hozir so'rov qabul qilmayapti.",
      blocked: FAKE_BLOCKED_TEXT,
      duplicate_receipt: "Bu chek avval yuborilgan. Yangi to'lov chekini yuklang.",
      option: "Tarifni tanlang.",
    };
    if (!r?.reason || !msg[r.reason]) console.error("create_group_request", error?.message ?? r);
    return { ok: false, message: msg[r?.reason ?? ""] ?? "Serverda xatolik. Qayta urinib ko'ring." };
  }
  await notifyGroupRequest(r.payment_id!, groupId, r.teacher_id ?? null, fullName, phone);
  return { ok: true };
}

/** Yangi so'rov: adminlarga (Tasdiqlash/Rad etish tugmalari bilan) va ustozga xabar. Hech qachon xato tashlamaydi. */
async function notifyGroupRequest(paymentId: number, groupId: number, teacherId: string | null, fullName: string, phone: string) {
  try {
    const api = botApi();
    if (!api) return;
    const admin = createSupabaseAdmin();
    const [{ data: g }, { data: pay }, { data: admins }] = await Promise.all([
      admin.from("groups").select("name").eq("id", groupId).maybeSingle<{ name: string }>(),
      admin.from("payments").select("amount_uzs").eq("id", paymentId).maybeSingle<{ amount_uzs: number }>(),
      admin.from("profiles").select("id, telegram_id").eq("role", "admin").not("telegram_id", "is", null).returns<{ id: string; telegram_id: number }[]>(),
    ]);
    const info = `👤 ${esc(fullName)} · ${esc(phone)}\n👥 Guruh: <b>${esc(g?.name ?? "—")}</b>\n💳 ${formatUzs(pay?.amount_uzs ?? 0)}`;
    for (const a of admins ?? []) {
      await api.sendMessage(Number(a.telegram_id), `🧾 <b>Guruhga so‘rov + chek</b>\n\n${info}\nTo‘lov #${paymentId}\n\nKartaga tushganini tekshiring — tasdiqlansa o‘quvchi guruhga avtomatik qo‘shiladi:`, {
        reply_markup: {
          inline_keyboard: [
            [{ text: "✅ Tasdiqlash", callback_data: `pa:${paymentId}` }, { text: "❌ Rad etish", callback_data: `pr:${paymentId}` }],
            [{ text: "🚫 Soxta chek", callback_data: `pf:${paymentId}` }],
          ],
        },
      });
    }
    if (teacherId && !(admins ?? []).some((a) => a.id === teacherId)) {
      await notifyUser(teacherId, `📥 <b>Guruhingizga yangi so‘rov</b>\n\n${info}\n\nTo‘lov cheki admin tekshiruvida. Tasdiqlansa — o‘quvchi guruhga avtomatik qo‘shiladi.`, { text: "👥 Guruh", path: `/ustoz/guruh?g=${groupId}` }, [], "pay");
    }
  } catch (e) {
    console.error("notifyGroupRequest", (e as Error).message);
  }
}

/** To'lov tasdiqlangach: guruh to'lovi bo'lsa — o'quvchiga, ustozga xabar va qo'llanma. Oddiy Premium to'lovida false qaytaradi. */
export async function afterGroupPaymentApproved(paymentId: number): Promise<boolean> {
  const admin = createSupabaseAdmin();
  const { data: p } = await admin.from("payments").select("user_id, group_request_id").eq("id", paymentId)
    .maybeSingle<{ user_id: string; group_request_id: number | null }>();
  if (!p?.group_request_id) return false;
  const { data: req } = await admin.from("group_requests").select("group_id, full_name, groups(name, teacher_id, tg_chat_id)").eq("id", p.group_request_id)
    .maybeSingle<{ group_id: number; full_name: string; groups: { name: string; teacher_id: string; tg_chat_id: number | null } | null }>();
  if (!req) return false;
  const name = req.groups?.name ?? "guruh";
  const invite = await personalCourseInvite(req.full_name, req.groups?.tg_chat_id);
  await notifyUser(
    p.user_id,
    `✅ To‘lovingiz tasdiqlandi — siz <b>${esc(name)}</b> guruhiga qo‘shildingiz.\n\nDars topshiriqlari «Dars» bo‘limida va shu botda chiqadi. To‘langan davr uchun <b>Premium</b> ham yoqildi.` +
      (invite ? "\n\n👥 Yopiq Telegram guruhga qo‘shiling — havola faqat siz uchun, 3 kun amal qiladi:" : ""),
    { text: "📚 Dars", path: "/app/dars" },
    invite ? [[{ text: "👥 Telegram guruhga qo‘shilish", url: invite }]] : [], "pay",
  );
  await sendGuideToMember(req.group_id, p.user_id).catch(() => {});
  if (req.groups?.teacher_id) {
    await notifyUser(req.groups.teacher_id, `✅ <b>${esc(req.full_name)}</b> to‘lovni tasdiqlatdi va «${esc(name)}» guruhiga qo‘shildi.`, { text: "👥 Guruh", path: `/ustoz/guruh?g=${req.group_id}` }, [], "pay");
  }
  return true;
}
