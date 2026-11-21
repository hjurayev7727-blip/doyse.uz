// DOYSE — ko'p fanli platforma (09.10, 20-poll, docs/QARORLAR-FANLAR.md).
// Fan reestri (rang, belgi, holat), guruh → fan, talabaning har fandagi yozilishi (bitta Telegram — ko'p fan, har fanda o'z guruhi va profili).
// Seriya/XP/reyting — har fanda alohida (har yozilishning o'z pk si), Premium — bitta obuna barcha fanlarga (premium.mjs: aka-uka pk lar).
// kv: fanlar (reestr ustidan yozish), en_<tg> [{fan, gr, pk, name, ts}], pkt_<pk> tg (pk → Telegram).
import { now, miniUrl } from './util.mjs';
import { GROUPS, isGroup } from './game.mjs';
import { groupCfg } from './group.mjs';
import { teamOfPk } from './premium.mjs';
import { checkInitData, getUser, learner, saveUser } from './tg.mjs';
import { memOf, memByTg, memsOfTg, memSet, memPatch, contentGr, isHome, homeGr, newPk } from './mem.mjs';
import { stokIssue, stokDropFor } from './stok.mjs';
import { streakOf } from './engage.mjs';
import { silentAt } from './xabarcap.mjs';
import { arenaOfGr, arenaOfFan, arenaReady } from './arena.mjs';
import { arenaAutoSetup } from './dhn.mjs';
import { enqueue } from './outbox.mjs';
import { fioDone } from './fio.mjs';
const appUrl = (env, q = '') => miniUrl(env, q);

