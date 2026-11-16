// Faqat lokal ko'rinish (ADMIN_MOCK=1): telefon oynasidagi Mini App o'rnida namuna sahifa. Prodda 404.
import { useMock } from "@/lib/doyse.ts";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export async function GET(req: Request) {
  if (!useMock()) return new Response("yo'q", { status: 404 });
  const u = new URL(req.url), full = u.searchParams.get("full") === "1", name = esc(u.searchParams.get("name") ?? "Talaba");
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mini App (namuna)</title>
<body style="margin:0;font:0.9375rem system-ui;background:#fbf7ea;color:#14120a"><div style="background:${full ? "#14120a;color:#fff" : "#f5c400"};padding:8px 12px;font-weight:800;font-size:0.8125rem">${full ? "Admin: " + name + " nomidan · jurnalga yoziladi" : name + " ko‘zi bilan"}</div>
<div style="padding:20px"><h2 style="margin:0 0 8px">Salom, ${name}!</h2><p>Bu — lokal namuna. Haqiqiy panelda shu oynada Mini App (mini.doyse.uz) ochiladi.</p></div></body>`, { headers: { "content-type": "text/html; charset=utf-8" } });
}
