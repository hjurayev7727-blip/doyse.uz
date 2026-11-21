// Fan o'yinlari (10.10, docs/QARORLAR-OYINLAR.md, namuna dizayn/fanlar/oyinlar.html): har arena fanida imzo o'yini + 2 o'yin, hammasi Premium.
// Raund serverda tuziladi (kv fgr_<rid>, 1 soat): mijozga faqat savol/element, javob kaliti serverda; 'fg.done' baholaydi →
// ⭐ 1–3, XP (act — seriya va kunlik maqsad), haftalik TOP-10 (kv fgw_<hafta>_<fan>_<o'yin>), eng yaxshi yulduz va nishon (kv fgb_<pk>).
// Dvigatellar: tasnif, swipe, pair, xron, bet (tikish/birja), auction (kim oshdi), contract (shartnoma tuz), num (son), kadr (3 qadamli kazus).
import { now, rnd } from './util.mjs';
import { whoAuth, premiumOf } from './premium.mjs';
import { addAct, weekStart } from './engage.mjs';
import { arenaOfGr, ARENA } from './arena.mjs';
import { FG as FG0 } from './fgames_data.mjs';
import { FO, onFO } from './fo.mjs';
// 19.10 (QARORLAR-FAN-OYIN): XOH/KH/FH ga JH uslubidagi tasnif, juftlash (to'plam) va syujet (kadr) qo'shiladi
const FG = Object.fromEntries(Object.keys(FG0).map(f => [f, { ...FG0[f] }]));
onFO(() => {
  for (const f of Object.keys(FO))
    FG[f] = {
      ...FG0[f],
      tasnif: FO[f].tasnif,
      juft: FO[f].juft,
      syujet: FO[f].syujet,
      boron: FO[f].boron,
      duel: FO[f].duel,
    };
}); // 19.11: FO R2 dan (fo.mjs)
import { ev } from './ph.mjs'; // 14.10: PostHog (serverdan)

