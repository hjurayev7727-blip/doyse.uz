// Lid kartasi (admin panel va /dev/lidlar namunasi): xulosa, harorat, tahrirlanadigan qoralama, «Yuborish» / «Rad etish»
import { LEAD_CTA, TEMP_LABEL, type LeadCta, type LeadTemp } from "@/lib/lead";
import { RecordCard } from "../_ui/blocks";

export type LeadRow = {
  id: number; created_at: string; name: string; channel: "bot" | "app"; question: string; summary: string; temp: LeadTemp; reason: string;
  draft: string; cta: LeadCta; status: "pending" | "sent" | "edited" | "rejected"; sent_text: string | null;
};

const STATUS = { pending: { label: "Kutmoqda", tone: "wait" }, sent: { label: "Yuborildi", tone: "ok" }, edited: { label: "Tahrirlab yuborildi", tone: "ok" }, rejected: { label: "Rad etildi", tone: "no" } } as const;
const TEMP_TONE: Record<LeadTemp, string> = { hot: "bg-no-soft text-no", warm: "bg-amber-soft text-amber", cold: "bg-cyan-soft text-navy dark:text-cyan" };
const fmt = (s: string) => new Date(s).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export function LeadCard({ lead, action }: { lead: LeadRow; action: (form: FormData) => Promise<void> }) {
  const cta = LEAD_CTA[lead.cta];
  const pending = lead.status === "pending";
  return (
    <RecordCard
      title={<><span className={`mr-2 rounded-full px-2 py-0.5 text-[11.5px] font-extrabold ${TEMP_TONE[lead.temp]}`}>{TEMP_LABEL[lead.temp]}</span>{lead.name || "—"}</>}
      sub={`#${lead.id} · ${fmt(lead.created_at)} · ${lead.channel === "bot" ? "bot" : "Mini App"}`}
      status={STATUS[lead.status]}
    >
      <p className="text-sm"><b>Savol:</b> <span className="whitespace-pre-wrap break-words">{lead.question}</span></p>
      <p className="rounded-xl bg-bg px-3 py-2 text-sm"><b>🤖 Xulosa:</b> {lead.summary}<small className="mt-0.5 block text-mute">{lead.reason}</small></p>
      {pending ? (
        <form action={action} className="space-y-2">
          <input type="hidden" name="id" value={lead.id} />
          <label className="block text-xs font-bold text-mute" htmlFor={`d${lead.id}`}>Javob qoralamasi — tahrirlash mumkin{cta ? ` · tagida «${cta.text}» tugmasi` : ""}</label>
          <textarea id={`d${lead.id}`} name="text" defaultValue={lead.draft} rows={4} maxLength={3500} className="w-full rounded-xl border-2 border-line bg-card px-3 py-2.5 text-sm" />
          <div className="flex flex-wrap gap-2">
            <button name="do" value="send" className="btn-primary px-4! py-2! text-sm!">✅ Tasdiqlash va yuborish</button>
            <button name="do" value="reject" className="btn-ghost px-4! py-2! text-sm!">✖ Rad etish</button>
          </div>
        </form>
      ) : (
        lead.sent_text && <p className="rounded-xl bg-ok-soft px-3 py-2 text-sm"><b>🎧 Yuborilgan:</b> <span className="whitespace-pre-wrap">{lead.sent_text}</span></p>
      )}
    </RecordCard>
  );
}
