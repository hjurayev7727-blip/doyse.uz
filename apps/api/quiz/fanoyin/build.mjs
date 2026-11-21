// node quiz/fanoyin/build.mjs → data/fanoyin.json + src/fo_key.mjs (docs/QARORLAR-FAN-OYIN.md; tekshirilgan ver/ fayllaridan)
// FO[fan] = { Q (quiz + duel + bo'ron → arena banki), K (moslashtirish → kartochkalar), tasnif {sets}, juft [{pairs, e, s}] (DHN kabi: raund — bitta to'plam), syujet [kadr: 3 qadamli boblar] }
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const D = fileURLToPath(new URL('./', import.meta.url));
const cyr = s => /[Ѐ-ӿ]/.test(JSON.stringify(s));
const FO = {};
const files = ['ver', 'ver2'].flatMap(d =>
  fs.existsSync(D + d)
    ? fs
        .readdirSync(D + d)
        .filter(x => x.endsWith('.json'))
        .sort()
        .map(n => [d, n])
    : [],
); // ver2 — 2-yarim (jami JH hajmi)
for (const [dir, n] of files) {
  const [fan, t] = n.replace('.json', '').split('_'),
    x = JSON.parse(fs.readFileSync(D + dir + '/' + n, 'utf8')).set,
    h = dir === 'ver2' ? 'h' : '';
  const F = FO[fan] || (FO[fan] = { Q: [], K: [], tasnif: { sets: [] }, juft: [], syujet: [], boron: [], duel: [] });
  const okQ = q => q.o.length >= 2 && new Set(q.o).size === q.o.length && q.c >= 0 && q.c < q.o.length && !cyr(q);
  const add = (q, i, tag) =>
    okQ(q) && F.Q.push({ t, k: q.k, q: q.q, o: q.o, c: q.c, e: q.e, s: q.s, l: q.l, id: `fo${t}${h}${tag}${i}` });
  x.quiz.forEach((q, i) => {
    add(q, i, 'q');
  });
  x.games.duel.forEach((q, i) => {
    add({ ...q, k: 'mc', c: 0, l: 2 }, i, 'd');
  });
  x.oyin.boron.forEach((q, i) => {
    add({ ...q, k: 'mc', c: 0, l: 1 }, i, 'b');
  });
  // ⚡ Bo'ron va 🎯 Duel — alohida o'yin (mc dvigateli) ham, bank ham
  x.oyin.boron.forEach(q => {
    okQ({ ...q, c: 0 }) && F.boron.push({ t, q: q.q, o: q.o, e: q.e, s: q.s });
  });
  x.games.duel.forEach(q => {
    okQ({ ...q, c: 0 }) && F.duel.push({ t, q: q.q, o: q.o, e: q.e, s: q.s });
  });
  x.oyin.mos.forEach(p => {
    !cyr(p) && F.K.push({ t, f: p.a, b: p.b, s: p.s });
  });
  for (const s of [...x.games.tasnif, ...x.oyin.tasnif])
    if (s.cards.length >= 6 && s.cards.every(c => c.c >= 0 && c.c < s.cats.length) && !cyr(s))
      F.tasnif.sets.push({
        t,
        title: s.title,
        cats: s.cats,
        items: s.cards.map(c => ({ t: c.t, c: c.c, e: c.e, s: c.s })),
      });
  for (const s of [...x.games.juft, ...x.oyin.juft]) {
    // to'plam ichida chap va o'ng takrorlanmasin
    const P = s.pairs.filter(p => p.length === 2),
      ok = P.length >= 3 && new Set(P.map(p => p[0])).size === P.length && new Set(P.map(p => p[1])).size === P.length;
    if (ok && !cyr(s)) F.juft.push({ t, title: s.title, pairs: P, e: s.e || '', s: s.s || '' });
  }
  const sy = x.syujet,
    qs = sy.qs.filter(q => q.o.length === 4 && new Set(q.o).size === 4 && !cyr(q));
  for (
    let i = 0;
    i + 3 <= qs.length;
    i += 3 // bob → 3 qadamli ishlar (kadr dvigateli)
  )
    F.syujet.push({
      t,
      title: `${sy.title}: ${sy.nom} (${i / 3 + 1})`.replace(/ \(davomi\) \(/, ' (davomi, '),
      intro: sy.intro,
      steps: qs.slice(i, i + 3).map(q => ({ q: q.q, o: q.o, s: q.s, e: q.e })),
    });
}
// bir xil savol matni bir marta (Q, boron, duel) — 1- va 2-yarim orasida takror bo'lishi mumkin
const uq = L => {
  const S = new Set();
  return L.filter(q => {
    const k = q.q.toLowerCase().replace(/[^a-z0-9]/g, '');
    return !S.has(k) && S.add(k);
  });
};
for (const F of Object.values(FO)) {
  F.Q = uq(F.Q);
  F.boron = uq(F.boron);
  F.duel = uq(F.duel);
}
// 19.11: Worker kodida emas — R2 dagi private faylda (src/fo.mjs). data/fanoyin.json → deploy-doyse.sh R2 ga qo'yadi; nomi mazmun xeshi bilan (src/fo_key.mjs)
{
  const s = JSON.stringify(FO),
    k = 'fanoyin.' + (await import('node:crypto')).createHash('md5').update(s).digest('hex').slice(0, 10) + '.json';
  fs.mkdirSync(D + '../../data', { recursive: true });
  fs.writeFileSync(D + '../../data/fanoyin.json', s);
  fs.writeFileSync(
    D + '../../src/fo_key.mjs',
    `// Avtomatik: node quiz/fanoyin/build.mjs — R2 dagi FO fayli nomi (data/fanoyin.json mazmuni xeshi)\nexport const FO_KEY = '${k}';\n`,
  );
}
for (const [f, F] of Object.entries(FO))
  console.log(
    f,
    'Q',
    F.Q.length,
    'K',
    F.K.length,
    'tasnif',
    F.tasnif.sets.length,
    'juft',
    F.juft.length,
    'syujet',
    F.syujet.length,
    'boron',
    F.boron.length,
    'duel',
    F.duel.length,
  );
