// PostHog (EU) mahsulot analitikasi — faqat Worker'dan: klient SDK, cookie, CSP o'zgarishi yo'q. Reja: CLAUDE AI/docs/ANALITIKA-REJA.md (A+ src/lib/analytics.ts bilan bir xil)
// Maxfiylik: ism, telefon, pk, PIN yuborilmaydi; distinct_id — tg_hash = HMAC-SHA256(ANALYTICS_SALT, telegram_id) ning 16 belgisi (A+ bilan bir xil tuz).
// Hech qachon xato tashlamaydi va javobni kechiktirmaydi (ctx.waitUntil). O'chirish: POSTHOG_DISABLED=1; localhost so'rovlari yuborilmaydi (S.dev).
import { stokGet } from './stok.mjs';

// PostHog loyiha kaliti ochiq (phc_) — env bo'lmasa shu ishlatiladi
const PUBLIC_KEY = 'phc_v4uPGDoQPrmjmVqFLNzBSGAwfqxQ2egtS3R7kgFT7YxQ';
const URL_E = 'https://eu.i.posthog.com/i/v0/e/';
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha256 = s => crypto.subtle.digest('SHA-256', enc.encode(s));

export const devHost = h => /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$|\.localhost$/.test(String(h || ''));

/** Telegram ID → 16 belgili HMAC; tuz bo'lmasa — sha256("doyse:"+id) (xom ID hech qachon ketmaydi) */
export async function tgHash(env, tg) {
  if (tg == null || tg === '' || tg === 0) return null;
  const salt = env?.ANALYTICS_SALT;
  if (!salt) return hex(await sha256('doyse:' + tg)).slice(0, 16);
  const k = await crypto.subtle.importKey('raw', enc.encode(salt), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(String(tg)))).slice(0, 16);
}

/** Bir xil kalit → bir xil UUID: PostHog takroriy hodisani (Payme/Click qayta so'rovi) bitta deb hisoblaydi */
export async function stableUuid(key) {
  const h = hex(await sha256(key));
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** distinctId — tayyor tg_hash yoki uning Promise'i; bo'sh bo'lsa yuborilmaydi */
export function track(env, ctx, distinctId, event, props = {}, dedupeKey) {
  if (env?.POSTHOG_DISABLED) return;
  const job = (async () => {
    const id = await distinctId;
    if (!id) return;
    const r = await fetch(URL_E, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        api_key: env?.POSTHOG_KEY || PUBLIC_KEY,
        event,
        distinct_id: id,
        properties: { app: 'doyse', $lib: 'doyse-worker', $process_person_profile: true, ...props },
        timestamp: new Date().toISOString(),
        ...(dedupeKey ? { uuid: await stableUuid(dedupeKey) } : {}),
      }),
      signal: AbortSignal.timeout(3000),
    });
    if (!r.ok) console.error('posthog', event, r.status);
  })().catch(() => {});
  try {
    ctx?.waitUntil?.(job);
  } catch {}
}

/** Store orqali: who = { tg?, pk?, stok? } — Telegram ID fon rejimida topiladi (javob kutmaydi). «Talaba ko'zi» (ko_) yuborilmaydi */
export function ev(S, who, event, props, dedupeKey) {
  if (!S || S.dev || String(who?.pk || '').startsWith('ko_')) return;
  track(
    S.env,
    S.ctx,
    (async () => {
      let tg = who?.tg;
      if (!tg && who?.stok) {
        const s = await stokGet(S, who.stok);
        if (s?.ko) return null;
        tg = s?.tg;
      }
      if (!tg && who?.pk) tg = (await S.db.prepare('SELECT tg FROM tgu WHERE pk = ?').bind(who.pk).first())?.tg;
      return tgHash(S.env, tg);
    })().catch(() => null),
    event,
    props,
    dedupeKey,
  );
}
