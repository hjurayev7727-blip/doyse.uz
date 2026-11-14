import "server-only";
import { logAdmin } from "@/lib/admin-log";
import { esc, type InlineButton } from "@/lib/bot/api";
import { openApp } from "@/lib/bot/handler";
import { botApi } from "@/lib/bot/server";
import { COURSE_TG_CHAT } from "@/lib/course-tg";
import { env } from "@/lib/env";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/**
 * Dars oylik to'lov nazorati (2026-10-07, 8-poll):
 *  muddat — qo'shilgan kundan +1 oy (to'lov tasdiqlansa uzayadi);
 *  3 kun / 1 kun oldin va to'lov kuni — eslatma; 1–3 kun kechikish — har kuni ogohlantirish (darslar ochiq);
 *  4-kun — «qizil» + «Ustozga so'rov yuborish»; ustoz: muddat (3/7/14), bepul oy, chiqarish yoki javobsiz.
 *  Avtomatik chiqarish YO'Q. Test rejimida o'quvchi/ustozga ketadigan xabarlar faqat adminlarga boradi.
 */
import { GRACE_DAYS } from "@/lib/billing-const";
export { GRACE_DAYS };

type Row = {
  group_id: number; user_id: string; paid_until: string; notice_key: string | null; red_at: string | null; ext_requested_at: string | null;
  groups: { name: string; teacher_id: string; tg_chat_id: number | null } | null;
  profiles: { full_name: string; telegram_id: number | null; bot_enabled: boolean } | null;
};
const SELECT = "group_id, user_id, paid_until, notice_key, red_at, ext_requested_at, groups(name, teacher_id, tg_chat_id), profiles(full_name, telegram_id, bot_enabled)";

export async function billingTest(): Promise<boolean> {
  const { data } = await createSupabaseAdmin().from("app_settings").select("value").eq("key", "billing").maybeSingle<{ value: { test?: boolean } }>();
  return data?.value?.test !== false;
}

const tz = (t: number | string) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
/** Toshkent kunlarida farq: muddat sanasi − bugun (manfiy — kechikkan kunlar) */
export function daysUntil(paidUntil: string, now = Date.now()): number {
  return Math.round((Date.parse(tz(paidUntil)) - Date.parse(tz(now))) / 86400_000);
}
const dueText = (s: string) => new Date(s).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long" });

/** Xabar: real rejimda — egasiga; test rejimida — adminlarga «kimga ketardi» belgisi bilan */
async function deliver(test: boolean, to: { id: string; name: string; telegram_id: number | null; enabled?: boolean }, html: string, kb: InlineButton[][] = []) {
  const api = botApi();
  if (!api) return;
  const opts = kb.length ? { reply_markup: { inline_keyboard: kb } } : undefined;
  if (!test) {
    if (to.telegram_id && to.enabled !== false) await api.sendMessage(Number(to.telegram_id), html, opts).catch(() => {});
    return;
  }
  const { data: admins } = await createSupabaseAdmin().from("profiles").select("telegram_id").eq("role", "admin").not("telegram_id", "is", null).returns<{ telegram_id: number }[]>();
  for (const a of admins ?? []) await api.sendMessage(Number(a.telegram_id), `🧪 <i>TEST · ${esc(to.name)} ga ketardi:</i>\n\n${html}`, opts).catch(() => {});
}

