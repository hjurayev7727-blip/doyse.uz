import "server-only";
import { logAdmin } from "@/lib/admin-log";
import { BotApiError, esc, type BotApi, type InlineButton } from "@/lib/bot/api";
import { openApp } from "@/lib/bot/handler";
import { botApi } from "@/lib/bot/server";
import { markBotBlocked } from "@/lib/bot-blocked";
import { botEnv, env } from "@/lib/env";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { withFooter } from "@/lib/channel";

export type Broadcast = {
  id: number; segment: string; body: string; button_text: string | null; button_path: string | null; status: string;
  total: number; sent: number; failed: number; photo_file_id: string | null; scheduled_at: string | null; finished_at: string | null; deleted_count: number;
};
export const BC_COLS = "id, segment, body, button_text, button_path, status, total, sent, failed, photo_file_id, scheduled_at, finished_at, deleted_count";
const BATCH = 40;

/** Admin matni: ekranlanadi, *qalin* — <b> */
export const bodyHtml = (body: string) => esc(body).replace(/\*([^*\n]+)\*/g, "<b>$1</b>");
const keyboard = (b: Pick<Broadcast, "button_text" | "button_path">): { inline_keyboard: InlineButton[][] } | undefined =>
  b.button_text && b.button_path ? { inline_keyboard: openApp(env().NEXT_PUBLIC_SITE_URL, b.button_text, b.button_path) } : undefined;

/** Bitta xabar (rasm bo'lsa — sendPhoto), message_id qaytaradi */
export async function sendOne(api: BotApi, chatId: number, b: Pick<Broadcast, "body" | "button_text" | "button_path" | "photo_file_id">, prefix = ""): Promise<number> {
  const text = withFooter(prefix + bodyHtml(b.body), b.photo_file_id ? 1024 : 4096);
  const markup = keyboard(b);
  const r = b.photo_file_id
    ? await api.call<{ message_id: number }>("sendPhoto", { chat_id: chatId, photo: b.photo_file_id, caption: text, parse_mode: "HTML", ...(markup ? { reply_markup: markup } : {}) })
    : await api.call<{ message_id: number }>("sendMessage", { chat_id: chatId, text, parse_mode: "HTML", link_preview_options: { is_disabled: true }, ...(markup ? { reply_markup: markup } : {}) });
  return r.message_id;
}

/** Rasmni Telegram'ga yuklash (adminning o'z chatiga) — file_id keyin hammaga qayta ishlatiladi */
export async function uploadPhoto(chatId: number, file: File, caption: string): Promise<string> {
  const cfg = botEnv();
  if (!cfg) throw new Error("Bot sozlanmagan");
  const fd = new FormData();
  fd.set("chat_id", String(chatId));
  fd.set("caption", caption);
  fd.set("parse_mode", "HTML");
  fd.set("photo", file, file.name || "rasm.jpg");
  const res = await fetch(`https://api.telegram.org/bot${cfg.TELEGRAM_BOT_TOKEN}/sendPhoto`, { method: "POST", body: fd });
  const j = (await res.json()) as { ok: boolean; description?: string; result?: { photo: { file_id: string }[] } };
  if (!j.ok || !j.result?.photo?.length) throw new Error(j.description ?? "Rasm yuklanmadi");
  return j.result.photo[j.result.photo.length - 1].file_id;
}

export type BatchResult = { ok: boolean; sent: number; failed: number; total: number; done: boolean; message?: string };

