// 15.11 (8-poll): admin.doyse.uz (apps/admin) uchun yagona kirish — POST /api/admin/call.
// Kirish: Cloudflare Access JWT (Cf-Access-Jwt-Assertion) — imzo, iss, aud, muddat; email → Telegram ID (ADMIN_EMAILS) → SAYT_ADMINS.
// Keyin mavjud ADMIN[a] chaqiriladi (188 amal qayta yozilmaydi). Har yozuv amali jurnalga: aj_<vaqt> — kim (email+tg), qachon, amal, parametrlar, oldin/keyin, natija.
// Env: CF_ACCESS_TEAM_DOMAIN (masalan doyse.cloudflareaccess.com), CF_ACCESS_AUD_ADMIN (admin ilovasi AUD tegi), ADMIN_EMAILS ("a@b.uz=1912830573").
import { DOYSE_AMALLAR } from '@doyse/api/registry';
import { accessKeys, adminIds, adminOf, verifyAccess } from '@doyse/api/access';
import { dayTK, now, rnd } from './util.mjs';
import { LANGS, botDefaults, botOverrides, botTextError, setBotTexts } from './i18n.mjs';

const ids = adminIds;
const WRITE = new Set(DOYSE_AMALLAR.filter(x => x.w).map(x => x.a));
// «yozuv» amalining ko'rish rejimi (v2 ekranlari sahifa ochilganda chaqiradi) — jurnalga yozilmaydi
const VIEW = {
  'liga.rebuild': p => !(p.dry === 0 || p.dry === '0' || p.dry === false),
  'teacher.daily': p => !Number(p.send),
  'grp.link': p => !p.renew,
};
export { verifyAccess, adminOf };

