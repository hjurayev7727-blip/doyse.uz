// QARORLAR-QUIZ-NURPAY 62–65, 75, 98: yangi o'yinlar kontenti — har mavzuga, har o'yinga ~20 (Sonnet yozadi, Opus tekshiradi; Batch API).
//   ⚡ boron  — 20 ta tezkor savol (qisqa: savol ≤ 110 belgi, variant ≤ 40, 3–4 variant; o[0] to'g'ri)
//   🔗 juft   — 7 to'plam × 3 juft (QARORLAR-QUIZ-NURPAY 110: bitta ekranga sig'adi) (qoida ↔ tushuncha), mavjud GAMES.juft formatida
//   🧩 mos    — 10 ta yangi «atama ↔ ta'rif» (mavjud PAIRS 10 ta bilan jami 20)
//   🗂 tasnif — 2 to'plam × 10 karta (toifaga ajratish), mavjud GAMES.tasnif formatida
//   node quiz/darslik/oyin.mjs batch gen|ver [m01 …]  → oyin/gen|ver/mNN.json
//   OUT=<repo>/src node quiz/darslik/oyin.mjs apply  → <OUT>/oyin_data.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
const D = fileURLToPath(new URL('./', import.meta.url)),
  ROOT = D + '../../';
const { MNOM } = await import(ROOT + 'src/game.mjs');
const { GAMES } = await import(ROOT + 'src/games_data.mjs');
const { PAIRS } = await import(ROOT + 'src/data_sz.mjs');
const META = JSON.parse(fs.readFileSync(D + 'text/meta.json', 'utf8'));
const TS = Array.from({ length: 15 }, (_, i) => 'm' + String(i + 1).padStart(2, '0'));
const CH = {
  m01: ['b01'],
  m02: ['b02'],
  m03: ['b03', 'b04'],
  m04: ['b05', 'b06'],
  m05: ['b07'],
  m06: ['b08'],
  m07: ['b09'],
  m08: ['b10'],
  m09: ['b12'],
  m10: ['b11'],
  m11: ['b13', 'b14'],
  m12: ['b15'],
  m13: ['b16'],
  m14: ['b17'],
  m15: ['b17', 'b18'],
};

const S = () => ({ type: 'string' }),
  A = it => ({ type: 'array', items: it }),
  O = (req, props) => ({ type: 'object', additionalProperties: false, required: req, properties: props });
const BQ = O(['q', 'o', 'e', 's'], { q: S(), o: A(S()), e: S(), s: S() });
const JF = O(['title', 'pairs'], { title: S(), pairs: A(A(S())) });
const MP = O(['a', 'b', 's'], { a: S(), b: S(), s: S() });
const TC = O(['t', 'c', 'e', 's'], { t: S(), c: { type: 'integer' }, e: S(), s: S() });
const TF = O(['title', 'cats', 'cards'], { title: S(), cats: A(S()), cards: A(TC) });
const SET = O(['boron', 'juft', 'mos', 'tasnif'], { boron: A(BQ), juft: A(JF), mos: A(MP), tasnif: A(TF) });
const VER = O(['ok', 'why', 'set'], { ok: { type: 'boolean' }, why: S(), set: SET });

const RULES = `QOIDALAR (o‘qituvchi qarori, 13.10.2026): DOYSE o‘yinlari uchun YANGI kontent, shu mavzudan.
- boron (⚡ Bo‘ron — tezkor savol poygasi, har savolga bir necha soniya): aniq 20 ta. Savol ≤ 110 belgi, bitta aniq fakt yoki qoida; 3–4 variant, har biri ≤ 40 belgi; o[0] — to‘g‘ri (server aralashtiradi). e ≤ 160 belgi izoh.
- juft (🔗 Juftlash, bitta ekranga sig‘ishi kerak): aniq 7 to‘plam × 3 juft. title — «Qoida ↔ tushuncha» kabi; pairs — [chap, o‘ng]: chap — qisqa qoida/vaziyat (≤ 60 belgi), o‘ng — tushuncha/modda (≤ 30 belgi); bir to‘plamda o‘ng tomonlar takrorlanmasin.
- mos (🧩 Moslashtirish): aniq 10 ta «atama ↔ ta’rif»: a — atama (≤ 40 belgi), b — darslik/JK bo‘yicha QISQA ta’rif (≤ 60 belgi, atama so‘zi ta’rifda takrorlanmasin). MAVJUD juftliklarni takrorlamang (ro‘yxat quyida).
- tasnif (🗂 Tasnif): aniq 2 to‘plam × 10 karta. title — tasniflash sharti; cats — 3–4 toifa; cards: t — 1–2 gaplik vaziyat (A., B. …), c — to‘g‘ri toifa indeksi, e ≤ 160 belgi izoh. Har toifaga kamida 2 karta. MAVJUD to‘plamlarni takrorlamang.
- s: manba «modda:qism» (masalan "21:3") yoki "" (faqat darslik bo‘lsa). Hammasi darslik (Rustambayev, Nurmuhammedova, 2026) va amaldagi JK ga zid emas; JK ustun; Umumiy qism — Maxsus qism moddasi kalitni hal qilmasin; yagona to‘g‘ri javob.
- O‘zbek lotin: o‘, g‘ (‘), tutuq ’. Kirill yo‘q.`;

const text = t =>
  CH[t].map(b => `===== DARSLIK, ${META[b].rim} bob\n` + fs.readFileSync(D + `text/${b}.txt`, 'utf8')).join('\n\n');
