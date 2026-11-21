// Namuna uchun: m05 o'yin kontentini qisqartirish (ta'rif ≤ 60, juft 3 tadan) — bitta to'g'ridan-to'g'ri so'rov (Opus)
import fs from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
const key = fs
  .readFileSync('../../../../../APLUS/.env.local', 'utf8')
  .match(/^ANTHROPIC_API_KEY=(.+)$/m)[1]
  .trim()
  .replace(/^["']|["']$/g, '');
const c = new Anthropic({ apiKey: key }),
  v = JSON.parse(fs.readFileSync('oyin/ver/m05.json', 'utf8')),
  x = v.set;
const S = { type: 'string' },
  SCH = {
    type: 'object',
    additionalProperties: false,
    required: ['mos', 'juft'],
    properties: {
      mos: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['a', 'b', 's'],
          properties: { a: S, b: S, s: S },
        },
      },
      juft: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['title', 'pairs'],
          properties: { title: S, pairs: { type: 'array', items: { type: 'array', items: S } } },
        },
      },
    },
  };
const m = await c.messages.create({
  model: 'claude-opus-5-5',
  max_tokens: 16000,
  output_config: { effort: 'high', format: { type: 'json_schema', schema: SCH } },
  messages: [
    {
      role: 'user',
      content: `Jinoyat huquqi o‘yin kontentini telefon ekraniga sig‘adigan qilib qisqartiring, mazmun va huquqiy aniqlikni saqlab (darslik va JK ga zid emas):
- mos: har ta’rifni (b) ≤ 60 belgiga qisqartiring, atama (a) o‘zgarmaydi, atama so‘zi ta’rifda takrorlanmasin.
- juft: hamma juftlarni 3 tadan iborat to‘plamlarga qayta guruhlang (7 ta to‘plam, 21 juft; yetmasa mavjudlarini qayta guruhlang), chap ≤ 60 belgi, o‘ng ≤ 30; bir to‘plamda o‘ng tomonlar takrorlanmasin; title qisqa.
O‘zbek lotin (o‘, g‘). JSON:\n${JSON.stringify({ mos: x.mos, juft: x.juft })}`,
    },
  ],
});
const r = JSON.parse(m.content.find(z => z.type === 'text').text);
x.mos = r.mos;
x.juft = r.juft;
fs.writeFileSync('oyin/ver/m05.json', JSON.stringify(v));
console.log(
  'mos',
  r.mos.map(p => p.b.length),
  'juft',
  r.juft.map(j => j.pairs.length),
  'tokens',
  m.usage.input_tokens,
  m.usage.output_tokens,
);
