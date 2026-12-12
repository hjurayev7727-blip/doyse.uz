// Bot yangilanishlarini (webhook) qayta ishlash. Baza va Bot API tashqaridan beriladi — test qilish oson.
import { DOYSE_MINI, YOPIQ_MATN, doyseMiniUrl, ulashTg, yopiqKb } from "@/lib/doyse-ulash";
import { FREE_DAILY_LIMIT } from "@/lib/practice";
import { esc, type BotApi, type InlineButton } from "@/lib/bot/api";
import type { CardInfo } from "@/lib/contest-card";
import { contestResult, referralResult, SHARE_CARDS, shareCardResult } from "@/lib/share-cards";
import { discountPct, saleUntilText } from "@/lib/price";
import { DOYSE_PAY_TG, DOYSE_PAY_WEB, NARX_ZAXIRA, narxQatorlar, type DoyseNarx } from "@/lib/bugungi-narx";
import { BOT_LOGIN_PREFIX, hashLoginToken, isLoginToken, tgFromCallback } from "@/lib/bot-login";
import type { TelegramUser } from "@/lib/telegram";
import { BOOK_MENU, BOOKS, isBookCode, isBookVariant, sum, VARIANT_LABEL, type BookCode, type BookVariant } from "@/lib/book-catalog";

export type BotStats =
  | { found: false }
  | {
      found: true;
      name: string;
      streak: number;
      best: number;
      today: number;
      due: number;
      answered: number;
      last_mock: { grade: string | null; scaled: number; at: string } | null;
    };

export type BotDeps = {
  api: BotApi;
  siteUrl: string;
  /** Telegram Stars: to'lovdan oldin payload tekshiruvi (true — ruxsat) */
  checkStarsPayload?(telegramId: number, payload: string, stars: number): Promise<boolean>;
  /** Admin bloklagan foydalanuvchi — bot javob bermaydi */
  isBlocked?(telegramId: number): Promise<boolean>;
  /** 12.12: xodim (admin/ustoz/reviewer) — A+ bot yopilgandan keyin ham eskicha ishlaydi (to'lov tasdiqlash, operator javobi) */
  isStaff?(telegramId: number): Promise<boolean>;
  /** 12.12: DOYSE_ULASH=1 — A+ bot yopilgan, shaxsiy chatda faqat Doyse'ga yo'naltiradi (testda aniq qiymat beriladi) */
  closed?: boolean;
  /** Dars to'lovi: o'quvchi so'rovi (xr) va ustoz qarori (xd) tugmalari */
  billingCallback?(telegramId: number, data: string): Promise<string>;
  /** Admin o'zgartirgan salom matni (bo'sh — standart) */
  welcomeText?(): Promise<string | null>;
  /** Promo-kod (/start KOD): natija matni; profil bog'lanmagan bo'lsa — null */
  redeemPromo?(telegramId: number, code: string): Promise<string | null>;
  /** Bot guruh/kanalga qo'shildi yoki chiqarildi — Telegram guruhni bog'lash ro'yxati uchun */
  trackChat?(chatId: number, title: string | null, type: string, status: string): Promise<void>;
  /** Telegram Stars: muvaffaqiyatli to'lov — qayd, Premium/guruh, xabarlar */
  starsPaid?(telegramId: number, payload: string, chargeId: string, stars: number): Promise<void>;
  stats(telegramId: number): Promise<BotStats>;
  /** bot_enabled ni o‘rnatadi; profil topilmasa false */
  setBotEnabled(telegramId: number, enabled: boolean): Promise<boolean>;
  /** Saytga kirish: kod xeshi bo‘yicha kutilayotgan (muddati o‘tmagan, tasdiqlanmagan) so‘rov */
  loginRequest(tokenHash: string): Promise<{ id: string } | null>;
  /** Tasdiqlash — faqat hali tasdiqlanmagan va muddati o‘tmagan so‘rov uchun; true = tasdiqlandi */
  confirmLogin(id: string, tg: TelegramUser): Promise<boolean>;
  /** Botda Premium: foydalanuvchiga ko‘rinadigan tariflar va karta (profil topilmasa linked=false) */
  premiumInfo(telegramId: number): Promise<PremiumInfo>;
  /** Tanlangan tarifni eslab qoladi (chek kelguncha) */
  setPayPlan(telegramId: number, code: string): Promise<boolean>;
  /** Chek rasmi/fayli: yuklab olib, to‘lovni "kutilmoqda" qilib yaratadi va adminlarga xabar beradi */
  receiveReceipt(telegramId: number, fileId: string | null): Promise<ReceiptResult>;
  /** Admin botdagi tugma bilan to‘lovni tasdiqlaydi / rad etadi; foydalanuvchiga ko‘rsatiladigan natija */
  decidePayment(adminTelegramId: number, paymentId: number, approve: boolean): Promise<string>;
  /** Admin botdagi tugma: savoldagi xato haqidagi xabarni tasdiqlash / rad etish */
  decideReport(adminTelegramId: number, reportId: number, accept: boolean): Promise<string>;
  /** Shubhali (ilovadan 3 marta chiqqan) haftalik g‘olibga sovrinni admin beradi */
  awardFlaggedPrize(adminTelegramId: number, contestId: number, userId: string): Promise<string>;
  /** Chek soxta: rad etiladi, foydalanuvchi ogohlantiriladi; 2-soxtadan keyin chek orqali to‘lov bloklanadi */
  markFakePayment(adminTelegramId: number, paymentId: number): Promise<string>;
  /** Bot username (havolalar uchun), @ siz */
  botUsername: string;
  /** «🎁 Sovg‘ani olish» (kg:): kanal a'zoligi keshsiz tekshiriladi, birinchi a'zolikda +3 kun Premium */
  channelGift?(telegramId: number): Promise<"nouser" | "notmember" | "bonus" | "member" | "error">;
  /** Botga kirish manbasi (birinchi tegish); ref — do‘st kodi. Xato tashlasa ham bot ishlayveradi */
  recordStart(telegramId: number, source: string, ref?: string): Promise<{ new: boolean; referrer_name: string | null }>;
  /** "Do‘stlarni taklif qilish": havola kodi va statistika */
  referralInfo(telegramId: number): Promise<ReferralInfo>;
  /** Hamkor mukofot turi: Premium kunlari yoki pul */
  setPayout(telegramId: number, mode: "premium" | "cash"): Promise<boolean>;
  /** Elchi bo‘lish (hamma uchun ochiq): false — profil topilmadi */
  becomePartner(telegramId: number): Promise<boolean>;
  /** Guruh quizi: Telegram quiz-poll javobi (ism-ism natija uchun). option null — javob qaytarib olindi */
  groupPollAnswer?(pollId: string, user: TgUser, option: number | null): Promise<void>;
  /** Telegram guruhida odam ko'rildi / qo'shildi / chiqdi — platforma guruhi bilan sinxron */
  groupSeen?(chatId: number, user: TgUser, status: "member" | "admin" | "left" | "kicked", source: string): Promise<void>;
  /** SUPER: guruhdagi «Ustozga savol» postiga reply — savol saqlanadi (true — shu post edi) */
  groupReply?(chatId: number, user: TgUser, replyTo: number, text: string, messageId: number): Promise<boolean>;
  /** Yangi a'zoga salom + tugma (1 daqiqadan keyin o'chiriladi) */
  greetMember?(chatId: number, user: TgUser): Promise<void>;
  /** Guruh xabarlarini keyinroq o'chirish (bot_deletions, har daqiqalik tick) */
  deleteLater?(chatId: number, messageIds: number[], afterMs: number): Promise<void>;
  /** Hamjamiyat guruhi (kanal muhokamasi): kirish so'rovi, yangi a'zo belgisi, @belgilash javobi, /start'da tasdiq */
  community?: {
    chatId: number;
    botUsername: string;
    joinRequest(user: TgUser, userChatId: number): Promise<void>;
    joined(user: TgUser): Promise<void>;
    greet(user: TgUser): Promise<void>;
    isNewcomer(userId: number): Promise<boolean>;
    isForBot(m: NonNullable<Update["message"]>): boolean;
    answer(m: NonNullable<Update["message"]>): Promise<void>;
    approvePending(userId: number): Promise<void>;
  };
  /** 28.10 (4-poll): @huquq_juraev kanali — kirish so'rovi avto-tasdiq + sovg'a DM, kirgan havola nomi statistikaga */
  channel?: {
    chatId: number;
    joinRequest(user: TgUser, userChatId: number, invite?: InviteLink): Promise<void>;
    joined(user: TgUser, invite?: InviteLink): Promise<void>;
  };
  /** Shu guruhda jonli quiz ketyaptimi (a'zolar xabarlari o'chiriladi) */
  groupQuizRunning?(chatId: number): Promise<boolean>;
  /** Eski bot rejimi (/vazifa matn bilan, 07.10): rejimda bo'lsa matnni saqlaydi va shu vazifadagi xabarlar sonini qaytaradi; rejimda bo'lmasa null */
  homeworkAnswer?(user: TgUser, text: string | null): Promise<{ count: number; late: boolean } | null>;
  /** /tayyor: rejimni yopadi, yuborilgan xabarlar soni (rejimda bo'lmasa null) */
  homeworkDone?(telegramId: number): Promise<number | null>;
  /** Yangi foydalanuvchi uchun namuna savol (Telegram quiz formatiga sig‘adigan) */
  sampleQuestion(): Promise<SampleQuestion | null>;
  /** 3 kunlik bepul sinov allaqachon ishlatilganmi (profil topilmasa false) */
  trialUsed(telegramId: number): Promise<boolean>;
  /** Eng so‘nggi yakunlangan musobaqa natijasi (ulashish kartochkasi uchun) */
  contestCard(telegramId: number): Promise<CardInfo | null>;
  /** Yordam: AI yordamchi, operatorga yozish va operator javobi (lib/support-server.ts) */
  support?: SupportDeps;
  /** GIPER 21:00 qog'oz testi: «G-NN …» javoblarini baholaydi (lib/giper-server.ts); null — GIPER matni emas */
  giper?: (user: TgUser, text: string) => Promise<string | null>;
  /** Kitob buyurtmasi (lib/book-server.ts) */
  book?: {
    /** Payme buyurtmasi; Premium + elektron — PDF darhol yuboriladi (free); off — Payme o'chiq yoki xato */
    order(user: TgUser, book: BookCode, variant: BookVariant): Promise<{ kind: "pay"; url: string; amount: number } | { kind: "free" } | { kind: "off" }>;
    /** To'langan bosma buyurtma manzil kutyapti: matn saqlanib operatorga ketadi (true — shu edi) */
    shipInfo(user: TgUser, text: string): Promise<boolean>;
    /** Ochiq (to'lanmagan) kitob buyurtmasi bor odamning karta cheki — operatorga (true — shu edi) */
    receipt?(user: TgUser, fileId: string): Promise<boolean>;
    /** Operator «✅» — karta orqali to'langan kitob buyurtmasini tasdiqlaydi */
    confirm?(operatorTg: number, code: string): Promise<string>;
  };
};

