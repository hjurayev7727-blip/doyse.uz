// Kurs rejasi: bot xabarlari (testlanadi).
import { esc } from "@/lib/bot/api";

export const KIND_LABEL: Record<string, string> = { quiz: "📝 Kunlik test", vazifa: "🏠 Uy vazifasi", haftalik: "📊 Haftalik test", modul: "🏆 Modul test" };

/** 06:00 — bugun ochilgan topshiriqlar */
export function courseMorningText(items: { kind: string; title: string }[]): string {
  return [
    "☀️ <b>Bugungi topshiriqlar ochildi</b>",
    "",
    ...items.map((i) => `${KIND_LABEL[i.kind] ?? "📝"}: ${esc(i.title)}`),
    "",
    "Kunlik test — bugun 23:59 gacha, uy vazifasi — ertaga 23:59 gacha. Bo‘laklab ishlash mumkin, javoblar saqlanadi.",
    ...(items.some((i) => i.kind === "haftalik" || i.kind === "modul")
      ? ["", "⏱ <b>Haftalik/modul test — sertifikat formatida:</b> 45 topshiriq, 90 daqiqa, bir o‘tirishda. Boshlagach ilovadan chiqmang — 3 marta chiqilsa, test yakunlanadi."]
      : []),
  ].join("\n");
}

/** 20:00 — bajarilmaganlar */
export function coursePendingText(titles: string[]): string {
  return [
    "⏰ <b>Bajarilmagan topshiriqlar</b>",
    "",
    ...titles.map((t) => `• ${esc(t)}`),
    "",
    "Muddati o‘tsa ham «qarzlar»da qoladi, lekin ball yarmi hisoblanadi.",
  ].join("\n");
}
