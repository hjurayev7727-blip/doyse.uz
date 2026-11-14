// Marketing xabarlari matni — sof funksiyalar (cron va testlar ishlatadi).
import { esc } from "@/lib/bot/api";

export type ContestSummary = {
  title: string; questions: number; participants: number; avg: number | null; prize?: boolean;
  top: { rank: number; name: string; correct: number }[];
};

const MEDAL: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

/** Musobaqa natijalari — kanal posti */
export function contestResultsText(s: ContestSummary): string {
  const top = s.top.map((t) => `${MEDAL[t.rank] ?? `${t.rank}.`} ${esc(t.name)} — <b>${t.correct}</b>`).join("\n");
  return [
    `🏆 <b>${esc(s.title)} — natijalar</b>`,
    "",
    `👥 Qatnashdi: <b>${s.participants}</b> kishi · ${s.questions} ta savol`,
    s.avg !== null ? `📊 O‘rtacha natija: <b>${s.avg}</b> ta to‘g‘ri javob` : "",
    "",
    top,
    "",
    s.prize ? "🎁 G‘olib(lar)ga — 1 oylik Premium berildi." : "",
    `G‘oliblarni tabriklaymiz! 👏 Keyingi musobaqa${s.prize ? " — yakshanba 20:00" : "da o‘z o‘rningizni egallang"}. Mashq qilishni hozir boshlang.`,
  ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n").trim();
}

export type DailyReport = {
  users_total: number; users_new: number; starts: number; sources: { source: string; n: number }[];
  trials: number; mocks: number; active: number; paid_n: number; paid_sum: number; pending: number;
  premium_now: number; posts_sent: number; posts_failed: number; posts_left: number; referrals: number;
};

const sum = (n: number) => `${new Intl.NumberFormat("ru-RU").format(n).replace(/\s/g, " ")} so‘m`;

/** Egasiga kunlik hisobot (bot) */
export function dailyReportText(r: DailyReport): string {
  const n = (v: number) => Number(v);
  const src = r.sources.length ? r.sources.map((s) => `${s.source === "organic" ? "to‘g‘ridan" : esc(s.source)} — ${n(s.n)}`).join(", ") : "—";
  return [
    "📈 <b>Kunlik hisobot</b> (24 soat)",
    "",
    `👥 Yangi foydalanuvchi: <b>${n(r.users_new)}</b> (jami ${n(r.users_total)})`,
    `🤖 Botga kirish: <b>${n(r.starts)}</b> — ${src}`,
    `🤝 Do‘st taklifi bilan: ${n(r.referrals)}`,
    `🎁 Bepul sinov yoqildi: ${n(r.trials)} · ⏱ Sinov imtihoni: ${n(r.mocks)} · faol: ${n(r.active)}`,
    `💎 To‘lov: <b>${n(r.paid_n)}</b> ta, ${sum(n(r.paid_sum))} · Premium hozir: ${n(r.premium_now)}`,
    n(r.pending) ? `🧾 Tekshirilmagan chek: <b>${n(r.pending)}</b>` : "",
    `📣 Kanal: ${n(r.posts_sent)} post chiqdi, navbatda ${n(r.posts_left)}${n(r.posts_failed) ? ` · ⚠️ xato: ${n(r.posts_failed)}` : ""}`,
  ].filter(Boolean).join("\n");
}

/** Bot orqali: bugun bo‘ladigan musobaqa haqida */
export function contestTodayText(c: { title: string; time: string; questions: number; weekly: boolean }): string {
  return [
    `🏁 <b>Bugun ${c.time} da — ${esc(c.title)}</b>`,
    "",
    `📝 ${c.questions} ta savol · ishtirok bepul`,
    c.weekly ? "🎁 G‘olibga — 1 oylik Premium" : "🥇 G‘oliblar nishon oladi",
    "",
    "Boshlanishidan oldin kiring — vaqt hamma uchun bir xil.",
  ].join("\n");
}

export type TrialProgress = { answers: number; accuracy: number | null; mocks: number; best_scaled: number | null; best_grade: string | null; weak?: string[]; weak_count?: number };

/** Sinov tugashi eslatmasidagi shaxsiy natija (bo‘sh bo‘lsa — "") */
export function trialProgressText(p: TrialProgress | null): string {
  if (!p) return "";
  const answers = Number(p.answers);
  const lines: string[] = [];
  if (answers > 0) lines.push(`📚 3 kunda <b>${answers}</b> ta savol yechdingiz${p.accuracy !== null ? ` — ${Number(p.accuracy)}% to‘g‘ri` : ""}.`);
  // 0 ball — bo‘sh tashlab ketilib avtomatik yakunlangan sinov, natija hisoblanmaydi
  if (p.best_scaled !== null && Number(p.best_scaled) > 0) {
    const s = Number(p.best_scaled);
    lines.push(p.best_grade
      ? `⏱ Eng yaxshi sinov natijangiz: <b>${esc(p.best_grade)}</b> · ${s} / 75.`
      : `⏱ Eng yaxshi sinov natijangiz: ${s} / 75 — C darajasigacha <b>${Math.max(1, Math.ceil(46 - s))}</b> ball qoldi.`);
  } else if (answers > 0) {
    lines.push("⏱ Sinov imtihonini hali ishlamadingiz — darajangizni bilish uchun Premium’da 10 ta variant bor.");
  }
  const weak = (p.weak ?? []).filter(Boolean);
  if (weak.length) {
    const more = Number(p.weak_count ?? weak.length) - weak.length;
    lines.push(`🎯 Zaif mavzularingiz: <b>${weak.map(esc).join(", ")}</b>${more > 0 ? ` va yana ${more} ta` : ""} — Premium’dagi aqlli mashq aynan shularni ishlaydi.`);
  }
  return lines.length ? `\n\n${lines.join("\n")}` : "";
}


/** Payme — asosiy to'lov usuli (09.10): taklif xabarlarida tez yo'l sifatida */
export const PAYME_LINE = "💳 <b>Payme orqali</b> bir daqiqada to‘laysiz — chek shart emas, Premium darhol yoqiladi.";

/** Sinov tugaganda 24 soatlik shaxsiy taklif matni (muddat — Toshkent vaqtida). payme — Payme yoqilganmi */
export function trialOfferText(plans: { title: string; price_uzs: number; list_price_uzs: number | null }[], until: Date, payme = false): string {
  const t = until.toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const lines = plans.map((p) => {
    const old = p.list_price_uzs && p.list_price_uzs > p.price_uzs ? ` <s>${sum(p.list_price_uzs)}</s>` : "";
    return `💎 ${esc(p.title.split(" · ")[0])} —${old} <b>${sum(p.price_uzs)}</b>`;
  });
  return `\n\n🎁 <b>Faqat siz uchun, 24 soat</b> (${esc(t)} gacha):\n${lines.join("\n")}\n\nMuddat o‘tgach narx odatiy holiga qaytadi.${payme ? `\n\n${PAYME_LINE}` : ""}`;
}
