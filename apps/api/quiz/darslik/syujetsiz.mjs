// QARORLAR-QUIZ-NURPAY 21–22: NurPay bosqich savollari (a/b/c/d/z, 570) — SYUJETSIZ qayta yoziladi (id, tur, bosqich saqlanadi → progress buzilmaydi);
// asl syujet src/data.mjs da qoladi (NurPay o'yini uchun). Qo'shimcha: «Moslashtirish» juftliklari (atama ↔ ta'rif) har mavzuga.
//   node quiz/darslik/syujetsiz.mjs batch gen|ver [m01 …]  → sz/gen|ver/mNN.json
//   node quiz/darslik/syujetsiz.mjs apply                  → src/data_sz.mjs (SZ overlay + PAIRS)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
const D = fileURLToPath(new URL('./', import.meta.url)),
  ROOT = D + '../../';
const { Q } = await import(ROOT + 'src/game.mjs');
const { TR } = await import(ROOT + 'src/data_tr.mjs');
const META = JSON.parse(fs.readFileSync(D + 'text/meta.json', 'utf8'));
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
const orig = t =>
  Object.entries(Q)
    .filter(([, q]) => q.m === t && !q.x)
    .map(([id, q]) => ({ id, typ: q.typ, st: q.st.slice(3), t: q.t, o: q.o, c: q.c, u: q.u, iz: q.iz, ttl: q.ttl }));

const TXT = {
  type: 'object',
  additionalProperties: false,
  required: ['t', 'o', 'iz', 'ttl'],
  properties: {
    t: { type: 'string' },
    o: { type: 'array', items: { type: 'string' } },
    iz: { type: 'string' },
    ttl: { type: 'string' },
  },
};
const C = { anyOf: [{ type: 'integer' }, { type: 'array', items: { type: 'integer' } }, { type: 'number' }] };
const ITEM = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'typ', 'c', 'u', 'uz', 'ru', 'en'],
  properties: {
    id: { type: 'string' },
    typ: { type: 'string', enum: ['tf', 'mc', 'multi', 'num', 'err', 'sort'] },
    c: C,
    u: { type: 'string' },
    uz: TXT,
    ru: TXT,
    en: TXT,
  },
};
const PAIR = {
  type: 'object',
  additionalProperties: false,
  required: ['a', 'b', 's'],
  properties: { a: { type: 'string' }, b: { type: 'string' }, s: { type: 'string' } },
};
const GEN = {
  type: 'object',
  additionalProperties: false,
  required: ['items', 'pairs'],
  properties: { items: { type: 'array', items: ITEM }, pairs: { type: 'array', items: PAIR } },
};
const VER = {
  type: 'object',
  additionalProperties: false,
  required: ['bad'],
  properties: {
    bad: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'why', 'fix'],
        properties: {
          id: { type: 'string' },
          why: { type: 'string' },
          fix: ITEM,
        },
      },
    },
    badPairs: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['n', 'why', 'fix'],
        properties: { n: { type: 'integer' }, why: { type: 'string' }, fix: PAIR },
      },
    },
  },
};
VER.required.push('badPairs');

