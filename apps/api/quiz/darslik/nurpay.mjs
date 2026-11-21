// QARORLAR-QUIZ-NURPAY 13–18: «NurPay ishi» — bitta tergov, 15 bob (m01→m15), soddalashtirilgan syujetli o'yin.
// Manba: asl syujet src/data.mjs (BANK1–3 + CASE_EV dalillari) — data_sz overlay'idan oldingi matn.
//   node quiz/darslik/nurpay.mjs bible            → np/bible.json (qahramonlar + 15 bob rejasi), Opus, to'g'ridan
//   node quiz/darslik/nurpay.mjs batch gen|ver    → np/gen|ver/mNN.json
//   node quiz/darslik/nurpay.mjs apply            → src/nurpay_data.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
const D = fileURLToPath(new URL('./', import.meta.url)),
  ROOT = D + '../../';
const { BANK1, BANK2, BANK3, CASE_EV } = await import(ROOT + 'src/data.mjs');
const { MNOM } = await import(ROOT + 'src/game.mjs');
const ALL = { ...BANK1.Q, ...BANK2.Q, ...BANK3.Q },
  TS = Array.from({ length: 15 }, (_, i) => 'm' + String(i + 1).padStart(2, '0'));
const of = t =>
  Object.entries(ALL)
    .filter(([, q]) => q.m === t)
    .map(([id, q]) => ({ id, typ: q.typ, t: q.t, o: q.o, c: q.c, iz: q.iz }));
const evOf = t =>
  Object.values(CASE_EV)
    .filter(e => e.id.startsWith(t + 'e'))
    .map(e => ({ id: e.id, tur: e.tur, sana: e.sana, sarlavha: e.sarlavha, matn: e.matn }));
const key = fs
  .readFileSync(ROOT + '../../../APLUS/.env.local', 'utf8')
  .match(/^ANTHROPIC_API_KEY=(.+)$/m)[1]
  .trim()
  .replace(/^["']|["']$/g, '');
const client = new Anthropic({ apiKey: key });
fs.mkdirSync(D + 'np/gen', { recursive: true });
fs.mkdirSync(D + 'np/ver', { recursive: true });

const S = s => ({ type: 'string', ...(s ? { description: s } : {}) });
const BIBLE = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'chars', 'chapters'],
  properties: {
    title: S(),
    chars: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['kod', 'ism', 'rol'],
        properties: { kod: S(), ism: S(), rol: S() },
      },
    },
    chapters: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['t', 'nom', 'voqea'],
        properties: { t: S(), nom: S(), voqea: S() },
      },
    },
  },
};
const QI = {
  type: 'object',
  additionalProperties: false,
  required: ['q', 'o', 'e', 's'],
  properties: { q: S(), o: { type: 'array', items: S() }, e: S(), s: S() },
};
const CHAP = {
  type: 'object',
  additionalProperties: false,
  required: ['nom', 'recap', 'intro', 'outro', 'qs'],
  properties: { nom: S(), recap: S(), intro: S(), outro: S(), qs: { type: 'array', items: QI } },
};
const VER = {
  type: 'object',
  additionalProperties: false,
  required: ['ok', 'chapter'],
  properties: { ok: { type: 'boolean' }, why: S(), chapter: CHAP },
};
VER.required.push('why');

const RULES = `QOIDALAR (o‘qituvchi qarori): «NurPay ishi» — talaba tergovchi sifatida o‘tadigan BITTA davomli tergov, 15 bob; har bob Umumiy qismning bitta mavzusiga mos. SODDA bo‘lsin: ko‘pchilik talabalar eski murakkab syujetda adashgan.
- recap: «Oldingi bobda…» 1–2 gap (1-bobda bo‘sh ""). intro: 2–3 gap, voqea davomi. outro: 1–2 gap, keyingi bobga qiziqtiruvchi.
- qs: 8–10 ta savol, HAMMASI 4 variantli (o[0] — to‘g‘ri). Har savol 1–2 gaplik vaziyat, qahramonlar kodi bilan (R.X., P.O. …), bob voqeasiga bog‘liq, lekin javob faqat shu bob mavzusining huquqiy qoidasidan chiqadi. Variantlar ≈ teng uzunlikda; javob savolda ko‘rinmasin; inkor oddiy harf.
- e: ≤190 belgi izoh. s: manba «JK 8-m. 2-q.» yoki "". Amaldagi JK ustun; Maxsus qism moddasi kalitni hal qilmasin; ko‘p bosqichli hisob yo‘q.
- O‘zbek lotin: o‘, g‘ (‘), tutuq ’. Kirill yo‘q.`;

