import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseAdmin: () => ({}) }));

import { CHANNEL_FOOTER, withFooter } from "@/lib/channel";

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
