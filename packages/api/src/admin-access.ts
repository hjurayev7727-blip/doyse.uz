// Cloudflare Access JWT tekshiruvi — DOYSE Worker (apps/api/src/admingw.mjs) va A+ ichki route'i (apps/aplus/src/app/api/admin) uchun bitta kod.
// WebCrypto (Worker va Node 24 da bir xil). Zod yo'q — Worker to'plamiga kiradi.
type Jwk = { kid?: string; kty?: string; n?: string; e?: string };
export type AccessEnv = { CF_ACCESS_TEAM_DOMAIN?: string; CF_ACCESS_AUD_ADMIN?: string; ADMIN_EMAILS?: string; SAYT_ADMINS?: string };

const b64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const json64 = (s: string) => JSON.parse(new TextDecoder().decode(b64u(s)));
export const adminIds = (s?: string) => new Set(String(s || "").split(/[\s,]+/).filter(Boolean).map(Number).filter((n) => Number.isSafeInteger(n) && n > 0));

let JW: { team: string; keys: Jwk[]; at: number } | null = null;   // izolyat xotirasida 1 soat
const kidOf = (tok?: string | null) => { try { return json64(String(tok || "").split(".")[0]!).kid as string | undefined; } catch { return undefined; } };
// tok berilsa va uning kid'i keshda bo'lmasa (Access kalitni almashtirgan) — kesh qayta yuklanadi; begona kid bilan sertifikat so'rovini to'ldirib yubormaslik uchun ko'pi bilan daqiqada bir marta
export async function accessKeys(team: string, tok?: string | null): Promise<Jwk[]> {
  const now = Date.now(), kid = tok ? kidOf(tok) : undefined;
  const fresh = JW?.team === team && now - JW.at < 3600e3;
  const unknown = fresh && kid !== undefined && !JW!.keys.some((k) => k.kid === kid) && now - JW!.at > 60e3;
  if (fresh && !unknown) return JW!.keys;
  const r = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!r.ok) throw new Error("access_certs");
  JW = { team, keys: ((await r.json()) as { keys?: Jwk[] }).keys || [], at: now };
  return JW.keys;
}

// To'g'ri bo'lsa — payload, aks holda null (imzo RS256, iss, aud, muddat, email)
export async function verifyAccess(tok: string | null | undefined, team?: string, aud?: string, keys: Jwk[] = [], t = Math.floor(Date.now() / 1000)): Promise<{ email: string } | null> {
  const p = String(tok || "").split(".");
  if (p.length !== 3 || !team || !aud) return null;
  let h, pl;
  try { h = json64(p[0]!); pl = json64(p[1]!); } catch { return null; }
  const k = h.alg === "RS256" && keys.find((x) => x.kid === h.kid);
  if (!k) return null;
  const key = await crypto.subtle.importKey("jwk", { kty: k.kty, n: k.n, e: k.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(p[2]!), new TextEncoder().encode(`${p[0]}.${p[1]}`)))) return null;
  const auds = Array.isArray(pl.aud) ? pl.aud : [pl.aud];
  if (pl.iss !== `https://${team}` || !auds.includes(aud) || !(pl.exp > t) || typeof pl.email !== "string") return null;
  return pl;
}

// email → Telegram ID, faqat SAYT_ADMINS dagilar
export function adminOf(env: AccessEnv, email?: string | null): { email: string; tg: number } | null {
  const allowed = adminIds(env.SAYT_ADMINS), e = String(email || "").toLowerCase();
  for (const pair of String(env.ADMIN_EMAILS || "").split(/[\s,]+/)) {
    const i = pair.lastIndexOf("="), tg = Number(pair.slice(i + 1));
    if (i > 0 && pair.slice(0, i).toLowerCase() === e && allowed.has(tg)) return { email: e, tg };
  }
  return null;
}

// So'rovdagi Access JWT dan admin (kalitlar Access'dan, testda tashqaridan)
export async function accessAdmin(jwt: string | null | undefined, env: AccessEnv, keys?: Jwk[]) {
  const pl = await verifyAccess(jwt, env.CF_ACCESS_TEAM_DOMAIN, env.CF_ACCESS_AUD_ADMIN, keys ?? (await accessKeys(env.CF_ACCESS_TEAM_DOMAIN || "", jwt).catch(() => [])));
  return pl && adminOf(env, pl.email);
}
