// Telegram Mini App — sof yordamchilar (React va brauzersiz; tests/ilmiy-port-miniapp.test.ts).
// Ilmiy agent'dan ko'chirilgan: BackButton yo'llari, ranglar, bayram kalitlari, qoralama va oxirgi tanlov.

// ─────────────────────── SDK turlari ───────────────────────

export type SimpleButton = { onClick(cb: () => void): unknown; offClick(cb: () => void): unknown; show(): unknown; hide(): unknown };

/** Telegram CloudStorage (Bot API 6.9+): kalit 1–128 belgi [A-Za-z0-9_-], qiymat 4096 belgigacha */
export type CloudStorage = {
  setItem(key: string, value: string, cb?: (err: string | null, ok?: boolean) => void): unknown;
  getItem(key: string, cb: (err: string | null, value?: string) => void): unknown;
  removeItem(key: string, cb?: (err: string | null, ok?: boolean) => void): unknown;
};

export type Haptic = {
  impactOccurred(s: "light" | "medium" | "heavy" | "rigid" | "soft"): void;
  notificationOccurred(t: "error" | "success" | "warning"): void;
  selectionChanged(): void;
};

export type WebApp = {
  initData?: string;
  version?: string;
  platform?: string;
  colorScheme?: "light" | "dark";
  initDataUnsafe?: { start_param?: string; user?: { id?: number; allows_write_to_pm?: boolean } };
  ready(): void;
  expand(): void;
  isVersionAtLeast?(v: string): boolean;
  setHeaderColor?(c: string): void;
  setBackgroundColor?(c: string): void;
  setBottomBarColor?(c: string): void;
  onEvent?(e: string, cb: () => void): void;
  offEvent?(e: string, cb: () => void): void;
  requestWriteAccess?(cb?: (granted: boolean) => void): void;
  shareMessage?(id: string, cb?: (sent: boolean) => void): void;
  switchInlineQuery?(query: string, chatTypes?: ("users" | "bots" | "groups" | "channels")[]): void;
  openTelegramLink?(url: string): void;
  BackButton?: SimpleButton;
  HapticFeedback?: Haptic;
  CloudStorage?: CloudStorage;
};

/** "8.0" ≥ "7.10" kabi versiya solishtirish (SDK'dagi isVersionAtLeast yo'q eski mijozlar uchun) */
export function versionAtLeast(have: string | undefined, need: string): boolean {
  if (!have) return false;
  const a = have.split(".").map((x) => Number(x) || 0);
  const b = need.split(".").map((x) => Number(x) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d > 0;
  }
  return true;
}

export function supports(app: Pick<WebApp, "version" | "isVersionAtLeast">, need: string): boolean {
  try {
    if (app.isVersionAtLeast) return app.isVersionAtLeast(need);
  } catch {}
  return versionAtLeast(app.version, need);
}

/** Haqiqiy Mini App'mi: SDK oddiy brauzerda (yoki Telegram'ning ichki brauzerida) ham WebApp yaratadi — initData/platform bo'yicha */
export function isRealMiniApp(app: Pick<WebApp, "initData" | "platform"> | undefined): boolean {
  return Boolean(app && (app.initData || (app.platform && app.platform !== "unknown")));
}

// ─────────────────────── Ranglar (brend v5) ───────────────────────

const HEX = /^#[0-9a-f]{6}$/i;

