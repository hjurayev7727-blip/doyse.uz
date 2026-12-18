// Guruh sozlamalari (jamoalar, ochiq missiyalar), liga, arxiv, talaba progressi.
import { now, sha, str, cleanTeam, normName, uniq, rateOk, sanitizeBlob, kvUpdate } from './util.mjs';
import {
  stageCounts,
  langOf,
  GROUPS,
  GROUP_RE,
  DEFAULT_TEAMS,
  SYS_GRS,
  isGroup,
  isMission,
  isOpenItem,
  openEvidenceIds,
  evidenceDocs,
  bankFor,
  bankAll,
} from './game.mjs';
import { openRoomOf, notify } from './room.mjs';
import { canonName } from './names.mjs';
import { stokGet } from './stok.mjs';
import { notifyMission } from './tg.mjs';
import { whoAuth, yoOchiq, premiumOf } from './premium.mjs';
import { IZ2 } from './izoh_data.mjs';
import { rosterTeam } from './roster.mjs';

// v9: yangi guruhda hech narsa ochiq emas (savollar javoblari seminardan oldin ko'rinmasin)
// 09.10 kech: talabaga ko'rinadigan guruhlar — sinov/yopiq arena fanlari guruhlarisiz («Talaba ko'zi» sessiyasida hammasi)
async function pubGroups(S, b) {
  if (b.stok) {
    try {
      const { stokGet } = await import('./stok.mjs');
      if ((await stokGet(S, b.stok))?.ko) return GROUPS.slice();
    } catch {}
  }
  try {
    const { arenaAutoSetup } = await import('./dhn.mjs');
    await arenaAutoSetup(S);
  } catch (e) {
    console.error('arenaAutoSetup', e?.stack || e);
  } // sinov/ochiq fan guruhlari (har isolate da bir marta)
  const { hiddenGroups } = await import('./fan.mjs'),
    hid = await hiddenGroups(S);
  return GROUPS.filter(g => !hid.has(g));
}
// 22.10 (tezlik): panel Bugun/Seminar/Vazifa uchun arxivning yengil ko'rinishi — studs/qs siz (~477 KB → bir necha KB)
export const ARCH_SLIM =
  "SELECT json_object('id', json_extract(json, '$.id'), 'gr', json_extract(json, '$.gr'), 'mid', json_extract(json, '$.mid'), 'm', json_extract(json, '$.m'), 'mnom', json_extract(json, '$.mnom'), 'd', json_extract(json, '$.d'), 'ts', json_extract(json, '$.ts'), 'room', json_extract(json, '$.room'), 'lec', json(json_extract(json, '$.lec'))) json FROM arch ORDER BY ts DESC, rowid DESC";
export const groupCfg = async (S, g) => (await S.get('cfg_' + g)) || { teams: DEFAULT_TEAMS.slice(), open: [] };
// masofaviy dars (21.10 poll 2): hamma o'zi uchun — xonada jamoalar ro'yxati va ro'yxat-jamoa yo'q, har talabaning «jamoasi» = o'z ismi
// 22.10 (QARORLAR-REJIM-DUEL): ustoz xona ochishda «Har kim o'zi» ni tanlasa (r.solo) — xuddi shunday
export const isInd = r => !!(r?.masof || r?.solo);
// 22.10 (2-poll): akademik guruhlar (r.ag — ustoz kiritadi, talaba kirishda tanlaydi); «jamoa» rejimida jamoa = akademik guruh
export const tmpTeams = r => isInd(r) || !!r?.ag;
export const roomCfg = async (S, r) => {
  const c = await groupCfg(S, r.gr);
  return tmpTeams(r)
    ? {
        ...c,
        teams: r.ag && !isInd(r) ? r.ag.slice() : [],
        roster: {},
        rosterList: [],
        ren: {},
        openT: { ...(c.openT || {}) },
      }
    : c;
};
// roomCfg nusxasidan faqat openT haqiqiy guruh sozlamasiga yoziladi (soxta bo'sh jamoalar ro'yxati saqlanmasin)
export const roomCfgSave = async (S, r, cfg) =>
  S.set('cfg_' + r.gr, tmpTeams(r) ? { ...(await groupCfg(S, r.gr)), openT: cfg.openT } : cfg);