/** Kunlik (06:00): eslatma → kechikish → qizil. Har bosqich bir marta (notice_key). */
export async function processBilling(): Promise<{ sent: number; red: number; test: boolean }> {
  const admin = createSupabaseAdmin();
  const test = await billingTest();
  const horizon = new Date(Date.now() + 4 * 86400_000).toISOString();
  const { data } = await admin.from("group_members").select(SELECT).lte("paid_until", horizon).returns<Row[]>();
  const site = env().NEXT_PUBLIC_SITE_URL;
  // Payme — asosiy usul (09.10): tugma va matnda tez yo'l sifatida
  const payme = data?.length ? await (await import("@/lib/payme")).paymeActive().catch(() => false) : false;
  const quick = payme ? "\n\n💳 <b>Payme orqali</b> — bir daqiqada, chek shart emas." : "";
  let sent = 0, red = 0;
  for (const m of data ?? []) {
    if (!m.groups || !m.profiles) continue;
    const d = daysUntil(m.paid_until);
    const stage = d >= 0 ? (d <= 3 ? `-${d}` : null) : -d <= GRACE_DAYS ? `+${-d}` : "red";
    if (!stage || (d === 2)) continue; // 2 kun qolganda eslatma yo'q (3, 1, 0)
    const key = `${tz(m.paid_until)}:${stage}`;
    if (m.notice_key === key) continue;
    const name = esc(m.profiles.full_name.split(" ")[0] || "do‘st");
    const g = esc(m.groups.name);
    const pay = openApp(site, payme ? "💳 Payme orqali to‘lash" : "💳 Kurs to‘lovi", "/app/dars?tolov=1");
    const to = { id: m.user_id, name: m.profiles.full_name, telegram_id: m.profiles.telegram_id, enabled: m.profiles.bot_enabled };
    let html: string, kb: InlineButton[][] = pay;
    if (d > 0) html = `📅 ${name}, «${g}» kurs to‘lovi <b>${d === 1 ? "ertaga" : `${d} kundan keyin`}</b> (${dueText(m.paid_until)}).\n\nOldindan to‘lab qo‘ysangiz, darslar uzilmaydi.${quick}`;
    else if (d === 0) html = `📅 ${name}, bugun «${g}» kurs to‘lovi kuni.\n\n${payme ? "💳 <b>Payme orqali</b> to‘lov — bir daqiqa, chek shart emas." : "To‘lov va chek — bir daqiqa."}`;
    else if (stage !== "red") html = `⚠️ ${name}, «${g}» kurs to‘lovi <b>${-d} kun kechikdi</b>.\n\n${GRACE_DAYS + d > 0 ? `To‘lash uchun yana <b>${GRACE_DAYS + d} kun</b> bor` : "<b>Bugun oxirgi kun</b>"} — darslar hozircha ochiq.${quick}`;
    else {
      if (m.red_at) continue;
      html = `🔴 ${name}, «${g}» kurs to‘lovi ${GRACE_DAYS} kundan ortiq kechikdi.\n\nTo‘lov qiling yoki muddat so‘rab <b>ustozga so‘rov yuboring</b>, aks holda guruhdan chetlashtirishga majbur bo‘laman.`;
      kb = [...pay, [{ text: "🙏 Ustozga so‘rov yuborish", callback_data: `xr:${m.group_id}:${m.user_id}` }]];
      await admin.from("group_members").update({ red_at: new Date().toISOString() }).eq("group_id", m.group_id).eq("user_id", m.user_id);
      red++;
    }
    await deliver(test, to, html, kb);
    await admin.from("group_members").update({ notice_key: key }).eq("group_id", m.group_id).eq("user_id", m.user_id);
    sent++;
  }
  return { sent, red, test };
}

/** O'quvchi «Ustozga so'rov yuborish»: ustozga qaror tugmalari bilan xabar */
export async function requestExtension(groupId: number, userId: string): Promise<string> {
  const admin = createSupabaseAdmin();
  const { data: m } = await admin.from("group_members").select(SELECT).eq("group_id", groupId).eq("user_id", userId).maybeSingle<Row>();
  if (!m?.groups || !m.profiles) return "Guruh a’zoligi topilmadi.";
  if (m.ext_requested_at) return "So‘rov allaqachon yuborilgan — ustoz javobini kuting.";
  await admin.from("group_members").update({ ext_requested_at: new Date().toISOString() }).eq("group_id", groupId).eq("user_id", userId);
  const { data: t } = await admin.from("profiles").select("full_name, telegram_id").eq("id", m.groups.teacher_id).maybeSingle<{ full_name: string; telegram_id: number | null }>();
  const late = -daysUntil(m.paid_until);
  const cb = (a: string) => `xd:${groupId}:${userId}:${a}`;
  await deliver(await billingTest(), { id: m.groups.teacher_id, name: t?.full_name ?? "Ustoz", telegram_id: t?.telegram_id ?? null },
    `🙏 <b>${esc(m.profiles.full_name)}</b> «${esc(m.groups.name)}» kurs to‘lovi bo‘yicha muddat so‘rayapti.\nTo‘lov ${late} kun kechikkan (${dueText(m.paid_until)} edi).\n\nQaror:`,
    [
      [{ text: "+3 kun", callback_data: cb("3") }, { text: "+7 kun", callback_data: cb("7") }, { text: "+14 kun", callback_data: cb("14") }],
      [{ text: "🎁 Shu oy bepul", callback_data: cb("free") }, { text: "🚫 Chiqarish", callback_data: cb("rm") }],
      [{ text: "Javobsiz qoldirish", callback_data: cb("no") }],
    ]);
  await logAdmin(userId, "billing_request", groupId);
  return "✅ So‘rov ustozga yuborildi. Javobi shu yerga keladi.";
}

