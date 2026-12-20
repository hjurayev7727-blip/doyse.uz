import "server-only";
import type { AplusAction } from "@doyse/api";
import { groupReport } from "@/app/admin/guruhlar/report";
import { buildSteps, taskStep, taskTitle } from "@/app/app/dars/v2/steps";
import { BILIM_TITLE, ensureBilimAttempt } from "@/lib/care";
import { dayLabel, daysToExam, lateNote, loadDars, quizRanking, signMaterials, uzDate, weekRating, weekStart } from "@/lib/dars";
import { darsGroupIds, teacherGroups } from "@/lib/dars-roles";
import { activeDiscount, darsPrices, premiumCredit } from "@/lib/discount";
import { afterGroupPaymentApproved, groupCourseSettings, normalizePhone, submitGroupRequest, type GroupOption } from "@/lib/group-request";
import { startCourseMock } from "@/lib/mock-server";
import type { ManualPaymentSettings } from "@/lib/payments";
import { paymeActive } from "@/lib/payme";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { loadTeacherPanel } from "@/lib/ustoz-panel";
import { notifyUser } from "@/lib/bot/server";
import { darsExtra } from "./dars-azo";

/**
 * doyse.uz «A+ Sertifikat → Dars» (146-qaror): Mini App «Dars» tabining server-server ko'rinishi.
 * Hamma mantiq A+ ning o'z funksiyalari (lib/dars, v2/steps, group-request, ustoz-panel) — bu yerda faqat yig'ish.
 */
type Me = { id: string; full_name: string };
type Body = Record<string, unknown>;
const int = (v: unknown) => { const n = Number(v); return Number.isSafeInteger(n) && n > 0 ? n : null; };
const OPT = /^[a-z]{1,20}$/;
/** Chek: data:<mime>;base64,... — ~1.5 MB rasm (base64 ≈ 2 MB matn) */
const MAX_DATA_URL = 2_200_000;

const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

async function materialLinks(list: { title: string; path: string }[]) {
  const urls = await signMaterials(list.map((m) => m.path));
  return list.map((m, i) => ({ title: m.title, url: urls[i] || null }));
}

