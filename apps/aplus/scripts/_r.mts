import { createClient } from "@supabase/supabase-js";
process.loadEnvFile(".env.local");
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
const since = `${today}T00:00:00+05:00`;
const c = async (q: any) => (await q).count ?? 0;
const { data: pays } = await s.from("payments").select("id,status,provider,amount_uzs,created_at,group_request_id,plan_code").gt("created_at", since).order("id");
console.log("now", new Date().toISOString(), "| today payments:", JSON.stringify(pays));
const { data: gr } = await s.from("group_requests").select("id,status,option_code,created_at").gt("created_at", since); console.log("group requests today:", JSON.stringify(gr));
console.log("new users:", await c(s.from("profiles").select("id", { count: "exact", head: true }).gt("created_at", since)),
  "| onboarded:", await c(s.from("profiles").select("id", { count: "exact", head: true }).gt("created_at", since).not("onboarded_at", "is", null)),
  "| diag done (new):", await c(s.from("profiles").select("id", { count: "exact", head: true }).gt("created_at", since).not("diagnostic_at", "is", null)),
  "| cyrillic:", await c(s.from("profiles").select("id", { count: "exact", head: true }).eq("script", "cyrillic")),
  "| phones saved:", await c(s.from("profiles").select("id", { count: "exact", head: true }).not("phone", "is", null)));
const att = async (f: any) => c(f(s.from("attempts").select("id", { count: "exact", head: true }).gt("started_at", since)));
console.log("attempts:", await att((q: any) => q), "| daily:", await att((q: any) => q.eq("mode", "daily")), "| mock:", await att((q: any) => q.eq("mode", "mock")),
  "| blitz:", await att((q: any) => q.eq("label", "blitz")), "| smart:", await att((q: any) => q.eq("label", "smart")), "| diagnostic:", await att((q: any) => q.eq("label", "diagnostic")));
const logs: any[] = []; for (let f = 0; ; f += 1000) { const { data } = await s.from("client_logs").select("kind,url,message,extra,user_id,created_at").gt("created_at", since).range(f, f + 999); logs.push(...(data ?? [])); if (!data || data.length < 1000) break; }
const users = new Set(logs.filter(r => r.kind === "tg-hydrated").map(r => r.user_id));
const links = logs.filter(r => r.kind === "tg-click" && r.extra?.tag === "A" && typeof r.message === "string" && r.message.startsWith("/"));
const stuck = links.filter(r => !r.extra.moved && r.message.split(/[?#]/)[0] !== String(r.extra.before).split("?")[0]);
const errs = logs.filter(r => r.kind === "error" || r.kind === "rejection"); const g: Record<string, number> = {}; for (const e of errs) { const k = (e.message ?? "").replace(/@.*/, "").slice(0, 70); g[k] = (g[k] ?? 0) + 1; }
console.log("miniapp users:", users.size, "| link clicks:", links.length, "stuck:", stuck.length, "stuck users:", new Set(stuck.map(r => r.user_id)).size, "| errors:", JSON.stringify(g));
const { data: asg } = await s.from("assignments").select("id,title,kind,due_at").gt("created_at", since); console.log("assignments opened today:", JSON.stringify(asg?.map(a => a.kind + ":" + a.title.slice(0, 40))));
const { data: done } = await s.from("attempts").select("assignment_id, finished_at").in("assignment_id", (asg ?? []).map(a => a.id)); console.log("assignment attempts:", done?.length, "finished:", done?.filter(d => d.finished_at).length);