export const FAN_DEF = {
  // 15.11 (egasi): fan ranglari faqat palitradan — papka sarig'i, qizil, qora, kulrang (to'q sariq/yashil/pushti yo'q)
  jh: { n: 'Jinoyat huquqi', ic: '⚖', c: ['#F5B400', '#B88700'], st: 'open', k: 2 },
  dhn: { n: 'Davlat va huquq nazariyasi', ic: '🏛', c: ['#2A2A28', '#111111'], st: 'open', k: 1 },
  xoh: { n: 'Xalqaro ommaviy huquq', ic: '🌐', c: ['#F5C451', '#726D63'], st: 'soon', k: 2 }, // 09.10 kech (QARORLAR-FANLAR-v2): XOH → KH → FH
  kh: { n: 'Konstitutsiyaviy huquq', ic: '🇺🇿', c: ['#E0001B', '#9A0014'], st: 'soon', k: 1 },
  fh: { n: 'Fuqarolik huquqi', ic: '📜', c: ['#D9D4CB', '#605C53'], st: 'soon', k: 1 },
  mol: { n: 'Moliya huquqi', ic: '💰', c: ['#2A2A28', '#111111'], st: 'soon', k: 2 }, // 09.10 kech: TSUL kurslari asosida
  mul: { n: 'Mulk huquqi', ic: '🏠', c: ['#A8A39A', '#5E5E5B'], st: 'soon', k: 2 },
  mh: { n: 'Mehnat huquqi', ic: '👷', c: ['#E0001B', '#9A0014'], st: 'soon', k: 3 }, // 10.10: yangi Mehnat kodeksi asosida (arena «MH», w01–w10)
};
// 14.11 (8-poll): katalog — «60420100 – Yurisprudensiya» malaka talabi (29.08.2026, fanlar katalogi 4.1) va CSU o'quv rejasidagi huquqiy fanlar.
// k — kurs (semestr: 1–2 → 1, 3–4 → 2, 5–6 → 3, 7 → 4). cat: 1 — 14.11 da katalogga qo'shilgan fan (arena.mjs da minimal banki bor; banki bo'sh bo'lsa fanList «soon» qiladi).
const CAT = (n, ic, c, k) => ({ n, ic, c, st: 'open', k, cat: 1 }); // 14.11 (8-poll): minimal bank bilan ochiq — bankisi bo'lmasa fanList «soon» qiladi (arenaReady)
Object.assign(FAN_DEF, {
  dht: CAT('Davlat va huquq tarixi', '📜', ['#F5B400', '#B88700'], 1),
  hat: CAT('Huquqiy axborot texnologiyalari (legal tech)', '💻', ['#A09B91', '#68635A'], 1),
  hkm: CAT('Huquqiy ko‘nikmalar va metodologiya', '🧭', ['#787268', '#43403a'], 1),
  mah: CAT('Ma’muriy huquq', '🏢', ['#7C776C', '#55514A'], 2),
  koh: CAT('Korporativ huquq', '🏦', ['#2A2A28', '#111111'], 2),
  ekh: CAT('Ekologiya huquqi', '🌿', ['#A8A39A', '#5E5E5B'], 2),
  ih: CAT('Inson huquqlari', '🕊', ['#B5B1A9', '#837D72'], 2),
  jph: CAT('Jinoyat-protsessual huquqi', '🔎', ['#E0001B', '#9A0014'], 3),
  fph: CAT('Fuqarolik protsessual huquqi', '📑', ['#D9D4CB', '#4E4B44'], 3),
  kos: CAT('Konstitutsiyaviy odil sudlov', '⚖', ['#E0001B', '#9A0014'], 3),
  iph: CAT('Iqtisodiy protsessual huquq', '📊', ['#F5B400', '#B88700'], 3),
  maj: CAT('Majburiyat huquqi', '🤝', ['#F5C451', '#6F6A61'], 3),
  msi: CAT('Ma’muriy sud ish yurituvi', '🏛', ['#807B6F', '#5C5850'], 3),
  kih: CAT('Kiber huquq', '🛡', ['#2A2A28', '#111111'], 3),
  asm: CAT('Axborot va shaxsiy ma’lumotlarni himoya qilish huquqi', '🔐', ['#2A2A28', '#111111'], 3),
  kjh: CAT('Kiberjinoyat va huquq', '🕵', ['#E0001B', '#9A0014'], 3),
  rde: CAT('Raqamli dalillar va elektron kashfiyotlar', '🧬', ['#6B665D', '#4C4942'], 3),
  yt: CAT('Yuridik texnika', '✍', ['#78716C', '#44403C'], 4),
  shh: CAT('Shartnoma huquqi', '📝', ['#726D63', '#43403A'], 4),
  xxh: CAT('Xalqaro xususiy huquq', '🌍', ['#8B8579', '#5A564E'], 4),
  xkr: CAT('Xalqaro kiberhuquq va raqamli suverenitet', '🛰', ['#646057', '#46423C'], 4),
});
// Yangi fan faqat admin ochganda (kv fanlar {xoh:{st:'open'}}, «fan.open») va banki tayyor bo'lsa ochiq — namuna tasdiqlanmaguncha talabaga ko'rinmaydi
export async function fanList(S, all = false) {
  const o = (await S.get('fanlar')) || {};
  return Object.entries(FAN_DEF)
    .map(([id, f]) => {
      const x = { id, ...f, ...(o[id] || {}) };
      if (x.st === 'open' && arenaOfFan(id) && !arenaReady(arenaOfFan(id))) x.st = 'soon';
      return x;
    })
    .filter(x => all || !x.cat || x.st === 'open');
} // all — katalog fanlari bilan (sayt, admin); aks holda Mini App reestri avvalgidek
// Guruh qaysi fanga tegishli: cfg.fan; aks holda arena guruhi (DHN, XOH, KH, FH), qolganlari (101–105, MEHMON) → jh
// «Sinov» (st:'test') va yopiq arena fanlari guruhlari — talabaga ko'rinmaydi (ro'yxatdan o'tish, guruhlar ro'yxati); admin panelida va «Talaba ko'zi»da bor
export async function hiddenGroups(S) {
  const L = await fanList(S);
  return new Set(L.filter(f => f.st !== 'open' && arenaOfFan(f.id)).map(f => arenaOfFan(f.id).gr));
}
export async function fanOf(S, g) {
  const c = await groupCfg(S, g);
  return c.fan || arenaOfGr(g)?.id || 'jh';
}
// Ekrandagi nom: ichki «DHN»/«XOH» guruhi — «DHN-1»/«XOH-1» (natijalar kaliti o'zgarmaydi)
export const grLabel = g => arenaOfGr(g)?.lab || String(g || '');