const RULES = `QOIDALAR (o‘qituvchi qarori, 13.10.2026):
- Bu savollar ilgari «NurPay ishi» syujetiga bog‘langan edi (NurPay, R.X., P.O., Sh.A., J.E., A.K., kanal, hokim o‘rinbosari, sanalar, dalillar m01e1…). Endi ular SYUJETSIZ: har savol o‘zi mustaqil, 1–2 gaplik neytral vaziyat (A., B., S.), syujet nomlari, sanalar, «dalil», «ish», «tergovchi bizning ishda» kabi bog‘lanishlar YO‘Q.
- Savol tekshiradigan huquqiy qoida, tur (typ), bosqich va qiyinlik saqlanadi. Darslik (Rustambayev, Nurmuhammedova, 2026) va amaldagi JK ga zid bo‘lmasin; JK ustun. Bu Umumiy qism mavzusi: Maxsus qism moddasi kalitni hal qilmasin. Ko‘p bosqichli raqamli hisob — bir qadamli qilinadi.
- Turlar: tf — o: ["To‘g‘ri","Noto‘g‘ri"], c 0/1. mc — 4 variant, c — to‘g‘ri indeks. multi — 4–5 variant, c — to‘g‘ri indekslar massivi (2–3 ta). num — c son, u birlik. err — t ichida aynan 4 ta [[bo‘lak]], c — XATO bo‘lak indeksi (0–3), o = []. sort — ttl (saralash sharti), o — 4 toifa, t — saralanadigan bitta holat, c — to‘g‘ri toifa. Asl tur «ev» (dalil) bo‘lsa — typ "mc" ga aylantiring (4 variant).
- Variantlar ≈ teng uzunlikda; javob savolda ko‘rinmasin; inkor oddiy harf. iz ≤ 220 belgi: «JK N-m. K-q.: …».
- ru va en — uz ning aniq tarjimasi (err dagi [[…]] bo‘laklar soni va tartibi bir xil; tf da ru ["Верно","Неверно"], en ["True","False"]). ttl bo‘sh bo‘lishi mumkin ("").
- O‘zbek lotin: o‘, g‘ (‘), tutuq ’. Kirill faqat ru da.`;

function jk(ids) {
  return [...new Set(ids)]
    .slice(0, 40)
    .map(n => {
      try {
        return execFileSync('python3', [ROOT + 'i18n/jk/art.py', String(n), 'uz'], { encoding: 'utf8' });
      } catch {
        return '';
      }
    })
    .join('\n');
}
const arts = items =>
  jk(items.flatMap(q => [...(q.iz || '').matchAll(/(\d+)(?:-(\d))?-m\./g)].map(m => m[1] + (m[2] ? '-' + m[2] : ''))));
const text = t =>
  CH[t].map(b => `===== DARSLIK, ${META[b].rim} bob\n` + fs.readFileSync(D + `text/${b}.txt`, 'utf8')).join('\n\n');
function gen(t) {
  const it = orig(t);
  return {
    model: 'claude-sonnet-5-5',
    max_tokens: 64000,
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: GEN } },
    system: [
      {
        type: 'text',
        text: 'Siz jinoyat huquqi o‘qituvchisisiz. DOYSE ilovasi uchun test savollarini qayta yozasiz.\n' + RULES,
      },
    ],
    messages: [
      {
        role: 'user',
        content: `${text(t)}\n\n===== AMALDAGI JK\n${arts(it)}\n\n===== ASL (SYUJETLI) SAVOLLAR, mavzu ${t}, ${it.length} ta — HAR BIRINI shu id bilan syujetsiz qayta yozing:\n${JSON.stringify(it)}\n\nQo‘shimcha: pairs — shu mavzudan 10 ta «Moslashtirish» juftligi: a — atama (≤40 belgi), b — darslik/JK bo‘yicha qisqa ta’rif (≤110 belgi, atama so‘zi ta’rifda takrorlanmasin), s — «JK 25-m. 1-q.» yoki «Darslik, IX bob».`,
      },
    ],
  };
}
function ver(t) {
  const g = JSON.parse(fs.readFileSync(D + `sz/gen/${t}.json`, 'utf8'));
  return {
    model: 'claude-opus-5-5',
    max_tokens: 64000,
    output_config: { effort: 'high', format: { type: 'json_schema', schema: VER } },
    system: [
      {
        type: 'text',
        text:
          'Siz qat’iy taqrizchisiz. Boshqa model syujetsiz qayta yozgan savollarni tekshirasiz: kalit (c) to‘g‘rimi, yagona javobmi, izoh kalitga mosmi, syujet izlari qolmaganmi, darslik/JK ga zid emasmi, ru/en uz bilan mosmi, tur qoidalari bajarilganmi. FAQAT muammolilarni qaytaring (bad: to‘liq tuzatilgan element; badPairs: n — juftlik indeksi).\n' +
          RULES,
      },
    ],
    messages: [
      {
        role: 'user',
        content: `${text(t)}\n\n===== AMALDAGI JK\n${arts(g.items)}\n\n===== TEKSHIRILADIGAN (mavzu ${t})\n${JSON.stringify(g)}`,
      },
    ],
  };
}

