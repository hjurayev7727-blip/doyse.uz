// Butun bazani qayta ko'rish (docs/QARORLAR-QUIZ-NURPAY.md 9–12, 19): QZ + CARDS (src/quiz_data.mjs) va DQ + DK (src/darslik_data.mjs),
// har mavzu bo'yicha Opus 5.5 darslik bobi + amaldagi JK bilan. Natija: review/mNN.json (faqat muammoli + hisob savollari).
//   node quiz/darslik/review.mjs batch [m01 …]    — Batch API (−50%)
//   node quiz/darslik/review.mjs apply             — review/*.json → src/quiz_data.mjs, review_patch.json (DQ/DK; final.py qo'llaydi)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
const D = fileURLToPath(new URL('./', import.meta.url)),
  ROOT = D + '../../';
const { QZ, CARDS, CASES } = await import(ROOT + 'src/quiz_data.mjs');
const { DQ, DK } = await import(ROOT + 'src/darslik_data.mjs');
const META = JSON.parse(fs.readFileSync(D + 'text/meta.json', 'utf8'));
// mavzu → darslik boblari (m11–m15: XIII–XVIII)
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

const ITEM = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'act', 'cat', 'why', 'q', 'o', 'e', 's', 'f', 'b'],
  properties: {
    id: { type: 'string' },
    act: { type: 'string', enum: ['fix', 'drop'] },
    cat: { type: 'string', enum: ['zid', 'maxsus', 'hisob', 'kalit', 'boshqa'] },
    why: { type: 'string' },
    q: { type: 'string' },
    o: { type: 'array', items: { type: 'string' } },
    e: { type: 'string' },
    s: { type: 'string' },
    f: { type: 'string' },
    b: { type: 'string' },
  },
};
const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['bad', 'calc'],
  properties: { bad: { type: 'array', items: ITEM }, calc: { type: 'array', items: { type: 'string' } } },
};

const SYS = `Siz jinoyat huquqi bo‘yicha qat’iy taqrizchisiz. DOYSE ilovasining Umumiy qism mavzusidagi test savollari va kartochkalarini darslik (Rustambayev M.X., Nurmuhammedova G.B. «Jinoyat huquqi», 2026) va amaldagi JK bilan tekshirasiz. O‘qituvchi qarorlari:
1) ZID: savol yoki kartochka darslikka yoki amaldagi JKga zid bo‘lsa — tuzating (cat "zid"). Faqat zid joy tuzatiladi; uslub, manba formati va to‘g‘ri savollar O‘ZGARMAYDI. Darslik va JK zid bo‘lsa — amaldagi JK ustun.
2) MAXSUS: bu Umumiy qism mavzusi. Kalitni Maxsus qism moddasi (97-moddadan boshlab: aniq jinoyat tarkibi, uning sanksiyasi, kvalifikatsiya belgisi) hal qilsa — savolni Umumiy qism qolipida qayta yozing: u faqat shu mavzuning umumiy institutini tekshirsin (ayb, subyekt, bosqich, ishtirok, jazo turi va h.k.), Maxsus qism moddasi kalitga ta’sir qilmasin (vaziyatda «o‘g‘irlik» kabi oddiy misol qolishi mumkin). Iloji bo‘lmasa — drop. cat "maxsus".
3) HISOB: ko‘p bosqichli raqamli hisob (jazolarni qo‘shish + almashtirish + muddat hisoblash kabi bir nechta qoida) — bir qadamli qilib soddalashtiring: faqat bitta qoida qo‘llansin. cat "hisob". Bir qadamli raqamli hisob savollari (to‘g‘ri bo‘lsa ham) id larini calc ga yozing (ularga qo‘shimcha vaqt beriladi).
4) KALIT: kalit noto‘g‘ri, ikki variant to‘g‘ri, izoh kalitga zid — tuzating yoki drop. cat "kalit".
Savollarda to‘g‘ri javob doim o[0]. Variantlar ≈ teng uzunlikda. O‘zbek lotin, ‘ va ’ belgilari, kirill yo‘q. Inkor oddiy harf («yo‘q», «emas»).
Javob: bad — FAQAT muammoli elementlar. Savol uchun (bank QZ yoki DQ): fix da q, o (4 ta, o[0] to‘g‘ri), e (≤190 belgi) to‘ldiriladi; s — QZ da JK manbasi «58:2» formatida (o‘zgarmasa eski qiymat), DQ da "" (darslik manbasi saqlanadi); f, b = "". Kartochka uchun (K yoki DK): f (old tomon), b (javob ≤300) to‘ldiriladi, q/e/s = "", o = []. drop da matn maydonlari bo‘sh. id — elementning id si aynan.`;