export async function darsAction(a: AplusAction, b: Body, me: Me, tg: number) {
  const admin = createSupabaseAdmin();
  const uid = me.id;
  switch (a) {
    case "dars.home": {
      const [{ data: groups }, taught] = await Promise.all([
        admin.from("group_members").select("group_id, paid_until, groups(name)").eq("user_id", uid)
          .returns<{ group_id: number; paid_until: string | null; groups: { name: string } | null }[]>(),
        teacherGroups(uid),
      ]);
      const teacher = taught.map((g) => ({ id: g.id, name: g.name }));
      const group = groups?.[0];
      if (!group) return { ok: 1, exam_days: daysToExam(), teacher, student: null, join: await joinInfo(uid) };

      const groupIds = (groups ?? []).map((g) => g.group_id);
      const d = await loadDars(uid, tg, groupIds);
      const rating = await weekRating(group.group_id, d.monday).catch(() => []);
      const m = d.currentMaterial;
      const q = d.liveQuiz;
      const top = q && q.status !== "running" ? (await quizRanking(q.id)).slice(0, 5).map((r) => ({ name: r.name, ok: r.ok, me: r.tgId === tg })) : [];
      return {
        ok: 1, exam_days: daysToExam(), teacher, join: null,
        student: {
          group: { id: group.group_id, name: group.groups?.name ?? "Guruh", paid_until: group.paid_until },
          today: d.today, current: d.current, current_label: d.current ? dayLabel(d.current) : null, is_today: d.current === d.today,
          next_label: d.next ? dayLabel(d.next) : null,
          topic: m?.topic ?? d.currentTasks.find((t) => t.kind === "quiz")?.title ?? d.currentTasks[0]?.title ?? null,
          steps: buildSteps(d),
          kinds: Object.fromEntries(d.currentTasks.map((t) => [t.assignmentId, t.kind])),
          material: m ? { id: m.id, topic: m.topic, read: d.readIds.has(m.id), files: await materialLinks(m.materials), key_numbers: m.keyNumbers } : null,
          debts: d.debts.filter((t) => t.day !== d.current).map((t) => ({ id: t.assignmentId, kind: t.kind, title: `${dayLabel(t.day)} · ${taskTitle(t)}`, sub: lateNote(t.dueAt) })),
          week: d.week,
          live: q ? { ...q, top } : null,
          rating: rating.slice(0, 10).map((r, i) => ({ place: i + 1, name: r.name, total: r.total, me: r.userId === uid })),
          my_place: rating.findIndex((r) => r.userId === uid) + 1 || null,
          past: d.pastDays.slice(0, 18).map((p) => ({ day: p.day, label: dayLabel(p.day), topic: p.material?.topic ?? null, files: p.material?.materials.length ?? 0, material_id: p.material?.id ?? null, steps: p.tasks.map((t, i) => taskStep(t, i + 1)) })),
        },
      };
    }
    case "dars.material": {
      // O'tgan kun materiali: havolalar faqat a'zo / ustozga
      const id = int(b.id); if (!id) return { err: "id" };
      const { data: hw } = await admin.from("group_homeworks").select("id, group_id, day, topic, materials, key_numbers").eq("id", id)
        .maybeSingle<{ id: number; group_id: number | null; day: string; topic: string | null; materials: { title: string; path: string }[] | null; key_numbers: unknown }>();
      if (!hw?.group_id || !(await darsGroupIds(uid)).includes(hw.group_id)) return { err: "not_found" };
      return { ok: 1, id: hw.id, label: dayLabel(hw.day), topic: hw.topic, files: await materialLinks(hw.materials ?? []), key_numbers: hw.key_numbers ?? [] };
    }
    case "dars.notes": {
      // 30.11 (Doyse 15-poll): Mini App sertifikat roli — qonun (№N) bo'yicha A+ dars materiallari: tayanch moddalar hammaga, konspekt PDF faqat guruh a'zosiga
      const doc = int(b.doc); if (!doc || doc > 99) return { err: "doc" };
      const { data } = await admin.from("group_homeworks").select("id, day, topic, materials, key_numbers").ilike("topic", `%${doc}%`).order("day", { ascending: false }).limit(30)
        .returns<{ id: number; day: string; topic: string | null; materials: { title: string; path: string }[] | null; key_numbers: { n: string; l: string }[] | null }[]>();
      const re = new RegExp(`№\\s*${doc}(?!\\d)`);
      const hit = (data ?? []).filter((h) => re.test(h.topic ?? ""));
      const member = (await darsGroupIds(uid)).length > 0;
      const seen = new Set<string>(), norms: { n: string; l: string }[] = [], files: { title: string; path: string }[] = [];
      for (const h of hit) {
        for (const k of h.key_numbers ?? []) if (k?.n && !seen.has(k.n)) { seen.add(k.n); norms.push({ n: String(k.n), l: String(k.l ?? "") }); }
        for (const m of h.materials ?? []) if (m?.path && !files.some((f) => f.path === m.path)) files.push(m);
      }
      return { ok: 1, doc, norms: norms.slice(0, 40), files: member ? await materialLinks(files.slice(0, 6)) : files.slice(0, 6).map((f) => ({ title: f.title, url: null })), member };
    }
    case "dars.read": {
      // actions.ts markRead bilan bir xil
      const id = int(b.id); if (!id) return { err: "id" };
      const { data: hw } = await admin.from("group_homeworks").select("group_id").eq("id", id).maybeSingle<{ group_id: number | null }>();
      if (!hw?.group_id || !(await darsGroupIds(uid)).includes(hw.group_id)) return { err: "not_found" };
      await admin.from("dars_reads").upsert({ user_id: uid, homework_id: id });
      return { ok: 1 };
    }
    case "dars.start": {
      // mashq/actions.ts startAssignment va api/topshiriq bilan bir xil yo'l
      const id = int(b.id); if (!id) return { err: "id" };
      const { data: asg } = await admin.from("assignments").select("kind, title, group_id").eq("id", id).maybeSingle<{ kind: string | null; title: string; group_id: number }>();
      if (!asg) return { ok: false, reason: "not_found" };
      if (asg.kind === "haftalik" || asg.kind === "modul") {
        const m = await startCourseMock(uid, id);
        return m.ok ? { ok: true, id: m.id, mock: true, finished: Boolean(m.finished) } : { ok: false, reason: m.reason };
      }
      if (asg.title === BILIM_TITLE) {
        const { data: mem } = await admin.from("group_members").select("user_id").eq("group_id", asg.group_id).eq("user_id", uid).maybeSingle();
        if (mem) await ensureBilimAttempt(asg.group_id, uid);
      }
      const { data } = await admin.rpc("start_assignment", { p_user: uid, p_assignment: id });
      const r = data as { ok: boolean; id?: string; reason?: string } | null;
      return r?.ok && r.id ? { ok: true, id: r.id } : { ok: false, reason: r?.reason ?? "server" };
    }
    case "dars.join": {
      // actions.ts requestGroup bilan bir xil: telefon bir marta saqlanadi, chek checkReceipt (bayt imzosi) + sha256 takror + soxta-chek bloki (SQL)
      const group = int(b.group); if (!group) return { ok: false, message: "Guruhni tanlang" };
      const name = String(b.full_name ?? me.full_name ?? "").trim();
      if (name.length < 2 || name.length > 120) return { ok: false, message: "Ism-familiyangizni to‘liq yozing" };
      const { data: saved } = await admin.from("profiles").select("phone").eq("id", uid).maybeSingle<{ phone: string | null }>();
      const phone = saved?.phone ?? normalizePhone(String(b.phone ?? ""));
      if (!phone) return { ok: false, message: "Telefon raqamini to‘g‘ri kiriting (masalan, 90 123 45 67)" };
      const raw = typeof b.data === "string" ? b.data : "";
      const mm = raw.length <= MAX_DATA_URL ? /^data:[\w/+.-]+;base64,([A-Za-z0-9+/=]+)$/.exec(raw) : null;
      if (!mm) return { ok: false, message: raw.length > MAX_DATA_URL ? "Fayl juda katta" : "Chek rasmini yuklang" };
      if (!saved?.phone) await admin.from("profiles").update({ phone }).eq("id", uid);
      const option = typeof b.option === "string" && OPT.test(b.option) ? b.option : "oy";
      const r = await submitGroupRequest(uid, group, name, phone, new Blob([Buffer.from(mm[1], "base64")]), option);
      return r.ok ? { ok: true, message: "So‘rov va chek qabul qilindi! To‘lov tasdiqlangach guruhga avtomatik qo‘shilasiz — botda xabar keladi." } : r;
    }
    case "dars.payme": {
      // actions.ts paymeGroupUrl bilan bir xil (narx serverda)
      const group = int(b.group), option = typeof b.option === "string" && OPT.test(b.option) ? b.option : null;
      if (!group || !option) return { url: null };
      const { paymeCheckoutUrl, paymeEnv } = await import("@/lib/payme");
      const cfg = paymeEnv();
      if (!cfg) return { url: null };
      await admin.rpc("end_expired_sales");
      const { data, error } = await admin.rpc("create_payme_group_order", { p_user: uid, p_group: group, p_option: option });
      const r = data as { ok: boolean; code?: string; amount_uzs?: number } | null;
      if (error || !r?.ok || !r.code || !r.amount_uzs) { console.error("create_payme_group_order", error?.message ?? r); return { url: null }; }
      const { markCheckout } = await import("@/lib/payment-nudges");
      await markCheckout(uid, "dars", `${group}:${option}`, "payme");
      const { env } = await import("@/lib/env");
      return { url: paymeCheckoutUrl(cfg, { code: r.code, amountUzs: r.amount_uzs }, `${env().NEXT_PUBLIC_SITE_URL}/app/dars?payme=${r.code}`) };
    }
    case "dars.tempo": {
      // 20.12 (A+ BAHOR 2027, 6d–6h): o'quvchi tezligi — Standart (20 savol) yoki Turbo (2 barobar). Migratsiyasiz: app_settings «tempo:<uid>».
      const tempo = b.tempo === "turbo" ? "turbo" : b.tempo === "standart" ? "standart" : null;
      if (!tempo) return { err: "tempo" };
      const { error } = await admin.from("app_settings").upsert({ key: `tempo:${uid}`, value: { t: tempo } });
      return error ? { err: "fail" } : { ok: 1, tempo };
    }
    case "dars.remind": {
      // S46/S47 (12.12): ustoz qarzdorga (full_name) yoki barcha qarzdorlarga bot orqali eslatma; har o'quvchiga kuniga bir marta
      const taught = await teacherGroups(uid);
      const g = taught.find((x) => x.id === int(b.group));
      if (!g) return { err: "not_teacher" };
      const { data } = await admin.rpc("group_debts", { p_group: g.id });
      const rows = ((data ?? []) as { user_id: string; full_name: string; title: string }[]).filter((r) => !b.full_name || r.full_name === String(b.full_name));
      const by = new Map<string, string[]>();
      for (const r of rows) by.set(r.user_id, [...(by.get(r.user_id) ?? []), r.title]);
      const day = uzDate();
      let sent = 0;
      for (const [u, titles] of by) {
        const { error } = await admin.from("bot_notices").insert({ key: `remind:${day}:${g.id}:${u}` });
        if (error) continue;
        const esc = (x: string) => x.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c] as string);
        await notifyUser(u, [`🔔 <b>Ustoz eslatmasi · ${esc(g.name)}</b>`, "", `Bajarilmagan topshiriqlar: ${titles.length} ta`, ...titles.slice(0, 5).map((t) => "• " + esc(t))].join("\n"), { text: "📚 Vazifani bajarish", path: "/app/dars" }, [], "group").catch(() => {});
        sent++;
      }
      return { ok: 1, sent, skipped: by.size - sent };
    }
    case "dars.request": {
      // S49 (13.12): ustoz Dars ichida arizani qabul qiladi yoki rad etadi (huquq approve_payment/reject_payment ichida ham tekshiriladi)
      const taught = await teacherGroups(uid);
      const id = int(b.id);
      if (!id) return { err: "id" };
      const { data: r } = await admin.from("group_requests").select("id, group_id, user_id, status, payment_id").eq("id", id).maybeSingle<{ id: number; group_id: number; user_id: string; status: string; payment_id: number | null }>();
      if (!r || !taught.some((x) => x.id === r.group_id)) return { err: "not_teacher" };
      if (r.status !== "pending" || !r.payment_id) return { err: "done" };
      if (b.ok) {
        const { data, error } = await admin.rpc("approve_payment", { p_admin: uid, p_payment: r.payment_id });
        const x = data as { ok: boolean; already?: boolean } | null;
        if (error || !x?.ok) return { err: "fail" };
        if (!x.already) await afterGroupPaymentApproved(r.payment_id).catch(() => false);
        return { ok: 1, status: "approved" };
      }
      const reason = String(b.reason ?? "").trim().slice(0, 500) || "Chek tasdiqlanmadi";
      const { data, error } = await admin.rpc("reject_payment", { p_admin: uid, p_payment: r.payment_id, p_reason: reason });
      if (error || !(data as { ok: boolean } | null)?.ok) return { err: "fail" };
      const esc = (x: string) => x.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c] as string);
      await notifyUser(r.user_id, `Guruhga yozilish arizangiz tasdiqlanmadi.\nSabab: ${esc(reason)}`, { text: "📚 Dars", path: "/app/dars" }, [], "group").catch(() => {});
      return { ok: 1, status: "rejected" };
    }
    case "dars.teacher": {
      // Ustoz rejimi (/ustoz, /ustoz/guruh, /ustoz/natija, /ustoz/vazifa) — faqat o'qish; faqat o'z guruhlari
      const taught = await teacherGroups(uid);
      const g = taught.find((x) => x.id === int(b.group)) ?? taught.find((x) => x.tg_chat_id) ?? taught[0];
      if (!g) return { err: "not_teacher" };
      const today = uzDate(), monday = weekStart(today);
      const [p, report, rating, { data: requests }, { data: mats }] = await Promise.all([
        loadTeacherPanel(g),
        groupReport(g.id),
        weekRating(g.id, monday).catch(() => []),
        admin.from("group_requests").select("id, full_name, phone, status, created_at").eq("group_id", g.id).order("created_at", { ascending: false }).limit(15),
        admin.from("group_homeworks").select("id, day, topic, materials").eq("group_id", g.id).gte("day", addDays(monday, -7)).lte("day", addDays(monday, 13)).order("day")
          .returns<{ id: number; day: string; topic: string | null; materials: { title: string; path: string }[] | null }[]>(),
      ]);
      return {
        ok: 1, groups: taught.map((x) => ({ id: x.id, name: x.name })), group: { id: g.id, name: g.name, tg: g.tg_chat_id != null },
        today, today_label: dayLabel(today),
        students: p.students.map((s) => ({ name: s.name, done: s.done, in_tg: s.inTg, tasks: s.tasks, quiz: s.quiz })),
        has_tasks: p.hasTasks, done_count: p.doneCount, quiz: p.quiz,
        debts: p.debts.map((x) => ({ name: x.full_name, title: x.title, due: x.due_at })),
        hard: p.hard, open_answers: p.openAnswers.length, only_tg: p.onlyTg.length, only_app: p.onlyApp.length,
        members: report.members.map((m) => ({ name: m.name, username: m.username, paid_until: m.paid_until, last_day: m.last_day, done: m.done, avg: m.avg })),
        report: { assignments7: report.assignments7, active7: report.active7, done7: report.done7, avg: report.avg, expiring: report.expiring },
        rating: rating.map((r, i) => ({ place: i + 1, name: r.name, course: r.course, quiz: r.quiz, total: r.total })),
        requests: requests ?? [],
        materials: await Promise.all((mats ?? []).map(async (m) => ({ id: m.id, day: m.day, label: dayLabel(m.day), topic: m.topic, files: await materialLinks(m.materials ?? []) }))),
      };
    }
  }
  return darsExtra(a, b, me, tg);
}

