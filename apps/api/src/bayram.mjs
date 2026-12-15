// Y1-Y23 (15.12.2026, Sultan): Yangi yil mavsumi.
//  · Y2: rejim — 'auto' (15.12–15.01), 'on', 'off'. kv 'bayram'. O'qish: GET /api?action=bayram (edge keshi 5 daqiqa); o'zgartirish: web.bayram (faqat sayt admini).
//  · Y17: «Yangi yil marafoni» — 15.12 dan 31.12 gacha har kuni kunlik vazifa (kuniga STREAK_N = 10 javob) bajarilsa,
//    o'sha kun uchun MF_KUN coin olinadi (kuniga bir marta, faqat shu kuni). MF_NISHON kun to'plansa — nishon + MF_BONUS coin.
//    kv mf_<pk>: { d: ['2026-12-15', ...], n: 1 (nishon berildi) }. Coin — giveCoins (poyga hisobiga kirmaydi).
import { who } from './sayt.mjs';
import { getUser } from './tg.mjs';
import { siteAdmin } from './auth.mjs';
import { me } from './y9.mjs';
import { PKS, STREAK_N, award } from './engage.mjs';
import { giveCoins } from './v33.mjs';
import { rl } from './sayt4.mjs';
import { now, dayTK, kvUpdate } from './util.mjs';

const REJIM = ['auto', 'on', 'off'];
export const MF_KUN = 20,
  MF_NISHON = 10,
  MF_BONUS = 200;

/** Marafon kunlari: joriy yilning 15–31 dekabri (yanvarda — o'tgan yilniki, natijani ko'rish uchun). */
export function mfKunlar(t = now()) {
  const d = dayTK(t);
  const yil = d.slice(5, 7) === '01' ? Number(d.slice(0, 4)) - 1 : Number(d.slice(0, 4));
  return Array.from({ length: 17 }, (_, i) => `${yil}-12-${String(15 + i).padStart(2, '0')}`);
}
export const mfOchiq = (t = now()) => mfKunlar(t).includes(dayTK(t));

export async function bayramOqi(S) {
  const m = await S.get('bayram');
  return { ok: 1, m: REJIM.includes(m) ? m : 'auto' };
}

async function bugunJavob(S, pk) {
  const r = await S.db.prepare(`SELECT SUM(n) n FROM act WHERE pk IN ${PKS} AND day = ?2`).bind(pk, dayTK()).first();
  return Number(r?.n) || 0;
}

async function holat(S, w) {
  const K = mfKunlar(),
    bugun = dayTK();
  const [st, n] = await Promise.all([S.get('mf_' + w.pk), mfOchiq() ? bugunJavob(S, w.pk) : 0]);
  const olgan = new Set(st?.d || []);
  return {
    ok: 1,
    ochiq: mfOchiq() ? 1 : 0,
    bugun,
    javob: n,
    kerak: STREAK_N,
    kun: MF_KUN,
    nishon: MF_NISHON,
    bonus: MF_BONUS,
    nishonOldi: st?.n ? 1 : 0,
    kunlar: K.map(d => ({
      d,
      h: olgan.has(d) ? 'oldi' : d === bugun ? (n >= STREAK_N ? 'tayyor' : 'bugun') : d < bugun ? 'otdi' : 'keyin',
    })),
  };
}

export const PUBLIC_BAYRAM = {
  async 'web.bayram'(S, b) {
    if (b.set == null) return bayramOqi(S);
    const s = await who(S, b.token);
    if (!s) return { err: 'auth' };
    const u = await getUser(S, s.tg);
    if (!siteAdmin(S, s.tg, u)) return { err: 'noadmin' };
    if (!REJIM.includes(b.set)) return { err: 'set' };
    await S.set('bayram', b.set);
    return { ok: 1, m: b.set };
  },
  async 'web.marafon'(S, b) {
    const w = await me(S, b);
    if (!w) return { err: 'auth' };
    if (!b.ol) return holat(S, w);
    if (!mfOchiq()) return { err: 'yopiq' };
    if (!(await rl(S, 'mf:' + w.pk, 6, 60))) return { err: 'slow' };
    const bugun = dayTK();
    if ((await bugunJavob(S, w.pk)) < STREAK_N) return { err: 'kam' };
    let yangi = false,
      nishon = false;
    await kvUpdate(S, 'mf_' + w.pk, { d: [] }, v => {
      const d = Array.isArray(v?.d) ? v.d : [];
      if (d.includes(bugun)) return undefined;
      yangi = true;
      const d2 = [...d, bugun].slice(-40);
      nishon = !v?.n && d2.length >= MF_NISHON;
      return { d: d2, n: v?.n || (nishon ? 1 : 0) };
    });
    if (!yangi) return { err: 'oldin' };
    await giveCoins(S, w.pk, MF_KUN, 'Yangi yil marafoni');
    if (nishon) {
      await giveCoins(S, w.pk, MF_BONUS, 'Yangi yil marafoni — nishon');
      await award(S, w.pk, ['yy2027'], null);
    }
    return { ...(await holat(S, w)), olindi: MF_KUN + (nishon ? MF_BONUS : 0), yangiNishon: nishon ? 1 : 0 };
  },
};
