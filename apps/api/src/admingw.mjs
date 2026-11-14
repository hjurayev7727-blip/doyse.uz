// 15.11 (8-poll): admin.doyse.uz (apps/admin) uchun yagona kirish — POST /api/admin/call.
// Kirish: Cloudflare Access JWT (Cf-Access-Jwt-Assertion) — imzo, iss, aud, muddat; email → Telegram ID (ADMIN_EMAILS) → SAYT_ADMINS.
// Keyin mavjud ADMIN[a] chaqiriladi (188 amal qayta yozilmaydi). Har yozuv amali jurnalga: aj_<vaqt> — kim (email+tg), qachon, amal, parametrlar, oldin/keyin, natija.
// Env: CF_ACCESS_TEAM_DOMAIN (masalan doyse.cloudflareaccess.com), CF_ACCESS_AUD_ADMIN (admin ilovasi AUD tegi), ADMIN_EMAILS ("a@b.uz=1912830573").
import { DOYSE_AMALLAR } from '@doyse/api/registry';
import { now, rnd } from './util.mjs';

const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const json64 = s => JSON.parse(new TextDecoder().decode(b64u(s)));
const ids = s => new Set(String(s || '').split(/[\s,]+/).filter(Boolean).map(Number).filter(n => Number.isSafeInteger(n) && n > 0));
const WRITE = new Set(DOYSE_AMALLAR.filter(x => x.w).map(x => x.a));

let JW = null;   // { team, keys, exp } — izolyat xotirasida 1 soat
async function accessKeys(team) {
  if (JW?.team === team && JW.exp > Date.now()) return JW.keys;
  const r = await fetch(`https://${team}/cdn-cgi/access/certs`); if (!r.ok) throw new Error('access_certs');
  JW = { team, keys: (await r.json()).keys || [], exp: Date.now() + 3600e3 }; return JW.keys;
}

// Sof tekshiruv (testda keys tashqaridan): to'g'ri bo'lsa — payload, aks holda null
export async function verifyAccess(tok, team, aud, keys, t = Math.floor(now() / 1000)) {
  const p = String(tok || '').split('.'); if (p.length !== 3 || !team || !aud) return null;
  let h, pl; try { h = json64(p[0]); pl = json64(p[1]); } catch { return null; }
  const k = h.alg === 'RS256' && keys.find(x => x.kid === h.kid); if (!k) return null;
  const key = await crypto.subtle.importKey('jwk', { kty: k.kty, n: k.n, e: k.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(p[2]), new TextEncoder().encode(`${p[0]}.${p[1]}`)))) return null;
  const auds = Array.isArray(pl.aud) ? pl.aud : [pl.aud];
  if (pl.iss !== `https://${team}` || !auds.includes(aud) || !(pl.exp > t) || typeof pl.email !== 'string') return null;
  return pl;
}

// email → tg, faqat SAYT_ADMINS dagilar
export function adminOf(env, email) {
  const allowed = ids(env.SAYT_ADMINS), e = String(email || '').toLowerCase();
  for (const pair of String(env.ADMIN_EMAILS || '').split(/[\s,]+/)) {
    const i = pair.lastIndexOf('='), tg = Number(pair.slice(i + 1));
    if (i > 0 && pair.slice(0, i).toLowerCase() === e && allowed.has(tg)) return { email: e, tg };
  }
  return null;
}

// ---------- admin paneli uchun yangi o'qish amallari (packages/api/src/admin.ts sxemalari) ----------
const iso = t => (t ? new Date(Number(t) < 1e12 ? Number(t) * 1000 : Number(t)).toISOString() : null);   // tg_user.ts eski yozuvlarda soniya
const ROL = { s: 'talaba', t: 'ustoz', w: 'ustoz' };
const READ = {
  async 'adm.overview'(S) {
    const t = now(), d0 = Date.parse(new Date(t + 5 * 3600e3).toISOString().slice(0, 10)) - 5 * 3600e3, m0 = Date.parse(new Date(t + 5 * 3600e3).toISOString().slice(0, 8) + '01') - 5 * 3600e3;
    const q = (sql, ...v) => S.db.prepare(sql).bind(...v).first();
    const [u, n, pr, py] = await Promise.all([
      q("SELECT count(*) n FROM tg_user WHERE st = 'ok'"),
      q("SELECT count(*) n FROM tg_user WHERE st = 'ok' AND (ts >= ? OR (ts < 1e12 AND ts >= ?))", d0, Math.floor(d0 / 1000)),
      q('SELECT count(DISTINCT pk) n FROM sub WHERE until > ?', t),
      q("SELECT coalesce(sum(amount), 0) s, count(*) n FROM pay WHERE status = 'paid' AND coalesce(done, ts) >= ?", m0),
    ]);
    return { ok: 1, users_total: u?.n || 0, users_new_today: n?.n || 0, premium_active: pr?.n || 0, payments_month_uzs: py?.s || 0, payments_month_n: py?.n || 0, groups_active: ((await S.get('groups', [])) || []).length };
  },
  async 'adm.users'(S, p) {
    const tg = Number(p.tg), q = String(p.q || '').trim().slice(0, 64);
    const r = Number.isSafeInteger(tg) && tg > 0 ? await S.db.prepare('SELECT tg, name FROM tg_user WHERE tg = ?').bind(tg).all()
      : q.length >= 2 ? await S.db.prepare("SELECT tg, name FROM tg_user WHERE name LIKE ? ESCAPE '\\' ORDER BY seen DESC LIMIT 20").bind('%' + q.replace(/[\\%_]/g, m => '\\' + m) + '%').all() : { results: [] };
    return { ok: 1, list: r.results.map(x => ({ tg: x.tg, name: x.name || '', username: null })) };
  },
  async 'adm.user'(S, p) {
    const tg = Number(p.tg); if (!(Number.isSafeInteger(tg) && tg > 0)) return { err: 'tg' };
    const u = await S.db.prepare('SELECT tg, r, name, pk, ts, seen, blocked FROM tg_user WHERE tg = ?').bind(tg).first();
    if (!u) return { ok: 1, user: null };
    const pks = (await S.db.prepare('SELECT pk, gr FROM mem WHERE tg = ?').bind(tg).all()).results;
    const all = [...new Set([u.pk, ...pks.map(x => x.pk)].filter(Boolean))], qs = all.map(() => '?').join(',') || "''";
    const [sub, pays] = await Promise.all([
      S.db.prepare(`SELECT max(until) until FROM sub WHERE pk IN (${qs})`).bind(...all).first(),
      S.db.prepare(`SELECT id, amount, status, ts FROM pay WHERE pk IN (${qs}) ORDER BY ts DESC LIMIT 10`).bind(...all).all(),
    ]);
    const until = Number(sub?.until) > now() ? sub.until : null;
    return { ok: 1, user: { tg: u.tg, name: u.name || '', username: null, rol: ROL[u.r] || null, tarif: until ? 'premium' : 'bepul', premium_until: iso(until), created_at: iso(u.ts), last_seen: iso(u.seen), blocked: !!u.blocked,
      groups: [...new Set(pks.map(x => x.gr).filter(Boolean))].map(g => ({ id: g, name: g, paid_until: null })),
      payments: pays.results.map(x => ({ id: x.id, amount_uzs: Number(x.amount) || 0, status: x.status, created_at: iso(x.ts) })) } };
  },
};

