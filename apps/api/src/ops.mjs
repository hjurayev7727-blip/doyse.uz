// v9: xizmat amallari — zaxira (eksport/import), kunlik snapshotlar, server holati va taxminiy statistika.
import { now, dayTK, sanitizeBlob, kvUpdate } from './util.mjs';
import { GROUPS, GROUP_RE, isGroup, loadGroups } from './game.mjs';
import { tgErr, dailyTg } from './tg.mjs';
import { PUBLIC_FAN } from './fan.mjs';
import { planOf } from './premium.mjs';

/* ---------------- taxminiy statistika (isolate xotirasida yig'iladi, ~1 daqiqada bir yoziladi) ---------------- */
const CNT = new Map();
let lastFlush = now(),
  pending = 0;
export function count(k, n = 1) {
  CNT.set(k, (CNT.get(k) || 0) + n);
  pending += n;
}
// 06.10: D1 o'qilgan qatorlar hisobi (bepul limit 5 mln/kun) — stat.k = 'rr'; flush chastotasini oshirmaydi
// 13.12 (D1 limiti): yozilgan qatorlar ham (stat.k = 'rw', limit 100 ming/kun) va har amal bo'yicha taqsimot —
// kv 'rrd_<kun>' = {amal: [o'qilgan, so'rovlar, yozilgan]} (flush'da bitta qator bilan birlashtiriladi)
const TAG = new Map();
const tagAdd = (tag, i, n) => {
  const k = String(tag || '-').slice(0, 40),
    x = TAG.get(k) || [0, 0, 0];
  x[i] += n;
  TAG.set(k, x);
};
export function tagReq(tag) {
  tagAdd(tag, 1, 1);
}
export function countRows(n, tag, w) {
  n = Number(n) || 0;
  w = Number(w) || 0;
  if (n > 0) CNT.set('rr', (CNT.get('rr') || 0) + n);
  if (w > 0) CNT.set('rw', (CNT.get('rw') || 0) + w);
  if (n > 0) tagAdd(tag, 0, n);
  if (w > 0) tagAdd(tag, 2, w);
}
const meta = (r, own) => countRows(r?.meta?.rows_read, own?.tag, r?.meta?.rows_written);
// D1 ni o'rab, har all()/run()/first()/batch() natijasidagi meta.rows_read ni hisoblaydi; own — Store (own.tag — joriy amal nomi)
export function meterDb(db, own) {
  if (!db || db.__m) return db;
  const wrap = st =>
    new Proxy(st, {
      get(t, p) {
        if (p === '__raw') return t;
        if (p === 'bind') return (...a) => wrap(t.bind(...a));
        const v = t[p];
        if (p === 'all' || p === 'run')
          return async (...a) => {
            const r = await v.apply(t, a);
            meta(r, own);
            return r;
          };
        // 16.11 audit: first() meta bermaydi — all() orqali (COUNT(*) skanlari ham hisobga kiradi); first('ustun') — shu ustun qiymati
        if (p === 'first')
          return async col => {
            const r = await t.all();
            meta(r, own);
            const row = r?.results?.[0] ?? null;
            return col == null ? row : (row?.[col] ?? null);
          };
        return typeof v === 'function' ? v.bind(t) : v;
      },
    });
  return new Proxy(db, {
    get(t, p) {
      if (p === '__m') return true;
      if (p === 'prepare') return q => wrap(t.prepare(q));
      if (p === 'batch')
        return async list => {
          const r = await t.batch(list.map(x => x?.__raw || x));
          for (const x of r || []) meta(x, own);
          return r;
        };
      const v = t[p];
      return typeof v === 'function' ? v.bind(t) : v;
    },
  });
}
// 13.12: kunlik amal taqsimotini qo'shib boradi (eski qiymat + yangi, kalit bo'yicha yig'indi)
const TAG_SQL = `INSERT INTO kv (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v = (
  SELECT json_group_object(t, json(x)) FROM (
    SELECT t, json_array(SUM(a), SUM(b), SUM(c)) x FROM (
      SELECT key t, json_extract(value, '$[0]') a, json_extract(value, '$[1]') b, json_extract(value, '$[2]') c FROM json_each(kv.v)
      UNION ALL SELECT key, json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]') FROM json_each(excluded.v)
    ) GROUP BY t))`;