const TTL = 3600e3;
// O'yinlar reestri: e — dvigatel, src — kontent (FG[fan][src] | 'tn' | 'mc' | 'cards'), L — surish tugmalari, bd — 3 ⭐ nishoni
export const GAMES = {
  dhn: [
    {
      k: 'davlat',
      e: 'tasnif',
      src: 'davlat',
      ic: '🏛',
      n: 'Davlat quruvchi',
      d: 'Belgini davlat shakli elementiga joylang',
      sig: 1,
      bd: 'Davlat quruvchi',
    },
    {
      k: 'norma',
      e: 'tasnif',
      src: 'norma',
      ic: '⚖',
      n: 'Norma tuzilishi',
      d: 'Gipoteza, dispozitsiya yoki sanksiya?',
      bd: 'Normashunos',
    },
    {
      k: 'olim',
      e: 'pair',
      src: 'olim',
      ic: '🎓',
      n: 'Olimlar',
      d: 'Mutafakkir va uning g‘oyasini juftlang',
      bd: 'Akademik',
    },
    {
      k: 'tasnif',
      e: 'tasnif',
      src: 'tasnif',
      ic: '🗂',
      n: 'Tasnif',
      d: 'Kartochkani to‘g‘ri toifaga joylang',
      bd: 'Tasnifchi',
    },
    {
      k: 'juft',
      e: 'pair',
      src: 'juft',
      ic: '🧩',
      n: 'Juftlash',
      d: 'Atama va ta’rifni moslang, so‘ng tekshiring',
      bd: 'Moslashtiruvchi',
    },
  ],
  xoh: [
    {
      k: 'xron',
      e: 'xron',
      src: 'xron',
      ic: '📅',
      n: 'Xronologiya',
      d: '4 ta tarixiy hujjatni yil bo‘yicha tartiblang',
      sig: 1,
      bd: 'Xronolog',
    },
    {
      k: 'pair',
      e: 'pair',
      src: 'cards',
      ic: '🤝',
      n: 'Diplomatik juftlash',
      d: 'Atama va uning ma’nosini juftlang',
      bd: 'Diplomat',
    },
    {
      k: 'veto',
      e: 'swipe',
      src: 'tn',
      ic: '✋',
      n: 'Veto',
      d: 'Tasdiqmi yoki veto? Surib qaror qiling',
      L: ['✋ Veto', '✅ Tasdiq'],
      bd: 'Veto ustasi',
    },
    {
      k: 'tasnif',
      e: 'tasnif',
      src: 'tasnif',
      ic: '🗂',
      n: 'Tasnif',
      d: 'Vaziyatni to‘g‘ri toifaga joylang',
      bd: 'Tasnifchi',
    },
    {
      k: 'juft',
      e: 'pair',
      src: 'juft',
      ic: '🧩',
      n: 'Juftlash',
      d: 'Qoida va tushunchani moslang, so‘ng tekshiring',
      bd: 'Moslashtiruvchi',
    },
    {
      k: 'syujet',
      e: 'kadr',
      src: 'syujet',
      ic: '🕵',
      n: 'Zarin daryosi ishi',
      d: 'Syujet: 3 qadamli ish, siz qaror qilasiz',
      bd: 'Xalqaro tergovchi',
    },
    {
      k: 'boron',
      e: 'mc',
      src: 'boron',
      n_: 10,
      sec: 8,
      ic: '⚡',
      n: 'Bo‘ron',
      d: '10 ta tezkor savol, har biriga 8 soniya',
      bd: 'Bo‘ron',
    },
    {
      k: 'duel',
      e: 'mc',
      src: 'duel',
      n_: 8,
      sec: 20,
      ic: '⚔',
      n: 'Duel savollari',
      d: '8 ta savol, har biriga 20 soniya',
      bd: 'Duelchi',
    },
  ],
  kh: [
    {
      k: 'hok',
      e: 'tasnif',
      src: 'hok',
      ic: '⚖',
      n: 'Hokimiyat taqsimoti',
      d: 'Vakolatni to‘g‘ri organga yuboring',
      sig: 1,
      bd: 'Taqsimotchi',
    },
    { k: 'hb', e: 'swipe', src: 'hb', ic: '👆', n: 'Huquqmi yoki burchmi?', d: 'Surib ajrating', bd: 'Fuqaro' },
    {
      k: 'bet',
      e: 'bet',
      src: 'mc',
      ic: '💰',
      n: 'Tikish',
      d: 'Bilimingizga ishonasizmi? Coinlarni tiking',
      bd: 'Tavakkalchi',
    },
    {
      k: 'tasnif',
      e: 'tasnif',
      src: 'tasnif',
      ic: '🗂',
      n: 'Tasnif',
      d: 'Vaziyatni to‘g‘ri toifaga joylang',
      bd: 'Tasnifchi',
    },
    {
      k: 'juft',
      e: 'pair',
      src: 'juft',
      ic: '🧩',
      n: 'Juftlash',
      d: 'Qoida va tushunchani moslang, so‘ng tekshiring',
      bd: 'Moslashtiruvchi',
    },
    {
      k: 'syujet',
      e: 'kadr',
      src: 'syujet',
      ic: '🕵',
      n: 'Asosiy qonun izidan',
      d: 'Syujet: 3 qadamli ish, siz qaror qilasiz',
      bd: 'Konstitutsiya himoyachisi',
    },
    {
      k: 'boron',
      e: 'mc',
      src: 'boron',
      n_: 10,
      sec: 8,
      ic: '⚡',
      n: 'Bo‘ron',
      d: '10 ta tezkor savol, har biriga 8 soniya',
      bd: 'Bo‘ron',
    },
    {
      k: 'duel',
      e: 'mc',
      src: 'duel',
      n_: 8,
      sec: 20,
      ic: '⚔',
      n: 'Duel savollari',
      d: '8 ta savol, har biriga 20 soniya',
      bd: 'Duelchi',
    },
    {
      k: 'mos',
      e: 'pair',
      src: 'cards',
      ic: '🔗',
      n: 'Moslashtirish',
      d: 'Atama va ta’rifni juftlang',
      bd: 'Atamashunos',
    },
  ],
  fh: [
    {
      k: 'shart',
      e: 'contract',
      src: 'shart',
      ic: '✍',
      n: 'Shartnoma tuz',
      d: 'Shartnomaning muhim shartlarini tanlang',
      sig: 1,
      bd: 'Shartnomachi',
    },
    {
      k: 'haq',
      e: 'swipe',
      src: 'tn',
      ic: '👆',
      n: 'Haqiqatmi?',
      d: 'Tasdiq to‘g‘rimi yoki noto‘g‘ri — suring',
      L: ['❌ Yo‘q', '✅ Ha'],
      bd: 'Haqgo‘y',
    },
    {
      k: 'muddat',
      e: 'num',
      src: 'muddat',
      ic: '⏳',
      n: 'Muddatni hisobla',
      d: 'Kodeksdagi muddat va raqamlar',
      bd: 'Muddatshunos',
    },
    {
      k: 'tasnif',
      e: 'tasnif',
      src: 'tasnif',
      ic: '🗂',
      n: 'Tasnif',
      d: 'Vaziyatni to‘g‘ri toifaga joylang',
      bd: 'Tasnifchi',
    },
    {
      k: 'juft',
      e: 'pair',
      src: 'juft',
      ic: '🧩',
      n: 'Juftlash',
      d: 'Qoida va tushunchani moslang, so‘ng tekshiring',
      bd: 'Moslashtiruvchi',
    },
    {
      k: 'syujet',
      e: 'kadr',
      src: 'syujet',
      ic: '🕵',
      n: '«Bozorchi» ishi',
      d: 'Syujet: 3 qadamli ish, siz qaror qilasiz',
      bd: 'Fuqarolik advokati',
    },
    {
      k: 'boron',
      e: 'mc',
      src: 'boron',
      n_: 10,
      sec: 8,
      ic: '⚡',
      n: 'Bo‘ron',
      d: '10 ta tezkor savol, har biriga 8 soniya',
      bd: 'Bo‘ron',
    },
    {
      k: 'duel',
      e: 'mc',
      src: 'duel',
      n_: 8,
      sec: 20,
      ic: '⚔',
      n: 'Duel savollari',
      d: '8 ta savol, har biriga 20 soniya',
      bd: 'Duelchi',
    },
    {
      k: 'mos',
      e: 'pair',
      src: 'cards',
      ic: '🔗',
      n: 'Moslashtirish',
      d: 'Atama va ta’rifni juftlang',
      bd: 'Atamashunos',
    },
  ],
  mh: [
    {
      k: 'kadr',
      e: 'kadr',
      src: 'kadr',
      ic: '🗂',
      n: 'Kadrlar bo‘limi',
      d: '3 qadamli ish: siz qaror qilasiz',
      sig: 1,
      bd: 'Kadrlar ustasi',
    },
    {
      k: 'hisob',
      e: 'num',
      src: 'hisob',
      ic: '🧮',
      n: 'Hisob-kitob',
      d: 'Ish vaqti, ta’til, muddatlar, to‘lovlar',
      bd: 'Hisobchi',
    },
    {
      k: 'qon',
      e: 'swipe',
      src: 'tn',
      ic: '👆',
      n: 'Qonuniymi?',
      d: 'Tasdiq to‘g‘rimi — suring',
      L: ['🚫 Yo‘q', '✅ Ha'],
      bd: 'Inspektor',
    },
  ],
  mol: [
    {
      k: 'budjet',
      e: 'tasnif',
      src: 'budjet',
      ic: '📊',
      n: 'Budjet tuz',
      d: 'To‘lovni to‘g‘ri toifaga joylang',
      sig: 1,
      bd: 'Budjetchi',
    },
    {
      k: 'birja',
      e: 'bet',
      src: 'mc',
      ic: '📈',
      n: 'Birja',
      d: 'Coinlarni tiking — kurs ko‘tariladimi?',
      bd: 'Birja sheri',
    },
    { k: 'pair', e: 'pair', src: 'cards', ic: '🤝', n: 'Juftlash', d: 'Atama ↔ ta’rif', bd: 'Moliyachi' },
  ],
  mul: [
    {
      k: 'savdo',
      e: 'auction',
      src: 'mc',
      ic: '🔨',
      n: 'Kim oshdi savdo',
      d: 'Lotga narx qo‘ying — to‘g‘ri bilsangiz yutasiz',
      sig: 1,
      bd: 'Savdo ustasi',
    },
    {
      k: 'ash',
      e: 'tasnif',
      src: 'ash',
      ic: '🏛',
      n: 'Ashyoviy huquqlar',
      d: 'Huquq turi va himoya usulini aniqlang',
      bd: 'Mulkshunos',
    },
    { k: 'pair', e: 'pair', src: 'cards', ic: '🤝', n: 'Juftlash', d: 'Atama ↔ ta’rif', bd: 'Kadastrchi' },
  ],
};
const shuf = a => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pick = (a, n) => shuf(a).slice(0, n);
const arenaOf = fan => ARENA[fan] || null;
const ready = (fan, g) => {
  const A = arenaOf(fan),
    src = g.src;
  if (src === 'tn') return A && A.Q.filter(q => q.k === 'tn').length >= 8;
  if (src === 'mc') return A && A.Q.filter(q => q.k !== 'tn' && q.o.length === 4).length >= 6;
  if (src === 'cards') return A && A.K.length >= 5;
  const v = FG[fan]?.[src];
  return (
    !!v &&
    (Array.isArray(v)
      ? v.length >= (g.e === 'kadr' || g.e === 'contract' ? 2 : 6)
      : v.sets?.some(s => s.items.length >= 6))
  );
};

