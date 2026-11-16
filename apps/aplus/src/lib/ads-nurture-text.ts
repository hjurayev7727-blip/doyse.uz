// 10.10 (16-poll, Ads voronka): reklamadan kelganlarga 10 kunlik isitish — sof funksiyalar (cron va testlar ishlatadi).
// Zinapoya: diagnostika → mashq → isbot → Premium −20% 48 soat → Dars guruhi → haqiqiy bo'sh joylar → ustozga savol.
import { esc } from "@/lib/bot/api";

export const ADS_PROMO = { code: "ADS20", pct: 20, hours: 48 } as const;

export type NurtureStep = "reja" | "isbot" | "premium48" | "dars" | "joy" | "savol";
export const STEPS: { key: NurtureStep; day: number }[] = [
  { key: "reja", day: 1 }, { key: "isbot", day: 2 }, { key: "premium48", day: 4 },
  { key: "dars", day: 6 }, { key: "joy", day: 8 }, { key: "savol", day: 10 },
];

/** Navbatdagi bosqich: yuborilmagan eng birinchisi. 2 kundan ortiq kechikkan bo'lsa — yuborilmaydi (skip), keyingisiga o'tiladi. */
export function nextStep(day: number, sent: string[]): { step: NurtureStep; skip: boolean } | null {
  const s = STEPS.find((x) => x.day <= day && !sent.includes(x.key));
  return s ? { step: s.key, skip: day - s.day > 2 } : null;
}

export type NurtureCtx = {
  name: string; diagDone: boolean; premiumActive: boolean; hasDiscount: boolean;
  proof: { mocks: number; high: number }; seats: { name: string; free: number; month_uzs: number | null; exam_uzs: number | null }[];
  premiumPrices: { title: string; price: number }[];
};
export type NurtureMsg = { html: string; button: string; path: string; promo?: boolean } | null;

const sum = (n: number) => `${new Intl.NumberFormat("ru-RU").format(n).replace(/\s/g, " ")} so‘m`;
const first = (full: string) => esc(full.split(" ")[0] || "do‘st");
const off = (n: number) => Math.round((n * (100 - ADS_PROMO.pct)) / 100 / 1000) * 1000;
const groupName = (n: string) => esc(n.replace(/^FAQAT A\+\s*/i, "").replace(/\s*GROUP$/i, "")); // «FAQAT A+ MAGIC GROUP» → «MAGIC»

/** Bosqich matni; null — bu holatda yuborilmaydi (skip). */
export function nurtureText(step: NurtureStep, c: NurtureCtx): NurtureMsg {
  const name = first(c.name);
  switch (step) {
    case "reja":
      return c.diagDone
        ? { html: `📅 ${name}, diagnostikangiz bo‘yicha bugungi reja tayyor — <b>20 daqiqa</b>.\n\nAqlli mashq zaif mavzuingizdan boshlaydi: to‘g‘ri topsangiz — qiyinroq, xato qilsangiz — tushuntirib, keyinroq yana so‘raydi.`, button: "🎯 Bugungi 20 daqiqa", path: "/app/mashq" }
        : { html: `🎯 ${name}, imtihonga tayyorgarlik bitta savoldan boshlanadi: <b>qayerdasiz?</b>\n\n12 savol, ~7 daqiqa — diagnostika zaif mavzularingizni topadi va shaxsiy reja tuzadi.`, button: "🎯 Diagnostikani boshlash", path: "/api/diag" };
    case "isbot":
      return { html: `📊 ${name}, bir raqam: A+ da topshirilgan <b>${c.proof.mocks} ta</b> sinov imtihonidan faqat <b>${c.proof.high} tasida</b> 45+ ball.\n\nImtihon savollari kitobdagidan boshqacha so‘raladi. Sinov imtihoni — 35 test + 10 yozma, natija 75 ballik shkalada. O‘zingizni hozir sinab ko‘rgan yaxshi, dekabrda emas.`, button: "📝 Sinov imtihoni", path: "/app/imtihon" };
    case "premium48": {
      if (c.premiumActive || c.hasDiscount || !c.premiumPrices.length) return null; // sinovdagilar va boshqa chegirmasi borlar — o'z eslatmalari bor; tarif yo'q (16.11) — promo yo'q
      const lines = c.premiumPrices.map((p) => `💎 ${esc(p.title.split(" (")[0])} — <b>${sum(off(p.price))}</b> (<s>${sum(p.price)}</s>)`).join("\n");
      return { html: `🎁 ${name}, faqat siz uchun — <b>Premium −${ADS_PROMO.pct}%, ${ADS_PROMO.hours} soat</b>:\n${lines}\n\nCheklovsiz savollar, 10 ta variant, har xatoga ustoz izohi va xatolar ustida ishlash.\n\n💳 Payme orqali — bir daqiqada.`, button: "💎 Premium −20%", path: "/app/premium", promo: true };
    }
    case "dars":
      return { html: `👥 ${name}, yolg‘iz tayyorlanish qiyin — shuning uchun <b>Dars guruhlari</b> bor.\n\nHar kuni 06:00 da dars, uy vazifasi, 21:00 da jonli quiz va ustoz nazorati. Kim nima topshirdi — ustoz ko‘rib turadi.`, button: "👥 Guruhlarni ko‘rish", path: "/app/dars" };
    case "joy": {
      const open = c.seats.filter((s) => s.free > 0);
      if (!open.length) return null; // joy qolmagan bo'lsa — yolg'on shoshirish yo'q
      const price = (s: (typeof open)[number]) => [s.month_uzs && `${sum(s.month_uzs)}/oy`, s.exam_uzs && `imtihongacha ${sum(s.exam_uzs)}`].filter(Boolean).join(" · ");
      const lines = open.map((s) => `• ${groupName(s.name)} — <b>${s.free} ta o‘rin</b>${price(s) ? `\n   ${price(s)}` : ""}`).join("\n");
      return { html: `⏳ ${name}, guruhlardagi bo‘sh o‘rinlar hozir:\n${lines}\n\nJoy to‘lsa, keyingi guruh ochilishini kutasiz.`, button: "✍️ Guruhga yozilish", path: "/app/dars" };
    }
    case "savol":
      return { html: `🙂 ${name}, bir savol — rostini yozing: imtihonga tayyorgarlikda sizga nima xalaqit beryapti?\n\nVaqtmi, narxmi yoki qayerdan boshlashni bilmayapsizmi — har bir javobni o‘zim o‘qiyman va shaxsan javob beraman.`, button: "✍️ Javob yozish", path: "/app/yordam" };
  }
}
