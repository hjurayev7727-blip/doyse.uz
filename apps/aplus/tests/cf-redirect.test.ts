import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { oldHostRedirect } from "../cf-redirect";

const OLD = "https://aplus.hjurayev7727.workers.dev";

describe("eski workers.dev host → huquq.doyse.uz", () => {
  it("sahifalar GET/HEAD — 301, yo'l va so'rov saqlanadi", () => {
    for (const method of ["GET", "HEAD"]) {
      const r = oldHostRedirect(new Request(`${OLD}/app/premium?payme=A12`, { method }));
      expect(r?.status).toBe(301);
      expect(r?.headers.get("location")).toBe("https://huquq.doyse.uz/app/premium?payme=A12");
    }
    expect(oldHostRedirect(new Request(`${OLD}/tg`))?.headers.get("location")).toBe("https://huquq.doyse.uz/tg");
  });

  it("webhook/to'lov/cron/kirish va POST — eski hostda ishlaydi", () => {
    for (const p of ["/api/bot", "/api/pay/payme", "/api/doyse", "/api/cron/kurs", "/api", "/auth/callback?code=x"]) {
      expect(oldHostRedirect(new Request(OLD + p))).toBeNull();
    }
    expect(oldHostRedirect(new Request(`${OLD}/app`, { method: "POST" }))).toBeNull();
    expect(oldHostRedirect(new Request(`${OLD}/apiX`))?.status).toBe(301);
  });

  it("boshqa hostlar (yangi domen, preview, Service Binding) — tegilmaydi", () => {
    for (const u of ["https://huquq.doyse.uz/app", "https://aplus-preview.hjurayev7727.workers.dev/app", "https://aplus/api/admin/x", "https://aplus/app"]) {
      expect(oldHostRedirect(new Request(u))).toBeNull();
    }
  });

  it("wrangler: prod workers.dev ochiq + huquq.doyse.uz; preview/sinov domenni meros olmaydi", () => {
    const w = JSON.parse(readFileSync("wrangler.jsonc", "utf8").replace(/^\s*\/\/.*$/gm, ""));
    expect(w.workers_dev).toBe(true);
    expect(w.routes).toEqual([{ pattern: "huquq.doyse.uz", custom_domain: true }]);
    expect(w.env.preview.routes).toEqual([]);
    expect(w.env.sinov.routes).toEqual([]);
  });
});
