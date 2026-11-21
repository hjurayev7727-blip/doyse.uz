// v22 (09.10 poll, docs/QARORLAR-v22-rollar.md): telefon paneli — Admin («Bugun · Seminar · Odamlar · Pul · Yana») va
// Ustoz («Bugun · Seminar · Guruhim · Jurnal · Yana»). Mavjud shtab amallari qayta ishlatiladi; bu yerda faqat panelga xos:
//   pn.today  — «Bugun» sahifasi (admin: hamma guruh, ustoz: o'z guruhlari; b.g — bitta guruh)
//   pay.photo — chek rasmi (Telegram file_id → data URL), ko.start — «Talaba ko'zi bilan» sessiyasi (natija yozilmaydi)
// b._au — index.mjs handle() qo'yadi (kim kirgan), mijoz yuborgani e'tiborga olinmaydi.
import { now, dayTK, rnd, sha } from './util.mjs';
import { GROUPS, isGroup } from './game.mjs';
import { ARENA_GRS } from './arena.mjs';
import { tgApi } from './outbox.mjs';
import { openRoomOf, pendList, isOpen } from './room.mjs';
import { ADMIN_ACTIVITY } from './activity.mjs';
import { ADMIN_LEARN } from './learn.mjs';
import { ADMIN_SHTAB21 } from './shtab21.mjs';
import { grSql, memCond, memOf } from './mem.mjs';

const DAY = 864e5,
  KO_TTL = 12 * 3600e3;
const dayStart = (d = dayTK()) => Date.parse(d + 'T00:00:00+05:00');
export const isKo = pk => String(pk || '').startsWith('ko_'); // «Talaba ko'zi» profili — hech narsa yozilmaydi

async function countPk(S, sql, groups, ...args) {
  if (!groups)
    return (
      (
        await S.db
          .prepare(sql.replace('{PK}', '1'))
          .bind(...args)
          .first()
      )?.n || 0
    );
  let n = 0;
  for (const g of groups) {
    const [gs, ...gb] = grSql('pk', g);
    n +=
      (
        await S.db
          .prepare(sql.replace('{PK}', gs))
          .bind(...args, ...gb)
          .first()
      )?.n || 0;
  } // v31: a'zolik
  return n;
}