const [mode, kind, ...rest] = process.argv.slice(2);
if (mode === 'apply') {
  const SZ = {},
    PAIRS = {};
  let nb = 0;
  for (const t of Object.keys(CH)) {
    const gp = D + `sz/gen/${t}.json`;
    if (!fs.existsSync(gp)) continue;
    const g = JSON.parse(fs.readFileSync(gp)),
      vp = D + `sz/ver/${t}.json`,
      v = fs.existsSync(vp) ? JSON.parse(fs.readFileSync(vp)) : { bad: [], badPairs: [] };
    for (const x of g.items) {
      const y = v.bad.find(b => b.id === x.id)?.fix || x;
      if (!Q[y.id]) continue;
      nb += v.bad.some(b => b.id === x.id);
      const cyr = /[Ѐ-ӿ]/.test(y.uz.t + y.uz.o.join('') + y.uz.iz),
        errN = y.typ === 'err' && (y.uz.t.match(/\[\[/g) || []).length !== 4;
      if (cyr || errN) {
        console.log('⚠ tashlandi', y.id, cyr ? 'kirill' : 'err bo‘laklari');
        continue;
      }
      SZ[y.id] = { typ: y.typ, c: y.c, ...(y.typ === 'num' ? { u: y.u } : {}), uz: y.uz, ru: y.ru, en: y.en };
    }
    PAIRS[t] = g.pairs.map((p, n) => v.badPairs.find(b => b.n === n)?.fix || p);
  }
  fs.writeFileSync(
    ROOT + 'src/data_sz.mjs',
    '// Avtomatik: node quiz/darslik/syujetsiz.mjs apply — NurPay bosqich savollarining syujetsiz matni (id bo‘yicha overlay; asl syujet src/data.mjs da)\n' +
      `export const SZ = ${JSON.stringify(SZ)};\nexport const PAIRS = ${JSON.stringify(PAIRS)};\n`,
  );
  console.log(
    'SZ',
    Object.keys(SZ).length,
    '/',
    Object.keys(Q).length,
    'Opus tuzatgan',
    nb,
    'juftlik',
    Object.values(PAIRS).flat().length,
  );
} else if (mode === 'batch' && (kind === 'gen' || kind === 'ver')) {
  const ts = rest.length ? rest : Object.keys(CH),
    mk = kind === 'gen' ? gen : ver;
  const key = fs
    .readFileSync(ROOT + '../../../APLUS/.env.local', 'utf8')
    .match(/^ANTHROPIC_API_KEY=(.+)$/m)[1]
    .trim()
    .replace(/^["']|["']$/g, '');
  const client = new Anthropic({ apiKey: key });
  fs.mkdirSync(D + `sz/${kind}`, { recursive: true });
  const batch = await client.messages.batches.create({ requests: ts.map(t => ({ custom_id: t, params: mk(t) })) });
  console.log('batch', batch.id);
  fs.appendFileSync(D + 'batches.log', `${new Date().toISOString()} sz-${kind} ${batch.id} ${ts.join(',')}\n`);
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
    fs.writeFileSync(D + `sz/${kind}/${r.custom_id}.json`, m.content.find(c => c.type === 'text').text);
    console.log(r.custom_id, 'ok out', m.usage.output_tokens);
  }
} else console.log('foydalanish: syujetsiz.mjs batch gen|ver [mNN…] | apply');