const have = t =>
  `===== MAVJUD (takrorlamang)\nmos: ${JSON.stringify((PAIRS[t] || []).map(p => p.a))}\ntasnif: ${JSON.stringify((GAMES[t]?.tasnif || []).map(x => x.title))}\njuft: ${JSON.stringify((GAMES[t]?.juft || []).map(x => x.title))}`;
const gen = t => ({
  model: 'claude-sonnet-5-5',
  max_tokens: 32000,
  output_config: { effort: 'medium', format: { type: 'json_schema', schema: SET } },
  system: [{ type: 'text', text: 'Siz jinoyat huquqi o‘qituvchisi va o‘yin dizaynerisiz.\n' + RULES }],
  messages: [
    { role: 'user', content: `${text(t)}\n\n${have(t)}\n\nMavzu ${t} (${MNOM[t] || ''}) uchun to‘plamni yozing.` },
  ],
});
const ver = t => ({
  model: 'claude-opus-5-5',
  max_tokens: 32000,
  output_config: { effort: 'high', format: { type: 'json_schema', schema: VER } },
  system: [
    {
      type: 'text',
      text:
        'Siz qat’iy taqrizchisiz. O‘yin kontentini tekshiring: har kalit darslik va amaldagi JK bo‘yicha yagona to‘g‘ri, izoh va manba mos, shu mavzuga tegishli, uzunlik va son qoidalari bajarilgan, takror yo‘q. ok=true bo‘lsa set — o‘zgarishsiz; aks holda to‘liq tuzatilgan set, why — nima tuzatildi.\n' +
        RULES,
    },
  ],
  messages: [
    {
      role: 'user',
      content: `${text(t)}\n\n${have(t)}\n\n===== TEKSHIRILADIGAN (mavzu ${t})\n${fs.readFileSync(D + `oyin/gen/${t}.json`, 'utf8')}`,
    },
  ],
});

const [mode, kind, ...rest] = process.argv.slice(2);
if (mode === 'batch' && (kind === 'gen' || kind === 'ver')) {
  const ts = rest.length ? rest : TS,
    mk = kind === 'gen' ? gen : ver;
  const key = fs
    .readFileSync(ROOT + '../../../APLUS/.env.local', 'utf8')
    .match(/^ANTHROPIC_API_KEY=(.+)$/m)[1]
    .trim()
    .replace(/^["']|["']$/g, '');
  const client = new Anthropic({ apiKey: key });
  fs.mkdirSync(D + `oyin/${kind}`, { recursive: true });
  const batch = await client.messages.batches.create({ requests: ts.map(t => ({ custom_id: t, params: mk(t) })) });
  console.log('batch', batch.id);
  fs.appendFileSync(D + 'batches.log', `${new Date().toISOString()} oyin-${kind} ${batch.id} ${ts.join(',')}\n`);
  let st;
  do {
    await new Promise(r => setTimeout(r, 30000));
    st = await client.messages.batches.retrieve(batch.id);
    console.log(st.processing_status, JSON.stringify(st.request_counts));
  } while (st.processing_status !== 'ended');
  let inT = 0,
    outT = 0;
  for await (const r of await client.messages.batches.results(batch.id)) {
    if (r.result.type !== 'succeeded') {
      console.log(r.custom_id, r.result.type);
      continue;
    }
    const m = r.result.message;
    inT += m.usage.input_tokens;
    outT += m.usage.output_tokens;
    if (m.stop_reason !== 'end_turn') {
      console.log(r.custom_id, m.stop_reason);
      continue;
    }
    fs.writeFileSync(D + `oyin/${kind}/${r.custom_id}.json`, m.content.find(c => c.type === 'text').text);
    console.log(r.custom_id, 'ok out', m.usage.output_tokens);
  }
  console.log('TOKENS in', inT, 'out', outT);
} else if (mode === 'apply') {
  const OUT = process.env.OUT;
  if (!OUT) throw new Error('OUT=<repo>/src kerak (asosiy papkaga yozilmaydi)');
  const cyr = s => /[Ѐ-ӿ]/.test(JSON.stringify(s)),
    R = {};
  for (const t of TS) {
    const vp = D + `oyin/ver/${t}.json`,
      gp = D + `oyin/gen/${t}.json`;
    if (!fs.existsSync(vp) && !fs.existsSync(gp)) continue;
    const x = fs.existsSync(vp) ? JSON.parse(fs.readFileSync(vp, 'utf8')).set : JSON.parse(fs.readFileSync(gp, 'utf8'));
    R[t] = {
      boron: x.boron.filter(q => q.o.length >= 3 && new Set(q.o).size === q.o.length && !cyr(q)),
      juft: x.juft.filter(j => j.pairs.length >= 3 && !cyr(j)),
      mos: x.mos.filter(p => p.a && p.b && p.b.length <= 70 && !cyr(p)),
      tasnif: x.tasnif.filter(s => s.cards.every(c => c.c >= 0 && c.c < s.cats.length) && !cyr(s)),
    };
  }
  fs.writeFileSync(
    OUT + '/oyin_data.mjs',
    '// Avtomatik: node quiz/darslik/oyin.mjs apply — yangi o‘yinlar kontenti (QARORLAR-QUIZ-NURPAY 62–65, 75)\n' +
      `export const OYIN = ${JSON.stringify(R)};\n`,
  );
  console.log(
    'oyin',
    Object.keys(R).length,
    'mavzu',
    Object.values(R).reduce((n, x) => n + x.boron.length, 0),
    'boron',
  );
} else console.log('foydalanish: oyin.mjs batch gen|ver [mNN…] | apply');
