// D1 ga ko'chirilgan RPC lar. Ro'yxatda yo'q RPC chaqirilsa — xato (scripts/d1/coverage.mts o'tishdan oldin 100% talab qiladi).
// Har guruh o'z faylida `RPCS_<GURUH>` eksport qiladi; bu yerda birlashtiriladi.
import type { RpcFn } from "../client";
import { createGroupRequest, createManualPayment, createPaymeGroupOrder, discounted, paymeRpc, planAvailable, premiumCredit } from "./money";
import { RPCS_CONTEST } from "./contest";
import { RPCS_GROUP } from "./group";
import { RPCS_PAY } from "./pay";
import { RPCS_QUIZ } from "./quiz";
import { addPremiumDays, aplusOwnPremium, myPremiumUntil, userIsPremium } from "./shared";

const RPCS_MONEY: Record<string, RpcFn> = {
  payme_rpc: (sql, a) => paymeRpc(sql, a as unknown as Parameters<typeof paymeRpc>[1]),
  create_payme_group_order: (sql, a) => createPaymeGroupOrder(sql, a as unknown as Parameters<typeof createPaymeGroupOrder>[1]),
  create_group_request: (sql, a) => createGroupRequest(sql, a as unknown as Parameters<typeof createGroupRequest>[1]),
  create_manual_payment: (sql, a) => createManualPayment(sql, a as unknown as Parameters<typeof createManualPayment>[1]),
  plan_available: (sql, a) => planAvailable(sql, String(a.p_plan), (a.p_user as string | null) ?? null),
  premium_credit: (sql, a) => premiumCredit(sql, String(a.p_user)),
  discounted: (sql, a) => discounted(sql, String(a.p_user), Number(a.p_price), String(a.p_scope)),
  add_premium_days: (sql, a) => addPremiumDays(sql, a as unknown as Parameters<typeof addPremiumDays>[1]),
  user_is_premium: (sql, a) => userIsPremium(sql, a.p_user as string),
  is_premium: (sql, _a, ctx) => userIsPremium(sql, ctx.uid),
  my_premium_until: (sql, _a, ctx) => myPremiumUntil(sql, ctx.uid),
  aplus_own_premium: (sql, a) => aplusOwnPremium(sql, String(a.p_user)),
  // Postgres'da ham yo'q (yagona tizim keyin qo'shadi) — chaqiruvchilar xatoni null deb oladi
  person_projects: async () => { throw new Error("function public.person_projects does not exist"); },
};

export const RPCS: Record<string, RpcFn> = { ...RPCS_MONEY, ...RPCS_CONTEST, ...RPCS_PAY, ...RPCS_QUIZ, ...RPCS_GROUP };