/** Bugungi (yoki berilgan kun) eng ko'p o'qigan amallar: [{a, rr, n, rw}] */
export async function d1Top(S, day = dayTK(), lim = 15) {
  const m = (await S.get('rrd_' + day)) || {};
  return Object.entries(m)
    .map(([a, x]) => ({ a, rr: x?.[0] || 0, n: x?.[1] || 0, rw: x?.[2] || 0 }))
    .sort((p, q) => q.rr - p.rr)
    .slice(0, lim);
}
export async function flush(S, force) {
  if (!pending || (!force && now() - lastFlush < 60e3 && pending < 300)) return;
  const day = dayTK(),
    rows = [...CNT.entries()],
    tags = [...TAG.entries()];
  CNT.clear();
  TAG.clear();
  pending = 0;
  lastFlush = now();
  try {
    await S.db.batch([
      ...rows.map(([k, n]) =>
        S.db
          .prepare('INSERT INTO stat (day, k, n) VALUES (?, ?, ?) ON CONFLICT(day, k) DO UPDATE SET n = n + excluded.n')
          .bind(day, k, n),
      ),
      ...(tags.length ? [S.db.prepare(TAG_SQL).bind('rrd_' + day, JSON.stringify(Object.fromEntries(tags)))] : []),
    ]);
  } catch {
    rows.forEach(([k, n]) => {
      count(k, n);
    });
    for (const [k, x] of tags)
      x.forEach((n, i) => {
        if (n) tagAdd(k, i, n);
      });
  }
}
export async function logErr(S, where, e) {
  try {
    const x = { t: now(), w: String(where).slice(0, 40), m: String(e?.message || e).slice(0, 200) };
    await kvUpdate(S, 'errs', [], list => [x, ...(Array.isArray(list) ? list : [])].slice(0, 30)); // 16.11 audit: parallel xatolar bir-birini o'chirmaydi
    await tgErr(S, where, String(e?.message || e).slice(0, 200));
  } catch {}
}

/* ---------------- snapshotlar ---------------- */
const CFG_KEYS = "((k >= 'cfg_' AND k < 'cfg_\uffff') OR (k >= 'lg_' AND k < 'lg_\uffff') OR k = 'groups')";
// 16.11 audit: to'lov, obuna va Telegram foydalanuvchilari ham kunlik snapshotga (migrate_v35_audit.sql); tiklash — qo'lda (bk.restore tegmaydi)
const SNAP_X = [
  ['snap_sub', 'sub', 'pk, until, trial, src, ts'],
  ['snap_pay', 'pay', 'id, pk, gr, name, method, amount, days, status, ext, note, ts, done'],
  ['snap_tgu', 'tg_user', 'tg, r, lang, phone, gr, name, pk, st, tmp, opt, ts, seen, blocked'],
];
export async function takeSnapshot(S, label) {
  const db = S.db;
  await db.batch([
    db.prepare('DELETE FROM snap_kv WHERE day = ?').bind(label),
    db.prepare('DELETE FROM snap_arch WHERE day = ?').bind(label),
    db.prepare('DELETE FROM snap_prog WHERE day = ?').bind(label),
    ...SNAP_X.map(([t]) => db.prepare(`DELETE FROM ${t} WHERE day = ?`).bind(label)),
    ...SNAP_X.map(([t, src, c]) => db.prepare(`INSERT INTO ${t} (day, ${c}) SELECT ?, ${c} FROM ${src}`).bind(label)),
    db.prepare(`INSERT INTO snap_kv (day, k, v) SELECT ?, k, v FROM kv WHERE ${CFG_KEYS}`).bind(label),
    db.prepare('INSERT INTO snap_arch (day, id, gr, ts, json) SELECT ?, id, gr, ts, json FROM arch').bind(label),
    db.prepare('INSERT INTO snap_prog (day, k, ts, json, ph) SELECT ?, k, ts, json, ph FROM prog').bind(label),
  ]);
  return label;
}
export async function pruneSnapshots(S, keepDays = 14) {
  const cut = dayTK(now() - keepDays * 864e5);
  await S.db.batch(
    ['snap_kv', 'snap_arch', 'snap_prog', ...SNAP_X.map(x => x[0])].map(t =>
      S.db.prepare(`DELETE FROM ${t} WHERE day < ?`).bind(cut),
    ),
  );
}