// v31: yozilishlar — a'zolik (mem). Har fanda bitta abadiy profil; gr — kontent guruhi (seminar guruhi yoki fanning umumiy kodi), sgr — seminar guruhi
const enrOf = m => ({
  fan: m.fan,
  gr: contentGr(m),
  sgr: m.gr || '',
  pk: m.pk,
  name: m.name,
  team: m.team || '',
  ts: m.ts,
});
// Eski talaba (v31 gacha): en_<tg> va tg_user.pk dan a'zolikka (bir marta; ommaviy ko'chirish — scripts/v31_migrate.mjs)
export async function memEnsure(S, tg) {
  if (await S.db.prepare('SELECT 1 FROM mem WHERE tg = ? LIMIT 1').bind(tg).first()) return;
  const u = await getUser(S, tg);
  if (!learner(u)) return;
  const L = ((await S.get('en_' + tg)) || []).slice();
  const cur = L.findIndex(x => x.pk === u.pk);
  if (cur > 0) L.unshift(L.splice(cur, 1)[0]); // joriy profil ustun (ko'chirish skripti bilan bir xil)
  if (u.pk && cur < 0) L.unshift({ fan: await fanOf(S, u.gr), gr: u.gr, pk: u.pk, name: u.name });
  const seen = new Set();
  for (const e of L) {
    if (!e.pk) continue;
    const fan = e.fan || (e.gr ? await fanOf(S, e.gr) : 'jh');
    if (seen.has(fan)) continue;
    seen.add(fan);
    await memSet(S, {
      pk: e.pk,
      tg,
      fan,
      gr: !isGroup(e.gr) || isHome(fan, e.gr) ? null : e.gr,
      name: e.name || u.name,
      team: await legacyTeam(S, e.pk, e.gr),
      ts: e.ts || u.ts || now(),
    });
  }
}
async function legacyTeam(S, pk, gr) {
  if (!pk || !gr) return '';
  const c = await groupCfg(S, gr),
    T = c.teams || [];
  const t = (await teamOfPk(S, pk)) || (await S.get('tm_' + pk, ''));
  return T.includes(t) ? t : '';
}
export async function enrollments(S, tg) {
  await memEnsure(S, tg);
  return (await memsOfTg(S, tg)).map(enrOf);
}
// Talabani tanlangan fanga o'tkazish: tg_user ning joriy fani (bot, xabarlar shu fan bo'yicha), yangi stok
async function useEnroll(S, u, e) {
  if (u.gr !== e.gr || u.pk !== e.pk || u.name !== e.name)
    await S.db.prepare('UPDATE tg_user SET gr = ?, pk = ?, name = ? WHERE tg = ?').bind(e.gr, e.pk, e.name, u.tg).run();
  await S.set('enl_' + u.tg, e.fan);
  const m = await memOf(S, e.pk),
    team = m?.team || '',
    sgr = m?.gr || '';
  return {
    ok: 1,
    gr: e.gr,
    sgr,
    label: sgr ? grLabel(sgr) : '',
    fan: e.fan,
    name: e.name,
    lang: u.lang,
    team,
    needTeam: sgr && !team ? 1 : 0,
    stok: await stokIssue(S, { tg: u.tg, pk: e.pk, gr: e.gr, name: e.name }),
  };
}
export { useEnroll };
// Jamoa — a'zolikdan
export async function teamOf(S, pk) {
  return (await memOf(S, pk))?.team || '';
}
// Fanga yozilish (guruhsiz): mavjud bo'lsa — o'sha profil
export async function fanEnsure(S, u, fan) {
  return (await memByTg(S, u.tg, fan)) || memSet(S, { pk: newPk(u.tg, fan), tg: u.tg, fan, name: u.name, ts: now() });
}
// Seminar guruhiga qo'shilish (ustoz havolasi / QR / admin): pk o'zgarmaydi. Boshqa guruhda bo'lsa — eski ustoz tasdig'i (poll #25)
export async function joinGroup(S, u, gr, opt = {}) {
  const fan = await fanOf(S, gr);
  let m = await fanEnsure(S, u, fan);
  if (isHome(fan, gr) || m.gr === gr) return { m };
  if (m.gr && !opt.force) {
    if (opt.noreq) return { m }; // seminar QR (boshqa guruhning qo'shma seminari) — o'tish so'rovi yaratilmaydi
    const old = await S.get('gq_' + m.pk);
    if (old && old.to === gr) return { m, transfer: old };
    const q = { pk: m.pk, tg: u.tg, name: m.name, from: m.gr, to: gr, ts: now() };
    await S.set('gq_' + m.pk, q);
    try {
      const { notifyMoveReq } = await import('./a31.mjs');
      await notifyMoveReq(S, q);
    } catch (e) {
      console.error('gq', e?.stack || e);
    }
    return { m, transfer: q };
  }
  m = await memSet(S, { ...m, gr, team: opt.team || null });
  await S.del('gq_' + m.pk).catch(() => {});
  return { m, joined: 1 };
}
// Seminar QR (r_XONA) yoki ilova ?room= : xona guruhiga qo'shiladi (poll #30) va o'sha fanga o'tadi
export async function enrollForRoom(S, u, room) {
  const rm =
    room &&
    (await S.get(
      'rm_' +
        String(room)
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 6),
    ));
  if (!rm || !isGroup(rm.gr)) return null;
  // v32: jurnalda (ustoz ro'yxatida) bo'lsa — guruhga qo'shiladi; yo'q bo'lsa — faqat shu fanga o'tadi, seminar lobbisida ustoz ruxsatini kutadi
  const cfg = await groupCfg(S, rm.gr),
    { similar } = await import('./names.mjs');
  const cur = await fanEnsure(S, u, await fanOf(S, rm.gr));
  // 12.11 (11-qaror): ism-familiya tasdiqlanmagan bo'lsa ro'yxatga moslanmaydi (begona qatorga yopishmasin) — ustoz ruxsati; ilova ismni so'raydi (fio)
  const fio = await fioDone(S, u.tg),
    allowed = cur.gr === rm.gr || (fio && (cfg.rosterList || []).some(x => similar(x.name, cur.name))); // ro'yxat bo'sh bo'lsa ham — ustoz ruxsati
  const j = allowed ? await joinGroup(S, u, rm.gr, { noreq: 1 }) : { m: cur };
  const r = await useEnroll(S, u, enrOf((await memOf(S, j.m.pk)) || j.m));
  return {
    ...r,
    ...(fio ? {} : { fio: 1 }),
    ...(j.transfer ? { transfer: { from: j.transfer.from, to: j.transfer.to } } : {}),
  };
}

