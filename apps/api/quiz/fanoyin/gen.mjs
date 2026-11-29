// Boshqa fanlar uchun JH uslubidagi o'yin kontenti (docs/QARORLAR-FAN-OYIN.md, 19.10.2026): Opus yozadi → Opus tekshiradi.
//   node quiz/fanoyin/gen.mjs gen|ver <fan> <tNN…>   → quiz/fanoyin/gen|ver/<fan>_<tNN>.json
//   Syujet qahramonlari birinchi mavzuda yaratiladi va quiz/fanoyin/<fan>_chars.json ga saqlanadi (keyingi boblar shu bilan).
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const D = fileURLToPath(new URL('./', import.meta.url)),
  Q = D + '../';
const V2 = process.env.V === '2',
  SX = V2 ? '2' : ''; // V=2: har mavzuga 2-yarim (jami JH hajmi), gen2/ver2
// SDK doyse_v31 da o'rnatilgan (bu worktree da node_modules yo'q)
const Anthropic = createRequire(D + '../../../doyse_v31/package.json')('@anthropic-ai/sdk').default;

const FAN = {
  xoh: {
    n: 'Xalqaro ommaviy huquq',
    dir: 'xoh_tsul',
    src: 'TSUL ma’ruza matni',
    law: 'BMT Ustavi, Xalqaro Sud Statuti, 1969-y. Vena konvensiyasi va boshqa xalqaro hujjatlar',
  },
  kh: {
    n: 'Konstitutsiyaviy huquq',
    dir: 'kh_tsul',
    src: 'TSUL ma’ruza matni',
    law: 'O‘zbekiston Respublikasi Konstitutsiyasi (2023-y. tahriri) va konstitutsiyaviy qonunlar',
  },
  fh: {
    n: 'Fuqarolik huquqi',
    dir: 'fh',
    src: null,
    law: 'O‘zbekiston Respublikasi Fuqarolik kodeksi (amaldagi tahriri)',
  },
};

const S = () => ({ type: 'string' }),
  I = () => ({ type: 'integer' }),
  A = it => ({ type: 'array', items: it }),
  O = (req, props) => ({ type: 'object', additionalProperties: false, required: req, properties: props });
const TC = O(['t', 'c', 'e', 's'], { t: S(), c: I(), e: S(), s: S() });
const TF = O(['title', 'cats', 'cards'], { title: S(), cats: A(S()), cards: A(TC) });
const JF = O(['title', 'pairs', 'e', 's'], { title: S(), pairs: A(A(S())), e: S(), s: S() });
const BQ = O(['q', 'o', 'e', 's'], { q: S(), o: A(S()), e: S(), s: S() });
const DQ = O(['q', 'o', 'c', 'e', 's'], { q: S(), o: A(S()), c: I(), e: S(), s: S() });
const MP = O(['a', 'b', 's'], { a: S(), b: S(), s: S() });
const QZ = O(['k', 'q', 'o', 'c', 'e', 's', 'l'], {
  k: { type: 'string', enum: ['mc', 'tn', 'kz'] },
  q: S(),
  o: A(S()),
  c: I(),
  e: S(),
  s: S(),
  l: { type: 'integer', enum: [1, 2, 3] },
});
const CHR = O(['kod', 'ism', 'rol'], { kod: S(), ism: S(), rol: S() });
const SYU = O(['title', 'chars', 'nom', 'intro', 'outro', 'qs'], {
  title: S(),
  chars: A(CHR),
  nom: S(),
  intro: S(),
  outro: S(),
  qs: A(BQ),
});
// «compiled grammar is too large» — bitta sxema sig'madi, to'plam 4 qismga bo'linadi (har biri alohida so'rov)
const PART = {
  games: O(['tasnif', 'juft', 'duel'], { tasnif: A(TF), juft: A(JF), duel: A(DQ) }),
  oyin: O(['boron', 'juft', 'mos', 'tasnif'], {
    boron: A(BQ),
    juft: A(O(['title', 'pairs'], { title: S(), pairs: A(A(S())) })),
    mos: A(MP),
    tasnif: A(TF),
  }),
  quiz: O(['quiz'], { quiz: A(QZ) }),
  syujet: SYU,
};
const PN = { games: 'A) games', oyin: 'B) oyin', quiz: 'C) quiz', syujet: 'D) syujet' };
const VER = P => O(['ok', 'why', 'set'], { ok: { type: 'boolean' }, why: S(), set: PART[P] });