// 16.11 audit: kv cheksiz o'smasin — bir martalik belgilar va eskirgan yozuvlar muddati. [boshi, oxiri, shart, qiymat]
// Belgilar qiymati — yozilgan vaqt (ms, matn); en_<tg> (raqamli — eski profil ro'yxati) tegilmaydi: faqat en_<harf>… kunlik belgilar
const D_ = 864e5,
  NUM = 'CAST(v AS INTEGER) < ?';
export const kvTtl = t => [
  ['en_a', 'en_{', NUM, t - 14 * D_], // engage kunlik belgilari (en_am_<kun>, en_ev_<kun>, …)
  ['wb3_', 'wb3_\uffff', NUM, t - 30 * D_],
  ['wb7_', 'wb7_\uffff', NUM, t - 90 * D_], // win-back haftalik/oylik belgilar
  ['rg_', 'rg_\uffff', NUM, t - 90 * D_], // ro'yxatdan o'tish eslatmasi
  ['sk_', 'sk_\uffff', "json_extract(v, '$.exp') < ?", t], // talaba tokenlari (muddati o'tgan)
  ['apk_', 'apk_\uffff', "(v = '1' OR json_extract(v, '$.t') < ?)", t - 30 * D_], // A+ ko'prigi bir martalik kalitlari
  ['pg_', 'pg_\uffff', NUM, t - 30 * D_],
  ['prf_', 'prf_\uffff', NUM, t - 30 * D_], // to'lov batch belgilari
  ['aj_', 'aj_' + (t - 365 * D_).toString(36).padStart(9, '0'), 'length(k) > ?', 0], // admin jurnali — 1 yil (kalitda vaqt)
  ['od_', 'od_￿', "json_extract(v, '$.t') < ?", t - 30 * D_], // 28.11: ochiq dars pulti kanallari — 30 kun
  ['odv_', 'odv_￿', "json_extract(v, '$.t') < ?", t - 30 * D_],
  ['ods_', 'ods_￿', "COALESCE(json_extract(v, '$.at'), 0) < ?", t - 30 * D_],
];
// Kunlik cron: snapshot + eski snapshot/statistika/xonalarni tozalash
export async function daily(S) {
  await loadGroups(S);
  await takeSnapshot(S, dayTK());
  await pruneSnapshots(S, 14);
  await S.db.batch([
    S.db.prepare('DELETE FROM stat WHERE day < ?').bind(dayTK(now() - 60 * 864e5)),
    S.db.prepare("DELETE FROM kv WHERE k >= 'rrd_' AND k < ?").bind('rrd_' + dayTK(now() - 30 * 864e5)), // 13.12: amal taqsimoti — 30 kun
    S.db
      .prepare(
        "DELETE FROM kv WHERE ((k >= 'lfi_' AND k < 'lfi_\uffff') OR (k >= 'pf_' AND k < 'pf_\uffff')) AND json_extract(v, '$.until') < ?",
      )
      .bind(now()),
    S.db
      .prepare("DELETE FROM kv WHERE (k >= 'kd_' AND k < 'kd_\uffff') AND k < ?")
      .bind('kd_' + dayTK(now() - 7 * 864e5)), // kunlik ish belgilari (kd_<kun>_<pk>)
    S.db.prepare("DELETE FROM kv WHERE (k >= 'fub_' AND k < ?)").bind('fub_' + dayTK(now() - 2 * 864e5)), // v30: umumiy bepul Blits belgilari
    S.db.prepare("DELETE FROM kv WHERE (k >= 'zp_' AND k < ?)").bind('zp_' + dayTK(now() - 2 * 864e5)), // o'yinlar v3: kunlik bepul zanjirlar
    S.db
      .prepare("DELETE FROM kv WHERE (k >= 'img_' AND k < 'img_\uffff') AND json_extract(v, '$.t') < ?")
      .bind(now() - 7 * 864e5), // v30: ulashish rasmlari (7 kun)
    S.db
      .prepare("DELETE FROM kv WHERE (k >= 'gac_' AND k < 'gac_\uffff') AND json_extract(v, '$.t') < ?")
      .bind(now() - 3 * 864e5), // 20.11: AI suhbat keshi (3 kun)
    S.db
      .prepare("DELETE FROM kv WHERE (k >= 'gaiu_' AND k < ?)")
      .bind('gaiu_' + new Date(now() - 2 * 864e5).toISOString().slice(0, 10)), // kirganlarning kunlik AI hisoblagichi
    S.db.prepare("DELETE FROM kv WHERE (k >= 'rl_' AND k < 'rl_\uffff') OR (k >= 'adc_' AND k < 'adc_\uffff')"),
    S.db
      .prepare("DELETE FROM kv WHERE k >= 'lr_' AND k < 'lr_\uffff' AND CAST(json_extract(v, '$.ts') AS INTEGER) < ?")
      .bind(now() - 864e5), // jonli xonalar: 1 kundan eski
    // 15.12: dars ovozlari va javoblari (drv_/dra_/drm_, kalitda PIN) — xonasi o'chirilgach
    S.db.prepare(
      "DELETE FROM kv WHERE k >= 'dr' AND k < 'ds' AND substr(k, 1, 4) IN ('drv_', 'dra_', 'drm_', 'drb_') AND NOT EXISTS (SELECT 1 FROM kv r WHERE r.k >= 'lr_' AND r.k < 'lr_\uffff' AND instr(kv.k, '_' || substr(r.k, 4) || '_') > 0)",
    ),
    S.db.prepare(
      "DELETE FROM kv WHERE k >= 'la_' AND k < 'la_\uffff' AND ('lr_' || substr(k, 4, 6)) NOT IN (SELECT k FROM kv WHERE k >= 'lr_' AND k < 'lr_\uffff')",
    ), // xavfsizlik: cheklov hisoblagichlari va admin kodlari kunlik tozalanadi
    S.db
      .prepare(
        "DELETE FROM kv WHERE ((k >= 'wl_' AND k < 'wl_\uffff') AND json_extract(v, '$.t') < ?) OR ((k >= 'ws_' AND k < 'ws_\uffff' OR k >= 'wo_' AND k < 'wo_\uffff') AND json_extract(v, '$.exp') < ?)",
      )
      .bind(now() - 864e5, now()), // sayt: eskirgan kirish so'rovlari va sessiyalar
    S.db.prepare('DELETE FROM cap WHERE substr(day, -10) < ?').bind(dayTK(now() - 30 * 864e5)), // 16.11 audit: xabar me'yori hisoblari ('<kun>', 'x:<kun>', 'hm:<kun>') — 30 kun
    ...kvTtl(now()).map(([a, b, cond, x]) =>
      S.db.prepare(`DELETE FROM kv WHERE k >= ? AND k < ? AND ${cond}`).bind(a, b, x),
    ),
  ]);
  await flush(S, true);
  try {
    await pubStats(S, true);
  } catch (e) {
    console.error('pub_stats', e?.stack || e);
  }
  await dailyTg(S);
}

