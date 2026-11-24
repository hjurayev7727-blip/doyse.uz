// D1 rejimida sessiya: imzolangan cookie (HMAC-SHA256, AUTH_SECRET). Supabase JWT o'rnida.
// Qiymat: base64url(JSON {sub, email, exp}) + "." + base64url(imzo). Web Crypto — Worker va Node da bir xil.
export const SESSION_COOKIE = "ap_s";
export const SESSION_TTL_SEC = 60 * 60 * 24 * 30;

const enc = new TextEncoder();
const b64u = (b: ArrayBuffer | Uint8Array) => Buffer.from(b instanceof Uint8Array ? b : new Uint8Array(b)).toString("base64url");

function secret(): string {
  const s = process.env.AUTH_SECRET ?? "";
  if (s.length < 32) throw new Error("AUTH_SECRET (32+ belgi) sozlanmagan — DB=d1 sessiyasi ishlamaydi");
  return s;
}
const key = async () => crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

export type Claims = { sub: string; email: string | null; exp: number };

export async function signSession(sub: string, email: string | null, now = Date.now()): Promise<string> {
  const body = b64u(enc.encode(JSON.stringify({ sub, email, exp: Math.floor(now / 1000) + SESSION_TTL_SEC })));
  return `${body}.${b64u(await crypto.subtle.sign("HMAC", await key(), enc.encode(body)))}`;
}

/** Imzo va muddat to'g'ri bo'lsa claims, aks holda null (doimiy vaqtli tekshiruv — crypto.subtle.verify) */
export async function verifySession(v: string | undefined | null, now = Date.now()): Promise<Claims | null> {
  if (!v || v.length > 2048) return null;
  const [body, sig] = v.split(".");
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await key(), Buffer.from(sig, "base64url"), enc.encode(body));
    if (!ok) return null;
    const c = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Claims;
    return typeof c.sub === "string" && typeof c.exp === "number" && c.exp * 1000 > now ? c : null;
  } catch {
    return null;
  }
}
