// Yagona ID (EKOTIZIM/docs/YAGONA-TIZIM-RUNBOOK.md): Doyse foydalanuvchisini A+ bazasidagi public.people ga telegram_id
// orqali bog'laydi (RPC hub_doyse_resolve). D1 ga tegmaydi, javobni kutmaydi (S.later), xato tashlamaydi.
// O'chiq: HUB_URL / HUB_ANON_KEY / HUB_SECRET bo'lmasa hech narsa yuborilmaydi.
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');

/** HMAC-SHA256(secret, "<tg>:<ts>") — bazadagi hub_doyse_resolve bilan bir xil imzo */
export async function hubSig(secret, tg, ts) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(`${tg}:${ts}`)));
}

/** → { person_id, apps } | null. f — test uchun fetch o'rnini bosuvchi */
export async function hubResolve(env, tg, name, source, f = fetch) {
  if (!env?.HUB_URL || !env?.HUB_ANON_KEY || !env?.HUB_SECRET || !tg) return null;
  const ts = Math.floor(Date.now() / 1000);
  try {
    const r = await f(`${env.HUB_URL}/rest/v1/rpc/hub_doyse_resolve`, {
      method: 'POST',
      headers: {
        apikey: env.HUB_ANON_KEY,
        authorization: `Bearer ${env.HUB_ANON_KEY}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        p_tg: Number(tg),
        p_name: String(name || '').slice(0, 80) || null,
        p_source: String(source || '').slice(0, 64) || null,
        p_ts: ts,
        p_sig: await hubSig(env.HUB_SECRET, tg, ts),
      }),
      signal: AbortSignal.timeout(3000),
    });
    if (!r.ok) {
      console.error('hub', r.status);
      return null;
    }
    return await r.json();
  } catch (e) {
    console.error('hub', e?.message || e);
    return null;
  }
}

/** Fon rejimida: so'rov javobini kechiktirmaydi. S.dev (localhost) — yuborilmaydi */
export function hubLater(S, tg, name, source) {
  if (!S || S.dev) return;
  S.later(hubResolve(S.env, tg, name, source));
}
