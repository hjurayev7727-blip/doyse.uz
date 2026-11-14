import { describe, expect, it } from "vitest";
import { renderBotText } from "@/lib/bot-texts";

describe("bot matnlari", () => {
  it("ekranlaydi, *qalin* va o'zgaruvchilarni qo'yadi", () => {
    expect(renderBotText("Salom, {ism}! *<test>* {nomalum}", { ism: "Ali & Vali" })).toBe("Salom, Ali &amp; Vali! <b>&lt;test&gt;</b> {nomalum}");
  });
});
