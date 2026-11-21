// v31 (10.10, docs/QARORLAR-PROFIL-v31.md): seminar guruhi — a'zolik. Talaba: havola/QR bilan qo'shilish (#7, #30), jamoa tanlash (#4, #27, #29),
// ismni bir marta tuzatish (#22). Ustoz/admin: havola + «Yangi havola» (#26), jamoa maksimal soni (#29), jamoaga o'tkazish (#28),
// guruhdan chiqarish va boshqa guruhga o'tish so'rovini tasdiqlash (#25), guruhsizni guruhga qo'shish (#38), akkaunt ko'chirish (#36).
import { now, rnd, rateOk } from './util.mjs';
import { isGroup, GROUPS, GROUP_RE, DEFAULT_TEAMS, SYS_GRS } from './game.mjs';
import { groupCfg } from './group.mjs';
import { canonName, similar } from './names.mjs';
import { checkInitData, getUser, learner, saveUser } from './tg.mjs';
import { enrollments, joinGroup, useEnroll, fanOf, grLabel, fanEnsure } from './fan.mjs';
import { memOf, memByTg, memsOfTg, memSet, grMems, contentGr } from './mem.mjs';
import { stokDropFor } from './stok.mjs';
import { enqueue } from './outbox.mjs';
import { groupActivity } from './activity.mjs';
import { isAdminTg, adminRows } from './auth.mjs';
import { fioClean, fioNeed, fioSet, fioUsed } from './fio.mjs';
import { walletMove } from './hamyon.mjs';
import { silentAt } from './xabarcap.mjs';

const dayTKs = (add = 0) => new Date(Date.now() + 5 * 3600e3 + add).toISOString().slice(0, 10);
async function grpCreate(S, g, until, tid) {
  if (GROUPS.includes(g) || (await S.get('cfg_' + g))) return { err: 'have' };
  const st = (await S.get('groups', null)) || GROUPS.slice();
  if (st.length >= 30) return { err: 'max' };
  await S.set('cfg_' + g, { teams: DEFAULT_TEAMS.slice(), open: [], masof: true, until });
  await S.set('groups', [...st, g]);
  if (!GROUPS.includes(g)) GROUPS.push(g);
  if (tid) {
    const T = await S.get('tch', []),
      t = T.find(x => x.id === tid);
    if (t) {
      t.groups = [...new Set([...(t.groups || []), g])];
      await S.set('tch', T);
    }
  }
  return { ok: 1, gr: g, masof: 1, until };
}
// Soatlik cron: tugash sanasi (cfg.until) o'tgan guruh ro'yxatdan chiqadi; cfg_/lg_ qoladi (arxiv). 103–105 da until yo'q — tegilmaydi.
export async function grpExpire(S) {
  const st = await S.get('groups', null);
  if (!Array.isArray(st)) return;
  await S.load(st.map(g => 'cfg_' + g));
  const d = dayTKs(),
    keep = [];
  for (const g of st) {
    const c = await S.get('cfg_' + g);
    if (!(c?.until && c.until < d)) keep.push(g);
  }
  if (keep.length !== st.length && keep.length) {
    await S.set('groups', keep);
    GROUPS.splice(0, GROUPS.length, ...keep.filter(x => !SYS_GRS.has(x)));
  }
}