export type SupportDeps = {
  ask(user: TgUser, text: string): Promise<{ answer: string; handoff: boolean; relayed: boolean; limited?: boolean }>;
  toOperator(user: TgUser, text: string): Promise<"ok" | "limit" | "off">;
  /** Operator relay xabariga reply qildi: natija matni (operatorga ko‘rsatiladi); relay xabari bo‘lmasa — null */
  operatorReply(chatId: number, fromId: number, replyTo: number, text: string): Promise<string | null>;
  /** Lid kartasidagi «✅ Yuborish» / «✖ Rad etish» (lib/lead.ts): natija matni operatorga ko‘rsatiladi */
  lead?(fromId: number, leadId: number, action: "send" | "reject"): Promise<{ ok: boolean; msg: string }>;
  /** Botdagi rejim: «Savol berish» (ai) yoki «Operator» (op), 30 daqiqa */
  mode(telegramId: number): Promise<"ai" | "op" | null>;
  setMode(telegramId: number, mode: "ai" | "op" | null): Promise<void>;
};

/** Chek natijasi. needPlan — tarif tanlanmagan (chek saqlab qo‘yildi); noFile — saqlangan chek yo‘q (fileId = null bilan chaqirilganda) */
export type ReceiptResult = { ok: true; title: string; amount: number } | { ok: false; message: string; needPlan?: boolean; noFile?: boolean };

export type SampleQuestion = { stem: string; options: string[]; correct: number; explanation: string };

export type ReferralInfo =
  | { linked: false }
  | {
      linked: true;
      code: string;
      partner: boolean;
      payout: "premium" | "cash";
      invited: number;
      mocks: number;
      paid: number;
      days: number;
      accrued: number;
      paid_out: number;
    };

export type PremiumInfo =
  | { linked: false }
  | { linked: true; plans: { code: string; title: string; price_uzs: number; list_price_uzs?: number | null; sale_until?: string | null }[]; card: string | null; holder: string | null; until: string | null; pending: boolean; viaGroup?: string | null; /** Payme yoqilgan — asosiy usul (Mini App'da) */ payme?: boolean; /** Doyse tariflari (16.11) */ narx?: DoyseNarx };

type TgUser = { id: number; first_name?: string; last_name?: string; username?: string; is_bot?: boolean };
export type Update = {
  update_id: number;
  // faqat GIPER test javobi uchun: talaba sarlavhani (G-06 → G-07) tahrirlab tuzatadi
  edited_message?: { from?: TgUser; chat: { id: number; type: string }; text?: string };
  message?: {
    message_id: number;
    from?: TgUser;
    sender_chat?: { id: number };
    is_automatic_forward?: boolean;
    reply_to_message?: { message_id?: number; from?: { username?: string } };
    new_chat_members?: TgUser[];
    left_chat_member?: TgUser;
    chat: { id: number; type: string };
    text?: string;
    caption?: string;
    entities?: { type: string }[];
    caption_entities?: { type: string }[];
    forward_origin?: { type: string };
    photo?: { file_id: string; file_size?: number }[];
    document?: { file_id: string; mime_type?: string; file_size?: number };
    successful_payment?: { currency: string; total_amount: number; invoice_payload: string; telegram_payment_charge_id: string };
  };
  pre_checkout_query?: { id: string; from: TgUser; currency: string; total_amount: number; invoice_payload: string };
  callback_query?: { id: string; from: TgUser; data?: string; message?: { message_id: number; chat: { id: number; type: string } } };
  my_chat_member?: { chat: { id: number; type: string; title?: string }; from: TgUser; new_chat_member: { status: string } };
  inline_query?: { id: string; from: TgUser; query: string };
  poll_answer?: { poll_id: string; user?: TgUser; option_ids: number[] };
  chat_member?: { chat: { id: number; type: string }; new_chat_member: { status: string; user: TgUser }; old_chat_member: { status: string }; invite_link?: InviteLink };
  chat_join_request?: { chat: { id: number; type: string }; from: TgUser; user_chat_id: number; invite_link?: InviteLink };
};

export type InviteLink = { invite_link: string; name?: string };

/** Mini App kirish nuqtasi: foydalanuvchini tizimga kiritib, kerakli sahifaga olib boradi */
export function appUrl(siteUrl: string, path = "/app") {
  // 12.12: DOYSE_ULASH=1 — Doyse'da bor sahifalar mini.doyse.uz da ochiladi (src/lib/doyse-ulash.ts)
  return doyseMiniUrl(path) ?? `${siteUrl}/tg?keyin=${encodeURIComponent(path)}`;
}

export const openApp = (siteUrl: string, text: string, path = "/app"): InlineButton[][] => [[{ text, web_app: { url: appUrl(siteUrl, path) } }]];

// Kanal qo'llanmalari (22.10): bepul bob — Supabase Storage (public «kanal»), Bot API URL orqali yuboradi (PDF, 20 MB gacha)
const BOOK_PDF = "https://gjvuedxwmwhxehtddvdg.supabase.co/storage/v1/object/public/kanal/kitob";
export const KITOB: Record<string, { title: string; pdf: string }> = {
  kitob_qt: { title: "Qonunchilik to‘plami", pdf: `${BOOK_PDF}/Qonunchilik-toplami-bepul-bob.pdf` },
  kitob_dha: { title: "Davlat va huquq asoslari", pdf: `${BOOK_PDF}/DHA-qollanma-bepul-bob.pdf` },
};

/** Kitobga buyurtma (23.10): narxlar + kitob tanlash; keyin variant (kv:) → Payme yoki Premium'ga bepul PDF */
const BOOK_PICK: InlineButton[][] = [
  [{ text: "📚 Qonunchilik to‘plami", callback_data: "kb:qt" }],
  [{ text: "📘 Davlat va huquq asoslari", callback_data: "kb:dha" }],
  [{ text: "📚📘 Ikkalasi", callback_data: "kb:ikki" }],
];
const variantKb = (b: BookCode): InlineButton[][] => [
  ...(["rangli", "oddiy", "pdf"] as const).map((v) => [{ text: `${VARIANT_LABEL[v]} — ${sum(BOOKS[b].price[v])}`, callback_data: `kv:${b}:${v}` }]),
  [{ text: "⬅️ Orqaga", callback_data: "kb:menu" }],
];

async function bookCallback(q: NonNullable<Update["callback_query"]>, d: BotDeps, edit: (html: string, kb?: InlineButton[][]) => Promise<void>) {
  const [kind, b = "", v = ""] = (q.data ?? "").split(":");
  try {
    await d.api.call("answerCallbackQuery", { callback_query_id: q.id, text: "" });
  } catch {
    // eskirgan tugma — buyurtma baribir davom etadi
  }
  if (kind === "kb") {
    if (isBookCode(b)) await edit(`📖 <b>${BOOKS[b].title}</b>\n\nQaysi variant kerak?`, variantKb(b));
    else await edit(BOOK_MENU, BOOK_PICK);
    return;
  }
  if (!isBookCode(b) || !isBookVariant(v) || !q.message) return;
  const chat = q.message.chat.id;
  const r = d.book ? await d.book.order(q.from, b, v).catch((e) => (console.error("book order", (e as Error).message), { kind: "off" as const })) : { kind: "off" as const };
  if (r.kind === "free") return; // Premium: PDF lar shu chatga yuborildi
  if (r.kind === "off") {
    await d.api.sendMessage(chat, "⚠️ Hozir buyurtmani ochib bo‘lmadi. Qaysi kitob kerakligini shu chatga yozing, operator yordam beradi.");
    return;
  }
  const what = `${BOOKS[b].short}, ${VARIANT_LABEL[v].replace(/^\S+\s/, "").toLowerCase()}`;
  await edit(
    [
      `🧾 <b>Buyurtma: ${what}</b>`,
      `Summa: <b>${sum(r.amount)}</b>`,
      "",
      v === "pdf"
        ? "To‘lovdan keyin shaxsiy PDF nusxa shu chatga avtomatik keladi."
        : "To‘lovdan keyin bot ism, telefon va manzilingizni so‘raydi. Yetkazish narxini operator alohida aytadi.",
    ].join("\n"),
    [[{ text: `💳 Payme orqali to‘lash — ${sum(r.amount)}`, url: r.url }], [{ text: "⬅️ Boshqa variant", callback_data: `kb:${b}` }]],
  );
}

export const HELP = [
  "<b>Doyse · A+</b> — huquqdan milliy sertifikatga tayyorgarlik.",
  "",
  "/kunlik — bugungi 10 ta savol",
  "/premium — Premium olish (Payme orqali bir daqiqada yoki karta + chek)",
  "/dost — do‘stlarni taklif qilish (bonus Premium)",
  "/elchi — elchi bo‘lish: do‘stlaringiz to‘lovidan 20%",
  "/natija — streak, bugungi savollar, oxirgi sinov",
  "/sozlamalar — eslatmalarni yoqish/o‘chirish",
  "/yordam — shu ro‘yxat va savol berish",
].join("\n");

/** /yordam tugmalari: AI yordamchi, operator va ilovadagi Yordam sahifasi */
export const supportKb = (siteUrl: string): InlineButton[][] => [
  [{ text: "💬 Savol berish", callback_data: "sp:ask" }, { text: "👤 Operator", callback_data: "sp:op" }],
  ...openApp(siteUrl, "🛟 Yordam markazi", "/app/yordam"),
];

/** Rejimsiz yozilgan erkin matn savolga o‘xshaydimi (AI javob beradi); «salom» kabi qisqa matn — buyruqlar ro‘yxati */
export function looksLikeQuestion(text: string): boolean {
  const t = text.trim();
  return t.length >= 12 && (t.includes("?") || t.split(/\s+/).length >= 4);
}

export const OPERATOR_SENT: Record<"ok" | "limit" | "off", string> = {
  ok: "✅ Xabaringiz operatorga yuborildi. Javob shu yerga keladi.",
  limit: "Bugun operatorga xabarlar limiti tugadi. Ertaga yozing yoki «💬 Savol berish» orqali yordamchidan so‘rang.",
  off: "Hozir operatorga yuborib bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.",
};

