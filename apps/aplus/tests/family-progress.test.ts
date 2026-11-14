import { expect, test } from "vitest";
import { familyProgress, referralNoticeTexts } from "@/lib/bot/handler";
test("familyProgress", () => {
  expect(familyProgress(0)).toContain("0/5");
  expect(familyProgress(3)).toBe("🟩🟩🟩⬜⬜ <b>3/5</b> — elektron kitoblargacha 2 ta qoldi");
  expect(familyProgress(7)).toBe("🟩🟩⬜⬜⬜ <b>7/10</b> — sertifikat va bosma kitobgacha 3 ta qoldi");
  expect(familyProgress(12)).toContain("elchisisiz");
  const t = referralNoticeTexts({ kind: "mock", days: 3, amount_uzs: 0, status: "credited", referee_name: "Ali", referrer_active: 5 });
  expect(t.referrer).toContain("5 ta faol do‘st");
});