/** Navbatdagi 40 kishiga yuborish (qulf bilan — bir vaqtda faqat bitta ishlovchi). Bir kishiga ikki marta bormaydi. */
export async function runBatch(id: number, actor: string | null): Promise<BatchResult> {
  const admin = createSupabaseAdmin();
  const api = botApi();
  const { data: b } = await admin.from("broadcasts").select(BC_COLS).eq("id", id).maybeSingle<Broadcast>();
  if (!b) return { ok: false, sent: 0, failed: 0, total: 0, done: true, message: "Xabar topilmadi" };
  if (["done", "deleting", "deleted"].includes(b.status)) return { ok: true, sent: b.sent, failed: b.failed, total: b.total, done: true };
  if (b.status === "draft") return { ok: false, sent: 0, failed: 0, total: b.total, done: true, message: "Avval o‘zingizga namuna yuboring" };
  if (!api) return { ok: false, sent: b.sent, failed: b.failed, total: b.total, done: true, message: "Bot sozlanmagan" };
  const { data: got } = await admin.rpc("claim_broadcast", { p_id: id });
  if (!got) return { ok: true, sent: b.sent, failed: b.failed, total: b.total, done: false, message: "busy" };
  try {
    if (b.status !== "sending") {
      const { data: cnt } = await admin.rpc("broadcast_count", { p_segment: b.segment });
      await admin.from("broadcasts").update({ status: "sending", started_at: new Date().toISOString(), total: Number(cnt ?? b.total) }).eq("id", id);
      await logAdmin(actor, "broadcast_start", id, { segment: b.segment });
    }
    const { data: targets } = await admin.rpc("broadcast_targets", { p_segment: b.segment, p_broadcast: id, p_limit: BATCH });
    const list = (targets ?? []) as { id: string; telegram_id: number }[];
    const rows: { broadcast_id: number; user_id: string; ok: boolean; message_id: number | null }[] = [];
    const blocked: number[] = [];
    for (let i = 0; i < list.length; i++) {
      let mid: number | null = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try { mid = await sendOne(api, Number(list[i].telegram_id), b); break; } catch (e) {
          if (e instanceof BotApiError && e.retryAfter && attempt === 0) { await new Promise((r) => setTimeout(r, e.retryAfter! * 1000)); continue; }
          if (e instanceof BotApiError && e.isBlocked) blocked.push(Number(list[i].telegram_id));
          break;
        }
      }
      rows.push({ broadcast_id: id, user_id: list[i].id, ok: mid != null, message_id: mid });
      if ((i + 1) % 25 === 0) await new Promise((r) => setTimeout(r, 1000));
    }
    if (rows.length) await admin.from("broadcast_recipients").upsert(rows, { onConflict: "broadcast_id,user_id", ignoreDuplicates: true });
    await markBotBlocked(blocked, "broadcast");
    const sent = b.sent + rows.filter((r) => r.ok).length;
    const failed = b.failed + rows.filter((r) => !r.ok).length;
    const done = list.length < BATCH;
    await admin.from("broadcasts").update({ sent, failed, ...(done ? { status: "done", finished_at: new Date().toISOString() } : {}) }).eq("id", id);
    if (done) await logAdmin(actor, "broadcast_done", id, { sent, failed });
    return { ok: true, sent, failed, total: Math.max(b.total, sent + failed), done };
  } finally {
    await admin.from("broadcasts").update({ lock_until: null }).eq("id", id);
  }
}

export type DeleteResult = { ok: boolean; deleted: number; done: boolean; message?: string };

/** Yuborilgan xabarni hammadan o'chirish (Telegram: 48 soat ichida), 40 tadan */
export async function deleteBatch(id: number, actor: string): Promise<DeleteResult> {
  const admin = createSupabaseAdmin();
  const api = botApi();
  const { data: b } = await admin.from("broadcasts").select(BC_COLS).eq("id", id).maybeSingle<Broadcast>();
  if (!b || !api) return { ok: false, deleted: 0, done: true, message: "Topilmadi" };
  if (b.finished_at && Date.now() - Date.parse(b.finished_at) > 47.5 * 3600_000) return { ok: false, deleted: b.deleted_count, done: true, message: "48 soat o‘tgan — Telegram o‘chirishga ruxsat bermaydi" };
  const { data: got } = await admin.rpc("claim_broadcast", { p_id: id });
  if (!got) return { ok: true, deleted: b.deleted_count, done: false, message: "busy" };
  try {
    if (b.status !== "deleting") { await admin.from("broadcasts").update({ status: "deleting" }).eq("id", id); await logAdmin(actor, "broadcast_delete", id); }
    const { data: rec } = await admin.from("broadcast_recipients").select("user_id, message_id, profiles(telegram_id)").eq("broadcast_id", id).eq("ok", true).eq("deleted", false)
      .not("message_id", "is", null).limit(BATCH).returns<{ user_id: string; message_id: number; profiles: { telegram_id: number | null } | null }[]>();
    const list = rec ?? [];
    for (let i = 0; i < list.length; i++) {
      if (list[i].profiles?.telegram_id) await api.call("deleteMessage", { chat_id: Number(list[i].profiles!.telegram_id), message_id: list[i].message_id }).catch(() => {});
      if ((i + 1) % 25 === 0) await new Promise((r) => setTimeout(r, 1000));
    }
    if (list.length) await admin.from("broadcast_recipients").update({ deleted: true }).eq("broadcast_id", id).in("user_id", list.map((r) => r.user_id));
    const deleted = b.deleted_count + list.length;
    const done = list.length < BATCH;
    await admin.from("broadcasts").update({ deleted_count: deleted, ...(done ? { status: "deleted" } : {}) }).eq("id", id);
    return { ok: true, deleted, done };
  } finally {
    await admin.from("broadcasts").update({ lock_until: null }).eq("id", id);
  }
}

let lastCheck = 0;
/** Rejalashtirilgan xabarlar: vaqti kelganlarini fonda yuboradi (bot webhook va cron'lardan chaqiriladi) */
export async function processScheduled(budgetMs = 40_000): Promise<number> {
  if (Date.now() - lastCheck < 20_000) return 0;
  lastCheck = Date.now();
  const admin = createSupabaseAdmin();
  const { data } = await admin.from("broadcasts").select("id, status").not("scheduled_at", "is", null)
    .or(`and(status.eq.scheduled,scheduled_at.lte.${new Date().toISOString()}),status.eq.sending`).limit(3).returns<{ id: number; status: string }[]>();
  const start = Date.now();
  let n = 0;
  for (const b of data ?? []) {
    while (Date.now() - start < budgetMs) {
      const r = await runBatch(b.id, null);
      n++;
      if (r.done || !r.ok || r.message === "busy") break;
    }
  }
  return n;
}