async function supportAnswer(d: BotDeps, chat: number, user: TgUser, text: string) {
  await d.api.call("sendChatAction", { chat_id: chat, action: "typing" }).catch(() => {});
  const r = await d.support!.ask(user, text);
  const tail = r.relayed ? "\n\n📨 Savolingiz operatorga yuborildi — javob shu yerga keladi." : "";
  const kb: InlineButton[][] = r.relayed ? [] : [[{ text: r.limited || r.handoff ? "👤 Operatorga yozish" : "👤 Operator bilan gaplashish", callback_data: "sp:op" }]];
  await d.api.sendMessage(chat, `${esc(r.answer)}${tail}`, { reply_markup: { inline_keyboard: [...kb, ...openApp(d.siteUrl, "📚 Ilovani ochish")] } });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const LOGIN_ASK = [
  "🔐 <b>Saytga kirish</b>",
  "",
  "Doyse · A+ saytiga shu Telegram hisobi bilan kirishni tasdiqlaysizmi?",
  "",
  "⚠️ Agar hozir saytda o‘zingiz «Telegram orqali kirish» tugmasini bosmagan bo‘lsangiz — tasdiqlamang.",
].join("\n");

export const CHANNEL_GIFT_TEXT = {
  notmember: "Avval kanalga a’zo bo‘ling 🙂\n\n«📢 Kanalga qo‘shilish» tugmasini bosing, kanalda «Join»ni bosing, keyin shu tugmani qayta bosing.",
  bonus: "🎉 Rahmat! Hisobingizga +3 kun Premium qo‘shildi.",
  member: "Siz kanal a’zosisiz 💙 Sovg‘a avval olingan.",
  nouser: "🎁 Sovg‘alar pastda! 3 kun Premium A+ ilovasini ochganingizda o‘zi qo‘shiladi.",
  error: "Tekshirib bo‘lmadi — birozdan keyin qayta bosing.",
} as const; // alert matni 200 belgidan oshmasin

export const CHANNEL_GIFTS_CAPTION = [
  "🎁 <b>Kanal a’zosi sovg‘alari</b>",
  "",
  "1. <b>3 kun Premium</b> — hisobingizda",
  "2. <b>30 hayotiy kazus</b> — shu PDF",
  "3. <b>Bepul diagnostika</b> — pastdagi tugma",
  "4. <b>Kuniga +5 savol</b> — mashqda avtomatik (10 o‘rniga 15)",
].join("\n");

/** A+ ni hali ochmagan yangi a'zo (28.10 poll): PDF darhol, Premium ilova ochilganda (channel-gate) */
export const CHANNEL_GIFTS_CAPTION_NEW = [
  "🎁 <b>Kanalga xush kelibsiz! Sovg‘alaringiz:</b>",
  "",
  "1. <b>30 hayotiy kazus</b> — shu PDF",
  "2. <b>3 kun Premium</b> — A+ ni ochganingizda o‘zi qo‘shiladi",
  "3. <b>Bepul diagnostika</b> — darajangizni bilib olasiz",
  "4. <b>Kuniga +5 savol</b> — mashqda avtomatik (10 o‘rniga 15)",
].join("\n");

/** Sovg'a xabari (sendDocument parametrlari, chat_id'siz): kg: tugmasi va kanal kirish so'rovi DM'i uchun bitta */
export function channelGiftDocument(siteUrl: string, botUsername: string, isNew: boolean) {
  const app = `https://t.me/${botUsername}?startapp=`;
  return {
    document: `${siteUrl}/sovga/30-hayotiy-kazus.pdf`, parse_mode: "HTML",
    caption: isNew ? CHANNEL_GIFTS_CAPTION_NEW : CHANNEL_GIFTS_CAPTION,
    reply_markup: {
      inline_keyboard: [
        ...(isNew ? [[{ text: "🅰️ A+ ni ochish — 3 kun Premium", url: `${app}src_kanalsovga` }]] : []),
        [{ text: "🧭 Bepul diagnostika", url: `${app}diag` }],
      ],
    },
  };
}

async function handleCallback(q: NonNullable<Update["callback_query"]>, d: BotDeps) {
  const [kind, id] = (q.data ?? "").split(":");
  const answer = (text: string) => d.api.call("answerCallbackQuery", { callback_query_id: q.id, text });
  const edit = async (html: string, kb?: InlineButton[][]) => {
    if (!q.message) return;
    // matnsiz xabar (kitob bobi PDF'i ostidagi «Kitobga buyurtma») tahrirlanmaydi — yangi xabar
    if ("document" in q.message) {
      await d.api.sendMessage(q.message.chat.id, html, kb ? { reply_markup: { inline_keyboard: kb } } : undefined).catch(() => {});
      return;
    }
    try {
      await d.api.call("editMessageText", { chat_id: q.message.chat.id, message_id: q.message.message_id, text: html, parse_mode: "HTML", ...(kb ? { reply_markup: { inline_keyboard: kb } } : {}) });
    } catch {
      // xabar o‘chirilgan yoki allaqachon o‘zgartirilgan — muhim emas
    }
  };
  if (kind === "kb" || kind === "kv") return bookCallback(q, d, edit);
  // Operator: karta orqali kitob to'lovini tasdiqlash (bk:ok:<buyurtma kodi>)
  if (kind === "bk" && id === "ok" && d.book?.confirm && q.message && !q.from.is_bot) {
    const res = await d.book.confirm(q.from.id, (q.data ?? "").split(":")[2] ?? "");
    await answer(res.slice(0, 190));
    if (res.startsWith("✓") || res.includes("allaqachon")) {
      await d.api.call("editMessageReplyMarkup", { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [] } }).catch(() => {});
      await d.api.call("sendMessage", { chat_id: q.message.chat.id, text: res, reply_parameters: { message_id: q.message.message_id, allow_sending_without_reply: true } }).catch(() => {});
    }
    return;
  }
  // Yordam: «💬 Savol berish» (AI) va «👤 Operator» rejimlari
  if (kind === "sp" && d.support && q.message && !q.from.is_bot) {
    await answer("");
    const op = id === "op";
    await d.support.setMode(q.from.id, op ? "op" : "ai");
    await d.api.sendMessage(q.message.chat.id, op
      ? "✍️ Operatorga xabaringizni bitta xabarda yozing — javob shu yerga keladi."
      : "💬 Savolingizni yozing — tariflar, to‘lov, sinov, Dars yoki ilova haqida. Yordamchi darhol javob beradi, kerak bo‘lsa operator ulanadi.");
    return;
  }
  // Lid: inson tasdig'i — qoralama faqat shu tugmadan (yoki admin paneldan) keyin foydalanuvchiga ketadi
  if (kind === "ld" && d.support?.lead && q.message && !q.from.is_bot) {
    const leadId = Number((q.data ?? "").split(":")[2]);
    if (!Number.isSafeInteger(leadId) || leadId <= 0 || (id !== "ok" && id !== "no")) {
      await answer("");
      return;
    }
    const r = await d.support.lead(q.from.id, leadId, id === "ok" ? "send" : "reject");
    await answer(r.msg.slice(0, 190));
    if (r.ok || r.msg.includes("allaqachon")) {
      await d.api.call("editMessageReplyMarkup", { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [] } }).catch(() => {});
      await d.api.call("sendMessage", { chat_id: q.message.chat.id, text: r.msg, reply_parameters: { message_id: q.message.message_id, allow_sending_without_reply: true } }).catch(() => {});
    }
    return;
  }
  // Dars to'lovi: «Ustozga so'rov yuborish» va ustoz qarori
  if ((kind === "xr" || kind === "xd") && d.billingCallback) {
    const res = await d.billingCallback(q.from.id, q.data ?? "");
    await answer(res.replace(/<[^>]+>/g, "").slice(0, 190));
    if (q.message) await edit(res);
    return;
  }
  // "💎 Premium olish" tugmasi — /premium bilan bir xil
  if (kind === "pm") {
    await answer("");
    if (q.message) await handleUpdate({ update_id: 0, message: { message_id: 0, from: q.from, chat: q.message.chat, text: "/premium" } }, d);
    return;
  }
  // "🎁 Sovg‘ani olish" — a'zo bo'lmaganga avval kanal (oyna-ogohlantirish)
  if (kind === "kg" && !q.from.is_bot) {
    const r = d.channelGift ? await d.channelGift(q.from.id).catch(() => "error" as const) : "error";
    await d.api.call("answerCallbackQuery", { callback_query_id: q.id, show_alert: true, text: CHANNEL_GIFT_TEXT[r] });
    // A'zo: qolgan sovg'alar — PDF (Telegram URL'dan o'zi oladi), diagnostika tugmasi; +5 savol practice.ts da avtomatik.
    // A+ profili yo'q (nouser): PDF baribir darhol, Premium ilova ochilganda (28.10 poll)
    if ((r === "bonus" || r === "member" || r === "nouser") && q.message) {
      try {
        await d.api.call("sendDocument", { chat_id: q.message.chat.id, ...channelGiftDocument(d.siteUrl, d.botUsername, r === "nouser") });
      } catch (e) {
        console.error("kg sendDocument", (e as Error).message);
      }
    }
    return;
  }
  // "🤝 Do‘stlarni taklif qilish" tugmasi — /dost bilan bir xil
  if (kind === "dost") {
    await answer("");
    if (q.message) await handleUpdate({ update_id: 0, message: { message_id: 0, from: q.from, chat: q.message.chat, text: "/dost" } }, d);
    return;
  }
  // "💼 Elchi bo‘lish" tugmasi — /elchi bilan bir xil
  if (kind === "elchi" && !q.from.is_bot) {
    await answer("");
    if (q.message) await handleUpdate({ update_id: 0, message: { message_id: 0, from: q.from, chat: q.message.chat, text: "/elchi" } }, d);
    return;
  }
  // Hamkor mukofot turi (po:premium / po:cash)
  if (kind === "po" && (id === "premium" || id === "cash") && !q.from.is_bot) {
    const ok = await d.setPayout(q.from.id, id);
    await answer(ok ? (id === "cash" ? "Mukofot: pul" : "Mukofot: Premium kunlari") : "Faqat hamkorlar uchun");
    if (ok && q.message) {
      const info = await d.referralInfo(q.from.id);
      if (info.linked) {
        try {
          await d.api.call("editMessageText", {
            chat_id: q.message.chat.id, message_id: q.message.message_id, text: referralText(info, d.botUsername),
            parse_mode: "HTML", link_preview_options: { is_disabled: true }, reply_markup: { inline_keyboard: referralButtons(info, d.botUsername) },
          });
        } catch {
          // xabar o‘zgarmagan — muhim emas
        }
      }
    }
    return;
  }
  // Premium: tarif tanlash (pp:<kod>) va admin qarori (pa:<id> / pr:<id>)
  if (kind === "pp" && /^[a-z0-9_-]{1,32}$/.test(id ?? "") && !q.from.is_bot) {
    const info = await d.premiumInfo(q.from.id);
    const plan = info.linked ? info.plans.find((p) => p.code === id) : undefined;
    if (!info.linked || !plan || !info.card) {
      await answer("Tarif topilmadi");
      return;
    }
    await d.setPayPlan(q.from.id, plan.code);
    await answer(plan.title);
    // Oldin tarifsiz yuborilgan chek bo‘lsa — endi shu tarif bilan yuboriladi
    const saved = await d.receiveReceipt(q.from.id, null);
    if (saved.ok) await edit(receiptOkText(saved.title, saved.amount));
    else if (saved.noFile) await edit(payInstructions(plan, info.card, info.holder, info.payme), info.payme ? paymeButton(d.siteUrl) : undefined);
    else await edit(`⚠️ ${esc(saved.message)}`);
    return;
  }
  if ((kind === "pa" || kind === "pr" || kind === "pf" || kind === "ra" || kind === "rr") && /^\d{1,12}$/.test(id ?? "") && !q.from.is_bot) {
    const text = kind === "pf"
      ? await d.markFakePayment(q.from.id, Number(id))
      : kind === "pa" || kind === "pr"
        ? await d.decidePayment(q.from.id, Number(id), kind === "pa")
        : await d.decideReport(q.from.id, Number(id), kind === "ra");
    await answer(text.slice(0, 190));
    if (q.message) {
      try {
        await d.api.call("editMessageReplyMarkup", { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [] } });
      } catch {
        // muhim emas
      }
      await d.api.sendMessage(q.message.chat.id, text);
    }
    return;
  }
  const pz = kind === "pz" ? /^(\d{1,12})_([0-9a-f-]{36})$/.exec(id ?? "") : null;
  if (pz && !q.from.is_bot) {
    const text = await d.awardFlaggedPrize(q.from.id, Number(pz[1]), pz[2]);
    await answer(text.slice(0, 190));
    if (q.message) {
      try {
        await d.api.call("editMessageReplyMarkup", { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [] } });
      } catch {
        // muhim emas
      }
      await d.api.sendMessage(q.message.chat.id, text);
    }
    return;
  }
  if ((kind !== "lg" && kind !== "lgx") || !UUID.test(id ?? "") || q.from.is_bot) {
    await answer("");
    return;
  }
  if (kind === "lgx") {
    await answer("Bekor qilindi");
    await edit("❌ Kirish bekor qilindi.");
    return;
  }
  if (await d.confirmLogin(id, tgFromCallback(q.from))) {
    await answer("Tasdiqlandi ✓");
    await edit("✅ <b>Tasdiqlandi.</b> Brauzerga qayting — sayt o‘zi kiradi.");
  } else {
    await answer("Havola eskirgan");
    await edit("⌛ Bu kirish havolasining muddati o‘tgan yoki u ishlatilgan. Saytda qaytadan bosing.");
  }
}

