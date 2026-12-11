import "server-only";
// GIPER kunlik yuborish (11.12 gacha Mac'dagi quiz_yubor.py + launchd edi; Mac uxlasa yoki .env yo'qolsa jim to'xtardi).
// Fayllar R2 da: giper/NN/kun.json va PDF'lar (scripts/giper-kunlar-r2.py tayyorlaydi).
// Har xabar bot_notices dagi kalit bilan bir marta chiqadi, shuning uchun tick uzilsa keyingi daqiqada davom etadi.
import { BotApiError, esc, type BotApi } from "@/lib/bot/api";
import { botEnv } from "@/lib/env";
import { GIPER_CHAT, giperNatija, giperQuizPolls } from "@/lib/giper-server";
import { recordFailure } from "@/lib/ops-log";
import { createSupabaseAdmin } from "@/lib/supabase/server";

export type GiperSavol = { n: number; q: string; o: string[]; c: number; e: string };
export type GiperKun = { sana: string; mavzu: string; variant: string | null; material: string[]; waves: { vaqt: string; items: GiperSavol[] }[] };
type Natija = Awaited<ReturnType<typeof giperNatija>>;
export type GiperDeps = {
  api: BotApi;
  fayl(yol: string): Promise<Blob | null>;
  hujjat(nom: string, fayl: Blob, izoh?: string): Promise<void>;
  kut(ms: number): Promise<unknown>;
};

const BOSH = "2026-11-25";
const KUNLAR = 28;
const HAVOLA = "https://t.me/doyse_uz_bot?startapp=sert";
const STAFF = new Set([553509989, 1912830573]); // shortcut: egasining 2 akkaunti qo'lda; ustoz qo'shilsa shu yerga
const TUGMA = { inline_keyboard: [[{ text: "📚 Platformada ishlash", url: HAVOLA }]] };
const BIR_TICK = 14; // Telegram: guruhga minutiga ≤20 xabar, tick esa har daqiqada
const ORALIQ_MS = 1500;

/** Kurs kuni raqami (1–28), kurs tashqarisida null */
export function giperKunRaqami(day: string): number | null {
  const n = Math.round((Date.parse(day) - Date.parse(BOSH)) / 86_400_000) + 1;
  return n >= 1 && n <= KUNLAR ? n : null;
}

const qisqa = (s: string, n: number) => {
  const t = s.split(/\s+/).filter(Boolean).join(" ");
  return t.length <= n ? t : `${t.slice(0, n - 1).replace(/\s+\S*$/, "")}…`;
};

/** Telegram poll savoli ≤300: uzunining to'liq matni alohida xabarda chiqadi */
export function giperPoll(it: GiperSavol) {
  const toliq = `${it.n}. ${it.q}`;
  const uzun = toliq.length > 300;
  return { oldin: uzun ? toliq : null, question: uzun ? `${it.n}-savol — matni yuqorida. To‘g‘ri javobni tanlang:` : toliq, explanation: qisqa(it.e, 200) };
}

/** 22:30: kunlik quiz va test jadvallari + 1-kundan jamg'arma reyting */
export function giperNatijaMatn(d: Natija, kun: Pick<GiperKun, "sana" | "variant">, kn: number): string {
  const a = new Map(d.members.map((m) => [Number(m.tg_user_id), String(m.name ?? "") || "a‘zo"] as const).filter(([t]) => !STAFF.has(t)));
  const ism = (t: number) => esc([...a.get(t)!].slice(0, 24).join(""));
  const teg = (t: number) => `<a href="tg://user?id=${t}">${ism(t)}</a>`;
  const tartib = (m: Map<number, number>) => [...m].sort((x, y) => y[1] - x[1]);
  const jadval = (m: Map<number, number>, mx: number) =>
    tartib(m).map(([t, v], i) => `${i + 1}. ${ism(t)} — <b>${v}</b>/${mx}${v >= 0.9 * mx ? " ✅" : v < 0.6 * mx ? " ⚠️" : ""}`).join("\n");
  const yoq = (m: Map<number, number>) => [...a.keys()].filter((t) => !m.has(t)).map(teg).join(", ");
  const out = [`📊 <b>GIPER. ${kn}-kun natijalari</b>`];
  const jami = d.total[kun.sana] ?? 0;
  if (jami) {
    const q = new Map(Object.entries(d.quiz[kun.sana] ?? {}).map(([t, r]) => [Number(t), r.ok] as const).filter(([t]) => a.has(t)));
    out.push("", `🧠 <b>Quiz — ${jami} savol</b>`, jadval(q, jami) || "Hech kim javob bermadi.");
    if (yoq(q)) out.push("", `❌ Quizga qatnashmadi: ${yoq(q)}`);
  }
  const tests = d.tests.filter((x) => !x.late && a.has(Number(x.tg_user_id)));
  if (kun.variant) {
    const t = new Map(tests.filter((x) => x.variant === kun.variant).map((x) => [Number(x.tg_user_id), Number(x.correct)] as const));
    out.push("", `📝 <b>${esc(kun.variant)} testi — 45 topshiriq</b>`, jadval(t, 45) || "Javob yuborgan yo‘q.");
    if (yoq(t)) out.push("", `❌ Testni yubormadi: ${yoq(t)}`);
  }
  const jq = new Map([...a.keys()].map((t) => [t, 0] as [number, number])), jt = new Map(jq);
  for (const r of Object.values(d.quiz)) for (const [t, v] of Object.entries(r)) if (jq.has(Number(t))) jq.set(Number(t), jq.get(Number(t))! + v.ok);
  for (const x of tests) jt.set(Number(x.tg_user_id), jt.get(Number(x.tg_user_id))! + Number(x.correct));
  const top = (m: Map<number, number>) => tartib(m).map(([t, v], i) => `${i + 1}. ${ism(t)} — <b>${v}</b>`).join("\n");
  out.push("", `🏆 <b>Umumiy reyting (1–${kn}-kun)</b>`, "", "Quiz jami:", top(jq), "", "Test jami:", top(jt));
  return out.join("\n");
}

