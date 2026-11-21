// Darslik banki (docs/QARORLAR-DARSLIK.md): Sonnet 5.5 yozadi → Opus 5.5 tekshiradi.
//   node quiz/darslik/run.mjs gen b14 b21        — to'g'ridan (namuna uchun)
//   node quiz/darslik/run.mjs ver b14 b21
//   node quiz/darslik/run.mjs batch gen|ver [bNN …] — Batch API (−50%), natija kelguncha kutadi
// Kalit: APLUS/.env.local (ANTHROPIC_API_KEY). Natijalar: quiz/darslik/{gen,ver}/bNN.json
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';

const D = fileURLToPath(new URL('./', import.meta.url)),
  ROOT = D + '../../';
const env = fs.readFileSync(ROOT + '../../../APLUS/.env.local', 'utf8').match(/^ANTHROPIC_API_KEY=(.+)$/m);
if (!env) throw new Error('ANTHROPIC_API_KEY topilmadi');
const client = new Anthropic({ apiKey: env[1].trim().replace(/^["']|["']$/g, '') });
const META = JSON.parse(fs.readFileSync(D + 'text/meta.json', 'utf8'));
const { QZ } = await import(ROOT + 'src/quiz_data.mjs');
const OLD = QZ.map(q => `${q.id}: ${q.q} → ${q.o[0]}`).join('\n');
const RULES = fs.readFileSync(ROOT + 'quiz/QOIDALAR.md', 'utf8').split('## 5.')[0];
const GEN_MODEL = 'claude-sonnet-5-5',
  VER_MODEL = 'claude-opus-5-5';

const Q_ITEM = {
  type: 'object',
  additionalProperties: false,
  required: ['q', 'o', 'e', 'a', 'jk', 'par', 'iq', 'l', 'k'],
  properties: {
    q: { type: 'string' },
    o: { type: 'array', items: { type: 'string' } },
    e: { type: 'string' },
    a: { type: 'string' },
    jk: { type: 'string' },
    par: { type: 'string' },
    iq: { type: 'string' },
    l: { type: 'integer', enum: [1, 2, 3] },
    k: { type: 'string', enum: ['vaz', 'raq', 'emas', 'modda', 'naz'] },
  },
};
const K_ITEM = {
  type: 'object',
  additionalProperties: false,
  required: ['f', 'b', 'jk', 'par', 'iq'],
  properties: {
    f: { type: 'string' },
    b: { type: 'string' },
    jk: { type: 'string' },
    par: { type: 'string' },
    iq: { type: 'string' },
  },
};
const GEN_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['questions', 'cards'],
  properties: { questions: { type: 'array', items: Q_ITEM }, cards: { type: 'array', items: K_ITEM } },
};
const VER_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['questions', 'cards'],
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['i', 'v', 'why', 'fix'],
        properties: {
          i: { type: 'integer' },
          v: { type: 'string', enum: ['ok', 'fix', 'drop'] },
          why: { type: 'string' },
          fix: { anyOf: [Q_ITEM, { type: 'null' }] },
        },
      },
    },
    cards: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['i', 'v', 'why', 'fix'],
        properties: {
          i: { type: 'integer' },
          v: { type: 'string', enum: ['ok', 'fix', 'drop'] },
          why: { type: 'string' },
          fix: { anyOf: [K_ITEM, { type: 'null' }] },
        },
      },
    },
  },
};
const N_Q = 30;

