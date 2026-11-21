// QARORLAR-QUIZ-NURPAY 72–74, 102–105: Kunlik serial = NurPay ishi (serial uslubi: har kuni 1 qism — 3–6 gap hikoya + 3 savol + «davomi ertaga»).
// 15 mavzu × 10 qism × 3 savol ≈ 450. Sonnet yozadi, Opus tekshiradi (Batch API).
//   node quiz/darslik/serial.mjs batch gen|ver [m01 …]   → ser/gen|ver/mNN.json
//   OUT=<repo>/src node quiz/darslik/serial.mjs apply    → <OUT>/serial_data.mjs (jh) + <OUT>/nurpay_data.mjs (seminar bandi uchun)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
const D = fileURLToPath(new URL('./', import.meta.url)),
  ROOT = D + '../../';
const { MNOM } = await import(ROOT + 'src/game.mjs');
const META = JSON.parse(fs.readFileSync(D + 'text/meta.json', 'utf8'));
const BIBLE = JSON.parse(fs.readFileSync(D + 'np/bible.json', 'utf8'));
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
const NEP = 10; // har mavzuga qism

const S = () => ({ type: 'string' });
const QI = {
  type: 'object',
  additionalProperties: false,
  required: ['q', 'o', 'e', 's'],
  properties: { q: S(), o: { type: 'array', items: S() }, e: S(), s: S() },
};
const EP = {
  type: 'object',
  additionalProperties: false,
  required: ['t', 's', 'q', 'cliff'],
  properties: { t: S(), s: { type: 'array', items: S() }, q: { type: 'array', items: QI }, cliff: S() },
};
const GEN = {
  type: 'object',
  additionalProperties: false,
  required: ['eps'],
  properties: { eps: { type: 'array', items: EP } },
};
const VER = {
  type: 'object',
  additionalProperties: false,
  required: ['ok', 'why', 'eps'],
  properties: { ok: { type: 'boolean' }, why: S(), eps: { type: 'array', items: EP } },
};

const RULES = `QOIDALAR (o‘qituvchi qarori, 13.10.2026):
- Bu — DOYSE «Kunlik serial»: «NurPay ishi» tergovi. Har kuni talaba BITTA qismni o‘qiydi (≈4 daqiqa): sarlavha (t, 2–4 so‘z), hikoya (s — 3–6 qisqa gap massivi), 3 savol (q), oxirida «davomi ertaga» qatori (cliff — 1 gap, qiziqtiruvchi, keyingi qismga ishora).
- Syujet MUKAMMAL va EMOTSIONAL bo‘lsin: tirik qahramonlar, ichki kechinmalar, kutilmagan burilishlar, har qism oxirida ilmoq. Sodda va tushunarli; «Kunning ishi» detektividan ham qiziqroq. Qahramonlar kodlari va ismlari — syujet rejasidagidek. Talaba — tergovchi K.H.ning yordamchisi (2-shaxs ishlatmang, voqea uchinchi shaxsda).
- Shu mavzudagi ${NEP} qism ketma-ket davom etadi (1-qism mavzuning boshida, ${NEP}-qism — keyingi mavzuga o‘tish). Syujet rejasidagi shu bob voqeasiga sodiq.
- Savollar: HAMMASI 4 variantli, o[0] — to‘g‘ri javob (server aralashtiradi), yagona to‘g‘ri javob. Savol hikoyadagi vaziyatga tayanadi, ammo javob FAQAT shu mavzuning huquqiy qoidasidan chiqadi (Umumiy qism; Maxsus qism moddasi kalitni hal qilmasin). Variantlar ≈ teng uzunlikda; javob savolda ko‘rinmasin; inkor oddiy harf; ko‘p bosqichli raqamli hisob yo‘q.
- e: ≤ 190 belgi izoh, «JK N-m. K-q.: …» bilan boshlansin (yoki darslik qoidasi). s: manba «modda:qism» (masalan "28:5"), qism bo‘lmasa "28"; faqat darslik bo‘lsa "".
- Darslik (Rustambayev, Nurmuhammedova, 2026) va amaldagi JK ga zid bo‘lmasin; JK ustun.
- O‘zbek lotin: o‘, g‘ (‘), tutuq ’. Kirill yo‘q.`;

