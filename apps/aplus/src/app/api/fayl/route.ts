import { NextResponse, type NextRequest } from "next/server";
import { dbMode } from "@/lib/d1/mode";

/**
 * DB=d1: R2 dagi fayl imzolangan havola bilan (Supabase createSignedUrl o'rnida, src/lib/d1/storage.ts).
 * DB=supabase da ishlatilmaydi — 404.
 */
export async function GET(request: NextRequest) {
  if (dbMode() !== "d1") return new NextResponse(null, { status: 404 });
  const p = request.nextUrl.searchParams;
  const k = p.get("k") ?? "", e = p.get("e") ?? "", s = p.get("s") ?? "";
  const { verifyFileUrl } = await import("@/lib/d1/storage");
  if (!(await verifyFileUrl(k, e, s))) return new NextResponse("muddati o'tgan yoki noto'g'ri havola", { status: 403 });
  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const r2 = (getCloudflareContext().env as unknown as { APLUS_FILES?: { get(k: string): Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string }; size: number } | null> } }).APLUS_FILES;
  const o = r2 ? await r2.get(k) : null;
  if (!o) return new NextResponse(null, { status: 404 });
  return new NextResponse(o.body, {
    headers: {
      "content-type": o.httpMetadata?.contentType ?? "application/octet-stream",
      "content-length": String(o.size),
      "cache-control": "private, max-age=300",
      "x-content-type-options": "nosniff",
    },
  });
}
