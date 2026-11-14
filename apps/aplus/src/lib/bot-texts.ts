import { esc } from "@/lib/bot/api";

/** Admin paneldan o'zgartiriladigan bot matnlari (app_settings.bot_texts). Bo'sh — standart matn. */
export type BotTexts = { welcome?: string; morning?: string; evening?: string };
export const BOT_TEXT_INFO: Record<keyof BotTexts, { label: string; vars: string; example: string }> = {
  welcome: { label: "Yangi foydalanuvchiga salom (/start)", vars: "{ism}", example: "Assalomu alaykum, {ism}! 👋\n\n🎁 Sizga *3 kunlik bepul Premium*…" },
  morning: { label: "Ertalabki eslatma (08:00)", vars: "{ism}, {takrorlash}", example: "Xayrli tong, {ism}! ☀️\n\nBugungi *kunlik test* tayyor — 10 ta savol, 5 daqiqa." },
  evening: { label: "Kechki eslatma (20:00)", vars: "{ism}, {streak}, {bugun}, {qoldi}", example: "🔥 {ism}, *{streak} kunlik streak*ingiz xavf ostida! Bugun {bugun}/10 savol." },
};

/** Shablon → HTML: matn ekranlanadi, *qalin* → <b>, {o'zgaruvchi} → qiymat */
export function renderBotText(tpl: string, vars: Record<string, string | number>): string {
  return esc(tpl)
    .replace(/\*([^*\n]+)\*/g, "<b>$1</b>")
    .replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? esc(String(vars[k])) : m));
}