// sayt v2 (08.11): doyse.uz uchun ochiq yig'ma raqamlar — shaxsiy ma'lumotsiz, kuniga 1 marta (daily) hisoblanadi; fanlar holati — jonli reestr
export async function pubStats(S, force = false) {
  let n = await S.get('pub_stats');
  if (force || !n) {
    const one = sql =>
      S.db
        .prepare(sql)
        .first()
        .then(r => Number(r?.n) || 0);
    n = {
      talaba: await one("SELECT COUNT(*) n FROM tg_user WHERE r = 's' AND blocked = 0"),
      ustoz: await one("SELECT COUNT(*) n FROM tg_user WHERE r IN ('t', 'w')"),
      dars: await one('SELECT COUNT(*) n FROM arch'),
      javob: await one('SELECT COALESCE(SUM(n), 0) n FROM act'),
      t: now(),
    };
    await S.set('pub_stats', n);
  }
  const { fans } = await PUBLIC_FAN['fan.reg'](S, null, true),
    P = await planOf(S); // 14.11: sayt katalogi — «Tez kunda» fanlari bilan
  // 16.11: mw / vw — Premium / VIP chizilgan «odatiy narxi» (0 — ko'rsatilmaydi); v — VIP narxi (PLAN_DEF.vip_price ← ulush.mjs VIP.narx); exam — milliy sertifikat imtihoni sanasi (kv exam_date, admin `exam.set`; bo'sh — sayt o'z konstantasini oladi)
  const ex = await S.get('exam_date');
  return {
    ok: 1,
    n,
    p: {
      m: P.price,
      mw: P.was || 0,
      y: P.yr_on ? P.yr_price : 0,
      q: P.q_on ? P.q_price : 0, // 18.12: sotuv sahifasi — mehmonga ham 3 oylik narxi
      trial: P.trial || 0,
      v: P.vip_price || 0,
      vq: P.vip_q_price || 0, // 18.12: VIP 3 oylik / yillik
      vy: P.vip_y_price || 0,
      vw: P.vip_was || 0,
    },
    exam: EXAM_RE.test(String(ex || '')) ? ex : '',
    fans: fans.map(f => ({ id: f.id, n: f.n, c: f.c, st: f.st, q: f.q || 0, m: f.m || 0, kurs: f.kurs || 1 })),
  };
}