const RULES =
  f => `QOIDALAR (o‘qituvchi qarori, 19.10.2026): Doyse platformasining «${FAN[f].n}» fani uchun Jinoyat huquqidagi o‘yinlar bilan AYNAN BIR XIL uslub va formatda yangi kontent. Hajm — JH ning yarmi. Faqat shu mavzudan.
A) games — 🗂🔗⚔ o‘yinlar:
- games.tasnif: aniq 1 to‘plam × 6 karta. title — tasniflash sharti; cats — 3–4 toifa; cards.t — 1–2 gaplik vaziyat («A. …»), ≤ 160 belgi, toifa nomi yoki modda raqami kartada yozilmaydi; c — toifa indeksi; e ≤ 190 belgi izoh; har toifaga kamida 1 karta.
- games.juft: aniq 2 to‘plam × 4 juft. chap ≤ 70, o‘ng ≤ 70 belgi; har chap faqat bitta o‘ngga mos; o‘ngdagilar bir turdan (moddalar, atamalar, sanalar, organlar); e — to‘plam bo‘yicha qisqa izoh.
- games.duel: aniq 8 ta tez savol: q ≤ 140, 4 variant har biri ≤ 60; o[0] — to‘g‘ri, c=0; e ≤ 190.
B) oyin — yangi o‘yinlar:
- oyin.boron (⚡ tezkor poyga): aniq 10 ta; q ≤ 110, bitta aniq fakt; 3–4 variant ≤ 40 belgi; o[0] to‘g‘ri; e ≤ 160.
- oyin.juft: aniq 4 to‘plam × 3 juft (bitta ekranga sig‘adi): chap — qisqa qoida/vaziyat ≤ 60, o‘ng — tushuncha/modda/hujjat ≤ 30; o‘nglar takrorlanmasin.
- oyin.mos (🧩 atama ↔ ta’rif): aniq 5 ta; a ≤ 40, b ≤ 60, atama so‘zi ta’rifda takrorlanmasin.
- oyin.tasnif: aniq 1 to‘plam × 10 karta, 3–4 toifa, har toifaga kamida 2 karta; games.tasnif bilan bir xil shart bo‘lmasin.
C) quiz (Blits/test): aniq 15 ta: 9 mc (4 variant, c — to‘g‘ri indeks, to‘g‘ri javob o‘rni turlicha), 4 tn (to‘g‘ri/noto‘g‘ri tasdiq, o=["To‘g‘ri","Noto‘g‘ri"]), 2 kz (3–4 gaplik amaliy kazus, 4 variant). l — qiyinlik: 30% oson (1), 40% o‘rta (2), 30% qiyin (3). MAVJUD savollarni takrorlamang (ro‘yxat quyida).
D) syujet (NurPay kabi detektiv/hayotiy syujet, fan bo‘yicha bitta qissa): title — butun qissa nomi; chars — 4–6 qahramon (kod «K.H.» kabi bosh harflar, ism, rol); nom — shu bob nomi; intro — 3–5 gaplik jonli boshlanish (qahramonlar kodlari bilan); outro — keyingi bobga qiziqtiradigan 1 gap; qs — aniq 15 ta syujet ichidagi savol: har savol qissadagi vaziyatdan kelib chiqadi, 4 variant, o[0] to‘g‘ri, e ≤ 190, s — manba. Qissa real tashkilot/shaxs nomlarini ishlatmaydi (to‘qima davlat va tashkilotlar mumkin, xalqaro organlar — haqiqiy).
UMUMIY:
- Manba asoslari: ${FAN[f].src ? FAN[f].src + ' (faqat mazmun manbasi) va ' : ''}${FAN[f].law}. Har kalit yagona to‘g‘ri, amaldagi normaga zid emas. Tarixiy fakt/sana aniq bo‘lmasa — yozmang.
- s (manba qatori, savol tagida chiqadi): «<Hujjat> N-m.» yoki «N-m. K-q.» (masalan «BMT Ustavi 2-m. 4-b.», «Konstitutsiya 20-m. 2-q.», «FK 9-m.»); ko‘pi bilan 2 ta, «; » bilan. Normasi yo‘q (nazariya, tarix, olim, doktrina) — "". Manba javobni ochib qo‘ysa (javob — modda raqami) — "". «ma’ruza», «darslik» so‘zlari s va e da yozilmaydi; asos savol matniga yozilmaydi — stem tabiiy.
- Savol ichida javob ko‘rinmasin; to‘g‘ri variant eng uzun bo‘lib ajralib turmasin; inkor oddiy «emas/yo‘q», «barchasi to‘g‘ri» variantlari yo‘q.
- O‘zbek lotin: o‘, g‘ (‘), tutuq ’. Kirill yo‘q. Ohang — jiddiy ustoz, bachkana hazil yo‘q.`;

