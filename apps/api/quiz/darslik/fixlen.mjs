// To'g'ri javob ancha uzun bo'lgan savollarni (final.py ⚠) Opus bilan tenglashtiradi → ver/bNN.json ga v:"fix" sifatida yoziladi.  node quiz/darslik/fixlen.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
const D = fileURLToPath(new URL('./', import.meta.url));
const key = fs
  .readFileSync(D + '../../../../../APLUS/.env.local', 'utf8')
  .match(/^ANTHROPIC_API_KEY=(.+)$/m)[1]
  .trim()
  .replace(/^["']|["']$/g, '');
const client = new Anthropic({ apiKey: key });
const items = [];
for (const f of fs.readdirSync(D + 'ver').filter(f => f.endsWith('.json'))) {
  const b = f.slice(0, 3),
    g = JSON.parse(fs.readFileSync(D + 'gen/' + f)),
    v = JSON.parse(fs.readFileSync(D + 'ver/' + f));
  v.questions.forEach(r => {
    if (r.v === 'drop') return;
    const y = r.v === 'fix' && r.fix ? r.fix : g.questions[r.i];
    const L = y.o.map(o => o.length);
    if (L[0] === Math.max(...L) && Math.max(...L) > 1.6 * Math.min(...L)) items.push({ b, i: r.i, y });
  });
}
console.log('tuzatiladi:', items.length);
const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['r'],
  properties: {
    r: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['n', 'o'],
        properties: { n: { type: 'integer' }, o: { type: 'array', items: { type: 'string' } } },
      },
    },
  },
};
const m = await client.messages
  .stream({
    model: 'claude-opus-5-5',
    max_tokens: 64000,
    output_config: { effort: 'high', format: { type: 'json_schema', schema: SCHEMA } },
    messages: [
      {
        role: 'user',
        content:
          `Quyidagi jinoyat huquqi test savollarida to‘g‘ri javob (o[0]) boshqa variantlardan ancha uzun — bu javobni ochib qo‘yadi. Har biri uchun 4 variantni qayta yozing: o[0] ma’nosi va to‘g‘riligi O‘ZGARMAYDI (faqat qisqartiring), noto‘g‘ri variantlar aniq noto‘g‘ri qolsin, lekin uzunligi, aniqligi va grammatik shakli o‘xshash bo‘lsin (eng uzuni eng qisqasidan 1,5 baravardan oshmasin). O‘zbek lotin, ‘ va ’ belgilari. n — savol tartib raqami.\n\n` +
          items
            .map((x, n) => `${n}. ${x.y.q}\n${x.y.o.map((o, j) => `  ${j}) ${o}`).join('\n')}\n  izoh: ${x.y.e}`)
            .join('\n\n'),
      },
    ],
  })
  .finalMessage();
if (m.stop_reason !== 'end_turn') throw new Error(m.stop_reason);
const out = JSON.parse(m.content.find(c => c.type === 'text').text).r;
console.log('in', m.usage.input_tokens, 'out', m.usage.output_tokens);
for (const { n, o } of out) {
  const x = items[n];
  if (!x || o.length !== 4) continue;
  const p = D + 'ver/' + x.b + '.json',
    v = JSON.parse(fs.readFileSync(p)),
    r = v.questions.find(r => r.i === x.i);
  r.v = 'fix';
  r.fix = { ...x.y, o };
  r.why = (r.why || '') + ' | variantlar uzunligi tenglashtirildi';
  fs.writeFileSync(p, JSON.stringify(v, null, 1));
}
