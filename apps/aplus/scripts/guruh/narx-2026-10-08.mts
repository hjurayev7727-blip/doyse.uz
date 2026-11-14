// 08.10 qaror: FAQAT A+ 1-guruh — 149 000 (chizilgan 350 000) 8-noyabrgacha, imtihongacha 299 000 (chizilgan 900 000) 23-dekabrgacha;
// to'lov kuni har oyning 8-si; a'zolar muddati 08.10 (Toshkent kun oxiri) — 12.10 dan qizil
import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const options = [
  { code: "oy", title: "1 oy (8-noyabrgacha)", price_uzs: 149000, months: 1, list_price_uzs: 350000 },
  { code: "imtihon", title: "Imtihongacha (23-dekabrgacha)", price_uzs: 299000, months: 3, list_price_uzs: 900000, until: "2026-12-23" },
];
const g = await db.from("groups").update({ options, billing_day: 8 }).eq("id", 1).select("id, options, billing_day");
console.log(g.error ?? g.data);
const m = await db.from("group_members").update({ paid_until: "2026-10-08T18:59:59Z" }).eq("group_id", 1).select("user_id, paid_until");
console.log(m.error ?? `${m.data?.length} a'zo → ${m.data?.[0]?.paid_until}`);