const topic = (f, t) => JSON.parse(fs.readFileSync(Q + FAN[f].dir + '/topics.json', 'utf8'))[t].n;
const ctx = (f, t) => {
  const dir = Q + FAN[f].dir + '/',
    p = [];
  if (fs.existsSync(dir + `src/${t}.txt`))
    p.push(`===== MANBA MATNI (${t})\n` + fs.readFileSync(dir + `src/${t}.txt`, 'utf8'));
  if (fs.existsSync(dir + 'normativ.json'))
    p.push('===== NORMATIV HUJJATLAR\n' + fs.readFileSync(dir + 'normativ.json', 'utf8'));
  const old = fs.existsSync(dir + `${t}_q.json`)
    ? JSON.parse(fs.readFileSync(dir + `${t}_q.json`, 'utf8')).map(x => x.q)
    : [];
  p.push('===== MAVJUD SAVOLLAR (takrorlamang)\n' + JSON.stringify(old));
  const cp = D + `${f}_chars.json`;
  if (V2) {
    // 1-yarim bilan takrorlanmasin; syujet — shu bobning davomi
    const x = JSON.parse(fs.readFileSync(D + `ver/${f}_${t}.json`, 'utf8')).set;
    p.push(
      '===== SHU MAVZUNING 1-QISMI (BU SAVOL, KARTA, TO‘PLAMLARNI TAKRORLAMANG — yangi jihatlar, boshqa moddalar va vaziyatlar)\n' +
        JSON.stringify({
          q: [...x.quiz, ...x.games.duel, ...x.oyin.boron, ...x.syujet.qs].map(q => q.q),
          tasnif: [...x.games.tasnif, ...x.oyin.tasnif].map(s => s.title),
          juft: [...x.games.juft, ...x.oyin.juft].flatMap(s => s.pairs.map(p => p[0])),
          mos: x.oyin.mos.map(m => m.a),
        }),
    );
    p.push(
      `===== SYUJET: «${x.syujet.title}» qissasining shu bobi DAVOMI (2-qism). title va chars o‘zgarmaydi; nom = «${x.syujet.nom} (davomi)»; intro 1-qism outro sidan davom etadi: «${x.syujet.outro}». Qahramonlar: ${JSON.stringify(x.syujet.chars)}`,
    );
  } else if (fs.existsSync(cp))
    p.push(
      '===== SYUJET (davomi; shu qahramonlar va title bilan, oldingi boblar xulosasi)\n' + fs.readFileSync(cp, 'utf8'),
    );
  else p.push('===== SYUJET: bu birinchi bob — qissa, qahramonlar va title ni yarating.');
  return p.join('\n\n');
};
const req = (kind, f, t, P, extra = '') =>
  kind === 'gen'
    ? {
        model: 'claude-opus-5-5',
        max_tokens: 32000,
        output_config: { effort: 'high', format: { type: 'json_schema', schema: PART[P] } },
        system: `Siz «${FAN[f].n}» fani bo‘yicha tajribali o‘qituvchi va ta’limiy o‘yin dizaynerisiz.\n` + RULES(f),
        messages: [
          {
            role: 'user',
            content: `${ctx(f, t)}${extra}\n\nMavzu ${t} («${topic(f, t)}») uchun FAQAT ${PN[P]} qismini yozing (qolgan qismlar alohida yoziladi).`,
          },
        ],
      }
    : {
        model: 'claude-opus-5-5',
        max_tokens: 32000,
        output_config: { effort: 'high', format: { type: 'json_schema', schema: VER(P) } },
        system:
          'Siz qat’iy taqrizchisiz. Kontentni tekshiring: har kalit manba va amaldagi norma bo‘yicha yagona to‘g‘ri; izoh va manba qatori (modda raqami) kalitga mos; shu mavzuga tegishli; son, uzunlik va qiyinlik qoidalari bajarilgan; takror yo‘q; o‘zbek imlosi. ok=true bo‘lsa set — o‘zgarishsiz; aks holda to‘liq tuzatilgan set, why — har tuzatish qisqacha.\n' +
          RULES(f),
        messages: [
          {
            role: 'user',
            content: `${ctx(f, t)}\n\n===== TEKSHIRILADIGAN: ${PN[P]} qismi (mavzu ${t} «${topic(f, t)}»)\n${JSON.stringify(JSON.parse(fs.readFileSync(D + `gen${SX}/${f}_${t}.json`, 'utf8'))[P])}`,
          },
        ],
      };