// ---------- admin paneli uchun yangi o'qish amallari (packages/api/src/admin.ts sxemalari) ----------
const iso = t => (t ? new Date(Number(t) < 1e12 ? Number(t) * 1000 : Number(t)).toISOString() : null); // tg_user.ts eski yozuvlarda soniya
const ROL = { s: 'talaba', t: 'ustoz', w: 'ustoz' };
const READ = {
  async 'adm.overview'(S) {
    const t = now(),
      d0 = Date.parse(new Date(t + 5 * 3600e3).toISOString().slice(0, 10)) - 5 * 3600e3,
      m0 = Date.parse(new Date(t + 5 * 3600e3).toISOString().slice(0, 8) + '01') - 5 * 3600e3;
    const q = (sql, ...v) =>
      S.db
        .prepare(sql)
        .bind(...v)
        .first();
    const [u, n, pr, py] = await Promise.all([
      q("SELECT count(*) n FROM tg_user WHERE st = 'ok'"),
      q(
        "SELECT count(*) n FROM tg_user WHERE st = 'ok' AND (ts >= ? OR (ts < 1e12 AND ts >= ?))",
        d0,
        Math.floor(d0 / 1000),
      ),
      q('SELECT count(DISTINCT pk) n FROM sub WHERE until > ?', t),
      q("SELECT coalesce(sum(amount), 0) s, count(*) n FROM pay WHERE status = 'paid' AND coalesce(done, ts) >= ?", m0),
    ]);
    return {
      ok: 1,
      users_total: u?.n || 0,
      users_new_today: n?.n || 0,
      premium_active: pr?.n || 0,
      payments_month_uzs: py?.s || 0,
      payments_month_n: py?.n || 0,
      groups_active: ((await S.get('groups', [])) || []).length,
    };
  },
  async 'adm.users'(S, p) {
    const tg = Number(p.tg),
      q = String(p.q || '')
        .trim()
        .slice(0, 64);
    const r =
      Number.isSafeInteger(tg) && tg > 0
        ? await S.db.prepare('SELECT tg, name FROM tg_user WHERE tg = ?').bind(tg).all()
        : q.length >= 2
          ? await S.db
              .prepare("SELECT tg, name FROM tg_user WHERE name LIKE ? ESCAPE '\\' ORDER BY seen DESC LIMIT 20")
              .bind(q.replace(/[\\%_]/g, m => '\\' + m) + '%')
              .all()
          : { results: [] }; // 16.11 audit: prefiks qidiruv (tg_user_name NOCASE indeksi) — butun jadval skanlanmaydi
    return { ok: 1, list: r.results.map(x => ({ tg: x.tg, name: x.name || '', username: null })) };
  },
  async 'adm.user'(S, p) {
    const tg = Number(p.tg);
    if (!(Number.isSafeInteger(tg) && tg > 0)) return { err: 'tg' };
    const u = await S.db
      .prepare('SELECT tg, r, name, pk, ts, seen, blocked FROM tg_user WHERE tg = ?')
      .bind(tg)
      .first();
    if (!u) return { ok: 1, user: null };
    const pks = (await S.db.prepare('SELECT pk, gr FROM mem WHERE tg = ?').bind(tg).all()).results;
    const all = [...new Set([u.pk, ...pks.map(x => x.pk)].filter(Boolean))],
      qs = all.map(() => '?').join(',') || "''";
    const [sub, pays] = await Promise.all([
      S.db
        .prepare(`SELECT max(until) until FROM sub WHERE pk IN (${qs})`)
        .bind(...all)
        .first(),
      S.db
        .prepare(
          `SELECT id, amount, status, ts, method, days, gr FROM pay WHERE pk IN (${qs}) ORDER BY ts DESC LIMIT 10`,
        )
        .bind(...all)
        .all(),
    ]);
    const until = Number(sub?.until) > now() ? sub.until : null;
    // v2 karta: profillar (pk — Premium/guruh amallari uchun), 14 kunlik faollik
    const f0 = dayTK(now() - 13 * 864e5);
    const act = all.length
      ? (
          await S.db
            .prepare(`SELECT day d, SUM(n) n FROM act WHERE pk IN (${qs}) AND day >= ? GROUP BY day`)
            .bind(...all, f0)
            .all()
        ).results
      : [];
    return {
      ok: 1,
      user: {
        tg: u.tg,
        name: u.name || '',
        username: null,
        rol: ROL[u.r] || null,
        tarif: until ? 'premium' : 'bepul',
        premium_until: iso(until),
        created_at: iso(u.ts),
        last_seen: iso(u.seen),
        blocked: !!u.blocked,
        groups: [...new Set(pks.map(x => x.gr).filter(Boolean))].map(g => ({
          id: g,
          name: g,
          paid_until: null,
          pk: pks.find(x => x.gr === g)?.pk,
        })),
        pks: all,
        act14: days14(now()).map(d => ({ d, n: Number(act.find(x => x.d === d)?.n) || 0 })),
        payments: pays.results.map(x => ({
          id: x.id,
          amount_uzs: Number(x.amount) || 0,
          status: x.status,
          created_at: iso(x.ts),
          method: x.method,
          days: x.days,
          gr: x.gr,
        })),
      },
    };
  },
  // v2 bosh sahifa: bugun / kecha va 14 kunlik tushum (pn.today bilan bir xil «tushum» ta'rifi: sovg'a, Stars, Akademiya kirmaydi)
  async 'adm.home'(S) {
    const t = now(),
      d = dayTK(t),
      t0 = Date.parse(d + 'T00:00:00+05:00'),
      y0 = t0 - 864e5,
      f0 = t0 - 13 * 864e5;
    const q = (sql, ...v) =>
      S.db
        .prepare(sql)
        .bind(...v)
        .first();
    const newU =
      "SELECT count(*) n FROM tg_user WHERE st = 'ok' AND ((ts >= ?1 AND ts < ?2) OR (ts < 1e12 AND ts >= ?1 / 1000 AND ts < ?2 / 1000))";
    const [rd, ry, nd, ny, pr, ad, ay, rs] = await Promise.all([
      q(`SELECT coalesce(sum(amount), 0) s, count(*) n FROM pay WHERE ${PAID} AND done >= ?`, t0),
      q(`SELECT coalesce(sum(amount), 0) s FROM pay WHERE ${PAID} AND done >= ? AND done < ?`, y0, t0),
      q(newU, t0, t + 1),
      q(newU, y0, t0),
      q('SELECT count(DISTINCT pk) n FROM sub WHERE until > ?', t),
      q('SELECT count(*) n FROM act WHERE day = ?', d),
      q('SELECT count(*) n FROM act WHERE day = ?', dayTK(y0)),
      S.db.prepare(`SELECT done, amount FROM pay WHERE ${PAID} AND done >= ?`).bind(f0).all(),
    ]);
    const by = {};
    for (const r of rs.results) {
      const k = dayTK(Number(r.done));
      by[k] = (by[k] || 0) + (Number(r.amount) || 0);
    }
    return {
      ok: 1,
      day: d,
      rev: rd?.s || 0,
      rev_n: rd?.n || 0,
      rev_y: ry?.s || 0,
      new: nd?.n || 0,
      new_y: ny?.n || 0,
      prem: pr?.n || 0,
      active: ad?.n || 0,
      active_y: ay?.n || 0,
      rev14: days14(t).map(k => ({ d: k, s: by[k] || 0 })),
    };
  },
  // v2 «Javob kutmoqda»: qo'lda to'lov cheklari, havola orqali kirish so'rovlari, ustoz arizalari, Akademiya so'rovlari (qarorlar — mavjud amallar)
  async 'adm.queue'(S) {
    const pays = (
      await S.db
        .prepare(
          "SELECT id, pk, gr, name, amount, days, ts FROM pay WHERE status = 'pending' AND method = 'manual' ORDER BY ts LIMIT 50",
        )
        .all()
    ).results;
    // 16.11 audit: chek rasmlari soni — bitta so'rov, ro'yxatning o'zi yuklanmaydi
    const pfk = pays.map(x => 'pf_' + String(x.id).replace(/[^A-Za-z0-9]/g, ''));
    const pfn = pfk.length
      ? new Map(
          (
            await S.db
              .prepare(`SELECT k, json_array_length(v) n FROM kv WHERE k IN (${pfk.map(() => '?').join(',')})`)
              .bind(...pfk)
              .all()
          ).results.map(r => [r.k, Number(r.n) || 0]),
        )
      : new Map();
    pays.forEach((x, i) => {
      x.photos = pfn.get(pfk[i]) || 0;
    });
    const pk = [...new Set(pays.map(x => x.pk))]; // shubha belgisi uchun: shu odamning oldingi qo'lda to'lovlari
    const hist = pk.length
      ? (
          await S.db
            .prepare(
              `SELECT pk, status, count(*) n FROM pay WHERE method = 'manual' AND pk IN (${pk.map(() => '?').join(',')}) GROUP BY pk, status`,
            )
            .bind(...pk)
            .all()
        ).results
      : [];
    const kvs = async pre =>
      (
        await S.db
          .prepare('SELECT v FROM kv WHERE k >= ? AND k < ?')
          .bind(pre, pre + '￿')
          .all()
      ).results
        .map(r => {
          try {
            return JSON.parse(r.v);
          } catch {
            return null;
          }
        })
        .filter(Boolean);
    const [jreq, tq, ak] = await Promise.all([kvs('gj_'), kvs('tq_'), kvs('akr_')]);
    return {
      ok: 1,
      pays,
      hist,
      jreq: jreq.sort((a, b) => a.ts - b.ts),
      tq: tq
        .map(({ tel, ...r }) => ({ ...r, tel: tel ? String(tel).replace(/\d(?=\d{2})/g, '·') : '' }))
        .sort((a, b) => a.ts - b.ts),
      ak: ak.filter(r => r.st === 'new').sort((a, b) => a.ts - b.ts),
    };
  },
  async 'adm.groups'(S) {
    return { ok: 1, list: ((await S.get('groups', [])) || []).map(String) };
  },
};
const PAID = "status = 'paid' AND amount > 0 AND method NOT IN ('admin', 'gift', 'stars') AND COALESCE(gr, '') <> 'ak'";
const days14 = t => Array.from({ length: 14 }, (_, i) => dayTK(t - (13 - i) * 864e5));

