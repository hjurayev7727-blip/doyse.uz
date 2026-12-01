import { afterEach, describe, expect, it, vi } from "vitest";
import type { BotApi } from "@/lib/bot/api";
import { ALLOWED_UPDATES } from "@/lib/bot/commands";
import { syncWebhookUpdates } from "@/lib/marketing";

vi.mock("server-only", () => ({}));

const URL_ = "https://x.test/api/bot";
async function run(info: object) {
  const call = vi.fn(async (m: string) => (m === "getWebhookInfo" ? info : true));
  await syncWebhookUpdates({ call } as unknown as BotApi);
  return call.mock.calls.filter(([m]) => m === "setWebhook");
}

describe("syncWebhookUpdates", () => {
  afterEach(() => vi.unstubAllEnvs());
  const env = () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "1:test-token");
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "s".repeat(32));
  };

  it("eskirgan ro'yxat: shu manzilda yangilaydi, navbatni o'chirmaydi", async () => {
    env();
    const calls = await run({ url: URL_, allowed_updates: ["message"] });
    expect(calls).toEqual([["setWebhook", { url: URL_, secret_token: "s".repeat(32), allowed_updates: ALLOWED_UPDATES }]]);
  });

  it("ro'yxat to'liq, webhook yo'q yoki sir yo'q: tegmaydi", async () => {
    env();
    expect(await run({ url: URL_, allowed_updates: ALLOWED_UPDATES })).toEqual([]);
    expect(await run({ url: "" })).toEqual([]);
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "");
    expect(await run({ url: URL_, allowed_updates: [] })).toEqual([]);
  });
});