// Guruhdagi /dars, /natija, /yordam: qisqa javob + Mini App tugmasi (web_app guruhda ishlamaydi → startapp havola);
// javob ham, buyruq ham 1 daqiqadan keyin o'chadi — guruh toza qoladi
const GROUP_REPLIES: Record<string, { text: string; button: string; param: string }> = {
  "/dars": { text: "📚 Bugungi dars, o‘qish materiallari va vazifalar — bitta tugmada:", button: "📚 Darsni ochish", param: "dars" },
  "/natija": { text: "📊 Natijalaringiz, seriya va xatolar tahlili:", button: "📊 Natijalarim", param: "natijalar" },
  "/yordam": { text: "🙋 Savolingiz bo‘lsa, Doysechaga yozing — tez javob beramiz:", button: "🙋 Yordam", param: "yordam" },
};

async function groupCommand(gm: NonNullable<Update["message"]>, d: BotDeps): Promise<boolean> {
  const [first = ""] = (gm.text ?? "").trim().split(/\s+/);
  const at = first.indexOf("@");
  if (at > 0 && first.slice(at + 1).toLowerCase() !== d.botUsername.toLowerCase()) return false; // boshqa botga
  const r = GROUP_REPLIES[(at > 0 ? first.slice(0, at) : first).toLowerCase()];
  if (!r) return false;
  const sent = await d.api.call<{ message_id: number }>("sendMessage", {
    chat_id: gm.chat.id, text: r.text, reply_parameters: { message_id: gm.message_id, allow_sending_without_reply: true },
    reply_markup: { inline_keyboard: [[{ text: r.button, url: `https://t.me/${d.botUsername}?startapp=${r.param}` }]] },
  }).catch(() => null);
  await d.deleteLater?.(gm.chat.id, [gm.message_id, ...(sent ? [sent.message_id] : [])], 60_000).catch(() => {});
  return true;
}