const liga = (S, g) => S.get('lg_' + g, { cum: {}, hist: [], seq: 0 });
const openKey = open => (open || []).filter(isMission).slice().sort().join(',');
// 15.11 (egasi): Jinoyat huquqi yakka mashqida 15 missiyaning hammasi ochiq — ustoz ochishini kutmaydi; seminar xonalari va dalillar ustoz qo'lida qoladi
const ALL_M = Array.from({ length: 15 }, (_, i) => 'm' + String(i + 1).padStart(2, '0'));
const soloOpen = open => uniq([...(open || []), ...ALL_M]);

// v9: jamoa nomi — joriy ro'yxatda bo'lsa o'zi, eski nomi bo'lsa yangisi (ren zanjiri), aks holda ''
export function resolveTeam(cfg, team) {
  const teams = cfg.teams || [],
    ren = cfg.ren || {};
  if (teams.length === 1) return teams[0]; // bitta jamoa (masalan, MEHMON) — tanlash shart emas
  let t = String(team || ''),
    hop = 0;
  while (!teams.includes(t) && ren[t] && hop++ < 10) t = ren[t];
  return teams.includes(t) ? t : '';
}

// Guruhda ochiq jonli xona bo'lsa — telefonlarga yangi sozlamani bildirish
async function touchLive(S, g) {
  const code = await openRoomOf(S, g);
  if (code) notify(S, code, 'state');
}

// ---- talaba progressi: guruh + ism + 4 xonali PIN ----
// v10: kalit yagona ko'rinishdagi ismdan (kirill -> lotin, o‘/o' -> oʻ); eski kalit (legacy) ham o'qiladi
function progKey(b) {
  const g = String(b.gr || ''),
    name = normName(canonName(b.name)).slice(0, 40);
  return isGroup(g) && name ? `a:${g}:${name}` : null;
}
function legacyKey(b) {
  const g = String(b.gr || ''),
    name = normName(b.name).slice(0, 40);
  return isGroup(g) && name ? `a:${g}:${name}` : null;
}
const pinOk = p => /^\d{4}$/.test(String(p ?? ''));
const pinHash = (key, pin) => sha('pin|' + key + '|' + pin);
// v10: ph "xesh@eskikalit" — profil shtabda qayta nomlangan/birlashtirilgan (PIN eski kalit bilan xeshlangan)
async function phOk(row, key, pin) {
  const [h, k] = String(row.ph).split('@');
  return h === (await pinHash(k || row.lk || key, pin));
}
const PIN_FAILS = 5,
  PIN_BLOCK = 15 * 60e3;
// Ikki xil hisoblagich: 'pf_' — aniq kirish (prog.load / prog.save), 'pfs_' — fon so'rovlari (whoAuth: me.stats, bank, act.add, bot...).
// Fon so'rovlaridagi xato PIN aniq kirishni bloklamaydi (noto'g'ri PIN saqlangan telefon egasini abadiy qulflamasin), lekin
// o'zi ham 5 xatodan keyin 15 daqiqa bloklanadi (PINni fon so'rovlari orqali terib topib bo'lmaydi).
const pfKey = (key, soft) => (soft ? 'pfs_' : 'pf_') + key;
async function pinBlocked(S, key, soft = false) {
  const L = await S.get(pfKey(key, soft), { n: 0, until: 0 });
  return L.until > now() ? { err: 'pinlock', wait: L.until - now() } : null;
}
async function pinFail(S, key, soft = false) {
  const L = await S.get(pfKey(key, soft), { n: 0, until: 0 });
  if (++L.n >= PIN_FAILS) Object.assign(L, { n: 0, until: now() + PIN_BLOCK });
  await S.set(pfKey(key, soft), L);
  return L.until > now() ? { err: 'pinlock', wait: L.until - now() } : { err: 'pin', left: PIN_FAILS - L.n };
}
async function progRow(S, key, b) {
  const r = await S.db.prepare('SELECT ts, json, ph FROM prog WHERE k = ?').bind(key).first();
  if (r || !b) return r;
  // eski yozilishdagi profil (PIN xeshi eski kalit bilan): kiritilgan ko'rinish + tutuq belgisining barcha variantlari
  const olds = [...new Set([legacyKey(b), ...['‘', '’', "'", '`', 'ʼ'].map(c => key.replace(/ʻ/g, c))])].filter(
    k => k && k !== key,
  );
  if (!olds.length) return null;
  const o = await S.db
    .prepare(`SELECT k, ts, json, ph FROM prog WHERE k IN (${olds.map(() => '?').join(',')}) ORDER BY ts DESC LIMIT 1`)
    .bind(...olds)
    .first();
  return o ? { ts: o.ts, json: o.json, ph: o.ph, lk: o.k } : null;
}
// PIN to'g'ri bo'lsa eski kalitdagi profil yangi kalitga ko'chiriladi (xesh yangi kalit bilan)
async function migrateRow(S, row, key, pin) {
  if (!row?.lk) return;
  await S.db.batch([
    S.db
      .prepare('INSERT OR IGNORE INTO prog (k, ts, json, ph) VALUES (?, ?, ?, ?)')
      .bind(key, row.ts, row.json, await pinHash(key, pin)),
    S.db.prepare('DELETE FROM prog WHERE k = ?').bind(row.lk),
  ]);
}

