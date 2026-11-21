// Savol banki ovozi (15.11.2026, 12-poll 11-savol: sifatli oʻzbek ovozi — ElevenLabs). Savol va har variant alohida fayl: R2 doyse-video/tts/<h>.mp3,
// h = ttsHash(matn) (src/yengil.mjs; mijoz yengil.js ham shunday hisoblaydi). Takror matn bir marta ovozlanadi.
//   Hisob (pul sarflamaydi):  node --import ./test/_cfstub.mjs scripts/tts-yasash.mjs
//   Narx (elevenlabs.io/pricing/api, 15.11): Multilingual v2 / v3 / v4 — $0.08 / 1000 belgi; Flash/Turbo — $0.04.
//   Yasash (PULLIK — faqat egasi tasdigʻidan keyin):  ELEVENLABS_API_KEY=… ELEVEN_VOICE=<voice_id> [ELEVEN_MODEL=…] [ELEVEN_LANG=uz] node --import ./test/_cfstub.mjs scripts/tts-yasash.mjs --yurgiz [--fan jh] [--max 200]
//   Yuklash: sh scripts/video_r2.sh oʻrniga — for f in tts-out/*.mp3; do wrangler r2 object put "doyse-video/tts/$(basename $f)" --file "$f" --content-type audio/mpeg --remote; done
import fs from 'node:fs';
import { topics } from '../src/sayt.mjs';
import { FAN_DEF } from '../src/fan.mjs';
import { ttsText, ttsHash } from '../src/yengil.mjs';

const arg = k => {
    const i = process.argv.indexOf(k);
    return i < 0 ? null : process.argv[i + 1] || '';
  },
  RUN = process.argv.includes('--yurgiz');
const only = arg('--fan'),
  max = Number(arg('--max')) || Infinity,
  OUT = new URL('../tts-out/', import.meta.url);
const T = new Map(); // h → matn
for (const fan of Object.keys(FAN_DEF)) {
  if (only && fan !== only) continue;
  for (const tp of topics(fan))
    for (const q of tp.mc || [])
      for (const t of [q.q, ...(q.o || [])]) {
        const s = ttsText(t);
        if (s) T.set(await ttsHash(s), s);
      }
}
const chars = [...T.values()].reduce((a, s) => a + s.length, 0);
console.log(`Matnlar: ${T.size} ta (savol + variant, takrorsiz), belgilar: ${chars.toLocaleString('ru-RU')}`);
if (!RUN) process.exit(0);

const key = process.env.ELEVENLABS_API_KEY,
  voice = process.env.ELEVEN_VOICE;
if (!key || !voice) {
  console.error('ELEVENLABS_API_KEY va ELEVEN_VOICE kerak.');
  process.exit(1);
}
fs.mkdirSync(OUT, { recursive: true });
let n = 0;
for (const [h, s] of T) {
  if (n >= max) break;
  const f = new URL(h + '.mp3', OUT);
  if (fs.existsSync(f)) continue; // qayta yurgizilsa — faqat yangilari
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_64`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: s,
      model_id: process.env.ELEVEN_MODEL || 'eleven_multilingual_v2',
      ...(process.env.ELEVEN_LANG ? { language_code: process.env.ELEVEN_LANG } : {}),
    }),
  }); // o'zbek tilini qaysi model qo'llashini yurgizishdan oldin ElevenLabs hujjatidan tekshiring
  if (!r.ok) {
    console.error(`❌ ${h}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    process.exit(1);
  }
  fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  n++;
  if (n % 50 === 0) console.log(`… ${n} ta`);
}
console.log(`✅ ${n} ta fayl: apps/api/tts-out/`);
