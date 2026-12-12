import { describe, expect, it, vi } from "vitest";
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => ({ env: {} }) }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseAdmin: () => ({}) }));
import type { BotApi } from "@/lib/bot/api";
import { _keshTozala, guruhChat, ichkiKalit, togridanGuruh, viaDoyse } from "@/lib/doyse-guruh";

// 12.12: A+ guruh/kanal ishlari Doyse boti orqali (2-bosqich)
const HAM = -1003651189754;
function base() {
  return { call: vi.fn(async () => "a+"), sendMessage: vi.fn(async () => {}) } as unknown as BotApi & { call: ReturnType<typeof vi.fn>; sendMessage: ReturnType<typeof vi.fn> };
}
function fetcher() {
  const calls: { url: string; body: unknown; kalit: string | null }[] = [];
  return {
    calls,
    fetch: vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init?.body)), kalit: new Headers(init?.headers).get("x-ichki") });
      return new Response(JSON.stringify({ ok: true, result: "doyse" }));
    }),
  };
}

describe("doyse-guruh", () => {
  it("guruh/kanal aniqlash (Hamjamiyat tashqarida)", () => {
    expect(guruhChat(-1004487824847)).toBe(true);
    expect(guruhChat("@huquq_juraev")).toBe(true);
    expect(guruhChat(HAM)).toBe(false);
    expect(guruhChat(1912830573)).toBe(false);
    expect(guruhChat(undefined)).toBe(false);
  });
  it("kalit o'chiq — hammasi A+ tokeni bilan", async () => {
    _keshTozala(false);
    const b = base(), f = fetcher();
    const api = viaDoyse(b, false, f);
    await api.call("sendPoll", { chat_id: -1004487824847 });
    await api.sendMessage(-1004487824847, "x");
    expect(b.call).toHaveBeenCalledTimes(1);
    expect(b.sendMessage).toHaveBeenCalledTimes(1);
    expect(f.fetch).not.toHaveBeenCalled();
  });
  it("kalit yoqiq — guruh Doyse orqali, shaxsiy chat va Hamjamiyat A+ da", async () => {
    _keshTozala(true);
    process.env.TELEGRAM_BOT_TOKEN = "1:abc";
    const b = base(), f = fetcher();
    const api = viaDoyse(b, false, f);
    expect(await api.call("banChatMember", { chat_id: -1004487824847, user_id: 5 })).toBe("doyse");
    await api.sendMessage(-1003824613070, "post");
    await api.call("sendMessage", { chat_id: 42, text: "dm" });
    await api.call("approveChatJoinRequest", { chat_id: HAM, user_id: 5 });
    expect(f.calls.map((c) => c.url)).toEqual(["https://ichki/ichki/tg/banChatMember", "https://ichki/ichki/tg/sendMessage"]);
    expect(f.calls[1].body).toMatchObject({ chat_id: -1003824613070, text: "post", parse_mode: "HTML" });
    expect(f.calls[0].kalit).toBe(await ichkiKalit("1:abc"));
    expect(b.call).toHaveBeenCalledTimes(2);
  });
  it("uzatilgan yangilanish — callback javobi ham Doyse orqali", async () => {
    _keshTozala(false);
    const b = base(), f = fetcher();
    await viaDoyse(b, true, f).call("answerCallbackQuery", { callback_query_id: "q" });
    expect(f.fetch).toHaveBeenCalledTimes(1);
    expect(b.call).not.toHaveBeenCalled();
  });
  it("binding yo'q — xato", async () => {
    _keshTozala(true);
    await expect(viaDoyse(base(), false, null).call("sendMessage", { chat_id: -100 })).rejects.toThrow(/DOYSE_API/);
  });
  it("A+ ga to'g'ridan kelgan guruh yangilanishi", () => {
    expect(togridanGuruh({ message: { chat: { id: -1004487824847 } } })).toBe(true);
    expect(togridanGuruh({ chat_join_request: { chat: { id: -1004437523854 } } })).toBe(true);
    expect(togridanGuruh({ message: { chat: { id: 42 } } })).toBe(false);
    expect(togridanGuruh({ message: { chat: { id: HAM } } })).toBe(false);
    expect(togridanGuruh({})).toBe(false);
  });
});