export async function handleUpdate(u: Update, d: BotDeps): Promise<void> {
  // 01.12: talaba javobni tahrirlab G-07 qildi — bot tahrirni ko'rmadi. Tahrir faqat GIPER javobi sifatida o'qiladi.
  if (u.edited_message) {
    const e = u.edited_message;
    if (e.chat.type === "private" && e.from && e.text && d.giper) {
      const g = await d.giper(e.from, e.text);
      if (g) await d.api.sendMessage(e.chat.id, g);
    }
    return;
  }
  // Guruh/kanal: bot qo'shildi, admin qilindi yoki chiqarildi
  if (u.my_chat_member && u.my_chat_member.chat.type !== "private") {
    const c = u.my_chat_member.chat;
    await d.trackChat?.(c.id, c.title ?? null, c.type, u.my_chat_member.new_chat_member.status);
    return;
  }
  // Guruh quizi javoblari va quiz paytidagi moderatsiya
  if (u.poll_answer) {
    if (u.poll_answer.user && d.groupPollAnswer) await d.groupPollAnswer(u.poll_answer.poll_id, u.poll_answer.user, u.poll_answer.option_ids[0] ?? null);
    return;
  }
  if (u.chat_join_request) {
    const r = u.chat_join_request;
    if (d.community && r.chat.id === d.community.chatId) await d.community.joinRequest(r.from, r.user_chat_id);
    else if (d.channel && r.chat.id === d.channel.chatId) await d.channel.joinRequest(r.from, r.user_chat_id, r.invite_link);
    return;
  }
  if (u.chat_member) {
    const st = u.chat_member.new_chat_member.status;
    const was = u.chat_member.old_chat_member.status;
    const joined = st === "member" && (was === "left" || was === "kicked");
    if (d.community && u.chat_member.chat.id === d.community.chatId && joined) {
      await d.community.joined(u.chat_member.new_chat_member.user);
    }
    const status = st === "left" ? "left" : st === "kicked" ? "kicked" : st === "administrator" || st === "creator" ? "admin" : "member";
    await d.groupSeen?.(u.chat_member.chat.id, u.chat_member.new_chat_member.user, status, "event");
    // groupSeen qatorni yozgandan keyin: havola nomi shu qatorga qo'shiladi
    if (d.channel && u.chat_member.chat.id === d.channel.chatId && joined) await d.channel.joined(u.chat_member.new_chat_member.user, u.chat_member.invite_link);
    return;
  }
  if (u.message && (u.message.chat.type === "group" || u.message.chat.type === "supergroup")) {
    const gm = u.message;
    // «qo'shildi / chiqdi» xizmat xabarlari o'chiriladi; yangi a'zoga salom
    if (gm.new_chat_members?.length || gm.left_chat_member) {
      await d.api.call("deleteMessage", { chat_id: gm.chat.id, message_id: gm.message_id }).catch(() => {});
      for (const nu of gm.new_chat_members ?? []) {
        await d.groupSeen?.(gm.chat.id, nu, "member", "join");
        if (d.community && gm.chat.id === d.community.chatId) await d.community.greet(nu);
        else await d.greetMember?.(gm.chat.id, nu);
      }
      if (gm.left_chat_member) await d.groupSeen?.(gm.chat.id, gm.left_chat_member, "left", "leave");
      return;
    }
    // Kanal postining avtomatik nusxasi va anonim admin xabari — tegilmaydi
    if (gm.sender_chat || gm.is_automatic_forward) return;
    if (await groupCommand(gm, d)) return;
    // Operator javobi: admin chatida yordam so‘roviga reply → foydalanuvchiga
    if (d.support && gm.from && gm.text && gm.reply_to_message?.message_id) {
      const r = await d.support.operatorReply(gm.chat.id, gm.from.id, gm.reply_to_message.message_id, gm.text);
      if (r) {
        await d.api.sendMessage(gm.chat.id, r);
        return;
      }
    }
    if (d.community && gm.chat.id === d.community.chatId) {
      await moderateGroupMessage(gm, d, () => d.community!.isNewcomer(gm.from!.id));
      if (d.community.isForBot(gm)) await d.community.answer(gm);
      return;
    }
    if (gm.from) await d.groupSeen?.(gm.chat.id, gm.from, "member", "message");
    if (d.groupReply && gm.from && gm.text && gm.reply_to_message?.message_id && (await d.groupReply(gm.chat.id, gm.from, gm.reply_to_message.message_id, gm.text, gm.message_id).catch(() => false))) {
      await d.api.call("setMessageReaction", { chat_id: gm.chat.id, message_id: gm.message_id, reaction: [{ type: "emoji", emoji: "👍" }] }).catch(() => {});
      return;
    }
    await moderateGroupMessage(gm, d);
    return;
  }
  const fromId = (u.message?.from ?? u.callback_query?.from ?? u.inline_query?.from ?? u.pre_checkout_query?.from)?.id;
  if (fromId && d.isBlocked && (await d.isBlocked(fromId).catch(() => false))) return;

  // 12.12 (Sultan): «A+ Huquq botini yopilgan deb tasavvur qil» — shaxsiy chatda har qanday xabar/tugmaga bitta javob: Doyse botiga o'ting.
  // Tegilmaydi: Stars to'lovi (boshlangan to'lov tugashi kerak), bot bloklanishi holati, xodimlar (to'lov tasdiqlash, operator javoblari).
  if (fromId && (d.closed ?? ulashTg(fromId)) && !u.pre_checkout_query && !u.message?.successful_payment && !u.my_chat_member) {
    const priv = u.message ? u.message.chat.type === "private" : u.callback_query ? (u.callback_query.message?.chat.type ?? "private") === "private" : Boolean(u.inline_query);
    if (priv && !(await d.isStaff?.(fromId).catch(() => false))) {
      if (u.inline_query) {
        await d.api.call("answerInlineQuery", { inline_query_id: u.inline_query.id, results: [], cache_time: 300, button: { text: "A+ endi Doyse’da — ochish", web_app: { url: `${DOYSE_MINI}/aplus` } } }).catch(() => {});
        return;
      }
      if (u.callback_query) await d.api.call("answerCallbackQuery", { callback_query_id: u.callback_query.id, text: "A+ endi Doyse’da 👇" }).catch(() => {});
      await d.api.sendMessage(fromId, YOPIQ_MATN, { reply_markup: { inline_keyboard: yopiqKb() } }).catch(() => {});
      return;
    }
  }

  // Telegram Stars to'lovi: tekshiruv (10 soniya ichida javob kerak) va yakun
  if (u.pre_checkout_query) {
    const q = u.pre_checkout_query;
    const ok = q.currency === "XTR" && d.checkStarsPayload ? await d.checkStarsPayload(q.from.id, q.invoice_payload, q.total_amount).catch(() => false) : false;
    await d.api.call("answerPreCheckoutQuery", ok ? { pre_checkout_query_id: q.id, ok: true } : { pre_checkout_query_id: q.id, ok: false, error_message: "To‘lovni tekshirib bo‘lmadi. Ilovadan qayta urinib ko‘ring." });
    return;
  }
  if (u.message?.successful_payment && u.message.from && d.starsPaid) {
    const sp = u.message.successful_payment;
    if (sp.currency === "XTR") await d.starsPaid(u.message.from.id, sp.invoice_payload, sp.telegram_payment_charge_id, sp.total_amount);
    return;
  }
  // Ulashish: "📤 Do‘stlarga yuborish" — chiroyli kartochka, havola tugma ichida (ochiq uzun havola emas)
  if (u.inline_query) {
    await handleInlineShare(u.inline_query, d);
    return;
  }
  if (u.callback_query) {
    await handleCallback(u.callback_query, d);
    return;
  }

  // Foydalanuvchi botni bloklasa / qayta ochsa
  if (u.my_chat_member && u.my_chat_member.chat.type === "private") {
    const status = u.my_chat_member.new_chat_member.status;
    await d.setBotEnabled(u.my_chat_member.from.id, status === "member");
    return;
  }

  const m = u.message;
  if (!m || m.chat.type !== "private" || !m.from || m.from.is_bot) return;
  const chat = m.chat.id;
  const tgId = m.from.id;
  // Operator (xodim shaxsiy chatida) yordam so‘roviga reply qildi
  if (d.support && m.text && m.reply_to_message?.message_id) {
    const r = await d.support.operatorReply(chat, tgId, m.reply_to_message.message_id, m.text);
    if (r) {
      await d.api.sendMessage(chat, r);
      return;
    }
  }
  // Hamjamiyatga kirish so'rovi kutilayotgan bo'lsa — /start bilan tasdiqlanadi
  if (d.community && /^\/start(\s|$)/.test(m.text ?? "")) await d.community.approvePending(tgId);

  // GIPER test javoblari — ochiq /vazifa holatidan oldin (27.11: javob vazifaga tushib qolgan edi)
  if (d.giper && m.text) {
    const g = await d.giper(m.from, m.text);
    if (g) {
      await d.api.sendMessage(chat, g);
      return;
    }
  }

  // Yozma vazifa javoblari (/vazifa → matnlar → /tayyor)
  if (await homeworkFlow(m, d)) return;

  // To‘lov cheki: rasm yoki fayl (PDF/rasm)
  const fileId = m.photo?.length ? m.photo[m.photo.length - 1].file_id : m.document?.file_id;
  if (fileId) {
    // Kitob uchun karta cheki — Premium tarifi so'ralmaydi, operator buyurtma bilan ko'radi
    if (d.book?.receipt && (await d.book.receipt(m.from, fileId).catch((e) => (console.error("book receipt", (e as Error).message), false)))) {
      await d.api.sendMessage(chat, "🧾 <b>Chek qabul qilindi.</b>\n\nOperator kitob buyurtmangiz bilan solishtirib tasdiqlaydi. Tasdiqlangach, shu chatga xabar keladi. Rahmat!");
      return;
    }
    const r = await d.receiveReceipt(tgId, fileId);
    if (!r.ok && r.needPlan) {
      const info = await d.premiumInfo(tgId);
      if (info.linked && info.plans.length) {
        await d.api.sendMessage(chat, "🧾 <b>Chek saqlandi.</b> Qaysi tarif uchun to‘ladingiz? Tanlang — chek darhol tekshiruvga yuboriladi:", {
          reply_markup: { inline_keyboard: info.plans.map((p) => [{ text: planButtonText(p), callback_data: `pp:${p.code}` }]) },
        });
        return;
      }
    }
    await d.api.sendMessage(chat, r.ok ? receiptOkText(r.title, r.amount) : `⚠️ ${esc(r.message)}`);
    return;
  }
  if (!m.text) return;
  // Bosma kitob to'langan, manzil kutilmoqda — shu matn manzil sifatida operatorga
  if (d.book && !m.text.startsWith("/") && (await d.book.shipInfo(m.from, m.text).catch(() => false))) {
    await d.api.sendMessage(chat, "✅ <b>Ma’lumotlaringiz qabul qilindi.</b>\n\nOperator yetkazish narxi va muddatini shu chatda aytadi. Rahmat!");
    return;
  }
  const [first, arg = ""] = m.text.trim().split(/\s+/);
  const cmd = first.toLowerCase().replace(/@.*$/, "");
  // Har qanday buyruq yordam rejimidan chiqaradi
  if (d.support && cmd.startsWith("/") && cmd !== "/yordam") await d.support.setMode(tgId, null).catch(() => {});

  // Manba va referal: har /start birinchi tegish sifatida yoziladi (xato botni to‘xtatmaydi)
  let invitedBy: string | null = null;
  if (cmd === "/start") {
    const { source, ref } = parseStartArg(arg);
    try {
      invitedBy = (await d.recordStart(tgId, source, ref)).referrer_name;
    } catch (e) {
      console.error("recordStart", (e as Error).message);
    }
  }

  // Saytdan kelgan kirish so‘rovi: /start login_<kod>
  if (cmd === "/start" && arg.startsWith(BOT_LOGIN_PREFIX)) {
    await d.setBotEnabled(tgId, true);
    const token = arg.slice(BOT_LOGIN_PREFIX.length);
    const req = isLoginToken(token) ? await d.loginRequest(hashLoginToken(token)) : null;
    if (!req) {
      await d.api.sendMessage(chat, "⌛ Kirish havolasining muddati o‘tgan. Saytdagi «Telegram orqali kirish» tugmasini qaytadan bosing.");
      return;
    }
    await d.api.sendMessage(chat, LOGIN_ASK, {
      reply_markup: {
        inline_keyboard: [[{ text: "✅ Tasdiqlash", callback_data: `lg:${req.id}` }], [{ text: "❌ Bekor qilish", callback_data: `lgx:${req.id}` }]],
      },
    });
    return;
  }

  // Kanal tugmasi: /start musobaqa (yoki src_..._musobaqa) — musobaqalar sahifasi Mini App’da
  if (cmd === "/start" && (arg === "musobaqa" || /^src_[a-z0-9_]*musobaqa[a-z0-9_]*$/i.test(arg))) {
    await d.setBotEnabled(tgId, true);
    await d.api.sendMessage(
      chat,
      "🏁 <b>Musobaqa</b>\n\nPastdagi tugmani bosing — Telegram orqali avtomatik kirasiz va musobaqani boshlaysiz.",
      { reply_markup: { inline_keyboard: openApp(d.siteUrl, "🏁 Musobaqalar", "/app/musobaqa") } },
    );
    return;
  }

  // Kanal: qo'llanmalar (22.10) — bepul bob PDF bot chatiga; buyurtma operatorga (narxni egasi aytadi)
  const book = cmd === "/start" ? KITOB[arg] : undefined;
  if (book) {
    await d.setBotEnabled(tgId, true);
    await d.api.call("sendDocument", {
      chat_id: chat, document: book.pdf, parse_mode: "HTML",
      caption: `🎁 <b>${book.title}</b>: bepul bob.\n\nTo‘liq kitobga buyurtma bering yoki A+ Premium oling: Premium obunachilariga elektron variant bepul.`,
      reply_markup: { inline_keyboard: [[{ text: "🛒 Kitobga buyurtma", callback_data: "kb:menu" }], ...openApp(d.siteUrl, "💎 A+ Premium", "/app/premium")] },
    });
    return;
  }
  if (cmd === "/start" && arg === "kitob_buyurtma") {
    await d.setBotEnabled(tgId, true);
    await d.api.sendMessage(chat, BOOK_MENU, { reply_markup: { inline_keyboard: BOOK_PICK } });
    return;
  }

  // 28.10: kanal postidagi «🎁 Sovg'ani olish» — kanalda callback tugma sovg'ani kanalning o'ziga yuborardi, shuning uchun ?start=sovga
  if (cmd === "/start" && arg === "sovga" && d.channelGift) {
    await d.setBotEnabled(tgId, true);
    const r = await d.channelGift(tgId).catch(() => "error" as const);
    if (r === "notmember" || r === "error") {
      await d.api.sendMessage(chat, CHANNEL_GIFT_TEXT[r], { reply_markup: { inline_keyboard: [
        [{ text: "📢 Kanalga qo‘shilish", url: "https://t.me/huquq_juraev" }], [{ text: "🎁 Sovg‘ani olish", callback_data: "kg:" }],
      ] } });
      return;
    }
    if (r === "bonus") await d.api.sendMessage(chat, CHANNEL_GIFT_TEXT.bonus);
    await d.api.call("sendDocument", { chat_id: chat, ...channelGiftDocument(d.siteUrl, d.botUsername, r === "nouser") })
      .catch((e) => console.error("start sovga", (e as Error).message));
    return;
  }

  // Promo-kod havolasi: t.me/bot?start=KOD (katta harf/raqam)
  if (cmd === "/start" && d.redeemPromo && /^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(arg)) {
    const res = await d.redeemPromo(tgId, arg).catch(() => "Kodni tekshirib bo‘lmadi, keyinroq urinib ko‘ring.");
    await d.api.sendMessage(chat, res ?? `🎟 <b>${esc(arg)}</b> promo-kodini faollashtirish uchun ilovaga kiring — kod avtomatik qo‘yiladi.`,
      { reply_markup: { inline_keyboard: openApp(d.siteUrl, res ? "💎 Premium" : "🎟 Kodni faollashtirish", `/app/premium?kod=${encodeURIComponent(arg)}`) } });
    return;
  }

  // Kanal tugmasi aniq maqsad bilan (format, mashq, takrorlash): salomlashish va quizsiz — bitta tugma, kirganda sinov yoqiladi
  const intent = cmd === "/start" ? channelIntent(arg) : null;
  if (intent) {
    await d.setBotEnabled(tgId, true);
    const trial = (await d.trialUsed(tgId)) ? "" : "\n\n🎁 Kirganingizda 3 kunlik bepul Premium avtomatik yoqiladi.";
    await d.api.sendMessage(chat, `${intent.text}${trial}`, {
      reply_markup: { inline_keyboard: openApp(d.siteUrl, intent.button, `/api/sinov?keyin=${encodeURIComponent(intent.path)}`) },
    });
    return;
  }

  // Kanal/bot tugmalari: /start elchi, /start dost — /elchi va /dost bilan bir xil
  if (cmd === "/start" && (arg === "elchi" || arg === "dost")) {
    await d.setBotEnabled(tgId, true);
    await handleUpdate({ update_id: u.update_id, message: { ...m, text: `/${arg}` } }, d);
    return;
  }

  // Kanal tugmasi: /start premium — /premium bilan bir xil
  if (cmd === "/start" && arg === "premium") {
    await d.setBotEnabled(tgId, true);
    await handleUpdate({ update_id: u.update_id, message: { ...m, text: "/premium" } }, d);
    return;
  }

  // Reklama havolasi: /start sinov, /start src_<kod> (manba o‘lchanadi), /start ref_<kod> (do‘st taklifi, yangi foydalanuvchi)
  // — 3 kunlik bepul Premium (yoqish saytda, Mini App orqali)
  // Yangi (hali kirmagan) foydalanuvchi oddiy /start bosganda ham — eng oson yo‘l: bitta tugma bilan 3 kunlik sinov
  if (cmd === "/start" && (arg === "sinov" || arg.startsWith("src_") || invitedBy || !(await d.setBotEnabled(tgId, true)))) {
    await d.setBotEnabled(tgId, true);
    if (await d.trialUsed(tgId)) {
      await d.api.sendMessage(
        chat,
        `Assalomu alaykum, ${esc(m.from.first_name ?? "do‘st")}! 👋\n\nSiz 3 kunlik bepul sinovdan allaqachon foydalangansiz. Kunlik test va kuniga ${FREE_DAILY_LIMIT} ta mashq savoli bepul ochiq — to‘liq tayyorgarlik uchun Premium oling.`,
        { reply_markup: { inline_keyboard: [[{ text: "💎 Premium olish", callback_data: "pm:" }], ...openApp(d.siteUrl, "📚 Platformani ochish")] } },
      );
      return;
    }
    const from = invitedBy ? `\n\n🤝 Sizni do‘stingiz <b>${esc(invitedBy)}</b> taklif qildi — kirishingiz bilan Premium’ga <b>−30% chegirma</b> (7 kun) ochiladi.` : "";
    const custom = await d.welcomeText?.().catch(() => null);
    await d.api.sendMessage(
      chat,
      custom
        ? custom.replaceAll("{ism}", esc(m.from.first_name ?? "do‘st")) + from
        : `Assalomu alaykum, ${esc(m.from.first_name ?? "do‘st")}! 👋${from}\n\n🎁 Sizga <b>3 kunlik bepul Premium</b>: milliy sertifikat formatidagi 10 ta sinov varianti, javob va izohlar, cheksiz mashq.\n\nPastdagi tugmani bosing — Telegram orqali kirasiz va sinov darhol yoqiladi.`,
      {
        reply_markup: {
          inline_keyboard: [
            ...openApp(d.siteUrl, "🎁 3 kunlik Premium’ni yoqish", "/api/sinov"),
            ...openApp(d.siteUrl, "📝 Avval bepul test (10 savol)", "/api/kunlik"),
          ],
        },
      },
    );
    await sendSampleQuiz(chat, d);
    return;
  }

  switch (cmd) {
    case "/start": {
      const linked = await d.setBotEnabled(tgId, true);
      const hello = `Assalomu alaykum, ${esc(m.from.first_name ?? "do‘st")}! 👋`;
      if (linked) {
        await d.api.sendMessage(
          chat,
          `${hello}\n\nHisobingiz bog‘landi ✓ Kunlik test (08:00) va streak eslatmalari (20:00) shu yerga keladi.\n\nBugun nimadan boshlaymiz? Barcha buyruqlar — /yordam`,
          {
            reply_markup: {
              // bitta asosiy tugma (16.11 audit): Premium va do'st taklifi — /premium, /dost buyruqlari va ilova ichida
              inline_keyboard: openApp(d.siteUrl, "📚 Platformani ochish"),
            },
          },
        );
      } else {
        await d.api.sendMessage(
          chat,
          `${hello}\n\n<b>Doyse · A+</b> — huquqdan milliy sertifikatga tayyorgarlik: 3 500+ savol, sinov imtihoni, izoh va qonun moddalari.\n\nBoshlash uchun pastdagi tugmani bosing — Telegram orqali bir bosishda kirasiz.`,
          { reply_markup: { inline_keyboard: openApp(d.siteUrl, "🚀 Boshlash") } },
        );
        await sendSampleQuiz(chat, d);
      }
      return;
    }
    case "/premium": {
      const info = await d.premiumInfo(tgId);
      if (!info.linked) {
        await d.api.sendMessage(chat, "Premium olish uchun avval platformaga kiring — bir bosishda, Telegram orqali:", {
          reply_markup: { inline_keyboard: openApp(d.siteUrl, "🚀 Kirish") },
        });
        return;
      }
      if (info.pending) {
        await d.api.sendMessage(chat, "⏳ Chekingiz tekshirilmoqda. Tasdiqlangach Premium avtomatik yoqiladi va shu yerga xabar keladi.");
        return;
      }
      // Dars guruhi a'zosi: Premium guruh orqali — alohida sotilmaydi, faqat Dars to'lovi
      if (info.viaGroup) {
        await d.api.sendMessage(chat, `💎 <b>Premium faol</b> — «${esc(info.viaGroup)}» Dars guruhi orqali. Alohida Premium olish shart emas.\n\nDars to‘lovi va muddatini Mini App’dagi «Premium» yoki «Dars» bo‘limida ko‘rasiz.`, {
          reply_markup: { inline_keyboard: openApp(d.siteUrl, info.payme ? "💳 Dars to‘lovi · Payme" : "📚 Dars to‘lovi", "/app/dars?tolov=1") },
        });
        return;
      }
      // 16.11 (9-poll): A+ tariflari ko'rinmaydi — Doyse Premium/VIP. Eski karta+chek (pp:) tugmalari eski xabarlarda ishlayveradi
      const offer = doyseOffer(info);
      await d.api.sendMessage(chat, offer.html, { reply_markup: { inline_keyboard: offer.kb } });
      return;
    }
    case "/dost": {
      const info = await d.referralInfo(tgId);
      if (!info.linked) {
        await d.api.sendMessage(chat, "Taklif havolasini olish uchun avval platformaga kiring — bir bosishda, Telegram orqali. Kirgach, shu yerda /dost ni bosing:", {
          reply_markup: { inline_keyboard: openApp(d.siteUrl, "🚀 Kirish") },
        });
        return;
      }
      await d.api.sendMessage(chat, referralText(info, d.botUsername), {
        reply_markup: { inline_keyboard: referralButtons(info, d.botUsername) },
      });
      return;
    }
    case "/elchi": {
      if (!(await d.becomePartner(tgId))) {
        await d.api.sendMessage(chat, "Elchi bo‘lish uchun avval platformaga kiring — bir bosishda, Telegram orqali. Kirgach, shu yerda /elchi ni bosing:", {
          reply_markup: { inline_keyboard: openApp(d.siteUrl, "🚀 Kirish") },
        });
        return;
      }
      const info = await d.referralInfo(tgId);
      if (!info.linked) return;
      await d.api.sendMessage(chat, `✅ <b>Siz endi Doyse · A+ elchisisiz!</b>\n\n${referralText(info, d.botUsername)}`, {
        reply_markup: { inline_keyboard: referralButtons(info, d.botUsername) },
      });
      return;
    }
    case "/kunlik":
      await d.api.sendMessage(chat, "📝 <b>Kunlik test</b> — bugun hamma uchun bir xil 10 ta savol.", {
        reply_markup: { inline_keyboard: openApp(d.siteUrl, "Testni boshlash", "/api/kunlik") },
      });
      return;
    case "/natija": {
      const s = await d.stats(tgId);
      if (!s.found) {
        await d.api.sendMessage(chat, "Hisobingiz topilmadi. Avval platformaga kiring:", {
          reply_markup: { inline_keyboard: openApp(d.siteUrl, "🚀 Kirish") },
        });
        return;
      }
      await d.api.sendMessage(chat, statsText(s), { reply_markup: { inline_keyboard: openApp(d.siteUrl, "📊 Batafsil") } });
      return;
    }
    case "/sozlamalar":
      await d.api.sendMessage(chat, "Eslatmalarni profil sahifasida yoqish yoki o‘chirish mumkin:", {
        reply_markup: { inline_keyboard: openApp(d.siteUrl, "⚙️ Sozlamalar", "/app/profil") },
      });
      return;
    case "/yordam":
      await d.api.sendMessage(chat, HELP, d.support ? { reply_markup: { inline_keyboard: supportKb(d.siteUrl) } } : undefined);
      return;
    default: {
      // Erkin matn: «Operator» rejimi → operatorga; «Savol berish» rejimi yoki savolga o‘xshasa → AI yordamchi
      if (d.support && !cmd.startsWith("/")) {
        const text = m.text.trim();
        const mode = await d.support.mode(tgId).catch(() => null);
        if (mode === "op") {
          const res = await d.support.toOperator(m.from, text);
          await d.support.setMode(tgId, null).catch(() => {});
          await d.api.sendMessage(chat, OPERATOR_SENT[res]);
          return;
        }
        if (mode === "ai" || looksLikeQuestion(text)) {
          await supportAnswer(d, chat, m.from, text);
          return;
        }
      }
      await d.api.sendMessage(chat, HELP, d.support ? { reply_markup: { inline_keyboard: supportKb(d.siteUrl) } } : undefined);
    }
  }
}