// Bank qoidalari (docs/QARORLAR-DARSLIK.md 1–24) — QOIDALAR.md dan USTUN
const BANK = `BU BANK QOIDALARI (o‘qituvchi qarori, 13.10.2026 — quyidagi umumiy sifat qoidalaridan USTUN):
- Har savol darslik matnidagi ANIQ joyga tayanadi. Darslikda yo‘q fakt — savol bo‘lmaydi. Doktrinal (nazariy) savollar ruxsat: tasnif, belgilar, tushunchalar — darslik aniq va bahssiz bayon qilgan bo‘lsa. «JKda yo‘q» degani rad sababi emas.
- iq: savol tayangan darslik jumlasidan SO‘ZMA-SO‘Z iqtibos, 8–25 so‘z, matndan aynan ko‘chirilgan (bet raqami shu iqtibos bo‘yicha avtomatik topiladi — o‘zgartirmang, tuzatmang).
- par: iqtibos joylashgan paragraf raqami (matndagi «2-§.» sarlavhasiga ko‘ra), faqat raqam: "2".
- jk: savol JK normasiga ham tayansa — «44-m. 2-q.» yoki «97-m. 2-q. «b» b.» shaklida; JK normasi bo‘lmasa yoki savol «qaysi moddada» turidagi bo‘lsa (manba javobni ochadi) — "".
- a: hal qiluvchi JK moddasi raqami ("97", "18-1" = 18¹, bir nechta bo‘lsa "97;98"), yo‘q bo‘lsa "".
- Manba qatori savol tagida avtomatik chiqadi: (Manba: Rustambayev M.X., Nurmuhammedova G.B. "Jinoyat huquqi" – 2026. N BOB. Bob nomi. 2-§. Paragraf nomi. 212-bet; JK 44-m.) — shuning uchun savol matnida (q) huquqiy asos, modda, «darslikka ko‘ra» YOZILMAYDI.
- Inkor so‘zi ODDIY harf bilan: «qaysi biri yo‘q?», «… emas?» (katta harf qoidasi bu bankda bekor).
- Variantlar A) B) C) D) ko‘rinishida chiqadi; matnida harf yozilmaydi. To‘g‘ri javob doim o[0]. Variantlar ≈ teng uzunlikda, bir toifadan, bir xil grammatik shaklda.
- Ulush: vaz (qisqa vaziyat) ~35%, naz (darslik nazariyasi) ~30%, raq (raqam/chegara) ~15%, emas (inkor) ~12%, modda ~8%. Qiyinlik l: 20% 1 / 50% 2 / 30% 3.
- Savollar bobning BARCHA paragraflarini qamrasin (har § dan kamida 2 ta, katta § lardan ko‘proq). Bir fakt — ko‘pi bilan 1 ta savol.
- e (izoh) ≤190 belgi: qoida mazmuni va nega yaqin variant noto‘g‘ri.
- Kartochkalar: bob oxiridagi «Nazorat savollari»ning HAR biridan bittadan: f = savol, b = darslik bo‘yicha aniq qisqa javob (≤300 belgi), iq/par/jk — savoldagidek.
- Quyidagi ESKI savollar bankidagi mazmunni (bir xil fakt, bir xil burchak) TAKRORLAMANG.
- O‘zbek lotin yozuvi: o‘, g‘ (‘), tutuq belgisi ’. Kirill harfi ishlatilmaydi.`;

const SYS_GEN = `Siz O‘zbekiston jinoyat huquqi bo‘yicha tajribali o‘qituvchisiz. DOYSE ta’lim ilovasi uchun Rustambayev M.X., Nurmuhammedova G.B. «Jinoyat huquqi» (2026) darsligining bitta bobidan ${N_Q} ta test savoli va kartochkalar tuzasiz.

${BANK}

UMUMIY SIFAT QOIDALARI:
${RULES}`;

const SYS_VER = `Siz jinoyat huquqi bo‘yicha qat’iy taqrizchisiz. DOYSE uchun boshqa model darslikdan tuzgan savol va kartochkalarni tekshirasiz. Har birini baholang:
1) Kalit to‘g‘rimi — darslik matni va amaldagi JK (kirillda, lex.uz) bilan. Yagona to‘g‘ri javobmi; har noto‘g‘ri variant haqiqatan noto‘g‘rimi. JK va darslik zid bo‘lsa — amaldagi JK ustun (savolni tuzating yoki tashlang).
2) iq darslik matnida SO‘ZMA-SO‘Z bormi va savolni haqiqatan asoslaydimi; par to‘g‘rimi. iq ni o‘zgartirsangiz — faqat matndagi aniq jumla bilan.
3) jk/a to‘g‘rimi; manba javobni ochmaydimi; savol matnida huquqiy asos yozilmaganmi.
4) Javob savoldan yoki variant shaklidan bilinmaydimi; variantlar teng uzunlikdami.
5) Eski bankni takrorlamaydimi; til tabiiy o‘zbek lotin yozuvida.
v: "ok" — o‘zgarishsiz; "fix" — tuzatilgan TO‘LIQ obyektni fix ga (to‘g‘ri javob o[0]); "drop" — tuzatib bo‘lmaydi (darslikda yo‘q, boshqa kodeks — JPK/JIK normasi, bahsli, takror). Iloji bo‘lsa drop o‘rniga fix. fix faqat v="fix" da, aks holda null. why — qisqa sabab (o‘zbekcha).

${BANK}

UMUMIY SIFAT QOIDALARI:
${RULES}`;