// v30 (10.10): kartochka va tanishtiruv oynasi uchun hajm — savol, karta, mavzu soni; arena guruhi (gr) va yorlig'i
const fanSize = id => {
  const A = arenaOfFan(id);
  return A
    ? { q: A.Q.length, k: A.K.length, m: A.TOPICS.filter(t => A.Q.some(q => q.t === t)).length, gr: A.gr, lab: A.lab }
    : id === 'jh'
      ? { q: 570, k: 120, m: 15 }
      : {};
};
const shuf = (a, r = Math.random) => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const PUBLIC_FAN = {
  // Reestr (autentifikatsiyasiz): «Talaba ko'zi» va oflayn kesh uchun — hamma fan, holati va hajmi
  async 'fan.reg'(S, _b, all) {
    const L = await fanList(S, all === true);
    return {
      ok: 1,
      fans: L.map(f => ({ ...fanSize(f.id), id: f.id, n: f.n, ic: f.ic, c: f.c, st: f.st, kurs: f.k || 1 })),
    };
  }, // kurs — alohida nom: fanSize dagi k (kartochkalar soni) ustidan yozilmasin
  // Tanishtiruv oynasining 2-sahifasi: fandan bitta namunaviy savol (4 variantli, 1–2 qiyinlik, izoh va manba bilan); variantlar aralash
  async 'fan.intro'(S, b) {
    const A = arenaOfFan(b.fan);
    if (!A || !A.Q.length) return { err: 'fan' };
    const P = A.Q.filter(q => q.k === 'mc' && (q.l || 2) <= 2 && q.q.length <= 200);
    const q = (P.length ? P : A.Q)[Math.floor(Math.random() * (P.length || A.Q.length))];
    const ord = q.k === 'tn' ? [0, 1] : shuf([0, 1, 2, 3]);
    const z = fanSize(A.id); // DIQQAT: z.q — savollar SONI, javobdagi q — savol MATNI (ustidan yozilmasin)
    return {
      ok: 1,
      fan: A.id,
      t: q.t,
      tn: A.T[q.t] || '',
      n: A.TOPICS.indexOf(q.t) + 1,
      nq: z.q,
      nk: z.k,
      nm: z.m,
      q: q.q,
      o: ord.map(i => q.o[i]),
      c: ord.indexOf(q.c),
      e: q.e,
      s: q.s || '',
    };
  },
  // «Fanni tanlang» ekrani: reestr + mening fanlarim (har birida o'sha fandagi seriya) + qo'shilish mumkin bo'lgan guruhlar
  // Profil → «Fanlarim»: mening fanlarim (har birida seriya) + boshqa fanlar (v31: guruh tanlanmaydi — fan guruhsiz, poll #13)
  async 'fan.list'(S, b) {
    const d = await checkInitData(b.init, S.env?.BOT_TOKEN);
    if (!d) return { err: 'init' };
    const u = await getUser(S, d.user.id);
    if (!learner(u)) return { err: 'noreg' };
    await arenaAutoSetup(S);
    // 11.10: yopiq fan («tez kunda») eski a'zolarga ham ko'rinmaydi
    const fans = await fanList(S),
      L = await enrollments(S, u.tg),
      last = (await S.get('enl_' + u.tg)) || '';
    const isOpen = new Set(fans.filter(f => f.st === 'open').map(f => f.id)),
      my = [];
    for (const e of L) {
      if (!isOpen.has(e.fan)) continue;
      const st = await streakOf(S, e.pk).catch(() => ({}));
      my.push({
        fan: e.fan,
        gr: e.gr,
        sgr: e.sgr,
        label: e.sgr ? grLabel(e.sgr) : '',
        team: e.team,
        streak: st.streak || 0,
        last: e.fan === last || e.gr === last ? 1 : 0,
      });
    }
    my.sort((a, c) => c.last - a.last);
    return {
      ok: 1,
      name: u.name,
      fans: fans.map(f => ({
        ...fanSize(f.id),
        id: f.id,
        n: f.n,
        ic: f.ic,
        c: f.c,
        st: f.st === 'test' ? 'soon' : f.st,
      })),
      my,
    }; // sinov fani talabaga «tez kunda»
  },
  // «🔔 Ochilganda xabar ber» (poll #15): kv fbell_<fan> = [tg]; fan.open (st→open) da bir marta xabar yuboriladi va ro'yxat o'chiriladi
  async 'fan.bell'(S, b) {
    const d = await checkInitData(b.init, S.env?.BOT_TOKEN);
    if (!d) return { err: 'init' };
    const f = String(b.fan || '');
    if (!FAN_DEF[f]) return { err: 'fan' };
    const L = (await S.get('fbell_' + f)) || [];
    if (!L.includes(d.user.id)) {
      L.push(d.user.id);
      await S.set('fbell_' + f, L.slice(-5000));
    }
    return { ok: 1 };
  },
  // v30 markaziy DOYSE tabi: yangiliklar (kv news — Claude qo'shadi, poll #5). Element: {id, tag, t, d, ic, c:[2 rang], b, go, fan?, free?, car?, until?, ts}
  //   go: 'fan:xoh' | 'pl:aplus' | 'pl:ilmiy' | 'tab:mashq' | 'prem' | 'ref' | 'url:https://…' ; fan — faqat shu fan talabalariga; free — faqat bepul tarifdagilarga (poll #8)
  async 'news.list'(S, b) {
    const t = now(),
      fan = String(b.fan || ''),
      prem = !!b.prem;
    const L = ((await S.get('news')) || []).filter(
      x => (!x.until || x.until > t) && (!x.fan || x.fan === fan) && !(x.free && prem),
    );
    return { ok: 1, list: L.slice(0, 30) };
  },
  // Fanni almashtirish (Profil → «Fanlarim», poll #32): b.fan (yoki eski mijoz — b.gr)
  async 'fan.use'(S, b) {
    const d = await checkInitData(b.init, S.env?.BOT_TOKEN);
    if (!d) return { err: 'init' };
    const u = await getUser(S, d.user.id);
    if (!learner(u)) return { err: 'noreg' };
    const L = await enrollments(S, u.tg),
      e = L.find(
        x => (b.fan && x.fan === String(b.fan)) || (b.gr && (x.gr === String(b.gr) || x.sgr === String(b.gr))),
      );
    if (!e) return { err: 'gr' };
    if ((await fanList(S)).find(x => x.id === e.fan)?.st !== 'open') return { err: 'soon' };
    return useEnroll(S, u, e);
  },
  // «Qo'shilish»: ochiq fanga yoziladi — guruhsiz (seminar guruhi faqat ustoz havolasi bilan)
  async 'fan.join'(S, b) {
    const d = await checkInitData(b.init, S.env?.BOT_TOKEN);
    if (!d) return { err: 'init' };
    const u = await getUser(S, d.user.id);
    if (!learner(u)) return { err: 'noreg' };
    const fan = FAN_DEF[b.fan] ? String(b.fan) : b.gr && isGroup(String(b.gr)) ? await fanOf(S, String(b.gr)) : '';
    const f = (await fanList(S)).find(x => x.id === fan);
    if (!f || f.st !== 'open') return { err: 'soon' };
    await memEnsure(S, u.tg);
    if (await memByTg(S, u.tg, fan)) return { err: 'have' };
    const m = await fanEnsure(S, u, fan);
    return useEnroll(S, u, enrOf(m));
  },
};

