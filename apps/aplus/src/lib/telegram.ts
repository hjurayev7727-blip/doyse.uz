import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export type TelegramUser = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
};

/** Imzolangan ma'lumot necha soniyagacha amal qiladi (takroriy ishlatishdan himoya) */
const MAX_AGE_SEC = 24 * 60 * 60;

const WIDGET_FIELDS = new Set(["id", "first_name", "last_name", "username", "photo_url", "auth_date", "hash"]);

function safeEqualHex(a: string, b: string): boolean {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

function dataCheckString(params: Map<string, string>): string {
  return [...params.entries()]
    .filter(([k]) => k !== "hash")
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
}

function checkAge(authDate: string | undefined, now: number): boolean {
  const t = Number(authDate);
  return Number.isFinite(t) && t > 0 && now - t <= MAX_AGE_SEC && t - now <= 60;
}

/**
 * Telegram Login Widget imzosini tekshiradi.
 * https://core.telegram.org/widgets/login#checking-authorization
 * kalit = SHA256(bot_token), hash = HMAC_SHA256(data_check_string, kalit)
 */
export function verifyLoginWidget(
  query: URLSearchParams | Record<string, string>,
  botToken: string,
  now = Math.floor(Date.now() / 1000),
): TelegramUser | null {
  // Widget o'z maydonlarini bizning auth URL'imizga qo'shadi; URL'dagi boshqa parametrlar
  // (masalan ?keyin=) imzoga kirmaydi — shuning uchun faqat Telegram maydonlari olinadi.
  const source = query instanceof URLSearchParams ? [...query.entries()] : Object.entries(query);
  const params = new Map(source.filter(([k]) => WIDGET_FIELDS.has(k)));
  const hash = params.get("hash");
  if (!hash || !botToken) return null;

  const secret = createHash("sha256").update(botToken).digest();
  const expected = createHmac("sha256", secret).update(dataCheckString(params)).digest("hex");
  if (!safeEqualHex(hash, expected) || !checkAge(params.get("auth_date"), now)) return null;

  const id = Number(params.get("id"));
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return {
    id,
    first_name: params.get("first_name") ?? "",
    last_name: params.get("last_name") || undefined,
    username: params.get("username") || undefined,
    photo_url: params.get("photo_url") || undefined,
  };
}

/**
 * Telegram Mini App (WebApp) initData imzosini tekshiradi.
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 * kalit = HMAC_SHA256(bot_token, "WebAppData"), hash = HMAC_SHA256(data_check_string, kalit)
 */
export function verifyWebAppInitData(
  initData: string,
  botToken: string,
  now = Math.floor(Date.now() / 1000),
): TelegramUser | null {
  // hash dan boshqa barcha maydonlar (jumladan "signature") tekshiruv satriga kiradi
  const params = new Map(new URLSearchParams(initData).entries());
  const hash = params.get("hash");
  if (!hash || !botToken) return null;

  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = createHmac("sha256", secret).update(dataCheckString(params)).digest("hex");
  if (!safeEqualHex(hash, expected) || !checkAge(params.get("auth_date"), now)) return null;

  try {
    const user = JSON.parse(params.get("user") ?? "") as TelegramUser;
    return Number.isSafeInteger(user.id) && user.id > 0 ? user : null;
  } catch {
    return null;
  }
}

/** Mini App start_param → ilova sahifasi: "dars" → Dars, "premium" → tariflar, "q_<kod>" → ustozning to'lovsiz havolasi (a'zo bo'lsa — Dars) */
/**
 * t.me/<bot>?startapp=<param> — Mini App to'g'ridan ochiladi (08.10: «Mini App 1-o'rinda»). Param → sahifa:
 *  dars · premium · kanal · oila · musobaqa · mashq · imtihon · kunlik · diag · sinov · natijalar · yordam · q_<kod> (guruh) · t_<id> (aynan shu topshiriq) ·
 *  p_<PROMO> (promo-kod qo'yilgan Premium) · ref_<kod> / src_<kod> (manba yoki do'st — sinov taklifiga).
 */
export function startAppPath(param: string | null | undefined): string | null {
  if (!param) return null;
  const fixed: Record<string, string> = {
    dars: "/app/dars", oqish: "/app/dars/oqish/bugun", premium: "/app/premium", musobaqa: "/app/musobaqa", mashq: "/app/mashq", imtihon: "/app/imtihon",
    kunlik: "/api/kunlik", diag: "/api/diag", diagnostika: "/api/diag", sinov: "/api/sinov", app: "/app", hamjamiyat: "/app/mashq", vazifa: "/app/dars", natijalar: "/app/natijalar", yordam: "/app/yordam", haftalik: "/app/natijalar/haftalik", klub: "/app/premium/klub",
    kanal: "/app/aplus", oila: "/app/profil", // 25.10 Huquq oilasi: kanal kartasi (+3 kun) va do'stlar taraqqiyoti
  };
  if (fixed[param]) return fixed[param];
  const t = /^t_(\d{1,12})$/.exec(param);
  if (t) return `/api/topshiriq?id=${t[1]}`;
  const q = /^q_([a-f0-9]{6,32})$/.exec(param);
  if (q) return `/api/guruh/qoshil?kod=${q[1]}`;
  // v8 (16.11): duel chaqiruvi va do'stlik taklifi
  const duel = /^d_([a-f0-9]{32})$/.exec(param);
  if (duel) return `/app/duel/${duel[1].replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5")}`;
  const dost = /^f_([a-z0-9]{8})$/.exec(param);
  if (dost) return `/app/dost/${dost[1]}`;
  const promo = /^p_([A-Z0-9][A-Z0-9_-]{2,31})$/.exec(param);
  if (promo) return `/app/premium?kod=${promo[1]}`;
  // Kanal postlari: format/variant — sinov imtihoniga, mavzu/savol postlari — mashqqa (bot CHANNEL_INTENTS bilan bir xil)
  if (/^src_kanal_(format|hafta|variant|imtihon|kech)$/.test(param)) return "/api/sinov?keyin=%2Fapp%2Fimtihon";
  if (/^src_kanal_(xato|quiz|jinoyat|fuqarolik|muddat|mehnat|yozma|konst|natija)[a-z0-9_]*$/.test(param)) return "/api/sinov?keyin=%2Fapp%2Fmashq";
  // 10.10 (Ads voronka): Telegram Ads va hamkor kanallar — to'g'ridan diagnostikaga (tugatgach 3 kun Premium avtomatik)
  if (/^src_(ads[0-9]+[a-z]?|h_[a-z0-9_]+)$/.test(param)) return "/api/diag";
  if (/^(ref|src)_[a-z0-9_]{1,40}$/i.test(param)) return "/api/sinov";
  return null;
}

/** Mini App havolasi (Telegram ichida darhol ochiladi) */
export function startAppLink(bot: string, param?: string): string {
  return `https://t.me/${bot.replace(/^@/, "")}${param ? `?startapp=${param}` : "?startapp"}`;
}

export function displayName(u: TelegramUser): string {
  return [u.first_name, u.last_name].filter(Boolean).join(" ").trim() || (u.username ? `@${u.username}` : `Telegram ${u.id}`);
}

/** Eski bot havolasi (t.me/<bot>?start=X) → Mini App havolasi (?startapp=X), agar X Mini App'da ochiladigan bo'lsa (login emas) */
export function toMiniAppLink(url: string): string {
  const m = /^https:\/\/t\.me\/([A-Za-z0-9_]+)\?start=([A-Za-z0-9_-]{1,64})$/.exec(url);
  if (!m || m[2].startsWith("login_")) return url;
  return startAppPath(m[2]) ? `https://t.me/${m[1]}?startapp=${m[2]}` : url;
}
