// v15: jonli seminar ballari — server (src/results.mjs, room.mjs) va shtab (shtab.html) uchun YAGONA formula.
// Server bu faylni `import '../site/score.js'` bilan oladi (globalThis.SEMSCORE), brauzer — oddiy <script>.
//   * Bir odam = bitta yozuv: bir xil ism (kalit) bilan bir necha qurilma (sid) birlashtiriladi; har savolga birinchi javob hisoblanadi.
//   * Kech qo'shilgan talaba: faqat qo'shilgandan keyin ochilgan savollar hisobga olinadi.
//   * 100 ballik shkala (src/activity.mjs roomScores bilan bir xil): bosqich = 20 × Σ(to'g'ri × (1 + 0,1 × tezlik)) ÷ ko'rilgan savollar
//     ÷ 1,1 (o'qituvchi 06.10: tezlik bonusi qoladi, bosqich maks. 20); seminar = 5 × qatnashgan bosqichlar o'rtachasi (0–100).
//     Javob berilmagan (ko'rsatilgan) savol — xato. Bonus savol (×2) — ikki savol vaznida. Shaxsiy p — MVP siz (MVP alohida: studs[].mvp, +3).
//   * Jamoa balli = a'zolar seminar ballari o'rtachasi + SOYA maslahati (−2) + dalil sotib olish (oluvchi −5, sotuvchi +5).
//     Jamoa bosqich bali (ekran uchun) = shu bosqichda qatnashgan a'zolar o'rtachasi.
//   * Jamoa/guruh foizi (dalil chegarasi uchun) = to'g'ri javoblar ÷ berilgan javoblar.
//   * O'yin bosqichlari (TASNIF, JUFTLASH, DUEL — src/gameq.mjs) ham shu formulada: bosqich bali 0..20. Juftlashda javob ulushi
//     qisman (ok = to'g'ri juftlar / 4). DUEL raundlari (1–2, 3–4, final) — duel(); har talabaning bosqich bali oddiy formulada (0..20).
//   * DUEL chempioni: jamoa balliga +2 (DUEL_PTS) — SOYA/sotib olish kabi jamoa tuzatmasi (adj); shaxsiy ballar va bosqich 0..20
//     normalizatsiyasi o'zgarmaydi. Faqat duel bosqichining barcha savollari ochilgandan keyin (o.duel = {s, seed}).
//   * v33: seminar yordami (log kind='help', a={k:'50'|'hint'}): 50/50 bilan berilgan javob bali ko'pi bilan 50% (HELP50 = 0,5 —
//     to'g'ri × 0,5, tezlik bonusi ham); to'g'ri javoblar soni (ok) va jamoa/guruh foizi o'zgarmaydi. Maslahat balga ta'sir qilmaydi.
(function (G) {
  const STG = ['a', 'b', 'c', 'd', 'z'],
    HELP50 = 0.5,
    MAXP = 20,
    SPD = 0.1,
    MVP_PTS = 3,
    SOYA_PTS = 2,
    BUY_PTS = 5,
    DUEL_PTS = 2;
  const TH = { a: 50, b: 60, c: 70 }; // dalil ochilish chegarasi (jamoaning shu bosqichdagi %)
  const EVN = { a: 2, b: 3, c: 4 }; // bosqich yutilganda ochiladigan dalil raqami (e1 — kirishda)
  const pkey = n =>
    String(n || '')
      .toLowerCase()
      .replace(/[ʻʼ'‘’`]/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .sort()
      .join(' ');
  const r1 = x => Math.round(x * 10) / 10;

  // o: { rows:[{kind:'join'|'ans'|'exit', sid, name, team, q, ok, ms, ts}], stages:{a:[ids]..}, void, kicked, shown:{q:ts},
  //      bonus:qid, soya:{s:{TEAM:{q,o}}}, buys:[{s,b,f}], mvp:{s:key}, sec:id=>soniya, teamOf:(t,name)=>jamoa, only:[ids]|null, teams:[], ind — individual rejim (Duel) }
  function score(o) {
    const vd = new Set(o.void || []),
      kk = new Set(o.kicked || []),
      shown = o.shown || {},
      only = o.only ? new Set(o.only) : null;
    const sec = o.sec || (() => 60),
      teamOf = o.teamOf || (t => t || '—'),
      stages = o.stages || {};
    const inSt = new Set(STG.flatMap(s => stages[s] || []));
    const P = {},
      bySid = {},
      firstAns = {};
    // 1) qo'shilishlar: sid -> odam (ism kaliti)
    for (const x of o.rows || []) {
      if (x.kind !== 'join' || kk.has(x.sid)) continue;
      const k = pkey(x.name) || '#' + x.sid;
      const p =
        P[k] ||
        (P[k] = {
          key: k,
          name: x.name,
          team: teamOf(x.team, x.name) || '—',
          sids: [],
          t0: x.ts || 0,
          ans: {},
          ex: 0,
          exq: {},
          st: {},
          mvp: 0,
        });
      if (x.ts && (!p.t0 || x.ts < p.t0)) p.t0 = x.ts;
      if (!p.sids.includes(x.sid)) p.sids.push(x.sid);
      bySid[x.sid] = p;
    }
    // 2) javoblar va ilovadan chiqishlar
    for (const x of o.rows || []) {
      if (x.kind === 'join' || kk.has(x.sid)) continue;
      const p = bySid[x.sid];
      if (!p) continue;
      if (x.kind === 'exit') {
        p.ex++;
        if (x.q) p.exq[x.q] = (p.exq[x.q] || 0) + 1;
        continue;
      }
      if (x.kind === 'help') {
        let h = x.a;
        try {
          h = typeof h === 'string' ? JSON.parse(h) : h;
        } catch (e) {}
        if (h && h.k === '50') (p.h50 || (p.h50 = {}))[x.q] = 1;
        continue;
      }
      if (x.kind && x.kind !== 'ans') continue;
      if (!inSt.has(x.q)) continue; // ovoz (vote_) va begona savollar alohida
      if (x.ts && (firstAns[x.q] == null || x.ts < firstAns[x.q])) firstAns[x.q] = x.ts;
      if (p.ans[x.q]) continue; // bir odamning birinchi javobi
      p.ans[x.q] = { ok: Math.max(0, Math.min(1, Number(x.ok) || 0)), ms: Number(x.ms) || 0 };
    }
    const shownAt = id => shown[id] || (firstAns[id] != null ? firstAns[id] - sec(id) * 1000 : null);
    const persons = Object.values(P),
      mvpOf = o.mvp || {};
    // 22.10: Swiss Duel — yarim final/final savollari faqat maydondagilarga (qolganlar tomosha qiladi, ularning balliga kirmaydi)
    const dl = o.duel,
      dW = {};
    if (dl && STG.includes(dl.s) && isSw(stages[dl.s] || [], dl.seed))
      for (const x of swiss({ persons }, stages[dl.s] || [], dl.seed, null, o.ind).r)
        if (x.ph !== 'sw') {
          const on = new Set((dl.onk || {})[x.k] || x.m.flatMap(m => [m.a, m.b]));
          for (const id of (stages[dl.s] || []).slice(3 * x.k, 3 * x.k + 3)) dW[id] = on;
        } // onk — server raund boshida saqlagan
    // 3) har odam, har bosqich
    for (const p of persons) {
      let tot = 0,
        np = 0,
        n = 0,
        okN = 0;
      for (const s of STG) {
        let E = 0,
          OK = 0,
          SP = 0,
          a = 0,
          ok = 0,
          ms = 0;
        for (const id of stages[s] || []) {
          if (vd.has(id) || (only && !only.has(id))) continue;
          const an = p.ans[id],
            sa = shownAt(id);
          if (!an && (sa == null || sa < p.t0)) continue; // kech qo'shilgan / ko'rsatilmagan savol (javob bergan bo'lsa — hisoblanadi)
          if (dW[id] && !dW[id].has(p.team)) continue;
          const w = id === o.bonus ? 2 : 1;
          E += w;
          if (!an) continue;
          a++;
          ms += an.ms;
          if (an.ok) {
            const k = p.h50 && p.h50[id] ? HELP50 : 1;
            ok += an.ok;
            OK += w * k * an.ok;
            SP += w * k * an.ok * Math.max(0, 1 - an.ms / (sec(id) * 1000));
          }
        }
        const nsp = o.plan && o.plan[s] === 'Q'; // 13.10: Quiz bandi — faqat to'g'ri soni (teng bo'lsa vaqt — reytingda ms)
        const pts = E ? (nsp ? (MAXP * OK) / E : (MAXP * (OK + SPD * SP)) / E / (1 + SPD)) : 0; // 06.10: tezlik bonusi bilan maks. 20 (seminar maks. 100)
        p.st[s] = { pts: r1(pts), e: E, a, ok, ms };
        if (E) {
          tot += pts;
          np++;
        }
        n += a;
        okN += ok;
      }
      p.mvp = STG.filter(s => mvpOf[s] && mvpOf[s] === p.key).length;
      Object.assign(p, { n, ok: r1(okN), p: np ? r1((5 * tot) / np) : 0, np });
    }
    // 4) jamoalar va guruh
    const T = {},
      grp = {},
      best = {};
    const tm = name => T[name] || (T[name] = { name, st: {}, adj: 0, auto: 0, members: 0 });
    (o.teams || []).forEach(tm);
    for (const p of persons) tm(p.team).members++;
    for (const s of STG) {
      let ga = 0,
        gok = 0;
      for (const t of Object.values(T)) t.st[s] = { pts: 0, a: 0, ok: 0, m: 0, pct: 0 };
      for (const p of persons) {
        const x = p.st[s],
          t = T[p.team].st[s];
        if (!x.a) continue;
        t.m++;
        t.pts += x.pts;
        t.a += x.a;
        t.ok += x.ok;
        ga += x.a;
        gok += x.ok;
        const b = best[s];
        if (!b || x.pts > b.pts || (x.pts === b.pts && (x.ok > b.ok || (x.ok === b.ok && x.ms < b.ms))))
          best[s] = { key: p.key, name: p.name, team: p.team, pts: x.pts, ok: x.ok, ms: x.ms };
      }
      for (const t of Object.values(T)) {
        const x = t.st[s];
        x.pts = x.m ? r1(x.pts / x.m) : 0;
        x.pct = x.a ? Math.round((x.ok / x.a) * 100) : 0;
      }
      grp[s] = { a: ga, ok: gok, pct: ga ? Math.round((gok / ga) * 100) : 0 };
    }
    for (const [s, m] of Object.entries(o.soya || {}))
      for (const team of Object.keys(m || {})) if (T[team]) T[team].adj -= SOYA_PTS;
    for (const b of o.buys || []) {
      if (T[b.b]) T[b.b].adj -= BUY_PTS;
      if (T[b.f]) T[b.f].adj += BUY_PTS;
    }
    // DUEL chempioni (+2) — bosqichning hamma savollari ochilgan (yoki javob berilgan) bo'lsa
    let duelChamp = '';
    const dIds =
      dl && STG.includes(dl.s) ? (stages[dl.s] || []).filter(id => !vd.has(id) && (!only || only.has(id))) : [];
    if (
      dIds.length &&
      dIds.length === (stages[dl.s] || []).filter(id => !vd.has(id)).length &&
      dIds.every(id => shown[id] != null || firstAns[id] != null)
    ) {
      duelChamp = duelX({ persons }, stages[dl.s] || [], dl.seed || [], null, o.ind).champ;
      if (duelChamp && T[duelChamp]) T[duelChamp].adj += DUEL_PTS;
    }
    for (const p of persons)
      if (p.np) {
        const t = T[p.team];
        t.sum = (t.sum || 0) + p.p;
        t.np = (t.np || 0) + 1;
      }
    for (const t of Object.values(T)) t.auto = r1((t.np ? t.sum / t.np : 0) + t.adj);
    const teams = Object.values(T)
      .filter(t => t.name !== '—')
      .sort((a, b) => b.auto - a.auto);
    return { persons, bySid, teams, T, grp, best, duelChamp };
  }

  // Har bosqichda jamoa sardori almashadi: a'zolar qo'shilish tartibida, bosqich raqami bo'yicha navbat
  function captains(persons, si) {
    const by = {};
    for (const p of persons) if (p.team && p.team !== '—') (by[p.team] = by[p.team] || []).push(p);
    const out = {};
    for (const [t, m] of Object.entries(by)) {
      m.sort((a, b) => a.t0 - b.t0 || (a.key < b.key ? -1 : 1));
      out[t] = m[si % m.length].name;
    }
    return out;
  }

  // DUEL: ids — bosqichning 9 savoli (3 raund × 3), seed — jamoalar tartibi (bosqich boshidagi ball bo'yicha).
  // 4+ jamoa: 1–2, 3–4, final; 3 jamoa: 1–2, 3 – mag'lub, final; 2 jamoa: 3 raund (ko'p yutgan). Raund g'olibi — jamoa a'zolarining
  // to'g'ri javob % (to'g'ri ÷ javob), teng bo'lsa — o'rtacha tezlik, keyin tartib. n — joriy (ochilgan) savollar soni (jonli ekran uchun).
  function duel(sc, ids, seed, n) {
    const R = [],
      L = n == null ? ids.length : Math.min(n, ids.length);
    const stat = (team, qs) => {
      let a = 0,
        ok = 0,
        ms = 0;
      for (const p of sc.persons)
        if (p.team === team)
          for (const id of qs) {
            const x = p.ans[id];
            if (x) {
              a++;
              ok += x.ok;
              ms += x.ms;
            }
          }
      return { t: team, a, pct: a ? Math.round((ok / a) * 100) : 0, ms: a ? Math.round(ms / a) : 0 };
    };
    const win = (A, B) =>
      A.pct !== B.pct ? (A.pct > B.pct ? A : B) : A.a && B.a && A.ms !== B.ms ? (A.ms < B.ms ? A : B) : A;
    const s = seed.slice(0, 4),
      k3 = s.length === 3;
    for (let k = 0; k < 3; k++) {
      if (s.length < 2 || 3 * k >= ids.length) break;
      const qs = ids.slice(3 * k, 3 * k + 3).slice(0, Math.max(0, L - 3 * k));
      let pair;
      if (s.length === 2) pair = [s[0], s[1]];
      else if (k === 0) pair = [s[0], s[1]];
      else if (k === 1) pair = k3 ? [s[2], R[0]?.l] : [s[2], s[3]];
      else pair = [R[0]?.w, R[1]?.w];
      if (!pair[0] || !pair[1]) break;
      const A = stat(pair[0], qs),
        B = stat(pair[1], qs),
        done = qs.length === 3 || 3 * k + qs.length >= ids.length,
        w = win(A, B);
      R.push({ k, a: A, b: B, n: qs.length, ...(done ? { w: w.t, l: w === A ? B.t : A.t } : {}) });
      if (!done) break;
    }
    let champ = '';
    if (R.length === 3 && R[2].w)
      champ =
        s.length === 2
          ? Object.entries(R.reduce((m, x) => ((m[x.w] = (m[x.w] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1])[0][0]
          : R[2].w;
    return { r: R, champ, seed: s };
  }

  // 22.10 (docs/QARORLAR-REJIM-DUEL.md): Swiss — 4 dan ko'p ishtirokchi (jamoa, individual rejimda — odam; «jamoa» = ism).
  // Raundlar = ids/3 (har raund 3 savol). 3+ raund: oxirgi ikkitasi — yarim final (1–4, 2–3) va final, oldingilari Swiss (hamma o'ynaydi,
  // hech kim chiqmaydi); 3 dan kam — faqat Swiss, chempion jadval boshida. Juftlash: g'alaba → to'g'ri → tezlik bo'yicha qo'shnisi bilan,
  // avvalgi raqib qaytarilmaydi; toq sonda jadval oxiridagi (hali «soya» bilan o'ynamagan) — «soya» (~, raund o'rtachasi) ga qarshi.
  // Raund g'olibi: individual — to'g'ri javoblar soni, jamoa — to'g'ri %; teng bo'lsa — o'rtacha tezlik; javobsiz yutqazadi.
  // n — hisobga olinadigan savollar (jonli ekran: joriy raund juftligi oldingi raundlardan chiqadi).
  function swiss(sc, ids, seed, n, ind) {
    // pley-off: 4+ ishtirokchi — yarim final + final; 3 — faqat final (TOP-2); 2 — pley-off yo'q (hamma raund o'zaro, ko'p yutgan)
    const L = n == null ? ids.length : Math.min(n, ids.length),
      NR = Math.floor(ids.length / 3),
      U = seed.length,
      PO = NR >= 3 ? (U >= 4 ? 2 : U === 3 ? 1 : 0) : 0,
      SW = NR - PO;
    const by = {};
    for (const p of sc.persons) (by[p.team] = by[p.team] || []).push(p);
    const stat = (u, qs) => {
      let a = 0,
        ok = 0,
        ms = 0;
      for (const p of by[u] || [])
        for (const id of qs) {
          const x = p.ans[id];
          if (x) {
            a++;
            ok += x.ok;
            ms += x.ms;
          }
        }
      return { t: u, a, ok, v: ind ? ok : a ? ok / a : 0, ms: a ? ms / a : 0 };
    };
    const beats = (A, B) => (A.v !== B.v ? A.v > B.v : A.a && B.a ? A.ms <= B.ms : A.a >= B.a); // to'liq teng — jadvalda yuqoridagi (A)
    const S = {};
    seed.forEach((u, i) => {
      S[u] = { t: u, i, w: 0, ok: 0, ms: 0, a: 0, met: [], bye: 0 };
    });
    const avg = x => (x.a ? x.ms / x.a : 1e9);
    const rank = () => Object.values(S).sort((x, y) => y.w - x.w || y.ok - x.ok || avg(x) - avg(y) || x.i - y.i);
    const pairUp = () => {
      const R = rank();
      let bye = null;
      if (R.length % 2)
        bye =
          R.slice()
            .reverse()
            .find(x => !x.bye) || R[R.length - 1];
      const left = R.filter(x => x !== bye);
      let tries = 0;
      // jadval tartibida eng yaqin raqib; boshi berk bo'lsa orqaga qaytadi (cheklangan urinish), topilmasa — ochko'z (takror raqib mumkin)
      const go = L => {
        if (!L.length) return [];
        const [a, ...rest] = L;
        for (let j = 0; j < rest.length && tries < 4000; j++) {
          tries++;
          if (a.met.includes(rest[j].t)) continue;
          const sub = go(rest.filter((_, i) => i !== j));
          if (sub) return [[a.t, rest[j].t], ...sub];
        }
        return null;
      };
      const out =
        go(left) ||
        (() => {
          const o = [],
            l = left.slice();
          while (l.length) {
            const a = l.shift();
            let j = l.findIndex(b => !a.met.includes(b.t));
            if (j < 0) j = 0;
            o.push([a.t, l.splice(j, 1)[0].t]);
          }
          return o;
        })();
      if (bye) out.push([bye.t, '~']);
      return out;
    };
    const R = [];
    for (let k = 0; k < NR && 3 * k <= L; k++) {
      const qs = ids.slice(3 * k, 3 * k + 3).slice(0, Math.max(0, L - 3 * k)),
        done = qs.length === 3,
        ph = k < SW ? 'sw' : PO === 2 && k === SW ? 'sf' : 'f';
      let pairs;
      if (ph === 'sw') pairs = pairUp();
      else if (ph === 'sf') {
        const t = rank()
          .slice(0, 4)
          .map(x => x.t);
        pairs = [
          [t[0], t[3]],
          [t[1], t[2]],
        ];
      } else if (PO === 2) pairs = [[R[k - 1].m[0].w, R[k - 1].m[1].w]];
      else {
        const t = rank()
          .slice(0, 2)
          .map(x => x.t);
        pairs = [[t[0], t[1]]];
      }
      const st = pairs
          .flat()
          .filter(u => u !== '~')
          .map(u => stat(u, qs)),
        U = {};
      st.forEach(x => {
        U[x.t] = x;
      });
      const ans = st.filter(x => x.a),
        sh = {
          t: '~',
          a: 1,
          ok: 0,
          v: st.length ? st.reduce((m, x) => m + x.v, 0) / st.length : 0,
          ms: ans.length ? ans.reduce((m, x) => m + x.ms, 0) / ans.length : 0,
        };
      sh.ok = ind ? sh.v : 0;
      const m = pairs.map(([a, b]) => {
        const A = U[a],
          B = b === '~' ? sh : U[b],
          w = beats(A, B) ? a : b;
        return { a, b, x: r1(A.ok), y: r1(B.ok), ...(done ? { w } : {}) };
      });
      if (done && ph === 'sw')
        for (const x of m) {
          const A = S[x.a],
            B = S[x.b];
          if (x.w === x.a) A.w++;
          else if (B) B.w++;
          if (B) {
            A.met.push(x.b);
            B.met.push(x.a);
          } else A.bye = 1;
          for (const z of [A, B])
            if (z) {
              const u = U[z.t];
              z.ok += u.ok;
              z.ms += u.ms * u.a;
              z.a += u.a;
            }
        }
      R.push({ k, ph, m, n: qs.length });
      if (!done) break;
    }
    const fin = NR > 0 && R.length === NR && R[NR - 1].m.every(x => x.w);
    const champ = !fin ? '' : PO ? R[NR - 1].m[0].w : rank()[0].t;
    return { r: R, champ, seed, nr: NR, sw: SW, st: rank().map(x => ({ t: x.t, w: x.w, ok: r1(x.ok) })) };
  }
  // 4 dan ko'p ishtirokchi yoki 9 dan ko'p savol — Swiss (22.10: 4 tagacha ham hamma raund o'ynaladi); qolgani — eski 1–2, 3–4, final
  function isSw(ids, seed) {
    return (seed || []).length > 4 || ((seed || []).length >= 2 && Math.floor((ids || []).length / 3) > 3);
  }
  const duelX = (sc, ids, seed, n, ind) =>
    isSw(ids, seed) ? swiss(sc, ids, seed, n, ind) : duel(sc, ids, seed || [], n);

  G.SEMSCORE = {
    score,
    captains,
    duel,
    duelX,
    swiss,
    isSw,
    pkey,
    STG,
    HELP50,
    TH,
    EVN,
    MAXP,
    MVP_PTS,
    SOYA_PTS,
    BUY_PTS,
    DUEL_PTS,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