/** Ustoz qarori: muddat / bepul oy / chiqarish / javobsiz. Test rejimida chiqarish bajarilmaydi. */
export async function decideExtension(actorId: string, groupId: number, userId: string, act: string): Promise<string> {
  const admin = createSupabaseAdmin();
  const test = await billingTest();
  const { data: m } = await admin.from("group_members").select(SELECT).eq("group_id", groupId).eq("user_id", userId).maybeSingle<Row>();
  if (!m?.groups || !m.profiles) return "A’zo topilmadi (allaqachon chiqarilgan bo‘lishi mumkin).";
  const to = { id: userId, name: m.profiles.full_name, telegram_id: m.profiles.telegram_id, enabled: m.profiles.bot_enabled };
  const g = esc(m.groups.name);
  if (act === "no") {
    await logAdmin(actorId, "billing_ignore", userId, { group: groupId });
    return "Javobsiz qoldirildi.";
  }
  if (act === "rm") {
    if (test) {
      await logAdmin(actorId, "billing_remove_test", userId, { group: groupId });
      return "🧪 Test rejimi: chiqarish bajarilmadi (real rejimda o‘quvchi guruhdan va Telegram guruhdan chiqariladi).";
    }
    await admin.from("group_members").delete().eq("group_id", groupId).eq("user_id", userId);
    const api = botApi();
    if (api && m.profiles.telegram_id) {
      const chat = m.groups.tg_chat_id ?? COURSE_TG_CHAT;
      await api.call("banChatMember", { chat_id: chat, user_id: Number(m.profiles.telegram_id), until_date: Math.floor(Date.now() / 1000) + 60 }).catch(() => {});
      await api.call("unbanChatMember", { chat_id: chat, user_id: Number(m.profiles.telegram_id), only_if_banned: true }).catch(() => {});
    }
    await deliver(false, to, `«${g}» kurs to‘lovi qilinmagani uchun guruhdan chetlashtirildingiz. To‘lov qilsangiz — qayta qo‘shilasiz.`, openApp(env().NEXT_PUBLIC_SITE_URL, "📚 Dars", "/app/dars"));
    await logAdmin(actorId, "group_remove", userId, { group: groupId, reason: "to‘lov" });
    return `🚫 ${esc(m.profiles.full_name)} guruhdan chiqarildi.`;
  }
  const days = act === "free" ? null : Number(act);
  if (days !== null && ![3, 7, 14].includes(days)) return "Noma’lum amal.";
  const until = act === "free" ? new Date(Date.parse(m.paid_until) + 30 * 86400_000) : new Date(Date.parse(m.paid_until) + days! * 86400_000);
  await admin.from("group_members").update({ paid_until: until.toISOString(), red_at: null, ext_requested_at: null, notice_key: null }).eq("group_id", groupId).eq("user_id", userId);
  await deliver(test, to, act === "free"
    ? `🎁 Ustoz «${g}» kursining shu oyini siz uchun <b>bepul</b> qildi. Keyingi to‘lov: ${dueText(until.toISOString())}.`
    : `✅ Ustoz «${g}» kurs to‘lovi uchun <b>+${days} kun</b> muddat berdi — ${dueText(until.toISOString())} gacha.`);
  await logAdmin(actorId, "billing_extend", userId, { group: groupId, kun: act === "free" ? "bepul oy" : days });
  return act === "free" ? `🎁 Shu oy bepul — ${dueText(until.toISOString())} gacha.` : `✅ +${days} kun berildi — ${dueText(until.toISOString())} gacha.`;
}

/** Bot tugmalari: xr (o'quvchi so'rovi), xd (ustoz qarori) — kim bosayotgani tekshiriladi */
export async function billingCallback(fromTgId: number, data: string): Promise<string> {
  const admin = createSupabaseAdmin();
  const { data: who } = await admin.from("profiles").select("id, role, perms").eq("telegram_id", fromTgId).maybeSingle<{ id: string; role: string; perms: string[] }>();
  if (!who) return "Avval ilovaga kiring.";
  const [kind, g, u, act] = data.split(":");
  const groupId = Number(g);
  if (!Number.isInteger(groupId) || !/^[0-9a-f-]{36}$/.test(u ?? "")) return "Noto‘g‘ri tugma.";
  const test = await billingTest();
  if (kind === "xr") {
    if (who.id !== u && !(test && who.role === "admin")) return "Bu tugma sizga tegishli emas.";
    return requestExtension(groupId, u);
  }
  const { data: grp } = await admin.from("groups").select("teacher_id").eq("id", groupId).maybeSingle<{ teacher_id: string }>();
  const allowed = who.role === "admin" || (who.perms ?? []).includes("groups") || grp?.teacher_id === who.id;
  if (!allowed) return "Faqat guruh ustozi qaror qiladi.";
  return decideExtension(who.id, groupId, u, act ?? "no");
}