// Admin panel → Profil → «📘 Fanlar»: holat, savol/kartochka soni, guruh; ochish/yopish — dhn.mjs «fan.open»
// v30: DOYSE tabi yangiliklarini tozalash (faqat ruxsat etilgan maydonlar)
const newsClean = x => {
  const c = Array.isArray(x.c) ? x.c.slice(0, 2).map(v => String(v).slice(0, 9)) : undefined;
  return {
    id: String(x.id || 'n' + now().toString(36)).slice(0, 24),
    tag: String(x.tag || '').slice(0, 20),
    t: String(x.t || '').slice(0, 90),
    d: String(x.d || '').slice(0, 220),
    ic: String(x.ic || '').slice(0, 8),
    c,
    b: String(x.b || '').slice(0, 30),
    go: String(x.go || '').slice(0, 200),
    fan: x.fan ? String(x.fan).slice(0, 6) : '',
    free: x.free ? 1 : 0,
    car: x.car ? 1 : 0,
    until: Number(x.until) || 0,
    ts: Number(x.ts) || now(),
  };
};
export const ADMIN_FAN = {
  async 'news.get'(S) {
    return { ok: 1, list: (await S.get('news')) || [] };
  },
  // butun ro'yxatni almashtirish (tartib — ko'rsatish tartibi); yoki bitta qo'shish/o'chirish
  async 'news.set'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    const L = (Array.isArray(b.list) ? b.list : [])
      .slice(0, 40)
      .map(newsClean)
      .filter(x => x.t);
    await S.set('news', L);
    return { ok: 1, n: L.length };
  },
  async 'news.add'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    const x = newsClean(b.item || {});
    if (!x.t) return { err: 't' };
    const L = ((await S.get('news')) || []).filter(y => y.id !== x.id);
    L.unshift(x);
    await S.set('news', L.slice(0, 40));
    return { ok: 1, id: x.id };
  },
  async 'news.del'(S, b) {
    if (b._au && !b._au.admin) return { err: 'role' };
    const L = ((await S.get('news')) || []).filter(y => y.id !== String(b.id || ''));
    await S.set('news', L);
    return { ok: 1, n: L.length };
  },

  async 'fan.st'(S) {
    const L = await fanList(S, true); // admin: katalog fanlari ham (ochish uchun)
    return {
      ok: 1,
      list: L.map(f => {
        const A = arenaOfFan(f.id);
        return {
          id: f.id,
          n: f.n,
          ic: f.ic,
          st: f.st,
          q: A ? A.Q.length : f.id === 'jh' ? 570 : 0,
          k: A ? A.K.length : 0,
          gr: A ? A.lab : f.id === 'jh' ? '101–105' : '',
        };
      }),
    };
  },
};

