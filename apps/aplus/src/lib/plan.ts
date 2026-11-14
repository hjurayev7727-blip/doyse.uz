// "Bugungi reja": imtihongacha qolgan kunlar, darajalar va bugungi faollik asosida 2–4 qadam.
// Sof funksiya — sahifa ham, testlar ham ishlatadi.

/** Norasmiy manbalar va kurs rejasi bo'yicha. UZBMB rasmiy e'lon qilganda tekshirib yangilang. */
export const EXAM_DATE = new Date("2026-12-23T09:00:00+05:00");

/** Kunlik savol maqsadi (bepul tarifda kunlik limitga teng) */
export const DAILY_TARGET = { free: 20, premium: 40 } as const;

export type PlanAction = "diagnostic" | "review" | "smart" | "daily" | "variant" | "random_mock";

export type PlanStep = {
  key: PlanAction;
  title: string;
  detail: string;
  done: boolean;
  /** variant raqami (key = "variant") */
  variant?: number;
};

export type PlanInput = {
  premium: boolean;
  diagnosticDone: boolean;
  reviewDue: number;
  usedToday: number;
  dailyDone: boolean;
  weakestTitle: string | null;
  /** oxirgi yakunlangan sinov (ISO) */
  lastMockAt: string | null;
  /** hali yechilmagan eng kichik ochiq variant (bepul: faqat 1-variant) */
  nextVariant: number | null;
  now?: Date;
};

export type TodayPlan = { steps: PlanStep[]; target: number; progress: number };

const WEEK_MS = 7 * 86_400_000;

export function buildTodayPlan(i: PlanInput): TodayPlan {
  const now = i.now ?? new Date();
  const target = i.premium ? DAILY_TARGET.premium : DAILY_TARGET.free;
  const steps: PlanStep[] = [];

  if (!i.diagnosticDone) {
    steps.push({ key: "diagnostic", title: "Diagnostika testi", detail: "12 savol · ~7 daqiqa · shaxsiy reja shundan tuziladi", done: false });
  }
  // v7b (14.10): «Bugungi qadam» — eng zaif mavzudan mashq (sarlavha — faqat mavzu nomi), takrorlash undan keyin
  const left = Math.max(0, target - i.usedToday);
  steps.push({
    key: "smart",
    title: i.weakestTitle ?? "Aqlli mashq",
    detail: left > 0 ? `yana ${left} ta savol · daraja o'zingizga moslashadi` : `bugungi ${target} ta savol bajarildi`,
    done: left === 0,
  });
  if (i.reviewDue > 0) {
    steps.push({ key: "review", title: "Xatolar ustida ishlash", detail: `${i.reviewDue} ta savol muddati keldi`, done: false });
  }
  steps.push({ key: "daily", title: "Kunlik test", detail: "10 savol · hamma uchun bir xil", done: i.dailyDone });

  const mockDue = !i.lastMockAt || now.getTime() - Date.parse(i.lastMockAt) >= WEEK_MS;
  if (mockDue && i.nextVariant != null) {
    steps.push({ key: "variant", title: `Haftalik sinov: ${i.nextVariant}-variant`, detail: "45 topshiriq · 90 daqiqa", done: false, variant: i.nextVariant });
  } else if (mockDue && i.premium) {
    steps.push({ key: "random_mock", title: "Haftalik sinov", detail: "tasodifiy variant · 90 daqiqa", done: false });
  }

  // Bajarilmaganlar tepada, ko'pi bilan 4 qadam
  const ordered = [...steps.filter((s) => !s.done), ...steps.filter((s) => s.done)].slice(0, 4);
  const progress = Math.min(100, Math.round((i.usedToday / target) * 100));
  return { steps: ordered, target, progress };
}

/** Imtihongacha o'tgan tayyorgarlik ulushi (ro'yxatdan o'tgandan boshlab), % */
export function prepProgress(startedAt: string, now: Date = new Date()): number {
  const total = EXAM_DATE.getTime() - Date.parse(startedAt);
  if (total <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round(((now.getTime() - Date.parse(startedAt)) / total) * 100)));
}
