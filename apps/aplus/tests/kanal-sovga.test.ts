import { describe, expect, it, vi } from "vitest";
import type { BotApi } from "@/lib/bot/api";
import { CHANNEL_GIFTS_CAPTION_NEW, handleUpdate, type BotDeps } from "@/lib/bot/handler";

const CH = -1003824613070;

function setup(gift: "nouser" | "notmember" | "bonus" = "nouser") {
  const calls: { method: string; params: Record<string, unknown> }[] = [];
  const api: BotApi = {
    call: vi.fn(async (method: string, params: Record<string, unknown>) => void calls.push({ method, params }) as never) as BotApi["call"],
    sendMessage: vi.fn(async () => {}),
  };
  const ev: string[] = [];
  const d = {
    api, siteUrl: "https://aplus.test", botUsername: "aplushuquq_bot",
    channel: {
      chatId: CH,
      joinRequest: async (u: { id: number }, chat: number, inv?: { name?: string }) => void ev.push(`req:${u.id}:${chat}:${inv?.name}`),
      joined: async (u: { id: number }, inv?: { name?: string }) => void ev.push(`joined:${u.id}:${inv?.name}`),
    },
    groupSeen: async () => void ev.push("seen"),
    channelGift: async () => gift,
  } as unknown as BotDeps;
  return { d, calls, ev };
}

const link = { invite_link: "https://t.me/+abc", name: "hamkor1" };

describe("Kanal reklamasi sovg'asi (28.10)", () => {
  it("kanalga kirish so'rovi channel.joinRequest ga havola bilan boradi", async () => {
    const { d, ev } = setup();
    await handleUpdate({ update_id: 1, chat_join_request: { chat: { id: CH, type: "channel" }, from: { id: 5, first_name: "A" }, user_chat_id: 5, invite_link: link } }, d);
    expect(ev).toEqual(["req:5:5:hamkor1"]);
  });

  it("kanalga kirish: avval groupSeen, keyin havola nomi; chiqish — joined emas", async () => {
    const { d, ev } = setup();
    const cm = (st: string, was: string) => ({ update_id: 1, chat_member: { chat: { id: CH, type: "channel" }, new_chat_member: { status: st, user: { id: 5, first_name: "A" } }, old_chat_member: { status: was }, invite_link: link } });
    await handleUpdate(cm("member", "left"), d);
    await handleUpdate(cm("left", "member"), d);
    expect(ev).toEqual(["seen", "joined:5:hamkor1", "seen"]);
  });

  it("boshqa guruhga kirish channel.joined ni chaqirmaydi", async () => {
    const { d, ev } = setup();
    await handleUpdate({ update_id: 1, chat_member: { chat: { id: -100999, type: "supergroup" }, new_chat_member: { status: "member", user: { id: 5 } }, old_chat_member: { status: "left" } } }, d);
    expect(ev).toEqual(["seen"]);
  });

  it("kg: A+ profili yo'q a'zo — PDF darhol, A+ tugmasi bilan", async () => {
    const { d, calls } = setup("nouser");
    await handleUpdate({ update_id: 1, callback_query: { id: "q", from: { id: 5 }, data: "kg:", message: { message_id: 1, chat: { id: 5, type: "private" } } } }, d);
    const doc = calls.find((c) => c.method === "sendDocument")!.params;
    expect(doc.caption).toBe(CHANNEL_GIFTS_CAPTION_NEW);
    expect(JSON.stringify(doc.reply_markup)).toContain("startapp=src_kanalsovga");
  });

  it("/start sovga (kanal posti tugmasi): profilsiz a'zoga PDF shaxsiy chatga", async () => {
    const { d, calls } = setup("nouser");
    Object.assign(d, { setBotEnabled: async () => true, recordStart: async () => ({ new: true, referrer_name: null }) });
    await handleUpdate({ update_id: 1, message: { message_id: 1, from: { id: 5, first_name: "A" }, chat: { id: 5, type: "private" }, text: "/start sovga" } }, d);
    const doc = calls.find((c) => c.method === "sendDocument")!.params;
    expect(doc.chat_id).toBe(5);
    expect(doc.caption).toBe(CHANNEL_GIFTS_CAPTION_NEW);
  });

  it("kg: a'zo emas — PDF yo'q", async () => {
    const { d, calls } = setup("notmember");
    await handleUpdate({ update_id: 1, callback_query: { id: "q", from: { id: 5 }, data: "kg:", message: { message_id: 1, chat: { id: 5, type: "private" } } } }, d);
    expect(calls.some((c) => c.method === "sendDocument")).toBe(false);
  });
});