export const ADMIN_PANEL = {
  async 'pn.today'(S, b) {
    const au = b._au || {},
      admin = !!au.admin;
    let groups = admin ? null : au.groups || [];
    if (b.g) {
      if (!isGroup(b.g) || (!admin && !groups.includes(String(b.g)))) return { err: 'role' };
      groups = [String(b.g)];
    }
    const G = groups || GROUPS,
      d = dayTK(),
      t0 = dayStart(d),
      t = now();
    const out = { ok: 1, role: admin ? 'a' : 't', day: d, groups: G, sys: [...ARENA_GRS, 'MEHMON'] }; // sys: fan dvigateli guruhlari — admin Talabalar ro'yxatida tugmasiz
    out.active = await countPk(S, 'SELECT COUNT(*) n FROM act WHERE day = ? AND {PK}', groups, d);
    out.prem = await countPk(S, 'SELECT COUNT(*) n FROM sub WHERE until > ? AND {PK}', groups, t);
    out.newU = groups
      ? (
          await S.db
            .prepare(
              `SELECT COUNT(*) n FROM mem m WHERE m.ts >= ? AND (${groups.map(g => '(' + memCond(g)[0] + ')').join(' OR ')})`,
            )
            .bind(t0, ...groups.map(g => memCond(g)[1]))
            .first()
        )?.n || 0
      : (await S.db.prepare("SELECT COUNT(*) n FROM tg_user WHERE r = 's' AND ts >= ?").bind(t0).first())?.n || 0;
    // jonli xonalar va kirish so'rovlari
    out.live = [];
    for (const g of G) {
      const room = await openRoomOf(S, g);
      if (room) out.live.push({ gr: g, room, pend: await pendList(S, room) });
    }
    for (const g of G) {
      // ma'ruza (bir nechta guruh) — guruhlaridan birining ustoziga ham
      const lr = await S.get('orl_' + g, '');
      if (!lr || out.live.some(x => x.room === lr)) continue;
      const rm = await S.get('rm_' + lr);
      if (isOpen(rm) && rm.lec) out.live.push({ gr: rm.gr, room: lr, lec: rm.lec, pend: [] });
    }
    // bugungi seminarlar (arxiv)
    const { results: ar } = await S.db
      .prepare('SELECT id, gr, ts, json FROM arch WHERE ts >= ? ORDER BY ts DESC LIMIT 30')
      .bind(t0)
      .all();
    out.sems = ar
      .filter(r => !groups || groups.includes(r.gr))
      .map(r => {
        let j = {};
        try {
          j = JSON.parse(r.json);
        } catch {}
        return { id: r.id, gr: r.gr, ts: r.ts, mid: j.mid || j.m || '', n: (j.studs || []).length };
      });
    if (admin) {
      const m0 = Date.parse(d.slice(0, 8) + '01T00:00:00+05:00'),
        paid =
          "status = 'paid' AND amount > 0 AND method NOT IN ('admin', 'gift', 'stars') AND COALESCE(gr, '') <> 'ak'" /* Akademiya tushumi — alohida */;
      out.revDay =
        (await S.db.prepare(`SELECT COALESCE(SUM(amount), 0) s FROM pay WHERE ${paid} AND done >= ?`).bind(t0).first())
          ?.s || 0;
      out.revMon =
        (await S.db.prepare(`SELECT COALESCE(SUM(amount), 0) s FROM pay WHERE ${paid} AND done >= ?`).bind(m0).first())
          ?.s || 0;
      out.pays = (
        await S.db
          .prepare(
            "SELECT id, gr, name, amount, days, ts FROM pay WHERE status = 'pending' AND method = 'manual' ORDER BY ts LIMIT 30",
          )
          .all()
      ).results;
      out.qr = (await ADMIN_SHTAB21['qr.list'](S, {})).open || 0;
      out.a7 = (
        await S.db
          .prepare('SELECT day, COUNT(*) n FROM act WHERE day >= ? GROUP BY day ORDER BY day')
          .bind(dayTK(t - 6 * 864e5))
          .all()
      ).results; // v33: «7 kunlik faollik» (act_day indeksi)
      const st = (await S.db.prepare("SELECT k, n FROM stat WHERE day = ? AND k IN ('err', 'rr', 'req')").bind(d).all())
        .results;
      const ob = await S.get('ob_stat', null);
      out.alerts = {
        err: st.find(x => x.k === 'err')?.n || 0,
        rr: st.find(x => x.k === 'rr')?.n || 0,
        req: st.find(x => x.k === 'req')?.n || 0,
        obLeft: ob?.left || 0,
        obErr: ob?.err || '',
      };
    }
    if (groups && groups.length === 1) {
      // bitta guruh (ustoz yoki admin guruh tanlaganda): sustlar va vazifa holati
      const g = groups[0];
      try {
        const r = await ADMIN_ACTIVITY['act.inactive'](S, { gr: g });
        out.inactive = (r.list || []).slice(0, 30);
      } catch (e) {
        out.inactive = [];
      }
      try {
        const r = await ADMIN_LEARN['hw.list'](S, { gr: g, limit: 2 });
        out.hw = (r.list || []).map(h => ({ id: h.id, mnom: h.mnom, due: h.due, open: h.open, n: h.n, nd: h.nd }));
      } catch (e) {
        out.hw = [];
      }
    }
    return out;
  },

  // Chek rasmi (qo'lda to'lov): manualOrder saqlagan file_id lar (kv pf_<id>) → birinchisi data URL sifatida
  async 'pay.photo'(S, b) {
    const ids = (await S.get('pf_' + String(b.id || '').replace(/[^A-Za-z0-9]/g, ''))) || [];
    const fid = ids[Number(b.i) || 0];
    if (!fid) return { ok: 1, none: 1, n: ids.length };
    const f = await tgApi(S.env || {}, 'getFile', { file_id: fid });
    if (!f.ok) return { err: 'tg' };
    const r = await fetch(
      (S.env.TG_API || 'https://api.telegram.org') + '/file/bot' + S.env.BOT_TOKEN + '/' + f.result.file_path,
    );
    if (!r.ok) return { err: 'tg' };
    const buf = new Uint8Array(await r.arrayBuffer());
    if (buf.length > 1.5e6) return { err: 'big' };
    let s = '';
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return { ok: 1, n: ids.length, img: 'data:image/jpeg;base64,' + btoa(s) };
  },

  // «Talaba ko'zi bilan»: guruh + Bepul/Premium — vaqtinchalik talaba tokeni (pk = ko_<f|p>_<kim>_<gr>), 12 soat
  async 'ko.start'(S, b) {
    const au = b._au || {},
      g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    if (!au.admin && !(au.groups || []).includes(g)) return { err: 'role' };
    // 13.10 (QARORLAR-QUIZ-NURPAY 66–71): haqiqiy talaba — ustoz o'z guruhidan «ko'zi bilan» (faqat ko'rish); bosh admin — «uning nomidan» (to'liq, jurnal)
    if (b.pk) {
      const pk = String(b.pk),
        m = await memOf(S, pk);
      if (!m || m.gr !== g) return { err: 'pk' };
      const full = au.admin && !au.dk && b.full ? 1 : 0,
        tok = rnd(40, 'abcdefghijklmnopqrstuvwxyz0123456789'),
        exp = now() + (full ? 2 * 3600e3 : KO_TTL);
      await S.set(
        'sk_' + (await sha(tok)),
        full ? { tg: m.tg || 0, pk, gr: g, name: m.name, imp: 1, exp } : { tg: 0, pk, gr: g, name: m.name, ko: 1, exp },
      );
      if (full) await S.set('imp_' + now().toString(36) + '_' + rnd(4), { t: now(), pk, name: m.name, gr: g });
      return { ok: 1, stok: tok, gr: g, tier: full ? 'a' : 'r', name: m.name, full, exp };
    }
    const tier = b.tier === 'p' ? 'p' : 'f',
      who = au.admin ? 'a' : String(au.t || 'w').replace(/[^A-Za-z0-9]/g, '');
    const tok = rnd(40, 'abcdefghijklmnopqrstuvwxyz0123456789');
    await S.set('sk_' + (await sha(tok)), {
      tg: 0,
      pk: 'ko_' + tier + '_' + who + '_' + g,
      gr: g,
      name: 'Talaba ko‘zi',
      ko: 1,
      exp: now() + KO_TTL,
    });
    return { ok: 1, stok: tok, gr: g, tier, exp: now() + KO_TTL };
  },
};
