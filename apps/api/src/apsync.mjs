// DOYSE → A+ Premium ko'prigi (16.11, egasi: «ko'prik»): DOYSE Premium / VIP / sinov muddati o'zgarganda A+ ga shu Telegram akkaunt uchun
// akkauntning JORIY holati yuboriladi (A+ /api/doyse «premium.sync» → doyse_premium_set, A+ migratsiya 116).
// Imzo: x-ap-ts + x-ap-sig = HMAC-SHA256(APLUS_SSO_SECRET, ts + '.' + tana) — apbridge.mjs dagi usul. APLUS_URL yoki sir yo'q (sinov) — jim.
// Holat yuboriladi (o'zgarish emas): takror va kechikkan so'rov zararsiz (A+ kattasini oladi); cut — qaytarish/ayirish, A+ aniq qiymat yozadi.
// Yuborilmasa — kv apq_<tg> = { cut, n }; :30 cron (apsyncRetry) qayta yuboradi, holatni yangidan hisoblaydi.
import { now, hmacHex } from './util.mjs';

export const APQ = { tries: 48, batch: 50, timeout: 5000 };

// Akkauntning DOYSE o'zi bergan eng uzoq huquqi (A+ dan kelgan apr_<tg> hisobsiz — aylana bo'lmasin)
export async function apState(S, tg) {
  const r = await S.db
    .prepare(
      'SELECT until, src FROM sub WHERE pk IN (SELECT pk FROM mem WHERE tg = ?1 UNION SELECT pk FROM tg_user WHERE tg = ?1) ORDER BY until DESC LIMIT 1',
    )
    .bind(tg)
    .first();
  await S.load(['ust_' + tg, 'vip_' + tg]);
  const vip = Math.max(
    Number((await S.get('ust_' + tg))?.vip_until) || 0,
    Number((await S.get('vip_' + tg))?.until) || 0,
  );
  const sub = Number(r?.until) || 0;
  if (vip > now() && vip >= sub) return { until: vip, kind: 'vip' };
  return { until: sub, kind: r?.src === 'trial' ? 'trial' : 'premium' };
}

async function send(env, body) {
  const raw = JSON.stringify(body),
    ts = String(now());
  try {
    const r = await fetch(env.APLUS_URL.replace(/\/$/, '') + '/api/doyse', {
      method: 'POST',
      body: raw,
      signal: AbortSignal.timeout(APQ.timeout),
      headers: {
        'Content-Type': 'application/json',
        'x-ap-ts': ts,
        'x-ap-sig': await hmacHex(env.APLUS_SSO_SECRET, ts + '.' + raw),
      },
    });
    return r.ok && (await r.json().catch(() => null))?.ok === 1;
  } catch {
    return false;
  }
}
const on = env => Boolean(env?.APLUS_URL && env.APLUS_SSO_SECRET?.length >= 32 && env.APLUS_RO !== '1'); // 20.11: sinov A+ prod bazasini faqat o'qiydi (APLUS_RO=1) — Premium holati A+ ga yozilmaydi

// Bir marta yuboradi; muvaffaqiyatsiz — navbatga (oldingi cut belgisi saqlanadi). true — A+ qabul qildi yoki yuboradigan narsa yo'q
export async function apPush(S, tg, cut = false, ref = null) {
  const st = await apState(S, tg);
  if (!cut && st.until <= now()) return true;
  if (await send(S.env, { a: 'premium.sync', tg, until: st.until, kind: st.kind, src: 'doyse', ref, cut })) return true;
  const q = await S.get('apq_' + tg);
  await S.set('apq_' + tg, { cut: Boolean(cut || q?.cut), n: q?.n || 0, ref: ref || q?.ref || null, t: now() });
  return false;
}

// Hamma Premium berish/ayirish yo'llari shu yerdan: javobni kechiktirmaydi (ctx.waitUntil), xato to'lovni yiqitmaydi
export function apSync(S, tg, cut = false, ref = null) {
  tg = Number(tg);
  if (!on(S.env) || !Number.isSafeInteger(tg) || tg <= 0) return Promise.resolve(null);
  return S.later(
    apPush(S, tg, cut, ref).catch(e => {
      console.error('apsync', e?.stack || e);
      return false;
    }),
  );
}
// pk bo'yicha (sub qatori pk ga bog'langan; VIP buyurtmasi pk = 'tg:<tg>')
export function apSyncPk(S, pk, cut = false, ref = null) {
  if (!on(S.env)) return Promise.resolve(null);
  const m = /^tg:(\d+)$/.exec(String(pk || ''));
  if (m) return apSync(S, m[1], cut, ref);
  return S.later(
    (async () => {
      const r = await S.db
        .prepare(
          'SELECT tg FROM mem WHERE pk = ?1 AND tg IS NOT NULL UNION ALL SELECT tg FROM tg_user WHERE pk = ?1 LIMIT 1',
        )
        .bind(String(pk || ''))
        .first();
      return r?.tg ? apSync(S, r.tg, cut, ref) : null;
    })().catch(e => {
      console.error('apsync', e?.stack || e);
      return null;
    }),
  );
}

// :30 cron — navbatdagilarni qayta yuborish; APQ.tries dan keyin tashlanadi (backfill — apsync.all)
export async function apsyncRetry(S) {
  if (!on(S.env)) return 0;
  const { results } = await S.db
    .prepare("SELECT k, v FROM kv WHERE k >= 'apq_' AND k < 'apq`' LIMIT ?")
    .bind(APQ.batch)
    .all();
  let sent = 0;
  for (const { k, v } of results) {
    let q = {};
    try {
      q = JSON.parse(v) || {};
    } catch {}
    const tg = Number(k.slice(4)),
      n = (q.n || 0) + 1;
    if (await apPush(S, tg, q.cut, q.ref)) {
      await S.del(k);
      sent++;
    } else if (n >= APQ.tries) {
      await S.del(k);
      console.error('apsync drop', tg);
    } else await S.set(k, { ...(await S.get(k)), n });
  }
  return sent;
}

// Bir martalik to'ldirish (backfill): hozir faol DOYSE Premium/VIP/sinovli Telegram akkauntlar — sahifalab (after — oxirgi tg)
export const ADMIN_APSYNC = {
  async 'apsync.all'(S, b) {
    if (!on(S.env)) return { err: 'off' };
    const after = Number(b.after) || 0,
      lim = Math.min(200, Math.max(1, Number(b.n) || 100)),
      t = now();
    const { results } = await S.db
      .prepare(`SELECT DISTINCT tg FROM (
        SELECT m.tg FROM sub s JOIN mem m ON m.pk = s.pk WHERE s.until > ?1 AND m.tg IS NOT NULL
        UNION SELECT u.tg FROM sub s JOIN tg_user u ON u.pk = s.pk WHERE s.until > ?1
        UNION SELECT CAST(substr(k, 5) AS INTEGER) FROM kv WHERE k >= 'ust_' AND k < 'ust_~' AND json_extract(v, '$.vip_until') > ?1
        UNION SELECT CAST(substr(k, 5) AS INTEGER) FROM kv WHERE k >= 'vip_' AND k < 'vip_~' AND json_extract(v, '$.until') > ?1
      ) WHERE tg > ?2 ORDER BY tg LIMIT ?3`)
      .bind(t, after, lim)
      .all();
    let ok = 0;
    for (const { tg } of results) if (await apPush(S, tg)) ok++;
    return {
      ok: 1,
      n: results.length,
      sent: ok,
      queued: results.length - ok,
      next: results.length === lim ? results.at(-1).tg : null,
    };
  },
};
