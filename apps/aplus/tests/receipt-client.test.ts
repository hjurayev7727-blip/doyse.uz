import { describe, expect, it } from "vitest";
import { safeAction } from "@/lib/receipt-client";

type S = { ok: boolean; message: string } | null;

describe("safeAction", () => {
  it("o'tkazadi, yiqilsa xabar qaytaradi, redirectni qayta tashlaydi", async () => {
    const fd = new FormData();
    expect(await safeAction<S>(async () => ({ ok: true, message: "ok" }))(null, fd)).toEqual({ ok: true, message: "ok" });
    const failed = await safeAction<S>(async () => { throw new Error("An unexpected response was received from the server."); })(null, fd);
    expect(failed?.ok).toBe(false);
    await expect(safeAction<S>(async () => { throw Object.assign(new Error("r"), { digest: "NEXT_REDIRECT;/x" }); })(null, fd)).rejects.toThrow();
  });
});