// v10 (Telegram bot): kalit, PIN tekshiruvi va yangi profil
export const progKeyOf = (gr, name) => progKey({ gr, name });
// hard=true — aniq kirish hisoblagichi ('pf_'); standart — fon so'rovlari hisoblagichi ('pfs_', yuqoriga qarang)
export async function pinCheck(S, gr, name, pin, hard = false) {
  const b = { gr, name },
    key = progKey(b),
    soft = !hard;
  if (!key) return { err: 'nokey' };
  if (!pinOk(pin)) return { err: 'nopin' };
  const bl = await pinBlocked(S, key, soft);
  if (bl) return bl;
  const r = await progRow(S, key, b);
  if (!r) return { ok: 1, key, exists: 0 };
  if (!r.ph) return { ok: 1, key, exists: 1, nopin: 1 };
  if (!(await phOk(r, key, pin))) return pinFail(S, key, soft);
  if (r.lk) await migrateRow(S, r, key, pin);
  else if (String(r.ph).includes('@'))
    await S.db
      .prepare('UPDATE prog SET ph = ? WHERE k = ?')
      .bind(await pinHash(key, pin), key)
      .run();
  return { ok: 1, key, exists: 1 };
}
export async function progState(S, gr, name) {
  // 'none' | 'open' (PINsiz) | 'pin'
  const b = { gr, name },
    key = progKey(b);
  if (!key) return null;
  const r = await progRow(S, key, b);
  return { key, st: !r ? 'none' : r.ph ? 'pin' : 'open' };
}
export async function progCreate(S, key, pin) {
  // yangi yoki PINsiz profilga PIN o'rnatish
  const blob = JSON.stringify({ v: 6, ts: now(), xp: 0, prog6: {}, mist6: {} });
  await S.db
    .prepare(
      'INSERT INTO prog (k, ts, json, ph) VALUES (?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET ph = excluded.ph WHERE prog.ph IS NULL',
    )
    .bind(key, now(), blob, await pinHash(key, pin))
    .run();
}