/** Begona havola, reklama yoki kanaldan uzatilgan xabar (docs/KURS-REJA-TG-DARS-v3.md №12) */
export function isSpamMessage(m: Pick<NonNullable<Update["message"]>, "text" | "caption" | "entities" | "caption_entities" | "forward_origin">): boolean {
  const ents = [...(m.entities ?? []), ...(m.caption_entities ?? [])];
  if (ents.some((e) => e.type === "url" || e.type === "text_link")) return true;
  if (m.forward_origin?.type === "channel") return true;
  return /(https?:\/\/|t\.me\/|telegram\.me\/|@\w{2,}bot\b)/i.test(`${m.text ?? ""} ${m.caption ?? ""}`);
}

/** Guruhda faqat spam o'chiriladi (har doim, jonli quiz paytida ham); oddiy gap va emoji qoladi. Adminlar tegilmaydi */
async function moderateGroupMessage(m: NonNullable<Update["message"]>, d: BotDeps, applies?: () => Promise<boolean>) {
  if (m.sender_chat || m.is_automatic_forward || !m.from || !isSpamMessage(m)) return;
  try {
    // Hamjamiyatda faqat yangi a'zo (24 soat) havolasi o'chiriladi
    if (applies && !(await applies())) return;
    const cm = await d.api.call<{ status: string }>("getChatMember", { chat_id: m.chat.id, user_id: m.from.id });
    if (cm.status === "creator" || cm.status === "administrator") return;
    await d.api.call("deleteMessage", { chat_id: m.chat.id, message_id: m.message_id });
  } catch (e) {
    console.error("group moderation", (e as Error).message);
  }
}

