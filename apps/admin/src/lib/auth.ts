// Kirish tekshiruvi: Cloudflare Access JWT (Cf-Access-Jwt-Assertion) + adminlar ro'yxati.
// Bu fayl Next'ga bog'liq emas — unit testlar shu yerdagi funksiyalarni to'g'ridan-to'g'ri sinaydi.
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

export type Admin = { email: string; tg: number; dev: boolean };

export type AuthEnv = {
  CF_ACCESS_TEAM_DOMAIN?: string; // masalan: doyse.cloudflareaccess.com
  CF_ACCESS_AUD_ADMIN?: string; // Access ilovasining "Application Audience (AUD) Tag"
  ADMIN_EMAILS?: string; // "a@x.uz=1912830573,b@y.uz=123" — Access emaili → Telegram ID
  SAYT_ADMINS?: string; // "1912830573,123" — Worker'dagi bilan bir xil ro'yxat
  ADMIN_DEV?: string; // "1" — faqat `next dev` + localhost
  NODE_ENV?: string;
};

const ids = (s = "") => new Set(s.split(/[\s,]+/).filter(Boolean).map(Number).filter((n) => Number.isSafeInteger(n) && n > 0));

// Email → Telegram ID; SAYT_ADMINS da yo'q Telegram ID tashlab yuboriladi (ikki kalit ham kerak).
export function parseAdmins(adminEmails = "", saytAdmins = ""): Map<string, number> {
  const allowed = ids(saytAdmins);
  const out = new Map<string, number>();
  for (const pair of adminEmails.split(/[\s,]+/).filter(Boolean)) {
    const i = pair.lastIndexOf("=");
    const email = pair.slice(0, i).trim().toLowerCase();
    const tg = Number(pair.slice(i + 1));
    if (i > 0 && email.includes("@") && allowed.has(tg)) out.set(email, tg);
  }
  return out;
}

export function isLocalHost(host: string | null): boolean {
  if (!host) return false;
  const name = host.startsWith("[") ? host.slice(0, host.indexOf("]") + 1) : host.split(":")[0];
  return name === "localhost" || name === "127.0.0.1" || name === "[::1]";
}

const jwksCache = new Map<string, JWTVerifyGetKey>();
function remoteKeys(team: string): JWTVerifyGetKey {
  let k = jwksCache.get(team);
  if (!k) jwksCache.set(team, (k = createRemoteJWKSet(new URL(`https://${team}/cdn-cgi/access/certs`))));
  return k;
}

// Imzo, issuer, audience va muddat tekshiriladi; xato bo'lsa null (sababi tashqariga chiqmaydi).
export async function verifyAccessJwt(token: string, env: AuthEnv, keys?: JWTVerifyGetKey): Promise<string | null> {
  const team = env.CF_ACCESS_TEAM_DOMAIN?.trim();
  const aud = env.CF_ACCESS_AUD_ADMIN?.trim();
  if (!token || !team || !aud) return null;
  try {
    const { payload } = await jwtVerify(token, keys ?? remoteKeys(team), {
      issuer: `https://${team}`,
      audience: aud,
      algorithms: ["RS256"],
    });
    return typeof payload.email === "string" ? payload.email.toLowerCase() : null;
  } catch {
    return null;
  }
}

type HeaderGetter = { get(name: string): string | null };

export async function resolveAdmin(h: HeaderGetter, env: AuthEnv, keys?: JWTVerifyGetKey): Promise<Admin | null> {
  // Dev rejim: production build'da hech qachon; faqat localhost so'rovi (Next dev x-forwarded-host ni ham localhost qilib qo'yadi) va ADMIN_DEV=1.
  if (env.ADMIN_DEV === "1" && env.NODE_ENV !== "production" && isLocalHost(h.get("host")) && isLocalHost(h.get("x-forwarded-host") ?? h.get("host"))) {
    const tg = [...ids(env.SAYT_ADMINS)][0] ?? 1;
    return { email: "dev@localhost", tg, dev: true };
  }
  const email = await verifyAccessJwt(h.get("cf-access-jwt-assertion") ?? "", env, keys);
  if (!email) return null;
  const tg = parseAdmins(env.ADMIN_EMAILS, env.SAYT_ADMINS).get(email);
  return tg ? { email, tg, dev: false } : null;
}
