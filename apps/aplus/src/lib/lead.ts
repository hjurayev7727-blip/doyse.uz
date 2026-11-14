// Lid oqimi (@mabrurdev retsepti, 10.10): operatorga kelgan so'rov → AI xulosa → issiq/iliq/sovuq → javob qoralamasi →
// inson (admin yoki «support» huquqli xodim) tasdiqlaydi → shundan keyingina foydalanuvchiga yuboriladi. AI hech narsani o'zi yubormaydi.
// Sof funksiyalar: klient tashqaridan beriladi (testlarda soxta).
import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { parseStructured, type AiFail, type AiOk } from "@/lib/ai";
import { esc, type InlineButton } from "@/lib/bot/api";
import { formatHistory, knowledgeText, SUPPORT_SYSTEM, type SupportKnowledge, type SupportTurn } from "@/lib/support";

export const LEAD_TEMPS = ["hot", "warm", "cold"] as const;
export type LeadTemp = (typeof LEAD_TEMPS)[number];
export const TEMP_LABEL: Record<LeadTemp, string> = { hot: "🔥 Issiq", warm: "🌤 Iliq", cold: "❄️ Sovuq" };

/** Javob tagidagi tugma: faqat Mini App sahifasi (web_app) — sayt URL emas */
export const LEAD_CTA = { none: null, premium: { text: "💎 Premium", path: "/app/premium" }, dars: { text: "👥 Dars", path: "/app/dars" } } as const;
export type LeadCta = keyof typeof LEAD_CTA;

export const LeadTriageSchema = z.object({
  summary: z.string().min(1).max(300),
  temp: z.enum(LEAD_TEMPS),
  reason: z.string().min(1).max(200),
  draft: z.string().min(1).max(1200),
  cta: z.enum(["none", "premium", "dars"]),
});
export type LeadTriage = z.infer<typeof LeadTriageSchema>;

export const LEAD_SYSTEM = [
  SUPPORT_SYSTEM,
  "",
  "QO‘SHIMCHA VAZIFA — siz endi operator uchun lid kartasini tayyorlaysiz (foydalanuvchiga hech narsa to‘g‘ridan ketmaydi, javobni operator tasdiqlaydi):",
  "- summary: operator uchun 1–2 gaplik xulosa — kim, nima istaydi, nima to‘siq bo‘lyapti.",
  "- temp: hot — hozir to‘lashga yoki Dars/Premiumga yozilishga tayyor (narx, to‘lov usuli, «qanday yozilaman», to‘lagan-u tushmagan); warm — qiziqyapti, lekin savollari bor yoki taqqoslayapti; cold — umumiy savol, shikoyat, mavzudan tashqari yoki spam.",
  "- reason: temp nima uchun shunday (bitta qisqa gap).",
  "- draft: operator nomidan foydalanuvchiga tayyor javob — samimiy, 1–5 gap, faqat bilim bazasidagi fakt va narxlar, keyingi aniq qadam bilan. Pul qaytarish, Premium berish yoki chekni tasdiqlashni va’da qilmang — «tekshirib, shu yerga yozaman» deng.",
  "- cta: javob tagiga qo‘yiladigan ilova tugmasi — premium, dars yoki none.",
].join("\n");

const tag = (name: string, text: string) => `<${name}>\n${text.replace(/<\/?[a-z_]+>/gi, "")}\n</${name}>`;

/** Bitta lid: xulosa, harorat, javob qoralamasi */
export async function leadTriage(
  client: Anthropic,
  input: { question: string; history: SupportTurn[]; knowledge: SupportKnowledge; facts?: string },
): Promise<AiOk<LeadTriage> | AiFail> {
  const history = formatHistory(input.history);
  const r = await parseStructured(client, {
    system: LEAD_SYSTEM,
    user: [
      tag("bilim_bazasi", knowledgeText(input.knowledge)),
      input.facts ? tag("foydalanuvchi_haqida", input.facts) : "",
      history ? tag("suhbat", history) : "",
      tag("savol", input.question.trim().slice(0, 2500)),
      "JSON qaytaring: {summary, temp, reason, draft, cta}.",
    ].filter(Boolean).join("\n"),
    schema: LeadTriageSchema,
    effort: "low",
    maxTokens: 3000,
  });
  if (!r.ok) return r;
  return { ...r, data: { ...r.data, summary: r.data.summary.trim(), draft: r.data.draft.trim() } };
}

export type LeadCard = { id: number; name: string; username?: string | null; telegramId?: number | null; channel: "bot" | "app"; question: string } & LeadTriage;

/** Admin chatidagi lid kartasi. Reply qilinsa — o'z matni ketadi (eski operatorReply yo'li) */
export function leadCardHtml(l: LeadCard): string {
  const cta = LEAD_CTA[l.cta];
  return [
    `${TEMP_LABEL[l.temp]} <b>Lid #${l.id}</b> · ${l.channel === "bot" ? "bot" : "Mini App"}`,
    `${esc(l.name || "—")}${l.username ? ` (@${esc(l.username)})` : ""}${l.telegramId ? ` · ID <code>${l.telegramId}</code>` : ""}`,
    "",
    `<b>Savol:</b> ${esc(l.question.slice(0, 1500))}`,
    `<b>Xulosa:</b> ${esc(l.summary)}`,
    `<i>${esc(l.reason)}</i>`,
    "",
    `<b>Javob qoralamasi</b>${cta ? ` (+ «${cta.text}» tugmasi)` : ""}:`,
    `<blockquote>${esc(l.draft)}</blockquote>`,
    "",
    "<i>✅ — qoralamani yuborish · o‘zgartirish uchun shu xabarga reply qilib o‘z matningizni yozing.</i>",
  ].join("\n");
}

export const leadKb = (id: number): InlineButton[][] => [[
  { text: "✅ Yuborish", callback_data: `ld:ok:${id}` },
  { text: "✖ Rad etish", callback_data: `ld:no:${id}` },
]];

/** Foydalanuvchiga ketadigan tugma (faqat web_app) */
export function leadCtaKb(cta: LeadCta, appUrl: (path: string) => string): InlineButton[][] | undefined {
  const c = LEAD_CTA[cta];
  return c ? [[{ text: c.text, web_app: { url: appUrl(c.path) } }]] : undefined;
}