// Raund: {items (mijozga), key (serverda), rev (javobdan keyin ko'rsatiladigan izoh/manba), n — ball maksimumi}
function round(fan, g) {
  const A = arenaOf(fan),
    F = FG[fan] || {};
  switch (g.e) {
    case 'tasnif': {
      const S = (F[g.src]?.sets || []).filter(s => s.items.length >= 6),
        s = S[Math.floor(Math.random() * S.length)],
        it = pick(s.items, 8);
      return {
        title: s.title,
        cats: s.cats,
        items: it.map(x => ({ t: x.t })),
        key: it.map(x => x.c),
        rev: it.map(x => ({ s: x.s, e: x.e })),
        n: it.length,
      };
    }
    case 'swipe': {
      if (g.src === 'hb') {
        const s = F.hb.sets[0],
          it = pick(s.items, 8);
        return {
          L: s.cats,
          items: it.map(x => ({ t: x.t })),
          key: it.map(x => x.c),
          rev: it.map(x => ({ s: x.s, e: x.e })),
          n: it.length,
        };
      }
      const it = pick(
        A.Q.filter(q => q.k === 'tn'),
        8,
      );
      return {
        L: g.L,
        items: it.map(x => ({ t: x.q })),
        key: it.map(x => (x.c === 0 ? 1 : 0)),
        rev: it.map(x => ({ s: x.s, e: x.e })),
        n: it.length,
      };
    }
    case 'pair': {
      if (g.src === 'juft') {
        const x = pick(F.juft || [], 1)[0],
          R = shuf(x.pairs.map((_, i) => i)); // dhn_juft: butun to'plam (4 juft, bir mavzu) — to'plam ichida tekshirilgan
        return {
          L: x.pairs.map(p => p[0]),
          R: R.map(i => x.pairs[i][1]),
          key: x.pairs.map((_, i) => R.indexOf(i)),
          rev: x.pairs.map((_, i) => ({ s: x.s, ...(i === 0 ? { e: x.e } : {}) })),
          n: x.pairs.length,
        };
      }
      const P = g.src === 'olim' ? (F.olim || []).map(x => [x.a, x.b, x.s]) : A.K.map(k => [k.f, k.b, k.s]),
        it = pick(P, 5),
        R = shuf(it.map((_, i) => i));
      return {
        L: it.map(x => x[0]),
        R: R.map(i => it[i][1]),
        key: it.map((_, i) => R.indexOf(i)),
        rev: it.map(x => ({ s: x[2] })),
        n: it.length,
      };
    }
    case 'xron': {
      const all = shuf(F.xron || []),
        it = [];
      for (const x of all) {
        if (!it.some(y => y.y === x.y)) it.push(x);
        if (it.length === 4) break;
      } // bir xil yil bitta raundda bo'lmaydi
      const ord = shuf(it.map((_, i) => i));
      return {
        items: ord.map(i => ({ t: it[i].ev })),
        key: [...ord.keys()].sort((a, b) => it[ord[a]].y - it[ord[b]].y),
        rev: ord.map(i => ({ y: it[i].y, s: it[i].s })),
        n: 4,
      };
    }
    case 'bet':
    case 'auction': {
      const it = pick(
        A.Q.filter(q => q.k !== 'tn' && q.o.length === 4),
        g.e === 'bet' ? 6 : 5,
      );
      const qs = it.map(q => {
        const o = shuf([0, 1, 2, 3]);
        return { q: q.q, o: o.map(i => q.o[i]), c: o.indexOf(q.c || 0), s: q.s, e: q.e };
      });
      return {
        items: qs.map(x => ({ q: x.q, o: x.o })),
        key: qs.map(x => x.c),
        rev: qs.map(x => ({ s: x.s, e: x.e })),
        n: qs.length,
      };
    }
    case 'contract': {
      const it = pick(F.shart || [], 2),
        sets = it.map(x => {
          const all = shuf([...x.ok, ...x.no]);
          return { x, all };
        });
      return {
        items: sets.map(({ x, all }) => ({ title: x.title, q: x.q, o: all })),
        key: sets.map(({ x, all }) => all.map((o, i) => (x.ok.includes(o) ? i : -1)).filter(i => i >= 0)),
        rev: sets.map(({ x }) => ({ s: x.s, e: x.e })),
        n: 2,
      };
    }
    case 'num': {
      const it = pick(F[g.src] || [], 6);
      return {
        items: it.map(x => ({ q: x.q, u: x.u })),
        key: it.map(x => x.a),
        rev: it.map(x => ({ s: x.s, e: x.e })),
        n: it.length,
      };
    }
    case 'mc': {
      const it = pick(F[g.src] || [], g.n_ || 8).map(q => {
        const o = shuf(q.o.map((_, i) => i));
        return { q: q.q, o: o.map(i => q.o[i]), c: o.indexOf(0), s: q.s, e: q.e };
      }); // o[0] — to'g'ri
      return {
        sec: g.sec || 0,
        items: it.map(x => ({ q: x.q, o: x.o })),
        key: it.map(x => x.c),
        rev: it.map(x => ({ s: x.s, e: x.e })),
        n: it.length,
      };
    }
    case 'kadr': {
      const x = pick(F[g.src] || [], 1)[0],
        st = x.steps.map(s => {
          const o = shuf([0, 1, 2, 3]);
          return { q: s.q, o: o.map(i => s.o[i]), c: o.indexOf(0), s: s.s, e: s.e };
        });
      return {
        title: x.title,
        intro: x.intro,
        items: st.map(s => ({ q: s.q, o: s.o })),
        key: st.map(s => s.c),
        rev: st.map(s => ({ s: s.s, e: s.e })),
        n: 3,
      };
    }
  }
  return null;
}
// Baholash: ok — to'g'ri elementlar soni; bet/auction — tangalar ham
function grade(g, R, ans, bets) {
  const k = R.key,
    a = Array.isArray(ans) ? ans : [];
  if (g.e === 'contract') {
    const r = k.map((ok, i) => {
      const s = new Set((Array.isArray(a[i]) ? a[i] : []).map(Number));
      return s.size === ok.length && ok.every(j => s.has(j)) ? 1 : 0;
    });
    return { ok: r.reduce((x, y) => x + y, 0), per: r };
  }
  if (g.e === 'xron') {
    const r = k.map((v, i) => (Number(a[i]) === v ? 1 : 0));
    return { ok: r.reduce((x, y) => x + y, 0), per: r };
  }
  const r = k.map((v, i) => (Number(a[i]) === Number(v) ? 1 : 0)),
    ok = r.reduce((x, y) => x + y, 0);
  if (g.e === 'bet' || g.e === 'auction') {
    const B = (Array.isArray(bets) ? bets : []).map(x => Math.max(1, Math.min(g.e === 'bet' ? 3 : 5, Number(x) || 1)));
    const coins = r.reduce((c, v, i) => c + (v ? 2 * (B[i] || 1) : -(B[i] || 1)), g.e === 'bet' ? 10 : 20);
    return { ok, per: r, coins };
  }
  return { ok, per: r };
}
const gamesOf = gr => {
  const A = arenaOfGr(gr);
  return A ? (GAMES[A.id] || []).filter(g => ready(A.id, g)).map(g => ({ ...g, fan: A.id })) : [];
};
const wkKey = (fan, k) => 'fgw_' + weekStart() + '_' + fan + '_' + k;