const botName = env => env?.BOT_USERNAME || 'doyse_uz_bot';
// guruh ishi — kunlik me'yordan tashqari (xabarcap 'group'), lekin 22:00–08:00 da ovozsiz
const msg = (chat, text, kb) => ({
  m: 'sendMessage',
  p: {
    chat_id: chat,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...silentAt(),
    ...(kb ? { reply_markup: kb } : {}),
  },
});
const esc = s => String(s ?? '').replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
// Jamoalar va band joylar (tmax — ustoz belgilagan maksimal; 0 — cheklovsiz)
export async function teamSeats(S, gr) {
  const c = await groupCfg(S, gr),
    T = c.teams || [],
    tmax = Number(c.tmax) || 0,
    M = await grMems(S, gr);
  return T.map(t => {
    const n = M.filter(m => m.team === t).length;
    return { t, n, full: tmax > 0 && n >= tmax ? 1 : 0 };
  });
}
// Joriy fan a'zoligi (Mini App ochiq fan): enl_ → oxirgi; b.fan ustun
async function curMem(S, tg, fan) {
  const L = await enrollments(S, tg);
  if (!L.length) return null;
  const last = fan || (await S.get('enl_' + tg)) || '';
  const e = L.find(x => x.fan === last || x.gr === last) || L[0];
  return memOf(S, e.pk);
}
async function student(S, b) {
  const d = await checkInitData(b.init, S.env?.BOT_TOKEN);
  if (!d) return { err: 'init' };
  const u = await getUser(S, d.user.id);
  if (!learner(u)) return { err: 'noreg' };
  return { u };
}
// Guruh ustozlari (Telegram) — o'tish so'rovi xabari uchun
async function teachersOf(S, gr) {
  const { groupTeachers } = await import('./tg.mjs');
  try {
    return await groupTeachers(S, gr);
  } catch {
    return [];
  }
}
// 16.11: guruh ochish so'rovi — adminlarga so'rov, ustozga tasdiq/rad javobi (ustoz — tch dagi tg yoki tg_user opt.tid)
async function tchTg(S, tid) {
  if (!tid) return 0;
  const T = ((await S.get('tch', [])) || []).find(x => x.id === tid);
  if (T?.tg) return Number(T.tg);
  const { results } = await S.db.prepare("SELECT tg, opt FROM tg_user WHERE r = 'w' AND blocked = 0").all();
  return (
    Number(
      results.find(u => {
        try {
          return JSON.parse(u.opt || '{}').tid === tid;
        } catch {
          return false;
        }
      })?.tg,
    ) || 0
  );
}
const ddmmyy = d => String(d).split('-').reverse().join('.');
async function grqNotify(S, r, kind, why = '') {
  if (!S.env?.OUTBOX) return;
  const panel = {
    inline_keyboard: [[{ text: 'Panelni ochish', web_app: { url: (S.env.APP_URL || 'https://doyse.uz') + '/panel' } }]],
  };
  if (kind === 'new')
    return enqueue(
      S,
      (await adminRows(S)).map(a =>
        msg(
          a.tg,
          '🆕 <b>Yangi guruh so‘rovi</b>\n' +
            esc(r.name || 'Ustoz') +
            ' <b>' +
            esc(r.g) +
            '</b>-guruhni ' +
            ddmmyy(r.until) +
            ' gacha ochmoqchi.\nTasdiqlash yoki rad etish — panelda, «Guruh so‘rovlari» bo‘limida.',
          panel,
        ),
      ),
    );
  const tg = await tchTg(S, r.t);
  if (!tg) return;
  enqueue(S, [
    kind === 'ok'
      ? msg(
          tg,
          '✅ <b>' +
            esc(r.g) +
            '</b>-guruh ochildi (' +
            ddmmyy(r.until) +
            ' gacha).\nKeyingi qadam — talabalarni taklif qiling: /taklif buyrug‘i guruh havolasini yuboradi.',
          panel,
        )
      : msg(
          tg,
          '❌ <b>' +
            esc(r.g) +
            '</b>-guruh so‘rovi tasdiqlanmadi.' +
            (why ? '\nSabab: ' + esc(why) : '') +
            '\nNomi yoki muddatini tuzatib, panelda qayta so‘rov yuboring.',
          panel,
        ),
  ]);
}
export async function notifyMoveReq(S, q) {
  if (!S.env?.OUTBOX) return;
  const T = await teachersOf(S, q.from),
    txt =
      '🔁 <b>' +
      esc(q.name) +
      '</b> ' +
      esc(q.from) +
      '-guruhdan ' +
      esc(q.to) +
      '-guruhga o‘tmoqchi.\nTasdiqlaysizmi? (Panel → Guruhim → «O‘tish so‘rovlari»)';
  enqueue(
    S,
    T.map(t => msg(t.tg, txt)),
  );
}