/** /vazifa, /tayyor va javob rejimidagi xabarlar. true — xabar shu yerda ishlandi */
async function homeworkFlow(m: NonNullable<Update["message"]>, d: BotDeps): Promise<boolean> {
  if (!m.from || !d.homeworkAnswer || !d.homeworkDone) return false;
  const chat = m.chat.id;
  const cmd = (m.text ?? "").trim().split(/\s+/)[0].toLowerCase().replace(/@.*$/, "");
  // Vazifa, materiallar va natijalar — Dars tabida (guruh postidagi tugma: ?start=dars yoki ?start=vazifa)
  // Guruh postidagi tugma: ?start=q_<ustozning to'lovsiz kodi> — guruhga qo'shilish (a'zo bo'lsa — to'g'ri Dars)
  const join = /^\/start\s+q_([a-f0-9]{6,32})$/i.exec((m.text ?? "").trim());
  if (join) {
    await d.setBotEnabled(m.from.id, true);
    await d.api.sendMessage(chat, "📚 <b>Dars</b> — bugungi mavzu, o‘qish materiallari, yozma vazifa, test topshiriqlari va guruh quizi natijangiz. Bitta tugma:", {
      reply_markup: { inline_keyboard: openApp(d.siteUrl, "📚 Darsni ochish", `/app/qoshilish/${join[1].toLowerCase()}`) },
    });
    return true;
  }
  if (cmd === "/vazifa" || cmd === "/dars" || (cmd === "/start" && /^\/start\s+(vazifa|dars)$/i.test((m.text ?? "").trim()))) {
    await d.setBotEnabled(m.from.id, true);
    await d.api.sendMessage(chat, "📚 <b>Dars</b> — bugungi mavzu, o‘qish materiallari, yozma vazifa va test topshiriqlari, guruh quizi natijangiz. Hammasi bitta joyda:", {
      reply_markup: { inline_keyboard: openApp(d.siteUrl, "📚 Darsni ochish", "/app/dars") },
    });
    return true;
  }
  if (cmd === "/tayyor") {
    const n = await d.homeworkDone(m.from.id);
    if (n === null) return false;
    await d.api.sendMessage(chat, n ? `✅ <b>Vazifa topshirildi</b> — ${n} ta xabar saqlandi. Ustoz tekshiradi. Rahmat!` : "Hali javob yubormadingiz. Javobni yozing, keyin /tayyor bosing.");
    return true;
  }
  if (cmd.startsWith("/")) return false;
  const file = m.photo?.length || m.document;
  const r = await d.homeworkAnswer(m.from, file ? null : (m.text ?? null));
  if (!r) return false;
  if (file || !m.text) {
    await d.api.sendMessage(chat, "✍️ Vazifa javobini <b>matn</b> ko‘rinishida yozing (rasm/fayl qabul qilinmaydi).");
    return true;
  }
  await d.api.sendMessage(chat, `✓ Saqlandi (${r.count}-xabar)${r.late ? " — ⚠️ muddatdan keyin" : ""}. Davom eting yoki /tayyor bosing.`);
  return true;
}

const fmtSum = (n: number) => `${new Intl.NumberFormat("ru-RU").format(n).replace(/\s/g, " ")} so‘m`;

/** Tarif tugmasi: chegirmada bo‘lsa foiz va asosiy narx bilan */
export function planButtonText(p: { title: string; price_uzs: number; list_price_uzs?: number | null; sale_until?: string | null }): string {
  const off = discountPct(p.price_uzs, p.list_price_uzs);
  const until = off && p.sale_until ? `, ${saleUntilText(p.sale_until)}gacha` : "";
  return `${p.title} — ${fmtSum(p.price_uzs)}${off ? ` (−${off}%, asli ${fmtSum(p.list_price_uzs!)}${until})` : ""}`;
}

/** Yangi foydalanuvchiga bitta namuna savol — Telegram quiz (xato bo‘lsa jim o‘tadi) */
async function sendSampleQuiz(chat: number, d: BotDeps) {
  try {
    const q = await d.sampleQuestion();
    if (!q) return;
    await d.api.call("sendPoll", {
      chat_id: chat,
      question: `🎯 Kichik sinov: ${q.stem}`.slice(0, 300),
      options: q.options.map((text) => ({ text })),
      type: "quiz",
      correct_option_id: q.correct,
      is_anonymous: false,
      ...(q.explanation ? { explanation: q.explanation.slice(0, 200) } : {}),
    });
  } catch (e) {
    console.error("sample quiz", (e as Error).message);
  }
}

/** Soxta chek: foydalanuvchiga ogohlantirish (2-martada — blok haqida) */
export function fakeReceiptText(fakes: number): string {
  return fakes >= 2
    ? "🚫 <b>Chek orqali to‘lov bloklandi</b>\n\nSiz yana soxta chek yubordingiz. Hisobingizda chek orqali to‘lov endi qabul qilinmaydi. Savol bo‘lsa — @Sulton_Jurayev"
    : "⚠️ <b>Ogohlantirish</b>\n\nYuborgan rasmingiz to‘lov cheki sifatida qabul qilinmadi. Soxta yoki boshqa rasmni chek sifatida yuborish taqiqlanadi — takrorlansa, chek orqali to‘lov bloklanadi.\n\nHaqiqiy to‘lov qilgan bo‘lsangiz, bank ilovasidagi chek skrinshotini yuboring.";
}

/** Kanal postidagi tugma maqsadi: src_kanal_<kod> → to‘g‘ridan-to‘g‘ri kerakli sahifa */
const CHANNEL_INTENTS: { re: RegExp; text: string; button: string; path: string }[] = [
  {
    re: /^src_kanal_(format|hafta|variant|imtihon|kech)$/,
    text: "⏱ <b>Milliy sertifikat formatidagi sinov</b>\n\n45 topshiriq · 90 daqiqa · natija 75 ballik shkalada — xuddi imtihondagidek.",
    button: "⏱ Sinov imtihonini boshlash",
    path: "/app/imtihon",
  },
  {
    re: /^src_kanal_(xato|quiz|jinoyat|fuqarolik|muddat|mehnat|yozma|konst|natija)[a-z0-9_]*$/,
    text: "🎯 <b>Shunday savollarni ishlang</b>\n\nHar javobdan keyin — to‘g‘ri javob, izoh va qonun moddasi.",
    button: "🎯 Mashqni boshlash",
    path: "/app/mashq",
  },
  {
    re: /^src_kanal_takror$/,
    text: "🔁 <b>Xatolar ustida ishlash</b>\n\nAdashgan savollaringiz kerakli kunda qayta chiqadi.",
    button: "🔁 Takrorlashni boshlash",
    path: "/app/takrorlash",
  },
];
export function channelIntent(arg: string): { text: string; button: string; path: string } | null {
  return CHANNEL_INTENTS.find((i) => i.re.test(arg)) ?? null;
}

export const receiptOkText = (title: string, amount: number) =>
  `✅ <b>Chek qabul qilindi!</b>\n\n${esc(title)} · ${fmtSum(amount)}. Tekshirilgach Premium avtomatik yoqiladi va shu yerga xabar keladi (odatda bir necha soatda).`;

/** Payme — asosiy usul: Mini App'dagi Premium to'lov sahifasi (Payme birinchi) */
export const paymeButton = (siteUrl: string, path = "/app/premium"): InlineButton[][] => openApp(siteUrl, "💳 Payme orqali to‘lash", path);

/** /premium xabari (16.11): Doyse tariflari «bugungi narx» bilan; to'lov — Doyse Mini App yoki doyse.uz */
export function doyseOffer(info: Extract<PremiumInfo, { linked: true }>): { html: string; kb: InlineButton[][] } {
  const head = info.until
    ? `💎 <b>Premium faol</b> — ${esc(info.until)} gacha.\n\nUzaytirish — Doyse tariflari bilan:`
    : "💎 <b>Premium va VIP</b>\n\n✅ Cheksiz mashq va sinov variantlari\n✅ Javob, izoh va qonun moddasi\n✅ Mavzular tahlili";
  return {
    html: `${head}\n\n${narxQatorlar(info.narx ?? NARX_ZAXIRA)}`,
    kb: [[{ text: "💎 Doyse’da olish", url: DOYSE_PAY_TG }], [{ text: "🌐 doyse.uz orqali", url: DOYSE_PAY_WEB }]],
  };
}

/**
 * Eski /premium xabari (16.11 dan /premium da ishlatilmaydi): Payme yoqilgan bo'lsa — birinchi tugma Payme (Mini App), karta + chek tariflari pastda (ikkinchi darajali).
 * Payme o'chiq bo'lsa — avvalgidek faqat karta + chek tariflari. To'lov yopiq bo'lsa — null.
 */
export function premiumOffer(info: Extract<PremiumInfo, { linked: true }>, siteUrl: string): { html: string; kb: InlineButton[][] } | null {
  const payme = info.payme === true;
  if (info.plans.length === 0 || (!info.card && !payme)) return null;
  const head = info.until
    ? `💎 <b>Premium faol</b> — ${esc(info.until)} gacha.`
    : "💎 <b>A+ Premium</b>\n\n✅ 10 ta sinov varianti\n✅ Javob, izoh va qonun moddasi\n✅ Natija 75 ballik shkalada, mavzular tahlili\n✅ Cheksiz aqlli mashq";
  const plans: InlineButton[][] = info.card ? info.plans.map((p) => [{ text: `${payme ? "🧾 " : ""}${planButtonText(p)}`, callback_data: `pp:${p.code}` }]) : [];
  if (!payme) {
    return { html: `${head}\n${info.until ? "Muddatni uzaytirish uchun tarifni tanlang:" : "\nTarifni tanlang:"}`, kb: plans };
  }
  const lines = [
    head,
    "",
    `💳 <b>Payme orqali — eng tez yo‘l.</b> Uzcard yoki Humo karta bilan bir daqiqada to‘laysiz, chek shart emas — Premium darhol yoqiladi.`,
    info.card ? "\n🧾 Yoki kartaga o‘tkazib, chekni shu chatga yuboring — tarifni tanlang:" : "",
  ];
  return { html: lines.join("\n").trim(), kb: [...paymeButton(siteUrl), ...plans] };
}

