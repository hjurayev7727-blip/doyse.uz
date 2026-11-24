// D1 ga ko'chirilgan RPC lar. Ro'yxatda yo'q RPC chaqirilsa — xato (scripts/d1/coverage.mts o'tishdan oldin 100% talab qiladi).
import type { RpcFn } from "../client";
import { createGroupRequest, createManualPayment, createPaymeGroupOrder, paymeRpc } from "./money";

type Args = Parameters<RpcFn>[1];
export const RPCS: Record<string, RpcFn> = {
  payme_rpc: (sql, a) => paymeRpc(sql, a as Parameters<typeof paymeRpc>[1]),
  create_payme_group_order: (sql, a: Args) => createPaymeGroupOrder(sql, a as Parameters<typeof createPaymeGroupOrder>[1]),
  create_group_request: (sql, a: Args) => createGroupRequest(sql, a as Parameters<typeof createGroupRequest>[1]),
  create_manual_payment: (sql, a: Args) => createManualPayment(sql, a as Parameters<typeof createManualPayment>[1]),
};
