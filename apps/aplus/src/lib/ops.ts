import "server-only";
// Ops ogohlantirishlari (har 5 daqiqada tick'dan): kutayotgan cheklar, cron/bot xatolari, boshlanmagan 21:00 quiz,
// Mini App xatolari ko'payishi. Har holat ops_alert_claim bilan bir necha soatda bir marta yuboriladi.
import { botApi } from "@/lib/bot/server";
import { staffChats } from "@/lib/admin-chat";
import { courseGroups, quizDay, quizHasOwnItems, quizItems, teacherTg, uzNow } from "@/lib/guruh";
import {
  ALERT_WINDOW_SEC, RECEIPT_HOURS, clientErrorsFinding, failureFinding, materialsCheckDue, materialsFinding, opsHtml, quizBankFinding, quizCheckDue, quizFinding, receiptsFinding, type Finding,
} from "@/lib/ops-rules";
import { createSupabaseAdmin } from "@/lib/supabase/server";

const db = () => createSupabaseAdmin();

/** true — shu chaqiruv yuborishi kerak (oyna ichida takror bo'lsa false) */
export async function claimAlert(key: string, windowSec: number, detail?: string): Promise<boolean> {
  const { data, error } = await db().rpc("ops_alert_claim", { p_key: key, p_window_sec: windowSec, p_detail: detail ?? null });
  if (error) {
    console.error("ops_alert_claim", error.message);
    return false;
  }
  return Boolean((data as { send?: boolean } | null)?.send);
}

/** Barcha tekshiruvlar; bittasi yiqilsa qolganlari ishlayveradi */
export async function collectFindings(d = new Date()): Promise<Finding[]> {
  const out: Finding[] = [];
  const step = async (name: string, fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      console.error(`ops ${name}`, (e as Error).message);
    }
  };
  await step("receipts", async () => {
    const { data } = await db().rpc("ops_pending_receipts", { p_hours: RECEIPT_HOURS });
    const f = data ? receiptsFinding(data as { count: number; oldest: string | null; dars?: number }) : null;
    if (f) out.push(f);
  });
  await step("failures", async () => {
    const { data } = await db().rpc("ops_recent_failures", { p_since: new Date(d.getTime() - 30 * 60_000).toISOString() });
    for (const r of (data ?? []) as { job: string; n: number; sample: string | null }[]) out.push(failureFinding(r));
  });
  await step("quiz", async () => {
    const now = uzNow(d);
    if (!quizCheckDue(now)) return;
    const groups = await courseGroups();
    if (!groups.length) return;
    const { data } = await db().from("group_quizzes").select("group_id").eq("day", now.day).in("group_id", groups.map((g) => g.id));
    const started = new Set((data ?? []).map((r) => Number(r.group_id)));
    const missing = groups.filter((g) => !started.has(g.id) && quizDay(g, now.dow));
    for (const g of missing) if ((await quizItems(now.day, g.id)).length) out.push(quizFinding(g, now.day)); // savol yo'q kun — ogohlantirish emas
  });
  await step("materials", async () => {
    const now = uzNow(d);
    if (!materialsCheckDue(now)) return;
    const groups = await courseGroups();
    if (!groups.length) return;
    const tomorrow = new Date(Date.parse(`${now.day}T00:00:00Z`) + 86400_000).toISOString().slice(0, 10);
    const ids = groups.map((g) => g.id);
    // Topshiriqlar o'sha kuni 06:00 da yaratiladi — kechqurun ularni emas, kurs rejasini (course_items) tekshiramiz
    const [{ data: gcs }, { data: hw }] = await Promise.all([
      db().from("group_courses").select("group_id, plan_id, shift_days").in("group_id", ids).returns<{ group_id: number; plan_id: number; shift_days: number | null }[]>(),
      db().from("group_homeworks").select("group_id, materials").in("group_id", ids).eq("day", tomorrow).returns<{ group_id: number; materials: unknown[] | null }[]>(),
    ]);
    for (const g of groups) {
      const gc = (gcs ?? []).find((x) => Number(x.group_id) === g.id);
      if (!gc) continue;
      const planDay = new Date(Date.parse(`${tomorrow}T00:00:00Z`) - (gc.shift_days ?? 0) * 86400_000).toISOString().slice(0, 10);
      const { count } = await db().from("course_items").select("id", { count: "exact", head: true }).eq("plan_id", gc.plan_id).eq("day", planDay);
      if (!count) continue;
      const row = (hw ?? []).find((h) => Number(h.group_id) === g.id);
      if (!row?.materials?.length) out.push({ ...materialsFinding(g, tomorrow, !row), to: await teacherTg(g) });
    }
    // 24.11: ertangi jonli quiz uchun bankda savol yo'q — quiz zaxira (takroriy) savollar bilan o'tadi; bankni to'ldirish kerak
    const tdow = new Date(`${tomorrow}T00:00:00Z`).getUTCDay();
    for (const g of groups) if (quizDay(g, tdow) && !(await quizHasOwnItems(tomorrow, g.id))) out.push(quizBankFinding(g, tomorrow));
  });
  await step("client_errors", async () => {
    const { data } = await db().rpc("ops_client_errors", { p_now: d.toISOString() });
    const f = data ? clientErrorsFinding(data as { last_hour: number; prev_24h: number; top?: string | null }) : null;
    if (f) out.push(f);
  });
  return out;
}

/** Adminga bitta xabar (yangi holatlar bo'lsa). Yuborilmasa — band bo'shatiladi, keyingi safar qayta urinadi */
export async function runOpsChecks(d = new Date()): Promise<{ findings: number; sent: number }> {
  const api = botApi();
  if (!api) return { findings: 0, sent: 0 };
  const findings = await collectFindings(d);
  const fresh: Finding[] = [];
  for (const f of findings) if (await claimAlert(f.key, f.windowSec ?? ALERT_WINDOW_SEC)) fresh.push(f);
  if (!fresh.length) return { findings: findings.length, sent: 0 };
  let ok = false;
  const staff = await staffChats();
  for (const chat of staff) {
    ok = (await api.sendMessage(chat, opsHtml(fresh)).then(() => true, (e) => (console.error("ops alert", (e as Error).message), false))) || ok;
  }
  // Ustozga ham (12-poll 04.11): faqat unga tegishli topilmalar, staff chatlariga takror yuborilmaydi
  const extra = new Map<number, Finding[]>();
  for (const f of fresh) for (const c of f.to ?? []) if (!staff.includes(c)) extra.set(c, [...(extra.get(c) ?? []), f]);
  for (const [chat, fs] of extra) ok = (await api.sendMessage(chat, opsHtml(fs)).then(() => true, (e) => (console.error("ops alert teacher", (e as Error).message), false))) || ok;
  if (!ok) await db().from("ops_alerts").delete().in("key", fresh.map((f) => f.key));
  return { findings: findings.length, sent: ok ? fresh.length : 0 };
}