export function payInstructions(plan: { title: string; price_uzs: number; list_price_uzs?: number | null }, card: string, holder: string | null, payme = false): string {
  const old = discountPct(plan.price_uzs, plan.list_price_uzs) ? `<s>${fmtSum(plan.list_price_uzs!)}</s> ` : "";
  return [
    `💎 <b>${esc(plan.title)}</b> — ${old}<b>${fmtSum(plan.price_uzs)}</b>`,
    "",
    ...(payme ? ["⚡️ <b>Tezroq:</b> Payme orqali to‘lang — chek shart emas, Premium darhol yoqiladi (pastdagi tugma).", "", "Kartaga o‘tkazma bilan:"] : []),
    `1️⃣ Shu kartaga o‘tkazing (Click, Payme yoki bank ilovasi):`,
    `<code>${esc(card)}</code>${holder ? `\n${esc(holder)}` : ""}`,
    "",
    `2️⃣ To‘lov chekining skrinshotini <b>shu chatga rasm qilib yuboring</b>.`,
    "",
    "⚠️ <b>Chekni albatta yuboring!</b> Kartaga tushgan pul kimdan kelganini faqat chek orqali bilamiz — chek kelmaguncha Premium yoqilmaydi.",
    "",
    "🚫 Har bir chek tekshiriladi. <b>Soxta chek yuborgan foydalanuvchi bloklanadi.</b>",
    "",
    "Tekshirilgach Premium yoqiladi — bot xabar beradi.",
  ].join("\n");
}

export function statsText(s: Extract<BotStats, { found: true }>): string {
  const lines = [
    `<b>${esc(s.name || "Natijalaringiz")}</b>`,
    "",
    `🔥 Streak: <b>${s.streak} kun</b> (eng yaxshisi ${s.best})`,
    `📝 Bugun: <b>${s.today}</b> ta savol${s.today < 10 ? ` — streak uchun yana ${10 - s.today} ta` : " ✓"}`,
    `🔁 Takrorlash: <b>${s.due}</b> ta savol`,
    `📚 Jami javoblar: ${s.answered}`,
  ];
  if (s.last_mock) {
    lines.push(`⏱ Oxirgi sinov: <b>${esc(s.last_mock.grade ?? "C dan past")}</b> · ${Number(s.last_mock.scaled)} / 75${s.last_mock.grade ? "" : " (C uchun 46 ball)"}`);
  }
  return lines.join("\n");
}

/** /start parametri → manba va referal kodi. src_<kod> → <kod>; ref_<kod> → "ref"; login_ → "sayt" */
export function parseStartArg(arg: string): { source: string; ref?: string } {
  if (!arg) return { source: "organic" };
  if (arg.startsWith(BOT_LOGIN_PREFIX)) return { source: "sayt" };
  const ref = /^ref_([a-z0-9]{6,16})$/i.exec(arg);
  if (ref) return { source: "ref", ref: ref[1].toLowerCase() };
  const src = /^src_([a-z0-9_]{1,36})$/i.exec(arg);
  if (src) return { source: src[1].toLowerCase() };
  if (arg === "sinov" || arg === "premium" || arg === "musobaqa" || arg === "hamjamiyat") return { source: arg };
  if (/^kitob_[a-z]+$/.test(arg)) return { source: "kitob" };
  return { source: "organic" };
}

/** Do'st havolasi — Mini App to'g'ridan ochiladi (08.10: Mini App 1-o'rinda); kod Mini App kirishida qayd etiladi */
export const refLink = (bot: string, code: string) => `https://t.me/${bot}?startapp=ref_${code}`;

/** Telegram "ulashish" havolasi: foydalanuvchi chat tanlaydi, matn va havola tayyor bo‘ladi */
export const shareUrl = (url: string, text: string) => `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;

export function referralText(i: Extract<ReferralInfo, { linked: true }>, bot: string): string {
  const link = refLink(bot, i.code);
  const stats = `📊 Taklif qilinganlar: <b>${i.invited}</b> · faol do‘stlar: <b>${i.mocks}</b> · to‘laganlar: <b>${i.paid}</b>`;
  if (i.partner) {
    return [
      "🤝 <b>Hamkorlik dasturi</b>",
      "",
      "Havolangiz:",
      `<code>${esc(link)}</code>`,
      "",
      "💰 Havolangiz orqali kelganlarning <b>har bir to‘lovidan 20%</b> — pul yoki shu summaga Premium kunlari.",
      "🏆 Bir oyda 5 ta va undan ko‘p to‘lov — <b>+50 000 so‘m</b> bonus.",
      "🎁 Do‘stingiz 10 ta savol yechsa — sizga +3 kun Premium.",
      "",
      stats,
      `Mukofot turi: <b>${i.payout === "cash" ? "💵 pul" : "💎 Premium kunlari"}</b>`,
      `Hisoblangan: <b>${fmtSum(i.accrued)}</b> · to‘langan: ${fmtSum(i.paid_out)} · bonus: ${i.days} kun`,
    ].join("\n");
  }
  return [
    "🤝 <b>Do‘stlarni taklif qiling — Premium oling</b>",
    "",
    "Havolangiz:",
    `<code>${esc(link)}</code>`,
    "",
    "🎟 Do‘stingizga darhol — Premium’ga <b>−30% chegirma</b>",
    "🎁 Do‘stingiz 10 ta savol yechsa (faol do‘st) — sizga <b>+3 kun</b> Premium",
    "📚 5 faol do‘st — elektron kitoblar · 🎓 10 — «Huquq oilasi elchisi» sertifikati va bosma kitob",
    "💎 Do‘stingiz Premium olsa — <b>ikkalangizga +7 kun</b> va sizga ham <b>−30%</b>",
    "",
    "💼 Pul ishlamoqchimisiz? <b>Elchi</b> bo‘ling — do‘stlaringizning har bir to‘lovidan 20% sizniki.",
    "",
    stats,
    familyProgress(i.mocks),
    `Jami bonus: <b>${i.days} kun</b>`,
  ].join("\n");
}

export function referralButtons(i: Extract<ReferralInfo, { linked: true }>, _bot?: string): InlineButton[][] {
  const rows: InlineButton[][] = [[{ text: "📤 Do‘stlarga yuborish", switch_inline_query: "" }]];
  if (i.partner) {
    rows.push([
      { text: `${i.payout === "premium" ? "✓ " : ""}💎 Premium`, callback_data: "po:premium" },
      { text: `${i.payout === "cash" ? "✓ " : ""}💵 Pul`, callback_data: "po:cash" },
    ]);
  } else {
    rows.push([{ text: "💼 Elchi bo‘lish — 20%", callback_data: "elchi:" }]);
  }
  return rows;
}

export type ReferralNotice = {
  kind: "mock" | "paid" | "commission";
  days: number;
  amount_uzs: number;
  status: string;
  referee_name: string;
  referrer_active?: number;
};

/** «Huquq oilasi» bosqichlari (25.10): 5 — elektron kitoblar, 10 — sertifikat + bosma kitob */
export function familyProgress(active: number): string {
  const goal = active < 5 ? 5 : active < 10 ? 10 : 0;
  if (!goal) return `🏅 Faol do‘stlar: <b>${active}</b> — siz Huquq oilasi elchisisiz!`;
  const bar = "🟩".repeat(Math.min(active, goal) - (goal === 10 ? 5 : 0)) + "⬜".repeat(goal - active);
  return `${bar} <b>${active}/${goal}</b> — ${goal === 5 ? "elektron kitoblargacha" : "sertifikat va bosma kitobgacha"} ${goal - active} ta qoldi`;
}

/** Mukofot haqida xabarlar: taklif qilganga va (birinchi to‘lovda) do‘stiga */
export function referralNoticeTexts(n: ReferralNotice): { referrer: string; referee: string | null } {
  const who = esc(n.referee_name || "Do‘stingiz");
  if (n.kind === "mock") {
    const a = n.referrer_active ?? 0;
    const gift = a === 5 ? "\n\n📚 <b>5 ta faol do‘st!</b> Elektron kitoblar tekshiruvdan so‘ng shu yerga yuboriladi."
      : a === 10 ? "\n\n🎓 <b>10 ta faol do‘st!</b> Sertifikat va bosma kitob tekshiruvdan so‘ng tayyorlanadi." : "";
    return { referrer: `🎉 <b>${who}</b> faol do‘stga aylandi — sizga <b>+${n.days} kun Premium</b> qo‘shildi!${gift}\n\n${familyProgress(a)}\n\nYana taklif qilish: /dost`, referee: null };
  }
  if (n.kind === "paid") {
    return {
      referrer: `💎 <b>${who}</b> Premium oldi — sizga <b>+${n.days} kun Premium</b> qo‘shildi va 7 kunlik <b>−30% chegirma</b> ochildi! Rahmat 🤝\n\nYana taklif qilish: /dost`,
      referee: `🎁 Do‘stingiz taklifi bilan kelganingiz uchun sizga ham <b>+${n.days} kun</b> bonus Premium qo‘shildi!`,
    };
  }
  return {
    referrer: n.status === "accrued"
      ? `💰 <b>${who}</b> to‘lov qildi — hamkorlik mukofoti <b>${fmtSum(n.amount_uzs)}</b> hisoblandi (to‘lov navbatida).`
      : `💰 <b>${who}</b> to‘lov qildi — sizga <b>+${n.days} kun Premium</b> (20% hamkorlik mukofoti).`,
    referee: null,
  };
}

/** Ulashish kartochkalari — lib/share-cards.ts (Mini App shareMessage bilan umumiy) */
export { SHARE_CARDS };

export async function handleInlineShare(q: NonNullable<Update["inline_query"]>, d: BotDeps) {
  const info = await d.referralInfo(q.from.id);
  if (!info.linked) {
    await d.api.call("answerInlineQuery", {
      inline_query_id: q.id, results: [], cache_time: 0, is_personal: true,
      button: { text: "Avval botda ro‘yxatdan o‘ting", start_parameter: "dost" },
    });
    return;
  }
  const link = refLink(d.botUsername, info.code);
  const card = await d.contestCard(q.from.id).catch(() => null);
  // «dost» so'rovi (Mini App zaxira yo'li: switchInlineQuery("dost")) — referal kartochkasi birinchi
  const wantsReferral = /^dost\b/i.test(q.query.trim());
  await d.api.call("answerInlineQuery", {
    inline_query_id: q.id,
    cache_time: 0,
    is_personal: true,
    results: [
      ...(wantsReferral ? [referralResult(d.siteUrl, link)] : []),
      ...(card ? [contestResult(card, d.siteUrl, link)] : []),
      ...SHARE_CARDS.map((c) => shareCardResult(c, d.siteUrl, link)),
    ],
  });
}
