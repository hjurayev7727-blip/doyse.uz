// 12.12 (Sultan: «A+ guruhlari va kanal ham Doyse botidan»): A+ Huquq 2-bosqichi.
// Kalit yoqilganda (app_settings.doyse_guruh = '1') guruh va kanallarga (chat_id < 0 yoki @kanal) ketadigan har bir Bot API chaqiruvi
// Doyse boti (@doyse_uz_bot) nomidan — Doyse API workeriga service binding (DOYSE_API) orqali. Doyse webhooki A+ guruhlaridagi
// yangilanishlarni /api/bot ga x-ichki kaliti bilan uzatadi (apps/api/src/aplusko.mjs). Hamjamiyat guruhi tashqarida.
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { BotApiError, type BotApi } from "@/lib/bot/api";
import { HAMJAMIYAT_CHAT_ID } from "@/lib/hamjamiyat-text";
import { createSupabaseAdmin } from "@/lib/supabase/server";

type Fetcher = { fetch(input: string, init?: RequestInit): Promise<Response> };

/** Ichki kalit: app_settings.ichki_kalit (Doyse API birinchi so'rovda yaratadi) — ikkala worker bir bazani o'qiydi */
let kalitKesh = "";
export async function ichkiKalit(): Promise<string> {
  if (kalitKesh) return kalitKesh;
  try {
    const { data } = await createSupabaseAdmin().from("app_settings").select("value").eq("key", "ichki_kalit").maybeSingle<{ value: unknown }>();
    const k = typeof data?.value === "string" ? data.value : "";
    if (k.length >= 32) kalitKesh = k;
    return k;
  } catch {
    return "";
  }
}
export function _kalitQoy(k: string) {
  kalitKesh = k;
}

function doyseApi(): Fetcher | null {
  try {
    return ((getCloudflareContext().env as unknown as { DOYSE_API?: Fetcher }).DOYSE_API ?? null);
  } catch {
    return null;
  }
}

let kesh = { at: 0, on: false };
export async function guruhYoqilgan(): Promise<boolean> {
  if (Date.now() - kesh.at < 60_000) return kesh.on;
  let on = false;
  try {
    const { data } = await createSupabaseAdmin().from("app_settings").select("value").eq("key", "doyse_guruh").maybeSingle<{ value: unknown }>();
    on = String(data?.value ?? "").replace(/"/g, "") === "1";
  } catch {
    on = false;
  }
  kesh = { at: Date.now(), on };
  return on;
}
export function _keshTozala(on?: boolean) {
  kesh = on === undefined ? { at: 0, on: false } : { at: Date.now(), on };
}

/** Guruh yoki kanal (Hamjamiyatdan tashqari) — Doyse boti orqali ketadi */
export function guruhChat(chatId: unknown): boolean {
  if (typeof chatId === "string") return chatId.startsWith("@") || (/^-\d+$/.test(chatId) && Number(chatId) !== HAMJAMIYAT_CHAT_ID);
  return typeof chatId === "number" && chatId < 0 && chatId !== HAMJAMIYAT_CHAT_ID;
}

/** Doyse boti nomidan Bot API chaqiruvi */
export async function doyseCall<T>(method: string, params: Record<string, unknown>, api: Fetcher | null = doyseApi()): Promise<T> {
  if (!api) throw new BotApiError(method, 503, "DOYSE_API binding yo'q");
  const res = await api.fetch(`https://ichki/ichki/tg/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-ichki": await ichkiKalit() },
    body: JSON.stringify(params),
  });
  const body = (await res.json().catch(() => ({}))) as { ok?: boolean; result?: T; error_code?: number; description?: string; parameters?: { retry_after?: number } };
  if (!body.ok) throw new BotApiError(method, body.error_code ?? res.status, body.description ?? "unknown", body.parameters?.retry_after);
  return body.result as T;
}

/** hammasi=true — Doyse webhookidan uzatilgan yangilanish: barcha javoblar (callback ham) Doyse boti nomidan */
export function viaDoyse(base: BotApi, hammasi = false, fetcher?: Fetcher | null): BotApi {
  const call: BotApi["call"] = async (method, params) => {
    if (hammasi || (guruhChat(params.chat_id) && (await guruhYoqilgan()))) return doyseCall(method, params, fetcher === undefined ? doyseApi() : fetcher);
    return base.call(method, params);
  };
  return {
    call,
    async sendMessage(chatId, html, opts = {}) {
      if (hammasi || (guruhChat(chatId) && (await guruhYoqilgan())))
        await call("sendMessage", { chat_id: chatId, text: html, parse_mode: "HTML", link_preview_options: { is_disabled: true }, ...opts });
      else await base.sendMessage(chatId, html, opts);
    },
  };
}

/** A+ webhookiga Telegramdan to'g'ridan kelgan guruh yangilanishi — kalit yoqilganda e'tiborsiz (endi Doyse boti orqali keladi).
 *  Eski A+ xabarlaridagi tugmalar (callback) va eski so'rovnomalar javoblari (poll_answer) A+ ning o'zida qoladi. */
export function togridanGuruh(up: { message?: { chat?: { id: number } }; edited_message?: { chat?: { id: number } }; chat_join_request?: { chat?: { id: number } }; channel_post?: { chat?: { id: number } } }): boolean {
  const id = up.message?.chat?.id ?? up.edited_message?.chat?.id ?? up.chat_join_request?.chat?.id ?? up.channel_post?.chat?.id;
  return guruhChat(id);
}

/** Soatiga bir marta: Doyse boti A+ chatlarida admin ekanini tekshiradi → app_settings.doyse_admin */
export async function doyseAdminTekshir(): Promise<Record<string, unknown> | null> {
  const db = createSupabaseAdmin();
  const soat = new Date().toISOString().slice(0, 13);
  const { data: prev } = await db.from("app_settings").select("value").eq("key", "doyse_admin").maybeSingle<{ value: { soat?: string } | null }>();
  if (prev?.value?.soat === soat) return null;
  if (!doyseApi()) return null;
  const me = await doyseCall<{ id: number; username: string }>("getMe", {});
  const { data: chats } = await db.from("bot_chats").select("chat_id, title").eq("status", "administrator");
  const natija: Record<string, unknown> = {};
  for (const c of (chats ?? []) as { chat_id: number; title: string }[]) {
    if (c.chat_id === HAMJAMIYAT_CHAT_ID) continue;
    try {
      const m = await doyseCall<Record<string, unknown>>("getChatMember", { chat_id: c.chat_id, user_id: me.id });
      natija[c.title] = { id: c.chat_id, status: m.status, kick: m.can_restrict_members ?? null, invite: m.can_invite_users ?? null, post: m.can_post_messages ?? null, del: m.can_delete_messages ?? null };
    } catch (e) {
      natija[c.title] = { id: c.chat_id, xato: (e as Error).message };
    }
  }
  const v = { soat, bot: me.username, chats: natija };
  await db.from("app_settings").upsert({ key: "doyse_admin", value: v, updated_at: new Date().toISOString() }, { onConflict: "key" });
  return v;
}

/** Bir marta: Doyse webhookiga edited_message qo'shiladi (GIPER javobini tahrirlash) */
export async function doyseWebhookYangila(): Promise<unknown> {
  const api = doyseApi();
  if (!api) return null;
  const r = await api.fetch("https://ichki/ichki/webhook", { method: "POST", headers: { "x-ichki": await ichkiKalit() } });
  return r.json().catch(() => null);
}