const cut = (v, n = 2000) => {
  const s = JSON.stringify(v ?? null);
  return s.length > n ? s.slice(0, n) + '…' : JSON.parse(s);
};
async function journal(S, rec) {
  await S.db
    .prepare('INSERT INTO kv (k, v) VALUES (?, ?)')
    .bind('aj_' + now().toString(36).padStart(9, '0') + '_' + rnd(4), JSON.stringify(rec))
    .run();
}

// b: { a, p: {...}, j?: { before, after, n, sample } } — j: tasdiq oynasida ko'rsatilgan narsa (oldin/keyin, qabul qiluvchilar soni, namuna)
// o: { log — shtab21 logAdmin (index.mjs beradi; to'g'ridan import aylanma bog'liqlik hosil qiladi), keys — test uchun }
export async function adminCall(S, req, ADMIN, o = {}) {
  const { log, keys } = o;
  const env = S.env || {};
  const pl = req.headers.get('x-admin-dev')
    ? null
    : await verifyAccess(
        req.headers.get('cf-access-jwt-assertion'),
        env.CF_ACCESS_TEAM_DOMAIN,
        env.CF_ACCESS_AUD_ADMIN,
        keys ||
          (await accessKeys(env.CF_ACCESS_TEAM_DOMAIN, req.headers.get('cf-access-jwt-assertion')).catch(() => [])),
      );
  // lokal sinov: faqat DEV_ROLES=1 va APP_URL localhost bo'lgan Worker (sayt4.mjs dev.role bilan bir xil shart) — prodda yo'q
  const dev =
    env.DEV_ROLES === '1' &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(env.APP_URL || '') &&
    req.headers.get('x-admin-dev') === '1';
  const adm = dev ? { email: 'dev@localhost', tg: [...ids(env.SAYT_ADMINS)][0] || 1 } : pl && adminOf(env, pl.email);
  if (!adm) return { err: 'auth' };
  if (Number(req.headers.get('Content-Length') || 0) > 2e6) return { err: 'big' }; // 16.11 audit: tana o'qilmasdan oldin
  const raw = await req.text();
  if (raw.length > 2e6) return { err: 'big' }; // index.mjs MAX_ADMIN_BODY bilan bir xil (bk.import)
  let b;
  try {
    b = JSON.parse(raw);
  } catch {
    return { err: 'json' };
  }
  const a = String(b?.a || ''),
    p = b?.p && typeof b.p === 'object' && !Array.isArray(b.p) ? b.p : {},
    j = b?.j && typeof b.j === 'object' ? b.j : undefined;
  const who = { email: adm.email, tg: adm.tg };
  if (a === 'adm.whoami') return { ok: 1, ...who };
  if (a === 'adm.journal') {
    // eng yangisi birinchi; before — sahifalash kaliti
    const before = String(p.before || 'aj_~');
    const r = await S.db
      .prepare("SELECT k, v FROM kv WHERE k >= 'aj_' AND k < ? ORDER BY k DESC LIMIT 100")
      .bind(before)
      .all();
    return { ok: 1, list: r.results.map(x => ({ k: x.k, ...JSON.parse(x.v) })) };
  }
  if (a === 'adm.jlog') {
    // A+ amali (A+ o'z admin_log iga ham yozadi) — umumiy jurnal shu yerda
    await journal(S, {
      t: now(),
      side: p.side === 'doyse' ? 'doyse' : 'aplus',
      who,
      a: String(p.a || '').slice(0, 60),
      p: cut(p.p),
      j: cut(j),
      ok: p.ok ? 1 : 0,
      err: p.err ? String(p.err).slice(0, 200) : undefined,
    });
    return { ok: 1 };
  }
  if (READ[a]) return READ[a](S, p);
  if (a === 'adm.bot.list') {
    // bot matnlari: asl (kod) va admin o'zgartirgani
    const D = botDefaults(),
      O = botOverrides();
    return {
      ok: 1,
      langs: LANGS,
      list: Object.keys(D.uz).map(k => ({
        k,
        ...Object.fromEntries(LANGS.map(L => [L, { def: D[L]?.[k] ?? null, cur: O[L]?.[k] ?? null }])),
      })),
    };
  }
  if (a === 'adm.bot.set') {
    // { lang, k, v } — v bo'sh: asl holiga qaytarish. Buzilgan matn saqlanmaydi.
    const L = String(p.lang || ''),
      k = String(p.k || ''),
      v = p.v == null ? '' : String(p.v).trim(); // forma raqamni son qilib yuborishi mumkin
    if (!LANGS.includes(L) || botDefaults()[L]?.[k] === undefined) return { err: 'kalit' };
    if (v) {
      const e = botTextError(L, k, v);
      if (e) return { err: e };
    }
    const o = (await S.get('txt_bot')) || {},
      before = o[L]?.[k] ?? null;
    o[L] = { ...(o[L] || {}) };
    if (v && v !== botDefaults()[L][k]) o[L][k] = v;
    else delete o[L][k];
    await S.set('txt_bot', o);
    setBotTexts(o); // shu isolate darhol; boshqalari — loadGroups keshi (≤ 1 daqiqa)
    await journal(S, {
      t: now(),
      side: 'doyse',
      who,
      a,
      p: { lang: L, k },
      j: { before: before ?? '(asl matn)', after: o[L][k] ?? '(asl matn)' },
      ok: 1,
    });
    return { ok: 1, k, lang: L, cur: o[L][k] ?? null };
  }
  if (a === 'adm.fan.name') {
    // 8-poll (3): fan nomi — kv fanlar[id].n (fanList kod qiymatini shu bilan almashtiradi); bo'sh — asl nom
    const L = (await ADMIN['fan.st'](S, { _au: { admin: 1 } })).list || [],
      f = L.find(x => x.id === String(p.id || ''));
    if (!f) return { err: 'fan' };
    const n = String(p.n ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    if (n && (n.length < 2 || n.length > 60)) return { err: 'n' };
    const o = (await S.get('fanlar')) || {},
      cur = { ...(o[f.id] || {}) };
    if (n) cur.n = n;
    else delete cur.n;
    o[f.id] = cur;
    await S.set('fanlar', o);
    await S.set('fanv', now()); // stats keshi versiyasi (index.mjs)
    const after = (await ADMIN['fan.st'](S, { _au: { admin: 1 } })).list.find(x => x.id === f.id)?.n;
    await journal(S, { t: now(), side: 'doyse', who, a, p: cut(p), j: { before: f.n, after }, ok: 1 });
    return { ok: 1, id: f.id, n: after };
  }
  if (!ADMIN[a]) return { err: 'unknown' };
  const au = { admin: 1, name: adm.email, tg: adm.tg, gw: 1 };
  const res = await ADMIN[a](S, { ...p, a, _au: au }); // p ichida _au/tok bo'lsa ham ustidan yoziladi
  if (WRITE.has(a) && !VIEW[a]?.(p)) {
    await journal(S, {
      t: now(),
      side: 'doyse',
      who,
      a,
      p: cut(p),
      j: cut(j),
      ok: res && !res.err ? 1 : 0,
      err: res?.err,
    });
    if (log) S.later(log(S, au, a, p, res)); // eski jurnal (al_*) ham to'liq qoladi
  }
  return res;
}
