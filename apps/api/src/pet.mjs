// 17.12 (Sultan 22:35 kartalari 9, 10): Doysecha pet uchun coin beradigan ikki o'yin.
//  pet.savol / pet.javob — 3 tez bosishda bitta yashirin savol (bazadagi to'g'ri/noto'g'ri), to'g'ri javob = 1 coin.
//  pet.taymer — 25 daqiqalik diqqat taymeri (Forest kabi); oxirigacha chidasa coin.
// Suiste'molga qarshi: har savolga bitta javob (javobni server o'zi taqqoslaydi), kunlik tavan, taymer vaqtini server o'lchaydi.
import { BAZA } from './baza.mjs';
import { earnCoins, coinSpend } from './v33.mjs';
import { whoAuth } from './premium.mjs';
import { isKo } from './panel.mjs';
import { now, dayTK } from './util.mjs';

export const PET = {
  savolCoin: 1,
  savolKun: 5,
  taymerCoin: 5,
  taymerKun: 2,
  taymerMs: 25 * 60e3,
  sovgaCoin: 20,
  sovgaKutish: 30 * 864e5,
  ovqatNarx: 5,
  ovqatKun: 3,
};
const FANLAR = ['jh', 'dhn', 'fh', 'kh', 'mah'];
const kalit = pk => 'petg_' + pk;

async function holatOl(S, pk) {
  const h = (await S.get(kalit(pk))) || {};
  return h.d === dayTK() ? h : { d: dayTK(), sc: 0, tc: 0 };
}

/** Bazadan tasodifiy qisqa to'g'ri/noto'g'ri (yoki 4 variantli) savol: { id, q, o } — javob (c) mijozga berilmaydi. */
export function petSavolTop(fan, r = Math.random) {
  const fanlar = FANLAR.includes(fan) && BAZA[fan] ? [fan] : FANLAR.filter(f => BAZA[f]);
  if (!fanlar.length) return null;
  const f = fanlar[Math.floor(r() * fanlar.length)];
  const mavzu = Object.keys(BAZA[f]);
  for (let i = 0; i < 12; i++) {
    const t = mavzu[Math.floor(r() * mavzu.length)];
    const L = BAZA[f][t]?.tn?.length ? BAZA[f][t].tn : BAZA[f][t]?.mc || [];
    const tur = BAZA[f][t]?.tn?.length ? 'tn' : 'mc';
    const n = Math.floor(r() * L.length);
    const s = L[n];
    if (s?.q && s.q.length <= 260 && Array.isArray(s.o))
      return { id: `${f}:${t}:${tur}:${n}`, q: s.q, o: s.o, fan: f, mavzu: BAZA[f][t].name || '' };
  }
  return null;
}
export function petSavolOl(id) {
  const [f, t, tur, n] = String(id || '').split(':');
  return BAZA[f]?.[t]?.[tur === 'mc' ? 'mc' : 'tn']?.[Number(n)] || null;
}

export const PUBLIC_PET = {
  async 'pet.savol'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const h = await holatOl(S, w.pk);
    const s = petSavolTop(String(b.fan || ''));
    if (!s) return { err: 'baza' };
    await S.set(kalit(w.pk), { ...h, q: s.id });
    return { ok: 1, ...s, coin: h.sc < PET.savolKun ? PET.savolCoin : 0 };
  },
  async 'pet.javob'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const h = await holatOl(S, w.pk);
    if (!h.q || h.q !== String(b.id || '')) return { err: 'savol' }; // har savolga bitta javob
    const s = petSavolOl(h.q);
    const ok = !!s && Number(b.j) === s.c;
    let coin = 0;
    if (ok && h.sc < PET.savolKun) coin = (await earnCoins(S, w.pk, PET.savolCoin, 'Doysecha savoli')) || 0;
    await S.set(kalit(w.pk), { ...h, q: '', sc: h.sc + (coin ? 1 : 0) });
    return { ok: 1, togri: ok, c: s?.c ?? null, e: s?.e || '', coin };
  },
  // b.amal: 'boshla' | 'tugat' | 'buz'
  async 'pet.taymer'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const h = await holatOl(S, w.pk);
    const amal = String(b.amal || '');
    if (amal === 'boshla') {
      await S.set(kalit(w.pk), { ...h, ts: now() });
      return { ok: 1, ms: PET.taymerMs, coin: h.tc < PET.taymerKun ? PET.taymerCoin : 0 };
    }
    if (amal === 'buz') {
      await S.set(kalit(w.pk), { ...h, ts: 0 });
      return { ok: 1 };
    }
    if (amal !== 'tugat') return { err: 'amal' };
    // 30 s tarmoq farqi; tugatilmagan yoki vaqti yetmagan taymerga coin yo'q
    if (!h.ts || now() - h.ts < PET.taymerMs - 30e3) return { err: 'vaqt' };
    let coin = 0;
    if (h.tc < PET.taymerKun) coin = (await earnCoins(S, w.pk, PET.taymerCoin, 'Doysecha taymeri')) || 0;
    await S.set(kalit(w.pk), { ...h, ts: 0, tc: h.tc + (coin ? 1 : 0) });
    return { ok: 1, coin };
  },
  // 17.12 (Sultan karta 14): tug'ilgan kun ixtiyoriy (OO-KK). Sovg'a coin yiliga bir marta va sana kiritilganidan 30 kun keyin —
  // aks holda har kuni sanani «bugun» qilib coin olish mumkin bo'lardi.
  async 'pet.tugilgan'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const md = String(b.md || '');
    const k = 'petb_' + w.pk;
    const eski = (await S.get(k)) || {};
    if (!md) return (await S.set(k, { ...eski, md: '', at: 0 }), { ok: 1, md: '' });
    if (!/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(md)) return { err: 'sana' };
    if (eski.md !== md) await S.set(k, { ...eski, md, at: now() });
    return { ok: 1, md };
  },
  async 'pet.sovga'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const k = 'petb_' + w.pk;
    const x = (await S.get(k)) || {};
    const bugun = dayTK();
    if (!x.md || x.md !== bugun.slice(5)) return { ok: 1, bugun: false, coin: 0 };
    if (x.y === bugun.slice(0, 4) || now() - (x.at || 0) < PET.sovgaKutish) return { ok: 1, bugun: true, coin: 0 };
    const coin = (await earnCoins(S, w.pk, PET.sovgaCoin, 'Tug‘ilgan kun sovg‘asi')) || 0;
    await S.set(k, { ...x, y: bugun.slice(0, 4) });
    return { ok: 1, bugun: true, coin };
  },
  // 18.12 (Sultan karta 18 «ikkalasi ham»): coin bilan ovqat — 5 coin, kuniga ko'pi bilan 3 marta (adashib ko'p sarflanmasin)
  async 'pet.ovqat'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    if (isKo(w.pk)) return { err: 'ko' };
    const h = await holatOl(S, w.pk);
    if ((h.oc || 0) >= PET.ovqatKun) return { err: 'toq' };
    const r = await coinSpend(S, w.pk, PET.ovqatNarx, 'Doysecha uchun ovqat');
    if (!r.ok) return { err: 'coin' };
    await S.set(kalit(w.pk), { ...h, oc: (h.oc || 0) + 1 });
    return { ok: 1, coins: r.coin, qoldi: PET.ovqatKun - (h.oc || 0) - 1 };
  },
};