export const PUBLIC_GROUP = {
  groups: async (S, b = {}) => ({
    ok: 1,
    groups: await pubGroups(S, b),
    tgreq: (await S.get('tgreq', 0)) ? 1 : 0,
    bot: S.env?.BOT_USERNAME || '',
  }), // v10: guruhlar ro'yxati (talaba ilovasi uchun)

  async teams(S, b) {
    // guruh jamoalari + ochiq jonli xona + ochiq missiyalar kaliti (bank faqat o'zgarganda)
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    await S.load(['cfg_' + g, 'or_' + g]);
    const c = await groupCfg(S, g);
    return {
      ok: 1,
      gr: g,
      teams: c.teams,
      ren: c.ren || {},
      live: await openRoomOf(S, g),
      ok2: openKey(soloOpen(c.open)),
      open: c.open,
      openT: c.openT || {},
    }; // v15: openT — jamoaviy dalillar
  },

  async pub(S, b) {
    // guruh ligasi (talaba «Natijam» sahifasi)
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    await S.load(['cfg_' + g, 'lg_' + g, 'or_' + g]);
    const c = await groupCfg(S, g);
    return { ok: 1, teams: c.teams, open: c.open, cum: (await liga(S, g)).cum, live: await openRoomOf(S, g) };
  },

  async bank(S, b) {
    // yakka mashq: ochiq missiyalar savollari + ochiq dalillar
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    // v10: premium bo'lmasa — yakka mashq savollari yo'q (faqat dalillar); guruh bepul bo'lsa hammaga to'liq
    const L = langOf(b.lang),
      c = await groupCfg(S, g);
    const w = b.stok || b.pin ? await whoAuth(S, b) : null,
      p = await premiumOf(S, g, w && w.gr === g ? w.pk : null);
    const so = soloOpen(c.open),
      bk = bankFor(so, L, p.on ? null : []);
    // v15: dalillar — guruhga umumiy + talabaning jamoasi ochganlari (jamoa: guruh ro'yxatidan, bo'lmasa talaba yuborgani)
    const team = rosterTeam(c, (w && w.gr === g && w.name) || b.name) || resolveTeam(c, String(b.team || ''));
    return {
      ok: 1,
      open: so,
      ok2: openKey(so),
      bank: bk.bank,
      evx: bk.evx,
      ev: evidenceDocs(openEvidenceIds([...c.open, ...((c.openT || {})[team] || [])]), L),
      lang: L,
      team,
      prem: p.on ? 1 : 0,
      free: p.free ? 1 : 0,
      until: p.until || 0,
      stc: stageCounts(so.filter(isMission)),
      ...(b.izl
        ? { iz2: {}, iz2k: p.on ? Object.keys(bk.bank.Q || {}).filter(id => IZ2[id]) : [] } // tezlik-v6: yangi mijoz — faqat idlar, matn «iz2» amali bilan (ochilganda)
        : {
            iz2: p.on
              ? Object.fromEntries(
                  Object.keys(bk.bank.Q || {})
                    .filter(id => IZ2[id])
                    .map(id => [id, IZ2[id]]),
                )
              : {},
          }),
    }; // v11: Premium — batafsil izoh
  },
  async iz2(S, b) {
    // tezlik-v6: Premium batafsil izohlar (≤ 80 ta id, odatda bitta mavzu)
    const g = String(b.gr || '');
    if (!isGroup(g)) return { err: 'gr' };
    const w = b.stok || b.pin ? await whoAuth(S, b) : null;
    if (!yoOchiq(await premiumOf(S, g, w && w.gr === g ? w.pk : null), 'f')) return { err: 'premium' };
    const ids = (Array.isArray(b.ids) ? b.ids : [])
      .slice(0, 80)
      .map(String)
      .filter(id => IZ2[id]);
    return { ok: 1, iz2: Object.fromEntries(ids.map(id => [id, IZ2[id]])) };
  },

  async 'prog.save'(S, b) {
    // v10: Telegram Mini App — PIN o'rniga talaba tokeni (faqat o'z profiliga); v31: kalit — tokendagi abadiy pk
    if (b.stok) {
      const s = await stokGet(S, b.stok);
      if (!s) return { err: 'stok' };
      const key = s.pk;
      if (!rateOk('pg:' + key, 30)) return { err: 'slow' };
      const blob = sanitizeBlob(b.blob);
      if (!blob) return { err: 'bad' };
      const json = JSON.stringify(blob);
      if (json.length > 40000) return { err: 'big' };
      const ts = now();
      await S.db
        .prepare(
          'INSERT INTO prog (k, ts, json, ph) VALUES (?, ?, ?, NULL) ON CONFLICT(k) DO UPDATE SET ts = excluded.ts, json = excluded.json',
        )
        .bind(key, ts, json)
        .run();
      return { ok: 1, ts };
    }
    const key = progKey(b);
    if (!key) return { err: 'nokey' };
    if (!pinOk(b.pin)) return { err: 'nopin' };
    if (!rateOk('pg:' + key, 30)) return { err: 'slow' };
    const bl = await pinBlocked(S, key);
    if (bl) return bl;
    const blob = sanitizeBlob(b.blob);
    if (!blob) return { err: 'bad' };
    const json = JSON.stringify(blob);
    if (json.length > 40000) return { err: 'big' };
    const row = await progRow(S, key, b),
      ph = await pinHash(key, b.pin);
    if (row?.ph && !(await phOk(row, key, b.pin))) return pinFail(S, key);
    // PINsiz profil Telegram'ga bog'langan bo'lsa — saytdan istalgan PIN bilan egallab bo'lmaydi (Premium o'g'irlanmasin)
    // 11.11: tg_user.pk faqat OXIRGI ochilgan fanni ko'rsatadi — akkauntning boshqa fan profillari mem'da bog'langan, ular ham himoyalansin
    if (
      row &&
      !row.ph &&
      (await S.db
        .prepare(
          'SELECT 1 FROM tg_user WHERE pk = ?1 UNION ALL SELECT 1 FROM mem WHERE pk = ?1 AND tg IS NOT NULL LIMIT 1',
        )
        .bind(key)
        .first())
    )
      return { err: 'tgonly' };
    if (row?.lk) await S.db.prepare('DELETE FROM prog WHERE k = ?').bind(row.lk).run();
    const ts = now();
    await S.db
      .prepare(
        'INSERT INTO prog (k, ts, json, ph) VALUES (?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET ts = excluded.ts, json = excluded.json, ph = excluded.ph',
      )
      .bind(key, ts, json, ph)
      .run();
    return { ok: 1, ts, claimed: row && !row.ph ? 1 : 0 };
  },

  async 'prog.load'(S, b) {
    if (b.stok) {
      const s = await stokGet(S, b.stok);
      if (!s) return { err: 'stok' };
      const key = s.pk;
      const r = await S.db.prepare('SELECT ts, json FROM prog WHERE k = ?').bind(key).first();
      let blob = null;
      try {
        blob = r ? sanitizeBlob(JSON.parse(r.json)) : null;
      } catch {}
      return { ok: 1, ts: r?.ts, blob, legacy: 0 };
    }
    const key = progKey(b);
    if (!key) return { err: 'nokey' };
    if (!pinOk(b.pin)) return { err: 'nopin' };
    if (!rateOk('pl:' + key, 20)) return { err: 'slow' };
    const bl = await pinBlocked(S, key);
    if (bl) return bl;
    const r = await progRow(S, key, b);
    if (!r) return { ok: 1, blob: null };
    if (r.ph && !(await phOk(r, key, b.pin))) return pinFail(S, key);
    if (r.lk) await migrateRow(S, r, key, b.pin);
    else if (String(r.ph || '').includes('@'))
      await S.db
        .prepare('UPDATE prog SET ph = ? WHERE k = ?')
        .bind(await pinHash(key, b.pin), key)
        .run();
    let blob = null;
    try {
      blob = sanitizeBlob(JSON.parse(r.json));
    } catch {}
    return { ok: 1, ts: r.ts, blob, legacy: r.ph ? 0 : 1 };
  },
};

