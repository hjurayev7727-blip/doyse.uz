import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { dbMode } from "@/lib/d1/mode";
import { displayName, type TelegramUser } from "@/lib/telegram";

/**
 * Supabase Telegram'ni o'zi qo'llab-quvvatlamaydi. Shuning uchun:
 *   1) Telegram imzosi serverda tekshiriladi (lib/telegram.ts);
 *   2) telegram_id bo'yicha profil topiladi yoki yangi foydalanuvchi yaratiladi
 *      (texnik email bilan — foydalanuvchiga ko'rinmaydi, xat yuborilmaydi);
 *   3) admin API orqali bir martalik token olinib, verifyOtp bilan cookie sessiya ochiladi.
 */
const TECH_EMAIL_DOMAIN = "telegram.aplus-huquq.uz";

/** Profil sahifasida "Telegram'ni bog'lash" bosilganda qo'yiladi (qiymati — user id, 10 daqiqa). */
export const LINK_COOKIE = "tg_link";

export function technicalEmail(telegramId: number) {
  return `tg${telegramId}@${TECH_EMAIL_DOMAIN}`;
}

export function isTechnicalEmail(email: string | null | undefined) {
  return Boolean(email?.endsWith(`@${TECH_EMAIL_DOMAIN}`));
}

export type TelegramLinkResult =
  | { ok: true; email: string; created: boolean }
  | { ok: false; reason: "taken" | "error"; message?: string };

/** Telegram hisobiga mos Supabase foydalanuvchisining emailini qaytaradi (kerak bo'lsa yaratadi). */
export async function resolveTelegramUser(admin: SupabaseClient, tg: TelegramUser): Promise<TelegramLinkResult> {
  const existing = await admin.from("profiles").select("id").eq("telegram_id", tg.id).maybeSingle();
  if (existing.error) return { ok: false, reason: "error", message: existing.error.message };

  if (existing.data) {
    const { data, error } = await admin.auth.admin.getUserById(existing.data.id);
    if (error || !data.user?.email) return { ok: false, reason: "error", message: error?.message };
    await admin.from("profiles").update({ telegram_username: tg.username ?? null }).eq("id", existing.data.id);
    return { ok: true, email: data.user.email, created: false };
  }

  // Yagona ID (YAGONA_ID=1, public.people bor): odam boshqa ilovada (Ilmiy) bo'lsa — o'sha auth hisobi, A+ profili qo'shiladi
  // D1 da people jadvali yo'q: bu yo'l faqat Supabase rejimida (25.11 dan yangi foydalanuvchi shu yerda yiqilardi)
  if (process.env.YAGONA_ID === "1" && dbMode() !== "d1") {
    const person = await admin.from("people").select("id").eq("telegram_id", tg.id).maybeSingle();
    if (person.error) return { ok: false, reason: "error", message: person.error.message };
    if (person.data) {
      const { data, error } = await admin.auth.admin.getUserById(person.data.id);
      if (error || !data.user?.email) return { ok: false, reason: "error", message: error?.message };
      const ins = await admin.from("profiles").insert({
        id: person.data.id,
        telegram_id: tg.id,
        telegram_username: tg.username ?? null,
        full_name: displayName(tg).slice(0, 80),
        avatar_url: tg.photo_url ?? null,
      });
      if (ins.error && ins.error.code !== "23505") return { ok: false, reason: "error", message: ins.error.message };
      await admin.from("memberships").upsert({ person_id: person.data.id, app: "aplus" }, { ignoreDuplicates: true });
      return { ok: true, email: data.user.email, created: true };
    }
  }

  const email = technicalEmail(tg.id);
  const { error } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    // telegram_id — faqat app_metadata da: uni faqat server yoza oladi (user_metadata ni foydalanuvchi o'zi
    // signUp orqali yozishi mumkin — trigger u yerdan o'qisa, begona hisobni oldindan "egallash" mumkin bo'lardi)
    app_metadata: { telegram_id: String(tg.id), telegram_username: tg.username ?? null, provider: "telegram" },
    user_metadata: { full_name: displayName(tg), avatar_url: tg.photo_url },
  });
  if (error && !/already|exists|registered/i.test(error.message)) return { ok: false, reason: "error", message: error.message };

  // Supabase Auth telegram_id'ni (app_metadata) foydalanuvchi qatori yaratilgandan KEYIN yozadi — trigger uni
  // ko'rmaydi. Shuning uchun profilni server o'zi bog'laydi. Email band bo'lsa ham shu yo'l: faqat server
  // yoza oladigan app_metadata.telegram_id aynan shu Telegram hisobi bo'lsagina bog'lanadi (parallel so'rov
  // yoki yarim yaratilgan hisob). Aks holda texnik emailni kimdir oldindan egallagan: kirish BERILMAYDI.
  const linked = await admin.rpc("link_telegram_profile", {
    p_email: email,
    p_telegram_id: tg.id,
    p_username: tg.username ?? null,
  });
  if (linked.error) return { ok: false, reason: "error", message: linked.error.message };
  if (linked.data) return { ok: true, email, created: !error };
  return { ok: false, reason: "error", message: `texnik email band, lekin telegram_id bog'lanmagan: ${email}` };
}

/** Kirgan foydalanuvchiga (masalan, Google orqali) Telegram hisobini bog'laydi. */
export async function linkTelegram(admin: SupabaseClient, userId: string, tg: TelegramUser): Promise<TelegramLinkResult> {
  const owner = await admin.from("profiles").select("id").eq("telegram_id", tg.id).maybeSingle();
  if (owner.error) return { ok: false, reason: "error", message: owner.error.message };
  if (owner.data && owner.data.id !== userId) return { ok: false, reason: "taken" };

  const { error } = await admin
    .from("profiles")
    .update({ telegram_id: tg.id, telegram_username: tg.username ?? null })
    .eq("id", userId);
  return error ? { ok: false, reason: "error", message: error.message } : { ok: true, email: "", created: false };
}

/**
 * Telegram foydalanuvchisini tizimga kiritadi (kerak bo'lsa yaratadi) va cookie sessiyasini o'rnatadi.
 * `supabase` — so'rov cookie'lariga bog'langan klient, `admin` — maxfiy kalitli klient.
 */
export async function signInTelegramUser(
  supabase: SupabaseClient,
  admin: SupabaseClient,
  tg: TelegramUser,
): Promise<{ ok: true; userId?: string; created: boolean } | { ok: false; step: string; message?: string }> {
  const resolved = await resolveTelegramUser(admin, tg);
  if (!resolved.ok) return { ok: false, step: "resolve", message: resolved.message };

  const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: "magiclink", email: resolved.email });
  if (linkError || !link.properties?.hashed_token) return { ok: false, step: "generateLink", message: linkError?.message };

  const { data: otp, error: otpError } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: link.properties.hashed_token });
  if (otpError) return { ok: false, step: "verifyOtp", message: otpError.message };
  // Kirish vidjeti botga yozish ruxsatini so'raydi (request-access=write), Mini App esa bot chatidan ochiladi —
  // shuning uchun bot eslatma yubora oladi. Bloklagan bo'lsa, birinchi yuborishda bot_enabled o'zi o'chadi.
  await admin.from("profiles").update({ bot_enabled: true }).eq("telegram_id", tg.id);
  return { ok: true, userId: otp.user?.id, created: resolved.created };
}
