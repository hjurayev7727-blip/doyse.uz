import "server-only";
// Kitob buyurtmasi (23.10): Payme buyurtmasi, to'lovdan keyin shaxsiy PDF (ism-suv belgisi) yoki bosma uchun manzil.
import { degrees, PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { esc } from "@/lib/bot/api";
import { botApi } from "@/lib/bot/server";
import { BOOKS, EBOOK_FILE, sum, VARIANT_LABEL, type BookCode, type BookVariant } from "@/lib/book-catalog";
import { resolveTelegramUser } from "@/lib/auth-telegram";
import { botEnv } from "@/lib/env";
import { paymeActive, paymeCheckoutUrl, paymeEnv } from "@/lib/payme";
import { messageOperator, userFromProfile } from "@/lib/support-server";
import { operatorProfile, staffChats } from "@/lib/admin-chat";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/** To'liq kitoblar — yopiq bucket (ochiq «kanal» da faqat bepul boblar) */
const BUCKET = "kitob";
type TgUser = { id: number; first_name?: string; last_name?: string; username?: string };
type Order = { code: string; user_id: string; book_code: BookCode; book_variant: BookVariant; amount_uzs: number };

const db = () => createSupabaseAdmin();
const what = (b: BookCode, v: BookVariant) => `${BOOKS[b].short}, ${VARIANT_LABEL[v]}`;

async function profileId(u: TgUser): Promise<string | null> {
  const r = await resolveTelegramUser(db(), { id: u.id, first_name: u.first_name ?? "", last_name: u.last_name, username: u.username });
  if (!r.ok) return null;
  const { data } = await db().from("profiles").select("id").eq("telegram_id", u.id).maybeSingle<{ id: string }>();
  return data?.id ?? null;
}

/** Suv belgisi Helvetica (WinAnsi) bilan: lotin bo'lmagan harflar tushib qoladi, ID har doim bor */
export function watermarkName(name: string): string {
  return name.normalize("NFKD").replace(/[ʻʼ‘’`]/g, "'").replace(/[^\x20-\x7E]/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
}

async function personalPdf(bytes: Uint8Array, mark: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(bytes);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    page.drawText(mark, { x: width * 0.12, y: height * 0.3, size: Math.min(width, height) / 22, font, color: rgb(0.5, 0.5, 0.5), opacity: 0.12, rotate: degrees(35) });
    page.drawText(`Shaxsiy nusxa: ${mark}. Tarqatish taqiqlanadi.`, { x: 24, y: 10, size: 6.5, font, color: rgb(0.45, 0.45, 0.45) });
  }
  return pdf.save();
}

/** Shaxsiy PDF lar foydalanuvchi chatiga (multipart — JSON API fayl yuklay olmaydi) */
export async function sendEbooks(chatId: number, files: ("qt" | "dha")[], name: string): Promise<boolean> {
  const token = botEnv()?.TELEGRAM_BOT_TOKEN;
  if (!token) return false;
  const mark = `${watermarkName(name) || "DOYSE · A+"} · ID ${chatId}`;
  let ok = true;
  for (const f of files) {
    const { data: file, error } = await db().storage.from(BUCKET).download(`${f}.pdf`);
    if (error || !file) { console.error("ebook", f, error?.message); ok = false; continue; }
    const fd = new FormData();
    fd.append("chat_id", String(chatId));
    fd.append("parse_mode", "HTML");
    fd.append("caption", `📱 <b>${esc(BOOKS[f].short)}</b> — shaxsiy elektron nusxangiz.\n\nYaxshi o‘qing! Savol bo‘lsa, shu chatga yozing.`);
    fd.append("document", new Blob([Buffer.from(await personalPdf(new Uint8Array(await file.arrayBuffer()), mark))], { type: "application/pdf" }), EBOOK_FILE[f]);
    const res = (await (await fetch(`https://api.telegram.org/bot${token}/sendDocument`, { method: "POST", body: fd })).json().catch(() => ({}))) as { ok?: boolean; description?: string };
    if (!res.ok) { console.error("ebook send", f, res.description); ok = false; }
  }
  return ok;
}

export async function createBookOrder(u: TgUser, b: BookCode, v: BookVariant): Promise<{ kind: "pay"; url: string; amount: number } | { kind: "free" } | { kind: "off" }> {
  const userId = await profileId(u);
  if (!userId) return { kind: "off" };
  if (v === "pdf" && (await db().rpc("user_is_premium", { p_user: userId })).data === true) {
    const name = [u.first_name, u.last_name].filter(Boolean).join(" ");
    await botApi()?.sendMessage(u.id, "💎 Siz A+ Premium a’zosiz — elektron variant bepul. Fayl tayyorlanmoqda…");
    if (await sendEbooks(u.id, BOOKS[b].files, name)) return { kind: "free" };
    return { kind: "off" };
  }
  const cfg = paymeEnv();
  if (!cfg || !(await paymeActive())) return { kind: "off" };
  const amount = BOOKS[b].price[v];
  const { data, error } = await db().rpc("create_payme_book_order", { p_user: userId, p_book: b, p_variant: v, p_amount: amount });
  const r = data as { ok: boolean; code?: string } | null;
  if (error || !r?.ok || !r.code) { console.error("create_payme_book_order", error?.message ?? r); return { kind: "off" }; }
  const bot = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || "aplushuquq_bot";
  return { kind: "pay", amount, url: paymeCheckoutUrl(cfg, { code: r.code, amountUzs: amount }, `https://t.me/${bot}`) };
}

/** Payme PerformTransaction'dan keyin: PDF yuboriladi yoki manzil so'raladi; operatorlarga xabar. Bir marta (notified_at). */
export async function afterBookPaid(code: string): Promise<void> {
  const { data: claimed } = await db().from("payme_orders").update({ notified_at: new Date().toISOString() })
    .eq("code", code).eq("kind", "book").eq("status", "paid").is("notified_at", null)
    .select("code, user_id, book_code, book_variant, amount_uzs").returns<Order[]>();
  const o = claimed?.[0];
  const api = botApi();
  if (!o || !api) return;
  const { data: p } = await db().from("profiles").select("full_name, telegram_id").eq("id", o.user_id).maybeSingle<{ full_name: string | null; telegram_id: number | null }>();
  const tg = p?.telegram_id ? Number(p.telegram_id) : null;
  const head = `💳 Kitob to‘landi: ${what(o.book_code, o.book_variant)} — ${sum(o.amount_uzs)} (buyurtma ${o.code}).`;
  if (o.book_variant === "pdf") {
    const sent = tg ? await sendEbooks(tg, BOOKS[o.book_code].files, p?.full_name ?? "") : false;
    await messageOperator(api, await userFromProfile(o.user_id), sent ? `${head} PDF avtomatik yuborildi.` : `${head} ⚠️ PDF yuborilmadi — qo‘lda yuboring.`);
    return;
  }
  if (tg) {
    await api.sendMessage(tg, [
      `✅ <b>To‘lov qabul qilindi: ${esc(what(o.book_code, o.book_variant))}.</b>`,
      "",
      "Kitobni yetkazishimiz uchun <b>bitta xabarda</b> yozing:",
      "• ism va familiya",
      "• telefon raqam",
      "• manzil (viloyat, tuman, ko‘cha, uy)",
      "",
      "Yetkazish narxini operator shu chatda aytadi.",
    ].join("\n")).catch((e) => console.error("book ask address", (e as Error).message));
  }
  await messageOperator(api, await userFromProfile(o.user_id), `${head} Manzil so‘raldi, kelgach shu yerga tushadi.`);
}

/**
 * Karta orqali to'lov cheki (25.10): 7 kun ichida to'lanmagan kitob buyurtmasi bo'lsa, chek Premium oqimiga emas,
 * operatorlarga buyurtma tafsiloti va «Tasdiqlash» tugmalari bilan boradi. false — ochiq kitob buyurtmasi yo'q.
 */
export async function bookReceipt(u: TgUser, fileId: string): Promise<boolean> {
  const api = botApi();
  const { data: p } = await db().from("profiles").select("id, full_name").eq("telegram_id", u.id).maybeSingle<{ id: string; full_name: string | null }>();
  if (!api || !p) return false;
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const { data: open } = await db().from("payme_orders").select("code, user_id, book_code, book_variant, amount_uzs").eq("user_id", p.id).eq("kind", "book")
    .eq("status", "new").gte("created_at", since).order("created_at", { ascending: false }).limit(5).returns<Order[]>();
  if (!open?.length) return false;
  const who = [esc(p.full_name || [u.first_name, u.last_name].filter(Boolean).join(" ") || "—"), u.username ? `@${esc(u.username)}` : null, `ID ${u.id}`].filter(Boolean).join(" · ");
  const caption = [
    "🧾 <b>KITOB CHEKI (karta orqali)</b>",
    `👤 ${who}`,
    "",
    "<b>Ochiq buyurtmalari:</b>",
    ...open.map((o) => `• ${esc(what(o.book_code, o.book_variant))} — <b>${sum(o.amount_uzs)}</b> (${o.code})`),
    "",
    "Summani tekshiring va mos buyurtmani tasdiqlang: PDF avtomatik ketadi, bosmada bot manzil so‘raydi. Savol bo‘lsa, shu xabarga reply qiling.",
  ].join("\n");
  const kb = open.map((o) => [{ text: `✅ ${BOOKS[o.book_code].short} · ${VARIANT_LABEL[o.book_variant]} — ${sum(o.amount_uzs)}`, callback_data: `bk:ok:${o.code}` }]);
  let ok = false;
  for (const chat of await staffChats("support")) {
    const sent = await api.call<{ message_id?: number }>("sendPhoto", { chat_id: chat, photo: fileId, caption, parse_mode: "HTML", reply_markup: { inline_keyboard: kb } })
      .catch((e) => (console.error("book receipt", (e as Error).message), null));
    if (typeof sent?.message_id !== "number") continue;
    await db().from("support_relay").upsert({ admin_chat_id: chat, admin_message_id: sent.message_id, telegram_id: u.id, user_id: p.id });
    ok = true;
  }
  return ok;
}

/** Operator karta chekini tasdiqladi: buyurtma to'langan bo'ladi va Payme'dagi kabi PDF/manzil oqimi ishlaydi */
export async function confirmBookCard(operatorTg: number, code: string): Promise<string> {
  const op = await operatorProfile(operatorTg);
  if (!op) return "✗ Tasdiqlash uchun admin yoki «Yordam» huquqi kerak.";
  const { data } = await db().from("payme_orders").update({ status: "paid" }).eq("code", code).eq("kind", "book").eq("status", "new")
    .select("code, book_code, book_variant, amount_uzs").returns<Order[]>();
  const o = data?.[0];
  if (!o) return "Bu buyurtma allaqachon tasdiqlangan yoki bekor qilingan.";
  await afterBookPaid(o.code);
  return `✓ Tasdiqlandi (${op.full_name}): ${what(o.book_code, o.book_variant)} — ${sum(o.amount_uzs)}.`;
}

/** Bosma kitob to'langan, manzil hali yo'q: matn manzil sifatida saqlanadi va operatorga yuboriladi */
export async function bookShipInfo(u: TgUser, text: string): Promise<boolean> {
  const { data: p } = await db().from("profiles").select("id").eq("telegram_id", u.id).maybeSingle<{ id: string }>();
  if (!p) return false;
  const since = new Date(Date.now() - 14 * 86_400_000).toISOString();
  const { data: open } = await db().from("payme_orders").select("code").eq("user_id", p.id).eq("kind", "book").eq("status", "paid")
    .in("book_variant", ["rangli", "oddiy"]).is("ship_info", null).gte("created_at", since).order("created_at", { ascending: false }).limit(1).returns<{ code: string }[]>();
  if (!open?.[0]) return false;
  const info = text.trim().slice(0, 1000);
  const { data: claimed } = await db().from("payme_orders").update({ ship_info: info }).eq("code", open[0].code).is("ship_info", null)
    .select("code, user_id, book_code, book_variant, amount_uzs").returns<Order[]>();
  const o = claimed?.[0];
  if (!o) return false;
  await messageOperator(botApi(), await userFromProfile(o.user_id),
    `📦 Bosma kitob (TO‘LANGAN): ${what(o.book_code, o.book_variant)} — ${sum(o.amount_uzs)} (Payme ${o.code}).\nYetkazish ma’lumoti:\n${info}\n\nYetkazish narxini shu xabarga reply qilib ayting.`);
  return true;
}
