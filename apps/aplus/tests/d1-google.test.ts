// DB=d1: Google bilan kirish (src/lib/d1/google.ts) — state, id_token tekshiruvi, foydalanuvchi va sessiya.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { googleCheckState, googleExchange, googleProfile, googleSession, googleStart } from "../src/lib/d1/google";
import { verifySession } from "../src/lib/d1/session";
import type { Sql } from "../src/lib/d1/types";
import { createD1TestDb, sqliteSql } from "./helpers/sqlite";

const CID = "cid.apps.googleusercontent.com";
const tok = (p: Record<string, unknown>) => `h.${Buffer.from(JSON.stringify(p)).toString("base64url")}.s`;
const good = { aud: CID, iss: "https://accounts.google.com", exp: Math.floor(Date.now() / 1000) + 600, email: "Ali@Gmail.com", email_verified: true, name: "Ali", picture: "https://p/a.jpg" };
let sql: Sql;

beforeAll(() => {
  vi.stubEnv("AUTH_SECRET", "s".repeat(40));
  vi.stubEnv("GOOGLE_CLIENT_ID", CID);
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "sec");
  const lite = createD1TestDb();
  sql = sqliteSql(lite);
  lite.exec(`INSERT INTO auth_users (id, email, app_meta) VALUES ('00000000-0000-0000-0000-00000000b001', 'old@gmail.com', '{}');
             INSERT INTO profiles (id, full_name) VALUES ('00000000-0000-0000-0000-00000000b001', 'Eski');`);
});
afterAll(() => vi.unstubAllEnvs());

describe("D1 Google kirishi", () => {
  it("start: PKCE S256 + state, cookie state bilan tekshiriladi", async () => {
    const { url, cookie } = await googleStart("https://huquq.doyse.uz", "/app/dars");
    const u = new URL(url);
    expect(u.origin).toBe("https://accounts.google.com");
    expect(u.searchParams.get("redirect_uri")).toBe("https://huquq.doyse.uz/auth/callback");
    expect(u.searchParams.get("code_challenge_method")).toBe("S256");
    const st = googleCheckState(cookie, u.searchParams.get("state"));
    expect(st?.next).toBe("/app/dars");
    expect(googleCheckState(cookie, "boshqa")).toBeNull();
    expect(googleCheckState(undefined, u.searchParams.get("state"))).toBeNull();
  });

  it("id_token: aud, iss, exp, email_verified", () => {
    expect(googleProfile(tok(good), CID)).toEqual({ email: "ali@gmail.com", name: "Ali", picture: "https://p/a.jpg" });
    expect(googleProfile(tok({ ...good, aud: "x" }), CID)).toBeNull();
    expect(googleProfile(tok({ ...good, iss: "https://evil" }), CID)).toBeNull();
    expect(googleProfile(tok({ ...good, exp: 1 }), CID)).toBeNull();
    expect(googleProfile(tok({ ...good, email_verified: false }), CID)).toBeNull();
    expect(googleProfile("buzuq", CID)).toBeNull();
  });

  it("exchange: token endpointiga verifier yuboriladi; xato javob → null", async () => {
    const f = vi.fn(async (_u: unknown, init?: RequestInit) => {
      const b = new URLSearchParams(String(init?.body));
      expect(b.get("code_verifier")).toBe("ver");
      expect(b.get("grant_type")).toBe("authorization_code");
      return new Response(JSON.stringify({ id_token: tok(good) }));
    });
    expect(await googleExchange("kod", "ver", "https://huquq.doyse.uz", f as unknown as typeof fetch)).toMatchObject({ email: "ali@gmail.com" });
    expect(await googleExchange("kod", "ver", "https://x", (async () => new Response("{}", { status: 400 })) as unknown as typeof fetch)).toBeNull();
  });

  it("mavjud email → o'sha foydalanuvchi; yangi email → yaratiladi (profil bilan)", async () => {
    const a = await googleSession(sql, { email: "old@gmail.com", name: "X", picture: null });
    expect(a).toMatchObject({ userId: "00000000-0000-0000-0000-00000000b001", created: false });
    expect((await verifySession(a!.value))?.sub).toBe(a!.userId);
    const b = await googleSession(sql, { email: "ali@gmail.com", name: "Ali", picture: "https://p/a.jpg" });
    expect(b?.created).toBe(true);
    const p = (await sql.all(`SELECT full_name, avatar_url FROM profiles WHERE id = ?`, [b!.userId]))[0];
    expect(p).toEqual({ full_name: "Ali", avatar_url: "https://p/a.jpg" });
    expect((await googleSession(sql, { email: "ali@gmail.com", name: "Ali", picture: null }))?.userId).toBe(b!.userId);
  });
});
