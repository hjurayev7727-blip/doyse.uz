// Musobaqa natijasi kartochkasi (PNG, 1080×1080): bot har bir ishtirokchiga yuboradi va inline ulashishda ishlatiladi.
// /karta/<attempt_id>.png — urinish id'si taxmin qilib bo'lmaydigan uuid; faqat yakunlangan musobaqa uchun.
import { ImageResponse } from "next/og";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { cardName } from "@/lib/contest-card";

type Entry = { contest_id: number; user_id: string; rank: number | null; correct: number | null; attempt_id: string };

const fontCache = new Map<string, ArrayBuffer>();
async function googleFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  const key = `${family}:${weight}:${text}`;
  if (fontCache.has(key)) return fontCache.get(key)!;
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}&text=${encodeURIComponent(text)}`)).text();
    const url = /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/.exec(css)?.[1];
    if (!url) return null;
    const data = await (await fetch(url)).arrayBuffer();
    fontCache.set(key, data);
    return data;
  } catch {
    return null;
  }
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const attempt = id.replace(/\.png$/, "");
  if (!/^[0-9a-f-]{36}$/i.test(attempt)) return new Response("not found", { status: 404 });

  const admin = createSupabaseAdmin();
  const { data: e } = await admin.from("contest_entries").select("contest_id, user_id, rank, correct, attempt_id").eq("attempt_id", attempt).maybeSingle<Entry>();
  if (!e || e.rank === null) return new Response("not found", { status: 404 });
  const [{ data: c }, { data: p }, { data: a }, { count }] = await Promise.all([
    admin.from("contests").select("title, starts_at, finalized").eq("id", e.contest_id).maybeSingle<{ title: string; starts_at: string; finalized: boolean }>(),
    admin.from("profiles").select("full_name").eq("id", e.user_id).maybeSingle<{ full_name: string | null }>(),
    admin.from("attempts").select("question_ids").eq("id", attempt).maybeSingle<{ question_ids: number[] }>(),
    admin.from("contest_entries").select("*", { count: "exact", head: true }).eq("contest_id", e.contest_id).not("rank", "is", null),
  ]);
  if (!c?.finalized) return new Response("not found", { status: 404 });

  const name = cardName(p?.full_name);
  const total = a?.question_ids.length ?? 45;
  const participants = count ?? 0;
  const date = new Date(c.starts_at).toLocaleDateString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long" });
  const rank = e.rank;
  const medal = rank <= 3 ? ["#e2c15a", "#dcdbd7", "#e6c2a0"][rank - 1] : "#e2c15a";
  const title = c.title.toUpperCase();

  const sansText = `A+ Huquq ${title} ${date} ${name} ${participants} ishtirokchi orasida ${e.correct ?? 0} / ${total} to'g'ri javob HUQUQ MUSOBAQASI O'RIN Sen ham sinab ko'r @aplushuquq_bot 0123456789—·`;
  const serifText = `${rank} A+`;
  const [sans, sansBold, serif] = await Promise.all([googleFont("Inter", 500, sansText), googleFont("Inter", 800, sansText), googleFont("Playfair Display", 800, serifText)]);
  const fonts = [
    ...(sans ? [{ name: "Inter", data: sans, weight: 500 as const, style: "normal" as const }] : []),
    ...(sansBold ? [{ name: "Inter", data: sansBold, weight: 800 as const, style: "normal" as const }] : []),
    ...(serif ? [{ name: "Playfair", data: serif, weight: 800 as const, style: "normal" as const }] : []),
  ];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "linear-gradient(160deg, #201f1c 0%, #2f2d29 55%, #413f39 100%)", color: "#fff", fontFamily: "Inter", position: "relative" }}>
        <div style={{ position: "absolute", top: -220, right: -220, width: 640, height: 640, borderRadius: 640, background: "radial-gradient(circle, rgba(226,193,90,.28), rgba(226,193,90,0) 70%)", display: "flex" }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "64px 72px 0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 64, height: 64, borderRadius: 16, background: "#c9a227", color: "#201f1c", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Playfair", fontSize: 30, fontWeight: 800 }}>A+</div>
            <div style={{ fontSize: 34, fontWeight: 800 }}>A+ Huquq</div>
          </div>
          <div style={{ fontSize: 26, color: "#c7c5bf", fontWeight: 500 }}>{date}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 70 }}>
          <div style={{ fontSize: 26, letterSpacing: 6, color: "#e2c15a", fontWeight: 800 }}>HUQUQ MUSOBAQASI</div>
          <div style={{ fontSize: 44, fontWeight: 800, marginTop: 14, textAlign: "center", maxWidth: 900 }}>{title}</div>
          <div style={{ marginTop: 46, width: 300, height: 300, borderRadius: 300, border: `10px solid ${medal}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,.05)" }}>
            <div style={{ fontFamily: "Playfair", fontSize: rank < 10 ? 150 : 120, fontWeight: 800, color: medal, lineHeight: 1 }}>{String(rank)}</div>
            <div style={{ fontSize: 30, letterSpacing: 8, fontWeight: 800, color: medal, marginTop: 6 }}>{"O'RIN"}</div>
          </div>
          <div style={{ fontSize: 30, color: "#dfddda", marginTop: 26, fontWeight: 500 }}>{`${participants} ishtirokchi orasida`}</div>
          <div style={{ fontSize: 50, fontWeight: 800, marginTop: 36, textAlign: "center", maxWidth: 940 }}>{name}</div>
          <div style={{ display: "flex", marginTop: 18, padding: "14px 34px", borderRadius: 999, background: "rgba(226,193,90,.16)", fontSize: 32, fontWeight: 800, color: "#f7eed2" }}>
            {`${e.correct ?? 0} / ${total} to'g'ri javob`}
          </div>
        </div>

        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 110, background: "#c9a227", color: "#201f1c", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 72px", fontSize: 30, fontWeight: 800 }}>
          <div style={{ display: "flex" }}>{"Sen ham sinab ko'r"}</div>
          <div style={{ display: "flex" }}>@aplushuquq_bot</div>
        </div>
      </div>
    ),
    { width: 1080, height: 1080, fonts, headers: { "cache-control": "public, max-age=86400, immutable" } },
  );
}
