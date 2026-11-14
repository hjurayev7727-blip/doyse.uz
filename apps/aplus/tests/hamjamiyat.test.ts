import { describe, expect, it, vi } from "vitest";
import type { BotApi } from "@/lib/bot/api";
import { handleUpdate, type BotDeps } from "@/lib/bot/handler";
import { HAMJAMIYAT_BOTS, HAMJAMIYAT_CHAT_ID, communityGreeting } from "@/lib/hamjamiyat-text";

const G = HAMJAMIYAT_CHAT_ID;

function setup(newcomer = false) {
  const calls: { method: string; params: Record<string, unknown> }[] = [];
  const api: BotApi = {
    call: vi.fn(async (method: string, params: Record<string, unknown>) => {
      calls.push({ method, params });
      return method === "getChatMember" ? { status: "member" } : ({} as never);
    }) as BotApi["call"],
    sendMessage: vi.fn(async () => {}),
  };
  const ev: string[] = [];
  const community: NonNullable<BotDeps["community"]> = {
    chatId: G,
    botUsername: "aplushuquq_bot",
    joinRequest: async (u) => void ev.push(`req:${u.id}`),
    joined: async (u) => void ev.push(`joined:${u.id}`),
    greet: async (u) => void ev.push(`greet:${u.id}`),
    isNewcomer: async () => newcomer,
    isForBot: (m) => /@aplushuquq_bot/i.test(m.text ?? "") || m.reply_to_message?.from?.username === "aplushuquq_bot",
    answer: async (m) => void ev.push(`answer:${m.message_id}`),
    approvePending: async (id) => void ev.push(`approve:${id}`),
  };
  const d = {
    api, community,
    groupSeen: async () => void ev.push("seen"),
    greetMember: async () => void ev.push("course-greet"),
    setBotEnabled: async () => true,
  } as unknown as BotDeps;
  return { d, calls, ev };
}

const gmsg = (extra: Record<string, unknown>) => ({ update_id: 1, message: { message_id: 5, from: { id: 7, first_name: "Ali" }, chat: { id: G, type: "supergroup" }, ...extra } });

describe("Hamjamiyat guruhi", () => {
  it("kanal postining avtomatik nusxasi o'chirilmaydi (forward_origin channel bo'lsa ham)", async () => {
    const { d, calls } = setup(true);
    await handleUpdate(gmsg({ from: { id: 777000, first_name: "Telegram" }, sender_chat: { id: -100382 }, is_automatic_forward: true, forward_origin: { type: "channel" }, text: "https://t.me/x" }) as never, d);
    expect(calls.find((c) => c.method === "deleteMessage")).toBeUndefined();
  });

  it("eski a'zoning havolasi qoladi, yangi a'zoniki (24 soat) o'chadi", async () => {
    const old = setup(false);
    await handleUpdate(gmsg({ text: "qarang https://example.com" }) as never, old.d);
    expect(old.calls.find((c) => c.method === "deleteMessage")).toBeUndefined();
    const fresh = setup(true);
    fresh.d.api.call = vi.fn(async (method: string) => (method === "getChatMember" ? { status: "member" } : {})) as BotApi["call"];
    await handleUpdate(gmsg({ text: "qarang https://example.com" }) as never, fresh.d);
    expect(vi.mocked(fresh.d.api.call).mock.calls.some(([m]) => m === "deleteMessage")).toBe(true);
  });

  it("@aplushuquq_bot belgilansa yoki uning xabariga javob yozilsa — javob; oddiy gapga — jim", async () => {
    const s = setup();
    await handleUpdate(gmsg({ text: "@aplushuquq_bot mehnat ta'tili necha kun?" }) as never, s.d);
    await handleUpdate(gmsg({ message_id: 6, text: "rahmat", reply_to_message: { from: { username: "aplushuquq_bot" } } }) as never, s.d);
    await handleUpdate(gmsg({ message_id: 8, text: "salom hammaga" }) as never, s.d);
    expect(s.ev).toEqual(["answer:5", "answer:6"]);
  });

  it("kirish so'rovi faqat Hamjamiyat uchun ishlanadi", async () => {
    const s = setup();
    await handleUpdate({ update_id: 1, chat_join_request: { chat: { id: G, type: "supergroup" }, from: { id: 9 }, user_chat_id: 9 } } as never, s.d);
    await handleUpdate({ update_id: 2, chat_join_request: { chat: { id: -100111, type: "supergroup" }, from: { id: 10 }, user_chat_id: 10 } } as never, s.d);
    expect(s.ev).toEqual(["req:9"]);
  });

  it("yangi a'zo: Hamjamiyatda o'z salomi (kurs salomi emas), chat_member'da belgilanadi", async () => {
    const s = setup();
    await handleUpdate(gmsg({ new_chat_members: [{ id: 11, first_name: "Vali" }] }) as never, s.d);
    await handleUpdate({ update_id: 3, chat_member: { chat: { id: G, type: "supergroup" }, old_chat_member: { status: "left" }, new_chat_member: { status: "member", user: { id: 12 } } } } as never, s.d);
    expect(s.ev).toContain("greet:11");
    expect(s.ev).not.toContain("course-greet");
    expect(s.ev).toContain("joined:12");
  });

  it("/start — kutayotgan so'rov tasdiqlanadi", async () => {
    const s = setup();
    await handleUpdate({ update_id: 1, message: { message_id: 1, from: { id: 42, first_name: "A" }, chat: { id: 42, type: "private" }, text: "/start hamjamiyat" } } as never, s.d).catch(() => {});
    expect(s.ev).toContain("approve:42");
  });

  it("salom matni: ism qochirilgan, 4 bot", () => {
    expect(communityGreeting(1, "A<b>")).toContain("A&lt;b&gt;");
    expect(HAMJAMIYAT_BOTS.map((b) => b.username)).toEqual(["aplushuquq_bot", "doyse_uz_bot", "ilmiyagentbot"]);
  });
});