const chap = b => ({ ...META[b], text: fs.readFileSync(D + `text/${b}.txt`, 'utf8') });
const sysBlocks = (sys, rim) => [
  { type: 'text', text: sys },
  { type: 'text', text: 'ESKI SAVOLLAR BANKI (takrorlamang):\n' + OLD, cache_control: { type: 'ephemeral' } },
];
function jk(a) {
  return [
    ...new Set(
      String(a)
        .split(/[;,\s]+/)
        .filter(Boolean),
    ),
  ]
    .map(n => {
      n = n.replace(/[¹²³⁴⁵⁶⁷⁸⁹]/g, c => '-' + '¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c) + 1).replace(/[^0-9-]/g, '');
      try {
        return execFileSync('python3', [ROOT + 'i18n/jk/art.py', n, 'uz'], { encoding: 'utf8' });
      } catch {
        return '';
      }
    })
    .join('\n');
}
function genParams(b) {
  const c = chap(b);
  return {
    model: GEN_MODEL,
    max_tokens: 64000,
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: GEN_SCHEMA } },
    system: sysBlocks(SYS_GEN, c.rim),
    messages: [
      {
        role: 'user',
        content: `Darslik, ${c.rim} bob (${c.title}). Manba matni (${c.src}):\n\n${c.text}\n\nShu bobdan ${N_Q} ta savol va kartochkalar tuzing. Mavzu kodi: ${b}.`,
      },
    ],
  };
}
function verParams(b) {
  const c = chap(b),
    g = JSON.parse(fs.readFileSync(D + `gen/${b}.json`, 'utf8'));
  const arts = jk(
    g.questions
      .map(q => q.a)
      .concat(g.cards.map(k => (k.jk.match(/\d+/) || [''])[0]))
      .join(';'),
  );
  return {
    model: VER_MODEL,
    max_tokens: 64000,
    output_config: { effort: 'high', format: { type: 'json_schema', schema: VER_SCHEMA } },
    system: sysBlocks(SYS_VER, c.rim),
    messages: [
      {
        role: 'user',
        content: `DARSLIK, ${c.rim} bob:\n${c.text}\n\nAMALDAGI JK MODDALARI:\n${arts}\n\nTEKSHIRILADIGAN (i = 0 dan):\n${JSON.stringify(g, null, 1)}`,
      },
    ],
  };
}
const parse = (m, b) => {
  if (m.stop_reason !== 'end_turn') throw new Error(`${b}: stop_reason=${m.stop_reason}`);
  const t = m.content.find(x => x.type === 'text');
  return JSON.parse(t.text);
};
const usage = (b, u) =>
  console.log(
    `${b}: in ${u.input_tokens} (+cache ${u.cache_read_input_tokens || 0}/${u.cache_creation_input_tokens || 0}) out ${u.output_tokens}`,
  );
const save = (dir, b, o) => {
  fs.mkdirSync(D + dir, { recursive: true });
  fs.writeFileSync(D + `${dir}/${b}.json`, JSON.stringify(o, null, 1));
};

const [mode, ...rest] = process.argv.slice(2);
const isBatch = mode === 'batch',
  kind = isBatch ? rest.shift() : mode;
const bs = rest.length ? rest : Object.keys(META);
const mk = kind === 'gen' ? genParams : kind === 'ver' ? verParams : null;
if (!mk) {
  console.log('foydalanish: run.mjs gen|ver bNN… | batch gen|ver [bNN…]');
  process.exit(1);
}

if (!isBatch) {
  await Promise.all(
    bs.map(async b => {
      const m = await client.messages.stream(mk(b)).finalMessage();
      usage(b, m.usage);
      save(kind, b, parse(m, b));
    }),
  );
} else {
  const batch = await client.messages.batches.create({ requests: bs.map(b => ({ custom_id: b, params: mk(b) })) });
  console.log('batch', batch.id);
  fs.appendFileSync(D + 'batches.log', `${new Date().toISOString()} ${kind} ${batch.id} ${bs.join(',')}\n`);
  let s;
  do {
    await new Promise(r => setTimeout(r, 30000));
    s = await client.messages.batches.retrieve(batch.id);
    console.log(s.processing_status, JSON.stringify(s.request_counts));
  } while (s.processing_status !== 'ended');
  for await (const r of await client.messages.batches.results(batch.id)) {
    if (r.result.type !== 'succeeded') {
      console.log(r.custom_id, r.result.type, JSON.stringify(r.result.error || ''));
      continue;
    }
    try {
      usage(r.custom_id, r.result.message.usage);
      save(kind, r.custom_id, parse(r.result.message, r.custom_id));
    } catch (e) {
      console.log(e.message);
    }
  }
}