// tg_user.gr — joriy fan profili bo'lsa, a'zolik bilan bir xil (cron lar tg_user.gr ni o'qiydi)
async function syncTgu(S, pk) {
  const m = await memOf(S, pk);
  if (m) await S.db.prepare('UPDATE tg_user SET gr = ? WHERE tg = ? AND pk = ?').bind(contentGr(m), m.tg, pk).run();
}
export const PUBLIC_A31 = {
  // Ustoz havolasi (startapp=j_<kod>): seminar guruhiga qo'shiladi; jamoa tanlash kerak bo'lsa — needTeam + jamoalar
  async 'tg.join'(S, b) {
    const x = await student(S, b);
    if (x.err) return x;
    const u = x.u;
    if (!rateOk('tj:' + u.tg, 10)) return { err: 'slow' };
    const code = String(b.code || '')
        .replace(/[^A-Za-z0-9]/g, '')
        .slice(0, 16),
      gr = code && (await S.get('jt_' + code));
    if (!gr || !isGroup(gr)) return { err: 'code' };
    const nf = await fioNeed(S, u.tg, b.name, u.name);
    if (nf?.err) return nf;
    if (nf) u.name = nf.name; // 12.11 (11-qaror): ro'yxat bilan to'liq ism-familiya solishtiriladi
    // v32 (egasi qarori): jurnalda (ustoz ro'yxatida) yo'q talaba — ustoz tasdig'i (panel + bot), shu paytgacha guruhsiz
    const cfg = await groupCfg(S, gr),
      cur = await fanEnsure(S, u, await fanOf(S, gr));
    if (!cur.gr && !(cfg.rosterList || []).some(x => similar(x.name, cur.name))) {
      // ro'yxat bo'sh bo'lsa ham — ustoz ruxsati
      const id = (await S.get('gjp_' + cur.pk)) || rnd(8),
        rq = { id, pk: cur.pk, tg: u.tg, name: cur.name, gr, ts: now() };
      if (!(await S.get('gj_' + id))) {
        await S.set('gj_' + id, rq);
        await S.set('gjp_' + cur.pk, id);
        const { notifyTeachers } = await import('./tg.mjs');
        await notifyTeachers(S, 'tJreq', { g: gr, n: cur.name }, null, {
          inline_keyboard: [
            [
              { text: '✅ Guruhga qo‘shish', callback_data: 'gja_' + id },
              { text: '❌ Rad', callback_data: 'gjn_' + id },
            ],
          ],
        }).catch(() => {});
      }
      const r0 = await useEnroll(
        S,
        u,
        (await enrollments(S, u.tg)).find(e => e.pk === cur.pk),
      );
      return { ...r0, pending: { gr } };
    }
    const j = await joinGroup(S, u, gr);
    const r = await useEnroll(
      S,
      u,
      (await enrollments(S, u.tg)).find(e => e.pk === j.m.pk),
    );
    return {
      ...r,
      joined: j.joined ? 1 : 0,
      transfer: j.transfer ? { from: j.transfer.from, to: j.transfer.to } : null,
      teams: r.needTeam ? await teamSeats(S, r.sgr) : undefined,
    };
  },
  // Jamoa tanlash — faqat bir marta (keyin faqat ustoz o'zgartiradi, #28); to'lgan jamoaga — yo'q (#29)
  async 'tg.team'(S, b) {
    const x = await student(S, b);
    if (x.err) return x;
    const u = x.u;
    const m = await curMem(S, u.tg, String(b.fan || ''));
    if (!m || !m.gr) return { err: 'nogr' };
    const seats = await teamSeats(S, m.gr);
    if (m.team && seats.some(s => s.t === m.team)) return { err: 'set', team: m.team }; // o'chirilgan jamoa bo'lsa — qayta tanlaydi
    const t = String(b.team || ''),
      seat = seats.find(s => s.t === t);
    if (!seat) return { err: 'team' };
    if (seat.full) return { err: 'full', teams: await teamSeats(S, m.gr) };
    await memSet(S, { ...m, team: t });
    return { ok: 1, team: t };
  },
  async 'tg.teams'(S, b) {
    const x = await student(S, b);
    if (x.err) return x;
    const m = await curMem(S, x.u.tg, String(b.fan || ''));
    if (!m || !m.gr) return { err: 'nogr' };
    return { ok: 1, gr: m.gr, label: grLabel(m.gr), team: m.team || '', teams: await teamSeats(S, m.gr) };
  },
  // Ismni bir marta tuzatish (#22) — barcha fanlardagi profilda; keyin faqat admin. 12.11: sayt Profili ham shu amal (init 'ws:<token>'), fan profili bo'lmasa ham
  async 'me.rename'(S, b) {
    const d = await checkInitData(b.init, S.env?.BOT_TOKEN);
    if (!d) return { err: 'init' };
    const u = await getUser(S, d.user.id);
    if (u && !learner(u)) return { err: 'noreg' };
    if (await fioUsed(S, d.user.id)) return { err: 'once' };
    const name = fioClean(b.name);
    if (!name) return { err: 'name' };
    if (!(await fioSet(S, d.user.id, name))) return { err: 'once' };
    const L = u ? await enrollments(S, u.tg) : [],
      e = L.find(x => x.pk === u.pk) || L[0];
    return e ? useEnroll(S, { ...u, name }, e) : { ok: 1, name };
  },
};

