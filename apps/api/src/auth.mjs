// Shtab (o'qituvchi) kirishi: parol xeshi, 12 soatlik tokenlar, bir martalik tiklash kodi.
// v9: xato urinishlar bloki IP bo'yicha (5 xato -> shu IP 15 daqiqa), umumiy zaxira blok
//     (barcha IP lardan 1 soatda 30 xato -> 15 daqiqa). Tokenlar alohida qatorlarda (tk_<xesh>).
import { now, sha, rnd, safeEq } from './util.mjs';
import { GROUPS, isGroup } from './game.mjs';

const TOKEN_TTL = 12 * 3600e3,
  MAX_FAILS = 5,
  BLOCK_MS = 15 * 60e3;
const G_WINDOW = 3600e3,
  G_MAX = 30;
const SETUP_HASH = 'e65fa0fb38c428dde04cdb2bc402bdd5c31f3baba4647b032e8b931fe6be8e31'; // birinchi o'rnatish kaliti xeshi

// 28.11 xavfsizlik: PBKDF2-SHA256 (Workers chegarasi — 100 000 iteratsiya); eski 300×SHA-256 xesh to'g'ri kirishda yangilanadi
const PB_ITER = 100000;
async function legacyHash(pw, salt) {
  let h = salt + '|' + pw;
  for (let i = 0; i < 300; i++) h = await sha(salt + h);
  return h;
}
async function hashPw(pw, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(pw)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: PB_ITER },
    k,
    256,
  );
  return 'p2$' + [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// { ok, up } — up: eski formatdagi xesh, yangisiga almashtirish kerak
async function verifyPw(pw, salt, h) {
  if (!salt || !h) return { ok: false };
  const p2 = String(h).startsWith('p2$');
  return { ok: safeEq(p2 ? await hashPw(pw, salt) : await legacyHash(pw, salt), h), up: !p2 };
}
const pwValid = pw => typeof pw === 'string' && pw.length >= 8 && pw.length <= 64;

// v14: g — parol versiyasi (har almashtirishda +1); Telegram shtab kirishi (tg.alogin) shu versiyaga bog'langan
async function setPassword(S, pw) {
  const s = rnd(16, 'abcdef0123456789'),
    old = await S.get('pw');
  await S.set('pw', { s, h: await hashPw(pw, s), g: old ? (Number(old.g) || 1) + 1 : 1 });
}
export async function pwGen(S) {
  const p = await S.get('pw');
  return p ? Number(p.g) || 1 : 0;
}
async function checkPassword(S, pw) {
  const p = await S.get('pw');
  if (!p) return false;
  const v = await verifyPw(String(pw), p.s, p.h);
  if (v.ok && v.up) await S.set('pw', { ...p, h: await hashPw(String(pw), p.s) }); // g o'zgarmaydi — tg.alogin buzilmaydi
  return v.ok;
}

async function newRecoveryCode(S) {
  const c = rnd(12);
  await S.set('rc', { h: await sha('rc|' + c) });
  return c.replace(/(.{4})(.{4})(.{4})/, '$1-$2-$3');
}
async function recoveryOk(S, rc) {
  const saved = await S.get('rc'),
    c = String(rc || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
  return !!saved && c.length === 12 && (await sha('rc|' + c)) === saved.h;
}

// ---- tokenlar ----
// v20: o'qituvchi (seminarchi ustoz) tokeni — qiymat JSON {e, t}: t — ustoz id (faqat o'z guruhlari). Admin tokeni — oddiy son (exp).
export async function issueToken(S, tid = '') {
  const t = rnd(48, 'abcdefghijklmnopqrstuvwxyz0123456789'),
    n = now(),
    exp = n + TOKEN_TTL;
  await S.db.batch([
    S.db
      .prepare(
        "DELETE FROM kv WHERE (k >= 'tk_' AND k < 'tk_\uffff') AND ((v LIKE '{%' AND CAST(json_extract(v, '$.e') AS INTEGER) < ?) OR (v NOT LIKE '{%' AND CAST(v AS INTEGER) < ?))",
      )
      .bind(n, n),
    S.db
      .prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
      .bind('tk_' + (await sha(t)), tid ? JSON.stringify({ e: exp, t: tid }) : String(exp)),
  ]);
  return { tok: t, exp, ...(tid ? { role: 't' } : { role: 'a' }) };
}
// 09.11 (213), 10.11: admin — faqat SAYT_ADMINS ro'yxatidagi Telegram ID (wrangler.toml). Ro'yxat bo'sh bo'lsa hech kim admin emas.
export const adminIds = S =>
  String(S.env?.SAYT_ADMINS || '')
    .split(/[\s,]+/)
    .filter(Boolean);
export const isAdminTg = (S, tg) => adminIds(S).includes(String(tg));
export function siteAdmin(S, tg, u) {
  return !!(u && u.st === 'ok' && !u.blocked && isAdminTg(S, tg));
}
// Admin bot akkauntlari (r='t' + SAYT_ADMINS): to'lov cheklari, ustoz arizalari, profil ajratish, zaxira, hisobot faqat shularga boradi
export async function adminRows(S, cols = 'tg') {
  const L = adminIds(S).map(Number).filter(Number.isSafeInteger);
  if (!L.length) return [];
  return (
    await S.db
      .prepare(
        `SELECT ${cols} FROM tg_user WHERE r = 't' AND st = 'ok' AND blocked = 0 AND tg IN (${L.map(() => '?').join(',')}) ORDER BY ts`,
      )
      .bind(...L)
      .all()
  ).results;
}
// Kim kirgan: { admin: 1 } | { t: id, name, groups: [...] } | null. Ustoz o'chirilsa/o'chirib qo'yilsa — tokeni darhol ishlamaydi.
export async function authOf(S, tok) {
  if (typeof tok !== 'string' || tok.length < 40) return null;
  const h = await sha(tok);
  await S.load(['tk_' + h, 'tok', 'tch']);
  const v = await S.get('tk_' + h, 0);
  if (v && typeof v === 'object') {
    if (!(Number(v.e) > now())) return null;
    if (v.dk && v.t === '*') return { admin: 1, dk: 1, dkid: v.id }; // 09.10: doska kaliti (doska.mjs) — faqat DK_A amallari
    const t = (await S.get('tch', [])).find(x => x.id === v.t && x.on !== 0);
    return t
      ? { t: t.id, name: t.name, groups: (t.groups || []).map(String), ...(v.dk ? { dk: 1, dkid: v.id } : {}) }
      : null;
  }
  const exp = Number(v) || Number((await S.get('tok', {}))[h] || 0); // v8 tokenlari ham amal qiladi
  return exp > now() ? { admin: 1 } : null;
}
export async function isAuthed(S, tok) {
  return !!(await authOf(S, tok));
}
// Jonli xona boshqaruvi: admin — hammasi, ustoz — faqat o'z guruhidagi xona
export async function canRoom(S, tok, room) {
  const a = await authOf(S, tok);
  if (!a) return false;
  if (a.admin) return true;
  const r = await S.get('rm_' + String(room || ''));
  if (!r) return false;
  return r.lec ? r.lec.some(g => a.groups.includes(g)) : a.groups.includes(String(r.gr)); // ma'ruza (22.10): xona guruhi «101-102-103» — guruhlaridan birining ustozi (scope.mineR bilan bir xil)
}
async function dropAllTokens(S) {
  await S.db.prepare("DELETE FROM kv WHERE (k >= 'tk_' AND k < 'tk_\uffff') OR k = 'tok'").run();
  S.cache.clear();
}

// ---- xato urinishlar ----
const ipKey = b => 'lfi_' + String(b._ip || 'x').slice(0, 64);
async function blocked(S, b) {
  await S.load([ipKey(b), 'lf']);
  const n = now(),
    L = await S.get(ipKey(b), { n: 0, t0: 0, until: 0 }),
    G = await S.get('lf', { n: 0, t0: 0, until: 0 });
  const until = Math.max(L.until || 0, G.until || 0);
  return until > n ? { err: 'locked', wait: until - n } : null;
}
async function registerFail(S, b) {
  const n = now(),
    L = await S.get(ipKey(b), { n: 0, t0: 0, until: 0 }),
    G = await S.get('lf', { n: 0, t0: 0, until: 0 });
  if (n - L.t0 > BLOCK_MS) Object.assign(L, { n: 0, t0: n });
  if (++L.n >= MAX_FAILS) Object.assign(L, { until: n + BLOCK_MS, n: 0, t0: n });
  if (n - (G.t0 || 0) > G_WINDOW) Object.assign(G, { n: 0, t0: n });
  if (++G.n >= G_MAX) Object.assign(G, { until: n + BLOCK_MS, n: 0, t0: n });
  await S.set(ipKey(b), L);
  await S.set('lf', G);
  const until = Math.max(L.until || 0, G.until || 0);
  return until > n ? { err: 'locked', wait: until - n } : { left: MAX_FAILS - L.n };
}
const clearFails = (S, b) => S.del(ipKey(b));

const setupAvailable = async S =>
  !(await S.get('pw')) && ((await S.get('SETUP')) || (await S.get('setupUsed')) !== SETUP_HASH);

// 11.11 (xavfsizlik): parol/tiklash kodi/birinchi o'rnatish orqali TO'LIQ admin tokeni prodda berilmaydi — admin faqat SAYT_ADMINS
// dagi Telegram akkaunt orqali (tg.alogin, web.admtok). Lokal testlarda (TG_API — 127.0.0.1 dagi soxta Telegram) parol yo'li qoladi.
const pwAdmin = S => /^http:\/\/127\.0\.0\.1[:/]/.test(S.env?.TG_API || '');

export const PUBLIC_AUTH = {
  async init(S) {
    return {
      ok: 1,
      v: 10,
      set: (await S.get('pw')) ? 1 : 0,
      setup: (await setupAvailable(S)) ? 1 : 0,
      groups: GROUPS.slice(),
    };
  },

  async setup(S, b) {
    // birinchi marta parol o'rnatish (bir martalik kalit bilan)
    if (!pwAdmin(S)) return { err: 'tgonly' };
    if (await S.get('pw')) return { err: 'already' };
    if (!(await setupAvailable(S))) return { err: 'nosetup' };
    const bl = await blocked(S, b);
    if (bl) return bl;
    const key = String(b.key || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    const match = key && (key === (await S.get('SETUP')) || (await sha(key)) === SETUP_HASH);
    if (!match) {
      const f = await registerFail(S, b);
      return f.err ? f : { err: 'key' };
    }
    if (!pwValid(b.pw)) return { err: 'short' };
    await setPassword(S, b.pw);
    await S.del('SETUP');
    await S.set('setupUsed', SETUP_HASH);
    return { ...(await issueToken(S)), rc: await newRecoveryCode(S) };
  },

  async login(S, b) {
    const bl = await blocked(S, b);
    if (bl) return bl;
    if (!(await checkPassword(S, b.pw))) {
      // v20: seminarchi ustoz paroli (shtab «Ustozlar» bo'limida admin yaratadi)
      const L = await S.get('tch', []),
        T = L.filter(x => x.on !== 0 && x.s && x.h);
      for (const t of T) {
        const v = await verifyPw(String(b.pw || ''), t.s, t.h);
        if (v.ok) {
          if (v.up) {
            t.h = await hashPw(String(b.pw), t.s);
            await S.set('tch', L);
          }
          await clearFails(S, b);
          return { ...(await issueToken(S, t.id)), name: t.name, groups: t.groups };
        }
      }
      const f = await registerFail(S, b);
      return f.err ? f : { err: 'pw', left: f.left };
    }
    await clearFails(S, b);
    if (!pwAdmin(S)) return { err: 'tgonly' };
    return issueToken(S);
  },

  async recover(S, b) {
    // parol unutilganda: tiklash kodi + yangi parol
    if (!pwAdmin(S)) return { err: 'tgonly' };
    if (!(await S.get('pw'))) return { err: 'nopw' };
    const bl = await blocked(S, b);
    if (bl) return bl;
    if (!(await recoveryOk(S, b.rc))) {
      const f = await registerFail(S, b);
      return f.err ? f : { err: 'rc', left: f.left };
    }
    if (!pwValid(b.pw)) return { err: 'short' };
    await setPassword(S, b.pw);
    await dropAllTokens(S);
    await clearFails(S, b);
    return { ...(await issueToken(S)), rc: await newRecoveryCode(S) };
  },
};

export const ADMIN_AUTH = {
  // v20: kim kirgan (shtab ustozga mos ko'rinish uchun)
  async whoami(S, b) {
    const a = await authOf(S, b.tok);
    return a
      ? {
          ok: 1,
          role: a.admin && !a.dk ? 'a' : 't',
          name: a.dk ? 'Doska' : a.name || '',
          groups: a.admin ? GROUPS.slice() : a.groups,
          ...(a.dk ? { dk: 1 } : {}),
        }
      : { err: 'auth' };
  },
  // v20: seminarchi ustozlar (faqat admin): ro'yxat, qo'shish/tahrirlash (ism, guruhlar, parol), o'chirish
  async 'tch.list'(S) {
    return { ok: 1, list: (await S.get('tch', [])).map(({ s, h, ...x }) => ({ ...x, pw: h ? 1 : 0 })) };
  },
  async 'tch.set'(S, b) {
    const L = await S.get('tch', []),
      name = String(b.name || '')
        .trim()
        .slice(0, 60);
    const groups = [...new Set((Array.isArray(b.groups) ? b.groups : []).map(String).filter(g => isGroup(g)))];
    if (!name) return { err: 'name' };
    if (!groups.length) return { err: 'groups' };
    let t = b.id ? L.find(x => x.id === b.id) : null;
    if (!t) {
      if (!pwValid(b.pw)) return { err: 'short' };
      t = { id: rnd(8), at: now() };
      L.push(t);
    }
    if (b.pw != null && b.pw !== '') {
      if (!pwValid(b.pw)) return { err: 'short' };
      if (await checkPassword(S, b.pw)) return { err: 'same' }; // admin paroli bilan bir xil bo'lmasin
      for (const x of L) if (x !== t && (await verifyPw(String(b.pw), x.s, x.h)).ok) return { err: 'same' };
      t.s = rnd(16, 'abcdef0123456789');
      t.h = await hashPw(String(b.pw), t.s);
    }
    Object.assign(t, { name, groups, on: b.on === 0 ? 0 : 1 });
    await S.set('tch', L);
    if (b.pw || b.on === 0)
      await S.db
        .prepare("DELETE FROM kv WHERE (k >= 'tk_' AND k < 'tk_\uffff') AND v LIKE ?")
        .bind('%"t":"' + t.id + '"%')
        .run(); // eski sessiyalar yopiladi
    return { ok: 1, id: t.id };
  },
  async 'tch.del'(S, b) {
    const L = await S.get('tch', []),
      i = L.findIndex(x => x.id === b.id);
    if (i < 0) return { err: 'none' };
    L.splice(i, 1);
    await S.set('tch', L);
    await S.db
      .prepare("DELETE FROM kv WHERE (k >= 'tk_' AND k < 'tk_\uffff') AND v LIKE ?")
      .bind('%"t":"' + b.id + '"%')
      .run();
    return { ok: 1 };
  },
  async logout(S, b) {
    const h = await sha(String(b.tok));
    await S.del('tk_' + h);
    const old = await S.get('tok', null);
    if (old && old[h]) {
      delete old[h];
      await S.set('tok', old);
    }
    return { ok: 1 };
  },
  async chpw(S, b) {
    const bl = await blocked(S, b);
    if (bl) return bl;
    if (!(await checkPassword(S, b.old))) {
      const f = await registerFail(S, b);
      return f.err ? f : { err: 'pw' };
    }
    if (!pwValid(b.pw)) return { err: 'short' };
    await setPassword(S, b.pw);
    await dropAllTokens(S);
    return { ...(await issueToken(S)), rc: await newRecoveryCode(S) };
  },
};
