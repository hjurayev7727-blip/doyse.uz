// supabase.storage API ning A+ ishlatadigan qismi — Cloudflare R2 ustida (binding APLUS_FILES).
// Kalit = "<bucket>/<yo'l>" (receipts, materials, kitob — bitta R2 bucketda). Yo'llar bazada o'zgarmaydi.
// Imzolangan havola: /api/fayl?k=…&e=…&s=… (HMAC, AUTH_SECRET) — R2 binding'da presigned URL yo'q.
type R2Obj = { arrayBuffer(): Promise<ArrayBuffer>; httpMetadata?: { contentType?: string }; size: number };
export type R2Like = {
  head(key: string): Promise<unknown | null>;
  get(key: string): Promise<R2Obj | null>;
  put(key: string, body: ArrayBuffer | Uint8Array | string, o?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  delete(keys: string | string[]): Promise<void>;
};

const enc = new TextEncoder();
async function hmac(msg: string) {
  const s = process.env.AUTH_SECRET ?? "";
  if (s.length < 32) throw new Error("AUTH_SECRET (32+ belgi) sozlanmagan");
  const k = await crypto.subtle.importKey("raw", enc.encode(s), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return Buffer.from(await crypto.subtle.sign("HMAC", k, enc.encode(`fayl:${msg}`))).toString("base64url");
}

export async function signFileUrl(key: string, ttlSec: number, base = process.env.NEXT_PUBLIC_SITE_URL ?? "") {
  const e = Math.floor(Date.now() / 1000) + ttlSec;
  return `${base.replace(/\/$/, "")}/api/fayl?k=${encodeURIComponent(key)}&e=${e}&s=${await hmac(`${key}|${e}`)}`;
}

/** Havola to'g'rimi: imzo (doimiy vaqtli solishtirish) va muddat */
export async function verifyFileUrl(key: string, e: string, s: string, now = Date.now()): Promise<boolean> {
  if (!/^\d{1,12}$/.test(e) || Number(e) * 1000 < now || key.length > 1024) return false;
  const want = Buffer.from(await hmac(`${key}|${e}`));
  const got = Buffer.from(s);
  if (want.length !== got.length) return false;
  let d = 0;
  for (let i = 0; i < want.length; i++) d |= want[i] ^ got[i];
  return d === 0;
}

const err = (message: string, statusCode = "500") => ({ data: null, error: { message, statusCode } });

/**
 * Eski fayllar R2 ga ko'chirilmadi (egasi 25.11: «faqat bundan keyingi fayllar»): R2 da yo'q kalit
 * Supabase Storage'dan o'qiladi. Supabase yozishdan yopilgan, lekin o'qish uchun ochiq qoladi.
 */
export async function legacyFile(key: string): Promise<Response | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, k = process.env.SUPABASE_SECRET_KEY;
  if (!url || !k || key.includes("..")) return null;
  const r = await fetch(`${url.replace(/\/$/, "")}/storage/v1/object/${key.split("/").map(encodeURIComponent).join("/")}`, { headers: { authorization: `Bearer ${k}`, apikey: k } });
  return r.ok ? r : null;
}

export function d1Storage(r2: unknown) {
  const b = r2 as R2Like | undefined;
  return {
    from(bucket: string) {
      const key = (p: string) => `${bucket}/${p.replace(/^\/+/, "")}`;
      return {
        async upload(path: string, body: ArrayBuffer | Uint8Array | Buffer | Blob | string, o: { contentType?: string; upsert?: boolean } = {}) {
          if (!b) return err("APLUS_FILES (R2) binding yo'q");
          if (!o.upsert && (await b.head(key(path)))) return err("The resource already exists", "409");
          const data = body instanceof Blob ? await body.arrayBuffer() : body;
          await b.put(key(path), data as ArrayBuffer, { httpMetadata: { contentType: o.contentType } });
          return { data: { path, fullPath: key(path) }, error: null };
        },
        async remove(paths: string[]) {
          if (!b) return err("APLUS_FILES (R2) binding yo'q");
          await b.delete(paths.map(key));
          return { data: paths.map((name) => ({ name })), error: null };
        },
        async download(path: string) {
          if (!b) return err("APLUS_FILES (R2) binding yo'q");
          const o = await b.get(key(path));
          if (!o) {
            const l = await legacyFile(key(path));
            return l ? { data: await l.blob(), error: null } : err("Object not found", "404");
          }
          return { data: new Blob([await o.arrayBuffer()], { type: o.httpMetadata?.contentType ?? "application/octet-stream" }), error: null };
        },
        async createSignedUrl(path: string, ttl: number) {
          return { data: { signedUrl: await signFileUrl(key(path), ttl) }, error: null };
        },
        async createSignedUrls(paths: string[], ttl: number) {
          return { data: await Promise.all(paths.map(async (path) => ({ path, signedUrl: await signFileUrl(key(path), ttl), error: null }))), error: null };
        },
        getPublicUrl: (path: string) => ({ data: { publicUrl: "" , path } }),
      };
    },
  };
}