const mine = (b, gr) => !b._au || b._au.admin || (b._au.groups || []).includes(gr);
const g0 = b => {
  const g = String(b.gr || '');
  return isGroup(g) && mine(b, g) ? g : '';
};
export const ADMIN_A31 = {
  // Guruh havolasi: mavjud yoki yangi (b.renew — «Yangi havola», eskisi bekor bo'ladi)
  async 'grp.link'(S, b) {
    const g = g0(b);
    if (!g) return { err: 'gr' };
    const c = await groupCfg(S, g);
    if (!c.jtok || b.renew) {
      if (c.jtok) await S.del('jt_' + c.jtok).catch(() => {});
      c.jtok = rnd(10);
      await S.set('cfg_' + g, c);
      await S.set('jt_' + c.jtok, g);
    }
    return {
      ok: 1,
      gr: g,
      code: c.jtok,
      url: 'https://t.me/' + botName(S.env) + '?startapp=j_' + c.jtok,
      tmax: Number(c.tmax) || 0,
      masof: c.masof === true ? 1 : 0,
    };
  },
  // masofaviy guruh (21.10 poll): ro'yxatsiz talaba ham faqat ism yozib darsga kiradi. Faqat YANGI guruh (grp.mnew) — mavjud guruh va
  // undagi talabalar masofaviyga aylanmaydi (egasi 21.10: «avvaldan guruhi bor talabalar masofaviyga qo'shilmaydi»). on yo'q — faqat holat.
  async 'grp.masof'(S, b) {
    const g = g0(b);
    if (!g) return { err: 'gr' };
    const c = await groupCfg(S, g);
    if (b.on != null) {
      if (Number(b.on) && !c.masof) return { err: 'old' }; // eski guruhni masofaviy qilib bo'lmaydi — yangi masofaviy guruh yarating
      c.masof = !!Number(b.on);
      await S.set('cfg_' + g, c);
    }
    return { ok: 1, gr: g, masof: c.masof ? 1 : 0 };
  },
  // 15.11 (8-poll): yangi masofaviy guruh — admin darhol ochadi; ustoz SO'RAYDI (kv grq), admin tasdiqlaydi. Har guruhda tugash sanasi (until):
  // shu sanadan keyin guruh ro'yxatdan avtomatik chiqadi (grpExpire, soatlik cron), ma'lumoti (cfg_) qoladi.
  async 'grp.mnew'(S, b) {
    const g = String(b.gr || '')
        .trim()
        .toUpperCase(),
      until = String(b.until || '').slice(0, 10),
      au = b._au;
    if (!GROUP_RE.test(g) || SYS_GRS.has(g)) return { err: 'gr' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(until) || until <= dayTKs() || until > dayTKs(366 * 864e5)) return { err: 'until' };
    if (GROUPS.includes(g) || (await S.get('cfg_' + g))) return { err: 'have' };
    if (au && !au.admin) {
      const Q = (await S.get('grq', [])) || [];
      if (Q.some(x => x.g === g)) return { err: 'have' };
      if (Q.length >= 20) return { err: 'max' };
      const r = { g, until, t: au.t || '', name: au.name || '', ts: now() };
      await S.set('grq', [...Q, r]);
      await grqNotify(S, r, 'new');
      return { ok: 1, gr: g, pending: 1 };
    }
    return grpCreate(S, g, until, null);
  },
  async 'grp.reqs'(S) {
    return { ok: 1, list: (await S.get('grq', [])) || [] };
  },
  async 'grp.approve'(S, b) {
    const g = String(b.gr || '').toUpperCase(),
      Q = (await S.get('grq', [])) || [],
      r = Q.find(x => x.g === g);
    if (!r) return { err: 'req' };
    const out = await grpCreate(S, g, r.until, r.t);
    if (out.ok || out.err === 'have')
      await S.set(
        'grq',
        Q.filter(x => x.g !== g),
      );
    if (out.ok) await grqNotify(S, r, 'ok');
    return out;
  },
  async 'grp.reject'(S, b) {
    const g = String(b.gr || '').toUpperCase(),
      Q = (await S.get('grq', [])) || [],
      r = Q.find(x => x.g === g);
    if (!r) return { err: 'req' };
    await S.set(
      'grq',
      Q.filter(x => x.g !== g),
    );
    await grqNotify(
      S,
      r,
      'no',
      String(b.sabab || '')
        .trim()
        .slice(0, 200),
    ); // sabab — admin panelidan (ixtiyoriy)
    return { ok: 1 };
  },
  async 'grp.tmax'(S, b) {
    const g = g0(b);
    if (!g) return { err: 'gr' };
    const n = Math.max(0, Math.min(50, Math.round(Number(b.n) || 0))),
      c = await groupCfg(S, g);
    c.tmax = n;
    await S.set('cfg_' + g, c);
    return { ok: 1, tmax: n };
  },
  // Guruh a'zolari jamoa bo'yicha (#40) + o'tish so'rovlari
  async 'mem.list'(S, b) {
    const g = g0(b);
    if (!g) return { err: 'gr' };
    const M = await grMems(S, g),
      seats = await teamSeats(S, g);
    const { results } = await S.db.prepare("SELECT v FROM kv WHERE k >= 'gq_' AND k < 'gq_￿'").all();
    const req = results
      .map(r => {
        try {
          return JSON.parse(r.v);
        } catch {
          return null;
        }
      })
      .filter(q => q && (q.from === g || q.to === g));
    const { results: jr } = await S.db.prepare("SELECT v FROM kv WHERE k >= 'gj_' AND k < 'gj_\uffff'").all(); // v32: havola orqali kirish so'rovlari (jurnalda yo'q)
    const jreq = jr
      .map(r => {
        try {
          return JSON.parse(r.v);
        } catch {
          return null;
        }
      })
      .filter(q => q && q.gr === g);
    return {
      ok: 1,
      gr: g,
      tmax: Number((await groupCfg(S, g)).tmax) || 0,
      teams: seats.map(s => ({ ...s, list: M.filter(m => m.team === s.t).map(m => ({ pk: m.pk, name: m.name })) })),
      none: M.filter(m => !m.team).map(m => ({ pk: m.pk, name: m.name })),
      req,
      jreq,
    };
  },
  async 'mem.team'(S, b) {
    const g = g0(b);
    if (!g) return { err: 'gr' };
    const m = await memOf(S, String(b.pk || ''));
    if (!m || m.gr !== g) return { err: 'pk' };
    const t = String(b.team || '');
    if (t && !((await groupCfg(S, g)).teams || []).includes(t)) return { err: 'team' };
    await memSet(S, { ...m, team: t || null });
    return { ok: 1 };
  },
  async 'mem.kick'(S, b) {
    const g = g0(b);
    if (!g) return { err: 'gr' };
    const m = await memOf(S, String(b.pk || ''));
    if (!m || m.gr !== g) return { err: 'pk' };
    await memSet(S, { ...m, gr: null, team: null });
    await syncTgu(S, m.pk);
    const u = m.tg && (await getUser(S, m.tg));
    if (u && S.env?.OUTBOX)
      enqueue(S, [msg(u.tg, 'ℹ️ Siz ' + esc(g) + '-guruhdan chiqarildingiz. Mashqlar va natijalaringiz saqlanadi.')]);
    return { ok: 1 };
  },
  // 14.10: jurnalda bor, Guruhimda (a'zolikda) yo'q — tg: botda ro'yxatdan o'tgan, gr: hozirgi guruhi ('' — guruhsiz)
  async 'mem.orph'(S, b) {
    const g = g0(b);
    if (!g) return { err: 'gr' };
    const R = await groupActivity(S, g),
      ros = (R.cfg.rosterList || []).length,
      M = await grMems(S, g);
    const fg = await fanOf(S, g),
      mp = new Set(M.map(m => m.pk)),
      mt = new Set(M.map(m => m.tg).filter(Boolean));
    const base = ros ? R.rows.filter(r => r.inRoster) : R.rows.filter(r => !r.one && r.att);
    const list = [];
    for (const r of base) {
      const p = r._p;
      if ([...p.pks].some(k => mp.has(k)) || [...p.tgs].some(t => mt.has(t)) || M.some(m => similar(m.name, r.name)))
        continue;
      let tg = [...p.tgs][0] || 0;
      if (!tg && p.pks.size)
        tg =
          (
            await S.db
              .prepare('SELECT tg FROM tg_user WHERE pk IN (' + [...p.pks].map(() => '?').join(',') + ') LIMIT 1')
              .bind(...p.pks)
              .first()
          )?.tg || 0;
      if (!tg) {
        // faolligi yo'q, lekin botda ro'yxatdan o'tgan — ism bo'yicha, faqat yagona aniq moslik
        const { results: c } = await S.db
          .prepare('SELECT tg, name FROM tg_user WHERE name LIKE ? LIMIT 20')
          .bind(r.name.split(' ')[0].slice(0, 20) + '%')
          .all(); // 22.10: LIKE ≤ 50 bayt
        const hit = c.filter(x => similar(canonName(x.name || ''), r.name));
        if (hit.length === 1) tg = hit[0].tg;
      }
      const u = tg ? await getUser(S, tg) : null,
        ok = u && u.r === 's';
      const cur = ok ? (await memsOfTg(S, tg)).find(m => m.gr && m.fan === fg)?.gr || '' : '';
      list.push({ name: r.name, att: r.att || 0, tg: ok ? tg : 0, gr: cur });
    }
    return { ok: 1, gr: g, list };
  },
  // O'tish so'rovi: eski guruh ustozi (b.gr = from) tasdiqlaydi yoki rad etadi
  async 'mem.move'(S, b) {
    const g = g0(b);
    if (!g) return { err: 'gr' };
    const q = await S.get('gq_' + String(b.pk || ''));
    if (!q || q.from !== g) return { err: 'req' };
    await S.del('gq_' + q.pk);
    const u = await getUser(S, q.tg);
    if (!b.ok) {
      if (u && S.env?.OUTBOX) enqueue(S, [msg(u.tg, '❌ ' + esc(q.to) + '-guruhga o‘tish so‘rovingiz rad etildi.')]);
      return { ok: 1, done: 'no' };
    }
    if (!u) return { err: 'noreg' };
    const jm = await joinGroup(S, u, q.to, { force: 1 });
    await syncTgu(S, jm.m.pk);
    if (S.env?.OUTBOX)
      enqueue(S, [msg(u.tg, '✅ Siz ' + esc(q.to) + '-guruhga o‘tdingiz. Ilovani oching va jamoangizni tanlang.')]);
    return { ok: 1, done: 'ok' };
  },
  // v32: havola so'rovi — ruxsat (guruhga + jurnal ro'yxatiga) yoki rad
  async 'mem.jreq'(S, b) {
    const g = g0(b);
    if (!g) return { err: 'gr' };
    const id = String(b.id || '').replace(/[^A-Za-z0-9]/g, ''),
      rq = id && (await S.get('gj_' + id));
    if (!rq || rq.gr !== g) return { err: 'req' };
    await S.del('gj_' + id);
    await S.del('gjp_' + rq.pk);
    const u = await getUser(S, rq.tg);
    if (!b.ok) {
      if (u && S.env?.OUTBOX)
        enqueue(S, [msg(u.tg, '❌ ' + esc(g) + '-guruhga qo‘shilish so‘rovingiz rad etildi. Mashqlar ochiq qoladi.')]);
      return { ok: 1, done: 'no' };
    }
    if (!u) return { err: 'noreg' };
    const c = await groupCfg(S, g);
    c.rosterList = c.rosterList || [];
    if (!c.rosterList.some(x => similar(x.name, rq.name))) {
      c.rosterList.push({ name: rq.name, team: '' });
      await S.set('cfg_' + g, c);
    }
    const j = await joinGroup(S, u, g, { force: 1 });
    await syncTgu(S, j.m.pk);
    if (S.env?.OUTBOX)
      enqueue(S, [msg(u.tg, '✅ Siz ' + esc(g) + '-guruhga qo‘shildingiz. Ilovani oching va jamoangizni tanlang.')]);
    return { ok: 1, done: 'ok' };
  },
  // Admin: guruhsiz (yoki boshqa guruhdagi) talabani guruh/jamoaga qo'shish (#38)
  async 'mem.add'(S, b) {
    const adm = !b._au || b._au.admin; // 14.10: ustoz — faqat o'z guruhiga va faqat guruhsiz talabani (boshqa guruhdan — o'tish so'rovi orqali)
    const g = adm ? String(b.gr || '') : g0(b);
    if (!isGroup(g)) return { err: adm ? 'gr' : 'role' };
    const tg = Number(b.tg) || (await memOf(S, String(b.pk || '')))?.tg;
    const u = tg && (await getUser(S, tg));
    if (!u || u.r !== 's') return { err: 'noreg' };
    const fgA = await fanOf(S, g);
    if (!adm && (await memsOfTg(S, tg)).some(m => m.gr && m.gr !== g && m.fan === fgA)) return { err: 'other' };
    const t = String(b.team || '');
    if (t && !((await groupCfg(S, g)).teams || []).includes(t)) return { err: 'team' };
    const j = await joinGroup(S, u, g, { force: 1, team: t || null });
    await syncTgu(S, j.m.pk);
    if (S.env?.OUTBOX)
      enqueue(S, [
        msg(
          u.tg,
          '✅ Siz ' +
            esc(g) +
            '-guruhga qo‘shildingiz' +
            (t ? ' (jamoa: <b>' + esc(t) + '</b>)' : '') +
            '. Ilovani oching.',
        ),
      ]);
    return { ok: 1, pk: j.m.pk };
  },
  // Admin: Telegram akkaunt almashsa — eski akkauntning barcha fan profillari yangisiga (#36)
  async 'acct.move'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    const from = Number(b.from),
      to = Number(b.to);
    if (!from || !to || from === to) return { err: 'tg' };
    if (isAdminTg(S, from) || isAdminTg(S, to)) return { err: 'owner' }; // 10.11: SAYT_ADMINS akkaunti ko'chirilmaydi
    const A = await memsOfTg(S, from);
    if (!A.length) return { err: 'none' };
    if ((await memsOfTg(S, to)).some(m => A.some(a => a.fan === m.fan))) return { err: 'busy' }; // yangi akkauntda shu fan profili bor — avval admin hal qiladi
    const uf = await getUser(S, from),
      ut = await getUser(S, to);
    if (!ut) return { err: 'noto' };
    // tg_user.pk — UNIQUE: avval eski akkauntdan bo'shatiladi, keyin yangisiga (bitta batch — yarim ko'chish bo'lmaydi)
    await S.db.batch([
      S.db.prepare("UPDATE tg_user SET st = 'moved', pk = NULL WHERE tg = ?").bind(from),
      S.db
        .prepare("UPDATE tg_user SET r = 's', st = 'ok', pk = ?, gr = ?, name = ? WHERE tg = ?")
        .bind(uf?.pk || A[0].pk, uf?.gr || contentGr(A[0]), uf?.name || A[0].name, to),
      S.db.prepare('UPDATE mem SET tg = ? WHERE tg = ?').bind(to, from),
      S.db.prepare('UPDATE ref SET by_tg = ? WHERE by_tg = ?').bind(to, from),
    ]);
    S._mem?.clear();
    S._gm?.clear();
    await walletMove(S, from, to); // 12.11 (19-qaror): coin hamyoni akkaunt bilan ko'chadi
    await stokDropFor(S, from).catch(() => {});
    await stokDropFor(S, to).catch(() => {});
    return { ok: 1, n: A.length };
  },
};
