import { expect, test } from "vitest";
import { uzDate } from "../src/lib/uz-date";

test("oy va hafta nomlari o'zbekcha, vaqt Toshkentda", () => {
  const d = new Date("2026-11-28T20:00:00Z"); // Toshkentda 29-noyabr 01:00
  expect(uzDate(d, { weekday: "long", month: "long" })).toBe("yakshanba, 29-noyabr");
  expect(uzDate(d, { month: "short" })).toBe("29-noy");
  expect(uzDate(d, { month: "long", year: "numeric" })).toBe("2026-yil 29-noyabr");
  expect(uzDate(d, { month: "long", hour: "2-digit", minute: "2-digit" })).toBe("29-noyabr, 01:00");
});