const cut = (v, n = 2000) => { const s = JSON.stringify(v ?? null); return s.length > n ? s.slice(0, n) + '…' : JSON.parse(s); };
async function journal(S, rec) {
  await S.db.prepare('INSERT INTO kv (k, v) VALUES (?, ?)').bind('aj_' + now().toString(36).padStart(9, '0') + '_' + rnd(4), JSON.stringify(rec)).run();
}

// b: { a, p: {...}, j?: { before, after, n, sample } } — j: tasdiq oynasida ko'rsatilgan narsa (oldin/keyin, qabul qiluvchilar soni, namuna)
// o: { log — shtab21 logAdmin (index.mjs beradi; to'g'ridan import aylanma bog'liqlik hosil qiladi), keys — test uchun }
export async function adminCall(S, req, ADMIN, o = {}) {
  const { log, keys } = o;
  const env = S.env || {};
  const pl = req.headers.get('x-admin-dev') ? null : await verifyAccess(req.headers.get('cf-access-jwt-assertion'), env.CF_ACCESS_TEAM_DOMAIN, env.CF_ACCESS_AUD_ADMIN, keys || await accessKeys(env.CF_ACCESS_TEAM_DOMAIN).catch(() => []));
  // lokal sinov: faqat DEV_ROLES=1 va APP_URL localhost bo'lgan Worker (sayt4.mjs dev.role bilan bir xil shart) — prodda yo'q
  const dev = env.DEV_ROLES === '1' && /^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(env.APP_URL || '') && req.headers.get('x-admin-dev') === '1';
  const adm = dev ? { email: 'dev@localhost', tg: [...ids(env.SAYT_ADMINS)][0] || 1 } : pl && adminOf(env, pl.email);
  if (!adm) return { err: 'auth' };
  const raw = await req.text(); if (raw.length > 2e6) return { err: 'big' };   // index.mjs MAX_ADMIN_BODY bilan bir xil (bk.import)
  let b; try { b = JSON.parse(raw); } catch { return { err: 'json' }; }
  const a = String(b?.a || ''), p = b?.p && typeof b.p === 'object' && !Array.isArray(b.p) ? b.p : {}, j = b?.j && typeof b.j === 'object' ? b.j : undefined;
  const who = { email: adm.email, tg: adm.tg };
  if (a === 'adm.whoami') return { ok: 1, ...who };
  if (a === 'adm.journal') {   // eng yangisi birinchi; before — sahifalash kaliti
    const before = String(p.before || 'aj_~');
    const r = await S.db.prepare("SELECT k, v FROM kv WHERE k >= 'aj_' AND k < ? ORDER BY k DESC LIMIT 100").bind(before).all();
    return { ok: 1, list: r.results.map(x => ({ k: x.k, ...JSON.parse(x.v) })) };
  }
  if (a === 'adm.jlog') {   // A+ amali (A+ o'z admin_log iga ham yozadi) — umumiy jurnal shu yerda
    await journal(S, { t: now(), side: 'aplus', who, a: String(p.a || '').slice(0, 60), p: cut(p.p), j: cut(j), ok: p.ok ? 1 : 0, err: p.err ? String(p.err).slice(0, 200) : undefined });
    return { ok: 1 };
  }
  if (READ[a]) return READ[a](S, p);
  if (!ADMIN[a]) return { err: 'unknown' };
  const au = { admin: 1, name: adm.email, tg: adm.tg, gw: 1 };
  const res = await ADMIN[a](S, { ...p, a, _au: au });   // p ichida _au/tok bo'lsa ham ustidan yoziladi
  if (WRITE.has(a)) {
    await journal(S, { t: now(), side: 'doyse', who, a, p: cut(p), j: cut(j), ok: res && !res.err ? 1 : 0, err: res?.err });
    if (log) S.later(log(S, au, a, p, res));   // eski jurnal (al_*) ham to'liq qoladi
  }
  return res;
}