// Fan ochilganda «xabar ber» bosganlarga bir martalik xabar (dhn.mjs fan.open chaqiradi)
export async function fanBellSend(S, fan) {
  const L = (await S.get('fbell_' + fan)) || [];
  if (!L.length) return 0;
  const f = FAN_DEF[fan] || { n: fan, ic: '📘' };
  await S.set('fbell_' + fan, []);
  enqueue(
    S,
    L.map(tg => ({
      m: 'sendMessage',
      p: {
        chat_id: tg,
        parse_mode: 'HTML',
        ...silentAt(), // o'zi so'ragan bir martalik xabar — me'yordan tashqari, tunda ovozsiz
        text:
          f.ic +
          ' <b>' +
          f.n +
          '</b> ochildi!\n\nSiz xabar berishni so‘ragan edingiz — fan DOYSE da tayyor: Blits, mavzu mashqi, kartochkalar.',
        reply_markup: {
          inline_keyboard: [[{ text: '🚀 Boshlash', web_app: { url: appUrl(S.env || {}, '?hub=fan_' + fan) } }]],
        },
      },
    })),
  );
  return L.length;
}
// 09.11 (QARORLAR-SAYT-v2 251–253): saytda qayta ro'yxat yo'q — Telegram bilan kirgan odam bir bosishda fanga yoziladi.
// Yarim qolgan bot ro'yxati (st != ok) ham shu bilan yakunlanadi; o'qituvchi/admin talabaga aylantirilmaydi.
export async function webJoin(S, tg, name, fan) {
  const F = (await fanList(S)).find(f => f.id === fan && f.st === 'open');
  if (!F) return { err: 'fan' };
  let u = await getUser(S, tg);
  if (u && !['s', 't', 'w'].includes(u.r)) return { err: 'staff' }; // 10.11: ustoz/admin ham fanga yoziladi, roli o'zgarmaydi; 14.11: Creator ham
  if (!u || u.st !== 'ok') {
    await saveUser(S, {
      ...(u || {}),
      tg,
      r: 's',
      st: 'ok',
      name: (u && u.name) || String(name || '').slice(0, 60) || 'Talaba',
      lang: (u && u.lang) || 'uz',
      ts: (u && u.ts) || now(),
    });
    u = await getUser(S, tg);
  }
  return useEnroll(S, u, enrOf(await fanEnsure(S, u, fan)));
}
