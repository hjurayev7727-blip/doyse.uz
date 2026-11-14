import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
const { data, error } = await s.from("profiles").select("created_at, onboarded_at, diagnostic_at").gt("created_at", "2026-10-06T19:00:00Z").order("created_at");
console.log(error?.message);
for (const p of data ?? []) console.log(p.created_at.slice(11, 16), p.onboarded_at ? "onb" : "---", p.diagnostic_at ? "diag" : "");