function prodDeps(api: BotApi, token: string): GiperDeps {
  return {
    api,
    async fayl(yol) {
      const { data } = await createSupabaseAdmin().storage.from("giper").download(yol);
      return data ?? null;
    },
    async hujjat(nom, fayl, izoh) {
      const fd = new FormData();
      fd.append("chat_id", String(GIPER_CHAT));
      if (izoh) {
        fd.append("caption", izoh);
        fd.append("parse_mode", "HTML");
      }
      fd.append("document", fayl, nom);
      const r = (await (await fetch(`https://api.telegram.org/bot${token}/sendDocument`, { method: "POST", body: fd })).json()) as { ok?: boolean; error_code?: number; description?: string; parameters?: { retry_after?: number } };
      if (!r.ok) throw new BotApiError("sendDocument", r.error_code ?? 0, r.description ?? "unknown", r.parameters?.retry_after);
    },
    kut: (ms) => new Promise((r) => setTimeout(r, ms)),
  };
}

/** Har daqiqada (cron/tick): vaqti kelgan, hali chiqmagan GIPER xabarlarini yuboradi. Yuborilgan xabarlar sonini qaytaradi. */
export async function giperTick(api: BotApi | null, d = new Date(), deps?: GiperDeps): Promise<number> {
  const mahalliy = new Date(d.getTime() + 5 * 3600_000).toISOString(); // Toshkent UTC+5
  const day = mahalliy.slice(0, 10), hm = mahalliy.slice(11, 16);
  const kn = giperKunRaqami(day);
  if (!kn || hm < "06:00") return 0;
  const token = botEnv()?.TELEGRAM_BOT_TOKEN;
  const x = deps ?? (api && token ? prodDeps(api, token) : null);
  if (!x) return 0;
  const db = createSupabaseAdmin();
  const pre = `giper:${day}:`, nn = String(kn).padStart(2, "0");
  const { data: rows, error } = await db.from("bot_notices").select("key").like("key", `${pre}%`);
  if (error) throw new Error(`bot_notices: ${error.message}`);
  const chiqqan = new Set((rows ?? []).map((r) => String(r.key).slice(pre.length)));

  const xom = await x.fayl(`${nn}/kun.json`);
  const kun = xom ? (JSON.parse(await xom.text()) as GiperKun) : null;
  if (kun?.sana !== day) {
    // kuniga bir marta ogohlantirish: ops tekshiruvi admin chatiga yetkazadi
    if (!chiqqan.has("xato") && !(await db.from("bot_notices").insert({ key: `${pre}xato` })).error) await recordFailure("giper", `${nn}/kun.json R2 da yo'q yoki sanasi boshqa`);
    return 0;
  }

  let soni = 0;
  /** Bir marta yuborish. Xato bo'lsa kalit qaytariladi va keyingi tick qayta urinadi; Telegram xabarni rad etsa (400) tashlab ketiladi. */
  const bir = async (kalit: string, ish: () => Promise<void>): Promise<boolean> => {
    if (chiqqan.has(kalit)) return true;
    if ((await db.from("bot_notices").insert({ key: pre + kalit })).error) return false; // boshqa tick yuboryapti
    if (soni) await x.kut(ORALIQ_MS);
    try {
      await ish();
      soni++;
      chiqqan.add(kalit);
      return true;
    } catch (e) {
      await recordFailure(`giper ${kalit}`, e);
      if (e instanceof BotApiError && e.code === 400) return true;
      await db.from("bot_notices").delete().eq("key", pre + kalit);
      return false;
    }
  };
  const hujjat = (nom: string, izoh?: string) =>
    bir(nom, async () => {
      const f = await x.fayl(`${nn}/${nom}`);
      if (!f) throw new Error(`${nn}/${nom} R2 da yo'q`);
      await x.hujjat(nom, f, izoh);
    });

  if (hm < "22:00") {
    for (const [i, nom] of kun.material.entries()) {
      const izoh = i ? undefined : `📚 <b>GIPER. ${kn}-kun o‘qish materiallari.</b>\nMavzu: ${esc(kun.mavzu)}\n\n1) Material — asosiy o‘qish.\n${kun.material.slice(1).map((f, k) => `${k + 2}) ${f.includes("darslik") ? "Darslik — asl sahifalar" : "Qonun — asl matn"}.\n`).join("")}Quiz 09:00 · 12:00 · 15:00 · 18:00${kun.variant ? ", test 21:00" : ""}.`;
      if (!(await hujjat(nom, izoh))) return soni;
    }
  }
  if (kun.variant) {
    const v = esc(kun.variant);
    if (hm >= "21:00") {
      const oy = day.slice(5, 7) === "12" ? "dekabr" : "noyabr";
      const ok = await hujjat(`${nn}-test.pdf`, `📝 <b>${Number(day.slice(8))}-${oy} testi. Variant ${v}.</b>\n45 topshiriq: 1–32 — bitta to‘g‘ri javob, 33–35 — vaziyat, 36–45 — ochiq javob.\nVaqt — <b>90 daqiqa</b>. Javoblarni javoblar varaqasiga yozing.\n✅ Ishlab bo‘lgach javoblarni @aplushuquq_bot ga bitta xabarda yuboring — bot darhol baholaydi:\n<code>${v}\n1B 2D 3A … 35D\n36-…\n…\n45-…</code>\n22:30 gacha yuborganlar reytingga kiradi.\n22:30 da kalit va har savol tahlili.`);
      if (!ok || !(await hujjat(`${nn}-javob-varaqasi.pdf`))) return soni;
    }
    if (hm >= "22:30" && !(await hujjat(`${nn}-kalit.pdf`, `🔑 <b>Variant ${v} — kalit va tahlil.</b>\nHar javob ostida manbadagi gap so‘zma-so‘z. Xato qilgan topshiriqni manbadan qayta o‘qing.`))) return soni;
  }
  if (hm >= "22:30") {
    await bir("natija", async () => {
      await x.api.call("sendMessage", { chat_id: GIPER_CHAT, parse_mode: "HTML", link_preview_options: { is_disabled: true }, text: giperNatijaMatn(await giperNatija(), kun, kn), reply_markup: TUGMA });
    });
    return soni;
  }
  if (hm >= "22:00") return soni; // tunda quiz bilan guruhni bosmaymiz

  for (const [i, w] of kun.waves.entries()) {
    if (w.vaqt > hm) break;
    const elon = await bir(`t${i + 1}`, async () => {
      const { data: azo } = await db.from("tg_group_members").select("tg_user_id, name").eq("chat_id", GIPER_CHAT).eq("status", "member");
      const teglar = (azo ?? []).filter((m) => !STAFF.has(Number(m.tg_user_id)))
        .map((m) => `<a href="tg://user?id=${m.tg_user_id}">${esc([...(String(m.name ?? "") || "a‘zo")].slice(0, 18).join(""))}</a>`).join(", ");
      await x.api.call("sendMessage", {
        chat_id: GIPER_CHAT, parse_mode: "HTML", link_preview_options: { is_disabled: true }, reply_markup: TUGMA,
        text: `⚡ <b>${i + 1}-to‘lqin: ${w.items.length} ta savol.</b> Mavzu — ${esc(kun.mavzu)}.\nTaymer yo‘q — bugun istalgan vaqtda ishlang. Ulgurmaganlar platformada qayta ishlaydi.\n\n${teglar}`,
      });
    });
    if (!elon) return soni;
    for (const [j, it] of w.items.entries()) {
      const idx = i * 25 + j, kalit = `s${idx + 1}`;
      if (chiqqan.has(kalit)) continue;
      if (soni >= BIR_TICK) return soni;
      const p = giperPoll(it);
      if (p.oldin && !(await bir(`m${idx + 1}`, async () => void (await x.api.call("sendMessage", { chat_id: GIPER_CHAT, text: p.oldin }))))) return soni;
      const ok = await bir(kalit, async () => {
        const m = await x.api.call<{ message_id: number; poll: { id: string } }>("sendPoll", {
          chat_id: GIPER_CHAT, question: p.question, options: it.o.map((text) => ({ text })), type: "quiz", correct_option_id: it.c, is_anonymous: false, explanation: p.explanation,
        });
        // Bazaga yozilmagan poll javoblari saqlanmaydi. Poll guruhga chiqib bo'lgan: xato bo'lsa ham qayta yuborilmaydi
        const yoz = () => giperQuizPolls(day, [{ poll_id: m.poll.id, idx, correct: it.c, message_id: m.message_id, question: p.question, options: it.o, explanation: p.explanation }]);
        await yoz().catch(yoz).catch((e) => recordFailure(`giper ${kalit} baza`, e));
      });
      if (!ok) return soni;
    }
  }
  return soni;
}
