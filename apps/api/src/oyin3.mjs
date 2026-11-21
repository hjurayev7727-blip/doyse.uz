// O'yinlar v3 (13.11, OYIN-STANDART-1311): bepul foydalanuvchiga kuniga 3 ta o'yin; bitta zanjir (bir nechta o'yin ketma-ket) = 1 ta.
// Sayt (token) va Mini App (stok) bitta hisobni ishlatadi. kv: zp_<kun>_<tg> — bugun boshlangan zanjirlar soni. Premium (sayt3.premiumTg) — cheksiz. Guruh xonasiga qo'shilish hisobga kirmaydi.
import { webWho } from './sayt.mjs';
import { ugPremium } from './sayt3.mjs';
import { dayTK } from './util.mjs';
import { FG } from './fgames_data.mjs';

export const FREE_PLAYS = 3;
const key = tg => 'zp_' + dayTK() + '_' + tg;

async function state(S, b) {
  const s = await webWho(S, b);
  if (!s) return null;
  const prem = !!(await ugPremium(S, s.tg));
  return { s, prem, used: Number(await S.get(key(s.tg))) || 0 };
}

export const PUBLIC_OYIN3 = {
  async 'web.play.home'(S, b) {
    const st = await state(S, b);
    if (!st) return { err: 'auth' };
    return { ok: 1, prem: st.prem ? 1 : 0, left: st.prem ? null : Math.max(0, FREE_PLAYS - st.used), max: FREE_PLAYS };
  },
  // «Tartibla» uchun ketma-ketlik: hozircha faqat XOH xronologiyasi (FG.xoh.xron) — mavzudagi voqealar yil bo'yicha
  'oyin3.ord'(S, b) {
    const t = String(b.t || ''),
      ev = (FG.xoh?.xron || []).filter(x => x.t === t && b.fan === 'xoh');
    if (ev.length < 3) return { ok: 1, sets: [] };
    const pick = ev
      .slice()
      .sort(() => Math.random() - 0.5)
      .slice(0, 4)
      .sort((a, c) => a.y - c.y);
    return {
      ok: 1,
      sets: [{ title: 'Voqealarni yil bo‘yicha tartiblang', items: pick.map(x => x.ev), years: pick.map(x => x.y) }],
    };
  },
  // zanjir boshlanishida bir marta chaqiriladi
  async 'web.play'(S, b) {
    const st = await state(S, b);
    if (!st) return { err: 'auth' };
    if (st.prem) return { ok: 1, prem: 1, left: null };
    if (st.used >= FREE_PLAYS) return { err: 'limit', left: 0, max: FREE_PLAYS };
    await S.set(key(st.s.tg), st.used + 1);
    return { ok: 1, left: FREE_PLAYS - st.used - 1, max: FREE_PLAYS };
  },
};
