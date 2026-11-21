// 3-tekshiruv: final/bNN.json da kalit (o[0]) ↔ izoh (e) ↔ savol mosligi; muammoli savol → ver ga fix/drop.  node quiz/darslik/consist.mjs [bNN …]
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
const bs = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(D + 'final').map(f => f.slice(0, 3));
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
        required: ['n', 'why', 'act', 'o', 'e'],
        properties: {
          n: { type: 'integer' },
          why: { type: 'string' },
          act: { type: 'string', enum: ['fix', 'drop'] },
          o: { type: 'array', items: { type: 'string' } },
          e: { type: 'string' },
        },
      },
    },
  },
};
await Promise.all(
  bs.map(async b => {
    const fin = JSON.parse(fs.readFileSync(D + `final/${b}.json`)),
      text = fs.readFileSync(D + `text/${b}.txt`, 'utf8');
    const m = await client.messages
      .stream({
        model: 'claude-opus-5-5',
        max_tokens: 64000,
        output_config: { effort: 'high', format: { type: 'json_schema', schema: SCHEMA } },
        messages: [
          {
            role: 'user',
            content:
              `DARSLIK BOBI:\n${text}\n\nTEST SAVOLLARI (o[0] — kalit, to‘g‘ri deb belgilangan javob):\n` +
              fin.questions
                .map(
                  (q, n) =>
                    `${n}. ${q.q}\n${q.o.map((o, j) => `  ${j ? '' : '[KALIT] '}${o}`).join('\n')}\n  izoh: ${q.e}\n  manba: ${q.s}`,
                )
                .join('\n\n') +
              `\n\nFaqat MUAMMOLI savollarni qaytaring: kalit noto‘g‘ri; izoh boshqa variantni to‘g‘ri deydi yoki kalitga zid; ikki variant to‘g‘ri; savol noaniq. Tuzatish mumkin bo‘lsa act="fix": o — 4 variant, o[0] TO‘G‘RI javob (darslik va amaldagi JK bo‘yicha), e — mos izoh (≤190 belgi). Aks holda act="drop" (o=[], e=""). Muammosiz savollarni qaytarmang.`,
          },
        ],
      })
      .finalMessage();
    const bad = JSON.parse(m.content.find(c => c.type === 'text').text).bad;
    const g = JSON.parse(fs.readFileSync(D + `gen/${b}.json`)),
      vp = D + `ver/${b}.json`,
      v = JSON.parse(fs.readFileSync(vp));
    for (const x of bad) {
      const fq = fin.questions[x.n];
      if (!fq) continue;
      const r = v.questions.find(
        r =>
          r.v !== 'drop' && (r.v === 'fix' && r.fix ? r.fix : g.questions[r.i]).q.replace(/\s+/g, ' ').trim() === fq.q,
      );
      if (!r) {
        console.log(b, 'topilmadi', x.n);
        continue;
      }
      if (x.act === 'drop' || x.o.length !== 4) {
        r.v = 'drop';
        r.fix = null;
      } else {
        r.fix = { ...(r.v === 'fix' && r.fix ? r.fix : g.questions[r.i]), o: x.o, e: x.e };
        r.v = 'fix';
      }
      r.why = (r.why || '') + ' | 3-tekshiruv: ' + x.why;
    }
    fs.writeFileSync(vp, JSON.stringify(v, null, 1));
    console.log(
      b,
      'muammoli',
      bad.length,
      '(drop',
      bad.filter(x => x.act === 'drop').length + ')',
      'out',
      m.usage.output_tokens,
    );
  }),
);
