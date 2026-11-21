// 2-bosqich (QARORLAR-QUIZ-NURPAY 19): review.mjs tuzatgan savollarda (rv) kalit ↔ izoh ↔ savol mosligi. Muammoli → QZ da quiz_data.mjs, DQ da review_patch.json.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
const D = fileURLToPath(new URL('./', import.meta.url)),
  ROOT = D + '../../';
const { QZ, CARDS, CASES } = await import(ROOT + 'src/quiz_data.mjs');
const { DQ } = await import(ROOT + 'src/darslik_data.mjs');
const items = [
  ...QZ.filter(q => q.rv).map(q => ({ bank: 'QZ', ...q })),
  ...DQ.filter(q => q.rv).map(q => ({ bank: 'DQ', ...q })),
];
const key = fs
  .readFileSync(ROOT + '../../../APLUS/.env.local', 'utf8')
  .match(/^ANTHROPIC_API_KEY=(.+)$/m)[1]
  .trim()
  .replace(/^["']|["']$/g, '');
const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['bad'],
  properties: {
    bad: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'act', 'why', 'o', 'e'],
        properties: {
          id: { type: 'string' },
          act: { type: 'string', enum: ['fix', 'drop'] },
          why: { type: 'string' },
          o: { type: 'array', items: { type: 'string' } },
          e: { type: 'string' },
        },
      },
    },
  },
};
const m = await new Anthropic({ apiKey: key }).messages
  .stream({
    model: 'claude-opus-5-5',
    max_tokens: 32000,
    output_config: { effort: 'high', format: { type: 'json_schema', schema: SCHEMA } },
    messages: [
      {
        role: 'user',
        content:
          `Jinoyat huquqi (Umumiy qism) test savollari, o[0] — kalit. Faqat MUAMMOLI savollarni qaytaring: kalit noto‘g‘ri, ikki variant to‘g‘ri, izoh kalitga zid, savol noaniq, javob savoldan bilinadi. fix: o (4 ta, o[0] to‘g‘ri), e (≤190 belgi); aks holda drop. Amaldagi JK ustun.\n\n` +
          items
            .map(
              q => `${q.id}: ${q.q}\n${q.o.map((o, j) => `  ${j ? '' : '[KALIT] '}${o}`).join('\n')}\n  izoh: ${q.e}`,
            )
            .join('\n\n'),
      },
    ],
  })
  .finalMessage();
const bad = JSON.parse(m.content.find(c => c.type === 'text').text).bad;
console.log('tekshirildi', items.length, 'muammoli', bad.length, bad.map(x => x.id + ':' + x.act).join(' '));
const QZ2 = QZ.map(q => {
  const x = bad.find(b => b.id === q.id);
  return !x ? q : x.act === 'drop' || x.o.length !== 4 ? null : { ...q, o: x.o, e: x.e };
}).filter(Boolean);
const src = fs
  .readFileSync(ROOT + 'src/quiz_data.mjs', 'utf8')
  .split('\n')
  .slice(0, 2)
  .join('\n');
fs.writeFileSync(
  ROOT + 'src/quiz_data.mjs',
  `${src}\nexport const QZ = ${JSON.stringify(QZ2)};\nexport const CARDS = ${JSON.stringify(CARDS)};\nexport const CASES = ${JSON.stringify(CASES)};\n`,
);
const P = JSON.parse(fs.readFileSync(D + 'review_patch.json'));
for (const x of bad) {
  const q = DQ.find(d => d.id === x.id);
  if (!q) continue;
  P.push(
    x.act === 'drop' || x.o.length !== 4
      ? { id: x.id, act: 'drop', cat: 'kalit' }
      : { id: x.id, act: 'fix', cat: 'kalit', q: q.q, o: x.o, e: x.e },
  );
}
fs.writeFileSync(D + 'review_patch.json', JSON.stringify(P, null, 1));
