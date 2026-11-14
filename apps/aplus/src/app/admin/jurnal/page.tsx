import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { PageHead } from "../_ui/blocks";

export const metadata: Metadata = { title: "Admin · Faollik jurnali" };

type Row = { id: number; action: string; target: string | null; detail: Record<string, unknown>; created_at: string; profiles: { full_name: string } | null };

const ACTION: Record<string, { label: string; tone: "ok" | "no" | "mute"; href?: (t: string) => string }> = {
  payment_approve: { label: "To‘lovni tasdiqladi", tone: "ok", href: (t) => `/admin/tolovlar?holat=paid&q=%23${t}` },
  payment_reject: { label: "To‘lovni rad etdi", tone: "no", href: (t) => `/admin/tolovlar?holat=rejected&q=%23${t}` },
  payment_fake: { label: "Chekni soxta deb belgiladi", tone: "no" },
  report_accept: { label: "Shikoyatni tasdiqladi (savol yashirildi)", tone: "ok" },
  report_reject: { label: "Shikoyatni rad etdi", tone: "mute" },
  role: { label: "Rolni o‘zgartirdi", tone: "mute" },
  premium_grant: { label: "Premium berdi", tone: "ok" },
  group_premium: { label: "Guruh Premium belgisini o‘zgartirdi", tone: "mute" },
  partner: { label: "Hamkor belgisini o‘zgartirdi", tone: "mute" },
  partner_payout: { label: "Hamkorga to‘lov qildi", tone: "ok" },
  broadcast_start: { label: "Ommaviy xabarni boshladi", tone: "mute" },
  broadcast_done: { label: "Ommaviy xabar yakunlandi", tone: "ok" },
  payment_refund: { label: "To‘lovni qaytardi", tone: "no" },
  premium_revoke: { label: "Premiumni olib qo‘ydi", tone: "no" },
  block: { label: "Blokladi", tone: "no" },
  unblock: { label: "Blokdan chiqardi", tone: "ok" },
  message: { label: "Shaxsiy xabar yozdi", tone: "mute" },
  perms: { label: "Huquqlarni o‘zgartirdi", tone: "mute" },
  group_create: { label: "Guruh ochdi", tone: "ok" },
  group_update: { label: "Guruhni tahrirladi", tone: "mute" },
  group_archive: { label: "Guruhni arxivladi", tone: "no" },
  group_unarchive: { label: "Guruhni arxivdan qaytardi", tone: "ok" },
  group_add: { label: "Guruhga qo‘shdi", tone: "ok" },
  group_remove: { label: "Guruhdan chiqardi", tone: "no" },
  group_move: { label: "Boshqa guruhga ko‘chirdi", tone: "mute" },
  group_message: { label: "Guruhga xabar yubordi", tone: "mute" },
  group_expired: { label: "Muddati tugagani uchun guruhdan chiqarildi (avtomatik)", tone: "no" },
  promo_create: { label: "Promo-kod yaratdi", tone: "ok" },
  promo_toggle: { label: "Promo-kod holatini o‘zgartirdi", tone: "mute" },
  promo_update: { label: "Promo-kodni tahrirladi", tone: "mute" },
  promo_delete: { label: "Promo-kodni o‘chirdi", tone: "no" },
  group_delete: { label: "Guruhni o‘chirdi", tone: "no" },
  broadcast_schedule: { label: "Ommaviy xabarni rejalashtirdi", tone: "mute" },
  broadcast_unschedule: { label: "Ommaviy xabar rejasini bekor qildi", tone: "mute" },
  broadcast_delete: { label: "Yuborilgan xabarni hammadan o‘chirdi", tone: "no" },
  broadcast_draft_delete: { label: "Xabar qoralamasini o‘chirdi", tone: "no" },
  plan_toggle: { label: "Tarifni yashirdi/ko‘rsatdi", tone: "mute" },
  plan_delete: { label: "Tarifni o‘chirdi", tone: "no" },
  course_prices: { label: "Dars narxlarini o‘zgartirdi", tone: "mute" },
  contest_update: { label: "Musobaqani tahrirladi", tone: "mute" },
  contest_end: { label: "Musobaqani muddatidan oldin yakunladi", tone: "no" },
  contest_delete: { label: "Musobaqani bekor qildi", tone: "no" },
  contest_prize: { label: "G‘olibga sovrin berdi", tone: "ok" },
  contest_copy: { label: "Musobaqa nusxasini ochdi", tone: "ok" },
  contest_question: { label: "Musobaqa savolini almashtirdi", tone: "mute" },
  report_reopen: { label: "Shikoyat qarorini bekor qildi", tone: "mute" },
  question_edit: { label: "Savolni tuzatdi", tone: "ok" },
  bot_texts: { label: "Bot matnlarini o‘zgartirdi", tone: "mute" },
};
const DETAIL: Record<string, string> = { group: "guruh", from: "qayerdan", to: "qayerga", kun: "kun", oy: "oy", perms: "huquqlar", share: "ulush", text: "matn", name: "nomi", teacher: "ustoz", code: "kod", days: "kun", pct: "%", at: "vaqt", via: "orqali", reason: "sabab", role: "rol", months: "oy", on: "yoqildi", segment: "kimga", total: "jami", sent: "yetdi", failed: "yetmadi" };
const fmt = (s: string) => new Date(s).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Adminlar harakati tarixi (oxirgi 100 ta) */
export default async function AdminLog() {
  await requireRole("admin");
  const { data } = await createSupabaseAdmin().from("admin_log")
    .select("id, action, target, detail, created_at, profiles!admin_log_actor_fkey(full_name)")
    .order("created_at", { ascending: false }).limit(100).returns<Row[]>();
  const tone = { ok: "bg-ok", no: "bg-no", mute: "bg-line" };

  return (
    <div className="space-y-4">
      <PageHead title="Faollik jurnali" sub="Kim, qachon, nimani qildi — oxirgi 100 ta harakat" />
      {!data?.length && <p className="card text-center text-sm text-mute">Hozircha bo‘sh — tasdiq va rad etishlar shu yerda ko‘rinadi.</p>}
      <ol className="card divide-y divide-line p-0!">
        {(data ?? []).map((r) => {
          const a = ACTION[r.action] ?? { label: r.action, tone: "mute" as const };
          const extra = Object.entries(r.detail ?? {}).map(([k, v]) => `${DETAIL[k] ?? k}: ${v === true ? "ha" : v === false ? "yo‘q" : String(v)}`).join(" · ");
          return (
            <li key={r.id} className="flex gap-3 px-4 py-3">
              <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${tone[a.tone]}`} />
              <span className="min-w-0 flex-1 text-sm">
                <b>{r.profiles?.full_name ?? "Tizim"}</b> {a.label.toLowerCase()}{" "}
                {r.target && (a.href ? <Link href={a.href(r.target)} className="font-bold text-navy dark:text-gold-text">#{r.target}</Link> : <span className="text-mute">#{r.target.slice(0, 8)}</span>)}
                {extra && <small className="block text-mute">{extra}</small>}
              </span>
              <time className="shrink-0 text-xs text-mute">{fmt(r.created_at)}</time>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