const call = async (kind, f, t, P, extra) => {
  const m = await client.messages.stream(req(kind, f, t, P, extra)).finalMessage();
  console.log(t, kind, P, m.stop_reason, 'in', m.usage.input_tokens, 'out', m.usage.output_tokens);
  if (m.stop_reason !== 'end_turn') throw new Error(`${t} ${kind} ${P}: ${m.stop_reason}`);
  return JSON.parse(m.content.find(c => c.type === 'text').text);
};

const [kind, f, ...ts] = process.argv.slice(2);
if (!['gen', 'ver'].includes(kind) || !FAN[f] || !ts.length) {
  console.log('foydalanish: gen.mjs gen|ver <xoh|kh|fh> <tNN…>');
  process.exit(1);
}
const key = fs
  .readFileSync(D + '../../../../../APLUS HUQUQ/AKTIV/APLUS/.env.local', 'utf8')
  .match(/^ANTHROPIC_API_KEY=(.+)$/m)[1]
  .trim()
  .replace(/^["']|["']$/g, '');
const client = new Anthropic({ apiKey: key });
fs.mkdirSync(D + kind + SX, { recursive: true });
for (const t of ts) {
  // syujet davomi oldingi bobga bog'liq — mavzular ketma-ket
  let out;
  if (kind === 'gen') {
    const games = await call('gen', f, t, 'games'); // oyin tasnifi/juftlashi games bilan takrorlanmasin
    const have = `\n\n===== SHU MAVZUNING games QISMI (takrorlamang)\n${JSON.stringify({ tasnif: games.tasnif.map(x => x.title), juft: games.juft.map(x => x.title), duel: games.duel.map(x => x.q) })}`;
    const [oyin, quiz, syujet] = await Promise.all(['oyin', 'quiz', 'syujet'].map(P => call('gen', f, t, P, have)));
    out = { games, oyin, quiz: quiz.quiz, syujet };
  } else {
    const R = await Promise.all(Object.keys(PART).map(P => call('ver', f, t, P)));
    const set = {},
      why = [];
    Object.keys(PART).forEach((P, i) => {
      set[P] = P === 'quiz' ? R[i].set.quiz : R[i].set;
      if (!R[i].ok) why.push(`${P}: ${R[i].why}`);
    });
    out = { ok: !why.length, why: why.join('\n'), set };
  }
  fs.writeFileSync(D + `${kind}${SX}/${f}_${t}.json`, JSON.stringify(out, null, 1));
  if (kind === 'ver' && !V2) {
    // tasdiqlangan bobdan keyin syujet davomi uchun qahramonlar va xulosa
    const sy = out.set.syujet,
      cp = D + `${f}_chars.json`,
      c = fs.existsSync(cp)
        ? JSON.parse(fs.readFileSync(cp, 'utf8'))
        : { title: sy.title, chars: sy.chars, boblar: [] };
    c.boblar = c.boblar.filter(b => b.t !== t).concat({ t, nom: sy.nom, outro: sy.outro });
    fs.writeFileSync(cp, JSON.stringify(c, null, 1));
  }
}
