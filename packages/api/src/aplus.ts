import { z } from "zod";
import { APLUS_ACTIONS } from "./aplus-actions.ts";
import { TelegramId } from "./core.ts";

export const AplusAction = z.enum(APLUS_ACTIONS);
export type AplusAction = z.infer<typeof AplusAction>;

// A+ route'idagi tekshiruvlar bilan bir xil (uuid: 36 belgi, hex va chiziqcha; int: musbat butun son).
const Uuid = z.string().regex(/^[0-9a-f-]{36}$/i);
const PosInt = z.int().positive();

// DOYSE Worker yuboradigan so'rov: har doim tg, name, a, doyse_premium; qolgani amalga qarab.
export const AplusRequest = z.looseObject({
  tg: TelegramId,
  name: z.string(),
  a: AplusAction,
  doyse_premium: z.boolean(),
});
export type AplusRequest = z.infer<typeof AplusRequest>;

// Amalga xos majburiy maydonlar (A+ route'i shularsiz 400 qaytaradi).
export const AplusArgs = {
  "mock.start": z.looseObject({ variant: PosInt }),
  attempt: z.looseObject({ id: Uuid }),
  "mock.save": z.looseObject({ attempt: Uuid, q: PosInt }),
  "mock.finish": z.looseObject({ attempt: Uuid }),
  answer: z.looseObject({ attempt: Uuid, q: PosInt }),
  finish: z.looseObject({ attempt: Uuid }),
} satisfies Partial<Record<AplusAction, z.ZodType>>;

// `home` javobi: DOYSE shu maydonlarga tayanadi (own_premium → DOYSE Premium ochiladi; profile_no → Profil ID).
export const AplusHomeResponse = z.looseObject({
  ok: z.literal(1),
  name: z.string(),
  premium: z.boolean(),
  own_premium: z.boolean(),
  premium_until: z.string().nullable(),
  profile_no: z.number().nullable(),
  days_left: z.number(),
  streak: z.number(),
  diagnostic_done: z.boolean(),
  review_due: z.number(),
  variants: z.array(z.looseObject({ id: z.number(), number: z.number(), is_free: z.boolean() })),
  mocks: z.array(z.looseObject({ id: z.string() })),
  skills: z.array(z.looseObject({ unit: z.string(), answered: z.number(), correct: z.number() })),
  groups: z.array(z.looseObject({ id: z.number(), paid_until: z.string().nullable() })),
});
export type AplusHomeResponse = z.infer<typeof AplusHomeResponse>;

// Xato javobi: { err: "auth" | "tg" | "action" | ... }
export const AplusError = z.looseObject({ err: z.string() });