const text = t =>
  CH[t].map(b => `===== DARSLIK, ${META[b].rim} bob\n` + fs.readFileSync(D + `text/${b}.txt`, 'utf8')).join('\n\n');
const plan = t => {
  const i = TS.indexOf(t),
    c = BIBLE.chapters[i],
    n = BIBLE.chapters[i + 1],
    p = BIBLE.chapters[i - 1];
  return (
    `SYUJET: «${BIBLE.title}». Qahramonlar: ${BIBLE.chars.map(c => `${c.kod} — ${c.ism} (${c.rol})`).join('; ')}.\n` +
    (p ? `Oldingi bob (${p.t} «${p.nom}»): ${p.voqea}\n` : '') +
    `SHU BOB (${t} «${c.nom}», mavzu: ${MNOM[t] || ''}): ${c.voqea}\n` +
    (n ? `Keyingi bob (${n.t} «${n.nom}»): ${n.voqea}` : 'Bu oxirgi bob — ishni yakunlang.')
  );
};

function gen(t) {
  return {
    model: 'claude-sonnet-5-5',
    max_tokens: 32000,
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: GEN } },
    system: [{ type: 'text', text: 'Siz jinoyat huquqi o‘qituvchisi va iste’dodli ssenariy muallifisiz.\n' + RULES }],
    messages: [
      {
        role: 'user',
        content: `${text(t)}\n\n===== ${plan(t)}\n\nMavzu ${t} uchun ${NEP} ta qism yozing (eps), har birida aniq 3 savol.`,
      },
    ],
  };
}
function ver(t) {
  return {
    model: 'claude-opus-5-5',
    max_tokens: 64000,
    output_config: { effort: 'high', format: { type: 'json_schema', schema: VER } },
    system: [
      {
        type: 'text',
        text:
          'Siz qat’iy taqrizchisiz. Serial qismlarini tekshiring: har savol kaliti (o[0]) darslik va amaldagi JK bo‘yicha yagona to‘g‘ri, izoh va manba kalitga mos, savol shu mavzuga tegishli, hikoya izchil va emotsional, qoidalar bajarilgan. ok=true bo‘lsa eps — o‘zgarishsiz; aks holda to‘liq tuzatilgan eps, why — nima tuzatildi.\n' +
          RULES,
      },
    ],
    messages: [
      {
        role: 'user',
        content: `${text(t)}\n\n===== ${plan(t)}\n\n===== TEKSHIRILADIGAN (mavzu ${t})\n${fs.readFileSync(D + `ser/gen/${t}.json`, 'utf8')}`,
      },
    ],
  };
}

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
  fs.mkdirSync(D + `ser/${kind}`, { recursive: true });
  const batch = await client.messages.batches.create({ requests: ts.map(t => ({ custom_id: t, params: mk(t) })) });
  console.log('batch', batch.id);
  fs.appendFileSync(D + 'batches.log', `${new Date().toISOString()} ser-${kind} ${batch.id} ${ts.join(',')}\n`);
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
    fs.writeFileSync(D + `ser/${kind}/${r.custom_id}.json`, m.content.find(c => c.type === 'text').text);
    console.log(r.custom_id, 'ok out', m.usage.output_tokens);
  }
  console.log('TOKENS in', inT, 'out', outT);
} else if (mode === 'apply') {
  const OUT = process.env.OUT;
  if (!OUT) throw new Error('OUT=<repo>/src kerak (asosiy papkaga yozilmaydi)');
  const ok = q =>
    q.o.length === 4 &&
    new Set(q.o).size === 4 &&
    q.o.every(o => o.length <= 90) &&
    !/[Ѐ-ӿ]/.test(q.q + q.o.join('') + q.e);
  const eps = [],
    ch = [];
  for (const t of TS) {
    const vp = D + `ser/ver/${t}.json`,
      gp = D + `ser/gen/${t}.json`;
    if (!fs.existsSync(vp) && !fs.existsSync(gp)) continue;
    const rim = META[CH[t][0]].rim,
      src = q =>
        String(q.s || '')
          .trim()
          .replace(/-m\.?\s*(\d+)-q\.?/, ':$1')
          .replace(/-m\.?$/, '') || 'D:' + rim; // manbasiz — darslik bobi (fmtSrc «D:XIV»)
    const E = JSON.parse(fs.readFileSync(fs.existsSync(vp) ? vp : gp, 'utf8'))
      .eps.map(e => ({ t: e.t, s: e.s, q: e.q.filter(ok).map(q => ({ t, ...q, s: src(q) })), cliff: e.cliff }))
      .filter(e => e.q.length === 3);
    eps.push(...E);
    const c = BIBLE.chapters[TS.indexOf(t)];
    ch.push({
      t,
      nom: c.nom,
      recap: '',
      intro: E[0]?.s.join(' ') || '',
      outro: E.at(-1)?.cliff || '',
      qs: E.flatMap(e => e.q).map((q, i) => ({
        id: `np${t.slice(1)}_${i}`,
        q: q.q,
        o: q.o,
        e: q.e,
        s: /^D:/.test(q.s)
          ? 'Rustambayev M.X., Nurmuhammedova G.B. «Jinoyat huquqi» – 2026, ' + q.s.slice(2) + ' bob'
          : q.s
            ? 'JK ' + q.s.replace(/^(\d+[⁰-⁹]*):(\d+)$/, '$1-m. $2-q.').replace(/^(\d+[⁰-⁹]*)$/, '$1-m.')
            : '',
      })),
    });
  }
  const src = fs.readFileSync(OUT + '/serial_data.mjs', 'utf8'),
    head = src.slice(0, src.indexOf('export const SERIAL'));
  const { SERIAL } = await import(OUT + '/serial_data.mjs');
  fs.writeFileSync(
    OUT + '/serial_data.mjs',
    head +
      `// 13.10 (QARORLAR-QUIZ-NURPAY 102–105): JH serial = «NurPay ishi» (node quiz/darslik/serial.mjs apply)\nexport const SERIAL = ${JSON.stringify({ ...SERIAL, jh: { n: 'NurPay ishi', e: '🕵️', eps } })};\n`,
  );
  fs.writeFileSync(
    OUT + '/nurpay_data.mjs',
    '// Avtomatik: node quiz/darslik/serial.mjs apply — seminar «NurPay bobi» bandi (serial savollari, mavzu bo‘yicha)\n' +
      `export const NP = ${JSON.stringify({ title: BIBLE.title, chars: BIBLE.chars, ch })};\n`,
  );
  console.log(
    'serial',
    eps.length,
    'qism,',
    eps.reduce((n, e) => n + e.q.length, 0),
    'savol; NP',
    ch.length,
    'bob',
  );
} else if (mode === 'show') {
  // namuna: matn ko'rinishida
  const t = kind || 'm01',
    vp = D + `ser/ver/${t}.json`,
    E = JSON.parse(fs.readFileSync(fs.existsSync(vp) ? vp : D + `ser/gen/${t}.json`, 'utf8')).eps;
  E.forEach((e, i) => {
    console.log(`\n## ${i + 1}-qism. ${e.t}\n` + e.s.join(' ') + '\n');
    e.q.forEach((q, j) => {
      console.log(
        `${j + 1}. ${q.q}\n   A) ${q.o[0]} ✓  B) ${q.o[1]}  C) ${q.o[2]}  D) ${q.o[3]}\n   💡 ${q.e} [${q.s}]`,
      );
    });
    console.log('➡ ' + e.cliff);
  });
} else console.log('foydalanish: serial.mjs batch gen|ver [mNN…] | apply | show [mNN]');
