import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseAdmin: () => ({}) }));

import { CHANNEL_BUTTONS, CHANNEL_FOOTER, stripSignature, withFooter } from "@/lib/channel";

describe("kanal pastki qatori", () => {
  it("eski imzoni olib, 5 havolani qo'shadi", () => {
    const out = withFooter("Matn\n\n⚖️ Sulton Juraev");
    expect(out).toBe(`Matn\n\n${CHANNEL_FOOTER}`);
    expect(out).not.toContain("⚖️");
    expect(out.match(/<a href=/g)).toHaveLength(5);
    expect(out.match(/<a href="[^"]+"><b>/g)).toHaveLength(5); // 22.10: yozuvlar qalin
  });
  it("«⚖️ @huquq_…» imzosini ham oladi", () => {
    expect(withFooter("A\n⚖️ @huquq_juraev")).toBe(`A\n\n${CHANNEL_FOOTER}`);
  });
  it("izoh 1024 dan oshsa — qatorsiz qoldiradi", () => {
    const long = "x".repeat(1000);
    expect(withFooter(long)).toBe(long);
    expect(withFooter(long, 4096)).toContain(CHANNEL_FOOTER);
  });
});

describe("kanal tugmalari (8-poll 24.11)", () => {
  it("bitta qatorda 3 rangli tugma: Sulton Juraev, DOYSE, DOYSE.UZ", () => {
    expect(CHANNEL_BUTTONS).toHaveLength(1);
    expect(CHANNEL_BUTTONS[0].map((b) => [b.text, b.url, b.style])).toEqual([
      ["SULTON JURAEV", "https://sultonjuraev.uz", "primary"],
      ["DOYSE", "https://t.me/doyse_uz_bot?startapp=src_kanal", "success"],
      ["DOYSE.UZ", "https://doyse.uz", "danger"],
    ]);
  });
  it("kanal matni: imzo olinadi, havola qatori qo'shilmaydi", () => {
    expect(stripSignature("Matn\n\n⚖️ Sulton Juraev")).toBe("Matn");
  });
  it("eski yo'q kanal havolasi qolmagan", () => {
    expect(CHANNEL_FOOTER).not.toContain("t.me/huquq_juraev\"");
    expect(CHANNEL_FOOTER).toContain("t.me/huquq_jurayev");
  });
});