// 16.11 audit («bugun 9 ta xato»): oxirgi xatolar turi bo'yicha guruhlab — eng ko'p uchragani birinchi
export const errTop = list =>
  Object.values(
    (Array.isArray(list) ? list : []).reduce((a, e) => {
      const k = e.w + '|' + String(e.m).replace(/\d+/g, '#').slice(0, 80);
      (a[k] ||= { w: e.w, m: e.m, n: 0, last: 0 }).n++;
      a[k].last = Math.max(a[k].last, e.t);
      return a;
    }, {}),
  ).sort((x, y) => y.n - x.n);
const EXAM_RE = /^\d{4}-\d{2}-\d{2}$/;
/* ---------------- admin amallari ---------------- */
const J = s => JSON.stringify(s);
export const ADMIN_OPS = {
  // Eksport bo'laklab: part = kv | arch | prog; off — sahifa boshi. JSON qayta tahlil qilinmaydi.
  async 'bk.export'(S, b) {
    const part = String(b.part || ''),
      off = Math.max(0, Number(b.off) || 0);
    if (part === 'kv') {
      const { results } = await S.db.prepare(`SELECT k, v FROM kv WHERE ${CFG_KEYS} ORDER BY k`).all();
      return (
        '{"ok":1,"part":"kv","next":null,"rows":[' + results.map(r => '[' + J(r.k) + ',' + r.v + ']').join(',') + ']}'
      );
    }
    if (part === 'arch' || part === 'prog') {
      const lim = part === 'arch' ? 40 : 200;
      const sql =
        part === 'arch'
          ? 'SELECT id, gr, ts, json FROM arch ORDER BY rowid LIMIT ? OFFSET ?'
          : 'SELECT k, ts, json, ph FROM prog ORDER BY k LIMIT ? OFFSET ?';
      const { results } = await S.db.prepare(sql).bind(lim, off).all();
      const rows = results.map(r =>
        part === 'arch'
          ? '{"id":' + J(r.id) + ',"gr":' + J(r.gr) + ',"ts":' + (Number(r.ts) || 0) + ',"json":' + r.json + '}'
          : '{"k":' + J(r.k) + ',"ts":' + (Number(r.ts) || 0) + ',"ph":' + J(r.ph || null) + ',"json":' + r.json + '}',
      );
      return (
        '{"ok":1,"part":' +
        J(part) +
        ',"next":' +
        (results.length === lim ? off + lim : 'null') +
        ',"rows":[' +
        rows.join(',') +
        ']}'
      );
    }
    if (part === 'sub' || part === 'pay') {
      // v14: obuna va to'lovlar ham zaxiraga
      const lim = 500,
        { results } = await S.db
          .prepare(
            part === 'sub'
              ? 'SELECT * FROM sub ORDER BY pk LIMIT ? OFFSET ?'
              : 'SELECT * FROM pay ORDER BY id LIMIT ? OFFSET ?',
          )
          .bind(lim, off)
          .all();
      return { ok: 1, part, next: results.length === lim ? off + lim : null, rows: results };
    }
    return { err: 'part' };
  },

  // Import bo'laklab (shtab avval bk.snap bilan zaxira oladi). Faqat cfg_/lg_ kalitlari, arxiv va progress.
  async 'bk.import'(S, b) {
    const part = String(b.part || ''),
      rows = Array.isArray(b.rows) ? b.rows.slice(0, 250) : [];
    const st = [];
    if (part === 'kv') {
      // v10: guruhlar ro'yxati avval (cfg_/lg_ kalitlari shu ro'yxat bo'yicha tekshiriladi)
      const gr = rows.find(r => Array.isArray(r) && r[0] === 'groups' && Array.isArray(r[1]));
      if (gr) {
        const list = [...new Set(gr[1].map(String).filter(x => GROUP_RE.test(x)))].slice(0, 30);
        if (list.length) {
          st.push(
            S.db
              .prepare("INSERT INTO kv (k, v) VALUES ('groups', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v")
              .bind(J(list)),
          );
          GROUPS.splice(0, GROUPS.length, ...list);
        }
      }
      for (const r of rows) {
        const [k, v] = Array.isArray(r) ? r : [];
        if (
          !/^(cfg|lg)_[0-9A-Za-z-]{1,12}$/.test(String(k)) ||
          !isGroup(String(k).slice(String(k).indexOf('_') + 1)) ||
          !v ||
          typeof v !== 'object'
        )
          continue;
        st.push(
          S.db.prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind(k, J(v)),
        );
      }
    } else if (part === 'arch') {
      for (const r of rows) {
        if (!r || !r.json || typeof r.json !== 'object' || !isGroup(String(r.gr))) continue;
        const id = String(r.id || '')
            .replace(/[^A-Za-z0-9_]/g, '')
            .slice(0, 40),
          json = J(r.json);
        if (!id || json.length > 90000) continue;
        st.push(
          S.db
            .prepare('INSERT OR REPLACE INTO arch (id, gr, ts, json) VALUES (?, ?, ?, ?)')
            .bind(id, String(r.gr), Number(r.ts) || 0, json),
        );
      }
    } else if (part === 'prog') {
      for (const r of rows) {
        if (!r || !/^a:[0-9A-Za-z-]{1,12}:.{1,40}$/.test(String(r.k))) continue;
        const blob = sanitizeBlob(r.json);
        if (!blob) continue;
        const ph = /^[0-9a-f]{64}(@a:[^@]{1,60})?$/.test(String(r.ph || '')) ? r.ph : null;
        st.push(
          S.db
            .prepare('INSERT OR REPLACE INTO prog (k, ts, json, ph) VALUES (?, ?, ?, ?)')
            .bind(String(r.k), Number(r.ts) || 0, J(blob), ph),
        );
      }
    } else if (part === 'sub') {
      // v14: obuna — muddati kattasi qoladi
      for (const r of rows) {
        if (!r || !/^a:[0-9A-Za-z-]{1,12}:.{1,40}$/.test(String(r.pk)) || !(Number(r.until) > 0)) continue;
        st.push(
          S.db
            .prepare(
              'INSERT INTO sub (pk, until, trial, src, ts) VALUES (?, ?, ?, ?, ?) ON CONFLICT(pk) DO UPDATE SET until = MAX(sub.until, excluded.until), trial = MAX(sub.trial, excluded.trial), src = CASE WHEN excluded.until > sub.until THEN excluded.src ELSE sub.src END',
            )
            .bind(
              String(r.pk),
              Number(r.until),
              r.trial ? 1 : 0,
              String(r.src || '').slice(0, 20) || null,
              Number(r.ts) || 0,
            ),
        );
      }
    } else if (part === 'pay') {
      // v14: to'lovlar — mavjudi o'zgarmaydi (faqat yo'qlari qo'shiladi)
      for (const r of rows) {
        if (!r || !/^[A-Za-z0-9_-]{1,40}$/.test(String(r.id)) || !r.pk || !r.method || !(Number(r.ts) > 0)) continue;
        st.push(
          S.db
            .prepare(
              'INSERT OR IGNORE INTO pay (id, pk, gr, name, method, amount, days, status, ext, note, ts, done) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            )
            .bind(
              String(r.id),
              String(r.pk).slice(0, 80),
              r.gr == null ? null : String(r.gr).slice(0, 12),
              r.name == null ? null : String(r.name).slice(0, 60),
              String(r.method).slice(0, 12),
              Number(r.amount) || 0,
              Number(r.days) || 0,
              String(r.status || 'new').slice(0, 10),
              r.ext == null ? null : String(r.ext).slice(0, 80),
              r.note == null ? null : String(r.note).slice(0, 200),
              Number(r.ts),
              r.done == null ? null : Number(r.done) || null,
            ),
        );
      }
    } else return { err: 'part' };
    if (st.length) await S.db.batch(st);
    S.cache.clear();
    return { ok: 1, n: st.length };
  },

  async 'bk.snap'(S, b) {
    const lbl =
      dayTK() +
      '-' +
      (String(b.label || 'qolda')
        .replace(/[^a-z0-9]/gi, '')
        .slice(0, 12) || 'qolda') +
      '-' +
      new Date(now() + 5 * 3600e3).toISOString().slice(11, 16).replace(':', '');
    return { ok: 1, day: await takeSnapshot(S, lbl) };
  },

  async 'bk.snaps'(S) {
    const { results } = await S.db
      .prepare(`SELECT day, SUM(a) a, SUM(p) p, SUM(k) k FROM (
      SELECT day, COUNT(*) a, 0 p, 0 k FROM snap_arch GROUP BY day UNION ALL
      SELECT day, 0, COUNT(*), 0 FROM snap_prog GROUP BY day UNION ALL
      SELECT day, 0, 0, COUNT(*) FROM snap_kv GROUP BY day) GROUP BY day ORDER BY day DESC LIMIT 40`)
      .all();
    return { ok: 1, list: results };
  },

  async 'bk.restore'(S, b) {
    const day = String(b.day || '').slice(0, 40);
    const has = await S.db.prepare('SELECT COUNT(*) n FROM snap_kv WHERE day = ?').bind(day).first();
    if (!has || !has.n) return { err: 'nosnap' };
    const pre = await takeSnapshot(
      S,
      dayTK() + '-tiklashdan-oldin-' + new Date(now() + 5 * 3600e3).toISOString().slice(11, 16).replace(':', ''),
    );
    await S.db.batch([
      S.db.prepare(`DELETE FROM kv WHERE ${CFG_KEYS}`),
      S.db.prepare('INSERT INTO kv (k, v) SELECT k, v FROM snap_kv WHERE day = ?').bind(day),
      // v14: arxiv va progress birlashtiriladi — snapshotdan keyin qo'shilgan arxiv, ro'yxatdan o'tgan talabalar,
      //      yangiroq progress va PIN xeshlari o'chmaydi; faqat yo'qolgan yoki eskiroq yozuvlar tiklanadi
      S.db
        .prepare('INSERT OR REPLACE INTO arch (id, gr, ts, json) SELECT id, gr, ts, json FROM snap_arch WHERE day = ?')
        .bind(day),
      S.db
        .prepare(`INSERT INTO prog (k, ts, json, ph) SELECT k, ts, json, ph FROM snap_prog WHERE day = ?
        ON CONFLICT(k) DO UPDATE SET ts = excluded.ts, json = excluded.json, ph = COALESCE(prog.ph, excluded.ph) WHERE COALESCE(prog.ts, 0) < COALESCE(excluded.ts, 0)`)
        .bind(day),
    ]);
    S.cache.clear();
    return { ok: 1, pre };
  },

  // Server holati paneli
  async 'srv.stat'(S) {
    const t0 = Date.now();
    await S.db.prepare('SELECT 1').first();
    const d1ms = Date.now() - t0;
    await flush(S, true);
    const today = dayTK(),
      yday = dayTK(now() - 864e5);
    const { results: st } = await S.db
      .prepare('SELECT day, k, n FROM stat WHERE day IN (?, ?)')
      .bind(today, yday)
      .all();
    const agg = d => Object.fromEntries(st.filter(r => r.day === d).map(r => [r.k, r.n]));
    const cnt = await S.db
      .prepare(
        'SELECT (SELECT COUNT(*) FROM arch) a, (SELECT COUNT(*) FROM prog) p, (SELECT COUNT(*) FROM log) l, (SELECT MAX(day) FROM snap_kv) s',
      )
      .first();
    const rooms = [];
    for (const g of GROUPS) {
      const code = await S.get('or_' + g, '');
      if (!code) continue;
      const r = await S.get('rm_' + code);
      if (!r || r.ended) continue;
      let conn = null;
      try {
        if (S.env?.HUB)
          conn = await (await S.env.HUB.get(S.env.HUB.idFromName(code)).fetch('https://hub/info?room=' + code)).json();
      } catch {}
      const n = Number(await S.get('rn_' + code, 0));
      rooms.push({ gr: g, room: code, mid: r.mid, ph: r.ph, idle: now() - (r.t || 0), joined: n, ws: conn });
    }
    return {
      ok: 1,
      v: 10,
      d1ms,
      today: agg(today),
      yday: agg(yday),
      day: today,
      limits: { req: 100000, doreq: 100000, d1w: 100000, d1r: 5000000 },
      counts: cnt,
      d1Top: await d1Top(S, today, 20), // 13.12: bugun eng ko'p o'qigan amallar [{a, rr, n, rw}]
      rooms,
      errs: await S.get('errs', []),
      slow: await S.get('slowlog', []),
      errTop: errTop(await S.get('errs', [])),
      sv: now(),
    };
  },

  // Milliy sertifikat imtihoni sanasi (sayt «STATS.exam»): {date:'YYYY-MM-DD'} yoki {date:''} — o'chirish. fanv oshadi — sayt statistikasi keshi yangilanadi
  async 'exam.set'(S, b) {
    const d = String(b.date ?? '').trim();
    if (d && !(EXAM_RE.test(d) && !Number.isNaN(Date.parse(d + 'T00:00:00Z')))) return { err: 'date' };
    if (d) await S.set('exam_date', d);
    else await S.del('exam_date');
    await S.set('fanv', now()); // stats keshi versiyasi (index.mjs)
    return { ok: 1, date: d };
  },
  async 'srv.errclear'(S) {
    await S.set('errs', []);
    return { ok: 1 };
  },
};