/** #bcb9b2 → #bcb9b2; boshqa formatlar — null */
export function normalizeHex(v: string | null | undefined): string | null {
  const s = (v ?? "").trim();
  if (/^#[0-9a-f]{3}$/i.test(s)) return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`.toLowerCase();
  return HEX.test(s) ? s.toLowerCase() : null;
}

/** Zaxira ranglar (globals.css bilan bir xil): yorug' — oq/kulrang, qorong'i — to'q ko'k */
export const CHROME_FALLBACK = {
  light: { header: "#ffffff", bg: "#f5f7fa", bottom: "#ffffff" },
  dark: { header: "#22201d", bg: "#171614", bottom: "#22201d" },
} as const;

/** Telegram sarlavha/fon/pastki panel ranglari: yuqori panel — --card, fon — --bg (o'qib bo'lmasa — zaxira) */
export function chromeColors(scheme: "light" | "dark", read: (name: string) => string) {
  const fb = CHROME_FALLBACK[scheme];
  const card = normalizeHex(read("--card")) ?? fb.header;
  return { header: card, bg: normalizeHex(read("--bg")) ?? fb.bg, bottom: card };
}


// ─────────────────────── BackButton yo'llari ───────────────────────

/** Tab ildizlari (pastki panel) — BackButton ko'rinmaydi */
export const TAB_ROOTS = ["/app", "/app/mashq", "/app/aplus", "/app/dars", "/app/profil"] as const;

/** Tanishtiruv (to'liq ekran) — orqaga tugmasiz */
const NO_BACK = [/^\/app\/xush(\/|$)/, /^\/app\/ustoz(\/|$)/];

const PARENTS: [RegExp, string][] = [
  [/^\/app\/mashq\/.+/, "/app/mashq"],
  [/^\/app\/imtihon\/.+/, "/app/imtihon"],
  [/^\/app\/(imtihon|takrorlash|natijalar)$/, "/app/mashq"],
  [/^\/app\/musobaqa\/.+/, "/app/musobaqa"],
  [/^\/app\/dars\/.+/, "/app/dars"],
  [/^\/app\/kontent\/savollar\/.+/, "/app/kontent/savollar"],
  [/^\/app\/kontent\/.+/, "/app/kontent"],
];

/** Natija sahifalari: tarixda orqada runner turadi (u yana natijaga qaytaradi) — har doim ota bo'limga */
const PARENT_ONLY = [/\/natija$/, /^\/app\/musobaqa\/\d+$/];

export function normPath(path: string): string {
  const p = path.split(/[?#]/)[0].replace(/\/+$/, "");
  return p || "/";
}

/** BackButton shu sahifada kerakmi: /app ichidagi, tab ildizi bo'lmagan sahifalar */
export function isNestedPath(path: string): boolean {
  const p = normPath(path);
  if (!p.startsWith("/app/")) return false;
  if ((TAB_ROOTS as readonly string[]).includes(p)) return false;
  return !NO_BACK.some((r) => r.test(p));
}

/** Ota sahifa (tarix bo'sh yoki natija sahifasi bo'lsa — shu yerga) */
export function parentPath(path: string): string {
  const p = normPath(path);
  return PARENTS.find(([r]) => r.test(p))?.[1] ?? "/app";
}

/** Orqaga qayerga: tarix bo'yicha yoki to'g'ridan-to'g'ri ota bo'limga */
export function backTarget(path: string, historyLength: number): { kind: "history" } | { kind: "push"; href: string } {
  const p = normPath(path);
  if (historyLength > 1 && !PARENT_ONLY.some((r) => r.test(p))) return { kind: "history" };
  return { kind: "push", href: parentPath(p) };
}

// ─────────────────────── Bayram (konfetti) kalitlari ───────────────────────

export const PAID_WINDOW_MS = 3 * 86_400_000;
export const BADGE_WINDOW_MS = 7 * 86_400_000;

/** To'lov tasdiqlangan (paid_at 3 kun ichida) — eng so'nggisi; bir marta otiladi (kalit localStorage'da) */
export function paymentCelebrationKey(payments: { id: number | string; status: string; paid_at?: string | null }[], now = Date.now()): string | null {
  let best: { id: number | string; at: number } | null = null;
  for (const p of payments) {
    if (p.status !== "paid" || !p.paid_at) continue;
    const at = Date.parse(p.paid_at);
    if (!Number.isFinite(at) || now - at < 0 || now - at > PAID_WINDOW_MS) continue;
    if (!best || at > best.at) best = { id: p.id, at };
  }
  return best ? `pay:${best.id}` : null;
}

/** Sinov imtihoni: A+ yoki A daraja */
export function mockCelebrationKey(a: { id: string; grade: string | null; finished_at: string | null }): string | null {
  return a.finished_at && (a.grade === "A+" || a.grade === "A") ? `mock:${a.id}` : null;
}

/** Yangi nishon (7 kun ichida olingan) — eng yangisi */
export function badgeCelebrationKey(badges: { badge_code: string; earned_at: string }[], now = Date.now()): string | null {
  const fresh = badges
    .map((b) => ({ code: b.badge_code, at: Date.parse(b.earned_at) }))
    .filter((b) => Number.isFinite(b.at) && now - b.at >= 0 && now - b.at <= BADGE_WINDOW_MS)
    .sort((a, b) => b.at - a.at)[0];
  return fresh ? `badge:${fresh.code}` : null;
}

/** Musobaqa: 1–3-o'rin */
export function contestCelebrationKey(contestId: number, rank: number | null | undefined): string | null {
  return rank != null && rank >= 1 && rank <= 3 ? `contest:${contestId}` : null;
}

// ─────────────────────── Bulut qoralamalari (Dars yozma javobi) ───────────────────────

export const DRAFT_TTL_MS = 7 * 86_400_000;
/** CloudStorage qiymati chegarasi — 4096; JSON qobig'i uchun joy qoldiriladi */
export const CLOUD_MAX_CHARS = 4096;
const DRAFT_TEXT_MAX = 3900;

/** Kalit: faqat [A-Za-z0-9_-], 128 belgigacha */
export function cloudKey(...parts: (string | number)[]): string {
  return parts.map((p) => String(p).replace(/[^A-Za-z0-9_-]/g, "")).join("_").slice(0, 128);
}

export const draftKey = (attemptId: string, questionId: number) => cloudKey("yd", attemptId, questionId);

export type TextDraft = { v: 1; t: string; exp: number };

/** Qoralama satri (< 4096 belgi): matn qisqartiriladi, muddat — 7 kun */
export function encodeTextDraft(text: string, now = Date.now()): string {
  let t = text.slice(0, DRAFT_TEXT_MAX);
  let s = JSON.stringify({ v: 1, t, exp: now + DRAFT_TTL_MS } satisfies TextDraft);
  // ko'p qochiriladigan belgilar (", \\, \n) JSON'ni uzaytirishi mumkin
  while (s.length >= CLOUD_MAX_CHARS && t.length > 0) {
    t = t.slice(0, Math.floor(t.length * 0.9));
    s = JSON.stringify({ v: 1, t, exp: now + DRAFT_TTL_MS } satisfies TextDraft);
  }
  return s;
}

/** Satrdan matn: buzilgan, bo'sh yoki muddati o'tgan bo'lsa — null */
export function decodeTextDraft(raw: string | null | undefined, now = Date.now()): string | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Partial<TextDraft>;
    if (d.v !== 1 || typeof d.t !== "string" || !d.t || typeof d.exp !== "number" || d.exp <= now) return null;
    return d.t;
  } catch {
    return null;
  }
}

// ─────────────────────── Oxirgi mashq tanlovi ───────────────────────

export const LAST_CHOICE_KEY = "mashq_tanlov";
export const PRACTICE_MODES = ["smart", "daily", "review", "blitz", "diagnostic"] as const;
export type PracticeMode = (typeof PRACTICE_MODES)[number];
export type PracticeChoice = { k: "topic"; slug: string; title: string; at: number } | { k: "mode"; mode: PracticeMode; title: string; at: number };

const SLUG = /^[a-z0-9][a-z0-9-]{0,80}$/;

/** Forma atributi (server komponentlarida): <form data-choice={choiceAttr(...)}> — yuborilganda LastChoice yozib oladi */
export function choiceAttr(c: { k: "topic"; slug: string; title: string } | { k: "mode"; mode: PracticeMode; title: string }): string {
  return JSON.stringify({ ...c, title: c.title.slice(0, 120) });
}

export function encodeChoice(c: PracticeChoice): string {
  return JSON.stringify({ ...c, title: c.title.slice(0, 120) });
}

/** Buzilgan yoki noma'lum qiymat — null; 60 kundan eski tanlov ham unutiladi */
export function decodeChoice(raw: string | null | undefined, now = Date.now()): PracticeChoice | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Record<string, unknown>;
    const title = typeof d.title === "string" ? d.title.slice(0, 120) : "";
    const at = typeof d.at === "number" ? d.at : 0;
    if (!title || now - at > 60 * 86_400_000) return null;
    if (d.k === "topic" && typeof d.slug === "string" && SLUG.test(d.slug)) return { k: "topic", slug: d.slug, title, at };
    if (d.k === "mode" && (PRACTICE_MODES as readonly string[]).includes(d.mode as string)) return { k: "mode", mode: d.mode as PracticeMode, title, at };
    return null;
  } catch {
    return null;
  }
}

// ─────────────────────── Ulashish yo'li ───────────────────────

export type ShareRoute = "shareMessage" | "inline" | "telegramLink" | "native" | "window";

/** Qaysi yo'l bilan ulashiladi: tayyor xabar (8.0+) → inline rejim → t.me/share → navigator.share → yangi oyna */
export function pickShareRoute(o: { app?: Pick<WebApp, "version" | "isVersionAtLeast" | "shareMessage" | "switchInlineQuery" | "openTelegramLink">; preparedId: string | null; inline: boolean; hasNavigatorShare: boolean }): ShareRoute {
  const a = o.app;
  if (a && o.preparedId && a.shareMessage && supports(a, "8.0")) return "shareMessage";
  if (a && o.inline && a.switchInlineQuery && supports(a, "6.7")) return "inline";
  if (a && a.openTelegramLink) return "telegramLink";
  return o.hasNavigatorShare ? "native" : "window";
}
