// Ustoz guruhi: o'quvchilarga bot xabarlari (testlanadi).
import { esc } from "@/lib/bot/api";

/** Mavzu va uning ichki mavzularidagi savollar soni */
export function topicTotals(topics: { id: number; parent_id: number | null }[], counts: { topic_id: number; total: number }[]): Map<number, number> {
  const own = new Map(counts.map((c) => [Number(c.topic_id), Number(c.total)]));
  const out = new Map<number, number>();
  for (const t of topics) {
    const kids = topics.filter((k) => k.parent_id === t.id);
    out.set(t.id, (own.get(t.id) ?? 0) + kids.reduce((s, k) => s + (own.get(k.id) ?? 0), 0));
  }
  return out;
}

/** Guruhga qo'shilganda va ustoz so'raganda — testni ishlash bo'yicha qisqa qo'llanma */
export function groupGuideText(group: string, premium: boolean): string {
  return [
    `📘 <b>«${esc(group)}» guruhi — qanday ishlaymiz</b>`,
    "",
    "1️⃣ Pastdagi tugmani bosing — platforma Telegram ichida ochiladi.",
    "2️⃣ «Bugun» sahifasida <b>«Ustoz vazifalari»</b> bo‘limini toping.",
    "3️⃣ Vazifa yonidagi <b>«Boshlash»</b> ni bosing.",
    "4️⃣ Har javobdan keyin to‘g‘ri javob va izoh chiqadi — o‘qib boring.",
    "5️⃣ Natijangiz ustozingizga avtomatik ko‘rinadi ✅",
    ...(premium ? ["", "💎 Guruh a’zosi sifatida sizga <b>Premium ochiq</b>: sinov variantlari va cheksiz mashq."] : []),
    "",
    "Yangi vazifa berilsa — shu yerga xabar keladi.",
  ].join("\n");
}

/** Yangi vazifa haqida xabar */
export function assignmentText(a: { title: string; topic: string; count: number; due: string | null }): string {
  return [
    "📝 <b>Ustozingiz yangi vazifa berdi</b>",
    "",
    `«${esc(a.title)}»`,
    `📚 ${esc(a.topic)} · ${a.count} ta savol`,
    ...(a.due ? [`⏳ Muddat: ${esc(a.due)} gacha`] : []),
    "",
    "Pastdagi tugmani bosing → «Bugun» → «Ustoz vazifalari» → «Boshlash».",
  ].join("\n");
}
