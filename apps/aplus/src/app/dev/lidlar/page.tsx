// Faqat ishlab chiqish uchun: lid oqimi namunasi (soxta ma'lumot, hech kimga yuborilmaydi). Admin: /admin/lidlar; bot: lid kartasi admin chatida
import { notFound } from "next/navigation";
import { LeadCard, type LeadRow } from "@/app/admin/lidlar/lead-card";
import { PageHead } from "@/app/admin/_ui/blocks";
import { leadCardHtml } from "@/lib/lead";
import { devDecide } from "./actions";

const now = Date.now();
const SAMPLE: LeadRow[] = [
  {
    id: 41, created_at: new Date(now - 6 * 60_000).toISOString(), name: "Dilnoza Karimova", channel: "bot", status: "pending", sent_text: null,
    question: "Assalomu alaykum, MAGIC guruhiga yozilmoqchiman. 149 mingni Payme orqali to‘lasam bo‘ladimi va bugun kirsam darslar boshidan bo‘ladimi?",
    summary: "MAGIC guruhiga yozilishga tayyor; to‘lov usuli (Payme) va boshlanish sanasini so‘rayapti.", temp: "hot",
    reason: "Narx va to‘lov usulini aniq so‘rayapti — hozir to‘lashga tayyor.", cta: "dars",
    draft: "Va alaykum assalom, Dilnoza! Ha, Payme orqali to‘lash mumkin — Dars bo‘limida MAGIC guruhini tanlab, «Payme orqali to‘lash»ni bosing, bir daqiqada tayyor. Darslar boshidan boshlanadi, kirish darsi ham guruhda saqlangan. Pastdagi tugma orqali o‘ting 👇",
  },
  {
    id: 40, created_at: new Date(now - 40 * 60_000).toISOString(), name: "Sardor T.", channel: "app", status: "pending", sent_text: null,
    question: "Premium bilan Dars farqi nima? Ikkalasini olish shartmi?",
    summary: "Premium va Dars farqini taqqoslayapti, hali qaror qilmagan.", temp: "warm",
    reason: "Qiziqyapti, lekin taqqoslash bosqichida.", cta: "premium",
    draft: "Sardor, Premium — mustaqil tayyorgarlik: sinov variantlari, cheksiz mashq, xatolar ustida ishlash. Dars — ustoz bilan guruhda o‘qish, har kuni topshiriq va jonli quiz. Ikkalasi shart emas: o‘zingiz shug‘ullansangiz Premium yetadi, nazorat va ustoz kerak bo‘lsa — Dars.",
  },
  {
    id: 39, created_at: new Date(now - 3 * 3600_000).toISOString(), name: "TG 5512…", channel: "bot", status: "pending", sent_text: null,
    question: "jinoyat kodeksi 97-modda nima haqida",
    summary: "Huquq fanidan savol — yordam xizmati mavzusi emas.", temp: "cold",
    reason: "Platforma xizmati bo‘yicha emas, fan savoli.", cta: "none",
    draft: "Bu yordam xizmati — fan savollariga Tayyorlov bo‘limidagi mashq va savol ostidagi «AI tushuntirish» yordam beradi. U yerda shu mavzudagi savollarni ham topasiz.",
  },
];

export default async function DevLeads({ searchParams }: { searchParams: Promise<{ id?: string; do?: string; t?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const sp = await searchParams;
  const leads = SAMPLE.map((l) => (String(l.id) === sp.id
    ? { ...l, status: sp.do === "send" ? (sp.t && sp.t !== l.draft ? "edited" : "sent") : "rejected", sent_text: sp.do === "send" ? sp.t || l.draft : null } satisfies LeadRow
    : l));
  const tg = leadCardHtml({ ...SAMPLE[0], username: "dilnoza_k", telegramId: 551200001 });
  return (
    <main className="mx-auto max-w-2xl space-y-5 bg-bg px-4 pt-5 pb-20">
      <p className="rounded-xl bg-amber-soft px-4 py-2 text-xs font-semibold">NAMUNA · soxta ma’lumot · tugmalar hech kimga yubormaydi, bazaga yozmaydi</p>
      <PageHead title="Lidlar" sub="AI xulosa va javob qoralamasi. Foydalanuvchiga faqat siz tasdiqlagandan keyin ketadi." />
      <ul className="space-y-2.5">{leads.map((l) => <li key={l.id}><LeadCard lead={l} action={devDecide} /></li>)}</ul>
      <section className="space-y-2">
        <h2 className="text-sm font-extrabold">Admin chatidagi karta (Telegram)</h2>
        <div className="card space-y-2 p-4! text-sm">
          <div className="whitespace-pre-wrap break-words [&_blockquote]:border-l-2 [&_blockquote]:border-gold [&_blockquote]:pl-2" dangerouslySetInnerHTML={{ __html: tg }} />
          <div className="grid grid-cols-2 gap-1.5"><span className="btn-ghost py-1.5! text-center text-xs!">✅ Yuborish</span><span className="btn-ghost py-1.5! text-center text-xs!">✖ Rad etish</span></div>
        </div>
      </section>
    </main>
  );
}