export const ADMIN_GROUP = {
  async cfg(S) {
    // uchala guruh: jamoalar, ochiq missiyalar, liga, ochiq jonli xona
    await S.load(GROUPS.flatMap(g => ['cfg_' + g, 'lg_' + g, 'or_' + g]));
    const groups = {};
    for (const g of GROUPS) {
      const c = await groupCfg(S, g),
        code = await openRoomOf(S, g),
        r = code ? await S.get('rm_' + code) : null;
      groups[g] = {
        free: c.free === true,
        ponly: c.ponly === true,
        masof: c.masof === true,
        teams: c.teams,
        open: c.open,
        ren: c.ren || {},
        rosterText: c.rosterText || '',
        rosterList: c.rosterList || [],
        jtok: c.jtok || '',
        tmax: Number(c.tmax) || 0,
        liga: await liga(S, g),
        live: r ? { room: code, mid: r.mid, ph: r.ph, t: r.t } : null,
      };
    }
    return { ok: 1, groups };
  },

  'bank.all': () => bankAll(),

  // v10: guruhlar ro'yxatini o'zgartirish (qo'shish/olib tashlash/tartib). Olib tashlangan guruh ma'lumotlari o'chmaydi.
  async 'groups.set'(S, b) {
    const list = [
      ...new Set(
        (Array.isArray(b.list) ? b.list : [])
          .map(x => String(x).trim())
          .filter(x => GROUP_RE.test(x) && !SYS_GRS.has(x)),
      ),
    ].slice(0, 30); // 15.11: fanlar/MEHMON/DHN — guruh emas
    if (!list.length) return { err: 'list' };
    await S.set('groups', list);
    GROUPS.splice(0, GROUPS.length, ...list);
    return { ok: 1, groups: list };
  },

  // v9: nom o'zgarishi (ren: {eski: yangi}) serverda saqlanadi, liga ballari yangi nomga ko'chiriladi
  async 'teams.set'(S, b) {
    const g = String(b.gr);
    if (!isGroup(g)) return { err: 'gr' };
    const teams = uniq((Array.isArray(b.teams) ? b.teams : []).map(cleanTeam).filter(Boolean)).slice(0, 8);
    if (teams.length < 1) return { err: 'teams' }; // 1 ta jamoa — hamma talaba yakka (MEHMON)
    await S.load(['cfg_' + g, 'lg_' + g]);
    const c = await groupCfg(S, g),
      old = c.teams.slice(),
      ren = { ...(c.ren || {}) };
    const pairs = Object.entries(b.ren && typeof b.ren === 'object' ? b.ren : {})
      .slice(0, 16)
      .map(([o, n]) => [cleanTeam(o), cleanTeam(n)]);
    for (const [o, n] of pairs)
      if (o && n && o !== n && old.includes(o) && teams.includes(n) && !teams.includes(o)) ren[o] = n;
    for (const t of teams) delete ren[t]; // qayta ishlatilgan nom — endi o'zi jamoa
    const keys = Object.keys(ren);
    if (keys.length > 60)
      keys.slice(0, keys.length - 60).forEach(k => {
        delete ren[k];
      });
    c.teams = teams;
    c.ren = ren;
    if (c.openT) {
      // v15: jamoaviy dalillar yangi nomga ko'chadi
      const o = {};
      for (const [k, v] of Object.entries(c.openT)) {
        const t = resolveTeam(c, k);
        if (t) o[t] = [...new Set([...(o[t] || []), ...v])];
      }
      c.openT = o;
    }
    await S.set('cfg_' + g, c);
    // liga: nomi o'zgargan jamoa ballari ko'chadi, o'chirilgan jamoalar ballari olib tashlanadi
    await kvUpdate(S, 'lg_' + g, { cum: {}, hist: [], seq: 0 }, L => {
      // 16.11 audit: shu payt tushgan seminar bali yo'qolmasin
      const cum = {};
      for (const [k, v] of Object.entries(L.cum || {})) {
        const t = resolveTeam(c, k);
        if (t) cum[t] = Math.round(((cum[t] || 0) + Number(v || 0)) * 10) / 10;
      }
      L.cum = cum;
      L.seq = now();
      return L;
    });
    // v31: a'zolikdagi jamoa ham yangi nomga; o'chirilgan jamoa a'zolari — jamoasiz (ilovada qayta tanlaydi)
    const { results: mt } = await S.db
      .prepare('SELECT DISTINCT team FROM mem WHERE gr = ? AND team IS NOT NULL')
      .bind(g)
      .all();
    for (const { team } of mt) {
      if (teams.includes(team)) continue;
      await S.db
        .prepare('UPDATE mem SET team = ? WHERE gr = ? AND team = ?')
        .bind(resolveTeam(c, team) || null, g, team)
        .run();
    }
    S._mem?.clear();
    S._gm?.clear();
    await touchLive(S, g);
    return { ok: 1, teams, ren, cum, seq: L.seq };
  },

  async 'open.set'(S, b) {
    const g = String(b.gr);
    if (!isGroup(g)) return { err: 'gr' };
    const open = uniq((Array.isArray(b.open) ? b.open : []).map(String).filter(isOpenItem));
    const c = await groupCfg(S, g),
      fresh = open.filter(x => isMission(x) && !c.open.includes(x));
    c.open = open;
    await S.set('cfg_' + g, c);
    await notifyMission(S, g, fresh); // v10: yangi ochilgan missiya — Telegram
    await touchLive(S, g);
    return { ok: 1, open };
  },

  async 'liga.set'(S, b) {
    // to'liq almashtirish (faqat «ligani tozalash» uchun)
    const g = String(b.gr);
    if (!isGroup(g)) return { err: 'gr' };
    const cum = {};
    for (const [k, v] of Object.entries(b.cum || {}).slice(0, 16)) {
      const t = cleanTeam(k),
        x = Number(v);
      if (t && isFinite(x)) cum[t] = Math.round(Math.max(-1e5, Math.min(1e5, x)) * 10) / 10;
    }
    const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-150).map(h => ({
      d: str(h?.d, 10),
      mid: isMission(h?.mid) ? h.mid : '',
      room: str(h?.room, 6).replace(/[^A-Z0-9]/g, ''),
    }));
    const l = { cum, hist, seq: now() };
    await S.set('lg_' + g, l);
    return { ok: 1, seq: l.seq, cum };
  },

  // v9: ballarni qo'shish (delta) — bir vaqtdagi o'zgarishlar bir-birini yo'qotmaydi
  async 'liga.add'(S, b) {
    const g = String(b.gr);
    if (!isGroup(g)) return { err: 'gr' };
    const c = await groupCfg(S, g);
    const L = await kvUpdate(S, 'lg_' + g, { cum: {}, hist: [], seq: 0 }, L => {
      // 16.11 audit: haqiqatan atomar (oldin o'qi-yoz edi)
      L.cum = L.cum || {};
      L.hist = L.hist || [];
      for (const [k, v] of Object.entries(b.delta || {}).slice(0, 16)) {
        const t = resolveTeam(c, cleanTeam(k)),
          x = Number(v);
        if (t && isFinite(x) && Math.abs(x) <= 1000) L.cum[t] = Math.round(((L.cum[t] || 0) + x) * 10) / 10;
      }
      if (b.hist && typeof b.hist === 'object') {
        const h = {
          d: str(b.hist.d, 10),
          mid: isMission(b.hist.mid) ? b.hist.mid : '',
          room: str(b.hist.room, 6).replace(/[^A-Z0-9]/g, ''),
        };
        if (!h.room || !L.hist.some(x => x.room === h.room)) L.hist = L.hist.concat([h]).slice(-150);
      }
      L.seq = now();
      return L;
    });
    return { ok: 1, cum: L.cum, hist: L.hist, seq: L.seq };
  },

  async 'arch.add'(S, b) {
    // yakunlangan seminar natijasi
    const r = b.rec;
    if (!r || typeof r !== 'object') return { err: 'bad' };
    const id = str(r.id, 40).replace(/[^A-Za-z0-9_]/g, '');
    if (!id || !isGroup(String(r.gr))) return { err: 'bad' };
    const json = JSON.stringify(r);
    if (json.length > 45000) return { err: 'big' };
    // v10: server o'zi arxivlagan seminar bo'lsa — eski shtabdan kelgan nusxa qabul qilinmaydi
    const room = str(r.room, 6).replace(/[^A-Z0-9]/g, '');
    if (
      room &&
      (await S.db
        .prepare("SELECT 1 FROM arch WHERE json_extract(json, '$.room') = ? AND json_extract(json, '$.srv') = 1")
        .bind(room)
        .first())
    )
      return { ok: 1, dup: 1 };
    const res = await S.db
      .prepare('INSERT OR IGNORE INTO arch (id, gr, ts, json) VALUES (?, ?, ?, ?)')
      .bind(id, String(r.gr), Number(r.ts) || now(), json)
      .run();
    return res.meta.changes ? { ok: 1 } : { ok: 1, dup: 1 };
  },

  // v9: oxirgi 150 ta; JSON qayta tahlil qilinmaydi (xom matn yig'iladi — CPU tejaladi)
  async 'arch.list'(S, b) {
    const { results } = await S.db
      .prepare(b?.slim ? ARCH_SLIM + ' LIMIT 150' : 'SELECT json FROM arch ORDER BY ts DESC, rowid DESC LIMIT 150')
      .all();
    return '{"ok":1,"list":[' + results.map(r => r.json).join(',') + ']}';
  },

  // v9: faqat aniq tasdiq bilan (shtab avval zaxira faylini yuklab oladi)
  async 'arch.clear'(S, b) {
    if (b.confirm !== 'TOZALASH') return { err: 'confirm' };
    await S.db.prepare('DELETE FROM arch').run();
    return { ok: 1 };
  },
};