function jk(ids) {
  return [...new Set(ids.flatMap(a => String(a || '').split(/[;,\s]+/)).filter(Boolean))]
    .slice(0, 40)
    .map(n => {
      n = n.replace(/[¹²³⁴⁵⁶⁷⁸⁹]/g, c => '-' + ('¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c) + 1)).replace(/[^0-9-]/g, '');
      if (!n) return '';
      try {
        return execFileSync('python3', [ROOT + 'i18n/jk/art.py', n, 'uz'], { encoding: 'utf8' });
      } catch {
        return '';
      }
    })
    .join('\n');
}
function params(t) {
  const items = [
    ...QZ.filter(q => q.t === t).map(q => ({ bank: 'QZ', id: q.id, q: q.q, o: q.o, e: q.e, s: q.s || '', a: q.a })),
    ...DQ.filter(q => q.t === t).map(q => ({ bank: 'DQ', id: q.id, q: q.q, o: q.o, e: q.e, s: q.s, a: q.a })),
    ...CARDS.filter(k => k.t === t).map(k => ({ bank: 'K', id: k.id, f: k.f, b: k.b, a: k.a })),
    ...DK.filter(k => k.t === t).map(k => ({ bank: 'DK', id: k.id, f: k.f, b: k.bk, s: k.s })),
  ];
  const text = CH[t]
    .map(b => `===== DARSLIK, ${META[b].rim} bob\n` + fs.readFileSync(D + `text/${b}.txt`, 'utf8'))
    .join('\n\n');
  return {
    model: 'claude-opus-5-5',
    max_tokens: 64000,
    output_config: { effort: 'high', format: { type: 'json_schema', schema: SCHEMA } },
    system: [{ type: 'text', text: SYS }],
    messages: [
      {
        role: 'user',
        content: `${text}\n\n===== AMALDAGI JK MODDALARI\n${jk(items.map(x => x.a))}\n\n===== TEKSHIRILADIGAN (mavzu ${t}, ${items.length} ta)\n${JSON.stringify(items)}`,
      },
    ],
  };
}

const key = fs
  .readFileSync(ROOT + '../../../APLUS/.env.local', 'utf8')
  .match(/^ANTHROPIC_API_KEY=(.+)$/m)[1]
  .trim()
  .replace(/^["']|["']$/g, '');
const client = new Anthropic({ apiKey: key });
const [mode, ...rest] = process.argv.slice(2),
  ts = rest.length ? rest : Object.keys(CH);
fs.mkdirSync(D + 'review', { recursive: true });

if (mode === 'batch') {
  const batch = await client.messages.batches.create({ requests: ts.map(t => ({ custom_id: t, params: params(t) })) });
  console.log('batch', batch.id);
  fs.appendFileSync(D + 'batches.log', `${new Date().toISOString()} review ${batch.id} ${ts.join(',')}\n`);
  let s;
  do {
    await new Promise(r => setTimeout(r, 30000));
    s = await client.messages.batches.retrieve(batch.id);
    console.log(s.processing_status, JSON.stringify(s.request_counts));
  } while (s.processing_status !== 'ended');
  for await (const r of await client.messages.batches.results(batch.id)) {
    if (r.result.type !== 'succeeded') {
      console.log(r.custom_id, r.result.type);
      continue;
    }
    const m = r.result.message;
    if (m.stop_reason !== 'end_turn') {
      console.log(r.custom_id, m.stop_reason);
      continue;
    }
    const o = JSON.parse(m.content.find(c => c.type === 'text').text);
    fs.writeFileSync(D + `review/${r.custom_id}.json`, JSON.stringify(o, null, 1));
    console.log(r.custom_id, 'bad', o.bad.length, 'calc', o.calc.length, 'out', m.usage.output_tokens);
  }
} else if (mode === 'apply') {
  const R = fs
    .readdirSync(D + 'review')
    .filter(f => /^m\d\d\.json$/.test(f))
    .flatMap(f => {
      const o = JSON.parse(fs.readFileSync(D + 'review/' + f));
      return [...o.bad, ...o.calc.map(id => ({ id, act: 'calc' }))];
    });
  const by = id => R.filter(x => x.id === id),
    ok4 = x => Array.isArray(x.o) && x.o.length === 4 && new Set(x.o).size === 4 && x.q && x.e;
  const fixQ = q => {
    for (const x of by(q.id)) {
      if (x.act === 'drop') return null;
      if (x.act === 'calc') q = { ...q, h: 1 };
      if (x.act === 'fix' && ok4(x))
        q = { ...q, q: x.q, o: x.o, e: x.e, ...(x.s && /^\d/.test(x.s) ? { s: x.s } : {}), rv: x.cat };
    }
    return q;
  };
  const fixK = (k, bk) => {
    for (const x of by(k.id)) {
      if (x.act === 'drop') return null;
      if (x.act === 'fix' && x.f && x.b) k = { ...k, f: x.f, [bk]: x.b };
    }
    return k;
  };
  const QZ2 = QZ.map(fixQ).filter(Boolean),
    K2 = CARDS.map(k => fixK(k, 'b')).filter(Boolean);
  const src = fs.readFileSync(ROOT + 'src/quiz_data.mjs', 'utf8'),
    head = src.split('\n')[0];
  fs.writeFileSync(
    ROOT + 'src/quiz_data.mjs',
    `${head}\n// 13.10 review.mjs: darslik + JK bilan qayta ko'rildi (docs/QARORLAR-QUIZ-NURPAY.md)\nexport const QZ = ${JSON.stringify(QZ2)};\nexport const CARDS = ${JSON.stringify(K2)};\nexport const CASES = ${JSON.stringify(CASES)};\n`,
  );
  fs.writeFileSync(
    D + 'review_patch.json',
    JSON.stringify(
      R.filter(x => DQ.some(q => q.id === x.id) || DK.some(k => k.id === x.id)),
      null,
      1,
    ),
  );
  const cnt = a => a.reduce((m, x) => ((m[x] = (m[x] || 0) + 1), m), {});
  console.log(
    'QZ',
    QZ.length,
    '→',
    QZ2.length,
    'CARDS',
    CARDS.length,
    '→',
    K2.length,
    cnt(R.map(x => x.act + ':' + (x.cat || ''))),
  );
} else console.log('foydalanish: review.mjs batch [mNN…] | apply');
