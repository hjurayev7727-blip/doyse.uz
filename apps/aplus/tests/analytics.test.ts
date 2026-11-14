import { afterEach, describe, expect, it, vi } from "vitest";
import { tgHash, track } from "@/lib/analytics";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("analytics", () => {
  it("kalitsiz hech narsa yubormaydi", () => {
    vi.stubEnv("POSTHOG_KEY", "");
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    track("u1", "app.opened");
    expect(f).not.toHaveBeenCalled();
  });

  it("EU hostga yuboradi; takror kalit → bir xil uuid", async () => {
    vi.stubEnv("POSTHOG_KEY", "phc_test");
    const f = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", f);
    track("u1", "payment.succeeded", { amount_uzs: 49000 }, "payment:7");
    track("u1", "payment.succeeded", { amount_uzs: 49000 }, "payment:7");
    await Promise.resolve();
    expect(f).toHaveBeenCalledTimes(2);
    expect(f.mock.calls[0][0]).toBe("https://eu.i.posthog.com/i/v0/e/");
    const [a, b] = f.mock.calls.map((c) => JSON.parse(c[1].body));
    expect(a).toMatchObject({ api_key: "phc_test", event: "payment.succeeded", distinct_id: "u1", properties: { app: "aplus", amount_uzs: 49000 } });
    expect(a.uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(a.uuid).toBe(b.uuid);
  });

  it("tg_hash: tuz bilan 16 belgi, tuzsiz — yo'q; ID o'zi chiqmaydi", () => {
    vi.stubEnv("ANALYTICS_SALT", "");
    expect(tgHash(123456789)).toBeUndefined();
    vi.stubEnv("ANALYTICS_SALT", "s".repeat(32));
    const h = tgHash(123456789)!;
    expect(h).toMatch(/^[0-9a-f]{16}$/);
    expect(h).not.toContain("123456789");
    expect(tgHash("123456789")).toBe(h);
  });
});