/** Guruhsiz foydalanuvchi: ochiq guruhlar, tariflar (chegirma + Premium qoldig'i), karta, oxirgi so'rov holati — app/dars/page.tsx bilan bir xil */
async function joinInfo(uid: string) {
  const admin = createSupabaseAdmin();
  const [{ data: openGroups }, { data: pay }, { data: me }, { data: reqs }, course, disc, credit, payme] = await Promise.all([
    admin.rpc("open_groups"),
    admin.from("app_settings").select("value").eq("key", "manual_payment").maybeSingle<{ value: ManualPaymentSettings }>(),
    admin.from("profiles").select("full_name, phone").eq("id", uid).maybeSingle<{ full_name: string; phone: string | null }>(),
    admin.from("group_requests").select("status, created_at, groups(name)").eq("user_id", uid).order("created_at", { ascending: false }).limit(1)
      .returns<{ status: string; created_at: string; groups: { name: string } | null }[]>(),
    groupCourseSettings(),
    activeDiscount(uid),
    premiumCredit(uid),
    paymeActive(),
  ]);
  const list = (openGroups ?? []) as { id: number; name: string; teacher_name: string; members?: number }[];
  const { data: own } = list.length
    ? await admin.from("groups").select("id, options").in("id", list.map((g) => g.id)).returns<{ id: number; options: GroupOption[] | null }[]>()
    : { data: [] as { id: number; options: GroupOption[] | null }[] };
  const byId = new Map((own ?? []).filter((g) => g.options?.length).map((g) => [g.id, g.options!]));
  const last = reqs?.[0];
  const card = pay?.value?.card?.trim() ? { number: pay.value.card.trim(), holder: pay.value.holder, note: pay.value.note } : null;
  const open = list.length > 0 && (payme || Boolean(card));
  return {
    status: last?.status === "pending" ? "pending" : !open ? "closed" : last?.status === "rejected" ? "rejected" : "open",
    last_group: last?.groups?.name ?? null,
    groups: list.map((g) => ({ ...g, options: darsPrices(byId.get(g.id) ?? course.options, disc, credit) })),
    card, payme, credit,
    name: me?.full_name ?? "", has_phone: Boolean(me?.phone),
  };
}