export const PUBLIC_GAMES = {
  // Tayyorlov kartalari: o'yinlar, eng yaxshi ⭐, haftalik o'rin, Premium holati
  async 'fg.home'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const L = gamesOf(w.gr);
    if (!L.length) return { ok: 1, list: [] };
    const best = (await S.get('fgb_' + w.pk)) || {},
      prem = (await premiumOf(S, w.gr, w.pk)).on ? 1 : 0,
      list = [];
    for (const g of L) {
      const T = (await S.get(wkKey(g.fan, g.k))) || {},
        rk = Object.entries(T)
          .sort((x, y) => y[1].s - x[1].s || x[1].ms - y[1].ms)
          .findIndex(([pk]) => pk === w.pk);
      list.push({
        k: g.k,
        ic: g.ic,
        n: g.n,
        d: g.d,
        sig: g.sig ? 1 : 0,
        st: best[g.k]?.st || 0,
        rank: rk >= 0 ? rk + 1 : 0,
      });
    }
    return { ok: 1, fan: L[0].fan, prem, list };
  },
  async 'fg.start'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const g = gamesOf(w.gr).find(x => x.k === String(b.g || ''));
    if (!g) return { err: 'game' };
    if (!(await premiumOf(S, w.gr, w.pk)).on) return { err: 'premium' };
    const R = round(g.fan, g);
    if (!R) return { err: 'empty' };
    ev(S, w, 'practice.started', { mode: 'game', game: g.k, subject: g.fan });
    const rid = rnd(12);
    await S.set('fgr_' + rid, { pk: w.pk, fan: g.fan, g: g.k, key: R.key, rev: R.rev, n: R.n, ts: now() });
    const { key, rev, ...pub } = R;
    return { ok: 1, rid, e: g.e, g: { k: g.k, n: g.n, ic: g.ic, L: R.L || g.L }, ...pub };
  },
  async 'fg.done'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const rid = String(b.rid || '')
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 16),
      R = await S.get('fgr_' + rid);
    if (!R || R.pk !== w.pk || now() - R.ts > TTL) return { err: 'round' };
    await S.del('fgr_' + rid);
    const g = (GAMES[R.fan] || []).find(x => x.k === R.g);
    if (!g) return { err: 'game' };
    const res = grade(g, R, b.ans, b.bets),
      p = R.n ? res.ok / R.n : 0,
      st = p >= 0.99 ? 3 : p >= 0.6 ? 2 : p > 0 ? 1 : 0,
      ms = Math.max(0, Math.min(30 * 60e3, Number(b.ms) || 0));
    await addAct(S, w.pk, R.n, res.ok); // XP, seriya, kunlik maqsad
    ev(S, w, 'practice.completed', {
      mode: 'game',
      game: g.k,
      subject: R.fan,
      total: R.n,
      correct_count: res.ok,
      score_pct: Math.round(p * 100),
    });
    const best = (await S.get('fgb_' + w.pk)) || {},
      prev = best[g.k] || { st: 0, n: 0 },
      badge = st === 3 && !prev.bd ? g.bd : '';
    best[g.k] = { st: Math.max(prev.st || 0, st), n: (prev.n || 0) + 1, bd: prev.bd || (st === 3 ? 1 : 0) };
    await S.set('fgb_' + w.pk, best);
    const wk = wkKey(R.fan, g.k),
      T = (await S.get(wk)) || {},
      sc = res.coins != null ? res.coins : res.ok,
      cur = T[w.pk];
    if (!cur || sc > cur.s || (sc === cur.s && ms < cur.ms)) {
      T[w.pk] = { n: w.name, s: sc, ms };
      await S.set(wk, T);
    }
    const rk =
      Object.entries(T)
        .sort((x, y) => y[1].s - x[1].s || x[1].ms - y[1].ms)
        .findIndex(([pk]) => pk === w.pk) + 1;
    return {
      ok: 1,
      score: res.ok,
      n: R.n,
      per: res.per,
      coins: res.coins,
      stars: st,
      xp: res.ok * 10,
      rank: rk,
      badge,
      key: R.key,
      rev: R.rev,
    };
  },
  async 'fg.top'(S, b) {
    const w = await whoAuth(S, b);
    if (!w) return { err: 'auth' };
    const g = gamesOf(w.gr).find(x => x.k === String(b.g || ''));
    if (!g) return { err: 'game' };
    const T = (await S.get(wkKey(g.fan, g.k))) || {};
    return {
      ok: 1,
      list: Object.entries(T)
        .sort((x, y) => y[1].s - x[1].s || x[1].ms - y[1].ms)
        .slice(0, 10)
        .map(([pk, x]) => ({ n: x.n, s: x.s, me: pk === w.pk ? 1 : 0 })),
    };
  },
};