const [mode, kind] = process.argv.slice(2);
if (mode === 'bible') {
  const brief = TS.map(
    t =>
      `## ${t} ${MNOM[t] || ''}\n` +
      of(t)
        .slice(0, 14)
        .map(
          q =>
            '- ' +
            String(q.t)
              .replace(/\[\[|\]\]/g, '')
              .slice(0, 220),
        )
        .join('\n'),
  ).join('\n\n');
  const m = await client.messages
    .stream({
      model: 'claude-opus-5-5',
      max_tokens: 32000,
      output_config: { effort: 'high', format: { type: 'json_schema', schema: BIBLE } },
      messages: [
        {
          role: 'user',
          content: `Quyida «NurPay ishi» seminar syujetining asl materiallari: dalillar va har mavzudagi savollardan parchalar. Ulardan SODDALASHTIRILGAN bitta davomli tergov rejasini tuzing: title; chars — asosiy qahramonlar (8–12 ta: kod, to‘liq ism, bir gapda rol); chapters — 15 bob (t = m01…m15, nom — qisqa sarlavha, voqea — 3–4 gapda shu bobda nima bo‘ladi, mavzu: ${TS.map(t => t + ' ' + (MNOM[t] || '')).join('; ')}). Asl syujetga sodiq qoling, lekin chalkash yon chiziqlarni olib tashlang.\n\n${RULES}\n\n===== DALILLAR\n${JSON.stringify(Object.values(CASE_EV).map(e => ({ id: e.id, sarlavha: e.sarlavha, matn: e.matn.slice(0, 600) })))}\n\n===== SAVOLLARDAN PARCHALAR\n${brief}`,
        },
      ],
    })
    .finalMessage();
  if (m.stop_reason !== 'end_turn') throw new Error(m.stop_reason);
  fs.writeFileSync(D + 'np/bible.json', m.content.find(c => c.type === 'text').text);
  console.log('bible ok, out', m.usage.output_tokens);
} else if (mode === 'batch' && (kind === 'gen' || kind === 'ver')) {
  const bible = fs.readFileSync(D + 'np/bible.json', 'utf8');
  const mk = t =>
    kind === 'gen'
      ? {
          model: 'claude-sonnet-5-5',
          max_tokens: 32000,
          output_config: { effort: 'medium', format: { type: 'json_schema', schema: CHAP } },
          system: [
            { type: 'text', text: RULES + '\n\nSYUJET REJASI:\n' + bible, cache_control: { type: 'ephemeral' } },
          ],
          messages: [
            {
              role: 'user',
              content: `Bob ${t} (${MNOM[t] || ''}) ni yozing. Asl materiallar (soddalashtirib foydalaning):\n${JSON.stringify({ dalillar: evOf(t), savollar: of(t) })}`,
            },
          ],
        }
      : {
          model: 'claude-opus-5-5',
          max_tokens: 32000,
          output_config: { effort: 'high', format: { type: 'json_schema', schema: VER } },
          system: [
            {
              type: 'text',
              text:
                'Siz qat’iy taqrizchisiz. Bobni tekshiring: har savol kaliti (o[0]) amaldagi JK bo‘yicha yagona to‘g‘ri, izoh mos, syujet rejaga mos va sodda, qoidalar bajarilgan. ok=true bo‘lsa chapter — o‘zgarishsiz; aks holda to‘liq tuzatilgan chapter, why — nima tuzatildi.\n\n' +
                RULES +
                '\n\nSYUJET REJASI:\n' +
                bible,
              cache_control: { type: 'ephemeral' },
            },
          ],
          messages: [{ role: 'user', content: fs.readFileSync(D + `np/gen/${t}.json`, 'utf8') }],
        };
  const batch = await client.messages.batches.create({ requests: TS.map(t => ({ custom_id: t, params: mk(t) })) });
  console.log('batch', batch.id);
  fs.appendFileSync(D + 'batches.log', `${new Date().toISOString()} np-${kind} ${batch.id}\n`);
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
    fs.writeFileSync(D + `np/${kind}/${r.custom_id}.json`, m.content.find(c => c.type === 'text').text);
    console.log(r.custom_id, 'ok');
  }
} else if (mode === 'apply') {
  const B = JSON.parse(fs.readFileSync(D + 'np/bible.json')),
    CH = [];
  for (const t of TS) {
    const vp = D + `np/ver/${t}.json`,
      c = fs.existsSync(vp)
        ? JSON.parse(fs.readFileSync(vp)).chapter
        : JSON.parse(fs.readFileSync(D + `np/gen/${t}.json`));
    const qs = c.qs
      .filter(q => q.o.length === 4 && new Set(q.o).size === 4 && !/[Ѐ-ӿ]/.test(q.q + q.o.join('') + q.e))
      .map((q, i) => ({ id: `np${t.slice(1)}_${i}`, ...q }));
    CH.push({ t, nom: c.nom, recap: c.recap, intro: c.intro, outro: c.outro, qs });
  }
  fs.writeFileSync(
    ROOT + 'src/nurpay_data.mjs',
    '// Avtomatik: node quiz/darslik/nurpay.mjs apply — «NurPay ishi» soddalashtirilgan 15 bobli o‘yin (QARORLAR-QUIZ-NURPAY 13–18)\n' +
      `export const NP = ${JSON.stringify({ title: B.title, chars: B.chars, ch: CH })};\n`,
  );
  console.log(
    'NP',
    CH.length,
    'bob,',
    CH.reduce((n, c) => n + c.qs.length, 0),
    'savol,',
    B.chars.length,
    'qahramon',
  );
} else console.log('foydalanish: nurpay.mjs bible | batch gen|ver | apply');
